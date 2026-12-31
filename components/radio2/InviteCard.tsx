"use client";
// Your invite link, on Your GeekFon (/you). Sean, 2026-12-31: points come from
// inviting people; 150 points (one song) for each friend who joins and pays.
// Reads GET /api/society/invite (lib/server/societyInvite.ts).

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { INVITE_BONUS_POINTS } from "@/lib/societyPlans";

type Invite = { url: string; joined: number; points: number };

export default function InviteCard() {
  const [inv, setInv] = useState<Invite | null>(null);
  const [err, setErr] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const r = await fetch("/api/society/invite", { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" }).catch(() => null);
      const d = r && r.ok ? await r.json().catch(() => null) : null;
      if (d?.url) setInv(d); else setErr(true);
    })();
  }, []);

  async function copy() {
    if (!inv) return;
    try { await navigator.clipboard.writeText(inv.url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* the link is on screen to copy by hand */ }
  }

  return (
    <section className="ysec" aria-labelledby="yInvite">
      <div className="ysec-h">
        <h2 id="yInvite">Invite friends, earn points</h2>
        {inv ? <span className="ycount">{inv.joined === 1 ? "1 friend joined" : `${inv.joined} friends joined`} · {inv.points} points earned</span> : null}
      </div>
      <div className="ycard" style={{ display: "grid", gap: 10 }}>
        <p style={{ margin: 0 }}>Share your link. When a friend joins GeekFon Society and pays their first month, you get {INVITE_BONUS_POINTS} points, enough to own a song.</p>
        {inv ? (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <code style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 8, padding: "10px 12px", fontSize: 14, wordBreak: "break-all", flex: "1 1 240px" }}>{inv.url}</code>
            <button type="button" className="pill" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
          </div>
        ) : err ? <p style={{ margin: 0 }} role="alert">Your link didn&apos;t load. Refresh to try again.</p> : <p style={{ margin: 0 }} role="status">Loading your link...</p>}
      </div>
    </section>
  );
}
