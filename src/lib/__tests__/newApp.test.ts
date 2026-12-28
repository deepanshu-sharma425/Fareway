import { askTomorrow, findNewApp, isNewer, newAppIn } from '../newApp';

const mockStored = new Map<string, string>();
jest.mock('@/session/storage', () => ({
  load: async (key: string) => mockStored.get(key) ?? null,
  save: async (key: string, value: string) => void mockStored.set(key, value),
}));

const FILE =
  'https://github.com/deepanshu-sharma425/Fareway/releases/download/v2.3.0/fareway2.3.0.apk';
/** The parts of the answer of GitHub that matter here. */
const release = (tag: string, file = FILE) => ({
  tag_name: tag,
  assets: [
    { name: 'notes.txt', browser_download_url: 'https://github.com/notes.txt' },
    { name: 'fareway.apk', browser_download_url: file },
  ],
});

describe('comparing two versions', () => {
  it('compares the numbers, not the letters', () => {
    expect(isNewer('2.3.0', '2.2.9')).toBe(true);
    expect(isNewer('2.10.0', '2.9.1')).toBe(true);
    expect(isNewer('3', '2.9.9')).toBe(true);
    expect(isNewer('2.2.1', '2.2')).toBe(true);
    expect(isNewer('2.2.0', '2.2')).toBe(false);
    expect(isNewer('2.2.0', '2.2.0')).toBe(false);
    expect(isNewer('2.1.9', '2.2.0')).toBe(false);
    expect(isNewer('1.9.9', '2.0.0')).toBe(false);
  });
});

describe('the newest file on GitHub', () => {
  it('is offered when it is newer', () => {
    expect(newAppIn(release('v2.3.0'), '2.2.0')).toEqual({ version: '2.3.0', file: FILE });
    expect(newAppIn(release('2.3.0'), '2.2.0')?.version).toBe('2.3.0');
  });

  it('is not offered when it is the same, older, or not usable', () => {
    expect(newAppIn(release('v2.3.0'), '2.3.0')).toBeNull();
    expect(newAppIn(release('v2.3.0'), '2.4.0')).toBeNull();
    expect(newAppIn(release('next'), '2.2.0')).toBeNull();
    expect(newAppIn(release('v2.3.0', 'https://example.com/a.apk'), '2.2.0')).toBeNull();
    expect(newAppIn({ tag_name: 'v2.3.0', assets: [] }, '2.2.0')).toBeNull();
    expect(newAppIn({ message: 'API rate limit exceeded' }, '2.2.0')).toBeNull();
    expect(newAppIn(null, '2.2.0')).toBeNull();
  });
});

describe('asking GitHub', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    mockStored.clear();
    fetchMock.mockReset().mockResolvedValue({ ok: true, json: async () => release('v2.3.0') });
    globalThis.fetch = fetchMock;
  });

  it('finds the new version', async () => {
    expect(await findNewApp('2.2.0')).toEqual({ version: '2.3.0', file: FILE });
  });

  it('waits a day after "Later"', async () => {
    const hour = 60 * 60_000;
    await askTomorrow(0);
    expect(await findNewApp('2.2.0', 23 * hour)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await findNewApp('2.2.0', 25 * hour))?.version).toBe('2.3.0');
  });

  it('says nothing when GitHub refuses', async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => release('v2.3.0') });
    expect(await findNewApp('2.2.0')).toBeNull();
  });
});
