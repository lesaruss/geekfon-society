-- GeekFon Society outreach database (Session 3, 2026-12-14). Applied live through the Supabase connector the same day.
-- Public routes only, no personal emails. Nothing is sent from here; stage moves past 'not_contacted' only after Sean's yes (sean_ok_at).
create table if not exists public.gfs_outreach_contacts (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,              -- the utm_source value for this contact's tagged link
  name text not null,
  grp text not null check (grp in ('community','curator','podcast','press')),
  type text,
  url text not null,
  size_signal text,
  ai_policy text,
  way_in text,
  cost text,
  genre_fit text,
  owner text,                             -- bench member key
  verify_status text not null default 'verified' check (verify_status in ('verified','partly')),
  verified_on date not null default current_date,
  source_url text,
  stage text not null default 'not_contacted' check (stage in ('not_contacted','approved','contacted','replied','placed','declined','dropped')),
  sean_ok_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.gfs_outreach_contacts enable row level security;
comment on table public.gfs_outreach_contacts is 'GeekFon Society outreach database. Tagged link: https://geekfon.ai/radio?utm_source=<code>&utm_medium=<grp>&utm_campaign=society-launch. No send without Sean (sean_ok_at).';
-- Seed: 50 rows from docs/outreach/contacts-2026-12-14.json, all verify_status 'partly', stage 'not_contacted'.
