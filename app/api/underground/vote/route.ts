// Vote in the Underground (2026-12-14). Every rule is checked here (lib/underground.ts checkVote):
// members only, 10 a day, one per song per day, never your own, 30 seconds of listening first.
// The trust weight (0 for a member's first 7 days) is stored with the vote and never shown.
import { NextRequest, NextResponse } from "next/server";
import { viewerFromRequest } from "@/lib/server/entitlements";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { ugMember } from "@/lib/server/underground";
import { UG, checkVote, easternDay, voteWeight } from "@/lib/underground";

export async function POST(req: NextRequest) {
  const sb = serviceClient();
  const viewer = await viewerFromRequest(req);
  if (!sb || !viewer) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { songId } = await req.json().catch(() => ({}));
  if (typeof songId !== "string") return NextResponse.json({ error: "songId required" }, { status: 400 });
  const day = easternDay();
  const [m, { data: song }, { data: listen }, { data: votes }] = await Promise.all([
    ugMember(sb, viewer),
    sb.from("gfs_underground_songs").select("id, user_id, status").eq("id", songId).maybeSingle(),
    sb.from("gfs_underground_listens").select("seconds").eq("user_id", viewer.id).eq("song_id", songId).eq("day", day).maybeSingle(),
    sb.from("gfs_underground_votes").select("song_id").eq("user_id", viewer.id).eq("day", day),
  ]);
  const used = (votes || []).length;
  const c = checkVote({
    isMember: m.isMember, isOwnSong: song?.user_id === viewer.id, songLive: song?.status === "live",
    listenedSeconds: listen?.seconds ?? 0, alreadyVotedToday: (votes || []).some(v => v.song_id === songId), votesUsedToday: used,
  });
  if (!c.ok) return NextResponse.json({ error: c.message, code: c.code }, { status: c.code === "not-member" ? 403 : 409 });
  const { error } = await sb.from("gfs_underground_votes").insert({ user_id: viewer.id, song_id: songId, day, weight: voteWeight(m.since) });
  if (error) return NextResponse.json({ error: error.code === "23505" ? "You already voted for this song today." : "Could not save your vote." }, { status: error.code === "23505" ? 409 : 500 });
  return NextResponse.json({ ok: true, votesLeft: UG.dailyVotes - used - 1 });
}
