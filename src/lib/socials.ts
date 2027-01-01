export type SocialLink = {
  id: string;
  platform: string;
  icon: string;
  url: string;
  visible?: boolean;
};

export function safeProfileUrl(value: string) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value, 'https://deanfieldz.com');
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (/^https:\/\//i.test(value) ||
        (value.startsWith('/') && url.origin === 'https://deanfieldz.com'))
    );
  } catch {
    return false;
  }
}

export function publicProfiles(settings: {
  showSocialLinks: boolean;
  socialLinks: SocialLink[];
}) {
  if (settings.showSocialLinks !== true || !Array.isArray(settings.socialLinks))
    return [];
  return settings.socialLinks.filter(
    (link) =>
      link?.visible === true &&
      typeof link.platform === 'string' &&
      link.platform.trim() &&
      safeProfileUrl(link.url),
  );
}
