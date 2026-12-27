import type { Leg } from '@/engine/types';

import { Txt } from './Txt';

/** Many ways have no checked fare, and people should know that before they plan. */
export function EstimateNote({ legs }: { legs: readonly Leg[] }) {
  if (!legs.some(({ connection }) => connection.fromDistance)) return null;
  return (
    <Txt size="small" tone="soft">
      Some prices and times here are our own estimates, worked out from the distance. Check them
      before you book.
    </Txt>
  );
}
