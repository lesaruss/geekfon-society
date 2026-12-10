"use client";
// Article page right column (Sean, 2026-12-08): "keep the right-hand side for advertisements... the latest album
// that's coming up can have a slot to promote it. We can promote the chat... what's playing." House promo slots
// that sit above the Billboard on article pages: the next album out (this artist's first, else the soonest on
// GeekFon), the artist's chat, and GeekFon Radio live. Each slot is a plain card so slots can be swapped later.
import { useEffect, useState } from "react";
import type { OutSoon } from "@/app/api/radio/out-soon/route";

const fmt = (d: string) => {
  const t = Date.parse(d + "T12:00:00");
  return Number.isFinite(t) ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(t) : d;
};

export default function ArticlePromos({ slug, name }: { slug: string; name: string }) {
  const [next, setNext] = useState<OutSoon | null>(null);
  useEffect(() => {
    let on = true;
    fetch("/api/radio/out-soon").then(r => (r.ok ? r.json() : null)).then((d: { releases?: OutSoon[] } | null) => {
      const list = d?.releases ?? [];
      const mine = list.find(r => r.artists.some(a => a.slug === slug));
      if (on) setNext(mine ?? list[0] ?? null);
    }).catch(() => {});
    return () => { on = false; };
  }, [slug]);

  const nextHref = next ? `/${next.album?.artistSlug || next.artists[0]?.slug || ""}` : "";
  return (
    <section className="art-promos" aria-label="From GeekFon">
      {next ? (
        <a className="art-promo" href={nextHref}>
          {next.cover ? <img src={next.cover} alt="" loading="lazy" /> : null}
          <span>
            <em>Out {fmt(next.date)}</em>
            <strong>{next.title}</strong>
            <small>{next.artists.map(a => a.name).join(", ")}</small>
          </span>
        </a>
      ) : null}
      <a className="art-promo plain" href={`/${slug}?tab=chat`}>
        <span className="art-promo-ic" aria-hidden="true">💬</span>
        <span>
          <em>Chat</em>
          <strong>Talk with {name}&apos;s crew</strong>
          <small>The chat is open on their page</small>
        </span>
      </a>
      <a className="art-promo plain" href="/radio">
        <span className="art-promo-ic live" aria-hidden="true">●</span>
        <span>
          <em>Live now</em>
          <strong>GeekFon Radio</strong>
          <small>Hear what&apos;s playing, free</small>
        </span>
      </a>
    </section>
  );
}
