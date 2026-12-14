// iOS signing for CI without Apple's cloud signing (the API key has no cloud
// signing permission). Uses the App Store Connect API to:
//   cert    <p8> <kid> <iss> <csr.pem> <out.cer>   create an Apple Distribution certificate from a CSR
//   profile <p8> <kid> <iss> <certId> <out.mobileprovision>   (re)create the App Store profile
// Prints only ids and names. No dependencies. 2026-12-14.
import { readFileSync, writeFileSync } from "node:fs";
import { createPrivateKey, sign } from "node:crypto";

const [cmd, p8Path, kid, iss, a, b] = process.argv.slice(2);
const BUNDLE_ID_RESOURCE = "8VJ3635G8P"; // com.lesaruss.geekfon
const PROFILE_NAME = "GeekFon App Store CI";
const A = "https://api.appstoreconnect.apple.com";

function token() {
  const key = createPrivateKey(readFileSync(p8Path, "utf8"));
  const now = Math.floor(Date.now() / 1000);
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = `${enc({ alg: "ES256", kid, typ: "JWT" })}.${enc({ iss, iat: now, exp: now + 900, aud: "appstoreconnect-v1" })}`;
  const sig = sign("sha256", Buffer.from(head), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return `${head}.${sig}`;
}
const T = token();
async function api(path, init = {}) {
  const r = await fetch(A + path, { ...init, headers: { Authorization: `Bearer ${T}`, "Content-Type": "application/json", ...(init.headers || {}) } });
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${path}: ${(j.errors || []).map((e) => e.detail || e.title).join("; ")}`);
  return j;
}

if (cmd === "cert") {
  const csr = readFileSync(a, "utf8");
  const j = await api("/v1/certificates", {
    method: "POST",
    body: JSON.stringify({ data: { type: "certificates", attributes: { certificateType: "DISTRIBUTION", csrContent: csr } } }),
  });
  writeFileSync(b, Buffer.from(j.data.attributes.certificateContent, "base64"));
  console.log(`certificate ${j.data.id} expires ${j.data.attributes.expirationDate}`);
  writeFileSync(b + ".id", j.data.id);
} else if (cmd === "profile") {
  const certId = a;
  const old = await api(`/v1/profiles?filter[name]=${encodeURIComponent(PROFILE_NAME)}&limit=20`);
  for (const p of old.data || []) { await api(`/v1/profiles/${p.id}`, { method: "DELETE" }); console.log(`removed old profile ${p.id}`); }
  const j = await api("/v1/profiles", {
    method: "POST",
    body: JSON.stringify({ data: { type: "profiles", attributes: { name: PROFILE_NAME, profileType: "IOS_APP_STORE" },
      relationships: { bundleId: { data: { type: "bundleIds", id: BUNDLE_ID_RESOURCE } }, certificates: { data: [{ type: "certificates", id: certId }] } } } }),
  });
  writeFileSync(b, Buffer.from(j.data.attributes.profileContent, "base64"));
  console.log(`profile ${j.data.id} "${PROFILE_NAME}" uuid ${j.data.attributes.uuid}`);
  writeFileSync(b + ".uuid", j.data.attributes.uuid);
} else {
  console.error("usage: cert|profile ...");
  process.exit(2);
}
