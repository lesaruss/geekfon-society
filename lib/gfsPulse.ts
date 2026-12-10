// GeekFon Pulse (Sean, 2026-12-07): the GeekFon magazine. Every artist story and interview in one place,
// not only on the artist pages, because the story is what brings people back to support the artist.
// Stories live in each artist's gfs_artists.profile.news (unchanged); lib/server/artistPage.loadPulse flattens them.

export type PulseStory = {
  key: string;
  artist: string;        // gfs_artists slug
  artistName: string;
  accent: string;
  ink: string;
  picture: string | null;
  title: string;
  blurb: string | null;
  tag: string | null;
  date: string | null;
  time: number;          // for sorting, newest first; 0 when the date does not parse
  thumb: string | null;
  href: string;
  archive: string | null; // "2022": a story run from the GeekFon archives, with a disclosure note in the article
};

export type PulseKind = "interview" | "behind" | "story";

/** Interview, Behind the Music, or an artist's own story (every other tag). */
export function pulseKind(tag: string | null): PulseKind {
  const t = (tag || "").toLowerCase();
  if (t.startsWith("interview")) return "interview";
  if (t.includes("behind the music")) return "behind";
  return "story";
}
