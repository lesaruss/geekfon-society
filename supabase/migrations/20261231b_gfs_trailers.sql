-- GeekFon Trailer Shelf (Sean, 2026-12-31): one permanent home for every finished
-- trailer so a master is never lost when a session closes again. One row per file;
-- trailer_key groups the 16:9 and 9:16 cuts of the same trailer. The file itself
-- lives in storage bucket geekfon-media at storage_path. Release to a public surface
-- only with Sean's explicit yes; status moves shelved -> released with where/when.
-- Additive only. Server-side access (service role); RLS on, no policies.
create table if not exists public.gfs_trailers (
  id uuid primary key default gen_random_uuid(),
  trailer_key text not null,
  title text not null,
  artist_slug text not null,
  artist_name text not null,
  format text not null check (format in ('16:9','9:16','1:1','4:5')),
  width int not null,
  height int not null,
  duration_s numeric(7,2) not null,
  size_bytes bigint,
  storage_path text not null unique,
  url text generated always as
    ('https://fwbhwfxpncrsfhttimna.supabase.co/storage/v1/object/public/geekfon-media/' || storage_path) stored,
  approved_on date not null,
  approved_by text not null default 'Sean',
  status text not null default 'shelved' check (status in ('shelved','released','retired')),
  released_at timestamptz,
  released_where text,
  release_notes text,
  notes text,
  source_session text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (trailer_key, format)
);
create index if not exists gfs_trailers_artist_idx on public.gfs_trailers (artist_slug);
alter table public.gfs_trailers enable row level security;

insert into public.gfs_trailers
  (trailer_key, title, artist_slug, artist_name, format, width, height, duration_s, size_bytes,
   storage_path, approved_on, notes, source_session)
values
  ('shamanic-resin-trailer', 'Shamanic Resin trailer', 'shamanic-resin', 'Shamanic Resin', '16:9', 1920, 1080, 57.76, 45142371,
   'artists/shamanic-resin/trailer/finals/shamanic-resin-trailer-final-v1.mp4', '2026-12-31',
   'Before release: listen to the song transitions. Optional before release: 9:16 cut (credits first), Sean voice recast in the HQ Voices booth.',
   'GFS 5'),
  ('roxanne-the-next-one', 'The Next One trailer', 'roxanne', 'Roxanne', '16:9', 1920, 1080, 34.00, 24344668,
   'artists/roxanne/lookbook/the-next-one/trailer-gfs4/trailer-16x9-1080p-v5-slate.mp4', '2026-12-31',
   'v5 with branded end slate.', 'GFS 4'),
  ('roxanne-the-next-one', 'The Next One trailer', 'roxanne', 'Roxanne', '9:16', 1080, 1920, 34.00, 28070295,
   'artists/roxanne/lookbook/the-next-one/trailer-gfs4/trailer-9x16-1080x1920-final.mp4', '2026-12-31',
   'Native 9:16 cut with branded end slate.', 'GFS 4')
on conflict (storage_path) do nothing;
