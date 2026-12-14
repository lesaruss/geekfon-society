"use client";
// The Underground Top 100 (/underground, 2026-12-14). Rules: lib/underground.ts. Data: /api/underground.
// Anyone can listen. Members vote: 10 a day, one per song per day, never their own, and only after
// 30 seconds of listening that day (the player pings /api/underground/listen while a song plays).
// New songs sit in New Arrivals (the Door) for 7 days in random order before they can chart.
// Members submit at the bottom; a person checks the rules before a song goes in.
// Playing a song here stops GeekFon Radio so two things never play at once.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useShell } from "./RadioShell";
import { UG, MADE_WITH_LABEL, type MadeWith } from "@/lib/underground";

type Move = { kind: "new" | "up" | "down" | "same"; by: number };
type UgSong = { id: string; title: string; artist: string; madeWith: MadeWith; stream: string | null; cover: string | null; own: boolean; rank?: number; weeks?: number; move?: Move; peak?: number | null };
type MySong = { id: string; title: string; artist_name: string; status: string; status_note: string | null; peak_rank: number | null };
type Me = { member: boolean; staff: boolean; votesLeft: number; votedToday: string[]; listened: Record<string, number>; songs: MySong[] };
type Data = { chartDay: string | null; chart: UgSong[]; door: UgSong[]; seed: number; me: Me | null };

const C = "#B04BFF"; // Underground purple
// Preview only (never on geekfon.ai): ?demo=1 fills an empty Underground with sample songs so the
// layout can be reviewed before any member has submitted. No audio, no votes are saved.
const DEMO_NAMES: [string, string, MadeWith][] = [["Neon Tide", "Lumen Kid", "ai"], ["Paper Satellites", "Oro Vale", "both"], ["Bassline Prayer", "MC Halcyon", "ai"], ["Glass Garden", "Sora Nine", "ai"], ["Rise Up Slow", "Dub Lantern", "human"], ["Static Hearts", "Velvet Circuit", "ai"], ["Tomorrow's Kids", "Kairo", "both"], ["Run the Light", "Ama Echo", "ai"]];
function demoData(): Pick<Data, "chart" | "door" | "chartDay"> {
  const mk = (i: number, extra: Partial<UgSong> = {}): UgSong => ({ id: "demo" + i, title: DEMO_NAMES[i % 8][0], artist: DEMO_NAMES[i % 8][1], madeWith: DEMO_NAMES[i % 8][2], stream: null, cover: null, own: false, ...extra });
  const moves: Move[] = [{ kind: "same", by: 0 }, { kind: "up", by: 3 }, { kind: "new", by: 0 }, { kind: "down", by: 1 }, { kind: "up", by: 1 }, { kind: "down", by: 4 }];
  return {
    chartDay: new Date().toISOString().slice(0, 10),
    chart: Array.from({ length: 6 }, (_, i) => mk(i, { rank: i + 1, weeks: [5, 3, 1, 7, 2, 9][i], move: moves[i], peak: i === 3 ? 1 : i + 1 })),
    door: [mk(6), mk(7)],
  };
}
const STATUS: Record<string, string> = { pending: "Waiting for the rules check", live: "In the Underground", alum: "Underground Alum", rejected: "Not accepted", removed: "Removed" };

async function token(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

export default function UndergroundView() {
  const { setBaseTitle, R, showToast } = useShell();
  const [data, setData] = useState<Data | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [heard, setHeard] = useState<Record<string, number>>({});
  const audio = useRef<HTMLAudioElement | null>(null);
  const ping = useRef<{ id: string; last: number } | null>(null);

  useEffect(() => { setBaseTitle("The Underground Top 100, GeekFon Society"); }, [setBaseTitle]);

  const load = useCallback(async () => {
    const t = await token();
    const seed = data?.seed ?? Math.floor(Math.random() * 1e9);
    const r = await fetch(`/api/underground?seed=${seed}`, { headers: t ? { Authorization: `Bearer ${t}` } : {}, cache: "no-store" }).catch(() => null);
    if (r?.ok) {
      let d = (await r.json()) as Data;
      const demo = typeof window !== "undefined" && window.location.hostname !== "geekfon.ai" && new URLSearchParams(window.location.search).get("demo") === "1";
      if (demo && !d.chart.length && !d.door.length) d = { ...d, ...demoData() };
      setData(d); if (d.me) setHeard(h => ({ ...d.me!.listened, ...h })); }
  }, [data?.seed]);
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sendListen = useCallback(async (id: string, seconds: number) => {
    const t = await token();
    if (!t) return;
    const r = await fetch("/api/underground/listen", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` }, body: JSON.stringify({ songId: id, seconds }) }).catch(() => null);
    const d = r?.ok ? await r.json() : null;
    if (d && typeof d.seconds === "number") setHeard(h => ({ ...h, [id]: Math.max(h[id] ?? 0, d.seconds) }));
  }, []);

  const play = (s: UgSong) => {
    const a = audio.current;
    if (!a || !s.stream) return;
    if (playing === s.id) { a.pause(); setPlaying(null); return; }
    if (R.live) R.stopLive();
    a.src = s.stream;
    a.play().then(() => { setPlaying(s.id); ping.current = { id: s.id, last: 0 }; sendListen(s.id, 0); }).catch(() => showToast("Couldn't play that song."));
  };

  // Count listening: report total seconds played of this song (today) every 10 seconds of play.
  const onTime = () => {
    const a = audio.current, p = ping.current;
    if (!a || !p) return;
    const played = Math.floor(a.currentTime);
    if (played - p.last >= 10) { p.last = played; sendListen(p.id, (data?.me?.listened[p.id] ?? 0) + played); }
  };

  const vote = async (s: UgSong) => {
    const t = await token();
    if (!t) { showToast("Sign in to vote."); return; }
    const r = await fetch("/api/underground/vote", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` }, body: JSON.stringify({ songId: s.id }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { showToast(d.error || "Couldn't vote."); return; }
    setData(x => x && x.me ? { ...x, me: { ...x.me, votesLeft: d.votesLeft, votedToday: [...x.me.votedToday, s.id] } } : x);
    showToast(`Voted for ${s.title}.`);
  };

  const me = data?.me ?? null;
  const row = (s: UgSong) => {
    const h = heard[s.id] ?? 0;
    const voted = !!me?.votedToday.includes(s.id);
    const need = Math.max(0, UG.listenSeconds - h);
    return (
      <li key={s.id} className={"ugr" + (playing === s.id ? " on" : "")}>
        {s.rank ? (
          <span className="ugrank"><b>{s.rank}</b>{s.move ? <small className={"mv " + s.move.kind}>{s.move.kind === "new" ? "New" : s.move.kind === "up" ? `▲ ${s.move.by}` : s.move.kind === "down" ? `▼ ${s.move.by}` : "="}</small> : null}</span>
        ) : null}
        <button type="button" className="ugplay" onClick={() => play(s)} aria-label={(playing === s.id ? "Pause " : "Play ") + s.title} disabled={!s.stream}>
          {s.cover ? <img src={s.cover} alt="" /> : <span className="ph" />}
          <span className="ic" aria-hidden="true">{playing === s.id ? "❚❚" : "▶"}</span>
        </button>
        <span className="ugt"><b>{s.title}</b><span>{s.artist}</span><span className="ugtags"><i>{MADE_WITH_LABEL[s.madeWith]}</i>{s.weeks ? <i>{s.weeks === 1 ? "1 week" : `${s.weeks} weeks`}</i> : null}{s.peak && s.rank && s.peak < s.rank ? <i>Peak {s.peak}</i> : null}</span></span>
        {me?.member && !s.own ? (
          <button type="button" className={"pill ugvote" + (voted ? " done" : "")} disabled={voted || need > 0 || me.votesLeft <= 0} onClick={() => vote(s)}>
            {voted ? "Voted" : need > 0 ? `Listen ${need}s to vote` : "Vote"}
          </button>
        ) : s.own ? <span className="ugown">Your song</span> : null}
      </li>
    );
  };

  return (
    <div className="nt ug" style={{ "--c": C, "--i": "#fff" } as React.CSSProperties}>
      <style>{UG_CSS}</style>
      <audio ref={audio} onTimeUpdate={onTime} onEnded={() => setPlaying(null)} onPause={() => setPlaying(p => (audio.current?.ended ? null : p))} preload="none" />
      <div className="vhead">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">The Underground</span></nav>
        <h1>The Underground Top 100</h1>
        <p>The Society&apos;s chart. Members put their songs in, members vote, and the best rise. A vote counts only if you listened.</p>
      </div>

      <section className="nthow" aria-label="How it works">
        <div><b>Listen to vote</b><span>A vote counts only after {UG.listenSeconds} seconds of that song today.</span></div>
        <div><b>{UG.dailyVotes} votes a day</b><span>One per song per day, never your own. Votes reset at midnight Eastern.</span></div>
        <div><b>New Arrivals first</b><span>Every new song spends {UG.doorDays} days up front, in random order, so it gets heard.</span></div>
        <div><b>The chart</b><span>The top {UG.chartSize} by the last 7 days of votes, posted every morning. {UG.chartWeeks} weeks on the chart, then a song becomes an Underground Alum.</span></div>
      </section>

      <div className="ugbar">
        {me?.member ? <p><b>{me.votesLeft}</b> of {UG.dailyVotes} votes left today.</p>
          : me ? <p>Voting is for GeekFon Society members. <Link href="/apply">Apply to join</Link></p>
          : <p>Anyone can listen. <Link href="/login?next=/underground">Sign in</Link> to vote, or <Link href="/apply">apply to join</Link>.</p>}
      </div>

      <section className="ugsec" aria-labelledby="ugNew">
        <h2 id="ugNew">New Arrivals</h2>
        <p className="ntnote">Songs in their first {UG.doorDays} days, in a random order for each visitor.</p>
        {!data ? <p className="ntnote">Loading...</p> : data.door.length ? <ol className="ugl">{data.door.map(row)}</ol> : <p className="ugempty">No new arrivals right now.</p>}
      </section>

      <section className="ugsec" aria-labelledby="ugTop">
        <h2 id="ugTop">Top {UG.chartSize}{data?.chartDay ? <small> · {new Date(`${data.chartDay}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}</small> : null}</h2>
        {!data ? <p className="ntnote">Loading...</p> : data.chart.length ? <ol className="ugl">{data.chart.map(row)}</ol> : <p className="ugempty">The first chart posts the morning after the first votes are in.</p>}
      </section>

      {me?.member && !me.staff ? <SubmitForm mine={me.songs} onSent={load} /> : null}
    </div>
  );
}

function SubmitForm({ mine, onSent }: { mine: MySong[]; onSent: () => void }) {
  const [f, setF] = useState({ artistName: "", title: "", madeWith: "" as "" | MadeWith });
  const [song, setSong] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [owns, setOwns] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const duration = (file: File) => new Promise<number | null>(res => {
    const a = new Audio(); const u = URL.createObjectURL(file);
    a.preload = "metadata"; a.onloadedmetadata = () => { URL.revokeObjectURL(u); res(Number.isFinite(a.duration) ? a.duration : null); }; a.onerror = () => res(null); a.src = u;
  });
  const upload = async (t: string, kind: "audio" | "cover", file: File) => {
    const r = await fetch("/api/underground/upload-url", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` }, body: JSON.stringify({ kind, filename: file.name, contentType: file.type, size: file.size }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.signedUrl) throw new Error(d.error || "Could not start the upload.");
    const up = await fetch(d.signedUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
    if (!up.ok) throw new Error("The upload did not finish. Try again.");
    return d.path as string;
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!f.artistName.trim() || !f.title.trim()) return setErr("Add the artist name and the song title.");
    if (!song) return setErr("Choose the song file.");
    if (!cover) return setErr("Add cover art.");
    if (!f.madeWith) return setErr("Tell us how it was made.");
    if (!owns) return setErr("Confirm you own this song.");
    try {
      const t = await token(); if (!t) throw new Error("Sign in first.");
      const durationSec = await duration(song);
      setBusy("Uploading the song..."); const audioPath = await upload(t, "audio", song);
      setBusy("Uploading the cover..."); const coverPath = await upload(t, "cover", cover);
      setBusy("Sending...");
      const r = await fetch("/api/underground/submit", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` }, body: JSON.stringify({ ...f, audioPath, coverPath, ownsRights: owns, durationSec }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not send that.");
      setDone(true); onSent();
    } catch (x) { setErr(x instanceof Error ? x.message : "Something went wrong."); } finally { setBusy(null); }
  };

  return (
    <section className="ntcard ntterms ugsub" aria-labelledby="ugSub">
      <h2 id="ugSub">Put a song in the Underground</h2>
      <p className="ntnote">Up to {UG.maxActive} songs at a time, one new song a week, {UG.minSeconds / 60} to {UG.maxSeconds / 60} minutes. A person checks the rules (yours to share, labeled honestly, clean audio, cover art), never the taste.</p>
      {mine.length ? <ul className="ugmine">{mine.map(s => <li key={s.id}><b>{s.title}</b> <span>{s.artist_name}</span> <i>{STATUS[s.status] || s.status}{s.peak_rank ? ` · peak ${s.peak_rank}` : ""}</i>{s.status_note && (s.status === "rejected" || s.status === "removed") ? <small>{s.status_note}</small> : null}</li>)}</ul> : null}
      {done ? <p>Sent. It goes in once a person checks the rules, then spends {UG.doorDays} days in New Arrivals.</p> : (
        <form onSubmit={send} noValidate>
          <div className="ntgrid">
            <label className="ntf"><span>Artist name<i aria-hidden="true"> *</i></span><input type="text" value={f.artistName} onChange={e => setF(p => ({ ...p, artistName: e.target.value }))} /></label>
            <label className="ntf"><span>Song title<i aria-hidden="true"> *</i></span><input type="text" value={f.title} onChange={e => setF(p => ({ ...p, title: e.target.value }))} /></label>
          </div>
          <div className="ntf" role="group" aria-labelledby="ugMade">
            <span id="ugMade">How was it made?<i aria-hidden="true"> *</i></span>
            <div className="ntseg">{(["ai", "human", "both"] as MadeWith[]).map(m => <button key={m} type="button" aria-pressed={f.madeWith === m} onClick={() => setF(p => ({ ...p, madeWith: m }))}>{MADE_WITH_LABEL[m]}</button>)}</div>
          </div>
          <div className="ntgrid">
            <label className="ntfile"><input type="file" accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/aac,audio/flac,.mp3,.wav,.m4a,.aac,.flac" onChange={e => setSong(e.target.files?.[0] || null)} /><span className="ntfile-b">{song ? "Change song" : "Choose song"}</span><span className="ntfile-n">{song ? song.name : "MP3, WAV, M4A, AAC or FLAC, up to 50 MB"}</span></label>
            <label className="ntfile"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setCover(e.target.files?.[0] || null)} /><span className="ntfile-b">{cover ? "Change cover" : "Choose cover art"}</span><span className="ntfile-n">{cover ? cover.name : "JPG, PNG or WebP, square, up to 8 MB"}</span></label>
          </div>
          <label className="ntchk"><input type="checkbox" checked={owns} onChange={e => setOwns(e.target.checked)} /><span>I made this song or have permission from everyone who did, and my AI tool&apos;s plan lets me share it. It follows the <Link href="/apply">Society rules</Link>.</span></label>
          {err ? <p className="nterr" role="alert">{err}</p> : null}
          <button type="submit" className="pill ntgo" disabled={!!busy}>{busy || "Send to the Underground"}</button>
        </form>
      )}
    </section>
  );
}

const UG_CSS = `
.gfr .ug .ugbar{margin:0 0 18px;padding:12px 16px;border-radius:10px;background:var(--surface-2);border-left:3px solid var(--c)}
.gfr .ug .ugbar p{margin:0}
.gfr .ug .ugbar a{color:var(--c);text-decoration:underline}
.gfr .ug .ugsec{margin:0 0 26px}
.gfr .ug .ugsec h2{font-family:var(--display);font-weight:800;font-size:24px;letter-spacing:-.02em;margin:0 0 4px}
.gfr .ug .ugsec h2 small{font-family:inherit;font-weight:600;font-size:14px;color:var(--muted)}
.gfr .ug .ugempty{padding:18px;border-radius:10px;background:var(--surface-2);color:var(--muted)}
.gfr .ug .ugl{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.gfr .ug .ugr{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:10px;background:var(--surface-2)}
.gfr .ug .ugr.on{outline:2px solid var(--c)}
.gfr .ug .ugrank{width:42px;flex:0 0 auto;text-align:center;display:flex;flex-direction:column;line-height:1.1}
.gfr .ug .ugrank b{font-family:var(--display);font-size:20px}
.gfr .ug .mv{font-size:11px;font-weight:700;color:var(--muted)}
.gfr .ug .mv.up{color:#3ccf6e}.gfr .ug .mv.down{color:#ff6b6b}.gfr .ug .mv.new{color:var(--c)}
.gfr .ug .ugplay{position:relative;flex:0 0 auto;width:52px;height:52px;border:0;padding:0;border-radius:8px;overflow:hidden;background:var(--surface-3);cursor:pointer}
.gfr .ug .ugplay img,.gfr .ug .ugplay .ph{width:100%;height:100%;object-fit:cover;display:block}
.gfr .ug .ugplay .ic{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.35);color:#fff;font-size:16px}
.gfr .ug .ugt{flex:1;min-width:0;display:flex;flex-direction:column}
.gfr .ug .ugt b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gfr .ug .ugt>span{color:var(--muted);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gfr .ug .ugtags{display:flex;gap:6px;margin-top:3px}
.gfr .ug .ugtags i{font-style:normal;font-size:11px;font-weight:700;padding:1px 7px;border-radius:5px;background:var(--surface-3);color:var(--muted)}
.gfr .ug .ugvote{flex:0 0 auto;white-space:nowrap}
.gfr .ug .ugvote:disabled{opacity:.6;cursor:default}
.gfr .ug .ugvote.done{background:var(--surface-3);color:var(--text)}
.gfr .ug .ugown{font-size:12px;color:var(--muted);flex:0 0 auto}
.gfr .ug .ugmine{list-style:none;padding:0;margin:10px 0 14px;display:flex;flex-direction:column;gap:6px}
.gfr .ug .ugmine li{padding:8px 12px;border-radius:8px;background:var(--surface-3);font-size:14px}
.gfr .ug .ugmine span{color:var(--muted)}
.gfr .ug .ugmine i{font-style:normal;color:var(--c);font-weight:700;margin-left:6px}
.gfr .ug .ugmine small{display:block;color:var(--muted)}
@media (max-width:640px){
  .gfr .ug .ugvote{padding:8px 10px;font-size:12.5px}
  .gfr .ug .ugrank{width:32px}
}
`;
