import { t } from '@/i18n';

import type { Climate, Month, Place } from './types';

export interface MonthWeather {
  /** Average degrees in the day and at night. */
  high: number;
  low: number;
  /** Millimetres in the whole month. */
  rain: number;
}

const inMonth = ({ high, low, rain }: Climate, month: Month): MonthWeather => ({
  high: high[month - 1],
  low: low[month - 1],
  rain: rain[month - 1],
});

export const weatherIn = ({ climate }: Place, month: Month): MonthWeather | null =>
  climate ? inMonth(climate, month) : null;

/** 0 at the first value, 1 at the second one, and a straight line between them. */
export const between = (value: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

/** 1 is a mild and dry month. Heat, cold and rain all bring it down to 0. */
export function pleasant({ high, rain }: MonthWeather): number {
  const isWarm = between(high, 2, 16);
  const isNotHot = 1 - between(high, 31, 42);
  const isDry = 1 - 0.85 * between(rain, 60, 350);
  return Math.min(isWarm, isNotHot) * isDry;
}

/** The words fit the numbers, so nobody has to know what 200 mm of rain feels like. */
export function rainText(rain: number): string {
  if (rain < 20) return 'almost no rain';
  if (rain < 60) return 'little rain';
  if (rain < 150) return 'some rain';
  if (rain < 300) return 'a lot of rain';
  return 'heavy rain';
}

/** "28° in the day, 19° at night, almost no rain" */
export const weatherText = ({ high, low, rain }: MonthWeather, hasSnow = false) =>
  t('{high}° in the day, {low}° at night, {rain}', {
    high,
    low,
    rain: t(hasSnow ? 'and snow' : rainText(rain)),
  });

export const hasSnow = ({ snowMonths }: Place, month: Month) =>
  snowMonths?.includes(month) ?? false;
