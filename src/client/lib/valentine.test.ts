import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const V = await import('./valentine');
const { BANNERS, bannerOpen, itemById, wallet, consOf, WISH_GAMES } = await import('./cosmetics');
const { setPrefs } = await import('./prefs');
const at = (s: string) => Date.parse(s);

const fresh = () => setPrefs({ valentine: { opened: [], chocs: 0, bought: [] }, owned: [], cons: {}, frame: undefined, cardSkin: undefined } as any);

describe("Valentine's Week", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); fresh(); });
  afterAll(() => vi.useRealTimers());
  it('runs from 7 February to the end of 15 February, letters 1..7 from 8 to 14 February', () => {
    expect(V.vdayOn(at('2027-02-06T23:59:00+07:00'))).toBe(false);
    expect(V.vdayOn(at('2027-02-07T00:00:00+07:00'))).toBe(true);
    expect(V.vdayToday(at('2027-02-07T20:00:00+07:00'))).toBe(0);
    expect(V.vdayToday(at('2027-02-08T00:00:00+07:00'))).toBe(1);
    expect(V.vdayToday(at('2027-02-14T23:00:00+07:00'))).toBe(7);
    expect(V.vdayToday(at('2027-02-15T12:00:00+07:00'))).toBe(0);
    expect(V.vdayOn(at('2027-02-15T23:59:00+07:00'))).toBe(true);
    expect(V.vdayOn(at('2027-02-16T00:00:00+07:00'))).toBe(false);
    expect(V.daysToVday(at('2027-02-10T09:00:00+07:00'))).toBe(4);
  });
  it('opens today’s letter once; letter 4 gives the Satin Bow and letter 7 the Eternal Rose Moon', () => {
    vi.setSystemTime(at('2027-02-11T09:00:00+07:00'));
    expect(V.letterClaimable()).toBe(true);
    expect(V.openLetter()!.item).toBe('vday-ribbon');
    expect(wallet().owned).toContain('vday-ribbon');
    expect(V.openLetter()).toBeNull();
    vi.setSystemTime(at('2027-02-14T09:00:00+07:00'));
    expect(V.openLetter()!.item).toBe('vday-rosemoon');
    expect(itemById('vday-rosemoon')!.rarity).toBe('eternal');
  });
  it('the chocolate box opens once a day: 24 on the first day, 30 on Valentine’s Day', () => {
    vi.setSystemTime(at('2027-02-07T10:00:00+07:00'));
    expect(V.openBox()).toBe(24);
    expect(V.openBox()).toBe(0);
    vi.setSystemTime(at('2027-02-10T10:00:00+07:00'));
    expect(V.openBox(() => 0.99)).toBe(16);
    vi.setSystemTime(at('2027-02-14T10:00:00+07:00'));
    expect(V.openBox()).toBe(30);
    expect(V.vdayState().chocs).toBe(70);
  });
  it('games pay chocolates, half again in a Valentine’s Night skin, and nothing after the week', () => {
    vi.setSystemTime(at('2027-02-12T10:00:00+07:00'));
    expect(V.chocsForGame('mafia')).toBe(5);
    setPrefs({ cardSkin: 'card-vday' } as any);
    expect(V.chocsForGame('mafia')).toBe(8);
    expect(V.chocsForGame('uc')).toBe(5);
    vi.setSystemTime(at('2027-02-17T10:00:00+07:00'));
    expect(V.chocsForGame('mafia')).toBe(0);
  });
  it('the shop sells its frames once and lights their constellations with chocolates', () => {
    vi.setSystemTime(at('2027-02-12T10:00:00+07:00'));
    V.addChocs(1000);
    const lock = V.VDAY_SHOP.find((it) => it.id === 'vday-lock')!;
    expect(V.buyVday(lock)).toBeNull();
    expect(V.buyVday(lock)).toBe('You already have it.');
    expect(V.buyVdayCons(lock)).toBeNull();
    expect(consOf('vday-lock')).toBe(1);
    for (const it of V.VDAY_SHOP.filter((x) => x.item)) expect(['special', 'eternal']).toContain(itemById(it.item)!.rarity);
  });
  it('the WISH banner has no frames: Mythicals for Deep Cover and Profiler, a Legendary for every other game', () => {
    const b = BANNERS.find((x) => x.id === 'valentine')!;
    expect(b.slots).not.toContain('frame');
    const f = b.featured.map((id) => itemById(id)!);
    expect(f.filter((x) => x.rarity === 'mythical').map((x) => x.slot).sort()).toEqual(['clue', 'moth']);
    expect(f.filter((x) => x.rarity === 'legendary').map((x) => x.slot).sort()).toEqual(['card', 'casefile', 'dossier', 'polaroid', 'sketchbook']);
    expect(bannerOpen(b, at('2027-02-06T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(b, at('2027-02-07T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(b, at('2027-02-21T00:00:00+07:00'))).toBe(false);
    for (const g of WISH_GAMES.filter((x) => x.id !== 'profile' && x.id !== 'nc')) expect(g.banners).toContain('valentine'); // Night Cipher came after Valentine's Night was drawn
    expect(WISH_GAMES.find((x) => x.id === 'profile')!.banners).not.toContain('valentine');
  });
  it('a won 50/50 is one of its two Mythicals, and no frame ever drops', async () => {
    const { pull, slotOf } = await import('./cosmetics');
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined, luckyAt: undefined, luckyDone: undefined } as any);
    vi.setSystemTime(at('2027-02-10T12:00:00+07:00'));
    const got = Array.from({ length: 300 }, () => pull(10, 'valentine', rng) ?? []).flat();
    expect(got.length).toBeGreaterThan(0);
    expect(got.some((r) => slotOf(r.frame) === 'frame')).toBe(false);
    expect([...new Set(got.filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id))].sort()).toEqual(['clue-vday', 'moth-vday']);
  });
});

describe('banners with no frames in them', () => {
  it('a lost 50/50 on Rainy Season or Valentine’s Night still gives a Mythical of one of its own games', async () => {
    const { pull, slotOf, BANNERS } = await import('./cosmetics');
    vi.useFakeTimers({ toFake: ['Date'] });
    for (const [id, when] of [['valentine', '2027-02-10T12:00:00+07:00'], ['monsoon', '2027-01-05T12:00:00+07:00']] as const) {
      const slots = BANNERS.find((b) => b.id === id)!.slots!;
      let seed = 11;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined } as any);
      vi.setSystemTime(at(when));
      const got = Array.from({ length: 300 }, () => pull(10, id, rng)!).flat();
      const lost = got.filter((r) => r.lost);
      expect(lost.length).toBeGreaterThan(0);
      expect(got.every((r) => slots.includes(slotOf(r.frame)))).toBe(true);
    }
    vi.useRealTimers();
  });
});
