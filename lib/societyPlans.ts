// GeekFon Society membership plans (Sean, GeekFon marketing room 2026-12-05;
// canon-geekfon-album-model society_model_2026_12_02 and _12_07).
//   Society membership: $11 a month, a seat in the Society (sold as joining, never as
//   access to songs: Decision 4, PR #27); every song plays in full while subscribed.
//   Founding membership: $111 once, a permanent tier, sold only through
//   Jan 31 2027 11:59 PM Eastern, then closed to new sales.
// Shared by the pay page, /api/checkout and the Stripe webhook so the price,
// the plan names and the Founding cutoff live in one place.

export type SocietyPlan = "society-monthly" | "society-founding";

export const SOCIETY_PLANS: Record<SocietyPlan, {
  tier: "society" | "founding";
  cents: number;
  lookupKey: string; // Stripe price lookup_key, same in test and live (scripts/setup-stripe.js)
  name: string;
}> = {
  "society-monthly": { tier: "society", cents: 1100, lookupKey: "gfs_society_monthly_v1", name: "GeekFon Society Membership" },
  "society-founding": { tier: "founding", cents: 11100, lookupKey: "gfs_society_founding_v1", name: "GeekFon Society Founding Membership" },
};

export const isSocietyPlan = (p: unknown): p is SocietyPlan => p === "society-monthly" || p === "society-founding";

// Jan 31 2027 11:59:59 PM Eastern (EST, UTC-5) = Feb 1 2027 04:59:59 UTC.
export const FOUNDING_CLOSES_AT = new Date("2027-02-01T05:00:00Z");
export const FOUNDING_CLOSES_LABEL = "January 31, 2027";
// Sean, 2026-12-31: "$11 a month, that's the membership. No 111 founding." Founding is
// not sold. The plan stays defined so any Founding row already written still reads.
export const FOUNDING_FOR_SALE = false;
export const foundingOpen = (now: Date = new Date()) => FOUNDING_FOR_SALE && now.getTime() < FOUNDING_CLOSES_AT.getTime();

// Invite points (Sean, 2026-12-31): 150 points, one song, to the member whose
// invite link brought in someone who joins and pays their first $11.
export const INVITE_BONUS_POINTS = 150;

// Renewal terms shown under the Join button and beside Stripe's pay button
// (Fla. Stat. 501.165, ROSCA). Wording pending Sean's sign-off.
export const SOCIETY_RENEWAL_TERMS =
  "You'll be charged $11 today and $11 every month on the same date until you cancel. Cancel any time at geekfon.ai/you (Manage membership); you won't be charged again and you keep access to the end of the month you paid for. No refunds for part of a month.";
