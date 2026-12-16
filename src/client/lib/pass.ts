import { getPrefs, setPrefs, usePrefs } from './prefs';
import { wallet } from './cosmetics';
import { boosts, dayKey, grantPrize, type Prize } from './shop';
import { weekKey } from './progress';

/* ============================================================ Moon's Battle Pass I: Silver Moon
 * 40 days, 17 December 2026 to 25 January 2027 (Jakarta time), 60 levels.
 *  - Pass XP comes from every finished game (more for a win), a daily check-in, a daily goal (3 games)
 *    and a weekly goal (15 games). An XP card doubles a game's pass XP too.
 *  - Free track: something on every level, two event-only skins.
 *  - Premium (Moonstone): a much bigger reward on every level, 1,000 Moonstone back over the pass (more than
 *    it costs), 28 Enhanced Fates and nine event-only skins, ending in the Celestial frame Moon's Crown.
 *    Premium also earns 10% more pass XP. Premium+ adds 15 levels at once; single levels can be bought.
 *  - After level 60 every further 800 XP is a bonus level (Stardust, and a Standard Fate on Premium).
 *  - Event-tier skins (Special, Eternal, Celestial): never in a wish, gone when the pass ends.
 * Days and weeks follow the player's own clock, like the daily missions and the Shop. */

const WIB = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) - 7 * 3600000;
export const PASS_ID = 'moon1';
export const PASS_NAME = 'Moon’s Battle Pass I';
export const PASS_THEME = 'Silver Moon';
export const PASS_STARTS = WIB(2026, 12, 17);
/** the pass closes at midnight after 25 January */
export const PASS_ENDS = WIB(2027, 1, 26);
export const PASS_DAYS = Math.round((PASS_ENDS - PASS_STARTS) / 86400000);
export const PASS_LEVELS = 60;
export const LEVEL_XP = 800;
export const BONUS_MAX = 40;

export const PREMIUM_PRICE = 600;
export const PREMIUM_PLUS_PRICE = 960;
export const PLUS_LEVELS = 15;
export const LEVEL_PRICE = 30;

export const XP_GAME = 120;
export const XP_WIN = 60;
export const XP_CHECKIN = 250;
export const DAILY_GOAL = 3;
export const XP_DAILY = 350;
export const WEEKLY_GOAL = 15;
export const XP_WEEKLY = 1500;
/** Premium earns this much more pass XP */
export const PREMIUM_XP = 1.1;

export const passOpen = (now = Date.now()) => now >= PASS_STARTS && now < PASS_ENDS;

/** Open the Shop on a category (the Home card opens the pass). */
const SHOP_START = 'nightfall.shop.start';
export function openShopOn(cat: string) { try { sessionStorage.setItem(SHOP_START, cat); } catch { /* private mode */ } }
export function shopStart(): string | null {
  try { const c = sessionStorage.getItem(SHOP_START); sessionStorage.removeItem(SHOP_START); return c; } catch { return null; }
}

// ---------------------------------------------------------------- what each level pays
export interface PassReward extends Prize { item?: string; std?: number }
/** the event skins, by where they sit */
export const PASS_ITEMS = {
  free: { 20: 'bp1-crescent', 40: 'pol-bp1' } as Record<number, string>,
  premium: { 1: 'card-bp1', 10: 'moth-bp1', 20: 'bp1-tide', 25: 'cc-bp1', 35: 'cf-bp1', 40: 'card-bp1b', 45: 'sk-bp1', 50: 'moth-bp1b', 60: 'bp1-crown' } as Record<number, string>
};

function freeAt(n: number): PassReward {
  const r: PassReward = n % 2 ? { coins: 150 + Math.floor(n / 10) * 50 } : { shards: 30 + Math.floor(n / 10) * 10 };
  if (n % 5 === 0) { delete r.shards; r.coins = undefined; r.std = 1; }
  if (n % 10 === 0) { r.std = undefined; r.fates = { enhanced: 1 }; }
  if (n === 15 || n === 30 || n === 45) r.ms = 10;
  if (n === 60) { r.fates = { enhanced: 2 }; r.ms = 30; }
  const item = PASS_ITEMS.free[n];
  if (item) r.item = item;
  return clean(r);
}
function premiumAt(n: number): PassReward {
  const r: PassReward = {};
  if (n % 4 === 0) r.ms = 30;
  if (n % 5 === 0) r.fates = { enhanced: 2 };
  if (!r.ms && !r.fates) {
    const k = n % 4;
    if (k === 1) r.coins = 400;
    else if (k === 2) r.shards = 80;
    else r.fates = n % 3 ? { standard: 2 } : { moon: 1, luna: 1 };
  }
  if (n === 1) r.ms = 120;
  if (n === 15) r.xpCard = 1;
  if (n === 30) { r.ms = 160; r.coinCard = 1; }
  if (n === 60) { r.ms = 300; r.fates = { enhanced: 6 }; }
  const item = PASS_ITEMS.premium[n];
  if (item) r.item = item;
  return clean(r);
}
function clean(r: PassReward): PassReward {
  for (const k of Object.keys(r) as (keyof PassReward)[]) if (r[k] === undefined) delete r[k];
  return r;
}
export const FREE_TRACK: PassReward[] = Array.from({ length: PASS_LEVELS }, (_, i) => freeAt(i + 1));
export const PREMIUM_TRACK: PassReward[] = Array.from({ length: PASS_LEVELS }, (_, i) => premiumAt(i + 1));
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
}
const fresh = (): PassState => ({ id: PASS_ID, xp: 0, premium: false, free: [], prem: [], bonus: 0 });
export function passState(): PassState {
  const s = getPrefs().bpass;
  return s && s.id === PASS_ID ? { ...fresh(), ...s } : fresh();
}
const save = (s: PassState) => setPrefs({ bpass: s });
export function usePass() { usePrefs(); return passState(); }

/** the level reached (1..60) and how far into the next one */
export function passLevel(xp = passState().xp) {
  const raw = Math.floor(xp / LEVEL_XP) + 1;
  const level = Math.min(raw, PASS_LEVELS);
  const into = level < PASS_LEVELS ? xp - (level - 1) * LEVEL_XP : xp - (PASS_LEVELS - 1) * LEVEL_XP;
  const bonusEarned = Math.min(BONUS_MAX, Math.max(0, Math.floor((xp - (PASS_LEVELS - 1) * LEVEL_XP) / LEVEL_XP)));
  return { level, into: level < PASS_LEVELS ? into : into % LEVEL_XP, need: LEVEL_XP, bonusEarned };
}

function addXp(s: PassState, n: number): PassState {
  const gain = Math.round(n * (s.premium ? PREMIUM_XP : 1));
  return { ...s, xp: s.xp + gain };
}

/** After every finished game: pass XP (doubled by an XP card that is still running), the daily and weekly goals. */
export function passGame(won: boolean, now = new Date()): number {
  if (!passOpen(now.getTime())) return 0;
  let s = passState();
  const before = s.xp;
  const card = boosts().xp > 0 ? 2 : 1;
  s = addXp(s, (XP_GAME + (won ? XP_WIN : 0)) * card);
  const d = dayKey(now), w = weekKey(now);
  const day = s.day?.key === d ? s.day : { key: d, n: 0, paid: false };
  const week = s.week?.key === w ? s.week : { key: w, n: 0, paid: false };
  const nextDay = { ...day, n: day.n + 1 }, nextWeek = { ...week, n: week.n + 1 };
  if (!nextDay.paid && nextDay.n >= DAILY_GOAL) { s = addXp(s, XP_DAILY); nextDay.paid = true; }
  if (!nextWeek.paid && nextWeek.n >= WEEKLY_GOAL) { s = addXp(s, XP_WEEKLY); nextWeek.paid = true; }
  save({ ...s, day: nextDay, week: nextWeek });
  return s.xp - before;
}

export const checkedIn = (now = new Date()) => passState().checkin === dayKey(now);
export function passCheckIn(now = new Date()): number {
  if (!passOpen(now.getTime()) || checkedIn(now)) return 0;
  const s = passState();
  const next = addXp(s, XP_CHECKIN);
  save({ ...next, checkin: dayKey(now) });
  return next.xp - s.xp;
}
export const todayGames = (now = new Date()) => { const s = passState(); return s.day?.key === dayKey(now) ? s.day.n : 0; };
export const weekGames = (now = new Date()) => { const s = passState(); return s.week?.key === weekKey(now) ? s.week.n : 0; };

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
  const s = passState();
  const r = (track === 'free' ? FREE_TRACK : PREMIUM_TRACK)[n - 1];
  save(track === 'free' ? { ...s, free: [...s.free, n] } : { ...s, prem: [...s.prem, n] });
  give(r);
  return r;
}
export const bonusWaiting = () => { const s = passState(); return Math.max(0, passLevel(s.xp).bonusEarned - s.bonus); };
/** Everything waiting: every reached level on both tracks (premium only if bought) and the bonus levels. */
export function claimAll(): number {
  let n = 0;
  const { level } = passLevel();
  for (let i = 1; i <= level; i++) {
    if (claimLevel('free', i)) n++;
    if (claimLevel('premium', i)) n++;
  }
  const extra = bonusWaiting();
  if (extra > 0) {
    const s = passState();
    for (let k = 0; k < extra; k++) { give(BONUS_FREE); if (s.premium) give(BONUS_PREMIUM); }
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
  if (!passOpen(now)) return 'closed';
  const s = passState();
  if (s.premium) return 'owned';
  if (!payMs(plus ? PREMIUM_PLUS_PRICE : PREMIUM_PRICE)) return 'poor';
  const xp = plus ? Math.max(s.xp, Math.min(s.xp + PLUS_LEVELS * LEVEL_XP, (PASS_LEVELS - 1) * LEVEL_XP)) : s.xp;
  save({ ...s, premium: true, xp });
  return 'ok';
}
/** Buy one level (the XP to the next level's start). Not past 60. */
export function buyLevel(now = Date.now()): PassBuy {
  if (!passOpen(now)) return 'closed';
  const s = passState();
  const lv = passLevel(s.xp).level;
  if (lv >= PASS_LEVELS) return 'max';
  if (!payMs(LEVEL_PRICE)) return 'poor';
  save({ ...s, xp: lv * LEVEL_XP });
  return 'ok';
}
