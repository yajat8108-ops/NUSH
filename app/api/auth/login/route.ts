import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireSyncAuth } from '@/lib/server/githubStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const COOKIE_NAME = 'nush_sync_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

/**
 * GET /api/auth/login — check whether the current browser session is authenticated.
 */
export async function GET(req: NextRequest) {
  const err = requireSyncAuth(req);
  if (err) {
    return NextResponse.json({ authenticated: false }, { status: err.status });
  }
  return NextResponse.json({ authenticated: true });
}

/**
 * POST /api/auth/login — validate passphrase against `SYNC_SECRET` and set HttpOnly session cookie.
 */
export async function POST(req: NextRequest) {
  const expected = process.env.SYNC_SECRET;
  if (!expected) {
    return NextResponse.json(
      { error: 'SYNC_SECRET is not configured on the server' },
      { status: 503 }
    );
  }

  let body: { secret?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const provided = typeof body.secret === 'string' ? body.secret.trim() : '';
  if (!provided) {
    return NextResponse.json({ error: 'Passphrase required' }, { status: 400 });
  }

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: 'Invalid passphrase' }, { status: 401 });
  }

  const res = NextResponse.json({ authenticated: true });
  res.cookies.set({
    name: COOKIE_NAME,
    value: expected,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
  return res;
}

/**
 * DELETE /api/auth/login — clear the session cookie.
 */
export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
