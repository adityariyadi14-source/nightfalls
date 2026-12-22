/** Bump on every release: host and guests must run the same game rules. */
export const GAME_VERSION = 270;
/** How the version is shown to players: 151 reads as 15.1. */
export const VERSION_LABEL = `${Math.floor(GAME_VERSION / 10)}.${GAME_VERSION % 10}`;

import type { ChatMessage, ClientView, GameSettings, RoleId, Team } from '../engine/types';
import type { NightActionKind } from '../engine/game';
import type { UcSettings, UcView } from '../undercover/engine';
import type { CcAnswer, CcKind, CcSettings, CcView } from '../coldcase/engine';
import type { SkSettings, SkStroke, SkView } from '../sketch/engine';
import type { DcSettings, DcView } from '../deepcover/multi';
import type { PfSettings, PfView } from '../profiler/multi';

import type { NcAction, NcSettings, NcView } from '../wordgrid/multi';

export type GameType = 'mafia' | 'undercover' | 'coldcase' | 'sketch' | 'deepcover' | 'profiler' | 'cipher';
export type { NcAction };
import type { PfAction } from '../profiler/multi';
export type { PfAction };
export type DcAction = { a: 'guess'; text: string; ai?: { name: string; tier: number } | null } | { a: 'checking'; off?: boolean } | { a: 'emote'; e: string } | { a: 'skin'; skin: string } | { a: 'next' };
export type SkAction = { a: 'choose'; index: number } | { a: 'stroke'; stroke: SkStroke } | { a: 'undo' } | { a: 'clear' } | { a: 'guess'; text: string };
export type CcAction = { a: 'set'; kind: CcKind; secret: string; hint?: string } | { a: 'ask'; text: string } | { a: 'answer'; answer: CcAnswer } | { a: 'guess'; text: string } | { a: 'accept' } | { a: 'giveup' } | { a: 'next' } | { a: 'pass' };
export type UcAction = { a: 'ack' } | { a: 'clue'; text: string } | { a: 'vote'; target: string | null } | { a: 'guess'; text: string };

export interface LobbyPlayerInfo {
  id: string;
  name: string;
  avatar: number;
  isHost: boolean;
  connected: boolean;
  photo?: string;
  frame?: string;
  /** the player's public friend id, so others can add them as a friend */
  fid?: string;
  /** the Luna skin they wear and their highest Deep Cover Daily (shown in the Deep Cover lobby) */
  luna?: string;
  /** the Profiler clue card skin they wear, so the Profiler lobby can dress their seat */
  clue?: string;
  /** the Night Cipher board set they wear (shown with the winner's results) */
  board?: string;
  best?: number;
}

export type RoomStatus = 'lobby' | 'playing' | 'ended';

export interface RoomView {
  code: string;
  isPublic: boolean;
  hostId: string;
  status: RoomStatus;
  /** Mafia: the host is showing the tutorial video; everyone else waits */
  tutorial?: boolean;
  players: LobbyPlayerInfo[];
  /** watching a Mafia game that was already running when they came */
  spectators?: LobbyPlayerInfo[];
  /** this view is for a spectator */
  spectating?: boolean;
  settings: GameSettings;
  game: ClientView | null;
  /** which of the two games this room plays */
  gameType: GameType;
  ucSettings: UcSettings;
  uc: UcView | null;
  /** Undercover points for this room */
  ucScores: Record<string, number>;
  ccSettings: CcSettings;
  cc: CcView | null;
  skSettings: SkSettings;
  sk: SkView | null;
  dcSettings: DcSettings;
  dc: DcView | null;
  pfSettings: PfSettings;
  pf: PfView | null;
  ncSettings: NcSettings;
  nc: NcView | null;
  /** Lobby chat (before a game exists). */
  chat: ChatMessage[];
  serverNow: number;
  maxPlayers: number;
}

export interface PublicRoomInfo {
  code: string;
  hostName: string;
  players: number;
  maxPlayers: number;
  theme: string;
}

export interface MatchPlayerRecord {
  id: string;
  name: string;
  role: RoleId;
  alive: boolean;
  won: boolean;
}

export interface MatchRecord {
  id: string;
  mode: 'online' | 'local';
  startedAt: number;
  endedAt: number;
  days: number;
  winner: Team | 'draw';
  players: MatchPlayerRecord[];
  roomCode?: string;
}

export type C2S =
  | { t: 'hello'; guestId: string | null; secret: string | null; name: string; avatar: number; photo?: string | null; frame?: string | null; fid?: string | null; luna?: string | null; clue?: string | null; board?: string | null; best?: number | null; v?: number }
  | { t: 'createRoom'; isPublic: boolean; settings?: Partial<GameSettings> }
  | { t: 'joinRoom'; code: string }
  | { t: 'quickJoin' }
  | { t: 'listRooms' }
  | { t: 'leaveRoom' }
  | { t: 'updateSettings'; settings: Partial<GameSettings> }
  | { t: 'setGameType'; gameType: GameType }
  | { t: 'updateUcSettings'; settings: Partial<UcSettings> }
  | { t: 'uc'; action: UcAction }
  | { t: 'updateCcSettings'; settings: Partial<CcSettings> }
  | { t: 'cc'; action: CcAction }
  | { t: 'updateSkSettings'; settings: Partial<SkSettings> }
  | { t: 'sk'; action: SkAction }
  | { t: 'updateDcSettings'; settings: Partial<DcSettings> }
  | { t: 'dc'; action: DcAction }
  | { t: 'updatePfSettings'; settings: Partial<PfSettings> }
  | { t: 'pf'; action: PfAction }
  | { t: 'updateNcSettings'; settings: Partial<NcSettings> }
  | { t: 'nc'; action: NcAction }
  | { t: 'updateProfile'; name: string; avatar: number; photo?: string | null; frame?: string | null; fid?: string | null; luna?: string | null; clue?: string | null; board?: string | null; best?: number | null }
  | { t: 'kick'; playerId: string }
  | { t: 'startGame' }
  | { t: 'tutorial'; on: boolean }
  | { t: 'ackReveal' }
  | { t: 'nightAction'; kind: NightActionKind; target: string | null | boolean | string[] }
  | { t: 'vote'; target: string | null }
  | { t: 'judge'; verdict: 'guilty' | 'innocent' | 'abstain' }
  | { t: 'lastWords'; text: string }
  | { t: 'chat'; text: string; channel: 'public' | 'mafia' | 'dead' | 'lovers' }
  | { t: 'inspectClue'; index: number }
  | { t: 'skipPhase' }
  | { t: 'playAgain' }
  | { t: 'getHistory' }
  | { t: 'register'; username: string; password: string }
  | { t: 'login'; username: string; password: string }
  | { t: 'logout' }
  | { t: 'ping'; ts: number };

export type S2C =
  | { t: 'backup'; room: unknown; order: string[] }
  | { t: 'welcome'; guestId: string; secret: string; roomCode: string | null; username: string | null; v?: number }
  | { t: 'account'; username: string | null; guestId: string; secret: string; name?: string; avatar?: number }
  | { t: 'room'; room: RoomView }
  | { t: 'left' }
  | { t: 'error'; message: string }
  | { t: 'rooms'; rooms: PublicRoomInfo[] }
  | { t: 'history'; matches: MatchRecord[] }
  | { t: 'toast'; text: string; kind: 'info' | 'warn' | 'success' }
  | { t: 'pong'; ts: number; now: number };

/** A friend id: lowercase letters and digits. */
export const cleanFid = (v: unknown): string | undefined => (typeof v === 'string' && /^[a-z0-9]{8,16}$/.test(v) ? v : undefined);
