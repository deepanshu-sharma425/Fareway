import { CITIES, findCity } from '@/data/network';
import { distanceKm } from '@/engine/geo';
import type { Spot } from '@/engine/geo';
import type { Place } from '@/engine/types';
import { t } from '@/i18n';

/** Shown as answers on the first page. Every other city is one word away. */
export const POPULAR: readonly Place[] = [
  'delhi',
  'mumbai',
  'bengaluru',
  'hyderabad',
  'chennai',
  'kolkata',
  'pune',
  'ahmedabad',
  'jaipur',
  'lucknow',
  'chandigarh',
  'kochi',
  'indore',
  'patna',
  'bhopal',
  'nagpur',
  'guwahati',
  'surat',
  'gurugram',
  'noida',
].flatMap((id) => findCity(id) ?? []);

/** Old names and short names that people still type. */
const OTHER_NAMES: Record<string, string> = {
  ahmednagar: 'ahilyanagar',
  allahabad: 'prayagraj',
  alleppey: 'alappuzha',
  banaras: 'varanasi',
  bangalore: 'bengaluru',
  baroda: 'vadodara',
  belgaum: 'belagavi',
  bellary: 'ballari',
  benares: 'varanasi',
  bijapur: 'vijayapura',
  blr: 'bengaluru',
  bombay: 'mumbai',
  burdwan: 'bardhaman',
  calcutta: 'kolkata',
  calicut: 'kozhikode',
  cannanore: 'kannur',
  cochin: 'kochi',
  cuddapah: 'kadapa',
  davanagere: 'davangere',
  dilli: 'delhi',
  ernakulam: 'kochi',
  faizabad: 'ayodhya',
  gulbarga: 'kalaburagi',
  gurgaon: 'gurugram',
  hospet: 'hosapete',
  havelock: 'port-blair',
  hubli: 'hubballi',
  kanyakumari: 'kanniyakumari',
  kashi: 'varanasi',
  madras: 'chennai',
  madgaon: 'margao',
  madikeri: 'coorg',
  mangalore: 'mangaluru',
  mcleodganj: 'dharamshala',
  mysore: 'mysuru',
  newdelhi: 'delhi',
  osmanabad: 'dharashiv',
  palghat: 'palakkad',
  panjim: 'panaji',
  pondicherry: 'puducherry',
  pondy: 'puducherry',
  poona: 'pune',
  quilon: 'kollam',
  rajahmundry: 'rajamahendravaram',
  sambhajinagar: 'aurangabad',
  shimoga: 'shivamogga',
  simla: 'shimla',
  tanjore: 'thanjavur',
  trichur: 'thrissur',
  trichy: 'tiruchirappalli',
  trivandrum: 'thiruvananthapuram',
  tumakuru: 'tumkur',
  tuticorin: 'thoothukudi',
  vizag: 'visakhapatnam',
};

/** The same in Hindi, where the usual name is in the Hindi texts. */
const OTHER_HINDI_NAMES: Record<string, string> = {
  इलाहाबाद: 'prayagraj',
  उदगमंडलम: 'ooty',
  एर्नाकुलम: 'kochi',
  औरंगाबाद: 'aurangabad',
  कलकत्ता: 'kolkata',
  काशी: 'varanasi',
  कोचीन: 'kochi',
  गुड़गांव: 'gurugram',
  त्रिवेंद्रम: 'thiruvananthapuram',
  नाशिक: 'nashik',
  पांडिचेरी: 'puducherry',
  पूना: 'pune',
  फैजाबाद: 'ayodhya',
  बंगलौर: 'bengaluru',
  बंबई: 'mumbai',
  बड़ौदा: 'vadodara',
  बनारस: 'varanasi',
  बैंगलोर: 'bengaluru',
  मद्रास: 'chennai',
  विजाग: 'visakhapatnam',
};

/**
 * "Port Blair" and "portblair" are the same. In Hindi many people leave out the dot below a letter,
 * and write the sign of one nasal sound for the other.
 */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/\u0901/g, '\u0902')
    .replace(/[^a-z\u0902-\u093b\u093d-\u094d]/g, '');
const isHindiText = (text: string) => /[\u0900-\u097f]/.test(text);

const otherNames = new Map<string, string[]>();
for (const [name, id] of Object.entries(OTHER_NAMES)) {
  otherNames.set(id, [...(otherNames.get(id) ?? []), name]);
}
export const otherNamesOf = (id: string): readonly string[] => otherNames.get(id) ?? [];

/** The largest city first. An old name comes right after the new one. */
const names = CITIES.flatMap(({ place }) => [
  { place, name: plain(place.name) },
  ...otherNamesOf(place.id).map((name) => ({ place, name })),
]);

/** Cities by their Hindi names. The app has these names only while someone reads it in Hindi. */
function hindiCities(isRight: (name: string) => boolean): Place[] {
  const others = Object.entries(OTHER_HINDI_NAMES)
    .filter(([name]) => isRight(plain(name)))
    .flatMap(([, id]) => findCity(id) ?? []);
  const cities = CITIES.map(({ place }) => place).filter(({ name }) => isRight(plain(t(name))));
  return [...new Set([...cities, ...others])];
}

/** The city with exactly this name. When two share it, the larger one, or the one in this state. */
export function findByName(text: string, state?: string): Place | null {
  const name = plain(text);
  if (isHindiText(text)) return hindiCities((hindi) => hindi === name)[0] ?? null;
  const found = names.find(
    (item) => item.name === name && (!state || plain(item.place.state) === plain(state)),
  );
  return found?.place ?? null;
}

/** Cities whose name starts with these letters, the largest first. */
export function searchCities(text: string, limit = 6): Place[] {
  const start = plain(text);
  if (!start) return [];
  const exact = findByName(text);
  const found = isHindiText(text)
    ? hindiCities((name) => name.startsWith(start))
    : names.filter(({ name }) => name.startsWith(start)).map(({ place }) => place);
  return [...new Set([...(exact ? [exact] : []), ...found])].slice(0, limit);
}

/** "blair" finds Port Blair, "kerala" finds every place there, and "kashi" finds Varanasi. */
export function findDestinations(text: string, places: readonly Place[]): Place[] {
  const start = plain(text);
  const has = (name: string) =>
    name.split(' ').some((_, index, words) => plain(words.slice(index).join('')).startsWith(start));
  return places.filter(({ id, name, state }) =>
    [name, state, t(name), t(state), ...otherNamesOf(id)].some(has),
  );
}

/** Someone further than this from every city in the list is not in India. */
export const MAX_CITY_KM = 100;
/** In a suburb the large city says more than the name of the suburb. */
const SUBURB_KM = 25;

/** The largest city around this spot. When there is none, the nearest town. */
export function nearestCity(spot: Spot): { city: Place; km: number } {
  const all = CITIES.map(({ place }) => ({ city: place, km: distanceKm(place, spot) }));
  return (
    all.find(({ km }) => km <= SUBURB_KM) ??
    all.reduce((best, item) => (item.km < best.km ? item : best))
  );
}

/** Two cities are called Aurangabad, so the state is always there. */
export const cityText = ({ name, state }: Place) =>
  name === state ? t(name) : `${t(name)}, ${t(state)}`;
