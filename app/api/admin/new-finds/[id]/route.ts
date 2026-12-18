// Decide a New Finds submission or close a takedown (2026-12-14). Copied from
// app/api/admin/society-applications/[id]/route.ts. Staff only.
//   kind "submission": action pick | decline | remove (remove = taken off New Finds), with optional
//                      note and picked song titles.
//                      Picks carry each ticked file's length in seconds (durations, measured in the
//                      queue) so New Finds radio plays it in full. notify (default on) emails the
//                      artist once: "picked" or "declined" (lib/server/newFindsEmail.ts). A [TEST]
//                      row only emails a lesaruss.com or geekfon.ai address.
//   kind "takedown":   action done | rejected, with optional note.
import { NextResponse } from "next/server";
import { adminClient, requireAdmin } from "@/lib/server/societyAdmin";
import { sendNewFindsEmail } from "@/lib/server/newFindsEmail";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, email } = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const { kind, action, note, picked, durations, notify } = await req.json();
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
  const { data: sub } = await sb.from("gfs_new_talent_submissions")
    .select("id, artist_name, contact_name, email, songs, notified_at").eq("id", id).maybeSingle();
  if (!sub) return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  const update: Record<string, unknown> = { status, reviewed_at: now, reviewed_by: email, decision: cleanNote };
  let titles: string[] = [];
  if (status === "picked") {
    titles = Array.isArray(picked) ? picked.filter((t: unknown) => typeof t === "string").slice(0, 3) : [];
    if (!titles.length) return NextResponse.json({ error: "Pick at least one song." }, { status: 400 });
    update.picked_song_titles = titles;
    const secs: Record<string, number> = {};
    for (const t of titles) {
      const v = Number((durations as Record<string, unknown> | undefined)?.[t]);
      if (v >= 1 && v <= 3600) secs[t] = Math.round(v);
    }
    update.picked_durations = secs;
  }
  const { error } = await sb.from("gfs_new_talent_submissions").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });

  // One decision email per submission; "remove" (taken off air) never emails.
  let emailed = false;
  let emailError: string | undefined;
  const isTest = /^\s*\[TEST\]/i.test(sub.artist_name || "");
  const safeTest = /@(lesaruss\.com|geekfon\.ai)$/i.test(sub.email || "");
  if (notify !== false && status !== "removed" && !sub.notified_at && (!isTest || safeTest)) {
    const songs = (sub.songs as { title?: string; kind?: string }[]) || [];
    const onAir = titles.some(t => songs.some(s => s.title === t && s.kind === "file"));
    const emailId = await sendNewFindsEmail(status === "picked" ? "picked" : "declined", sub.email, sub.contact_name, { artist: sub.artist_name, titles, onAir });
    if (emailId) {
      emailed = true;
      await sb.from("gfs_new_talent_submissions").update({ notified_at: new Date().toISOString(), notify_email_id: emailId }).eq("id", id);
    } else emailError = `Saved, but the email to ${sub.email} did not send. Write to them from hello@geekfon.ai.`;
  }
  return NextResponse.json({ success: true, status, emailed, emailError });
}
