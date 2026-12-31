import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const env = new URL('../../.env.development.local', import.meta.url);
const { ADMIN_PASSWORD } = parseEnv(readFileSync(env, 'utf8'));
if (!ADMIN_PASSWORD) throw Error('Missing local admin password');
process.env.ADMIN_PASSWORD = ADMIN_PASSWORD;
process.env.PORTFOLIO_URL = 'http://127.0.0.1:4173';
await import('./server.mjs');
