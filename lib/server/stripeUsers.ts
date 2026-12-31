// Finds an existing Supabase auth user by email, or creates one if none exists
// yet. Moved here from app/api/webhooks/stripe/route.ts (2026-12-12) so the
// Society membership handler can share it. Used for guest purchases (album,
// season pass, artist unlock) and Society memberships, where the buyer may not
// have an account yet. Uses the Auth Admin listUsers/createUser API rather than
// querying auth.users directly, since the auth schema isn't exposed over
// PostgREST. Lookup uses the get_auth_user_id_by_email RPC (2026-12-31).
import type { SupabaseClient } from "@supabase/supabase-js";

export async function findOrCreateUserIdByEmail(supabase: SupabaseClient, email: string): Promise<string> {
  // 2026-12-31: look the email up with the existing service-role RPC
  // get_auth_user_id_by_email (exact match on auth.users). The old listUsers
  // page scan failed outright on preview (Society test checkout), which left a
  // paid member unrecorded until Stripe's retries ran out.
  const { data: found, error: rpcErr } = await supabase.rpc("get_auth_user_id_by_email", { p_email: email.trim().toLowerCase() });
  if (!rpcErr && typeof found === "string" && found) return found;
  if (rpcErr) console.error("[stripeUsers] email lookup failed, creating", rpcErr.message);

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email: email.trim().toLowerCase(),
    email_confirm: true,
  });
  if (createErr || !created?.user) throw createErr || new Error("createUser returned no user");
  return created.user.id;
}
