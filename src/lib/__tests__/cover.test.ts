import type { Month } from '@/engine/types';

import { coverOf } from '../cover';
import { DESTINATIONS } from '../trip';

const MONTHS = Array.from({ length: 12 }, (_, index) => (index + 1) as Month);

describe('coverOf', () => {
  it.each(MONTHS)('shows a place that is at its best in month %i', (month) => {
    const { name, photo } = coverOf(new Date(2027, month - 1, 15), month);
    expect(DESTINATIONS.find((place) => place.name === name)?.bestMonths).toContain(month);
    expect(photo.large).toBeDefined();
  });

  it('stays the same all day and changes on the next one', () => {
    const nameAt = (day: number, hour: number) =>
      coverOf(new Date(Date.UTC(2027, 0, day, hour)), 1).name;
    expect(nameAt(10, 1)).toBe(nameAt(10, 23));
    expect(nameAt(10, 1)).not.toBe(nameAt(11, 1));
  });
});
