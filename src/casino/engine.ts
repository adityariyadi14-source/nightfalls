/* ============================================================ Casino Heist
 * The Lucky Lamp: the Mafia's underground casino. Four tables played with casino chips (never coins,
 * never real money), a heat meter that fills as you win, and a vault to crack once the house is watching.
 * Pure logic: every random draw comes from an injected rng so it can be tested. */

export type Rng = () => number;

// ------------------------------------------------------------------ chips
export const START_CHIPS = 1000;
/** each new day the purse is topped back up to this, if it is lower */
export const DAILY_STACK = 1000;
export const MIN_BET = 10;
export const MAX_BET = 500;
export const BET_STEPS = [10, 25, 50, 100, 250, 500];
export const clampBet = (b: number, chips: number) => Math.max(0, Math.min(MAX_BET, chips, Math.floor(b)));

/** Heat: the house notices big wins. At 100 the vault can be hit. */
export const HEAT_MAX = 100;
export function heatFor(won: number, bet: number): number {
  if (won <= 0) return 0;
  const mult = won / Math.max(1, bet);
  return Math.min(40, Math.round(6 + mult * 4 + won / 100));
}

// ------------------------------------------------------------------ cards
export interface Card { r: number; s: number } // r 1..13 (A..K), s 0..3 (♠♥♦♣)
export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const isRed = (c: Card) => c.s === 1 || c.s === 2;

export function shoe(rng: Rng, decks = 4): Card[] {
  const out: Card[] = [];
  for (let d = 0; d < decks; d++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) out.push({ r, s });
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Best total for a hand; soft = an ace is still counting as 11. */
export function handValue(cards: Card[]): { total: number; soft: boolean } {
  let total = 0, aces = 0;
  for (const c of cards) { total += c.r === 1 ? 11 : Math.min(10, c.r); if (c.r === 1) aces++; }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}
export const isBlackjack = (cards: Card[]) => cards.length === 2 && handValue(cards).total === 21;

// ------------------------------------------------------------------ blackjack
export type BjOutcome = 'blackjack' | 'win' | 'push' | 'lose' | 'bust' | 'dealerBust';
export interface Blackjack {
  deck: Card[];
  player: Card[];
  dealer: Card[];
  bet: number;
  doubled: boolean;
  phase: 'play' | 'done';
  outcome?: BjOutcome;
  /** chips handed back at the end (stake included) */
  payout: number;
}

const draw = (g: Blackjack, rng: Rng) => { if (g.deck.length < 15) g.deck = shoe(rng); return g.deck.pop()!; };

export function bjDeal(bet: number, rng: Rng, deck?: Card[]): Blackjack {
  const g: Blackjack = { deck: deck ?? shoe(rng), player: [], dealer: [], bet, doubled: false, phase: 'play', payout: 0 };
  g.player.push(draw(g, rng)); g.dealer.push(draw(g, rng)); g.player.push(draw(g, rng)); g.dealer.push(draw(g, rng));
  if (isBlackjack(g.player) || isBlackjack(g.dealer)) settle(g);
  return g;
}
export function bjHit(g: Blackjack, rng: Rng) {
  if (g.phase !== 'play') return;
  g.player.push(draw(g, rng));
  if (handValue(g.player).total >= 21) bjStand(g, rng);
}
export function bjDouble(g: Blackjack, rng: Rng) {
  if (g.phase !== 'play' || g.player.length !== 2) return;
  g.doubled = true;
  g.bet *= 2;
  g.player.push(draw(g, rng));
  bjStand(g, rng);
}
/** The dealer plays out: draws to 17, stands on every 17 (soft too). */
export function bjStand(g: Blackjack, rng: Rng) {
  if (g.phase !== 'play') return;
  if (handValue(g.player).total <= 21) while (handValue(g.dealer).total < 17) g.dealer.push(draw(g, rng));
  settle(g);
}
function settle(g: Blackjack) {
  const p = handValue(g.player).total, d = handValue(g.dealer).total;
  const pbj = isBlackjack(g.player), dbj = isBlackjack(g.dealer);
  g.phase = 'done';
  if (pbj && dbj) { g.outcome = 'push'; g.payout = g.bet; }
  else if (pbj) { g.outcome = 'blackjack'; g.payout = Math.floor(g.bet * 2.5); }
  else if (dbj) { g.outcome = 'lose'; g.payout = 0; }
  else if (p > 21) { g.outcome = 'bust'; g.payout = 0; }
  else if (d > 21) { g.outcome = 'dealerBust'; g.payout = g.bet * 2; }
  else if (p > d) { g.outcome = 'win'; g.payout = g.bet * 2; }
  else if (p === d) { g.outcome = 'push'; g.payout = g.bet; }
  else { g.outcome = 'lose'; g.payout = 0; }
}

// ------------------------------------------------------------------ roulette (single zero)
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
/** the wheel, in order round the rim */
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export type RouletteBet =
  | { k: 'num'; n: number }
  | { k: 'red' } | { k: 'black' } | { k: 'odd' } | { k: 'even' } | { k: 'low' } | { k: 'high' }
  | { k: 'dozen'; d: 0 | 1 | 2 };
export const spinWheel = (rng: Rng) => WHEEL[Math.floor(rng() * WHEEL.length)];
export const colorOf = (n: number) => (n === 0 ? 'green' : RED.has(n) ? 'red' : 'black');
/** Chips handed back for a bet on a result (stake included), 0 if it lost. */
export function roulettePay(b: RouletteBet, n: number, stake: number): number {
  const hit =
    b.k === 'num' ? n === b.n
    : n === 0 ? false
    : b.k === 'red' ? RED.has(n) : b.k === 'black' ? !RED.has(n)
    : b.k === 'odd' ? n % 2 === 1 : b.k === 'even' ? n % 2 === 0
    : b.k === 'low' ? n <= 18 : b.k === 'high' ? n >= 19
    : Math.floor((n - 1) / 12) === b.d;
  if (!hit) return 0;
  const mult = b.k === 'num' ? 36 : b.k === 'dozen' ? 3 : 2;
  return stake * mult;
}

// ------------------------------------------------------------------ slots
export type Sym = 'knife' | 'moon' | 'hat' | 'badge' | 'lamp' | 'cash';
export const SYMS: { id: Sym; icon: string; weight: number; pays: number }[] = [
  { id: 'knife', icon: '🔪', weight: 26, pays: 5 },
  { id: 'moon', icon: '🌙', weight: 22, pays: 8 },
  { id: 'hat', icon: '🎩', weight: 18, pays: 12 },
  { id: 'badge', icon: '🕵️', weight: 14, pays: 20 },
  { id: 'lamp', icon: '🏮', weight: 10, pays: 40 },
  { id: 'cash', icon: '💰', weight: 6, pays: 100 }
];
const SYM_TOTAL = SYMS.reduce((a, s) => a + s.weight, 0);
export function spinReel(rng: Rng): Sym {
  let x = rng() * SYM_TOTAL;
  for (const s of SYMS) { x -= s.weight; if (x < 0) return s.id; }
  return 'knife';
}
export const spinSlots = (rng: Rng): Sym[] => [spinReel(rng), spinReel(rng), spinReel(rng)];
/** Three alike pay the table; any two alike give the stake back (x1); two or more 💰 pay x3. */
export function slotsPay(reels: Sym[], stake: number): number {
  const [a, b, c] = reels;
  if (a === b && b === c) return stake * SYMS.find((s) => s.id === a)!.pays;
  const cash = reels.filter((r) => r === 'cash').length;
  if (cash >= 2) return stake * 3;
  if (a === b || b === c || a === c) return stake;
  return 0;
}

// ------------------------------------------------------------------ dice: over / under 7
export type DiceBet = 'under' | 'seven' | 'over';
export const rollDice = (rng: Rng): [number, number] => [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)];
export function dicePay(b: DiceBet, d: [number, number], stake: number): number {
  const s = d[0] + d[1];
  if (b === 'seven') return s === 7 ? stake * 5 : 0;
  if (b === 'under') return s < 7 ? stake * 2 : 0;
  return s > 7 ? stake * 2 : 0;
}

// ------------------------------------------------------------------ the vault (heist)
/** Three numbers on a 0-39 dial; a tumbler hums when the dial is close and clicks when it is right on. */
export const DIAL = 40;
export const HEIST_SECONDS = 40;
export const vaultCode = (rng: Rng): number[] => { const a = Math.floor(rng() * DIAL); let b = Math.floor(rng() * DIAL); while (Math.abs(b - a) < 6) b = Math.floor(rng() * DIAL); let c = Math.floor(rng() * DIAL); while (Math.abs(c - b) < 6) c = Math.floor(rng() * DIAL); return [a, b, c]; };
/** How close the dial is to the number, 0 (far) .. 1 (right on). Works across 39 → 0. */
export function closeness(at: number, target: number): number {
  const d = Math.min(Math.abs(at - target), DIAL - Math.abs(at - target));
  return Math.max(0, 1 - d / 8);
}
/** What a cracked vault pays: chips, and a few real coins for the skill (faster = more). */
export function heistLoot(secondsLeft: number): { chips: number; coins: number } {
  const f = Math.max(0, Math.min(1, secondsLeft / HEIST_SECONDS));
  return { chips: 1500 + Math.round(f * 2500), coins: 60 + Math.round(f * 90) };
}
/** Caught in the vault: the house keeps a third of your chips. */
export const CAUGHT_FINE = 1 / 3;

// ------------------------------------------------------------------ the day
export interface CasinoSave { chips: number; day: string; heat: number; best: number; heists: number; caught: number; spins: number }
export function freshDay(s: CasinoSave | undefined, today: string): CasinoSave {
  const base = s ?? { chips: START_CHIPS, day: today, heat: 0, best: START_CHIPS, heists: 0, caught: 0, spins: 0 };
  if (base.day === today) return base;
  return { ...base, day: today, chips: Math.max(base.chips, DAILY_STACK) };
}
