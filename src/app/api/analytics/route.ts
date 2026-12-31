import { catalog } from '@/src/lib/catalog';
import { authorized } from '@/src/lib/project-store';
import { sources, devices } from '@/src/lib/analytics';
import { increment, report } from '@/src/lib/analytics-store';
const allowed = new Set([
  'view:/',
  'view:/projects',
  'view:/blogs',
  ...catalog.flatMap((app) => [
    'view:' + app.url,
    'click:' + app.slug,
    'draft:' + app.slug,
    ...(app.links.length ? ['out:' + app.slug] : []),
  ]),
]);

export async function POST(request: Request) {
  if (
    request.headers.get('sec-fetch-site') === 'cross-site' ||
    !request.headers.get('content-type')?.startsWith('application/json') ||
    Number(request.headers.get('content-length')) > 512
  )
    return new Response(null, { status: 400 });
  const data = await request.json().catch(() => null);
  if (!allowed.has(data?.event)) return new Response(null, { status: 400 });
  if (
    /bot\b|spider|crawler|preview|lighthouse/i.test(
      request.headers.get('user-agent') || '',
    )
  )
    return new Response(null, { status: 204 });

  const events: string[] = [data.event];
  if (
    data.event.startsWith('view:') &&
    sources.includes(data.source) &&
    devices.includes(data.device)
  ) {
    events.push(
      'entry:' + data.event.slice(5),
      'source:' + data.source,
      'device:' + data.device,
    );
  }
  if (
    data.event.startsWith('out:') &&
    ['apple', 'play', 'web'].includes(data.destination)
  ) {
    const slug = data.event.slice(4);
    events.push(data.destination + ':' + slug);
    if (data.first === true) events.push('converted:' + slug);
  }
  try {
    await increment(...events);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}

export async function GET(request: Request) {
  if (!authorized(request))
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const range = Number(new URL(request.url).searchParams.get('days') || 30);
  if (![7, 30, 90].includes(range))
    return Response.json({ error: 'Invalid period' }, { status: 400 });
  return report(range);
}
