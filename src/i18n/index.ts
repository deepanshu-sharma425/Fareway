/**
 * The texts of the app are written in English in the code. t() finds the Hindi one, with the English
 * text as the key, so a missing translation shows English and never an empty space. The server always
 * speaks English, and the app translates its messages.
 */

export type Language = 'en' | 'hi';
type Dictionary = Readonly<Record<string, string>>;

let current: Language = 'en';
let dictionary: Dictionary = {};

/** Only language.ts calls this. */
export function setTexts(language: Language, texts: Dictionary) {
  current = language;
  dictionary = texts;
}

export const isHindi = () => current === 'hi';

/** t('{count} days there', { count: 3 }) */
export function t(text: string, values?: Readonly<Record<string, string | number>>): string {
  const found = dictionary[text] ?? text;
  if (!values) return found;
  return found.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
}
