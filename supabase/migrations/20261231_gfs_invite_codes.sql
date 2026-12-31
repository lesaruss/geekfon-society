-- GeekFon Society invite codes (Sean, 2026-12-31: 150 points per friend who joins
-- and pays). One personal code per member, shared as geekfon.ai/join?ref=CODE.
-- Awards stay in public.referrals (referrer_id, referred_id, points_awarded),
-- whose referred_id is NOT NULL and UNIQUE, so that table cannot hold a code on
-- its own. Additive only. Server-side access (service role); RLS on, no policies.
create table if not exists public.gfs_invite_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9]{6,16}$'),
  created_at timestamptz not null default now()
);
alter table public.gfs_invite_codes enable row level security;
