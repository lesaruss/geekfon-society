// The Underground Top 100 (2026-12-14): the chart, New Arrivals (the Door, random order), and for a
// signed-in member their votes left today and their own songs. Anyone can listen; members vote.
import { NextRequest, NextResponse } from "next/server";
import { viewerFromRequest } from "@/lib/server/entitlements";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { ugMember, signPaths } from "@/lib/server/underground";
import { UG, easternDay, movement, shuffled } from "@/lib/underground";

export const dynamic = "force-dynamic";

type Song = { id: string; user_id: string; artist_name: string; title: string; audio_path: string; cover_path: string | null; made_with: string; status: string; live_at: string | null; peak_rank: number | null; submitted_at: string; status_note: string | null };

export async function GET(req: NextRequest) {
  const sb = serviceClient();
  if (!sb) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const viewer = await viewerFromRequest(req);
  const seed = parseInt(req.nextUrl.searchParams.get("seed") || "", 10) || Math.floor(Math.random() * 1e9);

  const { data: last } = await sb.from("gfs_underground_chart").select("day").order("day", { ascending: false }).limit(1).maybeSingle();
  const chartDay = last?.day ?? null;
  const [{ data: rows }, { data: door }] = await Promise.all([
    chartDay ? sb.from("gfs_underground_chart").select("rank, song_id, prev_rank, weeks_on").eq("day", chartDay).order("rank") : Promise.resolve({ data: [] as { rank: number; song_id: string; prev_rank: number | null; weeks_on: number }[] }),
    sb.from("gfs_underground_songs").select("*").eq("status", "live").gt("live_at", new Date(Date.now() - UG.doorDays * 86400000).toISOString()),
  ]);
  const chartIds = (rows || []).map(r => r.song_id);
  const { data: chartSongs } = chartIds.length ? await sb.from("gfs_underground_songs").select("*").in("id", chartIds) : { data: [] as Song[] };
  const byId = new Map((chartSongs as Song[] || []).map(s => [s.id, s]));
  const doorSongs = shuffled((door as Song[]) || [], seed);
  const signed = await signPaths(sb, [...(chartSongs as Song[] || []), ...doorSongs].flatMap(s => [s.audio_path, s.cover_path]));

  const pub = (s: Song) => ({
    id: s.id, title: s.title, artist: s.artist_name, madeWith: s.made_with,
    stream: signed.get(s.audio_path) || null, cover: s.cover_path ? signed.get(s.cover_path) || null : null,
    own: !!viewer && s.user_id === viewer.id,
  });
  const chart = (rows || []).flatMap(r => {
    const s = byId.get(r.song_id);
    return s && s.status === "live" ? [{ ...pub(s), rank: r.rank, weeks: r.weeks_on, move: movement(r.rank, r.prev_rank), peak: s.peak_rank }] : [];
  });

  let me: Record<string, unknown> | null = null;
  if (viewer) {
    const m = await ugMember(sb, viewer);
    const day = easternDay();
    const [{ data: votes }, { data: mine }, { data: listens }] = await Promise.all([
      sb.from("gfs_underground_votes").select("song_id").eq("user_id", viewer.id).eq("day", day),
      sb.from("gfs_underground_songs").select("id, title, artist_name, status, status_note, submitted_at, peak_rank").eq("user_id", viewer.id).order("submitted_at", { ascending: false }).limit(20),
      sb.from("gfs_underground_listens").select("song_id, seconds").eq("user_id", viewer.id).eq("day", day),
    ]);
    me = {
      member: m.isMember, staff: m.staff,
      votesLeft: Math.max(0, UG.dailyVotes - (votes || []).length),
      votedToday: (votes || []).map(v => v.song_id),
      listened: Object.fromEntries((listens || []).map(l => [l.song_id, l.seconds])),
      songs: mine || [],
    };
  }
  return NextResponse.json({ chartDay, chart, door: doorSongs.map(pub), seed, rules: UG, me }, { headers: { "Cache-Control": "private, no-store" } });
}
