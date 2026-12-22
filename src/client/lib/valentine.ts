import { getPrefs, setPrefs, usePrefs } from './prefs';
import { grant, type Reward } from './progress';
import { consOf, parseFrame, wallet } from './cosmetics';

/* ============================================================ Valentine's Week
 * 7 to 15 February 2027, all on Jakarta time. Kept simple on purpose:
 *  - 7 Feb: the week opens. The Valentine's Night WISH banner, the shop and the daily chocolate box are open;
 *    the letters wait for the next morning.
 *  - 8 to 14 Feb: seven love letters, one a day, each better than the last. A letter opens on its own day only
 *    (a missed day stays sealed). The fourth gives the Satin Bow frame, the seventh (14 Feb) the Eternal Rose Moon.
 *  - chocolates: from the letters, the chocolate box (once a day) and every finished game; spent in the
 *    Valentine shop on event-only frames (event tiers) and Fates.
 *  - 15 Feb: the last day to spend chocolates. */

const WIB = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) - 7 * 3600000;
export const VDAY_STARTS = WIB(2027, 2, 7);
/** the first letter */
export const VDAY_LETTER1 = WIB(2027, 2, 8);
/** Valentine's Day itself, the seventh letter */
export const VDAY = WIB(2027, 2, 14);
/** the week ends at midnight after 15 February */
export const VDAY_ENDS = WIB(2027, 2, 16);
export const LETTER_COUNT = 7;
const DAY = 86400000;
const wibDay = (t: number) => Math.floor((t + 7 * 3600000) / DAY);
const todayKey = (now = Date.now()) => String(wibDay(now));

export function vdayOn(now = Date.now()) { return now >= VDAY_STARTS && now < VDAY_ENDS; }
/** Today's letter (1..7, 7 being 14 February), or 0 outside the letters. */
export function vdayToday(now = Date.now()) {
  if (!vdayOn(now)) return 0;
  const n = wibDay(now) - wibDay(VDAY_LETTER1) + 1;
  return n >= 1 && n <= LETTER_COUNT ? n : 0;
}
/** Days left until 14 February (0 on and after it). */
export const daysToVday = (now = Date.now()) => Math.max(0, wibDay(VDAY) - wibDay(now));

export interface LetterReward extends Reward { chocs?: number; item?: string }
/** The seven letters: more every day, a Fate on days 3 and 5, the Satin Bow on day 4, and 14 February the biggest. */
export const LETTERS: LetterReward[] = Array.from({ length: LETTER_COUNT }, (_, i) => {
  const n = i + 1;
  const r: LetterReward = { coins: 200 + n * 60, chocs: 10 + n * 4 };
  if (n === 3 || n === 5) r.enh = 1;
  if (n === 4) r.item = 'vday-ribbon';
  if (n === 6) r.enh = 2;
  if (n === 7) { r.item = 'vday-rosemoon'; r.enh = 5; r.coins = 1402; r.chocs = 60; }
  return r;
});

export interface VdayState {
  opened: number[]; chocs: number; bought: string[];
  /** today's games finished and chocolate box (only today's key is kept) */
  played?: Record<string, number>; box?: Record<string, number>;
}
export const vdayState = (): VdayState => ({ opened: [], chocs: 0, bought: [], ...(getPrefs().valentine ?? {}) });
const save = (x: VdayState) => setPrefs({ valentine: x });
export function useVday() { usePrefs(); return vdayState(); }

function give(item: string) {
  const w = wallet();
  if (!w.owned.includes(item)) setPrefs({ owned: [...w.owned, item] });
}

export function letterClaimable() { const d = vdayToday(); return d > 0 && !vdayState().opened.includes(d); }
export function openLetter(): LetterReward | null {
  const d = vdayToday();
  const x = vdayState();
  if (!d || x.opened.includes(d)) return null;
  const r = LETTERS[d - 1];
  save({ ...x, opened: [...x.opened, d], chocs: x.chocs + (r.chocs ?? 0) });
  grant(r);
  if (r.item) give(r.item);
  return r;
}

/** Chocolates from elsewhere (a redeem code). */
export function addChocs(n: number) { if (n > 0) { const x = vdayState(); save({ ...x, chocs: x.chocs + n }); } }

/* ------------------------------------------------------------ the chocolate box: once a day, all day
 * 8 to 16 chocolates, 24 on the first day and 30 on Valentine's Day. */
export const boxOpened = (x = vdayState(), now = Date.now()) => !!x.box?.[todayKey(now)];
export const boxReady = (now = Date.now()) => vdayOn(now) && !boxOpened(vdayState(), now);
export function openBox(rng = Math.random, now = Date.now()): number {
  if (!boxReady(now)) return 0;
  const x = vdayState();
  const day = wibDay(now);
  const n = day === wibDay(VDAY) ? 30 : day === wibDay(VDAY_STARTS) ? 24 : 8 + Math.floor(rng() * 9);
  save({ ...x, chocs: x.chocs + n, box: { [todayKey(now)]: n } });
  return n;
}

/* ------------------------------------------------------------ Valentine's Night skins at work
 * Wearing a game's Valentine's Night skin pays half as many chocolates again for a game finished there. */
export type VGame = 'mafia' | 'uc' | 'cc' | 'sk' | 'cases' | 'dc' | 'pf' | 'nc';
const FIELD: Record<VGame, 'cardSkin' | 'polaroid' | 'ccSkin' | 'skSkin' | 'caseSkin' | 'lunaSkin' | 'clueSkin' | 'boardSkin'> = { mafia: 'cardSkin', uc: 'polaroid', cc: 'ccSkin', sk: 'skSkin', cases: 'caseSkin', dc: 'lunaSkin', pf: 'clueSkin', nc: 'boardSkin' };
export const VDAY_SKIN: Record<VGame, string> = { mafia: 'card-vday', uc: 'pol-vday', cc: 'cc-vday', sk: 'sk-vday', cases: 'cf-vday', dc: 'moth-vday', pf: 'clue-vday', nc: 'nb-vday' };
export const VDAY_FRAMES = ['vday-rosemoon'];
export function vdayBonus(g?: VGame) {
  const f = parseFrame(getPrefs().frame)?.def.id;
  return (!!f && VDAY_FRAMES.includes(f)) || (!!g && getPrefs()[FIELD[g]] === VDAY_SKIN[g]);
}
export const GAME_CHOCS = 5;
/** A finished game during the week pays a few chocolates (half as many again in Valentine's Night). */
export function chocsForGame(g?: VGame) {
  if (!vdayOn()) return 0;
  const x = vdayState();
  const n = vdayBonus(g) ? Math.round(GAME_CHOCS * 1.5) : GAME_CHOCS;
  save({ ...x, chocs: x.chocs + n, played: { [todayKey()]: (x.played?.[todayKey()] ?? 0) + 1 } });
  return n;
}

/* ------------------------------------------------------------ the Valentine shop */
export interface VdayShopItem { id: string; name: string; price: number; item?: string; reward?: Reward; limit?: number }
export const VDAY_SHOP: VdayShopItem[] = [
  { id: 'vday-choco', name: 'Chocolate Box', price: 70, item: 'vday-choco' },
  { id: 'vday-ribbon', name: 'Satin Bow', price: 110, item: 'vday-ribbon' },
  { id: 'vday-lock', name: 'Love Lock', price: 220, item: 'vday-lock' },
  { id: 'fate', name: 'Enhanced Night’s Fate', price: 45, reward: { enh: 1 }, limit: 6 },
  { id: 'coins', name: '500 Stardust', price: 30, reward: { coins: 500 }, limit: 6 },
  { id: 'moonstone', name: '20 Moonstone', price: 80, reward: { ms: 20 }, limit: 2 }
];
export function vdayBought(id: string) { return vdayState().bought.filter((b) => b === id).length; }
export function buyVday(it: VdayShopItem): string | null {
  const x = vdayState();
  if (!vdayOn()) return 'The Valentine shop is closed.';
  if (x.chocs < it.price) return 'Not enough chocolates.';
  if (it.item && wallet().owned.includes(it.item)) return 'You already have it.';
  if (it.limit && vdayBought(it.id) >= it.limit) return 'Sold out for you.';
  save({ ...x, chocs: x.chocs - it.price, bought: [...x.bought, it.id] });
  if (it.item) give(it.item);
  if (it.reward) grant(it.reward);
  return null;
}

/** Once a Valentine shop frame is yours, chocolates light its constellations one by one (C1..C6). */
export const VDAY_CONS_MAX = 6;
export function vdayConsPrice(it: VdayShopItem, next: number) { return Math.round(it.price * 0.25 + next * 20); }
export function buyVdayCons(it: VdayShopItem): string | null {
  if (!it.item) return 'Not a frame.';
  if (!vdayOn()) return 'The Valentine shop is closed.';
  if (!wallet().owned.includes(it.item)) return 'Buy the frame first.';
  const lit = consOf(it.item);
  if (lit >= VDAY_CONS_MAX) return 'All six stars are lit.';
  const price = vdayConsPrice(it, lit + 1);
  const x = vdayState();
  if (x.chocs < price) return 'Not enough chocolates.';
  save({ ...x, chocs: x.chocs - price, bought: [...x.bought, `${it.id}#c${lit + 1}`] });
  setPrefs({ cons: { ...(getPrefs().cons ?? {}), [it.item]: lit + 1 } });
  return null;
}
