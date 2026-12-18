-- New Finds (Sean, 2026-12-02, Decision 3 in playbook gfs-marketing-launch; canon-geekfon-album-model
-- society_model_2026_12_02.offer.new_finds). Outside AI artists submit for free; a person reviews every
-- song against the uplifting standard; picked songs play on the New Finds channel of GeekFon Radio.
-- Builds on gfs_new_talent_submissions (20261115). Both tables: RLS on, no policies, service role only.

alter table public.gfs_new_talent_submissions
  add column if not exists made_with text,          -- 'ai' | 'ai-assisted' | 'human' (Human work is labeled Human)
  add column if not exists terms_version text,      -- which submission terms the artist agreed to
  add column if not exists picked_song_titles text[]; -- which of their songs a reviewer picked

alter table public.gfs_new_talent_submissions drop constraint if exists gfs_ntsub_made_with;
alter table public.gfs_new_talent_submissions add constraint gfs_ntsub_made_with
  check (made_with is null or made_with in ('ai','ai-assisted','human'));
alter table public.gfs_new_talent_submissions drop constraint if exists gfs_ntsub_status;
alter table public.gfs_new_talent_submissions add constraint gfs_ntsub_status
  check (status in ('pending','picked','declined','removed'));

-- Takedown requests: anyone can ask for a song to come down, from geekfon.ai/new-finds.
-- Promise on the page: off the air within 2 business days of the request.
create table if not exists public.gfs_new_finds_takedowns (
  id uuid primary key default gen_random_uuid(),
  artist_name text not null,
  song_title text not null,
  email text not null,
  is_rights_holder boolean not null default true,
  reason text,
  status text not null default 'open' check (status in ('open','done','rejected')),
  handled_at timestamptz,
  handled_by text,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists gfs_new_finds_takedowns_status_idx on public.gfs_new_finds_takedowns (status, created_at desc);
alter table public.gfs_new_finds_takedowns enable row level security;
