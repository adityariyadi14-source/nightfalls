import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const R = await import('./ramadan');
const { BANNERS, bannerOpen, pull, wallet, consOf } = await import('./cosmetics');
const { setPrefs } = await import('./prefs');
const at = (s: string) => Date.parse(s);

const fresh = () => setPrefs({ ramadan: { lit: [], dates: 0, bought: [] }, owned: [], cons: {}, frame: undefined, cardSkin: undefined } as any);

describe('the Ramadan calendar', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); fresh(); });
  afterAll(() => vi.useRealTimers());
  it('runs from 8 February to the end of 17 March, lamps 1..30 from 1 Ramadan (9 Feb) to Lebaran (10 Mar)', () => {
    expect(R.ramadanOn(at('2027-02-07T23:59:00+07:00'))).toBe(false);
    expect(R.ramadanOn(at('2027-02-08T00:00:00+07:00'))).toBe(true);
    expect(R.ramadanToday(at('2027-02-08T20:00:00+07:00'))).toBe(0);
    expect(R.daysToRamadan(at('2027-02-08T20:00:00+07:00'))).toBe(1);
    expect(R.ramadanToday(at('2027-02-09T00:00:00+07:00'))).toBe(1);
    expect(R.ramadanToday(at('2027-03-09T12:00:00+07:00'))).toBe(29);
    expect(R.ramadanToday(at('2027-03-10T07:00:00+07:00'))).toBe(30);
    expect(R.isSyawal(at('2027-03-10T07:00:00+07:00'))).toBe(true);
    expect(R.ramadanToday(at('2027-03-11T12:00:00+07:00'))).toBe(0);
    expect(R.ramadanOn(at('2027-03-17T23:59:00+07:00'))).toBe(true);
    expect(R.ramadanOn(at('2027-03-18T00:00:00+07:00'))).toBe(false);
  });
  it('lights tonight’s lamp once; lamp 10 gives the Bedug frame and lamp 30 the Celestial Hari Raya', () => {
    vi.setSystemTime(at('2027-02-18T20:00:00+07:00')); // lamp 10
    expect(R.lampClaimable()).toBe(true);
    expect(R.lightLamp()!.item).toBe('rmd-bedug');
    expect(wallet().owned).toContain('rmd-bedug');
    expect(R.lightLamp()).toBeNull();
    expect(R.LAMPS[29].item).toBe('rmd-fitri');
    vi.setSystemTime(at('2027-03-10T08:00:00+07:00'));
    R.lightLamp();
    expect(wallet().owned).toContain('rmd-fitri');
  });
  it('the takjil box opens at 17:30, once a day, 28 dates on 1 Ramadan', () => {
    vi.setSystemTime(at('2027-02-09T17:00:00+07:00'));
    expect(R.takjilIn()).toBe(30);
    expect(R.openTakjil()).toBe(0);
    vi.setSystemTime(at('2027-02-09T17:30:00+07:00'));
    expect(R.openTakjil()).toBe(28);
    expect(R.openTakjil()).toBe(0);
    vi.setSystemTime(at('2027-02-10T19:00:00+07:00'));
    expect(R.openTakjil(() => 0.99)).toBe(18);
    expect(R.ramadanState().dates).toBe(46);
  });
  it('on the warm-up day and in Syawal the box is an envelope, open all day', () => {
    vi.setSystemTime(at('2027-02-08T09:00:00+07:00'));
    expect(R.takjilIn()).toBe(0);
    vi.setSystemTime(at('2027-03-12T09:00:00+07:00'));
    expect(R.takjilIn()).toBe(0);
    expect(R.openTakjil(() => 0)).toBe(15);
  });
  it('the sahur gift is only there before dawn on the 29 nights', () => {
    vi.setSystemTime(at('2027-02-12T03:30:00+07:00'));
    expect(R.claimSahur()).toBe(R.SAHUR_DATES);
    expect(R.claimSahur()).toBe(0);
    vi.setSystemTime(at('2027-02-13T05:00:00+07:00'));
    expect(R.sahurReady()).toBe(false);
    vi.setSystemTime(at('2027-03-10T03:30:00+07:00'));
    expect(R.sahurReady()).toBe(false);
  });
  it('the riddle pays more for the right answer, once a day, and every riddle has three different answers', () => {
    vi.setSystemTime(at('2027-02-15T09:00:00+07:00'));
    const q = R.riddleToday();
    expect(R.answerRiddle(q.ok)).toBe(R.RIDDLE_RIGHT);
    expect(R.answerRiddle(q.ok)).toBe(0);
    vi.setSystemTime(at('2027-02-16T09:00:00+07:00'));
    expect(R.answerRiddle((R.riddleToday().ok + 1) % 3)).toBe(R.RIDDLE_WRONG);
    for (const r of R.RIDDLES) { expect(r.a).toHaveLength(3); expect(new Set(r.a).size).toBe(3); }
  });
  it('good deeds pay once each, with a bonus for the full list', () => {
    vi.setSystemTime(at('2027-02-20T18:00:00+07:00'));
    expect(R.claimDeed('game')).toBe(0);
    R.lightLamp(); R.openTakjil(); R.answerRiddle(0); R.datesForGame('mafia');
    expect(['lamp', 'takjil', 'game', 'riddle'].map((id) => R.claimDeed(id))).toEqual([8, 8, 12, 8 + R.DEED_BONUS]);
    expect(R.claimDeed('game')).toBe(0);
  });
  it('a game pays 5 dates, 8 in a Ramadan Nights skin, nothing outside the event', () => {
    vi.setSystemTime(at('2027-02-20T12:00:00+07:00'));
    expect(R.datesForGame('mafia')).toBe(5);
    setPrefs({ cardSkin: 'card-rmd' } as any);
    expect(R.datesForGame('mafia')).toBe(8);
    expect(R.datesForGame('uc')).toBe(5);
    vi.setSystemTime(at('2027-03-20T12:00:00+07:00'));
    expect(R.datesForGame('mafia')).toBe(0);
  });
  it('the shop sells a frame once, then its six constellations', () => {
    vi.setSystemTime(at('2027-02-20T12:00:00+07:00'));
    const bedug = R.RAMADAN_SHOP.find((i) => i.id === 'rmd-ketupat')!;
    expect(R.buyRamadan(bedug)).toBe('Not enough dates.');
    expect(R.buyRamadanCons(bedug)).toBe('Buy the frame first.');
    R.addDates(10000);
    expect(R.buyRamadan(bedug)).toBeNull();
    expect(R.buyRamadan(bedug)).toBe('You already have it.');
    for (let i = 0; i < 6; i++) expect(R.buyRamadanCons(bedug)).toBeNull();
    expect(consOf('rmd-ketupat')).toBe(6);
    expect(R.buyRamadanCons(bedug)).toBe('All six stars are lit.');
    const fate = R.RAMADAN_SHOP.find((i) => i.id === 'fate')!;
    for (let i = 0; i < 10; i++) expect(R.buyRamadan(fate)).toBeNull();
    expect(R.buyRamadan(fate)).toBe('Sold out for you.');
  });
});

describe('the Ramadan Nights WISH banner', () => {
  it('opens and closes with the event, side by side with Lantern Night for two weeks', () => {
    const b = BANNERS.find((x) => x.id === 'ramadan')!;
    const ln = BANNERS.find((x) => x.id === 'lantern')!;
    expect(b.startsAt).toBe(R.RAMADAN_STARTS);
    expect(b.endsAt).toBe(R.RAMADAN_ENDS);
    expect(bannerOpen(b, at('2027-02-07T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(b, at('2027-02-15T12:00:00+07:00')) && bannerOpen(ln, at('2027-02-15T12:00:00+07:00'))).toBe(true);
    expect(bannerOpen(b, at('2027-03-18T00:00:00+07:00'))).toBe(false);
  });
  it('gives the picked Mythical on a won 50/50 and never an event-shop frame', () => {
    vi.useFakeTimers({ now: at('2027-02-20T12:00:00+07:00'), toFake: ['Date'] });
    try {
      let seed = 11;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { ramadan: 'rmd-maghrib' } } as any);
      const all = Array.from({ length: 300 }, () => pull(10, 'ramadan', rng)!).flat();
      const won = all.filter((r) => r.frame.rarity === 'mythical' && !r.lost);
      expect(won.length).toBeGreaterThan(0);
      expect(won.every((r) => r.frame.id === 'rmd-maghrib')).toBe(true);
      expect(all.some((r) => ['special', 'eternal', 'celestial'].includes(r.frame.rarity))).toBe(false);
    } finally { vi.useRealTimers(); }
  });
});
