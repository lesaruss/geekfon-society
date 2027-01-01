// GET /api/songs: RETIRED 2027-01-01 (error registry GFS-LEGACY-PAGES-API-500).
// It listed radio_tracks by GeekFon tier for the old static radio and dashboard pages. Those pages
// (public/radio.html, public/dashboard.html) are no longer reachable: cleanUrls sends /radio.html and
// /dashboard.html to the app router pages /radio and /dashboard, which use /api/radio/* and
// /api/songs/<id>/preview (app/api/songs/[id]/preview, not affected by this file).
// It now answers 410 Gone. The old code is in git history. Before this it returned 500 in production
// (a CommonJS handler in the Next pages router exports no default function).

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://geekfon.ai');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  return res.status(410).json({ error: 'This endpoint is retired. Listen at https://geekfon.ai/radio.' });
}
