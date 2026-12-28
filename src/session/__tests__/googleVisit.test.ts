import { prepareVisit, takeVisit } from '../googleVisit';

const mockApi = jest.fn();
jest.mock('@/lib/api', () => ({ api: (...args: unknown[]) => mockApi(...args) }));
jest.mock('../google', () => ({ getReturnTo: () => 'fareway:///google' }));

const MINUTE = 60_000;

describe('a visit to Google', () => {
  beforeEach(async () => {
    let count = 0;
    mockApi.mockReset().mockImplementation(async () => ({ url: `google-${++count}`, secret: 's' }));
    await takeVisit();
    mockApi.mockClear();
  });

  it('is asked for once before the tap, and the tap uses it', async () => {
    const early = await prepareVisit(0);
    expect(await prepareVisit(MINUTE)).toBe(early);
    expect(await takeVisit(2 * MINUTE)).toBe(early);
    expect(mockApi).toHaveBeenCalledTimes(1);
    expect(mockApi).toHaveBeenCalledWith('/api/auth/google', {
      body: { returnTo: 'fareway:///google' },
    });
  });

  it('is new for the next tap, and after half an hour', async () => {
    const first = await takeVisit(0);
    const second = await prepareVisit(0);
    expect(second.url).not.toBe(first.url);
    expect((await takeVisit(31 * MINUTE)).url).not.toBe(second.url);
  });

  it('is asked for again when the first try had no connection', async () => {
    mockApi.mockRejectedValueOnce(new Error('No connection'));
    await expect(prepareVisit(0)).rejects.toThrow('No connection');
    expect((await takeVisit(1)).url).toMatch(/^google-/);
  });
});
