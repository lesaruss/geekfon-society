"use client";
// New Finds review queue (2026-12-14; Sean, 2026-12-02, Decision 3: "a person reviews every song
// against the uplifting standard"). Copied from app/dashboard/society-applications/page.tsx.
// Listen to every song, pick the ones that lift you by the end, decline the rest, and close
// takedown requests within 2 business days (the promise on geekfon.ai/new-finds).
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const ADMIN_EMAIL = "contact@lesaruss.com";
const MADE: Record<string, string> = { ai: "Made with AI", "ai-assisted": "AI-assisted", human: "No AI (Human)" };

type Song = { title: string; kind: "file" | "link"; listen: string | null };
type Submission = {
  id: string; artist_name: string; contact_name: string; email: string; city: string | null; genre: string;
  made_with: string | null; bio: string | null; links: string | null; songs: Song[]; status: string;
  decision: string | null; picked_song_titles: string[] | null; created_at: string;
  notified_at?: string | null; src?: string | null;
};
type Takedown = { id: string; artist_name: string; song_title: string; email: string; is_rights_holder: boolean; reason: string | null; status: string; note: string | null; created_at: string };

// The song's length in seconds, read from the audio file itself (2026-12-18). Picked songs need
// it so New Finds radio's synced clock plays each one in full. Null if it cannot be read.
function measure(url: string): Promise<number | null> {
  return new Promise(resolve => {
    const a = new Audio();
    const done = (v: number | null) => { a.src = ""; resolve(v); };
    const timer = setTimeout(() => done(null), 15000);
    a.preload = "metadata";
    a.onloadedmetadata = () => { clearTimeout(timer); done(Number.isFinite(a.duration) && a.duration > 0 ? a.duration : null); };
    a.onerror = () => { clearTimeout(timer); done(null); };
    a.src = url;
  });
}

const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
const linkify = (s: string) => s.split(/\s+|,\s*/).filter(Boolean).map((u, i) => {
  const href = /^https?:\/\//.test(u) ? u : /\./.test(u) ? "https://" + u : "";
  return href ? <a key={i} href={href} target="_blank" rel="noreferrer">{u}</a> : <span key={i}>{u}</span>;
}).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, " · ", el] : [el]), []);

export default function NewFindsReviewPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [tds, setTds] = useState<Takedown[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [quiet, setQuiet] = useState<Record<string, boolean>>({}); // true = do not email the artist
  const [errorMsg, setErrorMsg] = useState("");

  async function load() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user || session.user.email !== ADMIN_EMAIL) { setAuthorized(false); setLoading(false); return; }
    setAuthorized(true);
    const res = await fetch("/api/admin/new-finds", { headers: { Authorization: `Bearer ${session.access_token}` } });
    if (res.ok) { const j = await res.json(); setSubs(j.submissions || []); setTds(j.takedowns || []); }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function act(id: string, kind: "submission" | "takedown", action: string) {
    setErrorMsg(""); setBusyId(id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      // Measure every ticked uploaded song so it plays in full on New Finds radio.
      const durations: Record<string, number> = {};
      if (kind === "submission" && action === "pick") {
        const sub = subs.find(s => s.id === id);
        for (const song of sub?.songs || []) {
          if (!(picks[id] || []).includes(song.title) || song.kind !== "file" || !song.listen) continue;
          const secs = await measure(song.listen);
          if (!secs) { setErrorMsg(`Could not read the length of "${song.title}". Play it once above, then pick again.`); return; }
          durations[song.title] = Math.round(secs);
        }
      }
      const res = await fetch(`/api/admin/new-finds/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ kind, action, note: notes[id] || "", picked: picks[id] || [], durations, notify: kind === "submission" && !quiet[id] }),
      });
      const json = await res.json();
      if (!res.ok) { setErrorMsg(json.error || "Something went wrong."); return; }
      if (json.emailError) setErrorMsg(json.emailError);
      if (kind === "takedown") setTds(p => p.map(t => (t.id === id ? { ...t, status: json.status, note: notes[id] || null } : t)));
      else setSubs(p => p.map(s => (s.id === id ? { ...s, status: json.status, decision: notes[id] || null, picked_song_titles: json.status === "picked" ? picks[id] || [] : s.picked_song_titles, notified_at: json.emailed ? new Date().toISOString() : s.notified_at } : s)));
    } finally { setBusyId(null); }
  }

  const togglePick = (id: string, title: string) => setPicks(p => {
    const cur = p[id] || [];
    return { ...p, [id]: cur.includes(title) ? cur.filter(t => t !== title) : [...cur, title] };
  });

  if (authorized === false) return <div style={{ padding: "60px 20px", textAlign: "center", color: "rgba(255,255,255,.4)" }}>Not authorized.</div>;
  const pending = subs.filter(s => s.status === "pending");
  const decided = subs.filter(s => s.status !== "pending");
  const openTd = tds.filter(t => t.status === "open");

  return (
    <>
      <style>{CSS}</style>
      <div className="pa-eyebrow">GeekFon Radio</div>
      <h1 className="pa-title">New Finds</h1>
      <p className="pa-sub">Songs outside AI artists sent to New Finds (geekfon.ai/new-finds). Listen to every song, tick the ones to play, then Pick or Decline. Takedowns come off the air within 2 business days.</p>
      <p className="pa-standard"><b>The uplifting standard:</b> it lifts you by the end, not only happy. No hate music. The artist owns it (no cloned real voices). Fits the station sound. When in doubt, decline with a kind note.</p>
      {errorMsg && <div className="pa-error">{errorMsg}</div>}

      {openTd.length > 0 && (
        <>
          <div className="pa-section-title">Takedown requests ({openTd.length})</div>
          <div className="pa-list">
            {openTd.map(t => (
              <div key={t.id} className="pa-card">
                <div className="pa-card-top">
                  <div>
                    <div className="pa-name">{t.song_title} · {t.artist_name}{t.is_rights_holder ? <span className="pa-tag">Rights holder</span> : null}</div>
                    <div className="pa-meta">{t.email}</div>
                  </div>
                  <div className="pa-date">{day(t.created_at)}</div>
                </div>
                {t.reason ? <p className="pa-reason">{t.reason}</p> : null}
                <input className="pa-note" placeholder="Note (optional)" value={notes[t.id] || ""} onChange={e => setNotes(n => ({ ...n, [t.id]: e.target.value }))} />
                <div className="pa-actions">
                  <button className="pa-btn pa-btn-accept" disabled={busyId === t.id} onClick={() => act(t.id, "takedown", "done")}>Taken down</button>
                  <button className="pa-btn pa-btn-reject" disabled={busyId === t.id} onClick={() => act(t.id, "takedown", "rejected")}>Not ours to take down</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="pa-section-title">To review ({pending.length})</div>
      {loading ? <div className="pa-empty">Loading...</div> : pending.length === 0 ? <div className="pa-empty">Nothing waiting.</div> : (
        <div className="pa-list">
          {pending.map(s => (
            <div key={s.id} className="pa-card">
              <div className="pa-card-top">
                <div>
                  <div className="pa-name">{s.artist_name}<span className="pa-tag">{s.made_with ? MADE[s.made_with] || s.made_with : "Not stated"}</span></div>
                  <div className="pa-meta">{s.contact_name} · {s.email}{s.city ? ` · ${s.city}` : ""} · {s.genre}{s.src ? ` · via ${s.src}` : ""}</div>
                </div>
                <div className="pa-date">{day(s.created_at)}</div>
              </div>
              {s.songs.map(song => (
                <div key={song.title} className="pa-song">
                  <b>{song.title}</b>
                  {song.kind === "file" && song.listen ? <audio controls preload="none" src={song.listen} /> : song.listen ? <a href={song.listen} target="_blank" rel="noreferrer">Open link</a> : <span>Missing file</span>}
                  <label><input type="checkbox" checked={(picks[s.id] || []).includes(song.title)} onChange={() => togglePick(s.id, song.title)} /> {song.kind === "file" ? "Play this one" : "Pick (links do not play on air)"}</label>
                </div>
              ))}
              {s.bio ? <p className="pa-reason">{s.bio}</p> : null}
              {s.links ? <p className="pa-links">Find them: {linkify(s.links)}</p> : null}
              <input className="pa-note" placeholder="Note to keep with the decision (optional, staff only, never emailed)" value={notes[s.id] || ""} onChange={e => setNotes(n => ({ ...n, [s.id]: e.target.value }))} />
              <label className="pa-notify"><input type="checkbox" checked={!quiet[s.id]} onChange={() => setQuiet(q => ({ ...q, [s.id]: !q[s.id] }))} /> Email {s.contact_name.split(/\s+/)[0] || "the artist"} the decision ({s.email})</label>
              <div className="pa-actions">
                <button className="pa-btn pa-btn-accept" disabled={busyId === s.id || !(picks[s.id] || []).length} onClick={() => act(s.id, "submission", "pick")}>{busyId === s.id ? "Working..." : "Pick ticked songs"}</button>
                <button className="pa-btn pa-btn-reject" disabled={busyId === s.id} onClick={() => act(s.id, "submission", "decline")}>{busyId === s.id ? "Working..." : "Decline"}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {decided.length > 0 && (
        <>
          <div className="pa-section-title">Decided</div>
          <div className="pa-decided-list">
            {decided.map(s => (
              <div key={s.id} className="pa-decided-row">
                <span className="pa-decided-name">{s.artist_name}</span>
                <span className="pa-decided-email">{s.status === "picked" && s.picked_song_titles?.length ? s.picked_song_titles.join(", ") : s.email}{s.decision ? ` · ${s.decision}` : ""}{s.notified_at ? " · Emailed" : ""}</span>
                {s.status === "picked" ? <button className="pa-btn pa-btn-remove" style={{ flex: "0 0 auto", padding: "6px 10px" }} disabled={busyId === s.id} onClick={() => act(s.id, "submission", "remove")}>Take off air</button> : null}
                <span className={"pa-status pa-status-" + s.status}>{s.status}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

const CSS = `
.pa-eyebrow{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.22em;color:#F69820;margin-bottom:8px;}
.pa-title{font-size:clamp(22px,4vw,32px);font-weight:900;text-transform:uppercase;letter-spacing:-.02em;color:#fff;margin:0 0 10px;}
.pa-sub{font-size:13px;color:rgba(255,255,255,.5);line-height:1.6;margin:0 0 28px;max-width:640px;}
.pa-error{background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);color:rgba(255,150,150,.95);font-size:13px;font-weight:600;padding:12px 16px;border-radius:10px;margin-bottom:20px;}
.pa-empty{font-size:13px;color:rgba(255,255,255,.3);padding:20px 0;}
.pa-list{display:flex;flex-direction:column;gap:14px;margin-bottom:36px;}
.pa-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:20px 22px;}
.pa-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px;}
.pa-name{font-size:15px;font-weight:800;color:#fff;}
.pa-meta{font-size:12px;color:rgba(255,255,255,.4);margin-top:2px;}
.pa-date{font-size:11px;color:rgba(255,255,255,.3);font-weight:600;flex-shrink:0;white-space:nowrap;}
.pa-reason{font-size:13px;color:rgba(255,255,255,.65);line-height:1.6;margin:0 0 12px;}
.pa-video-link{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#F69820;text-decoration:none;}
.pa-video-link:hover{text-decoration:underline;}
.pa-actions{display:flex;gap:10px;margin-top:16px;}
.pa-btn{flex:1;padding:11px;border-radius:10px;font-family:inherit;font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.08em;cursor:pointer;border:none;transition:opacity .15s;}
.pa-btn:disabled{opacity:.5;cursor:not-allowed;}
.pa-btn-accept{background:rgba(0,215,95,.16);color:rgba(0,215,95,.95);border:1px solid rgba(0,215,95,.3);}
.pa-btn-accept:hover:not(:disabled){background:rgba(0,215,95,.24);}
.pa-btn-reject{background:rgba(255,255,255,.05);color:rgba(255,255,255,.5);border:1px solid rgba(255,255,255,.12);}
.pa-btn-reject:hover:not(:disabled){background:rgba(255,255,255,.09);}
.pa-section-title{font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.14em;color:rgba(255,255,255,.35);margin-bottom:12px;}
.pa-decided-list{display:flex;flex-direction:column;gap:2px;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.06);border-radius:12px;overflow:hidden;}
.pa-decided-row{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.05);}
.pa-decided-row:last-child{border-bottom:none;}
.pa-decided-name{font-size:12px;font-weight:700;color:#fff;flex-shrink:0;}
.pa-decided-email{font-size:11px;color:rgba(255,255,255,.35);flex:1;}
.pa-status{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;padding:3px 9px;border-radius:100px;flex-shrink:0;}
.pa-status-picked,.pa-status-done,.pa-status-approved,.pa-status-paid{background:rgba(0,215,95,.12);color:rgba(0,215,95,.9);}
.pa-status-declined,.pa-status-removed,.pa-status-rejected{background:rgba(255,255,255,.06);color:rgba(255,255,255,.35);}
.pa-links{font-size:12px;color:rgba(255,255,255,.55);margin:0 0 6px;word-break:break-word;}
.pa-links a{color:#F69820;}
.pa-note{width:100%;margin-top:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);border-radius:10px;color:#fff;font:inherit;font-size:13px;padding:10px 12px;}
.pa-tag{display:inline-block;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;padding:3px 8px;border-radius:100px;background:rgba(236,226,45,.14);color:#ECE22D;margin-left:8px;vertical-align:middle;}
.pa-song{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:8px 0;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.03);}
.pa-song b{font-size:13px;color:#fff;min-width:140px;}
.pa-notify{display:flex;gap:8px;align-items:center;font-size:12px;color:rgba(255,255,255,.6);margin:10px 0 0;}
.pa-song audio{height:34px;flex:1;min-width:220px;}
.pa-song label{font-size:12px;color:rgba(255,255,255,.6);display:flex;gap:6px;align-items:center;}
.pa-standard{font-size:12px;color:rgba(255,255,255,.55);background:rgba(246,152,32,.08);border:1px solid rgba(246,152,32,.25);border-radius:10px;padding:10px 14px;margin:0 0 24px;max-width:720px;line-height:1.6;}
.pa-btn-remove{background:rgba(239,68,68,.12);color:rgba(255,150,150,.95);border:1px solid rgba(239,68,68,.3);}
`;
