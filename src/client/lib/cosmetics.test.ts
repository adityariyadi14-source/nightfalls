import { beforeEach, describe, expect, it } from 'vitest';

// a tiny in-memory localStorage so prefs work under node
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const { pull, itemById, slotOf } = await import('./cosmetics');
const { setPrefs } = await import('./prefs');

describe('Owl’s Vigil, the limited Luna banner', () => {
  beforeEach(() => setPrefs({ lunaShards: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {} } as any));
  it('only ever drops Luna skins, and its Mythicals are the owl or a standard Luna one', () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 300 }, () => pull(10, 'vigil', rng)!).flat();
    expect(got.every((r) => slotOf(r.frame) === 'moth')).toBe(true);
    const myth = got.filter((r) => r.frame.rarity === 'mythical');
    expect(myth.length).toBeGreaterThan(0);
    expect(myth.some((r) => r.frame.id === 'moth-owl')).toBe(true);
    expect(got.some((r) => r.frame.id === 'moth-firefly')).toBe(true);
  });
  it('the standard Luna banner never gives the limited skins', () => {
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 300 }, () => pull(10, 'luna', rng)!).flat();
    expect(got.some((r) => r.frame.id === 'moth-owl' || r.frame.id === 'moth-firefly')).toBe(false);
    expect(itemById('moth-owl')?.moth?.shape).toBe('owl');
  });
});
