import { createHmac, timingSafeEqual } from 'node:crypto';

export const cookieName = '__Host-portfolio-admin';
export const lifetime = 30 * 86400;

export function sessionToken(expires: number) {
  const signature = createHmac('sha256', process.env.ADMIN_PASSWORD!)
    .update('portfolio-admin-v1:' + expires)
    .digest('base64url');
  return expires + '.' + signature;
}

export function authorized(request: Request) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const password = request.headers.get('x-admin-password');
  if (password !== null) return password === process.env.ADMIN_PASSWORD;
  if (request.headers.get('x-admin-session') !== 'check') return false;
  const token = request.headers
    .get('cookie')
    ?.split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
  if (!token) return false;
  const expires = Number(token.split('.')[0]);
  if (!Number.isSafeInteger(expires) || expires <= Date.now()) return false;
  const expected = Buffer.from(sessionToken(expires));
  const received = Buffer.from(token);
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}
