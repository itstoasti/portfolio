import { NextResponse } from 'next/server';
import {
  authorized,
  cookieName,
  lifetime,
  sessionToken,
} from '@/src/lib/admin-session';

export function POST(request: Request) {
  const action = request.headers.get('x-admin-session');
  const lock = action === 'lock';
  if (
    !lock &&
    (!['remember', 'login'].includes(action || '') ||
      !request.headers.has('x-admin-password') ||
      !authorized(request))
  ) {
    return NextResponse.json(
      { error: 'Check your admin password.' },
      { status: 401 },
    );
  }
  const response = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  const maxAge = action === 'remember' ? lifetime : 12 * 3600;
  response.cookies.set(
    cookieName,
    lock ? '' : sessionToken(Date.now() + maxAge * 1000),
    {
      secure: true,
      httpOnly: true,
      sameSite: 'strict',
      path: '/',
      maxAge: lock ? 0 : action === 'remember' ? lifetime : undefined,
    },
  );
  return response;
}
