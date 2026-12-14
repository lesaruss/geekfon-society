// GET /api/roster/<artist>/access   (Authorization: Bearer <supabase token>)
//
// Everything on an artist's public roster that only a supporter may have,
// decided on the server. The page renders the free view (singles in full,
// 30-second previews, Identity card); this route upgrades it for a viewer
// who is entitled:
//   - supporter of this artist (or Lifetime): signed full streams + lyrics
//     for every vault song, downloads where the purchase includes them, and
//     the full fan Bible;
//   - not a supporter but owns individual songs (LESARs): full streams for
//     just those songs.
// A visitor with no session gets { supporter: false } and nothing else.
// Signed URLs are short-lived and per request; no vault path is returned.

import { NextRequest, NextResponse } from "next/server";
import { loadArtistRows, accessOf } from "@/lib/server/depot";
import { signStreams, asDownload } from "@/lib/server/depot";
import { viewerFromRequest, entitlementFor } from "@/lib/server/entitlements";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { loadFanBible } from "@/lib/server/bible";
import { loadGallery } from "@/lib/server/gallery";
import { loadSocial } from "@/lib/server/social";
import { loadArtistDepot } from "@/lib/server/depot";
import type { SocialPost } from "@/lib/artistPage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Long enough to cover a listening session (seeking re-requests the same
// URL), short enough that a copied link goes stale the same day.
const STREAM_TTL_SECONDS = 6 * 60 * 60;

type SongGrant = {
  stream: string;
  download?: string;
  lyricsEn: string | null;
  lyricsOriginal: string | null;
  lyricsOriginalLang: string | null;
};

function fileName(artist: string, title: string): string {
  return `${artist} - ${title}.mp3`.replace(/[\\/:*?"<>|]+/g, "");
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ artist: string }> }) {
  const { artist } = await params;
  const noStore = { "Cache-Control": "private, no-store" };

  const viewer = await viewerFromRequest(req);
  if (!viewer) return NextResponse.json({ signedIn: false, supporter: false, songs: {} }, { headers: noStore });

  const ent = await entitlementFor(viewer, artist);
  const { rows, rule } = await loadArtistRows(artist, true);

  // An album supporter hears that album's songs; songs on other albums (or
  // on none yet) stay previews until they buy that album too.
  let onOwnedAlbum: (id: string) => boolean = () => true;
  if (ent.supporter && ent.albumIds) {
    const owned = ent.albumIds;
    const { data: tracks } = await serviceClient()!.from("gfs_album_tracks").select("song_id, album_id").in("album_id", [...owned]);
    const songIds = new Set((tracks ?? []).map((t: { song_id: string }) => t.song_id));
    onOwnedAlbum = id => songIds.has(id);
  }
  // Society members stream every song but download only songs on albums they bought.
  let canDownload: (id: string) => boolean = () => ent.download;
  if (ent.reason === "society") {
    const own = ent.ownedAlbumIds;
    if (!own || !ent.download) canDownload = () => false;
    else if (own !== "all") {
      const { data: tracks } = await serviceClient()!.from("gfs_album_tracks").select("song_id").in("album_id", [...own]);
      const ownedSongs = new Set((tracks ?? []).map((t: { song_id: string }) => t.song_id));
      canDownload = id => ownedSongs.has(id);
    }
  }
  const grantRows = rows.filter(r => {
    if (!r.src_path || accessOf(r, rule) === "single") return false;
    return (ent.supporter && onOwnedAlbum(r.id)) || ent.ownedTitles.has(r.title);
  });

  // Downloads of public singles for supporters with download rights.
  const singleRows = ent.download ? rows.filter(r => r.src_path && accessOf(r, rule) === "single" && canDownload(r.id)) : [];
  // Every URL this viewer gets, signed in one storage request.
  const signed = await signStreams([...grantRows, ...singleRows].map(r => r.src_path!), STREAM_TTL_SECONDS);

  const songs: Record<string, SongGrant> = {};
  for (const r of grantRows) {
    const stream = signed.get(r.src_path!);
    if (!stream) continue;
    const owned = ent.ownedTitles.has(r.title);
    songs[r.id] = {
      stream,
      ...((ent.download && canDownload(r.id)) || owned ? { download: asDownload(stream, fileName(artist, r.title)) } : {}),
      lyricsEn: r.lyrics_en,
      lyricsOriginal: r.lyrics_original,
      lyricsOriginalLang: r.lyrics_original_lang,
    };
  }

  const downloads: Record<string, string> = {};
  for (const r of singleRows) {
    const url = signed.get(r.src_path!);
    if (url) downloads[r.id] = asDownload(url, fileName(artist, r.title));
  }

  // Members (Sean, 2026-11-21: "when they click exclusive ... if they're
  // logged in, they would see them"): any signed-in account sees the queued
  // social posts and the album music videos before they go public.
  const memberExtras = (async () => {
    const [{ data: row }, depot] = await Promise.all([
      serviceClient()!.from("gfs_artists").select("profile").eq("slug", artist).maybeSingle(),
      loadArtistDepot(artist),
    ]);
    const social = await loadSocial(artist, (row?.profile as { pulse?: Parameters<typeof loadSocial>[1] } | null)?.pulse);
    const albumVideos: Record<string, Record<string, string>> = {};
    for (const a of depot.albums) for (const v of a.videos) (albumVideos[a.id] ??= {})[v.id] = v.url;
    return { exclusive: social.queued as SocialPost[], albumVideos };
  })();

  const [bible, gallery] = await Promise.all([
    ent.supporter ? loadFanBible(artist, { full: true }) : Promise.resolve(undefined),
    // Signed-in non-supporters get only what the page already shows; no need to re-sign.
    ent.supporter ? loadGallery(artist, ent.reason === "staff" ? "admin" : "supporter") : Promise.resolve(undefined),
  ]);

  return NextResponse.json(
    {
      signedIn: true,
      supporter: ent.supporter,
      allArtists: ent.allArtists,
      reason: ent.reason,
      download: ent.download,
      songs,
      downloads,
      staff: ent.reason === "staff",
      // Which albums this viewer owns (2026-11-17, albums as their own $11
      // purchases): "all" for staff, Lifetime, Pro and artist-wide unlocks.
      // Society members (streaming) own only what they bought, so Buy album stays on the rest.
      ownedAlbums: ent.reason === "society"
        ? (ent.ownedAlbumIds === "all" ? "all" : ent.ownedAlbumIds ? [...ent.ownedAlbumIds] : [])
        : ent.supporter ? (ent.albumIds ? [...ent.albumIds] : "all") : [],
      ...(bible ? { bible } : {}),
      ...(gallery ? { gallery } : {}),
      ...(await memberExtras),
    },
    { headers: noStore }
  );
}
