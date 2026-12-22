import { useSyncExternalStore } from 'react';
import { randomId } from '../../engine';

/** Someone met in a room: what they looked like the last time, and when. */
export interface Friend { fid: string; name: string; avatar: number; photo?: string; frame?: string; seen: number; games?: number }

export interface Prefs {
  name: string;
  avatar: number;
  theme: string;
  sfx: boolean;
  /** spoken narrator and Luna (ElevenLabs); on unless turned off */
  voice?: boolean;
  music: boolean;
  volume: number; // 0..1
  reducedMotion: boolean;
  lang: 'en' | 'id';
  /** pixel or smooth render of the profile photo, shown in-game */
  photo?: string;
  /** square source copy kept so the pixel option can be toggled */
  photoSrc?: string;
  photoPixel: boolean;
  /** when this device's resident card was issued */
  issuedAt?: number;
  /** the player confirmed their name and photo at least once */
  onboarded?: boolean;
  /** saw the game introduction */
  introSeen?: boolean;
  /** the shell's look: the original noir pages or the iOS-style ones */
  look?: 'classic' | 'modern';
  /** cosmetics: coins, owned frames, the one worn, gacha pity, last daily bonus, games already paid out */
  coins?: number;
  owned?: string[];
  frame?: string;
  /** worn Mafia role-card skin and Undercover polaroid skin (item ids) */
  cardSkin?: string;
  /** Case of the Day: story chapters cleared (stars) and daily cases solved, by date and difficulty */
  cases?: { story: Record<string, number>; daily: Record<string, Record<string, { stars: number; ms: number }>> };
  /** Stellas waiting to be constellated, per item */
  stellas?: Record<string, number>;
  /** Shards of Moon / Lup (pull currencies for the card and photo banners) and their banners' pity */
  moonShards?: number;
  lupShards?: number;
  /** Shards of Dusk / Ink / Lamp: Cold Case, Sketch Artist and Case of the Day banners */
  duskShards?: number;
  inkShards?: number;
  lampShards?: number;
  /** Shards of Lens: the Profiler banner */
  lensShards?: number;
  /** worn Cold Case folder, Sketch Artist paper and Case of the Day notebook skins */
  ccSkin?: string;
  /** Luna's skin and Shards of Luna (Deep Cover) */
  lunaSkin?: string;
  lunaShards?: number;
  skSkin?: string;
  caseSkin?: string;
  /** the Profiler clue card skin worn */
  clueSkin?: string;
  /** the Night Cipher board set worn, and Shards of Blood (its banner's currency) */
  boardSkin?: string;
  bloodShards?: number;
  bannerPity?: Record<string, { leg: number; myth: number }>;
  /** per limited banner: the featured Mythical the player chose to get when they win the 50/50 */
  mythicTargets?: Record<string, string>;
  /** the wish history: "time.i|banner|skin|pity|lost", oldest first */
  wishLog?: string[];
  polaroid?: string;
  pity?: number;
  pulls?: number;
  fates?: number;
  stdFates?: number;
  stats?: Record<string, unknown>;
  daily?: { date: string; counts: Record<string, number>; claimed: string[]; bonus: boolean };
  streak?: { last: string; day: number };
  /** the Christmas event: advent doors opened, candy canes, presents found today, shop purchases */
  xmas?: { advent: number[]; candy: number; found: Record<string, number>; bought: string[]; played?: Record<string, number>; runs?: Record<string, number>; list?: Record<string, string[]>; best?: number };
  /** the Lantern Festival: lanterns lit, mandarin oranges, today's envelope, riddle and wishes, shop purchases */
  /** Valentine's Week: letters opened, chocolates, today's chocolate box, shop purchases */
  valentine?: { opened: number[]; chocs: number; bought: string[]; played?: Record<string, number>; box?: Record<string, number> };
  /** Ramadan Nights: lamps lit, dates (kurma), today's takjil box, sahur gift, riddle and good deeds, shop purchases */
  ramadan?: { lit: number[]; dates: number; bought: string[]; played?: Record<string, number>; takjil?: Record<string, number>; sahur?: Record<string, number>; riddle?: Record<string, { pick: number; ok: boolean }>; list?: Record<string, string[]> };
  lantern?: { lit: number[]; oranges: number; bought: string[]; played?: Record<string, number>; envelope?: Record<string, number>; riddle?: Record<string, { pick: number; ok: boolean }>; list?: Record<string, string[]> };
  /** snow and lights during the event (on unless turned off) */
  xmasFx?: boolean;
  /** a daily reminder from the installed app (this device only) */
  reminders?: boolean;
  /** New Year 2027: the gift taken, what the exchange sold, whether the fireworks played */
  ny?: { gift?: boolean; bought?: string[]; seenFireworks?: boolean; eve?: boolean; rockets?: number[] };
  achClaimed?: string[];
  /** level milestones and complete collections already claimed ('lv10', 'set-carnival') */
  mileClaimed?: string[];
  /** this week's challenge: counters since Monday, what was claimed, the all-three bonus */
  weekly?: { week: string; counts: Record<string, number>; claimed: string[]; bonus: boolean };
  /** the Shop's limits this round: what was bought today, this week and this Star Shop round (lib/shop.ts) */
  shopLog?: Record<string, number>;
  /** Moonstone, the premium currency */
  moonstones?: number;
  /** the top-up packs already bought once (their first-buy bonus is used) */
  moonPacks?: number[];
  /** the Weekly Moon Pack: the day it was bought, and which of its 7 days were claimed (0 = the day it was bought) */
  weekPack?: { from: string; got: number[] };
  /** the battle pass: level XP, premium, claimed levels, goals (pass.ts) */
  bpass?: import('./pass').PassState;
  bpassCarry?: import('./pass').PassCarry;
  /** boost cards: games left with 2× XP and 2× Stardust, and the extra XP they have paid so far */
  boosts?: { xp: number; coin: number; bonusXp: number };
  cons?: Record<string, number>;
  shards?: number;
  levels?: Record<string, number>;
  firstTenUsed?: boolean;
  /** (not shown to players) the pull, between 10 and 20, on which a new signed-in account gets its first Mythical */
  luckyAt?: number;
  /** that first Mythical has come (or the window has passed) */
  luckyDone?: boolean;
  mythicPity?: number;
  mythicPityStd?: number;
  mythicGuaranteed?: boolean;
  lastDaily?: string;
  paidGames?: string[];
  /** signed-in cloud account, if any */
  cloudUid?: string;
  cloudEmail?: string;
  /** saw the Undercover tutorial */
  ucIntroSeen?: boolean;
  /** slide tutorials already seen, by game */
  tutSeen?: Record<string, boolean>;
  /** Alibi: the solo Daily, by date */
  alibi?: { daily: Record<string, { score: number; of: number; ms: number }> };
  /** the game opened most recently, for the home screen */
  lastGame?: string;
  recentGames?: string[];
  favouriteSkins?: string[];
  profileScene?: 'skyline' | 'aurora' | 'eclipse';
  profileBio?: string;
  /** vibrate on taps and events (phones that support it) */
  haptics?: boolean;
  /** Casino Heist: chips (never coins), heat, records */
  casino?: { chips: number; day: string; heat: number; best: number; heists: number; caught: number; spins: number };
  /** Deep Cover: results by date (depth and the answers given) and the deepest day */
  /** Night Cipher's counters for the achievements (lib/cipherStats.ts) */
  cipher?: Record<string, number>;
  deepcover?: { daily: Record<string, { depth: number; picks: (string | null)[]; tiers: number[]; typed?: (string | null)[]; placed?: { rank: number | null; total: number } }>; best: number; ascent?: Record<string, number> };
  /** reduce motion: looping effects stop (unset = follow the phone's own setting) */
  calm?: boolean;
  /** battery saver. Unset: touch screens get the gentle saver (small skins still, menus sleep). true (the player's own
   *  switch): the full lite mode on top, where nothing moves on its own (lib/perf.ts, lib/motion.ts) */
  saver?: boolean;
  /** battery saver level, 0 (off) to 5 (max); unset: from `saver`/`autoLite` (see saverLevel in lib/motion.ts) */
  saverLevel?: 0 | 1 | 2 | 3 | 4 | 5;
  /** show the FPS meter */
  fps?: boolean;
  /** the full lite mode was switched on automatically because this phone kept dropping frames */
  autoLite?: boolean;
  guestId: string | null;
  secret: string | null;
  localId: string;
  /** public id other players use to add you as a friend (kept in the cloud save) */
  friendId?: string;
  /** proves the friend code is mine to the friends server (kept with the account, never shown) */
  friendSecret?: string;
  /** redeem codes already used on this account */
  redeemed?: string[];
  /** people you added as friends, and people you played with recently */
  friends?: Friend[];
  /** friend requests waiting for my answer, and the ones I sent that are not answered yet */
  friendRequests?: Friend[];
  sentRequests?: Friend[];
  /** friends added before requests existed have been asked once, so one-sided friendships can become mutual */
  friendsMutual?: boolean;
  recent?: Friend[];
  /** who liked and follows me, who I like and follow, and the skins I show off */
  social?: { likers: string[]; followers: string[]; following: string[]; liked: string[]; flex?: string[] };
}

const KEY = 'nightfall.prefs.v1';
const THEME_IDS = ['blood', 'mainframe', 'amber', 'cold', 'bone'];
const NAMES = ['Raven', 'Ash', 'Juniper', 'Sable', 'Wren', 'Orion', 'Vesper', 'Lark', 'Echo', 'Nyx'];

function load(): Prefs {
  const base: Prefs = {
    name: NAMES[Math.floor(Math.random() * NAMES.length)],
    avatar: Math.floor(Math.random() * 24),
    theme: 'blood',
    sfx: true,
    music: true,
    volume: 0.6,
    reducedMotion: false,
    photoPixel: true,
    lang: typeof navigator !== 'undefined' && /^id\b|^in\b/i.test(navigator.language || '') ? 'id' : 'en',
    guestId: null,
    secret: null,
    localId: randomId(12),
    friendId: randomId(10),
    friendSecret: randomId(24)
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = { ...base, ...JSON.parse(raw) } as Prefs;
      if (!saved.friendId) saved.friendId = randomId(10);
      if (!saved.friendSecret) saved.friendSecret = randomId(24);
      if (!THEME_IDS.includes(saved.theme)) saved.theme = base.theme; // themes from the old look
      return saved;
    }
  } catch { /* ignore */ }
  return base;
}

let prefs = load();
const listeners = new Set<() => void>();

export function getPrefs() {
  return prefs;
}
let stored = true;
/** False when the last save could not be written even after slimming it (storage full or blocked). */
export const prefsStored = () => stored;
/** The same prefs without the large, replaceable parts: other players' photos and the original of my photo. */
function slim(p: Prefs): Prefs {
  const noPhoto = <T extends { photo?: string }>(l?: T[]) => l?.map((x) => ({ ...x, photo: undefined }));
  return { ...p, photoSrc: undefined, recent: noPhoto(p.recent), friends: noPhoto(p.friends) };
}
function write(p: Prefs) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch { return false; }
}
/** Make room in the browser's storage: drop caches that refill themselves, then shorten the match history. */
function freeSpace() {
  try {
    localStorage.removeItem('nightfall.dc.verdicts.v1'); // answer checks, asked again when needed
    localStorage.removeItem('nightfall.p2p.last.v1');
    const h = localStorage.getItem('nightfall.history.v1');
    if (h && h.length > 200000) { const list = JSON.parse(h); if (Array.isArray(list)) localStorage.setItem('nightfall.history.v1', JSON.stringify(list.slice(-20))); }
  } catch { /* nothing more to do */ }
}
export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch };
  // the browser's storage can fill up: then keep the progress and drop the photos, rather than silently keep an old save
  if (write(prefs)) stored = true;
  else if ((freeSpace(), write(prefs))) stored = true;
  else if (write(slim(prefs))) { prefs = slim(prefs); stored = true; }
  else stored = false;
  listeners.forEach((l) => l());
}
export function usePrefs() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => prefs
  );
}

/** Call back on every change (used by the cloud save). */
export function onPrefs(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
