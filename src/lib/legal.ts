export const documents = {
  privacy: 'Privacy policy',
  terms: 'Terms of use',
} as const;
export type DocumentKind = keyof typeof documents;
export const kinds = Object.keys(documents) as DocumentKind[];
export type LegalDocument =
  | { text: string; url?: never }
  | { url: string; text?: never };

export function validDocument(value: unknown): value is LegalDocument {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 1)
    return false;
  if ('text' in value)
    return (
      typeof value.text === 'string' &&
      !!value.text.trim() &&
      value.text.length <= 100000
    );
  if (
    !('url' in value) ||
    typeof value.url !== 'string' ||
    !/^https:\/\//i.test(value.url)
  )
    return false;
  try {
    const url = new URL(value.url);
    return !url.username && !url.password && !!url.hostname;
  } catch {
    return false;
  }
}
