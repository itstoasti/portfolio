'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

import { excluded } from '@/src/lib/traffic-preference';
import { sources, devices } from '@/src/lib/analytics';

function visit() {
  const now = Date.now();
  try {
    const previous = Number(sessionStorage.getItem('lastPage'));
    sessionStorage.setItem('lastPage', String(now));
    if (now - previous < 1800000) return {};
  } catch {
    if (document.referrer.startsWith(location.origin + '/')) return {};
  }
  let source = sources[0];
  if (document.referrer) {
    const host = new URL(document.referrer).hostname;
    if (/(^|[.])(google|bing|duckduckgo|yahoo|ecosia)[.]/i.test(host))
      source = sources[1];
    else if (
      /(^|[.])(facebook|instagram|linkedin|reddit|twitter|x|tiktok|t|youtube)[.](com|co)$/i.test(
        host,
      )
    )
      source = sources[2];
    else if (host !== location.hostname) source = sources[3];
  }
  const ua = navigator.userAgent;
  const device =
    /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? devices[1]
      : /Mobile|iPhone/i.test(ua)
        ? devices[0]
        : devices[2];
  return { source, device };
}

export function record(event: string, details: object = {}) {
  if (excluded()) return;
  void fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, ...details }),
    keepalive: true,
    credentials: 'omit',
  }).catch(() => {});
}

export function Traffic() {
  const path = usePathname();
  const last = useRef('');
  useEffect(() => {
    if (path.startsWith('/admin')) {
      last.current = '';
      return;
    }
    if (last.current !== path) {
      last.current = path;
      if (!excluded() && !/^\/apps\/[^/]+\//.test(path))
        record('view:' + path, visit());
    }
    let converted = false;
    function click(e: MouseEvent) {
      if (e.button > 1 || !(e.target instanceof Element)) return;
      const link = e.target.closest('a');
      if (!link) return;
      const url = new URL(link.href);
      if (
        url.origin === location.origin &&
        /^\/apps\/[^/]+$/.test(url.pathname) &&
        url.pathname !== path
      )
        record('click:' + url.pathname.slice(6));
      else if (
        link.hasAttribute('data-outbound') &&
        path.startsWith('/apps/')
      ) {
        record('out:' + path.slice(6), {
          first: !converted,
          destination:
            url.hostname === 'apps.apple.com'
              ? 'apple'
              : url.hostname === 'play.google.com'
                ? 'play'
                : 'web',
        });
        converted = true;
      }
    }
    document.addEventListener('click', click, true);
    document.addEventListener('auxclick', click, true);
    return () => {
      document.removeEventListener('click', click, true);
      document.removeEventListener('auxclick', click, true);
    };
  }, [path]);
  return null;
}
