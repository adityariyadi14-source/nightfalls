/**
 * Cold Case: a game of questions. Players take turns: the player before you picks a secret
 * (a word or a number) for you, everyone else can see it, and you ask anything you like.
 * The others can only answer Yes / No / Maybe / Don't know. Guess it to crack the case.
 * Pure TypeScript: no DOM, no network. The online room, the P2P host and pass-and-play all drive it.
 */
import { wordList } from '../undercover/words';

export type CcAnswer = 'yes' | 'no' | 'maybe' | 'unknown';
export type CcKind = 'word' | 'number';
export type CcPhase = 'set' | 'ask' | 'reveal' | 'gameOver';

/** classic: one detective at a time.  turns: everyone has a secret at once, one question each, round and round. */
export type CcMode = 'classic' | 'turns';

export interface CcSettings {
  mode: CcMode;
  /** how many times round the table (each lap everyone guesses once) */
  laps: number;
  /** question limit per case (0 = no limit) */
  maxQuestions: number;
  /** time limit in minutes (0 = none): per case in classic, for the whole game in turns */
  minutes: number;
  lang: 'id' | 'en';
}

export interface CcLobbyPlayer {
  id: string;
  name: string;
  avatar: number;
  photo?: string;
  frame?: string;
  isHost?: boolean;
  connected?: boolean;
}

export interface CcQuestion {
  n: number;
  text: string;
  answers: Record<string, CcAnswer>;
  at: number;
}

export interface CcGuess {
  text: string;
  correct: boolean;
  at: number;
}

export interface CcCase {
  setter: string;
  guesser: string;
  kind: CcKind;
  secret: string;
  hint: string;
  questions: CcQuestion[];
  guesses: CcGuess[];
  solved: boolean;
  gaveUp: boolean;
  startedAt: number;
  points: Record<string, number>;
}

export interface CcState {
  id: string;
  players: CcLobbyPlayer[];
  settings: CcSettings;
  order: string[];
  /** index of the current case */
  round: number;
  totalRounds: number;
  phase: CcPhase;
  phaseEndsAt: number | null;
  cases: CcCase[];
  scores: Record<string, number>;
  /** turns mode: whose turn it is (index into order) and when the turn passes on its own */
  turn: number;
  asked: boolean;
  passAt: number | null;
}

export const CC_MIN_PLAYERS = 2;
export const CC_MAX_PLAYERS = 12;
export const CC_ANSWERS: CcAnswer[] = ['yes', 'no', 'maybe', 'unknown'];

const rid = (n = 8) => Math.random().toString(36).slice(2, 2 + n);

export function defaultCcSettings(lang: 'id' | 'en' = 'id'): CcSettings {
  return { mode: 'classic', laps: 1, maxQuestions: 20, minutes: 0, lang };
}

export function sanitizeCcSettings(base: CcSettings, patch: Partial<CcSettings>): CcSettings {
  const s = { ...base };
  if (patch.laps !== undefined) s.laps = Math.max(1, Math.min(3, Math.round(Number(patch.laps) || 1)));
  if (patch.maxQuestions !== undefined) s.maxQuestions = [0, 10, 15, 20, 30].includes(Number(patch.maxQuestions)) ? Number(patch.maxQuestions) : 20;
  if (patch.minutes !== undefined) s.minutes = [0, 2, 3, 5, 10].includes(Number(patch.minutes)) ? Number(patch.minutes) : 0;
  if (patch.lang === 'id' || patch.lang === 'en') s.lang = patch.lang;
  if (patch.mode === 'classic' || patch.mode === 'turns') s.mode = patch.mode;
  if (s.mode !== 'turns' && s.mode !== 'classic') s.mode = 'classic';
  return s;
}

export function validateCc(n: number): string | null {
  if (n < CC_MIN_PLAYERS) return `Cold Case needs at least ${CC_MIN_PLAYERS} players.`;
  if (n > CC_MAX_PLAYERS) return `Cold Case allows at most ${CC_MAX_PLAYERS} players.`;
  return null;
}

/** "Mobil", " mobil  ", "MOBIL!" all match; numbers compare as numbers. */
export function normalizeAnswer(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function sameSecret(kind: CcKind, secret: string, guess: string) {
  if (kind === 'number') {
    const a = Number(secret.replace(',', '.'));
    const b = Number(guess.replace(',', '.').replace(/[^0-9.\-]/g, ''));
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9;
  }
  return normalizeAnswer(secret) === normalizeAnswer(guess) && normalizeAnswer(guess) !== '';
}

/** A random suggestion for the setter who has no idea. */
export function suggestSecret(kind: CcKind, lang: 'id' | 'en' = 'id'): string {
  if (kind === 'number') return String([7, 13, 21, 42, 69, 99, 100, 365, 1945, 2026, 3, 17, 50, 1000][Math.floor(Math.random() * 14)]);
  const pairs = wordList(lang);
  const pair = pairs[Math.floor(Math.random() * pairs.length)];
  return pair[Math.floor(Math.random() * 2)];
}

export const setterOf = (s: CcState, round = s.round) => s.order[(round - 1 + s.order.length * 4) % s.order.length];
export const guesserOf = (s: CcState, round = s.round) => s.order[round % s.order.length];
export const currentCase = (s: CcState): CcCase | undefined => s.cases[s.round];

export function createCcGame(lobby: CcLobbyPlayer[], settings: CcSettings, now: number, id = rid(10)): CcState {
  const players = lobby.map((p) => ({ ...p, connected: p.connected !== false }));
  const s: CcState = {
    id,
    players,
    settings,
    order: players.map((p) => p.id),
    round: 0,
    totalRounds: Math.max(1, settings.laps) * players.length,
    phase: 'set',
    phaseEndsAt: null,
    cases: [],
    scores: Object.fromEntries(players.map((p) => [p.id, 0])),
    turn: 0,
    asked: false,
    passAt: null,
  };
  if (settings.mode === 'turns') {
    // every player gets a case at once, written by the player before them
    s.totalRounds = 1;
    s.cases = s.order.map((id, i) => ({ setter: s.order[(i - 1 + s.order.length) % s.order.length], guesser: id, kind: 'word' as CcKind, secret: '', hint: '', questions: [], guesses: [], solved: false, gaveUp: false, startedAt: now, points: {} }));
    return s;
  }
  openCase(s, now);
  return s;
}

function openCase(s: CcState, now: number) {
  s.cases[s.round] = { setter: setterOf(s), guesser: guesserOf(s), kind: 'word', secret: '', hint: '', questions: [], guesses: [], solved: false, gaveUp: false, startedAt: now, points: {} };
  s.phase = 'set';
  s.phaseEndsAt = null;
}

/** The setter picks the secret (and an optional hint the guesser sees). */
export const turnsMode = (s: CcState) => s.settings.mode === 'turns';
const isOpen = (c: CcCase) => !!c.secret && !c.solved && !c.gaveUp;
export const asker = (s: CcState) => (turnsMode(s) && s.phase === 'ask' ? s.order[s.turn] ?? null : null);
const caseOf = (s: CcState, guesser: string) => s.cases.find((c) => c.guesser === guesser);

export function ccSet(s: CcState, by: string, kind: CcKind, secret: string, hint: string, now: number): string | null {
  const c = turnsMode(s) ? s.cases.find((x) => x.setter === by) : currentCase(s);
  if (s.phase !== 'set' || !c) return 'Not the time to choose.';
  if (by !== c.setter) return 'Someone else is choosing this secret.';
  if (turnsMode(s) && c.secret) return 'You already wrote this case.';
  const clean = String(secret ?? '').trim().slice(0, 40);
  if (!clean) return 'Type a secret first.';
  if (kind === 'number' && !/^-?\d+([.,]\d+)?$/.test(clean)) return 'That is not a number.';
  c.kind = kind === 'number' ? 'number' : 'word';
  c.secret = clean;
  c.hint = String(hint ?? '').trim().slice(0, 40);
  c.startedAt = now;
  if (turnsMode(s)) {
    if (s.cases.every((x) => x.secret)) startTurns(s, now);
    return null;
  }
  s.phase = 'ask';
  s.phaseEndsAt = s.settings.minutes ? now + s.settings.minutes * 60_000 : null;
  return null;
}

function startTurns(s: CcState, now: number) {
  s.phase = 'ask';
  s.phaseEndsAt = s.settings.minutes ? now + s.settings.minutes * 60_000 : null;
  s.turn = -1;
  nextTurn(s);
}

/** Hand the turn to the next player whose case is still open (preferring ones with questions left). */
function nextTurn(s: CcState) {
  s.asked = false;
  s.passAt = null;
  const n = s.order.length;
  const canAsk = (id: string) => { const c = caseOf(s, id); return !!c && isOpen(c) && (!s.settings.maxQuestions || c.questions.length < s.settings.maxQuestions); };
  const open = (id: string) => { const c = caseOf(s, id); return !!c && isOpen(c); };
  for (const test of [canAsk, open]) {
    for (let k = 1; k <= n; k++) {
      const i = (s.turn + k + n) % n;
      if (test(s.order[i]) && s.players.find((p) => p.id === s.order[i])?.connected !== false) { s.turn = i; return; }
    }
  }
}

function finishIfDone(s: CcState) {
  if (turnsMode(s) && s.phase === 'ask' && s.cases.every((c) => !isOpen(c))) {
    s.phase = 'gameOver';
    s.phaseEndsAt = null;
    s.passAt = null;
  }
}

/** turns mode: the asker passes the turn (or the table does, once everyone has answered). */
export function ccPass(s: CcState, by: string, host = false): string | null {
  if (!turnsMode(s) || s.phase !== 'ask') return 'Not now.';
  if (by !== asker(s) && !host) return 'It is not your turn.';
  nextTurn(s);
  return null;
}

export const questionsLeft = (s: CcState, who?: string) => {
  const c = turnsMode(s) ? caseOf(s, who ?? asker(s) ?? '') : currentCase(s);
  if (!c || !s.settings.maxQuestions) return Infinity;
  return Math.max(0, s.settings.maxQuestions - c.questions.length);
};

/** The guesser asks (text may be empty when the question is asked out loud). */
export function ccAsk(s: CcState, by: string, text: string, now: number): string | null {
  if (turnsMode(s)) {
    if (s.phase !== 'ask') return 'Not the time to ask.';
    if (by !== asker(s)) return 'Wait for your turn.';
    if (s.asked) return 'One question per turn.';
    const mine = caseOf(s, by)!;
    if (questionsLeft(s, by) <= 0) return 'No questions left. Make your guess!';
    mine.questions.push({ n: mine.questions.length + 1, text: String(text ?? '').trim().slice(0, 160), answers: {}, at: now });
    s.asked = true;
    return null;
  }
  const c = currentCase(s);
  if (s.phase !== 'ask' || !c) return 'Not the time to ask.';
  if (by !== c.guesser) return 'Only the detective asks.';
  if (questionsLeft(s) <= 0) return 'No questions left. Make your guess!';
  c.questions.push({ n: c.questions.length + 1, text: String(text ?? '').trim().slice(0, 160), answers: {}, at: now });
  return null;
}

/** A witness answers the latest question (they can change their mind). */
export function ccAnswer(s: CcState, by: string, answer: CcAnswer, now = Date.now()): string | null {
  if (turnsMode(s)) {
    const a = asker(s);
    const c = a ? caseOf(s, a) : undefined;
    if (!c || !s.asked) return 'No question yet.';
    if (by === a) return 'The detective cannot answer their own question.';
    if (!CC_ANSWERS.includes(answer)) return 'Unknown answer.';
    c.questions[c.questions.length - 1].answers[by] = answer;
    // everyone who can answer has: the turn moves on after a moment to read the answers
    const need = s.players.filter((p) => p.id !== a && p.connected !== false).map((p) => p.id);
    const q = c.questions[c.questions.length - 1];
    if (need.every((id) => q.answers[id])) s.passAt = now + 2500;
    return null;
  }
  const c = currentCase(s);
  if (s.phase !== 'ask' || !c) return 'Not the time to answer.';
  if (by === c.guesser) return 'The detective cannot answer their own question.';
  if (!CC_ANSWERS.includes(answer)) return 'Unknown answer.';
  const q = c.questions[c.questions.length - 1];
  if (!q) return 'No question yet.';
  q.answers[by] = answer;
  return null;
}

function close(s: CcState, solved: boolean, now: number, which?: CcCase) {
  const c = which ?? currentCase(s)!;
  c.solved = solved;
  const used = c.questions.length;
  if (solved) {
    // fewer questions, more points; the setter is paid for a fair secret
    c.points[c.guesser] = Math.max(3, 15 - used);
    c.points[c.setter] = (c.points[c.setter] ?? 0) + 3;
  } else {
    c.points[c.setter] = (c.points[c.setter] ?? 0) + 2;
  }
  for (const [id, n] of Object.entries(c.points)) s.scores[id] = (s.scores[id] ?? 0) + n;
  void now;
  if (turnsMode(s)) {
    if (asker(s) === c.guesser) nextTurn(s);
    finishIfDone(s);
    return;
  }
  s.phase = 'reveal';
  s.phaseEndsAt = null;
}

export function ccGuess(s: CcState, by: string, text: string, now: number): string | null {
  const c = turnsMode(s) ? caseOf(s, by) : currentCase(s);
  if (s.phase !== 'ask' || !c) return 'Not the time to guess.';
  if (by !== c.guesser) return 'Only the detective guesses.';
  if (turnsMode(s) && !isOpen(c)) return 'Your case is already closed.';
  const clean = String(text ?? '').trim().slice(0, 40);
  if (!clean) return 'Type your guess.';
  const correct = sameSecret(c.kind, c.secret, clean);
  c.guesses.push({ text: clean, correct, at: now });
  if (correct) close(s, true, now, c);
  return null;
}

/** The setter can accept a guess the computer missed ("Kucing" vs "kucing oren"). */
export function ccAccept(s: CcState, by: string, now: number): string | null {
  const c = turnsMode(s) ? s.cases.find((x) => x.setter === by && isOpen(x)) : currentCase(s);
  if (s.phase !== 'ask' || !c) return 'Nothing to accept.';
  if (by !== c.setter) return 'Only the one who chose the secret can accept a guess.';
  if (!c.guesses.length) return 'No guess yet.';
  if (c.guesses[c.guesses.length - 1].correct) return 'Nothing to accept.';
  c.guesses[c.guesses.length - 1].correct = true;
  close(s, true, now, c);
  return null;
}

export function ccGiveUp(s: CcState, by: string, now: number): string | null {
  const c = turnsMode(s) ? caseOf(s, by) : currentCase(s);
  if (s.phase !== 'ask' || !c) return 'Not now.';
  if (by !== c.guesser) return 'Only the detective can give up.';
  if (turnsMode(s) && !isOpen(c)) return 'Your case is already closed.';
  c.gaveUp = true;
  close(s, false, now, c);
  return null;
}

/** On to the next case (or the end). */
export function ccNext(s: CcState, now: number) {
  if (s.phase !== 'reveal') return;
  if (s.round + 1 >= s.totalRounds) {
    s.phase = 'gameOver';
    s.phaseEndsAt = null;
    return;
  }
  s.round += 1;
  openCase(s, now);
}

export function ccTick(s: CcState, now: number): boolean {
  if (turnsMode(s) && s.phase === 'ask') {
    if (s.phaseEndsAt && now >= s.phaseEndsAt) {
      for (const c of s.cases) if (isOpen(c)) { c.gaveUp = true; close(s, false, now, c); }
      finishIfDone(s);
      return true;
    }
    if (s.passAt && now >= s.passAt) { nextTurn(s); return true; }
    return false;
  }
  if (s.phase === 'ask' && s.phaseEndsAt && now >= s.phaseEndsAt) {
    close(s, false, now);
    return true;
  }
  return false;
}

/** A player left: if they were setting or guessing, skip their case. */
export function ccRemovePlayer(s: CcState, id: string, now: number) {
  const p = s.players.find((x) => x.id === id);
  if (p) p.connected = false;
  if (turnsMode(s)) {
    if (s.phase === 'gameOver') return;
    // a case they still had to write gets a random secret; their own case is closed
    for (const c of s.cases) if (c.setter === id && !c.secret) { c.secret = suggestSecret('word', s.settings.lang); c.kind = 'word'; }
    const mine = caseOf(s, id);
    if (mine && !mine.solved && !mine.gaveUp) { mine.gaveUp = true; if (mine.secret) close(s, false, now, mine); }
    if (s.phase === 'set' && s.cases.every((c) => c.secret)) startTurns(s, now);
    else if (s.phase === 'ask' && asker(s) === id) nextTurn(s);
    finishIfDone(s);
    return;
  }
  const c = currentCase(s);
  if (!c || (c.setter !== id && c.guesser !== id) || s.phase === 'gameOver') return;
  if (s.phase === 'set' || s.phase === 'ask') {
    c.gaveUp = true;
    s.phase = 'reveal';
    s.phaseEndsAt = null;
  }
  void now;
}

// ------------------------------------------------------------------ views
export interface CcCaseView extends Omit<CcCase, 'secret'> {
  /** null for the detective until the case is over */
  secret: string | null;
  /** the writer has written it (even when you cannot see it) */
  written: boolean;
}

export interface CcView {
  id: string;
  mode: CcMode;
  /** turns mode: every case (your own secret hidden while it is open), and whose turn it is */
  cases: CcCaseView[];
  turn: string | null;
  asked: boolean;
  players: CcLobbyPlayer[];
  settings: CcSettings;
  order: string[];
  round: number;
  totalRounds: number;
  phase: CcPhase;
  phaseEndsAt: number | null;
  scores: Record<string, number>;
  case: CcCaseView | null;
  history: CcCaseView[];
  me: string;
}

export function buildCcView(s: CcState, forId: string): CcView {
  const hide = (c: CcCase, live: boolean): CcCaseView => ({ ...c, written: !!c.secret, secret: live && c.guesser === forId ? null : c.secret });
  const c = currentCase(s);
  const live = s.phase === 'set' || s.phase === 'ask';
  const turns = turnsMode(s);
  return {
    id: s.id,
    mode: turns ? 'turns' : 'classic',
    cases: turns ? s.cases.map((x) => ({ ...x, written: !!x.secret, secret: x.guesser === forId && s.phase !== 'gameOver' && isOpen(x) ? null : x.secret || null })) : [],
    turn: asker(s),
    asked: s.asked,
    players: s.players,
    settings: s.settings,
    order: s.order,
    round: s.round,
    totalRounds: s.totalRounds,
    phase: s.phase,
    phaseEndsAt: s.phaseEndsAt,
    scores: s.scores,
    case: c ? hide(c, live) : null,
    history: turns ? (s.phase === 'gameOver' ? s.cases.map((x) => hide(x, false)) : []) : s.cases.slice(0, live ? s.round : s.round + 1).map((x) => hide(x, false)),
    me: forId,
  };
}
