import { beforeEach, describe, expect, it } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const shop = await import('./shop');
const { setPrefs, getPrefs } = await import('./prefs');
const { wallet, fatesOf } = await import('./cosmetics');

const THU = new Date(2026, 11, 17, 10);
const NEXT_MON = new Date(2026, 11, 21, 10);

describe('the Shop extras', () => {
  beforeEach(() => setPrefs({ coins: 5000, shards: 20000, owned: [], cons: {}, stellas: {}, shopLog: {}, boosts: undefined, stdFates: 0, fates: 0, moonShards: 0, lunaShards: 0 } as any));

  it('Star Shop: four standard Legendaries a round, two of each, the same for everyone', () => {
    const legs = shop.starLegendaries(THU);
    expect(legs).toHaveLength(4);
    expect(legs.every((f) => f.rarity === 'legendary' && (!f.pool || f.pool === 'standard'))).toBe(true);
    expect(shop.starLegendaries(THU).map((f) => f.id)).toEqual(legs.map((f) => f.id));
    const id = legs[0].id;
    expect(shop.buyStar(id, THU)).toBe('ok');
    expect(wallet().owned).toContain(id);
    expect(shop.buyStar(id, THU)).toBe('ok'); // the second copy is a star of its constellation
    expect(wallet().stellas[id]).toBe(1);
    expect(shop.buyStar(id, THU)).toBe('limit');
    expect(shop.buyStar(id, NEXT_MON)).toBe('limit'); // still the same 7-week round
    expect(wallet().shards).toBe(20000 - 2 * shop.STAR_LEG_PRICE);
  });

  it('a new round comes after 7 weeks', () => {
    const r = shop.starRound(THU);
    expect(shop.starRound(new Date(r.ends + 3600000)).n).toBe(r.n + 1);
  });

  it('Star Shop Mythicals: one of each a week', () => {
    expect(shop.buyStar('astrolabe', THU)).toBe('ok');
    expect(shop.buyStar('astrolabe', THU)).toBe('limit');
    expect(shop.buyStar('constellation', THU)).toBe('ok');
    expect(shop.buyStar('astrolabe', NEXT_MON)).toBe('ok');
    expect(wallet().stellas.astrolabe).toBe(1);
  });

  it('shards for game currencies: five a week', () => {
    for (let i = 0; i < 5; i++) expect(shop.tradeForGame(i % 2 ? 'moon' : 'luna', THU)).toBe('ok');
    expect(shop.tradeForGame('moon', THU)).toBe('limit');
    expect(fatesOf('luna') + fatesOf('moon')).toBe(5);
    expect(shop.tradesLeft(NEXT_MON)).toBe(5);
  });

  it('boost cards double the next games', () => {
    expect(shop.buyBoost('coin')).toBe('ok');
    expect(shop.boostCoins(60)).toBe(120);
    expect(shop.boosts().coin).toBe(shop.BOOST_GAMES - 1);
    expect(shop.buyBoost('xp')).toBe('ok');
    shop.boostXp(16);
    expect(shop.boosts().bonusXp).toBe(16);
  });

  it('Deals: three a day, one of each', () => {
    const deals = shop.todaysDeals(THU);
    expect(deals).toHaveLength(3);
    const d = deals[0];
    expect(shop.buyDeal(d.id, THU)).toBe('ok');
    expect(shop.buyDeal(d.id, THU)).toBe('limit');
    expect(wallet().coins).toBe(5000 - d.price);
  });

  it('5 free Moonstone once a day', () => {
    setPrefs({ moonstones: 0 } as any);
    expect(shop.msClaimedToday(THU)).toBe(false);
    expect(shop.claimDailyMs(THU)).toBe('ok');
    expect(wallet().moonstones).toBe(shop.DAILY_MS);
    expect(shop.claimDailyMs(THU)).toBe('limit');
    expect(wallet().moonstones).toBe(5);
    expect(shop.claimDailyMs(NEXT_MON)).toBe('ok');
    expect(wallet().moonstones).toBe(10);
  });

  it('the Weekly Moon Pack pays a Fate and shards each of its 7 days', () => {
    setPrefs({ moonstones: 100, weekPack: undefined } as any);
    expect(shop.claimWeekPack(THU)).toBe('limit');
    expect(shop.buyWeekPack(THU)).toBe('ok');
    expect(wallet().moonstones).toBe(100 - shop.WEEK_PACK_COST);
    expect(shop.buyWeekPack(THU)).toBe('limit');
    const enh = fatesOf('enhanced'), sh = wallet().shards;
    expect(shop.claimWeekPack(THU)).toBe('ok');
    expect(fatesOf('enhanced')).toBe(enh + 1);
    expect(wallet().shards).toBe(sh + 100);
    expect(shop.claimWeekPack(THU)).toBe('limit');
    expect(shop.weekPackDay(NEXT_MON)).toBe(4);
    expect(shop.weekPackReady(NEXT_MON)).toBe(true);
    const LAST = new Date(2026, 11, 23, 10), AFTER = new Date(2026, 11, 24, 10);
    expect(shop.weekPackDay(LAST)).toBe(6);
    expect(shop.weekPackDay(AFTER)).toBeNull();
    setPrefs({ moonstones: 100 } as any);
    expect(shop.buyWeekPack(AFTER)).toBe('ok');
  });

  it('the roulette spins once a day', () => {
    expect(shop.spin(THU, () => 0)).toBe(0);
    expect(wallet().coins).toBe(5000 + 150);
    expect(shop.spin(THU)).toBeNull();
    expect(shop.spin(NEXT_MON, () => 0.999)).toBe(shop.WHEEL.length - 1);
    expect(Object.keys(getPrefs().shopLog ?? {}).every((k) => !k.includes('2026-12-17'))).toBe(true);
  });

  it('Moonstone: a jackpot slice, a shop, and top-up packs that double on the first buy', () => {
    setPrefs({ moonstones: 40, moonPacks: [] } as any);
    expect(shop.buyMoon('m-enh1')).toBe('ok');
    expect(wallet().moonstones).toBe(24);
    expect(wallet().fates).toBe(1);
    expect(shop.buyMoon('m-enh10')).toBe('poor');
    const pk = shop.MOON_PACKS[0];
    expect(shop.packBonus(pk)).toBe(160);
    expect(shop.grantPack(pk)).toBe(320);
    expect(shop.packBonus(pk)).toBe(32);
    expect(shop.grantPack(pk)).toBe(192);
    expect(wallet().moonstones).toBe(24 + 320 + 192);
    expect(shop.WHEEL.find((s) => s.prize.ms)?.prize.ms).toBe(50);
  });
});
