-- GFS Session 4 of the Dec 18 refresh: the discovery engine (Society discovery engine v1, 2026-12-14).
-- Additive only. Applied to fwbhwfxpncrsfhttimna on 2026-12-18.
--
-- 1. New Finds on the air: each picked song's length in seconds, measured in the staff queue at pick
--    time, so the synced radio clock plays it in full ({"Song title": 212}).
-- 2. Pick and decline emails: when the artist was told, and the Resend id. One email per submission.
-- 3. Join source (?src=): where an application or a New Finds submission came from, so the launch
--    scorecard can count joins by source. Lowercase letters, digits, - and _, up to 40 characters
--    (cleaned in lib/joinSource.ts before it is saved).

alter table public.gfs_new_talent_submissions
  add column if not exists picked_durations jsonb,
  add column if not exists notified_at timestamptz,
  add column if not exists notify_email_id text,
  add column if not exists src text;

alter table public.gfs_society_applications
  add column if not exists src text;

alter table public.gfs_new_talent_submissions drop constraint if exists gfs_ntsub_src;
alter table public.gfs_new_talent_submissions add constraint gfs_ntsub_src
  check (src is null or src ~ '^[a-z0-9_-]{1,40}$');
alter table public.gfs_society_applications drop constraint if exists gfs_soc_app_src;
alter table public.gfs_society_applications add constraint gfs_soc_app_src
  check (src is null or src ~ '^[a-z0-9_-]{1,40}$');

-- The scorecard's "where joins come from": applications and New Finds submissions per source over
-- the last p_days (Eastern days), [TEST] rows left out. No source = 'direct'.
create or replace function public.gfs_join_sources(p_days int default 30)
returns table (source text, applications bigint, approved bigint, submissions bigint, total bigint)
language sql stable security definer set search_path = public as $$
  with a as (
    select coalesce(src, 'direct') s, count(*) n,
           count(*) filter (where status in ('approved','paid')) ok
      from gfs_society_applications
     where created_at > now() - make_interval(days => p_days)
       and name !~* '^\s*\[TEST\]' and coalesce(artist_name, '') !~* '^\s*\[TEST\]'
     group by 1
  ), n as (
    select coalesce(src, 'direct') s, count(*) n
      from gfs_new_talent_submissions
     where created_at > now() - make_interval(days => p_days)
       and artist_name !~* '^\s*\[TEST\]'
     group by 1
  )
  select coalesce(a.s, n.s), coalesce(a.n, 0), coalesce(a.ok, 0), coalesce(n.n, 0), coalesce(a.n, 0) + coalesce(n.n, 0)
    from a full join n on n.s = a.s
   order by 5 desc, 1;
$$;
revoke all on function public.gfs_join_sources(int) from public, anon, authenticated;
