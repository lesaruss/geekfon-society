// POST /api/you/delete   (Authorization: Bearer <supabase token>, body {"confirm":"DELETE"})
//
// Delete my account, from Your GeekFon on the website and in the app
// (App Store guideline 5.1.1(v), Google Play account deletion policy). 2026-12-14.
//
// The sign-in (auth.users) is shared by every LESARUSS brand, so this follows the
// Vegans Explore rule (ve_member_delete): the GeekFon data always goes; the sign-in
// itself is deleted (or, when the LESARs ledger holds rows for it, closed and
// stripped of every personal detail by gfs_close_signin) unless the person also uses another LESARUSS service
// (BCPS tools, staff roles), in which case only the GeekFon side is removed.
// Purchases go with the account; the page says so before the person confirms.
// An active Society subscription is cancelled in Stripe first, so billing stops.
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { isStaffAccount } from "@/lib/postAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Every GeekFon table keyed by the person's user id.
const GFS_TABLES = [
  "gfs_artist_votes", "gfs_chat_comments", "gfs_chat_likes", "gfs_playlist_tracks",
  "gfs_pulse_comments", "gfs_pulse_likes", "gfs_track_plays", "gfs_track_purchases",
  "gfs_artist_unlocks", "gfs_society_applications", "gfs_members",
];
// Rows that mean the sign-in is also used outside GeekFon.
const OTHER_BRAND_TABLES = ["bcps_member_prefs", "acl_member_roles", "acl_group_members", "gfs_team_accounts"];

export async function POST(req: NextRequest) {
  const header = req.headers.get("authorization") || "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  const sb = serviceClient();
  if (!token || !sb) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  if (body?.confirm !== "DELETE") return NextResponse.json({ error: "Confirmation missing." }, { status: 400 });

  const { data: auth, error } = await sb.auth.getUser(token);
  const user = auth?.user;
  if (error || !user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const { data: member } = await sb.from("gfs_members").select("role").eq("user_id", user.id).maybeSingle();
  if (isStaffAccount(user.email, member?.role ?? null)) {
    return NextResponse.json({ error: "Staff accounts are closed by LESARUSS, not from this page." }, { status: 403 });
  }

  // A GeekFon Society monthly member stops being billed before their data goes:
  // the subscription id lives on gfs_members, which is deleted below (2026-12-18).
  const { data: billing } = await sb.from("gfs_members").select("stripe_subscription_id").eq("user_id", user.id).maybeSingle();
  if (billing?.stripe_subscription_id && process.env.STRIPE_SECRET_KEY) {
    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" });
      await stripe.subscriptions.cancel(billing.stripe_subscription_id);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== "resource_missing") {
        console.error("[you/delete] could not cancel Society subscription", billing.stripe_subscription_id, e);
        return NextResponse.json({ error: "We couldn't stop your membership billing, so nothing was deleted. Please try again." }, { status: 500 });
      }
    }
  }

  let shared = false;
  for (const t of OTHER_BRAND_TABLES) {
    const { count } = await sb.from(t).select("user_id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count ?? 0) > 0) { shared = true; break; }
  }

  for (const t of GFS_TABLES) {
    const { error: e } = await sb.from(t).delete().eq("user_id", user.id);
    if (e) {
      console.error("[you/delete]", t, e.message);
      return NextResponse.json({ error: "Something went wrong. Nothing more was deleted. Please try again." }, { status: 500 });
    }
  }

  let closed = false;
  if (!shared) {
    const { error: e } = await sb.auth.admin.deleteUser(user.id);
    if (e) {
      // The LESARs ledger is append-only and blocks deleting a sign-in it points to
      // (error_registry GFS-TEST-USER-UNDELETABLE-LEDGER). Close the sign-in instead:
      // gfs_close_signin removes the email, phone, password, names, provider links
      // and sessions and bans the bare id forever, so nothing identifies the person.
      console.warn("[you/delete] deleteUser failed, closing sign-in instead:", e.message);
      const { error: e2 } = await sb.rpc("gfs_close_signin", { p_user: user.id });
      if (e2) {
        console.error("[you/delete] close", e2.message);
        return NextResponse.json({ error: "Your GeekFon data is deleted, but closing the sign-in failed. Please try again." }, { status: 500 });
      }
      closed = true;
    }
  }

  return NextResponse.json({ deleted: true, shared, closed });
}
