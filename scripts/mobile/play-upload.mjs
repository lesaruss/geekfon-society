// Uploads an Android App Bundle to Google Play internal testing (no dependencies).
// Usage: node scripts/mobile/play-upload.mjs <service-account.json> <app.aab> <versionName>
// Exit 0 on success. Prints only non-secret status lines.
import { readFileSync } from "node:fs";
import { createSign } from "node:crypto";

const [saPath, aabPath, versionName] = process.argv.slice(2);
const PKG = "com.lesaruss.geekfon";
const sa = JSON.parse(readFileSync(saPath, "utf8"));
const b64url = (b) => Buffer.from(b).toString("base64url");

async function token() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const c = b64url(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3000 }));
  const sig = createSign("RSA-SHA256").update(`${h}.${c}`).sign(sa.private_key).toString("base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${h}.${c}.${sig}` });
  const j = await r.json();
  if (!j.access_token) throw new Error(`token ${r.status}`);
  return j.access_token;
}

const t = await token();
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`;
const H = { Authorization: `Bearer ${t}` };
async function call(url, init = {}) {
  const r = await fetch(url, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(`${r.status} ${j?.error?.message || ""}`); e.status = r.status; e.msg = j?.error?.message || ""; throw e; }
  return j;
}

const edit = await call(`${API}/edits`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
console.log(`edit opened`);
const up = await call(`https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PKG}/edits/${edit.id}/bundles?uploadType=media`, {
  method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: readFileSync(aabPath),
});
console.log(`bundle uploaded, versionCode ${up.versionCode}`);

async function setTrack(status) {
  return call(`${API}/edits/${edit.id}/tracks/internal`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ track: "internal", releases: [{ name: `${versionName} (${up.versionCode})`, versionCodes: [String(up.versionCode)], status,
      releaseNotes: [{ language: "en-US", text: `GeekFon Society ${versionName} (${up.versionCode}) internal test build.` }] }] }),
  });
}
let status = "completed";
try { await setTrack(status); } catch (e) {
  // A Play app that has never been published only accepts draft releases.
  if (/draft/i.test(e.msg)) { status = "draft"; await setTrack(status); } else throw e;
}
await call(`${API}/edits/${edit.id}:commit`, { method: "POST" });
console.log(`internal testing release ${status}, versionCode ${up.versionCode}`);
