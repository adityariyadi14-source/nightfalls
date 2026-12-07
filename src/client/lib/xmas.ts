import { getPrefs, setPrefs, usePrefs } from './prefs';
import { grant, type Reward } from './progress';
import { consOf, parseFrame, wallet } from './cosmetics';

/* ============================================================ the Christmas event
 * December 1 to 31 (the event screen stays open until New Year's Eve):
 *  - the advent calendar: one door a day from the 1st to the 25th, each better than the last;
 *    a door opens on its own day only (a missed day stays shut)
 *  - candy canes: found in presents hidden around the app (a few a day) and earned by finishing
 *    games, spent in the Christmas shop on event-only skins and Fates
 *  - the whole app snows, with a string of lights on the home screens */

export const XMAS_YEAR = 2026;
const local = (d = new Date()) => ({ y: d.getFullYear(), m: d.getMonth(), day: d.getDate() });
/** The event runs through December. */
export function xmasOn(d = new Date()) { const t = local(d); return t.y === XMAS_YEAR && t.m === 11; }
/** Today's advent door (1..25), or 0 outside the calendar. */
export function adventToday(d = new Date()) { const t = local(d); return xmasOn(d) && t.day <= 25 ? t.day : 0; }
const todayKey = () => { const t = local(); return `${t.y}-${t.m + 1}-${t.day}`; };

export interface XmasReward extends Reward { candy?: number; item?: string }
/** The calendar: more every day, a Fate every fifth door, skins on the 12th and 18th, the big one on the 25th. */
export const ADVENT: XmasReward[] = Array.from({ length: 25 }, (_, i) => {
  const day = i + 1;
  const r: XmasReward = { coins: 100 + day * 20, candy: 4 + day };
  if (day % 5 === 0) r.enh = day >= 20 ? 2 : 1;
  if (day === 12) r.item = 'evt-candycane';
  if (day === 18) r.item = 'evt-snowglobe';
  if (day === 24) { r.enh = 3; r.coins = 1224; }
  if (day === 25) { r.item = 'evt-santa'; r.enh = 5; r.coins = 2512; r.candy = 100; }
  return r;
});

export interface XmasState { advent: number[]; candy: number; found: Record<string, number>; bought: string[] }
export const xmasState = (): XmasState => ({ advent: [], candy: 0, found: {}, bought: [], ...(getPrefs().xmas ?? {}) });
const saveXmas = (x: XmasState) => setPrefs({ xmas: x });
export function useXmas() { usePrefs(); return xmasState(); }

/** A skin given straight into the closet. */
function give(item: string) {
  const w = wallet();
  if (!w.owned.includes(item)) setPrefs({ owned: [...w.owned, item] });
}
function pay(r: XmasReward) {
  grant(r);
  const x = xmasState();
  if (r.candy) saveXmas({ ...x, candy: x.candy + r.candy });
  if (r.item) give(r.item);
}

export function adventClaimable() { const d = adventToday(); return d > 0 && !xmasState().advent.includes(d); }
export function claimAdvent(): XmasReward | null {
  const d = adventToday();
  const x = xmasState();
  if (!d || x.advent.includes(d)) return null;
  saveXmas({ ...x, advent: [...x.advent, d] });
  pay(ADVENT[d - 1]);
  return ADVENT[d - 1];
}

/** Gingerbread from elsewhere (the Christmas daily bonus). */
export function addGingerbread(n: number) { if (n > 0) { const x = xmasState(); saveXmas({ ...x, candy: x.candy + n }); } }

/** Presents hidden around the app: up to this many a day. */
export const PRESENTS_PER_DAY = 5;
export function presentsLeft() { return xmasOn() ? Math.max(0, PRESENTS_PER_DAY - (xmasState().found[todayKey()] ?? 0)) : 0; }
export function openPresent(): number {
  if (!presentsLeft()) return 0;
  const x = xmasState();
  const n = 3 + Math.floor(Math.random() * 4);
  saveXmas({ ...x, candy: x.candy + n, found: { [todayKey()]: (x.found[todayKey()] ?? 0) + 1 } });
  return n;
}
/* ------------------------------------------------------------ Silent Night skins at work
 * Wearing a game's Silent Night skin (or the Frostlight wreath, which shows everywhere) pays +50% candy
 * and +10% coins in that game, and dresses the game up for Christmas, more with every constellation. */
export type XGame = 'mafia' | 'uc' | 'cc' | 'sk' | 'cases' | 'dc';
const FIELD: Record<XGame, 'cardSkin' | 'polaroid' | 'ccSkin' | 'skSkin' | 'caseSkin' | 'lunaSkin'> = { mafia: 'cardSkin', uc: 'polaroid', cc: 'ccSkin', sk: 'skSkin', cases: 'caseSkin', dc: 'lunaSkin' };
export const SN_SKIN: Record<XGame, string> = { mafia: 'card-xmas', uc: 'pol-xmas', cc: 'cc-xmas', sk: 'sk-xmas', cases: 'cf-xmas', dc: 'moth-xmas' };
const wreathOn = () => parseFrame(getPrefs().frame)?.def.id === 'xmas-wreath';
/** Is the game's own Silent Night skin worn? */
export const snSkinOn = (g: XGame) => getPrefs()[FIELD[g]] === SN_SKIN[g];
/** The game's Christmas dressing: -1 when nothing Silent Night is worn for it, else the constellation level (0..6). */
export function snLevel(g: XGame) {
  const own = snSkinOn(g) ? consOf(SN_SKIN[g]) : -1;
  const wreath = wreathOn() ? consOf('xmas-wreath') : -1;
  return Math.max(own, wreath);
}
export const SN_COIN = 1.1, SN_CANDY = 1.5;
export const snBonus = (g: XGame) => snLevel(g) >= 0;
/** Coins for a game, with the Silent Night bonus. */
export const snCoins = (g: XGame, n: number) => (snBonus(g) ? Math.round(n * SN_COIN) : n);
/** A finished game during the event pays a few candy canes (half as many again in a Silent Night skin). */
export function candyForGame(g?: XGame) {
  if (!xmasOn()) return 0;
  const x = xmasState();
  const n = g && snBonus(g) ? Math.round(5 * SN_CANDY) : 5;
  saveXmas({ ...x, candy: x.candy + n });
  return n;
}

export interface ShopItem { id: string; name: string; price: number; item?: string; reward?: Reward; limit?: number }
export const XMAS_SHOP: ShopItem[] = [
  { id: 'evt-candycane', name: 'Peppermint twist', price: 60, item: 'evt-candycane' },
  { id: 'evt-reindeer', name: 'Rudolph’s harness', price: 120, item: 'evt-reindeer' },
  { id: 'evt-snowglobe', name: 'Snow globe', price: 200, item: 'evt-snowglobe' },
  { id: 'evt-gingerbread', name: 'Gingerbread house', price: 260, item: 'evt-gingerbread' },
  { id: 'fate', name: 'Enhanced Night’s Fate', price: 45, reward: { enh: 1 }, limit: 10 },
  { id: 'coins', name: '500 Stardust', price: 30, reward: { coins: 500 }, limit: 10 }
];
export function boughtCount(id: string) { return xmasState().bought.filter((b) => b === id).length; }
export function buyXmas(it: ShopItem): string | null {
  const x = xmasState();
  if (!xmasOn()) return 'The Christmas shop is closed.';
  if (x.candy < it.price) return 'Not enough gingerbread.';
  if (it.item && wallet().owned.includes(it.item)) return 'You already have it.';
  if (it.limit && boughtCount(it.id) >= it.limit) return 'Sold out for you.';
  saveXmas({ ...x, candy: x.candy - it.price, bought: [...x.bought, it.id] });
  if (it.item) give(it.item);
  if (it.reward) grant(it.reward);
  return null;
}

/* ------------------------------------------------------------ constellations for the shop's frames
 * Once a Christmas shop frame is yours, gingerbread lights its constellations one by one (C1..C6),
 * each step dearer than the last. */
export const XMAS_CONS_MAX = 6;
export function xmasConsPrice(it: ShopItem, next: number) { return Math.round(it.price * 0.25 + next * 25); }
export function buyXmasCons(it: ShopItem): string | null {
  if (!it.item) return 'Not a frame.';
  if (!xmasOn()) return 'The Christmas shop is closed.';
  if (!wallet().owned.includes(it.item)) return 'Buy the frame first.';
  const lit = consOf(it.item);
  if (lit >= XMAS_CONS_MAX) return 'All six stars are lit.';
  const price = xmasConsPrice(it, lit + 1);
  const x = xmasState();
  if (x.candy < price) return 'Not enough gingerbread.';
  saveXmas({ ...x, candy: x.candy - price, bought: [...x.bought, `${it.id}#c${lit + 1}`] });
  setPrefs({ cons: { ...(getPrefs().cons ?? {}), [it.item]: lit + 1 } });
  return null;
}
