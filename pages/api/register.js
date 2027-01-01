// POST /api/register: RETIRED 2027-01-01 (Form Guard, canon-form-guard-standard; register row
// geekfon-api-register-pages-api-register-js at https://hq.lesaruss.ai/new/formguard).
// This legacy route wrote gfs_pending_profiles and sent a magic link with no bot checks. The live sign-up is
// /register -> /api/auth/register -> gfs-auth-email (register), guarded with BotID since 2026-12-28 (PR 28).
// No page in this repo called it and Vercel showed no requests to it from 2026-12-03 to 2027-01-01.
// It now answers 410 Gone and writes nothing. The old code is in git history. Before this it already returned 500 in
// production (a CommonJS handler in the Next pages router), so it could not create anything.

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://geekfon.ai');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  return res.status(410).json({ error: 'This sign-up has moved. Please join at https://geekfon.ai/register.' });
}
