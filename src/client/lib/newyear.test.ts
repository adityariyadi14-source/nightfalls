import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const N = await import('./newyear');
const { itemById, wallet } = await import('./cosmetics');
const { setPrefs } = await import('./prefs');
const at = (m: number, d: number, h = 12) => new Date(m === 0 ? 2027 : 2026, m, d, h).getTime();

describe('Profiler in the year recap and the achievements', () => {
  it('counts daily cases, the best day, all stars and 5-star days', async () => {
    const { ACHIEVEMENTS, achState } = await import('./progress');
    store.set('nf-profiler-v1', JSON.stringify({
      '2026-12-01': { done: true, chain: ['a'], tries: 1 },
      '2026-12-02': { done: true, chain: ['a', 'b', 'c'], tries: 3, hints: 1 },
      '2026-12-03': { done: true, chain: ['a', 'b'], tries: 4, gaveUp: true },
      '2026-12-04': { done: false, chain: [], tries: 0 }
    }));
    const y = N.yearRecap();
    expect(y.pfDays).toBe(3);
    expect(y.pfBest).toBe(5);
    expect(y.pfStars).toBe(7.5);
    expect(y.pfPerfect).toBe(1);
    const st = (id: string) => achState(ACHIEVEMENTS.find((a) => a.id === id)!);
    expect(st('pf1').done).toBe(true);
    expect(st('pfperfect').done).toBe(true);
    expect(st('pfdays7').v).toBe(3);
    store.delete('nf-profiler-v1');
  });
});

describe('Nine Nights to 2027', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); setPrefs({ ny: {}, owned: [] } as any); });
  afterAll(() => vi.useRealTimers());
  it('opens one rocket a night from 22 to 30 December, and the run-up lasts until midnight on the 31st', () => {
    expect(N.nightsOn(at(11, 21, 23))).toBe(false);
    expect(N.nightsOpen(at(11, 22, 0))).toBe(1);
    expect(N.nightsOpen(at(11, 26))).toBe(5);
    expect(N.nightsOpen(at(11, 30))).toBe(9);
    expect(N.nightsOpen(at(11, 31, 23))).toBe(9);
    expect(N.nightsOn(at(11, 31, 23))).toBe(true);
    expect(N.nightsOn(at(0, 1, 0))).toBe(false);
    expect(N.daysToNewYear(at(11, 22, 8))).toBe(10);
    expect(N.nyEventOn(at(11, 22))).toBe(true);
  });
  it('launches each open rocket once, catches up missed nights, and the ninth gives the Eternal frame', () => {
    vi.setSystemTime(at(11, 24));
    expect(N.rocketsReady()).toBe(3);
    expect(N.launch(4)).toBeNull();
    const coins = wallet().coins;
    expect(N.launch(1)).toEqual({ coins: 150 });
    expect(wallet().coins).toBe(coins + 150);
    expect(N.launch(1)).toBeNull();
    expect(N.rocketsReady()).toBe(2);
    vi.setSystemTime(at(11, 31, 20));
    for (let n = 2; n <= 9; n++) expect(N.launch(n)).not.toBeNull();
    expect(wallet().owned).toContain('ny-nights');
    expect(itemById('ny-nights')!.rarity).toBe('eternal');
    vi.setSystemTime(at(0, 1, 1));
    expect(N.rocketsReady()).toBe(0);
  });
});
