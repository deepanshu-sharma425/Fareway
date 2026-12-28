import { t } from '@/i18n';
import type { Area, Company, Filter, HotelKind, Interest, Month } from '@/engine/types';

export const ASK_MAX_LENGTH = 300;

/** A search that the AI understood. null means that the person did not say it. */
export type AskSearch =
  | {
      kind: 'trip';
      from: string | null;
      to: string;
      month: Month | null;
      travellers: number | null;
      filter: Filter | null;
    }
  | {
      kind: 'budget';
      from: string | null;
      month: Month | null;
      travellers: number | null;
      budget: number | null;
      days: number | null;
      likes: readonly Interest[];
      company: Company | null;
      hotel: HotelKind | null;
      area: Area | null;
    };

export type AskProblem =
  { kind: 'notCovered'; place: string; end: 'from' | 'to' } | { kind: 'unclear' };

export type AskResult = AskSearch | AskProblem;

/** The AI never writes to people itself, because it once offered a place that we do not have. */
export function problemText(problem: AskProblem): string {
  if (problem.kind === 'unclear') return 'Say where you want to go, or how much you can spend.';
  return problem.end === 'from'
    ? t('We could not find {place}. Name the nearest city instead.', { place: problem.place })
    : t('We do not have trips to {place} yet. Try another place.', { place: problem.place });
}
