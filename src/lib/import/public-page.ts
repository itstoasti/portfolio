import { lookup } from 'node:dns/promises';
import { get } from 'node:https';
import { isIP } from 'node:net';
import ipaddr from 'ipaddr.js';

export class ImportError extends Error {}

export function publicUrl(input: string, base?: URL) {
  const url = new URL(input, base);
  const host = url.hostname.replace(/\.$/, '');
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    !host.includes('.') ||
    isIP(host) ||
    host.startsWith('[') ||
    /(^|\.)(localhost|internal|local|home|lan)$/.test(host)
  ) {
    throw new ImportError(
      'Use a public HTTPS link without a port or login details.',
    );
  }
  url.hash = '';
  return url;
}

// Validate every redirect and connect to the checked address without a second DNS lookup.
async function readPage(url: URL, signal: AbortSignal, accept: RegExp) {
  const addresses = await lookup(url.hostname, { all: true });
  if (
    !addresses.length ||
    addresses.some(({ address }) => ipaddr.parse(address).range() !== 'unicast')
  ) {
    throw new ImportError('That address is not a public website.');
  }
  const { address, family } =
    addresses.find((a) => a.family === 4) ?? addresses[0];
  return new Promise<{ redirect: string } | { bytes: Buffer }>(
    (resolve, reject) => {
      const request = get(
        url,
        {
          agent: false,
          family,
          signal,
          lookup: (_host, _options, cb) => cb(null, address, family),
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; PortfolioLinkPreview/1.0)',
            'Accept-Language': 'en-US,en;q=0.8',
            'Accept-Encoding': 'identity',
          },
        },
        (response) => {
          if (
            [301, 302, 303, 307, 308].includes(response.statusCode || 0) &&
            response.headers.location
          ) {
            resolve({ redirect: response.headers.location });
            response.destroy();
            return;
          }
          if (
            response.statusCode !== 200 ||
            !accept.test(response.headers['content-type'] || '')
          ) {
            reject(
              new ImportError(
                'The site didn’t return a public listing. Try the full store link or enter the details manually.',
              ),
            );
            response.destroy();
            return;
          }
          const chunks: Buffer[] = [];
          let bytes = 0;
          response.on('error', reject);
          response.on('data', (chunk: Buffer) => {
            bytes += chunk.length;
            if (bytes > 4 * 1024 * 1024)
              response.destroy(
                new ImportError('This page is too large to import.'),
              );
            else chunks.push(chunk);
          });
          response.on('end', () => resolve({ bytes: Buffer.concat(chunks) }));
        },
      );
      request.on('error', reject);
    },
  );
}

async function resource(input: string, accept: RegExp) {
  let url = publicUrl(input);
  const signal = AbortSignal.timeout(10000);
  for (let i = 0; i < 5; i++) {
    const page = await readPage(url, signal, accept);
    if ('bytes' in page) return { url, bytes: page.bytes };
    url = publicUrl(page.redirect, url);
  }
  throw new ImportError('Too many redirects. Paste the final link instead.');
}

export async function publicPage(input: string) {
  const { url, bytes } = await resource(input, /(html|json|javascript)/i);
  return { url, text: bytes.toString('utf8') };
}

export async function publicImage(input: string) {
  const { bytes } = await resource(input, /^image\/(png|jpeg|webp)(;|$)/i);
  return bytes;
}
