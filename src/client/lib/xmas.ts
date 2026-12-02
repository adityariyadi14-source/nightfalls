import { getPrefs, setPrefs, usePrefs } from './prefs';
import { grant, type Reward } from './progress';
import { wallet } from './cosmetics';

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
/** A finished game during the event pays a few candy canes. */
export function candyForGame() {
  if (!xmasOn()) return;
  const x = xmasState();
  saveXmas({ ...x, candy: x.candy + 5 });
}

export interface ShopItem { id: string; name: string; price: number; item?: string; reward?: Reward; limit?: number }
export const XMAS_SHOP: ShopItem[] = [
  { id: 'evt-candycane', name: 'Candy cane frame', price: 60, item: 'evt-candycane' },
  { id: 'evt-reindeer', name: 'Reindeer frame', price: 120, item: 'evt-reindeer' },
  { id: 'evt-snowglobe', name: 'Snow globe frame', price: 200, item: 'evt-snowglobe' },
  { id: 'evt-gingerbread', name: 'Gingerbread frame', price: 260, item: 'evt-gingerbread' },
  { id: 'fate', name: 'Enhanced Night’s Fate', price: 45, reward: { enh: 1 }, limit: 10 },
  { id: 'coins', name: '500 coins', price: 30, reward: { coins: 500 }, limit: 10 }
];
export function boughtCount(id: string) { return xmasState().bought.filter((b) => b === id).length; }
export function buyXmas(it: ShopItem): string | null {
  const x = xmasState();
  if (!xmasOn()) return 'The Christmas shop is closed.';
  if (x.candy < it.price) return 'Not enough candy canes.';
  if (it.item && wallet().owned.includes(it.item)) return 'You already have it.';
  if (it.limit && boughtCount(it.id) >= it.limit) return 'Sold out for you.';
  saveXmas({ ...x, candy: x.candy - it.price, bought: [...x.bought, it.id] });
  if (it.item) give(it.item);
  if (it.reward) grant(it.reward);
  return null;
}
