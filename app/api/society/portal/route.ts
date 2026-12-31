// Manage or cancel a GeekFon Society monthly membership (workstream 2, 2026-12-12).
// A signed-in member with a Stripe customer gets a Stripe billing portal session
// (update card, see receipts, cancel). Cancelling there ends the subscription at
// the end of the paid month; the webhook (customer.subscription.deleted) then
// lowers gfs_members.tier from 'society' to 'free'.
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { viewerFromRequest } from "@/lib/server/entitlements";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { isAppRequest } from "@/lib/server/appRequest";

export async function POST(req: NextRequest) {
  // Never open Stripe inside the GeekFon app (App Store 3.1.1); billing is managed on the web.
  if (isAppRequest(req)) return NextResponse.json({ error: "Manage your membership at geekfon.ai/you in a web browser.", app: true }, { status: 403 });
  const viewer = await viewerFromRequest(req);
  const sb = serviceClient();
  if (!viewer || !sb) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data: member } = await sb.from("gfs_members").select("stripe_customer_id").eq("user_id", viewer.id).maybeSingle();
  if (!member?.stripe_customer_id) return NextResponse.json({ error: "No membership billing on this account." }, { status: 404 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" });
  const origin = req.headers.get("origin") || "https://geekfon.ai";
  try {
    const session = await stripe.billingPortal.sessions.create({ customer: member.stripe_customer_id, return_url: `${origin}/you` });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("[society/portal]", e);
    return NextResponse.json({ error: "Couldn't open billing right now. Please try again." }, { status: 500 });
  }
}
