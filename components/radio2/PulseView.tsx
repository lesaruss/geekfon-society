"use client";
// GeekFon Pulse (/pulse), Sean 2026-12-07: "It should really have its own pulse... where we can see all the
// articles and not have to just see them on the artist pages. Because this is going to be things that draw
// people back to the artist." The lead story on top with a path back to the artist (read, listen, meet),
// then every story as a card. Filter by kind and by artist; the filter is in the address (?kind=, ?artist=).

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useShell, artistStation } from "./RadioShell";
import { IcPlay, IcPause } from "./icons";
import { useT } from "@/components/i18n/I18n";
import { pulseKind, type PulseKind, type PulseStory } from "@/lib/gfsPulse";

export const PULSE_CSS = `
.gfr .gf-plead{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:0;border-radius:12px;overflow:hidden;background:var(--surface);margin:6px 0 26px;border:1px solid var(--line)}
.gfr .gf-plead .gf-pimg{display:block;position:relative;min-height:320px;background:var(--surface-2)}
.gfr .gf-plead .gf-pimg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.gfr .gf-plead .gf-pbody{padding:26px 26px 24px;display:flex;flex-direction:column;gap:10px;border-left:6px solid var(--ac)}
.gfr .gf-pkick{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--ac)}
.gfr .gf-plead h2{font-family:var(--display);font-weight:800;font-size:clamp(24px,2.4vw,34px);letter-spacing:-.025em;line-height:1.02}
.gfr .gf-plead h2 a{color:inherit;text-decoration:none}
.gfr .gf-plead h2 a:hover{text-decoration:underline}
.gfr .gf-plead p{color:var(--muted);line-height:1.5}
.gfr .gf-pby{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:700;color:var(--muted)}
.gfr .gf-pby img,.gfr .gf-pby .gf-pini{width:26px;height:26px;border-radius:50%;object-fit:cover;background:var(--ac);color:var(--ac-ink);display:grid;place-items:center;font-size:12px;flex:none}
.gfr .gf-pby a{color:var(--text);text-decoration:none}
.gfr .gf-pby a:hover{text-decoration:underline}
.gfr .gf-pact{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:8px}
.gfr .gf-pact .pill.acp{background:var(--ac);color:var(--ac-ink)}
.gfr .gf-pact .pill.gh{background:var(--surface-3);color:var(--text)}
.gfr .gf-pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.gfr .gf-pcard{display:flex;flex-direction:column;border-radius:10px;overflow:hidden;background:var(--surface);border:1px solid var(--line);transition:transform .2s ease, box-shadow .2s ease}
.gfr .gf-pcard:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(0,0,0,.45)}
.gfr .gf-pcard .gf-pimg{display:block;aspect-ratio:16/10;background:var(--surface-2);border-bottom:4px solid var(--ac)}
.gfr .gf-pcard .gf-pimg img{width:100%;height:100%;object-fit:cover;display:block}
.gfr .gf-pcard .gf-pin{padding:14px 15px 15px;display:flex;flex-direction:column;gap:7px;flex:1}
.gfr .gf-pcard h3{font-family:var(--display);font-weight:800;font-size:18px;letter-spacing:-.015em;line-height:1.12}
.gfr .gf-pcard h3 a{color:inherit;text-decoration:none}
.gfr .gf-pcard h3 a::after{content:"";position:absolute;inset:0}
.gfr .gf-pcard{position:relative}
.gfr .gf-pcard .gf-pby{margin-top:auto;position:relative;z-index:1}
.gfr .gf-pcard p{color:var(--muted);font-size:14px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.gfr .gf-pfilt{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.gfr .gf-pabout{display:inline-block;margin-top:10px;font-weight:700;font-size:14px;color:var(--text)}
.gfr .gf-pabout:hover{text-decoration:underline}
@media (max-width:900px){.gfr .gf-plead{grid-template-columns:1fr}.gfr .gf-plead .gf-pimg{min-height:0;aspect-ratio:16/10}.gfr .gf-plead .gf-pbody{border-left:0;border-top:6px solid var(--ac);padding:20px 18px}}
`;

const acStyle = (s: PulseStory) => ({ "--ac": s.accent, "--ac-ink": s.ink } as React.CSSProperties);

function By({ s }: { s: PulseStory }) {
  return (
    <span className="gf-pby">
      {s.picture ? <img src={s.picture} alt="" loading="lazy" /> : <span className="gf-pini" aria-hidden="true">{s.artistName.charAt(0)}</span>}
      <Link href={`/${s.artist}`}>{s.artistName}</Link>
      {s.date ? <span aria-hidden="true">·</span> : null}
      {s.date ? <span>{s.date}</span> : null}
    </span>
  );
}

/** One story card. Shared by the Pulse and the home page's From the Pulse shelf. */
export function PulseCard({ s }: { s: PulseStory }) {
  return (
    <article className="gf-pcard" style={acStyle(s)}>
      <span className="gf-pimg">{s.thumb ? <img src={s.thumb} alt="" loading="lazy" /> : null}</span>
      <div className="gf-pin">
        {s.tag ? <span className="gf-pkick">{s.tag}</span> : null}
        <h3><a href={s.href}>{s.title}</a></h3>
        {s.blurb ? <p>{s.blurb}</p> : null}
        <By s={s} />
      </div>
    </article>
  );
}

function read(): { kind: string; artist: string } {
  try { const q = new URLSearchParams(window.location.search); return { kind: q.get("kind") || "all", artist: q.get("artist") || "all" }; } catch { return { kind: "all", artist: "all" }; }
}

export default function PulseView({ stories }: { stories: PulseStory[] }) {
  const { R, tuneTo, setBaseTitle } = useShell();
  const t = useT();
  const [kind, setKind] = useState("all");
  const [artist, setArtist] = useState("all");
  useEffect(() => { setBaseTitle(t("pulse.title")); }, [setBaseTitle, t]);
  useEffect(() => { const f = read(); setKind(f.kind); setArtist(f.artist); }, []);

  const setQ = (k: "kind" | "artist", v: string) => {
    if (k === "kind") setKind(v); else setArtist(v);
    try {
      const url = new URL(window.location.href);
      if (v === "all") url.searchParams.delete(k); else url.searchParams.set(k, v);
      window.history.replaceState(window.history.state, "", url.toString());
    } catch { /* ignore */ }
  };

  const kinds = useMemo(() => {
    const have = new Set(stories.map(s => pulseKind(s.tag)));
    const all: { slug: PulseKind; name: string }[] = [
      { slug: "interview", name: t("pulse.interviews") },
      { slug: "behind", name: t("pulse.behind") },
      { slug: "story", name: t("pulse.stories") },
    ];
    return all.filter(k => have.has(k.slug));
  }, [stories, t]);
  const artists = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of stories) if (!seen.has(s.artist)) seen.set(s.artist, s.artistName);
    return Array.from(seen, ([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [stories]);

  const shown = stories.filter(s => (kind === "all" || pulseKind(s.tag) === kind) && (artist === "all" || s.artist === artist));
  const [lead, ...rest] = shown;
  const st = lead ? artistStation(lead.artist) : "";
  const playing = !!lead && R.station === st && !R.preview && R.live;

  return (
    <>
      <style>{PULSE_CSS}</style>
      <div className="vhead">
        <nav className="crumbs" aria-label={t("pulse.breadcrumb")}><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">{t("pulse.heading")}</span></nav>
        <h1>{t("pulse.heading")}</h1>
        <p>{t("pulse.intro")}</p>
        <Link className="gf-pabout" href="/about">{t("pulse.aboutLink")} →</Link>
      </div>
      <div className="filters" role="group" aria-label={t("pulse.filterLabel")}>
        <button type="button" className="fchip" aria-pressed={kind === "all"} onClick={() => setQ("kind", "all")}>{t("pulse.all")}</button>
        {kinds.map(k => <button key={k.slug} type="button" className="fchip" aria-pressed={kind === k.slug} onClick={() => setQ("kind", k.slug)}>{k.name}</button>)}
      </div>
      <div className="gf-pfilt" role="group" aria-label={t("pulse.filterLabel")}>
        <button type="button" className="fchip" aria-pressed={artist === "all"} onClick={() => setQ("artist", "all")}>{t("pulse.everyArtist")}</button>
        {artists.map(a => <button key={a.slug} type="button" className="fchip" aria-pressed={artist === a.slug} onClick={() => setQ("artist", a.slug)}>{a.name}</button>)}
      </div>
      {lead ? (
        <article className="gf-plead" style={acStyle(lead)} aria-label={t("pulse.lead")}>
          <a className="gf-pimg" href={lead.href} tabIndex={-1} aria-hidden="true">{lead.thumb ? <img src={lead.thumb} alt="" /> : null}</a>
          <div className="gf-pbody">
            {lead.tag ? <span className="gf-pkick">{lead.tag}</span> : null}
            <h2><a href={lead.href}>{lead.title}</a></h2>
            {lead.blurb ? <p>{lead.blurb}</p> : null}
            <By s={lead} />
            <div className="gf-pact">
              <a className="pill acp" href={lead.href}>{t("pulse.read")}</a>
              <button type="button" className="pill gh" onClick={() => tuneTo(st)}>{playing ? <IcPause size={18} /> : <IcPlay size={18} />}{t("pulse.listen", { name: lead.artistName })}</button>
              <Link className="pill gh" href={`/${lead.artist}`}>{t("pulse.meet", { name: lead.artistName })}</Link>
            </div>
          </div>
        </article>
      ) : (
        <div className="empty" style={{ marginTop: 18 }}><span>{t("pulse.empty")}</span></div>
      )}
      {rest.length ? <div className="gf-pgrid">{rest.map(s => <PulseCard key={s.key} s={s} />)}</div> : null}
    </>
  );
}
