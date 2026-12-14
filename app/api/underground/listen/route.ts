// Listening credit for the Underground (2026-12-14). The player pings while a song plays; the server
// credits seconds but never more than the wall time since the first ping that Eastern day, so a vote
// ("listen 30 seconds first") cannot be faked by sending a big number.
import { NextRequest, NextResponse } from "next/server";
import { viewerFromRequest } from "@/lib/server/entitlements";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { creditSeconds, easternDay } from "@/lib/underground";

export async function POST(req: NextRequest) {
  const sb = serviceClient();
  const viewer = await viewerFromRequest(req);
  if (!sb || !viewer) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { songId, seconds } = await req.json().catch(() => ({}));
  if (typeof songId !== "string") return NextResponse.json({ error: "songId required" }, { status: 400 });
  const day = easternDay();
  const { data: song } = await sb.from("gfs_underground_songs").select("id").eq("id", songId).eq("status", "live").maybeSingle();
  if (!song) return NextResponse.json({ error: "Not in the Underground." }, { status: 404 });
  const { data: row } = await sb.from("gfs_underground_listens").select("started_at, seconds").eq("user_id", viewer.id).eq("song_id", songId).eq("day", day).maybeSingle();
  if (!row) {
    await sb.from("gfs_underground_listens").insert({ user_id: viewer.id, song_id: songId, day, seconds: 0 });
    return NextResponse.json({ seconds: 0 });
  }
  const credited = Math.max(row.seconds, creditSeconds(Number(seconds), new Date(row.started_at)));
  if (credited !== row.seconds) await sb.from("gfs_underground_listens").update({ seconds: credited }).eq("user_id", viewer.id).eq("song_id", songId).eq("day", day);
  return NextResponse.json({ seconds: credited });
}
