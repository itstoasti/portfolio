import data from '@/src/data/projects.json';
import { activeFirst, makeApp } from './project';
export type { App } from './project';

export const contact = 'apps@deanfieldz.com';

export const catalog = activeFirst(data).map(makeApp);
if (
  catalog.some((a) => !a.slug) ||
  new Set(catalog.map((a) => a.slug)).size !== catalog.length
) {
  throw new Error('Each app needs a unique URL slug in src/data/projects.json');
}
