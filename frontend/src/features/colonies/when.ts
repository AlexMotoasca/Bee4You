import { format } from '@/i18n';
import type { Strings } from '@/i18n/en';

import { daysSince } from './colonies';

/** "azi" / "ieri" / "acum 5 zile", or null when there is no date. */
export function ago(value: string | null, t: Strings, now: Date = new Date()): string | null {
  const days = daysSince(value, now);
  if (days === null) return null;
  if (days === 0) return t.hive.todayShort;
  if (days === 1) return t.hive.oneDayAgo;
  return format(t.hive.daysAgo, { n: days });
}

/** Months when a Romanian beekeeper usually harvests honey (May–August, 1 = January). */
export const HARVEST_MONTHS: readonly number[] = [5, 6, 7, 8];
/** In season, a hive not harvested for this many days gets a "ready to harvest?" mark. */
export const HARVEST_INTERVAL_DAYS = 14;

export type HarvestState = 'today' | 'due' | null;

/**
 * Smart harvest mark for a hive tile: harvested today, or (in season, active hive) not
 * harvested for a while. A simple rule of thumb, not a measurement of the supers.
 */
export function harvestState(
  harvestAt: string | null,
  status: string,
  now: Date = new Date(),
): HarvestState {
  const days = daysSince(harvestAt, now);
  if (days === 0) return 'today';
  if (status !== 'active' || !HARVEST_MONTHS.includes(now.getMonth() + 1)) return null;
  return days === null || days >= HARVEST_INTERVAL_DAYS ? 'due' : null;
}
