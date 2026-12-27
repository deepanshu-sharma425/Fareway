import { PLACE_PHOTOS, SIGHTS } from '../photos';
import { places } from '../places';

const destinations = places.filter(({ roles }) => roles.includes('destination'));
const sights = Object.values(SIGHTS).flat();
const photos = [...Object.values(PLACE_PHOTOS), ...sights.map(({ photo }) => photo)];

test.each(destinations.map(({ id }) => id))('%s has a photo and three things to see', (id) => {
  expect(PLACE_PHOTOS[id].large).toBeDefined();
  expect(SIGHTS[id]).toHaveLength(3);
});

test('every photo names its photographer, its licence and its page', () => {
  for (const { by, license, page, alt } of photos) {
    expect(by).toMatch(/\S/);
    expect(alt).toMatch(/\S/);
    expect(license).toMatch(/^(CC BY(-SA)? \d\.\d|CC0|Public domain)/);
    expect(page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  }
});
