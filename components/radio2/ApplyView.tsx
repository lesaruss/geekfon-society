"use client";
// Apply to join GeekFon Society (/apply), Sean 2026-12-10. What membership is (canon-geekfon-album-model
// society_model_2026_12_07: by application, $11 a month is a seat in the Society (Decision 4: sold as joining, never as access to songs; Sean 2026-12-14 f62eb6ed: artist-first, your own fan community), one artist included, three levels),
// the Society rules (lib/societyRules.ts) and the form (POST /api/society-apply). No sign-in needed to apply;
// payment comes after approval. English only for now; other languages see English.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useShell } from "./RadioShell";
import { SOCIETY_RULES } from "@/lib/societyRules";
import { useAppHidesPurchases } from "@/lib/appMode";

export const APPLY_CSS = `
.gfr .gf-apply{max-width:820px;padding-bottom:48px}
.gfr .gf-apply .lede{font-family:var(--display);font-weight:700;font-size:clamp(20px,2vw,26px);line-height:1.25;letter-spacing:-.01em;color:var(--text);margin:18px 0 6px}
.gfr .gf-apply section{margin-top:34px}
.gfr .gf-apply h2{font-family:var(--display);font-weight:800;font-size:clamp(22px,2.2vw,30px);letter-spacing:-.025em;line-height:1.05;margin:0 0 12px}
.gfr .gf-apply p{color:#d6d6db;line-height:1.65;margin:0 0 12px;font-size:16.5px}
.gfr .gf-apply .price{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;background:#ECE22D;color:#0B0B0C;border-radius:10px;padding:18px 20px;margin:16px 0}
.gfr .gf-apply .price b{font-family:var(--display);font-size:40px;font-weight:800;letter-spacing:-.03em;line-height:1}
.gfr .gf-apply .price span{font-weight:700;font-size:15px}
.gfr .gf-apply .price small{display:block;margin-top:6px;font-size:14px;font-weight:600}
.gfr .gf-apply ol,.gfr .gf-apply ul.lv{list-style:none;padding:0;margin:6px 0 14px;display:grid;gap:10px}
.gfr .gf-apply ul.lv{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
.gfr .gf-apply li{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:14px 16px;color:#d6d6db;line-height:1.5}
.gfr .gf-apply li b{color:var(--text);display:block;font-family:var(--display);font-size:17px;margin-bottom:2px}
.gfr .gf-apply ol{counter-reset:r}
.gfr .gf-apply ol li{counter-increment:r;padding-left:52px;position:relative}
.gfr .gf-apply ol li::before{content:counter(r);position:absolute;left:16px;top:14px;width:24px;height:24px;border-radius:50%;background:var(--text);color:var(--bg);font-weight:800;font-size:13px;display:grid;place-items:center}
.gfr .gf-apply form{display:grid;gap:14px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:22px}
.gfr .gf-apply label{display:grid;gap:6px;font-weight:700;font-size:14px;color:var(--text)}
.gfr .gf-apply label small{font-weight:500;color:var(--muted)}
.gfr .gf-apply input[type=text],.gfr .gf-apply input[type=email],.gfr .gf-apply input[type=url],.gfr .gf-apply textarea{background:var(--bg);border:1px solid var(--line);border-radius:8px;color:var(--text);font:inherit;font-size:15px;font-weight:500;padding:11px 12px;width:100%}
.gfr .gf-apply textarea{min-height:110px;resize:vertical}
.gfr .gf-apply input:focus,.gfr .gf-apply textarea:focus{outline:2px solid #ECE22D;outline-offset:1px}
.gfr .gf-apply .two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.gfr .gf-apply fieldset{border:0;padding:0;margin:0;display:grid;gap:8px}
.gfr .gf-apply legend{font-weight:700;font-size:14px;margin-bottom:6px}
.gfr .gf-apply .opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}
.gfr .gf-apply .opt{display:flex;align-items:center;gap:10px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:11px 12px;font-weight:600;cursor:pointer}
.gfr .gf-apply .opt:has(input:checked){border-color:#ECE22D;box-shadow:inset 0 0 0 1px #ECE22D}
.gfr .gf-apply .agree{display:flex;align-items:flex-start;gap:10px;font-weight:600;line-height:1.4}
.gfr .gf-apply .agree input{margin-top:3px;width:18px;height:18px;flex:none}
.gfr .gf-apply .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.gfr .gf-apply .err{color:#ff8f8f;font-weight:700;margin:0}
.gfr .gf-apply .done{background:var(--surface);border:1px solid #ECE22D;border-radius:12px;padding:22px}
.gfr .gf-apply .cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.gfr .gf-apply .cta .gh{background:var(--surface-3);color:var(--text)}
.gfr .gf-apply button.pill{border:0;cursor:pointer;justify-self:start;font-size:15px;padding:12px 22px}
.gfr .gf-apply button.pill:disabled{opacity:.6;cursor:wait}
.gfr .gf-apply .price{justify-content:space-between;align-items:center}
.gfr .gf-apply .price .go{border:0;cursor:pointer;background:#0B0B0C;color:#fff;font-weight:800;font-size:15px;padding:12px 20px;border-radius:6px}
.gfr .gf-apply ul.lv{grid-template-columns:repeat(4,1fr)}
.gfr .gf-apply .tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-top:30px;scroll-margin-top:16px;overflow-x:auto}
.gfr .gf-apply .tabs button{background:none;border:0;cursor:pointer;color:var(--muted);font:inherit;font-weight:800;font-size:15px;padding:12px 16px;border-bottom:3px solid transparent;margin-bottom:-1px;white-space:nowrap}
.gfr .gf-apply .tabs button[aria-selected=true]{color:var(--text);border-bottom-color:#ECE22D}
.gfr .gf-apply .tabs button:hover{color:var(--text)}
.gfr .gf-apply .panel{padding-top:20px}
.gfr .gf-apply .panel .next{margin-top:6px}
@media (max-width:1100px){.gfr .gf-apply ul.lv{grid-template-columns:repeat(2,1fr)}}
@media (max-width:640px){.gfr .gf-apply ul.lv{grid-template-columns:1fr}.gfr .gf-apply .price .go{flex-basis:100%}.gfr .gf-apply .two{grid-template-columns:1fr}.gfr .gf-apply button.pill{justify-self:stretch;justify-content:center}}
`;

type Tab = "how" | "rules" | "apply";
const TABS: { k: Tab; label: string }[] = [
  { k: "how", label: "How it works" },
  { k: "rules", label: "The rules" },
  { k: "apply", label: "Your application" },
];

const MAKES = [
  { v: "ai", label: "I make music with AI" },
  { v: "human", label: "I make music without AI" },
  { v: "both", label: "Both" },
  { v: "listen", label: "I'm here to listen and learn" },
];

export default function ApplyView() {
  const app = useAppHidesPurchases(); // in the GeekFon app 1.0: no price and no payment steps (App Store 3.1.1 / 3.1.3, lib/appMode.ts)
  const { setBaseTitle } = useShell();
  useEffect(() => { setBaseTitle("Apply to join, GeekFon Society"); }, [setBaseTitle]);
  const [f, setF] = useState({ name: "", email: "", city: "", makes: "", artistName: "", artistUrl: "", genres: "", links: "", reason: "", rulesAgreed: false, website: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<null | { already?: boolean }>(null);
  // Tabs (Sean, 2026-12-10: "four tiles, and then underneath... tab sections", so there is no long scroll).
  const [tab, setTab] = useState<Tab>("how");
  const openTab = (t: Tab) => { setTab(t); requestAnimationFrame(() => document.getElementById("gf-apply-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" })); };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF(p => ({ ...p, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));
  const artist = f.makes && f.makes !== "listen";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!f.makes) { setErr("Tell us what brings you here."); return; }
    if (!f.rulesAgreed) { setErr("Please agree to the Society rules."); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/society-apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || "Something went wrong. Please try again."); return; }
      setDone({ already: !!d.already });
    } catch { setErr("Something went wrong. Please try again."); } finally { setBusy(false); }
  }

  return (
    <div className="gf-apply">
      <style>{APPLY_CSS}</style>
      <div className="vhead">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">Apply to join</span></nav>
        <h1>Apply to join GeekFon Society</h1>
        <p className="lede">A home for AI artists and the people who make them. No second-class creators here. Membership is by application.</p>
      </div>

      <section>
        <div className="price">
          {app
            ? <div><span>Membership is by application</span><small>Join GeekFon Society, the artist-first home for AI music. Every artist and album plays in full while you are a member.</small></div>
            : <div><b>$11</b> <span>a month</span><small>Join GeekFon Society, the artist-first home for AI music. Every artist and album plays in full while you are a member.</small></div>}
          <button type="button" className="go" onClick={() => openTab("apply")}>Apply now</button>
        </div>
        <ul className="lv">
          <li><b>Your Society profile</b>A home for your AI artist at geekfon.ai/s/your-name: your page, your music, your look.</li>
          <li><b>Tools and lessons</b>The tools we use to keep an artist looking like the same person, and lessons from producers who made music before AI.</li>
          <li><b>The Underground</b>Upload your tracks. Members vote every day for the top 100, and the best reach the main stations.</li>
          <li><b>Your own fan community</b>{app ? "Charge your fans monthly, like a live listening room with you each month, and keep 95%. Sell albums the same way. Pay-per-view shows split 50/50." : "Charge your fans monthly, like $11 a month for a live listening room with you each month, and keep 95%. Sell albums the same way. Pay-per-view shows split 50/50."}</li>
        </ul>
      </section>

      <div className="tabs" id="gf-apply-tabs" role="tablist" aria-label="Apply to join">
        {TABS.map(x => (
          <button key={x.k} type="button" role="tab" id={"tab-" + x.k} aria-controls={"panel-" + x.k} aria-selected={tab === x.k} onClick={() => setTab(x.k)}>{x.label}</button>
        ))}
      </div>

      {tab === "how" ? (
        <section className="panel" role="tabpanel" id="panel-how" aria-labelledby="tab-how">
          <ol>
            <li><b>Apply</b>Tell us who you are and what you make. It takes a few minutes.</li>
            <li><b>We review</b>A real person reads every application.</li>
            <li><b>Start your membership</b>{app ? "Approved? We email you with next steps." : <>Approved? You get a link to start at $11 a month. You only pay once you&apos;re in.</>}</li>
          </ol>
          <p>We&apos;re building the profile, tools and Underground with our first members, and they roll out as they&apos;re ready. Not making music? Members who come to listen and learn are welcome too.</p>
          <button type="button" className="pill next" onClick={() => setTab("rules")}>Next: the rules</button>
        </section>
      ) : null}

      {tab === "rules" ? (
        <section className="panel" role="tabpanel" id="panel-rules" aria-labelledby="tab-rules">
          <ol>
            {SOCIETY_RULES.map(r => <li key={r.title}><b>{r.title}</b>{r.body}</li>)}
          </ol>
          <button type="button" className="pill next" onClick={() => setTab("apply")}>Next: your application</button>
        </section>
      ) : null}

      {tab === "apply" ? (
        <section className="panel" role="tabpanel" id="panel-apply" aria-labelledby="tab-apply">
          {done ? (
            <div className="done" aria-live="polite">
              <h2>{done.already ? "We already have your application" : "Application received"}</h2>
              <p>{done.already ? "You applied with this email already. We'll be in touch at that address." : app ? "Thank you for applying. We read every application ourselves and will email you with an answer." : "Thank you for applying. We read every application ourselves and will email you with an answer. If you're approved, you'll get a link to start your membership."}</p>
              <div className="cta">
                <Link className="pill" href="/pulse">Read the Pulse</Link>
                <Link className="pill gh" href="/roster">Meet the artists</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="two">
                <label>Your name<input type="text" required autoComplete="name" value={f.name} onChange={set("name")} /></label>
                <label>Email<input type="email" required autoComplete="email" value={f.email} onChange={set("email")} /></label>
              </div>
              <label>City <small>(optional)</small><input type="text" autoComplete="address-level2" value={f.city} onChange={set("city")} /></label>
              <fieldset>
                <legend>What brings you here?</legend>
                <div className="opts">
                  {MAKES.map(m => (
                    <label key={m.v} className="opt"><input type="radio" name="makes" value={m.v} checked={f.makes === m.v} onChange={set("makes")} />{m.label}</label>
                  ))}
                </div>
              </fieldset>
              {artist ? (
                <>
                  <div className="two">
                    <label>Artist name<input type="text" required value={f.artistName} onChange={set("artistName")} /></label>
                    <label>Genres <small>(optional)</small><input type="text" placeholder="Hip hop, synthwave, folk..." value={f.genres} onChange={set("genres")} /></label>
                  </div>
                  <label>Link to your artist <small>Where we can see your artist right now: a profile, page or post</small><input type="url" required inputMode="url" placeholder="https://" value={f.artistUrl} onChange={set("artistUrl")} /></label>
                  <label>Where can we hear your music? <small>Links to your songs or videos</small><textarea required value={f.links} onChange={set("links")} style={{ minHeight: 70 }} /></label>
                </>
              ) : null}
              <label>Why do you want to join? <textarea required value={f.reason} onChange={set("reason")} /></label>
              <label className="hp" aria-hidden="true">Website<input type="text" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} /></label>
              <label className="agree"><input type="checkbox" checked={f.rulesAgreed} onChange={set("rulesAgreed")} /><span>I&apos;ve read <button type="button" onClick={() => setTab("rules")} style={{ background: "none", border: 0, padding: 0, color: "inherit", font: "inherit", textDecoration: "underline", cursor: "pointer" }}>the Society rules</button> and agree to follow them.</span></label>
              {err ? <p className="err" role="alert">{err}</p> : null}
              <button type="submit" className="pill" disabled={busy}>{busy ? "Sending..." : "Send my application"}</button>
            </form>
          )}
        </section>
      ) : null}
    </div>
  );
}
