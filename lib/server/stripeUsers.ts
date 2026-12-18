// Finds an existing Supabase auth user by email, or creates one if none exists
// yet. Moved here from app/api/webhooks/stripe/route.ts (2026-12-12) so the
// Society membership handler can share it. Used for guest purchases (album,
// season pass, artist unlock) and Society memberships, where the buyer may not
// have an account yet. Uses the Auth Admin listUsers/createUser API rather than
// querying auth.users directly, since the auth schema isn't exposed over
// PostgREST. Scans the first page of users, which is fine at GeekFon's current
// member volume; past ~1000 members this needs pagination or an email lookup RPC.
import type { SupabaseClient } from "@supabase/supabase-js";

export async function findOrCreateUserIdByEmail(supabase: SupabaseClient, email: string): Promise<string> {
  const { data: list, error: listErr } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listErr) throw listErr;
  const existing = list?.users?.find(u => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) return existing.id;

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
  });
  if (createErr || !created?.user) throw createErr || new Error("createUser returned no user");
  return created.user.id;
}
