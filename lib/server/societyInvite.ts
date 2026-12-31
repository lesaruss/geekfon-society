// GeekFon Society invite points (Sean, 2026-12-31): "the only way for them to get
// points is to recruit more people and invite people into the community."
// Every member has a personal link, geekfon.ai/join?ref=CODE (app/join/page.tsx
// keeps the code for 90 days). When someone who came through that link joins and
// pays their first $11, the inviter gets INVITE_BONUS_POINTS (150, one song).
//
// Codes live in gfs_invite_codes (one per member). A Pro or Promoter code in
// referrals.ref_code also counts. Awards are rows in referrals (referrer_id,
// referred_id, points_awarded); referrals_unique (referred_id) means one award
// per new member, ever.
// The lesars_ledger row (reference_id invite:<new member id>) is checked first,
// so a Stripe retry never pays twice.
import { randomBytes } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { INVITE_BONUS_POINTS } from "@/lib/societyPlans";

type Result = { ok: true; note?: string } | { ok: false; error: string };

const newCode = () => randomBytes(6).toString("base64").replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase().padEnd(8, "X");

// The member's own invite code, made on first ask.
export async function inviteCodeFor(sb: SupabaseClient, userId: string): Promise<string | null> {
  const { data: mine } = await sb.from("gfs_invite_codes").select("code").eq("user_id", userId).maybeSingle();
  if (mine?.code) return mine.code as string;
  for (let i = 0; i < 4; i++) {
    const code = newCode();
    const { error } = await sb.from("gfs_invite_codes").insert({ user_id: userId, code });
    if (!error) return code;
    const { data: again } = await sb.from("gfs_invite_codes").select("code").eq("user_id", userId).maybeSingle();
    if (again?.code) return again.code as string; // made by a parallel request
  }
  return null;
}

// Who owns an invite code: a member's own code, or a Pro/Promoter code.
export async function inviterFor(sb: SupabaseClient, code: string): Promise<string | null> {
  const { data: m } = await sb.from("gfs_invite_codes").select("user_id").eq("code", code).maybeSingle();
  if (m?.user_id) return m.user_id as string;
  const { data: r } = await sb.from("referrals").select("referrer_id").eq("ref_code", code).limit(1).maybeSingle();
  return (r?.referrer_id as string) || null;
}

// Called by the Stripe webhook once a Society membership is paid.
export async function payInviteBonus(sb: SupabaseClient, newUserId: string, refFromCheckout: string | undefined): Promise<Result> {
  const { data: member } = await sb.from("gfs_members").select("referred_by_ref_code").eq("user_id", newUserId).maybeSingle();
  const code = (member?.referred_by_ref_code || refFromCheckout || "").trim().toUpperCase();
  if (!code) return { ok: true, note: "no invite code" };

  const referrerId = await inviterFor(sb, code);
  if (!referrerId) return { ok: true, note: "unknown invite code" };
  if (referrerId === newUserId) return { ok: true, note: "self invite" };

  // First touch wins: record who brought this member in, if nothing is recorded yet.
  if (!member?.referred_by_ref_code) {
    await sb.from("gfs_members").update({ referred_by_ref_code: code }).eq("user_id", newUserId).is("referred_by_ref_code", null);
  }

  const reference = `invite:${newUserId}`;
  const { data: paid } = await sb.from("lesars_ledger").select("id").eq("reference_id", reference).limit(1);
  if (paid?.length) return { ok: true, note: "already paid" };

  const { data: pts } = await sb.from("member_points").select("available_points, total_points").eq("user_id", referrerId).maybeSingle();
  const available = (pts?.available_points || 0) + INVITE_BONUS_POINTS;
  const total = (pts?.total_points || 0) + INVITE_BONUS_POINTS;
  const { error: ptsErr } = pts
    ? await sb.from("member_points").update({ available_points: available, total_points: total }).eq("user_id", referrerId)
    : await sb.from("member_points").insert({ user_id: referrerId, available_points: available, total_points: total, spent_points: 0, locked_points: 0 });
  if (ptsErr) return { ok: false, error: `invite points write failed: ${ptsErr.message}` };

  const { error: ledErr } = await sb.from("lesars_ledger").insert({
    user_id: referrerId, brand_slug: "geekfon", event_type: "bonus", amount: INVITE_BONUS_POINTS,
    balance_after: available, description: "Invite bonus: a friend joined GeekFon Society", reference_id: reference,
  });
  if (ledErr) console.error("[invite] ledger insert failed after points credit", reference, ledErr.message);

  // ref_code is NOT NULL on referrals; commission_rate 0 so the Pro commission
  // logic (lib/ledger.ts) never pays cash on a plain member invite.
  const { error: awardErr } = await sb.from("referrals").upsert(
    { referrer_id: referrerId, referred_id: newUserId, ref_code: code, commission_rate: 0, points_awarded: INVITE_BONUS_POINTS, converted_at: new Date().toISOString() },
    { onConflict: "referred_id", ignoreDuplicates: true },
  );
  if (awardErr) console.error("[invite] award row failed", reference, awardErr.message);
  return { ok: true, note: `paid ${INVITE_BONUS_POINTS} to inviter` };
}
