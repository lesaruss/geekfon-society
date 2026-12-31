// GeekFon Society membership, Stripe webhook side (workstream 2, 2026-12-12).
// Called from app/api/webhooks/stripe/route.ts. gfs_members.tier is the single
// source of truth that web and the app read (lib/server/entitlements.ts):
//   'society'  : $11 a month, while the subscription is in good standing
//                (active, trialing, or past_due while Stripe retries the card)
//   'founding' : $111 once, permanent; never lowered by any subscription event
// Every write is idempotent, and a failure returns an error so the route answers
// 500 and Stripe redelivers: a paid membership that silently never recorded is
// the one outcome this must not allow.
import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSocietyPlan, SOCIETY_PLANS } from "@/lib/societyPlans";
import { findOrCreateUserIdByEmail } from "./stripeUsers";
import { sendSocietyEmail, easternDate } from "./societyPay";
import { payInviteBonus } from "./societyInvite";

const PERMANENT = new Set(["founding", "lifetime"]);
const KEEPS_ACCESS = new Set(["active", "trialing", "past_due"]);
const idOf = (x: unknown) => (typeof x === "string" ? x : (x as { id?: string } | null)?.id ?? null);

type Result = { ok: true; note?: string } | { ok: false; error: string };

export async function handleSocietyCheckout(stripe: Stripe, sb: SupabaseClient, session: Stripe.Checkout.Session): Promise<Result> {
  const plan = session.metadata?.plan;
  let appId = session.metadata?.application_id;
  const openJoin = session.metadata?.open_join === "1";
  if (!isSocietyPlan(plan) || (!appId && !openJoin)) return { ok: true, note: "not a society checkout" };
  if (session.payment_status !== "paid") return { ok: true, note: `payment_status ${session.payment_status}, waiting` };

  // Open join (Sean, 2026-12-31): no application exists yet, so record one as the
  // membership's row. That keeps the welcome and cancel emails, the dashboard list
  // and Stripe retries on the same path as approved applicants. Found again by
  // subscription id on a retry, so a retry never makes a second row.
  if (!appId) {
    const subIdOpen = idOf(session.subscription);
    const emailOpen = session.customer_details?.email || session.customer_email;
    if (!emailOpen) return { ok: false, error: "no email on open-join checkout" };
    const { data: existing } = subIdOpen
      ? await sb.from("gfs_society_applications").select("id").eq("stripe_subscription_id", subIdOpen).maybeSingle()
      : { data: null };
    if (existing) appId = existing.id;
    else {
      const nameOpen = (session.customer_details?.name || emailOpen.split("@")[0]).slice(0, 120);
      const { data: row, error: insErr } = await sb.from("gfs_society_applications").insert({
        name: nameOpen, email: emailOpen, makes: "listen", reason: "Joined at geekfon.ai/society",
        rules_agreed_at: new Date().toISOString(), rules_version: "open-join-2026-12-31",
        status: "approved", src: "open-join", stripe_subscription_id: subIdOpen,
      }).select("id").single();
      if (insErr || !row) return { ok: false, error: `open-join row failed: ${insErr?.message}` };
      appId = row.id;
    }
  }

  const { data: app, error: appErr } = await sb.from("gfs_society_applications").select("id, email, name, status, welcome_email_id").eq("id", appId).maybeSingle();
  if (appErr || !app) return { ok: false, error: `application ${appId} not found` };
  const email = app.email || session.customer_details?.email;
  if (!email) return { ok: false, error: "no email for society checkout" };

  let userId: string;
  try {
    userId = session.metadata?.user_id || await findOrCreateUserIdByEmail(sb, email);
  } catch (e) {
    return { ok: false, error: `user provisioning failed: ${(e as Error).message}` };
  }
  const { error: seedErr } = await sb.from("gfs_members").upsert(
    { user_id: userId, tier: "free", tier_source: "stripe" },
    { onConflict: "user_id", ignoreDuplicates: true }
  );
  if (seedErr) return { ok: false, error: `member seed failed: ${seedErr.message}` };
  const { data: member } = await sb.from("gfs_members").select("tier, stripe_subscription_id").eq("user_id", userId).maybeSingle();

  const customerId = idOf(session.customer);
  const subId = idOf(session.subscription);
  const now = new Date().toISOString();
  const spec = SOCIETY_PLANS[plan];

  const memberUpdate: Record<string, unknown> = { tier_source: "stripe", stripe_customer_id: customerId, tier_updated_at: now };
  if (plan === "society-founding") {
    memberUpdate.tier = "founding";
    // A monthly member who goes Founding stops being billed monthly. Their
    // subscription runs to the end of the paid month, then ends; the later
    // customer.subscription.deleted event never lowers a Founding tier.
    const oldSub = member?.stripe_subscription_id;
    if (oldSub) {
      try { await stripe.subscriptions.update(oldSub, { cancel_at_period_end: true }); }
      catch (e) { console.error("[society] could not stop monthly billing for new Founding member", oldSub, e); }
    }
  } else {
    if (!PERMANENT.has(member?.tier ?? "")) memberUpdate.tier = "society";
    memberUpdate.stripe_subscription_id = subId;
    memberUpdate.subscription_status = "active";
  }
  const { error: memErr } = await sb.from("gfs_members").update(memberUpdate).eq("user_id", userId);
  if (memErr) return { ok: false, error: `member tier write failed: ${memErr.message}` };

  const { error: paidErr } = await sb.from("gfs_society_applications").update({
    status: "paid", paid_at: now, plan, user_id: userId, stripe_customer_id: customerId,
    stripe_subscription_id: subId, amount_cents: session.amount_total ?? spec.cents,
  }).eq("id", app.id);
  if (paidErr) return { ok: false, error: `application paid write failed: ${paidErr.message}` };

  // 150 points to whoever invited this member (lib/server/societyInvite.ts).
  const invite = await payInviteBonus(sb, userId, session.metadata?.ref_code);
  if (!invite.ok) return invite;

  // Confirmation email with the renewal terms (Fla. Stat. 501.165, ROSCA). Sent
  // once; a failure is logged and never fails the webhook (the membership is
  // already recorded, and a Stripe retry would re-run the writes above anyway).
  if (!app.welcome_email_id) {
    let emailId: string | null = null;
    if (plan === "society-monthly" && subId) {
      try {
        const sub = await stripe.subscriptions.retrieve(subId);
        emailId = await sendSocietyEmail("welcome-monthly", email, app.name, { nextChargeDate: easternDate(sub.current_period_end) });
      } catch (e) { console.error("[society] welcome email: subscription lookup failed", subId, e); }
    } else if (plan === "society-founding") {
      emailId = await sendSocietyEmail("welcome-founding", email, app.name);
    }
    if (emailId) await sb.from("gfs_society_applications").update({ welcome_email_id: emailId }).eq("id", app.id);
    else console.error("[society] welcome email did not send", app.id);
  }
  return { ok: true };
}

// customer.subscription.updated / .deleted: keep the tier in step with Stripe.
export async function handleSocietySubscription(sb: SupabaseClient, sub: Stripe.Subscription, deleted: boolean, previous?: Partial<Stripe.Subscription>): Promise<Result> {
  const { data: member, error } = await sb.from("gfs_members").select("user_id, tier").eq("stripe_subscription_id", sub.id).maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!member) return { ok: true, note: "no society member on this subscription" };
  const status = deleted ? "canceled" : sub.status;
  const update: Record<string, unknown> = { subscription_status: status, tier_updated_at: new Date().toISOString() };
  if (!PERMANENT.has(member.tier)) {
    if (KEEPS_ACCESS.has(status) && member.tier !== "society") update.tier = "society";
    if (!KEEPS_ACCESS.has(status) && member.tier === "society") update.tier = "free";
  }
  const { error: upErr } = await sb.from("gfs_members").update(update).eq("user_id", member.user_id);
  if (upErr) return { ok: false, error: upErr.message };

  // Cancellation confirmation (canon-legal-primer: an email on every cancel). Sent
  // when the member schedules the cancel (portal: ends at period end) or, if the
  // subscription ends without that step, when it ends. Once per application.
  const scheduled = !deleted && sub.cancel_at_period_end && previous?.cancel_at_period_end === false;
  if (scheduled || deleted) {
    const { data: app } = await sb.from("gfs_society_applications").select("id, email, name, cancel_email_id").eq("stripe_subscription_id", sub.id).maybeSingle();
    if (app && !app.cancel_email_id) {
      const emailId = await sendSocietyEmail("cancelled", app.email, app.name, scheduled ? { accessUntil: easternDate(sub.current_period_end) } : {});
      if (emailId) await sb.from("gfs_society_applications").update({ cancel_email_id: emailId }).eq("id", app.id);
      else console.error("[society] cancel email did not send", app.id);
    }
  }
  return { ok: true };
}

// invoice.payment_failed: record it. Access stays while Stripe retries the card
// (past_due); if every retry fails Stripe ends the subscription and the
// .deleted event above lowers the tier.
export async function handleSocietyPaymentFailed(sb: SupabaseClient, invoice: Stripe.Invoice): Promise<Result> {
  const subId = idOf((invoice as unknown as { subscription?: unknown }).subscription);
  if (!subId) return { ok: true, note: "no subscription on invoice" };
  const { error } = await sb.from("gfs_members").update({ subscription_status: "past_due", tier_updated_at: new Date().toISOString() }).eq("stripe_subscription_id", subId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
