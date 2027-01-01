// POST /api/webhook: RETIRED 2027-01-01 (error registry GFS-LEGACY-PAGES-API-500).
// This was the first Stripe webhook (checkout.session.completed -> gfs_members tier). The live Stripe webhook is
// app/api/webhooks/stripe/route.ts (/api/webhooks/stripe), which credits every plan through
// lib/server/societyMembership.ts. Production logs show no request to /api/webhook from 2026-12-25 to
// 2027-01-01 other than health checks, and nothing in this repo points Stripe here.
// It now answers 410 Gone and changes nothing. The old code is in git history. Before this it returned 500 in
// production (a CommonJS handler in the Next pages router exports no default function), so it could not credit
// anyone.

export default function handler(req, res) {
  return res.status(410).json({ error: 'This webhook is retired. Stripe events go to /api/webhooks/stripe.' });
}
