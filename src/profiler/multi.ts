import { CLUES, caseAt, check, fitsAll, known, nextCase, norm, suspects, type Case, type Clue, type Lang } from './engine';
import { FILES, type Cat } from './words';

/* Profiler in a room: everyone works the same case at once. Each player names suspects in private; the next clue
 * opens for all when every player's suspect fits every clue so far, or when the clock runs out. At the end the files
 * open: everyone's chain of suspects shows, and the fewest suspects with a fitting last one wins.
 *
 * Two special modes:
 *  - Witness ("Saksi Palsu"): one player, picked at random, is told the answer and slips one false clue in among
 *    clues 2 to 4, choosing it from three that the answer does not fit. The others play as usual, and when the case
 *    closes everyone else votes on who the witness was. Points: 2 for a last suspect that fits the real clues, 1 for
 *    naming the witness; the witness gets 3 if fewer than half name them.
 *  - Bet ("Taruhan"): everyone starts on 100 points and, before each clue opens, bets 10, 25 or 50 on it. A suspect
 *    that fits every clue so far when the clue closes pays the bet back times 3 on clue 1, times 2 on clues 2-3 and
 *    times 1.5 on clues 4-5; one that doesn't loses it. Most points wins. */

export type PfMode = 'classic' | 'witness' | 'bet';
export const PF_MODES: PfMode[] = ['classic', 'witness', 'bet'];
export type PfSettings = { seconds: number; lang: Lang; mode: PfMode };
export const PF_SECONDS = [45, 60, 90] as const;
export const PF_MIN_PLAYERS = 2;
export const PF_WITNESS_MIN = 3;
export const PF_MAX_PLAYERS = 8;
export const PF_BETS = [10, 25, 50] as const;
export const PF_START_POINTS = 100;
export const PF_BET_MS = 10_000;
export const PF_VOTE_MS = 30_000;
/** what a winning bet pays on each clue (times the bet) */
export const PF_ODDS = [3, 2, 2, 1.5, 1.5];
export const defaultPfSettings = (): PfSettings => ({ seconds: 60, lang: 'id', mode: 'classic' });
export function sanitizePfSettings(cur: PfSettings, patch: Partial<PfSettings>): PfSettings {
  const seconds = PF_SECONDS.includes(Number(patch.seconds) as 45) ? Number(patch.seconds) : cur.seconds;
  const mode = PF_MODES.includes(patch.mode as PfMode) ? (patch.mode as PfMode) : cur.mode ?? 'classic';
  // the cases are Indonesian, so the answers are too
  return { seconds, lang: 'id', mode };
}
export const validatePf = (n: number, mode: PfMode = 'classic'): string | null => {
  const min = mode === 'witness' ? PF_WITNESS_MIN : PF_MIN_PLAYERS;
  return n < min ? `Profiler needs at least ${min} players${mode === 'witness' ? ' for False Witness' : ''}.` : n > PF_MAX_PLAYERS ? `Profiler fits at most ${PF_MAX_PLAYERS} players.` : null;
};

type Seat = { id: string; name: string; avatar: number; photo?: string; frame?: string; isHost: boolean; connected: boolean };
export type PfPlayer = Seat & { chain: string[]; tries: number; kept: number; miss: { word: string; broke: number } | null; points: number; bet: number | null; vote: string | null };
export type PfPhase = 'bet' | 'clue' | 'vote' | 'gameOver';
export type PfState = {
  caseIdx: number; settings: PfSettings; step: number; phase: PfPhase; endsAt: number; players: PfPlayer[];
  /** witness mode: who it is, which clue is false, the three false clues on offer and the one chosen */
  witness?: string; fakeStep?: number; fakeOptions?: Clue[]; fake?: Clue | null;
};
export type PfAction = { a: 'name'; text: string } | { a: 'bet'; amount: number } | { a: 'fake'; pick: number } | { a: 'vote'; target: string };

/** three false clues for a step: each keeps some of the suspects still standing there but none of the case's answers */
export function fakeClues(cs: Case, at: number, seed: number): Clue[] {
  const before = cs.clues.slice(0, at);
  const answers = new Set(suspects(cs));
  const pool = suspects({ ...cs, clues: before }, at - 1);
  const tags = [...new Set(FILES.filter((e) => e.cat === cs.cat).flatMap((e) => [...e.tags]))];
  const options: Clue[] = [
    ...tags.map((tag) => ({ k: 'tag', tag }) as Clue),
    ...[...'abcdefghijklmnopqrstuvwxyz'].flatMap((l) => (['start', 'end', 'has', 'not'] as const).map((k) => ({ k, l }) as Clue)),
    ...[4, 5, 6, 7].flatMap((n) => (['min', 'max', 'len'] as const).map((k) => ({ k, n }) as Clue))
  ].filter((c) => !before.some((d) => JSON.stringify(d) === JSON.stringify(c)) && JSON.stringify(c) !== JSON.stringify(cs.clues[at]));
  const fit = options.filter((c) => {
    const keep = suspects({ ...cs, clues: [...before, c] }, at);
    return keep.length >= Math.max(2, Math.ceil(pool.length * 0.2)) && keep.length <= Math.floor(pool.length * 0.8) && !keep.some((w) => answers.has(w));
  });
  // a fixed shuffle from the seed, so a room's offer doesn't change between views
  let s = seed >>> 0;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pick = [...fit].sort(() => r() - 0.5).slice(0, 3);
  return pick;
}

/** `recent`: the cases this room has played, oldest first; none of the last 90% comes back */
export function createPfGame(seats: Seat[], settings: PfSettings, now: number, recent: number[] = [], rand: () => number = Math.random): PfState {
  const mode = settings.mode ?? 'classic';
  let caseIdx = nextCase(recent, rand);
  const g: PfState = {
    caseIdx, settings: { ...settings, mode }, step: 0, phase: mode === 'bet' ? 'bet' : 'clue',
    endsAt: now + (mode === 'bet' ? PF_BET_MS : settings.seconds * 1000),
    players: seats.map((s) => ({ ...s, chain: [], tries: 0, kept: 0, miss: null, points: PF_START_POINTS, bet: null, vote: null }))
  };
  if (mode === 'witness') {
    // pick a case that has three false clues to offer on the chosen step
    for (let k = 0; k < 20; k++) {
      const at = 1 + Math.floor(rand() * 3);
      const opts = fakeClues(caseAt(caseIdx), at, Math.floor(rand() * 1e9));
      if (opts.length >= 3) { g.caseIdx = caseIdx; g.fakeStep = at; g.fakeOptions = opts; break; }
      caseIdx = nextCase(recent, rand, [caseIdx]);
    }
    g.witness = seats[Math.floor(rand() * seats.length)]?.id;
    g.fake = null;
  }
  return g;
}
const caseOf = (g: PfState) => caseAt(g.caseIdx);
/** the clues as the table sees them: in witness mode, the false clue stands in for the real one at its step */
const shownCase = (g: PfState): Case => {
  const cs = caseOf(g);
  if (g.settings.mode !== 'witness' || g.fakeStep === undefined || !g.fake) return cs;
  const clues = [...cs.clues]; clues[g.fakeStep] = g.fake;
  return { ...cs, clues };
};
const fitsNow = (g: PfState, p: PfPlayer) => { const w = p.chain[p.chain.length - 1]; return !!w && fitsAll(check(w, shownCase(g), g.step)); };
/** does the last suspect fit the real case (all five real clues)? */
const fitsReal = (g: PfState, p: PfPlayer) => { const w = p.chain[p.chain.length - 1]; return !!w && fitsAll(check(w, caseOf(g), CLUES - 1)); };
const players = (g: PfState) => g.players.filter((p) => p.connected);
/** the players who name suspects (in witness mode, all but the witness) */
const guessers = (g: PfState) => players(g).filter((p) => p.id !== g.witness);

/** how long a new clue stays up when every suspect already fits it, so it can be read before the card moves on */
export const PF_AUTO_MS = 2500;
const allFit = (g: PfState) => { const here = guessers(g); return here.length > 0 && here.every((p) => fitsNow(g, p)); };

function settleBets(g: PfState) {
  for (const p of g.players) {
    const bet = Math.min(p.points, p.bet ?? PF_BETS[0]);
    p.points = fitsNow(g, p) ? p.points + Math.round(bet * PF_ODDS[g.step]) : Math.max(0, p.points - bet);
    p.bet = null;
  }
}
function openClue(g: PfState, now: number) {
  g.phase = 'clue';
  // the witness's false clue goes in as its step opens; if they haven't picked, the first on offer does
  if (g.settings.mode === 'witness' && g.step === g.fakeStep && !g.fake) g.fake = g.fakeOptions?.[0] ?? null;
  g.endsAt = now + (allFit(g) ? PF_AUTO_MS : g.settings.seconds * 1000);
}
function advance(g: PfState, now: number) {
  for (const p of g.players) if (fitsNow(g, p)) p.kept++;
  if (g.settings.mode === 'bet') settleBets(g);
  for (const p of g.players) p.miss = null;
  if (g.step >= CLUES - 1) {
    if (g.settings.mode === 'witness' && guessers(g).length) { g.phase = 'vote'; g.endsAt = now + PF_VOTE_MS; return; }
    g.phase = 'gameOver'; return;
  }
  g.step++;
  if (g.settings.mode === 'bet') { g.phase = 'bet'; g.endsAt = now + PF_BET_MS; return; }
  openClue(g, now);
}
/** the next clue opens as soon as every player still here has a suspect that fits every clue so far */
function maybeAdvance(g: PfState, now: number) {
  if (g.phase === 'clue' && allFit(g)) advance(g, now);
  else if (g.phase === 'bet' && players(g).every((p) => p.bet !== null)) openClue(g, now);
  else if (g.phase === 'vote' && guessers(g).every((p) => p.vote)) g.phase = 'gameOver';
}

export function pfName(g: PfState, id: string, text: string, now: number): string | null {
  if (g.phase !== 'clue') return g.phase === 'bet' ? 'Place your bet first.' : 'The case is closed.';
  const p = g.players.find((x) => x.id === id);
  if (!p) return 'You are not in this case.';
  if (id === g.witness) return 'The witness knows the answer.';
  const w = norm(text).slice(0, 24);
  if (!w) return null;
  if (!known(w, g.settings.lang).length) return 'Not in our files. Try another word.';
  p.tries++;
  const r = check(w, shownCase(g), g.step)!;
  if (fitsAll(r)) { if (p.chain[p.chain.length - 1] !== w) p.chain.push(w); p.miss = null; maybeAdvance(g, now); }
  else p.miss = { word: w, broke: r.findIndex((x) => !x) + 1 };
  return null;
}
export function pfAct(g: PfState, id: string, action: PfAction, now: number): string | null {
  const p = g.players.find((x) => x.id === id);
  if (!p) return 'You are not in this case.';
  switch (action?.a) {
    case 'name': return pfName(g, id, String(action.text ?? ''), now);
    case 'bet': {
      if (g.phase !== 'bet') return 'Bets are closed.';
      if (!PF_BETS.includes(Number(action.amount) as 10)) return 'Pick 10, 25 or 50.';
      p.bet = Math.min(Number(action.amount), Math.max(p.points, 0)) || 0;
      maybeAdvance(g, now);
      return null;
    }
    case 'fake': {
      if (id !== g.witness) return 'Only the witness can do that.';
      if (g.fake || g.fakeStep === undefined || g.step >= g.fakeStep) return 'The false clue is already in.';
      const c = g.fakeOptions?.[Number(action.pick)];
      if (!c) return 'Pick one of the three.';
      g.fake = c;
      return null;
    }
    case 'vote': {
      if (g.phase !== 'vote') return 'Voting is not open.';
      if (id === g.witness) return 'The witness does not vote.';
      if (!g.players.some((x) => x.id === action.target) || action.target === id) return 'Pick another player.';
      p.vote = action.target;
      maybeAdvance(g, now);
      return null;
    }
    default: return 'Unknown action.';
  }
}
export function pfTick(g: PfState, now: number): boolean {
  if (g.phase === 'gameOver' || now < g.endsAt) return false;
  if (g.phase === 'bet') { for (const p of g.players) if (p.bet === null) p.bet = Math.min(PF_BETS[0], p.points); openClue(g, now); return true; }
  if (g.phase === 'vote') { g.phase = 'gameOver'; return true; }
  advance(g, now);
  return true;
}
export function pfRemovePlayer(g: PfState, id: string, now: number) {
  g.players = g.players.filter((p) => p.id !== id);
  if (!g.players.length) { g.phase = 'gameOver'; return; }
  if (g.phase !== 'gameOver') maybeAdvance(g, now);
}
export function pfSetConnected(g: PfState, id: string, on: boolean, now: number) {
  const p = g.players.find((x) => x.id === id);
  if (p) p.connected = on;
  if (!on && g.phase !== 'gameOver') maybeAdvance(g, now);
}

/** witness mode points: 2 for a last suspect that fits the real case, 1 for naming the witness; the witness gets 3 if fewer than half name them */
export function witnessScore(g: PfState, p: PfPlayer): number {
  if (p.id === g.witness) { const voters = g.players.filter((x) => x.id !== g.witness); const caught = voters.filter((x) => x.vote === g.witness).length; return caught * 2 < voters.length ? 3 : 0; }
  return (fitsReal(g, p) ? 2 : 0) + (p.vote === g.witness ? 1 : 0);
}

export type PfPlayerView = {
  id: string; name: string; avatar: number; photo?: string; frame?: string; isHost: boolean; connected: boolean; suspects: number; tries: number; kept: number; fits: boolean;
  chain: string[] | null; miss: { word: string; broke: number } | null; rank?: number;
  /** bet mode */ points?: number; bet?: number | null; betIn?: boolean;
  /** witness mode, at the end */ score?: number; vote?: string | null; witness?: boolean; voted?: boolean;
};
export type PfView = {
  step: number; phase: PfPhase; endsAt: number; seconds: number; lang: Lang; cat: Cat; clues: Clue[]; players: PfPlayerView[]; answers: string[] | null; mode: PfMode;
  /** witness mode: what only the witness sees while playing, and what everyone sees at the end */
  witness?: { me: boolean; answers?: string[]; fakeStep?: number; options?: Clue[]; picked?: number | null; who?: string; real?: Clue; fake?: Clue | null };
};

/** the end: by points in bet mode, by witness points in witness mode, else a suspect that fits all five first, then the clues kept, then the fewest suspects, then the fewest tries */
const order = (g: PfState) => {
  const classic = (a: PfPlayer, b: PfPlayer) => Number(fitsNow(g, b)) - Number(fitsNow(g, a)) || b.kept - a.kept || a.chain.length - b.chain.length || a.tries - b.tries;
  if (g.settings.mode === 'bet') return [...g.players].sort((a, b) => b.points - a.points || classic(a, b));
  if (g.settings.mode === 'witness') return [...g.players].sort((a, b) => witnessScore(g, b) - witnessScore(g, a) || classic(a, b));
  return [...g.players].sort(classic);
};

export function buildPfView(g: PfState, forId: string): PfView {
  const cs = shownCase(g);
  const over = g.phase === 'gameOver';
  const mode = g.settings.mode ?? 'classic';
  const ranked = over ? order(g) : g.players;
  // in bet mode the clue stays face down while bets are placed
  const upTo = over || g.phase === 'vote' ? CLUES : g.phase === 'bet' ? g.step : g.step + 1;
  const isWitness = g.witness === forId;
  return {
    step: g.step, phase: g.phase, endsAt: g.endsAt, seconds: g.settings.seconds, lang: g.settings.lang, cat: cs.cat, mode,
    clues: cs.clues.slice(0, upTo),
    players: ranked.map((p, i) => ({
      id: p.id, name: p.name, avatar: p.avatar, photo: p.photo, frame: p.frame, isHost: p.isHost, connected: p.connected,
      suspects: p.chain.length, tries: p.tries, kept: p.kept, fits: fitsNow(g, p),
      // nobody sees another player's words until the case is closed
      chain: over || p.id === forId ? p.chain : null,
      miss: p.id === forId ? p.miss : null,
      rank: over ? i + 1 : undefined,
      ...(mode === 'bet' ? { points: p.points, bet: p.id === forId || over ? p.bet : null, betIn: p.bet !== null } : {}),
      ...(mode === 'witness' ? { voted: !!p.vote, ...(over ? { score: witnessScore(g, p), vote: p.vote, witness: p.id === g.witness } : {}) } : {})
    })),
    answers: over ? suspects(caseOf(g)) : null,
    ...(mode === 'witness' ? {
      witness: over
        ? { me: isWitness, who: g.witness, fakeStep: g.fakeStep, real: g.fakeStep !== undefined ? caseOf(g).clues[g.fakeStep] : undefined, fake: g.fake ?? null }
        : isWitness ? { me: true, answers: suspects(caseOf(g)), fakeStep: g.fakeStep, options: g.fakeOptions, picked: g.fake ? g.fakeOptions?.findIndex((c) => JSON.stringify(c) === JSON.stringify(g.fake)) ?? null : null } : { me: false }
    } : {})
  };
}
