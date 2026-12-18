// New Finds on the air: which picked songs can play (2026-12-18). Pure, so
// tests/newFindsRadio.test.mjs can check it; lib/server/radio.ts builds the
// station from it. Rules: the submission is picked (the query), the reviewer
// ticked the song, it was an uploaded file (links cannot stream), its length was
// measured at pick time (20 seconds to 15 minutes), and [TEST] rows never play.

export type NfSong = { id: string; title: string; artist: string; path: string; durationSeconds: number };
export type NfRow = { id: string; artist_name: string; songs: { title?: string; kind?: string; path?: string }[] | null; picked_song_titles: string[] | null; picked_durations: Record<string, number> | null };


export function pickedPlayable(rows: NfRow[]): NfSong[] {
  const out: NfSong[] = [];
  for (const r of rows) {
    if (/^\s*\[TEST\]/i.test(r.artist_name || "")) continue;
    const picked = new Set(r.picked_song_titles ?? []);
    (r.songs ?? []).forEach((s, i) => {
      const title = (s.title || "").trim();
      const secs = Number(r.picked_durations?.[title]);
      if (!title || !picked.has(title) || s.kind !== "file" || !s.path || !(secs >= 20 && secs <= 900)) return;
      out.push({ id: `nf-${r.id}-${i}`, title, artist: r.artist_name.trim(), path: s.path.replace(/^gfs-new-talent\//, ""), durationSeconds: Math.round(secs) });
    });
  }
  return out;
}

