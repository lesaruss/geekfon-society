-- GeekFon Society: Apply to join (Sean, 2026-12-10). Membership is by application (canon-geekfon-album-model
-- society_model_2026_12_07). Applied live 2026-12-10 as migrations gfs_society_applications and
-- gfs_society_applications_listeners. Service role only: the site writes through /api/society-apply.
create table if not exists public.gfs_society_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  city text,
  artist_name text,
  artist_url text, -- Sean 2026-12-10: "make them share a link to where I can see their artist now"
  makes text not null check (makes in ('ai','human','both','listen')),
  genres text,
  links text,
  reason text not null,
  rules_agreed_at timestamptz not null,
  rules_version text not null,
  status text not null default 'pending' check (status in ('pending','approved','declined','paid')),
  reviewed_at timestamptz,
  reviewed_by text,
  decision_note text,
  paid_at timestamptz,
  stripe_subscription_id text
);
create unique index if not exists gfs_society_applications_open_email on public.gfs_society_applications (lower(email)) where status in ('pending','approved','paid');
create index if not exists gfs_society_applications_status on public.gfs_society_applications (status, created_at desc);
alter table public.gfs_society_applications enable row level security;
revoke all on public.gfs_society_applications from anon, authenticated;
