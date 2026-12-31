// gfs-society-email: GeekFon Society membership emails (workstream 2, 2026-12-12).
// Copied from gfs-auth-email: same sender (hello@geekfon.ai through Resend), same
// look. The Resend key is read from lesaruss_secrets here, so it never sits in
// Vercel or a transcript. Callers (service role key only): the review queue
// (pay link) and the Stripe webhook (confirmations).
//   kind "pay-link"          you're approved, start your membership
//   kind "welcome-monthly"   payment confirmed, renewal terms and how to cancel
//   kind "welcome-founding"  payment confirmed, one payment, never renews
//   kind "cancelled"         cancellation confirmed, no further charges, access end date
// Renewal wording follows Fla. Stat. 501.165 and ROSCA (canon-legal-primer,
// payments): price, interval, that it renews until cancelled, and how to cancel.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FROM = "GeekFon Society <hello@geekfon.ai>";
const LOGO = "https://geekfon.ai/geekfon-logo.png";
const YOU = "https://geekfon.ai/you";

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function getSecret(key: string): Promise<string> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/lesaruss_secrets?key=eq.${key}&select=value`, { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
  const d = await r.json();
  return d[0]?.value;
}

const p = (t: string) => `<p style="font-size:15px;line-height:1.6;color:rgba(255,255,255,0.75);margin:0 0 16px;">${t}</p>`;
const button = (href: string, label: string) => `<tr><td align="center" style="padding:6px 36px 8px;">
        <a href="${href}" style="display:inline-block;background:#ECE22D;color:#0B0B0C;text-decoration:none;font-size:15px;font-weight:800;padding:14px 30px;border-radius:100px;">${label}</a>
      </td></tr>`;

function frame(heading: string, body: string, after: string, foot: string): string {
  return `<!doctype html><html><body style="margin:0;background:#070712;font-family:Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#070712;padding:40px 16px;"><tr><td align="center">
    <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#0c0c1a;border:1px solid rgba(255,255,255,0.08);border-radius:16px;overflow:hidden;">
      <tr><td align="center" style="padding:36px 36px 4px;">
        <img src="${LOGO}" alt="GeekFon Society" width="64" height="64" style="display:block;border:0;outline:none;border-radius:14px;" />
      </td></tr>
      <tr><td align="center" style="padding:12px 36px 0;">
        <div style="font-size:18px;font-weight:900;letter-spacing:-0.01em;text-transform:uppercase;color:#ffffff;">GEEK<span style="color:#E91E8C;">FON</span> <span style="font-size:11px;font-weight:700;letter-spacing:0.18em;color:rgba(255,255,255,0.5);">SOCIETY</span></div>
      </td></tr>
      <tr><td style="padding:24px 36px 0;">
        <h1 style="font-size:22px;color:#ffffff;margin:0 0 18px;">${heading}</h1>
        ${body}
      </td></tr>
      ${after}
      <tr><td style="padding:22px 36px 36px;">${foot}</td></tr>
    </table>
    <p style="font-size:11px;color:rgba(255,255,255,0.3);margin:20px 0 0;"><strong>GeekFon Society</strong>, a LESARUSS brand</p>
  </td></tr></table></body></html>`;
}
const small = (t: string) => `<p style="font-size:12px;line-height:1.6;color:rgba(255,255,255,0.45);margin:0 0 10px;">${t}</p>`;

type Built = { subject: string; html: string };

function build(kind: string, b: Record<string, unknown>): Built | string {
  const first = esc(String(b.name || "there").trim().split(/\s+/)[0] || "there");
  if (kind === "pay-link") {
    const payUrl = String(b.payUrl || "");
    if (!/^https:\/\/[^\s"<>]+\/start\/[A-Za-z0-9_-]+$/.test(payUrl)) return "payUrl must be an https /start/<token> link";
    return {
      subject: "You're in: start your GeekFon Society membership",
      html: frame("You're in.",
        p(`Hi ${first},`) +
        p("Good news: your application to GeekFon Society was approved.") +
        p("Start your membership with the button below. It's $11 a month, renews every month until you cancel, and you can cancel any time.") +
        (b.foundingOpen !== false ? p("Or become a Founding Member for $111 once and stay in for good. The Founding offer closes January 31, 2027.") : ""),
        button(payUrl, "Start my membership"),
        small("This link is just for you. If the button doesn't work, copy this address into your browser:") +
        `<p style="font-size:12px;line-height:1.6;color:rgba(255,255,255,0.55);margin:0;word-break:break-all;">${payUrl}</p>`),
    };
  }
  if (kind === "welcome-monthly") {
    const next = esc(String(b.nextChargeDate || ""));
    if (!next) return "nextChargeDate required";
    return {
      subject: "Welcome to GeekFon Society: your membership details",
      html: frame(`Welcome to the Society, ${first}.`,
        p("Your membership is active. Sign in with this email address to take your seat in the Society. Every artist and album plays in full while you are a member.") +
        p("<strong>Your plan:</strong> GeekFon Society Membership, $11 a month.") +
        p(`<strong>Renewal:</strong> your membership renews automatically every month and we charge $11 to the card you used. Your next charge is on ${next}. It keeps renewing until you cancel.`) +
        p("<strong>To cancel:</strong> sign in at geekfon.ai/you, choose Manage membership, then Cancel. Cancel before your next charge date and you won't be charged again. You keep your membership until the end of the month you paid for. We don't refund part of a month. Albums you buy stay yours.") +
        p("Questions? Just reply to this email."),
        button(YOU, "Go to my membership"),
        small("You're getting this because you joined GeekFon Society. Keep it for your records.")),
    };
  }
  if (kind === "welcome-founding") {
    return {
      subject: "Welcome, Founding Member",
      html: frame(`Welcome to the Society, ${first}.`,
        p("You're a Founding Member of GeekFon Society. Sign in with this email address to take your seat. Every artist and album plays in full, for good.") +
        p("<strong>Your plan:</strong> Founding Membership, one payment of $111.") +
        p("<strong>Renewal:</strong> none. This was a one-time payment. It never renews and we will never charge you for this membership again.") +
        p("Questions? Just reply to this email."),
        button(YOU, "Go to my membership"),
        small("You're getting this because you joined GeekFon Society. Keep it for your records.")),
    };
  }
  if (kind === "cancelled") {
    const until = esc(String(b.accessUntil || ""));
    return {
      subject: "Your GeekFon Society membership is cancelled",
      html: frame(`Your membership is cancelled, ${first}.`,
        p("We've cancelled your GeekFon Society membership. You won't be charged again.") +
        p(until ? `You keep your membership until ${until}. After that, GeekFon Radio stays free and any albums you bought stay yours.` : "Your membership has ended. GeekFon Radio stays free and any albums you bought stay yours.") +
        p("Changed your mind? You can rejoin from geekfon.ai/you."),
        button(YOU, "Go to my account"),
        small("If you didn't cancel, reply to this email and we'll sort it out.")),
    };
  }
  return "unknown kind";
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!bearer) return json({ error: "unauthorized" }, 401);
  if (bearer !== SVC) {
    // The caller's service key may be in another format than this function's
    // (legacy JWT vs sb_secret_): it passes if the auth admin API accepts it.
    const probe = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=1`, { headers: { apikey: bearer, Authorization: `Bearer ${bearer}` } }).catch(() => null);
    if (!probe || probe.status !== 200) return json({ error: "unauthorized" }, 401);
  }
  try {
    const b = await req.json();
    const to = String(b.to || "").toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return json({ error: "valid to required" }, 400);
    const built = build(String(b.kind || "pay-link"), b);
    if (typeof built === "string") return json({ error: built }, 400);
    const RESEND = await getSecret("RESEND_API_KEY");
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to, subject: (b.test ? "[TEST] " : "") + built.subject, html: built.html }),
    });
    const d = await r.json();
    if (!d.id) return json({ error: "resend failed", detail: d?.message || r.status }, 502);
    return json({ ok: true, email_id: d.id });
  } catch (e) {
    return json({ error: String((e as Error).message) }, 500);
  }
});
