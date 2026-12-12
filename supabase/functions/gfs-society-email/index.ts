// gfs-society-email: sends the "you're approved, start your membership" email to
// an approved GeekFon Society applicant (workstream 2, 2026-12-12). Copied from
// gfs-auth-email: same sender (hello@geekfon.ai through Resend), same look. The
// Resend key is read from lesaruss_secrets here, so it never sits in Vercel or a
// transcript. Callers: app/api/admin/society-applications/[id] with the service
// role key; anyone else gets 401.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FROM = "GeekFon Society <hello@geekfon.ai>";
const LOGO = "https://geekfon.ai/geekfon-logo.png";

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function getSecret(key: string): Promise<string> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/lesaruss_secrets?key=eq.${key}&select=value`, { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
  const d = await r.json();
  return d[0]?.value;
}

function emailHtml(first: string, payUrl: string, foundingOpen: boolean): string {
  const p = (t: string) => `<p style="font-size:15px;line-height:1.6;color:rgba(255,255,255,0.75);margin:0 0 16px;">${t}</p>`;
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
        <h1 style="font-size:22px;color:#ffffff;margin:0 0 18px;">You're in.</h1>
        ${p(`Hi ${esc(first)},`)}
        ${p("Good news: your application to GeekFon Society was approved.")}
        ${p("Start your membership with the button below. It's $11 a month, and you can cancel any time.")}
        ${foundingOpen ? p("Or become a Founding Member for $111 once and stay in for good. The Founding offer closes January 31, 2027.") : ""}
      </td></tr>
      <tr><td align="center" style="padding:6px 36px 8px;">
        <a href="${payUrl}" style="display:inline-block;background:#ECE22D;color:#0B0B0C;text-decoration:none;font-size:15px;font-weight:800;padding:14px 30px;border-radius:100px;">Start my membership</a>
      </td></tr>
      <tr><td style="padding:22px 36px 36px;">
        <p style="font-size:12px;line-height:1.6;color:rgba(255,255,255,0.4);margin:0 0 10px;">This link is just for you. If the button doesn't work, copy this address into your browser:</p>
        <p style="font-size:12px;line-height:1.6;color:rgba(255,255,255,0.55);margin:0;word-break:break-all;">${payUrl}</p>
      </td></tr>
    </table>
    <p style="font-size:11px;color:rgba(255,255,255,0.3);margin:20px 0 0;"><strong>GeekFon Society</strong>, a LESARUSS brand</p>
  </td></tr></table></body></html>`;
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
    const payUrl = String(b.payUrl || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return json({ error: "valid to required" }, 400);
    if (!/^https:\/\/[^\s"<>]+\/start\/[A-Za-z0-9_-]+$/.test(payUrl)) return json({ error: "payUrl must be an https /start/<token> link" }, 400);
    const first = String(b.name || "there").trim().split(/\s+/)[0] || "there";
    const subject = (b.test ? "[TEST] " : "") + "You're in: start your GeekFon Society membership";
    const RESEND = await getSecret("RESEND_API_KEY");
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to, subject, html: emailHtml(first, payUrl, b.foundingOpen !== false) }),
    });
    const d = await r.json();
    if (!d.id) return json({ error: "resend failed", detail: d?.message || r.status }, 502);
    return json({ ok: true, email_id: d.id });
  } catch (e) {
    return json({ error: String((e as Error).message) }, 500);
  }
});
