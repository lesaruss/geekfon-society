import { NextRequest, NextResponse } from 'next/server';
import { formGuardForward, upstreamError } from '@/lib/formGuard';

// Resend after registering: gfs-auth-email treats a register-mode post with only an email, for an account that exists, as a resend.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = body?.email;

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fwbhwfxpncrsfhttimna.supabase.co';
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const guard = await formGuardForward(req, body);

    const response = await fetch(`${supabaseUrl}/functions/v1/gfs-auth-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceRoleKey}`,
        ...guard.headers,
      },
      body: JSON.stringify({ mode: 'register', email, ...guard.fields }),
    });

    if (!response.ok) {
      const e = await upstreamError(response, 'Failed to resend code');
      return NextResponse.json({ error: e.error, code: e.code }, { status: e.status >= 500 ? 500 : e.status });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Resend code error:', error);
    return NextResponse.json(
      { error: 'Failed to resend code' },
      { status: 500 }
    );
  }
}
