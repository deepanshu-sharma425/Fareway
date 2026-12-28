import { t } from '@/i18n';

import { distanceKm } from './geo';
import { getTotals } from './totals';
import type { Place, Route } from './types';

/** The change point with a station, on any of these routes, that is closest to the target. */
function nearestStation(routes: readonly Route[], target: Place): Place | undefined {
  const changePoints = routes.flatMap((route) => route.slice(0, -1).map((leg) => leg.to));
  return changePoints
    .filter((place) => place.hasRailway)
    .reduce<Place | undefined>(
      (best, place) =>
        !best || distanceKm(place, target) < distanceKm(best, target) ? place : best,
      undefined,
    );
}

/** routes: every open route. worthShowing: the same list without the silly ones. */
export function getTrainMessage(
  routes: readonly Route[],
  worthShowing: readonly Route[],
  start: Place,
  end: Place,
): string | null {
  // Nobody expects a train to another country.
  if (start.entry || end.entry) return null;

  for (const [place, text] of [
    [end, 'No train reaches {place}.'],
    [start, 'No train leaves {place}.'],
  ] as const) {
    if (place.hasRailway) continue;
    const station = nearestStation(worthShowing, place);
    const hint = station
      ? ` ${t('The nearest station on this route is {place}.', { place: t(station.name) })}`
      : '';
    return t(text, { place: t(place.name) }) + hint;
  }

  const trainRoutes = routes.filter((route) =>
    route.every((leg) => leg.connection.mode === 'train'),
  );
  if (trainRoutes.some((route) => route.length === 1)) return null;

  const noDirect = t('No direct train from {from} to {to}.', {
    from: t(start.name),
    to: t(end.name),
  });
  const [best] = [...trainRoutes].sort(
    (a, b) => a.length - b.length || getTotals(a, 1).tiredness - getTotals(b, 1).tiredness,
  );
  if (!best) return noDirect;
  const changes = best.slice(0, -1).map((leg) => t(leg.to.name));
  return `${noDirect} ${t('Change at {places}.', { places: changes.join(` ${t('and')} `) })}`;
}
