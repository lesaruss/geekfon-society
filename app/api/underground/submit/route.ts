// Submit a song to the Underground (2026-12-14). Members only; roster artists never. Up to 3 songs
// in review or live, one new song a week. The song waits for a person's rules check (not taste) in
// /dashboard/underground, then spends 7 days in the Door before it can chart.
import { NextRequest, NextResponse } from "next/server";
import { viewerFromRequest } from "@/lib/server/entitlements";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { ugMember, isRosterName } from "@/lib/server/underground";
import { checkSubmit } from "@/lib/underground";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const sb = serviceClient();
  const viewer = await viewerFromRequest(req);
  if (!sb || !viewer) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const artist_name = str(b.artistName, 120);
  const title = str(b.title, 160);
  const audio_path = str(b.audioPath, 300);
  const cover_path = str(b.coverPath, 300);
  if (!artist_name || !title) return NextResponse.json({ error: "Add the artist name and the song title." }, { status: 400 });
  const prefix = `${viewer.id}/`;
  if (!audio_path.startsWith(prefix + "audio/")) return NextResponse.json({ error: "Upload the song first." }, { status: 400 });
  if (!cover_path.startsWith(prefix + "cover/")) return NextResponse.json({ error: "Add cover art." }, { status: 400 });

  const [m, roster, { data: mine }] = await Promise.all([
    ugMember(sb, viewer),
    isRosterName(sb, artist_name),
    sb.from("gfs_underground_songs").select("status, submitted_at").eq("user_id", viewer.id).order("submitted_at", { ascending: false }),
  ]);
  const c = checkSubmit({
    isMember: m.isMember && !m.staff, isRosterArtist: roster,
    activeCount: (mine || []).filter(s => s.status === "pending" || s.status === "live").length,
    lastSubmittedAt: mine?.[0] ? new Date(mine[0].submitted_at) : null,
    ownsRights: b.ownsRights === true, madeWith: b.madeWith,
    durationSec: typeof b.durationSec === "number" ? Math.round(b.durationSec) : null,
  });
  if (!c.ok) return NextResponse.json({ error: c.message }, { status: 400 });
  const { error } = await sb.from("gfs_underground_songs").insert({ user_id: viewer.id, artist_name, title, audio_path, cover_path, made_with: b.madeWith, owns_rights: true });
  if (error) return NextResponse.json({ error: "Could not save that. Try again." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
