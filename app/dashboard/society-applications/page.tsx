"use client";
// Society applications (Sean, 2026-12-10: "Go ahead with Apply to join"). Copied from
// app/dashboard/pro-applications/page.tsx. Sean reviews here; approve emails the applicant a private pay
// link (geekfon.ai/start/<token>), and the membership starts when the payment lands (Stripe webhook).
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const ADMIN_EMAIL = "contact@lesaruss.com";
const MAKES: Record<string, string> = { ai: "Makes with AI", human: "Human artist", both: "AI and human", listen: "Listener" };

type Application = {
  id: string; name: string; email: string; city: string | null; artist_name: string | null; artist_url: string | null; makes: string;
  genres: string | null; links: string | null; reason: string; rules_version: string; status: string;
  created_at: string; decision_note: string | null;
  pay_token: string | null; pay_link_sent_at: string | null; plan: string | null; paid_at: string | null;
};

const PLAN: Record<string, string> = { "society-monthly": "$11 a month", "society-founding": "Founding $111" };
const when = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }) + " ET";

const linkify = (s: string) => s.split(/\s+|,\s*/).filter(Boolean).map((u, i) => {
  const href = /^https?:\/\//.test(u) ? u : /\./.test(u) ? "https://" + u : "";
  return href ? <a key={i} href={href} target="_blank" rel="noreferrer">{u}</a> : <span key={i}>{u}</span>;
}).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, " · ", el] : [el]), []);

export default function SocietyApplicationsPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  async function loadApps() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user || session.user.email !== ADMIN_EMAIL) { setAuthorized(false); setLoading(false); return; }
    setAuthorized(true);
    const res = await fetch("/api/admin/society-applications", { headers: { Authorization: `Bearer ${session.access_token}` } });
    if (res.ok) setApps((await res.json()).applications || []);
    setLoading(false);
  }
  useEffect(() => { loadApps(); }, []);

  async function act(id: string, action: "approve" | "decline" | "resend") {
    setErrorMsg(""); setInfoMsg(""); setBusyId(id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(`/api/admin/society-applications/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action, note: notes[id] || "" }),
      });
      const json = await res.json();
      if (!res.ok) { setErrorMsg(json.error || "Something went wrong."); return; }
      const token = json.payUrl ? String(json.payUrl).split("/start/")[1] : null;
      setApps(prev => prev.map(a => (a.id === id ? {
        ...a, status: json.status,
        decision_note: action === "resend" ? a.decision_note : notes[id] || null,
        pay_token: token || a.pay_token,
        pay_link_sent_at: json.emailed ? new Date().toISOString() : a.pay_link_sent_at,
      } : a)));
      if (json.error) setErrorMsg(json.error);
      else if (json.emailed) setInfoMsg("Pay link emailed.");
    } finally { setBusyId(null); }
  }

  const pending = apps.filter(a => a.status === "pending");
  const decided = apps.filter(a => a.status !== "pending");
  if (authorized === false) return <div style={{ padding: "60px 20px", textAlign: "center", color: "rgba(255,255,255,.4)" }}>Not authorized.</div>;

  return (
    <>
      <style>{CSS}</style>
      <div className="pa-eyebrow">GeekFon Society</div>
      <h1 className="pa-title">Society Applications</h1>
      <p className="pa-sub">People asking to join GeekFon Society. Approve or decline; an optional note stays with the application. Approving emails the person a private link to start: $11 a month, or Founding $111 through January 31, 2027.</p>
      {errorMsg && <div className="pa-error">{errorMsg}</div>}
      {infoMsg && <div className="pa-info">{infoMsg}</div>}
      {loading ? <div className="pa-empty">Loading...</div> : pending.length === 0 ? <div className="pa-empty">No pending applications.</div> : (
        <div className="pa-list">
          {pending.map(a => (
            <div key={a.id} className="pa-card">
              <div className="pa-card-top">
                <div>
                  <div className="pa-name">{a.name}{a.artist_name ? ` (${a.artist_name})` : ""}<span className="pa-tag">{MAKES[a.makes] || a.makes}</span></div>
                  <div className="pa-meta">{a.email}{a.city ? ` · ${a.city}` : ""}{a.genres ? ` · ${a.genres}` : ""}</div>
                </div>
                <div className="pa-date">{new Date(a.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" })}</div>
              </div>
              {a.artist_url ? <p className="pa-links">See the artist: <a href={a.artist_url} target="_blank" rel="noreferrer">{a.artist_url}</a></p> : null}
              {a.links ? <p className="pa-links">Music: {linkify(a.links)}</p> : null}
              <p className="pa-reason">{a.reason}</p>
              <input className="pa-note" placeholder="Note (optional)" value={notes[a.id] || ""} onChange={e => setNotes(n => ({ ...n, [a.id]: e.target.value }))} />
              <div className="pa-actions">
                <button className="pa-btn pa-btn-accept" disabled={busyId === a.id} onClick={() => act(a.id, "approve")}>{busyId === a.id ? "Working..." : "Approve"}</button>
                <button className="pa-btn pa-btn-reject" disabled={busyId === a.id} onClick={() => act(a.id, "decline")}>{busyId === a.id ? "Working..." : "Decline"}</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {decided.length > 0 && (
        <>
          <div className="pa-section-title">Decided</div>
          <div className="pa-decided-list">
            {decided.map(a => (
              <div key={a.id} className="pa-decided-row">
                <span className="pa-decided-name">{a.name}</span>
                <span className="pa-decided-email">
                  {a.email}{a.decision_note ? ` · ${a.decision_note}` : ""}
                  {a.status === "approved" ? (a.pay_link_sent_at ? ` · pay link sent ${when(a.pay_link_sent_at)}` : " · pay link not sent") : ""}
                  {a.status === "paid" && a.plan ? ` · ${PLAN[a.plan] || a.plan}${a.paid_at ? `, paid ${when(a.paid_at)}` : ""}` : ""}
                </span>
                {a.status === "approved" && a.pay_token ? (
                  <button className="pa-mini" onClick={() => { navigator.clipboard?.writeText(`${location.origin}/start/${a.pay_token}`); setInfoMsg("Pay link copied."); }}>Copy link</button>
                ) : null}
                {a.status === "approved" ? (
                  <button className="pa-mini" disabled={busyId === a.id} onClick={() => act(a.id, "resend")}>{busyId === a.id ? "Sending..." : "Resend"}</button>
                ) : null}
                <span className={"pa-status pa-status-" + a.status}>{a.status}</span>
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
.pa-status-approved,.pa-status-paid{background:rgba(0,215,95,.12);color:rgba(0,215,95,.9);}
.pa-status-declined{background:rgba(255,255,255,.06);color:rgba(255,255,255,.35);}
.pa-info{background:rgba(0,215,95,.08);border:1px solid rgba(0,215,95,.3);color:rgba(150,255,190,.95);font-size:13px;font-weight:600;padding:12px 16px;border-radius:10px;margin-bottom:20px;}
.pa-mini{flex-shrink:0;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:rgba(255,255,255,.75);font:inherit;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;padding:5px 10px;border-radius:100px;cursor:pointer;}
.pa-mini:disabled{opacity:.5;cursor:wait;}
.pa-links{font-size:12px;color:rgba(255,255,255,.55);margin:0 0 6px;word-break:break-word;}
.pa-links a{color:#F69820;}
.pa-note{width:100%;margin-top:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);border-radius:10px;color:#fff;font:inherit;font-size:13px;padding:10px 12px;}
.pa-tag{display:inline-block;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;padding:3px 8px;border-radius:100px;background:rgba(236,226,45,.14);color:#ECE22D;margin-left:8px;vertical-align:middle;}
`;
