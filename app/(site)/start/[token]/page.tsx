// geekfon.ai/start/<token>: an approved GeekFon Society applicant starts their
// membership (workstream 2, 2026-12-12). Parent: app/(site)/apply/page.tsx. The
// token comes from the approval email (lib/server/societyPay.ts); it is the only
// key to this page, so the page is never indexed.
import type { Metadata } from "next";
import JoinView, { type JoinState } from "@/components/radio2/JoinView";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { foundingOpen } from "@/lib/societyPlans";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Start your membership, GeekFon Society" },
  robots: { index: false, follow: false },
};

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sb = serviceClient();
  let state: JoinState = { kind: "invalid" };
  if (sb && /^[A-Za-z0-9_-]{20,64}$/.test(token)) {
    const { data } = await sb.from("gfs_society_applications").select("name, status, plan").eq("pay_token", token).maybeSingle();
    if (data?.status === "paid") state = { kind: "paid", firstName: data.name.split(/\s+/)[0], plan: data.plan };
    else if (data?.status === "approved") state = { kind: "open", firstName: data.name.split(/\s+/)[0], foundingOpen: foundingOpen() };
  }
  const test = (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_test_");
  return <JoinView token={token} state={state} test={test} />;
}
