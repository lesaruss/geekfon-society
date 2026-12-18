"use client";
// Asks the server what this viewer may have on an artist's roster (see
// app/api/roster/[artist]/access). The page renders the free view first;
// this upgrades it in place once the answer comes back. Nothing here is
// trusted for gating: the server only returns what the viewer is entitled to.
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { FanBibleModule } from "@/lib/server/bible";
import type { GalleryItem } from "@/lib/server/gallery";
import type { SocialPost } from "@/lib/artistPage";

export type SongGrant = {
  stream: string;
  download?: string;
  lyricsEn: string | null;
  lyricsOriginal: string | null;
  lyricsOriginalLang: string | null;
};

export type RosterAccess = {
  loaded: boolean;
  signedIn: boolean;
  supporter: boolean;
  allArtists: boolean;
  download: boolean;
  songs: Record<string, SongGrant>;
  downloads: Record<string, string>;
  bible?: FanBibleModule[];
  staff: boolean;
  /** Why they have access: "society" = $11 a month member (streams all, owns only what they bought). */
  reason?: string;
  // Albums this viewer owns: "all" (staff, Lifetime, Pro, artist-wide unlock) or album ids.
  ownedAlbums: string[] | "all";
  gallery?: { items: GalleryItem[]; lockedCount: number };
  /** Members only: the queued social posts in full, and album music video urls by album id and video id. */
  exclusive?: SocialPost[];
  albumVideos?: Record<string, Record<string, string>>;
};

const EMPTY: RosterAccess = { loaded: false, signedIn: false, supporter: false, allArtists: false, download: false, songs: {}, downloads: {}, staff: false, ownedAlbums: [] };

export function useRosterAccess(slug: string, enabled = true): RosterAccess & { refresh: () => void } {
  const [access, setAccess] = useState<RosterAccess>(EMPTY);

  const load = useCallback(async () => {
    if (!enabled || !slug) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/roster/${encodeURIComponent(slug)}/access`, {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
        cache: "no-store",
      });
      if (!res.ok) { setAccess({ ...EMPTY, loaded: true }); return; }
      const body = await res.json();
      setAccess({
        loaded: true,
        signedIn: !!body.signedIn,
        supporter: !!body.supporter,
        allArtists: !!body.allArtists,
        download: !!body.download,
        songs: body.songs || {},
        downloads: body.downloads || {},
        bible: body.bible,
        staff: !!body.staff,
        reason: typeof body.reason === "string" ? body.reason : undefined,
        ownedAlbums: body.ownedAlbums === "all" ? "all" : Array.isArray(body.ownedAlbums) ? body.ownedAlbums : [],
        gallery: body.gallery,
        exclusive: Array.isArray(body.exclusive) ? body.exclusive : undefined,
        albumVideos: body.albumVideos,
      });
    } catch {
      setAccess({ ...EMPTY, loaded: true });
    }
  }, [slug, enabled]);

  useEffect(() => {
    load();
    // Returning from a support checkout: the Stripe webhook may land a few
    // seconds after the redirect, so check again shortly after.
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("checkout") === "success") {
      const t1 = setTimeout(load, 4000);
      const t2 = setTimeout(load, 12000);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [load]);

  // Only a real change of who is signed in re-asks: supabase-js also reports
  // SIGNED_IN each time a tab regains focus, which re-ran this request (and
  // its stream signing) over and over (2026-10-04).
  const userRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "INITIAL_SESSION") return;
      const id = session?.user?.id ?? null;
      const before = userRef.current;
      userRef.current = id;
      if (before === undefined || before === id) return;
      load();
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  return { ...access, refresh: load };
}
