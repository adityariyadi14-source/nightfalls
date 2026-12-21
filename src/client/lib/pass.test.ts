import { beforeEach, describe, expect, it } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const P = await import('./pass');
const { setPrefs, getPrefs } = await import('./prefs');
const { wallet, itemById, isEventTier, RARITY_ORDER } = await import('./cosmetics');

const DAY1 = new Date(2026, 11, 18, 10);
const DAY2 = new Date(2026, 11, 19, 10);
const XMAS = new Date(2026, 11, 25, 10);

describe('Moon’s Battle Pass I', () => {
  beforeEach(() => P.syncSeason(DAY1.getTime()));
  beforeEach(() => setPrefs({ coins: 0, shards: 0, owned: [], stdFates: 0, fates: 0, moonstones: 0, bpass: undefined, boosts: undefined, moonShards: 0, lunaShards: 0 } as any));

  it('runs 40 days and has 60 levels on both tracks', () => {
    expect(P.PASS_DAYS).toBe(40);
    expect(P.FREE_TRACK).toHaveLength(60);
    expect(P.PREMIUM_TRACK).toHaveLength(60);
    expect(P.passOpen(DAY1.getTime())).toBe(true);
    expect(P.passOpen(P.SEASONS[P.SEASONS.length - 1].ends)).toBe(false);
  });

  it('premium is worth it: more Moonstone back than it costs, and every pass skin is event-only', () => {
    const prem = P.trackTotal(P.PREMIUM_TRACK);
    expect(prem.ms).toBe(1000);
    expect(prem.ms).toBeGreaterThan(P.PREMIUM_PRICE);
    expect(prem.enh).toBe(28);
    expect(prem.items).toBe(10);
    const ids = [...Object.values(P.PASS_ITEMS.free), ...Object.values(P.PASS_ITEMS.premium)];
    for (const id of ids) { const f = itemById(id); expect(f, id).toBeTruthy(); expect(isEventTier(f!.rarity)).toBe(true); }
    for (const id of Object.values(P.PASS_ITEMS.premium)) expect(itemById(id)!.rarity, id).toBe('sovereign');
    expect(RARITY_ORDER[RARITY_ORDER.length - 1]).toBe('sovereign');
  });

  it('games give a little XP and count toward the tasks; tasks pay when claimed', () => {
    const d = (id: string) => P.TASKS.find((x) => x.id === id)!;
    expect(P.passCheckIn(DAY1)).toBe(d('d-checkin').xp);
    expect(P.passCheckIn(DAY1)).toBe(0);
    expect(P.passGame({ won: true, game: 'mafia', online: true }, DAY1)).toBe(P.XP_GAME + P.XP_WIN);
    P.passGame({ won: false, game: 'uc' }, DAY1);
    expect(P.taskState(d('d-play'), DAY1)).toEqual({ have: 2, done: false, claimed: false });
    P.passGame({ won: false, game: 'uc' }, DAY1);
    expect(P.taskState(d('d-play'), DAY1).done).toBe(true);
    expect(P.claimTask('d-spin', DAY1)).toBe(0);
    P.passTrack('spin', 1, DAY1);
    P.passTrack('wish', 10, DAY1);
    // play 3, win 1, spin and wish are done today; the weekly wish task too
    expect(P.tasksReady('daily', DAY1)).toBe(4);
    expect(P.tasksReady('weekly', DAY1)).toBe(1);
    const before = P.passState().xp;
    const got = P.claimTasks(undefined, DAY1);
    expect(got).toBe(['d-play', 'd-win', 'd-spin', 'd-wish', 'w-wish'].reduce((a, id) => a + d(id).xp, 0));
    expect(P.passState().xp).toBe(before + got);
    expect(P.claimTask('d-play', DAY1)).toBe(0);
    // a new day starts the daily tasks over, the weekly count keeps going
    expect(P.taskState(d('d-play'), DAY2)).toEqual({ have: 0, done: false, claimed: false });
    expect(P.taskState(d('w-play'), DAY2).have).toBe(3);
    expect(P.taskState(d('w-checkin'), DAY2).have).toBe(1);
    P.passCheckIn(DAY2);
    expect(P.taskState(d('w-checkin'), DAY2).have).toBe(2);
    expect(P.taskState(d('m-online'), DAY2).have).toBe(1);
    setPrefs({ boosts: { xp: 5, coin: 0, bonusXp: 0 } } as any);
    expect(P.passGame({ won: false }, DAY2)).toBe(2 * P.XP_GAME);
  });

  it('pass XP counts twice from 24 to 26 December', () => {
    expect(P.doubleXpOn(DAY1.getTime())).toBe(false);
    expect(P.doubleXpOn(XMAS.getTime())).toBe(true);
    expect(P.doubleXpOn(new Date(2026, 11, 27, 0, 0, 1).getTime())).toBe(false);
    expect(P.passGame({ won: true }, XMAS)).toBe(2 * (P.XP_GAME + P.XP_WIN));
  });

  it('every period has tasks, and a busy month is enough to finish the pass', () => {
    for (const p of P.PERIODS) expect(P.TASKS.filter((x) => x.period === p).length).toBeGreaterThanOrEqual(5);
    const sum = (p: string) => P.TASKS.filter((x) => x.period === p).reduce((a, x) => a + x.xp, 0);
    const reach = sum('daily') * P.PASS_DAYS + sum('weekly') * 5 + sum('monthly') * 1.5;
    expect(reach).toBeGreaterThan(P.MAX_XP);
    expect(P.periodEnds('daily', DAY1)).toBe(new Date(2026, 11, 19).getTime());
    expect(P.periodEnds('weekly', DAY1)).toBe(new Date(2026, 11, 21).getTime());
    expect(P.periodEnds('monthly', DAY1)).toBe(new Date(2027, 0, 1).getTime());
  });

  it('free rewards claim as you level; premium needs Moonstone and pays level 1 straight away', () => {
    setPrefs({ bpass: { id: P.PASS_ID, xp: P.levelStart(6), premium: false, free: [], prem: [], bonus: 0 } } as any);
    expect(P.passLevel().level).toBe(6);
    expect(P.claimLevel('premium', 1)).toBeNull();
    expect(P.claimLevel('free', 7)).toBeNull();
    expect(P.claimAll()).toBe(6);
    expect(P.buyPremium(false, DAY1.getTime())).toBe('poor');
    setPrefs({ moonstones: 600 });
    expect(P.buyPremium(false, DAY1.getTime())).toBe('ok');
    expect(wallet().moonstones).toBe(0);
    expect(P.claimLevel('premium', 1)).toBeTruthy();
    expect(wallet().owned).toContain('bp1-tide');
    expect(wallet().moonstones).toBe(120);
    expect(P.claimLevel('premium', 1)).toBeNull();
  });

  it('levels cost 500 XP to 30, 1,000 to 45 and 1,500 to 60, and no stored XP drops a level', () => {
    expect(P.levelStart(2)).toBe(500);
    expect(P.levelStart(30)).toBe(14500);
    expect(P.levelStart(31)).toBe(15500);
    expect(P.levelStart(45)).toBe(29500);
    expect(P.levelStart(46)).toBe(31000);
    expect(P.MAX_XP).toBe(52000);
    for (let xp = 0; xp <= 60000; xp += 250) expect(P.passLevel(xp).level).toBeGreaterThanOrEqual(Math.min(60, Math.floor(xp / 1000) + 1));
    expect(P.passLevel(14600)).toEqual({ level: 30, into: 100, need: 1000, bonusEarned: 0 });
    expect(P.passLevel(52000 + 2500).bonusEarned).toBe(2);
  });

  it('Premium+ jumps 15 levels; single levels stop at 60; bonus levels after 60', () => {
    setPrefs({ moonstones: 5000 });
    expect(P.buyPremium(true, DAY1.getTime())).toBe('ok');
    expect(P.passLevel().level).toBe(16);
    expect(P.buyPremium(false, DAY1.getTime())).toBe('owned');
    expect(P.buyLevel(DAY1.getTime())).toBe('ok');
    expect(P.passLevel().level).toBe(17);
    setPrefs({ bpass: { ...P.passState(), xp: P.MAX_XP } } as any);
    expect(P.buyLevel(DAY1.getTime())).toBe('max');
    setPrefs({ bpass: { ...P.passState(), xp: P.MAX_XP + 3 * P.LEVEL_XP + 10 } } as any);
    expect(P.passLevel().bonusEarned).toBe(3);
    const before = wallet().stdFates;
    P.claimAll();
    expect(P.bonusWaiting()).toBe(0);
    expect(wallet().owned).toContain('bp1-crown');
    expect(wallet().owned).toContain('bp1-crown2');
    expect(wallet().stdFates).toBeGreaterThanOrEqual(before + 3);
  });

  it('moved skins: a level claimed before the move gives the skin that sits there now, and level 30 Moonstone is not paid twice', () => {
    setPrefs({ owned: ['card-bp1'], moonstones: 0, bpass: { id: P.PASS_ID, xp: P.MAX_XP + 999, premium: true, free: [], prem: Array.from({ length: 30 }, (_, i) => i + 1), bonus: 0 } } as any);
    P.passUpgrade();
    expect(wallet().owned).toEqual(expect.arrayContaining(['card-bp1', 'bp1-tide', 'bp1-crown']));
    expect(P.passState().paid30).toBe(true);
    setPrefs({ bpass: { ...P.passState(), xp: P.MAX_XP + P.LEVEL_XP } } as any);
    const before = wallet().moonstones;
    const r = P.claimLevel('premium', 60);
    expect(r?.ms).toBe(300);
    expect(r?.item).toBe('bp1-crown2');
    expect(P.PREMIUM_TRACK[59].ms).toBe(460);
    expect(P.PREMIUM_TRACK[0].item).toBe('bp1-tide');
    expect(P.PREMIUM_TRACK[29].item).toBe('bp1-crown');
    expect(wallet().moonstones).toBeGreaterThanOrEqual(before + 300);
  });
});

describe('Moon’s Battle Pass II: Arcade 1987', () => {
  const OPEN2 = new Date(2027, 1, 1, 19).getTime();
  beforeEach(() => setPrefs({ coins: 0, shards: 0, owned: [], stdFates: 0, fates: 0, moonstones: 0, bpass: undefined, bpassCarry: undefined, boosts: undefined, moonShards: 0, lunaShards: 0 } as any));

  it('starts the moment Pass I ends, with no gap and no overlap', () => {
    const [a, b] = P.SEASONS;
    expect(b.starts).toBe(a.ends);
    expect(P.seasonAt(a.ends - 1).id).toBe('moon1');
    expect(P.seasonAt(a.ends).id).toBe('moon2');
    expect(P.seasonAt(OPEN2).theme).toBe('Arcade 1987');
    expect(P.passOpen(OPEN2)).toBe(true);
    expect(P.PASS_ID).toBe('moon2');
    P.syncSeason(DAY1.getTime());
  });

  it('has its own skins, all event-only, Sovereign on the premium track, the main frame at 30 and its recolour at 60', () => {
    const s = P.seasonById('moon2')!;
    const t = P.tracksOf(s);
    expect(t.free).toHaveLength(60);
    expect(t.premium).toHaveLength(60);
    const one = P.seasonById('moon1')!;
    const ids = [...Object.values(s.items.free), ...Object.values(s.items.premium)];
    const old = new Set([...Object.values(one.items.free), ...Object.values(one.items.premium)]);
    for (const id of ids) { const f = itemById(id); expect(f, id).toBeTruthy(); expect(isEventTier(f!.rarity)).toBe(true); expect(old.has(id)).toBe(false); }
    for (const id of Object.values(s.items.premium)) expect(itemById(id)!.rarity, id).toBe('sovereign');
    expect(s.items.premium[1]).toBe('bp2-player');
    expect(s.items.premium[30]).toBe('bp2-cab');
    expect(s.items.premium[60]).toBe('bp2-cab2');
    expect(t.premium[59].ms).toBe(60);
    expect(P.trackTotal(t.premium).ms).toBe(150);
    expect(P.trackTotal(t.premium).enh).toBeGreaterThanOrEqual(P.trackTotal(P.tracksOf(one).premium).enh);
  });

  it('sends every unclaimed Pass I reward to the collection when Pass II starts, then starts Pass II fresh', () => {
    P.syncSeason(DAY1.getTime());
    setPrefs({ bpass: { ...P.passState(DAY1.getTime()), xp: P.levelStart(36), premium: true, free: [20], prem: [1] } } as any);
    const carry = P.settle(OPEN2);
    expect(carry).toBeTruthy();
    expect(carry!.id).toBe('moon1');
    const owned = new Set((getPrefs() as any).owned as string[]);
    const one = P.seasonById('moon1')!;
    for (const [lv, id] of Object.entries(one.items.premium)) if (+lv <= 36 && +lv !== 1) expect(owned.has(id), id).toBe(true);
    expect(owned.has(one.items.premium[1])).toBe(false);
    expect(owned.has(one.items.free[20])).toBe(false);
    expect(P.passCarry()?.n).toBe(carry!.n);
    const now = P.passState(OPEN2);
    expect(now.id).toBe('moon2');
    expect(now.xp).toBe(0);
    expect(P.settle(OPEN2)).toBeNull();
    P.syncSeason(DAY1.getTime());
  });

  it('leaves a later season alone if the clock goes back', () => {
    P.syncSeason(OPEN2);
    setPrefs({ bpass: { ...P.passState(OPEN2), xp: 5000 } } as any);
    expect(P.settle(DAY1.getTime())).toBeNull();
    expect((getPrefs() as any).bpass.id).toBe('moon2');
    P.syncSeason(DAY1.getTime());
  });
});
