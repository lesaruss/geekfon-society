// gfs-new-finds-email: New Finds decision emails (GFS Session 4, 2026-12-18).
// Copied from gfs-society-email: same sender (hello@geekfon.ai through Resend), same
// look, same auth (service role key only). The Resend key is read from
// lesaruss_secrets here, so it never sits in Vercel or a transcript. Caller: the staff
// queue at geekfon.ai/dashboard/new-finds, through app/api/admin/new-finds/[id].
//   kind "picked"    a person picked these songs; on the air now (or send the file)
//   kind "declined"  not a fit this time, kind and short, send again any time
// Body: { kind, to, name, artist, titles[], onAir }
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FROM = "GeekFon Radio <hello@geekfon.ai>";
const LOGO = "https://geekfon.ai/geekfon-logo.png";
const ON_AIR = "https://geekfon.ai/radio?station=new-finds";
const NEW_FINDS = "https://geekfon.ai/new-finds";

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

const list = (titles: string[]) => titles.length < 2 ? titles.join("") : `${titles.slice(0, -1).join(", ")} and ${titles[titles.length - 1]}`;

function build(kind: string, b: Record<string, unknown>): Built | string {
  const first = esc(String(b.name || "there").trim().split(/\s+/)[0] || "there");
  const artist = esc(String(b.artist || "").trim().slice(0, 120));
  if (!artist) return "artist required";
  const titles = (Array.isArray(b.titles) ? b.titles : []).filter((x): x is string => typeof x === "string" && !!x.trim()).slice(0, 3).map(x => `&ldquo;${esc(x.trim().slice(0, 200))}&rdquo;`);
  if (kind === "picked") {
    if (!titles.length) return "titles required";
    const onAir = b.onAir !== false;
    return {
      subject: `${String(b.artist).trim().slice(0, 80)} is a New Find on GeekFon Radio`,
      html: frame(`You're a New Find, ${first}.`,
        p(`A person at GeekFon listened to every song ${artist} sent us, and we picked ${list(titles)}.`) +
        (onAir
          ? p("It's playing now on New Finds, the GeekFon Radio channel for artists from outside our roster. Free for anyone to hear, no sign-in needed.") +
            p("Share the link with your fans. Every heart a listener taps is counted, and the most hearted songs rise.")
          : p("Your pick came to us as a link, so it can't play on the radio yet. Reply to this email with the audio file (MP3 or WAV) and we'll put it on the air.")),
        onAir ? button(ON_AIR, "Hear New Finds") : "",
        small(`Want a song off the air? Reply to this email or use the takedown form at <a href="${NEW_FINDS}" style="color:rgba(255,255,255,0.6);">geekfon.ai/new-finds</a>. It comes off within 2 business days.`)),
    };
  }
  if (kind === "declined") {
    return {
      subject: `Your New Finds songs: ${String(b.artist).trim().slice(0, 80)}`,
      html: frame(`Thank you for sending your music, ${first}.`,
        p(`A person at GeekFon listened to every song ${artist} sent to New Finds. This time they're not the right fit for the station.`) +
        p("That's about fit, not about you. Keep making, and send us new songs any time. Every submission gets a real listen."),
        button(NEW_FINDS, "Send new songs"),
        small("Questions? Just reply to this email.")),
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
    const built = build(String(b.kind || ""), b);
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
