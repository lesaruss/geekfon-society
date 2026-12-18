// The public Top 10 by hearts (GFS Session 4, 2026-12-18; Sean, 2026-12-17: "an indicator of what
// songs are popular... a countdown or the top 10"). Reads radio_heart_top (migration
// 20261217_gfs_radio_hearts_geo.sql): one heart per person (an account counts once across its
// devices), team devices and devices that never played the radio left out. Server-only.
import { serviceClient } from "./supabaseAdmin";

export const TOP_DAYS = 30;
export type TopSong = { rank: number; songId: string; title: string; artist: string; slug: string | null; coverUrl: string | null; hearts: number };

export async function topHearted(days = TOP_DAYS, limit = 10): Promise<TopSong[]> {
  const sb = serviceClient();
  if (!sb) return [];
  const { data, error } = await sb.rpc("radio_heart_top", { p_days: days, p_limit: limit });
  if (error) { console.error("radio_heart_top", error.message); return []; }
  type Row = { song_id: string; title: string | null; artist: string | null; slug: string | null; cover_url: string | null; hearts: number | string };
  return ((data ?? []) as Row[])
    .filter(r => r.title && !/^\s*\[TEST\]/i.test(r.title) && !/^\s*\[TEST\]/i.test(r.artist || ""))
    .map((r, i) => ({ rank: i + 1, songId: r.song_id, title: r.title!, artist: r.artist || "", slug: r.slug, coverUrl: r.cover_url, hearts: Number(r.hearts) }));
}
