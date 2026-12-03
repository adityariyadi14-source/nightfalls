import type { GameState, NightPrompt, RoleId, Verdict } from './types';
import { alivePlayers, getNightPrompts, getPlayer, submitNightAction, castVote, castJudgment, postChat, judgmentVoters } from './game';
import type { NightActionKind } from './game';
import { isMafia, ROLES } from './roles';
import { createRng } from './rng';

/**
 * Simple bots: good enough to fill a practice game and to stress-test balance.
 * They only use information their player is allowed to know, plus public claims.
 */

type Rng = ReturnType<typeof createRng>;

/** How well town bots "read" people, like an average human table (1 = pure guessing). */
export const BOT_READ = { value: 2.2 };

/** Weighted pick: Mafia members are a bit more likely to be suspected, like real players pick up on lies. */
function gutPick(state: GameState, pool: string[], rng: Rng) {
  const w = pool.map((id) => (isMafia(getPlayer(state, id)!.role) || getPlayer(state, id)!.role === 'serialkiller' ? BOT_READ.value : 1));
  let x = rng.next() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) if ((x -= w[i]) <= 0) return pool[i];
  return pool[pool.length - 1];
}

const botRng = (state: GameState, botId: string, salt: number) => {
  let h = 0;
  for (const ch of botId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return createRng(state.seed + state.day * 7919 + h + salt + state.votes.length * 13);
};

/** Who this bot knows to be on its side. */
function friendsOf(state: GameState, botId: string): Set<string> {
  const me = getPlayer(state, botId)!;
  const f = new Set<string>([botId]);
  if (isMafia(me.role)) state.players.filter((p) => isMafia(p.role)).forEach((p) => f.add(p.id));
  if (me.role === 'twin') state.players.filter((p) => p.role === 'twin').forEach((p) => f.add(p.id));
  if (me.loverId) f.add(me.loverId);
  return f;
}

/** Players whose findings bots must not "hear" (the human in a practice game keeps their secrets). */
export const BOT_QUIET = { ids: new Set<string>() };

/** Public suspicion: what a Detective bot would have claimed out loud, and who was framed by the paper. */
export function publicClaims(state: GameState): { guilty: Set<string>; cleared: Set<string> } {
  const guilty = new Set<string>();
  const cleared = new Set<string>();
  for (const r of state.nightReports) {
    for (const [det, inv] of Object.entries(r.investigations)) {
      if (!getPlayer(state, det)?.alive || BOT_QUIET.ids.has(det)) continue;
      (inv.result === 'suspicious' ? guilty : cleared).add(inv.targetId);
    }
    if (r.news) (isMafia(r.news.role) ? guilty : cleared).add(r.news.targetId);
  }
  return { guilty, cleared };
}

function pickTarget(state: GameState, botId: string, prompt: NightPrompt, rng: Rng): string | null {
  const me = getPlayer(state, botId)!;
  const friends = friendsOf(state, botId);
  const { guilty } = publicClaims(state);
  let pool = prompt.targets.filter((t) => t !== botId);
  if (!pool.length) pool = prompt.targets;
  if (!pool.length) return null;
  switch (prompt.kind) {
    case 'mafia':
    case 'serialkiller':
    case 'silencer':
    case 'framer':
    case 'grinch': {
      const foes = pool.filter((t) => !friends.has(t));
      // hunt the loudest threats first: players who look like they have night powers
      const threats = foes.filter((t) => ['detective', 'doctor', 'sheriff', 'security', 'tracker', 'oracle'].includes(getPlayer(state, t)!.role) && rng.next() < 0.35);
      return rng.pick(threats.length ? threats : foes.length ? foes : pool);
    }
    case 'doctor':
      return rng.next() < 0.25 && pool.includes(botId) ? botId : rng.pick(pool);
    case 'sheriff': {
      const sus = pool.filter((t) => guilty.has(t));
      if (sus.length) return rng.pick(sus);
      return rng.next() < 0.3 ? rng.pick(pool.filter((t) => !friends.has(t)).concat(pool).slice(0, Math.max(1, pool.length))) : null;
    }
    case 'detective': {
      const checked = new Set(state.nightReports.map((r) => r.investigations[botId]?.targetId).filter(Boolean) as string[]);
      const fresh = pool.filter((t) => !checked.has(t) && !friends.has(t));
      return rng.pick(fresh.length ? fresh : pool);
    }
    default:
      return rng.pick(isMafia(me.role) ? pool.filter((t) => !friends.has(t)).concat(pool) : pool);
  }
}

/** Makes every choice a bot has tonight. */
export function botNight(state: GameState, botId: string) {
  const rng = botRng(state, botId, 1);
  for (const pr of getNightPrompts(state, botId)) {
    if (pr.kind === 'none' || (pr.submitted && !pr.optional)) continue;
    const kind = pr.kind as NightActionKind;
    if (kind === 'hacker' || kind === 'janitor') submitNightAction(state, botId, kind, rng.next() < 0.7 ? rng.pick(pr.options ?? []) : null);
    else if (kind === 'repair') submitNightAction(state, botId, kind, rng.next() < 0.35);
    else if (kind === 'alarm') submitNightAction(state, botId, kind, rng.next() < 0.7);
    else if (kind === 'doublebet') submitNightAction(state, botId, kind, rng.next() < 0.3);
    else if (kind === 'wiretap' || kind === 'premonition' || kind === 'bond') submitNightAction(state, botId, kind, rng.next() < 0.35);
    else if (kind === 'laststand') submitNightAction(state, botId, kind, rng.next() < 0.3);
    else if (kind === 'rise') submitNightAction(state, botId, kind, rng.next() < 0.4 ? rng.pick(pr.targets) : null);
    else if (kind === 'replay') submitNightAction(state, botId, kind, rng.next() < 0.25);
    else if (kind === 'flash' || kind === 'roomsense') submitNightAction(state, botId, kind, rng.next() < 0.3 ? (pr.rooms ? rng.pick(pr.rooms) : rng.pick(pr.targets)) : null);
    else if (kind === 'floodlight') submitNightAction(state, botId, kind, rng.next() < 0.4 ? (pr.rooms ? rng.pick(pr.rooms) : true) : null);
    else if (kind === 'fakeguilt') submitNightAction(state, botId, kind, rng.next() < 0.3);
    else if (kind === 'intimidate' || kind === 'rumor' || kind === 'switchtarget' || kind === 'interrogate' || kind === 'frenzy') submitNightAction(state, botId, kind, rng.next() < (kind === 'interrogate' ? 0.3 : 0.45) ? rng.pick(pr.targets) : null);
    else if (kind === 'lockroom') submitNightAction(state, botId, kind, rng.next() < 0.4 ? rng.pick(pr.rooms ?? []) : null);
    else if (kind === 'surgery') submitNightAction(state, botId, kind, rng.next() < 0.6 ? rng.pick(pr.targets) : null);
    else if (kind === 'contract') submitNightAction(state, botId, kind, rng.next() < 0.4 ? rng.pick(pr.targets) : null);
    else if (kind === 'stakeout') submitNightAction(state, botId, kind, rng.next() < 0.25 ? (pr.rooms ? rng.pick(pr.rooms) : rng.pick(pr.targets)) : null);
    else if (kind === 'survivor') submitNightAction(state, botId, kind, rng.next() < 0.5);
    else if (kind === 'veteran') submitNightAction(state, botId, kind, rng.next() < 0.3);
    else if (kind === 'live' || kind === 'seance' || kind === 'martial' || kind === 'curfew' || kind === 'fakedeath' || kind === 'decoy' || kind === 'smear' || kind === 'stealxmas') submitNightAction(state, botId, kind, rng.next() < (kind === 'decoy' ? 0.4 : kind === 'martial' || kind === 'fakedeath' ? 0.2 : 0.3));
    else if (kind === 'crumbs' || kind === 'lineup' || kind === 'gps' || kind === 'daylight' || kind === 'wire' || kind === 'gag' || kind === 'erase' || kind === 'scapegoat') submitNightAction(state, botId, kind, rng.next() < (kind === 'lineup' ? 0.5 : kind === 'daylight' ? 0.25 : 0.33) ? pickTarget(state, botId, pr, rng) : null);
    else if (kind === 'truearrow' || kind === 'hijack') {
      const pool = kind === 'hijack' ? pr.targets.filter((id) => !isMafia(getPlayer(state, id)?.role ?? 'citizen')) : pr.targets;
      const first = pool.length && rng.next() < 0.33 ? rng.pick(pool) : null;
      const second = first ? rng.pick(pr.targets.filter((id) => id !== first)) : null;
      submitNightAction(state, botId, kind, first && second ? [first, second] : null);
    } else if (kind === 'hide' || kind === 'security' || kind === 'raid') {
      const rooms = pr.rooms ?? [];
      // raiders lean toward rooms other people hid in on earlier nights
      if (kind === 'raid') {
        const seen = alivePlayers(state).filter((p) => !isMafia(p.role) && p.hideRoom).map((p) => p.hideRoom!);
        if ((pr.pick ?? 1) > 1) {
          const picks = [...new Set([...rng.shuffle(seen), ...rng.shuffle(rooms)])].slice(0, pr.pick);
          submitNightAction(state, botId, kind, picks);
        } else submitNightAction(state, botId, kind, seen.length && rng.next() < 0.6 ? rng.pick(seen) : rng.pick(rooms));
      } else submitNightAction(state, botId, kind, rng.pick(rooms));
    } else if (kind === 'cupid') {
      const pair = rng.shuffle(pr.targets).slice(0, 2);
      submitNightAction(state, botId, kind, pair.length === 2 ? pair : null);
    } else if (kind === 'gambler') {
      const t = pickTarget(state, botId, pr, rng);
      const role = rng.pick(pr.roles ?? (['citizen'] as RoleId[]));
      submitNightAction(state, botId, kind, t ? `${t}|${role}` : null);
    } else if (kind === 'scene') {
      submitNightAction(state, botId, kind, `${rng.pick(pr.rooms ?? [''])}|${rng.pick(pr.methods ?? [''])}`);
    } else if (kind === 'bodyguard' && rng.next() < 0.5) {
      submitNightAction(state, botId, kind, null);
    } else {
      submitNightAction(state, botId, kind, pickTarget(state, botId, pr, rng));
    }
  }
}

/** A bot's vote: follow public evidence, protect friends, and sometimes go with the crowd. */
export function botVote(state: GameState, botId: string) {
  const me = getPlayer(state, botId);
  if (!me || (!me.alive && me.risenDay !== state.day)) return;
  const rng = botRng(state, botId, 2);
  const friends = friendsOf(state, botId);
  const alive = alivePlayers(state).map((p) => p.id);
  const cands = (state.revoteCandidates ?? alive).filter((id) => id !== botId);
  if (!cands.length) return castVote(state, botId, null);
  const { guilty, cleared } = publicClaims(state);
  const mine = Object.values(state.nightReports.at(-1)?.investigations ?? {}).length ? state.nightReports.map((r) => r.investigations[botId]).filter(Boolean) : [];
  if (me.role === 'executioner' && me.execTarget && cands.includes(me.execTarget)) return castVote(state, botId, me.execTarget);
  if (isMafia(me.role)) {
    // a Godfather's contract: get that player voted out
    if (state.contract && state.contract.day === state.day && cands.includes(state.contract.target)) return castVote(state, botId, state.contract.target);
    const foes = cands.filter((id) => !friends.has(id));
    // push votes onto whoever accused a teammate, or anyone innocent-looking
    return castVote(state, botId, rng.pick(foes.length ? foes : cands));
  }
  const known = mine.find((m) => m!.result === 'suspicious' && cands.includes(m!.targetId));
  if (known) return castVote(state, botId, known.targetId);
  const accused = cands.filter((id) => guilty.has(id) && !friends.has(id));
  if (accused.length && rng.next() < 0.85) return castVote(state, botId, rng.pick(accused));
  // bandwagon on the current leader
  const tally = new Map<string, number>();
  state.votes.forEach((v) => v.targetId && tally.set(v.targetId, (tally.get(v.targetId) ?? 0) + 1));
  const leader = [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (leader && cands.includes(leader) && !friends.has(leader) && !cleared.has(leader) && rng.next() < 0.45) return castVote(state, botId, leader);
  const pool = cands.filter((id) => !friends.has(id) && !cleared.has(id));
  if (!pool.length || (state.settings.allowSkipVote && rng.next() < 0.1)) return castVote(state, botId, null);
  return castVote(state, botId, gutPick(state, pool, rng));
}

export function botJudge(state: GameState, botId: string) {
  if (!state.trial || !judgmentVoters(state).some((p) => p.id === botId)) return;
  const rng = botRng(state, botId, 3);
  const me = getPlayer(state, botId)!;
  const accused = state.trial.accused;
  const friends = friendsOf(state, botId);
  const { guilty, cleared } = publicClaims(state);
  let v: Verdict;
  if (friends.has(accused)) v = 'innocent';
  else if (isMafia(me.role)) v = 'guilty';
  else if (guilty.has(accused)) v = 'guilty';
  else if (cleared.has(accused)) v = 'innocent';
  else {
    const bad = isMafia(getPlayer(state, accused)!.role);
    const p = bad ? Math.min(0.9, 0.5 + 0.12 * BOT_READ.value) : Math.max(0.3, 0.75 - 0.12 * BOT_READ.value);
    v = rng.next() < p ? 'guilty' : rng.next() < 0.5 ? 'innocent' : 'abstain';
  }
  castJudgment(state, botId, v);
}

const LINES_TOWN = [
  "I'm just a citizen, I swear.",
  '{name} has been very quiet. Suspicious.',
  'I trust {name} for now.',
  'Who did the Mafia go after last night? That tells us something.',
  "{name}, where were you last night?",
  "Let's not vote randomly, please."
];
const LINES_MAFIA = [
  "I'm a citizen. {name} is acting weird though.",
  "I don't trust {name} at all.",
  'We should vote {name}, trust me.',
  "Honestly I have no idea. Maybe {name}?"
];

/** One chat line from a bot during the day (practice mode). */
export function botChat(state: GameState, botId: string, now: number, tr: (tpl: string, p: Record<string, string>) => string = (tpl, p) => tpl.replace(/\{(\w+)\}/g, (_, k) => p[k] ?? '')) {
  const me = getPlayer(state, botId);
  if (!me || !me.alive || me.silenced) return;
  const rng = botRng(state, botId, 4 + Math.floor(now / 1000));
  const others = alivePlayers(state).filter((p) => p.id !== botId && !friendsOf(state, botId).has(p.id));
  if (!others.length) return;
  const name = rng.pick(others).name;
  // Detective bots claim their findings out loud
  const inv = state.nightReports.at(-1)?.investigations[botId];
  if (inv && ROLES[me.role].team === 'town' && rng.next() < 0.7) {
    const t = getPlayer(state, inv.targetId)!;
    return postChat(state, botId, tr(inv.result === 'suspicious' ? "I'm the Detective. {name} is SUSPICIOUS. Vote them!" : 'I checked {name} last night. Innocent.', { name: t.name }), 'public', now);
  }
  postChat(state, botId, tr(rng.pick(isMafia(me.role) ? LINES_MAFIA : LINES_TOWN), { name }), 'public', now);
}
