import { getPrefs, setPrefs, usePrefs } from './prefs';
import { grant, stats, type Reward } from './progress';
import { FRAMES, RARITY_ORDER, wallet } from './cosmetics';
import { xmasState } from './xmas';

/* ============================================================ New Year 2027
 *  - 31 December: a countdown to midnight on the event screen, fireworks when it strikes
 *  - 1 to 7 January: a New Year gift (2,027 coins and two Fates), fireworks the first time the app opens
 *  - 26 December to 7 January: the year-end exchange, so leftover candy canes are never wasted
 *  - "Your 2026 in Nightfalls": a recap of the year, told as a story, with a picture to share */

export const NY_YEAR = 2027;
const at = (y: number, m: number, d: number) => new Date(y, m, d).getTime();
/** Midnight, local time. */
export const MIDNIGHT = () => at(NY_YEAR, 0, 1);
/** The New Year event: the last day of the year and the first week of the new one. */
export const nyOn = (now = Date.now()) => now >= at(NY_YEAR - 1, 11, 31) && now < at(NY_YEAR, 0, 8);
/** Already the new year? */
export const nyStruck = (now = Date.now()) => now >= MIDNIGHT();
/** The year-end exchange is open from Boxing Day until the event ends. */
export const exchangeOn = (now = Date.now()) => now >= at(NY_YEAR - 1, 11, 26) && now < at(NY_YEAR, 0, 8);

export interface NyState { gift?: boolean; bought?: string[]; seenFireworks?: boolean; eve?: boolean }
export const nyState = (): NyState => ({ bought: [], ...(getPrefs().ny ?? {}) });
export function useNy() { usePrefs(); return nyState(); }

/** Puts a frame in the player's collection (once). */
function giveFrame(id: string) {
  const owned = getPrefs().owned ?? [];
  if (!owned.includes(id)) setPrefs({ owned: [...owned, id] });
}
export const ownsFrame = (id: string) => (getPrefs().owned ?? []).includes(id);

/** The New Year gift, once, from midnight to the end of the event: coins, Fates and the Special frame
 *  Champagne Toast, which is never given again. */
export const NY_GIFT: Reward = { coins: 2027, enh: 2 };
export const NY_GIFT_FRAME = 'ny-toast';
export const giftReady = () => nyOn() && nyStruck() && !nyState().gift;
export function claimGift(): boolean {
  if (!giftReady()) return false;
  setPrefs({ ny: { ...nyState(), gift: true } });
  grant(NY_GIFT);
  giveFrame(NY_GIFT_FRAME);
  return true;
}

/** New Year's Eve itself (31 December, until midnight): whoever is here gets the Special frame Stroke of Midnight.
 *  Only on that day, never again. */
export const EVE_FRAME = 'ny-midnight';
export const eveOn = (now = Date.now()) => now >= at(NY_YEAR - 1, 11, 31) && now < MIDNIGHT();
export const eveReady = (now = Date.now()) => eveOn(now) && !ownsFrame(EVE_FRAME);
export function claimEve(): boolean {
  if (!eveReady()) return false;
  setPrefs({ ny: { ...nyState(), eve: true } });
  giveFrame(EVE_FRAME);
  return true;
}

/** Leftover candy canes buy coins and Fates. */
export interface ExItem { id: string; name: string; price: number; reward: Reward; limit?: number; item?: string }
export const EXCHANGE: ExItem[] = [
  { id: 'ex-fireworks', name: 'Midnight Fireworks', price: 250, reward: {}, limit: 1, item: 'ny-fireworks' },
  { id: 'ex-coins', name: '150 Stardust', price: 10, reward: { coins: 150 } },
  { id: 'ex-std', name: 'Night’s Fate', price: 20, reward: { std: 1 }, limit: 10 },
  { id: 'ex-enh', name: 'Enhanced Night’s Fate', price: 40, reward: { enh: 1 }, limit: 5 }
];
export const exBought = (id: string) => (nyState().bought ?? []).filter((b) => b === id).length;
export function exchange(it: ExItem): string | null {
  if (!exchangeOn()) return 'The exchange is closed.';
  const x = xmasState();
  if (x.candy < it.price) return 'Not enough gingerbread.';
  if (it.limit && exBought(it.id) >= it.limit) return 'Sold out for you.';
  if (it.item && ownsFrame(it.item)) return 'You already have it.';
  setPrefs({ xmas: { ...x, candy: x.candy - it.price }, ny: { ...nyState(), bought: [...(nyState().bought ?? []), it.id] } });
  grant(it.reward);
  if (it.item) giveFrame(it.item);
  return null;
}

/* ------------------------------------------------------------ the year in numbers */
export interface YearRecap {
  games: number; wins: number; mafia: number; uc: number; online: number; roles: number; bestStreak: number;
  pulls: number; owned: number; rarest: { id: string; name: string; rarity: string } | null; mythicals: number;
  advent: number; candy: number; deepBest: number; deepDays: number; cases: number; heists: number;
  title: string;
}
export function yearRecap(): YearRecap {
  const p = getPrefs();
  const s = stats();
  const owned = wallet().owned;
  const ownedDefs = FRAMES.filter((f) => !f.tone && owned.includes(f.id));
  const rarest = [...ownedDefs].sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity))[0];
  const x = xmasState();
  const dc = p.deepcover;
  const cases = p.cases ? Object.keys(p.cases.story ?? {}).length + Object.values(p.cases.daily ?? {}).reduce((a, d) => a + Object.keys(d).length, 0) : 0;
  const r: YearRecap = {
    games: s.games, wins: s.wins, mafia: s.mafiaGames, uc: s.ucGames, online: s.onlineGames, roles: s.roles.length, bestStreak: s.bestStreak,
    pulls: p.pulls ?? 0, owned: ownedDefs.length, rarest: rarest ? { id: rarest.id, name: rarest.name, rarity: rarest.rarity } : null,
    mythicals: ownedDefs.filter((f) => f.rarity === 'mythical').length,
    advent: x.advent.length, candy: x.candy, deepBest: dc?.best ?? 0, deepDays: dc ? Object.keys(dc.daily ?? {}).length : 0,
    cases, heists: p.casino?.heists ?? 0, title: ''
  };
  r.title = yearTitle(r);
  return r;
}
/** A title for the year, from what the player did most. */
function yearTitle(r: YearRecap) {
  if (r.mafia >= 10 && r.mafia >= r.uc) return 'The Godfather of 2026';
  if (r.uc >= 10) return 'The Master of Disguise';
  if (r.deepDays >= 10) return 'Luna’s Best Friend';
  if (r.mythicals >= 2) return 'The Collector';
  if (r.cases >= 10) return 'The Great Detective';
  if (r.pulls >= 100) return 'The Wishmaker';
  if (r.games >= 1) return 'A Rising Star';
  return 'A New Face in Town';
}
