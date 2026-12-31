"use client";
// House promos for empty Billboard slots (Sean, 2026-12-10: "fix the empty Billboard box"). When no ad is
// booked, the slot shows a GeekFon promo instead of a gray "Skyscraper 300 x 600" box.
// tall: the 300x600 skyscraper slot (The Pulse). primary / feature: the 300x250 slots (Apply to join, Artists; Sean 2026-12-10).
import { useAppHidesPurchases } from "@/lib/appMode";

type Kind = "tall" | "primary" | "feature";

const PROMOS: Record<Kind, { href: string; kicker: string; title: string; body: string; cta: string; bg: string; ink: string }> = {
  tall:    { href: "/pulse",  kicker: "The Pulse",      title: "Every artist story in one place", body: "Interviews, backstories and news from the whole GeekFon roster.", cta: "Read the Pulse", bg: "#ECE22D", ink: "#0B0B0C" },
  primary: { href: "/society", kicker: "GeekFon Society", title: "Join the Society",              body: "Every song first, your own custom avatar, points for inviting friends. $11 a month.", cta: "Join now",      bg: "#0B0B0C", ink: "#F5F5F6" },
  feature: { href: "/roster", kicker: "The roster",     title: "Meet the artists",               body: "Every artist, every genre, one universe.",                      cta: "See the roster", bg: "#E91E8C", ink: "#FFFFFF" },
};

export default function HousePromo({ kind }: { kind: Kind }) {
  const noBuy = useAppHidesPurchases(); // app 1.0: no prices (lib/appMode.ts)
  const p = noBuy && kind === "primary" ? { ...PROMOS.primary, body: "Every song first, your own custom avatar, points for inviting friends." } : PROMOS[kind];
  return (
    <a className={"bb-house" + (kind === "tall" ? " bb-tall" : "")} href={p.href} style={{ background: p.bg, color: p.ink }}>
      <span className="bb-house-k">{p.kicker}</span>
      <strong>{p.title}</strong>
      <span className="bb-house-b">{p.body}</span>
      <span className="bb-house-cta" style={{ background: p.ink, color: p.bg }}>{p.cta} →</span>
    </a>
  );
}
