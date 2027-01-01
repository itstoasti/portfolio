import type { LegalDocument } from './legal';
export type Entry = {
  slug?: string;
  privacy?: LegalDocument | null;
  terms?: LegalDocument | null;
  archived?: boolean;
  title: string;
  description: string;
  category?: string;
  platform?: string;
  palette?: string[];
  icon?: number;
  iconSrc?: string;
  shelfIcon?: { src: string; cutout: boolean; originalPalette?: string[] };
  imageSrc?: string;
  headline?: string[];
  section?: string;
  features?: string[][];
  screens?: { src: string; alt: string }[];
  playStore?: string;
  appStore?: string;
  link?: string;
};

// Sort a copy so restoring a project brings it back to its original position.
export function activeFirst<T extends Entry>(projects: readonly T[]): T[] {
  return [...projects].sort(
    (a, b) => Number(!!a.archived) - Number(!!b.archived),
  );
}

export function projectSlug(project: Entry) {
  return slugify(project.slug || project.title);
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function https(value?: string, host?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return;
    if (host && url.hostname !== host) return;
    if (/(^|\.)(github\.com|gitlab\.com|bitbucket\.org)$/.test(url.hostname))
      return;
    return url.href;
  } catch {
    return;
  }
}

export function makeApp(entry: Entry) {
  const slug = projectSlug(entry);
  const platform = entry.platform || 'mobile';
  const mobile = platform === 'mobile' || platform === 'both';
  const links = [
    {
      label: 'Get on Google Play',
      href: mobile ? https(entry.playStore, 'play.google.com') : undefined,
    },
    {
      label: 'Get on the App Store',
      href: mobile ? https(entry.appStore, 'apps.apple.com') : undefined,
    },
    {
      label: 'Visit site',
      href: platform === 'web' ? https(entry.link) : undefined,
    },
  ].filter((item): item is { label: string; href: string } =>
    Boolean(item.href),
  );
  return {
    ...entry,
    slug,
    platform,
    links,
    url: '/apps/' + slug,
    category: entry.category || 'App',
    palette: entry.palette || ['#daeeff', '#a4ccff', '#064ceb'],
    headline: entry.headline?.length ? entry.headline : [entry.title],
    features: entry.features || [],
  };
}

export type App = ReturnType<typeof makeApp>;
