import { NextRequest, NextResponse } from 'next/server';
import { formGuardForward, upstreamError } from '@/lib/formGuard';

// Sign-in: gfs-auth-email sends a code only to an account that already exists (canon-form-guard-standard, 2026-12-28).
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
      body: JSON.stringify({ mode: 'login', email, ...guard.fields }),
    });

    if (!response.ok) {
      const e = await upstreamError(response, 'Failed to send code');
      return NextResponse.json({ error: e.error, code: e.code }, { status: e.status >= 500 ? 500 : e.status });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Send code error:', error);
    return NextResponse.json(
      { error: 'Failed to send code' },
      { status: 500 }
    );
  }
}
