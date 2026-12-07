// The live roster, shared by the homepage stage, the roster page and the
// homepage data route. 13 artists (V is administrative and stays out, Sean
// 2026-07-13. Lord Zorlot is held back until he has songs. VOW added
// 2026-12-06, Sean).
export const ARTIST_ORDER = [
  "roxanne", "lex-from-brixton", "shamanic-resin", "riku",
  "straight-and-narrow", "nilo-wave", "rustblood-prophets", "mad-tings",
  "vuka", "likkle-bro", "likkle-sis", "mr-russell", "vow",
] as const;

export type StageArtist = {
  slug: string;
  name: string;
  tagline: string | null;
  accent: string;
  genre: string | null;
  /** Transparent full-body portrait: profile.stageUrl (drawn for the homepage) or profile.cutoutUrl. */
  cutout: string | null;
  /** Square face crop used in the group chat. */
  avatar: string | null;
  /** Released singles, newest choice first (profile.tracks with v "public"). */
  singles: string[];
};

/** Title match that ignores case, punctuation and spacing. */
export const titleKey = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "");

export type HomeChatLine = { id: string; from: string; name: string; avatar: string | null; accent: string | null; body: string };

export type HomeData = { artists: StageArtist[]; chat: HomeChatLine[]; lola: { avatar: string | null } };

// Supabase storage objects resized on the fly. Transparent PNGs come back as
// transparent WebP when the browser takes it.
export function sized(url: string | null, width: number): string | null {
  if (!url) return null;
  if (!url.includes("/storage/v1/object/public/")) return url;
  return url.replace("/storage/v1/object/public/", "/storage/v1/render/image/public/") + `?width=${width}&resize=contain&quality=82`;
}

// Group chat names that are not roster slugs: Logan's lines belong to the
// Logan Russell profile, slug mr-russell (one face, one link, Sean 2026-10-05;
// renamed from Mr. Russell 2026-10-23).
export const CHAT_TO_ROSTER: Record<string, string> = { logan: "mr-russell" };
