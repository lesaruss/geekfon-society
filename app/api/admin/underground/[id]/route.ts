// Approve (rules check passed: the song goes live and enters the Door), reject, or remove an
// Underground song (2026-12-14). Copied from app/api/admin/new-finds/[id]/route.ts. Staff only.
import { NextResponse } from "next/server";
import { adminClient, requireAdmin } from "@/lib/server/societyAdmin";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, email } = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const { action, note } = await req.json();
  const now = new Date().toISOString();
  const status = action === "approve" ? "live" : action === "reject" ? "rejected" : action === "remove" ? "removed" : null;
  if (!status) return NextResponse.json({ error: "action must be approve, reject or remove" }, { status: 400 });
  const update: Record<string, unknown> = { status, reviewed_by: email, reviewed_at: now, status_note: note ? String(note).slice(0, 1000) : null };
  if (status === "live") update.live_at = now;
  const q = adminClient().from("gfs_underground_songs").update(update).eq("id", id);
  const { error } = await (status === "live" ? q.eq("status", "pending") : q);
  if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });
  return NextResponse.json({ success: true, status });
}
