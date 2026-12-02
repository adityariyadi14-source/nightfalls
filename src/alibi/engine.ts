/* ============================================================ Alibi
 * Everyone reads what happened one night, except one player: the Culprit, who only knows where it was.
 * Then a few questions about the details, multiple choice, answered in secret and shown together.
 * Witnesses remember; the Culprit has to guess what the others will pick and blend in. Last, everyone
 * votes for who they think was not there. Catch the Culprit and the witnesses win; miss, and the Culprit does. */
import { STORIES } from './stories';
import type { AlStory } from './stories';

export const AL_MIN = 3;
export const AL_MAX = 8;
export const AL_QUESTIONS = [3, 4, 5] as const;
export const AL_READ = [30, 45, 60] as const;
export const AL_ANSWER_S = 20;
export const AL_REVEAL_MS = 6000;
export const AL_VOTE_S = 60;

export interface AlSettings { questions: (typeof AL_QUESTIONS)[number]; read: (typeof AL_READ)[number] }
export const defaultAlSettings = (): AlSettings => ({ questions: 4, read: 45 });
export function sanitizeAlSettings(base: AlSettings, patch: Partial<AlSettings>): AlSettings {
  const out = { ...base };
  if (patch && (AL_QUESTIONS as readonly number[]).includes(Number(patch.questions))) out.questions = Number(patch.questions) as AlSettings['questions'];
  if (patch && (AL_READ as readonly number[]).includes(Number(patch.read))) out.read = Number(patch.read) as AlSettings['read'];
  return out;
}
export function validateAl(n: number): string | null {
  if (n < AL_MIN) return `Alibi needs at least ${AL_MIN} players.`;
  if (n > AL_MAX) return `Alibi fits at most ${AL_MAX} players.`;
  return null;
}

export interface AlPlayer { id: string; name: string; avatar: number; photo?: string; frame?: string; isHost: boolean; connected: boolean }
export type AlPhase = 'read' | 'question' | 'reveal' | 'vote' | 'gameOver';
export interface AlState {
  settings: AlSettings;
  players: AlPlayer[];
  storyId: string;
  culpritId: string;
  /** the story's questions used, in order, each with its options shuffled once (same for everyone) */
  questions: { q: string; options: string[]; correct: number }[];
  qIndex: number;
  picks: Record<string, number>[];
  votes: Record<string, string>;
  phase: AlPhase;
  until: number;
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const storyOf = (id: string): AlStory => STORIES.find((s) => s.id === id) ?? STORIES[0];

export function createAlGame(players: AlPlayer[], settings: AlSettings, now: number, rand: () => number = Math.random, storyId?: string): AlState {
  const story = storyId ? storyOf(storyId) : STORIES[Math.floor(rand() * STORIES.length)];
  const culprit = players[Math.floor(rand() * players.length)];
  const qs = shuffle(story.qs, rand).slice(0, settings.questions).map((x) => {
    const options = shuffle([x.a, ...x.wrong], rand);
    return { q: x.q, options, correct: options.indexOf(x.a) };
  });
  return { settings, players: players.map((p) => ({ ...p })), storyId: story.id, culpritId: culprit.id, questions: qs, qIndex: 0, picks: [{}], votes: {}, phase: 'read', until: now + settings.read * 1000 };
}

const active = (g: AlState) => g.players.filter((p) => p.connected);
const allPicked = (g: AlState) => { const a = active(g); return a.length > 0 && a.every((p) => p.id in g.picks[g.qIndex]); };
const allVoted = (g: AlState) => { const a = active(g); return a.length > 0 && a.every((p) => p.id in g.votes); };

export function alPick(g: AlState, id: string, option: number, now: number): string | null {
  if (g.phase !== 'question') return 'Not answering now.';
  if (!g.players.some((p) => p.id === id)) return 'Not in this game.';
  if (id in g.picks[g.qIndex]) return 'Already answered.';
  const n = Math.floor(Number(option));
  if (!(n >= 0 && n < g.questions[g.qIndex].options.length)) return 'Pick an answer.';
  g.picks[g.qIndex][id] = n;
  if (allPicked(g)) toReveal(g, now);
  return null;
}

export function alVote(g: AlState, id: string, target: string, now: number): string | null {
  if (g.phase !== 'vote') return 'Not voting now.';
  if (!g.players.some((p) => p.id === id)) return 'Not in this game.';
  if (target === id) return 'You cannot vote for yourself.';
  if (!g.players.some((p) => p.id === target)) return 'Unknown player.';
  g.votes[id] = target;
  if (allVoted(g)) end(g, now);
  return null;
}

/** Host: stop reading early, or move on from a reveal. */
export function alNext(g: AlState, id: string, now: number): string | null {
  if (!g.players.find((p) => p.id === id)?.isHost) return 'Only the host can do that.';
  if (g.phase !== 'read' && g.phase !== 'reveal') return 'Nothing to skip.';
  g.until = now;
  alTick(g, now);
  return null;
}

function toReveal(g: AlState, now: number) { g.phase = 'reveal'; g.until = now + AL_REVEAL_MS; }
function end(g: AlState, now: number) { g.phase = 'gameOver'; g.until = now; }

export function alTick(g: AlState, now: number): boolean {
  if (now < g.until && !(g.phase === 'question' && allPicked(g)) && !(g.phase === 'vote' && allVoted(g))) return false;
  switch (g.phase) {
    case 'read': g.phase = 'question'; g.until = now + AL_ANSWER_S * 1000; return true;
    case 'question': toReveal(g, now); return true;
    case 'reveal':
      if (g.qIndex + 1 < g.questions.length) { g.qIndex += 1; g.picks.push({}); g.phase = 'question'; g.until = now + AL_ANSWER_S * 1000; }
      else { g.phase = 'vote'; g.until = now + AL_VOTE_S * 1000; }
      return true;
    case 'vote': end(g, now); return true;
    default: return false;
  }
}

export function alRemovePlayer(g: AlState, id: string, now: number) {
  const p = g.players.find((x) => x.id === id);
  if (p) p.connected = false;
  // the Culprit left: the witnesses win at once
  if (id === g.culpritId && g.phase !== 'gameOver') { end(g, now); return; }
  if (active(g).length < 2) { end(g, now); return; }
  if (g.phase === 'question' && allPicked(g)) toReveal(g, now);
  if (g.phase === 'vote' && allVoted(g)) end(g, now);
}

/** Who the votes caught: the player with the most votes, or nobody on a tie at the top. */
export function caughtOf(g: AlState): string | null {
  const tally = new Map<string, number>();
  for (const t of Object.values(g.votes)) tally.set(t, (tally.get(t) ?? 0) + 1);
  const sorted = [...tally.entries()].sort((a, b) => b[1] - a[1]);
  if (!sorted.length || (sorted[1] && sorted[1][1] === sorted[0][1])) return null;
  return sorted[0][0];
}

export interface AlView {
  settings: AlSettings;
  phase: AlPhase;
  until: number;
  me: 'culprit' | 'witness';
  title: string;
  place: string;
  /** the story, for witnesses (and everyone once it is over) */
  text: string | null;
  qIndex: number;
  total: number;
  question: { q: string; options: string[]; correct: number | null } | null;
  players: (AlPlayer & { picked: boolean; pick: number | null; voted: boolean; votes: number; culprit: boolean | null })[];
  myPick: number | null;
  myVote: string | null;
  /** every question with everyone's picks, once it is over */
  recap: { q: string; options: string[]; correct: number; picks: Record<string, number> }[] | null;
  result: { caught: string | null; culpritId: string; witnessesWin: boolean } | null;
}

export function buildAlView(g: AlState, forId: string): AlView {
  const story = storyOf(g.storyId);
  const over = g.phase === 'gameOver';
  const culprit = forId === g.culpritId;
  const shown = g.phase === 'reveal' || g.phase === 'vote' || over;
  const qx = g.questions[g.qIndex];
  const caught = over ? caughtOf(g) : null;
  const tally = new Map<string, number>();
  if (over) for (const t of Object.values(g.votes)) tally.set(t, (tally.get(t) ?? 0) + 1);
  return {
    settings: g.settings,
    phase: g.phase,
    until: g.until,
    me: culprit ? 'culprit' : 'witness',
    title: story.title,
    place: story.place,
    text: !culprit || over ? story.text : null,
    qIndex: g.qIndex,
    total: g.questions.length,
    question: g.phase === 'read' ? null : { q: qx.q, options: qx.options, correct: shown ? qx.correct : null },
    players: g.players.map((p) => {
      const pk = g.picks[g.qIndex]?.[p.id];
      return { ...p, picked: pk !== undefined, pick: shown || p.id === forId ? pk ?? null : null, voted: p.id in g.votes, votes: tally.get(p.id) ?? 0, culprit: over ? p.id === g.culpritId : null };
    }),
    myPick: g.picks[g.qIndex]?.[forId] ?? null,
    myVote: g.votes[forId] ?? null,
    recap: over ? g.questions.map((q, k) => ({ q: q.q, options: q.options, correct: q.correct, picks: g.picks[k] ?? {} })) : null,
    result: over ? { caught, culpritId: g.culpritId, witnessesWin: caught === g.culpritId || !g.players.find((p) => p.id === g.culpritId)?.connected } : null
  };
}

/* ------------------------------------------------------------------ the solo Daily: "Saksi Harian"
 * One story a day (the same for everyone), read it, then answer every question without looking back. */
function seedOf(text: string) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rngOf(seed: number) { let a = seed || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function dailyWitness(date: string) {
  const r = rngOf(seedOf('alibi:' + date));
  const story = STORIES[Math.floor(r() * STORIES.length)];
  const questions = shuffle(story.qs, r).map((x) => { const options = shuffle([x.a, ...x.wrong], r); return { q: x.q, options, correct: options.indexOf(x.a) }; });
  return { story, questions };
}
