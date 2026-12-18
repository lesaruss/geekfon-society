// Radio hearts (Sean, 2026-12-17): "let the hearts be anonymous... they don't have to be logged in...
// If they're logged in, great, it saves it. If not, it's more of just like an indicator of what songs
// are popular." Anyone can heart; every heart is counted here (gfs_radio_hearts, one per device and
// song). A signed-in listener's hearts carry their account, so they follow them to any device.
// The listener's own list still lives on their device (components/radio2/useLiveRadio.ts).
//   POST { device, song, on, station }   heart or unheart one song
//   PUT  { device, hearts: [...] }       send this device's saved hearts (backfills hearts made before
//                                        2026-12-17); answers with the account's hearts when signed in
// Counts (radio_heart_top) skip team devices and devices that never played the radio.
import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { geoFrom } from "@/lib/server/geo";

type SongIn = { songId?: unknown; title?: unknown; artist?: unknown; slug?: unknown; coverUrl?: unknown; at?: unknown };
const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const ID = /^[A-Za-z0-9_.:-]{1,100}$/;

async function userOf(req: Request): Promise<string | null> {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const sb = serviceClient();
  if (!token || !sb) return null;
  const { data: { user } } = await sb.auth.getUser(token);
  return user?.id ?? null;
}

function row(device: string, s: SongIn, user: string | null, station: string | null, geo: ReturnType<typeof geoFrom>) {
  const songId = str(s.songId, 100);
  if (!songId || !ID.test(songId)) return null;
  const at = typeof s.at === "number" && s.at > 1.7e12 && s.at <= Date.now() + 60000 ? new Date(s.at).toISOString() : undefined;
  return {
    device_id: device, song_id: songId, user_id: user, station,
    title: str(s.title, 200), artist: str(s.artist, 120), slug: str(s.slug, 80), cover_url: str(s.coverUrl, 500),
    ...geo, ...(at ? { created_at: at } : {}),
  };
}

export async function POST(req: Request) {
  const sb = serviceClient();
  if (!sb) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  const device = str(b.device, 100);
  if (!device || !ID.test(device)) return NextResponse.json({ error: "device required" }, { status: 400 });
  const user = await userOf(req);
  const r = row(device, (b.song || {}) as SongIn, user, str(b.station, 80), geoFrom(req));
  if (!r) return NextResponse.json({ error: "song required" }, { status: 400 });
  if (b.on === false) {
    await sb.from("gfs_radio_hearts").delete().eq("device_id", device).eq("song_id", r.song_id);
    if (user) await sb.from("gfs_radio_hearts").delete().eq("user_id", user).eq("song_id", r.song_id);
    return NextResponse.json({ ok: true, on: false });
  }
  const { error } = await sb.from("gfs_radio_hearts").upsert(r, { onConflict: "device_id,song_id" });
  if (error) { console.error("radio heart", error.message); return NextResponse.json({ error: "Could not save" }, { status: 500 }); }
  return NextResponse.json({ ok: true, on: true });
}

export async function PUT(req: Request) {
  const sb = serviceClient();
  if (!sb) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  const device = str(b.device, 100);
  if (!device || !ID.test(device)) return NextResponse.json({ error: "device required" }, { status: 400 });
  const user = await userOf(req);
  const geo = geoFrom(req);
  const list: SongIn[] = Array.isArray(b.hearts) ? b.hearts.slice(0, 300) : [];
  const rows = list.map(s => row(device, s, user, null, geo)).filter((x): x is NonNullable<typeof x> => !!x);
  if (rows.length) {
    // Keep the first time each song was hearted on this device; only attach the account if signed in.
    const { error } = await sb.from("gfs_radio_hearts").upsert(rows, { onConflict: "device_id,song_id", ignoreDuplicates: true });
    if (error) console.error("radio hearts sync", error.message);
    if (user) await sb.from("gfs_radio_hearts").update({ user_id: user }).eq("device_id", device).is("user_id", null);
  }
  if (!user) return NextResponse.json({ ok: true, hearts: [] });
  const { data } = await sb.from("gfs_radio_hearts").select("song_id, title, artist, slug, cover_url, created_at").eq("user_id", user).order("created_at", { ascending: false }).limit(500);
  const seen = new Set<string>();
  const hearts = (data || []).filter(h => !seen.has(h.song_id) && seen.add(h.song_id)).map(h => ({
    songId: h.song_id, title: h.title, artist: h.artist, slug: h.slug, coverUrl: h.cover_url, at: new Date(h.created_at).getTime(),
  }));
  return NextResponse.json({ ok: true, hearts });
}
