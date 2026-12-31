// GeekFon Society invite points (Sean, 2026-12-31): "the only way for them to get
// points is to recruit more people and invite people into the community."
// Every member has a personal link, geekfon.ai/join?ref=CODE (app/join/page.tsx
// keeps the code for 90 days). When someone who came through that link joins and
// pays their first $11, the inviter gets INVITE_BONUS_POINTS (150, one song).
//
// Reuses the Pro program's referrals table:
//   - a code row:   referrer_id + ref_code (commission_rate 0 for plain members)
//   - award rows:   referrer_id + referred_id + points_awarded, no ref_code.
//     referrals_unique (referred_id) means one award per new member, ever.
// The lesars_ledger row (reference_id invite:<new member id>) is checked first,
// so a Stripe retry never pays twice.
import { randomBytes } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { INVITE_BONUS_POINTS } from "@/lib/societyPlans";

type Result = { ok: true; note?: string } | { ok: false; error: string };

const newCode = () => randomBytes(6).toString("base64").replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase().padEnd(8, "X");

// The member's own invite code, made on first ask.
export async function inviteCodeFor(sb: SupabaseClient, userId: string): Promise<string | null> {
  const { data: rows } = await sb.from("referrals").select("ref_code").eq("referrer_id", userId).not("ref_code", "is", null).limit(1);
  if (rows?.[0]?.ref_code) return rows[0].ref_code as string;
  for (let i = 0; i < 3; i++) {
    const code = newCode();
    const { data: taken } = await sb.from("referrals").select("id").eq("ref_code", code).limit(1);
    if (taken?.length) continue;
    const { error } = await sb.from("referrals").insert({ referrer_id: userId, ref_code: code, commission_rate: 0, total_earned_cents: 0, pending_earned_cents: 0 });
    if (!error) return code;
    console.error("[invite] code insert failed", error.message);
  }
  return null;
}

// Called by the Stripe webhook once a Society membership is paid.
export async function payInviteBonus(sb: SupabaseClient, newUserId: string, refFromCheckout: string | undefined): Promise<Result> {
  const { data: member } = await sb.from("gfs_members").select("referred_by_ref_code").eq("user_id", newUserId).maybeSingle();
  const code = (member?.referred_by_ref_code || refFromCheckout || "").trim().toUpperCase();
  if (!code) return { ok: true, note: "no invite code" };

  const { data: holder } = await sb.from("referrals").select("referrer_id").eq("ref_code", code).limit(1).maybeSingle();
  if (!holder?.referrer_id) return { ok: true, note: "unknown invite code" };
  const referrerId = holder.referrer_id as string;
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

  await sb.from("referrals").upsert(
    { referrer_id: referrerId, referred_id: newUserId, points_awarded: INVITE_BONUS_POINTS, converted_at: new Date().toISOString() },
    { onConflict: "referred_id", ignoreDuplicates: true },
  );
  return { ok: true, note: `paid ${INVITE_BONUS_POINTS} to inviter` };
}
