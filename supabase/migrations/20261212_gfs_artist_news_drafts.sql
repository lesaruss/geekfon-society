-- Draft press never sits in a public column (2026-12-12, GFS-NEWS-DRAFT-LEAK follow-up).
-- gfs_artists.profile is readable with the public anon key (the site, /dashboard/top10 and the
-- seanarussell.com embed read it), so a news item marked draft inside profile.news could be read
-- straight from the Supabase REST API. This trigger moves any draft news item out of profile.news,
-- on every insert or profile update, into gfs_artist_news_drafts, which only the service role reads.
-- Publishing is unchanged: write the item into profile.news without the draft flag; the trigger
-- keeps it there and clears its stored draft copy.

create table if not exists public.gfs_artist_news_drafts (
  artist_slug text not null,
  news_slug   text not null,
  item        jsonb not null,
  moved_at    timestamptz not null default now(),
  primary key (artist_slug, news_slug)
);
alter table public.gfs_artist_news_drafts enable row level security;
revoke all on public.gfs_artist_news_drafts from anon, authenticated;
grant all on public.gfs_artist_news_drafts to service_role;

create or replace function public.gfs_artists_hold_draft_news() returns trigger
language plpgsql security definer set search_path = public as $fn$
declare
  n jsonb;
  kept jsonb := '[]'::jsonb;
  key text;
begin
  if new.profile is null or jsonb_typeof(new.profile -> 'news') is distinct from 'array' then
    return new;
  end if;
  for n in select value from jsonb_array_elements(new.profile -> 'news') loop
    key := coalesce(nullif(n ->> 'slug', ''), md5(n::text));
    if jsonb_typeof(n) = 'object' and (n -> 'draft') in ('true'::jsonb, '"true"'::jsonb) then
      insert into gfs_artist_news_drafts (artist_slug, news_slug, item)
      values (new.slug, key, n)
      on conflict (artist_slug, news_slug) do update set item = excluded.item, moved_at = now();
    else
      kept := kept || jsonb_build_array(n);
      delete from gfs_artist_news_drafts where artist_slug = new.slug and news_slug = key;
    end if;
  end loop;
  new.profile := jsonb_set(new.profile, '{news}', kept);
  return new;
end $fn$;
revoke all on function public.gfs_artists_hold_draft_news() from public, anon, authenticated;

drop trigger if exists gfs_artists_hold_draft_news on public.gfs_artists;
create trigger gfs_artists_hold_draft_news
  before insert or update of profile on public.gfs_artists
  for each row execute function public.gfs_artists_hold_draft_news();

-- Sweep anything already there (0 drafts on 2026-12-12): rewriting profile fires the trigger.
update public.gfs_artists set profile = profile
where exists (
  select 1 from jsonb_array_elements(case when jsonb_typeof(profile -> 'news') = 'array' then profile -> 'news' else '[]'::jsonb end) x
  where x -> 'draft' in ('true'::jsonb, '"true"'::jsonb)
);
