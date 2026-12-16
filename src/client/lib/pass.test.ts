import { beforeEach, describe, expect, it } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const P = await import('./pass');
const { setPrefs } = await import('./prefs');
const { wallet, itemById, isEventTier } = await import('./cosmetics');

const DAY1 = new Date(2026, 11, 18, 10);
const DAY2 = new Date(2026, 11, 19, 10);

describe('Moon’s Battle Pass I', () => {
  beforeEach(() => setPrefs({ coins: 0, shards: 0, owned: [], stdFates: 0, fates: 0, moonstones: 0, bpass: undefined, boosts: undefined, moonShards: 0, lunaShards: 0 } as any));

  it('runs 40 days and has 60 levels on both tracks', () => {
    expect(P.PASS_DAYS).toBe(40);
    expect(P.FREE_TRACK).toHaveLength(60);
    expect(P.PREMIUM_TRACK).toHaveLength(60);
    expect(P.passOpen(DAY1.getTime())).toBe(true);
    expect(P.passOpen(P.PASS_ENDS)).toBe(false);
  });

  it('premium is worth it: more Moonstone back than it costs, and every pass skin is event-only', () => {
    const prem = P.trackTotal(P.PREMIUM_TRACK);
    expect(prem.ms).toBe(1000);
    expect(prem.ms).toBeGreaterThan(P.PREMIUM_PRICE);
    expect(prem.enh).toBe(28);
    expect(prem.items).toBe(9);
    const ids = [...Object.values(P.PASS_ITEMS.free), ...Object.values(P.PASS_ITEMS.premium)];
    for (const id of ids) { const f = itemById(id); expect(f, id).toBeTruthy(); expect(isEventTier(f!.rarity)).toBe(true); }
    expect(itemById('bp1-crown')!.rarity).toBe('celestial');
  });

  it('games, the check-in and the daily goal fill the pass; an XP card doubles a game', () => {
    expect(P.passCheckIn(DAY1)).toBe(P.XP_CHECKIN);
    expect(P.passCheckIn(DAY1)).toBe(0);
    P.passGame(true, DAY1);
    P.passGame(false, DAY1);
    const third = P.passGame(false, DAY1);
    expect(third).toBe(P.XP_GAME + P.XP_DAILY);
    expect(P.passState().xp).toBe(P.XP_CHECKIN + 3 * P.XP_GAME + P.XP_WIN + P.XP_DAILY);
    expect(P.todayGames(DAY1)).toBe(3);
    expect(P.todayGames(DAY2)).toBe(0);
    setPrefs({ boosts: { xp: 5, coin: 0, bonusXp: 0 } } as any);
    expect(P.passGame(false, DAY2)).toBe(2 * P.XP_GAME);
  });

  it('free rewards claim as you level; premium needs Moonstone and pays level 1 straight away', () => {
    setPrefs({ bpass: { id: P.PASS_ID, xp: 5 * P.LEVEL_XP, premium: false, free: [], prem: [], bonus: 0 } } as any);
    expect(P.passLevel().level).toBe(6);
    expect(P.claimLevel('premium', 1)).toBeNull();
    expect(P.claimLevel('free', 7)).toBeNull();
    expect(P.claimAll()).toBe(6);
    expect(P.buyPremium(false, DAY1.getTime())).toBe('poor');
    setPrefs({ moonstones: 600 });
    expect(P.buyPremium(false, DAY1.getTime())).toBe('ok');
    expect(wallet().moonstones).toBe(0);
    expect(P.claimLevel('premium', 1)).toBeTruthy();
    expect(wallet().owned).toContain('card-bp1');
    expect(wallet().moonstones).toBe(120);
    expect(P.claimLevel('premium', 1)).toBeNull();
  });

  it('Premium+ jumps 15 levels; single levels stop at 60; bonus levels after 60', () => {
    setPrefs({ moonstones: 5000 });
    expect(P.buyPremium(true, DAY1.getTime())).toBe('ok');
    expect(P.passLevel().level).toBe(16);
    expect(P.buyPremium(false, DAY1.getTime())).toBe('owned');
    expect(P.buyLevel(DAY1.getTime())).toBe('ok');
    expect(P.passLevel().level).toBe(17);
    setPrefs({ bpass: { ...P.passState(), xp: 59 * P.LEVEL_XP } } as any);
    expect(P.buyLevel(DAY1.getTime())).toBe('max');
    setPrefs({ bpass: { ...P.passState(), xp: 62 * P.LEVEL_XP + 10 } } as any);
    expect(P.passLevel().bonusEarned).toBe(3);
    const before = wallet().stdFates;
    P.claimAll();
    expect(P.bonusWaiting()).toBe(0);
    expect(wallet().owned).toContain('bp1-crown');
    expect(wallet().stdFates).toBeGreaterThanOrEqual(before + 3);
  });
});
