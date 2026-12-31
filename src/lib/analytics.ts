export type Day = { date: string; counts: Record<string, number> };
export type AnalyticsReport = { days: Day[]; local: boolean };
export function dateUTC(time = Date.now()) {
  return new Date(time).toISOString().slice(0, 10);
}

export const sources = [
  'Direct / unknown',
  'Search',
  'Social',
  'Other referrals',
];
export const devices = ['Phone', 'Tablet', 'Desktop'];
