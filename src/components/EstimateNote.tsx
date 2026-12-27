import { findCity, hasCheckedFares } from '@/data/network';

import { Txt } from './Txt';

/** Most cities have no checked fares, and people should know that before they plan. */
export function EstimateNote({ from }: { from: string }) {
  if (hasCheckedFares(from)) return null;
  return (
    <Txt size="small" tone="soft">
      Prices and times from {findCity(from)?.name} are our own estimates, worked out from the
      distance. Check them before you book.
    </Txt>
  );
}
