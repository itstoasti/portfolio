// This host-only preference carries no credentials or visitor identifier.
// It also works across the HTTPS editor and HTTP site on the LAN preview.
function preference() {
  return document.cookie
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith('shelfTraffic='));
}

export function excluded() {
  return preference() === 'shelfTraffic=exclude';
}

export function setExcluded(value: boolean) {
  document.cookie =
    'shelfTraffic=' +
    (value ? 'exclude' : 'include') +
    '; Path=/; Max-Age=31536000; SameSite=Lax';
  try {
    sessionStorage.removeItem('lastPage');
  } catch {
    // Session storage may be disabled.
  }
  return excluded();
}

export function initializeAdminPreference() {
  if (!preference()) setExcluded(true);
}
