import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const P = await import('./progress');
const { BANNERS, isEventTier, itemById, wallet } = await import('./cosmetics');
const { getPrefs, setPrefs } = await import('./prefs');
const { mergeSave } = await import('./cloudMerge');

const fresh = () => setPrefs({ stats: {}, daily: undefined, weekly: undefined, streak: undefined, mileClaimed: [], achClaimed: [], owned: [], coins: 0, fates: 0, stdFates: 0 } as any);
const game = (won = false) => P.recordGame({ game: 'mafia', won, team: 'town', role: 'villager' });

describe('the Weekly Challenge', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); fresh(); });
  afterAll(() => vi.useRealTimers());
  it('weeks start on Monday', () => {
    expect(P.weekKey(new Date(2027, 1, 10, 12))).toBe('2027-02-08'); // a Wednesday
    expect(P.weekKey(new Date(2027, 1, 8, 0, 0))).toBe('2027-02-08'); // Monday
    expect(P.weekKey(new Date(2027, 1, 14, 23, 59))).toBe('2027-02-08'); // Sunday night
    expect(P.weekKey(new Date(2027, 1, 15, 0, 0))).toBe('2027-02-15');
    expect(P.weekDaysLeft(new Date(2027, 1, 8, 9))).toBe(7);
    expect(P.weekDaysLeft(new Date(2027, 1, 14, 9))).toBe(1);
  });
  it('three challenges a week, never two counting the same thing, the same all week long', () => {
    const a = P.weeksChallenges(new Date(2027, 1, 8, 9));
    expect(a).toHaveLength(3);
    expect(new Set(a.map((m) => m.key)).size).toBe(3);
    expect(P.weeksChallenges(new Date(2027, 1, 14, 22)).map((m) => m.id)).toEqual(a.map((m) => m.id));
    const weeks = Array.from({ length: 8 }, (_, k) => P.weeksChallenges(new Date(2027, 1, 8 + 7 * k, 9)).map((m) => m.id).join());
    expect(new Set(weeks).size).toBeGreaterThan(1);
  });
  it('counts games, wins, wishes, logins and missions for the week, and starts over on Monday', () => {
    vi.setSystemTime(new Date(2027, 1, 9, 10));
    game(true); game(); P.recordWishes(10); P.claimStreak();
    const play = { id: 'x', text: '', key: 'play', goal: 2, reward: { coins: 1 } };
    const wish = { ...play, key: 'wish', goal: 10 };
    const login = { ...play, key: 'login', goal: 1 };
    expect(P.weeklyState(play)).toMatchObject({ n: 2, done: true });
    expect(P.weeklyState(wish).done).toBe(true);
    expect(P.weeklyState(login).done).toBe(true);
    vi.setSystemTime(new Date(2027, 1, 11, 10)); // two days later, same week
    game();
    expect(P.weeklyState({ ...play, goal: 3 }).n).toBe(3);
    // a finished daily mission counts too
    const m = P.todaysMissions().find((x) => x.key === 'play' || x.key === 'playMafia');
    if (m) { for (let k = 0; k < m.goal; k++) game(); expect(P.claimMission(m)).not.toBeNull(); expect(P.weeklyState({ ...play, key: 'mission' }).n).toBe(1); }
    vi.setSystemTime(new Date(2027, 1, 15, 0, 1)); // Monday
    expect(P.weeklyState(play).n).toBe(0);
  });
  it('pays each challenge once, and the bonus once all three are taken', () => {
    vi.setSystemTime(new Date(2027, 1, 9, 10));
    const week = P.weeksChallenges();
    expect(P.claimWeekly(week[0])).toBeNull();
    setPrefs({ weekly: { week: P.weekKey(), counts: Object.fromEntries(week.map((m) => [m.key, m.goal])), claimed: [], bonus: false } });
    expect(P.claimableBy().weekly).toBe(3);
    expect(P.claimWeeklyBonus()).toBeNull();
    for (const m of week) expect(P.claimWeekly(m)).toEqual(m.reward);
    expect(P.claimWeekly(week[0])).toBeNull();
    expect(P.claimableBy().weekly).toBe(1);
    const before = wallet().fates;
    expect(P.claimWeeklyBonus()).toEqual(P.WEEKLY_BONUS);
    expect(wallet().fates).toBe(before + 1);
    expect(P.claimWeeklyBonus()).toBeNull();
    expect(P.claimableBy().weekly).toBe(0);
  });
});

describe('level milestones', () => {
  beforeEach(() => fresh());
  it('the level comes from games, wins, achievements and skins', () => {
    expect(P.playerLevel()).toBe(1);
    setPrefs({ stats: { games: 100 } as any });
    expect(P.playerXp().xp).toBe(1000);
    expect(P.playerLevel()).toBe(10);
    expect(P.xpFor(10)).toBe(972);
  });
  it('a level reward is taken once, only after reaching the level', () => {
    setPrefs({ stats: { games: 100 } as any }); // Lv 10
    const [lv5, lv10, lv15] = P.LEVEL_MILESTONES;
    expect(P.claimableBy().milestones).toBe(2);
    expect(P.claimLevelMilestone(lv15)).toBeNull();
    expect(P.claimLevelMilestone(lv5)).toEqual({ coins: 200 });
    expect(P.claimLevelMilestone(lv5)).toBeNull();
    expect(P.claimLevelMilestone(lv10)).toEqual(lv10.reward);
    expect(wallet().coins).toBe(600);
    expect(wallet().stdFates).toBe(1);
    expect(P.claimableBy().milestones).toBe(0);
    expect(P.nextLevelMilestone()?.level).toBe(15);
  });
  it('the levels climb and the last one is 99', () => {
    const lv = P.LEVEL_MILESTONES.map((m) => m.level);
    expect([...lv].sort((a, b) => a - b)).toEqual(lv);
    expect(lv[lv.length - 1]).toBe(99);
  });
});

describe('complete collections', () => {
  beforeEach(() => fresh());
  it('one set per banner but Silent Night (it has its own achievement), and never an event skin', () => {
    const sets = P.collectionSets();
    expect(sets.find((s) => s.banner === 'xmas')).toBeUndefined();
    for (const s of sets) {
      expect(s.items.length).toBeGreaterThanOrEqual(2);
      for (const id of s.items) expect(isEventTier(itemById(id)?.rarity)).toBe(false);
    }
    expect(sets.find((s) => s.banner === 'carnival')?.items).toHaveLength(9);
  });
  it('pays once when every featured skin is owned', () => {
    const set = P.collectionSets().find((s) => s.banner === 'masquerade')!;
    setPrefs({ owned: set.items.slice(1) });
    expect(P.collectionState(set)).toMatchObject({ have: set.items.length - 1, done: false });
    expect(P.claimCollection(set)).toBeNull();
    setPrefs({ owned: set.items });
    expect(P.claimableBy().milestones).toBeGreaterThanOrEqual(1);
    expect(P.claimCollection(set)).toEqual(set.reward);
    expect(set.reward.enh).toBe(2); // eight skins in the set
    expect(P.claimCollection(set)).toBeNull();
    expect(getPrefs().mileClaimed).toContain('set-masquerade');
  });
  it('a banner that has not opened stays hidden; one that ended shows only if you have part of its set', () => {
    const lantern = BANNERS.find((b) => b.id === 'lantern')!;
    const before = lantern.startsAt! - 1000;
    expect(P.shownCollectionSets(before).some((s) => s.banner === 'lantern')).toBe(false);
    expect(P.shownCollectionSets(lantern.startsAt! + 1000).some((s) => s.banner === 'lantern')).toBe(true);
    const after = lantern.endsAt! + 1000;
    expect(P.shownCollectionSets(after).some((s) => s.banner === 'lantern')).toBe(false);
    setPrefs({ owned: ['card-lny'] });
    expect(P.shownCollectionSets(after).some((s) => s.banner === 'lantern')).toBe(true);
  });
  it('claimed milestones from two devices are both kept', () => {
    const out = mergeSave({ mileClaimed: [] }, { mileClaimed: ['lv5'] }, { mileClaimed: ['set-abyss'] });
    expect(new Set(out.mileClaimed as string[])).toEqual(new Set(['lv5', 'set-abyss']));
  });
});

describe('Night Cipher achievements', () => {
  beforeEach(() => { fresh(); setPrefs({ cipher: undefined } as any); });
  it('count solo and room rounds, words, the best score, days, wins and scares', async () => {
    const { noteCipher, cipherStats } = await import('./cipherStats');
    noteCipher({ plays: 1, words: 12, days: 1 }, 2400);
    noteCipher({ room: 1, roomWins: 1, words: 8, scares: 3 }, 1800);
    expect(cipherStats()).toMatchObject({ plays: 1, room: 1, roomWins: 1, words: 20, days: 1, scares: 3, best: 2400 });
    const a = (id: string) => P.achState(P.ACHIEVEMENTS.find((x) => x.id === id)!);
    expect(a('nc1').done).toBe(true);
    expect(a('ncbest').v).toBe(2400);
    expect(a('ncwall').done).toBe(false);
  });
  it('a synced save never lowers them', () => {
    const out = mergeSave({ cipher: { plays: 2 } } as any, { cipher: { plays: 1 } } as any, { cipher: { plays: 5 } } as any);
    expect((out.cipher as any).plays).toBe(5);
  });
});
