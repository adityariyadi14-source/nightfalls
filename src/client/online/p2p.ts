/**
 * Peer-to-peer rooms for the single-file build: no game server needed.
 *
 * The host's browser runs the same authoritative Room logic as the Node server (server/room.ts),
 * and other devices connect to it over WebRTC data channels, brokered by the free PeerJS
 * signalling service. Every device speaks the same C2S/S2C protocol as the server build, so the
 * rest of the client does not know the difference.
 */
import Peer, { type DataConnection, type PeerOptions } from 'peerjs';
import type { WebSocket } from 'ws';
import { Room, send as roomSend, type Client } from '../../../server/room';
import { randomId, roomCode } from '../../engine';
import type { GameSettings } from '../../engine';
import type { C2S, S2C } from '../../shared/protocol';
import { GAME_VERSION, cleanFid } from '../../shared/protocol';
import { safeStorage } from '../lib/env';
import { DEEPCOVER_API } from '../../shared/config';

export const PEER_PREFIX = 'nightfall-v1-';
const CONNECT_HELP = 'Could not reach the connection service. Open the game from its website link in Safari or Chrome (not a file preview), check your internet, and try again.';

/** File previews and in-app viewers often block the connections peer rooms need. */
export const canUsePeerRooms = () => typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
const HOST_SAVE_KEY = 'nightfall.p2p.host.v1';
const LAST_KEY = 'nightfall.p2p.last.v1';

export const ICE_SERVERS: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
  {
    urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'],
    username: 'openrelayproject',
    credential: 'openrelayproject'
  }
];

/* Our own relay (Cloudflare TURN, handed out by the Worker as short-lived logins). The free public relays
 * above are often full or down, and then two phones on different networks (mobile data, a strict router)
 * cannot reach each other at all: only players on the same Wi-Fi could. With our relay every pair can.
 * Fetched once and kept until shortly before the login expires; if the Worker cannot be reached, the
 * public list is used as before. */
let ownIce: { servers: RTCIceServer[]; until: number } | null = null;
let iceLoading: Promise<void> | null = null;
const customServer = () => { try { return !!safeStorage.get('nightfall.peerServer'); } catch { return false; } };
export function primeIce(waitMs = 2500): Promise<void> {
  if (!DEEPCOVER_API || customServer() || typeof fetch === 'undefined') return Promise.resolve();
  if (ownIce && ownIce.until > Date.now()) return Promise.resolve();
  if (!iceLoading) {
    iceLoading = (async () => {
      try {
        const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const kill = setTimeout(() => ctl?.abort(), 6000);
        const r = await fetch(`${DEEPCOVER_API}/turn`, { signal: ctl?.signal });
        clearTimeout(kill);
        if (!r.ok) return;
        const j = (await r.json()) as { iceServers?: RTCIceServer[]; ttl?: number };
        if (Array.isArray(j.iceServers) && j.iceServers.length) ownIce = { servers: j.iceServers, until: Date.now() + Math.max(60, (j.ttl ?? 3600) - 600) * 1000 };
      } catch { /* offline or blocked: the public relays still work */ } finally { iceLoading = null; }
    })();
  }
  return Promise.race([iceLoading, new Promise<void>((r) => setTimeout(r, waitMs))]);
}

/** Optional custom signalling server (used by tests; power users can point at their own). */
export function peerOptions(): PeerOptions {
  const own = ownIce && ownIce.until > Date.now() ? ownIce.servers : [];
  const base: PeerOptions = {
    // STUN finds a direct path; TURN relays traffic when phones are on different networks
    // (mobile data, strict routers), which is what makes far-apart players able to connect.
    config: { iceServers: [...own, ...ICE_SERVERS] },
    debug: 0
  };
  try {
    const custom = JSON.parse(safeStorage.get('nightfall.peerServer') ?? 'null');
    if (custom && typeof custom === 'object') return { ...base, ...custom };
  } catch { /* ignore */ }
  return base;
}

/** Socket-shaped wrapper so the server's Room class can talk to a data channel or a loopback. */
interface FakeSocket {
  readyState: number;
  OPEN: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

function makeSocket(deliver: (data: string) => void, onClose: () => void): FakeSocket {
  const s: FakeSocket = {
    readyState: 1,
    OPEN: 1,
    send: (data) => {
      if (s.readyState === 1) deliver(data);
    },
    close: () => {
      if (s.readyState !== 1) return;
      s.readyState = 3;
      onClose();
    }
  };
  return s;
}

const cleanName = (n: unknown) => String(n ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 18) || 'Player';
const cleanPhoto = (p: unknown) => (typeof p === 'string' && p.length <= 24000 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : undefined);

/** The host's in-browser game server: one room, many connections. */
export class HostServer {
  room: Room;
  private clients = new Map<FakeSocket, Client>();
  private lastSeen = new Map<FakeSocket, number>();
  private timer: ReturnType<typeof setInterval>;
  private loopback: FakeSocket | null = null;

  constructor(code: string, hostId: string, settings: Partial<GameSettings> | undefined, restore?: SavedRoom) {
    this.room = new Room(code, false, hostId, settings);
    if (restore) {
      Object.assign(this.room, {
        status: restore.status,
        hostId: restore.hostId,
        settings: restore.settings,
        game: restore.game,
        gameType: restore.gameType ?? 'mafia',
        ucSettings: restore.ucSettings ?? this.room.ucSettings,
        ucAuto: restore.ucAuto ?? true,
        ucScores: restore.ucScores ?? {},
        ucScoredGame: restore.ucScoredGame ?? null,
        uc: restore.uc ?? null,
        ccSettings: restore.ccSettings ?? this.room.ccSettings,
        cc: restore.cc ?? null,
        skSettings: restore.skSettings ?? this.room.skSettings,
        sk: restore.sk ?? null,
        dcSettings: restore.dcSettings ?? this.room.dcSettings,
        dc: restore.dc ?? null,
        alSettings: restore.alSettings ?? this.room.alSettings,
        al: restore.al ?? null,
        lobbyChat: restore.lobbyChat ?? [],
        seats: restore.seats.map((s) => ({ ...s, connected: false, socket: null, disconnectedAt: Date.now() }))
      });
      this.room.game?.players.forEach((p) => (p.connected = false));
      this.room.uc?.players.forEach((p) => (p.connected = false));
      this.room.cc?.players.forEach((p) => (p.connected = false));
      this.room.sk?.players.forEach((p) => (p.connected = false));
      this.room.dc?.players.forEach((p) => (p.connected = false));
      this.room.al?.players.forEach((p) => (p.connected = false));
      if (restore.hostId !== hostId) {
        // taking over someone else's room
        this.room.hostId = hostId;
        this.room.game?.players.forEach((p) => (p.isHost = p.id === hostId));
        this.room.uc?.players.forEach((p) => (p.isHost = p.id === hostId));
        this.room.cc?.players.forEach((p) => (p.isHost = p.id === hostId));
        this.room.sk?.players.forEach((p) => (p.isHost = p.id === hostId));
        this.room.dc?.players.forEach((p) => (p.isHost = p.id === hostId));
        this.room.al?.players.forEach((p) => (p.isHost = p.id === hostId));
      }
    }
    this.timer = setInterval(() => {
      // a device that vanished (closed tab, phone asleep) stops pinging: free its seat's socket
      const now = Date.now();
      for (const [sock, at] of this.lastSeen) {
        if (sock !== this.loopback && now - at > 10_000) {
          this.lastSeen.delete(sock);
          sock.close();
          this.detach(sock);
        }
      }
      const changed = this.room.tick(Date.now());
      if (changed) {
        this.room.broadcast();
        this.save();
      }
    }, 500);
  }

  private save() {
    const r = this.room;
    const data: SavedRoom = {
      code: r.code,
      hostId: r.hostId,
      status: r.status,
      settings: r.settings,
      game: r.game,
      gameType: r.gameType,
      ucSettings: r.ucSettings,
      ucAuto: r.ucAuto,
      ucScores: r.ucScores,
      ucScoredGame: r.ucScoredGame,
      uc: r.uc,
      ccSettings: r.ccSettings,
      cc: r.cc,
      skSettings: r.skSettings,
      sk: r.sk,
      dcSettings: r.dcSettings,
      dc: r.dc,
      alSettings: r.alSettings,
      al: r.al,
      lobbyChat: r.lobbyChat,
      seats: r.seats.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, fid: s.fid })),
      savedAt: Date.now()
    };
    safeStorage.set(HOST_SAVE_KEY, JSON.stringify(data));
    this.backup(data);
  }

  private lastBackup = 0;
  private backupTimer: ReturnType<typeof setTimeout> | null = null;
  /** Keep the next few players ready to take over the room if this device disappears. */
  private backup(data: SavedRoom) {
    const wait = 1200 - (Date.now() - this.lastBackup);
    if (wait > 0) {
      if (!this.backupTimer) this.backupTimer = setTimeout(() => { this.backupTimer = null; this.backup(this.snapshot()); }, wait);
      return;
    }
    this.lastBackup = Date.now();
    const order = this.room.seats.filter((s) => s.id !== this.room.hostId && s.connected && s.socket).map((s) => s.id).slice(0, 3);
    for (const id of order) {
      const seat = this.room.seat(id);
      if (seat?.socket) roomSend(seat.socket, { t: 'backup', room: data, order });
    }
  }

  private snapshot(): SavedRoom {
    const r = this.room;
    return { code: r.code, hostId: r.hostId, status: r.status, settings: r.settings, game: r.game, gameType: r.gameType, ucSettings: r.ucSettings, ucAuto: r.ucAuto, ucScores: r.ucScores, ucScoredGame: r.ucScoredGame, uc: r.uc, ccSettings: r.ccSettings, cc: r.cc, skSettings: r.skSettings, sk: r.sk, dcSettings: r.dcSettings, dc: r.dc, alSettings: r.alSettings, al: r.al, lobbyChat: r.lobbyChat, seats: r.seats.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar, photo: s.photo, frame: s.frame, fid: s.fid })), savedAt: Date.now() };
  }

  attach(sock: FakeSocket, loopback = false) {
    if (loopback) this.loopback = sock;
    this.lastSeen.set(sock, Date.now());
  }

  detach(sock: FakeSocket) {
    const c = this.clients.get(sock);
    this.clients.delete(sock);
    if (c && this.room.member(c.guestId)?.socket === (sock as unknown as WebSocket)) {
      this.room.markDisconnected(c.guestId);
      this.room.broadcast();
    }
  }

  receive(sock: FakeSocket, msg: C2S) {
    this.lastSeen.set(sock, Date.now());
    const ws = sock as unknown as WebSocket;
    const reply = (m: S2C) => roomSend(ws, m);
    const fail = (message: string) => reply({ t: 'error', message });
    if (msg.t === 'hello') {
      const guestId = typeof msg.guestId === 'string' && /^[a-z0-9]{6,24}$/.test(msg.guestId) ? msg.guestId : randomId(12);
      const client: Client = { ws, guestId, name: cleanName(msg.name), avatar: Math.max(0, Math.min(23, Number(msg.avatar) || 0)), photo: cleanPhoto(msg.photo), frame: cleanFrame(msg.frame), fid: cleanFid(msg.fid), roomCode: null, alive: true };
      this.clients.set(sock, client);
      const seated = !!this.room.member(guestId);
      reply({ t: 'welcome', guestId, secret: 'p2p', roomCode: seated ? this.room.code : null, username: null, v: GAME_VERSION });
      if ((msg.v ?? 0) !== GAME_VERSION) this.room.systemToast(`${client.name} is on a different game version. Everyone should refresh the link before playing.`, 'warn');
      if (seated) {
        this.room.reconnect(client);
        client.roomCode = this.room.code;
        this.room.systemToast(`${client.name} reconnected.`, 'success', guestId);
        this.room.broadcast();
      }
      return;
    }
    const c = this.clients.get(sock);
    if (!c) return fail('Say hello first.');
    const room = this.room;
    let err: string | null = null;
    switch (msg.t) {
      case 'ping':
        reply({ t: 'pong', ts: msg.ts, now: Date.now() });
        return;
      case 'createRoom':
      case 'joinRoom': {
        if (msg.t === 'joinRoom' && String(msg.code ?? '').toUpperCase() !== room.code) return fail('Room not found. Check the code and try again.');
        err = room.addPlayer(c);
        if (!err) c.roomCode = room.code;
        break;
      }
      case 'leaveRoom':
        room.removeSeat(c.guestId, 'left');
        reply({ t: 'left' });
        break;
      case 'updateProfile':
        c.name = cleanName(msg.name);
        c.avatar = Math.max(0, Math.min(23, Number(msg.avatar) || 0));
        c.photo = cleanPhoto(msg.photo);
        c.frame = cleanFrame(msg.frame);
        c.fid = cleanFid(msg.fid) ?? c.fid;
        room.updateProfile(c.guestId, c.name, c.avatar, c.photo, c.frame, c.fid);
        break;
      case 'updateSettings': err = room.updateSettings(c.guestId, msg.settings ?? {}); break;
      case 'kick': err = room.kick(c.guestId, String(msg.playerId)); break;
      case 'startGame': err = room.startGame(c.guestId); break;
      case 'tutorial': err = room.showTutorial(c.guestId, !!msg.on); break;
      case 'ackReveal': room.ackReveal(c.guestId); break;
      case 'nightAction': err = room.nightAction(c.guestId, msg.kind, msg.target); break;
      case 'vote': err = room.vote(c.guestId, msg.target === null ? null : String(msg.target)); break;
      case 'judge': err = room.judge(c.guestId, msg.verdict); break;
      case 'inspectClue': err = room.inspectClue(c.guestId, Number(msg.index)); break;
      case 'lastWords': err = room.lastWords(c.guestId, String(msg.text ?? '')); break;
      case 'chat': err = room.chat(c.guestId, msg.text, msg.channel); break;
      case 'skipPhase': err = room.skipPhase(c.guestId); break;
      case 'playAgain': err = room.playAgain(c.guestId); break;
      case 'setGameType': err = room.setGameType(c.guestId, msg.gameType); break;
      case 'updateUcSettings': err = room.updateUcSettings(c.guestId, msg.settings ?? {}); break;
      case 'uc': err = room.ucAction(c.guestId, msg.action); break;
      case 'updateCcSettings': err = room.updateCcSettings(c.guestId, msg.settings ?? {}); break;
      case 'cc': err = room.ccAction(c.guestId, msg.action); break;
      case 'updateSkSettings': err = room.updateSkSettings(c.guestId, msg.settings ?? {}); break;
      case 'sk': err = room.skAction(c.guestId, msg.action); break;
      case 'updateDcSettings': err = room.updateDcSettings(c.guestId, msg.settings ?? {}); break;
      case 'dc': err = room.dcAction(c.guestId, msg.action); break;
      case 'updateAlSettings': err = room.updateAlSettings(c.guestId, msg.settings ?? {}); break;
      case 'al': err = room.alAction(c.guestId, msg.action); break;
      default:
        return fail('This needs the online server version of Nightfall.');
    }
    if (err) fail(err);
    room.tick(Date.now());
    room.broadcast();
    this.save();
  }

  /** Host closed the room: tell everyone and stop. */
  shutdown() {
    clearInterval(this.timer);
    this.lastSeen.clear();
    for (const s of this.room.seats) {
      if (s.socket && s.id !== this.room.hostId) {
        roomSend(s.socket, { t: 'toast', text: 'The host closed the room.', kind: 'warn' });
        roomSend(s.socket, { t: 'left' });
      }
    }
    safeStorage.remove(HOST_SAVE_KEY);
  }
}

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
  alSettings?: Room['alSettings'];
  al?: Room['al'];
  lobbyChat: Room['lobbyChat'];
  seats: { id: string; name: string; avatar: number; photo?: string; frame?: string; fid?: string }[];
  savedAt: number;
}

// ------------------------------------------------------------------ links

/** What socket.ts talks to: either the host loopback or a data channel to the host. */
export interface Link {
  send(msg: C2S): void;
  close(): void;
}

interface LinkHandlers {
  /** guest: the host's peer id is gone from the connection service (count of checks so far) */
  onHostGone?: (checks: number) => void;
  /** host: another device now holds this room code */
  onReplaced?: (code: string) => void;
  onMessage(msg: S2C): void;
  onStatus(status: 'connecting' | 'online' | 'offline'): void;
  onFatal(message: string): void;
}

let hostPeer: Peer | null = null;
let hostServer: HostServer | null = null;

export const isHosting = () => !!hostServer;

export function saveLast(code: string, role: 'host' | 'guest') {
  safeStorage.set(LAST_KEY, JSON.stringify({ code, role, at: Date.now() }));
}
export function clearLast() {
  safeStorage.remove(LAST_KEY);
}
export function loadLast(): { code: string; role: 'host' | 'guest' } | null {
  try {
    const v = JSON.parse(safeStorage.get(LAST_KEY) ?? 'null');
    return v && Date.now() - v.at < 3 * 3600_000 ? v : null;
  } catch {
    return null;
  }
}
export function loadSavedHost(): SavedRoom | null {
  try {
    const v = JSON.parse(safeStorage.get(HOST_SAVE_KEY) ?? 'null') as SavedRoom | null;
    return v && Date.now() - v.savedAt < 3 * 3600_000 ? v : null;
  } catch {
    return null;
  }
}

/**
 * Start hosting. Registers the room code with the signalling service, then returns a loopback
 * link for the host's own client. Restores a saved room after a reload.
 */
export function startHost(hostId: string, settings: Partial<GameSettings> | undefined, h: LinkHandlers, restore?: SavedRoom, opts: { takeover?: boolean } = {}): Promise<{ code: string; link: Link }> {
  stopHost();
  return new Promise((resolve) => {
    let attempts = 0;
    const tryCode = (code: string) => {
      attempts++;
      h.onStatus('connecting');
      const peer = new Peer(PEER_PREFIX + code, peerOptions());
      // never wait forever on the signalling service
      const giveUp = setTimeout(() => {
        if (hostServer || peer.destroyed) return;
        peer.destroy();
        if (attempts < 3 || (opts.takeover && attempts < 25)) return tryCode(code); // slow network: try again before giving up
        h.onStatus('offline');
        h.onFatal(CONNECT_HELP);
      }, 12_000);
      peer.on('open', () => {
        clearTimeout(giveUp);
        hostPeer = peer;
        hostServer = new HostServer(code, hostId, settings, restore);
        const server = hostServer;
        peer.on('connection', (conn: DataConnection) => {
          conn.on('open', () => {
            const sock = makeSocket((data) => conn.send(data), () => conn.close());
            server.attach(sock);
            conn.on('data', (d) => {
              try {
                server.receive(sock, JSON.parse(String(d)) as C2S);
              } catch { /* ignore malformed */ }
            });
            conn.on('close', () => server.detach(sock));
            conn.on('error', () => server.detach(sock));
          });
        });
        // lost the signalling server (phone slept, network switched): existing players keep
        // playing over their channels, but new joins need it back, so keep trying.
        let wait = 1000;
        const rejoinBroker = () => {
          if (peer.destroyed || !peer.disconnected) return;
          try { peer.reconnect(); } catch { /* noop */ }
          wait = Math.min(15_000, wait * 2);
          setTimeout(rejoinBroker, wait);
        };
        peer.on('disconnected', () => { wait = 1000; setTimeout(rejoinBroker, 1000); });
        onWake(() => { if (!peer.destroyed && peer.disconnected) { wait = 1000; rejoinBroker(); } });
        const loop = makeSocket(
          (data) => queueMicrotask(() => h.onMessage(JSON.parse(data) as S2C)),
          () => undefined
        );
        server.attach(loop, true);
        const link: Link = {
          send: (m) => server.receive(loop, m),
          close: () => undefined
        };
        saveLast(code, 'host');
        h.onStatus('online');
        resolve({ code, link });
      });
      peer.on('error', (e: { type?: string }) => {
        if (hostServer && hostPeer === peer && e.type === 'unavailable-id') {
          // while we were away another player took over this room: become a guest in it
          stopHost();
          h.onReplaced?.(code);
          return;
        }
        if (e.type === 'unavailable-id' && restore && !opts.takeover && attempts >= 3) {
          clearTimeout(giveUp);
          peer.destroy();
          h.onReplaced?.(code);
          return;
        }
        if (e.type === 'unavailable-id' && (attempts < 8 || (opts.takeover && attempts < 25))) {
          clearTimeout(giveUp);
          peer.destroy();
          // a restored or taken-over room keeps its code: the old registration needs a moment to expire
          if (restore) setTimeout(() => tryCode(code), opts.takeover ? 2000 : 3000);
          else tryCode(roomCode());
        } else if (!hostServer && (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') && attempts < 3) {
          clearTimeout(giveUp);
          peer.destroy();
          setTimeout(() => tryCode(code), 1500);
        } else if (!hostServer) {
          clearTimeout(giveUp);
          peer.destroy();
          h.onStatus('offline');
          h.onFatal(e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' ? CONNECT_HELP : 'Could not create the room. Try again.');
        }
      });
    };
    void primeIce().then(() => tryCode(restore?.code ?? roomCode()));
  });
}

export function stopHost() {
  hostServer?.shutdown();
  hostServer = null;
  // give the goodbye messages a moment to leave before tearing down
  const p = hostPeer;
  hostPeer = null;
  if (p) setTimeout(() => p.destroy(), 400);
}

/** Join someone's room. Reconnects automatically if the channel drops. */
export function joinHost(code: string, hello: () => C2S, h: LinkHandlers): Link {
  let peer: Peer | null = null;
  let conn: DataConnection | null = null;
  let closed = false;
  let joined = false;
  let retries = 0;
  let notFound = 0;
  let gone = 0;
  let attemptTimer: ReturnType<typeof setTimeout> | null = null;
  let lastHeard = Date.now();
  const queue: C2S[] = [];
  // heartbeat: the host answers pings; silence means the link is dead even if WebRTC hasn't said so
  const beat = setInterval(() => {
    if (closed) return clearInterval(beat);
    if (conn && conn.open) {
      try { conn.send(JSON.stringify({ t: 'ping', ts: Date.now() } satisfies C2S)); } catch { /* noop */ }
      if (Date.now() - lastHeard > 8000) {
        const dead = conn;
        conn = null;
        try { dead.close(); } catch { /* noop */ }
        retry();
      }
    }
  }, 2500);

  const open = () => {
    if (closed) return;
    h.onStatus('connecting');
    conn = null;
    peer?.destroy();
    const me = new Peer(peerOptions());
    peer = me;
    // one attempt never hangs: if nothing opens in time, start a fresh attempt
    if (attemptTimer) clearTimeout(attemptTimer);
    attemptTimer = setTimeout(() => { if (peer === me && !(conn && conn.open)) retry(); }, 12_000);
    me.on('open', () => {
      const c = me.connect(PEER_PREFIX + code, { reliable: true, serialization: 'raw' });
      conn = c;
      c.on('open', () => {
        clearTimeout(firstTimeout);
        if (attemptTimer) clearTimeout(attemptTimer);
        notFound = 0;
        gone = 0;
        retries = 0;
        lastHeard = Date.now();
        h.onStatus('online');
        c.send(JSON.stringify(hello()));
        if (!joined) c.send(JSON.stringify({ t: 'joinRoom', code } satisfies C2S));
        joined = true;
        saveLast(code, 'guest');
        while (queue.length) c.send(JSON.stringify(queue.shift()));
      });
      c.on('data', (d) => {
        lastHeard = Date.now();
        try {
          h.onMessage(JSON.parse(String(d)) as S2C);
        } catch { /* ignore */ }
      });
      c.on('close', () => conn === c && retry());
      c.on('error', () => conn === c && retry());
    });
    me.on('error', (e: { type?: string }) => {
      if (peer !== me) return;
      // "not found" can be a host that is briefly reconnecting: check a few times first
      if (e.type === 'peer-unavailable' && joined) h.onHostGone?.(++gone);
      if (e.type === 'peer-unavailable' && !joined && ++notFound >= 3) {
        closed = true;
        h.onStatus('offline');
        h.onFatal('Room not found. Check the code and make sure the host still has the game open.');
        return;
      }
      retry();
    });
  };
  const retry = () => {
    if (closed) return;
    conn = null;
    h.onStatus('connecting');
    if (retries++ > 40) {
      closed = true;
      h.onStatus('offline');
      h.onFatal('Lost the connection to the host.');
      return;
    }
    setTimeout(open, Math.min(4000, 800 + retries * 400));
  };
  void primeIce().then(() => { if (!closed) open(); });
  // phones pause background tabs: when the page comes back, reconnect right away
  const stopWake = onWake(() => {
    if (!closed && !(conn && conn.open)) { retries = Math.max(0, retries - 1); open(); }
  });
  const firstTimeout = setTimeout(() => {
    if (!joined && !closed) {
      closed = true;
      clearInterval(beat);
      peer?.destroy();
      h.onStatus('offline');
      h.onFatal(CONNECT_HELP);
    }
  }, 45_000);

  return {
    send: (m) => {
      if (conn && conn.open) conn.send(JSON.stringify(m));
      else queue.push(m);
    },
    close: () => {
      closed = true;
      stopWake();
      clearInterval(beat);
      try { conn?.close(); } catch { /* noop */ }
      setTimeout(() => peer?.destroy(), 300);
    }
  };
}

/** Runs `fn` whenever the page becomes visible again or the device comes back online. */
function onWake(fn: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const vis = () => document.visibilityState === 'visible' && fn();
  document.addEventListener('visibilitychange', vis);
  window.addEventListener('online', fn);
  return () => {
    document.removeEventListener('visibilitychange', vis);
    window.removeEventListener('online', fn);
  };
}

/** Keep phones awake while a room is open: if the host's screen sleeps, the room stalls. */
let wakeLock: { release(): Promise<void> } | null = null;
export async function keepAwake(on: boolean) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator) {
      wakeLock = await (navigator as unknown as { wakeLock: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock.request('screen');
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && (hostServer || loadLast())) {
      wakeLock = null;
      keepAwake(true);
    }
  });
}

/** Frame ids are short slugs from the cosmetics catalog. */
function cleanFrame(v: unknown): string | undefined {
  return typeof v === 'string' && /^(?=.)([a-z0-9-]{1,24}(@[1-3])?(#[1-6])?)?(~[a-z0-9-]{1,24}(#[1-6])?)?$/.test(v) ? v : undefined;
}
