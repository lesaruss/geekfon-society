// gfs-store-review-status v1 (2027-01-01, Logan, GFS 1). Read only: App Store version/review state and Play production track.
// Keys stay server side (lesaruss_secrets). Gate: sha256 of x-run-key.
import postgres from "npm:postgres@3.4.4";
const KEY_HASH = "20199bc13dccb85a6d7c5df38bbd80ab459f0afd177efeed48e65e1a68074580";
const APP_ID = "6789909860";
const PKG = "com.lesaruss.geekfon";
const A = "https://api.appstoreconnect.apple.com";
async function sha(s: string) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
const b64u = (u: Uint8Array | string) => { const b = typeof u === "string" ? new TextEncoder().encode(u) : u; let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
function der(p: string) { const bin = atob(p.replace(/-----[A-Z ]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "")); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
async function sqlRun<T>(f: (sql: any) => Promise<T>): Promise<T> { const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false }); try { return await f(sql); } finally { await sql.end(); } }
async function keys() {
  const rows: any[] = await sqlRun((sql) => sql`select key, value from lesaruss_secrets where key in ('ASC_API_KEY_P8','ASC_KEY_ID','ASC_ISSUER_ID','GOOGLE_PLAY_SERVICE_JSON')`);
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, string>;
}
async function ascToken(s: Record<string, string>) {
  const key = await crypto.subtle.importKey("pkcs8", der(s.ASC_API_KEY_P8), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: "ES256", kid: s.ASC_KEY_ID, typ: "JWT" })); const c = b64u(JSON.stringify({ iss: s.ASC_ISSUER_ID, iat: now, exp: now + 1100, aud: "appstoreconnect-v1" }));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`${h}.${c}`)));
  return `${h}.${c}.${b64u(sig)}`;
}
async function playToken(s: Record<string, string>) {
  const sa = JSON.parse(s.GOOGLE_PLAY_SERVICE_JSON);
  const key = await crypto.subtle.importKey("pkcs8", der(sa.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" })); const c = b64u(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3000 }));
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${h}.${c}`)));
  return (await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${h}.${c}.${b64u(sig)}` })).json()).access_token as string;
}
async function call(url: string, tok: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json", ...(init.headers || {}) } });
  let j: any = {}; try { j = await r.json(); } catch { /* empty */ }
  return { ok: r.ok, status: r.status, j, err: r.ok ? null : (j.errors?.map((e: any) => `${e.code}: ${e.detail || e.title}${e.meta?.associatedErrors ? " " + JSON.stringify(e.meta.associatedErrors) : ""}`).join("; ") || j.error?.message || String(r.status)) };
}
async function iosVersion(t: string) {
  const v = await call(`${A}/v1/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=5`, t);
  return (v.j.data || [])[0];
}
async function status() {
  const s = await keys(); const o: any = {};
  const t = await ascToken(s);
  const ver = await iosVersion(t);
  o.ios = ver ? { version: ver.attributes.versionString, state: ver.attributes.appStoreState, created: ver.attributes.createdDate } : null;
  const subs = await call(`${A}/v1/reviewSubmissions?filter[app]=${APP_ID}&limit=5`, t);
  o.ios_submissions = (subs.j.data || []).map((x: any) => ({ state: x.attributes.state, submitted: x.attributes.submittedDate, platform: x.attributes.platform }));
  try {
    const pt = await playToken(s); const P = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`;
    const e = await call(`${P}/edits`, pt, { method: "POST", body: "{}" });
    if (e.ok) { const tr = await call(`${P}/edits/${e.j.id}/tracks/production`, pt); o.play_production = tr.j.releases || tr.err; await call(`${P}/edits/${e.j.id}`, pt, { method: "DELETE" }); }
    else o.play_production = e.err;
  } catch (x) { o.play_production = String(x); }
  return o;
}
Deno.serve(async (req) => {
  if (await sha(req.headers.get("x-run-key") || "") !== KEY_HASH) return new Response("no", { status: 403 });
  try { return Response.json(await status()); } catch (x) { return Response.json({ error: String(x) }, { status: 500 }); }
});
