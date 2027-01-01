// GET /api/config: RETIRED 2027-01-01 (error registry GFS-LEGACY-PAGES-API-500).
// It returned the Stripe publishable key for the old checkout page. Nothing calls it: public/checkout.html
// (served at /checkout) carries its own publishable key, and no other page or app route fetches /api/config.
// It now answers 410 Gone. The old code is in git history. Before this it returned 500 in production
// (a CommonJS handler in the Next pages router exports no default function).

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://geekfon.ai');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  return res.status(410).json({ error: 'This endpoint is retired.' });
}
