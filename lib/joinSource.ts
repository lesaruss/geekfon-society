// Join source (?src=), GFS Session 4, 2026-12-18. Where an application or a New Finds submission came
// from, so the launch scorecard (gfs_join_sources in migration 20261218_gfs_discovery_engine.sql) can
// count joins by source. Any page can carry it: geekfon.ai/apply?src=tiktok, geekfon.ai/?src=ucf.
// utm_source is used when there is no src. The last source seen is kept on the device for 30 days
// (RadioShell calls rememberSource on every page), then sent with the Apply and New Finds forms.

const KEY = "gfs_src";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Lowercase letters, digits, - and _, up to 40 characters; anything else becomes null. */
export function cleanSource(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase().replace(/[\s.]+/g, "-").replace(/[^a-z0-9_-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return s || null;
}

/** Save ?src= (or utm_source) from the current address, if there is one. Browser only. */
export function rememberSource(): void {
  try {
    const u = new URL(window.location.href);
    const s = cleanSource(u.searchParams.get("src") || u.searchParams.get("utm_source"));
    if (s) localStorage.setItem(KEY, JSON.stringify({ s, at: Date.now() }));
  } catch { /* storage blocked */ }
}

/** The source to send with a form: the current address first, then the one kept on this device. */
export function joinSource(): string | null {
  try {
    const u = new URL(window.location.href);
    const here = cleanSource(u.searchParams.get("src") || u.searchParams.get("utm_source"));
    if (here) return here;
    const kept = JSON.parse(localStorage.getItem(KEY) || "null") as { s?: string; at?: number } | null;
    if (kept?.s && typeof kept.at === "number" && Date.now() - kept.at < TTL_MS) return cleanSource(kept.s);
  } catch { /* storage blocked */ }
  return null;
}
