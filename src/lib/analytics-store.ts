import {
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
  existsSync,
  unlinkSync,
} from 'node:fs';
import { join } from 'node:path';

import { dateUTC, type Day } from '@/src/lib/analytics';

const dayMs = 86400000;
const local = process.env.NODE_ENV === 'development';
const dir = join(process.cwd(), '.analytics');
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const key = (date: string) =>
  'shelf:' + (process.env.VERCEL_ENV || 'production') + ':' + date;
const file = (date: string) => join(dir, date + '.json');

function counts(date: string): Day['counts'] {
  return existsSync(file(date))
    ? JSON.parse(readFileSync(file(date), 'utf8'))
    : {};
}

// A single development server updates a small daily counter file synchronously.
function incrementLocal(date: string, event: string) {
  mkdirSync(dir, { recursive: true });
  const values = counts(date);
  values[event] = (values[event] || 0) + 1;
  writeFileSync(file(date) + '.tmp', JSON.stringify(values));
  renameSync(file(date) + '.tmp', file(date));
  const expired = file(dateUTC(Date.now() - 91 * dayMs));
  if (existsSync(expired)) unlinkSync(expired);
}
async function redis(commands: (string | number)[][]) {
  if (!url || !token) throw Error('Missing Redis configuration');
  const response = await fetch(url.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw Error('Storage unavailable');
  const rows: { result: string[] | number | null; error?: string }[] =
    await response.json();
  if (rows.length !== commands.length || rows.some((r) => r.error))
    throw Error('Counter error');
  return rows;
}

export async function increment(...events: string[]) {
  const date = dateUTC();
  if (local) {
    for (const event of events) incrementLocal(date, event);
  } else
    await redis([
      ...events.map((event) => ['HINCRBY', key(date), event, 1]),
      ['EXPIRE', key(date), 91 * 86400],
    ]);
}
export async function report(range: number) {
  const now = Date.now();
  const dates = Array.from({ length: range }, (_, i) =>
    dateUTC(now - (range - 1 - i) * dayMs),
  );
  try {
    const rows = local
      ? null
      : await redis(dates.map((date) => ['HGETALL', key(date)]));
    const days: Day[] = dates.map((date, i) => {
      if (!rows) return { date, counts: counts(date) };
      const row = rows[i].result;
      const values: Day['counts'] = {};
      if (Array.isArray(row))
        for (let j = 0; j < row.length; j += 2)
          values[row[j]] = Number(row[j + 1]);
      return { date, counts: values };
    });
    return Response.json(
      { days, local },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return Response.json(
      {
        error:
          !local && (!url || !token)
            ? 'Connect Upstash Redis to this deployment to start collecting analytics.'
            : 'Analytics storage is unavailable. Try refreshing.',
      },
      { status: 503 },
    );
  }
}
