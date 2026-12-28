// Form Guard, server side (canon-form-guard-standard, Sean 2026-12-28; register at https://hq.lesaruss.ai/new/formguard).
// Every sign-in route runs this before it calls gfs-auth-email:
//   1. Vercel BotID (invisible human check; instrumentation-client.ts protects the routes). A pass lets this server vouch for the
//      visitor with header x-form-guard = FORM_GUARD_SERVER_KEY. A "bot" verdict withholds the vouch; gfs-auth-email refuses an
//      unvouched submit once the register turns human_check_enforced on, so a false positive never blocks anyone before then.
//   2. The page's honeypot (fg_hp), render time (fg_ts), page and utm, plus the visitor's IP (fg_ip), are forwarded so the edge
//      function can run the honeypot, speed and rate checks itself.
import { checkBotId } from 'botid/server';
import type { NextRequest } from 'next/server';

export async function formGuardForward(req: NextRequest, body: Record<string, unknown>) {
  let human = false;
  try {
    const v = await checkBotId();
    human = !v.isBot;
  } catch {
    human = false;
  }
  const key = process.env.FORM_GUARD_SERVER_KEY;
  const headers: Record<string, string> = human && key ? { 'x-form-guard': key } : {};
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  const pick = (k: string) => (typeof body[k] === 'string' ? (body[k] as string).slice(0, 200) : undefined);
  const fields: Record<string, unknown> = {
    fg_hp: typeof body.fg_hp === 'string' ? body.fg_hp : '',
    fg_ts: typeof body.fg_ts === 'number' ? body.fg_ts : undefined,
    fg_ip: ip || undefined,
    page: pick('page'),
    utm: body.utm && typeof body.utm === 'object' ? body.utm : undefined,
  };
  return { headers, fields };
}

// Pass the edge function's answer through, so "No GeekFon account uses that email yet" reaches the page instead of a generic error.
export async function upstreamError(res: Response, fallback: string) {
  const data = await res.json().catch(() => ({} as Record<string, unknown>));
  return { error: typeof data.error === 'string' ? data.error : fallback, code: typeof data.code === 'string' ? data.code : undefined, status: res.status };
}
