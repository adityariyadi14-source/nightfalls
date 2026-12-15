/**
 * Game rooms on Cloudflare: one Durable Object per room (named by the room code), running the same Room
 * logic as the in-browser host (server/room.ts via server/hub.ts). Players connect with a WebSocket to
 * /rooms/<CODE>; the first one with `createRoom` sets the room up and is its host.
 *
 * Why a server: with peer-to-peer rooms the host's phone was the server, so its lock screen, a switch to
 * another app or a hot phone dropped everyone into "reconnecting". Here the room lives on its own and
 * phones only send and receive.
 *
 * The room is kept in the object's storage (at most every SAVE_MS) so a restart of the object brings it
 * back; an empty room is deleted after IDLE_MS.
 */
import type { WebSocket as NodeWs } from 'ws';
import { Room, send as roomSend, type Client } from '../../server/room';
import { clientFrom, cleanGuestId, restoreRoom, roomAction, snapshotRoom, type SavedRoom } from '../../server/hub';
import { roomCode } from '../../src/engine';
import type { C2S, S2C } from '../../src/shared/protocol';
import { GAME_VERSION } from '../../src/shared/protocol';

const TICK_MS = 500;
const SAVE_MS = 2000;
/** a socket that has said nothing for this long is gone (clients ping every few seconds) */
const SILENT_MS = 25_000;
/** an empty room is forgotten after this long */
const IDLE_MS = 30 * 60_000;

/** The socket shape Room expects (readyState / OPEN / send), on top of a Workers WebSocket. */
interface Sock { readyState: number; OPEN: number; send(data: string): void; close(): void; real: WebSocket }
function wrap(ws: WebSocket): Sock {
  const s: Sock = {
    readyState: 1,
    OPEN: 1,
    real: ws,
    send: (data) => { if (s.readyState === 1) { try { ws.send(data); } catch { s.readyState = 3; } } },
    close: () => { if (s.readyState !== 1) return; s.readyState = 3; try { ws.close(1000, 'bye'); } catch { /* gone */ } }
  };
  return s;
}

interface DOState { storage: { get<T>(k: string): Promise<T | undefined>; put(k: string, v: unknown): Promise<void>; deleteAll(): Promise<void>; setAlarm(t: number): Promise<void>; deleteAlarm(): Promise<void> }; blockConcurrencyWhile<T>(fn: () => Promise<T>): Promise<T> }

export class RoomObject {
  private room: Room | null = null;
  private clients = new Map<Sock, Client>();
  private seen = new Map<Sock, number>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastSave = 0;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private state: DOState) {
    // bring the room back if this object was restarted
    state.blockConcurrencyWhile(async () => {
      const saved = await state.storage.get<SavedRoom>('room');
      if (saved) {
        const r = new Room(saved.code, false, saved.hostId, saved.settings);
        restoreRoom(r, saved);
        this.room = r;
      }
    });
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const code = (url.pathname.split('/').pop() ?? '').toUpperCase();
    // the Worker asks whether a fresh code is free before handing it out
    if (url.searchParams.get('probe') === '1') return Response.json({ taken: !!this.room && this.room.seats.length > 0 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    server.accept();
    const sock = wrap(server);
    this.seen.set(sock, Date.now());
    server.addEventListener('message', (ev) => {
      let msg: C2S;
      try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data as ArrayBuffer)); } catch { return; }
      try { this.receive(sock, msg, code); } catch (e) { console.error('[room]', code, e); roomSend(sock as unknown as NodeWs, { t: 'error', message: 'Something went wrong on the server.' }); }
    });
    const gone = () => this.detach(sock);
    server.addEventListener('close', gone);
    server.addEventListener('error', gone);
    this.startTicking();
    void this.state.storage.deleteAlarm();
    return new Response(null, { status: 101, webSocket: client });
  }

  private receive(sock: Sock, msg: C2S, code: string) {
    this.seen.set(sock, Date.now());
    const ws = sock as unknown as NodeWs;
    const reply = (m: S2C) => roomSend(ws, m);
    const fail = (message: string) => reply({ t: 'error', message });
    if (msg.t === 'hello') {
      const guestId = cleanGuestId(msg.guestId);
      if (!guestId) return fail('Your device has no player id yet. Refresh the page and try again.');
      // the same player on a second tab or a fresh connection: the old socket goes
      for (const [s, c] of this.clients) if (c.guestId === guestId && s !== sock) { this.clients.delete(s); this.seen.delete(s); s.close(); }
      const c = clientFrom(ws, guestId, msg);
      this.clients.set(sock, c);
      const seated = !!this.room?.member(guestId);
      reply({ t: 'welcome', guestId, secret: 'room', roomCode: seated ? this.room!.code : null, username: null, v: GAME_VERSION });
      if (this.room && (msg.v ?? 0) !== GAME_VERSION) this.room.systemToast(`${c.name} is on a different game version. Everyone should refresh the link before playing.`, 'warn');
      if (seated && this.room) {
        this.room.reconnect(c);
        c.roomCode = this.room.code;
        this.room.systemToast(`${c.name} reconnected.`, 'success', guestId);
        this.room.broadcast();
      }
      return;
    }
    if (msg.t === 'ping') { reply({ t: 'pong', ts: msg.ts, now: Date.now() }); return; }
    const c = this.clients.get(sock);
    if (!c) return fail('Say hello first.');
    let err: string | null = null;
    switch (msg.t) {
      case 'createRoom': {
        if (this.room && this.room.seats.length > 0 && !this.room.member(c.guestId)) return fail('That room code is taken. Try again.');
        if (!this.room || this.room.seats.length === 0) this.room = new Room(code, false, c.guestId, msg.settings);
        err = this.room.addPlayer(c);
        if (!err) c.roomCode = this.room.code;
        break;
      }
      case 'joinRoom': {
        if (!this.room || this.room.seats.length === 0) { fail('Room not found. Check the code and try again.'); reply({ t: 'left' }); return; }
        err = this.room.addPlayer(c);
        if (!err) c.roomCode = this.room.code;
        break;
      }
      case 'leaveRoom':
        if (this.room) this.room.removeSeat(c.guestId, 'left');
        reply({ t: 'left' });
        break;
      default: {
        if (!this.room) return fail('Room not found. Check the code and try again.');
        const r = roomAction(this.room, c, msg);
        if (r === undefined) return fail('This is not available in rooms.');
        err = r;
      }
    }
    if (err) fail(err);
    if (this.room) {
      this.room.tick(Date.now());
      this.room.broadcast();
      this.save();
    }
  }

  private detach(sock: Sock) {
    const c = this.clients.get(sock);
    this.clients.delete(sock);
    this.seen.delete(sock);
    sock.readyState = 3;
    if (c && this.room && this.room.member(c.guestId)?.socket === (sock as unknown as NodeWs)) {
      this.room.markDisconnected(c.guestId);
      this.room.broadcast();
      this.save();
    }
    if (this.clients.size === 0 && this.seen.size === 0) this.sleep();
  }

  /** The room's clock: timers, phases and the sweep of silent sockets run while anyone is connected. */
  private startTicking() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      const now = Date.now();
      for (const [s, at] of this.seen) if (now - at > SILENT_MS) { s.close(); this.detach(s); }
      if (this.room && this.room.tick(now)) { this.room.broadcast(); this.save(); }
    }, TICK_MS);
  }

  /** Nobody is connected: stop the clock (so the object can rest) and forget the room later. */
  private sleep() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.flush();
    void this.state.storage.setAlarm(Date.now() + IDLE_MS);
  }

  async alarm() {
    if (this.clients.size > 0) return;
    this.room = null;
    await this.state.storage.deleteAll();
  }

  private save() {
    const wait = SAVE_MS - (Date.now() - this.lastSave);
    if (wait <= 0) return this.flush();
    if (!this.saveTimer) this.saveTimer = setTimeout(() => { this.saveTimer = null; this.flush(); }, wait);
  }
  private flush() {
    if (this.saveTimer) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    this.lastSave = Date.now();
    if (this.room) void this.state.storage.put('room', snapshotRoom(this.room));
  }
}

interface RoomsEnv { ROOMS: { idFromName(n: string): unknown; get(id: unknown): { fetch(r: Request | string, init?: RequestInit): Promise<Response> } } }

/** /rooms/new → a free code; /rooms/<CODE> (WebSocket) → that room's object. Returns null for other paths. */
export async function handleRooms(req: Request, env: RoomsEnv, cors: Record<string, string>): Promise<Response | null> {
  const url = new URL(req.url);
  const m = /^\/rooms\/([A-Za-z0-9]{4,8}|new)$/.exec(url.pathname);
  if (!m) return null;
  if (!env.ROOMS) return new Response('Rooms are not set up on this Worker.', { status: 503, headers: cors });
  if (m[1] === 'new') {
    for (let i = 0; i < 6; i++) {
      const code = roomCode();
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      const r = await stub.fetch(`https://room/rooms/${code}?probe=1`);
      const j = (await r.json()) as { taken?: boolean };
      if (!j.taken) return Response.json({ code }, { headers: cors });
    }
    return new Response('No free room code, try again.', { status: 503, headers: cors });
  }
  const code = m[1].toUpperCase();
  return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
}
