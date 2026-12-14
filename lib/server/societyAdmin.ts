// Admin gate for the Society applications queue (copied from app/api/admin/pro-applications).
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://fwbhwfxpncrsfhttimna.supabase.co";
const SB_SVC = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
export const ADMIN_EMAIL = "contact@lesaruss.com";

export function adminClient() {
  return createClient(SB_URL, SB_SVC, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function requireAdmin(req: Request): Promise<{ denied: NextResponse | null; email: string }> {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return { denied: NextResponse.json({ error: "Unauthorized" }, { status: 401 }), email: "" };
  const { data: { user } } = await adminClient().auth.getUser(token);
  if (user?.email !== ADMIN_EMAIL) return { denied: NextResponse.json({ error: "Forbidden" }, { status: 403 }), email: "" };
  return { denied: null, email: user.email };
}
