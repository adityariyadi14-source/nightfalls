import { getPrefs, setPrefs, usePrefs } from './prefs';
import { grant, type Reward } from './progress';
import { consOf, parseFrame, wallet } from './cosmetics';

/* ============================================================ Ramadan Nights
 * 8 February to 17 March 2027, all on Jakarta time. The dates follow the government's holiday decree for
 * 2027 (Idul Fitri 1448 H on 10 March), so 1 Ramadan is expected on 9 February; the official start and
 * end still come from the sidang isbat, and the dates here can move by a day if it decides otherwise.
 *  - 8 Feb: Marhaban ya Ramadan. The shop, the takjil box, the riddle, the good deeds and the Ramadan
 *    Nights WISH banner open; the calendar counts down to the first night.
 *  - 9 Feb to 9 Mar: twenty-nine nights, one lamp a night, each better than the last. A lamp lights on
 *    its own day only (a missed night stays dark). Every morning before dawn there is a small sahur gift.
 *  - 10 Mar (Lebaran): the thirtieth lamp gives the Celestial Hari Raya frame; the takjil box turns into
 *    a Lebaran envelope.
 *  - dates (kurma): from the lamps, the takjil box, sahur, the riddle, the good deeds and every finished
 *    game; spent in the Ramadan shop on event-only frames (event tiers) and Fates.
 *  - 17 Mar: the last day to spend dates (a week of Syawal for halal bihalal). */

const WIB = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) - 7 * 3600000;
export const RAMADAN_STARTS = WIB(2027, 2, 8);
/** 1 Ramadan 1448 H, as the 2027 holiday decree expects it */
export const RAMADAN_DAY1 = WIB(2027, 2, 9);
/** Idul Fitri 1448 H (the decree's holiday) */
export const LEBARAN = WIB(2027, 3, 10);
/** the event ends at midnight after 17 March */
export const RAMADAN_ENDS = WIB(2027, 3, 18);
/** twenty-nine nights of Ramadan and the morning of Lebaran */
export const NIGHTS = 29;
export const LAMP_COUNT = 30;
const DAY = 86400000;
/** a Jakarta calendar day as a number */
const wibDay = (t: number) => Math.floor((t + 7 * 3600000) / DAY);
/** minutes since midnight in Jakarta */
export const wibMinutes = (t: number) => Math.floor((((t + 7 * 3600000) % DAY) + DAY) % DAY / 60000);
const todayKey = (now = Date.now()) => String(wibDay(now));

export function ramadanOn(now = Date.now()) { return now >= RAMADAN_STARTS && now < RAMADAN_ENDS; }
/** Today's lamp (1..30, 30 being Lebaran), or 0 outside the calendar. */
export function ramadanToday(now = Date.now()) {
  if (!ramadanOn(now)) return 0;
  const n = wibDay(now) - wibDay(RAMADAN_DAY1) + 1;
  return n >= 1 && n <= LAMP_COUNT ? n : 0;
}
/** Days left until 1 Ramadan (0 from then on). */
export const daysToRamadan = (now = Date.now()) => Math.max(0, wibDay(RAMADAN_DAY1) - wibDay(now));
/** Days left until Lebaran (0 on and after it). */
export const daysToLebaran = (now = Date.now()) => Math.max(0, wibDay(LEBARAN) - wibDay(now));
/** Lebaran or the days after it, while the event still runs. */
export const isSyawal = (now = Date.now()) => ramadanOn(now) && wibDay(now) >= wibDay(LEBARAN);

export interface LampReward extends Reward { dates?: number; item?: string }
/** The calendar: more every night, a Fate every fifth lamp, frames on the 10th and 20th, the 29th night
 *  big, and Lebaran the biggest. */
export const LAMPS: LampReward[] = Array.from({ length: LAMP_COUNT }, (_, i) => {
  const n = i + 1;
  const r: LampReward = { coins: 120 + n * 20, dates: 5 + Math.floor(n / 2) };
  if (n % 5 === 0) r.enh = n >= 20 ? 2 : 1;
  if (n === 10) r.item = 'rmd-bedug';
  if (n === 20) r.item = 'rmd-colok';
  if (n === 29) { r.enh = 3; r.coins = 1448; }
  if (n === 30) { r.item = 'rmd-fitri'; r.enh = 5; r.coins = 2027; r.dates = 99; }
  return r;
});

export interface RamadanState {
  lit: number[]; dates: number; bought: string[];
  /** today's games finished, takjil box, sahur gift, riddle answer and good deeds claimed (only today's key is kept) */
  played?: Record<string, number>; takjil?: Record<string, number>; sahur?: Record<string, number>; riddle?: Record<string, { pick: number; ok: boolean }>; list?: Record<string, string[]>;
}
export const ramadanState = (): RamadanState => ({ lit: [], dates: 0, bought: [], ...(getPrefs().ramadan ?? {}) });
const save = (x: RamadanState) => setPrefs({ ramadan: x });
export function useRamadan() { usePrefs(); return ramadanState(); }

function give(item: string) {
  const w = wallet();
  if (!w.owned.includes(item)) setPrefs({ owned: [...w.owned, item] });
}

export function lampClaimable() { const d = ramadanToday(); return d > 0 && !ramadanState().lit.includes(d); }
export function lightLamp(): LampReward | null {
  const d = ramadanToday();
  const x = ramadanState();
  if (!d || x.lit.includes(d)) return null;
  const r = LAMPS[d - 1];
  save({ ...x, lit: [...x.lit, d], dates: x.dates + (r.dates ?? 0) });
  grant(r);
  if (r.item) give(r.item);
  return r;
}

/** Dates from elsewhere (a redeem code). */
export function addDates(n: number) { if (n > 0) { const x = ramadanState(); save({ ...x, dates: x.dates + n }); } }

/* ------------------------------------------------------------ the takjil box: one a day, from 17:30
 * During Ramadan it opens at 17:30 (ngabuburit, just before maghrib) and stays open until midnight. On the
 * first day of the event and from Lebaran on it is a Lebaran envelope instead, open all day. */
export const TAKJIL_FROM = 17 * 60 + 30;
/** Is the box an all-day envelope today (the first day, Lebaran and after)? */
export const takjilAllDay = (now = Date.now()) => wibDay(now) === wibDay(RAMADAN_STARTS) || isSyawal(now);
/** Minutes until today's box opens (0 if it is open now). */
export const takjilIn = (now = Date.now()) => (takjilAllDay(now) ? 0 : Math.max(0, TAKJIL_FROM - wibMinutes(now)));
export const takjilOpened = (x = ramadanState(), now = Date.now()) => !!x.takjil?.[todayKey(now)];
export const takjilReady = (now = Date.now()) => ramadanOn(now) && takjilIn(now) === 0 && !takjilOpened(ramadanState(), now);
/** Opens today's box: 8 to 18 dates, 28 on 1 Ramadan, and 15 to 25 in the Lebaran envelope. Returns 0 if it can't open. */
export function openTakjil(rng = Math.random, now = Date.now()): number {
  if (!takjilReady(now)) return 0;
  const x = ramadanState();
  const n = isSyawal(now) ? 15 + Math.floor(rng() * 11) : ramadanToday(now) === 1 ? 28 : 8 + Math.floor(rng() * 11);
  save({ ...x, dates: x.dates + n, takjil: { [todayKey(now)]: n } });
  return n;
}

/* ------------------------------------------------------------ sahur: a small gift before dawn
 * From 02:30 to 04:45 on each of the twenty-nine days of Ramadan. Never needed for anything else. */
export const SAHUR_FROM = 2 * 60 + 30, SAHUR_TO = 4 * 60 + 45, SAHUR_DATES = 10;
export const sahurTime = (now = Date.now()) => { const d = ramadanToday(now); const m = wibMinutes(now); return d >= 1 && d <= NIGHTS && m >= SAHUR_FROM && m < SAHUR_TO; };
export const sahurReady = (now = Date.now()) => sahurTime(now) && !ramadanState().sahur?.[todayKey(now)];
export function claimSahur(now = Date.now()): number {
  if (!sahurReady(now)) return 0;
  const x = ramadanState();
  save({ ...x, dates: x.dates + SAHUR_DATES, sahur: { [todayKey(now)]: SAHUR_DATES } });
  return SAHUR_DATES;
}

/* ------------------------------------------------------------ the ngabuburit riddle: one a day */
export interface Riddle { q: string; a: [string, string, string]; ok: 0 | 1 | 2 }
export const RIDDLES: Riddle[] = [
  { q: 'Sweet and brown, I am the first thing many people eat when the fast is broken.', a: ['A date', 'A chilli', 'A lemon'], ok: 0 },
  { q: 'I am a big drum, beaten to tell the village it is time.', a: ['A gong', 'A bedug', 'A guitar'], ok: 1 },
  { q: 'Woven from young coconut leaves, with rice cooked inside, I am the star of Lebaran tables.', a: ['A lemper', 'A risol', 'A ketupat'], ok: 2 },
  { q: 'People fill the hours before maghrib with me: a walk, a snack hunt, a chat.', a: ['Ngabuburit', 'Siesta', 'Rush hour'], ok: 0 },
  { q: 'Bananas, sweet potato and palm sugar in warm coconut milk.', a: ['Soto', 'Kolak', 'Rendang'], ok: 1 },
  { q: 'Millions travel back to their home towns before Lebaran. What is it called?', a: ['Arisan', 'Kondangan', 'Mudik'], ok: 2 },
  { q: 'Thin and curved, I am watched for at sunset to tell when a new month begins.', a: ['The hilal', 'A comet', 'A rainbow'], ok: 0 },
  { q: 'The more of me you share, the more you seem to have.', a: ['Money', 'Kindness', 'Sand'], ok: 1 },
  { q: 'I wake the whole street before dawn, banging and singing so no one misses sahur.', a: ['An alarm clock', 'A rooster', 'The sahur patrol'], ok: 2 },
  { q: 'A gift of money for family and staff before Lebaran, often in a small envelope.', a: ['THR', 'Arisan', 'Tip'], ok: 0 },
  { q: 'I have a mouth but never eat, a bed but never sleep.', a: ['A cave', 'A river', 'A drum'], ok: 1 },
  { q: 'Green jelly, coconut milk and palm sugar syrup, served cold.', a: ['Martabak', 'Bakso', 'Es cendol'], ok: 2 },
  { q: 'What gets bigger the more you take away from it?', a: ['A hole', 'A plate', 'A lamp'], ok: 0 },
  { q: 'Bamboo torches lined along the village road on the last nights of Ramadan.', a: ['Lampion', 'Lampu colok', 'Kembang api'], ok: 1 },
  { q: 'On Lebaran morning people say it to each other, asking forgiveness.', a: ['Selamat pagi', 'Sampai jumpa', 'Mohon maaf lahir dan batin'], ok: 2 },
  { q: 'I am always coming, but I never arrive.', a: ['Tomorrow', 'The train', 'The rain'], ok: 0 },
  { q: 'Little crisp pancakes folded round sweet filling, a favourite takjil.', a: ['Kerupuk', 'Kue lekker', 'Lontong'], ok: 1 },
  { q: 'Visiting each other after Lebaran to keep friendships warm.', a: ['Gotong royong', 'Lomba', 'Halal bihalal'], ok: 2 },
  { q: 'I have keys but open no doors.', a: ['A piano', 'A gate', 'A locker'], ok: 0 },
  { q: 'I follow you all day in the sun, but I am gone the moment it gets dark.', a: ['A hat', 'A shadow', 'A name'], ok: 1 },
  { q: 'The night before Lebaran, when the takbir rings out from every street.', a: ['Malam Minggu', 'Malam Tahun Baru', 'Malam takbiran'], ok: 2 },
  { q: 'Full of holes, yet I can still lift the rice out of the pot.', a: ['A strainer', 'A fork', 'A cup'], ok: 0 },
  { q: 'Dark and sweet, I am stirred into iced drinks for buka puasa.', a: ['Soy sauce', 'Syrup', 'Vinegar'], ok: 1 },
  { q: 'What can travel all around the world while staying in a corner?', a: ['A plane', 'A map', 'A stamp'], ok: 2 }
];
export const RIDDLE_RIGHT = 12, RIDDLE_WRONG = 3;
/** Today's riddle, a new one each day of the event. */
export const riddleToday = (now = Date.now()) => RIDDLES[((wibDay(now) - wibDay(RAMADAN_STARTS)) % RIDDLES.length + RIDDLES.length) % RIDDLES.length];
export const riddleAnswer = (x = ramadanState()) => x.riddle?.[todayKey()];
/** Answers today's riddle; returns the dates it paid, or 0 if it was already answered. */
export function answerRiddle(pick: number): number {
  if (!ramadanOn()) return 0;
  const x = ramadanState();
  if (riddleAnswer(x)) return 0;
  const ok = pick === riddleToday().ok;
  const n = ok ? RIDDLE_RIGHT : RIDDLE_WRONG;
  save({ ...x, dates: x.dates + n, riddle: { [todayKey()]: { pick, ok } } });
  return n;
}

/* ------------------------------------------------------------ good deeds: four small jobs a day */
export interface DeedJob { id: string; name: string; pay: number }
export const DEEDS: DeedJob[] = [
  { id: 'lamp', name: 'Light tonight’s lamp', pay: 8 },
  { id: 'takjil', name: 'Open the takjil box', pay: 8 },
  { id: 'game', name: 'Finish a game', pay: 12 },
  { id: 'riddle', name: 'Answer the ngabuburit riddle', pay: 8 }
];
export const DEED_BONUS = 15;
/** Today's deeds: no lamp job outside the calendar. */
export const deedList = () => DEEDS.filter((j) => j.id !== 'lamp' || ramadanToday() > 0);
export function deedDone(id: string, x = ramadanState()): boolean {
  const k = todayKey();
  if (id === 'lamp') { const d = ramadanToday(); return d > 0 && x.lit.includes(d); }
  if (id === 'takjil') return !!x.takjil?.[k];
  if (id === 'game') return (x.played?.[k] ?? 0) > 0;
  if (id === 'riddle') return !!x.riddle?.[k];
  return false;
}
export const deedsTicked = (x = ramadanState()) => x.list?.[todayKey()] ?? [];
/** Ticks a finished deed; returns the dates it paid (with the full-list bonus), 0 if not ready. */
export function claimDeed(id: string): number {
  const x = ramadanState();
  const job = deedList().find((j) => j.id === id);
  const ticked = deedsTicked(x);
  if (!ramadanOn() || !job || ticked.includes(id) || !deedDone(id, x)) return 0;
  const next = [...ticked, id];
  const n = job.pay + (next.length === deedList().length ? DEED_BONUS : 0);
  save({ ...x, dates: x.dates + n, list: { [todayKey()]: next } });
  return n;
}
export const deedWaiting = () => ramadanOn() && deedList().some((j) => deedDone(j.id) && !deedsTicked().includes(j.id));

/* ------------------------------------------------------------ Ramadan Nights skins at work
 * Wearing a game's Ramadan Nights skin (or one of the two Mythical frames, which show everywhere) pays
 * half as many dates again for a game finished there. */
export type RGame = 'mafia' | 'uc' | 'cc' | 'sk' | 'cases' | 'dc' | 'nc';
const FIELD: Record<RGame, 'cardSkin' | 'polaroid' | 'ccSkin' | 'skSkin' | 'caseSkin' | 'lunaSkin' | 'boardSkin'> = { mafia: 'cardSkin', uc: 'polaroid', cc: 'ccSkin', sk: 'skSkin', cases: 'caseSkin', dc: 'lunaSkin', nc: 'boardSkin' };
export const RMD_SKIN: Record<RGame, string> = { mafia: 'card-rmd', uc: 'pol-rmd', cc: 'cc-rmd', sk: 'sk-rmd', cases: 'cf-rmd', dc: 'moth-rmd', nc: 'nb-rmd' };
export const RMD_FRAMES = ['rmd-hilal', 'rmd-maghrib'];
export function rmdBonus(g?: RGame) {
  const f = parseFrame(getPrefs().frame)?.def.id;
  return (!!f && RMD_FRAMES.includes(f)) || (!!g && getPrefs()[FIELD[g]] === RMD_SKIN[g]);
}
export const GAME_DATES = 5;
/** A finished game during the event pays a few dates (half as many again in Ramadan Nights). */
export function datesForGame(g?: RGame) {
  if (!ramadanOn()) return 0;
  const x = ramadanState();
  const n = rmdBonus(g) ? Math.round(GAME_DATES * 1.5) : GAME_DATES;
  save({ ...x, dates: x.dates + n, played: { [todayKey()]: (x.played?.[todayKey()] ?? 0) + 1 } });
  return n;
}

/* ------------------------------------------------------------ the Ramadan shop */
export interface RamadanShopItem { id: string; name: string; price: number; item?: string; reward?: Reward; limit?: number }
export const RAMADAN_SHOP: RamadanShopItem[] = [
  { id: 'rmd-kurma', name: 'Date Palm', price: 60, item: 'rmd-kurma' },
  { id: 'rmd-bedug', name: 'Bedug', price: 90, item: 'rmd-bedug' },
  { id: 'rmd-ketupat', name: 'Ketupat', price: 120, item: 'rmd-ketupat' },
  { id: 'rmd-pelita', name: 'Pelita', price: 200, item: 'rmd-pelita' },
  { id: 'rmd-colok', name: 'Lampu Colok', price: 240, item: 'rmd-colok' },
  { id: 'rmd-mudik', name: 'Mudik Night', price: 280, item: 'rmd-mudik' },
  { id: 'fate', name: 'Enhanced Night’s Fate', price: 45, reward: { enh: 1 }, limit: 10 },
  { id: 'coins', name: '500 Stardust', price: 30, reward: { coins: 500 }, limit: 10 },
  { id: 'moonstone', name: '20 Moonstone', price: 80, reward: { ms: 20 }, limit: 3 }
];
export function ramadanBought(id: string) { return ramadanState().bought.filter((b) => b === id).length; }
export function buyRamadan(it: RamadanShopItem): string | null {
  const x = ramadanState();
  if (!ramadanOn()) return 'The Ramadan shop is closed.';
  if (x.dates < it.price) return 'Not enough dates.';
  if (it.item && wallet().owned.includes(it.item)) return 'You already have it.';
  if (it.limit && ramadanBought(it.id) >= it.limit) return 'Sold out for you.';
  save({ ...x, dates: x.dates - it.price, bought: [...x.bought, it.id] });
  if (it.item) give(it.item);
  if (it.reward) grant(it.reward);
  return null;
}

/** Once a Ramadan shop frame is yours, dates light its constellations one by one (C1..C6). */
export const RAMADAN_CONS_MAX = 6;
export function ramadanConsPrice(it: RamadanShopItem, next: number) { return Math.round(it.price * 0.25 + next * 25); }
export function buyRamadanCons(it: RamadanShopItem): string | null {
  if (!it.item) return 'Not a frame.';
  if (!ramadanOn()) return 'The Ramadan shop is closed.';
  if (!wallet().owned.includes(it.item)) return 'Buy the frame first.';
  const lit = consOf(it.item);
  if (lit >= RAMADAN_CONS_MAX) return 'All six stars are lit.';
  const price = ramadanConsPrice(it, lit + 1);
  const x = ramadanState();
  if (x.dates < price) return 'Not enough dates.';
  save({ ...x, dates: x.dates - price, bought: [...x.bought, `${it.id}#c${lit + 1}`] });
  setPrefs({ cons: { ...(getPrefs().cons ?? {}), [it.item]: lit + 1 } });
  return null;
}
