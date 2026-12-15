/**
 * Rooms on the room server (worker/src/rooms.ts: one Cloudflare Durable Object per room). A plain WebSocket
 * to /rooms/<CODE> that speaks the same C2S/S2C messages as a peer-to-peer link, so socket.ts treats both
 * the same. The room lives on the server: a player who locks their phone, switches app or loses signal
 * just reconnects; nobody's phone has to hold the room up.
 */
import type { C2S, S2C } from '../../shared/protocol';
import { DEEPCOVER_API } from '../../shared/config';
import { safeStorage } from '../lib/env';
import type { Link, LinkHandlers } from './p2p';

/** The room server (the game's Worker). localStorage "nightfall.roomServer" points it elsewhere (tests). */
export function roomServer(): string {
  const custom = safeStorage.get('nightfall.roomServer');
  if (custom === 'off') return '';
  return custom || DEEPCOVER_API;
}
const wsBase = () => roomServer().replace(/^http/, 'ws');

/** A free room code from the server, or null when the server cannot be reached (then rooms go peer-to-peer). */
export async function newServerCode(): Promise<string | null> {
  const base = roomServer();
  if (!base || typeof fetch === 'undefined' || typeof WebSocket === 'undefined') return null;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const kill = setTimeout(() => ctl?.abort(), 5000);
  try {
    const r = await fetch(`${base}/rooms/new`, { signal: ctl?.signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { code?: string };
    return typeof j.code === 'string' && /^[A-Z0-9]{4,8}$/.test(j.code) ? j.code : null;
  } catch {
    return null;
  } finally {
    clearTimeout(kill);
  }
}

/**
 * Connects to a room on the server. `first` (createRoom or joinRoom) is sent once, after the welcome, when
 * this player is not seated yet. `onMissing` is called instead of an error when the server has no such room
 * (or cannot be reached) before we ever got in: the caller then tries the room as a peer-to-peer one.
 */
export function joinServer(code: string, hello: () => C2S, h: LinkHandlers & { onMissing?: () => void; onJoined?: () => void }, first: C2S | null): Link {
  let ws: WebSocket | null = null;
  let closed = false;
  let joined = false;
  let everOpen = false;
  let retries = 0;
  let lastHeard = Date.now();
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  const queue: C2S[] = [];

  const giveUp = (message: string) => {
    if (closed) return;
    closed = true;
    try { ws?.close(); } catch { /* noop */ }
    stopWake();
    clearInterval(beat);
    if (!joined && h.onMissing) h.onMissing();
    else { h.onStatus('offline'); h.onFatal(message); }
  };

  const open = () => {
    if (closed) return;
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    h.onStatus('connecting');
    const sock = new WebSocket(`${wsBase()}/rooms/${code}`);
    ws = sock;
    // an attempt never hangs
    const stuck = setTimeout(() => { if (ws === sock && sock.readyState !== WebSocket.OPEN) { try { sock.close(); } catch { /* noop */ } } }, 8000);
    sock.onopen = () => {
      clearTimeout(stuck);
      everOpen = true;
      retries = 0;
      lastHeard = Date.now();
      sock.send(JSON.stringify(hello()));
      sock.send(JSON.stringify({ t: 'ping', ts: Date.now() } satisfies C2S));
    };
    sock.onmessage = (ev) => {
      lastHeard = Date.now();
      let msg: S2C;
      try { msg = JSON.parse(String(ev.data)); } catch { return; }
      if (msg.t === 'welcome') {
        h.onStatus('online');
        h.onMessage(msg);
        // not seated (a new player, or the room forgot us): join now
        if (!msg.roomCode && first) sock.send(JSON.stringify(first));
        else if (msg.roomCode) { joined = true; h.onJoined?.(); }
        while (queue.length) sock.send(JSON.stringify(queue.shift()));
        return;
      }
      if (msg.t === 'room') { if (!joined) { joined = true; h.onJoined?.(); } }
      // the server has no such room: let the caller try it as a peer-to-peer room
      if (!joined && msg.t === 'error' && /Room not found/i.test(msg.message) && h.onMissing) { giveUp(msg.message); return; }
      if (!joined && msg.t === 'left' && h.onMissing) return;
      h.onMessage(msg);
    };
    sock.onclose = () => {
      clearTimeout(stuck);
      if (ws !== sock || closed) return;
      ws = null;
      // the server never answered at all: a peer-to-peer room may still work
      if (!everOpen && retries >= 1 && h.onMissing && !joined) { giveUp('Could not reach the room server.'); return; }
      h.onStatus('connecting');
      reconnectTimer = setTimeout(open, Math.min(4000, 400 + retries++ * 600));
      if (retries > 40) giveUp('Lost the connection to the room. Check your internet and join again.');
    };
    sock.onerror = () => { try { sock.close(); } catch { /* noop */ } };
  };

  // heartbeat: a link that has gone quiet is dead even if the browser has not noticed yet
  const beat = setInterval(() => {
    if (closed || !ws || ws.readyState !== WebSocket.OPEN) return;
    try { ws.send(JSON.stringify({ t: 'ping', ts: Date.now() } satisfies C2S)); } catch { /* noop */ }
    if (Date.now() - lastHeard > 15_000) { try { ws.close(); } catch { /* noop */ } }
  }, 5000);

  // phones pause background pages: when the page comes back (or the network does), reconnect at once
  const wake = () => {
    if (closed) return;
    if (ws && ws.readyState === WebSocket.OPEN) { if (Date.now() - lastHeard > 6000) { try { ws.close(); } catch { /* noop */ } } return; }
    retries = 0;
    open();
  };
  const vis = () => document.visibilityState === 'visible' && wake();
  document.addEventListener('visibilitychange', vis);
  window.addEventListener('online', wake);
  const stopWake = () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('online', wake); };

  open();
  return {
    send: (m) => {
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
      else queue.push(m);
    },
    close: () => {
      closed = true;
      stopWake();
      clearInterval(beat);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      const s = ws;
      ws = null;
      setTimeout(() => { try { s?.close(); } catch { /* noop */ } }, 200);
    }
  };
}
