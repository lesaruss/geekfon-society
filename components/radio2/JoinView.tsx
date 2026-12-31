"use client";
// Start your GeekFon Society membership (/start/<token>), workstream 2, 2026-12-12.
// Parent: components/radio2/ApplyView.tsx (same shell, same gf-apply styles).
// Two choices: $11 a month (Stripe subscription, cancel any time) or Founding
// $111 once (permanent, sold through Jan 31 2027 11:59 PM ET). Checkout runs
// through POST /api/checkout with the private token; the server decides price,
// email and plan. After paying, Stripe brings the member back here with
// ?checkout=success while the webhook records the membership.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useShell } from "./RadioShell";
import { APPLY_CSS } from "./ApplyView";
import { FOUNDING_CLOSES_LABEL, type SocietyPlan } from "@/lib/societyPlans";
import { useIsApp } from "@/lib/appMode";

export type JoinState =
  | { kind: "invalid" }
  | { kind: "open"; firstName: string; foundingOpen: boolean }
  | { kind: "paid"; firstName: string; plan: string | null };

const JOIN_CSS = `
.gfr .gf-apply .plans{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0 8px}
.gfr .gf-apply .plan{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:20px;display:flex;flex-direction:column;gap:10px}
.gfr .gf-apply .plan.gold{border-color:#ECE22D;box-shadow:inset 0 0 0 1px #ECE22D}
.gfr .gf-apply .plan h2{margin:0;font-size:22px}
.gfr .gf-apply .plan .amt{font-family:var(--display);font-weight:800;font-size:40px;letter-spacing:-.03em;line-height:1;color:var(--text)}
.gfr .gf-apply .plan .amt span{font-size:15px;font-weight:700;letter-spacing:0;margin-left:6px;color:var(--muted)}
.gfr .gf-apply .plan p{margin:0;font-size:15px}
.gfr .gf-apply .plan .fine{font-size:13px;color:var(--muted)}
.gfr .gf-apply .plan button{margin-top:auto;border:0;cursor:pointer;background:#ECE22D;color:#0B0B0C;font-weight:800;font-size:15px;padding:13px 20px;border-radius:6px}
.gfr .gf-apply .plan button:disabled{opacity:.6;cursor:wait}
.gfr .gf-apply .testbar{background:#3a2a00;border:1px solid #ECE22D;color:#ECE22D;border-radius:8px;padding:10px 14px;font-weight:700;font-size:14px;margin-top:14px}
@media (max-width:760px){.gfr .gf-apply .plans{grid-template-columns:1fr}}
`;

const PLAN_LABEL: Record<string, string> = { "society-monthly": "Society Member", "society-founding": "Founding Member" };

export default function JoinView({ token, state, test }: { token: string; state: JoinState; test: boolean }) {
  const app = useIsApp(); // in the GeekFon app: no price and no Stripe (App Store 3.1.1, Play payments policy)
  const { setBaseTitle } = useShell();
  useEffect(() => { setBaseTitle("Start your membership, GeekFon Society"); }, [setBaseTitle]);
  const [busy, setBusy] = useState<SocietyPlan | null>(null);
  const [err, setErr] = useState("");
  const [returned, setReturned] = useState<"success" | "cancelled" | null>(null);
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("checkout");
    if (c === "success" || c === "cancelled") setReturned(c);
  }, []);

  async function start(plan: SocietyPlan) {
    setErr(""); setBusy(plan);
    try {
      const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan, payToken: token }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.url) { setErr(d.error || "Something went wrong. Please try again."); setBusy(null); return; }
      window.location.href = d.url;
    } catch { setErr("Something went wrong. Please try again."); setBusy(null); }
  }

  const head = (title: string, lede: string) => (
    <div className="vhead">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">Start your membership</span></nav>
      <h1>{title}</h1>
      <p className="lede">{lede}</p>
    </div>
  );

  let body: React.ReactNode;
  if (state.kind === "paid" || (state.kind === "open" && returned === "success")) {
    const plan = state.kind === "paid" && state.plan ? PLAN_LABEL[state.plan] : null;
    body = (
      <>
        {head(`Welcome to the Society, ${state.firstName}.`, plan ? `You're a ${plan}.` : "Your payment went through. We're setting up your membership now.")}
        <section>
          <div className="done">
            <p>Sign in with this same email address to take your seat in the Society. Every artist and album plays in full while you are a member.</p>
            <div className="cta">
              <Link className="pill" href="/login">Sign in</Link>
              <Link className="pill gh" href="/roster">Meet the artists</Link>
            </div>
          </div>
        </section>
      </>
    );
  } else if (state.kind === "open" && app) {
    body = (
      <>
        {head(`You're in, ${state.firstName}.`, "Your application was approved.")}
        <section>
          <div className="done">
            <p>Membership is arranged on the web. Open the link in your approval email in a web browser to start your membership, then sign in here with the same email address.</p>
          </div>
        </section>
      </>
    );
  } else if (state.kind === "open") {
    body = (
      <>
        {head(`You're in, ${state.firstName}.`, "Your application was approved. Choose how you'd like to join.")}
        <section>
          {returned === "cancelled" ? <p>No charge was made. Choose a plan whenever you're ready.</p> : null}
          <div className="plans">
            <div className="plan">
              <h2>Society Member</h2>
              <div className="amt">$11<span>a month</span></div>
              <p>A seat in GeekFon Society, the artist-first home for AI music: your own artist page and your own paid fan community. Every artist and album plays in full while you are a member.</p>
              {/* Renewal terms beside the button (Fla. Stat. 501.165, ROSCA; canon-legal-primer payments). */}
              <p className="fine">$11 today, then $11 every month on the same date until you cancel. To cancel, go to geekfon.ai/you and choose Manage membership; you won&apos;t be charged again and you keep access to the end of the month you paid for. No refunds for part of a month. Albums you buy stay yours.</p>
              <button type="button" disabled={!!busy} onClick={() => start("society-monthly")}>{busy === "society-monthly" ? "Opening checkout..." : "Join for $11 a month"}</button>
            </div>
            {state.foundingOpen ? (
              <div className="plan gold">
                <h2>Founding Member</h2>
                <div className="amt">$111<span>once</span></div>
                <p>Everything a Society Member gets, for good. One payment, no monthly bill, and you&apos;re one of the founders.</p>
                <p className="fine">One payment of $111. It never renews and you won&apos;t be charged for it again. Founding membership closes {FOUNDING_CLOSES_LABEL}.</p>
                <button type="button" disabled={!!busy} onClick={() => start("society-founding")}>{busy === "society-founding" ? "Opening checkout..." : "Become a Founding Member"}</button>
              </div>
            ) : null}
          </div>
          {err ? <p className="err" role="alert">{err}</p> : null}
          <p className="fine" style={{ marginTop: 14 }}>Payments are handled securely by Stripe.</p>
        </section>
      </>
    );
  } else {
    body = (
      <>
        {head("This link isn't active", "It may have been used already, or it isn't the link from your approval email.")}
        <section>
          <div className="cta">
            <Link className="pill" href="/society">Join the Society</Link>
            <Link className="pill gh" href="/login">Sign in</Link>
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="gf-apply">
      <style>{APPLY_CSS + JOIN_CSS}</style>
      {test ? <div className="testbar">TEST MODE: no real money moves. Use Stripe test card 4242 4242 4242 4242.</div> : null}
      {body}
    </div>
  );
}
