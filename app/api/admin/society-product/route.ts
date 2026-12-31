// ONE-TIME (2026-12-31): set the live Stripe product description for the $11
// GeekFon Society membership to the fan offer Sean locked. Guarded by a run key
// whose SHA-256 is below. REMOVE right after it has run.
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash } from "crypto";

const RUN_KEY_SHA256 = "b97986b4eec95054e90c6ea520b38d89db79682b3b46722997724001ee08ccdb";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (createHash("sha256").update(req.headers.get("x-run-key") || "").digest("hex") !== RUN_KEY_SHA256) return NextResponse.json({ error: "not found" }, { status: 404 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" });
  const price = (await stripe.prices.list({ lookup_keys: ["gfs_society_monthly_v1"], active: true, limit: 1 })).data[0];
  if (!price) return NextResponse.json({ error: "no price" }, { status: 404 });
  const p = await stripe.products.update(price.product as string, { description: "Every song first, your profile and custom avatar, and points for inviting friends. $11 a month, renews monthly until you cancel." });
  return NextResponse.json({ product: p.id, description: p.description, live: p.livemode });
}
