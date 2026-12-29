import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// gfs-auth-verify v9 (2026-12-29, Logan, GFS mobile launch). v8 plus the App Review sign-in:
// the store reviewer cannot read our email, so the one review account (lesaruss_secrets GFS_REVIEW_EMAIL)
// signs in with a fixed code (GFS_REVIEW_CODE) that App Store Connect holds as the review password.
// Only that account; every other email still verifies against Supabase Auth's emailed code.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SVC = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };

function json(d: unknown, status = 200) {
  return new Response(JSON.stringify(d), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

async function getSecret(key: string): Promise<string | null> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/lesaruss_secrets?key=eq.${key}&select=value`, { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
  const d = await r.json().catch(() => []);
  return d?.[0]?.value || null;
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

// The review account's code: when it matches, mint a fresh one-time code server side and use that.
async function reviewToken(email: string, code: string): Promise<string | null> {
  const reviewEmail = (await getSecret('GFS_REVIEW_EMAIL') || '').toLowerCase().trim();
  if (!reviewEmail || email !== reviewEmail) return null;
  const reviewCode = await getSecret('GFS_REVIEW_CODE');
  if (!reviewCode || !sameText(code, reviewCode)) return null;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, {
    method: 'POST', headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'magiclink', email }),
  });
  const d = await r.json().catch(() => ({}));
  return d.email_otp || d.properties?.email_otp || null;
}

// Companion to gfs-auth-email: that function mints the 8-digit email OTP via
// Supabase Auth's admin/generate_link and emails it. This function verifies
// what the user typed against Supabase Auth directly (no separate code store
// needed - Supabase Auth is the source of truth for the code), then on first
// successful sign-in promotes any staged gfs_pending_profiles row (written by
// gfs-auth-email in register mode) into a real gfs_members row. Previously
// this function did not exist at all, which is why every registration and
// login attempt failed after the code screen - confirmed via list_edge_functions
// on 2026-07-23.
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const { email, code } = await req.json();
    if (!email || !code) return json({ error: 'Email and code are required' }, 400);
    const cleanEmail = String(email).toLowerCase().trim();
    const typed = String(code).trim();
    const token = (await reviewToken(cleanEmail, typed)) || typed;

    const verifyRes = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: 'POST',
      headers: { apikey: ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, token, type: 'email' }),
    });
    const verifyData = await verifyRes.json();
    if (!verifyRes.ok || !verifyData.access_token) {
      return json({ error: verifyData.error_description || verifyData.msg || 'Invalid or expired code' }, 401);
    }

    const userId = verifyData.user?.id;

    if (userId) {
      try {
        const existing = await fetch(`${SUPABASE_URL}/rest/v1/gfs_members?user_id=eq.${userId}&select=id`, {
          headers: { apikey: SVC, Authorization: `Bearer ${SVC}` },
        }).then((r) => r.json());

        if (!existing?.length) {
          const pendingList = await fetch(
            `${SUPABASE_URL}/rest/v1/gfs_pending_profiles?email=eq.${encodeURIComponent(cleanEmail)}&select=*&order=created_at.desc&limit=1`,
            { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } }
          ).then((r) => r.json());
          const pending = pendingList?.[0];

          await fetch(`${SUPABASE_URL}/rest/v1/gfs_members`, {
            method: 'POST',
            headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            body: JSON.stringify({
              user_id: userId,
              tier: pending?.tier || 'free',
              name: pending?.name || null,
              dob: pending?.dob || null,
              tos_agreed_at: pending?.tos_agreed_at || new Date().toISOString(),
              is_minor: pending?.is_minor || false,
              tier_source: 'stripe',
            }),
          });

          if (pending?.id) {
            await fetch(`${SUPABASE_URL}/rest/v1/gfs_pending_profiles?id=eq.${pending.id}`, {
              method: 'DELETE',
              headers: { apikey: SVC, Authorization: `Bearer ${SVC}` },
            }).catch(() => {});
          }
        }
      } catch (e) {
        console.error('[gfs-auth-verify] member provisioning failed', e);
        // Don't fail the whole sign-in over provisioning - the user is authenticated either way.
      }
    }

    return json({
      session: {
        access_token: verifyData.access_token,
        refresh_token: verifyData.refresh_token,
        user: verifyData.user,
      },
    });
  } catch (e) {
    return json({ error: String((e as Error).message) }, 500);
  }
});
