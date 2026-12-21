import { getPrefs, setPrefs, usePrefs } from './prefs';
import { wallet } from './cosmetics';
import { boosts, dayKey, grantPrize, type Prize } from './shop';
import { weekKey } from './progress';

/* ============================================================ Moon's Battle Pass I: Moon Heist
 * 40 days, 17 December 2026 to 25 January 2027 (Jakarta time), 60 levels.
 *  - Pass XP comes mostly from Tasks: daily, weekly and monthly (see TASKS), each claimed by hand once done.
 *    Every finished game also gives a little (more for a win); an XP card doubles that.
 *  - Free track: something on every level, two event-only skins.
 *  - Premium (Moonstone): a much bigger reward on every level, 1,000 Moonstone back over the pass (more than
 *    it costs), 28 Enhanced Fates and ten event-only skins: the Sovereign frame Moon Vault right at level 1,
 *    Moon's Crown at 30 and its recolour, Eclipse Crown, at 60.
 *    Premium also earns 10% more pass XP. Premium+ adds 15 levels at once; single levels can be bought.
 *  - Levels cost 500 XP each up to level 30, 1,000 up to 45 and 1,500 up to 60: 52,000 XP in all (levelStart).
 *  - After level 60 every further 1,000 XP is a bonus level (Stardust, and a Standard Fate on Premium).
 *  - The premium skins are Sovereign, the tier above Celestial; the free ones are Special. Never in a wish.
 *  - Christmas: every pass XP gain counts twice from 24 to 26 December (the player's own days).
 * Days and weeks follow the player's own clock, like the daily missions and the Shop. */

const WIB = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) - 7 * 3600000;

/* ---------------------------------------------------------------- seasons
 * One pass runs at a time, each 40 days with its own theme and skins; the next opens the moment the last closes.
 * The PASS_* values below always describe the season open now (or, between seasons, the one that ran last): they
 * are live bindings that `syncSeason` moves on when the clock crosses into the next season.
 * Rewards a player earned but never claimed in a closed season are sent to them when they next play (see `settle`). */
export interface PassSeason {
  id: string; name: string; theme: string; starts: number; ends: number;
  items: { free: Record<number, string>; premium: Record<number, string> };
  /** the level 1 Sovereign frame, the level 30 frame (the pass's face), and the skins shown on the Premium card */
  vault: string; hero: string; show: string[];
  /** words on the reward reveal */
  words: { got: string; finale: string; finaleSub: string };
}
export const SEASONS: PassSeason[] = [
  {
    /* Moon's Battle Pass I: Moon Heist, 17 December 2026 to 25 January 2027 */
    id: 'moon1', name: 'Moon’s Battle Pass I', theme: 'Moon Heist', starts: WIB(2026, 12, 17), ends: WIB(2027, 1, 26),
    items: {
      free: { 20: 'bp1-crescent', 40: 'pol-bp1' },
      premium: { 1: 'bp1-tide', 10: 'moth-bp1', 20: 'card-bp1', 25: 'cc-bp1', 30: 'bp1-crown', 35: 'cf-bp1', 40: 'clue-bp1', 45: 'sk-bp1', 50: 'moth-bp1b', 60: 'bp1-crown2' }
    },
    vault: 'bp1-tide', hero: 'bp1-crown', show: ['bp1-tide', 'bp1-crown', 'moth-bp1b', 'bp1-crown2'],
    words: { got: 'Loot secured', finale: 'The heist is done', finaleSub: 'the vault is open' }
  },
  {
    /* Moon's Battle Pass II: Arcade 1987, 26 January to 6 March 2027. A neon game centre after dark: Luna as an
     * 8-bit sprite, an arcade cabinet whose screen is the player's photo, prize tickets, a claw machine. */
    id: 'moon2', name: 'Moon’s Battle Pass II', theme: 'Arcade 1987', starts: WIB(2027, 1, 26), ends: WIB(2027, 3, 7),
    items: {
      free: { 20: 'bp2-coin', 40: 'pol-bp2' },
      premium: { 1: 'bp2-player', 10: 'moth-bp2', 20: 'card-bp2', 25: 'cc-bp2', 30: 'bp2-cab', 35: 'cf-bp2', 40: 'clue-bp2', 45: 'sk-bp2', 50: 'moth-bp2b', 60: 'bp2-cab2' }
    },
    vault: 'bp2-player', hero: 'bp2-cab', show: ['bp2-player', 'bp2-cab', 'moth-bp2b', 'bp2-cab2'],
    words: { got: 'Prize won', finale: 'New high score', finaleSub: 'you beat the game' }
  }
];
/** the season open at `now`; between or after seasons, the last one that started; before them all, the first */
export function seasonAt(now = Date.now()): PassSeason {
  const open = SEASONS.find((s) => now >= s.starts && now < s.ends);
  if (open) return open;
  const started = SEASONS.filter((s) => now >= s.starts);
  return started[started.length - 1] ?? SEASONS[0];
}
export const seasonById = (id: string) => SEASONS.find((s) => s.id === id);

export let SEASON = seasonAt();
export let PASS_ID = SEASON.id;
export let PASS_NAME = SEASON.name;
export let PASS_THEME = SEASON.theme;
export let PASS_STARTS = SEASON.starts;
/** the pass closes at midnight after its last day */
export let PASS_ENDS = SEASON.ends;
export let PASS_DAYS = Math.round((PASS_ENDS - PASS_STARTS) / 86400000);
export const PASS_LEVELS = 60;
/** the XP of one bonus level after 60 (each pass level has its own cost: levelXp) */
export const LEVEL_XP = 1000;
/** XP to reach level `n` from the level before it: 500 up to level 30, 1,000 up to 45, 1,500 up to 60 */
export const levelXp = (n: number) => (n <= 30 ? 500 : n <= 45 ? 1000 : 1500);
const STARTS: number[] = (() => { const a = [0, 0]; for (let n = 2; n <= 60; n++) a[n] = a[n - 1] + levelXp(n); return a; })();
/** the XP at which level `n` (1..60) starts */
export const levelStart = (n: number) => STARTS[Math.max(1, Math.min(60, n))];
/** the XP at which level 60 starts: past it, every LEVEL_XP is a bonus level */
export const MAX_XP = STARTS[60];
export const BONUS_MAX = 40;

export const PREMIUM_PRICE = 600;
export const PREMIUM_PLUS_PRICE = 960;
export const PLUS_LEVELS = 15;
export const LEVEL_PRICE = 30;

/** every finished game gives a little pass XP; the Tasks give most of it */
export const XP_GAME = 60;
export const XP_WIN = 30;

/* ---------------------------------------------------------------- Tasks
 * Daily, weekly and monthly. Each counts something you do (games, wins, Mafia or Undercover games, online games,
 * wishes, the Shop's roulette, check-ins); once it is done it waits for you to claim its pass XP.
 * Daily tasks start over at midnight, weekly ones on Monday, monthly ones on the 1st (the player's own clock). */
export type Period = 'daily' | 'weekly' | 'monthly';
export type Metric = 'checkin' | 'game' | 'win' | 'mafia' | 'uc' | 'online' | 'wish' | 'spin';
export interface PassTask { id: string; period: Period; metric: Metric; goal: number; xp: number; title: string }
export const PERIODS: Period[] = ['daily', 'weekly', 'monthly'];
export const TASKS: PassTask[] = [
  { id: 'd-checkin', period: 'daily', metric: 'checkin', goal: 1, xp: 200, title: 'Check in' },
  { id: 'd-play', period: 'daily', metric: 'game', goal: 3, xp: 300, title: 'Play {n} games' },
  { id: 'd-win', period: 'daily', metric: 'win', goal: 1, xp: 250, title: 'Win {n} game' },
  { id: 'd-spin', period: 'daily', metric: 'spin', goal: 1, xp: 150, title: 'Spin the roulette' },
  { id: 'd-wish', period: 'daily', metric: 'wish', goal: 1, xp: 150, title: 'Make {n} wish' },
  { id: 'w-play', period: 'weekly', metric: 'game', goal: 15, xp: 1200, title: 'Play {n} games' },
  { id: 'w-win', period: 'weekly', metric: 'win', goal: 7, xp: 1000, title: 'Win {n} games' },
  { id: 'w-mafia', period: 'weekly', metric: 'mafia', goal: 5, xp: 800, title: 'Play {n} Mafia games' },
  { id: 'w-uc', period: 'weekly', metric: 'uc', goal: 5, xp: 800, title: 'Play {n} Undercover games' },
  { id: 'w-checkin', period: 'weekly', metric: 'checkin', goal: 5, xp: 800, title: 'Check in on {n} days' },
  { id: 'w-wish', period: 'weekly', metric: 'wish', goal: 10, xp: 600, title: 'Make {n} wishes' },
  { id: 'm-play', period: 'monthly', metric: 'game', goal: 50, xp: 3000, title: 'Play {n} games' },
  { id: 'm-win', period: 'monthly', metric: 'win', goal: 25, xp: 2500, title: 'Win {n} games' },
  { id: 'm-checkin', period: 'monthly', metric: 'checkin', goal: 20, xp: 2500, title: 'Check in on {n} days' },
  { id: 'm-online', period: 'monthly', metric: 'online', goal: 10, xp: 2000, title: 'Play {n} online games' },
  { id: 'm-wish', period: 'monthly', metric: 'wish', goal: 40, xp: 1500, title: 'Make {n} wishes' }
];
export const monthKey = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const keyOf = (p: Period, now: Date) => (p === 'daily' ? dayKey(now) : p === 'weekly' ? weekKey(now) : monthKey(now));
/** when this period starts over (local midnight of the next day, Monday, or the 1st) */
export function periodEnds(p: Period, now = new Date()): number {
  if (p === 'daily') return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  if (p === 'weekly') return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7 - ((now.getDay() + 6) % 7)).getTime();
  return new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
}

/** Premium earns this much more pass XP */
export const PREMIUM_XP = 1.1;
/** double pass XP over Christmas, 24 to 26 December 2026, by the player's own clock */
export const XMAS_XP_FROM = new Date(2026, 11, 24).getTime();
export const XMAS_XP_TO = new Date(2026, 11, 27).getTime();
export const doubleXpOn = (now = Date.now()) => now >= XMAS_XP_FROM && now < XMAS_XP_TO;
export const doubleXpSoon = (now = Date.now()) => now < XMAS_XP_FROM && XMAS_XP_FROM - now < 7 * 86400000;

export const passOpen = (now = Date.now()) => { syncSeason(now); return now >= PASS_STARTS && now < PASS_ENDS; };

/** Open the Shop on a category (the Home card opens the pass). */
const SHOP_START = 'nightfall.shop.start';
export function openShopOn(cat: string) { try { sessionStorage.setItem(SHOP_START, cat); } catch { /* private mode */ } }
export function shopStart(): string | null {
  try { const c = sessionStorage.getItem(SHOP_START); sessionStorage.removeItem(SHOP_START); return c; } catch { return null; }
}

// ---------------------------------------------------------------- what each level pays
export interface PassReward extends Prize { item?: string; std?: number }
/** the event skins of the season now, by where they sit */
export let PASS_ITEMS = SEASON.items;

function freeAt(n: number, items: PassSeason['items']): PassReward {
  const r: PassReward = n % 2 ? { coins: 150 + Math.floor(n / 10) * 50 } : { shards: 30 + Math.floor(n / 10) * 10 };
  if (n % 5 === 0) { delete r.shards; r.coins = undefined; r.std = 1; }
  if (n % 10 === 0) { r.std = undefined; r.fates = { enhanced: 1 }; }
  if (n === 15 || n === 30 || n === 45) r.ms = 10;
  if (n === 60) { r.fates = { enhanced: 2 }; r.ms = 30; }
  const item = items.free[n];
  if (item) r.item = item;
  return clean(r);
}
/** Pass I hands back about 1,000 Moonstone on Premium. From Pass II it hands back about 150 (30 at levels 1, 20 and 40,
 *  60 at level 60), and the levels that paid Moonstone pay Fates instead. */
function premiumAt(n: number, items: PassSeason['items'], lean = false): PassReward {
  const r: PassReward = {};
  if (!lean && n % 4 === 0) r.ms = 30;
  if (lean && (n === 20 || n === 40)) r.ms = 30;
  if (n % 5 === 0) r.fates = { enhanced: 2 };
  if (!r.ms && !r.fates) {
    const k = n % 4;
    if (k === 1) r.coins = 400;
    else if (k === 2) r.shards = 80;
    else r.fates = n % 3 ? { standard: 2 } : { moon: 1, luna: 1 };
  }
  if (n === 1) r.ms = lean ? 30 : 120;
  if (n === 15) r.xpCard = 1;
  if (n === 30) { r.ms = undefined; r.coinCard = 1; }
  if (n === 60) { r.ms = lean ? 60 : 460; r.fates = { enhanced: 6 }; }
  const item = items.premium[n];
  if (item) r.item = item;
  return clean(r);
}
function clean(r: PassReward): PassReward {
  for (const k of Object.keys(r) as (keyof PassReward)[]) if (r[k] === undefined) delete r[k];
  return r;
}
const trackCache = new Map<string, { free: PassReward[]; premium: PassReward[] }>();
/** both tracks of a season: the skins differ, and from Pass II Premium hands back less Moonstone */
export function tracksOf(season: PassSeason) {
  let t = trackCache.get(season.id);
  if (!t) {
    t = { free: Array.from({ length: PASS_LEVELS }, (_, i) => freeAt(i + 1, season.items)), premium: Array.from({ length: PASS_LEVELS }, (_, i) => premiumAt(i + 1, season.items, season.id !== 'moon1')) };
    trackCache.set(season.id, t);
  }
  return t;
}
export let FREE_TRACK: PassReward[] = tracksOf(SEASON).free;
export let PREMIUM_TRACK: PassReward[] = tracksOf(SEASON).premium;

/** Move every PASS_* value on to the season open at `now`. */
export function syncSeason(now = Date.now()) {
  const s = seasonAt(now);
  if (s === SEASON) return;
  SEASON = s; PASS_ID = s.id; PASS_NAME = s.name; PASS_THEME = s.theme; PASS_STARTS = s.starts; PASS_ENDS = s.ends;
  PASS_DAYS = Math.round((s.ends - s.starts) / 86400000); PASS_ITEMS = s.items;
  const t = tracksOf(s); FREE_TRACK = t.free; PREMIUM_TRACK = t.premium;
}
export const BONUS_FREE: PassReward = { coins: 200 };
export const BONUS_PREMIUM: PassReward = { std: 1 };

/** everything a track pays, added up (for the "worth it" line) */
export function trackTotal(track: PassReward[]) {
  const sum = { coins: 0, shards: 0, ms: 0, enh: 0, std: 0, items: 0 };
  for (const r of track) {
    sum.coins += r.coins ?? 0; sum.shards += r.shards ?? 0; sum.ms += r.ms ?? 0;
    sum.enh += r.fates?.enhanced ?? 0; sum.std += (r.std ?? 0) + (r.fates?.standard ?? 0); sum.items += r.item ? 1 : 0;
  }
  return sum;
}

// ---------------------------------------------------------------- the player's pass
export interface PassState {
  id: string; xp: number; premium: boolean; free: number[]; prem: number[];
  /** bonus levels claimed after 60 */
  bonus: number;
  /** last check-in day; today's games and whether the daily goal paid; this week's games and whether the weekly goal paid */
  checkin?: string; day?: { key: string; n: number; paid: boolean }; week?: { key: string; n: number; paid: boolean };
  /** the Tasks: per period, its key, what was counted and which tasks were claimed */
  tasks?: Partial<Record<Period, Bucket>>;
  /** 2: the skins moved (Moon Vault to level 1, Moon's Crown to 30); `paid30` marks a level 30 claimed while it still paid 160 Moonstone (Pass I only) */
  layout?: number; paid30?: boolean;
}
/** what a closed season still owed the player and sent them, for the notice on the pass */
export interface PassCarry { id: string; name: string; n: number; items: string[] }
export interface Bucket { key: string; n: Partial<Record<Metric, number>>; done: string[] }
const fresh = (): PassState => ({ id: PASS_ID, xp: 0, premium: false, free: [], prem: [], bonus: 0, layout: 2 });
export function passState(now = Date.now()): PassState {
  syncSeason(now);
  const s = getPrefs().bpass;
  return s && s.id === PASS_ID ? { ...fresh(), layout: undefined, ...s } : fresh();
}

/** The level reached in a state, for any season (they all share the same XP per level). */
const levelOf = (xp: number) => { let n = 1; while (n < PASS_LEVELS && xp >= STARTS[n + 1]) n++; return n; };
const bonusOf = (xp: number) => Math.min(BONUS_MAX, Math.max(0, Math.floor((xp - MAX_XP) / LEVEL_XP)));
/**
 * When the stored pass belongs to a season that has closed, send the player everything it still owed them (every
 * reached level on the free track, and on the premium one if they bought it, plus bonus levels), then start the new
 * season fresh. Called before anything changes the pass, so nothing earned is ever lost to the season changing.
 */
/** Level 40 of each pass used to give a Mafia card (Full Moon Job, Claw Crane) and now gives a Profiler clue card skin.
 * A player who already claimed the card keeps it and gets the new skin too, once. */
const SWAPPED: [string, string][] = [['card-bp1b', 'clue-bp1'], ['card-bp2b', 'clue-bp2']];
function grantSwapped() {
  const owned = getPrefs().owned ?? [];
  const add = SWAPPED.filter(([was, now]) => owned.includes(was) && !owned.includes(now)).map(([, now]) => now);
  if (add.length) setPrefs({ owned: [...owned, ...add] });
}

export function settle(now = Date.now()): PassCarry | null {
  syncSeason(now);
  grantSwapped();
  const s = getPrefs().bpass;
  if (!s || s.id === PASS_ID) return null;
  const old = seasonById(s.id);
  if (old && now < old.ends) return null; // a later season's pass (the clock went back): leave it be
  const carry: PassCarry = { id: s.id, name: old?.name ?? s.id, n: 0, items: [] };
  if (old) {
    const t = tracksOf(old);
    const lv = levelOf(s.xp);
    const pay = (r: PassReward) => { give(r); carry.n++; if (r.item) carry.items.push(r.item); };
    for (let i = 1; i <= lv; i++) {
      if (!(s.free ?? []).includes(i)) pay(t.free[i - 1]);
      if (s.premium && !(s.prem ?? []).includes(i)) {
        let r = t.premium[i - 1];
        if (old.id === 'moon1' && i === 60 && s.paid30 && r.ms) r = { ...r, ms: r.ms - 160 };
        pay(r);
      }
    }
    const bonus = Math.max(0, bonusOf(s.xp) - (s.bonus ?? 0));
    for (let k = 0; k < bonus; k++) { pay(BONUS_FREE); if (s.premium) pay(BONUS_PREMIUM); }
  }
  setPrefs({ bpass: fresh(), bpassCarry: carry.n > 0 ? carry : undefined });
  return carry;
}
export const passCarry = (): PassCarry | null => getPrefs().bpassCarry ?? null;
export const clearCarry = () => setPrefs({ bpassCarry: undefined });
const save = (s: PassState) => setPrefs({ bpass: s });
export function usePass() { usePrefs(); return passState(); }

/** the level reached (1..60) and how far into the next one */
export function passLevel(xp = passState().xp) {
  const level = levelOf(xp);
  const into = xp - STARTS[level];
  return { level, into: level < PASS_LEVELS ? into : into % LEVEL_XP, need: level < PASS_LEVELS ? levelXp(level + 1) : LEVEL_XP, bonusEarned: bonusOf(xp) };
}

function addXp(s: PassState, n: number, now: Date): PassState {
  const gain = Math.round(n * (s.premium ? PREMIUM_XP : 1) * (doubleXpOn(now.getTime()) ? 2 : 1));
  return { ...s, xp: s.xp + gain };
}

function bucket(s: PassState, p: Period, now: Date): Bucket {
  const b = s.tasks?.[p];
  const key = keyOf(p, now);
  return b && b.key === key ? b : { key, n: {}, done: [] };
}
function count(s: PassState, add: Partial<Record<Metric, number>>, now: Date): PassState {
  const tasks: Partial<Record<Period, Bucket>> = { ...s.tasks };
  for (const p of PERIODS) {
    const b = bucket(s, p, now);
    const n = { ...b.n };
    for (const [m, v] of Object.entries(add) as [Metric, number][]) n[m] = (n[m] ?? 0) + v;
    tasks[p] = { ...b, n };
  }
  return { ...s, tasks };
}
/** Count something toward the Tasks (wishes, a roulette spin). */
export function passTrack(metric: Metric, n = 1, now = new Date()) {
  settle(now.getTime());
  if (!passOpen(now.getTime()) || n <= 0) return;
  save(count(passState(), { [metric]: n }, now));
}

/** After every finished game: a little pass XP (doubled by an XP card that is still running), and the Tasks count it. */
export function passGame(info: { won: boolean; game?: string; online?: boolean }, now = new Date()): number {
  settle(now.getTime());
  if (!passOpen(now.getTime())) return 0;
  let s = passState();
  const before = s.xp;
  const card = boosts().xp > 0 ? 2 : 1;
  s = addXp(s, (XP_GAME + (info.won ? XP_WIN : 0)) * card, now);
  s = count(s, { game: 1, win: info.won ? 1 : 0, mafia: info.game === 'mafia' ? 1 : 0, uc: info.game === 'uc' ? 1 : 0, online: info.online ? 1 : 0 }, now);
  save(s);
  return s.xp - before;
}

/** a task's progress now: counted, done, claimed */
export function taskState(task: PassTask, now = new Date()) {
  const b = bucket(passState(), task.period, now);
  const have = Math.min(task.goal, b.n[task.metric] ?? 0);
  return { have, done: have >= task.goal, claimed: b.done.includes(task.id) };
}
export const taskReady = (task: PassTask, now = new Date()) => { const t = taskState(task, now); return t.done && !t.claimed; };
/** Claim one finished task's pass XP; returns the XP gained (0 if not ready). */
export function claimTask(id: string, now = new Date()): number {
  const task = TASKS.find((t) => t.id === id);
  if (!task) return 0;
  settle(now.getTime());
  if (!passOpen(now.getTime()) || !taskReady(task, now)) return 0;
  let s = passState();
  const b = bucket(s, task.period, now);
  s = { ...s, tasks: { ...s.tasks, [task.period]: { ...b, done: [...b.done, id] } } };
  const before = s.xp;
  s = addXp(s, task.xp, now);
  save(s);
  return s.xp - before;
}
/** Claim every finished task (of one period, or all); returns the XP gained. */
export function claimTasks(period?: Period, now = new Date()): number {
  let xp = 0;
  for (const t of TASKS) if ((!period || t.period === period) && taskReady(t, now)) xp += claimTask(t.id, now);
  return xp;
}
export const tasksReady = (period?: Period, now = new Date()) => TASKS.filter((t) => (!period || t.period === period) && taskReady(t, now)).length;

export const checkedIn = (now = new Date()) => passState().checkin === dayKey(now);
/** The daily check-in: counts toward the check-in tasks and claims today's at once. Returns the XP gained. */
export function passCheckIn(now = new Date()): number {
  settle(now.getTime());
  if (!passOpen(now.getTime()) || checkedIn(now)) return 0;
  save({ ...count(passState(), { checkin: 1 }, now), checkin: dayKey(now) });
  return claimTask('d-checkin', now);
}

/** Since the skins moved, a premium level claimed earlier gives whatever skin sits there now (skins already owned
 *  stay), and a level 30 claimed while it still paid 160 Moonstone takes that off level 60 so nobody gets it twice. */
export function passUpgrade() {
  settle();
  const s = passState();
  if (s.id !== 'moon1' || (s.layout ?? 1) >= 2) return;
  const paid30 = s.prem.includes(30);
  save({ ...s, layout: 2, paid30: paid30 || undefined });
  for (const n of s.prem) { const item = PASS_ITEMS.premium[n]; if (item) give({ item }); }
}
function give(r: PassReward) {
  grantPrize(r);
  if (r.std) { const w = wallet(); setPrefs({ stdFates: w.stdFates + r.std }); }
  if (r.item) { const w = wallet(); if (!w.owned.includes(r.item)) setPrefs({ owned: [...wallet().owned, r.item] }); }
}

export type Track = 'free' | 'premium';
export const isClaimed = (track: Track, n: number) => (track === 'free' ? passState().free : passState().prem).includes(n);
export const canClaim = (track: Track, n: number) => {
  const s = passState();
  return n <= passLevel(s.xp).level && (track === 'free' || s.premium) && !(track === 'free' ? s.free : s.prem).includes(n);
};
/** Claim one level's reward. What was earned can still be claimed after the pass closes. */
export function claimLevel(track: Track, n: number): PassReward | null {
  if (!canClaim(track, n)) return null;
  passUpgrade();
  const s = passState();
  let r = (track === 'free' ? FREE_TRACK : PREMIUM_TRACK)[n - 1];
  if (track === 'premium' && n === 60 && s.id === 'moon1' && s.paid30 && r.ms) r = { ...r, ms: r.ms - 160 };
  save(track === 'free' ? { ...s, free: [...s.free, n] } : { ...s, prem: [...s.prem, n] });
  give(r);
  return r;
}
export const bonusWaiting = () => { const s = passState(); return Math.max(0, passLevel(s.xp).bonusEarned - s.bonus); };
/** Everything waiting: every reached level on both tracks (premium only if bought) and the bonus levels. */
export function claimAll(out?: { r: PassReward; track: Track; level: number }[]): number {
  passUpgrade();
  let n = 0;
  const { level } = passLevel();
  for (let i = 1; i <= level; i++) {
    for (const track of ['free', 'premium'] as const) {
      const r = claimLevel(track, i);
      if (r) { n++; out?.push({ r, track, level: i }); }
    }
  }
  const extra = bonusWaiting();
  if (extra > 0) {
    const s = passState();
    for (let k = 0; k < extra; k++) {
      give(BONUS_FREE); out?.push({ r: BONUS_FREE, track: 'free', level: PASS_LEVELS + s.bonus + k + 1 });
      if (s.premium) { give(BONUS_PREMIUM); out?.push({ r: BONUS_PREMIUM, track: 'premium', level: PASS_LEVELS + s.bonus + k + 1 }); }
    }
    save({ ...passState(), bonus: s.bonus + extra });
    n += extra;
  }
  return n;
}
export const claimWaiting = () => {
  const s = passState();
  const { level } = passLevel(s.xp);
  let n = 0;
  for (let i = 1; i <= level; i++) { if (!s.free.includes(i)) n++; if (s.premium && !s.prem.includes(i)) n++; }
  return n + bonusWaiting();
};

// ---------------------------------------------------------------- buying with Moonstone
export type PassBuy = 'ok' | 'poor' | 'owned' | 'closed' | 'max';
function payMs(n: number) {
  const w = wallet();
  if (w.moonstones < n) return false;
  setPrefs({ moonstones: w.moonstones - n });
  return true;
}
export function buyPremium(plus = false, now = Date.now()): PassBuy {
  settle(now);
  if (!passOpen(now)) return 'closed';
  const s = passState();
  if (s.premium) return 'owned';
  if (!payMs(plus ? PREMIUM_PLUS_PRICE : PREMIUM_PRICE)) return 'poor';
  // Premium+: 15 levels up, keeping the way into the current one (as far as the new level allows); not past 60
  const lv = levelOf(s.xp), to = Math.min(PASS_LEVELS, lv + PLUS_LEVELS);
  const xp = !plus ? s.xp : to >= PASS_LEVELS ? Math.max(s.xp, MAX_XP) : Math.max(s.xp, STARTS[to] + Math.min(s.xp - STARTS[lv], levelXp(to + 1) - 1));
  save({ ...s, premium: true, xp });
  return 'ok';
}
/** Buy one level (the XP to the next level's start). Not past 60. */
export function buyLevel(now = Date.now()): PassBuy {
  settle(now);
  if (!passOpen(now)) return 'closed';
  const s = passState();
  const lv = passLevel(s.xp).level;
  if (lv >= PASS_LEVELS) return 'max';
  if (!payMs(LEVEL_PRICE)) return 'poor';
  save({ ...s, xp: STARTS[lv + 1] });
  return 'ok';
}
