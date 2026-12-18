// New Finds decision emails (2026-12-18). Sends through the gfs-new-finds-email edge function,
// which holds the Resend key (from lesaruss_secrets) and the wording. Copied from
// sendSocietyEmail in lib/server/societyPay.ts (branch claude/society-payments).
// Returns the Resend id, or null if it did not send.
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://fwbhwfxpncrsfhttimna.supabase.co";
const SB_SVC = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export async function sendNewFindsEmail(
  kind: "picked" | "declined",
  to: string, name: string, vars: { artist: string; titles?: string[]; onAir?: boolean },
): Promise<string | null> {
  if (!SB_SVC) return null;
  try {
    const r = await fetch(`${SB_URL}/functions/v1/gfs-new-finds-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SB_SVC}` },
      body: JSON.stringify({ kind, to, name, ...vars }),
    });
    const d = await r.json().catch(() => ({}));
    return r.ok && d.email_id ? String(d.email_id) : null;
  } catch {
    return null;
  }
}
