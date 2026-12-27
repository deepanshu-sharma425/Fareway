import type { Photo } from '@/data/photos';

/**
 * The photo of a card grows into the photo of the page that the card opens. The card says where it
 * is on the screen, and the page starts its own photo there.
 */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Longer ago than this, the page was opened in another way. */
const SOON_MS = 1500;

let last: { photo: Photo; box: Box; at: number } | null = null;

export function leaveFrom(photo: Photo, box: Box) {
  // After a very fast tap the card is gone before it says where it was. Then nothing moves.
  if (box.width > 0) last = { photo, box, at: Date.now() };
}

export const startOf = (photo: Photo): Box | null =>
  last?.photo === photo && Date.now() - last.at < SOON_MS ? last.box : null;
