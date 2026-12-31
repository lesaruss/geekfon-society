# Handoff: GeekFon Society payments (launch workstream 2)

Wrapped 2026-12-18 by Logan (session_01Au68ay6XnYpQ9XPKNM9QZJ) for the GeekFon refresh. Nothing merged.

- **Branch:** `claude/society-payments`, head `f2c26b2`
- **PR:** [#20](https://github.com/lesaruss/geekfon-society/pull/20), open, no conflicts with main (Vercel preview was building at wrap)
- **Runbook in the branch:** `docs/society-payments.md`
- **Pricing source:** canon-geekfon-album-model v23/v24 (Sean, marketing room 2026-12-05): Society $11 a month; Founding $111 lifetime, sold through Jan 31 2027 11:59 PM ET
- **Supabase:** fwbhwfxpncrsfhttimna. Checkpoint id is in the brief_checkpoints row written with this wrap (brand_slug geekfon, session_label "GeekFon launch workstream 2: Society payments").

## What it does

1. Sean approves an application at geekfon.ai/dashboard/society-applications. The application gets a private token, and hello@geekfon.ai emails `geekfon.ai/start/<token>` (edge function `gfs-society-email`). Approved rows have Copy link and Resend.
2. The start page offers Society Member $11 a month (Stripe subscription) or Founding Member $111 once (shown and sold only until Jan 31 2027 11:59 PM ET).
3. `/api/checkout` (plans `society-monthly`, `society-founding`) takes only the token. Email, plan and price come from the server, and prices are found by Stripe lookup key, so no price IDs live in Vercel.
4. The Stripe webhook sets `gfs_members.tier`:
   - `society` while the subscription is active, trialing or past_due
   - `free` on cancel or final failure
   - `founding` forever
   - The application becomes `paid`.
5. Emails go out at three points:
   - on approval: the pay link
   - on payment: confirmation with the renewal terms and next charge date (Founding: never renews)
   - on every cancel: confirmation
6. Members manage or cancel at geekfon.ai/you (Manage membership, which opens the Stripe billing portal).
7. Access:
   - Founding reads like Lifetime.
   - Society streams every song and sees Owned and Buy per album. Downloads are only for albums they bought (fix c323418 from GFS Session 4).
8. Delete my account cancels an active Society subscription in Stripe before deleting data (ca7264c).

## Go-live steps (only after Sean's go, in this order)

1. **Merge.** Merge PR #20 to main (squash). Confirm the production deploy is READY and geekfon.ai/start/anything shows "This link isn't active" with **no** TEST MODE bar.
2. **Database.** Nothing to do. Migrations `gfs_society_payments` and `gfs_society_membership_emails` are already applied to the live database (file: `supabase/migrations/20261212_gfs_society_payments.sql`).
3. **Live prices.** Create them on the LESARUSS Stripe account (acct_17uJd8JqP8HzdnUn) with lookup keys `gfs_society_monthly_v1` ($11, monthly) and `gfs_society_founding_v1` ($111, one-time). Use a one-time edge function that reads `STRIPE_SECRET_KEY_ACCT_LESARUSS` from lesaruss_secrets inside the function, as the test setup did (pattern in this handoff's ledger, item 5). Never put the key in a transcript. `scripts/setup-stripe.js society` holds the same specs.
4. **Live webhook.** On the live geekfon.ai Stripe webhook endpoint, add the events `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.payment_failed`. It already has `checkout.session.completed` and `invoice.payment_succeeded`. The production `STRIPE_WEBHOOK_SECRET` does not change.
5. **Billing portal.** Save a live configuration with cancel at period end, update card and invoice history. The test one is `bpc_1UlpvoJqP8HzdnUn0l6OaOYJ`.
6. **Remove test-only pieces:**
   - Stripe test webhook `we_1UlpvpJqP8HzdnUnma2i79bS`.
   - The two Vercel Preview env vars scoped to branch `claude/society-payments` (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).
   - Vault rows `STRIPE_WEBHOOK_SECRET_GFS_SOCIETY_TEST`, plus `VERCEL_BYPASS_GEEKFON` if nothing else uses it.
7. **First real member.** Approve one real application and check:
   - the pay-link email arrives
   - the start page loads
   - the payment, then read back `gfs_members.tier` and `gfs_society_applications.status`
   - the confirmation email arrives
8. **Email proof.** The confirmation and cancel emails are built and deployed but have not been fired by a test payment. Run that on the branch preview (test mode) before step 1 if time allows, using one reusable test account (see the open items).

## NEEDS SEAN (word for word)

1. **Founding scope.** Does Founding $111 include everything a monthly member gets, forever? Recommendation: yes, membership features forever; albums and showcase tickets stay paid extras. Default: yes (built that way). Do not mention extra-artist pricing; that line is on hold with Sean.
2. **Renewal wording (Fla. Stat. 501.165, ROSCA).** Approve the wording below as written. The one real choice in it is "no refunds for part of a month" (industry norm; members keep access to the end of the paid month). Default: ship as written.

### Draft renewal wording (DRAFT, pending Sean; this is what is built)

The start page's monthly card leads with: "A seat in GeekFon Society, the artist-first home for AI music: your own artist page and your own paid fan community. Every artist and album plays in full while you are a member." (Decision 4, PR #27.)

**Start page, under the $11 button:**
> $11 today, then $11 every month on the same date until you cancel. To cancel, go to geekfon.ai/you and choose Manage membership; you won't be charged again and you keep access to the end of the month you paid for. No refunds for part of a month. Albums you buy stay yours.

**Start page, under the Founding button:**
> One payment of $111. It never renews and you won't be charged for it again. Founding membership closes January 31, 2027.

**Stripe Checkout, beside the pay button (monthly):**
> You'll be charged $11 today and $11 every month after that until you cancel. Cancel any time at geekfon.ai/you (Manage membership); you keep access to the end of the month you paid for. No refunds for part of a month.

**Stripe Checkout, beside the pay button (Founding):**
> One payment of $111. Your Founding Membership never renews and you will not be charged for it again.

**Pay-link email** (subject: You're in: start your GeekFon Society membership):
> Hi [first name],
>
> Good news: your application to GeekFon Society was approved.
>
> Start your membership with the button below. It's $11 a month, renews every month until you cancel, and you can cancel any time.
>
> Or become a Founding Member for $111 once and stay in for good. The Founding offer closes January 31, 2027.
>
> [Start my membership]

**Confirmation email, monthly** (subject: Welcome to GeekFon Society: your membership details):
> Welcome to the Society, [first name].
>
> Your membership is active. Sign in with this email address to take your seat in the Society. Every artist and album plays in full while you are a member.
>
> Your plan: GeekFon Society Membership, $11 a month.
>
> Renewal: your membership renews automatically every month and we charge $11 to the card you used. Your next charge is on [date]. It keeps renewing until you cancel.
>
> To cancel: sign in at geekfon.ai/you, choose Manage membership, then Cancel. Cancel before your next charge date and you won't be charged again. You keep your membership until the end of the month you paid for. We don't refund part of a month. Albums you buy stay yours.
>
> Questions? Just reply to this email.

**Confirmation email, Founding** (subject: Welcome, Founding Member):
> Welcome to the Society, [first name].
>
> You're a Founding Member of GeekFon Society. Sign in with this email address to take your seat. Every artist and album plays in full, for good.
>
> Your plan: Founding Membership, one payment of $111.
>
> Renewal: none. This was a one-time payment. It never renews and we will never charge you for this membership again.
>
> Questions? Just reply to this email.

**Cancellation email** (subject: Your GeekFon Society membership is cancelled):
> Your membership is cancelled, [first name].
>
> We've cancelled your GeekFon Society membership. You won't be charged again.
>
> You keep your membership until [date]. After that, GeekFon Radio stays free and any albums you bought stay yours.
>
> Changed your mind? You can rejoin from geekfon.ai/you.

Legal basis: canon-legal-primer, payments (Reid, verified 2026-11-25). For a monthly plan, Florida 501.165 needs a clear disclosure of the automatic renewal; its 30 to 60 day advance notice applies only to terms of 12 months or more. ROSCA needs the terms before card details are taken, express consent, and a simple cancel. The statute sites were blocked from this session, so the canon reading was used, not memory.

## Open items (technical, Logan's)

1. **Email proof.** Run the confirmation and cancel emails end to end in test mode after the wording is approved.
2. **Delete my account fails for most accounts (from #25, not this PR).** Every new sign-in gets a 111 LESARs signup bonus row in `lesars_ledger`. That table's foreign key to auth.users is ON DELETE RESTRICT, and the table blocks deletes by trigger. So `auth.admin.deleteUser` fails, and `/api/you/delete` returns "closing the sign-in failed" after the GeekFon data is already gone. Needs a design choice (for example, keep ledger rows and detach or anonymize them by policy) for App Store 5.1.1(v). Logged under error_registry GFS-TEST-USER-UNDELETABLE-LEDGER. Flag to the app-store track.
3. **Signup bonus.** The 111 LESARs bonus on every new sign-in may be unintended now that LESARs packs are retired (canon-geekfon-album-model only_paid_product).
4. **Test residue.** Two test sign-in accounts remain (vegan+gfs-test-monthly@, vegan+gfs-test-founding@lesaruss.com) because of item 2. They have no member rows, no applications and no tier.
5. **Repo test script.** `npm test` on main still passes a folder, which Node 22 rejects. PR #20 fixes it.

## Ledger (every item from the session, with where it is stored)

| # | Item | Stored at |
|---|---|---|
| 1 | Society payments code: plans, pay link, start page, checkout, webhook, entitlements, portal, /you button, dashboard | branch claude/society-payments (121847a and later), PR #20 |
| 2 | Migration gfs_society_payments (tier check adds lifetime/society/founding; subscription columns; pay link and payment columns) | applied 2026-12-12; file supabase/migrations/20261212_gfs_society_payments.sql (branch) |
| 3 | Migration gfs_society_membership_emails (welcome_email_id, cancel_email_id) | applied 2026-12-14; same file (branch) |
| 4 | Edge function gfs-society-email v4 (pay-link, welcome-monthly, welcome-founding, cancelled) | live in Supabase; source supabase/functions/gfs-society-email/index.ts (branch) |
| 5 | Test mode setup: test prices price_1UlpvoJqP8HzdnUn7JcTR0aF ($11/mo) and price_1UlpvoJqP8HzdnUnchs9bIHw ($111), portal bpc_1UlpvoJqP8HzdnUn0l6OaOYJ, webhook we_1UlpvpJqP8HzdnUnma2i79bS, branch-scoped Preview env, done by a one-time function reading keys from the vault | Stripe test mode, Vercel project geekfon-society; this doc |
| 6 | Vault rows VERCEL_BYPASS_GEEKFON, STRIPE_WEBHOOK_SECRET_GFS_SOCIETY_TEST (names only) | lesaruss_secrets |
| 7 | One-time functions gfs-once-society-stripe and gfs-once-society-cleanup neutralized (410) | Supabase edge functions |
| 8 | Proof 2026-12-12: approve and email, $11 paid to society, declined card to past_due, cancel to free, paid link refused, $111 paid to founding | PR #20 body; docs/society-payments.md (branch); stream_events 0150a462 |
| 9 | Test cleanup; two undeletable test sign-ins | error_registry GFS-TEST-USER-UNDELETABLE-LEDGER (84dec90f) |
| 10 | Decision (a) Founding scope | NEEDS SEAN above; playbook row |
| 11 | Decision (b) email sender: hello@geekfon.ai (Resend), defaulted | this doc; playbook row |
| 12 | Extra-artist pricing kept out of code and copy (on hold with Sean) | this doc |
| 13 | Renewal wording draft (full text) | this doc, "Draft renewal wording"; playbook row |
| 14 | Disclosure on start page and Stripe Checkout, confirmation and cancel emails | d6910c2 (branch) |
| 15 | Fix: Society members no longer read as owning every album (GFS Session 4) | c323418 (branch); error_registry GFS-SOCIETY-TIER-READ-AS-OWNER (f6d392b7) |
| 16 | Merged main twice (#21, then #22 to #26), conflicts were squash artifacts or adjacent imports | 6c6cbdc, 075a9ce (branch) |
| 17 | Fix: Delete my account cancels the Society subscription first | ca7264c (branch) |
| 18 | npm test fixed for Node 22; Founding cutoff test | 9e8e072 (branch) |
| 19 | Finding: Delete my account fails on lesars_ledger for most accounts | open item 2; error_registry 84dec90f |
| 20 | Finding: 111 LESARs signup bonus may be unintended | open item 3 |
| 21 | Runbook | docs/society-payments.md (branch) |
| 23 | Copy aligned with Decision 4 and PR #27: sold as a seat in the Society, never as the catalog (start page, success state, confirmation emails, Stripe product description) | f2c26b2 (branch); gfs-society-email v4 |
| 22 | Checkpoints | brief_checkpoints 1291 (2026-12-12), 1305 (2026-12-14), and this wrap's row |
