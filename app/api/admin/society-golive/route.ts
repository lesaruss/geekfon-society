// ONE-TIME go-live setup for GeekFon Society payments (2026-12-31, Sean's yes).
// Runs with the production Stripe key, which lives only in Vercel's production
// env, so the key is never handled by a person or a transcript. Idempotent:
//   1. live price gfs_society_monthly_v1 ($11 a month), created only if missing
//   2. the geekfon.ai webhook endpoint gets the subscription events it needs
//   3. a default billing portal configuration (cancel at period end, card, invoices)
// Guarded by a random run key whose SHA-256 is below; the key exists only in the
// session scratchpad. REMOVE THIS ROUTE right after it has run.
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash } from "crypto";

const RUN_KEY_SHA256 = "04b1d671706af3f8b2bf487a403d90da7fb15fb992412a65baf2f670d8233d12";
const NEEDED_EVENTS = ["checkout.session.completed", "invoice.payment_succeeded", "customer.subscription.updated", "customer.subscription.deleted", "invoice.payment_failed"] as const;

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const key = req.headers.get("x-run-key") || "";
  if (createHash("sha256").update(key).digest("hex") !== RUN_KEY_SHA256) return NextResponse.json({ error: "not found" }, { status: 404 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" });
  const out: Record<string, unknown> = { mode: (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_live_") ? "live" : "not-live" };
  try {
    const found = await stripe.prices.list({ lookup_keys: ["gfs_society_monthly_v1"], active: true, limit: 1 });
    if (found.data[0]) out.price = { id: found.data[0].id, amount: found.data[0].unit_amount, status: "exists" };
    else {
      const price = await stripe.prices.create({
        currency: "usd", unit_amount: 1100, recurring: { interval: "month" }, lookup_key: "gfs_society_monthly_v1",
        product_data: { name: "GeekFon Society Membership", metadata: { brand: "geekfon-society" } }, metadata: { brand: "geekfon-society" },
      });
      await stripe.products.update(price.product as string, { description: "Every song first, your profile and custom avatar, and points for inviting friends. $11 a month, renews monthly until you cancel." });
      out.price = { id: price.id, amount: price.unit_amount, status: "created" };
    }

    const hooks = await stripe.webhookEndpoints.list({ limit: 100 });
    out.webhooks = [];
    for (const h of hooks.data.filter(h => /geekfon\.ai\/api\/webhooks\/stripe/.test(h.url))) {
      const events = new Set<string>(h.enabled_events);
      const missing = NEEDED_EVENTS.filter(e => !events.has(e) && !events.has("*"));
      if (missing.length) await stripe.webhookEndpoints.update(h.id, { enabled_events: [...events, ...missing] as Stripe.WebhookEndpointUpdateParams.EnabledEvent[] });
      (out.webhooks as unknown[]).push({ url: h.url, status: h.status, added: missing });
    }

    const configs = await stripe.billingPortal.configurations.list({ is_default: true, active: true, limit: 1 });
    if (configs.data[0]) out.portal = { id: configs.data[0].id, status: "exists", cancel: configs.data[0].features.subscription_cancel };
    else {
      const c = await stripe.billingPortal.configurations.create({
        business_profile: { headline: "GeekFon Society membership" },
        default_return_url: "https://geekfon.ai/you",
        features: {
          subscription_cancel: { enabled: true, mode: "at_period_end" },
          payment_method_update: { enabled: true },
          invoice_history: { enabled: true },
        },
      });
      out.portal = { id: c.id, status: "created" };
    }
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ ...out, error: (e as Error).message }, { status: 500 });
  }
}
