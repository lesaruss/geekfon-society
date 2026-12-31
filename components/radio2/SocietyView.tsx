"use client";
// geekfon.ai/society: Join GeekFon Society (open join, Sean, 2026-12-31).
// Parent: components/radio2/JoinView.tsx (same shell, same gf-apply styles).
// Anyone can join for $11 a month, signed in or not. Checkout goes through
// POST /api/checkout (plan society-monthly); the server sets the price. If the
// visitor came through a member's invite link (/join?ref=CODE, kept in
// localStorage by app/join/page.tsx), the code rides along so that member earns
// 150 points once this visitor pays. In the GeekFon app there is no price and
// no Stripe (App Store 3.1.1; lib/appMode.ts).
// The offer wording below is Sean's (2026-12-31). Do not add a line for
// anything that is not live on the site.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useShell } from "./RadioShell";
import { APPLY_CSS } from "./ApplyView";
import { useAppHidesPurchases } from "@/lib/appMode";
import { supabase } from "@/lib/supabase";
import { SOCIETY_RENEWAL_TERMS, INVITE_BONUS_POINTS } from "@/lib/societyPlans";

const SOC_CSS = `
.gfr .gf-apply .price{flex-wrap:wrap}
.gfr .gf-apply .price .fine{flex-basis:100%;font-size:13px;font-weight:600;line-height:1.5;margin:4px 0 0;color:#0B0B0C}
.gfr .gf-apply .price .go:disabled{opacity:.6;cursor:wait}
.gfr .gf-apply ul.lv{grid-template-columns:repeat(2,1fr)}
.gfr .gf-apply ul.soon li{background:transparent;border-style:dashed}
.gfr .gf-apply .testbar{background:#3a2a00;border:1px solid #ECE22D;color:#ECE22D;border-radius:8px;padding:10px 14px;font-weight:700;font-size:14px;margin-top:14px}
@media (max-width:760px){.gfr .gf-apply ul.lv{grid-template-columns:1fr}}
`;

export default function SocietyView({ test }: { test: boolean }) {
  const noBuy = useAppHidesPurchases();
  const { setBaseTitle } = useShell();
  useEffect(() => { setBaseTitle("Join GeekFon Society"); }, [setBaseTitle]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [returned, setReturned] = useState<"success" | "cancelled" | null>(null);
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("checkout");
    if (c === "success" || c === "cancelled") setReturned(c);
  }, []);

  async function join() {
    setErr(""); setBusy(true);
    try {
      let refCode: string | undefined;
      try {
        const at = Number(localStorage.getItem("gfs_ref_code_at") || 0);
        if (Date.now() - at < 90 * 86400000) refCode = localStorage.getItem("gfs_ref_code") || undefined;
      } catch { /* no storage: no invite credit, nothing else breaks */ }
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ plan: "society-monthly", refCode }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.url) { setErr(d.error || "Something went wrong. Please try again."); setBusy(false); return; }
      window.location.href = d.url;
    } catch { setErr("Something went wrong. Please try again."); setBusy(false); }
  }

  const crumbs = (
    <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">Join</span></nav>
  );

  if (returned === "success") {
    return (
      <div className="gf-apply">
        <style>{APPLY_CSS + SOC_CSS}</style>
        <div className="vhead">{crumbs}<h1>Welcome to the Society.</h1><p className="lede">Your payment went through. We&apos;re setting up your membership now.</p></div>
        <section>
          <div className="done">
            <p>Sign in with the email you paid with. Then open Your GeekFon to build your avatar and get your invite link.</p>
            <div className="cta">
              <Link className="pill" href="/you">Build your avatar</Link>
              <Link className="pill gh" href="/roster">Meet the artists</Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="gf-apply">
      <style>{APPLY_CSS + SOC_CSS}</style>
      {test && !noBuy ? <div className="testbar">TEST MODE: no real money moves. Use Stripe test card 4242 4242 4242 4242.</div> : null}
      <div className="vhead">
        {crumbs}
        <h1>Join GeekFon Society</h1>
        <p className="lede">Become part of the GeekFon universe. Your membership helps our artists grow.</p>
      </div>

      <section>
        <h2>What you get</h2>
        <ul className="lv">
          <li><b>Every song first</b>Every song from every GeekFon artist, in full, before it&apos;s in stores.</li>
          <li><b>Your profile and custom avatar</b>Build your own GeekFon-style avatar. It becomes your profile picture.</li>
          <li><b>Your library</b>Own songs with points. What you own stays in your library.</li>
          <li><b>Points for inviting</b>Share your invite link. Earn {INVITE_BONUS_POINTS} points, one song, for every friend who joins.</li>
        </ul>
      </section>

      <section>
        <h2>Coming to the Society</h2>
        <ul className="lv soon">
          <li><b>Live concerts</b>Monthly shows where new music debuts.</li>
          <li><b>Focus groups</b>Hear songs first, give feedback, earn points.</li>
          <li><b>Learn languages</b>Learn Spanish, Japanese, Korean, Zulu and more through the artists and their songs.</li>
          <li><b>Karaoke</b>Sing along with the songs you love.</li>
        </ul>
      </section>

      <section>
        {noBuy ? (
          <div className="done"><p>Membership is arranged on the web. Open geekfon.ai/society in a web browser to join, then sign in here with the same email.</p></div>
        ) : (
          <>
            {returned === "cancelled" ? <p>No charge was made. Join whenever you&apos;re ready.</p> : null}
            <div className="price">
              <div><b>$11</b> <span>a month</span></div>
              <button type="button" className="go" disabled={busy} onClick={join}>{busy ? "Opening checkout..." : "Join for $11 a month"}</button>
              {/* Renewal terms beside the button (Fla. Stat. 501.165, ROSCA; canon-legal-primer payments). */}
              <p className="fine">{SOCIETY_RENEWAL_TERMS}</p>
            </div>
            {err ? <p className="err" role="alert">{err}</p> : null}
            <p style={{ fontSize: 14 }}>Payments are handled securely by Stripe. Already a member? <Link href="/login">Sign in</Link>.</p>
            <p style={{ fontSize: 14 }}>Are you an artist, a label or a manager? <Link href="/apply">See what we can build for you</Link>.</p>
          </>
        )}
      </section>
    </div>
  );
}
