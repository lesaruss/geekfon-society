// Approve or decline a Society application (Sean, 2026-12-10). Copied from app/api/admin/pro-applications/[id].
// Approve marks the application and emails the applicant a private pay link (geekfon.ai/start/<token>,
// lib/server/societyPay.ts). "resend" sends the same link again. Membership starts when the payment
// lands (Stripe webhook, plans society-monthly and society-founding).
import { NextResponse } from "next/server";
import { adminClient, requireAdmin } from "@/lib/server/societyAdmin";
import { issuePayLink } from "@/lib/server/societyPay";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, email } = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const { action, note } = await req.json();
  if (action !== "approve" && action !== "decline" && action !== "resend") return NextResponse.json({ error: "action must be approve, decline or resend" }, { status: 400 });
  const sb = adminClient();
  const { data: app } = await sb.from("gfs_society_applications").select("id,status,name,email,pay_token").eq("id", id).maybeSingle();
  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
  if (app.status === "paid") return NextResponse.json({ error: "This member has already paid." }, { status: 409 });
  const origin = req.headers.get("origin") || new URL(req.url).origin || "https://geekfon.ai";

  if (action === "resend") {
    if (app.status !== "approved") return NextResponse.json({ error: "Only approved applications have a pay link." }, { status: 409 });
    const link = await issuePayLink(sb, app, origin);
    return NextResponse.json({ success: !link.error, status: app.status, payUrl: link.payUrl, emailed: link.emailed, error: link.error });
  }

  const status = action === "approve" ? "approved" : "declined";
  const { error } = await sb.from("gfs_society_applications").update({
    status, reviewed_at: new Date().toISOString(), reviewed_by: email, decision_note: note ? String(note).slice(0, 1000) : null,
  }).eq("id", id);
  if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });
  if (status === "declined") return NextResponse.json({ success: true, status });

  const link = await issuePayLink(sb, app, origin);
  return NextResponse.json({ success: true, status, payUrl: link.payUrl, emailed: link.emailed, error: link.error });
}
