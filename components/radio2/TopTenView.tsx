"use client";
// The public Top 10 by hearts (/top-10), GFS Session 4, 2026-12-18. Sean, 2026-12-17: "let the hearts
// be anonymous... an indicator of what songs are popular... a countdown or the top 10." Server data
// from lib/server/topHearts.ts. Copied from the About page layout (AboutView). English only for now.
import { useEffect } from "react";
import Link from "next/link";
import { useShell, artistHref } from "./RadioShell";
import { IcHeart, IcPlay, IcPause } from "./icons";
import type { TopSong } from "@/lib/server/topHearts";

const CSS = `
.gfr .gf-top{max-width:760px;padding-bottom:40px}
.gfr .gf-top .lede{color:#d6d6db;line-height:1.6;margin:14px 0 4px;font-size:16.5px}
.gfr .gf-top ol{list-style:none;padding:0;margin:22px 0 0;display:grid;gap:10px}
.gfr .gf-top li{display:grid;grid-template-columns:44px 52px 1fr auto;align-items:center;gap:14px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px}
.gfr .gf-top .rk{font-family:var(--display);font-weight:900;font-size:26px;letter-spacing:-.03em;text-align:center;color:var(--text)}
.gfr .gf-top li:first-child .rk{color:#ECE22D}
.gfr .gf-top .art{width:52px;height:52px;border-radius:8px;object-fit:cover;background:var(--surface-3);display:block}
.gfr .gf-top .tt{min-width:0}
.gfr .gf-top .tt b{display:block;color:var(--text);font-family:var(--display);font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gfr .gf-top .tt span,.gfr .gf-top .tt a{color:#b9b9c2;font-size:14px}
.gfr .gf-top .hc{display:flex;align-items:center;gap:8px;color:var(--text);font-weight:800;font-size:15px}
.gfr .gf-top .hc .pv{width:36px;height:36px;border-radius:50%;border:0;background:var(--surface-3);color:var(--text);display:grid;place-items:center;cursor:pointer}
.gfr .gf-top .empty{margin-top:22px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:18px;color:#d6d6db;line-height:1.6}
.gfr .gf-top .foot{color:#9a9aa3;font-size:14px;line-height:1.6;margin-top:18px}
.gfr .gf-top .cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.gfr .gf-top .cta .gh{background:var(--surface-3);color:var(--text)}
@media (max-width:560px){.gfr .gf-top li{grid-template-columns:30px 44px 1fr auto;gap:10px;padding:10px}.gfr .gf-top .art{width:44px;height:44px}.gfr .gf-top .rk{font-size:20px}}
`;

export default function TopTenView({ songs, days }: { songs: TopSong[]; days: number }) {
  const { setBaseTitle, R } = useShell();
  useEffect(() => { setBaseTitle("Top 10, GeekFon Society"); }, [setBaseTitle]);
  const pv = R.preview;
  return (
    <div className="gf-top">
      <style>{CSS}</style>
      <div className="vhead">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">Top 10</span></nav>
        <h1>The 10 most hearted songs</h1>
        <p className="lede">Counted from every heart listeners tap on GeekFon Radio over the last {days} days. One heart per person, signed in or not. The people decide what rises.</p>
      </div>

      {songs.length ? (
        <ol>
          {songs.map(s => {
            // Roster songs have a 30-second preview; New Finds songs play on the New Finds station.
            const canPreview = !s.songId.startsWith("nf-");
            const on = !!pv && pv.song.songId === s.songId;
            const playing = on && pv!.playing && !pv!.ended;
            return (
              <li key={s.songId}>
                <span className="rk" aria-label={`Number ${s.rank}`}>{s.rank}</span>
                {s.coverUrl ? <img className="art" src={s.coverUrl} alt="" loading="lazy" /> : <span className="art" />}
                <span className="tt">
                  <b>{s.title}</b>
                  {s.slug ? <Link href={artistHref(s.slug)}>{s.artist}</Link> : <span>{s.artist}</span>}
                </span>
                <span className="hc">
                  {canPreview ? (
                    <button type="button" className="pv" onClick={() => R.startPreview({ songId: s.songId, title: s.title, artist: s.artist, slug: s.slug || undefined, coverUrl: s.coverUrl })} aria-label={playing ? `Pause ${s.title}` : `Play a preview of ${s.title}`}>
                      {playing ? <IcPause /> : <IcPlay />}
                    </button>
                  ) : null}
                  <IcHeart on size={18} /><span aria-label={`${s.hearts} ${s.hearts === 1 ? "heart" : "hearts"}`}>{s.hearts}</span>
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="empty">The first hearts are coming in. Tap the heart on any song you love on GeekFon Radio and it counts here.</div>
      )}

      <p className="foot">Hear something you love? Tap the heart. No account needed. Updated every 10 minutes.</p>
      <div className="cta">
        <Link className="pill" href="/?view=stations">Listen to GeekFon Radio</Link>
        <Link className="pill gh" href="/new-finds">Send your music to New Finds</Link>
      </div>
    </div>
  );
}
