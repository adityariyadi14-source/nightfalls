import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const L = await import('./lantern');
const { BANNERS, bannerOpen, pull, wallet, consOf } = await import('./cosmetics');
const { setPrefs } = await import('./prefs');
const at = (s: string) => Date.parse(s);

const fresh = () => setPrefs({ lantern: { lit: [], oranges: 0, bought: [] }, owned: [], cons: {}, frame: undefined } as any);

describe('the Lantern Festival calendar', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); fresh(); });
  afterAll(() => vi.useRealTimers());
  it('runs from 29 January to the end of 21 February, with lanterns 1..15 from Imlek to Cap Go Meh', () => {
    expect(L.lanternOn(at('2027-01-28T23:59:00+07:00'))).toBe(false);
    expect(L.lanternOn(at('2027-01-29T00:00:00+07:00'))).toBe(true);
    expect(L.lanternToday(at('2027-02-05T23:59:00+07:00'))).toBe(0);
    expect(L.daysToImlek(at('2027-02-05T23:59:00+07:00'))).toBe(1);
    expect(L.lanternToday(at('2027-02-06T00:00:00+07:00'))).toBe(1);
    expect(L.lanternToday(at('2027-02-20T12:00:00+07:00'))).toBe(15);
    expect(L.lanternToday(at('2027-02-21T12:00:00+07:00'))).toBe(0);
    expect(L.lanternOn(at('2027-02-21T23:59:00+07:00'))).toBe(true);
    expect(L.lanternOn(at('2027-02-22T00:00:00+07:00'))).toBe(false);
  });
  it('lights today’s lantern once and pays its oranges', () => {
    vi.setSystemTime(at('2027-02-09T10:00:00+07:00')); // lantern 4, the Gold Coin frame
    expect(L.lanternClaimable()).toBe(true);
    const r = L.lightLantern()!;
    expect(r.item).toBe('lny-coin');
    expect(L.lanternState().oranges).toBe(9);
    expect(wallet().owned).toContain('lny-coin');
    expect(L.lightLantern()).toBeNull();
    expect(L.lanternClaimable()).toBe(false);
  });
  it('the last lantern gives the Celestial Lantern Moon', () => {
    expect(L.LANTERNS[14].item).toBe('lny-moon');
    vi.setSystemTime(at('2027-02-20T20:00:00+07:00'));
    L.lightLantern();
    expect(wallet().owned).toContain('lny-moon');
  });
  it('one red envelope a day, 28 oranges on Imlek', () => {
    vi.setSystemTime(at('2027-02-06T09:00:00+07:00'));
    expect(L.openEnvelope()).toBe(28);
    expect(L.envelopeReady()).toBe(false);
    expect(L.openEnvelope()).toBe(0);
    vi.setSystemTime(at('2027-02-07T09:00:00+07:00'));
    const n = L.openEnvelope(() => 0.99);
    expect(n).toBe(18);
    expect(L.lanternState().oranges).toBe(46);
  });
  it('the riddle pays more for the right answer, once a day', () => {
    vi.setSystemTime(at('2027-02-01T09:00:00+07:00'));
    const q = L.riddleToday();
    expect(L.answerRiddle(q.ok)).toBe(L.RIDDLE_RIGHT);
    expect(L.answerRiddle(q.ok)).toBe(0);
    vi.setSystemTime(at('2027-02-02T09:00:00+07:00'));
    const q2 = L.riddleToday();
    expect(q2).not.toBe(q);
    expect(L.answerRiddle((q2.ok + 1) % 3)).toBe(L.RIDDLE_WRONG);
    expect(L.riddleAnswer()?.ok).toBe(false);
  });
  it('every riddle has its right answer among three choices', () => {
    expect(L.RIDDLES.length).toBeGreaterThanOrEqual(L.LANTERN_COUNT);
    for (const r of L.RIDDLES) { expect(r.a).toHaveLength(3); expect(new Set(r.a).size).toBe(3); }
  });
  it('daily wishes pay once each, with a bonus for the full list', () => {
    vi.setSystemTime(at('2027-02-10T12:00:00+07:00'));
    expect(L.claimWish('game')).toBe(0);
    L.lightLantern(); L.openEnvelope(); L.answerRiddle(0); L.orangesForGame('mafia');
    const paid = ['lantern', 'envelope', 'game', 'riddle'].map((id) => L.claimWish(id));
    expect(paid).toEqual([8, 8, 12, 8 + L.WISH_BONUS]);
    expect(L.claimWish('game')).toBe(0);
  });
  it('before Imlek there is no lantern wish', () => {
    vi.setSystemTime(at('2027-02-01T12:00:00+07:00'));
    expect(L.wishList().map((j) => j.id)).not.toContain('lantern');
  });
  it('a game pays 5 oranges, 8 in a Lantern Night skin, nothing outside the event', () => {
    vi.setSystemTime(at('2027-02-10T12:00:00+07:00'));
    expect(L.orangesForGame('mafia')).toBe(5);
    setPrefs({ cardSkin: 'card-lny' } as any);
    expect(L.orangesForGame('mafia')).toBe(8);
    expect(L.orangesForGame('uc')).toBe(5);
    vi.setSystemTime(at('2027-03-01T12:00:00+07:00'));
    expect(L.orangesForGame('mafia')).toBe(0);
  });
  it('the shop sells a frame once, then its six constellations', () => {
    vi.setSystemTime(at('2027-02-10T12:00:00+07:00'));
    const knot = L.LANTERN_SHOP.find((i) => i.id === 'lny-knot')!;
    expect(L.buyLantern(knot)).toBe('Not enough oranges.');
    expect(L.buyLanternCons(knot)).toBe('Buy the frame first.');
    L.addOranges(10000);
    expect(L.buyLantern(knot)).toBeNull();
    expect(wallet().owned).toContain('lny-knot');
    expect(L.buyLantern(knot)).toBe('You already have it.');
    for (let i = 0; i < 6; i++) expect(L.buyLanternCons(knot)).toBeNull();
    expect(consOf('lny-knot')).toBe(6);
    expect(L.buyLanternCons(knot)).toBe('All six stars are lit.');
    const fate = L.LANTERN_SHOP.find((i) => i.id === 'fate')!;
    for (let i = 0; i < 10; i++) expect(L.buyLantern(fate)).toBeNull();
    expect(L.buyLantern(fate)).toBe('Sold out for you.');
  });
});

describe('the Lantern Night WISH banner', () => {
  it('opens and closes with the festival', () => {
    const b = BANNERS.find((x) => x.id === 'lantern')!;
    expect(b.startsAt).toBe(L.LANTERN_STARTS);
    expect(b.endsAt).toBe(L.LANTERN_ENDS);
    expect(bannerOpen(b, at('2027-01-28T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(b, at('2027-01-29T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(b, at('2027-02-22T00:00:00+07:00'))).toBe(false);
  });
  it('gives the picked Mythical on a won 50/50 and never an event-shop frame', () => {
    vi.useFakeTimers({ now: at('2027-02-10T12:00:00+07:00'), toFake: ['Date'] });
    try {
      let seed = 7;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { lantern: 'lny-sky' } } as any);
      const all = Array.from({ length: 300 }, () => pull(10, 'lantern', rng)!).flat();
      const won = all.filter((r) => r.frame.rarity === 'mythical' && !r.lost);
      expect(won.length).toBeGreaterThan(0);
      expect(won.every((r) => r.frame.id === 'lny-sky')).toBe(true);
      expect(all.some((r) => ['special', 'eternal', 'celestial'].includes(r.frame.rarity))).toBe(false);
    } finally { vi.useRealTimers(); }
  });
});
