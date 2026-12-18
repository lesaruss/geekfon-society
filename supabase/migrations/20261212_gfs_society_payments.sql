-- GeekFon Society payments (workstream 2 of the Jan 1 2027 launch, 2026-12-12).
-- Approved applicants get a private pay link (/start/<pay_token>) and choose
-- Society monthly ($11) or Founding ($111, permanent, sold through Jan 31 2027 ET).
-- The Stripe webhook sets gfs_members.tier: 'society' while the subscription is
-- in good standing, 'founding' forever. 'lifetime' (already read by
-- lib/server/entitlements.ts) is added to the check so the album model's $111
-- lifetime can be stored too.

alter table public.gfs_members drop constraint if exists gfs_members_tier_check;
alter table public.gfs_members add constraint gfs_members_tier_check
  check (tier = any (array['free','passport','all-access','lifetime','society','founding']));

alter table public.gfs_members
  add column if not exists stripe_subscription_id text,
  add column if not exists subscription_status text,
  add column if not exists tier_updated_at timestamptz;

alter table public.gfs_society_applications
  add column if not exists pay_token text,
  add column if not exists pay_link_sent_at timestamptz,
  add column if not exists pay_link_email_id text,
  add column if not exists plan text check (plan in ('society-monthly','society-founding')),
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists stripe_customer_id text,
  add column if not exists amount_cents integer;

create unique index if not exists gfs_society_applications_pay_token on public.gfs_society_applications (pay_token) where pay_token is not null;
create index if not exists gfs_members_stripe_subscription on public.gfs_members (stripe_subscription_id) where stripe_subscription_id is not null;

-- 2026-12-14: membership emails (Fla. Stat. 501.165 / ROSCA disclosure, canon-legal-primer payments
-- defaults): a confirmation on payment with the renewal terms, and a confirmation on every cancel.
-- Each is sent once per application; the ids make Stripe event retries safe.
alter table public.gfs_society_applications
  add column if not exists welcome_email_id text,
  add column if not exists cancel_email_id text;
