import { getPrefs, setPrefs, usePrefs } from './prefs';
import { FRAMES, RARITY_ORDER, itemById, slotOf, wallet } from './cosmetics';
import { stats } from './progress';
import { cleanFid } from '../../shared/protocol';

/* ============================================================ profiles, follows and likes
 * Every player has a public card: their look, a few numbers, how many likes and followers they have, and up
 * to six skins they choose to show off ("flex"), each with its constellation. Cards, likes and follows travel
 * phone to phone over the friends channel (lib/friends.ts); each player keeps their own counts. */

export const FLEX_MAX = 6;
export interface FlexItem { id: string; cons: number; level: number }
export interface PublicCard {
  fid: string; name: string; avatar: number; photo?: string; frame?: string;
  games: number; wins: number; mafia: number; uc: number; deepBest: number;
  likes: number; followers: number; following: number;
  flex: FlexItem[];
}
export interface Social { likers: string[]; followers: string[]; following: string[]; liked: string[]; flex?: string[] }
export const social = (): Social => ({ likers: [], followers: [], following: [], liked: [], ...(getPrefs().social ?? {}) });
export function useSocial() { usePrefs(); return social(); }
const save = (s: Social) => setPrefs({ social: s });

/** What I show off: my picks, or my rarest skins if I have not chosen. */
export function myFlex(): FlexItem[] {
  const p = getPrefs();
  const owned = wallet().owned;
  const picked = (social().flex ?? []).filter((id) => owned.includes(id));
  const ids = picked.length ? picked : FRAMES.filter((f) => !f.tone && owned.includes(f.id) && (f.rarity === 'sovereign' || f.rarity === 'special' || f.rarity === 'eternal' || f.rarity === 'celestial' || f.rarity === 'mythical' || f.rarity === 'legendary'))
    .sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) || (p.cons?.[b.id] ?? 0) - (p.cons?.[a.id] ?? 0)).slice(0, 3).map((f) => f.id);
  return ids.slice(0, FLEX_MAX).map((id) => ({ id, cons: p.cons?.[id] ?? 0, level: slotOf(itemById(id)!) === 'frame' ? p.levels?.[id] ?? 1 : 1 }));
}
export function setFlex(ids: string[]) { save({ ...social(), flex: ids.slice(0, FLEX_MAX) }); }

export function myCard(frame?: string): PublicCard {
  const p = getPrefs();
  const s = stats();
  const so = social();
  return {
    fid: p.friendId ?? '', name: p.name, avatar: p.avatar, photo: p.photo && p.photo.length < 24000 ? p.photo : undefined, frame,
    games: s.games, wins: s.wins, mafia: s.mafiaGames, uc: s.ucGames, deepBest: p.deepcover?.best ?? 0,
    likes: so.likers.length, followers: so.followers.length, following: so.following.length, flex: myFlex()
  };
}

/** A card that came from someone else: only what it should hold, within sensible sizes. */
export function cleanCard(c: unknown): PublicCard | null {
  const o = c as Partial<PublicCard> | null;
  const fid = cleanFid(o?.fid);
  if (!o || !fid) return null;
  const n = (v: unknown) => Math.max(0, Math.min(1e9, Math.floor(Number(v) || 0)));
  return {
    fid, name: String(o.name ?? '?').slice(0, 24), avatar: Math.max(0, Math.min(23, n(o.avatar))),
    photo: typeof o.photo === 'string' && o.photo.startsWith('data:image/') && o.photo.length < 24000 ? o.photo : undefined,
    frame: typeof o.frame === 'string' && o.frame.length < 80 ? o.frame : undefined,
    games: n(o.games), wins: n(o.wins), mafia: n(o.mafia), uc: n(o.uc), deepBest: n(o.deepBest),
    likes: n(o.likes), followers: n(o.followers), following: n(o.following),
    flex: (Array.isArray(o.flex) ? o.flex : []).slice(0, FLEX_MAX).filter((f) => f && itemById(String(f.id))).map((f) => ({ id: String(f.id), cons: Math.min(6, n(f.cons)), level: Math.min(3, Math.max(1, n(f.level))) }))
  };
}

/** Someone liked, unliked, followed or unfollowed me. */
export function receiveSocial(from: string, kind: string) {
  const s = social();
  const add = (list: string[]) => (list.includes(from) ? list : [...list, from].slice(-5000));
  const del = (list: string[]) => list.filter((x) => x !== from);
  if (kind === 'like') save({ ...s, likers: add(s.likers) });
  else if (kind === 'unlike') save({ ...s, likers: del(s.likers) });
  else if (kind === 'follow') save({ ...s, followers: add(s.followers) });
  else if (kind === 'unfollow') save({ ...s, followers: del(s.followers) });
}
/** My side of a like or follow. */
export function markSocial(fid: string, kind: 'like' | 'unlike' | 'follow' | 'unfollow') {
  const s = social();
  if (kind === 'like') save({ ...s, liked: [...new Set([...s.liked, fid])] });
  else if (kind === 'unlike') save({ ...s, liked: s.liked.filter((x) => x !== fid) });
  else if (kind === 'follow') save({ ...s, following: [...new Set([...s.following, fid])] });
  else save({ ...s, following: s.following.filter((x) => x !== fid) });
}
