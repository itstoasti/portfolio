import { readFileSync } from 'node:fs';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const spec = JSON.parse(
  readFileSync(new URL('../../public/openapi.json', import.meta.url), 'utf8'),
);
const site = new URL(process.env.PORTFOLIO_URL || 'http://127.0.0.1:4173');
if (
  site.username ||
  site.password ||
  site.pathname !== '/' ||
  site.search ||
  site.hash ||
  !(
    site.protocol === 'https:' ||
    (site.protocol === 'http:' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(site.hostname))
  )
)
  throw Error(
    'Set PORTFOLIO_URL to a trusted HTTPS origin or loopback server.',
  );

const operations = new Map();
for (const [path, methods] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    const body = op.requestBody?.content['application/json'].schema;
    const properties = Object.fromEntries(
      (op.parameters || []).map((p) => [p.name, p.schema]),
    );
    const name = op.operationId;
    const inputSchema =
      name === 'save_settings'
        ? {
            type: 'object',
            required: ['settings'],
            properties: { settings: body },
          }
        : body || { type: 'object', properties, additionalProperties: false };
    const tool = {
      name,
      description: op.description,
      inputSchema,
      annotations: {
        readOnlyHint: method === 'get',
        destructiveHint: [
          'delete_project',
          'save_project',
          'update_landing_page',
          'save_settings',
          'organize_projects',
        ].includes(name),
        openWorldHint: true,
      },
    };
    operations.set(name, {
      path,
      method,
      tool,
      auth: op.security?.length !== 0,
    });
  }
}
const app = new Server(
  { name: 'dean-portfolio', version: spec.info.version },
  { capabilities: { tools: {} } },
);
app.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [...operations.values()].map((o) => o.tool),
}));
app.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  const error = (text) => ({
    isError: true,
    content: [{ type: 'text', text }],
  });
  const op = operations.get(params.name);
  if (!op) return error('Unknown operation');
  const { path, method, auth } = op;
  const args = params.arguments || {};
  const url = new URL(path, site);
  const headers = { 'Content-Type': 'application/json', Origin: site.origin };
  if (auth) {
    if (!process.env.ADMIN_PASSWORD)
      return error('Configure ADMIN_PASSWORD in the connector environment.');
    headers['x-admin-password'] = process.env.ADMIN_PASSWORD;
  }
  if (params.name === 'get_analytics' && args.days !== undefined)
    url.searchParams.set('days', String(args.days));
  if (
    params.name === 'save_settings' &&
    (!args.settings ||
      typeof args.settings !== 'object' ||
      Array.isArray(args.settings))
  )
    return error('Expected full settings object.');
  if (
    params.name === 'save_project' &&
    typeof args.shelfIcon?.src === 'string' &&
    args.shelfIcon.src.startsWith('preview:')
  ) {
    const src = previews.get(args.shelfIcon.src.slice(8));
    if (!src)
      return error('Preview expired. Prepare it again in this session.');
    args.shelfIcon.src = src;
  }
  try {
    const res = await fetch(url, {
      method: method.toUpperCase(),
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(120000),
      body:
        method === 'get'
          ? undefined
          : JSON.stringify(
              params.name === 'save_settings' ? args.settings : args,
            ),
    });
    const result = await res.json();
    if (!res.ok)
      return error(
        'HTTP ' + res.status + ' ' + (result.error || 'Request failed'),
      );
    if (params.name === 'preview_icon') {
      const { src, ...meta } = result;
      const match = /^data:(image\/[^;]+);base64,(.+)$/.exec(src);
      if (match) {
        const handle = crypto.randomUUID();
        if (previews.size >= 8) previews.delete(previews.keys().next().value);
        previews.set(handle, src);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ ...meta, src: 'preview:' + handle }),
            },
            { type: 'image', mimeType: match[1], data: match[2] },
          ],
        };
      }
    }
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  } catch {
    return error(
      'Unable to confirm response. Check the configured server and read current state before retrying.',
    );
  }
});
const previews = new Map();

await app.connect(new StdioServerTransport());
