// POST /api/profile: RETIRED 2027-01-01 (error registry GFS-LEGACY-PAGES-API-500).
// It merged gfs_pending_profiles (written by the retired /api/register) into gfs_members for the old static
// dashboard. Its only caller, public/dashboard.html, is no longer reachable: cleanUrls sends /dashboard.html to
// the app router page /dashboard. The live sign-up is /register -> /api/auth/register.
// It now answers 410 Gone and writes nothing. The old code is in git history. Before this it returned 500 in
// production (a CommonJS handler in the Next pages router exports no default function).

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://geekfon.ai');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  return res.status(410).json({ error: 'This endpoint is retired. Sign in at https://geekfon.ai/login.' });
}
