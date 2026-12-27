/**
 * npm run photos. Makes assets/photos and src/data/photos.ts from the list in photos.json.
 *
 * Every photo is from Wikimedia Commons. The script asks there for the photographer and the
 * licence, and stops when a licence does not allow an app to use the photo.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import sharp from 'sharp';

interface Item {
  /** The id of a place, or "goa-1" for the first thing to see there. */
  id: string;
  file: string;
  /** What the photo shows. */
  alt?: string;
  /** Only for something to see. */
  name?: string;
  about?: string;
  /** The part to keep when the edges are cut off. */
  keep?: 'top' | 'bottom' | 'left' | 'right';
  /** The name of the photographer, when Commons has it inside a longer text. */
  by?: string;
}

const ROOT = resolve(__dirname, '..');
const FOLDER = join(ROOT, 'assets/photos');
/** Kept, so another run only downloads what is new. */
const CACHE = join(ROOT, 'node_modules/.cache/photos');
const items: Item[] = JSON.parse(readFileSync(join(ROOT, 'scripts/photos.json'), 'utf8'));

/** Licences that let an app show the photo when it names the photographer. */
const ALLOWED = /^(CC BY(-SA)? \d\.\d|CC0|Public domain)/i;
const HEADERS = { 'User-Agent': 'photo-build-script/1.0' };
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function get(url: string): Promise<Response> {
  for (let tries = 0; tries < 6; tries += 1) {
    // No answer at all, like a lost connection, is worth another try too.
    const response = await fetch(url, { headers: HEADERS }).catch(() => null);
    if (response?.ok) return response;
    if (response && response.status !== 429 && response.status < 500) break;
    await wait(3000 * (tries + 1));
  }
  throw new Error(`No answer from ${url}`);
}

interface Info {
  thumburl: string;
  descriptionurl: string;
  extmetadata: Record<string, { value: string } | undefined>;
}

async function findInfo(files: readonly string[]): Promise<Map<string, Info>> {
  const query = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    titles: files.map((file) => `File:${file}`).join('|'),
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: '1920',
    iiextmetadatafilter: 'LicenseShortName|Artist|Attribution',
  });
  const answer = await (await get(`https://commons.wikimedia.org/w/api.php?${query}`)).json();
  const pages: { title: string; imageinfo?: Info[] }[] = answer.query.pages;
  return new Map(
    pages.flatMap(({ title, imageinfo }) =>
      imageinfo ? [[title.replace(/^File:/, ''), imageinfo[0]] as const] : [],
    ),
  );
}

async function download(file: string, url: string): Promise<Buffer> {
  const path = join(CACHE, encodeURIComponent(file).slice(-200));
  if (!existsSync(path)) {
    writeFileSync(path, Buffer.from(await (await get(url)).arrayBuffer()));
  }
  return readFileSync(path);
}

const plain = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

async function save(image: Buffer, name: string, width: number, height: number, keep = 'centre') {
  await sharp(image)
    .rotate()
    .resize(width, height, { fit: 'cover', position: keep })
    .webp({ quality: 50, effort: 6 })
    .toFile(join(FOLDER, `${name}.webp`));
}

const isSight = ({ id }: Item) => /-\d$/.test(id);
const text = (value: string) => JSON.stringify(value);

async function main() {
  const infos = new Map<string, Info>();
  const files = [...new Set(items.map(({ file }) => file))];
  for (let start = 0; start < files.length; start += 25) {
    for (const [file, info] of await findInfo(files.slice(start, start + 25)))
      infos.set(file, info);
  }

  const problems: string[] = [];
  const credits = new Map<string, { by: string; license: string; page: string }>();
  for (const { file, by } of items) {
    const info = infos.get(file);
    const license = info?.extmetadata.LicenseShortName?.value ?? '';
    const artist = by ?? plain(info?.extmetadata.Artist?.value ?? '');
    if (!info) problems.push(`Not found: ${file}`);
    else if (!ALLOWED.test(license)) problems.push(`Licence "${license}": ${file}`);
    else if (!artist || artist.length > 40) problems.push(`Photographer "${artist}": ${file}`);
    else credits.set(file, { by: artist, license, page: info.descriptionurl });
  }
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }

  mkdirSync(FOLDER, { recursive: true });
  mkdirSync(CACHE, { recursive: true });
  const made = new Set<string>();
  const tints = new Map<string, string>();
  const waiting = [...items];
  async function work() {
    for (let item = waiting.shift(); item; item = waiting.shift()) {
      const { id, file, keep } = item;
      const image = await download(file, infos.get(file)!.thumburl);
      if (isSight(item)) {
        await save(image, id, 520, 390, keep);
      } else {
        await save(image, id, 640, 427, keep);
        await save(image, `${id}-large`, 1280, 720, keep);
        made.add(`${id}-large.webp`);
      }
      made.add(`${id}.webp`);
      const { r, g, b } = (await sharp(image).stats()).dominant;
      const parts = [r, g, b].map((part) => part.toString(16).padStart(2, '0'));
      tints.set(id, `#${parts.join('')}`);
      console.log(id, credits.get(file)!.by, credits.get(file)!.license);
    }
  }
  await Promise.all([work(), work(), work(), work()]);
  for (const file of readdirSync(FOLDER)) if (!made.has(file)) rmSync(join(FOLDER, file));

  const photo = (item: Item) => {
    const { by, license, page } = credits.get(item.file)!;
    const parts = [
      `small: require('../../assets/photos/${item.id}.webp')`,
      ...(isSight(item) ? [] : [`large: require('../../assets/photos/${item.id}-large.webp')`]),
      `alt: ${text(item.alt ?? item.name ?? '')}`,
      `tint: ${text(tints.get(item.id)!)}`,
      `by: ${text(by)}`,
      `license: ${text(license)}`,
      `page: ${text(page)}`,
    ];
    return `{ ${parts.join(', ')} }`;
  };
  const heroes = items.filter((item) => !isSight(item));
  const sightsOf = (id: string) =>
    items.filter((item) => isSight(item) && item.id.slice(0, -2) === id);

  writeFileSync(
    join(ROOT, 'src/data/photos.ts'),
    `/* Made by scripts/photos.ts from scripts/photos.json. Do not edit it by hand. */

export interface Photo {
  small: number;
  /** For a photo as wide as the page. */
  large?: number;
  /** What the photo shows. */
  alt: string;
  /** The main colour, until the photo is there. */
  tint: string;
  by: string;
  license: string;
  page: string;
}

export interface Sight {
  name: string;
  about: string;
  photo: Photo;
}

export const PLACE_PHOTOS: Record<string, Photo> = {
${heroes.map((item) => `${text(item.id)}: ${photo(item)},`).join('\n')}
};

export const SIGHTS: Record<string, readonly Sight[]> = {
${heroes
  .map(
    ({ id }) =>
      `${text(id)}: [${sightsOf(id)
        .map(
          (item) =>
            `{ name: ${text(item.name!)}, about: ${text(item.about!)}, photo: ${photo(item)} }`,
        )
        .join(', ')}],`,
  )
  .join('\n')}
};
`,
  );
  console.log(`${heroes.length} places, ${items.length - heroes.length} things to see`);
}

main();
