import { keepPage, linkedPage, takePage } from '../linkedPage';

const mockStored = new Map<string, string>();
jest.mock('../storage', () => ({
  load: async (key: string) => mockStored.get(key) ?? null,
  save: async (key: string, value: string | null) => {
    if (value === null) mockStored.delete(key);
    else mockStored.set(key, value);
  },
}));

describe('the page of a link', () => {
  it('finds a trip in a web address and in an app address', () => {
    expect(linkedPage('https://fareway.expo.app/trip?to=goa&days=5')).toBe('/trip?to=goa&days=5');
    expect(linkedPage('http://localhost:8081/picks?from=delhi')).toBe('/picks?from=delhi');
    expect(linkedPage('fareway://routes?from=delhi&to=goa')).toBe('/routes?from=delhi&to=goa');
    expect(linkedPage('fareway:///trip?to=goa')).toBe('/trip?to=goa');
  });

  it('leaves out everything else', () => {
    for (const url of [
      null,
      '',
      'https://fareway.expo.app/',
      'https://fareway.expo.app/sign-in?google=failed',
      'https://fareway.expo.app/google?code=abc',
      'https://fareway.expo.app/together?id=abc',
      'https://fareway.expo.app/x/trip?to=goa',
      'https://fareway.expo.app/?next=/trip?to=goa',
    ])
      expect(linkedPage(url)).toBeNull();
  });
});

describe('a kept page', () => {
  it('comes back once', async () => {
    await keepPage('/trip?to=goa');
    expect(await takePage()).toBe('/trip?to=goa');
    expect(await takePage()).toBeNull();
  });

  it('is gone after half an hour', async () => {
    await keepPage('/trip?to=goa', 0);
    expect(await takePage(31 * 60_000)).toBeNull();
    expect(await takePage(0)).toBeNull();
  });
});
