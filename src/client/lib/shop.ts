import { getPrefs, setPrefs } from './prefs';
import { FRAMES, MAX_CONS, SHARDS_PER_FATE, giveFates, isReleased, itemById, wallet, GAME_KINDS } from './cosmetics';
import type { FateKind, FrameDef } from './cosmetics';
import { weekKey } from './progress';

/* ============================================================ the Shop's extras
 * Star Shop     shards buy a copy of a skin: owned already, it becomes the next star of its constellation.
 *               Four Legendaries from the standard pool, picked again every 7 weeks, 2 of each per 7 weeks;
 *               the two standard Mythicals (Astrolabe, Star map), 1 of each per week.
 * Shard trade   shards for the game currencies (Moon, Lup, Dusk, Ink, Lamp, Luna), 5 trades a week in all.
 * Boost cards   2× XP or 2× Stardust for your next games.
 * Deals!        three bundles a day at a discount, one of each.
 * Roulette      one free spin a day.
 * Daily Moonstone  5 Moonstone free, claimed by hand once a day.
 * Weekly Moon Pack  paid once with Moonstone, then a Fate and shards to claim every day for 7 days.
 * Days and weeks follow the player's own clock, like the daily missions (weeks start on Monday). */

export const STAR_LEG_PRICE = 800;
export const STAR_LEG_LIMIT = 2;
export const STAR_MYTH_PRICE = 4800;
export const STAR_MYTH_LIMIT = 1;
export const STAR_MYTHS = ['astrolabe', 'constellation'];
export const STAR_WEEKS = 7;
export const TRADE_LIMIT = 5;
export const XP_CARD_PRICE = 250;
export const COIN_CARD_PRICE = 300;
/** games a boost card lasts */
export const BOOST_GAMES = 10;

const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayKey = (now = new Date()) => dateKey(now);
/** the first Monday the Star Shop counts its 7-week rounds from */
const STAR_EPOCH = new Date(2026, 11, 14);
export function starRound(now = new Date()): { n: number; ends: number } {
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const weeks = Math.floor(Math.round((mon.getTime() - STAR_EPOCH.getTime()) / 86400000) / 7);
  const n = Math.floor(weeks / STAR_WEEKS);
  const end = new Date(STAR_EPOCH.getFullYear(), STAR_EPOCH.getMonth(), STAR_EPOCH.getDate() + (n + 1) * STAR_WEEKS * 7);
  return { n, ends: end.getTime() };
}
/** midnight tonight and next Monday, for the countdowns */
export const dayEnds = (now = new Date()) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
export const weekEnds = (now = new Date()) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7 - ((now.getDay() + 6) % 7)).getTime();

/** a small seeded random, so everyone sees the same picks on the same day */
function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
function pick<T>(list: T[], n: number, seed: string): T[] {
  const r = rng(seed), a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}

// ---------------------------------------------------------------- the log of what was bought
type Log = Record<string, number>;
const log = (): Log => getPrefs().shopLog ?? {};
const count = (key: string) => log()[key] ?? 0;
function bump(key: string, now = new Date()) {
  // only this round's keys are kept
  const keep = [`d:${dayKey(now)}`, `spin:${dayKey(now)}`, `ms:${dayKey(now)}`, `w:${weekKey(now)}`, `s:${starRound(now).n}:`];
  const next: Log = {};
  for (const [k, v] of Object.entries(log())) if (keep.some((p) => k.startsWith(p))) next[k] = v;
  next[key] = (next[key] ?? 0) + 1;
  setPrefs({ shopLog: next });
}
function pay(coins: number, shards: number) {
  const w = wallet();
  if (w.coins < coins || w.shards < shards) return false;
  setPrefs({ coins: w.coins - coins, shards: w.shards - shards });
  return true;
}

// ---------------------------------------------------------------- copies of a skin
/** What one more copy of a skin does: a new skin, the next star of its constellation, or nothing (C6). */
export function copyState(id: string): 'new' | 'star' | 'full' {
  const w = wallet();
  if (!w.owned.includes(id)) return 'new';
  return (w.cons[id] ?? 0) + (w.stellas[id] ?? 0) >= MAX_CONS ? 'full' : 'star';
}
function giveCopy(id: string) {
  const w = wallet(), p = getPrefs();
  if (!w.owned.includes(id)) setPrefs({ owned: [...w.owned, id] });
  else setPrefs({ stellas: { ...(p.stellas ?? {}), [id]: (p.stellas?.[id] ?? 0) + 1 } });
}

// ---------------------------------------------------------------- Star Shop
export function starLegendaries(now = new Date()): FrameDef[] {
  const pool = FRAMES.filter((f) => f.rarity === 'legendary' && (!f.pool || f.pool === 'standard') && isReleased(f, now.getTime()));
  return pick(pool, 4, `star-${starRound(now).n}`);
}
export const starMythicals = (): FrameDef[] => STAR_MYTHS.map((id) => itemById(id)).filter((f): f is FrameDef => !!f);
export function starLeft(id: string, now = new Date()): number {
  const myth = STAR_MYTHS.includes(id);
  return myth ? STAR_MYTH_LIMIT - count(`w:${weekKey(now)}:myth:${id}`) : STAR_LEG_LIMIT - count(`s:${starRound(now).n}:${id}`);
}
export type BuyResult = 'ok' | 'poor' | 'limit' | 'full';
export function buyStar(id: string, now = new Date()): BuyResult {
  const myth = STAR_MYTHS.includes(id);
  if (!myth && !starLegendaries(now).some((f) => f.id === id)) return 'limit';
  if (starLeft(id, now) <= 0) return 'limit';
  if (copyState(id) === 'full') return 'full';
  if (!pay(0, myth ? STAR_MYTH_PRICE : STAR_LEG_PRICE)) return 'poor';
  giveCopy(id);
  bump(myth ? `w:${weekKey(now)}:myth:${id}` : `s:${starRound(now).n}:${id}`, now);
  return 'ok';
}

// ---------------------------------------------------------------- shards for game currencies
export const tradesLeft = (now = new Date()) => Math.max(0, TRADE_LIMIT - count(`w:${weekKey(now)}:trade`));
export function tradeForGame(kind: FateKind, now = new Date()): BuyResult {
  if (!GAME_KINDS.includes(kind) && kind !== 'luna') return 'limit';
  if (tradesLeft(now) <= 0) return 'limit';
  if (!pay(0, SHARDS_PER_FATE)) return 'poor';
  giveFates(kind, 1);
  bump(`w:${weekKey(now)}:trade`, now);
  return 'ok';
}

// ---------------------------------------------------------------- boost cards
export interface Boosts { xp: number; coin: number; bonusXp: number }
export const boosts = (): Boosts => ({ xp: 0, coin: 0, bonusXp: 0, ...(getPrefs().boosts ?? {}) });
function addBoost(kind: 'xp' | 'coin', games = BOOST_GAMES) {
  const b = boosts();
  setPrefs({ boosts: { ...b, [kind]: b[kind] + games } });
}
export function buyBoost(kind: 'xp' | 'coin'): BuyResult {
  if (!pay(kind === 'xp' ? XP_CARD_PRICE : COIN_CARD_PRICE, 0)) return 'poor';
  addBoost(kind);
  return 'ok';
}
/** At the end of a game: the Stardust it pays, doubled while a coin card lasts. */
export function boostCoins(amount: number): number {
  const b = boosts();
  if (b.coin <= 0 || amount <= 0) return amount;
  setPrefs({ boosts: { ...b, coin: b.coin - 1 } });
  return amount * 2;
}
/** At the end of a game: the XP it earned again, while an XP card lasts. */
export function boostXp(gameXp: number) {
  const b = boosts();
  if (b.xp <= 0) return;
  setPrefs({ boosts: { ...b, xp: b.xp - 1, bonusXp: b.bonusXp + gameXp } });
}

// ---------------------------------------------------------------- what a deal or a spin pays
export interface Prize { coins?: number; shards?: number; ms?: number; fates?: Partial<Record<FateKind, number>>; xpCard?: number; coinCard?: number }
export function grantPrize(p: Prize) {
  const w = wallet();
  if (p.coins || p.shards || p.ms) setPrefs({ coins: w.coins + (p.coins ?? 0), shards: w.shards + (p.shards ?? 0), moonstones: w.moonstones + (p.ms ?? 0) });
  for (const [k, n] of Object.entries(p.fates ?? {})) giveFates(k as FateKind, n ?? 0);
  if (p.xpCard) addBoost('xp', BOOST_GAMES * p.xpCard);
  if (p.coinCard) addBoost('coin', BOOST_GAMES * p.coinCard);
}

// ---------------------------------------------------------------- Deals!
export interface Deal { id: string; name: string; prize: Prize; was: number; price: number; icon: 'enhanced' | 'standard' | 'games' | 'cards' | 'shards' | 'luna' | 'mix' }
const each = (n: number) => Object.fromEntries(['moon', 'lup', 'dusk', 'ink', 'lamp', 'luna', 'lens'].map((k) => [k, n])) as Partial<Record<FateKind, number>>;
export const DEALS: Deal[] = [
  { id: 'enh5', name: '5 Enhanced Fates', prize: { fates: { enhanced: 5 } }, was: 800, price: 560, icon: 'enhanced' },
  { id: 'std10', name: '10 Standard Fates + XP card', prize: { fates: { standard: 10 }, xpCard: 1 }, was: 1850, price: 1200, icon: 'standard' },
  { id: 'games', name: '2 of every game shard', prize: { fates: each(2) }, was: 1920, price: 1150, icon: 'games' },
  { id: 'cards', name: 'XP card + Stardust card', prize: { xpCard: 1, coinCard: 1 }, was: 550, price: 330, icon: 'cards' },
  { id: 'shards', name: '300 shards', prize: { shards: 300 }, was: 800, price: 480, icon: 'shards' },
  { id: 'flash', name: 'Flash: 1 Enhanced Fate', prize: { fates: { enhanced: 1 } }, was: 160, price: 99, icon: 'enhanced' },
  { id: 'luna', name: '3 Shards of Luna + 2 Shards of Moon', prize: { fates: { luna: 3, moon: 2 } }, was: 800, price: 520, icon: 'luna' },
  { id: 'mix', name: '3 Enhanced + 3 Standard Fates', prize: { fates: { enhanced: 3, standard: 3 } }, was: 960, price: 640, icon: 'mix' }
];
export const todaysDeals = (now = new Date()): Deal[] => pick(DEALS, 3, `deals-${dayKey(now)}`);
export const dealBought = (id: string, now = new Date()) => count(`d:${dayKey(now)}:${id}`) > 0;
export function buyDeal(id: string, now = new Date()): BuyResult {
  const d = todaysDeals(now).find((x) => x.id === id);
  if (!d || dealBought(id, now)) return 'limit';
  if (!pay(d.price, 0)) return 'poor';
  grantPrize(d.prize);
  bump(`d:${dayKey(now)}:${id}`, now);
  return 'ok';
}

// ---------------------------------------------------------------- the daily roulette
export interface Slice { id: string; label: string; prize: Prize; weight: number; color: string }
export const WHEEL: Slice[] = [
  { id: 'c150', label: '150', prize: { coins: 150 }, weight: 28, color: '#25232c' },
  { id: 'sh90', label: '90', prize: { shards: 90 }, weight: 18, color: '#1c2836' },
  { id: 'std', label: '1', prize: { fates: { standard: 1 } }, weight: 14, color: '#25232c' },
  { id: 'xp', label: 'XP', prize: { xpCard: 1 }, weight: 8, color: '#1b2d27' },
  { id: 'c300', label: '300', prize: { coins: 300 }, weight: 16, color: '#25232c' },
  { id: 'enh', label: '1', prize: { fates: { enhanced: 1 } }, weight: 6, color: '#2a2136' },
  { id: 'coin', label: '2×', prize: { coinCard: 1 }, weight: 7, color: '#25232c' },
  { id: 'ms50', label: '50', prize: { ms: 50 }, weight: 3, color: '#e8c27a' }
];
export const spunToday = (now = new Date()) => count(`spin:${dayKey(now)}`) > 0;
/** Spin once (free, once a day). Returns the slice it landed on, or null if today's spin is used. */
export function spin(now = new Date(), r: () => number = Math.random): number | null {
  if (spunToday(now)) return null;
  const total = WHEEL.reduce((s, x) => s + x.weight, 0);
  let roll = r() * total, i = 0;
  for (; i < WHEEL.length - 1; i++) { roll -= WHEEL[i].weight; if (roll < 0) break; }
  grantPrize(WHEEL[i].prize);
  bump(`spin:${dayKey(now)}`, now);
  return i;
}

// ---------------------------------------------------------------- Moonstone, the premium currency
/** Free Moonstone, once a day: a reason to come back, and a slow way to save up for the pass. */
export const DAILY_MS = 5;
export const msClaimedToday = (now = new Date()) => count(`ms:${dayKey(now)}`) > 0;
export function claimDailyMs(now = new Date()): BuyResult {
  if (msClaimedToday(now)) return 'limit';
  grantPrize({ ms: DAILY_MS });
  bump(`ms:${dayKey(now)}`, now);
  return 'ok';
}
/** What Moonstone buys. It is the fast way: a Fate for 16, where Stardust takes 160. */
export interface MoonItem { id: string; name: string; cost: number; prize: Prize; icon: 'enhanced' | 'standard' | 'shards' | 'coins' | 'cards'; count?: number }
/** Priced so every offer is worth about 10 to 11 Stardust per Moonstone (a Fate is 160 Stardust, 60 shards make a
 *  Fate); ten Fates at once are a little cheaper. The Weekly Moon Pack stays the best deal, once a week. */
export const MOON_SHOP: MoonItem[] = [
  { id: 'm-enh1', name: 'Enhanced Night’s Fate', cost: 16, prize: { fates: { enhanced: 1 } }, icon: 'enhanced' },
  { id: 'm-enh10', name: 'Enhanced Night’s Fate', cost: 150, prize: { fates: { enhanced: 10 } }, icon: 'enhanced', count: 10 },
  { id: 'm-std10', name: 'Standard Night’s Fate', cost: 140, prize: { fates: { standard: 10 } }, icon: 'standard', count: 10 },
  { id: 'm-shards', name: '500 shards', cost: 120, prize: { shards: 500 }, icon: 'shards' },
  { id: 'm-coins', name: '1500 Stardust', cost: 140, prize: { coins: 1500 }, icon: 'coins' },
  { id: 'm-cards', name: 'XP card + Stardust card', cost: 30, prize: { xpCard: 1, coinCard: 1 }, icon: 'cards' }
];
export function buyMoon(id: string): BuyResult {
  const it = MOON_SHOP.find((m) => m.id === id);
  if (!it) return 'limit';
  const w = wallet();
  if (w.moonstones < it.cost) return 'poor';
  setPrefs({ moonstones: w.moonstones - it.cost });
  grantPrize(it.prize);
  return 'ok';
}
/** The Weekly Moon Pack: bought once with Moonstone, then each of the next 7 days (the day it is bought included) has
 * an Enhanced Fate and 100 shards to claim by hand. A day not claimed is gone. It can be bought again once it ends.
 * Worth it: 7 Fates (112 Moonstone in the shop) and 700 shards (168) for 90. */
export const WEEK_PACK_COST = 90;
export const WEEK_PACK_DAYS = 7;
export const WEEK_PACK_DAILY: Prize = { fates: { enhanced: 1 }, shards: 100 };
const dayFrom = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
/** which day of the pack today is (0..6), or null when there is no pack running */
export function weekPackDay(now = new Date()): number | null {
  const p = getPrefs().weekPack;
  if (!p) return null;
  const i = Math.round((dayFrom(dayKey(now)) - dayFrom(p.from)) / 86400000);
  return i >= 0 && i < WEEK_PACK_DAYS ? i : null;
}
export const weekPackReady = (now = new Date()) => { const i = weekPackDay(now); return i !== null && !(getPrefs().weekPack?.got ?? []).includes(i); };
export function buyWeekPack(now = new Date()): BuyResult {
  if (weekPackDay(now) !== null) return 'limit';
  const w = wallet();
  if (w.moonstones < WEEK_PACK_COST) return 'poor';
  setPrefs({ moonstones: w.moonstones - WEEK_PACK_COST, weekPack: { from: dayKey(now), got: [] } });
  return 'ok';
}
export function claimWeekPack(now = new Date()): BuyResult {
  const i = weekPackDay(now);
  if (i === null || !weekPackReady(now)) return 'limit';
  grantPrize(WEEK_PACK_DAILY);
  const p = getPrefs().weekPack!;
  setPrefs({ weekPack: { ...p, got: [...p.got, i] } });
  return 'ok';
}

/** Top-up packs in rupiah, shown for when paying with real money is set up. Nothing can be bought yet.
 * The first buy of each pack doubles it (100% bonus); every buy after that adds 20%. */
export interface MoonPack { ms: number; price: number }
export const MOON_PACKS: MoonPack[] = [
  { ms: 160, price: 4990 }, { ms: 320, price: 9990 }, { ms: 640, price: 17990 }, { ms: 1280, price: 34990 },
  { ms: 2000, price: 54990 }, { ms: 3280, price: 89990 }, { ms: 6400, price: 179990 }
];
export const packFirst = (pk: MoonPack) => !(getPrefs().moonPacks ?? []).includes(pk.ms);
export const packBonus = (pk: MoonPack) => (packFirst(pk) ? pk.ms : Math.round(pk.ms * 0.2));
/** For the payment step, once there is one: adds the pack and its bonus, and marks the first buy used. */
export function grantPack(pk: MoonPack) {
  const bonus = packBonus(pk);
  setPrefs({ moonstones: wallet().moonstones + pk.ms + bonus, moonPacks: [...new Set([...(getPrefs().moonPacks ?? []), pk.ms])] });
  return pk.ms + bonus;
}
