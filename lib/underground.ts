// The Underground Top 100: the rules in one place (Sean, 2026-12-14, playbook_records f62eb6ed;
// Session 1 draft rules, docs/concepts/society-discovery-engine-v1-2026-12-14.md section 4).
// Shared by the API routes, the page and tests/underground.test.mjs. The chart itself is built
// nightly in SQL (gfs_underground_rebuild, supabase/migrations/20261214_gfs_underground.sql).

export const UG = {
  dailyVotes: 10,          // votes a member gets each Eastern day
  listenSeconds: 30,       // a vote counts only after this much listening that day
  trustDays: 7,            // a new member's votes weigh 0 until this many days in
  doorDays: 7,             // a new song's first days, in New Arrivals in random order
  maxActive: 3,            // songs in review or live per member at once
  submitEveryDays: 7,      // one new submission per member per week
  chartSize: 100,
  chartWeeks: 12,          // then the song retires as an Underground Alum
  minSeconds: 60,          // songs run 1 to 8 minutes
  maxSeconds: 480,
} as const;

export type MadeWith = "ai" | "human" | "both";
export const MADE_WITH_LABEL: Record<MadeWith, string> = { ai: "AI", human: "Human", both: "AI and Human" };
export const isMadeWith = (v: unknown): v is MadeWith => v === "ai" || v === "human" || v === "both";

// Society members may take part: $11 a month (society) or Founding ($111). Staff too.
export const MEMBER_TIERS = new Set(["society", "founding"]);

/** The Eastern calendar date (YYYY-MM-DD) for an instant. Votes and listens reset at midnight Eastern. */
export function easternDay(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Trust weight for a vote: 0 until the member has been in for trustDays, then 1. Never shown to members. */
export function voteWeight(memberSince: Date | null, now: Date = new Date()): number {
  if (!memberSince) return 0;
  return now.getTime() - memberSince.getTime() >= UG.trustDays * 86400000 ? 1 : 0;
}

/** Seconds of listening to credit: what the player reports, but never more than wall time since the first ping today. */
export function creditSeconds(reported: number, startedAt: Date, now: Date = new Date()): number {
  const wall = Math.max(0, Math.floor((now.getTime() - startedAt.getTime()) / 1000));
  const r = Number.isFinite(reported) ? Math.max(0, Math.floor(reported)) : 0;
  return Math.min(r, wall);
}

export type VoteCheck =
  | { ok: true }
  | { ok: false; code: "not-member" | "own-song" | "not-live" | "need-listen" | "already-voted" | "out-of-votes"; message: string };

/** Every rule a vote must pass, given the facts the API has looked up. */
export function checkVote(f: {
  isMember: boolean; isOwnSong: boolean; songLive: boolean; listenedSeconds: number;
  alreadyVotedToday: boolean; votesUsedToday: number;
}): VoteCheck {
  if (!f.isMember) return { ok: false, code: "not-member", message: "Voting is for GeekFon Society members." };
  if (!f.songLive) return { ok: false, code: "not-live", message: "This song is not in the Underground right now." };
  if (f.isOwnSong) return { ok: false, code: "own-song", message: "You can't vote for your own song." };
  if (f.alreadyVotedToday) return { ok: false, code: "already-voted", message: "You already voted for this song today. Come back tomorrow." };
  if (f.votesUsedToday >= UG.dailyVotes) return { ok: false, code: "out-of-votes", message: `You've used all ${UG.dailyVotes} votes today. They reset at midnight Eastern.` };
  if (f.listenedSeconds < UG.listenSeconds) return { ok: false, code: "need-listen", message: `Listen for ${UG.listenSeconds} seconds first. A vote counts only if you listened.` };
  return { ok: true };
}

export type SubmitCheck = { ok: true } | { ok: false; message: string };

/** Rules for a new submission (the person-run rules check comes after). */
export function checkSubmit(f: {
  isMember: boolean; isRosterArtist: boolean; activeCount: number; lastSubmittedAt: Date | null;
  ownsRights: boolean; madeWith: unknown; durationSec: number | null; now?: Date;
}): SubmitCheck {
  const now = f.now ?? new Date();
  if (!f.isMember) return { ok: false, message: "The Underground is for GeekFon Society members." };
  if (f.isRosterArtist) return { ok: false, message: "GeekFon roster artists are not in the Underground." };
  if (!f.ownsRights) return { ok: false, message: "Confirm you own this song or have permission from everyone who does." };
  if (!isMadeWith(f.madeWith)) return { ok: false, message: "Tell us how it was made: AI, Human, or both." };
  if (f.durationSec != null && (f.durationSec < UG.minSeconds || f.durationSec > UG.maxSeconds)) return { ok: false, message: "Songs run 1 to 8 minutes." };
  if (f.activeCount >= UG.maxActive) return { ok: false, message: `You can have ${UG.maxActive} songs in the Underground at once.` };
  if (f.lastSubmittedAt && now.getTime() - f.lastSubmittedAt.getTime() < UG.submitEveryDays * 86400000) {
    const next = new Date(f.lastSubmittedAt.getTime() + UG.submitEveryDays * 86400000);
    return { ok: false, message: `One new song a week. Your next one can go in on ${next.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/New_York" })}.` };
  }
  return { ok: true };
}

/** Movement against yesterday's chart, for the arrow beside each rank. */
export function movement(rank: number, prevRank: number | null): { kind: "new" | "up" | "down" | "same"; by: number } {
  if (prevRank == null) return { kind: "new", by: 0 };
  if (prevRank > rank) return { kind: "up", by: prevRank - rank };
  if (prevRank < rank) return { kind: "down", by: rank - prevRank };
  return { kind: "same", by: 0 };
}

/** Fisher-Yates with a seeded generator, so New Arrivals shuffle fresh per visitor but stay put while they read. */
export function shuffled<T>(list: T[], seed: number): T[] {
  const a = [...list];
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
