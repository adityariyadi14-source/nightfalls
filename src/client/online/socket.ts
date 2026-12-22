import { useSyncExternalStore } from 'react';
import type { C2S, MatchRecord, PublicRoomInfo, RoomView, S2C } from '../../shared/protocol';
import { GAME_VERSION } from '../../shared/protocol';
import { getPrefs, setPrefs } from '../lib/prefs';
import { toast } from '../lib/toast';
import { ROOMS_AVAILABLE, P2P_MODE } from '../lib/env';
import { randomId } from '../../engine';
import { clearLast, isHosting, joinHost, keepAwake, loadLast, loadSavedHost, saveLast, startHost, stopHost, type Link, type SavedRoom } from './p2p';
import { joinServer, newServerCode } from './serverRoom';

export type ConnStatus = 'offline' | 'connecting' | 'online';

interface OnlineState {
  status: ConnStatus;
  room: RoomView | null;
  rooms: PublicRoomInfo[];
  history: MatchRecord[] | null;
  clockOffset: number; // serverNow - Date.now()
  guestId: string | null;
  username: string | null;
}

let state: OnlineState = { status: 'offline', room: null, rooms: [], history: null, clockOffset: 0, guestId: null, username: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<OnlineState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let ws: WebSocket | null = null;
let retry = 0;
let wanted = false;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let pingTimer: ReturnType<typeof setInterval> | null = null;

function wsUrl() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const custom = (import.meta as unknown as { env: Record<string, string | undefined> }).env?.VITE_WS_URL;
  return custom || `${proto}://${location.host}/ws`;
}

// ------------------------------------------------------------------ peer-to-peer (single-file build)
let link: Link | null = null;
let p2pReady = false;

/** what the Deep Cover lobby shows of me: the Luna I wear and my highest Daily */
export function profileExtra(): { luna: string | null; clue: string | null; board: string | null; best: number | null } {
  const p = getPrefs();
  return { luna: p.lunaSkin ?? null, clue: p.clueSkin ?? null, board: p.boardSkin ?? null, best: p.deepcover?.best ?? null };
}

function helloMsg(): C2S {
  const p = getPrefs();
  return { t: 'hello', guestId: p.guestId, secret: p.secret, name: p.name, avatar: p.avatar, photo: p.photo ?? null, frame: helloFrame(p), fid: p.friendId ?? null, ...profileExtra(), v: GAME_VERSION };
}

// ------------------------------------------------------------------ host migration
let backup: { room: SavedRoom; order: string[]; at: number } | null = null;
let promoting = false;

/** The host vanished: if this device is next in line, it takes over the room with the last backup. */
function onHostGone(checks: number) {
  const me = getPrefs().guestId;
  if (!backup || !me || promoting || Date.now() - backup.at > 10 * 60_000) return;
  // only take over a room this device is still in (never one the player chose to leave)
  if (!loadLast() || !link) return;
  // a finished game is not worth keeping alive: everyone simply goes back to the menu
  if (backup.room.status === 'ended') { onHostLeftAfterGame(); return; }
  const rank = backup.order.indexOf(me);
  if (rank < 0 || checks < 1 + rank * 2) return; // later successors wait, in case an earlier one is taking over
  promoting = true;
  const saved = backup.room;
  link?.close();
  link = null;
  toast('The host disconnected. Your device is taking over the room…', 'info', 6000);
  startHost(me, saved.settings, handlers, saved, { takeover: true }).then(({ link: l }) => {
    promoting = false;
    link = l;
    l.send(helloMsg());
    keepAwake(true);
    toast('You are the new host. Keep this page open.', 'success', 6000);
  });
}

/** The host left after the game had ended: close the room for this device instead of resurrecting it. */
function onHostLeftAfterGame() {
  const l = link;
  link = null;
  backup = null;
  l?.close();
  clearLast();
  keepAwake(false);
  set({ room: null });
  toast('The host left. The room is closed.', 'info', 5000);
}

/** Someone else hosts this room now (we were away too long): rejoin it as a player. */
function onReplaced(code: string) {
  toast('Another player is hosting the room now. Rejoining as a player…', 'info', 6000);
  link?.close();
  link = joinHost(code, helloMsg, handlers);
  keepAwake(true);
}

const handlers = {
  onHostGone: (checks: number) => onHostGone(checks),
  onReplaced: (code: string) => onReplaced(code),
  onMessage: (m: S2C) => handle(m),
  onStatus: (st: ConnStatus) => set({ status: st }),
  onFatal: (message: string) => {
    toast(message, 'error', 6000);
    link = null;
    clearLast();
    keepAwake(false);
    set({ room: null, status: 'online' });
  }
};

function p2pInit() {
  if (p2pReady) return;
  p2pReady = true;
  const p = getPrefs();
  // peer rooms identify players by a stable id stored on this device
  if (!p.guestId) setPrefs({ guestId: p.localId && /^[a-z0-9]{6,24}$/.test(p.localId) ? p.localId : randomId(12), secret: randomId(16) });
  set({ status: 'online', guestId: getPrefs().guestId });
  // after a reload, get back into the room this device was in
  const last = loadLast();
  if (last?.server) {
    // a room on the room server: just reconnect, the room kept going without us
    link = serverLink(last.code, last.role, null);
  } else if (last?.role === 'host') {
    const saved = loadSavedHost();
    if (saved && saved.code === last.code) {
      toast('Restoring your room…', 'info');
      startHost(getPrefs().guestId!, saved.settings, handlers, saved).then(({ link: l }) => {
        link = l;
        l.send(helloMsg());
        keepAwake(true);
      });
    }
  } else if (last?.role === 'guest') {
    link = joinHost(last.code, helloMsg, handlers);
    keepAwake(true);
  }
}

/** Is this device in a room that lives on the room server (rather than on a host's device)? */
let serverLinked = false;
export const onRoomServer = () => serverLinked;

/** A link to a room on the room server; `first` joins or creates it. `fallback` runs if the server has no such room. */
function serverLink(code: string, role: 'host' | 'guest', first: C2S | null, fallback?: () => void): Link {
  const l = joinServer(code, helloMsg, {
    ...handlers,
    onJoined: () => { serverLinked = true; saveLast(code, role, true); },
    onMissing: () => {
      serverLinked = false;
      if (link === l) link = null;
      if (fallback) fallback();
      else { clearLast(); set({ room: null, status: 'online' }); toast('That room has closed.', 'info'); }
    }
  }, first);
  return l;
}

/** The old way, kept as the fallback: the host's own device runs the room. */
function startPeerRoom(msg: Extract<C2S, { t: 'createRoom' }>) {
  startHost(getPrefs().guestId!, msg.settings, handlers).then(({ link: l }) => {
    link = l;
    l.send(helloMsg());
    l.send(msg);
    keepAwake(true);
  });
}

function p2pSend(msg: C2S) {
  switch (msg.t) {
    case 'createRoom':
      link?.close();
      link = null;
      set({ status: 'connecting' });
      // rooms live on the room server; only if it cannot be reached does this device host the room itself
      void newServerCode().then((code) => {
        if (code) link = serverLink(code, 'host', msg, () => startPeerRoom(msg));
        else startPeerRoom(msg);
      });
      return;
    case 'joinRoom': {
      if (isHosting()) stopHost();
      link?.close();
      const code = String(msg.code).toUpperCase().trim();
      // the room server first; a code it does not know may be a room someone hosts on their device
      link = serverLink(code, 'guest', { t: 'joinRoom', code }, () => {
        link = joinHost(code, helloMsg, handlers);
        keepAwake(true);
      });
      return;
    }
    case 'leaveRoom': {
      serverLinked = false;
      // close THIS link (not whatever `link` points at later): a guest link left open keeps retrying, finds the
      // host gone, and would take the room over again, dragging the player back into the game they just left
      const l = link;
      l?.send(msg);
      if (isHosting()) stopHost();
      else setTimeout(() => l?.close(), 200);
      link = null;
      backup = null;
      promoting = false;
      clearLast();
      keepAwake(false);
      set({ room: null });
      return;
    }
    case 'quickJoin':
    case 'listRooms':
    case 'getHistory':
    case 'register':
    case 'login':
    case 'logout':
    case 'hello':
      return; // server-only features
    default:
      if (link) link.send(msg);
  }
}

export function connect() {
  if (!ROOMS_AVAILABLE) return;
  if (P2P_MODE) return p2pInit();
  wanted = true;
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  set({ status: 'connecting' });
  const sock = new WebSocket(wsUrl());
  ws = sock;
  sock.onopen = () => {
    retry = 0;
    const p = getPrefs();
    send({ t: 'hello', guestId: p.guestId, secret: p.secret, name: p.name, avatar: p.avatar, photo: p.photo ?? null, frame: helloFrame(p), fid: p.friendId ?? null, ...profileExtra(), v: GAME_VERSION });
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = setInterval(() => send({ t: 'ping', ts: Date.now() }), 10_000);
    send({ t: 'ping', ts: Date.now() });
  };
  sock.onmessage = (ev) => {
    let msg: S2C;
    try { msg = JSON.parse(ev.data); } catch { return; }
    handle(msg);
  };
  sock.onclose = (ev) => {
    if (ws !== sock) return;
    ws = null;
    if (pingTimer) clearInterval(pingTimer);
    set({ status: 'offline' });
    if (ev.code === 4000) {
      // Another tab or device took over this identity; don't fight over it.
      wanted = false;
      toast('You connected from another tab or device. This one is now offline.', 'warn', 6000);
      return;
    }
    if (wanted) {
      const delay = ev.code === 4001 ? 50 : Math.min(8000, 500 * 2 ** retry++);
      reconnectTimer = setTimeout(connect, delay);
    }
  };
  sock.onerror = () => sock.close();
}

export function disconnect() {
  wanted = false;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  ws?.close();
  ws = null;
  set({ status: 'offline', room: null });
}

export function send(msg: C2S) {
  if (P2P_MODE) return p2pSend(msg);
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  else if (msg.t !== 'ping' && ROOMS_AVAILABLE) toast('Not connected to the server yet.', 'warn');
}

function handle(msg: S2C) {
  switch (msg.t) {
    case 'backup':
      backup = { room: msg.room as SavedRoom, order: msg.order, at: Date.now() };
      return;
    case 'welcome':
      if (!P2P_MODE) setPrefs({ guestId: msg.guestId, secret: msg.secret });
      set({ status: 'online', guestId: msg.guestId, username: msg.username });
      if (msg.roomCode) toast('Reconnected to your game.', 'success');
      if (P2P_MODE && (msg.v ?? 0) !== GAME_VERSION) toast((msg.v ?? 0) < GAME_VERSION ? 'The host is running an older version of the game. Ask the host to close the game and open the link again (refresh), then make a new room.' : 'Your game is out of date. Refresh the page, then join again.', 'error', 12000);
      break;
    case 'account':
      if (msg.username) {
        setPrefs({ guestId: msg.guestId, secret: msg.secret, ...(msg.name ? { name: msg.name } : {}), ...(msg.avatar !== undefined ? { avatar: msg.avatar } : {}) });
        set({ username: msg.username, guestId: msg.guestId });
      } else {
        // logout: forget the identity, a fresh guest is issued on reconnect
        setPrefs({ guestId: null, secret: null });
        set({ username: null, room: null });
      }
      break;
    case 'room':
      set({ room: msg.room, clockOffset: msg.room.serverNow - Date.now() });
      break;
    case 'left':
      if (P2P_MODE && !isHosting()) {
        link?.close();
        link = null;
        clearLast();
        keepAwake(false);
      }
      set({ room: null });
      break;
    case 'rooms':
      set({ rooms: msg.rooms });
      break;
    case 'history':
      set({ history: msg.matches });
      break;
    case 'error':
      toast(msg.message, 'error');
      break;
    case 'toast':
      toast(msg.text, msg.kind);
      break;
    case 'pong': {
      const rtt = Date.now() - msg.ts;
      set({ clockOffset: msg.now + rtt / 2 - Date.now() });
      break;
    }
  }
}

export function useOnline() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );
}

export function clearRoom() {
  set({ room: null });
}

if (typeof window !== 'undefined' && P2P_MODE) {
  window.addEventListener('beforeunload', (e) => {
    if (isHosting() && state.room) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

export const hostingRoom = () => P2P_MODE && isHosting();

/** Worn look for the hello message: "frame[@level][~polaroid]" (same format as cosmetics.wornTag). */
function helloFrame(p: { frame?: string; levels?: Record<string, number>; polaroid?: string; cons?: Record<string, number> }): string | null {
  const lv = p.frame ? p.levels?.[p.frame] ?? 1 : 1;
  const c = (id: string) => (p.cons?.[id] ? `#${p.cons[id]}` : '');
  const tag = (p.frame ? (lv > 1 ? `${p.frame}@${lv}` : p.frame) + c(p.frame) : '') + (p.polaroid ? `~${p.polaroid}${c(p.polaroid)}` : '');
  return tag || null;
}
