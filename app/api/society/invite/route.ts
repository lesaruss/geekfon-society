// GET /api/society/invite: the signed-in member's own invite link and what it
// has earned (Sean, 2026-12-31: 150 points per friend who joins and pays).
// See lib/server/societyInvite.ts.
import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { inviteCodeFor } from "@/lib/server/societyInvite";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sb = serviceClient();
  if (!sb) return NextResponse.json({ error: "Not available right now." }, { status: 503 });
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { data } = await sb.auth.getUser(token);
  const user = data?.user;
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const code = await inviteCodeFor(sb, user.id);
  if (!code) return NextResponse.json({ error: "Couldn't make your invite link. Try again soon." }, { status: 500 });
  const { data: awards } = await sb.from("referrals").select("points_awarded").eq("referrer_id", user.id).not("converted_at", "is", null);
  const joined = awards?.length || 0;
  const points = (awards || []).reduce((n, a) => n + (a.points_awarded || 0), 0);
  return NextResponse.json({ code, url: `https://geekfon.ai/join?ref=${code}`, joined, points });
}
