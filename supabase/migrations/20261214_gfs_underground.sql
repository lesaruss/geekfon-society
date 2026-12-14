-- The Underground Top 100 (Sean, 2026-12-14, playbook_records f62eb6ed: build order 1 checkout,
-- 2 New Finds, 3 the Underground Top 100). Rules: Session 1 draft, docs/concepts/
-- society-discovery-engine-v1-2026-12-14.md section 4 (branch claude/gfs-society-discovery-engine).
--   Members submit; a person checks the RULES (not taste) before a song enters.
--   New songs spend 7 days in the Door (New Arrivals, random order).
--   10 votes a day per member, one per song per day, never your own, and only after
--   30 seconds of listening that day. Days are Eastern. New members' votes weigh 0 for 7 days.
--   Score = weighted votes over the last 7 days, rebuilt nightly. Top 100 chart.
--   12 weeks on the chart, then the song retires as an Underground Alum with its peak.
--   GeekFon roster artists are never in the Underground (enforced in the API).
-- All tables: RLS on, no policies, service role only (the API is the only door).

create table if not exists public.gfs_underground_songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  artist_name text not null,
  title text not null,
  audio_path text not null,             -- in private bucket gfs-underground
  cover_path text,                      -- in private bucket gfs-underground
  made_with text not null check (made_with in ('ai','human','both')),
  owns_rights boolean not null check (owns_rights),
  status text not null default 'pending' check (status in ('pending','live','alum','rejected','removed')),
  status_note text,
  reviewed_by text,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  live_at timestamptz,                  -- when the rules check passed; the Door runs 7 days from here
  first_charted_on date,
  peak_rank int,
  created_at timestamptz not null default now()
);
create index if not exists gfs_ug_songs_status_idx on public.gfs_underground_songs (status, live_at);
create index if not exists gfs_ug_songs_user_idx on public.gfs_underground_songs (user_id, submitted_at desc);

create table if not exists public.gfs_underground_listens (
  user_id uuid not null,
  song_id uuid not null references public.gfs_underground_songs(id) on delete cascade,
  day date not null,                    -- Eastern
  started_at timestamptz not null default now(),
  seconds int not null default 0,       -- credited seconds, never more than wall time since started_at
  primary key (user_id, song_id, day)
);

create table if not exists public.gfs_underground_votes (
  user_id uuid not null,
  song_id uuid not null references public.gfs_underground_songs(id) on delete cascade,
  day date not null,                    -- Eastern
  weight numeric not null default 1,    -- trust weight, never published
  created_at timestamptz not null default now(),
  primary key (user_id, song_id, day)
);
create index if not exists gfs_ug_votes_day_idx on public.gfs_underground_votes (day, song_id);

create table if not exists public.gfs_underground_chart (
  day date not null,                    -- the Eastern date the chart is posted
  rank int not null,
  song_id uuid not null references public.gfs_underground_songs(id) on delete cascade,
  score numeric not null,
  prev_rank int,
  weeks_on int not null default 1,
  primary key (day, rank),
  unique (day, song_id)
);

alter table public.gfs_underground_songs enable row level security;
alter table public.gfs_underground_listens enable row level security;
alter table public.gfs_underground_votes enable row level security;
alter table public.gfs_underground_chart enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gfs-underground', 'gfs-underground', false, 52428800,
        array['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/wave','audio/mp4','audio/x-m4a','audio/aac','audio/flac','audio/x-flac','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Nightly chart for Eastern date p_day, from votes on the 7 days before it.
-- Retires songs whose first chart day is 84 or more days back (12 weeks) to 'alum'.
create or replace function public.gfs_underground_rebuild(p_day date default (now() at time zone 'America/New_York')::date)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  -- 12 weeks on the chart, then retire as an Underground Alum.
  update gfs_underground_songs set status = 'alum'
   where status = 'live' and first_charted_on is not null and first_charted_on <= p_day - 84;

  delete from gfs_underground_chart where day = p_day;

  insert into gfs_underground_chart (day, rank, song_id, score, prev_rank, weeks_on)
  select p_day, r.rnk, r.song_id, r.score, prev.rank,
         greatest(1, ceil(((p_day - coalesce(s.first_charted_on, p_day)) + 1) / 7.0))::int
    from (
      select v.song_id, sum(v.weight) score,
             row_number() over (order by sum(v.weight) desc, min(s2.live_at) asc) rnk
        from gfs_underground_votes v
        join gfs_underground_songs s2 on s2.id = v.song_id and s2.status = 'live'
                                     -- still in the Door (first 7 days live): not on the chart yet
                                     and s2.live_at <= (p_day::timestamp at time zone 'America/New_York') - interval '7 days'
       where v.day >= p_day - 7 and v.day < p_day
       group by v.song_id
      having sum(v.weight) > 0
    ) r
    join gfs_underground_songs s on s.id = r.song_id
    left join gfs_underground_chart prev on prev.day = p_day - 1 and prev.song_id = r.song_id
   where r.rnk <= 100;
  get diagnostics n = row_count;

  update gfs_underground_songs s set
    first_charted_on = coalesce(s.first_charted_on, p_day),
    peak_rank = least(coalesce(s.peak_rank, c.rank), c.rank)
    from gfs_underground_chart c where c.day = p_day and c.song_id = s.id;
  return n;
end $$;
revoke all on function public.gfs_underground_rebuild(date) from public, anon, authenticated;
