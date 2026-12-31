"use client";
// geekfon.ai/apply: the path for artists, labels and managers (Sean, 2026-12-31:
// "GeekFon Society is about GeekFon Society ... There just gets to be a pathway to
// Talent Evangelist ... where we focus on anything for the artist").
// Fans join at /society. The old artist application (ApplyView) is retired from
// this page; approved applicants' /start/<token> links still work.
// Parent: components/radio2/ApplyView.tsx (same shell, same gf-apply styles).

import { useEffect } from "react";
import Link from "next/link";
import { useShell } from "./RadioShell";
import { APPLY_CSS } from "./ApplyView";

export const TALENTVANGELIST_URL = "https://talentvangelist.com";

export default function ArtistPathView() {
  const { setBaseTitle } = useShell();
  useEffect(() => { setBaseTitle("For artists, labels and managers"); }, [setBaseTitle]);
  return (
    <div className="gf-apply">
      <style>{APPLY_CSS}</style>
      <div className="vhead">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">For artists</span></nav>
        <h1>For artists, labels and managers</h1>
        <p className="lede">GeekFon Society is our own universe of artists and the fans who love them. If you want what we built here for your artists, that&apos;s TalentVangelist.</p>
      </div>
      <section>
        <h2>What GeekFon shows</h2>
        <ul className="lv">
          <li><b>A full roster</b>Artists with their own stories, music and fans.</li>
          <li><b>A fan membership</b>A paying community, avatars, invites and points.</li>
          <li><b>Releases and radio</b>New music on the air and in full.</li>
          <li><b>Marketing that runs</b>Content, launches and promotion for every artist.</li>
        </ul>
        <p>TalentVangelist brings the same production, marketing and management to your artists or your label.</p>
        <div className="cta">
          <a className="pill" href={TALENTVANGELIST_URL}>Go to TalentVangelist</a>
          <Link className="pill gh" href="/society">I&apos;m a fan: join the Society</Link>
        </div>
      </section>
    </div>
  );
}
