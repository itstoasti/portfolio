import { increment } from '@/src/lib/analytics-store';
import { catalog, contact } from '@/src/lib/catalog';
import {
  topics,
  messageLimit,
  emailLimit,
  supportEmail,
} from '@/src/lib/support';

// This is a per-instance backstop. Use the host's edge rate limit for a global cap.
const attempts = new Map<string, { count: number; expires: number }>();
function allowRequest(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const now = Date.now();
  for (const [key, value] of attempts)
    if (value.expires <= now) attempts.delete(key);
  const current = attempts.get(ip);
  if (current) return ++current.count <= 5;
  if (attempts.size >= 2000) return false;
  attempts.set(ip, { count: 1, expires: now + 5 * 60 * 1000 });
  return true;
}

function failure(status: number) {
  return Response.json({ sent: false }, { status });
}

export async function POST(request: Request) {
  if (
    request.headers.get('content-type')?.split(';')[0].trim() !==
    'application/json'
  )
    return failure(415);
  if (Number(request.headers.get('content-length')) > 24000)
    return failure(413);
  const body = await request.json().catch(() => null);
  if (!body || body.website) return failure(400);
  const app = catalog.find((item) => item.slug === body.slug);
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (
    !app ||
    !topics.includes(body.topic) ||
    !message ||
    message.length > messageLimit ||
    email.length > emailLimit ||
    !/^[-a-zA-Z0-9.!#$%&'*+/=?^_`{|}~]+@([a-zA-Z0-9-]+\.)+[a-zA-Z0-9-]+$/.test(
      email,
    )
  )
    return failure(400);

  const key = process.env.RESEND_API_KEY;
  const from = process.env.SUPPORT_FROM_EMAIL;
  if (!key || !from) return failure(503);
  if (!allowRequest(request)) return failure(429);

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [contact],
        reply_to: email,
        ...supportEmail(app.title, body.topic, email, message),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok || !(await response.json()).id) throw Error('Send failed');
    // A reporting outage must never cause a duplicate support email.
    await increment('sent:' + app.slug).catch(() =>
      console.warn('Support counter unavailable'),
    );
    return Response.json({ sent: true });
  } catch {
    await increment('failed:' + app.slug).catch(() =>
      console.warn('Support counter unavailable'),
    );
    return failure(502);
  }
}
