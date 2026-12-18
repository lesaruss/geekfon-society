// GeekFon Radio's rotation, built from the depot. Server-only.
//
// CONTROL vs CONTENT. radio_tracks stays the control plane: the admin Radio
// Schedule page (dashboard/radio-schedule) decides which songs are on air
// (is_public, release_date) and in what order (radio_order, sort_order), and
// pinned overrides reference radio_tracks ids. The AUDIO and METADATA now
// come from the linked depot row (pulse_songs.source_radio_track_id): the
// depot's stream, its real duration (radio_tracks had 15 nulls defaulting
// to 180s, which cut songs short or left dead air) and the artist's real
// name. Verified 2026-10-04: all 67 songs on air link to a live depot row.
//
// One builder for every surface (/radio, the homepage mini player, the admin
// Command Center's Now Playing) so the synced clock agrees everywhere.
//
// VAULT SONGS ON AIR. The rotation is unchanged from before this switch, so
// unreleased songs that Sean has on air keep playing in full, as they did.
// Their URLs are short-lived signed links rather than public bucket paths.
// Whether radio should play only public singles for non-supporters is an
// open decision in the geekfon-launch playbook (radio ideas, V session).

import { serviceClient } from "./supabaseAdmin";
import { STREAM_BUCKET, publicStreamUrl, titleKey, labelStates, sizedImage, depotSlug, type LabelState } from "./depot";
import type { RadioTrack, ScheduleOverride } from "@/lib/radioSchedule";
import { pickedPlayable, type NfRow, type NfSong } from "@/lib/newFindsRadio";

const SIGNED_TTL_SECONDS = 24 * 60 * 60;
const MAIN_STATION_SLUG = "main";

// ---------------------------------------------------------------------------
// Sponsor spots (Sean, 2026-10-05): a station's own artist reads a short spot
// with their instrumental underneath, BETWEEN songs, never over one. Each
// station's active public.radio_spots rows are slotted into its rotation after
// every `every_n_songs` songs, taking turns when a station has several. Being
// part of the rotation keeps the synced clock identical for every listener.
// Managed from the admin Radio Schedule page (Spots).

type SpotRow = { label: string; kind?: string | null; sponsor_name: string; voiced_by: string | null; src_url: string; duration_seconds: number; click_url: string | null; every_n_songs: number; starts_at: string | null; ends_at: string | null };

async function stationSpots(sb: NonNullable<ReturnType<typeof serviceClient>>, slug: string): Promise<SpotRow[]> {
  const { data } = await sb
    .from("radio_spots")
    .select("label, kind, sponsor_name, voiced_by, src_url, duration_seconds, click_url, every_n_songs, starts_at, ends_at")
    .eq("is_active", true)
    .contains("station_slugs", [slug])
    .order("sort_order", { ascending: true });
  const now = Date.now();
  return ((data ?? []) as SpotRow[]).filter(s =>
    (!s.starts_at || Date.parse(s.starts_at) <= now) && (!s.ends_at || Date.parse(s.ends_at) > now));
}

function withSpots(rotation: RadioTrack[], spots: SpotRow[], names: Map<string, string>): RadioTrack[] {
  if (!spots.length || !rotation.length) return rotation;
  const every = Math.max(1, Math.min(...spots.map(s => s.every_n_songs || 4)));
  const out: RadioTrack[] = [];
  let next = 0;
  rotation.forEach((t, i) => {
    out.push(t);
    if ((i + 1) % every !== 0) return;
    const s = spots[next++ % spots.length];
    out.push({
      kind: "spot",
      path: s.src_url,
      title: s.label,
      artist: (s.voiced_by && names.get(s.voiced_by)) || s.sponsor_name,
      durationSeconds: Number(s.duration_seconds),
      linkUrl: s.click_url || undefined,
      // Artist drops (kind "drop") carry no sponsor: the player shows them as the artist saying hello.
      sponsor: s.kind === "drop" ? undefined : s.sponsor_name,
    });
  });
  return out;
}

// Radio plays every song in the catalog, released or not, for discovery:
// listeners can't pick or see what's next (Sean, 2026-10-04). The Radio
// Schedule's per-track on/off is the way to hold a song back. Release state
// only decides whether a song streams from its public path (out now) or a
// signed link (everything else).
function labelSingle(states: Map<string, LabelState>, artist: string, id: string): boolean | null {
  const st = states.get(artist);
  return st ? st.liveIds.has(id) : null;
}

type RtRow = { id: string; artist_slug: string; title: string; radio_order: number | null; sort_order: number | null };
type PsRow = { id: string; title: string; primary_artist_slug: string; src_path: string | null; duration_seconds: number | null; source_radio_track_id: string; cover_art_path: string | null; thumb_path: string | null };

// mode "urls": path is a playable URL (public for singles, signed for vault).
// mode "ids":  path is the depot song id; for server-side Now Playing only.
export async function buildRadioSchedule(mode: "urls" | "ids"): Promise<{ rotation: RadioTrack[]; overrides: ScheduleOverride[] }> {
  const sb = serviceClient();
  if (!sb) return { rotation: [], overrides: [] };
  const nowIso = new Date().toISOString();

  const [{ data: rt }, { data: ov }, { data: artists }, spots] = await Promise.all([
    sb.from("radio_tracks")
      .select("id, artist_slug, title, radio_order, sort_order")
      .eq("is_public", true)
      .neq("src_path", "PENDING")
      .lte("release_date", nowIso)
      .order("radio_order", { ascending: true, nullsFirst: false })
      .order("artist_slug", { ascending: true })
      .order("sort_order", { ascending: true }),
    sb.from("radio_schedule_overrides")
      .select("kind, label, ad_src_path, starts_at, duration_seconds, cadence_seconds, track_id")
      .eq("is_active", true),
    sb.from("gfs_artists").select("slug, name, profile"),
    stationSpots(sb, MAIN_STATION_SLUG),
  ]);

  const rtRows = (rt ?? []) as RtRow[];
  const pinnedIds = (ov ?? []).filter((o: { kind: string; track_id: string | null }) => o.kind === "pinned" && o.track_id).map((o: { track_id: string }) => o.track_id);
  const linkIds = Array.from(new Set([...rtRows.map(r => r.id), ...pinnedIds]));
  const { data: ps } = linkIds.length
    ? await sb.from("pulse_songs")
        .select("id, title, primary_artist_slug, src_path, duration_seconds, source_radio_track_id, cover_art_path, thumb_path")
        .in("source_radio_track_id", linkIds)
        .is("retired_at", null)
        // Radio hold (Sean, 2026-11-27): a held song plays nowhere, e.g. until its cover art is done.
        .eq("radio_hold", false)
    : { data: [] as PsRow[] };
  const byRt = new Map(((ps ?? []) as PsRow[]).map(p => [p.source_radio_track_id, p]));

  type ArtistRow = { slug: string; name: string | null; profile: { tracks?: { n?: string; v?: string }[] } | null };
  const names = new Map<string, string>();
  const singles = new Set<string>(); // `${artist}|${titleKey}`
  for (const a of (artists ?? []) as ArtistRow[]) {
    if (a.name) names.set(a.slug, a.name);
    for (const t of a.profile?.tracks ?? []) if (t.v === "public" && t.n) singles.add(`${a.slug}|${titleKey(t.n)}`);
  }

  const states = await labelStates(((ps ?? []) as PsRow[]).map(p => p.primary_artist_slug));
  const songs = new Map<string, PsRow>(); // depot id -> row, for everything referenced
  for (const p of (ps ?? []) as PsRow[]) {
    songs.set(p.id, p);
  }
  const isSingleRow = (p: { id: string; primary_artist_slug: string; title: string }) =>
    labelSingle(states, p.primary_artist_slug, p.id) ?? singles.has(`${p.primary_artist_slug}|${titleKey(p.title)}`);

  // Resolve each referenced song's playable URL once.
  const urlFor = new Map<string, string>();
  if (mode === "urls") {
    const vault: PsRow[] = [];
    for (const p of songs.values()) {
      if (!p.src_path) continue;
      if (isSingleRow(p)) urlFor.set(p.id, publicStreamUrl(p.src_path));
      else vault.push(p);
    }
    if (vault.length) {
      const { data: signed } = await sb.storage.from(STREAM_BUCKET).createSignedUrls(vault.map(v => v.src_path!), SIGNED_TTL_SECONDS);
      (signed ?? []).forEach((s, i) => { if (s.signedUrl) urlFor.set(vault[i].id, s.signedUrl); });
    }
  }
  const pathOf = (p: PsRow) => (mode === "ids" ? p.id : urlFor.get(p.id));
  const artistOf = (p: PsRow) => names.get(p.primary_artist_slug) || p.primary_artist_slug;

  const rotation: RadioTrack[] = [];
  for (const r of rtRows) {
    const p = byRt.get(r.id);
    const path = p && pathOf(p);
    if (!p || !path) continue;
    rotation.push({ artist: artistOf(p), slug: p.primary_artist_slug, songId: p.id, title: p.title, path, durationSeconds: p.duration_seconds || 180, coverUrl: radioCover(p) });
  }

  type OvRow = { kind: string; label: string | null; ad_src_path: string | null; starts_at: string | null; duration_seconds: number | null; cadence_seconds: number | null; track_id: string | null };
  const overrides: ScheduleOverride[] = ((ov ?? []) as OvRow[]).flatMap((o): ScheduleOverride[] => {
    if (o.kind === "pinned" && o.starts_at && o.track_id) {
      const p = byRt.get(o.track_id);
      const path = p && pathOf(p);
      if (!p || !path) return [];
      return [{
        kind: "pinned",
        path,
        title: p.title,
        artist: artistOf(p),
        slug: p.primary_artist_slug,
        songId: p.id,
        coverUrl: radioCover(p),
        startsAtMs: new Date(o.starts_at).getTime(),
        durationSeconds: o.duration_seconds || p.duration_seconds || 180,
        label: o.label || undefined,
      }];
    }
    if (o.kind === "ad_cadence") {
      return [{
        kind: "ad_cadence",
        // Ads live in the same public bucket as before; they are not vault audio.
        adSrcPath: o.ad_src_path ? (mode === "urls" ? publicStreamUrl(o.ad_src_path) : o.ad_src_path) : null,
        cadenceSeconds: o.cadence_seconds || 0,
        durationSeconds: o.duration_seconds || 30,
        label: o.label || undefined,
      }];
    }
    return [];
  });

  return { rotation: withSpots(rotation, spots, names), overrides };
}

// ---------------------------------------------------------------------------
// Genre stations (Sean, 2026-10-04): "having just one radio station that
// plays every song may not be appealing, especially if people don't like
// J-pop." Each station in public.gfs_radio_stations names its ARTISTS, and
// plays every non-remix depot song by them, so a newly imported song joins its
// artist's station with no manual step. Unreleased songs play in full here
// too: Sean, same day, "everything minus the remixes... fair game."
//
// Order is a stable round-robin across the station's artists (each artist's
// songs by sort_order, then title), so listeners hear a mix instead of one
// artist's whole catalog in a row, and every listener's synced clock agrees.

// Each station's color and ink (text on that color) come from the database
// (Sean, 2026-11-11), so the GeekFon brand sequence restyles the player
// without code. `seasonal` is a station that holds its songs (exclusive), like
// Holiday Radio, shown on its own shelf.
export type RadioStation = { slug: string; name: string; tagline: string | null; color?: string | null; ink?: string | null; seasonal?: boolean };

export const MAIN_STATION: RadioStation = { slug: MAIN_STATION_SLUG, name: "GeekFon Radio", tagline: "The whole roster", color: "#ECE22D", ink: "#0B0B0C", seasonal: false };

type StationRow = { slug: string; name: string; tagline: string | null; color: string | null; ink: string | null; exclusive: boolean | null };
const toStation = (r: StationRow): RadioStation => ({ slug: r.slug, name: r.name, tagline: r.tagline, color: r.color, ink: r.ink, seasonal: !!r.exclusive });

export async function listStations(): Promise<RadioStation[]> {
  const sb = serviceClient();
  if (!sb) return [MAIN_STATION];
  const [{ data }, finds] = await Promise.all([
    sb
      .from("gfs_radio_stations")
      .select("slug, name, tagline, color, ink, exclusive")
      .eq("active", true)
      .order("sort_order", { ascending: true }),
    newFindsSongs(sb),
  ]);
  // New Finds joins the dial once at least one picked song can play.
  return [MAIN_STATION, ...((data ?? []) as StationRow[]).map(toStation), ...(finds.length ? [NEW_FINDS_STATION] : [])];
}

// ---------------------------------------------------------------------------
// New Finds on the air (Sean, 2026-12-02, Decision 3; built 2026-12-18): songs
// outside artists sent from geekfon.ai/new-finds that a person picked in the
// staff queue (dashboard/new-finds). Not a gfs_radio_stations row: the station
// exists only while there is something to play, so it never shows up empty.
// A song plays when its submission is "picked", the reviewer ticked it, it was
// an uploaded file (links cannot stream) and its length was measured at pick
// time (picked_durations; without it the synced clock would cut it short or
// leave dead air). [TEST] rows never play. Order: the day's seeded shuffle,
// the same for every listener, looped. Audio is a signed link from the
// private gfs-new-talent bucket.

export const NEW_FINDS_SLUG = "new-finds";
export const NEW_FINDS_STATION: RadioStation = { slug: NEW_FINDS_SLUG, name: "New Finds", tagline: "Outside artists, picked by a person", color: "#3EBFEE", ink: "#0B0B0C", seasonal: false };
const NEW_FINDS_BUCKET = "gfs-new-talent";

/** The picked New Finds songs that can play, in a stable order. */
async function newFindsSongs(sb: NonNullable<ReturnType<typeof serviceClient>>): Promise<NfSong[]> {
  const { data, error } = await sb
    .from("gfs_new_talent_submissions")
    .select("id, artist_name, songs, picked_song_titles, picked_durations")
    .eq("status", "picked")
    .order("reviewed_at", { ascending: true });
  if (error) return [];
  return pickedPlayable((data ?? []) as NfRow[]);
}

export async function buildNewFindsSchedule(): Promise<{ rotation: RadioTrack[]; overrides: ScheduleOverride[] } | null> {
  const sb = serviceClient();
  if (!sb) return null;
  const songs = await newFindsSongs(sb);
  if (!songs.length) return null;
  const { data: signed } = await sb.storage.from(NEW_FINDS_BUCKET).createSignedUrls(songs.map(s => s.path), SIGNED_TTL_SECONDS);
  const url = new Map<string, string>();
  (signed ?? []).forEach((x, i) => { if (x.signedUrl) url.set(songs[i].id, x.signedUrl); });
  const playable: RadioTrack[] = songs.filter(s => url.has(s.id)).map(s => ({
    artist: s.artist, songId: s.id, title: s.title, path: url.get(s.id)!, durationSeconds: s.durationSeconds, coverUrl: null,
  }));
  if (!playable.length) return null;
  const day = new Date().toISOString().slice(0, 10);
  const shuffled = seededShuffle(playable, `${NEW_FINDS_SLUG}|${day}`);
  const spots = await stationSpots(sb, NEW_FINDS_SLUG);
  return { rotation: withSpots(shuffled, spots, new Map()), overrides: [] };
}

// The song's cover art for the radio's center circle (Sean, 2026-10-05), as a
// resized square copy.
function radioCover(p: { cover_art_path: string | null; thumb_path: string | null }): string | null {
  return sizedImage(p.cover_art_path || p.thumb_path, 720, "cover");
}

type StationSong = PsRow & { is_remix: boolean | null; sort_order: number | null };

export async function buildStationSchedule(slug: string): Promise<{ rotation: RadioTrack[]; overrides: ScheduleOverride[] } | null> {
  if (slug === MAIN_STATION.slug) return buildRadioSchedule("urls");
  if (slug === NEW_FINDS_SLUG) return buildNewFindsSchedule();
  const sb = serviceClient();
  if (!sb) return null;

  const { data: station } = await sb
    .from("gfs_radio_stations")
    .select("slug, artist_slugs, song_ids, include_remixes")
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (!station) return null;
  const songIds = (station.song_ids ?? []) as string[];

  // Two kinds of station (2026-10-04): an artist lineup (genre stations), or
  // a hand-picked song list from any artist (Holiday Radio). Songs held by an
  // `exclusive` station (seasonal ones) stay off every other station.
  let q = sb
    .from("pulse_songs")
    .select("id, title, primary_artist_slug, src_path, duration_seconds, source_radio_track_id, is_remix, sort_order, cover_art_path, thumb_path")
    .is("retired_at", null)
    .eq("radio_hold", false)
    .not("src_path", "is", null);
  q = songIds.length ? q.in("id", songIds) : q.in("primary_artist_slug", (station.artist_slugs ?? []) as string[]);
  if (!station.include_remixes) q = q.eq("is_remix", false);
  const [{ data: rawSongs }, { data: exclusiveRows }, spots] = await Promise.all([
    q,
    sb.from("gfs_radio_stations").select("slug, song_ids").eq("active", true).eq("exclusive", true).neq("slug", slug),
    stationSpots(sb, slug),
  ]);
  const heldElsewhere = new Set(((exclusiveRows ?? []) as { song_ids: string[] | null }[]).flatMap(r => r.song_ids ?? []));
  const candidates = ((rawSongs ?? []) as StationSong[]).filter(s => !heldElsewhere.has(s.id));
  const states = await labelStates(candidates.map(s => s.primary_artist_slug));
  const songs = candidates;

  // Artist order: the lineup as listed, or for a song list, the order the
  // artists first appear in it.
  const artists: string[] = songIds.length
    ? Array.from(new Set(songIds.map(id => songs.find(s => s.id === id)?.primary_artist_slug).filter((a): a is string => !!a)))
    : ((station.artist_slugs ?? []) as string[]);
  const voices = spots.map(sp => sp.voiced_by).filter((v): v is string => !!v);
  const { data: artistRows } = await sb.from("gfs_artists").select("slug, name, profile").in("slug", Array.from(new Set([...artists, ...voices])));

  type ArtistRow = { slug: string; name: string | null; profile: { tracks?: { n?: string; v?: string }[] } | null };
  const names = new Map<string, string>();
  const singles = new Set<string>();
  for (const a of (artistRows ?? []) as ArtistRow[]) {
    if (a.name) names.set(a.slug, a.name);
    for (const t of a.profile?.tracks ?? []) if (t.v === "public" && t.n) singles.add(`${a.slug}|${titleKey(t.n)}`);
  }

  // Per-artist queues in a stable order, then interleave.
  const queues = artists.map(a =>
    songs
      .filter(s => s.primary_artist_slug === a)
      .sort((x, y) => (x.sort_order ?? 9999) - (y.sort_order ?? 9999) || x.title.localeCompare(y.title))
  );
  const ordered: StationSong[] = [];
  for (let i = 0; queues.some(qu => i < qu.length); i++) {
    for (const qu of queues) if (i < qu.length) ordered.push(qu[i]);
  }

  const rotation = await tracksFor(sb, ordered, names, singles, states);
  return { rotation: withSpots(rotation, spots, names), overrides: [] };
}

// Depot rows to playable radio tracks. Singles stream from their public path;
// everything else is a signed link (one storage request for all of them).
async function tracksFor(
  sb: NonNullable<ReturnType<typeof serviceClient>>,
  ordered: StationSong[],
  names: Map<string, string>,
  singles: Set<string>,
  states: Map<string, LabelState>,
): Promise<RadioTrack[]> {
  const isSingleRow = (s: StationSong) =>
    labelSingle(states, s.primary_artist_slug, s.id) ?? singles.has(`${s.primary_artist_slug}|${titleKey(s.title)}`);
  const vault = ordered.filter(s => !isSingleRow(s));
  const signedBy = new Map<string, string>();
  if (vault.length) {
    const { data: signed } = await sb.storage.from(STREAM_BUCKET).createSignedUrls(vault.map(v => v.src_path!), SIGNED_TTL_SECONDS);
    (signed ?? []).forEach((s, i) => { if (s.signedUrl) signedBy.set(vault[i].id, s.signedUrl); });
  }
  const rotation: RadioTrack[] = [];
  for (const s of ordered) {
    const path = signedBy.get(s.id) ?? (isSingleRow(s) ? publicStreamUrl(s.src_path!) : undefined);
    if (!path) continue;
    rotation.push({ artist: names.get(s.primary_artist_slug) || s.primary_artist_slug, slug: s.primary_artist_slug, songId: s.id, title: s.title, path, durationSeconds: s.duration_seconds || 180, coverUrl: radioCover(s) });
  }
  return rotation;
}

// ---------------------------------------------------------------------------
// Artist radio (Sean, 2026-11-12: every artist gets their own artist radio).
// Station slug "artist:<slug>". One synced rotation of the artist's own songs
// only (no remixes), shuffled daily and looped (Sean, 2026-11-17; it used to
// continue into their genre station). Songs a seasonal station holds stay
// off, as on every other station. The player shows it as "<Artist> Radio" in the artist's
// accent color (gfs_artists.profile.accent).

export const ARTIST_STATION_PREFIX = "artist:";

/** Deterministic shuffle: the same order for every listener for a given seed (FNV-1a hash into mulberry32). */
function seededShuffle<T>(list: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  let t = h >>> 0;
  const rand = () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const ARTIST_STATION = /^artist:([a-z0-9-]{1,64})$/;

export function artistStationSlug(slug: string): string { return `${ARTIST_STATION_PREFIX}${slug}`; }

/** Text color that reads on a background color: near-black or white. */
export function inkFor(hex: string | null | undefined): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#FFFFFF";
  const n = parseInt(m[1], 16);
  const lin = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  // Pick whichever of the two inks has the higher contrast ratio.
  return (L + 0.05) / 0.0545 >= 1.05 / (L + 0.05) ? "#0B0B0C" : "#FFFFFF";
}

export type ArtistStationInfo = RadioStation & { artistSlug: string; basedOn: string[] };

export async function buildArtistSchedule(station: string): Promise<{ rotation: RadioTrack[]; overrides: ScheduleOverride[]; info: ArtistStationInfo } | null> {
  const m = ARTIST_STATION.exec(station);
  if (!m) return null;
  const sb = serviceClient();
  if (!sb) return null;
  const slug = depotSlug(m[1]);

  const [{ data: artist }, { data: lineups }, { data: exclusiveRows }, { data: rawSongs }] = await Promise.all([
    sb.from("gfs_artists").select("slug, name, profile").eq("slug", slug).maybeSingle(),
    sb.from("gfs_radio_stations").select("slug, name, artist_slugs, exclusive").eq("active", true).contains("artist_slugs", [slug]).order("sort_order", { ascending: true }),
    sb.from("gfs_radio_stations").select("slug, song_ids").eq("active", true).eq("exclusive", true),
    sb.from("pulse_songs")
      .select("id, title, primary_artist_slug, src_path, duration_seconds, source_radio_track_id, is_remix, sort_order, cover_art_path, thumb_path")
      .eq("primary_artist_slug", slug).eq("is_remix", false).is("retired_at", null).eq("radio_hold", false).not("src_path", "is", null),
  ]);
  if (!artist) return null;
  type ArtistRow = { slug: string; name: string | null; profile: { accent?: string; tracks?: { n?: string; v?: string }[] } | null };
  const a = artist as ArtistRow;
  const name = a.name || slug;
  const held = new Set(((exclusiveRows ?? []) as { song_ids: string[] | null }[]).flatMap(r => r.song_ids ?? []));
  const own = ((rawSongs ?? []) as StationSong[])
    .filter(s => !held.has(s.id))
    .sort((x, y) => (x.sort_order ?? 9999) - (y.sort_order ?? 9999) || x.title.localeCompare(y.title));

  const names = new Map<string, string>([[slug, name]]);
  const singles = new Set<string>();
  for (const t of a.profile?.tracks ?? []) if (t.v === "public" && t.n) singles.add(`${slug}|${titleKey(t.n)}`);
  const states = await labelStates([slug]);
  const mine = await tracksFor(sb, own, names, singles, states);

  // Only the artist (Sean, 2026-11-17): "when I click on the radio station
  // for that particular artist ... I should just hear their songs in a loop."
  // The old rotation appended the whole genre station after the artist's few
  // songs; live radio joins wherever the clock is in the loop, so listeners
  // usually landed in the borrowed part (often Roxanne on Anime Radio). Now:
  // the artist's songs only, shuffled, the same order for every listener
  // (seeded by artist and UTC day, so it reshuffles daily), looped. Spots
  // tagged for this station ("artist:<slug>" in radio_spots.station_slugs),
  // e.g. short artist drops, play between songs.
  const genre = ((lineups ?? []) as { slug: string; name: string; exclusive: boolean | null }[]).filter(s => !s.exclusive);
  const day = new Date().toISOString().slice(0, 10);
  const shuffled = seededShuffle(mine, `${slug}|${day}`);
  const spots = await stationSpots(sb, artistStationSlug(slug));

  const accent = a.profile?.accent || MAIN_STATION.color || "#ECE22D";
  const info: ArtistStationInfo = {
    slug: artistStationSlug(slug),
    name: `${name} Radio`,
    tagline: `Only ${name}, on shuffle`,
    color: accent,
    ink: inkFor(accent),
    seasonal: false,
    artistSlug: slug,
    basedOn: genre.length ? genre.map(s => s.slug) : [MAIN_STATION.slug],
  };
  // An artist station is a short loop (8 to 12 songs), so one pass only reaches
  // the first two or three drops. Repeat the day's shuffle until every drop
  // fits once per loop, so all of them get airtime (Sean, 2026-11-17, drops on air).
  const every = spots.length ? Math.max(1, Math.min(...spots.map(x => x.every_n_songs || 4))) : 1;
  const perPass = Math.max(1, Math.floor(shuffled.length / every));
  const passes = spots.length && shuffled.length ? Math.min(6, Math.ceil(spots.length / perPass)) : 1;
  const looped = passes > 1 ? Array.from({ length: passes }, () => shuffled).flat() : shuffled;
  return { rotation: withSpots(looped, spots, names), overrides: [], info };
}

// Stations an artist can be heard on, for the "on GeekFon Radio" strip on
// their page: GeekFon Radio itself, every lineup station that lists them,
// and any song-list station (Holiday) holding one of their announced songs.
export async function stationsFeaturing(artistSlug: string): Promise<RadioStation[]> {
  const sb = serviceClient();
  if (!sb) return [MAIN_STATION];
  const [{ data: stations }, { data: songs }] = await Promise.all([
    sb.from("gfs_radio_stations").select("slug, name, tagline, color, ink, exclusive, artist_slugs, song_ids").eq("active", true).order("sort_order", { ascending: true }),
    sb.from("pulse_songs").select("id").eq("primary_artist_slug", artistSlug).is("retired_at", null),
  ]);
  const mine = new Set(((songs ?? []) as { id: string }[]).map(s => s.id));
  type Row = StationRow & { artist_slugs: string[] | null; song_ids: string[] | null };
  const featured = ((stations ?? []) as Row[]).filter(s =>
    (s.song_ids?.length ? s.song_ids.some(id => mine.has(id)) : (s.artist_slugs ?? []).includes(artistSlug))
  );
  return [MAIN_STATION, ...featured.map(toStation)];
}
