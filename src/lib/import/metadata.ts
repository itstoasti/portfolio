import { parse } from 'node-html-parser';
import { https, slugify, type Entry } from '../project';
import { ImportError, publicUrl } from './public-page';

const clean = (value: unknown) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
function clip(value: string, size: number) {
  if (value.length <= size) return value;
  return value.slice(0, size - 1).replace(/\s+\S*$/, '') + '…';
}

function asset(input: unknown, base: URL) {
  if (!clean(input)) return;
  try {
    return https(publicUrl(clean(input), base).href);
  } catch {
    return;
  }
}

function category(input: unknown) {
  return clean(input)
    .replace(/Application$/, '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (s) => s.toUpperCase())
    .replace(/ And /g, ' & ');
}

function featurePairs(body: string, title: string) {
  const rows = body
    .split('\n')
    .map((line) => clean(line).replace(/^[^\p{Letter}\p{Number}]+/u, ''))
    .filter(Boolean);
  const pairs: string[][] = [];
  const sections: string[][] = [];
  for (const [i, line] of rows.entries()) {
    const pair = line.match(/^(.{3,46}?)(?:\s*:\s+|\s+[–—-]\s+)(.{15,})$/u);
    if (
      line.length <= 46 &&
      line === line.toUpperCase() &&
      rows[i + 1]?.length >= 20
    ) {
      sections.push([
        line[0] + line.slice(1).toLowerCase(),
        clip(rows[i + 1], 180),
      ]);
    } else if (pair && pair[1] !== title && pairs.length < 3)
      pairs.push([pair[1], clip(pair[2], 180)]);
  }
  return [...sections, ...pairs]
    .filter(
      ([name]) =>
        !/(support|privacy|terms|contact|https?|download|copyright)/i.test(
          name,
        ),
    )
    .slice(0, 3);
}

function finish(
  entry: Entry,
  subtitle: string,
  details: string,
  screens: string[] = [],
): Entry {
  const title = clean(entry.title);
  if (!title)
    throw new ImportError('No app name found. Try the full listing link.');
  const parts = title.split(/\s+(?:[|–—-])\s+|:\s+/);
  const name = clip(parts[0], 60);
  const slug = slugify(name);
  const tagline = clean(subtitle || parts[1]);
  const description = clip(clean(entry.description), 300);
  const colors = [
    ['#dceeff', '#98cdff', '#164fae'],
    ['#ede5ff', '#c3adff', '#643db3'],
    ['#dffbf1', '#86dfc8', '#046458'],
    ['#fff1db', '#ffbf8c', '#a4430c'],
    ['#ffecf1', '#ffb4ce', '#ab2c5b'],
  ];
  const index =
    Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0) % colors.length;
  return {
    ...entry,
    title: name,
    slug,
    description,
    category: entry.category || 'App',
    headline:
      tagline &&
      tagline.length <= 50 &&
      tagline !== name &&
      tagline !== description
        ? [name, tagline]
        : [name],
    palette: colors[index],
    features: entry.features?.length
      ? entry.features
      : featurePairs(details, name),
    screens: screens
      .slice(0, 3)
      .map((src, i) => ({ src, alt: name + ' screenshot ' + (i + 1) })),
    archived: entry.archived === true,
  };
}

export function appleEntry(json: string, url: URL) {
  const app = JSON.parse(json)?.results?.[0];
  if (!app?.trackName || app.wrapperType !== 'software')
    throw new ImportError(
      'No app found for this region. Check the App Store link.',
    );
  const details = String(app.description || '');
  const screens: unknown[] = Array.isArray(app.screenshotUrls)
    ? app.screenshotUrls
    : [];
  const images = screens
    .map((src) => asset(src, url))
    .filter((s): s is string => !!s);
  const icon = asset(app.artworkUrl512 || app.artworkUrl100, url);
  return finish(
    {
      title: app.trackName,
      description:
        details.split(/\n/).find((s) => clean(s).length > 30) || details,
      platform: 'mobile',
      category: app.primaryGenreName,
      appStore: url.href,
      iconSrc: icon,
    },
    '',
    details,
    images,
  );
}

export function pageEntry(text: string, url: URL) {
  const root = parse(text);
  const meta = new Map<string, string>();
  for (const el of root.querySelectorAll('meta')) {
    const name = el.getAttribute('property') || el.getAttribute('name') || '';
    if (!meta.has(name)) meta.set(name, clean(el.getAttribute('content')));
  }
  let app: Record<string, unknown> = {};
  for (const el of root.querySelectorAll(
    'script[type="application/ld+json"]',
  )) {
    try {
      const data = JSON.parse(el.rawText);
      const nodes = [data].flat().flatMap((d) => d?.['@graph'] || d);
      const match = nodes.find((item) =>
        /^(Software|Web|Mobile)Application$/.test(item?.['@type']),
      );
      if (match) {
        app = match;
        break;
      }
    } catch {
      /* Some sites include malformed, unrelated structured data. */
    }
  }
  const play = url.hostname === 'play.google.com';
  const apple = url.hostname === 'apps.apple.com';
  const mobile = play || apple;
  const title =
    clean(app.name) ||
    meta.get('og:title') ||
    meta.get('twitter:title') ||
    clean(root.querySelector('title')?.text) ||
    clean(root.querySelector('h1')?.text);
  const description =
    meta.get('og:description') ||
    clean(app.description) ||
    meta.get('description') ||
    meta.get('twitter:description') ||
    clean(root.querySelector('main p, article p, p')?.text);
  const image = asset(
    meta.get('og:image') || meta.get('twitter:image') || app.image,
    url,
  );
  const icon = mobile
    ? image
    : asset(
        root
          .querySelector('link[rel="apple-touch-icon"]')
          ?.getAttribute('href') ||
          root.querySelector('link[rel="icon"]')?.getAttribute('href'),
        url,
      );
  const features: string[][] = [];
  if (!mobile) {
    for (const heading of root.querySelectorAll('h2,h3')) {
      const label = clean(heading.text);
      const body = heading.nextElementSibling;
      if (
        body?.tagName === 'P' &&
        label.length > 2 &&
        label.length <= 50 &&
        clean(body.text).length >= 18 &&
        !/privacy|cookies|sign up|contact|pricing|subscribe/i.test(label)
      )
        features.push([label, clip(clean(body.text), 180)]);
      if (features.length === 3) break;
    }
  }
  const screens = play
    ? root
        .querySelectorAll('img[alt^="Screenshot"]')
        .map((img) => asset(img.getAttribute('src'), url))
        .filter((s): s is string => !!s)
    : [];
  const details = play
    ? root.querySelector('[data-g-id="description"]')?.structuredText || ''
    : '';
  const webApp = app['@type'] === 'WebApplication';
  return finish(
    {
      title: title.replace(
        /\s*(- Apps on Google Play|on the App Store)\s*$/i,
        '',
      ),
      description,
      features,
      category:
        category(app.applicationCategory) ||
        (mobile ? 'App' : webApp ? 'Web app' : 'Website'),
      platform: mobile ? 'mobile' : webApp ? 'web' : 'website',
      ...(play
        ? { playStore: url.href }
        : apple
          ? { appStore: url.href }
          : { link: url.href }),
      iconSrc: icon,
      imageSrc: mobile ? undefined : image,
    },
    '',
    details,
    screens,
  );
}

export function repoEntry(data: {
  title: string;
  description: string;
  archived: boolean;
  tech: string[];
  year: string;
}) {
  return finish({ ...data, platform: 'mobile' }, '', '');
}
