// Pay link for an approved GeekFon Society applicant (workstream 2, 2026-12-12).
// Approving in /dashboard/society-applications gives the application a private
// token and emails geekfon.ai/start/<token> from hello@geekfon.ai (edge function
// gfs-society-email, which holds the Resend key). The token is the only key to
// the pay page; it stops working once the applicant has paid.
import { randomBytes } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { foundingOpen } from "@/lib/societyPlans";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://fwbhwfxpncrsfhttimna.supabase.co";
const SB_SVC = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

// Stripe test keys start sk_test_; anything sent while the site runs on test
// keys is marked [TEST] so it is never mistaken for a real invitation.
export const stripeTestMode = () => (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_test_");

export const newPayToken = () => randomBytes(24).toString("base64url");

type App = { id: string; name: string; email: string; pay_token: string | null };

export async function issuePayLink(sb: SupabaseClient, app: App, origin: string): Promise<{ payUrl: string; emailed: boolean; error?: string }> {
  const token = app.pay_token || newPayToken();
  const payUrl = `${origin.replace(/\/$/, "")}/start/${token}`;
  if (!app.pay_token) {
    const { error } = await sb.from("gfs_society_applications").update({ pay_token: token }).eq("id", app.id);
    if (error) return { payUrl, emailed: false, error: "Could not save the pay link" };
  }
  const emailId = await sendSocietyEmail("pay-link", app.email, app.name, { payUrl, foundingOpen: foundingOpen() });
  if (!emailId) return { payUrl, emailed: false, error: "The email did not send. Copy the link and send it yourself." };
  await sb.from("gfs_society_applications").update({ pay_link_sent_at: new Date().toISOString(), pay_link_email_id: emailId }).eq("id", app.id);
  return { payUrl, emailed: true };
}

// Sends one membership email through the gfs-society-email edge function and
// returns the Resend id, or null if it did not send. Kinds and wording live in
// supabase/functions/gfs-society-email/index.ts.
export async function sendSocietyEmail(
  kind: "pay-link" | "welcome-monthly" | "welcome-founding" | "cancelled",
  to: string, name: string, vars: Record<string, unknown> = {},
): Promise<string | null> {
  try {
    const r = await fetch(`${SB_URL}/functions/v1/gfs-society-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SB_SVC}` },
      body: JSON.stringify({ kind, to, name, test: stripeTestMode(), ...vars }),
    });
    const d = await r.json().catch(() => ({}));
    return r.ok && d.email_id ? String(d.email_id) : null;
  } catch {
    return null;
  }
}

// "January 14, 2027" in Eastern time, for renewal and access-end dates in emails.
export const easternDate = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });
