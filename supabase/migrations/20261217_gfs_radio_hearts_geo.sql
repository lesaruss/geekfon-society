-- Anonymous hearts and listener geography (Sean, 2026-12-17): "let the hearts be anonymous... they
-- don't have to be logged in... If they're logged in, great, it saves it. If not, it's more of just
-- like an indicator of what songs are popular... a countdown or the top 10." And: "like how podcasts
-- you can see where people [are] coming from... geographically where these people are listening."
--
-- Hearts: one row per device and song (the device id from lib/radioListen.ts); a signed-in listener's
-- rows also carry user_id, so their hearts follow them to any device. Unhearting deletes the row.
-- Geography: city, region and country from Vercel's edge headers on the listening heartbeat; no IP
-- address is stored. Team devices (radio_devices.team) are left out of every count.

alter table public.radio_listen_sessions
  add column if not exists country text,
  add column if not exists region text,
  add column if not exists city text;

create table if not exists public.gfs_radio_hearts (
  device_id text not null,
  song_id text not null,
  user_id uuid,
  title text,
  artist text,
  slug text,
  cover_url text,
  station text,
  country text,
  region text,
  city text,
  created_at timestamptz not null default now(),
  primary key (device_id, song_id)
);
create index if not exists gfs_radio_hearts_song_idx on public.gfs_radio_hearts (song_id);
create index if not exists gfs_radio_hearts_user_idx on public.gfs_radio_hearts (user_id) where user_id is not null;
alter table public.gfs_radio_hearts enable row level security;

-- Most-hearted songs: one heart per person (an account counts once across its devices; an
-- anonymous device counts once). Used by the report now and a public Top 10 later.
create or replace function public.radio_heart_top(p_days int default 30, p_limit int default 10)
returns table (song_id text, title text, artist text, slug text, cover_url text, hearts bigint)
language sql stable security definer set search_path = public as $$
  select h.song_id, max(h.title), max(h.artist), max(h.slug), max(h.cover_url),
         count(distinct coalesce(h.user_id::text, h.device_id)) hearts
    from gfs_radio_hearts h
    left join radio_devices d on d.device_id = h.device_id
   where coalesce(d.team, false) = false
     and (d.device_id is not null or h.user_id is not null)   -- only devices that really listened, or accounts
     and h.created_at > now() - make_interval(days => p_days)
   group by h.song_id
   order by hearts desc, max(h.created_at) desc
   limit p_limit;
$$;
revoke all on function public.radio_heart_top(int, int) from public, anon, authenticated;

-- radio_listener_report gains 'hearts' (most hearted, team excluded, for the period) and 'places'
-- (where listeners are: country, region, city, with listeners and minutes). Everything else unchanged.
CREATE OR REPLACE FUNCTION public.radio_listener_report(p_days integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH team AS (SELECT device_id FROM radio_devices WHERE team),
ses AS (
  SELECT s.*, d.user_id AS device_user, d.first_seen_at AS device_first
  FROM radio_listen_sessions s JOIN radio_devices d USING (device_id)
  WHERE s.first_seen_at > now() - make_interval(days => p_days)
    AND s.listened_seconds > 0
    AND s.device_id NOT IN (SELECT device_id FROM team)
),
dev AS (
  SELECT device_id, max(device_user::text)::uuid AS user_id, min(device_first) AS first_listen,
         count(DISTINCT (first_seen_at AT TIME ZONE 'America/New_York')::date) AS days,
         sum(listened_seconds) AS secs
  FROM ses GROUP BY device_id
),
acct AS (
  SELECT dev.*, u.created_at AS signed_up_at FROM dev LEFT JOIN auth.users u ON u.id = dev.user_id
)
SELECT jsonb_build_object(
  'days', p_days,
  'listening_now', (SELECT count(DISTINCT device_id) FROM radio_listen_sessions
                     WHERE last_ping_at > now() - interval '60 seconds' AND device_id NOT IN (SELECT device_id FROM team)),
  'listeners', (SELECT count(*) FROM dev),
  'sessions', (SELECT count(*) FROM ses),
  'minutes', (SELECT round(coalesce(sum(secs), 0) / 60.0) FROM dev),
  'avg_minutes_per_listener', (SELECT round(coalesce(avg(secs), 0) / 60.0, 1) FROM dev),
  'returning', (SELECT count(*) FROM dev WHERE days > 1),
  'anonymous', (SELECT count(*) FROM acct WHERE user_id IS NULL),
  'signed_in', (SELECT count(*) FROM acct WHERE user_id IS NOT NULL),
  'converted', (SELECT count(*) FROM acct WHERE signed_up_at > first_listen),
  'team_excluded', (SELECT count(*) FROM team),
  'by_station', (SELECT coalesce(jsonb_agg(x ORDER BY (x->>'minutes')::numeric DESC), '[]') FROM (
      SELECT jsonb_build_object('station', g.station, 'listeners', count(DISTINCT s.device_id), 'minutes', round(sum(g.seconds) / 60.0)) x
      FROM radio_listen_songs g JOIN ses s USING (session_id) GROUP BY g.station) t),
  'top_songs', (SELECT coalesce(jsonb_agg(x), '[]') FROM (
      SELECT jsonb_build_object('title', max(g.title), 'artist', max(g.artist), 'listeners', count(DISTINCT s.device_id), 'minutes', round(sum(g.seconds) / 60.0)) x
      FROM radio_listen_songs g JOIN ses s USING (session_id) GROUP BY g.song_key ORDER BY sum(g.seconds) DESC LIMIT 10) t),
  'sources', (SELECT coalesce(jsonb_agg(x), '[]') FROM (
      SELECT jsonb_build_object('source', coalesce(utm_source, referrer_host, 'direct'), 'listeners', count(DISTINCT device_id)) x
      FROM ses GROUP BY coalesce(utm_source, referrer_host, 'direct') ORDER BY count(DISTINCT device_id) DESC LIMIT 8) t),
  'devices', (SELECT coalesce(jsonb_agg(x), '[]') FROM (
      SELECT jsonb_build_object('device', coalesce(device_type, 'unknown'), 'listeners', count(DISTINCT device_id)) x
      FROM ses GROUP BY coalesce(device_type, 'unknown') ORDER BY count(DISTINCT device_id) DESC) t),
  'daily', (SELECT coalesce(jsonb_agg(x ORDER BY x->>'date'), '[]') FROM (
      SELECT jsonb_build_object('date', (first_seen_at AT TIME ZONE 'America/New_York')::date, 'listeners', count(DISTINCT device_id), 'minutes', round(sum(listened_seconds) / 60.0)) x
      FROM ses GROUP BY (first_seen_at AT TIME ZONE 'America/New_York')::date) t),
  'hearts', (SELECT coalesce(jsonb_agg(jsonb_build_object('title', h.title, 'artist', h.artist, 'hearts', h.hearts)), '[]')
      FROM radio_heart_top(p_days, 10) h),
  'hearts_total', (SELECT coalesce(sum(h.hearts), 0) FROM radio_heart_top(p_days, 100000) h),
  'places', (SELECT coalesce(jsonb_agg(x), '[]') FROM (
      SELECT jsonb_build_object('country', country, 'region', region, 'city', city,
             'listeners', count(DISTINCT device_id), 'minutes', round(sum(listened_seconds) / 60.0)) x
      FROM ses WHERE country IS NOT NULL
      GROUP BY country, region, city ORDER BY count(DISTINCT device_id) DESC, sum(listened_seconds) DESC LIMIT 25) t),
  'places_unknown', (SELECT count(DISTINCT device_id) FROM ses WHERE country IS NULL)
);
$function$;
