import type { WebSocket } from 'ws';
import {
  ROLES,
  ackReveal,
  addSystemChat,
  advance,
  buildView,
  castVote,
  createGame,
  defaultSettings,
  MAX_ONLINE_PLAYERS,
  MIN_PLAYERS,
  phaseComplete,
  randomId,
  randomSeed,
  removePlayer,
  submitNightAction,
  teamOf,
  timerExpired,
  validateRoles,
  isMafia,
  castJudgment,
  submitLastWords,
  postChat,
  inspectClue
} from '../src/engine';
import type { ChatMessage } from '../src/engine';
import type { Verdict } from '../src/engine';
import type { GameSettings, GameState } from '../src/engine';
import type { NightActionKind } from '../src/engine/game';
import type { CcAction, DcAction, NcAction, PfAction, SkAction, GameType, LobbyPlayerInfo, MatchRecord, RoomStatus, RoomView, S2C, UcAction } from '../src/shared/protocol';
import { buildCcView, ccAccept, ccAnswer, ccAsk, ccGiveUp, ccGuess, ccNext, ccPass, ccRemovePlayer, ccSet, ccTick, createCcGame, defaultCcSettings, sanitizeCcSettings, validateCc } from '../src/coldcase/engine';
import type { CcSettings, CcState } from '../src/coldcase/engine';
import { buildSkView, createSkGame, defaultSkSettings, sanitizeSkSettings, skChoose, skClear, skGuess, skRemovePlayer, skStroke, skTick, skUndo, validateSk } from '../src/sketch/engine';
import type { SkSettings, SkState } from '../src/sketch/engine';
import { buildDcView, createDcGame, dcChecking, dcEmote, dcGuess, dcNext, dcRemovePlayer, dcSkin, dcTick, DC_MAX_PLAYERS, defaultDcSettings, sanitizeDcSettings, validateDc } from '../src/deepcover/multi';
import type { DcSettings, DcState } from '../src/deepcover/multi';
import { buildPfView, createPfGame, defaultPfSettings, pfAct, pfRemovePlayer, pfSetConnected, pfTick, PF_MAX_PLAYERS, sanitizePfSettings, validatePf } from '../src/profiler/multi';
import type { PfSettings, PfState } from '../src/profiler/multi';
import { buildNcView, createNcGame, defaultNcSettings, ncAct, ncRemovePlayer, ncSetConnected, ncTick, NC_MAX_PLAYERS, sanitizeNcSettings, validateNc } from '../src/wordgrid/multi';
import type { NcSettings, NcState } from '../src/wordgrid/multi';
import { buildUcView, createUcGame, defaultUcSettings, suggestedCounts, ucPoints, sanitizeUcSettings, ucAck, ucAdvance, ucChat, ucClue, ucGuess, ucRemovePlayer, ucTick, ucVote, validateUc } from '../src/undercover/engine';
import type { UcSettings, UcState } from '../src/undercover/engine';

export interface Client {
  ws: WebSocket;
  guestId: string;
  name: string;
  avatar: number;
  photo?: string;
  frame?: string;
  fid?: string;
  luna?: string;
  clue?: string;
  board?: string;
  best?: number;
  roomCode: string | null;
  alive: boolean; // ping/pong liveness
}

interface Seat {
  id: string;
  name: string;
  avatar: number;
  photo?: string;
  frame?: string;
  fid?: string;
  luna?: string;
  clue?: string;
  /** the Night Cipher board set they wear */
  board?: string;
  best?: number;
  connected: boolean;
  socket: WebSocket | null;
  disconnectedAt: number | null;
}

const LOBBY_DISCONNECT_GRACE = 60_000;

const ALLOWED_SETTING_KEYS: (keyof GameSettings)[] = [
  'roles', 'discussionSeconds', 'votingSeconds', 'nightSeconds', 'revealSeconds', 'voteMode', 'tieRule',
  'revealRolesOnDeath', 'allowSkipVote', 'doctorSelfHeal', 'sheriffShots', 'sheriffGuilt', 'survivorVests',
  'randomEvents', 'eventChance', 'firstNightKill', 'mafiaChat', 'theme', 'map',
  'trial', 'defenseSeconds', 'judgmentSeconds', 'lastWords', 'hardMode', 'secretVotes', 'mafiaChooseScene', 'firstMorning', 'firstMorningSeconds', 'realisticMode', 'interference',
  'playMode', 'roleSet', 'moveCards', 'gmHost'
, 'tutorialVideo'];

const clampInt = (v: unknown, min: number, max: number, dflt: number) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return dflt;
  return Math.min(max, Math.max(min, Math.round(n)));
};

/** Sanitises a partial settings object coming from a client. */
export function sanitizeSettings(base: GameSettings, patch: Partial<GameSettings>): GameSettings {
  const out: GameSettings = { ...base, roles: { ...base.roles } };
  for (const k of ALLOWED_SETTING_KEYS) {
    if (!(k in patch)) continue;
    const v = (patch as Record<string, unknown>)[k];
    switch (k) {
      case 'roles': {
        if (typeof v !== 'object' || !v) break;
        const roles: GameSettings['roles'] = {};
        for (const [r, n] of Object.entries(v as Record<string, unknown>)) {
          if ((Object.keys(ROLES) as string[]).includes(r)) {
            const c = clampInt(n, 0, 10, 0);
            if (c > 0) (roles as Record<string, number>)[r] = c;
          }
        }
        out.roles = roles;
        break;
      }
      case 'firstMorningSeconds': out.firstMorningSeconds = clampInt(v, 20, 600, base.firstMorningSeconds ?? 90); break;
      case 'discussionSeconds': out.discussionSeconds = clampInt(v, 20, 600, base.discussionSeconds); break;
      case 'votingSeconds': out.votingSeconds = clampInt(v, 15, 300, base.votingSeconds); break;
      case 'nightSeconds': out.nightSeconds = clampInt(v, 15, 180, base.nightSeconds); break;
      case 'revealSeconds': out.revealSeconds = clampInt(v, 5, 60, base.revealSeconds); break;
      case 'defenseSeconds': out.defenseSeconds = clampInt(v, 10, 120, base.defenseSeconds); break;
      case 'judgmentSeconds': out.judgmentSeconds = clampInt(v, 10, 60, base.judgmentSeconds); break;
      case 'sheriffShots': out.sheriffShots = clampInt(v, 1, 5, base.sheriffShots); break;
      case 'survivorVests': out.survivorVests = clampInt(v, 0, 5, base.survivorVests); break;
      case 'eventChance': out.eventChance = Math.min(1, Math.max(0, Number(v) || 0)); break;
      case 'voteMode': if (v === 'plurality' || v === 'majority') out.voteMode = v; break;
      case 'tieRule': if (v === 'noElimination' || v === 'random' || v === 'revote') out.tieRule = v; break;
      case 'theme': if (typeof v === 'string' && v.length < 32) out.theme = v; break;
      case 'map': if (v === 'random' || v === 'village' || v === 'house' || v === 'hospital' || v === 'villa') out.map = v; break;
      case 'playMode': if (v === 'classic' || v === 'task' || v === 'realistic') out.playMode = v; break;
      case 'roleSet': out.roleSet = v === 'important' || v === 'nocitizen' || v === 'random' ? v : undefined; break;
      default:
        (out as unknown as Record<string, unknown>)[k] = Boolean(v);
    }
  }
  return out;
}

export class Room {
  code: string;
  isPublic: boolean;
  hostId: string;
  status: RoomStatus = 'lobby';
  /** Mafia: the host is showing the tutorial video before the cards are dealt */
  tutorial = false;
  seats: Seat[] = [];
  /** people watching a Mafia game that started before they came; they take a seat when the next round starts */
  spectators: Seat[] = [];
  settings: GameSettings;
  game: GameState | null = null;
  gameType: GameType = 'mafia';
  ucSettings: UcSettings = defaultUcSettings(6);
  uc: UcState | null = null;
  /** Undercover/Blank counts follow the player count until the host sets them by hand */
  ucAuto = true;
  /** Undercover points, kept for as long as the room lives */
  ucScores: Record<string, number> = {};
  ucScoredGame: string | null = null;
  ccSettings: CcSettings = defaultCcSettings();
  cc: CcState | null = null;
  skSettings: SkSettings = defaultSkSettings();
  sk: SkState | null = null;
  dcSettings: DcSettings = defaultDcSettings();
  dc: DcState | null = null;
  pfSettings: PfSettings = defaultPfSettings();
  pf: PfState | null = null;
  /** the Profiler cases this room has played, oldest first, so none repeats until 135 others have */
  pfRecent: number[] = [];
  ncSettings: NcSettings = defaultNcSettings();
  nc: NcState | null = null;
  /** the Night Cipher boards this room has played, so they don't come back soon */
  ncRecent: number[] = [];
  createdAt = Date.now();
  lastActivity = Date.now();
  private dirty = false;

  constructor(code: string, isPublic: boolean, hostId: string, settings?: Partial<GameSettings>, private onMatchEnd?: (m: MatchRecord) => void) {
    this.code = code;
    this.isPublic = isPublic;
    this.hostId = hostId;
    this.settings = sanitizeSettings(defaultSettings(6), settings ?? {});
  }

  // ------------------------------------------------------------------ seats
  seat(id: string) {
    return this.seats.find((s) => s.id === id);
  }
  spectator(id: string) {
    return this.spectators.find((s) => s.id === id);
  }
  /** A player or a spectator. */
  member(id: string) {
    return this.seat(id) ?? this.spectator(id);
  }

  get connectedCount() {
    return this.seats.filter((s) => s.connected).length;
  }

  addPlayer(c: Client): string | null {
    if (this.member(c.guestId)) return this.reconnect(c);
    if (this.status !== 'lobby') {
      // a Mafia game in progress can be watched; the next round seats the watcher
      if (this.gameType === 'mafia' && this.game && this.spectators.length < 30) {
        this.spectators.push({ id: c.guestId, name: c.name, avatar: c.avatar, photo: c.photo, frame: c.frame, fid: c.fid, connected: true, socket: c.ws, disconnectedAt: null });
        this.touch();
        this.systemToast(`${c.name} is watching.`, 'info', c.guestId);
        return null;
      }
      return 'This game is already in progress.';
    }
    if (this.seats.length >= MAX_ONLINE_PLAYERS) return 'This room is full.';
    if (this.gameType === 'deepcover' && this.seats.length >= DC_MAX_PLAYERS ) return 'This room is full.';
    if (this.gameType === 'profiler' && this.seats.length >= PF_MAX_PLAYERS) return 'This room is full.';
    if (this.gameType === 'cipher' && this.seats.length >= NC_MAX_PLAYERS) return 'This room is full.';
    this.seats.push({ id: c.guestId, name: c.name, avatar: c.avatar, photo: c.photo, frame: c.frame, fid: c.fid, luna: c.luna, clue: c.clue, board: c.board, best: c.best, connected: true, socket: c.ws, disconnectedAt: null });
    this.touch();
    this.systemToast(`${c.name} joined the room.`, 'info', c.guestId);
    return null;
  }

  reconnect(c: Client): string | null {
    const sp = this.spectator(c.guestId);
    if (sp) { sp.socket = c.ws; sp.connected = true; sp.disconnectedAt = null; this.touch(); return null; }
    const s = this.seat(c.guestId);
    if (!s) return 'Not in this room.';
    if (s.socket && s.socket !== c.ws) {
      try { s.socket.close(4000, 'Replaced by a new connection'); } catch { /* noop */ }
    }
    s.socket = c.ws;
    s.connected = true;
    s.disconnectedAt = null;
    s.name = c.name || s.name;
    if (this.status !== 'playing') { s.photo = c.photo; s.frame = c.frame; s.luna = c.luna ?? s.luna; s.clue = c.clue ?? s.clue; s.board = c.board ?? s.board; s.best = c.best ?? s.best; }
    s.fid = c.fid ?? s.fid;
    const gp = this.game?.players.find((p) => p.id === c.guestId);
    if (gp) gp.connected = true;
    const up = this.uc?.players.find((p) => p.id === c.guestId);
    if (up) up.connected = true;
    const dp = this.dc?.players.find((p) => p.id === c.guestId);
    if (dp) dp.connected = true;
    if (this.pf) pfSetConnected(this.pf, c.guestId, true, Date.now());
    if (this.nc) ncSetConnected(this.nc, c.guestId, true);
    this.touch();
    return null;
  }

  markDisconnected(guestId: string) {
    const sp = this.spectator(guestId);
    if (sp) { sp.connected = false; sp.socket = null; sp.disconnectedAt = Date.now(); return; }
    const s = this.seat(guestId);
    if (!s) return;
    s.connected = false;
    s.socket = null;
    s.disconnectedAt = Date.now();
    const gp = this.game?.players.find((p) => p.id === guestId);
    if (gp) gp.connected = false;
    const up = this.uc?.players.find((p) => p.id === guestId);
    if (up) up.connected = false;
    const dp = this.dc?.players.find((p) => p.id === guestId);
    if (dp) dp.connected = false;
    if (this.pf && this.status === 'playing') { pfSetConnected(this.pf, guestId, false, Date.now()); if (this.pf.phase === 'gameOver') this.status = 'ended'; }
    if (this.nc && this.status === 'playing') { ncSetConnected(this.nc, guestId, false); if (this.nc.phase === 'gameOver') this.status = 'ended'; }
    this.touch();
  }

  removeSeat(guestId: string, reason: 'left' | 'kicked' | 'timeout') {
    if (this.spectator(guestId)) { this.spectators = this.spectators.filter((x) => x.id !== guestId); this.touch(); return; }
    const s = this.seat(guestId);
    if (!s) return;
    this.seats = this.seats.filter((x) => x.id !== guestId);
    if (this.game && this.status === 'playing') {
      removePlayer(this.game, guestId, Date.now());
      if (this.game.phase === 'gameOver') this.finishGame();
    }
    if (this.uc && this.status === 'playing') {
      ucRemovePlayer(this.uc, guestId, Date.now());
      if (this.uc.phase === 'gameOver') this.ucEnd();
    }
    if (this.sk && this.status === 'playing') {
      skRemovePlayer(this.sk, guestId, Date.now());
      if (this.sk.phase === 'gameOver') this.status = 'ended';
    }
    if (this.dc && this.status === 'playing') {
      dcRemovePlayer(this.dc, guestId, Date.now());
      if (this.dc.phase === 'gameOver') this.status = 'ended';
    }
    if (this.pf && this.status === 'playing') {
      pfRemovePlayer(this.pf, guestId, Date.now());
      if (this.pf.phase === 'gameOver') this.status = 'ended';
    }
    if (this.nc && this.status === 'playing') {
      ncRemovePlayer(this.nc, guestId);
      if (this.nc.phase === 'gameOver') this.status = 'ended';
    }
    if (this.cc && this.status === 'playing') {
      ccRemovePlayer(this.cc, guestId, Date.now());
      if (this.cc.phase === 'gameOver') this.status = 'ended';
    }
    if (this.hostId === guestId && this.seats.length) {
      this.hostId = (this.seats.find((x) => x.connected) ?? this.seats[0]).id;
      if (this.game) this.game.players.forEach((p) => (p.isHost = p.id === this.hostId));
      if (this.uc) this.uc.players.forEach((p) => (p.isHost = p.id === this.hostId));
      if (this.cc) this.cc.players.forEach((p) => (p.isHost = p.id === this.hostId));
      if (this.sk) this.sk.players.forEach((p) => (p.isHost = p.id === this.hostId));
      if (this.dc) this.dc.players.forEach((p) => (p.isHost = p.id === this.hostId));
      if (this.pf) this.pf.players.forEach((p) => (p.isHost = p.id === this.hostId));
      if (this.nc) this.nc.players.forEach((p) => (p.isHost = p.id === this.hostId));
    }
    this.systemToast(`${s.name} ${reason === 'kicked' ? 'was removed from' : 'left'} the room.`, 'warn');
    this.touch();
  }

  // ---------------------------------------------------------------- actions
  updateSettings(by: string, patch: Partial<GameSettings>): string | null {
    if (by !== this.hostId) return 'Only the host can change settings.';
    if (this.status === 'playing') return 'Cannot change settings mid-game.';
    this.settings = sanitizeSettings(this.settings, patch);
    this.touch();
    return null;
  }

  setGameType(by: string, type: GameType): string | null {
    if (by !== this.hostId) return 'Only the host can choose the game.';
    if (this.status === 'playing') return 'Cannot switch games mid-game.';
    if (type !== 'mafia' && type !== 'undercover' && type !== 'coldcase' && type !== 'sketch' && type !== 'deepcover' && type !== 'profiler' && type !== 'cipher') return 'Unknown game.';
    if (type === 'cipher' && this.seats.length > NC_MAX_PLAYERS) return `Night Cipher fits at most ${NC_MAX_PLAYERS} players.`;
    if (type === 'profiler' && this.seats.length > PF_MAX_PLAYERS) return `Profiler fits at most ${PF_MAX_PLAYERS} players.`;
    if (type === 'deepcover' && this.seats.length > DC_MAX_PLAYERS) return `Deep Cover fits at most ${DC_MAX_PLAYERS} players.`;
    this.gameType = type;
    this.touch();
    return null;
  }

  updateUcSettings(by: string, patch: Partial<UcSettings>): string | null {
    if (by !== this.hostId) return 'Only the host can change settings.';
    if (this.status === 'playing') return 'Cannot change settings mid-game.';
    if (patch && ('undercovers' in patch || 'blanks' in patch)) this.ucAuto = false;
    this.ucSettings = sanitizeUcSettings(this.ucSettings, patch ?? {});
    this.touch();
    return null;
  }

  updateSkSettings(by: string, patch: Partial<SkSettings>): string | null {
    if (by !== this.hostId) return 'Only the host can change settings.';
    if (this.status === 'playing') return 'Cannot change settings mid-game.';
    this.skSettings = sanitizeSkSettings(this.skSettings, patch ?? {});
    this.touch();
    return null;
  }

  updateDcSettings(by: string, patch: Partial<DcSettings>): string | null {
    if (by !== this.hostId) return 'Only the host can change settings.';
    if (this.status === 'playing') return 'Cannot change settings mid-game.';
    this.dcSettings = sanitizeDcSettings(this.dcSettings, patch ?? {});
    this.touch();
    return null;
  }

  updatePfSettings(by: string, patch: Partial<PfSettings>): string | null {
    if (by !== this.hostId) return 'Only the host can change settings.';
    if (this.status === 'playing') return 'Cannot change settings mid-game.';
    this.pfSettings = sanitizePfSettings(this.pfSettings, patch ?? {});
    this.touch();
    return null;
  }

  updateNcSettings(by: string, patch: Partial<NcSettings>): string | null {
    if (by !== this.hostId) return 'Only the host can change settings.';
    if (this.status === 'playing') return 'Cannot change settings mid-game.';
    this.ncSettings = sanitizeNcSettings(this.ncSettings, patch ?? {});
    this.touch();
    return null;
  }

  ncAction(id: string, action: NcAction): string | null {
    const g = this.nc;
    if (!g || this.status !== 'playing') return 'No game.';
    const err = ncAct(g, id, action, Date.now());
    if (g.phase === 'gameOver') this.status = 'ended';
    this.touch();
    return err;
  }

  pfAction(id: string, action: PfAction): string | null {
    const g = this.pf;
    if (!g || this.status !== 'playing') return 'No game.';
    const err = pfAct(g, id, action, Date.now());
    if (g.phase === 'gameOver') this.status = 'ended';
    this.touch();
    return err;
  }

  dcAction(id: string, action: DcAction): string | null {
    const g = this.dc;
    if (!g || this.status !== 'playing') return 'No game.';
    const now = Date.now();
    let err: string | null = null;
    switch (action?.a) {
      case 'guess': err = dcGuess(g, id, String(action.text ?? ''), now, action.ai ?? null); break;
      case 'checking': err = dcChecking(g, id, !!action.off); break;
      case 'emote': err = dcEmote(g, id, String(action.e ?? ''), now); break;
      case 'skin': err = dcSkin(g, id, String(action.skin ?? '')); break;
      case 'next': err = dcNext(g, id, now); break;
      default: err = 'Unknown action.';
    }
    if (g.phase === 'gameOver') this.status = 'ended';
    if (!err) this.touch();
    return err;
  }

  skAction(id: string, action: SkAction): string | null {
    const g = this.sk;
    if (!g || this.status !== 'playing') return 'No game.';
    const now = Date.now();
    let err: string | null = null;
    switch (action?.a) {
      case 'choose': err = skChoose(g, id, Number(action.index), now); break;
      case 'stroke': err = skStroke(g, id, action.stroke, now); break;
      case 'undo': err = skUndo(g, id); break;
      case 'clear': err = skClear(g, id); break;
      case 'guess': err = skGuess(g, id, String(action.text ?? ''), now); break;
      default: err = 'Unknown action.';
    }
    if (g.phase === 'gameOver') this.status = 'ended';
    if (!err) this.touch();
    return err;
  }

  updateCcSettings(by: string, patch: Partial<CcSettings>): string | null {
    if (by !== this.hostId) return 'Only the host can change settings.';
    if (this.status === 'playing') return 'Cannot change settings mid-game.';
    this.ccSettings = sanitizeCcSettings(this.ccSettings, patch ?? {});
    this.touch();
    return null;
  }

  ccAction(id: string, action: CcAction): string | null {
    const g = this.cc;
    if (!g || this.status !== 'playing') return 'No game.';
    const now = Date.now();
    let err: string | null = null;
    switch (action?.a) {
      case 'set': err = ccSet(g, id, action.kind, String(action.secret ?? ''), String(action.hint ?? ''), now); break;
      case 'ask': err = ccAsk(g, id, String(action.text ?? ''), now); break;
      case 'answer': err = ccAnswer(g, id, action.answer); break;
      case 'guess': err = ccGuess(g, id, String(action.text ?? ''), now); break;
      case 'accept': err = ccAccept(g, id, now); break;
      case 'giveup': err = ccGiveUp(g, id, now); break;
      case 'pass': err = ccPass(g, id, id === this.hostId); break;
      case 'next': {
        const c = g.cases[g.round];
        if (g.phase !== 'reveal') { err = 'Not yet.'; break; }
        if (id !== this.hostId && id !== c?.guesser && id !== c?.setter) { err = 'Waiting for the host.'; break; }
        ccNext(g, now);
        if ((g.phase as string) === 'gameOver') this.status = 'ended';
        break;
      }
      default: err = 'Unknown action.';
    }
    if (g.phase === 'gameOver') this.status = 'ended';
    if (!err) this.touch();
    return err;
  }

  /** An Undercover game just ended: bank the points once. */
  private ucEnd() {
    const g = this.uc;
    if (!g) return;
    this.status = 'ended';
    if (this.ucScoredGame !== g.id) {
      this.ucScoredGame = g.id;
      for (const [id, n] of Object.entries(ucPoints(g))) this.ucScores[id] = (this.ucScores[id] ?? 0) + n;
    }
    this.touch();
  }

  effectiveUcSettings(n = this.seats.filter((s) => s.connected).length): UcSettings {
    return this.ucAuto ? { ...this.ucSettings, ...suggestedCounts(Math.max(3, n)) } : this.ucSettings;
  }

  ucAction(id: string, action: UcAction): string | null {
    const g = this.uc;
    if (!g || this.status !== 'playing') return 'No game.';
    const now = Date.now();
    let err: string | null = null;
    switch (action?.a) {
      case 'ack': ucAck(g, id); break;
      case 'clue': err = ucClue(g, id, String(action.text ?? ''), now); break;
      case 'vote': err = ucVote(g, id, action.target === null ? null : String(action.target)); break;
      case 'guess': err = ucGuess(g, id, String(action.text ?? ''), now); break;
      default: err = 'Unknown action.';
    }
    if (!err) this.touch();
    return err;
  }

  updateProfile(id: string, name: string, avatar: number, photo?: string, frame?: string, fid?: string, extra?: { luna?: string; clue?: string; board?: string; best?: number }) {
    const s = this.seat(id);
    if (s && fid) s.fid = fid;
    if (!s || this.status === 'playing') return;
    s.name = name;
    s.avatar = avatar;
    s.photo = photo;
    s.frame = frame;
    if (extra?.luna) s.luna = extra.luna;
    if (extra?.clue) s.clue = extra.clue;
    if (extra?.board) s.board = extra.board;
    if (extra?.best != null) s.best = extra.best;
    this.touch();
  }

  kick(by: string, target: string): string | null {
    if (by !== this.hostId) return 'Only the host can remove players.';
    if (target === by) return 'You cannot remove yourself.';
    const s = this.seat(target);
    if (!s) return 'Player not found.';
    const sock = s.socket;
    this.removeSeat(target, 'kicked');
    if (sock) send(sock, { t: 'left' });
    return null;
  }

  /** The host starts (or ends) the tutorial video. It only starts when the game could start right away. */
  showTutorial(by: string, on: boolean): string | null {
    if (by !== this.hostId) return 'Only the host can start the game.';
    if (this.status === 'playing') return 'Game already running.';
    if (on) {
      if (this.gameType !== 'mafia') return 'The tutorial is for Mafia.';
      const err = this.mafiaStartError();
      if (err) return err;
    }
    if (this.tutorial !== on) { this.tutorial = on; this.touch(); }
    return null;
  }

  private mafiaStartError(): string | null {
    const players = this.seats.filter((s) => s.connected);
    const gm = !!this.settings.gmHost;
    const playing = gm ? players.filter((s) => s.id !== this.hostId) : players;
    if (playing.length < MIN_PLAYERS) return gm ? `Need at least ${MIN_PLAYERS} players besides the host.` : `Need at least ${MIN_PLAYERS} connected players.`;
    return validateRoles(this.settings, playing.length);
  }

  startGame(by: string): string | null {
    if (by !== this.hostId) return 'Only the host can start the game.';
    this.tutorial = false;
    if (this.status === 'playing') return 'Game already running.';
    const players = this.seats.filter((s) => s.connected);
    if (this.gameType === 'cipher') {
      const err = validateNc(players.length);
      if (err) return err;
      this.seats = players;
      this.game = null; this.uc = null; this.cc = null; this.sk = null; this.dc = null; this.pf = null;
      this.nc = createNcGame(players.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, isHost: s.id === this.hostId, connected: true })), this.ncSettings, Date.now(), this.ncRecent);
      this.ncRecent = [...this.ncRecent, this.nc.seed].slice(-150);
      this.status = 'playing';
      this.touch();
      return null;
    }
    if (this.gameType === 'profiler') {
      const err = validatePf(players.length, this.pfSettings.mode);
      if (err) return err;
      this.seats = players;
      this.game = null; this.uc = null; this.cc = null; this.sk = null; this.dc = null;
      this.pf = createPfGame(players.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, isHost: s.id === this.hostId, connected: true })), this.pfSettings, Date.now(), this.pfRecent);
      this.pfRecent = [...this.pfRecent, this.pf.caseIdx].slice(-150);
      this.status = 'playing';
      this.touch();
      return null;
    }
    if (this.gameType === 'deepcover') {
      const err = validateDc(players.length);
      if (err) return err;
      this.seats = players;
      this.game = null;
      this.uc = null;
      this.cc = null;
      this.sk = null;
      this.dc = createDcGame(players.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, isHost: s.id === this.hostId, connected: true })), this.dcSettings, Date.now());
      this.status = 'playing';
      this.touch();
      return null;
    }
    if (this.gameType === 'sketch') {
      const err = validateSk(players.length);
      if (err) return err;
      this.seats = players;
      this.game = null;
      this.uc = null;
      this.cc = null;
      this.sk = createSkGame(players.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, isHost: s.id === this.hostId, connected: true })), this.skSettings, Date.now());
      this.status = 'playing';
      this.touch();
      return null;
    }
    if (this.gameType === 'coldcase') {
      const err = validateCc(players.length);
      if (err) return err;
      this.seats = players;
      this.game = null;
      this.uc = null;
      this.cc = createCcGame(players.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, isHost: s.id === this.hostId, connected: true })), this.ccSettings, Date.now());
      this.status = 'playing';
      this.touch();
      return null;
    }
    if (this.gameType === 'undercover') {
      this.ucSettings = this.effectiveUcSettings(players.length);
      const err = validateUc(this.ucSettings, players.length);
      if (err) return err;
      this.seats = players;
      this.game = null;
      this.uc = createUcGame(players.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, isHost: s.id === this.hostId, connected: true })), this.ucSettings, randomSeed(), Date.now());
      this.status = 'playing';
      this.touch();
      return null;
    }
    // the host may sit out and run the game: they keep their seat (to watch) but get no role
    const gm = !!this.settings.gmHost;
    const playing = gm ? players.filter((s) => s.id !== this.hostId) : players;
    if (playing.length < MIN_PLAYERS) return gm ? `Need at least ${MIN_PLAYERS} players besides the host.` : `Need at least ${MIN_PLAYERS} connected players.`;
    const err = validateRoles(this.settings, playing.length);
    if (err) return err;
    // Drop seats that are disconnected so they don't get roles.
    this.seats = players;
    const now = Date.now();
    this.uc = null;
    this.game = createGame(
      playing.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, isHost: s.id === this.hostId, connected: s.connected })),
      this.settings,
      randomSeed(),
      now
    );
    this.game.gmId = gm ? this.hostId : null;
    this.status = 'playing';
    this.touch();
    return null;
  }

  playAgain(by: string): string | null {
    if (by !== this.hostId) return 'Only the host can restart.';
    if (this.status !== 'ended') return 'Game is still running.';
    this.tutorial = false;
    this.game = null;
    this.uc = null;
    this.cc = null;
    this.sk = null;
    this.dc = null;
    this.pf = null;
    this.nc = null;
    this.status = 'lobby';
    this.lobbyChat = [];
    this.seats = this.seats.filter((s) => s.connected);
    // the watchers sit down for the new round
    const room = Math.max(0, MAX_ONLINE_PLAYERS - this.seats.length);
    this.seats.push(...this.spectators.filter((s) => s.connected).slice(0, room));
    this.spectators = [];
    this.touch();
    return null;
  }

  ackReveal(id: string) {
    if (!this.game) return;
    if (ackReveal(this.game, id)) this.touch();
  }

  nightAction(id: string, kind: NightActionKind, target: string | null | boolean | string[]): string | null {
    if (!this.game) return 'No game.';
    const err = submitNightAction(this.game, id, kind, target);
    if (!err) this.touch();
    return err;
  }

  vote(id: string, target: string | null): string | null {
    if (!this.game) return 'No game.';
    const err = castVote(this.game, id, target);
    if (!err) this.touch();
    return err;
  }

  judge(id: string, verdict: Verdict): string | null {
    if (!this.game) return 'No game.';
    const err = castJudgment(this.game, id, verdict);
    if (!err) this.touch();
    return err;
  }

  inspectClue(id: string, index: number): string | null {
    if (!this.game) return 'No game.';
    const err = inspectClue(this.game, id, index);
    if (!err) this.touch();
    return err;
  }

  lastWords(id: string, text: string): string | null {
    if (!this.game) return 'No game.';
    const err = submitLastWords(this.game, id, text, Date.now());
    if (!err) this.touch();
    return err;
  }

  chat(id: string, text: string, channel: ChatMessage['channel']): string | null {
    const s = this.seat(id);
    if (!s) return 'Not in room.';
    const clean = String(text ?? '').trim().slice(0, 280);
    if (!clean) return null;
    if (this.uc && this.status === 'playing') {
      const err = ucChat(this.uc, id, clean, Date.now());
      if (!err) this.touch();
      return err;
    }
    const g = this.game;
    if (!g || this.status !== 'playing') {
      // lobby/ended chat is public
      if (g) g.chat.push({ id: randomId(8), from: id, name: s.name, text: clean, channel: 'public', ts: Date.now() });
      else {
        this.lobbyChat.push({ id: randomId(8), from: id, name: s.name, text: clean, channel: 'public', ts: Date.now() });
        if (this.lobbyChat.length > 100) this.lobbyChat = this.lobbyChat.slice(-100);
      }
      this.touch();
      return null;
    }
    const err = postChat(g, id, clean, channel, Date.now());
    if (!err) this.touch();
    return err;
  }

  lobbyChat: GameState['chat'] = [];

  skipPhase(by: string): string | null {
    if (this.uc && this.status === 'playing') {
      if (by !== this.hostId) return 'Only the host can skip.';
      if (!['reveal', 'clues', 'discuss', 'result'].includes(this.uc.phase)) return 'This phase cannot be skipped.';
      ucAdvance(this.uc, Date.now());
      if (this.uc.phase === 'gameOver') this.ucEnd();
      this.touch();
      return null;
    }
    const g = this.game;
    if (!g) return 'No game.';
    if (by !== this.hostId) return 'Only the host can skip.';
    if (!['roleReveal', 'dayAnnounce', 'discussion', 'defense', 'voteResult'].includes(g.phase)) return 'This phase cannot be skipped.';
    this.step();
    return null;
  }

  // ------------------------------------------------------------------- tick
  /** Called frequently; applies timers and auto-advances. Returns true if state changed. */
  tick(now: number): boolean {
    // Lobby cleanup of long-disconnected seats
    if (this.status !== 'playing') {
      for (const s of [...this.seats]) {
        if (!s.connected && s.disconnectedAt && now - s.disconnectedAt > LOBBY_DISCONNECT_GRACE) this.removeSeat(s.id, 'timeout');
      }
    }
    if (this.sk && this.status === 'playing') {
      if (skTick(this.sk, now)) this.touch();
      if (this.sk.phase === 'gameOver') this.status = 'ended';
    }
    if (this.dc && this.status === 'playing') {
      if (dcTick(this.dc, now)) this.touch();
      if (this.dc.phase === 'gameOver') this.status = 'ended';
    }
    if (this.pf && this.status === 'playing') {
      if (pfTick(this.pf, now)) this.touch();
      if (this.pf.phase === 'gameOver') this.status = 'ended';
    }
    if (this.nc && this.status === 'playing') {
      if (ncTick(this.nc, now)) this.touch();
      if (this.nc.phase === 'gameOver') this.status = 'ended';
    }
    if (this.cc && this.status === 'playing') {
      if (ccTick(this.cc, now)) this.touch();
      if (this.cc.phase === 'gameOver') this.status = 'ended';
    }
    if (this.uc && this.status === 'playing') {
      if (ucTick(this.uc, now)) this.touch();
      if (this.uc.phase === 'gameOver') this.ucEnd();
    }
    const g = this.game;
    if (g && this.status === 'playing') {
      if (g.phase === 'gameOver') {
        this.finishGame();
      } else if (phaseComplete(g) || timerExpired(g, now)) {
        this.step();
      }
    }
    const d = this.dirty;
    this.dirty = false;
    return d;
  }

  private step() {
    const g = this.game!;
    const now = Date.now();
    const before = g.phase;
    advance(g, now);
    if (g.phase === 'night' && before !== 'night' && g.settings.mafiaChat) {
      addSystemChat(g, now, `Night ${g.day}. Agree on a target.`, 'mafia');
    }
    if (g.phase === 'gameOver') this.finishGame();
    this.touch();
  }

  private finishGame() {
    const g = this.game;
    if (!g || this.status !== 'playing') return;
    this.status = 'ended';
    const rec: MatchRecord = {
      id: g.id,
      mode: 'online',
      startedAt: g.startedAt ?? g.phaseStartedAt,
      endedAt: g.endedAt ?? Date.now(),
      days: g.day,
      winner: g.winner?.team ?? 'draw',
      roomCode: this.code,
      players: g.players.map((p) => ({ id: p.id, name: p.name, role: p.role, alive: p.alive, won: !!g.winner?.winners.includes(p.id) }))
    };
    this.onMatchEnd?.(rec);
    this.touch();
  }

  // ------------------------------------------------------------- broadcast
  touch() {
    this.dirty = true;
    this.lastActivity = Date.now();
  }

  view(forId: string): RoomView {
    const players: LobbyPlayerInfo[] = this.seats.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, fid: s.fid, luna: s.luna, clue: s.clue, board: s.board, best: s.best, isHost: s.id === this.hostId, connected: s.connected }));
    const game = this.game ? buildView(this.game, forId) : null;
    const spectators: LobbyPlayerInfo[] = this.spectators.filter((s) => s.connected).map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, fid: s.fid, isHost: false, connected: true }));
    return {
      spectators,
      spectating: !!this.spectator(forId),
      gameType: this.gameType,
      ucSettings: this.effectiveUcSettings(),
      uc: this.uc ? buildUcView(this.uc, forId) : null,
      ucScores: this.ucScores,
      ccSettings: this.ccSettings,
      cc: this.cc ? buildCcView(this.cc, forId) : null,
      skSettings: this.skSettings,
      sk: this.sk ? buildSkView(this.sk, forId) : null,
      dcSettings: this.dcSettings,
      dc: this.dc ? buildDcView(this.dc, forId) : null,
      pfSettings: this.pfSettings,
      pf: this.pf ? buildPfView(this.pf, forId) : null,
      ncSettings: this.ncSettings,
      nc: this.nc ? buildNcView(this.nc, forId) : null,
      chat: this.lobbyChat,
      code: this.code,
      isPublic: this.isPublic,
      hostId: this.hostId,
      status: this.status,
      tutorial: this.tutorial,
      players,
      settings: this.settings,
      game,
      serverNow: Date.now(),
      maxPlayers: this.gameType === 'deepcover' ? DC_MAX_PLAYERS : this.gameType === 'profiler' ? PF_MAX_PLAYERS : this.gameType === 'cipher' ? NC_MAX_PLAYERS : MAX_ONLINE_PLAYERS
    };
  }

  broadcast() {
    for (const s of [...this.seats, ...this.spectators]) {
      if (s.socket && s.connected) send(s.socket, { t: 'room', room: this.view(s.id) });
    }
  }

  systemToast(text: string, kind: 'info' | 'warn' | 'success', except?: string) {
    for (const s of [...this.seats, ...this.spectators]) {
      if (s.socket && s.connected && s.id !== except) send(s.socket, { t: 'toast', text, kind });
    }
  }

  get isEmpty() {
    return this.seats.length === 0 || this.seats.every((s) => !s.connected && s.disconnectedAt && Date.now() - s.disconnectedAt > 10 * 60_000);
  }

  get publicInfo() {
    const host = this.seat(this.hostId);
    return { code: this.code, hostName: host?.name ?? 'Host', players: this.seats.length, maxPlayers: MAX_ONLINE_PLAYERS, theme: this.settings.theme };
  }
}

export function send(ws: WebSocket, msg: S2C) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

export { teamOf };
