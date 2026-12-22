import { getPrefs, setPrefs, usePrefs } from './prefs';
import { grant, type Reward } from './progress';
import { consOf, parseFrame, wallet } from './cosmetics';

/* ============================================================ the Lantern Festival
 * 29 January to 21 February 2027, all on Jakarta time:
 *  - 29 Jan to 5 Feb: getting ready. The Lantern Night WISH banner, the shop, the red envelope, the riddle
 *    and the daily wishes are open; the calendar counts down to Imlek.
 *  - 6 Feb (Imlek) to 20 Feb (Cap Go Meh): fifteen lanterns, one a day, each better than the last. A lantern
 *    lights on its own day only (a missed day stays dark). The fifteenth gives the Celestial Lantern Moon.
 *  - mandarin oranges: from the lanterns, a red envelope a day, the lantern riddle, the daily wishes and every
 *    finished game; spent in the Lantern shop on event-only frames (event tiers) and Fates.
 *  - 21 Feb: the last day to spend oranges. */

const WIB = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) - 7 * 3600000;
export const LANTERN_STARTS = WIB(2027, 1, 29);
export const IMLEK = WIB(2027, 2, 6);
export const CAP_GO_MEH = WIB(2027, 2, 20);
/** the event ends at midnight after 21 February */
export const LANTERN_ENDS = WIB(2027, 2, 22);
export const LANTERN_COUNT = 15;
const DAY = 86400000;
/** a Jakarta calendar day as a number */
const wibDay = (t: number) => Math.floor((t + 7 * 3600000) / DAY);
const todayKey = (now = Date.now()) => String(wibDay(now));

export function lanternOn(now = Date.now()) { return now >= LANTERN_STARTS && now < LANTERN_ENDS; }
/** Today's lantern (1..15), or 0 outside the calendar. */
export function lanternToday(now = Date.now()) {
  if (!lanternOn(now)) return 0;
  const n = wibDay(now) - wibDay(IMLEK) + 1;
  return n >= 1 && n <= LANTERN_COUNT ? n : 0;
}
/** Days left until Imlek (0 from Imlek on). */
export const daysToImlek = (now = Date.now()) => Math.max(0, wibDay(IMLEK) - wibDay(now));

export interface LanternReward extends Reward { oranges?: number; item?: string }
/** The calendar: more every day, a Fate every fifth lantern, frames on the 4th and 9th, the big one on the 15th. */
export const LANTERNS: LanternReward[] = Array.from({ length: LANTERN_COUNT }, (_, i) => {
  const n = i + 1;
  const r: LanternReward = { coins: 120 + n * 25, oranges: 5 + n };
  if (n % 5 === 0) r.enh = n >= 10 ? 2 : 1;
  if (n === 4) r.item = 'lny-coin';
  if (n === 9) r.item = 'lny-paper';
  if (n === 14) { r.enh = 3; r.coins = 1414; }
  if (n === 15) { r.item = 'lny-moon'; r.enh = 5; r.coins = 2027; r.oranges = 88; }
  return r;
});

export interface LanternState {
  lit: number[]; oranges: number; bought: string[];
  /** today's games finished, red envelope, riddle answer and wishes claimed (only today's key is kept) */
  played?: Record<string, number>; envelope?: Record<string, number>; riddle?: Record<string, { pick: number; ok: boolean }>; list?: Record<string, string[]>;
}
export const lanternState = (): LanternState => ({ lit: [], oranges: 0, bought: [], ...(getPrefs().lantern ?? {}) });
const save = (x: LanternState) => setPrefs({ lantern: x });
export function useLantern() { usePrefs(); return lanternState(); }

function give(item: string) {
  const w = wallet();
  if (!w.owned.includes(item)) setPrefs({ owned: [...w.owned, item] });
}

export function lanternClaimable() { const d = lanternToday(); return d > 0 && !lanternState().lit.includes(d); }
export function lightLantern(): LanternReward | null {
  const d = lanternToday();
  const x = lanternState();
  if (!d || x.lit.includes(d)) return null;
  const r = LANTERNS[d - 1];
  save({ ...x, lit: [...x.lit, d], oranges: x.oranges + (r.oranges ?? 0) });
  grant(r);
  if (r.item) give(r.item);
  return r;
}

/** Oranges from elsewhere (a redeem code). */
export function addOranges(n: number) { if (n > 0) { const x = lanternState(); save({ ...x, oranges: x.oranges + n }); } }

/* ------------------------------------------------------------ the red envelope: one a day */
export const envelopeReady = () => lanternOn() && !(lanternState().envelope?.[todayKey()]);
/** Opens today's red envelope: 8 to 18 oranges, 28 on Imlek. Returns 0 if it was already opened. */
export function openEnvelope(rng = Math.random): number {
  if (!envelopeReady()) return 0;
  const x = lanternState();
  const n = lanternToday() === 1 ? 28 : 8 + Math.floor(rng() * 11);
  save({ ...x, oranges: x.oranges + n, envelope: { [todayKey()]: n } });
  return n;
}

/* ------------------------------------------------------------ the lantern riddle: one a day */
export interface Riddle { q: string; a: [string, string, string]; ok: 0 | 1 | 2 }
export const RIDDLES: Riddle[] = [
  { q: 'Round as the moon, red as fire, it lights the night when hung up high.', a: ['A lantern', 'An orange', 'The sun'], ok: 0 },
  { q: 'Golden and round, peeled for luck at the new year.', a: ['A coin', 'A mandarin orange', 'A lantern'], ok: 1 },
  { q: 'The more you take, the more you leave behind.', a: ['Coins', 'Lanterns', 'Footsteps'], ok: 2 },
  { q: 'I have a face and hands, but no eyes and no arms.', a: ['A clock', 'A doll', 'A mask'], ok: 0 },
  { q: 'What gets wetter the more it dries?', a: ['The sun', 'A towel', 'A candle'], ok: 1 },
  { q: 'I go up and never come down.', a: ['A kite', 'A ball', 'Your age'], ok: 2 },
  { q: 'I have cities but no houses, forests but no trees, and water but no fish.', a: ['A map', 'A painting', 'A dream'], ok: 0 },
  { q: 'I have many teeth, but I never bite.', a: ['A dragon', 'A comb', 'A shark'], ok: 1 },
  { q: 'I have a neck but no head.', a: ['A snake', 'A candle', 'A bottle'], ok: 2 },
  { q: 'The more of me there is, the less you see.', a: ['Darkness', 'Sunlight', 'Fire'], ok: 0 },
  { q: 'I can fill a whole room, yet I take up no space.', a: ['Water', 'Lamplight', 'Sand'], ok: 1 },
  { q: 'I go up when the rain comes down.', a: ['A kite', 'A lantern', 'An umbrella'], ok: 2 },
  { q: 'I have one eye, but I cannot see.', a: ['A needle', 'A fish', 'The moon'], ok: 0 },
  { q: 'I have four legs, but I never walk.', a: ['A cat', 'A table', 'A bird'], ok: 1 },
  { q: 'It is yours, but other people use it more than you do.', a: ['Your shoes', 'Your phone', 'Your name'], ok: 2 },
  { q: 'I am full of holes, yet I still hold water.', a: ['A sponge', 'A bucket', 'A cup'], ok: 0 },
  { q: 'Say my name and I am gone.', a: ['Glass', 'Total silence', 'An egg'], ok: 1 },
  { q: 'Light as a feather, yet no one can hold me for long.', a: ['A feather', 'A lantern', 'Your breath'], ok: 2 },
  { q: 'I travel round the world while staying in a corner.', a: ['A stamp', 'A plane', 'A map'], ok: 0 },
  { q: 'I have a thumb and four fingers, but I am not alive.', a: ['A crab', 'A glove', 'A hand'], ok: 1 },
  { q: 'I am always ahead of you, but you can never see me.', a: ['A mirror', 'The moon', 'The future'], ok: 2 },
  { q: 'You have to break me before you can use me.', a: ['An egg', 'A lantern', 'A coin'], ok: 0 },
  { q: 'Which month has twenty-eight days?', a: ['February', 'All of them', 'None of them'], ok: 1 },
  { q: 'You can keep me without ever touching me.', a: ['A cup', 'A lantern', 'A promise'], ok: 2 }
];
export const RIDDLE_RIGHT = 12, RIDDLE_WRONG = 3;
/** Today's riddle, a new one each day of the event. */
export const riddleToday = (now = Date.now()) => RIDDLES[((wibDay(now) - wibDay(LANTERN_STARTS)) % RIDDLES.length + RIDDLES.length) % RIDDLES.length];
export const riddleAnswer = (x = lanternState()) => x.riddle?.[todayKey()];
/** Answers today's riddle; returns the oranges it paid, or 0 if it was already answered. */
export function answerRiddle(pick: number): number {
  if (!lanternOn()) return 0;
  const x = lanternState();
  if (riddleAnswer(x)) return 0;
  const ok = pick === riddleToday().ok;
  const n = ok ? RIDDLE_RIGHT : RIDDLE_WRONG;
  save({ ...x, oranges: x.oranges + n, riddle: { [todayKey()]: { pick, ok } } });
  return n;
}

/* ------------------------------------------------------------ the daily wishes: four small jobs a day */
export interface WishJob { id: string; name: string; pay: number }
export const WISHES: WishJob[] = [
  { id: 'lantern', name: 'Light today’s lantern', pay: 8 },
  { id: 'envelope', name: 'Open today’s red envelope', pay: 8 },
  { id: 'game', name: 'Finish a game', pay: 12 },
  { id: 'riddle', name: 'Answer the lantern riddle', pay: 8 }
];
export const WISH_BONUS = 15;
/** Today's wishes: no lantern job outside the calendar. */
export const wishList = () => WISHES.filter((j) => j.id !== 'lantern' || lanternToday() > 0);
export function wishDone(id: string, x = lanternState()): boolean {
  const k = todayKey();
  if (id === 'lantern') { const d = lanternToday(); return d > 0 && x.lit.includes(d); }
  if (id === 'envelope') return !!x.envelope?.[k];
  if (id === 'game') return (x.played?.[k] ?? 0) > 0;
  if (id === 'riddle') return !!x.riddle?.[k];
  return false;
}
export const wishesTicked = (x = lanternState()) => x.list?.[todayKey()] ?? [];
/** Ticks a finished wish; returns the oranges it paid (with the full-list bonus), 0 if not ready. */
export function claimWish(id: string): number {
  const x = lanternState();
  const job = wishList().find((j) => j.id === id);
  const ticked = wishesTicked(x);
  if (!lanternOn() || !job || ticked.includes(id) || !wishDone(id, x)) return 0;
  const next = [...ticked, id];
  const n = job.pay + (next.length === wishList().length ? WISH_BONUS : 0);
  save({ ...x, oranges: x.oranges + n, list: { [todayKey()]: next } });
  return n;
}
export const wishWaiting = () => lanternOn() && wishList().some((j) => wishDone(j.id) && !wishesTicked().includes(j.id));

/* ------------------------------------------------------------ Lantern Night skins at work
 * Wearing a game's Lantern Night skin (or one of the two Mythical frames, which show everywhere) pays
 * half as many oranges again for a game finished there. */
export type LGame = 'mafia' | 'uc' | 'cc' | 'sk' | 'cases' | 'dc' | 'nc';
const FIELD: Record<LGame, 'cardSkin' | 'polaroid' | 'ccSkin' | 'skSkin' | 'caseSkin' | 'lunaSkin' | 'boardSkin'> = { mafia: 'cardSkin', uc: 'polaroid', cc: 'ccSkin', sk: 'skSkin', cases: 'caseSkin', dc: 'lunaSkin', nc: 'boardSkin' };
export const LN_SKIN: Record<LGame, string> = { mafia: 'card-lny', uc: 'pol-lny', cc: 'cc-lny', sk: 'sk-lny', cases: 'cf-lny', dc: 'moth-lny', nc: 'nb-lny' };
export const LN_FRAMES = ['lny-dragon', 'lny-sky'];
export function lnBonus(g?: LGame) {
  const f = parseFrame(getPrefs().frame)?.def.id;
  return (!!f && LN_FRAMES.includes(f)) || (!!g && getPrefs()[FIELD[g]] === LN_SKIN[g]);
}
export const GAME_ORANGES = 5;
/** A finished game during the event pays a few oranges (half as many again in Lantern Night). */
export function orangesForGame(g?: LGame) {
  if (!lanternOn()) return 0;
  const x = lanternState();
  const n = lnBonus(g) ? Math.round(GAME_ORANGES * 1.5) : GAME_ORANGES;
  save({ ...x, oranges: x.oranges + n, played: { [todayKey()]: (x.played?.[todayKey()] ?? 0) + 1 } });
  return n;
}

/* ------------------------------------------------------------ the Lantern shop */
export interface LanternShopItem { id: string; name: string; price: number; item?: string; reward?: Reward; limit?: number }
export const LANTERN_SHOP: LanternShopItem[] = [
  { id: 'lny-coin', name: 'Gold Coin', price: 60, item: 'lny-coin' },
  { id: 'lny-knot', name: 'Lucky Knot', price: 90, item: 'lny-knot' },
  { id: 'lny-silk', name: 'Red Silk', price: 120, item: 'lny-silk' },
  { id: 'lny-paper', name: 'Paper Lantern', price: 200, item: 'lny-paper' },
  { id: 'lny-firecracker', name: 'Firecracker', price: 240, item: 'lny-firecracker' },
  { id: 'lny-plum', name: 'Plum Blossom', price: 280, item: 'lny-plum' },
  { id: 'fate', name: 'Enhanced Night’s Fate', price: 45, reward: { enh: 1 }, limit: 10 },
  { id: 'coins', name: '500 Stardust', price: 30, reward: { coins: 500 }, limit: 10 },
  { id: 'moonstone', name: '20 Moonstone', price: 80, reward: { ms: 20 }, limit: 3 }
];
export function lanternBought(id: string) { return lanternState().bought.filter((b) => b === id).length; }
export function buyLantern(it: LanternShopItem): string | null {
  const x = lanternState();
  if (!lanternOn()) return 'The Lantern shop is closed.';
  if (x.oranges < it.price) return 'Not enough oranges.';
  if (it.item && wallet().owned.includes(it.item)) return 'You already have it.';
  if (it.limit && lanternBought(it.id) >= it.limit) return 'Sold out for you.';
  save({ ...x, oranges: x.oranges - it.price, bought: [...x.bought, it.id] });
  if (it.item) give(it.item);
  if (it.reward) grant(it.reward);
  return null;
}

/** Once a Lantern shop frame is yours, oranges light its constellations one by one (C1..C6). */
export const LANTERN_CONS_MAX = 6;
export function lanternConsPrice(it: LanternShopItem, next: number) { return Math.round(it.price * 0.25 + next * 25); }
export function buyLanternCons(it: LanternShopItem): string | null {
  if (!it.item) return 'Not a frame.';
  if (!lanternOn()) return 'The Lantern shop is closed.';
  if (!wallet().owned.includes(it.item)) return 'Buy the frame first.';
  const lit = consOf(it.item);
  if (lit >= LANTERN_CONS_MAX) return 'All six stars are lit.';
  const price = lanternConsPrice(it, lit + 1);
  const x = lanternState();
  if (x.oranges < price) return 'Not enough oranges.';
  save({ ...x, oranges: x.oranges - price, bought: [...x.bought, `${it.id}#c${lit + 1}`] });
  setPrefs({ cons: { ...(getPrefs().cons ?? {}), [it.item]: lit + 1 } });
  return null;
}
