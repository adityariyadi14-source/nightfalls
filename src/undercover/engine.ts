/**
 * Undercover: everyone gets a secret word except the infiltrators. Civilians share one word, the Undercover
 * gets a similar one (and does not know they are the odd one out), and Mr. White gets nothing at all.
 * Each round everybody gives a one-line clue, the table discusses, then votes someone out.
 * Pure TypeScript: no DOM, no network. The online room, the P2P host and pass-and-play all drive it.
 */
import { wordList } from './words';
import type { UcPack } from './words';

export type UcRole = 'civilian' | 'undercover' | 'blank';
export type UcPhase = 'reveal' | 'clues' | 'discuss' | 'vote' | 'result' | 'guess' | 'gameOver';
export type UcTeam = 'civilian' | 'infiltrators' | 'blank';

export interface UcSettings {
  undercovers: number;
  blanks: number;
  clueSeconds: number;
  discussSeconds: number;
  voteSeconds: number;
  lang: 'id' | 'en';
  /** word category (Indonesian only) */
  pack?: UcPack;
}

export interface UcLobbyPlayer {
  id: string;
  name: string;
  avatar: number;
  photo?: string;
  frame?: string;
  isHost?: boolean;
  connected?: boolean;
}

export interface UcPlayer extends UcLobbyPlayer {
  role: UcRole;
  word: string | null;
  alive: boolean;
  outRound?: number;
}

export interface UcClue {
  round: number;
  playerId: string;
  text: string;
}

export interface UcChat {
  id: string;
  from: string;
  name: string;
  text: string;
  ts: number;
}

export interface UcOut {
  playerId: string | null;
  role: UcRole | null;
  tally: Record<string, number>;
  ballots: Record<string, string | null>;
  tie: boolean;
}

export interface UcState {
  kind: 'undercover';
  id: string;
  seed: number;
  settings: UcSettings;
  players: UcPlayer[];
  words: { civilian: string; undercover: string };
  phase: UcPhase;
  round: number;
  order: string[];
  turn: number;
  clues: UcClue[];
  votes: Record<string, string | null>;
  /** a second vote between tied players */
  runoff: string[] | null;
  lastOut: UcOut | null;
  guess: { playerId: string; text: string; correct: boolean } | null;
  acked: string[];
  chat: UcChat[];
  winner: { team: UcTeam; winners: string[] } | null;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  startedAt: number;
}

export const UC_MIN_PLAYERS = 3;
export const UC_MAX_PLAYERS = 20;
const RESULT_SECONDS = 9;
const GUESS_SECONDS = 40;

// ------------------------------------------------------------------ helpers
function rng(seed: number) {
  let h = seed >>> 0 || 1;
  const next = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n: number) => Math.floor(next() * n),
    shuffle<T>(a: T[]): T[] {
      const out = [...a];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    }
  };
}

const rid = (n = 8) => Math.random().toString(36).slice(2, 2 + n);

/** Lowercase, no accents, no spaces or punctuation: "Mie-Goreng!" and "mie goreng" match. */
export function normalizeWord(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
}

export function suggestedCounts(n: number): { undercovers: number; blanks: number } {
  if (n <= 4) return { undercovers: 1, blanks: 0 };
  if (n <= 6) return { undercovers: 1, blanks: 1 };
  if (n <= 9) return { undercovers: 2, blanks: 1 };
  if (n <= 13) return { undercovers: 3, blanks: 1 };
  return { undercovers: 4, blanks: 2 };
}

export function defaultUcSettings(n = 6, lang: 'id' | 'en' = 'id'): UcSettings {
  return { ...suggestedCounts(n), clueSeconds: 40, discussSeconds: 90, voteSeconds: 45, lang, pack: 'all' };
}

export function validateUc(s: UcSettings, n: number): string | null {
  if (n < UC_MIN_PLAYERS) return `Undercover needs at least ${UC_MIN_PLAYERS} players.`;
  if (n > UC_MAX_PLAYERS) return `Undercover allows at most ${UC_MAX_PLAYERS} players.`;
  if (s.undercovers + s.blanks < 1) return 'Add at least one Undercover or Mr. White.';
  // civilians must outnumber the infiltrators at the start
  if (n - s.undercovers - s.blanks <= s.undercovers + s.blanks) return 'Too many infiltrators: civilians must be the majority.';
  return null;
}

export function sanitizeUcSettings(base: UcSettings, patch: Partial<UcSettings>): UcSettings {
  const int = (v: unknown, lo: number, hi: number, d: number) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
  };
  return {
    undercovers: 'undercovers' in patch ? int(patch.undercovers, 0, 6, base.undercovers) : base.undercovers,
    blanks: 'blanks' in patch ? int(patch.blanks, 0, 3, base.blanks) : base.blanks,
    clueSeconds: 'clueSeconds' in patch ? int(patch.clueSeconds, 15, 120, base.clueSeconds) : base.clueSeconds,
    discussSeconds: 'discussSeconds' in patch ? int(patch.discussSeconds, 20, 600, base.discussSeconds) : base.discussSeconds,
    voteSeconds: 'voteSeconds' in patch ? int(patch.voteSeconds, 15, 180, base.voteSeconds) : base.voteSeconds,
    lang: patch.lang === 'en' || patch.lang === 'id' ? patch.lang : base.lang,
    pack: patch.pack === 'all' || patch.pack === 'classic' || patch.pack === 'funny' || patch.pack === 'deep' ? patch.pack : base.pack ?? 'all'
  };
}

export const ucAlive = (s: UcState) => s.players.filter((p) => p.alive);
const player = (s: UcState, id: string) => s.players.find((p) => p.id === id);

// ------------------------------------------------------------------- create
export function createUcGame(lobby: UcLobbyPlayer[], settings: UcSettings, seed: number, now: number, id = rid(10)): UcState {
  const err = validateUc(settings, lobby.length);
  if (err) throw new Error(err);
  const r = rng(seed);
  const list = wordList(settings.lang, settings.pack ?? 'all');
  const pair = list[r.int(list.length)];
  // either word of the pair can be the civilians' one
  const [civ, uc] = r.next() < 0.5 ? pair : [pair[1], pair[0]];
  const roles: UcRole[] = [
    ...Array(settings.undercovers).fill('undercover'),
    ...Array(settings.blanks).fill('blank'),
    ...Array(lobby.length - settings.undercovers - settings.blanks).fill('civilian')
  ];
  const dealt = r.shuffle(roles);
  const players: UcPlayer[] = lobby.map((p, i) => ({
    ...p,
    connected: p.connected ?? true,
    role: dealt[i],
    word: dealt[i] === 'civilian' ? civ : dealt[i] === 'undercover' ? uc : null,
    alive: true
  }));
  return {
    kind: 'undercover',
    id,
    seed,
    settings: { ...settings },
    players,
    words: { civilian: civ, undercover: uc },
    phase: 'reveal',
    round: 0,
    order: [],
    turn: 0,
    clues: [],
    votes: {},
    runoff: null,
    lastOut: null,
    guess: null,
    acked: [],
    chat: [],
    winner: null,
    phaseStartedAt: now,
    phaseEndsAt: null,
    startedAt: now
  };
}

// ------------------------------------------------------------------- phases
function setPhase(s: UcState, phase: UcPhase, now: number, seconds: number | null) {
  s.phase = phase;
  s.phaseStartedAt = now;
  s.phaseEndsAt = seconds === null ? null : now + seconds * 1000;
}

function startRound(s: UcState, now: number) {
  s.round += 1;
  const r = rng(s.seed + s.round * 7919);
  const alive = ucAlive(s);
  let order = r.shuffle(alive.map((p) => p.id));
  // Mr. White never has to open the first round: they would have nothing to go on
  if (s.round === 1 && player(s, order[0])?.role === 'blank') {
    const i = order.findIndex((id) => player(s, id)?.role !== 'blank');
    if (i > 0) [order[0], order[i]] = [order[i], order[0]];
  }
  s.order = order;
  s.turn = 0;
  s.votes = {};
  s.runoff = null;
  s.lastOut = null;
  s.guess = null;
  setPhase(s, 'clues', now, s.settings.clueSeconds);
}

function nextTurn(s: UcState, now: number) {
  s.turn += 1;
  // skip anyone who died or left mid-round
  while (s.turn < s.order.length && !player(s, s.order[s.turn])?.alive) s.turn += 1;
  if (s.turn >= s.order.length) setPhase(s, 'discuss', now, s.settings.discussSeconds);
  else setPhase(s, 'clues', now, s.settings.clueSeconds);
}

export const currentSpeaker = (s: UcState) => (s.phase === 'clues' ? s.order[s.turn] ?? null : null);

function checkWin(s: UcState, now: number): boolean {
  const alive = ucAlive(s);
  const infiltrators = alive.filter((p) => p.role !== 'civilian').length;
  const civilians = alive.length - infiltrators;
  if (infiltrators === 0) {
    s.winner = { team: 'civilian', winners: s.players.filter((p) => p.role === 'civilian').map((p) => p.id) };
  } else if (civilians <= infiltrators || alive.length <= 2) {
    s.winner = { team: 'infiltrators', winners: s.players.filter((p) => p.role !== 'civilian').map((p) => p.id) };
  } else return false;
  setPhase(s, 'gameOver', now, null);
  return true;
}

function tally(s: UcState, now: number) {
  const counts: Record<string, number> = {};
  for (const v of Object.values(s.votes)) if (v) counts[v] = (counts[v] ?? 0) + 1;
  const top = Math.max(0, ...Object.values(counts));
  const leaders = Object.keys(counts).filter((k) => counts[k] === top);
  const ballots = { ...s.votes };
  if (top === 0 || leaders.length > 1) {
    if (top > 0 && !s.runoff) {
      // first tie: vote again between the tied players
      s.runoff = leaders;
      s.votes = {};
      s.lastOut = { playerId: null, role: null, tally: counts, ballots, tie: true };
      setPhase(s, 'vote', now, s.settings.voteSeconds);
      return;
    }
    s.lastOut = { playerId: null, role: null, tally: counts, ballots, tie: top > 0 };
    setPhase(s, 'result', now, RESULT_SECONDS);
    return;
  }
  const out = player(s, leaders[0])!;
  out.alive = false;
  out.outRound = s.round;
  s.lastOut = { playerId: out.id, role: out.role, tally: counts, ballots, tie: false };
  setPhase(s, 'result', now, RESULT_SECONDS);
}

/** Move on from the current phase (timer ran out, everyone is done, or the host skipped). */
export function ucAdvance(s: UcState, now: number) {
  switch (s.phase) {
    case 'reveal':
      startRound(s, now);
      break;
    case 'clues': {
      const sp = currentSpeaker(s);
      if (sp && !s.clues.some((c) => c.round === s.round && c.playerId === sp)) s.clues.push({ round: s.round, playerId: sp, text: '' });
      nextTurn(s, now);
      break;
    }
    case 'discuss':
      s.votes = {};
      setPhase(s, 'vote', now, s.settings.voteSeconds);
      break;
    case 'vote':
      tally(s, now);
      break;
    case 'result': {
      const out = s.lastOut?.playerId ? player(s, s.lastOut.playerId) : undefined;
      if (out && out.role === 'blank') {
        setPhase(s, 'guess', now, GUESS_SECONDS);
        break;
      }
      if (!checkWin(s, now)) startRound(s, now);
      break;
    }
    case 'guess':
      if (!checkWin(s, now)) startRound(s, now);
      break;
    case 'gameOver':
      break;
  }
}

/** Has everyone who needs to act done so? */
export function ucPhaseComplete(s: UcState): boolean {
  const alive = ucAlive(s).filter((p) => p.connected !== false);
  switch (s.phase) {
    case 'reveal':
      return s.players.filter((p) => p.connected !== false).every((p) => s.acked.includes(p.id));
    case 'clues': {
      const sp = currentSpeaker(s);
      // a disconnected speaker is skipped straight away
      return !sp || player(s, sp)?.connected === false;
    }
    case 'vote':
      return alive.length > 0 && alive.every((p) => p.id in s.votes);
    case 'guess':
      return !!s.guess;
    default:
      return false;
  }
}

/** Timer and completion check; returns true when something changed. */
export function ucTick(s: UcState, now: number): boolean {
  if (s.phase === 'gameOver') return false;
  if (ucPhaseComplete(s) || (s.phaseEndsAt !== null && now >= s.phaseEndsAt)) {
    ucAdvance(s, now);
    return true;
  }
  return false;
}

// ------------------------------------------------------------------ actions
export function ucAck(s: UcState, id: string): boolean {
  if (s.phase !== 'reveal' || s.acked.includes(id) || !player(s, id)) return false;
  s.acked.push(id);
  return true;
}

export function ucClue(s: UcState, id: string, text: string, now: number): string | null {
  if (s.phase !== 'clues') return 'It is not time for clues.';
  if (currentSpeaker(s) !== id) return 'Wait for your turn.';
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!clean) return 'Write a clue first.';
  const me = player(s, id)!;
  if (me.word && normalizeWord(clean).includes(normalizeWord(me.word))) return 'You cannot say your own word!';
  s.clues.push({ round: s.round, playerId: id, text: clean });
  nextTurn(s, now);
  return null;
}

export function ucVote(s: UcState, id: string, target: string | null): string | null {
  if (s.phase !== 'vote') return 'Voting is not open.';
  const me = player(s, id);
  if (!me || !me.alive) return 'Only living players vote.';
  if (target !== null) {
    const t = player(s, target);
    if (!t || !t.alive) return 'Invalid choice.';
    if (target === id) return 'You cannot vote for yourself.';
    if (s.runoff && !s.runoff.includes(target)) return 'Pick one of the tied players.';
  }
  s.votes[id] = target;
  return null;
}

export function ucGuess(s: UcState, id: string, text: string, now: number): string | null {
  if (s.phase !== 'guess') return 'There is nothing to guess now.';
  if (s.lastOut?.playerId !== id) return 'Only Mr. White who was voted out can guess.';
  const clean = String(text ?? '').trim().slice(0, 40);
  if (!clean) return 'Type a word.';
  const correct = normalizeWord(clean) === normalizeWord(s.words.civilian);
  s.guess = { playerId: id, text: clean, correct };
  if (correct) {
    s.winner = { team: 'blank', winners: [id] };
    setPhase(s, 'gameOver', now, null);
  }
  return null;
}

export function ucChat(s: UcState, id: string, text: string, now: number): string | null {
  const me = player(s, id);
  if (!me) return 'Not in this game.';
  if (!me.alive && s.phase !== 'gameOver') return 'Players who are out can only watch.';
  const clean = String(text ?? '').trim().slice(0, 280);
  if (!clean) return null;
  s.chat.push({ id: rid(), from: id, name: me.name, text: clean, ts: now });
  if (s.chat.length > 200) s.chat = s.chat.slice(-200);
  return null;
}

/** A player left the room for good: they are out, and the game moves on without them. */
export function ucRemovePlayer(s: UcState, id: string, now: number) {
  const p = player(s, id);
  if (!p || !p.alive) return;
  p.alive = false;
  p.connected = false;
  p.outRound = s.round;
  delete s.votes[id];
  if (s.phase !== 'gameOver') {
    if (checkWin(s, now)) return;
    if (s.phase === 'clues' && currentSpeaker(s) === id) nextTurn(s, now);
  }
}

// ------------------------------------------------------------------- points
/** Points for the winners: catching the infiltrators is worth a little, getting away with it a lot. */
export const UC_POINTS = { civilian: 2, undercover: 10, blank: 6, blankGuess: 12 };

export function ucPoints(s: UcState): Record<string, number> {
  const out: Record<string, number> = {};
  if (!s.winner) return out;
  for (const id of s.winner.winners) {
    const p = player(s, id);
    if (!p) continue;
    out[id] = s.winner.team === 'blank' ? UC_POINTS.blankGuess : p.role === 'civilian' ? UC_POINTS.civilian : p.role === 'undercover' ? UC_POINTS.undercover : UC_POINTS.blank;
  }
  return out;
}

// --------------------------------------------------------------------- view
export interface UcPlayerView {
  id: string;
  name: string;
  avatar: number;
  photo?: string;
  frame?: string;
  isHost?: boolean;
  connected: boolean;
  alive: boolean;
  outRound?: number;
  /** only once they are out, or at the end */
  role: UcRole | null;
  word: string | null;
}

export interface UcView {
  kind: 'undercover';
  id: string;
  phase: UcPhase;
  round: number;
  settings: UcSettings;
  players: UcPlayerView[];
  me: { id: string; word: string | null; blank: boolean; alive: boolean; role: UcRole | null } | null;
  order: string[];
  speaker: string | null;
  clues: UcClue[];
  myVote: string | null | undefined;
  voted: string[];
  runoff: string[] | null;
  lastOut: UcOut | null;
  guess: UcState['guess'];
  acked: string[];
  chat: UcChat[];
  winner: UcState['winner'];
  words: UcState['words'] | null;
  phaseEndsAt: number | null;
  phaseStartedAt: number;
  /** points won this game (only once it is over) */
  points: Record<string, number>;
}

export function buildUcView(s: UcState, forId: string): UcView {
  const over = s.phase === 'gameOver';
  const me = player(s, forId);
  return {
    kind: 'undercover',
    id: s.id,
    phase: s.phase,
    round: s.round,
    settings: s.settings,
    players: s.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      photo: p.photo,
      frame: p.frame,
      isHost: p.isHost,
      connected: p.connected !== false,
      alive: p.alive,
      outRound: p.outRound,
      role: over || !p.alive ? p.role : null,
      word: over ? p.word : null
    })),
    // you never learn whether you are the Undercover: only your word (Mr. White knows they have none)
    me: me ? { id: me.id, word: me.word, blank: me.role === 'blank', alive: me.alive, role: over || !me.alive ? me.role : me.role === 'blank' ? 'blank' : null } : null,
    order: s.order,
    speaker: currentSpeaker(s),
    clues: s.clues,
    myVote: me ? s.votes[me.id] : undefined,
    voted: Object.keys(s.votes),
    runoff: s.runoff,
    lastOut: s.phase === 'vote' && !s.lastOut?.tie ? null : s.lastOut,
    guess: s.guess,
    acked: s.acked,
    chat: s.chat,
    winner: s.winner,
    words: over ? s.words : null,
    phaseEndsAt: s.phaseEndsAt,
    phaseStartedAt: s.phaseStartedAt,
    points: over ? ucPoints(s) : {}
  };
}
