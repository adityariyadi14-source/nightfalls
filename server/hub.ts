/**
 * What every place that runs a room shares: the in-browser host (src/client/online/p2p.ts) and the room
 * server on Cloudflare (worker/src/rooms.ts, one Durable Object per room). Cleaning what players send,
 * saving a room and bringing it back, and handing a player's action to the room.
 */
import type { WebSocket } from 'ws';
import { Room, type Client } from './room';
import type { GameSettings } from '../src/engine';
import type { C2S } from '../src/shared/protocol';
import { cleanFid } from '../src/shared/protocol';

export const cleanName = (n: unknown) => String(n ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 18) || 'Player';
export const cleanPhoto = (p: unknown) => (typeof p === 'string' && p.length <= 24000 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : undefined);
/** Frame ids are short slugs from the cosmetics catalog. */
export function cleanFrame(v: unknown): string | undefined {
  return typeof v === 'string' && /^(?=.)([a-z0-9-]{1,24}(@[1-3])?(#[1-6])?)?(~[a-z0-9-]{1,24}(#[1-6])?)?(\^[a-z0-9-]{1,24}(#[1-6])?)?$/.test(v) ? v : undefined;
}
/** a Luna skin id and a Deep Cover height, as a phone reports them */
export const cleanLuna = (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]{1,32}$/.test(v) ? v : undefined);
export const cleanBest = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v), 9_999_999) : undefined);
export const cleanAvatar = (a: unknown) => Math.max(0, Math.min(23, Number(a) || 0));
export const cleanGuestId = (g: unknown) => (typeof g === 'string' && /^[a-z0-9]{6,24}$/.test(g) ? g : null);

/** A player's connection, from a hello message. */
export function clientFrom(ws: unknown, guestId: string, msg: Extract<C2S, { t: 'hello' }>): Client {
  return { ws: ws as WebSocket, guestId, name: cleanName(msg.name), avatar: cleanAvatar(msg.avatar), photo: cleanPhoto(msg.photo), frame: cleanFrame(msg.frame), fid: cleanFid(msg.fid), luna: cleanLuna(msg.luna), clue: cleanLuna(msg.clue), board: cleanLuna(msg.board), best: cleanBest(msg.best), roomCode: null, alive: true };
}

/** Everything needed to bring a room back after a reload, a new host or a server restart. */
export interface SavedRoom {
  code: string;
  hostId: string;
  status: Room['status'];
  settings: GameSettings;
  game: Room['game'];
  gameType?: Room['gameType'];
  ucSettings?: Room['ucSettings'];
  ucAuto?: boolean;
  ucScores?: Record<string, number>;
  ucScoredGame?: string | null;
  uc?: Room['uc'];
  ccSettings?: Room['ccSettings'];
  cc?: Room['cc'];
  skSettings?: Room['skSettings'];
  sk?: Room['sk'];
  dcSettings?: Room['dcSettings'];
  dc?: Room['dc'];
  pfSettings?: Room['pfSettings'];
  pf?: Room['pf'];
  pfRecent?: number[];
  ncSettings?: Room['ncSettings'];
  nc?: Room['nc'];
  ncRecent?: number[];
  lobbyChat: Room['lobbyChat'];
  seats: { id: string; name: string; avatar: number; photo?: string; frame?: string; fid?: string }[];
  savedAt: number;
}

export function snapshotRoom(r: Room): SavedRoom {
  return { code: r.code, hostId: r.hostId, status: r.status, settings: r.settings, game: r.game, gameType: r.gameType, ucSettings: r.ucSettings, ucAuto: r.ucAuto, ucScores: r.ucScores, ucScoredGame: r.ucScoredGame, uc: r.uc, ccSettings: r.ccSettings, cc: r.cc, skSettings: r.skSettings, sk: r.sk, dcSettings: r.dcSettings, dc: r.dc, pfSettings: r.pfSettings, pf: r.pf, pfRecent: r.pfRecent, ncSettings: r.ncSettings, nc: r.nc, ncRecent: r.ncRecent, lobbyChat: r.lobbyChat, seats: r.seats.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, fid: s.fid, luna: s.luna, clue: s.clue, board: s.board, best: s.best })), savedAt: Date.now() };
}

/** Pours a saved room back into a fresh Room; everyone starts as disconnected until they say hello. */
export function restoreRoom(room: Room, saved: SavedRoom, hostId = saved.hostId) {
  Object.assign(room, {
    status: saved.status,
    hostId: saved.hostId,
    settings: saved.settings,
    game: saved.game,
    gameType: saved.gameType ?? 'mafia',
    ucSettings: saved.ucSettings ?? room.ucSettings,
    ucAuto: saved.ucAuto ?? true,
    ucScores: saved.ucScores ?? {},
    ucScoredGame: saved.ucScoredGame ?? null,
    uc: saved.uc ?? null,
    ccSettings: saved.ccSettings ?? room.ccSettings,
    cc: saved.cc ?? null,
    skSettings: saved.skSettings ?? room.skSettings,
    sk: saved.sk ?? null,
    dcSettings: saved.dcSettings ?? room.dcSettings,
    dc: saved.dc ?? null,
    pfSettings: saved.pfSettings ?? room.pfSettings,
    pf: saved.pf ?? null,
    pfRecent: saved.pfRecent ?? [],
    ncSettings: saved.ncSettings ?? room.ncSettings,
    nc: saved.nc ?? null,
    ncRecent: saved.ncRecent ?? [],
    lobbyChat: saved.lobbyChat ?? [],
    seats: saved.seats.map((s) => ({ ...s, connected: false, socket: null, disconnectedAt: Date.now() }))
  });
  for (const g of [room.game, room.uc, room.cc, room.sk, room.dc, room.pf, room.nc]) g?.players.forEach((p) => (p.connected = false));
  if (saved.hostId !== hostId) {
    // taking over someone else's room
    room.hostId = hostId;
    for (const g of [room.game, room.uc, room.cc, room.sk, room.dc, room.pf, room.nc]) g?.players.forEach((p) => ((p as { isHost?: boolean }).isHost = p.id === hostId));
  }
}

/**
 * A player's action inside the room. Returns the room's error message, null when it went through, or
 * undefined when the message is not a room action (hello, ping, join and leave are handled by the caller).
 */
export function roomAction(room: Room, c: Client, msg: C2S): string | null | undefined {
  switch (msg.t) {
    case 'updateProfile':
      c.name = cleanName(msg.name);
      c.avatar = cleanAvatar(msg.avatar);
      c.photo = cleanPhoto(msg.photo);
      c.frame = cleanFrame(msg.frame);
      c.fid = cleanFid(msg.fid) ?? c.fid;
      c.luna = cleanLuna(msg.luna) ?? c.luna;
      c.clue = cleanLuna(msg.clue) ?? c.clue;
      c.board = cleanLuna(msg.board) ?? c.board;
      c.best = cleanBest(msg.best) ?? c.best;
      room.updateProfile(c.guestId, c.name, c.avatar, c.photo, c.frame, c.fid, { luna: c.luna, clue: c.clue, board: c.board, best: c.best });
      return null;
    case 'updateSettings': return room.updateSettings(c.guestId, msg.settings ?? {});
    case 'kick': return room.kick(c.guestId, String(msg.playerId));
    case 'startGame': return room.startGame(c.guestId);
    case 'tutorial': return room.showTutorial(c.guestId, !!msg.on);
    case 'ackReveal': room.ackReveal(c.guestId); return null;
    case 'nightAction': return room.nightAction(c.guestId, msg.kind, msg.target);
    case 'vote': return room.vote(c.guestId, msg.target === null ? null : String(msg.target));
    case 'judge': return room.judge(c.guestId, msg.verdict);
    case 'inspectClue': return room.inspectClue(c.guestId, Number(msg.index));
    case 'lastWords': return room.lastWords(c.guestId, String(msg.text ?? ''));
    case 'chat': return room.chat(c.guestId, msg.text, msg.channel);
    case 'skipPhase': return room.skipPhase(c.guestId);
    case 'playAgain': return room.playAgain(c.guestId);
    case 'setGameType': return room.setGameType(c.guestId, msg.gameType);
    case 'updateUcSettings': return room.updateUcSettings(c.guestId, msg.settings ?? {});
    case 'uc': return room.ucAction(c.guestId, msg.action);
    case 'updateCcSettings': return room.updateCcSettings(c.guestId, msg.settings ?? {});
    case 'cc': return room.ccAction(c.guestId, msg.action);
    case 'updateSkSettings': return room.updateSkSettings(c.guestId, msg.settings ?? {});
    case 'sk': return room.skAction(c.guestId, msg.action);
    case 'updateDcSettings': return room.updateDcSettings(c.guestId, msg.settings ?? {});
    case 'dc': return room.dcAction(c.guestId, msg.action);
    case 'updatePfSettings': return room.updatePfSettings(c.guestId, msg.settings ?? {});
    case 'pf': return room.pfAction(c.guestId, msg.action);
    case 'updateNcSettings': return room.updateNcSettings(c.guestId, msg.settings ?? {});
    case 'nc': return room.ncAction(c.guestId, msg.action);
    default: return undefined;
  }
}
