export const PLACE_MAX_LENGTH = 80;

/** What the AI found for a place that is not in our list. The server has checked it. */
export type PlaceResult =
  | {
      kind: 'city';
      /** The place that the person meant. */
      name: string;
      /** Id of the nearest city where a trip can start. */
      city: string;
    }
  | { kind: 'abroad'; name: string }
  | { kind: 'unknown' };
