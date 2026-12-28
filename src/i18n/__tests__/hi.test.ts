import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

import { CITIES, getNetwork, network } from '@/data/network';
import { SIGHTS } from '@/data/photos';
import { VISITS } from '@/data/visits';
import { findDestinations, searchCities } from '@/lib/cities';
import { DESTINATIONS, labelText } from '@/lib/trip';

import { hi } from '../hi';
import { setTexts, t } from '../index';

/** Names of props and fields that hold a text for people. */
const TEXT_FIELDS = new Set(
  (
    'label title text name detail inSentence placeholder hint accessibilityLabel closedReason ' +
    'message subtitle note'
  ).split(' '),
);
/** Not texts of the app: routes, icons and other values that share a name with these fields. */
const CODE = /^[a-z(][\w()-]*$/;
/** Written for the log of the server. */
const FOR_US = [/\.env\.local/, /README/, /^Unknown/, /^Sender/];

const filesIn = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : filesIn(path);
    return /\.tsx?$/.test(path) ? [path] : [];
  });

/** The texts that a piece of code can give: 'a', and both of (x ? 'a' : 'b'). */
function textsOf(node: ts.Node): string[] {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isConditionalExpression(node))
    return [...textsOf(node.whenTrue), ...textsOf(node.whenFalse)];
  if (ts.isBinaryExpression(node)) return [...textsOf(node.left), ...textsOf(node.right)];
  if (ts.isParenthesizedExpression(node)) return textsOf(node.expression);
  return [];
}

/** Every English text in the code that people can see. */
function textsInCode(): Set<string> {
  const found = new Set<string>();
  const add = (texts: string[], isSurelyText = false) => {
    for (const text of texts.map((item) => item.replace(/\s+/g, ' ').trim()))
      if (/[a-z]{2}/i.test(text) && (isSurelyText || !CODE.test(text))) found.add(text);
  };
  const read = (node: ts.Node) => {
    if (ts.isJsxText(node)) add([node.text], true);
    if (ts.isJsxAttribute(node) && TEXT_FIELDS.has(node.name.getText())) {
      const value = node.initializer;
      if (value && ts.isStringLiteral(value)) add([value.text]);
      if (value && ts.isJsxExpression(value) && value.expression) add(textsOf(value.expression));
    }
    if (ts.isPropertyAssignment(node) && TEXT_FIELDS.has(node.name.getText()))
      add(textsOf(node.initializer));
    if (ts.isCallExpression(node)) {
      const name = node.expression.getText();
      if (name === 't') add(textsOf(node.arguments[0]), true);
      // The answers of the server when something is wrong.
      if (/^(fail|problem|refuse|errorResponse)$/.test(name)) add(node.arguments.flatMap(textsOf));
    }
    ts.forEachChild(node, read);
  };
  for (const folder of ['app', 'components', 'engine', 'lib', 'session', 'saved'])
    for (const file of filesIn(join('src', folder))) {
      const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
      read(
        ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, kind),
      );
    }
  return found;
}

const isMissing = (text: string) => !(text in hi) && !FOR_US.some((pattern) => pattern.test(text));

describe('the Hindi texts', () => {
  afterEach(() => setTexts('en', {}));

  it('has every text that stands in the code', () => {
    const texts = [...textsInCode()];
    expect(texts.length).toBeGreaterThan(300);
    expect(texts.filter(isMissing)).toEqual([]);
  });

  it('has everything about every place', () => {
    const texts = network.places.flatMap((place) => [
      place.name,
      place.state,
      place.about,
      place.careful,
      place.children,
      place.closed?.why,
      place.once?.what,
      place.entry?.rule,
      ...Object.values(place.offers ?? {}).map((offer) => offer?.[1]),
      ...(VISITS[place.id] ?? []).map(({ what }) => what),
      ...(SIGHTS[place.id] ?? []).flatMap(({ name, about }) => [name, about]),
    ]);
    expect([...new Set(texts)].filter((text) => text && isMissing(text))).toEqual([]);
  });

  it('has every way to travel, every reason for a closed road, and the largest cities', () => {
    const { connections } = getNetwork('jaipur');
    const reasons = connections.map(({ closedReason }) => closedReason);
    expect([...new Set(reasons)].filter((text) => text && isMissing(text))).toEqual([]);
    setTexts('hi', hi);
    const labels = ['jaipur', 'gorakhpur', 'shillong', 'kochi', 'latur'].flatMap((from) =>
      getNetwork(from).connections.map(({ label }) => labelText(label)),
    );
    const withoutShortNames = (text: string) =>
      text.replace(/\b(AC|3AC|2AC|HRTC|RSRTC|JKSRTC|DTC)\b/g, '');
    expect([...new Set(labels)].filter((text) => /[a-z]/i.test(withoutShortNames(text)))).toEqual(
      [],
    );
    const large = CITIES.slice(0, 20).map(({ place }) => place.name);
    expect(large.filter(isMissing)).toEqual([]);
    expect([...new Set(CITIES.map(({ place }) => place.state))].filter(isMissing)).toEqual([]);
  });

  it('keeps every value of the English text', () => {
    const valuesIn = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    const wrong = Object.entries(hi).filter(([en, text]) => valuesIn(en) !== valuesIn(text));
    expect(wrong).toEqual([]);
    expect(Object.values(hi).filter((text) => text.trim() === '')).toEqual([]);
  });

  it('puts the values in, and shows English when a text is missing', () => {
    setTexts('hi', hi);
    expect(t('{price} left', { price: '₹500' })).toBe('₹500 बचेंगे');
    expect(t('Nobody wrote this yet')).toBe('Nobody wrote this yet');
    expect(labelText('Economy flight from Lucknow')).toBe('लखनऊ से इकॉनमी फ़्लाइट');
    setTexts('en', {});
    expect(labelText('Economy flight from Lucknow')).toBe('Economy flight from Lucknow');
  });

  it('finds places by their Hindi names, with or without the dots', () => {
    setTexts('hi', hi);
    const cities = (text: string) => searchCities(text).map(({ name }) => name);
    expect(cities('कानपुर')).toEqual(['Kanpur']);
    expect(cities('गाजियाबाद')).toEqual(['Ghaziabad']);
    expect(cities('राची')).toEqual([]);
    expect(cities('रांची')).toEqual(['Ranchi']);
    expect(cities('बनारस')).toEqual(['Varanasi']);
    expect(cities('kanpur')[0]).toBe('Kanpur');
    const goals = (text: string) => findDestinations(text, DESTINATIONS).map(({ name }) => name);
    expect(goals('मनाली')).toEqual(['Manali']);
    expect(goals('manali')).toEqual(['Manali']);
    expect(goals('केरल').length).toBeGreaterThan(3);
  });
});
