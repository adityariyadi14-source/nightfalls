import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const x = await import('./xmas');
const { setPrefs } = await import('./prefs');

describe('the daily Christmas jobs', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 8, 12)); setPrefs({ xmas: { advent: [], candy: 0, found: {}, bought: [] } } as any); });
  afterAll(() => vi.useRealTimers());
  it('Sleigh Run pays up to the cap, three rounds a day', () => {
    expect(x.finishRun(40)).toBe(x.RUN_CAP);
    expect(x.finishRun(7)).toBe(7);
    expect(x.finishRun(3)).toBe(3);
    expect(x.runsLeft()).toBe(0);
    expect(x.finishRun(10)).toBe(0);
    expect(x.xmasState().candy).toBe(x.RUN_CAP + 10);
    expect(x.xmasState().best).toBe(40);
    vi.setSystemTime(new Date(2026, 11, 9, 9));
    expect(x.runsLeft()).toBe(x.RUNS_PER_DAY);
  });
  it('Santa’s list pays each finished job once, with a bonus for the full list', () => {
    expect(x.claimJob('game')).toBe(0);
    x.candyForGame();
    x.claimAdvent();
    x.openPresent();
    x.finishRun(0);
    const before = x.xmasState().candy;
    const paid = ['door', 'present', 'game', 'run'].map((id) => x.claimJob(id));
    expect(paid.slice(0, 3)).toEqual([8, 8, 12]);
    expect(paid[3]).toBe(8 + x.LIST_BONUS);
    expect(x.claimJob('game')).toBe(0);
    expect(x.xmasState().candy).toBe(before + 36 + x.LIST_BONUS);
  });
  it('after Christmas Day the list has no door job', () => {
    vi.setSystemTime(new Date(2026, 11, 27, 12));
    expect(x.santaList().map((j) => j.id)).not.toContain('door');
  });
});
