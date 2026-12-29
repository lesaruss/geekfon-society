// gfs-once-store-status v14 (2026-12-29, Logan, GFS mobile launch, Path B). Store fill for com.lesaruss.geekfon,
// modeled on vegansexplore-app scripts/store-fill.mjs (the Dec 28 approved run). Runs server side so no key leaves Supabase.
// Actions (body.action):
//   status       read only: versions, submissions, builds, IAPs, listing, review detail, Play tracks and listing
//   fill_apple   listing text (version + app info localizations), review account and notes, attach the build, read age rating
//   fill_play    Play listing text and contact details (commits one edit)
//   shots_apple  replace the version's screenshots from public image URLs (body.shots: {APP_IPHONE_67: [url..], APP_IPAD_PRO_3GEN_129: [url..]})
//   shots_play   replace Play phone screenshots, feature graphic and icon from public URLs
//   release_play save versionCode body.versionCode as the draft production release (never-published apps take only a draft)
//   put_asset    (header x-asset-path) raw PNG bytes into the private bucket gfs-store-assets; shots_* take "sb:<path>" too
//   territory    set one territory available or not (body.code, body.available); China mainland off for 1.0
//   submit_apple add the version to a review submission and submit it (body.go must be true)
// The review account code is made here and kept in lesaruss_secrets (GFS_REVIEW_CODE); it is written into App Store
// Connect's review password and never returned.
import postgres from "npm:postgres@3.4.4";
const KEY_HASH = "b3daf04b93df6068f6cc484cc8298e45e2ce5e5eca3356b734dec6ec0e7ce91f";
const APP_ID = "6789909860";
const PKG = "com.lesaruss.geekfon";
const A = "https://api.appstoreconnect.apple.com";
const SB = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function sha(s: string) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
const b64u = (u: Uint8Array | string) => { const b = typeof u === "string" ? new TextEncoder().encode(u) : u; let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
function der(p: string) { const bin = atob(p.replace(/-----[A-Z ]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "")); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
async function sqlRun<T>(f: (sql: any) => Promise<T>): Promise<T> { const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false }); try { return await f(sql); } finally { await sql.end(); } }
// Store images: put_asset uploads raw bytes into the private bucket gfs-store-assets; "sb:<path>" reads them back.
const BUCKET = "gfs-store-assets";
async function putAsset(path: string, bytes: Uint8Array) {
  await fetch(`${SB}/storage/v1/bucket`, { method: "POST", headers: { Authorization: `Bearer ${SVC}`, apikey: SVC, "Content-Type": "application/json" }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }) });
  const r = await fetch(`${SB}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: { Authorization: `Bearer ${SVC}`, apikey: SVC, "Content-Type": "image/png", "x-upsert": "true" }, body: bytes });
  return { path, status: r.status, size: bytes.length };
}
async function getBytes(u: string): Promise<Uint8Array> {
  if (u.startsWith("sb:")) { const r = await fetch(`${SB}/storage/v1/object/${BUCKET}/${u.slice(3)}`, { headers: { Authorization: `Bearer ${SVC}`, apikey: SVC } }); if (!r.ok) throw new Error(`asset ${u} ${r.status}`); return new Uint8Array(await r.arrayBuffer()); }
  return new Uint8Array(await (await fetch(u)).arrayBuffer());
}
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
const patch = (url: string, t: string, type: string, id: string, attributes: Record<string, unknown>) =>
  call(url, t, { method: "PATCH", body: JSON.stringify({ data: { type, id, attributes } }) });

async function iosVersion(t: string) {
  const v = await call(`${A}/v1/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=5`, t);
  return (v.j.data || [])[0];
}

// ---------- the review account ----------
async function reviewAccount(email: string): Promise<{ code: string; created: boolean; userExists: boolean }> {
  const H = { apikey: SVC, Authorization: `Bearer ${SVC}`, "Content-Type": "application/json" };
  const ex = await (await fetch(`${SB}/rest/v1/rpc/get_auth_user_id_by_email`, { method: "POST", headers: H, body: JSON.stringify({ p_email: email }) })).json().catch(() => null);
  let created = false;
  if (!(typeof ex === "string" && ex)) {
    const r = await fetch(`${SB}/auth/v1/admin/users`, { method: "POST", headers: H, body: JSON.stringify({ email, email_confirm: true,
      app_metadata: { signup_brand: "geekfon-society", signup_brand_name: "GeekFon Society", signup_site: "geekfon.ai", signup_form: "app-review-account", signup_at: new Date().toISOString() },
      user_metadata: { name: "App Review" } }) });
    created = r.ok;
  }
  const code = await sqlRun(async (sql) => {
    const have: any[] = await sql`select value from lesaruss_secrets where key = 'GFS_REVIEW_CODE'`;
    if (have.length) { await sql`insert into lesaruss_secrets (key, value, description) values ('GFS_REVIEW_EMAIL', ${email}, 'GeekFon app review sign-in email (gfs-auth-verify fixed code account)') on conflict (key) do update set value = excluded.value, updated_at = now()`; return have[0].value as string; }
    const n = crypto.getRandomValues(new Uint32Array(2)); const c = String((n[0] % 90000000) + 10000000);
    await sql`insert into lesaruss_secrets (key, value, description) values ('GFS_REVIEW_CODE', ${c}, 'GeekFon app review fixed sign-in code; App Store Connect review password. Made 2026-12-29 by gfs-once-store-status.') on conflict (key) do update set value = excluded.value, updated_at = now()`;
    await sql`insert into lesaruss_secrets (key, value, description) values ('GFS_REVIEW_EMAIL', ${email}, 'GeekFon app review sign-in email (gfs-auth-verify fixed code account)') on conflict (key) do update set value = excluded.value, updated_at = now()`;
    return c;
  });
  const after = await (await fetch(`${SB}/rest/v1/rpc/get_auth_user_id_by_email`, { method: "POST", headers: H, body: JSON.stringify({ p_email: email }) })).json().catch(() => null);
  return { code, created, userExists: typeof after === "string" && !!after };
}

// Proves the account signs in through the live verify function, without returning the session.
async function reviewSignInWorks(email: string, code: string) {
  const r = await fetch(`${SB}/functions/v1/gfs-auth-verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code }) });
  const j = await r.json().catch(() => ({}));
  return r.ok && !!j.session?.access_token ? "WORKS" : `FAILS ${r.status} ${j.error || ""}`;
}

// ---------- Apple ----------
async function fillApple(L: any, buildVersion: string) {
  const s = await keys(); const t = await ascToken(s); const o: any = {};
  const ver = await iosVersion(t); if (!ver) return { error: "no iOS version" };
  o.version = { id: ver.id, version: ver.attributes.versionString, state: ver.attributes.appStoreState };
  // version localization (en-US)
  const loc = await call(`${A}/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`, t);
  const en = (loc.j.data || []).find((x: any) => x.attributes.locale === "en-US");
  if (en) {
    const r = await patch(`${A}/v1/appStoreVersionLocalizations/${en.id}`, t, "appStoreVersionLocalizations", en.id,
      { description: L.description, keywords: L.keywords, promotionalText: L.promo, supportUrl: L.supportUrl, marketingUrl: L.marketingUrl });
    o.versionText = r.ok ? "saved" : r.err;
  } else o.versionText = "no en-US localization";
  // app info localization: subtitle, privacy URL, name
  const infos = await call(`${A}/v1/apps/${APP_ID}/appInfos`, t);
  const info = (infos.j.data || []).find((x: any) => ["PREPARE_FOR_SUBMISSION", "REJECTED", "DEVELOPER_REJECTED", "WAITING_FOR_REVIEW"].includes(x.attributes.appStoreState || x.attributes.state)) || (infos.j.data || [])[0];
  if (info) {
    const il = await call(`${A}/v1/appInfos/${info.id}/appInfoLocalizations`, t);
    const ien = (il.j.data || []).find((x: any) => x.attributes.locale === "en-US");
    if (ien) { const r = await patch(`${A}/v1/appInfoLocalizations/${ien.id}`, t, "appInfoLocalizations", ien.id, { name: L.name, subtitle: L.subtitle, privacyPolicyUrl: L.privacyUrl }); o.appInfoText = r.ok ? "saved" : r.err; }
    const ar = await call(`${A}/v1/appInfos/${info.id}/ageRatingDeclaration`, t);
    o.ageRating = ar.ok ? ar.j.data?.attributes : ar.err;
    o.ageRatingId = ar.j.data?.id;
  }
  // copyright and release on approval
  const vr = await patch(`${A}/v1/appStoreVersions/${ver.id}`, t, "appStoreVersions", ver.id, { copyright: L.copyright, releaseType: "AFTER_APPROVAL" });
  o.versionAttrs = vr.ok ? "saved" : vr.err;
  // build
  const bl = await call(`${A}/v1/builds?filter[app]=${APP_ID}&filter[version]=${encodeURIComponent(buildVersion)}&limit=5`, t);
  const build = (bl.j.data || []).find((x: any) => x.attributes.processingState === "VALID" && !x.attributes.expired);
  if (build) {
    const enc = await call(`${A}/v1/builds/${build.id}`, t);
    o.buildEncryption = enc.j.data?.attributes?.usesNonExemptEncryption;
    const r = await call(`${A}/v1/appStoreVersions/${ver.id}/relationships/build`, t, { method: "PATCH", body: JSON.stringify({ data: { type: "builds", id: build.id } }) });
    o.build = r.ok ? `attached ${buildVersion} (${build.id})` : r.err;
  } else o.build = `build ${buildVersion} not VALID or expired`;
  // review account and details
  const acct = await reviewAccount(L.reviewAccount);
  o.reviewAccount = { email: L.reviewAccount, userCreated: acct.created, userExists: acct.userExists, signIn: await reviewSignInWorks(L.reviewAccount, acct.code) };
  const rd = await call(`${A}/v1/appStoreVersions/${ver.id}/appStoreReviewDetail`, t);
  const attrs = { contactFirstName: L.contactFirstName, contactLastName: L.contactLastName, contactEmail: L.contactEmail, demoAccountRequired: true, demoAccountName: L.reviewAccount, demoAccountPassword: acct.code, notes: L.reviewNotes };
  if (rd.j.data) { const r = await patch(`${A}/v1/appStoreReviewDetails/${rd.j.data.id}`, t, "appStoreReviewDetails", rd.j.data.id, attrs); o.reviewDetail = r.ok ? "saved" : r.err; }
  else { const r = await call(`${A}/v1/appStoreReviewDetails`, t, { method: "POST", body: JSON.stringify({ data: { type: "appStoreReviewDetails", attributes: attrs, relationships: { appStoreVersion: { data: { type: "appStoreVersions", id: ver.id } } } } }) }); o.reviewDetail = r.ok ? "created" : r.err; }
  return o;
}

async function ageRating(fields: Record<string, unknown>) {
  const s = await keys(); const t = await ascToken(s);
  const infos = await call(`${A}/v1/apps/${APP_ID}/appInfos`, t);
  const info = (infos.j.data || [])[0];
  const ar = await call(`${A}/v1/appInfos/${info.id}/ageRatingDeclaration`, t);
  const r = await patch(`${A}/v1/ageRatingDeclarations/${ar.j.data.id}`, t, "ageRatingDeclarations", ar.j.data.id, fields);
  const after = await call(`${A}/v1/appInfos/${info.id}/ageRatingDeclaration`, t);
  return { saved: r.ok ? "saved" : r.err, now: after.j.data?.attributes };
}

async function md5hex(u: Uint8Array) { const { createHash } = await import("node:crypto"); return createHash("md5").update(u).digest("hex"); }

async function shotsApple(shots: Record<string, string[]>) {
  const s = await keys(); const t = await ascToken(s); const o: any = {};
  const ver = await iosVersion(t);
  const loc = await call(`${A}/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`, t);
  const en = (loc.j.data || []).find((x: any) => x.attributes.locale === "en-US");
  const sets = await call(`${A}/v1/appStoreVersionLocalizations/${en.id}/appScreenshotSets?include=appScreenshots&limit=50`, t);
  for (const [type, urls] of Object.entries(shots)) {
    const r: any = { uploaded: [] };
    let set = (sets.j.data || []).find((x: any) => x.attributes.screenshotDisplayType === type);
    if (!set) {
      const c = await call(`${A}/v1/appScreenshotSets`, t, { method: "POST", body: JSON.stringify({ data: { type: "appScreenshotSets", attributes: { screenshotDisplayType: type }, relationships: { appStoreVersionLocalization: { data: { type: "appStoreVersionLocalizations", id: en.id } } } } }) });
      if (!c.ok) { o[type] = "set create " + c.err; continue; }
      set = c.j.data;
    } else {
      const old = await call(`${A}/v1/appScreenshotSets/${set.id}/appScreenshots?limit=20`, t);
      for (const x of (old.j.data || [])) await call(`${A}/v1/appScreenshots/${x.id}`, t, { method: "DELETE" });
      r.removed = (old.j.data || []).length;
    }
    for (let i = 0; i < urls.length; i++) {
      const bytes = await getBytes(urls[i]);
      const fileName = `${type.toLowerCase()}-${i + 1}.png`;
      const res = await call(`${A}/v1/appScreenshots`, t, { method: "POST", body: JSON.stringify({ data: { type: "appScreenshots", attributes: { fileName, fileSize: bytes.length }, relationships: { appScreenshotSet: { data: { type: "appScreenshotSets", id: set.id } } } } }) });
      if (!res.ok) { r.uploaded.push(`${fileName}: reserve ${res.err}`); continue; }
      for (const op of res.j.data.attributes.uploadOperations || []) {
        const part = bytes.slice(op.offset, op.offset + op.length);
        const h: Record<string, string> = {}; for (const x of op.requestHeaders || []) h[x.name] = x.value;
        await fetch(op.url, { method: op.method, headers: h, body: part });
      }
      const done = await patch(`${A}/v1/appScreenshots/${res.j.data.id}`, t, "appScreenshots", res.j.data.id, { uploaded: true, sourceFileChecksum: await md5hex(bytes) });
      r.uploaded.push(`${fileName}: ${done.ok ? "ok" : done.err}`);
    }
    // other old sets (e.g. the July 6.5 inch set) are removed so only the new ones show
    o[type] = r;
  }
  if (Object.keys(shots).length) {
    for (const x of (sets.j.data || [])) if (!shots[x.attributes.screenshotDisplayType]) { const d = await call(`${A}/v1/appScreenshotSets/${x.id}`, t, { method: "DELETE" }); o[`removedSet_${x.attributes.screenshotDisplayType}`] = d.ok ? "deleted" : d.err; }
  }
  await new Promise((r) => setTimeout(r, 4000));
  const after = await call(`${A}/v1/appStoreVersionLocalizations/${en.id}/appScreenshotSets?include=appScreenshots&limit=50`, t);
  o.after = (after.j.data || []).map((x: any) => ({ type: x.attributes.screenshotDisplayType, count: (x.relationships?.appScreenshots?.data || []).length }));
  o.states = (after.j.included || []).map((x: any) => x.attributes?.assetDeliveryState?.state);
  return o;
}

async function submitApple(go: boolean) {
  const s = await keys(); const t = await ascToken(s); const o: any = {};
  const ver = await iosVersion(t);
  o.version = { id: ver.id, state: ver.attributes.appStoreState };
  const subs = await call(`${A}/v1/reviewSubmissions?filter[app]=${APP_ID}&filter[platform]=IOS&limit=10`, t);
  o.submissions = (subs.j.data || []).map((x: any) => ({ id: x.id, state: x.attributes.state }));
  if (!go) return o;
  let sub = (subs.j.data || []).find((x: any) => ["READY_FOR_REVIEW"].includes(x.attributes.state));
  if (!sub) {
    const c = await call(`${A}/v1/reviewSubmissions`, t, { method: "POST", body: JSON.stringify({ data: { type: "reviewSubmissions", attributes: { platform: "IOS" }, relationships: { app: { data: { type: "apps", id: APP_ID } } } } }) });
    if (!c.ok) return { ...o, error: "create submission " + c.err };
    sub = c.j.data;
  }
  const item = await call(`${A}/v1/reviewSubmissionItems`, t, { method: "POST", body: JSON.stringify({ data: { type: "reviewSubmissionItems", relationships: { reviewSubmission: { data: { type: "reviewSubmissions", id: sub.id } }, appStoreVersion: { data: { type: "appStoreVersions", id: ver.id } } } } }) });
  o.item = item.ok ? "added" : item.err;
  const sm = await patch(`${A}/v1/reviewSubmissions/${sub.id}`, t, "reviewSubmissions", sub.id, { submitted: true });
  o.submit = sm.ok ? `submitted ${sub.id}` : sm.err;
  const st = await call(`${A}/v1/reviewSubmissions/${sub.id}`, t); o.state = st.j.data?.attributes?.state;
  return o;
}

// China mainland needs government AI and security filings (App Compliance page) that GeekFon does not have: turn the territory off.
async function territory(code: string, available: boolean) {
  const s = await keys(); const t = await ascToken(s); const o: any = {};
  const av = await call(`${A}/v1/apps/${APP_ID}/appAvailabilityV2`, t);
  if (!av.ok) return { error: "availability " + av.err };
  let next: string | null = `${A}/v2/appAvailabilities/${av.j.data.id}/territoryAvailabilities?include=territory&limit=200`; let ta: any = null;
  while (next && !ta) { const r = await call(next, t); ta = (r.j.data || []).find((x: any) => x.relationships?.territory?.data?.id === code); next = ta ? null : r.j.links?.next || null; }
  if (!ta) return { error: `territory ${code} not found` };
  o.before = ta.attributes;
  const r = await patch(`${A}/v1/territoryAvailabilities/${ta.id}`, t, "territoryAvailabilities", ta.id, { available });
  o.saved = r.ok ? "saved" : r.err;
  const a = await call(`${A}/v1/territoryAvailabilities/${ta.id}`, t); o.after = a.j.data?.attributes;
  return o;
}

// ---------- Play ----------
async function playEdit(work: (B: string, id: string, t: string, o: any) => Promise<void>) {
  const s = await keys(); const t = await playToken(s);
  const B = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`;
  const e = await call(`${B}/edits`, t, { method: "POST", body: "{}" }); if (!e.ok) return { error: "edit " + e.err };
  const o: any = {};
  await work(B, e.j.id, t, o);
  const v = await call(`${B}/edits/${e.j.id}:validate`, t, { method: "POST", body: "{}" }); o.validate = v.ok ? "ok" : v.err;
  if (v.ok) { const c = await call(`${B}/edits/${e.j.id}:commit`, t, { method: "POST", body: "{}" }); o.commit = c.ok ? "committed" : c.err; }
  else await call(`${B}/edits/${e.j.id}`, t, { method: "DELETE" });
  return o;
}
async function fillPlay(L: any) {
  return playEdit(async (B, id, t, o) => {
    const l = await call(`${B}/edits/${id}/listings/en-US`, t, { method: "PUT", body: JSON.stringify({ language: "en-US", title: L.name, shortDescription: L.short, fullDescription: L.description }) });
    o.listing = l.ok ? "saved" : l.err;
    const d = await call(`${B}/edits/${id}/details`, t, { method: "PUT", body: JSON.stringify({ defaultLanguage: "en-US", contactEmail: L.contactEmail, contactWebsite: L.marketingUrl }) });
    o.details = d.ok ? "saved" : d.err;
  });
}
async function shotsPlay(b: any) {
  return playEdit(async (B, id, t, o) => {
    const U = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PKG}/edits/${id}/listings/en-US`;
    const put = async (kind: string, urls: string[]) => {
      await call(`${B}/edits/${id}/listings/en-US/${kind}`, t, { method: "DELETE" });
      const res: string[] = [];
      for (const u of urls) {
        const bytes = await getBytes(u);
        const r = await fetch(`${U}/${kind}?uploadType=media`, { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "image/png" }, body: bytes });
        res.push(r.ok ? "ok" : `${r.status} ${(await r.text()).slice(0, 200)}`);
      }
      o[kind] = res;
    };
    if (b.phone) await put("phoneScreenshots", b.phone);
    if (b.feature) await put("featureGraphic", [b.feature]);
    if (b.icon) await put("icon", [b.icon]);
  });
}
async function releasePlay(versionCode: string, notes: string) {
  return playEdit(async (B, id, t, o) => {
    const r = await call(`${B}/edits/${id}/tracks/production`, t, { method: "PUT", body: JSON.stringify({ track: "production", releases: [{ name: `1.0 (${versionCode})`, versionCodes: [versionCode], status: "draft", releaseNotes: [{ language: "en-US", text: notes }] }] }) });
    o.production = r.ok ? r.j : r.err;
  });
}

async function status() {
  const s = await keys(); const t = await ascToken(s); const o: any = {};
  const ver = await iosVersion(t);
  o.version = ver ? { id: ver.id, version: ver.attributes.versionString, state: ver.attributes.appStoreState, build: null } : null;
  if (ver) { const b = await call(`${A}/v1/appStoreVersions/${ver.id}/build`, t); o.version.build = b.j.data ? `${b.j.data.attributes.version} ${b.j.data.attributes.processingState}` : null; }
  const subs = await call(`${A}/v1/reviewSubmissions?filter[app]=${APP_ID}&limit=10`, t);
  o.submissions = (subs.j.data || []).map((x: any) => ({ id: x.id, state: x.attributes.state, submitted: x.attributes.submittedDate }));
  const b = await call(`${A}/v1/builds?filter[app]=${APP_ID}&limit=5&sort=-uploadedDate`, t);
  o.builds = (b.j.data || []).map((x: any) => `${x.attributes.version} ${x.attributes.processingState}${x.attributes.expired ? " expired" : ""}`);
  return o;
}

Deno.serve(async (req) => {
  if (await sha(req.headers.get("x-run-key") || "") !== KEY_HASH) return new Response("no", { status: 403 });
  const ap = req.headers.get("x-asset-path");
  if (ap) { if (!/^[a-z0-9/_.-]+\.png$/.test(ap)) return new Response("bad path", { status: 400 }); return Response.json(await putAsset(ap, new Uint8Array(await req.arrayBuffer()))); }
  const b = await req.json().catch(() => ({}));
  let out: any;
  try {
    switch (b.action) {
      case "fill_apple": out = await fillApple(b.listing, String(b.build || "15")); break;
      case "age_rating": out = await ageRating(b.fields || {}); break;
      case "fill_play": out = await fillPlay(b.listing); break;
      case "shots_apple": out = await shotsApple(b.shots || {}); break;
      case "shots_play": out = await shotsPlay(b); break;
      case "release_play": out = await releasePlay(String(b.versionCode), String(b.notes || "GeekFon Society 1.0")); break;
      case "territory": out = await territory(String(b.code || "CHN"), b.available === true); break;
      case "submit_apple": out = await submitApple(b.go === true); break;
      default: out = await status();
    }
  } catch (e) { out = { error: String(e) }; }
  return new Response(JSON.stringify(out, null, 1), { headers: { "Content-Type": "application/json" } });
});
