# GeekFon Society payments

Workstream 2 of the Jan 1 2027 launch (2026-12-12). Locked pricing: canon-geekfon-album-model v23/v24 (Sean, marketing room 2026-12-05).

## How it works

1. Someone applies at geekfon.ai/apply (workstream 1, table `gfs_society_applications`).
2. Sean approves in geekfon.ai/dashboard/society-applications. Approving gives the application a private `pay_token` and emails `geekfon.ai/start/<token>` from hello@geekfon.ai (edge function `gfs-society-email`, Resend key read from the vault). Approved rows show when the link went out, with Copy link and Resend.
3. The start page offers:
   - Society Member, $11 a month (Stripe subscription, cancel any time)
   - Founding Member, $111 once (permanent), shown and sold only until Jan 31 2027 11:59 PM ET (`lib/societyPlans.ts`)
4. `/api/checkout` (plans `society-monthly`, `society-founding`) takes only the token. Email, plan and price come from the server; prices are found in Stripe by lookup key, so no price IDs live in Vercel.
5. The Stripe webhook (`lib/server/societyMembership.ts`) sets `gfs_members.tier`:
   - `society` while the subscription is active, trialing or past_due (Stripe retrying the card)
   - `free` when the subscription is cancelled, unpaid or expired
   - `founding` forever; no subscription event lowers it. A monthly member who goes Founding has monthly billing stopped at the end of the paid month.
   - The application moves to `paid` with plan, amount, customer and subscription.
6. Members manage or cancel from geekfon.ai/you (Manage membership opens the Stripe billing portal).
7. Emails (edge function `gfs-society-email`, kinds `pay-link`, `welcome-monthly`, `welcome-founding`, `cancelled`): a confirmation when someone pays (renewal terms, next charge date, how to cancel; Founding says it never renews) and a confirmation on every cancel (no further charges, access end date). Each is sent once per application (`welcome_email_id`, `cancel_email_id`).

Access (`lib/server/entitlements.ts`): Founding reads like Lifetime (every artist, downloads). Society streams every artist; downloads stay with albums they bought.

## Auto-renew disclosure (Fla. Stat. 501.165, ROSCA)

Readings verified 2026-11-25 in canon-legal-primer (payments). For a month-to-month plan: disclose the automatic renewal clearly and conspicuously before taking card details, get express consent, and make cancelling simple. The 30 to 60 day advance notice applies only to terms of 12 months or longer, so not to this plan. Where the terms appear:

- Start page, under each button (components/radio2/JoinView.tsx).
- Stripe Checkout, beside the pay button where the card is entered (`custom_text.submit` in app/api/checkout/route.ts).
- Confirmation email on payment, and a confirmation email on cancel.

Wording is pending Sean's sign-off, including the refund line (no refunds for part of a month).

## Test mode (now)

- Stripe TEST prices on the LESARUSS account: `gfs_society_monthly_v1`, `gfs_society_founding_v1`; test billing portal configured.
- Vercel Preview env scoped to branch `claude/society-payments` only: `STRIPE_SECRET_KEY` (test) and `STRIPE_WEBHOOK_SECRET` (test endpoint). Production env is untouched.
- Test webhook endpoint points at the branch preview through the project's automation bypass (`VERCEL_BYPASS_GEEKFON` in the vault).
- When the site runs on a test key, the start page shows a TEST MODE bar and the email subject starts with [TEST].

## Going live (only after Sean's go)

1. Run `STRIPE_SECRET_KEY=<live key> node scripts/setup-stripe.js society` from somewhere the key never prints (a once function, as with test). Creates the two live prices.
2. Add these events to the live geekfon.ai Stripe webhook: `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed` (it already has `checkout.session.completed` and `invoice.payment_succeeded`).
3. Save a live billing portal configuration (cancel at period end, update card, invoices).
4. Remove the test webhook endpoint and the two branch-scoped Preview env vars.
5. Approve one real application and confirm the email, the start page and the tier read-back.

## Proof (2026-12-12, branch preview, Stripe test mode)

Approve [TEST] application: link emailed, token saved. Monthly $11 paid: application `paid`, tier `society`, subscription `active`. Declined renewal card: `past_due`, access kept. Cancel: tier `free`, status `canceled`. Paid token reused: 409. Founding $111 paid: tier `founding`, no subscription. Test rows removed; two test sign-in accounts remain because `lesars_ledger` is append-only and the signup trigger wrote a welcome bonus to it.
