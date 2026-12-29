import { hasWord } from '@/engine/match';
import type { Company, Interest, Mode, Place } from '@/engine/types';
import { t } from '@/i18n';

import { otherNamesOf } from './cities';
import { likesText } from './plan';
import { DESTINATIONS, listText, MODE_NAMES } from './trip';

/** A place, or a part of the country with all its places. */
interface Named {
  name: string;
  /** Ids */
  places: readonly string[];
}

/**
 * Reads the person's own words, in English, Hindi or Hinglish, without the AI. So "tigers, no
 * flights, we know Goa" also counts when the AI is busy.
 */
export interface Wish {
  likes: readonly Interest[];
  dislikes: readonly Interest[];
  company: Company | null;
  /** Words that say something about some of our places, and how they were typed. */
  words: readonly { word: string; typed: string }[];
  /** "no flights" */
  avoid: readonly Mode[];
  /** "Leh", "somewhere in Kerala" */
  wanted: readonly Named[];
  /** What they know already or do not want: "not Goa", "we have seen Manali". */
  without: readonly Named[];
  /** They can't or don't want to walk much. */
  isEasy: boolean;
  temperature: 'warm' | 'cool' | null;
}

/** Hindi letters are no word characters for \b, so they stand alone. */
const MEANINGS: readonly (readonly [Interest, RegExp])[] = [
  ['mountain', /\b(mountains?|hills?|hill stations?|himalayas?|pahad\w*|peaks?|valleys?)\b|पहाड़/g],
  ['snow', /\b(snow\w*|barf|baraf|ski|skiing)\b|बर्फ/g],
  ['beach', /\b(beach\w*|sea|seaside|ocean|coast|samunda?r|samudra|islands?)\b|समुद्र|समुंदर/g],
  [
    'nature',
    /\b(nature|wildlife|wild animals|forests?|jungles?|waterfalls?|lakes?|backwaters?|greenery|birds?|safaris?|tigers?|lions?|elephants?|rhinos?|jheel|jharn[ae]|deserts?)\b|बाघ|जंगल|झरन|झील/g,
  ],
  [
    'adventure',
    /\b(adventur\w*|trek\w*|hik(?:e|es|ing)|rafting|paraglid\w*|scuba|snorkel\w*|diving|camping|bungee|surf(?:ing)?|climbing|motorbike|bike trip|skiing)\b|ट्रेक/g,
  ],
  [
    'heritage',
    /\b(forts?|palaces?|histor\w*|heritage|monuments?|museums?|ruins|architecture|qila|kila|mahal|culture|caves?)\b|किल|महल|इतिहास/g,
  ],
  [
    'spiritual',
    /\b(temples?|mandirs?|spiritual|religious|pilgrimage|t[ei]+rth|yatra|darshan|monaster\w*|gurudwaras?|gurdwaras?|dargah|yoga|meditat\w*|ashrams?|aarti|jyotirlingas?)\b|मंदिर|दर्शन|तीर्थ/g,
  ],
  ['food', /\b(food\w*|foodie|eat|eating|khan[ae]|biryani|kebabs?|seafood|cuisine)\b|खाना|खाने/g],
  [
    'lively',
    /\b(part(?:y|ies|ying)|nightlife|clubs?|clubbing|pubs?|bars?|shopping|bazaars?|city life|cafes?|concerts?)\b/g,
  ],
  [
    'quiet',
    /\b(quiet\w*|peace\w*|calm\w*|relax\w*|shaa?nt\w*|sukoon|(?:not|less|no|without)(?: too| so| very| any)? crowd\w*|offbeat|off beat|hidden|secluded|slow|remote|unexplored|bheed (?:nahi|kam|na)\w*)\b|शांत|सुकून|भीड़ (?:नह|कम)/g,
  ],
  [
    'close',
    /\b(close by|close to home|nearby|near me|not (?:too |very )?far|short (?:drive|way)|no long (?:drives?|journeys?|ways?)|less travel\w*|paas (?:me|mein)|nazdeek)\b/g,
  ],
];

const COMPANY_WORDS: readonly (readonly [Company, RegExp])[] = [
  [
    'parents',
    /\b(parents|mummy|papa|mom|mum|dad|mother|father|grandparents?|grandm\w+|grandfather|elderly|seniors?|senior citizens?|older people|old people|maa)\b|माता|पिता/,
  ],
  [
    'family',
    /\b(kids?|child|children|bachch?[eo]n?|bacch?[eo]n?|baby|babies|toddler|son|daughter)\b|बच्च/,
  ],
  [
    'couple',
    /\b(honeymoon|romantic|wife|husband|girlfriend|boyfriend|partner|anniversary|couple)\b/,
  ],
  ['friends', /\b(friends?|dost\w*|buddies|gang)\b|दोस्त/],
  ['alone', /\b(solo|alone|by myself|on my own|akel[aei])\b|अकेल/],
];

/** "no beaches", "we don't want temples" */
const NOT_BEFORE =
  /\b(?:no|not|without|avoid|skip|never|except|don'?t (?:want|like)|do not (?:want|like)|tired of|bored of)\s+(?:(?:any|too|much|many|more|to|go|the|a|like|want|interested|in|do|very)\s+)*$/;
/** "trekking nahi chahiye" */
const NOT_AFTER = /^\s*(?:ke bina|se bachna|nahi|nahin|nai|mat|na ho)\b/;

/** The other names in "not Goa, Kochi or Ooty" */
const MORE_NAMES = '((?:[a-z]+(?:,| and| or| &)\\s*){0,4})';
/** "Not Manali", "anywhere but Shimla", "we know Goa". But "never been to Goa" is a wish. */
const KNOWN_BEFORE = new RegExp(
  '\\b(?:(?:no|not|without|avoid|except|other than|any(?:thing|where) but|tired of|bored of|' +
    "don'?t (?:like|want))\\s+(?:(?:to|in|the|go|again|like|want)\\s+)*|" +
    "(?<!\\b(?:never|not|haven't|hasn't) )(?:already|been to|visited|seen|know|knows|done|went to)" +
    `\\s+(?:(?:to|in|the|been|visited|seen|done|gone)\\s+)*)${MORE_NAMES}$`,
);
/** "Shimla dekh liya", "Goa and Manali already done" */
const KNOWN_AFTER =
  /^\s*((?:(?:,|and|or|&)\s*[a-z]+\s*){0,4})(?:already|again|before|done|visited|nahi|nahin|mat|ja chuk\w*|dekh\w*|gaye|gaya|ho gaya|ho aaye|ke alawa)\b/;
/** "something like Goa", but not "we would like Goa" */
const LIKE_BEFORE = /(?<!\b(?:i|we|would|i'd|we'd|really|also) )\b(?:like|similar to|same as)\s+$/;
const LIKE_AFTER = /^\s*(?:jais[aei]|type|vibes?)\b/;

const NO_FLIGHT =
  /\b(?:no|without|avoid|not by|afraid of|scared of|don'?t like)\s+(?:a |any )?(?:flights?|fly\w*|planes?|air)\b|\b(?:flight|plane)s?\s+(?:nahi|nahin|mat)\b|\b(?:by|only) (?:train|bus|rail)\b|\b(?:train|bus) se\b|फ़्लाइट नह|बिना फ़्लाइट/;
const OWN_CAR =
  /\b(?:own car|my car|our car|self[- ]?drive|road ?trip|by car|(?:apni|apne) (?:car|gaa?di)|car se)\b/;
const EASY =
  /\b(?:(?:can'?t|cannot|don'?t (?:want to|like to)|not|no|less|little|without) (?:much |a lot of |any |long |too much )?(?:walk\w*|climb\w*|stairs|steps)|bad knees?|knee pain|wheelchair|easy walks?)\b|कम पैदल/;
const COOL =
  /\b(?:cool(?:er)? (?:weather|place|climate)|cold (?:weather|place)|not (?:too )?hot|(?:away from|escape|beat) the heat|(?:garmi|garmee) se|thand\w*)\b|ठंड/;
const WARM =
  /\b(?:warm\w*|sunny|sunshine|not (?:too )?cold|(?:away from|escape) the cold|sardi se)\b/;

/** Words that say nothing about a place, or that the patterns above understand already. */
const EMPTY_WORDS = new Set(
  (
    'about after again all already also and another any anything are around aur away back been before ' +
    'best better between both but can chahiye could day days did done down each easy enjoy every ' +
    'everything family few first for from fully gaye get getting good great hai has have her here ' +
    'high highest his hours how into its jaana jana just karna know large less like likes little ' +
    'live long lots love main make many may maybe more most much mujhe must near nearly new nice not ' +
    'now off old one only other our out over people place places please really same season see seen ' +
    'short should show small some something somewhere still sure than that the their them then there ' +
    'these they thing things this time together too top town towns travel trip two under use very ' +
    'view views visit visited wala wali want wants was way week weekend well were what when where ' +
    'which while who will with within without work world would year years you your ' +
    'beach beaches mountain mountains hill hills himalaya himalayas valley valleys island islands ' +
    'snow snowfall quiet close nature adventure food history heritage spiritual temple temples ' +
    'flight flights train trains bus buses taxi car cars drive road ride rides sport sports ' +
    'walk walks walking climb climbing knee knees retreat interested avoid never except saath hume ' +
    'warm cool cold hot heat weather climate cheap budget hotel hotels room rooms city cities ' +
    'country state beautiful amazing famous visa free drives journey jaisa jaisi jaise'
  ).split(' '),
);
const SHORT_WORDS = new Set(['tea', 'zoo', 'sikh', 'toy']);

/** "tigers" and "tiger" are the same, and so are "surfing" and "surf". */
function stem(word: string): string {
  const short = word.replace(/(?:ies|es|s|ing)$/, '');
  return short.length >= 4 ? short : word;
}

/** A word that is true for most places does not help to choose. */
function isTelling(word: string): boolean {
  const count = DESTINATIONS.filter((place) => hasWord(place, word)).length;
  return count > 0 && count <= DESTINATIONS.length / 4;
}

/** "Toy train", "hot springs" and "tea gardens" stay together. */
function readWords(text: string): Wish['words'] {
  const found = new Map<string, string>();
  const typed = text.split(/[^a-z]+/);
  for (let index = 0; index < typed.length; index += 1) {
    const [first, second = ''] = typed.slice(index, index + 2);
    const isEmpty = EMPTY_WORDS.has(first);
    const pair = `${first} ${stem(second)}`;
    const isPair = Math.min(first.length, second.length) >= 3 && !NOT_IN_PAIRS.test(pair);
    if (isPair && isTelling(pair)) {
      found.set(pair, `${first} ${second}`);
      index += 1;
    } else if (!isEmpty && (first.length >= 4 || SHORT_WORDS.has(first))) {
      const word = stem(first);
      if (!EMPTY_WORDS.has(word) && !found.has(word) && isTelling(word)) found.set(word, first);
    }
  }
  return [...found].map(([word, shown]) => ({ word, typed: shown }));
}
/** "and the", "with a view": such pairs are in many texts and say nothing. */
const NOT_IN_PAIRS = new RegExp(
  `\\b(?:${(
    'and are but can for from has have into not the this that with you your near over some many good ' +
    'best very one two all old new day days see its place places where when which what there here will ' +
    'more most great nice beautiful amazing famous big small long short first time out off any other every'
  ).replaceAll(' ', '|')})\\b`,
);

/** Names that people use for a part of the country. Every state counts under its own name too. */
const NORTH_EAST = ['Assam', 'Meghalaya', 'Arunachal Pradesh', 'Sikkim'];
const REGIONS: readonly (readonly [string, readonly string[]])[] = [
  ['Kashmir', ['Jammu and Kashmir']],
  ['Himachal', ['Himachal Pradesh']],
  ['Andaman', ['Andaman and Nicobar Islands']],
  ['Andamans', ['Andaman and Nicobar Islands']],
  ['North East', NORTH_EAST],
  ['Northeast', NORTH_EAST],
  ['North-East', NORTH_EAST],
  [
    'South India',
    ['Kerala', 'Tamil Nadu', 'Karnataka', 'Puducherry', 'Andhra Pradesh', 'Telangana'],
  ],
  ...[...new Set(DESTINATIONS.map(({ state }) => state))].map((state) => [state, [state]] as const),
];

const placesIn = (states: readonly string[]) =>
  DESTINATIONS.filter(({ state }) => states.includes(state)).map(({ id }) => id);

/** "Katra and Vaishno Devi" is also found as "Katra", and "Spiti Valley" as "Spiti". */
const namesOf = ({ id, name }: Place) => [
  name,
  ...name.split(' and '),
  id.replaceAll('-', ' '),
  ...otherNamesOf(id),
];

/** Long names first, so "Jammu and Kashmir" is not read as "Kashmir". */
const NAMES: readonly (Named & { pattern: RegExp })[] = [
  ...DESTINATIONS.flatMap((place) =>
    [...new Set(namesOf(place).map((name) => name.toLowerCase()))].map((typed) => ({
      typed,
      name: place.name,
      places: [place.id],
    })),
  ),
  ...REGIONS.map(([name, states]) => ({
    typed: name.toLowerCase(),
    name,
    places: placesIn(states),
  })),
]
  .sort((a, b) => b.typed.length - a.typed.length)
  .map(({ typed, ...named }) => ({ ...named, pattern: new RegExp(`\\b${typed}\\b`, 'g') }));

/** Is every word in "goa, kochi or " part of a name? Then the "not" in front counts for all. */
const isAllNames = (text = '') =>
  (text.match(/[a-z]+/g) ?? [])
    .filter((word) => word !== 'and' && word !== 'or')
    .every((word) => NAMES.some(({ pattern }) => pattern.source.includes(word)));

type Relation = 'wanted' | 'without' | 'similar';
function relationOf(before: string, after: string): Relation {
  const isKnown = [KNOWN_BEFORE.exec(before), KNOWN_AFTER.exec(after)].some(
    (found) => found && isAllNames(found[1]),
  );
  if (isKnown) return 'without';
  return LIKE_BEFORE.test(before) || LIKE_AFTER.test(after) ? 'similar' : 'wanted';
}

function readNames(text: string): Record<Relation, Named[]> & { rest: string } {
  const found: Record<Relation, Named[]> = { wanted: [], without: [], similar: [] };
  let rest = text;
  for (const { name, places, pattern } of NAMES) {
    for (const match of rest.matchAll(pattern)) {
      const end = match.index + match[0].length;
      const list = found[relationOf(text.slice(0, match.index), text.slice(end))];
      if (!list.some((item) => item.name === name)) list.push({ name, places });
      // The same length, so that the positions in the text stay the same.
      rest = rest.slice(0, match.index) + '_'.repeat(match[0].length) + rest.slice(end);
    }
  }
  return { ...found, rest };
}

/** What "something like Goa" means: the two things that Goa is best at. */
function bestSides({ places }: Named): Interest[] {
  const place = DESTINATIONS.find(({ id }) => id === places[0]);
  const offers = Object.entries(place?.offers ?? {}) as [Interest, readonly [number, string]][];
  return offers
    .sort(([, [a]], [, [b]]) => b - a)
    .slice(0, 2)
    .map(([interest]) => interest);
}

/** "Krishna" keeps its capital, but not a word that only starts the sentence. */
function asWritten(typed: string, wish: string): string {
  const found = new RegExp(`\\b${typed}\\b`, 'i').exec(wish);
  return found && found.index > 0 ? found[0] : typed;
}

const isNegative = (text: string, start: number, end: number) =>
  NOT_BEFORE.test(text.slice(0, start)) || NOT_AFTER.test(text.slice(end));

function read(wish: string): Wish {
  const text = wish
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.;:!?()\n]+/g, ' , ');
  const likes = new Set<Interest>();
  const dislikes = new Set<Interest>();
  const { wanted, without, similar, rest } = readNames(text);
  // What the patterns below understand is no word to look for.
  let positive = [OWN_CAR, EASY, COOL, WARM].reduce(
    (left, pattern) => left.replace(pattern, ' '),
    rest.replace(/\b(?:without (?:a )?visa|no visa)\b/g, 'visa free'),
  );
  for (const [interest, pattern] of MEANINGS) {
    for (const found of rest.matchAll(pattern)) {
      const end = found.index + found[0].length;
      // "not crowded" has its own "not".
      const isNot = interest !== 'quiet' && isNegative(rest, found.index, end);
      (isNot ? dislikes : likes).add(interest);
      // "No crowds" is no wish for places with "crowds" in their texts.
      if (isNot || interest === 'quiet') positive = positive.replace(found[0], ' ');
    }
  }
  for (const interest of dislikes) likes.delete(interest);
  for (const interest of similar.flatMap(bestSides)) {
    const isAgainst = interest === 'lively' && likes.has('quiet');
    if (!dislikes.has(interest) && !isAgainst) likes.add(interest);
  }

  return {
    likes: [...likes],
    dislikes: [...dislikes],
    company: COMPANY_WORDS.find(([, pattern]) => pattern.test(text))?.[0] ?? null,
    words: readWords(positive).map(({ word, typed }) => ({ word, typed: asWritten(typed, wish) })),
    avoid: OWN_CAR.test(text)
      ? ['flight', 'train', 'bus', 'taxi']
      : NO_FLIGHT.test(text)
        ? ['flight']
        : [],
    wanted,
    without: [...without, ...similar],
    isEasy: EASY.test(text),
    temperature: COOL.test(text) ? 'cool' : WARM.test(text) ? 'warm' : null,
  };
}

/** The same text is read again for every change of the plan. */
let last: { text: string; wish: Wish } | null = null;
export function readWish(text: string): Wish {
  if (last?.text !== text) last = { text, wish: read(text) };
  return last.wish;
}

/** What the app understood: "tigers, no flights and not Goa". Empty when it understood nothing. */
export function understoodText(text: string): string {
  const { likes, dislikes, words, avoid, wanted, without, isEasy, temperature } = readWish(text);
  return listText([
    ...wanted.map(({ name }) => t(name)),
    ...likes.map((like) => likesText([like])),
    ...words.map(({ typed }) => typed),
    ...(temperature ? [t(`${temperature} weather`)] : []),
    ...(isEasy ? [t('little walking')] : []),
    ...dislikes.map((dislike) => t('no {what}', { what: likesText([dislike]) })),
    ...(avoid.length > 1
      ? [t(MODE_NAMES.car)]
      : avoid.map((mode) => t('no {what}', { what: t(`${MODE_NAMES[mode]}s`) }))),
    ...without.map(({ name }) => t('not {place}', { place: t(name) })),
  ]);
}
