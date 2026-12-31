import { appleEntry, pageEntry, repoEntry } from './metadata';
import { ImportError, publicPage, publicUrl } from './public-page';

async function github(url: URL) {
  const match = url.pathname.match(/^\/([\w-]+)\/([\w.-]+)\/?$/);
  if (!match || /^\.+$/.test(match[2]))
    throw new ImportError(
      'Paste a GitHub repository link, for example github.com/owner/project.',
    );
  const path = match[1] + '/' + match[2].replace(/\.git$/, '');
  const get = (suffix: string) =>
    fetch('https://api.github.com/repos/' + path + suffix, {
      headers: {
        ...(process.env.GITHUB_TOKEN
          ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN }
          : {}),
        Accept: suffix
          ? 'application/vnd.github.raw+json'
          : 'application/vnd.github+json',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
  const response = await get('');
  if (!response.ok)
    throw new ImportError(
      'Cannot read that repository. Check the link and access permissions.',
    );
  const repo = await response.json();
  let description = repo.description || '';
  if (!description) {
    const readme = await get('/readme');
    if (readme.ok)
      description =
        (await readme.text())
          .split('\n')
          .map((line) => line.trim())
          .find((line) => /^[\p{L}]/u.test(line) && !line.includes('://')) ||
        '';
  }
  return repoEntry({
    title: repo.name,
    description,
    archived: !!repo.archived,
    tech: repo.topics || [],
    year: repo.created_at.slice(0, 4),
  });
}

export async function importProject(value: string) {
  const input = value.trim();
  if (!input || input.length > 2048)
    throw new ImportError('Paste one project link.');
  let url: URL;
  try {
    url = publicUrl(input.includes('://') ? input : 'https://' + input);
  } catch {
    throw new ImportError('Paste a public HTTPS project or app store link.');
  }
  if (['github.com', 'www.github.com'].includes(url.hostname))
    return github(url);
  if (url.hostname === 'apps.apple.com') {
    const id = url.pathname.match(/\/id(\d+)\/?$/)?.[1];
    if (!id)
      throw new ImportError('Paste the App Store link for a specific app.');
    url.search = '';
    const country = url.pathname.match(/^\/([a-z]{2})\//i)?.[1] || 'us';
    try {
      const { text } = await publicPage(
        'https://itunes.apple.com/lookup?id=' + id + '&country=' + country,
      );
      return appleEntry(text, url);
    } catch {
      // Listings may exist in the storefront before the lookup index.
      const page = await publicPage(url.href);
      return pageEntry(page.text, url);
    }
  }
  if (url.hostname === 'play.google.com') {
    const id = url.searchParams.get('id');
    if (
      !url.pathname.startsWith('/store/apps/details') ||
      !id ||
      !/^[\w.]+$/.test(id)
    )
      throw new ImportError(
        'Paste the Google Play listing for a specific app.',
      );
    const store = 'https://play.google.com/store/apps/details?id=' + id;
    const page = await publicPage(store + '&hl=en_US');
    if (
      page.url.hostname !== 'play.google.com' ||
      !page.text.includes('SoftwareApplication')
    )
      throw new ImportError(
        'Google Play didn’t return the app. Check that the listing is public.',
      );
    return pageEntry(page.text, new URL(store));
  }
  const page = await publicPage(url.href);
  return pageEntry(page.text, page.url);
}
