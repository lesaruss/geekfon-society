// Where a request comes from, city level, from Vercel's edge headers (2026-12-17, Sean: "like how
// podcasts... see geographically where these people are listening"). The IP address itself is never
// read or stored. Empty off Vercel (local dev).
export type Geo = { country: string | null; region: string | null; city: string | null };

const clean = (v: string | null, max: number) => {
  if (!v) return null;
  try { v = decodeURIComponent(v); } catch { /* keep as sent */ }
  v = v.trim();
  return v ? v.slice(0, max) : null;
};

export function geoFrom(req: Request): Geo {
  const h = req.headers;
  return {
    country: clean(h.get("x-vercel-ip-country"), 2),
    region: clean(h.get("x-vercel-ip-country-region"), 10),
    city: clean(h.get("x-vercel-ip-city"), 80),
  };
}
