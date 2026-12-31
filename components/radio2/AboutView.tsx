"use client";
// About GeekFon Society (/about), Sean 2026-12-07: why GeekFon exists, told as a disruptive force, not the
// founder's personal story (that stays on /story and in the LESARUSS founder series). Copy from
// docs/concepts/about-us-draft-v1.md. English only for now; other languages see English.

import { useEffect } from "react";
import Link from "next/link";
import { useShell } from "./RadioShell";
import { useAppHidesPurchases } from "@/lib/appMode";

const ABOUT_CSS = `
.gfr .gf-about{max-width:760px;padding-bottom:40px}
.gfr .gf-about .vhead{padding-bottom:10px}
.gfr .gf-about .lede{font-family:var(--display);font-weight:700;font-size:clamp(20px,2vw,26px);line-height:1.25;letter-spacing:-.01em;color:var(--text);margin:18px 0 6px}
.gfr .gf-about section{margin-top:34px}
.gfr .gf-about h2{font-family:var(--display);font-weight:800;font-size:clamp(22px,2.2vw,30px);letter-spacing:-.025em;line-height:1.05;margin:0 0 12px}
.gfr .gf-about p{color:#d6d6db;line-height:1.65;margin:0 0 12px;font-size:16.5px}
.gfr .gf-about .ask{font-family:var(--display);font-weight:800;font-size:clamp(20px,2vw,26px);color:var(--text);line-height:1.2;border-left:6px solid #ECE22D;padding:4px 0 4px 16px;margin:18px 0}
.gfr .gf-about ul{list-style:none;padding:0;margin:6px 0 14px;display:grid;gap:10px}
.gfr .gf-about li{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:14px 16px;color:#d6d6db;line-height:1.5}
.gfr .gf-about li b{color:var(--text);display:block;font-family:var(--display);font-size:17px;margin-bottom:2px}
.gfr .gf-about .cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.gfr .gf-about .cta .gh{background:var(--surface-3);color:var(--text)}
`;

export default function AboutView() {
  const { setBaseTitle } = useShell();
  const noBuy = useAppHidesPurchases(); // app 1.0: no prices (lib/appMode.ts)
  useEffect(() => { setBaseTitle("About, GeekFon Society"); }, [setBaseTitle]);
  return (
    <div className="gf-about">
      <style>{ABOUT_CSS}</style>
      <div className="vhead">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">GeekFon Society</Link><span aria-hidden="true">›</span><span aria-current="page">About</span></nav>
        <h1>Why GeekFon Society exists</h1>
        <p className="lede">Platforms are shutting the door on AI creators. We built a room where they can walk in.</p>
      </div>

      <section>
        <p>Songs get pulled. Accounts get flagged. Artists who build with AI get told they aren&apos;t real artists, and that there&apos;s no room for them here.</p>
        <p>We see it differently. This is the moment to help shape what AI becomes, before it gets decided for us.</p>
      </section>

      <section>
        <h2>Not another tool to keep us in our place</h2>
        <p>Every big shift in technology starts the same way. A few large companies figure it out first, and then use it to decide who gets made, who gets heard and who gets paid.</p>
        <p>AI doesn&apos;t have to go that way. For the first time, the same tools are in everyone&apos;s hands at once. A single person can build a website, write a song, animate a character and run a community. That&apos;s the most level playing field we&apos;ve ever had.</p>
        <p>So the real question isn&apos;t whether AI should exist. It&apos;s who gets to use it, and what for. We think it belongs to all of us. To figure out. To point at our own goals. To level up with.</p>
      </section>

      <section>
        <h2>Where things are going</h2>
        <p>You don&apos;t have to like the way this is happening. A lot of people don&apos;t. But it&apos;s happening anyway.</p>
        <p>Companies everywhere are learning to do more with fewer people. When the cuts come, the people who stay are the ones who already know how to work with these tools.</p>
        <p className="ask">If that happened where you work tomorrow, where would you land?</p>
        <p>Blockbuster didn&apos;t lose because it was bad at renting movies. It lost because it decided not to go where things were going. Nobody has to make that choice alone.</p>
      </section>

      <section>
        <h2>What we do about it</h2>
        <p>GeekFon Society is a home for AI artists, and human artists too. It&apos;s also a place to learn.</p>
        <ul>
          <li><b>Learn new skills</b>Music, video, design, writing, building on the web. We show how the work actually gets made.</li>
          <li><b>Stay current</b>The tools change every week. We test them, use them, and tell you what works.</li>
          <li><b>Stay hireable</b>Every skill you build here is one the job market is starting to ask for.</li>
          <li><b>Build in public</b>When we figure something out, we show you. When something breaks, you see that too.</li>
        </ul>
        <p>We don&apos;t tell people what to do. We show them.</p>
      </section>

      {/* How it works (Sean, 2026-12-10): back now that Apply to join is open. */}
      <section>
        <h2>How it works</h2>
        <p>GeekFon Society is membership by application. Tell us who you are and what you make, and a real person reads it.</p>
        <ul>
          <li><b>{noBuy ? "Membership" : "$11 a month"}</b>A seat in GeekFon Society, the artist-first home for AI music. Every artist and album plays in full while you are a member, and you can run your own paid fan community.</li>
          <li><b>The Society</b>Every member is listed, with their own page and their music.</li>
          <li><b>The Underground</b>Members vote, and the top 100 songs play on the Underground station.</li>
          <li><b>The main stations</b>Hand-picked for GeekFon Radio from the Society and the Underground.</li>
        </ul>
      </section>

      <section>
        <h2>The path</h2>
        <p>Nobody has walked this road before, because the road didn&apos;t exist until now. We&apos;ve spent years learning it, and we&apos;re still learning every day. It would be a disservice to keep that to ourselves. So we&apos;re leading the way and leaving the path open behind us.</p>
        <p>You don&apos;t have to love AI. You just have to decide where you want to stand when things settle.</p>
        <p>If you want to stand with people who are leveling up without losing who they are, join us.</p>
        <div className="cta">
          <Link className="pill" href="/society">Join the Society</Link>
          <Link className="pill gh" href="/pulse">Read the Pulse</Link>
          <Link className="pill gh" href="/roster">Meet the artists</Link>
        </div>
      </section>
    </div>
  );
}
