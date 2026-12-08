import { t } from './i18n';
import { sfx } from './audio';
import { toast } from './toast';
import { useSyncExternalStore } from 'react';
import Peer, { type DataConnection } from 'peerjs';
import { getPrefs, onPrefs, setPrefs, usePrefs, type Friend } from './prefs';
import { peerOptions, canUsePeerRooms } from '../online/p2p';
import type { LobbyPlayerInfo } from '../../shared/protocol';
import { cleanFid } from '../../shared/protocol';
import { wornTag } from './cosmetics';
import { cleanCard, markSocial, myCard, receiveSocial, type PublicCard } from './social';
import { getProfile, listenInbox, ONLINE_MS, publishProfile, sendInbox, stopInbox, type InboxItem } from './socialCloud';

/* ============================================================ friends
 * Everyone you share a room with is remembered ("played with"); star them to make them a friend, or add a
 * friend by their code. While the app is open each player listens on a PeerJS id of their own, so friends can
 * see each other online, see which room they are in, and send invites, phone to phone with no server of ours. */

const RECENT_MAX = 40;
const FRIENDS_MAX = 100;
const PEER = (fid: string) => `nightfall-f1-${fid}`;
export const myFid = () => getPrefs().friendId ?? '';

/* ------------------------------------------------------------ played with */
let lastRoom = '';
/** Called whenever the room's player list changes: remember everyone, refresh friends' looks. */
export function recordRoom(code: string, players: LobbyPlayerInfo[]) {
  const me = myFid();
  const p = getPrefs();
  const recent = [...(p.recent ?? [])];
  const friends = [...(p.friends ?? [])];
  const newRoom = code !== lastRoom;
  lastRoom = code;
  let changed = false;
  const now = Date.now();
  for (const pl of players) {
    const fid = cleanFid(pl.fid);
    if (!fid || fid === me) continue;
    const look = { name: pl.name, avatar: pl.avatar, photo: pl.photo, frame: pl.frame };
    const i = recent.findIndex((r) => r.fid === fid);
    const old = i >= 0 ? recent[i] : null;
    const games = (old?.games ?? 0) + (newRoom || !old ? 1 : 0);
    if (!old || old.name !== pl.name || old.avatar !== pl.avatar || old.frame !== pl.frame || old.photo !== pl.photo || newRoom || now - old.seen > 10 * 60000) {
      const entry: Friend = { fid, ...look, seen: now, games };
      if (i >= 0) recent.splice(i, 1);
      recent.unshift(entry);
      changed = true;
    }
    const f = friends.findIndex((x) => x.fid === fid);
    if (f >= 0 && (friends[f].name !== pl.name || friends[f].frame !== pl.frame || friends[f].avatar !== pl.avatar || newRoom)) {
      friends[f] = { ...friends[f], ...look, seen: now, games: (friends[f].games ?? 0) + (newRoom ? 1 : 0) };
      changed = true;
    }
  }
  // photos only for the latest few players met: the list stays small in the browser's storage
  if (changed) setPrefs({ recent: recent.slice(0, RECENT_MAX).map((r, i) => (i < 8 ? r : { ...r, photo: undefined })), friends });
}

export const isFriend = (fid?: string) => !!fid && (getPrefs().friends ?? []).some((f) => f.fid === fid);
/* Friendship is mutual and goes through a request: I send one, it waits on their side (Friends, and a popup)
 * until they accept or decline. Accepting sends a request back the other way, and a request that arrives from
 * someone I already asked is taken as their yes: both lists then hold each other. No new server messages
 * were needed for this, so the Firebase rules stay as they are. */
const REQ_MAX = 40;
export type FriendResult = 'sent' | 'added' | 'pending' | 'already' | 'bad' | 'self' | 'full';
const sameFid = (fid: string) => (f: Friend) => f.fid === fid;
export const hasSent = (fid?: string) => !!fid && (getPrefs().sentRequests ?? []).some(sameFid(fid));
export const hasRequested = (fid?: string) => !!fid && (getPrefs().friendRequests ?? []).some(sameFid(fid));
function shout(id: string) {
  void sendInbox(myFid(), secret(), id, { kind: 'request', look: { ...me() } });
  void talk(id, { t: 'request', from: me() }, false);
}
/** Both sides agreed: put them in my list and clear any request between us. */
function makeFriends(look: Friend) {
  const p = getPrefs();
  const friends = p.friends ?? [];
  const known = (p.recent ?? []).find(sameFid(look.fid));
  setPrefs({
    friends: friends.some(sameFid(look.fid)) ? friends : [...friends, { ...known, ...look }],
    friendRequests: (p.friendRequests ?? []).filter((f) => f.fid !== look.fid),
    sentRequests: (p.sentRequests ?? []).filter((f) => f.fid !== look.fid)
  });
  void ping(look.fid);
}
/** Ask someone to be friends (or say yes, if they already asked me). */
export function addFriend(fid: string, look?: Partial<Friend>): FriendResult {
  const id = cleanFid(fid?.trim().toLowerCase());
  if (!id) return 'bad';
  if (id === myFid()) return 'self';
  const p = getPrefs();
  if ((p.friends ?? []).some(sameFid(id))) return 'already';
  if ((p.friends ?? []).length >= FRIENDS_MAX) return 'full';
  if (hasRequested(id)) { acceptRequest(id); return 'added'; }
  const known = (p.recent ?? []).find(sameFid(id));
  const entry: Friend = { name: '?', avatar: 0, ...known, ...look, fid: id, seen: Date.now() };
  const pending = hasSent(id);
  setPrefs({ sentRequests: [entry, ...(p.sentRequests ?? []).filter((f) => f.fid !== id)].slice(0, REQ_MAX) });
  shout(id);
  return pending ? 'pending' : 'sent';
}
export function acceptRequest(fid: string) {
  const req = (getPrefs().friendRequests ?? []).find(sameFid(fid));
  if (!req) return;
  if ((getPrefs().friends ?? []).length >= FRIENDS_MAX) return;
  makeFriends(req);
  shout(fid); // tells them yes
  if (request?.from.fid === fid) { request = null; emit(); }
}
export function declineRequest(fid: string) {
  setPrefs({ friendRequests: (getPrefs().friendRequests ?? []).filter((f) => f.fid !== fid) });
  if (request?.from.fid === fid) { request = null; emit(); }
}
export function cancelRequest(fid: string) { setPrefs({ sentRequests: (getPrefs().sentRequests ?? []).filter((f) => f.fid !== fid) }); }
/** A request arrived: it is their yes if I asked first; otherwise it waits for my answer. */
function receiveRequest(from: Friend) {
  if (isFriend(from.fid)) { refreshLook(from); return; }
  if (hasSent(from.fid)) {
    makeFriends(from);
    accepted = { from, at: Date.now() };
    emit();
    return;
  }
  const list = getPrefs().friendRequests ?? [];
  setPrefs({ friendRequests: [{ ...from, seen: Date.now() }, ...list.filter((f) => f.fid !== from.fid)].slice(0, REQ_MAX) });
  request = { from, at: Date.now() };
  emit();
}
/** What to tell the player after asking someone to be friends. */
export function friendToast(r: FriendResult | 'offline') {
  if (r === 'sent') { sfx.success(); toast(t('Friend request sent. You become friends once they accept.'), 'success', 5000); return; }
  if (r === 'added') { sfx.success(); toast(t('Friend added'), 'success'); return; }
  toast(t(r === 'pending' ? 'Request already sent. Waiting for them to accept.' : r === 'self' ? 'That is your own code.' : r === 'already' ? 'Already your friend.' : r === 'full' ? 'Your friend list is full.' : r === 'offline' ? 'Nobody with that code is online. Check the code, and ask your friend to open Nightfalls, then try again.' : 'That code does not look right.'), 'warn', 6000);
}

/** Add a friend by their code, but only once their phone (or the server) has answered: no made-up codes,
 *  and their name and look come with them. 'offline' when nobody with that code can be found. */
export async function addFriendByCode(code: string): Promise<FriendResult | 'offline'> {
  const id = cleanFid(code?.trim().toLowerCase());
  if (!id) return 'bad';
  if (id === myFid()) return 'self';
  if (isFriend(id)) return 'already';
  const card = await fetchCard(id);
  if (!card) return 'offline';
  return addFriend(id, { name: card.name, avatar: card.avatar, photo: card.photo, frame: card.frame });
}
export function removeFriend(fid: string) { setPrefs({ friends: (getPrefs().friends ?? []).filter((f) => f.fid !== fid) }); }
export function useFriends() { const p = usePrefs(); return { friends: p.friends ?? [], recent: p.recent ?? [] }; }

/* ------------------------------------------------------------ online: presence and invites */
export interface Presence { online: boolean; room?: string | null; game?: string | null; inGame?: boolean; checked: number }
export interface Invite { from: Friend; code: string; game?: string | null; at: number }
type Msg =
  | { t: 'ping'; from: Friend }
  | { t: 'pong'; from: Friend; room?: string | null; game?: string | null; inGame?: boolean }
  | { t: 'invite'; from: Friend; code: string; game?: string | null }
  | { t: 'card'; from: Friend }
  | { t: 'cardOk'; from: Friend; card: unknown }
  | { t: 'social'; from: Friend; kind: 'like' | 'unlike' | 'follow' | 'unfollow' }
  | { t: 'request'; from: Friend };

const presence = new Map<string, Presence>();
let invite: Invite | null = null;
/** someone added me as a friend: offer to add them back */
let request: { from: Friend; at: number } | null = null;
/** someone said yes to my request */
let accepted: { from: Friend; at: number } | null = null;
export const dismissAccepted = () => { accepted = null; emit(); };
let peer: Peer | null = null;
let myRoom: { code: string | null; game: string | null; inGame: boolean } = { code: null, game: null, inGame: false };
const subs = new Set<() => void>();
let ver = 0;
const emit = () => { ver++; subs.forEach((f) => f()); };
export function useFriendNet() {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ver);
  return { presence, invite, request, accepted, listening: !!peer && !peer.disconnected };
}
export const dismissInvite = () => { invite = null; emit(); };
export const dismissRequest = () => { request = null; emit(); };

/** What friends see about me. Photos are left out unless small. */
function me(): Friend {
  const p = getPrefs();
  return { fid: myFid(), name: p.name, avatar: p.avatar, photo: p.photo && p.photo.length < 24000 ? p.photo : undefined, frame: wornTag() ?? undefined, seen: Date.now() };
}
/** The room I am in, shared with friends so they can join (only while it is still in the lobby). */
export function setMyRoom(code: string | null, game: string | null, inGame: boolean) {
  const changed = myRoom.inGame !== inGame || myRoom.game !== game;
  myRoom = { code, game, inGame };
  if (changed) void publish();
}

function cleanLook(f: Partial<Friend> | undefined): Friend | null {
  const fid = cleanFid(f?.fid);
  if (!fid || !f) return null;
  return { fid, name: String(f.name ?? '?').slice(0, 24), avatar: Math.max(0, Math.min(23, Number(f.avatar) || 0)), photo: typeof f.photo === 'string' && f.photo.startsWith('data:image/') && f.photo.length < 24000 ? f.photo : undefined, frame: typeof f.frame === 'string' && f.frame.length < 80 ? f.frame : undefined, seen: Date.now() };
}
function refreshLook(f: Friend) {
  const friends = getPrefs().friends ?? [];
  const i = friends.findIndex((x) => x.fid === f.fid);
  if (i < 0) return;
  const old = friends[i];
  if (old.name === f.name && old.avatar === f.avatar && old.frame === f.frame && old.photo === f.photo) return;
  const next = [...friends]; next[i] = { ...old, ...f, games: old.games };
  setPrefs({ friends: next });
}

function onData(conn: DataConnection, raw: unknown) {
  const m = raw as Msg;
  if (!m || typeof m !== 'object') return;
  const from = cleanLook(m.from);
  if (!from) return;
  if (m.t === 'ping') {
    // a friend (someone in my list) learns which room I am in; anyone else only sees that I am here
    const mutual = isFriend(from.fid);
    conn.send({ t: 'pong', from: me(), room: mutual && !myRoom.inGame ? myRoom.code : null, game: mutual ? myRoom.game : null, inGame: myRoom.inGame } satisfies Msg);
    setTimeout(() => conn.close(), 1500);
    refreshLook(from);
  } else if (m.t === 'card' || m.t === 'social') {
    // my public card, and likes and follows: anyone may ask or send
    if (m.t === 'social' && ['like', 'unlike', 'follow', 'unfollow'].includes(m.kind)) receiveSocial(from.fid, m.kind);
    conn.send({ t: 'cardOk', from: me(), card: myCard(wornTag() ?? undefined) } satisfies Msg);
    setTimeout(() => conn.close(), 1500);
  } else if (m.t === 'request') {
    receiveRequest(from);
    setTimeout(() => conn.close(), 500);
  } else if (m.t === 'invite') {
    // invites only from friends or people played with: no spam from strangers
    const known = isFriend(from.fid) || (getPrefs().recent ?? []).some((r) => r.fid === from.fid);
    const code = typeof m.code === 'string' && /^[A-Z0-9]{4,8}$/.test(m.code) ? m.code : null;
    if (known && code) { invite = { from, code, game: typeof m.game === 'string' ? m.game : null, at: Date.now() }; emit(); }
    setTimeout(() => conn.close(), 500);
  }
}

/** Start listening for friends: on my current friend code (again, if the code changed, e.g. after signing in). */
let peerFid = '';
let retry: ReturnType<typeof setTimeout> | null = null;
export function startFriendNet() {
  const fid = myFid();
  if (fid && typeof window !== 'undefined') void startCloud(fid);
  if (typeof window === 'undefined' || !canUsePeerRooms() || !fid) return;
  if (peer && !peer.destroyed && peerFid === fid) return;
  if (peer) { try { peer.destroy(); } catch { /* gone */ } peer = null; }
  if (retry) { clearTimeout(retry); retry = null; }
  peerFid = fid;
  try {
    const p = new Peer(PEER(fid), peerOptions());
    peer = p;
    p.on('connection', (conn) => { conn.on('data', (d) => onData(conn, d)); });
    p.on('open', emit);
    p.on('error', (e: { type?: string }) => {
      // the same account is open on another device (or tab) and holds the code: try again in a while
      if (e?.type === 'unavailable-id' || e?.type === 'server-error' || e?.type === 'network' || e?.type === 'socket-error') {
        try { p.destroy(); } catch { /* gone */ }
        if (peer === p) peer = null;
        if (!retry) retry = setTimeout(() => { retry = null; startFriendNet(); }, 20000);
      }
      emit();
    });
    p.on('disconnected', () => { setTimeout(() => { if (peer === p && !p.destroyed) p.reconnect(); }, 3000); });
  } catch { peer = null; }
}
// signing in can bring the account's own friend code: listen on that one from then on
if (typeof window !== 'undefined') onPrefs(() => { if (peerFid && myFid() && myFid() !== peerFid) startFriendNet(); });

/** Open a short connection to a friend and send a message; resolves with their answer, or null. */
function talk(fid: string, msg: Msg, wait = true): Promise<Msg | null> {
  return new Promise((resolve) => {
    if (!peer || peer.destroyed) { startFriendNet(); if (!peer) return resolve(null); }
    let done = false;
    const finish = (v: Msg | null) => { if (!done) { done = true; resolve(v); } };
    // never wait forever (no link to the friends server at all, for one)
    setTimeout(() => finish(null), 8000);
    const p = peer!;
    const tryConnect = () => {
      const conn = p.connect(PEER(fid), { reliable: true });
      const timer = setTimeout(() => { finish(null); try { conn.close(); } catch { /* */ } }, 6000);
      conn.on('open', () => { conn.send(msg); if (!wait) { clearTimeout(timer); setTimeout(() => conn.close(), 800); finish(msg); } });
      conn.on('data', (d) => { clearTimeout(timer); finish(d as Msg); try { conn.close(); } catch { /* */ } });
      conn.on('error', () => { clearTimeout(timer); finish(null); });
    };
    if (p.open) tryConnect(); else p.once('open', tryConnect);
    // a friend who is not online: PeerJS reports it on the peer, not the connection
    const onErr = (e: { type?: string; message?: string }) => { if (e?.type === 'peer-unavailable' && String(e.message ?? '').includes(fid)) finish(null); };
    p.on('error', onErr);
    setTimeout(() => p.off('error', onErr), 7000);
  });
}

/** Is this friend online, and where? */
export async function ping(fid: string) {
  // the server knows when they were last seen (works without a direct link); the phone tells which room
  void getProfile(fid).then((pr) => {
    if (!pr) return;
    const look = cleanLook(pr as Partial<Friend>);
    if (look) refreshLook(look);
    const online = Date.now() - (pr.seenMs ?? 0) < ONLINE_MS;
    const old = presence.get(fid);
    if (!old?.online || !old.room) presence.set(fid, { online: online || !!old?.online, room: old?.room ?? null, game: (pr.game as string) ?? old?.game ?? null, inGame: !!pr.inGame, checked: Date.now() });
    emit();
  });
  const r = await talk(fid, { t: 'ping', from: me() });
  if (r && r.t === 'pong') {
    const look = cleanLook(r.from);
    if (look) refreshLook(look);
    presence.set(fid, { online: true, room: r.room ?? null, game: r.game ?? null, inGame: !!r.inGame, checked: Date.now() });
  } else if (!presence.get(fid)?.online || Date.now() - (presence.get(fid)?.checked ?? 0) > 10000) presence.set(fid, { online: false, checked: Date.now() });
  emit();
}
export async function pingAll() { await Promise.all((getPrefs().friends ?? []).map((f) => ping(f.fid))); }

/** Invite a friend to my room. */
export async function sendInvite(fid: string): Promise<boolean> {
  if (!myRoom.code) return false;
  const [viaServer, viaPhone] = await Promise.all([
    sendInbox(myFid(), secret(), fid, { kind: 'invite', look: { ...me() }, code: myRoom.code, game: myRoom.game }),
    talk(fid, { t: 'invite', from: me(), code: myRoom.code, game: myRoom.game }, false)
  ]);
  return viaServer || !!viaPhone;
}

/* ------------------------------------------------------------ profiles */
const cards = new Map<string, PublicCard>();
export const cachedCard = (fid: string) => cards.get(fid) ?? null;
/** Ask a player for their public card (null when they cannot be reached). */
export async function fetchCard(fid: string): Promise<PublicCard | null> {
  const pr = await getProfile(fid);
  const fromServer = pr ? cleanCard(pr) : null;
  if (fromServer) { cards.set(fid, fromServer); emit(); return fromServer; }
  const r = await talk(fid, { t: 'card', from: me() });
  const c = r && r.t === 'cardOk' ? cleanCard(r.card) : null;
  if (c) { cards.set(fid, c); emit(); }
  return c;
}
/** Like or follow someone (or take it back); resolves with their updated card. */
export async function sendSocial(fid: string, kind: 'like' | 'unlike' | 'follow' | 'unfollow'): Promise<PublicCard | null> {
  markSocial(fid, kind);
  if (await sendInbox(myFid(), secret(), fid, { kind, look: { ...me() } })) {
    // they count it when they next open the game; show it right away
    const c = (await fetchCard(fid)) ?? cachedCard(fid);
    if (!c) return null;
    const d = kind === 'like' ? 1 : kind === 'unlike' ? -1 : 0, e = kind === 'follow' ? 1 : kind === 'unfollow' ? -1 : 0;
    const shown = { ...c, likes: Math.max(0, c.likes + d), followers: Math.max(0, c.followers + e) };
    cards.set(fid, shown); emit();
    return shown;
  }
  const r = await talk(fid, { t: 'social', from: me(), kind });
  const c = r && r.t === 'cardOk' ? cleanCard(r.card) : null;
  if (c) { cards.set(fid, c); emit(); }
  return c;
}

/* ------------------------------------------------------------ through the server (Firebase) */
const secret = () => getPrefs().friendSecret ?? '';
let cloudFid = '';
let lastPublished = '';
let beat: ReturnType<typeof setInterval> | null = null;
function publicData() { return { ...myCard(wornTag() ?? undefined), inGame: myRoom.inGame, game: myRoom.game }; }
/** Put my profile up when it changed (or as a heartbeat, so friends see me online). */
async function publish(force = false) {
  if (!cloudFid || cloudFid !== myFid()) return;
  const data = publicData();
  const key = JSON.stringify(data);
  if (!force && key === lastPublished) return;
  if (await publishProfile(cloudFid, secret(), data)) lastPublished = key;
}
function onInbox(i: InboxItem) {
  const from = cleanLook({ ...(i.look ?? {}), fid: i.from } as Partial<Friend>);
  if (!from) return;
  if (i.kind === 'request') receiveRequest(from);
  else if (i.kind === 'invite') {
    const known = isFriend(from.fid) || (getPrefs().recent ?? []).some((r) => r.fid === from.fid);
    const code = typeof i.code === 'string' && /^[A-Z0-9]{4,8}$/.test(i.code) ? i.code : null;
    if (known && code) { invite = { from, code, game: typeof i.game === 'string' ? i.game : null, at: Date.now() }; emit(); }
  } else receiveSocial(from.fid, i.kind);
}
async function startCloud(fid: string) {
  if (cloudFid === fid) return;
  if (cloudFid) stopInbox();
  cloudFid = fid;
  lastPublished = '';
  await publish(true);
  if (cloudFid !== fid) return;
  if (!(await listenInbox(fid, secret(), onInbox))) {
    // the server is not reachable yet (or not set up yet): try again in a minute
    cloudFid = '';
    setTimeout(() => { if (!cloudFid) void startCloud(myFid()); }, 60000);
    return;
  }
  // friends added back when adding was one-sided: ask each of them once, so they can accept and it becomes mutual
  // (anyone who already has me as a friend takes this quietly)
  if (!getPrefs().friendsMutual) {
    for (const f of getPrefs().friends ?? []) shout(f.fid);
    setPrefs({ friendsMutual: true });
  }
  if (!beat) {
    beat = setInterval(() => { if (document.visibilityState === 'visible') void publish(true); }, 120000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void publish(true); });
    let t: ReturnType<typeof setTimeout> | null = null;
    onPrefs(() => { if (t) clearTimeout(t); t = setTimeout(() => void publish(), 8000); });
  }
}
