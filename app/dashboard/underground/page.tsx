"use client";
// Underground rules check (2026-12-14). Copied from app/dashboard/new-finds/page.tsx.
// A person checks the RULES before a song goes in, never the taste: the member owns it, it is
// labeled honestly (AI, Human, both), clean audio, cover art, nothing against the Society rules.
// Approve puts it live and starts its 7 days in New Arrivals. Remove takes a live song out
// (vote fraud, stolen work, hate music: removal on the first offense).
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const ADMIN_EMAIL = "contact@lesaruss.com";
const MADE: Record<string, string> = { ai: "AI", human: "Human", both: "AI and Human" };
type Song = { id: string; artist_name: string; title: string; made_with: string; status: string; submitted_at: string; listen: string | null; cover: string | null; peak_rank: number | null };
const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });

export default function UndergroundCheckPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState("");

  async function load() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user || session.user.email !== ADMIN_EMAIL) { setAuthorized(false); setLoading(false); return; }
    setAuthorized(true);
    const res = await fetch("/api/admin/underground", { headers: { Authorization: `Bearer ${session.access_token}` } });
    if (res.ok) setSongs((await res.json()).songs || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function act(id: string, action: "approve" | "reject" | "remove") {
    setErrorMsg(""); setBusyId(id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(`/api/admin/underground/${id}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action, note: notes[id] || "" }) });
      const json = await res.json();
      if (!res.ok) { setErrorMsg(json.error || "Something went wrong."); return; }
      setSongs(p => json.status === "live" ? p.map(s => (s.id === id ? { ...s, status: "live" } : s)) : p.filter(s => s.id !== id));
    } finally { setBusyId(null); }
  }

  if (authorized === false) return <div style={{ padding: "60px 20px", textAlign: "center", color: "rgba(255,255,255,.4)" }}>Not authorized.</div>;
  const pending = songs.filter(s => s.status === "pending");
  const live = songs.filter(s => s.status === "live");
  const card = (s: Song, actions: React.ReactNode) => (
    <div key={s.id} className="pa-card">
      <div className="pa-card-top">
        <div>
          <div className="pa-name">{s.title} · {s.artist_name}<span className="pa-tag">{MADE[s.made_with] || s.made_with}</span></div>
          <div className="pa-meta">Sent {day(s.submitted_at)}{s.peak_rank ? ` · peak ${s.peak_rank}` : ""}</div>
        </div>
        {s.cover ? <img src={s.cover} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: "cover" }} /> : <span className="pa-date">No cover</span>}
      </div>
      <div className="pa-song">{s.listen ? <audio controls preload="none" src={s.listen} /> : <span>Missing file</span>}</div>
      <input className="pa-note" placeholder="Note to the member (optional)" value={notes[s.id] || ""} onChange={e => setNotes(n => ({ ...n, [s.id]: e.target.value }))} />
      <div className="pa-actions">{actions}</div>
    </div>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className="pa-eyebrow">GeekFon Society</div>
      <h1 className="pa-title">Underground rules check</h1>
      <p className="pa-sub">Songs members want in the Underground. Check the rules, not the taste. Approve and it goes live in New Arrivals for 7 days.</p>
      <p className="pa-standard"><b>The rules check:</b> theirs to share (no stolen work, no cloned real voices), labeled honestly, clean audio of 1 to 8 minutes, cover art, nothing against the Society rules (no hate music). When a rule is broken, reject with a note saying which one.</p>
      {errorMsg && <div className="pa-error">{errorMsg}</div>}
      <div className="pa-section-title">To check ({pending.length})</div>
      {loading ? <div className="pa-empty">Loading...</div> : pending.length === 0 ? <div className="pa-empty">Nothing waiting.</div> : (
        <div className="pa-list">{pending.map(s => card(s, <>
          <button className="pa-btn pa-btn-accept" disabled={busyId === s.id} onClick={() => act(s.id, "approve")}>Passes the rules</button>
          <button className="pa-btn pa-btn-reject" disabled={busyId === s.id} onClick={() => act(s.id, "reject")}>Breaks a rule</button>
        </>))}</div>
      )}
      {live.length > 0 && (<>
        <div className="pa-section-title">Live in the Underground ({live.length})</div>
        <div className="pa-list">{live.map(s => card(s, <button className="pa-btn pa-btn-remove" disabled={busyId === s.id} onClick={() => act(s.id, "remove")}>Remove</button>))}</div>
      </>)}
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
.pa-song audio{height:34px;flex:1;min-width:220px;}
.pa-song label{font-size:12px;color:rgba(255,255,255,.6);display:flex;gap:6px;align-items:center;}
.pa-standard{font-size:12px;color:rgba(255,255,255,.55);background:rgba(246,152,32,.08);border:1px solid rgba(246,152,32,.25);border-radius:10px;padding:10px 14px;margin:0 0 24px;max-width:720px;line-height:1.6;}
.pa-btn-remove{background:rgba(239,68,68,.12);color:rgba(255,150,150,.95);border:1px solid rgba(239,68,68,.3);}
`;
