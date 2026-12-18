// gfs-ci-keys: hands store keys to the GeekFon mobile build workflow, and nobody else.
// (2026-12-14, GeekFon app to TestFlight and Play internal testing.)
//
// Trust: the caller sends the GitHub Actions OIDC token for its job. We verify it against
// GitHub's published keys and only answer when it was minted for
// lesaruss/geekfon-society running .github/workflows/mobile.yml. No shared secret exists,
// so nothing is pasted into GitHub and nothing enters a chat transcript.
//
// Actions (JSON body {action}):
//   get              -> App Store Connect key, Play service account, Android upload key (if saved)
//   save_upload_key  -> stores the Android upload keystore the first time CI makes one (never overwrites)
//   save_ios_cert    -> stores the Apple Distribution certificate (p12) the first time CI makes one (never overwrites)
//   log              -> writes a stream_events row with the build outcome
import postgres from "npm:postgres@3.4.4";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const REPO = "lesaruss/geekfon-society";
const WORKFLOW = `${REPO}/.github/workflows/mobile.yml@`;
const AUDIENCE = "gfs-ci-keys";
const JWKS = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  let claims: Record<string, unknown>;
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: "https://token.actions.githubusercontent.com",
      audience: AUDIENCE,
    });
    claims = payload as Record<string, unknown>;
  } catch {
    return json({ error: "untrusted caller" }, 401);
  }
  if (claims.repository !== REPO || !String(claims.job_workflow_ref || claims.workflow_ref || "").startsWith(WORKFLOW)) {
    return json({ error: "wrong repository or workflow" }, 403);
  }

  const body = await req.json().catch(() => ({}));
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false });
  try {
    if (body.action === "get") {
      const rows = await sql`select key, value from lesaruss_secrets where key in
        ('ASC_API_KEY_P8','ASC_KEY_ID','ASC_ISSUER_ID','APPLE_TEAM_ID','GOOGLE_PLAY_SERVICE_JSON',
         'GFS_ANDROID_UPLOAD_KEYSTORE_B64','GFS_ANDROID_UPLOAD_PASSWORD',
         'GFS_IOS_DIST_P12_B64','GFS_IOS_DIST_P12_PASSWORD','GFS_IOS_DIST_CERT_ID')`;
      const s: Record<string, string> = Object.fromEntries(rows.map((r: any) => [r.key, r.value]));
      return json({
        asc_p8: s.ASC_API_KEY_P8 ?? null,
        asc_key_id: s.ASC_KEY_ID ?? null,
        asc_issuer_id: s.ASC_ISSUER_ID ?? null,
        apple_team_id: s.APPLE_TEAM_ID ?? null,
        play_json: s.GOOGLE_PLAY_SERVICE_JSON ?? null,
        upload_keystore_b64: s.GFS_ANDROID_UPLOAD_KEYSTORE_B64 ?? null,
        upload_password: s.GFS_ANDROID_UPLOAD_PASSWORD ?? null,
        ios_p12_b64: s.GFS_IOS_DIST_P12_B64 ?? null,
        ios_p12_password: s.GFS_IOS_DIST_P12_PASSWORD ?? null,
        ios_cert_id: s.GFS_IOS_DIST_CERT_ID ?? null,
      });
    }
    if (body.action === "save_upload_key") {
      if (typeof body.keystore_b64 !== "string" || typeof body.password !== "string" || body.keystore_b64.length < 500) {
        return json({ error: "keystore_b64 and password required" }, 400);
      }
      const ins = await sql`insert into lesaruss_secrets (key, value, description, updated_at)
        select 'GFS_ANDROID_UPLOAD_KEYSTORE_B64', ${body.keystore_b64},
          'GeekFon Android upload keystore (base64 PKCS12, alias upload). Made by CI run ' || ${String(claims.run_id)} || '. Keep forever: Play needs it for every update.', now()
        where not exists (select 1 from lesaruss_secrets where key = 'GFS_ANDROID_UPLOAD_KEYSTORE_B64')
        returning key`;
      if (ins.length) {
        await sql`insert into lesaruss_secrets (key, value, description, updated_at)
          values ('GFS_ANDROID_UPLOAD_PASSWORD', ${body.password}, 'Store and key password for GFS_ANDROID_UPLOAD_KEYSTORE_B64.', now())
          on conflict (key) do nothing`;
      }
      return json({ saved: ins.length > 0 });
    }
    if (body.action === "save_ios_cert") {
      if (typeof body.p12_b64 !== "string" || typeof body.password !== "string" || typeof body.cert_id !== "string" || body.p12_b64.length < 500) {
        return json({ error: "p12_b64, password and cert_id required" }, 400);
      }
      const ins = await sql`insert into lesaruss_secrets (key, value, description, updated_at)
        select 'GFS_IOS_DIST_P12_B64', ${body.p12_b64},
          'GeekFon iOS Apple Distribution certificate + key (base64 p12). Made by CI run ' || ${String(claims.run_id)} || ' through the App Store Connect API.', now()
        where not exists (select 1 from lesaruss_secrets where key = 'GFS_IOS_DIST_P12_B64')
        returning key`;
      if (ins.length) {
        await sql`insert into lesaruss_secrets (key, value, description, updated_at) values
          ('GFS_IOS_DIST_P12_PASSWORD', ${body.password}, 'Password for GFS_IOS_DIST_P12_B64.', now()),
          ('GFS_IOS_DIST_CERT_ID', ${body.cert_id}, 'App Store Connect certificate id of GFS_IOS_DIST_P12_B64.', now())
          on conflict (key) do nothing`;
      }
      return json({ saved: ins.length > 0 });
    }
    if (body.action === "log") {
      const summary = String(body.summary || "").slice(0, 1500);
      await sql`insert into stream_events (timestamp, owner, station, session_id, summary, keywords, status, context_link)
        values (now(), 'Logan', 'geekfon', ${"ci-" + String(claims.run_id)}, ${summary},
          ${["geekfon-app", "mobile-ci", String(body.platform || "")]}, ${["completed", "in_progress", "blocked"].includes(String(body.status)) ? String(body.status) : "completed"},
          ${`https://github.com/${REPO}/actions/runs/${claims.run_id}`})`;
      return json({ logged: true });
    }
    return json({ error: "unknown action" }, 400);
  } finally {
    await sql.end();
  }
});
