// Approve or decline a Society application (Sean, 2026-12-10). Copied from app/api/admin/pro-applications/[id].
// Approve only marks the application; membership starts when the $11 a month payment lands (next step).
import { NextResponse } from "next/server";
import { adminClient, requireAdmin } from "@/lib/server/societyAdmin";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, email } = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const { action, note } = await req.json();
  if (action !== "approve" && action !== "decline") return NextResponse.json({ error: "action must be approve or decline" }, { status: 400 });
  const sb = adminClient();
  const { data: app } = await sb.from("gfs_society_applications").select("id,status").eq("id", id).maybeSingle();
  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
  if (app.status === "paid") return NextResponse.json({ error: "This member has already paid." }, { status: 409 });
  const status = action === "approve" ? "approved" : "declined";
  const { error } = await sb.from("gfs_society_applications").update({
    status, reviewed_at: new Date().toISOString(), reviewed_by: email, decision_note: note ? String(note).slice(0, 1000) : null,
  }).eq("id", id);
  if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });
  return NextResponse.json({ success: true, status });
}
