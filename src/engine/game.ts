import type {
  RecapAct,
  NightActions,
  ChatMessage,
  CrimeScene,
  Death,
  DeathCause,
  MapId,
  GameEventId,
  GameSettings,
  GameState,
  LogEntry,
  NightPrompt,
  NightReport,
  Phase,
  PlayerState,
  RoleId,
  Team,
  VoteResult,
  Verdict,
  WinInfo
} from './types';
import { ROLES, TEAM_LABEL, isMafia, suggestRoles, teamOf } from './roles';
import { DAY_EVENTS, EVENTS, NIGHT_EVENTS } from './events';
import { createRng, randomId } from './rng';
import { CAUSE_METHOD, CLUES, MAPS, MAP_IDS } from './maps';
import { HARD_MODE_MIN_PLAYERS, TRAITS, traitById } from './traits';

export const MIN_PLAYERS = 4;
export const MAX_ONLINE_PLAYERS = 15;
export const MAX_LOCAL_PLAYERS = 36;

export const ANNOUNCE_SECONDS = 12;
export const VOTE_RESULT_SECONDS = 10;

export function defaultSettings(playerCount = 6): GameSettings {
  return {
    roles: suggestRoles(playerCount),
    playMode: 'classic',
    roleSet: 'important',
    moveCards: true,
    discussionSeconds: 120,
    firstMorning: true,
    firstMorningSeconds: 90,
    votingSeconds: 45,
    nightSeconds: 40,
    revealSeconds: 30,
    voteMode: 'plurality',
    tieRule: 'noElimination',
    revealRolesOnDeath: true,
    allowSkipVote: true,
    doctorSelfHeal: true,
    sheriffShots: 1,
    sheriffGuilt: true,
    survivorVests: 2,
    randomEvents: true,
    eventChance: 0.3,
    firstNightKill: true,
    mafiaChat: true,
    theme: 'blood',
    map: 'random',
    hardMode: false,
    secretVotes: false,
    mafiaChooseScene: false,
    realisticMode: false,
    // a second guilty / innocent vote after the nomination: off by default (it makes each day long), a setting
    trial: false,
    defenseSeconds: 30,
    judgmentSeconds: 20,
    lastWords: true,
    promptAllAtNight: true,
    secretBallot: true
  };
}

/** Returns an error message if the role configuration can't be played by `count` players. */
export function validateRoles(settings: GameSettings, count: number): string | null {
  if (count < MIN_PLAYERS) return `At least ${MIN_PLAYERS} players are required.`;
  if (settings.hardMode && count < HARD_MODE_MIN_PLAYERS) return `Hard mode needs at least ${HARD_MODE_MIN_PLAYERS} players.`;
  const roles = settings.roles;
  const total = Object.values(roles).reduce((a, b) => a + (b ?? 0), 0);
  if (total > count) return `Too many special roles (${total}) for ${count} players.`;
  const mafiaCount = (Object.entries(roles) as [RoleId, number][]).filter(([r]) => ROLES[r] && isMafia(r)).reduce((a, [, n]) => a + (n ?? 0), 0);
  if ((roles.twin ?? 0) !== 0 && roles.twin !== 2) return 'Twins come in pairs: add exactly two.';
  if ((roles.security ?? 0) > 0 && !settings.realisticMode) return 'The Security Guard needs Realistic mode.';
  if ((roles.lightkeeper ?? 0) > 0 && !(roles.locksmith ?? 0) && !(roles.hacker ?? 0) && !settings.realisticMode) return 'The Lightkeeper needs a Locksmith, a Hacker or Realistic mode.';
  if (mafiaCount < 1) return 'There must be at least one Mafia-team role.';
  if ((roles.godfather ?? 0) > 1) return 'Only one Godfather is allowed.';
  const nonMafia = count - mafiaCount;
  if (mafiaCount >= nonMafia) return 'Mafia must be outnumbered at the start of the game.';
  return null;
}

/** Expands the role config into a concrete, shuffled list of roles for `count` players. */
export function buildRoleList(settings: GameSettings, count: number, seed: number): RoleId[] {
  const list: RoleId[] = [];
  (Object.keys(settings.roles) as RoleId[]).forEach((r) => {
    for (let i = 0; i < (settings.roles[r] ?? 0); i++) list.push(r);
  });
  while (list.length < count) list.push('citizen');
  return createRng(seed ^ 0x9e3779b9).shuffle(list);
}

export interface LobbyPlayer {
  id: string;
  name: string;
  avatar: number;
  isHost: boolean;
  connected?: boolean;
  photo?: string;
  frame?: string;
}

export function createGame(
  lobby: LobbyPlayer[],
  settings: GameSettings,
  seed: number,
  now: number,
  id = randomId(),
  /** practice mode: a player who asked for a particular role */
  forced?: { playerId: string; role: RoleId }
): GameState {
  const err = validateRoles(settings, lobby.length);
  if (err) throw new Error(err);
  const roles = buildRoleList(settings, lobby.length, seed);
  if (forced) {
    const me = lobby.findIndex((p) => p.id === forced.playerId);
    // the exact role, or (e.g. Mafia turned into a Godfather at small tables) one from the same team
    let at = roles.indexOf(forced.role);
    if (at < 0 && ROLES[forced.role].team === 'mafia') at = roles.findIndex((r) => ROLES[r].team === 'mafia');
    if (me >= 0 && at >= 0) [roles[me], roles[at]] = [roles[at], roles[me]];
  }
  const map: MapId = settings.map && settings.map !== 'random' && MAPS[settings.map] ? settings.map : createRng(seed ^ 0x51ed).pick(MAP_IDS);
  const players: PlayerState[] = lobby.map((p, i) => {
    const role = roles[i];
    const ps: PlayerState = {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isHost: p.isHost,
      connected: p.connected ?? true,
      photo: p.photo,
      frame: p.frame,
      role,
      alive: true,
      silenced: false
    };
    if (role === 'sheriff') ps.shotsLeft = settings.sheriffShots;
    if (role === 'survivor') ps.vestsLeft = settings.survivorVests;
    if (role === 'veteran') ps.alertsLeft = 2;
    return ps;
  });
  // Executioners get a target from the town
  const exRng = createRng(seed ^ 0x3c3c);
  for (const ex of players.filter((p) => p.role === 'executioner')) {
    const pool = players.filter((p) => p.id !== ex.id && ROLES[p.role].team === 'town');
    if (pool.length) ex.execTarget = exRng.pick(pool).id;
    else ex.role = 'jester';
  }
  const traits = createRng(seed ^ 0x7a17).shuffle(TRAITS);
  if (settings.hardMode) players.forEach((p, i) => (p.trait = traits[i % traits.length].id));
  const state: GameState = {
    id,
    seed,
    settings: { ...settings, roles: { ...settings.roles } },
    players,
    phase: 'roleReveal',
    day: 0,
    phaseStartedAt: now,
    phaseEndsAt: now + settings.revealSeconds * 1000,
    actions: emptyActions(),
    votes: [],
    revoteCandidates: null,
    revoteCount: 0,
    nightReports: [],
    voteResults: [],
    log: [],
    chat: [],
    activeEvent: null,
    eventHistory: [],
    doubleVoter: null,
    bread: [],
    map,
    trial: null,
    lastWords: {},
    revealAcks: [],
    winner: null,
    startedAt: now,
    endedAt: null
  };
  addLog(state, now, 'phase', 'The game has begun. Roles have been dealt in secret.');
  return state;
}

function emptyActions() {
  return { mafia: {}, detective: {}, doctor: {}, bodyguard: {}, sheriff: {}, silencer: {}, survivor: {}, cupid: {}, baker: {}, hacker: {}, locksmith: {}, oracle: {}, lightkeeper: {}, shapeshifter: {}, retributionist: {}, gambler: {}, scene: {}, serialkiller: {}, janitor: {}, framer: {}, coroner: {}, tracker: {}, veteran: {}, journalist: {}, hide: {}, raid: {}, security: {}, contract: {}, surgery: {}, stakeout: {}, repair: {}, flash: {}, roomsense: {}, floodlight: {}, lockroom: {}, intimidate: {}, fakeguilt: {}, switchtarget: {}, rumor: {}, interrogate: {}, alarm: {}, replay: {}, doublebet: {}, frenzy: {}, wiretap: {}, premonition: {}, bond: {}, laststand: {}, rise: {}, truearrow: {}, crumbs: {}, lineup: {}, gps: {}, daylight: {}, live: {}, seance: {}, martial: {}, wire: {}, curfew: {}, gag: {}, hijack: {}, fakedeath: {}, erase: {}, scapegoat: {}, decoy: {}, smear: {}, humbug: {}, stealxmas: {} };
}

// ---------------------------------------------------------------------------
// Last words
// ---------------------------------------------------------------------------

export const LAST_WORDS_MAX = 140;

/** A player who died this night/day may leave one last message, once. */
export function canLeaveLastWords(state: GameState, playerId: string) {
  const p = getPlayer(state, playerId);
  if (!p || p.alive || !p.diedOn || !state.settings.lastWords) return false;
  if (playerId in state.lastWords) return false;
  return p.diedOn.day === state.day && state.phase !== 'night' && state.phase !== 'roleReveal';
}

export function submitLastWords(state: GameState, playerId: string, text: string, now: number): string | null {
  if (!canLeaveLastWords(state, playerId)) return 'You cannot leave last words now.';
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, LAST_WORDS_MAX);
  if (!clean) return 'Write something first.';
  state.lastWords[playerId] = clean;
  addLog(state, now, 'death', `Last words of ${getPlayer(state, playerId)!.name}: "${clean}"`);
  return null;
}

export function addLog(state: GameState, now: number, kind: LogEntry['kind'], text: string, onlyFor?: string[]) {
  state.log.push({ id: randomId(8), ts: now, kind, text, onlyFor });
}

/** Chat rules for every channel, shared by the server, the peer host and pass-and-play. */
export function postChat(state: GameState, playerId: string, text: string, channel: ChatMessage['channel'], now: number): string | null {
  const p = getPlayer(state, playerId);
  if (!p) return 'Not in game.';
  const clean = String(text ?? '').trim().slice(0, 280);
  if (!clean) return null;
  const night = state.phase === 'night';
  if (state.phase === 'gameOver') channel = 'public';
  else if (channel === 'public') {
    if (!p.alive && p.risenDay !== state.day) return 'The dead cannot speak to the living.';
    if (p.fakeDead) return 'You are supposed to be dead. Not a word.';
    if (p.silenced) return 'You have been silenced today.';
    if (p.muteUntil && now < p.muteUntil) return 'You are too scared to speak yet.';
    if (!['discussion', 'voting', 'dayAnnounce', 'voteResult', 'defense', 'judgment'].includes(state.phase)) return 'You can only speak during the day.';
    if (state.phase === 'defense' && state.trial && state.trial.accused !== playerId) return 'Only the accused may speak during the defense.';
  } else if (channel === 'mafia') {
    if (!isMafia(p.role)) return 'Not allowed.';
    if (!state.settings.mafiaChat) return 'Mafia chat is disabled.';
    if (!night && state.phase !== 'roleReveal') return 'Mafia can only whisper at night.';
  } else if (channel === 'dead') {
    const medium = p.alive && p.role === 'medium';
    if (p.alive && !medium) return 'Not allowed.';
    if (medium && !night) return 'The Medium can only reach the dead at night.';
  } else if (channel === 'lovers') {
    if (!p.loverId || !p.alive) return 'Not allowed.';
  } else return 'Not allowed.';
  state.chat.push({ id: randomId(8), from: playerId, name: p.name, text: clean, channel, ts: now });
  if (state.chat.length > 400) state.chat = state.chat.slice(-400);
  return null;
}

export function addSystemChat(state: GameState, now: number, text: string, channel: ChatMessage['channel'] = 'public') {
  state.chat.push({ id: randomId(8), from: 'system', name: 'Narrator', text, channel, ts: now });
}

export const getPlayer = (state: GameState, id: string) => state.players.find((p) => p.id === id);
/** The role whose power a player uses at night (a Retributionist may have taken another). */
export const powerOf = (p: PlayerState): RoleId => p.ability ?? p.role;
/** Powers a Retributionist can take from the dead. */
export /** Powers a Gambler can win for a night with double or nothing: simple one-target actions. */
const STEALABLE: RoleId[] = ['detective', 'doctor', 'silencer', 'baker', 'locksmith', 'oracle', 'tracker', 'lightkeeper'];
const ABSORBABLE: RoleId[] = ['detective', 'doctor', 'bodyguard', 'sheriff', 'baker', 'locksmith', 'lightkeeper', 'oracle', 'survivor'];
export const alivePlayers = (state: GameState) => state.players.filter((p) => p.alive);
export const aliveMafia = (state: GameState) => state.players.filter((p) => p.alive && isMafia(p.role));
export const mafiaMembers = (state: GameState) => state.players.filter((p) => isMafia(p.role));

// ---------------------------------------------------------------------------
// Role reveal
// ---------------------------------------------------------------------------

export function ackReveal(state: GameState, playerId: string) {
  if (state.phase !== 'roleReveal') return false;
  if (!getPlayer(state, playerId)) return false;
  if (!state.revealAcks.includes(playerId)) state.revealAcks.push(playerId);
  return true;
}

export const allRevealed = (state: GameState) =>
  state.players.filter((p) => p.connected).every((p) => state.revealAcks.includes(p.id));

// ---------------------------------------------------------------------------
// Night
// ---------------------------------------------------------------------------

function rollEvent(state: GameState, pool: GameEventId[], now: number): GameEventId | null {
  if (!state.settings.randomEvents) return null;
  const rng = createRng(state.seed + state.day * 7919 + (state.phase === 'night' ? 1 : 2) + now % 1000);
  if (rng.next() >= state.settings.eventChance) return null;
  return rng.pick(pool);
}

/**
 * Realistic mode: a lone Mafia in a town of fewer than 8 gets to raid several rooms.
 * The fewer people alive, the more rooms they tend to get. 'all' means they simply pick a person.
 */
export function raidOdds(alive: number): { slots: number | 'all'; chance: number }[] {
  const k = Math.max(0, 7 - alive); // 0 at 7 alive, 3 at 4 alive
  const base: [number | 'all', number][] = [[1, 15], [2, 65], [3, 25], [4, 10], [5, 5], ['all', 1]];
  const w = base.map(([slots, weight], i) => [slots, i === 0 ? weight * Math.max(0.05, 1 - k * 0.3) : weight * Math.pow(1 + k * 0.35, i - 1)] as const);
  const total = w.reduce((a, [, x]) => a + x, 0);
  return w.map(([slots, x]) => ({ slots, chance: x / total }));
}

export const raidBonusActive = (state: GameState) =>
  !!state.settings.realisticMode && aliveMafia(state).length === 1 && alivePlayers(state).length < 10;

/** Town roles whose gear can fail in realistic mode. */
export const INTERFERENCE_ROLES: RoleId[] = ['detective', 'doctor', 'bodyguard', 'sheriff', 'baker', 'locksmith', 'lightkeeper', 'oracle', 'coroner', 'tracker', 'journalist', 'security'];
export const INTERFERENCE = { jam: 0.25, corrupt: 0.25 };
const realisticMode = (state: GameState) => !!state.settings.realisticMode;
export const interferenceOn = (state: GameState) => !!state.settings.realisticMode && state.settings.interference !== false;

/** Hacker effects grow with the size of the town: `lo` at 5 alive, `hi` at 15+. */
export const hackScale = (state: GameState, lo: number, hi: number) => lo + (hi - lo) * Math.max(0, Math.min(1, (alivePlayers(state).length - 5) / 10));

/** Chance tonight that a town power is jammed (before) or corrupted (after). */
function interferenceChance(state: GameState, base: number) {
  let c = interferenceOn(state) ? base : 0;
  if (state.activeHack === 'nerf') c += state.settings.realisticMode ? hackScale(state, 0.15, 0.25) : hackScale(state, 0.15, 0.3);
  return Math.min(0.9, c);
}

export const HACK_SUCCESS = 0.75;

/** Night 1 is chaos: town powers jam half the time. */
export const FIRST_NIGHT_JAM = 0.5;

function rollJams(state: GameState, now: number): string[] {
  const base = state.day === 1 && interferenceOn(state) ? Math.max(INTERFERENCE.jam, FIRST_NIGHT_JAM) : INTERFERENCE.jam;
  const chance = interferenceChance(state, base) * (state.repairedNight === state.day ? 0.5 : 1);
  if (!chance) return [];
  const rng = createRng(state.seed + state.day * 6151 + 3);
  const jammed = alivePlayers(state).filter((p) => INTERFERENCE_ROLES.includes(powerOf(p)) && rng.next() < chance).map((p) => p.id);
  for (const id of jammed) addLog(state, now, 'info', 'ERROR: signal jammed. Your power does not work tonight.', [id]);
  return jammed;
}

/** The lone-Mafia odds after a Hacker BUFF: 15% of the chance moves from 1-2 rooms to the bigger rolls. */
export function buffedRaidOdds(alive: number) {
  const odds = raidOdds(alive);
  const low = odds.filter((o) => o.slots === 1 || o.slots === 2);
  const high = odds.filter((o) => !(o.slots === 1 || o.slots === 2));
  const lowSum = low.reduce((a, o) => a + o.chance, 0);
  const highSum = high.reduce((a, o) => a + o.chance, 0);
  const move = Math.min(0.15, lowSum);
  return odds.map((o) => ({ slots: o.slots, chance: low.includes(o) ? o.chance * (1 - move / lowSum) : o.chance + move * (o.chance / highSum) }));
}

/** Hacker BUFF in a big town (or with several Mafia): a chance to raid 2-4 rooms. */
export const BUFF_BIG_ODDS: { slots: number; chance: number }[] = [
  { slots: 1, chance: 0.4 },
  { slots: 2, chance: 0.35 },
  { slots: 3, chance: 0.18 },
  { slots: 4, chance: 0.07 }
];

/** Realistic mode: the opening nights in which the Mafia may raid every room (by starting town size). */
export const openingNights = (players: number) => (players >= 30 ? 4 : players >= 20 ? 3 : players >= 10 ? 2 : 1);

function rollRaidSlots(state: GameState, now: number) {
  if (state.settings.realisticMode && state.day <= openingNights(state.players.length)) {
    const rooms = (MAPS[state.map] ?? MAPS.village).plan.length;
    addLog(state, now, 'info', 'Opening night: nobody knows where to hide yet. You may raid every room.', mafiaMembers(state).map((m) => m.id));
    return rooms;
  }
  const buff = state.activeHack === 'buff' && !!state.settings.realisticMode;
  if (!raidBonusActive(state) && !buff) return null;
  const rng = createRng(state.seed + state.day * 4421 + 17);
  let x = rng.next();
  const table = raidBonusActive(state) ? (buff ? buffedRaidOdds(alivePlayers(state).length) : raidOdds(alivePlayers(state).length)) : BUFF_BIG_ODDS;
  for (const o of table) {
    if ((x -= o.chance) <= 0) {
      const rooms = (MAPS[state.map] ?? MAPS.village).plan.length;
      const slots = o.slots === 'all' || o.slots >= rooms ? 'all' : o.slots;
      if (slots === 1) return null;
      addLog(state, now, 'info', slots === 'all' ? 'The town is small and scared. Tonight you can find anyone: pick your victim directly.' : `The town is small and scared. Tonight you can raid ${slots} rooms.`, aliveMafia(state).map((m) => m.id));
      return slots;
    }
  }
  return null;
}

export function beginNight(state: GameState, now: number) {
  state.day += 1;
  state.phase = 'night';
  state.phaseStartedAt = now;
  state.phaseEndsAt = now + state.settings.nightSeconds * 1000;
  state.actions = emptyActions();
  state.votes = [];
  state.revoteCandidates = null;
  state.revoteCount = 0;
  state.doubleVoter = null;
  state.bread = [];
  state.trial = null;
  state.players.forEach((p) => (p.silenced = false));
  state.activeEvent = rollEvent(state, NIGHT_EVENTS, now);
  if (state.activeEvent === 'peaceful_night' && state.day === 1) state.activeEvent = null;
  if (state.contract && state.contract.day < state.day) state.contract = null;
  if (state.smear && state.smear.until < state.day) state.smear = null;
  if (state.scapegoat && state.scapegoat.until < state.day) {
    const f = getPlayer(state, state.scapegoat.framer);
    if (f) {
      f.framerPauseUntil = state.day + 2;
      addLog(state, now, 'info', 'Your scapegoat was never voted out. The plan fell apart: no framing for two nights.', [f.id]);
    }
    state.scapegoat = null;
  }
  // a hack from two nights' work kicks in tonight
  state.activeHack = state.hackPending && state.hackPending.night === state.day ? state.hackPending.mode : null;
  if (state.hackPending && state.hackPending.night <= state.day) state.hackPending = null;
  if (state.activeHack) addLog(state, now, 'info', state.activeHack === 'buff' ? 'HACK LIVE: BUFF. The Mafia has the upper hand tonight.' : 'HACK LIVE: NERF. The town’s systems are going haywire tonight.', mafiaMembers(state).map((m) => m.id));
  state.raidSlots = rollRaidSlots(state, now);
  if (state.contractReward === state.day && state.settings.realisticMode) {
    state.raidSlots = 'all';
    addLog(state, now, 'info', 'The contract paid off: tonight you can find anyone. Pick your victim directly.', mafiaMembers(state).map((m) => m.id));
  }
  state.jammed = state.litNight === state.day ? [] : rollJams(state, now);
  state.mapHacked = [];
  if (state.activeHack === 'nerf' && state.settings.realisticMode && state.litNight !== state.day) {
    const rng = createRng(state.seed + state.day * 7333 + 11);
    state.mapHacked = alivePlayers(state).filter((p) => !isMafia(p.role) && rng.next() < 0.75).map((p) => p.id);
  }
  addLog(state, now, 'phase', `Night ${state.day} falls over the town.`);
  dealMoveCards(state, now);
  if (state.activeEvent) {
    state.eventHistory.push({ phase: 'night', day: state.day, event: state.activeEvent });
    addLog(state, now, 'event', `${EVENTS[state.activeEvent].name}: ${EVENTS[state.activeEvent].description}`);
  }
}

/** From night 2, each player with a special move may draw a card for it (about one night in three), up to two in hand. */
export const MOVE_HAND = 2;
export const MOVE_CHANCE = 0.4;
function dealMoveCards(state: GameState, now: number) {
  for (const p of state.players) p.newCard = undefined;
  if (!movesOn(state.settings) || state.day < 2) return;
  const rng = createRng(state.seed + state.day * 50021 + 7);
  for (const p of alivePlayers(state)) {
    const hand = p.moveCards ?? [];
    if (hand.length >= MOVE_HAND) continue;
    const kinds = [...new Set(getNightPrompts(state, p.id, true).filter((x) => x.optional && isMoveKind(x.kind)).map((x) => x.kind as string))].filter((k) => !hand.includes(k));
    if (!kinds.length || rng.next() >= MOVE_CHANCE) continue;
    const card = kinds[Math.floor(rng.next() * kinds.length)];
    p.moveCards = [...hand, card];
    p.newCard = card;
    addLog(state, now, 'info', 'You drew a secret move card. Keep it, or play it on any night.', [p.id]);
  }
}
/** A card is used up when its move was played tonight. */
function spendMoveCards(state: GameState) {
  const acts = state.actions as unknown as Record<string, Record<string, unknown>>;
  for (const p of state.players) {
    if (!p.moveCards?.length) continue;
    p.moveCards = p.moveCards.filter((k) => { const v = acts[k]?.[p.id]; return v === undefined || v === null || v === false; });
  }
}

/** The night prompts a given player currently has (empty when nothing to do). */
/** A special move: an optional extra (not the Serial Killer's frenzy, not a stolen power, which belong to the role). */
export const isMoveKind = (kind: string) => kind !== 'frenzy' && !STEALABLE.includes(kind as RoleId);
const movesOn = (s: GameSettings) => !!s.moveCards && s.playMode !== 'classic';

export function getNightPrompts(state: GameState, playerId: string, ignoreHand = false): NightPrompt[] {
  const me = getPlayer(state, playerId);
  if (!me || state.phase !== 'night') return [];
  if (!me.alive) return [];
  const others = alivePlayers(state).filter((p) => p.id !== me.id && !p.fakeDead).map((p) => p.id);
  const prompts: NightPrompt[] = [];
  const s = state.settings;
  const peaceful = state.activeEvent === 'peaceful_night';
  const realistic = !!s.realisticMode;
  const plan = (MAPS[state.map] ?? MAPS.village).plan;
  if (realistic && state.mapHacked?.includes(me.id)) {
    prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'HACKED: your map is scrambled. You will hide somewhere at random tonight.' });
  } else if (realistic) {
    prompts.push({ kind: 'hide', targets: [], rooms: plan.map((r) => r.room), canSkip: true, submitted: me.id in state.actions.hide, current: state.actions.hide[me.id] ?? null, note: 'Pick a room to hide in tonight. Everyone hides, the Mafia too. If you do not choose, you end up somewhere at random.' });
  }

  if (isMafia(me.role)) {
    if (state.day === 1 && !s.firstNightKill) {
      prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'The Mafia meets tonight but makes no move. Learn your allies.' });
    } else if (peaceful) {
      prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'A peaceful night: the Mafia cannot strike.' });
    } else {
      const targets = alivePlayers(state).filter((p) => !isMafia(p.role)).map((p) => p.id);
      if (s.mafiaChooseScene) {
        const map = MAPS[state.map] ?? MAPS.village;
        const sc = state.actions.scene[me.id];
        prompts.push({ kind: 'scene', targets: [], rooms: map.rooms, methods: map.methods, canSkip: true, submitted: me.id in state.actions.scene, current: sc ? [sc.room, sc.method] : null, note: 'Choose where the victim dies and with what. The deciding vote picks the scene.' });
      }
      if (realistic && state.raidSlots !== 'all' && (state.raidSlots ?? 1) > 1) {
        const cur = state.actions.raid[me.id];
        const opening = state.day <= openingNights(state.players.length);
        prompts.push({ kind: 'raid', pick: state.raidSlots as number, targets: [], rooms: plan.map((r) => r.room), canSkip: true, submitted: me.id in state.actions.raid, current: cur ? cur.split('|') : null, note: opening ? 'Opening night: you may raid every room. If you find several people, you still take only one.' : `Lucky night: you may raid up to ${state.raidSlots} rooms. If you find several people, you still take only one.` });
      } else if (realistic && state.raidSlots !== 'all') {
        prompts.push({ kind: 'raid', targets: [], rooms: plan.map((r) => r.room), canSkip: true, submitted: me.id in state.actions.raid, current: state.actions.raid[me.id] ?? null, note: aliveMafia(state).length >= 3 ? 'Choose a room to raid. If nobody is hiding there, the hunt fails and one of you may die (most likely the one who made the call).' : 'Choose a room to raid. If nobody is hiding there, the hunt fails.' });
      } else prompts.push({
        kind: 'mafia',
        targets,
        ...(realistic ? { note: 'Jackpot: tonight you can find anyone. Pick your victim directly.' } : {}),
        canSkip: true,
        submitted: me.id in state.actions.mafia,
        current: state.actions.mafia[me.id] ?? null,
        note:
          state.activeEvent === 'blood_moon'
            ? 'Blood Moon: each Mafia member may pick a separate target.'
            : me.role === 'godfather'
              ? 'Your choice overrides the others.'
              : 'The Godfather decides if present; otherwise the majority.'
      });
    }
  }
  switch (powerOf(me)) {
    case 'detective':
      if (s.hardMode) {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: state.activeEvent === 'fog' ? 'Thick fog: no clues can be found tonight.' : 'Hard mode: you gather evidence tonight. Three clues arrive at dawn. Exactly one of them points to the Mafia.' });
        break;
      }
      prompts.push({
        kind: 'detective',
        targets: others,
        canSkip: true,
        submitted: me.id in state.actions.detective,
        current: state.actions.detective[me.id] ?? null,
        note: state.activeEvent === 'fog' ? 'Thick fog: your investigation will yield nothing tonight.' : undefined
      });
      prompts.push(
        realistic
          ? { kind: 'stakeout', optional: true, targets: [], rooms: plan.map((r) => r.room), canSkip: true, submitted: me.id in state.actions.stakeout, current: state.actions.stakeout[me.id] ?? null, note: 'Or stake out a room instead: see the true role of everyone hiding there. One time in three you are spotted.' }
          : { kind: 'stakeout', optional: true, targets: others, canSkip: true, submitted: me.id in state.actions.stakeout, current: state.actions.stakeout[me.id] ?? null, note: 'Or stake out a house instead: learn everyone who visits it tonight. One time in three you are spotted.' }
      );
      break;
    case 'doctor': {
      const last = me.lastTarget;
      const targets = alivePlayers(state)
        .filter((p) => (s.doctorSelfHeal || p.id !== me.id) && p.id !== last)
        .map((p) => p.id);
      prompts.push({ kind: 'doctor', targets, canSkip: true, submitted: me.id in state.actions.doctor, current: state.actions.doctor[me.id] ?? null, note: last ? 'You cannot protect the same player twice in a row.' : undefined });
      const fresh = state.players.filter((p) => !p.alive && p.diedOn?.phase === 'night' && p.diedOn.day === state.day - 1).map((p) => p.id);
      if (!me.surgeryUsed && fresh.length) prompts.push({ kind: 'surgery', optional: true, targets: fresh, canSkip: true, submitted: me.id in state.actions.surgery, current: state.actions.surgery[me.id] ?? null, note: 'Once per game: emergency surgery on someone who died last night. Half the time they come back. If it fails, the Mafia learns who you are. You protect nobody tonight if you operate.' });
      break;
    }
    case 'bodyguard':
      if (me.guardTarget) {
        const t = getPlayer(state, me.guardTarget);
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: me.guardUsed ? `Your shield on ${t?.name} has been spent.` : `You are guarding ${t?.name}. Your shield is intact.` });
        if (!me.lastStandUsed && t?.alive && !peaceful) prompts.push({ kind: 'laststand', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.laststand, current: state.actions.laststand[me.id] ?? false, note: `Once per game: a last stand. If anyone attacks ${t?.name} tonight, you throw yourself in front of them: you die in their place, and you take the attacker down with you.` });
      } else {
        prompts.push({ kind: 'bodyguard', targets: others, canSkip: true, submitted: me.id in state.actions.bodyguard, current: state.actions.bodyguard[me.id] ?? null, note: 'Permanent choice. You may wait and decide another night.' });
      }
      break;
    case 'sheriff':
      prompts.push({ kind: 'interrogate', optional: true, targets: others, canSkip: true, submitted: me.id in state.actions.interrogate, current: state.actions.interrogate[me.id] ?? null, note: 'Or interrogate someone instead of shooting: tomorrow everyone sees their heart rate under the lamp. Your badge is shown to all, and three times in ten a nervous innocent spikes too.' });
      if ((me.shotsLeft ?? 0) > 0 && !peaceful) {
        prompts.push({ kind: 'sheriff', targets: others, canSkip: true, submitted: me.id in state.actions.sheriff, current: state.actions.sheriff[me.id] ?? null, note: `${me.shotsLeft} shot${me.shotsLeft === 1 ? '' : 's'} left.${s.sheriffGuilt ? ' Shooting an innocent will cost you your life.' : ''}` });
      } else {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: peaceful ? 'A peaceful night: no shots can be fired.' : 'You have no bullets left.' });
      }
      break;
    case 'silencer': {
      if (me.gagUsed) {
        const g = state.players.find((p) => p.gaggedBy === me.id);
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: g ? `Your gag on ${g.name} holds for as long as you live.` : 'Your gag is spent.' });
        break;
      }
      const last = me.silencerLastNight;
      if (state.day === 1) {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'You can silence from the second night.' });
        break;
      }
      if (last && state.day - last < 3) {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `Recharging: you can silence again on night ${last + 3}.` });
        break;
      }
      prompts.push({ kind: 'silencer', targets: alivePlayers(state).filter((p) => !isMafia(p.role)).map((p) => p.id), canSkip: true, submitted: me.id in state.actions.silencer, current: state.actions.silencer[me.id] ?? null, note: 'After this, your power recharges for three nights.' });
      break;
    }
    case 'survivor':
      if ((me.vestsLeft ?? 0) > 0) {
        prompts.push({ kind: 'survivor', targets: [], canSkip: true, submitted: me.id in state.actions.survivor, current: state.actions.survivor[me.id] ?? false, note: `${me.vestsLeft} vest${me.vestsLeft === 1 ? '' : 's'} left.` });
      } else {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'You have no vests left.' });
      }
      break;
    case 'cupid': {
      const lovers = state.players.filter((p) => p.loverId);
      if (state.day === 1 && lovers.length === 0) {
        prompts.push({ kind: 'cupid', pick: 2, targets: alivePlayers(state).map((p) => p.id), canSkip: true, submitted: me.id in state.actions.cupid, current: state.actions.cupid[me.id] ?? null, note: 'Choose two players to fall in love. You may choose yourself.' });
      } else if (lovers.length >= 2) {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `Your arrow has flown. ${lovers[0].name} and ${lovers[1].name} are bound together.` });
      } else {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'Your arrow can only fly on the first night.' });
      }
      break;
    }
    case 'baker':
      prompts.push({ kind: 'baker', targets: others, canSkip: true, submitted: me.id in state.actions.baker, current: state.actions.baker[me.id] ?? null, note: 'Your bread doubles their vote tomorrow. Everyone will see who got it.' });
      break;
    case 'hacker':
      if (me.hackPauseUntil && state.day < me.hackPauseUntil) {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `Your rig is cooling down after the hijack. You can hack again on night ${me.hackPauseUntil}.` });
      } else if (state.day % 2 === 1) {
        prompts.push({ kind: 'hacker', targets: [], options: ['buff', 'nerf'], canSkip: true, submitted: me.id in state.actions.hacker, current: state.actions.hacker[me.id] ?? null, note: 'Crack the system, then choose BUFF (help the Mafia) or NERF (break the town). It works 3 times out of 4 and kicks in tomorrow night.' });
      } else {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: state.activeHack ? `Your ${state.activeHack.toUpperCase()} hack is running tonight. You can hack again tomorrow night.` : 'Recharging: you can hack again tomorrow night.' });
      }
      break;
    case 'locksmith':
      prompts.push({ kind: 'locksmith', targets: others, canSkip: true, submitted: me.id in state.actions.locksmith, current: state.actions.locksmith[me.id] ?? null, note: 'Their ability does nothing tonight. If they try to use it, you catch them red-handed and learn their role.' });
      if (realistic) prompts.push({ kind: 'lockroom', optional: true, targets: [], rooms: plan.map((r) => r.room).filter((r) => r !== me.lastLockedRoom), canSkip: true, submitted: me.id in state.actions.lockroom, current: state.actions.lockroom[me.id] ?? null, note: 'Lock a room: nobody can raid it, but whoever hides inside cannot use their powers either. One time in four the lock is picked.' });
      break;
    case 'lightkeeper': {
      prompts.push({ kind: 'lightkeeper', targets: alivePlayers(state).map((p) => p.id), canSkip: true, submitted: me.id in state.actions.lightkeeper, current: state.actions.lightkeeper[me.id] ?? null, note: 'They cannot be locked or hacked tonight. You will learn if anyone tried.' });
      const ready = me.floodLast === undefined || state.day - me.floodLast >= 3;
      if (ready) prompts.push({ kind: 'floodlight', optional: true, targets: [], ...(realistic ? { rooms: plan.map((r) => r.room) } : {}), canSkip: true, submitted: me.id in state.actions.floodlight, current: (state.actions.floodlight[me.id] as string | boolean | null) ?? null, note: realistic ? 'Floodlight the whole town: no glitches, locks or hacks tonight and tomorrow. Aim the beam at a room: a raid there is blinded and fails. Two in five times the Mafia spots where you are.' : 'Floodlight the whole town: no glitches, locks or hacks tonight and tomorrow. Two in five times the Mafia spots who you are.' });
      else prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `The lamp is cooling down. Floodlight ready again on night ${me.floodLast! + 3}.` });
      break;
    }
    case 'oracle': {
      if (me.blindUntil && state.day <= me.blindUntil) {
        prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `Your crystal ball is cracked. You see again on night ${me.blindUntil + 1}.` });
        break;
      }
      if (!me.flashUsed) {
        prompts.push({ kind: 'flash', optional: true, targets: others, canSkip: true, submitted: me.id in state.actions.flash, current: state.actions.flash[me.id] ?? null, note: 'Once per game: a flash vision of someone’s exact role tonight. One time in four it lies, and the crystal cracks for two nights.' });
        if (realistic) prompts.push({ kind: 'roomsense', optional: true, targets: [], rooms: plan.map((r) => r.room), canSkip: true, submitted: me.id in state.actions.roomsense, current: state.actions.roomsense[me.id] ?? null, note: 'Or spend your flash on a room: learn how many of the Mafia hide there tonight.' });
      }
      const study = me.oracle && getPlayer(state, me.oracle.target)?.alive ? me.oracle : null;
      prompts.push({ kind: 'oracle', targets: others, canSkip: true, submitted: me.id in state.actions.oracle, current: state.actions.oracle[me.id] ?? null, note: study ? `Studying ${getPlayer(state, study.target)!.name}: vision ${study.stage} of 3. Choose them again to see more, or start over with someone new.` : 'Choose a player to study. Each night on the same player reveals more.' });
      break;
    }
    case 'gambler': {
      const inPlay = Array.from(new Set(state.players.map((p) => p.role)));
      if (!me.doubleBetUsed) prompts.push({ kind: 'doublebet', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.doublebet, current: state.actions.doublebet[me.id] ?? false, note: 'Once per game: double or nothing. If tonight’s guess is right, you steal that player’s power for tomorrow night. If it is wrong, you also lose a lucky charm.' });
      const st = me.stolen && me.stolen.night === state.day ? me.stolen.role : null;
      if (st && STEALABLE.includes(st)) prompts.push({ kind: st as NightPrompt['kind'], optional: true, targets: others, canSkip: true, submitted: me.id in (state.actions as unknown as Record<string, Record<string, unknown>>)[st], current: ((state.actions as unknown as Record<string, Record<string, string | null>>)[st][me.id]) ?? null, note: `Stolen power: tonight you can act as the ${ROLES[st].name}.` });
      prompts.push({ kind: 'gambler', targets: others, roles: inPlay, canSkip: true, submitted: me.id in state.actions.gambler, current: state.actions.gambler[me.id] ? `${state.actions.gambler[me.id]!.target}|${state.actions.gambler[me.id]!.role}` : null, note: `Correct guesses: ${me.gamblerWins ?? 0}. Lucky charms: ${me.charm ?? 0}. A wrong guess costs your vote tomorrow.` });
      break;
    }
    case 'shapeshifter':
      prompts.push({ kind: 'shapeshifter', targets: others, canSkip: true, submitted: me.id in state.actions.shapeshifter, current: state.actions.shapeshifter[me.id] ?? null, note: 'Anyone investigating you tonight sees this player instead.' });
      break;
    case 'retributionist': {
      if (me.absorbed) break;
      const graves = state.players.filter((p) => !p.alive && !p.cleaned).map((p) => p.id);
      if (!me.riseUsed && graves.length) prompts.push({ kind: 'rise', optional: true, targets: graves, canSkip: true, submitted: me.id in state.actions.rise, current: state.actions.rise[me.id] ?? null, note: 'Once per game: raise a dead player for one day. Tomorrow they walk among the living, talk and vote once; at nightfall they return to the grave.' });
      const dead = state.players.filter((p) => !p.alive && ABSORBABLE.includes(powerOf(p))).map((p) => p.id);
      if (!dead.length) prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'No dead player has a power you can take yet.' });
      else prompts.push({ kind: 'retributionist', targets: dead, canSkip: true, submitted: me.id in state.actions.retributionist, current: state.actions.retributionist[me.id] ?? null, note: 'Once per game: take this dead player’s power. You keep it until you die.' });
      break;
    }
    case 'serialkiller':
      if (peaceful) prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'A peaceful night: even you stay home.' });
      else {
        prompts.push({ kind: 'serialkiller', targets: others, canSkip: true, submitted: me.id in state.actions.serialkiller, current: state.actions.serialkiller[me.id] ?? null, note: 'Choose your victim. The Mafia cannot kill you at night.' });
        if (Math.floor((me.skKills ?? 0) / 2) > (me.frenzyUsed ?? 0)) prompts.push({ kind: 'frenzy', optional: true, targets: others, canSkip: true, submitted: me.id in state.actions.frenzy, current: state.actions.frenzy[me.id] ?? null, note: 'Frenzy: every two kills earn you a night with a second victim. Choose them here.' });
      }
      break;
    case 'janitor':
      if (me.janitorLast === undefined || state.day - me.janitorLast >= 3) prompts.push({ kind: 'janitor', targets: [], options: ['clean', 'plant'], canSkip: true, submitted: me.id in state.actions.janitor, current: state.actions.janitor[me.id] ?? null, note: 'CLEAN tonight’s victim (role hidden, scene wiped) or PLANT evidence on an innocent. Then you rest for two nights. One time in four you leave a stain.' });
      else prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `Your kit is drying out. You can work again on night ${me.janitorLast + 3}.` });
      break;
    case 'godfather':
      if (!me.contractUsed && !(state.day === 1 && !s.firstNightKill)) prompts.push({ kind: 'contract', optional: true, targets: alivePlayers(state).filter((p) => !isMafia(p.role)).map((p) => p.id), canSkip: true, submitted: me.id in state.actions.contract, current: state.actions.contract[me.id] ?? null, note: 'Once per game: put a contract on someone. If the town votes them out tomorrow, the Mafia is rewarded the next night. Three times in ten you leave your gold ring at the scene.' });
      break;
    case 'framer':
      if (me.framerPauseUntil && state.day < me.framerPauseUntil) { prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `Your scapegoat plan fell apart. You can frame again on night ${me.framerPauseUntil}.` }); break; }
      prompts.push({ kind: 'framer', targets: alivePlayers(state).filter((p) => !isMafia(p.role)).map((p) => p.id), canSkip: true, submitted: me.id in state.actions.framer, current: state.actions.framer[me.id] ?? null, note: 'If the Detective investigates this player tonight, they look Suspicious.' });
      break;
    case 'humbug': {
      if (me.humbugPauseUntil && state.day < me.humbugPauseUntil) { prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `Your sack is full after stealing Christmas. You can rob again on night ${me.humbugPauseUntil}.` }); break; }
      const robbed = me.humbugRobbed ?? {};
      const targets = alivePlayers(state).filter((p) => !isMafia(p.role) && !p.fakeDead && p.id !== me.humbugLast && !(me.stealXmasUsed && robbed[p.id] !== undefined && state.day - robbed[p.id] < 3)).map((p) => p.id);
      prompts.push({ kind: 'humbug', targets, canSkip: true, submitted: me.id in state.actions.humbug, current: state.actions.humbug[me.id] ?? null, note: me.stealXmasUsed ? 'Steal someone’s presents: their power does nothing tonight. You cannot rob anyone you robbed in the last three nights.' : 'Steal someone’s presents: their power does nothing tonight. You cannot rob the same player two nights in a row.' });
      break;
    }
    case 'coroner': {
      const bodies = state.players.filter((p) => !p.alive || p.fakeDead).map((p) => p.id);
      if (!bodies.length) prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'No bodies to examine yet.' });
      else prompts.push({ kind: 'coroner', targets: bodies, canSkip: true, submitted: me.id in state.actions.coroner, current: state.actions.coroner[me.id] ?? null, note: 'Examine a body: you learn the true role and which side killed them.' });
      break;
    }
    case 'tracker':
      if (me.gpsTarget) { prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: `Your GPS is on ${getPlayer(state, me.gpsTarget)?.name}. Every morning you learn where they went.` }); break; }
      prompts.push({ kind: 'tracker', targets: others, canSkip: true, submitted: me.id in state.actions.tracker, current: state.actions.tracker[me.id] ?? null, note: 'Follow a player. At dawn you learn who they visited.' });
      break;
    case 'veteran':
      if ((me.alertsLeft ?? 0) > 0) prompts.push({ kind: 'veteran', targets: [], canSkip: true, submitted: me.id in state.actions.veteran, current: state.actions.veteran[me.id] ?? false, note: `${me.alertsLeft} alert${me.alertsLeft === 1 ? '' : 's'} left. On alert you shoot every visitor, friend or foe.` });
      else prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'You have no alerts left.' });
      break;
    case 'journalist':
      if (!me.journalistUsed) prompts.push({ kind: 'journalist', targets: others, canSkip: true, submitted: me.id in state.actions.journalist, current: state.actions.journalist[me.id] ?? null, note: 'Once per game: their role is printed in tomorrow’s paper for everyone.' });
      else prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'Your story has already run.' });
      break;
    case 'security':
      if (realistic && (me.repairLast === undefined || state.day - me.repairLast >= 2)) prompts.push({ kind: 'repair', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.repair, current: state.actions.repair[me.id] ?? false, note: 'Or REPAIR the network instead of watching: half the glitches tonight and tomorrow, and a coin flip to block a NERF hack. Your cameras are off while you work.' });
      if (realistic) prompts.push({ kind: 'alarm', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.alarm, current: state.actions.alarm[me.id] ?? false, note: 'Arm the alarm on your camera: if the Mafia comes for someone in that room, the siren rings for the whole town and half the time the raiders flee.' });
      if (realistic && !me.replayUsed) prompts.push({ kind: 'replay', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.replay, current: state.actions.replay[me.id] ?? false, note: 'Once per game: play tonight’s tape for the whole town at dawn. Nobody can doubt it, but everyone will know you are the Security Guard.' });
      if (realistic) prompts.push({ kind: 'security', targets: [], rooms: plan.map((r) => r.room), canSkip: true, submitted: me.id in state.actions.security, current: state.actions.security[me.id] ?? null, note: 'Choose one camera to watch tonight. At dawn you get the footage.' });
      break;
    case 'spy':
      if (!me.wiretapUsed) prompts.push({ kind: 'wiretap', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.wiretap, current: state.actions.wiretap[me.id] ?? false, note: 'Once per game: tune the bug in tight. Seven times in ten you hear one Mafia member clearly enough to know their name.' });
      else prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'You are listening in on the Mafia’s line. Check the bugged chat.' });
      break;
    case 'executioner': {
      const tg = me.execTarget ? getPlayer(state, me.execTarget) : undefined;
      prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: tg ? `Your target is ${tg.name}. Get the town to vote them out.` : 'You have no target.' });
      if (!me.switchUsed && tg) {
        const pool = alivePlayers(state).filter((p) => p.id !== me.id && p.id !== tg.id && ROLES[p.role].team === 'town');
        const xr = createRng(state.seed + state.day * 1777 + me.id.length);
        const opts = xr.shuffle(pool).slice(0, 2).map((p) => p.id);
        if (opts.length) prompts.push({ kind: 'switchtarget', optional: true, targets: opts, canSkip: true, submitted: me.id in state.actions.switchtarget, current: state.actions.switchtarget[me.id] ?? null, note: 'Once per game: swap your target for one of these two.' });
      }
      if (!me.rumorUsed) prompts.push({ kind: 'rumor', optional: true, targets: others, canSkip: true, submitted: me.id in state.actions.rumor, current: state.actions.rumor[me.id] ?? null, note: 'Once per game: start a rumor. Tomorrow morning the whole town hears that this player was seen sneaking out.' });
      break;
    }
    case 'jester':
      if (!me.fakeGuiltUsed) prompts.push({ kind: 'fakeguilt', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.fakeguilt, current: state.actions.fakeguilt[me.id] ?? false, note: 'Once per game: act guilty tonight. If the Detective checks you, you look Suspicious.' });
      break;
    case 'mafia':
      if (!me.intimidateUsed && !(state.day === 1 && !s.firstNightKill)) prompts.push({ kind: 'intimidate', optional: true, targets: alivePlayers(state).filter((p) => !isMafia(p.role)).map((p) => p.id), canSkip: true, submitted: me.id in state.actions.intimidate, current: state.actions.intimidate[me.id] ?? null, note: 'Once per game: slip a threat under someone’s door. Tomorrow their vote does not count, and they are too scared to talk at first.' });
      break;
    case 'twin': {
      const tw = state.players.find((p) => p.role === 'twin' && p.id !== me.id);
      if (tw && tw.alive && !me.bondUsed) prompts.push({ kind: 'bond', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.bond, current: state.actions.bond[me.id] ?? false, note: `Your twin is ${tw.name}. Once per game: if anyone attacks ${tw.name} tonight, you take the blow in their place, and they see who did it.` });
      else prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: tw ? `Your twin is ${tw.name}. You can trust them.` : 'You have no twin.' });
      break;
    }
    case 'medium':
      prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'The dead can hear you tonight. Speak with them in the graveyard chat.' });
      break;
    case 'witness':
      if (!me.premonitionUsed) prompts.push({ kind: 'premonition', optional: true, targets: [], canSkip: true, submitted: me.id in state.actions.premonition, current: state.actions.premonition[me.id] ?? false, note: 'Once per game: trust a bad feeling. If anyone attacks you tonight, you wake up in time, slip away, and see who it was.' });
      else prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'If you are murdered tonight, you will see who did it.' });
      break;
    case 'mayor':
      prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: (state.day % 2 === 1 ? 'Tomorrow is an even day: your vote counts once.' : 'Tomorrow is an odd day: your vote counts twice.') });
      break;
    case 'bomb':
      prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'You are wired to blow. If you are killed, your killer comes with you.' });
      break;
    default:
      break;
  }

  // The second set of secret moves: one use each, tied to the role itself.
  {
    const acts = state.actions as unknown as Record<string, Record<string, unknown>>;
    const move = (kind: NightPrompt['kind'], note: string, more: Partial<NightPrompt> = {}, bool = false) =>
      prompts.push({ kind, optional: true, canSkip: true, targets: [], submitted: me.id in acts[kind], current: (acts[kind][me.id] as NightPrompt['current']) ?? (bool ? false : null), note, ...more });
    const town = alivePlayers(state).filter((p) => !isMafia(p.role) && p.id !== me.id && !p.fakeDead).map((p) => p.id);
    switch (me.role) {
      case 'cupid':
        if (!me.truearrowUsed && others.length >= 2) move('truearrow', 'Once per game: shoot the arrow of truth at two players. At dawn the whole town learns whether they are on the same side. Cost: the Mafia learns you are Cupid.', { pick: 2, targets: others });
        break;
      case 'baker':
        if (!me.crumbsUsed) move('crumbs', 'Once per game: hide crumbs in someone’s bread. At dawn everyone who visited them last night is named in front of the town. Cost: it names every visitor, friends too, and no vote is doubled tomorrow.', { targets: others });
        break;
      case 'coroner': {
        const bodies = state.players.filter((p) => !p.alive && p.killedBy && p.diedOn?.phase === 'night').map((p) => p.id);
        if (!me.lineupUsed && bodies.length) move('lineup', 'Once per game: a line-up from a body. You get three names, and one of them is the killer. Cost: the killer learns you are the Coroner.', { targets: bodies });
        break;
      }
      case 'tracker':
        if (!me.gpsTarget) move('gps', 'Once per game: plant a GPS on someone. Every morning from now on you learn where they went. Cost: you can never follow anyone else, and after two nights they feel watched.', { targets: others });
        break;
      case 'veteran':
        if (!me.daylightUsed) move('daylight', 'Once per game: at sunrise you shoot one player in front of the whole town. No protection can stop it. Cost: everyone learns you are the Veteran, and you lose all your alerts.', { targets: others });
        break;
      case 'journalist':
        if (!me.journalistUsed) move('live', 'Once per game: a live broadcast. The morning paper reports everything that happened last night, without names: who was protected, who the Mafia went after, who was looked into. Cost: it uses up your big story.', {}, true);
        break;
      case 'medium':
        if (!me.seanceUsed) move('seance', 'Once per game: a séance. Tomorrow the dead vote too, as one: their favourite gets two extra votes. Cost: your own vote does not count tomorrow.', {}, true);
        break;
      case 'mayor':
        if (!me.martialUsed) move('martial', 'Once per game: declare martial law. Tomorrow the vote is yours alone: whoever you vote for is executed. Cost: if they turn out to be on the town’s side, you die with them.', {}, true);
        break;
      case 'bomb':
        if (!me.wireUsed) move('wire', 'Once per game: strap your explosives to someone. If the Mafia kills them, one of the Mafia dies in the blast. Cost: you are no longer wired yourself: if you die, nothing happens.', { targets: others });
        break;
      case 'locksmith':
        if (!me.curfewUsed) move('curfew', 'Once per game: a curfew. Every door in town is locked tonight, so nobody can visit anyone. Cost: only your own door stays open, and the Mafia learns you are the Locksmith.', {}, true);
        break;
      case 'silencer':
        if (!me.gagUsed && state.day >= 2) move('gag', 'Once per game: a permanent gag. This player cannot speak until you die. Cost: you can never silence anyone else.', { targets: town });
        break;
      case 'hacker':
        if (!me.hijackUsed && others.length >= 2) move('hijack', 'Once per game: hijack a device. Pick a townsperson first, then where their power goes: their ability lands on the second player instead. Cost: they are told their device was hacked, and you cannot hack for two nights.', { pick: 2, targets: others });
        break;
      case 'shapeshifter':
        if (!me.fakeDeathUsed) move('fakedeath', 'Once per game: fake your death. At dawn you are announced dead with a false role, but you stay alive and keep helping the Mafia pick its victim. Cost: you can no longer talk or vote, and if the Coroner opens your grave, they find it empty.', {}, true);
        break;
      case 'janitor':
        if (!me.eraseUsed) move('erase', 'Once per game: wipe a memory. Everything this player found out tonight is erased. Cost: your clean-up kit is spent for the next two nights.', { targets: others });
        break;
      case 'framer':
        if (!me.smearUsed) move('smear', 'Once per game: mass hysteria. For two nights every Detective check on the town comes back Suspicious, while the Mafia and you come back Innocent. Cost: a 75% chance it only half works: one night, half the town picked at random, and you still look Suspicious.', {}, true);
        break;
      case 'humbug':
        if (!me.stealXmasUsed) move('stealxmas', 'Once per game: steal Christmas. Tonight every power in the town does nothing: no protection, no checks, no shots. Only the Mafia moves. Cost: a green trail. At dawn the town gets three suspects and one of them is you. After that you cannot rob anyone for two nights, and never the same player within three nights.', {}, true);
        break;
      case 'survivor':
        if (!me.decoyUsed && (me.vestsLeft ?? 0) > 0) move('decoy', 'Once per game: a human shield. Every attack on you tonight hits a random player instead. Cost: all your vests are used up.', {}, true);
        break;
      default:
        break;
    }
  }
  if (state.jammed?.includes(me.id)) {
    // jammed: keep hiding (and the Mafia's own moves), drop the role's power for tonight
    const keep = prompts.filter((p) => p.kind === 'hide' || p.kind === 'raid' || p.kind === 'mafia' || p.kind === 'scene');
    prompts.length = 0;
    prompts.push(...keep, { kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'ERROR: signal jammed. Your power does not work tonight.' });
  }
  if (prompts.length === 0) {
    prompts.push({ kind: 'none', targets: [], canSkip: true, submitted: true, current: null, note: 'You have no night action. Rest, and listen carefully tomorrow.' });
  }
  // Classic mode: plain Mafia. Special moves are left out; stolen powers and the Serial Killer's frenzy are part of the role itself.
  if (s.playMode === 'classic') return prompts.filter((p) => !p.optional || p.kind === 'frenzy' || STEALABLE.includes(p.kind as RoleId));
  // with move cards, a special move is only there while its card is in hand
  if (movesOn(s) && !ignoreHand) return prompts.filter((p) => !p.optional || !isMoveKind(p.kind) || (me.moveCards ?? []).includes(p.kind));
  return prompts;
}

export type NightActionKind = Exclude<NightPrompt['kind'], 'none'>;

/** Validates and records a night action. Returns an error string or null. */
export function submitNightAction(
  state: GameState,
  playerId: string,
  kind: NightActionKind,
  target: string | null | boolean | string[]
): string | null {
  if (state.phase !== 'night') return 'It is not night.';
  const me = getPlayer(state, playerId);
  if (!me || !me.alive) return 'You cannot act.';
  const prompt = getNightPrompts(state, playerId).find((p) => p.kind === kind);
  if (!prompt) return 'You do not have that ability.';
  if (kind === 'janitor') {
    if (target === null || target === false) {
      state.actions.janitor[playerId] = null;
      return null;
    }
    if (typeof target !== 'string' || !prompt.options?.includes(target)) return 'Invalid choice.';
    state.actions.janitor[playerId] = target;
    return null;
  }
  if (kind === 'floodlight') {
    if (target === null || target === false) {
      state.actions.floodlight[playerId] = null;
      return null;
    }
    if (prompt.rooms) {
      if (typeof target !== 'string' || !prompt.rooms.includes(target)) return 'Invalid choice.';
      state.actions.floodlight[playerId] = target;
    } else state.actions.floodlight[playerId] = true;
    return null;
  }
  if (kind === 'roomsense' || kind === 'lockroom') {
    if (target === null || target === false) {
      state.actions[kind][playerId] = null;
      return null;
    }
    if (typeof target !== 'string' || !prompt.rooms?.includes(target)) return 'Invalid choice.';
    state.actions[kind][playerId] = target;
    return null;
  }
  if (kind === 'stakeout' && prompt.rooms) {
    if (target === null || target === false) {
      state.actions.stakeout[playerId] = null;
      return null;
    }
    if (typeof target !== 'string' || !prompt.rooms.includes(target)) return 'Invalid choice.';
    state.actions.stakeout[playerId] = target;
    return null;
  }
  if (kind === 'survivor' || kind === 'repair' || kind === 'veteran' || kind === 'fakeguilt' || kind === 'alarm' || kind === 'replay' || kind === 'doublebet' || kind === 'wiretap' || kind === 'premonition' || kind === 'bond' || kind === 'laststand' || kind === 'live' || kind === 'seance' || kind === 'martial' || kind === 'curfew' || kind === 'fakedeath' || kind === 'decoy' || kind === 'smear' || kind === 'stealxmas') {
    state.actions[kind][playerId] = Boolean(target);
    return null;
  }
  if (kind === 'hacker') {
    if (target === null || target === false) {
      state.actions.hacker[playerId] = null;
      return null;
    }
    if (typeof target !== 'string' || !prompt.options?.includes(target)) return 'Invalid choice.';
    state.actions.hacker[playerId] = target;
    return null;
  }
  if (kind === 'raid' && Array.isArray(target)) {
    const rooms = [...new Set(target)];
    if (!rooms.length || rooms.length > (prompt.pick ?? 1) || !rooms.every((r) => prompt.rooms?.includes(r))) return 'Invalid choice.';
    state.actions.raid[playerId] = rooms.join('|');
    return null;
  }
  if (kind === 'hide' || kind === 'raid' || kind === 'security') {
    if (target === null || target === false) {
      state.actions[kind][playerId] = null;
      return null;
    }
    if (typeof target !== 'string' || !prompt.rooms?.includes(target)) return 'Invalid choice.';
    state.actions[kind][playerId] = target;
    return null;
  }
  if (kind === 'gambler') {
    if (target === null || target === false) {
      state.actions.gambler[playerId] = null;
      return null;
    }
    const [tid, rid] = String(target).split('|');
    if (!prompt.targets.includes(tid) || !prompt.roles?.includes(rid as RoleId)) return 'Invalid guess.';
    state.actions.gambler[playerId] = { target: tid, role: rid as RoleId };
    return null;
  }
  if (kind === 'scene') {
    if (target === null || target === false) {
      state.actions.scene[playerId] = null;
      return null;
    }
    const [room, method] = String(target).split('|');
    if (!prompt.rooms?.includes(room) || !prompt.methods?.includes(method)) return 'Invalid choice.';
    state.actions.scene[playerId] = { room, method };
    return null;
  }
  if (kind === 'truearrow' || kind === 'hijack') {
    if (target === null || target === false) {
      state.actions[kind][playerId] = null;
      return null;
    }
    if (!Array.isArray(target) || target.length !== 2 || target[0] === target[1]) return 'Choose exactly two different players.';
    if (!target.every((t) => typeof t === 'string' && prompt.targets.includes(t))) return 'Invalid target.';
    if (kind === 'hijack' && isMafia(getPlayer(state, target[0])?.role ?? 'citizen')) return 'Pick a townsperson to hijack first.';
    state.actions[kind][playerId] = [target[0], target[1]];
    return null;
  }
  if (kind === 'cupid') {
    if (target === null || target === false) {
      state.actions.cupid[playerId] = null;
      return null;
    }
    if (!Array.isArray(target) || target.length !== 2 || target[0] === target[1]) return 'Choose exactly two different players.';
    if (!target.every((t) => typeof t === 'string' && prompt.targets.includes(t))) return 'Invalid target.';
    state.actions.cupid[playerId] = [target[0], target[1]];
    return null;
  }
  if (target === null || target === false) {
    if (!prompt.canSkip) return 'You must choose a target.';
    (state.actions[kind] as unknown as Record<string, string | null>)[playerId] = null;
    return null;
  }
  if (typeof target !== 'string' || !prompt.targets.includes(target)) return 'Invalid target.';
  (state.actions[kind] as unknown as Record<string, string | null>)[playerId] = target;
  return null;
}

export function allNightActionsIn(state: GameState) {
  return alivePlayers(state)
    .filter((p) => p.connected)
    .every((p) => getNightPrompts(state, p.id).every((pr) => pr.submitted || pr.optional));
}

/** Who the Mafia kills tonight, and which member made the call. */
function decideMafiaTargets(state: GameState, rng: ReturnType<typeof createRng>): { target: string; by: string }[] {
  const members = aliveMafia(state);
  const choices = members
    .map((m) => ({ m, t: state.actions.mafia[m.id] }))
    .filter((x) => x.t !== undefined);
  if (state.activeEvent === 'blood_moon') {
    const seen = new Set<string>();
    return choices.filter((c) => c.t && !seen.has(c.t) && seen.add(c.t)).map((c) => ({ target: c.t!, by: c.m.id }));
  }
  const gf = choices.find((c) => c.m.role === 'godfather');
  if (gf) return gf.t ? [{ target: gf.t, by: gf.m.id }] : [];
  const tally = new Map<string | null, number>();
  choices.forEach((c) => tally.set(c.t ?? null, (tally.get(c.t ?? null) ?? 0) + 1));
  if (tally.size === 0) return [];
  const max = Math.max(...tally.values());
  const top = [...tally.entries()].filter(([, n]) => n === max).map(([t]) => t);
  const pick = top.length === 1 ? top[0] : rng.pick(top);
  if (!pick) return [];
  const voters = choices.filter((c) => c.t === pick);
  return [{ target: pick, by: rng.pick(voters).m.id }];
}

/** Realistic mode: which room the Mafia raids, and who made the call. */
function decideRaid(state: GameState, rng: ReturnType<typeof createRng>): { room: string; rooms: string[]; by: string } | null {
  const r = decideRaidChoice(state, rng);
  return r ? { room: r.room.split('|')[0], rooms: r.room.split('|'), by: r.by } : null;
}

function decideRaidChoice(state: GameState, rng: ReturnType<typeof createRng>): { room: string; by: string } | null {
  const choices = aliveMafia(state)
    .map((m) => ({ m, t: state.actions.raid[m.id] }))
    .filter((x) => x.t !== undefined);
  const gf = choices.find((c) => c.m.role === 'godfather');
  if (gf) return gf.t ? { room: gf.t, by: gf.m.id } : null;
  const tally = new Map<string | null, number>();
  choices.forEach((c) => tally.set(c.t ?? null, (tally.get(c.t ?? null) ?? 0) + 1));
  if (!tally.size) return null;
  const max = Math.max(...tally.values());
  const top = [...tally.entries()].filter(([, n]) => n === max).map(([t]) => t);
  const pick = top.length === 1 ? top[0] : rng.pick(top);
  if (!pick) return null;
  return { room: pick, by: rng.pick(choices.filter((c) => c.t === pick)).m.id };
}

/** Night times sort from 23:00 through 05:00. */
const clockOrder = (t: string) => { const h = Number(t.slice(0, 2)); return (h >= 12 ? h - 24 : h) * 60 + Number(t.slice(3, 5) || 0); };

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

const AUTOPSY: Record<DeathCause, string> = {
  mafia: 'The Mafia killed them.',
  laststand: 'They died in a struggle, shielding someone.',
  serial: 'A serial killer did this.',
  sheriff: 'They were shot by the Sheriff.',
  veteran: 'They were shot by a Veteran on alert.',
  guilt: 'They took their own life out of guilt.',
  bomb: 'They died in a bomb blast.',
  heartbreak: 'They died of a broken heart.',
  vote: 'The town voted them out.',
  exposed: 'The Mafia’s own hunt went wrong.',
  curse: 'No wounds at all. The Jester’s curse took them.'
};

/** Builds a crime-scene report for a night death, deterministic per game/night/player. */
export function makeScene(state: GameState, playerId: string, cause: DeathCause): CrimeScene {
  const idx = state.players.findIndex((p) => p.id === playerId);
  const rng = createRng(state.seed + state.day * 7727 + idx * 131 + cause.length);
  const map = MAPS[state.map] ?? MAPS.village;
  const hour = [23, 0, 1, 2, 3, 4][rng.int(6)];
  return {
    room: rng.pick(map.rooms),
    method: CAUSE_METHOD[cause] ?? rng.pick(map.methods),
    time: `${pad2(hour)}:${pad2(rng.int(60))}`,
    clue: rng.pick(CLUES)
  };
}

/**
 * Applies chained deaths: a Bomb takes its killer with it, a lover dies of heartbreak.
 * `deaths` is extended in place; `dead` tracks everyone already dying in this resolution.
 */
function chainDeaths(state: GameState, deaths: Death[], dead: Set<string>, rng: ReturnType<typeof createRng>, voters: string[] = []) {
  for (let i = 0; i < deaths.length; i++) {
    const d = deaths[i];
    const victim = getPlayer(state, d.playerId);
    if (!victim) continue;
    if (victim.wiredBy && d.cause === 'mafia') {
      const pool = alivePlayers(state).filter((p) => isMafia(p.role) && !dead.has(p.id) && !p.fakeDead).map((p) => p.id);
      if (pool.length) {
        const hit = rng.pick(pool);
        dead.add(hit);
        deaths.push({ playerId: hit, cause: 'bomb', by: victim.wiredBy });
      }
    }
    if (victim.role === 'bomb' && !victim.defused && (d.cause === 'mafia' || d.cause === 'sheriff' || d.cause === 'serial' || d.cause === 'vote')) {
      let pool: string[] = [];
      if (d.cause === 'mafia') pool = alivePlayers(state).filter((p) => isMafia(p.role)).map((p) => p.id);
      else if ((d.cause === 'sheriff' || d.cause === 'serial') && d.by) pool = [d.by];
      else if (d.cause === 'vote') pool = voters;
      pool = pool.filter((id) => !dead.has(id) && getPlayer(state, id)?.alive);
      if (pool.length) {
        const hit = rng.pick(pool);
        dead.add(hit);
        deaths.push({ playerId: hit, cause: 'bomb', by: victim.id });
      }
    }
    if (victim.loverId && !dead.has(victim.loverId) && getPlayer(state, victim.loverId)?.alive) {
      dead.add(victim.loverId);
      deaths.push({ playerId: victim.loverId, cause: 'heartbreak', by: victim.id });
    }
  }
}

/** The night's choices as a flat list (who did what to whom), for the recap and the game master. */
export function flattenActions(actions: NightActions): RecapAct[] {
  const out: RecapAct[] = [];
  for (const [kind, byId] of Object.entries(actions as unknown as Record<string, Record<string, unknown>>)) {
    for (const [by, v] of Object.entries(byId ?? {})) {
      if (v === null || v === undefined || v === false || v === '') continue;
      if (Array.isArray(v)) out.push({ by, kind, target: String(v[0] ?? ''), second: v[1] != null ? String(v[1]) : null });
      else if (typeof v === 'object') { const o = v as { target?: string; role?: string; room?: string; method?: string }; out.push({ by, kind, target: o.target ?? o.room ?? null, second: o.role ?? o.method ?? null }); }
      else out.push({ by, kind, target: v === true ? null : String(v) });
    }
  }
  return out;
}

export function resolveNight(state: GameState, now: number): NightReport {
  if (state.phase !== 'night') throw new Error('Not night');
  const recapActs = flattenActions(state.actions);
  spendMoveCards(state);
  const rng = createRng(state.seed + state.day * 104729);
  const s = state.settings;
  const peaceful = state.activeEvent === 'peaceful_night';
  const name = (id: string | null | undefined) => (id ? getPlayer(state, id)?.name ?? '?' : '?');
  const report: NightReport = {
    night: state.day,
    deaths: [],
    saved: false,
    guarded: false,
    silenced: null,
    investigations: {},
    mafiaTarget: null,
    peaceful,
    bread: [],
    lovers: false,
    clues: {},
    clueReveals: {},
    clueInspected: {}
  };

  // 1. Cupid binds the lovers first, so tonight's kills can already break hearts.
  for (const [cupidId, pair] of Object.entries(state.actions.cupid)) {
    if (!pair || state.players.some((p) => p.loverId)) continue;
    const [a, b] = pair.map((id) => getPlayer(state, id));
    if (!a || !b || !a.alive || !b.alive) continue;
    a.loverId = b.id;
    b.loverId = a.id;
    report.lovers = true;
    addLog(state, now, 'info', `Cupid's arrow struck. You are in love with ${b.name}. If one of you dies, so does the other.`, [a.id]);
    addLog(state, now, 'info', `Cupid's arrow struck. You are in love with ${a.name}. If one of you dies, so does the other.`, [b.id]);
    if (cupidId !== a.id && cupidId !== b.id) addLog(state, now, 'info', `Your arrow flew true. ${a.name} and ${b.name} are now lovers.`, [cupidId]);
  }

  // 2. Lights, locks and hacks. A lit player cannot be locked or hacked.
  const lit = new Map<string, string[]>(); // target -> lightkeepers
  for (const [lk, target] of Object.entries(state.actions.lightkeeper)) if (target) lit.set(target, [...(lit.get(target) ?? []), lk]);
  const tampered = new Set<string>();
  const locked = new Set<string>();
  // Lightkeeper floodlight: the whole town is lit tonight (and protected tomorrow night too)
  const flood = Object.entries(state.actions.floodlight).filter(([id, v]) => v && getPlayer(state, id)?.alive);
  for (const [lkId, v] of flood) {
    const lk = getPlayer(state, lkId)!;
    lk.floodLast = state.day;
    state.litNight = state.day + 1;
    if (state.hackPending?.mode === 'nerf' && state.hackPending.night === state.day + 1) {
      state.hackPending = null;
      addLog(state, now, 'info', 'Your NERF hack was burned out by a blinding light.', mafiaMembers(state).map((m) => m.id));
    }
    addLog(state, now, 'info', typeof v === 'string' ? `Your floodlight is on, and the beam is aimed at ${v}.` : 'Your floodlight is on. The town is safe from glitches tonight and tomorrow.', [lkId]);
  }
  const floodlit = flood.length > 0;
  if (floodlit) report.floodlit = true;
  const lockBy = new Map<string, string>();
  for (const [ls, target] of Object.entries(state.actions.locksmith)) {
    if (!target) continue;
    if (lit.has(target) || (floodlit && !isMafia(getPlayer(state, target)?.role ?? 'citizen'))) tampered.add(target);
    else {
      locked.add(target);
      lockBy.set(target, ls);
    }
    addLog(state, now, 'info', `You locked ${name(target)} in for the night.`, [ls]);
  }
  // (the Hacker no longer targets one player: hacks are town-wide, see beginNight)
  const hacked = new Set<string>();
  for (const [target, keepers] of lit) {
    addLog(state, now, 'info', tampered.has(target) ? `Someone tried to tamper with ${name(target)}, but your light kept them safe.` : `Your light watched over ${name(target)}. Nobody tried to tamper with them.`, keepers);
  }
  // locked players' actions do nothing tonight
  for (const id of locked) {
    let had = false;
    for (const key of Object.keys(state.actions) as (keyof typeof state.actions)[]) {
      if (key === 'hide') continue;
      const bucket = state.actions[key] as Record<string, unknown>;
      if (id in bucket && bucket[id] !== null && bucket[id] !== false) had = true;
      delete bucket[id];
    }
    if (had) {
      addLog(state, now, 'info', 'Your door was locked tonight. Your ability did nothing.', [id]);
      const ls = lockBy.get(id);
      const t = getPlayer(state, id);
      if (ls && t) addLog(state, now, 'info', `Caught red-handed: ${t.name} tried to use a power. They are the ${ROLES[t.role].name}.`, [ls]);
    }
  }
  const scrambled = (...ids: string[]) => ids.some((id) => hacked.has(id));

  // The Humbug: stolen presents. A robbed player's power does nothing tonight (hiding still works).
  const robAll = (id: string) => {
    let had = false;
    for (const key of Object.keys(state.actions) as (keyof typeof state.actions)[]) {
      if (key === 'hide' || key === 'raid' || key === 'mafia' || key === 'scene') continue;
      const bucket = state.actions[key] as Record<string, unknown>;
      if (id in bucket && bucket[id] !== null && bucket[id] !== false) had = true;
      delete bucket[id];
    }
    return had;
  };
  const xmasThief = Object.entries(state.actions.stealxmas).find(([id, on]) => on && getPlayer(state, id)?.alive && !getPlayer(state, id)?.stealXmasUsed)?.[0];
  if (xmasThief) {
    const g = getPlayer(state, xmasThief)!;
    g.stealXmasUsed = true;
    g.humbugPauseUntil = state.day + 3;
    delete state.actions.humbug[xmasThief];
    for (const p of alivePlayers(state)) if (!isMafia(p.role)) robAll(p.id);
    report.xmasStolen = true;
    addLog(state, now, 'event', 'Christmas was stolen! Last night every power in town did nothing.');
    // the green trail: three suspects, one of them the Humbug
    const others = rng.shuffle(alivePlayers(state).filter((p) => p.id !== g.id && !p.fakeDead)).slice(0, 2);
    const trail = rng.shuffle([g, ...others]).map((p) => p.name);
    report.greenTrail = trail;
    addLog(state, now, 'event', `A green trail in the snow leads to three houses: ${trail.join(', ')}. One of them stole Christmas.`);
    addLog(state, now, 'info', 'You stole Christmas. But you left a green trail: your name is among the three suspects.', [g.id]);
  } else {
    for (const [gId, target] of Object.entries(state.actions.humbug)) {
      const g = getPlayer(state, gId);
      const t = target ? getPlayer(state, target) : undefined;
      if (!g || !g.alive || !t || !t.alive || isMafia(t.role)) continue;
      g.humbugLast = t.id;
      g.humbugRobbed = { ...(g.humbugRobbed ?? {}), [t.id]: state.day };
      const had = robAll(t.id);
      addLog(state, now, 'info', 'Your presents were stolen last night! Your power did nothing.', [t.id]);
      addLog(state, now, 'info', had ? `You stole ${t.name}'s presents. Their power did nothing tonight.` : `You stole ${t.name}'s presents, but they had not used a power tonight.`, [gId]);
    }
  }
  // a night without a robbery frees the last victim again
  for (const g of state.players) if (g.role === 'humbug' && g.humbugLast && g.humbugRobbed?.[g.humbugLast] !== state.day) g.humbugLast = undefined;

  // The second set of secret moves, part one: what has to happen before anyone acts.
  const acts = state.actions as unknown as Record<string, Record<string, unknown>>;
  const PERSON_KEYS = ['detective', 'doctor', 'bodyguard', 'sheriff', 'silencer', 'baker', 'locksmith', 'oracle', 'lightkeeper', 'serialkiller', 'stakeout', 'interrogate', 'flash', 'frenzy', 'intimidate', 'rumor', 'framer', 'tracker', 'journalist', 'mafia', 'contract', 'crumbs', 'gps', 'daylight', 'wire', 'gag', 'erase', 'scapegoat', 'switchtarget'];
  // Hacker hijack: a townsperson's power lands on someone else tonight.
  for (const [hkId, pair] of Object.entries(state.actions.hijack)) {
    const hk = getPlayer(state, hkId);
    if (!pair || !hk || !hk.alive || hk.hijackUsed) continue;
    const [victimId, toId] = pair;
    const victim = getPlayer(state, victimId);
    const to = getPlayer(state, toId);
    if (!victim || !to || !victim.alive || !to.alive) continue;
    hk.hijackUsed = true;
    hk.hackPauseUntil = state.day + 3;
    let moved = false;
    for (const key of PERSON_KEYS) {
      const v = acts[key]?.[victimId];
      if (typeof v === 'string' && getPlayer(state, v)?.alive && v !== toId) { acts[key][victimId] = toId; moved = true; }
    }
    addLog(state, now, 'info', 'Your device was hacked tonight. Your power went somewhere you did not choose.', [victimId]);
    addLog(state, now, 'info', moved ? `Hijack: ${victim.name}'s power was turned on ${to.name}.` : `Hijack: you got into ${victim.name}'s device, but they used no power on anyone tonight.`, mafiaMembers(state).map((m) => m.id));
  }
  // Locksmith curfew: every door is locked; only the Locksmith's own stays open.
  let curfewBy: string | null = null;
  for (const [lsId, on] of Object.entries(state.actions.curfew)) {
    const ls = getPlayer(state, lsId);
    if (!on || !ls || !ls.alive || ls.curfewUsed) continue;
    ls.curfewUsed = true;
    curfewBy = lsId;
    for (const key of PERSON_KEYS) for (const [from, v] of Object.entries(acts[key] ?? {})) if (typeof v === 'string' && getPlayer(state, v) && v !== lsId && from !== lsId) delete acts[key][from];
    addLog(state, now, 'event', 'Curfew! Every door in town was locked last night. Nobody could visit anyone.');
    addLog(state, now, 'info', `The whole town was locked down tonight. Only one door stayed open: ${ls.name}, the Locksmith.`, mafiaMembers(state).map((m) => m.id));
    addLog(state, now, 'info', 'You locked down the whole town. Only your own door stayed open.', [lsId]);
  }
  // moves that replace the role's usual action tonight
  for (const [id, v] of Object.entries(state.actions.crumbs)) if (v) delete state.actions.baker[id];
  for (const [id, v] of Object.entries(state.actions.lineup)) if (v) delete state.actions.coroner[id];
  for (const [id, v] of Object.entries(state.actions.gps)) if (v) delete state.actions.tracker[id];
  for (const [id, v] of Object.entries(state.actions.live)) if (v) delete state.actions.journalist[id];
  // the Bomb straps its explosives onto someone else (tonight already)
  for (const [bId, target] of Object.entries(state.actions.wire)) {
    const b = getPlayer(state, bId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!b || !t || !b.alive || !t.alive || b.wireUsed) continue;
    b.wireUsed = true;
    b.defused = true;
    t.wiredBy = b.id;
    addLog(state, now, 'info', `You strapped your explosives to ${t.name}. If the Mafia kills them, one of the Mafia goes with them. You are no longer wired yourself.`, [bId]);
    addLog(state, now, 'info', 'Someone strapped explosives to you in the night. If the Mafia kills you, one of them dies in the blast.', [t.id]);
  }

  // CCTV repair: cameras off tonight, glitches halved tonight and tomorrow, maybe block a NERF.
  let repaired = false;
  for (const [secId, on] of Object.entries(state.actions.repair)) {
    const sec = getPlayer(state, secId);
    if (!on || !sec) continue;
    repaired = true;
    sec.repairLast = state.day;
    delete state.actions.security[secId];
    delete state.actions.alarm[secId];
    delete state.actions.replay[secId];
    state.repairedNight = state.day + 1;
    let blocked = false;
    if (state.hackPending?.mode === 'nerf' && state.hackPending.night === state.day + 1 && createRng(state.seed + state.day * 557).next() < 0.5) {
      state.hackPending = null;
      blocked = true;
      addLog(state, now, 'info', 'Your NERF hack was blocked: someone repaired the network.', mafiaMembers(state).map((m) => m.id));
    }
    addLog(state, now, 'info', blocked ? 'You repaired the network and blocked an incoming hack!' : 'You repaired the network. Glitches are halved tonight and tomorrow.', [secId]);
  }
  // Emergency surgery and stakeouts replace the usual protection / investigation.
  for (const [docId, t] of Object.entries(state.actions.surgery)) if (t) delete state.actions.doctor[docId];
  for (const [detId, t] of Object.entries(state.actions.stakeout)) if (t) delete state.actions.detective[detId];
  for (const kind of ['flash', 'roomsense'] as const) for (const [orId, t] of Object.entries(state.actions[kind])) if (t) delete state.actions.oracle[orId];
  for (const [shId, t] of Object.entries(state.actions.interrogate)) if (t) delete state.actions.sheriff[shId];

  // The Hacker's attempt: it works 3 times out of 4 and kicks in tomorrow night.
  for (const [hk, mode] of Object.entries(state.actions.hacker)) {
    if ((mode !== 'buff' && mode !== 'nerf') || !getPlayer(state, hk)?.alive) continue;
    const ok = createRng(state.seed + state.day * 2713 + 7).next() < HACK_SUCCESS;
    if (ok) state.hackPending = { mode, night: state.day + 1 };
    addLog(state, now, 'info', ok ? `Hack successful: ${mode.toUpperCase()} will run tomorrow night.` : 'Hack failed: the firewall held. Try again in two nights.', mafiaMembers(state).map((m) => m.id));
  }

  // The Godfather's contract: placed tonight, judged by tomorrow's vote.
  for (const [gfId, target] of Object.entries(state.actions.contract)) {
    const gf = getPlayer(state, gfId);
    if (!gf || !target || gf.contractUsed) continue;
    gf.contractUsed = true;
    state.contract = { target, day: state.day };
    addLog(state, now, 'info', `Contract placed on ${name(target)}. If the town votes them out tomorrow, you are rewarded the next night.`, mafiaMembers(state).map((m) => m.id));
  }

  // Signal interference: some town actions are used up but come back corrupted.
  const corrupted: string[] = [];
  const corruptChance = interferenceChance(state, INTERFERENCE.corrupt);
  const overwhelmed = state.activeHack === 'buff' && !realisticMode(state) ? hackScale(state, 0.15, 0.3) : 0;
  if (corruptChance || overwhelmed) {
    const crng = createRng(state.seed + state.day * 9001 + 5);
    for (const p of alivePlayers(state)) {
      if (!INTERFERENCE_ROLES.includes(powerOf(p)) || state.jammed?.includes(p.id) || locked.has(p.id) || lit.has(p.id)) continue;
      const key = powerOf(p) as keyof typeof state.actions;
      const extra = key === 'detective' ? state.actions.stakeout : key === 'doctor' ? state.actions.surgery : null;
      const bucket = state.actions[key] as Record<string, unknown> | undefined;
      const acted = (bucket && p.id in bucket && bucket[p.id] !== null && bucket[p.id] !== false) || (extra && extra[p.id]);
      if (!acted) continue;
      // a BUFF in normal mode overwhelms the Detective
      const chance = floodlit ? 0 : (corruptChance + (powerOf(p) === 'detective' ? overwhelmed : 0)) * (repaired ? 0.5 : 1);
      if (crng.next() >= chance) continue;
      corrupted.push(p.id);
      if (key !== 'security' && bucket) delete bucket[p.id];
      if (extra) delete extra[p.id];
      addLog(state, now, 'info', powerOf(p) === 'doctor' || powerOf(p) === 'bodyguard' ? 'ERROR: your protection failed tonight. Something went wrong.' : 'ERROR: data corrupted. Whatever you found tonight is lost.', [p.id]);
    }
    report.corrupted = corrupted;
  }

  // 3. Shapeshifters take another player's identity for investigations.
  const disguise = new Map<string, string>();
  for (const [sh, target] of Object.entries(state.actions.shapeshifter)) if (target) disguise.set(sh, target);
  const identityOf = (p: PlayerState) => getPlayer(state, disguise.get(p.id) ?? p.id) ?? p;

  // 4. Permanent bodyguard choices, doctor protection, vests.
  for (const [bgId, target] of Object.entries(state.actions.bodyguard)) {
    const bg = getPlayer(state, bgId);
    if (bg && target && !bg.guardTarget) {
      bg.guardTarget = target;
      bg.guardUsed = false;
      addLog(state, now, 'info', `You are now guarding ${name(target)}.`, [bgId]);
    }
  }
  const protectedByDoctor = new Set<string>();
  for (const [docId, target] of Object.entries(state.actions.doctor)) {
    const doc = getPlayer(state, docId);
    if (target) {
      protectedByDoctor.add(target);
      if (doc) doc.lastTarget = target;
    } else if (doc) doc.lastTarget = undefined;
  }
  const vested = new Set<string>();
  for (const [survId, used] of Object.entries(state.actions.survivor)) {
    const sv = getPlayer(state, survId);
    if (sv && used && (sv.vestsLeft ?? 0) > 0) {
      sv.vestsLeft = (sv.vestsLeft ?? 0) - 1;
      vested.add(survId);
      addLog(state, now, 'info', `You put on a vest. ${sv.vestsLeft} left.`, [survId]);
    }
  }

  // 5. Realistic mode: everyone is somewhere in the map.
  const realistic = !!s.realisticMode;
  const plan = (MAPS[state.map] ?? MAPS.village).plan;
  if (realistic) {
    for (const p of alivePlayers(state)) p.hideRoom = state.actions.hide[p.id] ?? rng.pick(plan).room;
  }
  const hidingIn = (room: string) => alivePlayers(state).filter((p) => p.hideRoom === room);

  // Locksmith room locks: no raid gets in (unless picked), and nobody inside can use a power.
  const sealedRooms = new Set<string>();
  if (realistic) {
    for (const [lsId, room] of Object.entries(state.actions.lockroom)) {
      const ls = getPlayer(state, lsId);
      if (!room || !ls || locked.has(lsId)) continue;
      ls.lastLockedRoom = room;
      if (createRng(state.seed + state.day * 3331 + 4).next() < 0.25) {
        addLog(state, now, 'info', `You picked the lock on ${room}. The Locksmith hid in ${ls.hideRoom ?? 'the dark'}.`, mafiaMembers(state).map((m) => m.id));
        addLog(state, now, 'info', `Someone picked your lock on ${room}.`, [lsId]);
        continue;
      }
      sealedRooms.add(room);
      for (const p of hidingIn(room)) {
        for (const key of Object.keys(state.actions) as (keyof typeof state.actions)[]) {
          if (key === 'hide' || key === 'lockroom') continue;
          delete (state.actions[key] as Record<string, unknown>)[p.id];
        }
      }
      addLog(state, now, 'info', `You locked ${room}. Nobody gets in tonight.`, [lsId]);
    }
  }
  if (realistic && curfewBy) {
    const open = getPlayer(state, curfewBy)?.hideRoom;
    for (const r of plan.map((x) => x.room)) if (r !== open) sealedRooms.add(r);
  }
  // Lightkeeper beam: a raid on the lit room is blinded.
  const beamRooms = new Set(flood.map(([, v]) => v).filter((v): v is string => typeof v === 'string'));
  const blocked = (room: string) => sealedRooms.has(room) || beamRooms.has(room);

  // Who visits whom tonight (Tracker, Veteran). Rooms are visits too in realistic mode.
  const visits = new Map<string, string[]>(); // visitor -> player ids
  const visit = (from: string, to: string | null | undefined) => {
    if (!to || from === to) return;
    visits.set(from, [...(visits.get(from) ?? []), to]);
  };
  for (const key of ['detective', 'doctor', 'sheriff', 'silencer', 'baker', 'locksmith', 'oracle', 'lightkeeper', 'framer', 'tracker', 'journalist', 'serialkiller'] as const) {
    for (const [from, to] of Object.entries(state.actions[key] as Record<string, string | null>)) visit(from, to);
  }
  for (const [from, to] of Object.entries(state.actions.bodyguard)) visit(from, to);

  // 6. Attacks.
  const attacks: { target: string; cause: 'mafia' | 'sheriff' | 'serial'; by?: string }[] = [];
  const mafiaNight = !peaceful && !(state.day === 1 && !s.firstNightKill);
  let mafiaKills: { target: string; by: string }[] = [];
  let raid: { room: string; rooms: string[]; by: string } | null = null;
  let raidEmpty = false;
  if (mafiaNight && realistic && state.raidSlots !== 'all') {
    raid = decideRaid(state, rng);
    if (raid) {
      const searched = raid.rooms;
      report.raidRoom = raid.room;
      report.raidRooms = searched;
      for (const r of searched.filter(blocked)) addLog(state, now, 'info', sealedRooms.has(r) ? `${r} was locked tight. You could not get in.` : `A blinding light filled ${r}. You could not see anyone.`, mafiaMembers(state).map((m) => m.id));
      let prey = searched.filter((r) => !blocked(r)).flatMap((r) => hidingIn(r)).filter((p) => !isMafia(p.role));
      for (const r of searched) for (const p of hidingIn(r)) visit(raid.by, p.id);
      if (prey.length && searched.length > 1) {
        // several rooms searched: one victim, wherever they were found
        const v = rng.pick(prey);
        raid = { ...raid, room: v.hideRoom ?? raid.room };
        report.raidRoom = raid.room;
        prey = [v];
      }
      if (!prey.length) {
        // nobody here: the raiders follow fresh footprints into a neighbouring room
        const doors = (MAPS[state.map] ?? MAPS.village).doors;
        const next = doors.filter(([a, b]) => a === raid!.room || b === raid!.room).map(([a, b]) => (a === raid!.room ? b : a));
        const occupied = next.filter((r) => !blocked(r) && hidingIn(r).some((p) => !isMafia(p.role)));
        if (occupied.length) {
          const room = rng.pick(occupied);
          addLog(state, now, 'info', `The raid on ${raid.room} found nobody, but footprints led to ${room}.`, mafiaMembers(state).map((m) => m.id));
          raid = { room, rooms: [...raid.rooms, room], by: raid.by };
          report.raidRoom = room;
          report.raidRooms = raid.rooms;
          prey = hidingIn(room).filter((p) => !isMafia(p.role));
        }
      }
      // a crowded hiding place is a trap: three or more people means two get caught
      if (prey.length) mafiaKills = rng.shuffle(prey).slice(0, prey.length >= 3 && raid.rooms.length === 1 ? 2 : 1).map((p) => ({ target: p.id, by: raid!.by }));
      else raidEmpty = true;
    }
  } else if (mafiaNight) {
    // normal mode, or a lone Mafia's jackpot night in realistic mode: pick a person
    mafiaKills = decideMafiaTargets(state, rng);
    if (state.contractReward === state.day && !realistic && mafiaKills.length) {
      const second = alivePlayers(state).filter((p) => !isMafia(p.role) && !mafiaKills.some((k) => k.target === p.id));
      if (second.length) {
        mafiaKills.push({ target: rng.pick(second).id, by: mafiaKills[0].by });
        addLog(state, now, 'info', 'The contract paid off: a second victim tonight.', mafiaMembers(state).map((m) => m.id));
      }
    }
    if (state.activeHack === 'buff' && !realistic && mafiaKills.length && rng.next() < hackScale(state, 0.15, 0.3)) {
      const second = alivePlayers(state).filter((p) => !isMafia(p.role) && !mafiaKills.some((k) => k.target === p.id));
      if (second.length) {
        mafiaKills.push({ target: rng.pick(second).id, by: mafiaKills[0].by });
        addLog(state, now, 'info', 'The hack paid off: the town’s alarms stayed silent and you took a second victim.', mafiaMembers(state).map((m) => m.id));
      }
    }
    mafiaKills.forEach((k) => visit(k.by, k.target));
  }
  // CCTV alarm: a raid into an armed camera's room sets off the siren. Half the time the raiders flee.
  if (realistic && mafiaNight) {
    const armed = new Map<string, string>(); // room -> guard
    for (const [secId, on] of Object.entries(state.actions.alarm)) {
      const room = state.actions.security[secId];
      const sec = getPlayer(state, secId);
      if (on && room && sec?.alive && !scrambled(secId) && !corrupted.includes(secId)) armed.set(room, secId);
    }
    const entered = new Set<string>([...(raid?.rooms ?? []), ...mafiaKills.map((k) => getPlayer(state, k.target)?.hideRoom).filter((r): r is string => !!r)]);
    const alarms: { room: string; stopped: boolean }[] = [];
    for (const room of [...entered].filter((r) => armed.has(r) && !blocked(r))) {
      const inRoom = mafiaKills.filter((k) => getPlayer(state, k.target)?.hideRoom === room);
      const stopped = inRoom.length > 0 && rng.next() < 0.5;
      if (stopped) mafiaKills = mafiaKills.filter((k) => !inRoom.includes(k));
      alarms.push({ room, stopped });
      addLog(state, now, 'event', stopped ? `An alarm rang in ${room} last night. The intruders fled.` : `An alarm rang in ${room} last night.`);
      addLog(state, now, 'info', stopped ? `The alarm in ${room} scared you off. Nobody died there.` : `An alarm went off in ${room}, but you finished the job.`, mafiaMembers(state).map((m) => m.id));
    }
    if (alarms.length) report.alarms = alarms;
  }
  report.mafiaTarget = mafiaKills[0]?.target ?? null;
  mafiaKills.forEach((k) => attacks.push({ target: k.target, cause: 'mafia', by: k.by }));
  if (!peaceful) {
    for (const [shId, target] of Object.entries(state.actions.sheriff)) {
      const sh = getPlayer(state, shId);
      if (sh && sh.alive && target && (sh.shotsLeft ?? 0) > 0) {
        sh.shotsLeft = (sh.shotsLeft ?? 0) - 1;
        attacks.push({ target, cause: 'sheriff', by: shId });
      }
    }
    for (const [skId, target] of Object.entries(state.actions.serialkiller)) if (target) attacks.push({ target, cause: 'serial', by: skId });
    for (const [skId, target] of Object.entries(state.actions.frenzy)) {
      const sk = getPlayer(state, skId);
      if (!sk || !target || target === state.actions.serialkiller[skId] || Math.floor((sk.skKills ?? 0) / 2) <= (sk.frenzyUsed ?? 0)) continue;
      sk.frenzyUsed = (sk.frenzyUsed ?? 0) + 1;
      attacks.push({ target, cause: 'serial', by: skId });
      addLog(state, now, 'info', 'Frenzy: you go out for a second victim tonight.', [skId]);
    }
  }
  // The Jester's curse comes due tonight. Protection only helps four times in ten.
  let curseHit: string | null = null;
  if (state.jesterCurse && state.jesterCurse.night === state.day) {
    const c = getPlayer(state, state.jesterCurse.target);
    state.jesterCurse = null;
    if (c && c.alive) {
      const shielded = Object.values(state.actions.doctor).includes(c.id) || state.players.some((p) => powerOf(p) === 'bodyguard' && p.alive && p.guardTarget === c.id && !p.guardUsed);
      if (!(shielded && createRng(state.seed + state.day * 8081).next() < 0.4)) curseHit = c.id;
      else addLog(state, now, 'info', 'Something cold reached for you in the night, but you were protected.', [c.id]);
    }
  }

  // Curfew: nobody can reach anyone but the Locksmith.
  if (curfewBy) for (let i = attacks.length - 1; i >= 0; i--) if (attacks[i].target !== curfewBy) attacks.splice(i, 1);
  // Survivor's human shield: every attack on them hits a random player instead.
  for (const [svId, on] of Object.entries(state.actions.decoy)) {
    const sv = getPlayer(state, svId);
    if (!on || !sv || !sv.alive || sv.decoyUsed) continue;
    sv.decoyUsed = true;
    sv.vestsLeft = 0;
    const drng = createRng(state.seed + state.day * 6151 + 3);
    let hit = false;
    for (const a of attacks) {
      if (a.target !== svId) continue;
      const pool = alivePlayers(state).filter((p) => p.id !== svId && p.id !== a.by && !p.fakeDead);
      if (!pool.length) continue;
      a.target = drng.pick(pool).id;
      hit = true;
    }
    addLog(state, now, 'info', hit ? 'Someone came for you tonight, but your human shield took the blow. Your vests are gone.' : 'You hid behind the crowd all night. Nobody came for you. Your vests are gone.', [svId]);
  }

  const deaths: Death[] = [];
  const dead = new Set<string>();

  // Veterans on alert shoot everyone who comes to them.
  const alert = new Set<string>();
  for (const [vId, on] of Object.entries(state.actions.veteran)) {
    const v = getPlayer(state, vId);
    if (v && on && (v.alertsLeft ?? 0) > 0) {
      v.alertsLeft = (v.alertsLeft ?? 0) - 1;
      alert.add(vId);
      addLog(state, now, 'info', `You stayed up on alert. ${v.alertsLeft} alert${v.alertsLeft === 1 ? '' : 's'} left.`, [vId]);
    }
  }
  const shotByVet = new Set<string>();
  for (const vId of alert) {
    for (const [from, tos] of visits) {
      if (!tos.includes(vId) || dead.has(from)) continue;
      const vis = getPlayer(state, from);
      if (!vis || !vis.alive) continue;
      dead.add(from);
      shotByVet.add(from);
      deaths.push({ playerId: from, cause: 'veteran', by: vId });
      addLog(state, now, 'info', `You shot ${vis.name} when they came to your door.`, [vId]);
    }
  }

  for (const atk of attacks) {
    const victim = getPlayer(state, atk.target);
    if (!victim || !victim.alive || dead.has(victim.id)) continue;
    if (atk.by && shotByVet.has(atk.by) && alert.has(victim.id)) continue; // never reached the veteran
    if (alert.has(victim.id)) continue; // veterans on alert cannot be killed
    if (atk.cause === 'mafia' && victim.role === 'serialkiller') {
      addLog(state, now, 'info', 'Someone came for you tonight. You fought them off.', [victim.id]);
      continue;
    }
    if (victim.role === 'witness' && state.actions.premonition[victim.id] && !victim.premonitionUsed) {
      victim.premonitionUsed = true;
      const seen = atk.by ? (scrambled(victim.id) ? rng.pick(alivePlayers(state).filter((p) => p.id !== victim.id)).id : atk.by) : null;
      if (seen) victim.sawKiller = seen;
      report.saved = true;
      addLog(state, now, 'info', seen ? `Your bad feeling was right. You slipped away just in time and saw who came for you: ${name(seen)}.` : 'Your bad feeling was right. You slipped away just in time.', [victim.id]);
      continue;
    }
    if (protectedByDoctor.has(victim.id)) {
      report.saved = true;
      report.healed = true;
      addLog(state, now, 'info', `Someone attacked ${victim.name}, but you saved them!`, Object.keys(state.actions.doctor).filter((d) => state.actions.doctor[d] === victim.id));
      continue;
    }
    // the last stand: the bodyguard dies in their place and takes the attacker down too
    const stand = state.players.find((p) => powerOf(p) === 'bodyguard' && p.alive && !dead.has(p.id) && p.guardTarget === victim.id && state.actions.laststand[p.id] && !p.lastStandUsed);
    if (stand) {
      stand.lastStandUsed = true;
      dead.add(stand.id);
      deaths.push({ playerId: stand.id, cause: 'laststand', by: atk.by });
      const foe = atk.by ? getPlayer(state, atk.by) : undefined;
      if (foe && foe.alive && !dead.has(foe.id)) { dead.add(foe.id); deaths.push({ playerId: foe.id, cause: 'laststand', by: stand.id }); }
      report.guarded = true;
      addLog(state, now, 'info', `You threw yourself in front of ${victim.name}${foe ? ` and took ${foe.name} down with you` : ''}.`, [stand.id]);
      addLog(state, now, 'info', 'Your bodyguard gave their life for you tonight.', [victim.id]);
      continue;
    }
    const guard = state.players.find((p) => powerOf(p) === 'bodyguard' && p.alive && p.guardTarget === victim.id && !p.guardUsed);
    if (guard) {
      guard.guardUsed = true;
      report.guarded = true;
      addLog(state, now, 'info', `Your shield blocked an attack on ${victim.name}. It is now spent.`, [guard.id]);
      continue;
    }
    if (vested.has(victim.id)) {
      report.saved = true;
      addLog(state, now, 'info', 'Your vest stopped an attack tonight!', [victim.id]);
      continue;
    }
    if ((victim.charm ?? 0) > 0) {
      victim.charm = (victim.charm ?? 0) - 1;
      report.saved = true;
      addLog(state, now, 'info', 'Your lucky charm saved you tonight!', [victim.id]);
      continue;
    }
    // Twin bond: the other twin takes the blow, and the survivor sees the attacker.
    const twin = victim.role === 'twin' ? state.players.find((p) => p.role === 'twin' && p.id !== victim.id && p.alive && !dead.has(p.id) && state.actions.bond[p.id] && !p.bondUsed) : undefined;
    if (twin) {
      twin.bondUsed = true;
      dead.add(twin.id);
      deaths.push({ playerId: twin.id, cause: atk.cause, by: atk.by });
      addLog(state, now, 'info', `You felt your twin in danger and stepped in front of the blow.`, [twin.id]);
      addLog(state, now, 'info', atk.by ? `Your twin ${twin.name} took the blow meant for you. You saw the attacker: ${name(atk.by)}.` : `Your twin ${twin.name} took the blow meant for you.`, [victim.id]);
      continue;
    }
    dead.add(victim.id);
    deaths.push({ playerId: victim.id, cause: atk.cause, by: atk.by });
    if (victim.role === 'witness' && atk.by) {
      const seen = scrambled(victim.id) ? rng.pick(alivePlayers(state).filter((p) => p.id !== victim.id)).id : atk.by;
      victim.sawKiller = seen;
      addLog(state, now, 'info', `With your last breath you saw your killer: ${name(seen)}.`, [victim.id]);
    }
    if (atk.cause === 'sheriff' && atk.by && s.sheriffGuilt && teamOf(victim.role) === 'town') {
      const sh = getPlayer(state, atk.by);
      if (sh && sh.alive && !dead.has(sh.id)) {
        dead.add(sh.id);
        deaths.push({ playerId: sh.id, cause: 'guilt' });
      }
    }
  }

  // A raid on an empty room: with 3+ Mafia alive, one of them pays for it (most likely the caller).
  if (raid && raidEmpty) {
    const pack = aliveMafia(state).filter((m) => !dead.has(m.id));
    addLog(state, now, 'info', `The raid on ${raid.room} found nobody. The hunt failed.`, mafiaMembers(state).map((m) => m.id));
    if (pack.length >= 3) {
      const weighted = pack.flatMap((m) => (m.id === raid!.by ? [m, m, m] : [m]));
      const unlucky = rng.pick(weighted);
      dead.add(unlucky.id);
      deaths.push({ playerId: unlucky.id, cause: 'exposed' });
    }
  }

  // The Janitor: CLEAN the body or PLANT evidence on an innocent. One time in four a stain is left.
  const cleaner = Object.entries(state.actions.janitor).find(([id, mode]) => (mode === 'clean' || mode === 'plant') && !dead.has(id));
  if (cleaner) {
    const body = deaths.find((d) => d.cause === 'mafia');
    if (body) {
      const j = getPlayer(state, cleaner[0])!;
      const b = getPlayer(state, body.playerId)!;
      j.janitorLast = state.day;
      const jr = createRng(state.seed + state.day * 3089 + 1);
      b.stained = jr.next() < 0.25;
      if (cleaner[1] === 'clean') {
        b.cleaned = true;
        addLog(state, now, 'info', `You cleaned up after the murder of ${b.name}. Nobody will know who they were.`, [j.id]);
      } else {
        const fall = alivePlayers(state).filter((p) => !isMafia(p.role) && p.id !== b.id && !dead.has(p.id));
        if (fall.length) {
          const f = jr.pick(fall);
          b.plantedOn = f.id;
          addLog(state, now, 'info', `You planted evidence pointing at ${f.name}.`, [j.id]);
        }
      }
    }
  }
  // The contract's reward night: three times in ten the Godfather leaves a gold ring.
  if (state.contractReward === state.day) {
    const gf = state.players.find((p) => p.role === 'godfather');
    const body = deaths.find((d) => d.cause === 'mafia');
    if (gf && body && createRng(state.seed + state.day * 1931 + 2).next() < 0.3) getPlayer(state, body.playerId)!.ring = { room: gf.hideRoom };
  }
  // Veteran's shot at sunrise: in front of everyone, no protection.
  const daylight: { vet: string; target: string }[] = [];
  for (const [vId, target] of Object.entries(state.actions.daylight)) {
    const v = getPlayer(state, vId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!v || !t || !v.alive || dead.has(vId) || v.daylightUsed) continue;
    v.daylightUsed = true;
    v.alertsLeft = 0;
    if (!t.alive || dead.has(t.id) || t.fakeDead) continue;
    dead.add(t.id);
    deaths.push({ playerId: t.id, cause: 'veteran', by: vId });
    daylight.push({ vet: vId, target: t.id });
  }
  if (curseHit && !dead.has(curseHit)) {
    dead.add(curseHit);
    deaths.push({ playerId: curseHit, cause: 'curse' });
  }
  chainDeaths(state, deaths, dead, rng);
  for (const d of deaths) if (d.cause === 'serial' && d.by) { const sk = getPlayer(state, d.by); if (sk) sk.skKills = (sk.skKills ?? 0) + 1; }

  // Framer's mass hysteria, started tonight: rigs every Detective check for two nights, or half-works (75%).
  for (const [fId, on] of Object.entries(state.actions.smear)) {
    const f = getPlayer(state, fId);
    if (!on || !f || !f.alive || f.smearUsed) continue;
    f.smearUsed = true;
    if (rng.next() < 0.25) {
      state.smear = { framer: fId, until: state.day + 1, all: true, targets: [] };
      addLog(state, now, 'info', 'Mass hysteria: for two nights every check on the town comes back Suspicious, and the family looks clean.', mafiaMembers(state).map((m) => m.id));
    } else {
      const pool = rng.shuffle(alivePlayers(state).filter((p) => p.id !== fId));
      state.smear = { framer: fId, until: state.day, all: false, targets: pool.slice(0, Math.ceil(pool.length / 2)).map((p) => p.id) };
      addLog(state, now, 'info', 'The hysteria only half caught on: tonight, half the town looks Suspicious, and so do you.', [fId]);
    }
  }
  const smear = state.smear && state.day <= state.smear.until ? state.smear : null;

  // 7. Investigations (can be fooled by disguises and scrambled by hacks).
  for (const [detId, target] of Object.entries(state.actions.detective)) {
    if (!target || state.activeEvent === 'fog') continue;
    const t = getPlayer(state, target);
    if (!t) continue;
    const seen = identityOf(t);
    const framed = Object.values(state.actions.framer).includes(target) || !!state.actions.fakeguilt[target];
    let result: 'suspicious' | 'innocent' = framed || (isMafia(seen.role) && seen.role !== 'godfather') ? 'suspicious' : 'innocent';
    if (smear?.all) result = isMafia(t.role) || t.id === smear.framer ? 'innocent' : 'suspicious';
    else if (smear && (smear.targets.includes(t.id) || t.id === smear.framer)) result = 'suspicious';
    if (scrambled(detId, target)) result = result === 'suspicious' ? 'innocent' : 'suspicious';
    report.investigations[detId] = { targetId: target, result };
    addLog(state, now, 'info', `Investigation: ${t.name} is ${result.toUpperCase()}.`, [detId]);
  }

  if (s.hardMode && state.activeEvent !== 'fog') {
    const living = state.players.filter((p) => p.alive && !dead.has(p.id));
    for (const det of living.filter((p) => powerOf(p) === 'detective' && !locked.has(p.id))) {
      const evil = living.filter((p) => isMafia(p.role));
      const good = living.filter((p) => !isMafia(p.role) && p.id !== det.id);
      if (!evil.length) continue;
      const picks = [rng.pick(evil), ...rng.shuffle(good).slice(0, 2)];
      let cards = rng.shuffle(
        picks.map((p) => {
          const shown = identityOf(p);
          return { word: rng.pick(traitById(shown.trait)?.words ?? ['nothing', 'nothing', 'nothing']), owner: shown.id };
        })
      );
      if (scrambled(det.id)) {
        // a hacked Detective gets one card swapped for a stranger's
        const stranger = rng.pick(good.filter((g) => !picks.includes(g)).concat(picks));
        const i = rng.int(cards.length);
        cards = cards.map((c, k) => (k === i ? { word: rng.pick(traitById(stranger.trait)?.words ?? ['nothing', 'nothing', 'nothing']), owner: stranger.id } : c));
      }
      report.clues[det.id] = cards;
      report.clueReveals[det.id] = 1 + rng.int(2);
      report.clueInspected[det.id] = [];
      addLog(state, now, 'info', `Clues found: ${cards.map((c) => c.word).join(', ')}. One of them points to the Mafia.`, [det.id]);
    }
  }

  // 7. Oracle visions: deeper each night on the same player.
  for (const [orId, target] of Object.entries(state.actions.oracle)) {
    const or = getPlayer(state, orId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!or || !t) continue;
    const stage = or.oracle?.target === t.id ? Math.min(3, or.oracle.stage + 1) : 1;
    or.oracle = { target: t.id, stage };
    const seen = identityOf(t);
    const fake = scrambled(orId, t.id);
    if (stage === 1) {
      const acts = ROLES[seen.role].nightAction !== fake;
      addLog(state, now, 'info', acts ? `Vision: ${t.name} acts at night.` : `Vision: ${t.name} does not act at night.`, [orId]);
    } else if (stage === 2) {
      const real = teamOf(seen.role);
      const team = fake ? rng.pick((['town', 'mafia', 'neutral'] as Team[]).filter((x) => x !== real)) : real;
      addLog(state, now, 'info', `Vision: ${t.name} is on the ${TEAM_LABEL[team]} team.`, [orId]);
    } else {
      const role = fake ? rng.pick((Object.keys(ROLES) as RoleId[]).filter((r) => r !== seen.role)) : seen.role;
      addLog(state, now, 'info', `Vision: ${t.name} is the ${ROLES[role].name}.`, [orId]);
    }
  }

  // 8. Gambler bets.
  for (const [gId, bet] of Object.entries(state.actions.gambler)) {
    const g = getPlayer(state, gId);
    const t = bet ? getPlayer(state, bet.target) : undefined;
    if (!g || !bet || !t) continue;
    const double = !!state.actions.doublebet[gId] && !g.doubleBetUsed;
    if (double) g.doubleBetUsed = true;
    if (t.role === bet.role) {
      g.gamblerWins = (g.gamblerWins ?? 0) + 1;
      g.charm = (g.charm ?? 0) + 1;
      addLog(state, now, 'info', `Your bet paid off: ${t.name} is the ${ROLES[bet.role].name}. You earned a lucky charm.`, [gId]);
      if (double) {
        const power = powerOf(t);
        if (STEALABLE.includes(power)) {
          g.stolen = { role: power, night: state.day + 1 };
          addLog(state, now, 'info', `Double or nothing: you won! Tomorrow night you can also use the ${ROLES[power].name}’s power.`, [gId]);
        } else {
          g.charm = (g.charm ?? 0) + 1;
          addLog(state, now, 'info', 'Double or nothing: you won! That power cannot be stolen, so you take an extra lucky charm.', [gId]);
        }
      }
    } else {
      g.noVoteDay = state.day;
      addLog(state, now, 'info', `Bad bet: ${t.name} is not the ${ROLES[bet.role].name}. You lose your vote today.`, [gId]);
      if (double && (g.charm ?? 0) > 0) {
        g.charm = (g.charm ?? 0) - 1;
        addLog(state, now, 'info', 'Double or nothing: you lost a lucky charm too.', [gId]);
      }
    }
  }

  // 9. Retributionist takes a dead player's power for good.
  for (const [rId, target] of Object.entries(state.actions.retributionist)) {
    const r = getPlayer(state, rId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!r || !t || r.absorbed || !ABSORBABLE.includes(powerOf(t))) continue;
    r.ability = powerOf(t);
    r.absorbed = true;
    if (r.ability === 'sheriff') r.shotsLeft = 1;
    if (r.ability === 'survivor') r.vestsLeft = 1;
    addLog(state, now, 'info', `You took ${t.name}'s power. From tomorrow night you also have the ${ROLES[r.ability].name}’s power.`, [rId]);
  }

  // Coroner autopsies.
  for (const [cId, target] of Object.entries(state.actions.coroner)) {
    const b = target ? getPlayer(state, target) : undefined;
    if (b?.fakeDead) {
      b.fakeDead = false;
      b.fakeRole = undefined;
      addLog(state, now, 'event', `The Coroner opened the grave of ${b.name}... and it was empty! ${b.name} is alive: they are the Shapeshifter.`);
      continue;
    }
    if (!b || b.alive || !b.diedOn) continue;
    if (b.cleaned && !b.stained) {
      addLog(state, now, 'info', `Autopsy: ${b.name}'s body was scrubbed too well. Nothing to learn.`, [cId]);
      continue;
    }
    addLog(state, now, 'info', `Autopsy: ${b.name} was the ${ROLES[b.role].name}. ${AUTOPSY[b.diedOn.cause]}`, [cId]);
    if (b.plantedOn && b.stained) addLog(state, now, 'info', `The evidence pointing at ${name(b.plantedOn)} was planted.`, [cId]);
    if (b.ring) addLog(state, now, 'info', b.ring.room ? `A gold ring was found on the body. Its owner, the Godfather, hid in ${b.ring.room} that night.` : 'A gold ring was found on the body: the Godfather did this personally.', [cId]);
  }

  // Trackers learn where their target went.
  for (const [tId, target] of Object.entries(state.actions.tracker)) {
    const t = target ? getPlayer(state, target) : undefined;
    if (!t) continue;
    if (raid && raid.by === t.id) addLog(state, now, 'info', `${t.name} went to ${raid.rooms.join(', ')} in the dark.`, [tId]);
    else {
      const went = (visits.get(t.id) ?? []).map((id) => name(id));
      addLog(state, now, 'info', went.length ? `${t.name} visited ${went.join(', ')}.` : `${t.name} stayed home all night.`, [tId]);
    }
  }

  // Tracker GPS: planted tonight, read every morning while both live.
  for (const [tId, target] of Object.entries(state.actions.gps)) {
    const tr = getPlayer(state, tId);
    if (!tr || !target || tr.gpsTarget) continue;
    tr.gpsTarget = target;
    tr.gpsSince = state.day;
  }
  for (const tr of state.players.filter((p) => p.gpsTarget && p.alive && !dead.has(p.id))) {
    const t = getPlayer(state, tr.gpsTarget!);
    if (!t || !t.alive) continue;
    if (raid && raid.by === t.id) addLog(state, now, 'info', `GPS: ${t.name} went to ${raid.rooms.join(', ')} in the dark.`, [tr.id]);
    else {
      const went = (visits.get(t.id) ?? []).map((id) => name(id));
      addLog(state, now, 'info', went.length ? `GPS: ${t.name} visited ${went.join(', ')}.` : `GPS: ${t.name} stayed home all night.`, [tr.id]);
    }
    if (state.day - (tr.gpsSince ?? state.day) === 2) addLog(state, now, 'info', 'You have felt watched for a few nights now. Someone is following you.', [t.id]);
  }
  // Baker's crumbs: every visitor of the crumb-holder is named at dawn.
  for (const [bkId, target] of Object.entries(state.actions.crumbs)) {
    const bk = getPlayer(state, bkId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!bk || !t || bk.crumbsUsed) continue;
    bk.crumbsUsed = true;
    const came = [...visits.entries()].filter(([from, tos]) => tos.includes(t.id) && from !== bkId).map(([from]) => name(from));
    addLog(state, now, 'event', came.length ? `Bread crumbs! ${came.join(', ')} visited ${t.name} last night: the crumbs are on their shoes.` : `Bread crumbs: nobody visited ${t.name} last night. The crumbs were untouched.`);
  }
  // Cupid's arrow of truth: same side or not, for everyone to hear.
  for (const [cId, pair] of Object.entries(state.actions.truearrow)) {
    const c = getPlayer(state, cId);
    if (!c || !pair || c.truearrowUsed) continue;
    const [a, b] = pair.map((id) => getPlayer(state, id));
    if (!a || !b) continue;
    c.truearrowUsed = true;
    const same = teamOf(identityOf(a).role) === teamOf(identityOf(b).role);
    addLog(state, now, 'event', same ? `The arrow of truth: ${a.name} and ${b.name} are on the same side.` : `The arrow of truth: ${a.name} and ${b.name} are on different sides.`);
    addLog(state, now, 'info', `The arrow of truth gave Cupid away: ${c.name} is Cupid.`, mafiaMembers(state).map((m) => m.id));
  }
  // Coroner's line-up: three names, one of them the killer.
  for (const [cId, target] of Object.entries(state.actions.lineup)) {
    const c = getPlayer(state, cId);
    const b = target ? getPlayer(state, target) : undefined;
    if (!c || !b || c.lineupUsed || !b.killedBy) continue;
    c.lineupUsed = true;
    const lr = createRng(state.seed + state.day * 7019 + 5);
    const killer = getPlayer(state, b.killedBy);
    if (!killer) continue;
    const innocents = lr.shuffle(state.players.filter((p) => p.id !== killer.id && p.id !== b.id && p.id !== cId && teamOf(p.role) === 'town'));
    const rest = lr.shuffle(state.players.filter((p) => p.id !== killer.id && p.id !== b.id && p.id !== cId && !innocents.slice(0, 1).includes(p)));
    const names = lr.shuffle([killer, ...innocents.slice(0, 1), ...rest.slice(0, 1)]).map((p) => p.name);
    addLog(state, now, 'info', `Line-up from the body of ${b.name}: ${names.join(', ')}. One of them is the killer.`, [cId]);
    addLog(state, now, 'info', `The Coroner put you in a line-up: ${c.name} is the Coroner.`, [killer.id]);
  }
  // Journalist's live broadcast: last night, without names.
  for (const [jId, on] of Object.entries(state.actions.live)) {
    const j = getPlayer(state, jId);
    if (!on || !j || j.journalistUsed) continue;
    j.journalistUsed = true;
    const lines: string[] = [];
    for (const t of new Set(Object.values(state.actions.doctor).filter((x): x is string => !!x))) lines.push(`Live: someone protected ${name(t)}.`);
    if (raid) lines.push(`Live: the Mafia raided ${raid.rooms.join(', ')}.`);
    for (const k of mafiaKills) lines.push(`Live: the Mafia went after ${name(k.target)}.`);
    for (const t of new Set(Object.values(state.actions.sheriff).filter((x): x is string => !!x))) lines.push(`Live: a shot was fired at ${name(t)}.`);
    const looked = new Set([...Object.values(state.actions.detective), ...Object.values(state.actions.oracle), ...Object.values(state.actions.tracker), ...Object.values(state.actions.flash), ...(realistic ? [] : Object.values(state.actions.stakeout))].filter((x): x is string => !!x && !!getPlayer(state, x)));
    for (const t of looked) lines.push(`Live: someone looked into ${name(t)}.`);
    addLog(state, now, 'event', 'Live broadcast from last night:');
    for (const l of lines.length ? lines : ['Live: a quiet night. Nobody went anywhere.']) addLog(state, now, 'event', l);
  }
  // Medium's séance and Mayor's martial law: they shape tomorrow's vote.
  for (const [mId, on] of Object.entries(state.actions.seance)) {
    const m = getPlayer(state, mId);
    if (!on || !m || m.seanceUsed || dead.has(mId)) continue;
    m.seanceUsed = true;
    m.noVoteDay = state.day;
    state.spiritDay = state.day;
    addLog(state, now, 'event', 'The Medium held a séance. Today the dead vote too: their favourite gets two extra votes.');
  }
  for (const [mId, on] of Object.entries(state.actions.martial)) {
    const m = getPlayer(state, mId);
    if (!on || !m || m.martialUsed || dead.has(mId)) continue;
    m.martialUsed = true;
    state.martial = { mayor: mId, day: state.day };
    addLog(state, now, 'event', `${m.name}, the Mayor, declared martial law. Today the Mayor’s vote alone decides who is executed.`);
  }
  // Framer's scapegoat: voted out in the next two days, they are shown as Mafia.
  for (const [fId, target] of Object.entries(state.actions.scapegoat)) {
    const f = getPlayer(state, fId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!f || !t || f.scapegoatUsed || !t.alive) continue;
    f.scapegoatUsed = true;
    state.scapegoat = { target: t.id, framer: fId, until: state.day + 1 };
    addLog(state, now, 'info', `${t.name} is your scapegoat. If the town votes them out in the next two days, everyone will see a Mafia card.`, mafiaMembers(state).map((m) => m.id));
  }

  // Stakeouts: who visited a house, or who really hid in a room. One time in three the Detective is spotted.
  for (const [detId, spot] of Object.entries(state.actions.stakeout)) {
    const det = getPlayer(state, detId);
    if (!det || !spot || dead.has(detId)) continue;
    if (realistic) {
      const inside = alivePlayers(state).concat(deaths.map((d) => getPlayer(state, d.playerId)!)).filter((p) => p.hideRoom === spot && p.id !== detId);
      const seen = [...new Set(inside)].map((p) => `${p.name} (${ROLES[identityOf(p).role].name})`);
      addLog(state, now, 'info', seen.length ? `Stakeout of ${spot}: ${seen.join(', ')}.` : `Stakeout of ${spot}: nobody hid there.`, [detId]);
    } else {
      const t = getPlayer(state, spot);
      const came = [...visits.entries()].filter(([from, tos]) => tos.includes(spot) && from !== detId).map(([from]) => name(from));
      addLog(state, now, 'info', came.length ? `Stakeout of ${t?.name}: ${came.join(', ')} came by tonight.` : `Stakeout of ${t?.name}: nobody came by tonight.`, [detId]);
    }
    if (createRng(state.seed + state.day * 4111 + detId.length).next() < 0.35) {
      addLog(state, now, 'info', realistic ? `Someone was watching from ${det.hideRoom ?? 'the dark'} last night.` : `You spotted someone watching: ${det.name} is the Detective.`, mafiaMembers(state).map((m) => m.id));
      addLog(state, now, 'info', 'You think you were spotted during your stakeout.', [detId]);
    }
  }

  // A floodlight draws attention: two in five times the Mafia spots the Lightkeeper.
  for (const [lkId] of flood) {
    const lk = getPlayer(state, lkId)!;
    if (createRng(state.seed + state.day * 5003 + 6).next() < 0.4) {
      addLog(state, now, 'info', realistic ? `The floodlight came from ${lk.hideRoom ?? 'somewhere'}: the Lightkeeper hid there.` : `The light gave them away: ${lk.name} is the Lightkeeper.`, mafiaMembers(state).map((m) => m.id));
      addLog(state, now, 'info', 'Your light drew attention. The Mafia may have spotted you.', [lkId]);
    }
  }

  // The Oracle's flash: an exact role (or a Mafia head-count for a room). One time in four it lies.
  for (const kind of ['flash', 'roomsense'] as const) {
    for (const [orId, target] of Object.entries(state.actions[kind])) {
      const or = getPlayer(state, orId);
      if (!or || !target || or.flashUsed || dead.has(orId)) continue;
      or.flashUsed = true;
      or.blindUntil = state.day + 2;
      const orng = createRng(state.seed + state.day * 6007 + 8);
      const lie = orng.next() < 0.25;
      if (kind === 'flash') {
        const t = getPlayer(state, target);
        if (!t) continue;
        const real = identityOf(t).role;
        const pool = [...new Set(state.players.map((p) => p.role))].filter((r) => r !== real);
        const role = lie && pool.length ? orng.pick(pool) : real;
        addLog(state, now, 'info', `Flash vision: ${t.name} is the ${ROLES[role].name}.`, [orId]);
      } else {
        const real = alivePlayers(state).concat(deaths.map((d) => getPlayer(state, d.playerId)!)).filter((p) => p.hideRoom === target && isMafia(p.role)).length;
        const n = lie ? (real + 1 + orng.int(2)) % 3 : real;
        addLog(state, now, 'info', n === 1 ? `Flash vision of ${target}: one of the Mafia hid there.` : `Flash vision of ${target}: ${n} of the Mafia hid there.`, [orId]);
      }
      addLog(state, now, 'info', 'Your crystal ball cracked. You will be blind for two nights.', [orId]);
      delete state.actions.oracle[orId];
    }
  }

  // Mafia intimidation: tomorrow the target cannot vote and is scared silent at first.
  for (const [mId, target] of Object.entries(state.actions.intimidate)) {
    const m = getPlayer(state, mId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!m || !t || m.intimidateUsed || dead.has(t.id)) continue;
    m.intimidateUsed = true;
    t.intimidatedDay = state.day;
    t.noVoteDay = state.day;
    addLog(state, now, 'info', 'A threat was slipped under your door. You are too scared to vote today.', [t.id]);
    addLog(state, now, 'info', `${t.name} got your message. Their vote will not count today.`, mafiaMembers(state).map((x) => x.id));
  }
  // Jester's fake guilt is spent once used.
  for (const [jId, on] of Object.entries(state.actions.fakeguilt)) {
    const j = getPlayer(state, jId);
    if (on && j) j.fakeGuiltUsed = true;
  }
  // Executioner: swap targets, start a rumor.
  for (const [eId, target] of Object.entries(state.actions.switchtarget)) {
    const e = getPlayer(state, eId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!e || !t || e.switchUsed || !t.alive) continue;
    e.switchUsed = true;
    e.execTarget = t.id;
    addLog(state, now, 'info', `Your new target is ${t.name}.`, [eId]);
  }
  for (const [eId, target] of Object.entries(state.actions.rumor)) {
    const e = getPlayer(state, eId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!e || !t || e.rumorUsed) continue;
    e.rumorUsed = true;
    addLog(state, now, 'event', `Rumor: someone saw ${t.name} sneaking out last night.`);
  }
  // Sheriff interrogation: everyone sees the heart rate. Three times in ten an innocent panics too.
  for (const [shId, target] of Object.entries(state.actions.interrogate)) {
    const sh = getPlayer(state, shId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!sh || !t || dead.has(shId) || dead.has(t.id)) continue;
    const guilty = isMafia(identityOf(t).role) || t.role === 'serialkiller';
    const spike = guilty || createRng(state.seed + state.day * 2909 + 3).next() < 0.3;
    report.interrogation = { sheriff: shId, target: t.id, spike };
    addLog(state, now, 'event', `${sh.name}, the Sheriff, interrogated ${t.name} under the lamp. ${spike ? 'Their heart was racing.' : 'Their heart stayed calm.'}`);
  }

  // The Journalist's story runs in the morning paper.
  for (const [jId, target] of Object.entries(state.actions.journalist)) {
    const j = getPlayer(state, jId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!j || !t || j.journalistUsed) continue;
    j.journalistUsed = true;
    report.news = { targetId: t.id, role: identityOf(t).role };
  }

  // CCTV footage.
  if (realistic) {
    report.cameras = {};
    for (const [secId, room] of Object.entries(state.actions.security)) {
      if (!room) continue;
      const cam = plan.find((r) => r.room === room);
      if (!cam) continue;
      const crng = createRng(state.seed + state.day * 911 + room.length);
      const t = (h: number) => `${pad2([23, 0, 1, 2, 3, 4][h])}:${pad2(crng.int(60))}`;
      const events: { time: string; text: string }[] = [];
      const seen = hidingIn(room).map((p) => p.id);
      if (scrambled(secId) || corrupted.includes(secId)) {
        report.cameras[secId] = { room, cam: cam.cam, seen: [], events: [{ time: '--:--', text: 'The feed is corrupted. Static all night.' }] };
        continue;
      }
      events.push({ time: '23:00', text: seen.length ? 'Lights out. People settle in to hide.' : 'Lights out. The room is empty.' });
      if (raid && raid.rooms.includes(room) && raid.room !== room) {
        events.push({ time: t(1), text: 'A masked figure enters the room.' });
        events.push({ time: t(1), text: hidingIn(room).length ? 'The figure looks around and moves on.' : 'The figure searches the room, finds nobody and leaves.' });
      }
      if (raid && raid.room === room) {
        events.push({ time: t(2), text: 'A masked figure enters the room.' });
        const hit = deaths.find((d) => d.cause === 'mafia');
        if (hit) events.push({ time: t(3), text: `${name(hit.playerId)} is dragged out of sight.` });
        else if (raidEmpty) events.push({ time: t(3), text: 'The figure searches the room, finds nobody and leaves.' });
        else events.push({ time: t(3), text: 'There is a struggle. Somebody survives it.' });
        const victim = hit ? getPlayer(state, hit.playerId) : undefined;
        const from = victim?.plantedOn && !victim.stained ? getPlayer(state, victim.plantedOn)?.hideRoom : getPlayer(state, raid.by)?.hideRoom;
        events.push({ time: t(4), text: from && from !== room ? `Footprints lead toward ${from}.` : 'The footprints circle back inside this room.' });
      }
      for (const d of deaths.filter((x) => x.cause === 'serial' || x.cause === 'sheriff' || x.cause === 'veteran')) {
        const v = getPlayer(state, d.playerId);
        if (!v || v.hideRoom !== room) continue;
        if (d.cause === 'serial') {
          events.push({ time: t(1), text: 'A figure in a long coat slips in.' });
          events.push({ time: t(2), text: `${v.name} does not get up again.` });
          const from = d.by ? getPlayer(state, d.by)?.hideRoom : undefined;
          if (from && from !== room) events.push({ time: t(2), text: `Footprints lead toward ${from}.` });
        } else events.push({ time: t(1), text: `A gunshot. ${v.name} falls.` });
      }
      const alarm = report.alarms?.find((a) => a.room === room);
      if (alarm) events.push({ time: t(2), text: alarm.stopped ? 'The alarm goes off! The figure panics and runs.' : 'The alarm goes off, but the figure does not stop.' });
      if (events.length === 1) events.push({ time: '05:00', text: 'Quiet all night. Nothing moved.' });
      report.cameras[secId] = { room, cam: cam.cam, seen, events: events.sort((x, y) => clockOrder(x.time) - clockOrder(y.time)) };
    }
  }

  // CCTV replay: once per game the guard shows the tape to everyone (static counts as used).
  for (const [secId, on] of Object.entries(state.actions.replay)) {
    const sec = getPlayer(state, secId);
    if (!on || !sec || !sec.alive || sec.replayUsed) continue;
    sec.replayUsed = true;
    const feed = report.cameras?.[secId];
    if (!feed) continue;
    report.publicFootage = { by: secId, feed };
    addLog(state, now, 'event', `${sec.name}, the Security Guard, played last night’s tape from ${feed.room} for everyone.`);
  }

  // Spy wiretap: once per game, seven times in ten a Mafia name comes through.
  for (const [spyId, on] of Object.entries(state.actions.wiretap)) {
    const spy = getPlayer(state, spyId);
    if (!on || !spy || !spy.alive || spy.wiretapUsed) continue;
    spy.wiretapUsed = true;
    const pack = aliveMafia(state);
    const wr = createRng(state.seed + state.day * 4421 + spyId.length);
    if (!pack.length || scrambled(spyId) || wr.next() >= 0.7) addLog(state, now, 'info', 'Wiretap: static. The line went dead before anyone said a name.', [spyId]);
    else addLog(state, now, 'info', `Wiretap: you heard a voice clearly. ${wr.pick(pack).name} is in the Mafia.`, [spyId]);
  }

  // Silencer's permanent gag.
  for (const [silId, target] of Object.entries(state.actions.gag)) {
    const sil = getPlayer(state, silId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!sil || !t || sil.gagUsed || dead.has(t.id)) continue;
    sil.gagUsed = true;
    t.gaggedBy = silId;
    delete state.actions.silencer[silId];
    addLog(state, now, 'info', 'Someone gagged you for good. You will not speak again while they live.', [t.id]);
  }
  for (const p of state.players.filter((x) => x.gaggedBy && x.alive && !dead.has(x.id))) {
    const sil = getPlayer(state, p.gaggedBy!);
    if (sil && sil.alive && !dead.has(sil.id)) {
      p.silenced = true;
      addLog(state, now, 'info', `${p.name} is gagged and cannot speak.`);
    } else {
      p.gaggedBy = undefined;
      addLog(state, now, 'info', 'Your gag fell off: whoever silenced you is gone.', [p.id]);
    }
  }
  // 10. Silencing (with cooldown).
  for (const [silId, target] of Object.entries(state.actions.silencer)) {
    if (target && !dead.has(target)) {
      const t = getPlayer(state, target);
      if (t) {
        t.silenced = true;
        report.silenced = target;
        const sil = getPlayer(state, silId);
        if (sil) sil.silencerLastNight = state.day;
      }
    }
  }

  // 11. Apply deaths and build crime scenes (the Mafia may have picked the scene).
  const deciderScene = (() => {
    const by = mafiaKills[0]?.by;
    const own = by ? state.actions.scene[by] : null;
    return own ?? Object.values(state.actions.scene).find(Boolean) ?? null;
  })();
  // Shapeshifter's faked death: announced like a murder, but they live on in secret.
  for (const [shId, on] of Object.entries(state.actions.fakedeath)) {
    const sh = getPlayer(state, shId);
    if (!on || !sh || !sh.alive || dead.has(shId) || sh.fakeDeathUsed) continue;
    sh.fakeDeathUsed = true;
    sh.fakeDead = true;
    const townRoles = [...new Set(state.players.filter((p) => teamOf(p.role) === 'town').map((p) => p.role))];
    sh.fakeRole = townRoles.length ? createRng(state.seed + state.day * 3307).pick(townRoles) : 'citizen';
    deaths.push({ playerId: shId, cause: 'mafia' });
    addLog(state, now, 'info', `${sh.name} faked their death. The town thinks they are gone, but they still hunt with you.`, mafiaMembers(state).map((m) => m.id));
  }
  for (const d of deaths) {
    const p = getPlayer(state, d.playerId)!;
    if (d.by) p.killedBy = d.by;
    if (p.fakeDead && d.playerId === p.id && p.alive) { d.scene = makeScene(state, d.playerId, d.cause); continue; }
    p.alive = false;
    p.diedOn = { phase: 'night', day: state.day, cause: d.cause };
    d.scene = makeScene(state, d.playerId, d.cause);
    if (d.cause === 'mafia' && deciderScene) d.scene = { ...d.scene, room: deciderScene.room, method: deciderScene.method };
    if (realistic) {
      const room = (d.cause === 'mafia' || d.cause === 'exposed') && raid ? raid.room : p.hideRoom;
      if (room) d.scene = { ...d.scene, room };
    }
    if (d.cause === 'exposed') d.scene = { ...d.scene, method: 'Killed in the confusion of a failed hunt.' };
    if (d.cause === 'veteran') d.scene = { ...d.scene, method: 'Shot at close range by someone who was waiting.' };
    if (p.cleaned) d.scene = { ...d.scene, method: 'Unknown. The body was scrubbed clean.', clue: 'nothing at all. A clean job.' };
    if (p.plantedOn) d.scene = { ...d.scene, clue: `a glove embroidered with ${name(p.plantedOn)}'s initials` };
    if (p.ring) d.scene = { ...d.scene, clue: 'a heavy gold signet ring' };
    if (p.cleaned && p.stained) d.scene = { ...d.scene, clue: 'a smear of blood the cleaner missed' };
  }
  // Executioners whose target died at night become Jesters.
  for (const ex of state.players.filter((p) => p.role === 'executioner' && p.alive && p.execTarget && dead.has(p.execTarget))) {
    ex.role = 'jester';
    addLog(state, now, 'info', 'Your target died before the town could vote them out. You are now a Jester: get yourself voted out.', [ex.id]);
  }
  report.deaths = deaths;

  // Emergency surgery on someone who died last night.
  for (const [docId, target] of Object.entries(state.actions.surgery)) {
    const doc = getPlayer(state, docId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!doc || !t || doc.surgeryUsed || t.alive || !doc.alive) continue;
    doc.surgeryUsed = true;
    if (createRng(state.seed + state.day * 2203 + 9).next() < 0.5) {
      t.alive = true;
      t.diedOn = undefined;
      t.cleaned = false;
      (report.revived ??= []).push(t.id);
      addLog(state, now, 'info', `The surgery worked. ${t.name} is breathing again.`, [docId]);
    } else {
      addLog(state, now, 'info', `The surgery on ${t.name} failed. You were seen leaving the morgue.`, [docId]);
      addLog(state, now, 'info', `Someone tried to bring ${t.name} back and failed: the Doctor is ${doc.name}.`, mafiaMembers(state).map((m) => m.id));
    }
  }

  for (const [, target] of Object.entries(state.actions.baker)) {
    const t = target ? getPlayer(state, target) : undefined;
    if (t && t.alive && !report.bread.includes(t.id)) report.bread.push(t.id);
  }
  state.bread = report.bread;
  state.nightReports.push(report);
  state.recap = [...(state.recap ?? []), { night: report.night, acts: recapActs, deaths: report.deaths, healed: report.healed, saved: report.saved, guarded: report.guarded }];

  // Announce
  state.phase = 'dayAnnounce';
  state.phaseStartedAt = now;
  // extra time for each death's dawn cinematic (about 7 seconds each)
  state.phaseEndsAt = now + (ANNOUNCE_SECONDS + 7 * Math.min(3, deaths.length)) * 1000;
  state.activeEvent = null;
  addLog(state, now, 'phase', `Day ${state.day} dawns.`);
  // the Retributionist's raising: the chosen dead walk for this one day
  for (const [rid, target] of Object.entries(state.actions.rise ?? {})) {
    const r = getPlayer(state, rid);
    const t = target ? getPlayer(state, target) : undefined;
    if (!r || !t || t.alive || r.riseUsed) continue;
    r.riseUsed = true;
    t.risenDay = state.day;
    addLog(state, now, 'event', `${t.name} rises from the grave for one day! They may speak and vote until nightfall.`);
  }
  if (deaths.length === 0) {
    addLog(state, now, 'info', peaceful ? 'A peaceful night. Everyone wakes safely.' : 'Nobody died last night.');
  }
  for (const d of deaths) {
    const p = getPlayer(state, d.playerId)!;
    const where = d.scene ? d.scene.room : 'the street';
    const sunrise = daylight.find((x) => x.target === p.id);
    const msg =
      sunrise ? `At sunrise ${name(sunrise.vet)}, the Veteran, shot ${p.name} in front of the whole town.`
      : d.cause === 'mafia' ? `${p.name} was found dead in ${where}.`
      : d.cause === 'sheriff' ? `${p.name} was shot by the Sheriff in ${where}.`
      : d.cause === 'guilt' ? `${p.name} died of guilt.`
      : d.cause === 'bomb' ? `${p.name} was killed in a bomb blast.`
      : d.cause === 'serial' ? `${p.name} was found dead in ${where}. A serial killer is loose.`
      : d.cause === 'veteran' ? `${p.name} was shot dead in ${where} by someone on alert.`
      : d.cause === 'exposed' ? `${p.name} vanished during a failed hunt. Their body was found in ${where}.`
      : d.cause === 'curse' ? `${p.name} was found in ${where} with a frozen smile. The Jester's curse came true.`
      : `${p.name} died of a broken heart.`;
    addLog(state, now, 'death', msg);
    if (p.cleaned) addLog(state, now, 'death', `The body of ${p.name} was scrubbed clean. Nobody knows who they were.`);
    else if (s.revealRolesOnDeath) addLog(state, now, 'death', `${p.name} was the ${ROLES[p.fakeRole ?? p.role].name}.`);
  }
  for (const id of report.bread) {
    addLog(state, now, 'event', `${getPlayer(state, id)?.name} woke up to fresh bread. Their vote counts double today.`);
  }
  for (const id of report.revived ?? []) addLog(state, now, 'event', `A miracle! ${name(id)} has been brought back to life.`);
  if (report.news) addLog(state, now, 'event', `Breaking news: ${name(report.news.targetId)} is the ${ROLES[report.news.role].name}.`);
  if (report.saved) addLog(state, now, 'info', 'Someone was attacked but survived!');
  if (report.guarded) addLog(state, now, 'info', 'A Bodyguard blocked an attack.');
  if (report.silenced) addLog(state, now, 'info', `${getPlayer(state, report.silenced)?.name} has been silenced and cannot speak today.`);

  // Janitor's memory wipe: everything the target found out tonight is gone.
  for (const [jId, target] of Object.entries(state.actions.erase)) {
    const j = getPlayer(state, jId);
    const t = target ? getPlayer(state, target) : undefined;
    if (!j || !t || j.eraseUsed) continue;
    j.eraseUsed = true;
    j.janitorLast = state.day;
    state.log = state.log.filter((l) => !(l.ts === now && l.kind === 'info' && l.onlyFor?.length === 1 && l.onlyFor[0] === t.id));
    delete report.investigations[t.id];
    delete report.clues[t.id];
    if (report.cameras) delete report.cameras[t.id];
    addLog(state, now, 'info', 'A page was torn from your notebook. Whatever you found out last night is gone.', [t.id]);
    addLog(state, now, 'info', `You wiped ${t.name}'s memory of last night.`, mafiaMembers(state).map((m) => m.id));
  }

  // the game ends after this screen has played (see advance), so dawn / the verdict is seen first

  return report;
}

/** Hard mode: the Detective checks whose card a clue belongs to (1–2 checks per morning). */
export function inspectClue(state: GameState, detId: string, index: number): string | null {
  const report = state.nightReports[state.nightReports.length - 1];
  if (!report || report.night !== state.day || state.phase === 'night' || state.phase === 'gameOver') return 'There is no evidence to check right now.';
  const cards = report.clues[detId];
  if (!cards || !Number.isInteger(index) || index < 0 || index >= cards.length) return 'There is no such card.';
  const done = (report.clueInspected[detId] ??= []);
  if (done.includes(index)) return null;
  if (done.length >= (report.clueReveals[detId] ?? 0)) return 'No ID checks left today.';
  done.push(index);
  const owner = getPlayer(state, cards[index].owner);
  addLog(state, now(), 'info', `ID check: the card "${cards[index].word}" belongs to ${owner?.name ?? '?'}.`, [detId]);
  return null;
}
const now = () => Date.now();

// ---------------------------------------------------------------------------
// Day
// ---------------------------------------------------------------------------

/** True during the calm first morning (before night 1). */
export const isFirstMorning = (state: { phase: string; day: number }) => state.phase === 'discussion' && state.day === 0;

/** The first morning: no deaths yet, no vote. Meet the town, then the first night falls. */
export function beginFirstMorning(state: GameState, now: number) {
  state.phase = 'discussion';
  state.phaseStartedAt = now;
  state.activeEvent = null;
  state.phaseEndsAt = now + (state.settings.firstMorningSeconds ?? 90) * 1000;
  addLog(state, now, 'phase', 'The first morning. Nobody has died yet. Meet the town: the first night falls soon.');
}

export function beginDiscussion(state: GameState, now: number) {
  state.phase = 'discussion';
  state.phaseStartedAt = now;
  for (const p of state.players) p.muteUntil = p.intimidatedDay === state.day ? now + 10_000 : undefined;
  state.activeEvent = rollEvent(state, DAY_EVENTS, now);
  let secs = state.settings.discussionSeconds;
  if (state.activeEvent) {
    state.eventHistory.push({ phase: 'discussion', day: state.day, event: state.activeEvent });
    addLog(state, now, 'event', `${EVENTS[state.activeEvent].name}: ${EVENTS[state.activeEvent].description}`);
    if (state.activeEvent === 'short_fuse') secs = Math.max(20, Math.floor(secs / 2));
    if (state.activeEvent === 'double_vote') {
      const rng = createRng(state.seed + state.day * 31337);
      const elder = rng.pick(alivePlayers(state));
      state.doubleVoter = elder.id;
      addLog(state, now, 'event', `${elder.name} is the Town Elder today. Their vote counts twice.`);
    }
  }
  state.phaseEndsAt = now + secs * 1000;
}

export function beginVoting(state: GameState, now: number, revoteCandidates: string[] | null = null) {
  state.phase = 'voting';
  state.phaseStartedAt = now;
  state.phaseEndsAt = now + state.settings.votingSeconds * 1000;
  state.votes = [];
  state.revoteCandidates = revoteCandidates;
  addLog(state, now, 'phase', revoteCandidates ? 'The vote is tied. A revote begins between the tied players.' : 'The town gathers to vote.');
}

export function voteCandidates(state: GameState): string[] {
  const alive = alivePlayers(state).filter((p) => !p.fakeDead).map((p) => p.id);
  return state.revoteCandidates ? alive.filter((id) => state.revoteCandidates!.includes(id)) : alive;
}

export function castVote(state: GameState, voterId: string, targetId: string | null): string | null {
  if (state.phase !== 'voting') return 'Voting is not open.';
  const voter = getPlayer(state, voterId);
  if (!voter || (!voter.alive && voter.risenDay !== state.day && state.spiritDay !== state.day) || voter.fakeDead) return 'You cannot vote.';
  if (voter.noVoteDay === state.day) return 'You lost your vote on a bad bet.';
  if (targetId === null && !state.settings.allowSkipVote) return 'Skipping is not allowed.';
  if (targetId !== null) {
    if (targetId === voterId) return 'You cannot vote for yourself.';
    if (!voteCandidates(state).includes(targetId)) return 'Invalid target.';
  }
  const existing = state.votes.find((v) => v.voterId === voterId);
  if (existing) existing.targetId = targetId;
  else state.votes.push({ voterId, targetId });
  return null;
}

export function allVotesIn(state: GameState) {
  const voters = state.players.filter((p) => (p.alive || p.risenDay === state.day) && !p.fakeDead && p.connected && p.noVoteDay !== state.day);
  return voters.every((p) => state.votes.some((v) => v.voterId === p.id));
}

export function voteWeight(state: GameState, voterId: string) {
  const p = getPlayer(state, voterId);
  const mayor = p?.role === 'mayor' && state.day % 2 === 1 ? 1 : 0;
  return 1 + mayor + (state.doubleVoter === voterId ? 1 : 0) + (state.bread.includes(voterId) ? 1 : 0);
}

/** A spirit's vote at a séance: a dead player (not one raised for the day). */
const isSpiritVote = (state: GameState, voterId: string) => { const p = getPlayer(state, voterId); return !!p && !p.alive && p.risenDay !== state.day && state.spiritDay === state.day; };

export function tallyVotes(state: GameState): Record<string, number> {
  const tally: Record<string, number> = {};
  const spirits: Record<string, number> = {};
  for (const v of state.votes) {
    if (isSpiritVote(state, v.voterId)) { if (v.targetId) spirits[v.targetId] = (spirits[v.targetId] ?? 0) + 1; continue; }
    const key = v.targetId ?? 'skip';
    tally[key] = (tally[key] ?? 0) + voteWeight(state, v.voterId);
  }
  // the dead vote as one: their favourite gets two extra votes
  const top = Object.entries(spirits).sort((a, b) => b[1] - a[1]);
  if (top.length && (top.length === 1 || top[0][1] > top[1][1])) tally[top[0][0]] = (tally[top[0][0]] ?? 0) + 2;
  return tally;
}

export function resolveVotes(state: GameState, now: number): VoteResult {
  if (state.phase !== 'voting') throw new Error('Not voting');
  const s = state.settings;
  const tally = tallyVotes(state);
  const playerEntries = Object.entries(tally).filter(([k]) => k !== 'skip');
  const max = playerEntries.length ? Math.max(...playerEntries.map(([, n]) => n)) : 0;
  const top = playerEntries.filter(([, n]) => n === max).map(([id]) => id);
  const skipVotes = tally.skip ?? 0;
  const totalWeight = alivePlayers(state).reduce((a, p) => a + voteWeight(state, p.id), 0);

  let eliminated: string | null = null;
  let tie = false;
  let revote = false;
  let tiedIds: string[] = [];

  if (max > 0) {
    if (s.voteMode === 'majority') {
      if (top.length === 1 && max * 2 > totalWeight) eliminated = top[0];
    } else if (top.length === 1 && max > skipVotes) {
      eliminated = top[0];
    } else if (top.length > 1 && max >= skipVotes) {
      tie = true;
      tiedIds = top;
      if (s.tieRule === 'random') {
        eliminated = createRng(state.seed + state.day * 1543 + state.revoteCount).pick(top);
      } else if (s.tieRule === 'revote' && state.revoteCount === 0) {
        revote = true;
      }
    }
  }

  // Martial law: the Mayor's own vote decides, no trial.
  const ml = state.martial && state.martial.day === state.day ? state.martial : null;
  const mayorVote = ml ? state.votes.find((v) => v.voterId === ml.mayor)?.targetId : undefined;
  if (ml && getPlayer(state, ml.mayor)?.alive && mayorVote) {
    const result: VoteResult = { day: state.day, tally, votes: [...state.votes], eliminated: mayorVote, tie: false, revote: false, tiedIds: [], jesterWin: false, extraDeaths: [] };
    addLog(state, now, 'vote', 'Martial law: the Mayor’s vote decides.');
    return finishVote(state, now, result, mayorVote, false, false);
  }
  const result: VoteResult = { day: state.day, tally, votes: [...state.votes], eliminated, tie, revote, tiedIds, jesterWin: false, extraDeaths: [] };

  if (revote) {
    state.voteResults.push(result);
    state.revoteCount += 1;
    beginVoting(state, now, tiedIds);
    return result;
  }

  if (eliminated && s.trial) {
    // The accused gets to defend themselves before the town decides.
    state.trial = { accused: eliminated, nomination: result, verdicts: {} };
    state.phase = 'defense';
    state.phaseStartedAt = now;
    state.phaseEndsAt = now + s.defenseSeconds * 1000;
    addLog(state, now, 'vote', `${getPlayer(state, eliminated)!.name} is put on trial. They have ${s.defenseSeconds} seconds to defend themselves.`);
    return result;
  }
  return finishVote(state, now, result, eliminated, tie, false);
}

/** Applies the outcome of a vote (or trial): elimination, chains, logs, win check. */
function finishVote(state: GameState, now: number, result: VoteResult, eliminated: string | null, tie: boolean, quiet: boolean): VoteResult {
  const s = state.settings;
  result.eliminated = eliminated;
  if (eliminated) {
    const p = getPlayer(state, eliminated)!;
    p.alive = false;
    p.diedOn = { phase: 'day', day: state.day, cause: 'vote' };
    addLog(state, now, 'vote', `The town has voted out ${p.name}.`);
    if (state.scapegoat && state.scapegoat.target === p.id && state.day <= state.scapegoat.until) {
      p.fakeRole = 'mafia';
      addLog(state, now, 'info', `The scapegoat worked: the town thinks ${p.name} was one of you.`, mafiaMembers(state).map((m) => m.id));
      state.scapegoat = null;
    }
    if (s.revealRolesOnDeath) addLog(state, now, 'vote', `${p.name} was the ${ROLES[p.fakeRole ?? p.role].name}.`);
    if (p.role === 'jester') {
      p.jesterWon = true;
      result.jesterWin = true;
      addLog(state, now, 'win', `${p.name} was the Jester and wins by being voted out!`);
      // the last laugh: one of the voters is cursed and dies the next night
      const voters = state.votes.filter((v) => v.targetId === p.id && getPlayer(state, v.voterId)?.alive && v.voterId !== p.id).map((v) => v.voterId);
      if (voters.length) {
        const cursed = createRng(state.seed + state.day * 4999).pick(voters);
        state.jesterCurse = { target: cursed, night: state.day + 1, by: p.id };
        addLog(state, now, 'event', `${p.name}'s laughter echoes through the town. ${getPlayer(state, cursed)!.name} has been cursed.`);
      }
    }
    if (state.contract && state.contract.day === state.day && state.contract.target === p.id) {
      state.contractReward = state.day + 1;
      addLog(state, now, 'info', `The contract on ${p.name} is fulfilled. Tomorrow night the Mafia is rewarded.`, mafiaMembers(state).map((m) => m.id));
    }
    for (const ex of state.players.filter((x) => x.role === 'executioner' && x.alive && x.execTarget === p.id)) {
      ex.execWon = true;
      addLog(state, now, 'win', `${ex.name} was the Executioner and got their target voted out!`);
    }
    // Chains: the Bomb takes a voter with it, lovers follow each other.
    const chain: Death[] = [{ playerId: p.id, cause: 'vote' }];
    const dead = new Set([p.id]);
    const voters = state.votes.filter((v) => v.targetId === p.id).map((v) => v.voterId);
    chainDeaths(state, chain, dead, createRng(state.seed + state.day * 3571), voters);
    // martial law has a price: an innocent executed takes the Mayor down too
    const ml = state.martial && state.martial.day === state.day ? getPlayer(state, state.martial.mayor) : undefined;
    if (ml && ml.alive && !dead.has(ml.id) && teamOf(p.role) === 'town' && state.votes.find((v) => v.voterId === ml.id)?.targetId === p.id) {
      dead.add(ml.id);
      chain.push({ playerId: ml.id, cause: 'guilt' });
    }
    for (const d of chain.slice(1)) {
      const x = getPlayer(state, d.playerId)!;
      x.alive = false;
      x.diedOn = { phase: 'day', day: state.day, cause: d.cause };
      result.extraDeaths.push(d);
      addLog(state, now, 'death', d.cause === 'guilt' ? `${x.name}, the Mayor, sent an innocent to die and could not live with it.` : d.cause === 'bomb' ? `${p.name} was a Bomb. The blast killed ${x.name}.` : `${x.name} could not live without ${getPlayer(state, d.by!)?.name} and died of a broken heart.`);
      if (s.revealRolesOnDeath) addLog(state, now, 'death', `${x.name} was the ${ROLES[x.role].name}.`);
    }
  } else if (quiet) {
    // outcome already logged (trial acquittal)
  } else if (tie) {
    addLog(state, now, 'vote', 'The vote was tied. Nobody is eliminated.');
  } else {
    addLog(state, now, 'vote', 'The town could not agree. Nobody is eliminated.');
  }

  state.voteResults.push(result);
  state.phase = 'voteResult';
  state.phaseStartedAt = now;
  // a little longer when someone is executed, so the sentence can play out
  state.phaseEndsAt = now + (VOTE_RESULT_SECONDS + (eliminated ? 8 : 0)) * 1000;
  state.doubleVoter = null;
  state.bread = [];
  state.activeEvent = null;
  // the game ends after this screen has played (see advance), so dawn / the verdict is seen first

  return result;
}

// ---------------------------------------------------------------------------
// Trial: defense, then guilty / innocent
// ---------------------------------------------------------------------------

export function beginJudgment(state: GameState, now: number) {
  if (!state.trial) return;
  state.phase = 'judgment';
  state.phaseStartedAt = now;
  state.phaseEndsAt = now + state.settings.judgmentSeconds * 1000;
  addLog(state, now, 'vote', `The town must decide: is ${getPlayer(state, state.trial.accused)!.name} guilty?`);
}

export function judgmentVoters(state: GameState) {
  return alivePlayers(state).filter((p) => p.id !== state.trial?.accused);
}

export function castJudgment(state: GameState, voterId: string, verdict: Verdict): string | null {
  if (state.phase !== 'judgment' || !state.trial) return 'Judgment is not open.';
  const voter = getPlayer(state, voterId);
  if (!voter || (!voter.alive && voter.risenDay !== state.day)) return 'You cannot vote.';
  if (voterId === state.trial.accused) return 'The accused cannot judge themselves.';
  if (voter.noVoteDay === state.day) return 'You lost your vote on a bad bet.';
  if (verdict !== 'guilty' && verdict !== 'innocent' && verdict !== 'abstain') return 'Invalid verdict.';
  state.trial.verdicts[voterId] = verdict;
  return null;
}

export function allJudgmentsIn(state: GameState) {
  if (!state.trial) return true;
  return judgmentVoters(state).filter((p) => p.connected && p.noVoteDay !== state.day).every((p) => p.id in state.trial!.verdicts);
}

export function resolveJudgment(state: GameState, now: number): VoteResult {
  const trial = state.trial;
  if (state.phase !== 'judgment' || !trial) throw new Error('Not judgment');
  let guilty = 0;
  let innocent = 0;
  const votes = Object.entries(trial.verdicts).map(([voterId, verdict]) => {
    const w = voteWeight(state, voterId);
    if (verdict === 'guilty') guilty += w;
    else if (verdict === 'innocent') innocent += w;
    return { voterId, verdict };
  });
  const executed = guilty > innocent;
  const result = trial.nomination;
  result.trial = { accused: trial.accused, guilty, innocent, votes, spared: !executed };
  const name = getPlayer(state, trial.accused)!.name;
  addLog(state, now, 'vote', executed ? `Guilty, ${guilty} to ${innocent}. ${name} will be executed.` : `Not guilty, ${innocent} to ${guilty}. The town spares ${name}.`);
  state.trial = null;
  return finishVote(state, now, result, executed ? trial.accused : null, false, !executed);
}

// ---------------------------------------------------------------------------
// Win conditions
// ---------------------------------------------------------------------------

export function checkWin(state: GameState): WinInfo | null {
  const alive = alivePlayers(state);
  const mafia = alive.filter((p) => isMafia(p.role)).length;
  const others = alive.length - mafia;
  const killer = alive.some((p) => p.role === 'serialkiller');
  let team: Team | 'draw' | null = null;
  let reason = '';
  if (alive.length === 0) {
    team = 'draw';
    reason = 'Nobody survived.';
  } else if (killer && alive.length <= 2) {
    team = 'neutral';
    reason = 'The Serial Killer is one of the last ones standing.';
  } else if (killer) {
    return null;
  } else if (mafia === 0) {
    team = 'town';
    reason = 'All Mafia have been eliminated.';
  } else if (mafia >= others) {
    team = 'mafia';
    reason = 'The Mafia now controls the town.';
  }
  if (!team) return null;
  const winners = new Set<string>();
  for (const p of state.players) {
    if (team !== 'draw' && team !== 'neutral' && teamOf(p.role) === team) winners.add(p.id);
    if (team === 'neutral' && p.role === 'serialkiller' && p.alive) winners.add(p.id);
    if (p.role === 'executioner' && p.execWon) winners.add(p.id);
    if (p.role === 'survivor' && p.alive) winners.add(p.id);
    if (p.role === 'gambler' && p.alive && (p.gamblerWins ?? 0) >= 1) winners.add(p.id);
    if (p.role === 'jester' && p.jesterWon) winners.add(p.id);
  }
  return { team, winners: [...winners], reason };
}

export function endGame(state: GameState, win: WinInfo, now: number) {
  state.phase = 'gameOver';
  state.winner = win;
  state.endedAt = now;
  state.phaseEndsAt = null;
  state.phaseStartedAt = now;
  const label = win.team === 'draw' ? 'The game ends in a draw.' : `${win.team === 'town' ? 'The Town' : win.team === 'mafia' ? 'The Mafia' : 'Neutrals'} win!`;
  addLog(state, now, 'win', `${label} ${win.reason}`);
}

// ---------------------------------------------------------------------------
// Generic phase advance (timer expiry / host skip / local "continue")
// ---------------------------------------------------------------------------

export function advance(state: GameState, now: number): Phase {
  switch (state.phase) {
    case 'roleReveal':
      if (state.settings.firstMorning !== false) beginFirstMorning(state, now);
      else beginNight(state, now);
      break;
    case 'night':
      resolveNight(state, now);
      break;
    case 'dayAnnounce': {
      const win = checkWin(state);
      if (win) endGame(state, win, now);
      else beginDiscussion(state, now);
      break;
    }
    case 'discussion':
      if (state.day === 0) beginNight(state, now);
      else beginVoting(state, now);
      break;
    case 'voting':
      resolveVotes(state, now);
      break;
    case 'defense':
      beginJudgment(state, now);
      break;
    case 'judgment':
      resolveJudgment(state, now);
      break;
    case 'voteResult': {
      const win = checkWin(state);
      if (win) endGame(state, win, now);
      else beginNight(state, now);
      break;
    }
    default:
      break;
  }
  return state.phase;
}

/** Whether the current phase is ready to auto-advance (everyone acted). */
export function phaseComplete(state: GameState): boolean {
  switch (state.phase) {
    case 'roleReveal':
      return allRevealed(state);
    case 'night':
      return allNightActionsIn(state);
    case 'voting':
      return allVotesIn(state);
    case 'judgment':
      return allJudgmentsIn(state);
    default:
      return false;
  }
}

export function timerExpired(state: GameState, now: number) {
  return state.phaseEndsAt !== null && now >= state.phaseEndsAt;
}

/** Removes a player from a running game (left permanently). Treated as a death with no cause announcement. */
export function removePlayer(state: GameState, playerId: string, now: number) {
  const p = getPlayer(state, playerId);
  if (!p || !p.alive) return;
  p.alive = false;
  p.connected = false;
  p.diedOn = { phase: state.phase === 'night' ? 'night' : 'day', day: state.day, cause: 'vote' };
  addLog(state, now, 'info', `${p.name} has left the town.`);
  if (state.settings.revealRolesOnDeath) addLog(state, now, 'info', `${p.name} was the ${ROLES[p.role].name}.`);
  const win = checkWin(state);
  if (win && state.phase !== 'gameOver') endGame(state, win, now);
}
