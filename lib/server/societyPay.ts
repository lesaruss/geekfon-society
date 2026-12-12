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
  try {
    const r = await fetch(`${SB_URL}/functions/v1/gfs-society-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SB_SVC}` },
      body: JSON.stringify({ to: app.email, name: app.name, payUrl, foundingOpen: foundingOpen(), test: stripeTestMode() }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.email_id) return { payUrl, emailed: false, error: "The email did not send. Copy the link and send it yourself." };
    await sb.from("gfs_society_applications").update({ pay_link_sent_at: new Date().toISOString(), pay_link_email_id: d.email_id }).eq("id", app.id);
    return { payUrl, emailed: true };
  } catch {
    return { payUrl, emailed: false, error: "The email did not send. Copy the link and send it yourself." };
  }
}
