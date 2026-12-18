"use client";
// New Finds (/new-finds): outside AI artists send their music to GeekFon Radio (Sean, 2026-12-02,
// Decision 3 in playbook gfs-marketing-launch; built on the 2026-11-15 New Talent page, playbook
// geekfon-radio Phase 2). A person reviews every song against the uplifting standard (it lifts you
// by the end, not only happy). Terms version TERMS_VERSION is saved with each submission. In the Seat 2 shell so the radio keeps playing.
// How it works on top, then the form in steps (one step per view, ?step= in the address,
// Back / Step N of M / Next, Next checks the step, the last step holds the terms and Send).
// Songs upload straight to the private bucket (signed URL), then /api/new-talent saves the row.

import { joinSource } from "@/lib/joinSource";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useShell } from "./RadioShell";
import { NEW_TALENT } from "./radioData";

const TITLE = "New Finds, GeekFon Society";
export const TERMS_VERSION = "2026-12-14";
const MADE_WITH = [
  { v: "ai", label: "Made with AI" },
  { v: "ai-assisted", label: "AI-assisted" },
  { v: "human", label: "No AI (Human)" },
] as const;
const STEPS = ["You", "Your music", "About you", "Send"] as const;
const GENRES = ["Hip-Hop / Rap", "R&B / Soul", "Pop", "J-Pop / K-Pop", "Rock", "Reggae / Dancehall / Riddim", "Afrobeats", "Latin / Reggaeton", "Electronic", "Country", "Gospel", "Other"];
const MAX_MB = 50;

type Song = { title: string; kind: "file" | "link"; file: File | null; url: string };
const blankSong = (): Song => ({ title: "", kind: "file", file: null, url: "" });

function readStep(): number {
  try { const n = parseInt(new URLSearchParams(window.location.search).get("step") || "1", 10); return n >= 1 && n <= STEPS.length ? n : 1; } catch { return 1; }
}
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
const isUrl = (v: string) => { try { const u = new URL(v.trim()); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; } };

export default function NewTalentView() {
  const { setBaseTitle } = useShell();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ artistName: "", contactName: "", email: "", city: "", genre: "", madeWith: "", bio: "", links: "", website: "" });
  const [songs, setSongs] = useState<Song[]>([blankSong()]);
  const [owns, setOwns] = useState(false);
  const [perm, setPerm] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => { setBaseTitle(TITLE); }, [setBaseTitle]);
  useEffect(() => {
    setStep(readStep());
    const onPop = () => { setStep(readStep()); setErr(""); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const goStep = useCallback((n: number) => {
    setErr("");
    setStep(n);
    try {
      const url = new URL(window.location.href);
      if (n === 1) url.searchParams.delete("step"); else url.searchParams.set("step", String(n));
      window.history.pushState(window.history.state, "", url.toString());
      document.getElementById("ntForm")?.scrollIntoView({ block: "start", behavior: "smooth" });
    } catch { /* ignore */ }
  }, []);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { setErr(""); setF(p => ({ ...p, [k]: e.target.value })); };
  const setSong = (i: number, patch: Partial<Song>) => { setErr(""); setSongs(list => list.map((s, j) => (j === i ? { ...s, ...patch } : s))); };

  const check = (n: number): string => {
    if (n === 1) {
      if (!f.artistName.trim()) return "Add your artist name.";
      if (!f.contactName.trim()) return "Add your name.";
      if (!isEmail(f.email)) return "Check your email address.";
    }
    if (n === 2) {
      if (!f.genre) return "Pick the genre that fits best.";
      if (!f.madeWith) return "Tell us how the music was made.";
      for (const [i, s] of songs.entries()) {
        const which = songs.length > 1 ? `Song ${i + 1}: ` : "";
        if (!s.title.trim()) return which + "add the song title.";
        if (s.kind === "file" && !s.file) return which + "choose the audio file, or switch to a link.";
        if (s.kind === "file" && s.file && s.file.size > MAX_MB * 1024 * 1024) return which + `the file is over ${MAX_MB} MB.`;
        if (s.kind === "link" && !isUrl(s.url)) return which + "paste the full link, starting with https://";
      }
    }
    if (n === 4 && !(owns && perm)) return "Tick both boxes to send.";
    return "";
  };

  const next = () => { const e = check(step); if (e) { setErr(e); return; } goStep(step + 1); };

  const send = async () => {
    for (const n of [1, 2, 4]) { const e = check(n); if (e) { if (n !== step) goStep(n); setErr(e); return; } }
    setErr("");
    try {
      const out: { title: string; kind: "file" | "link"; path?: string; url?: string }[] = [];
      for (const [i, s] of songs.entries()) {
        if (s.kind === "link") { out.push({ title: s.title.trim(), kind: "link", url: s.url.trim() }); continue; }
        const file = s.file!;
        setBusy(`Uploading ${songs.length > 1 ? `song ${i + 1} of ${songs.length}` : "your song"}...`);
        const r = await fetch("/api/new-talent/upload-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: file.name, contentType: file.type || "audio/mpeg", size: file.size }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.signedUrl) throw new Error(d.error || "Could not start the upload.");
        const up = await fetch(d.signedUrl, { method: "PUT", headers: { "Content-Type": file.type || "audio/mpeg" }, body: file });
        if (!up.ok) throw new Error("The upload did not finish. Try again.");
        out.push({ title: s.title.trim(), kind: "file", path: d.path });
      }
      setBusy("Sending...");
      const r = await fetch("/api/new-talent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, songs: out, ownsRights: owns, permissionToPlay: perm, termsVersion: TERMS_VERSION, src: joinSource() }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "We could not send that. Try again.");
      setDone(true);
      document.getElementById("ntForm")?.scrollIntoView({ block: "start", behavior: "smooth" });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const field = (k: keyof typeof f, label: string, opts: { req?: boolean; type?: string; ph?: string; auto?: string } = {}) => (
    <label className="ntf">
      <span>{label}{opts.req ? <i aria-hidden="true"> *</i> : <em> (optional)</em>}</span>
      <input type={opts.type || "text"} value={f[k]} onChange={set(k)} placeholder={opts.ph} autoComplete={opts.auto} required={opts.req} />
    </label>
  );

  return (
    <div className="nt" style={{ "--c": NEW_TALENT.color, "--i": NEW_TALENT.ink } as React.CSSProperties}>
      <div className="vhead">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">New Finds</span></nav>
        <h1>New Finds</h1>
        <p>Make uplifting AI music? Send it to GeekFon Radio. New Finds is the channel for artists from outside the GeekFon roster, and it is free to be heard.</p>
      </div>

      <section className="nthow" aria-label="How it works">
        <div><b>Free</b><span>No fee to send your music, now or later.</span></div>
        <div><b>You keep your rights</b><span>Your songs stay yours. You only give us permission to play them.</span></div>
        <div><b>A person listens to every song</b><span>Not an algorithm. We pick songs that lift you up by the end. They do not have to be happy.</span></div>
        <div><b>If we pick it</b><span>It plays on New Finds, and we feature you on GeekFon Radio and the GeekFon Society show. Sending does not promise a spot.</span></div>
      </section>

      <section id="ntForm" className="ntcard" aria-live="polite">
        {done ? (
          <div className="ntdone">
            <span className="ntok" aria-hidden="true">✓</span>
            <h2>Got it. Thank you, {f.artistName.trim() || "artist"}.</h2>
            <p>A person on the GeekFon team will listen to {songs.length > 1 ? "your songs" : "your song"}. If we pick {songs.length > 1 ? "one" : "it"} for New Finds, we will write to {f.email.trim()}.</p>
            <Link className="pill" href="/">Back to the radio</Link>
          </div>
        ) : (
          <>
            <ol className="ntsteps" aria-label="Steps">
              {STEPS.map((s, i) => (
                <li key={s} aria-current={step === i + 1 ? "step" : undefined} className={step > i + 1 ? "done" : ""}><span>{i + 1}</span>{s}</li>
              ))}
            </ol>

            <input className="nthp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set("website")} />

            {step === 1 ? (
              <div className="ntgrid">
                {field("artistName", "Artist or band name", { req: true, auto: "off" })}
                {field("contactName", "Your name", { req: true, auto: "name" })}
                {field("email", "Email", { req: true, type: "email", auto: "email" })}
                {field("city", "City", { ph: "Where you make your music", auto: "address-level2" })}
              </div>
            ) : null}

            {step === 2 ? (
              <>
                <label className="ntf ntgenre">
                  <span>Genre<i aria-hidden="true"> *</i></span>
                  <select value={f.genre} onChange={set("genre")} required>
                    <option value="">Pick the closest fit</option>
                    {GENRES.map(g => <option key={g}>{g}</option>)}
                  </select>
                </label>
                <div className="ntf ntgenre" role="group" aria-labelledby="ntMade">
                  <span id="ntMade">How was it made?<i aria-hidden="true"> *</i></span>
                  <div className="ntseg">
                    {MADE_WITH.map(m => (
                      <button key={m.v} type="button" aria-pressed={f.madeWith === m.v} onClick={() => { setErr(""); setF(p => ({ ...p, madeWith: m.v })); }}>{m.label}</button>
                    ))}
                  </div>
                </div>
                <div className="ntsongs">
                  {songs.map((s, i) => (
                    <div key={i} className="ntsong">
                      <div className="ntsong-h">
                        <b>Song {i + 1}</b>
                        {songs.length > 1 ? <button type="button" className="ntx" onClick={() => setSongs(l => l.filter((_, j) => j !== i))}>Remove</button> : null}
                      </div>
                      <label className="ntf"><span>Title<i aria-hidden="true"> *</i></span><input type="text" value={s.title} onChange={e => setSong(i, { title: e.target.value })} /></label>
                      <div className="ntseg" role="group" aria-label={`How to send song ${i + 1}`}>
                        <button type="button" aria-pressed={s.kind === "file"} onClick={() => setSong(i, { kind: "file" })}>Upload a file</button>
                        <button type="button" aria-pressed={s.kind === "link"} onClick={() => setSong(i, { kind: "link" })}>Paste a link</button>
                      </div>
                      {s.kind === "file" ? (
                        <label className="ntfile">
                          <input type="file" accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/aac,audio/flac,.mp3,.wav,.m4a,.aac,.flac" onChange={e => setSong(i, { file: e.target.files?.[0] || null })} />
                          <span className="ntfile-b">{s.file ? "Change file" : "Choose audio file"}</span>
                          <span className="ntfile-n">{s.file ? `${s.file.name} · ${(s.file.size / 1048576).toFixed(1)} MB` : `MP3, WAV, M4A, AAC or FLAC, up to ${MAX_MB} MB`}</span>
                        </label>
                      ) : (
                        <label className="ntf"><span>Link<i aria-hidden="true"> *</i></span><input type="url" inputMode="url" value={s.url} onChange={e => setSong(i, { url: e.target.value })} placeholder="https:// (SoundCloud, Dropbox, Google Drive, YouTube...)" /></label>
                      )}
                    </div>
                  ))}
                </div>
                {songs.length < 3 ? <button type="button" className="pill ghost ntadd" onClick={() => setSongs(l => [...l, blankSong()])}>Add another song</button> : null}
                <p className="ntnote">Up to three songs. Send your best first.</p>
              </>
            ) : null}

            {step === 3 ? (
              <div className="ntgrid one">
                <label className="ntf"><span>About you<em> (optional)</em></span><textarea rows={5} value={f.bio} onChange={set("bio")} placeholder="Who you are, your sound, and what you are working on." /></label>
                <label className="ntf"><span>Where to find you<em> (optional)</em></span><textarea rows={3} value={f.links} onChange={set("links")} placeholder="Instagram, TikTok, YouTube, Spotify or your website, one per line" /></label>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="ntsend">
                <div className="ntsum">
                  <div><small>Artist</small><b>{f.artistName}</b></div>
                  <div><small>Genre</small><b>{f.genre}</b></div>
                  <div><small>{songs.length > 1 ? "Songs" : "Song"}</small><b>{songs.map(s => s.title).join(", ")}</b></div>
                  <div><small>We will write to</small><b>{f.email}</b></div>
                </div>
                <label className="ntchk"><input type="checkbox" checked={owns} onChange={e => setOwns(e.target.checked)} /><span>I wrote and own these songs, or I have permission from everyone who does.</span></label>
                <label className="ntchk"><input type="checkbox" checked={perm} onChange={e => setPerm(e.target.checked)} /><span>I agree to the <a href="#ntTerms">New Finds terms</a>: GeekFon Society may play these songs on GeekFon Radio and the GeekFon Society show, and show my artist name, picture and lyrics with them. I keep all my rights, and I can ask for a song to come down at any time.</span></label>
              </div>
            ) : null}

            {err ? <p className="nterr" role="alert">{err}</p> : null}

            <div className="ntnav">
              {step > 1 ? <button type="button" className="pill ghost" onClick={() => goStep(step - 1)} disabled={!!busy}>Back</button> : <span />}
              <span className="ntcount">Step {step} of {STEPS.length}</span>
              {step < STEPS.length
                ? <button type="button" className="pill ntgo" onClick={next}>Next</button>
                : <button type="button" className="pill ntgo" onClick={send} disabled={!!busy}>{busy || "Send my music"}</button>}
            </div>
          </>
        )}
      </section>

      <NewFindsTerms />
      <TakedownForm />
    </div>
  );
}

// The New Finds submission terms, version TERMS_VERSION (drafted with Reid Calloway, 2026-12-14).
function NewFindsTerms() {
  return (
    <section id="ntTerms" className="ntcard ntterms" aria-labelledby="ntTermsH">
      <h2 id="ntTermsH">New Finds terms</h2>
      <p className="ntnote">Version {TERMS_VERSION}. Plain words, because you should know exactly what you are agreeing to.</p>
      <ol>
        <li><b>Free.</b> There is no fee to send music, now or later. We never charge to be considered or to be played.</li>
        <li><b>You keep your rights.</b> Your songs stay yours. You give GeekFon Society a free, non-exclusive permission to play the songs you send on GeekFon Radio and the GeekFon Society show, and to show your artist name, picture, lyrics and a link to you with them. You can still release your music anywhere else.</li>
        <li><b>It has to be yours.</b> You made the songs or have permission from everyone who did, including the rights to any samples, lyrics and voices. If you made it with an AI tool, your plan with that tool lets you use the song this way (some free plans do not). No cloned voices of real people without their permission. You are 18 or older, or a parent or guardian is sending for you.</li>
        <li><b>Tell us how it was made.</b> AI, AI-assisted or no AI. We label it honestly on the radio.</li>
        <li><b>A person decides.</b> Someone on the GeekFon team listens to every song. We pick songs that lift you up by the end; they do not have to be happy. No hate music. Sending does not promise airplay, a feature or payment.</li>
        <li><b>Take it down any time.</b> Ask with the form below and the song comes off the air within 2 business days. If someone else claims a song you sent, we take it down while we sort it out.</li>
        <li><b>Your details.</b> We use your email only to write to you about your music. We never sell it.</li>
      </ol>
    </section>
  );
}

// Takedown requests (gfs_new_finds_takedowns, reviewed in /dashboard/new-finds).
function TakedownForm() {
  const [t, setT] = useState({ artistName: "", songTitle: "", email: "", reason: "", isRightsHolder: true, website: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState("");
  const set = (k: "artistName" | "songTitle" | "email" | "reason" | "website") => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setErr(""); setT(p => ({ ...p, [k]: e.target.value })); };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!t.artistName.trim() || !t.songTitle.trim()) { setErr("Add the artist name and the song title."); return; }
    if (!isEmail(t.email)) { setErr("Check your email address."); return; }
    setState("busy");
    try {
      const r = await fetch("/api/new-finds/takedown", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(t) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "We could not send that. Try again.");
      setState("done");
    } catch (x) { setErr(x instanceof Error ? x.message : "Something went wrong. Try again."); setState("idle"); }
  };
  return (
    <section id="ntTakedown" className="ntcard ntterms" aria-labelledby="ntTdH" aria-live="polite">
      <h2 id="ntTdH">Take a song down</h2>
      {state === "done" ? (
        <p>Got it. The song comes off the air within 2 business days, and we will write to {t.email.trim()} when it is done.</p>
      ) : (
        <form onSubmit={send} noValidate>
          <p className="ntnote">For artists who sent us music, or anyone who owns a song playing on New Finds.</p>
          <input className="nthp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={t.website} onChange={set("website")} />
          <div className="ntgrid">
            <label className="ntf"><span>Artist name<i aria-hidden="true"> *</i></span><input type="text" value={t.artistName} onChange={set("artistName")} /></label>
            <label className="ntf"><span>Song title<i aria-hidden="true"> *</i></span><input type="text" value={t.songTitle} onChange={set("songTitle")} /></label>
            <label className="ntf"><span>Your email<i aria-hidden="true"> *</i></span><input type="email" autoComplete="email" value={t.email} onChange={set("email")} /></label>
          </div>
          <label className="ntchk"><input type="checkbox" checked={t.isRightsHolder} onChange={e => setT(p => ({ ...p, isRightsHolder: e.target.checked }))} /><span>I am the artist, or I own or manage the rights to this song.</span></label>
          <label className="ntf"><span>Anything we should know<em> (optional)</em></span><textarea rows={3} value={t.reason} onChange={set("reason")} /></label>
          {err ? <p className="nterr" role="alert">{err}</p> : null}
          <button type="submit" className="pill ntgo" disabled={state === "busy"}>{state === "busy" ? "Sending..." : "Ask for takedown"}</button>
        </form>
      )}
    </section>
  );
}
