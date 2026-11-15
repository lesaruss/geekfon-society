// Decide a New Finds submission or close a takedown (2026-12-14). Copied from
// app/api/admin/society-applications/[id]/route.ts. Staff only.
//   kind "submission": action pick | decline | remove (remove = taken off New Finds), with optional
//                      note and picked song titles.
//   kind "takedown":   action done | rejected, with optional note.
import { NextResponse } from "next/server";
import { adminClient, requireAdmin } from "@/lib/server/societyAdmin";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, email } = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const { kind, action, note, picked } = await req.json();
  const sb = adminClient();
  const now = new Date().toISOString();
  const cleanNote = note ? String(note).slice(0, 1000) : null;

  if (kind === "takedown") {
    if (action !== "done" && action !== "rejected") return NextResponse.json({ error: "action must be done or rejected" }, { status: 400 });
    const { error } = await sb.from("gfs_new_finds_takedowns").update({ status: action, handled_at: now, handled_by: email, note: cleanNote }).eq("id", id);
    if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });
    return NextResponse.json({ success: true, status: action });
  }

  const status = action === "pick" ? "picked" : action === "decline" ? "declined" : action === "remove" ? "removed" : null;
  if (!status) return NextResponse.json({ error: "action must be pick, decline or remove" }, { status: 400 });
  const update: Record<string, unknown> = { status, reviewed_at: now, reviewed_by: email, decision: cleanNote };
  if (status === "picked") {
    const titles = Array.isArray(picked) ? picked.filter((t: unknown) => typeof t === "string").slice(0, 3) : [];
    if (!titles.length) return NextResponse.json({ error: "Pick at least one song." }, { status: 400 });
    update.picked_song_titles = titles;
  }
  const { error } = await sb.from("gfs_new_talent_submissions").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });
  return NextResponse.json({ success: true, status });
}
