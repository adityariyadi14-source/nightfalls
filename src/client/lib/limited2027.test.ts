import { describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const C = await import('./cosmetics');
const { setPrefs } = await import('./prefs');
const at = (s: string) => Date.parse(s);

describe('Profiler and Deep Cover limited banners in 2027', () => {
  it('run on their dates and sit in their own WISH tabs', () => {
    const want: [string, string, string, string][] = [['train', 'pf', '2027-01-22', '2027-02-05'], ['library', 'pf', '2027-02-22', '2027-03-15'], ['origami', 'dc', '2027-01-28', '2027-02-07'], ['clockwork', 'dc', '2027-04-05', '2027-04-26']];
    for (const [id, tab, from, to] of want) {
      const b = C.BANNERS.find((x) => x.id === id)!;
      expect(C.bannerOpen(b, at(`${from}T00:00:00+07:00`) - 1)).toBe(false);
      expect(C.bannerOpen(b, at(`${from}T00:00:00+07:00`))).toBe(true);
      expect(C.bannerOpen(b, at(`${to}T00:00:00+07:00`))).toBe(false);
      expect(C.WISH_GAMES.find((g) => g.id === tab)!.banners).toContain(id);
    }
  });
  it('Profiler banners: one Mythical with its own C2/C4/C6, two Legendaries and three Epics, every emblem new', () => {
    const arts = new Set<string>();
    for (const id of ['train', 'library']) {
      const f = C.BANNERS.find((b) => b.id === id)!.featured.map((k) => C.itemById(k)!);
      expect(f.map((x) => x.rarity)).toEqual(['mythical', 'legendary', 'legendary', 'epic', 'epic', 'epic']);
      expect(f[0].clue!.frame).toBeTruthy();
      expect(f[0].clue!.cons).toBeTruthy();
      for (const x of f) { expect(x.slot).toBe('clue'); arts.add(x.clue!.art); }
      expect(C.fateFor(id as any)).toBe('lens');
    }
    expect(arts.size).toBe(12);
  });
  it('Deep Cover banners: two Mythicals, two Legendaries and four Epics, each Mythical and Legendary its own shape', () => {
    for (const id of ['origami', 'clockwork']) {
      const f = C.BANNERS.find((b) => b.id === id)!.featured.map((k) => C.itemById(k)!);
      expect(f.map((x) => x.rarity)).toEqual(['mythical', 'mythical', 'legendary', 'legendary', 'epic', 'epic', 'epic', 'epic']);
      expect(new Set(f.slice(0, 4).map((x) => x.moth!.shape)).size).toBe(4);
      expect(new Set(f.slice(4).map((x) => x.moth!.acc)).size).toBe(4);
      expect(C.fateFor(id as any)).toBe('luna');
    }
  });
  it('a won 50/50 gives one of the banner’s own Mythicals, a lost one a standard Mythical of the same game', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    for (const [id, when, field, myths] of [['train', '2027-01-25T12:00:00+07:00', 'lensShards', ['clue-sleeper']], ['origami', '2027-02-01T12:00:00+07:00', 'lunaShards', ['moth-crane', 'moth-paperfox']]] as const) {
      let seed = 5;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ [field]: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined } as any);
      vi.setSystemTime(at(when));
      const got = Array.from({ length: 300 }, () => C.pull(10, id, rng)!).flat();
      const slot = C.BANNERS.find((b) => b.id === id)!.slot;
      expect(got.every((r) => C.slotOf(r.frame) === slot)).toBe(true);
      expect([...new Set(got.filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id))].sort()).toEqual([...myths]);
      expect(got.some((r) => r.lost)).toBe(true);
    }
    vi.useRealTimers();
  });
});
