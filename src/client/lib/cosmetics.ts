import { getPrefs, setPrefs } from './prefs';
import { profileExtra, send } from '../online/socket';
import { claimStreak, recordGame, recordWishes } from './progress';
import { candyForGame, snBonus, snCoins } from './xmas';
import { orangesForGame } from './lantern';
import { datesForGame } from './ramadan';
import { chocsForGame, type VGame } from './valentine';
import { boostCoins } from './shop';
import { toast } from './toast';
import { t } from './i18n';
import type { GameInfo } from './progress';
import { BOARD_SETS } from './boardSkins';

/** Event tiers, for skins from an event (its shop, calendar or gift), never from a wish, never back once it ends,
 *  and not counted in achievements: 'special' (just above Epic), 'eternal' (above Legendary), 'celestial' (above Mythical). */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythical' | 'special' | 'eternal' | 'celestial' | 'sovereign';
/** Sovereign sits above everything: the paid track of a battle pass, bought with Moonstone. */
export const EVENT_TIERS: Rarity[] = ['special', 'eternal', 'celestial', 'sovereign'];
export const isEventTier = (r?: Rarity) => !!r && EVENT_TIERS.includes(r);
/** The skins achievements and collection medals count: everything but the event tiers. */
export const countedOwned = () => wallet().owned.filter((id) => !isEventTier(itemById(id)?.rarity));

export interface FrameDef {
  id: string;
  name: string;
  rarity: Rarity;
  /** CSS for the ring drawn around the avatar */
  ring: React.CSSProperties;
  /** class with an animation, defined in styles.css */
  anim?: string;
  /** a small ornament on top (emoji or text) */
  crown?: string;
  /** Mythicals are drawn as full illustrations instead of a ring */
  art?: 'galaxy' | 'vdaychoco' | 'vdayribbon' | 'vdaylock' | 'vdayrosemoon' | 'eclipse' | 'astrolabe' | 'constellation' | 'wreath' | 'kitten' | 'lace' | 'bunny' | 'gingham' | 'clover' | 'berry' | 'bakery' | 'citrus' | 'pearl' | 'kittycloud' | 'cream' | 'sprinkles' | 'sun' | 'xcane' | 'xdeer' | 'xglobe' | 'xginger' | 'xsanta' | 'aurora' | 'polarstar' | 'snowfox' | 'icecrown' | 'frostfern' | 'glacier' | 'snowdrift' | 'pinefrost' | 'midnight' | 'mintaurora' | 'nyfireworks' | 'nynights' | 'nymidnight' | 'nytoast' | 'nebulabloom' | 'clockmoon' | 'cometcrown' | 'comettail' | 'starfall' | 'moonlace' | 'starlitdots' | 'moonstone' | 'smokering' | 'jellyqueen' | 'angler' | 'biolum' | 'sunkenpearl' | 'kraken' | 'bubblering' | 'coral' | 'deepblue' | 'blackswan' | 'koipond' | 'sakurastorm' | 'velvetrose' | 'goldfeather' | 'jadevine' | 'ivyvine' | 'pearlstring' | 'oceanwave' | 'midcarnival' | 'stainedglass' | 'thundercrown' | 'neonnoir' | 'obsidian' | 'ferris' | 'pixelborder' | 'candystripe' | 'copperwire' | 'crimsoneclipse' | 'masqmask' | 'operacurtain' | 'silvermask' | 'rubyveil' | 'blackfeather' | 'goldfiligree' | 'velvetribbon' | 'lnydragon' | 'lnysky' | 'lnymoon' | 'lnypaper' | 'lnyfirecracker' | 'lnyplum' | 'lnycoin' | 'lnyknot' | 'lnysilk' | 'bpcrescent' | 'bptide' | 'bpcrown' | 'bpcrown2' | 'cupidarrow' | 'sealedletter' | 'petalrain' | 'lovebirds' | 'candyhearts' | 'heartstitch' | 'kissmark' | 'lovenote' | 'locomotive' | 'goldticket' | 'stationclock' | 'raillantern' | 'signallights' | 'starlitrails' | 'ticketpunch' | 'brassrivets' | 'steampuff' | 'cauldron' | 'crystalball' | 'philstone' | 'blackcat' | 'broomstick' | 'spellbook' | 'potions' | 'runecircle' | 'toadstools' | 'raindrop' | 'umbrella' | 'ripples' | 'paperboat' | 'windowfog' | 'drizzle' | 'greysky' | 'snailtrail' | 'teddy' | 'cherrybow' | 'polkaheart' | 'daisychain' | 'supernova' | 'asteroids' | 'wormhole' | 'rmdhilal' | 'rmdmaghrib' | 'rmdfitri' | 'rmdkurma' | 'rmdbedug' | 'rmdketupat' | 'rmdpelita' | 'rmdcolok' | 'rmdmudik' | 'bpcoin' | 'bpplayer' | 'bpcab' | 'bpcab2';
  /** the photo inside is cut round to match a round frame */
  round?: boolean;
  /** a colour of another frame, not a frame of its own: it shows as that frame in the closet, with a colour to
   *  pick, and never counts in the collection (the battle-pass recolours at level 60) */
  tone?: { of: string; name: string; /** the premium pass level that gives it */ lv?: number };
  /** the name of a frame's own colour, when it has other colours to pick */
  toneName?: string;
  /** which banner a Mythical belongs to */
  pool?: 'limited' | 'standard' | 'event';
  /** what it dresses: the avatar frame (default), the Mafia role card, or the Undercover polaroid */
  slot?: Slot;
  card?: CardSkin;
  pol?: PolSkin;
  /** Cold Case folder, Sketch Artist paper, or Case of the Day notebook */
  doc?: DocSkin;
  /** Luna the moth (Deep Cover) */
  moth?: MothSkin;
  /** the Profiler clue card */
  clue?: ClueSkin;
  /** a Night Cipher board set: the stones, the wall, the trail and the splash, drawn as one */
  board?: BoardSkin;
}

/** A Profiler clue card: the paper, its ink, the header and stamp colour, the sealed back, and a drawing of its own. */
/** frame: the card itself turns into something (a house, a star board, a calling card), drawn round its edges */
export interface ClueSkin { paper: string; ink: string; accent: string; back: string; art: string; frame?: 'ginger' | 'board' | 'phantom' | 'moon' | 'arcade' | 'pavilion' | 'arch' | 'office' | 'post' | 'sleeper' | 'archive'; /** its own C2 buttons, C4 desk and C6 stamp, drawn for it alone */ cons?: 'rain' | 'post' | 'sleeper' | 'archive' }

/** A Night Cipher board set. `art` picks its drawings (stones, wall, splash: wordgrid/BoardSets.tsx); the colours dress
 *  the parts every set shares: the stone, the stone being traced, the letters, the rim, the trail and the wall. */
export type BoardArt = 'well' | 'plank' | 'bathtile' | 'newsprint' | 'brick' | 'fogglass' | 'grave' | 'asylum' | 'musicbox' | 'bone' | 'wax' | 'doll' | 'swamp' | 'raven' | 'clock' | 'masque' | 'chapel' | 'lab' | 'moonrite' | 'spirits' | 'frost' | 'lantern' | 'crescent' | 'thorns';
export interface BoardSkin { art: BoardArt; stone: string; hot: string; ink: string; inkHot: string; rim: string; trail: [string, string]; wall: string; glow: string }

/** Luna's colours: fore and hind wing gradient, wing edge, eye spots, body, eyes, the glow round her. */
export interface MothSkin {
  w1: string; w2: string; edge: string; spot: string; body: string; eye: string; glow: string;
  fx?: 'dust' | 'fire' | 'skull' | 'frost' | 'atlas' | 'owl' | 'firefly' | 'xmas' | 'bunny' | 'kitty' | 'berry' | 'candy' | 'bee' | 'bat' | 'wisp' | 'shroom' | 'lantern' | 'ramadan' | 'valentine' | 'crane' | 'paperfox' | 'paperboat' | 'paperlantern' | 'fold' | 'pendulum' | 'musicbox' | 'pocketwatch' | 'windkey' | 'gearmoth' | 'whale' | 'seahorse' | 'shrimp' | 'jelly' | 'bubble' | 'werewolf' | 'vampire' | 'ghost' | 'raven' | 'thief' | 'kitsune' | 'token' | 'robo' | 'balloon' | 'kite' | 'pinwheel' | 'zeppelin' | 'cloud' | 'dandelion' | 'humming' | 'ladybug' | 'tulip' | 'bloom';
  /** a different creature drawn in Luna's place */
  shape?: 'owl' | 'firefly' | 'bunny' | 'kitty' | 'bat' | 'whale' | 'seahorse' | 'shrimp' | 'werewolf' | 'vampire' | 'jelly' | 'ghost' | 'raven' | 'thief' | 'kitsune' | 'lny' | 'hilal' | 'rosebud' | 'crane' | 'paperfox' | 'paperboat' | 'paperlantern' | 'fold' | 'pendulum' | 'musicbox' | 'pocketwatch' | 'windkey' | 'gearmoth' | 'sea' | 'token' | 'robo' | 'balloon' | 'kite' | 'pinwheel' | 'zeppelin' | 'cloud' | 'dandelion' | 'humming' | 'ladybug' | 'tulip' | 'bloom' | 'drake';
  /** a keepsake carried by the Ocean Friends Epics (shape 'sea'), what the Sky Voyage clouds bring (shape 'cloud'), the
   *  flower a Dandelion Breeze Epic is (shape 'bloom') */
  acc?: 'star' | 'foam' | 'pearl' | 'shell' | 'sun' | 'rainbow' | 'drop' | 'plane' | 'sakura' | 'daisy' | 'clover' | 'violet' | 'ofrog' | 'ofish' | 'ostar' | 'oheart' | 'cog' | 'spring' | 'bolt' | 'dial';
  /** the colour the moon starts from (it still turns red case by case), for the Mythicals */
  moon?: [number, number, number];
}

export type Slot = 'frame' | 'card' | 'polaroid' | 'dossier' | 'sketchbook' | 'casefile' | 'moth' | 'clue' | 'board';
export const SLOTS: Slot[] = ['frame', 'card', 'polaroid', 'dossier', 'sketchbook', 'casefile', 'moth', 'clue', 'board'];
export const slotOf = (f: FrameDef): Slot => f.slot ?? 'frame';
/** Where each slot's worn item is kept. */
export const SLOT_FIELD = { frame: 'frame', card: 'cardSkin', polaroid: 'polaroid', dossier: 'ccSkin', sketchbook: 'skSkin', casefile: 'caseSkin', moth: 'lunaSkin', clue: 'clueSkin', board: 'boardSkin' } as const;

/** A paper skin: the Cold Case folder, the Sketch Artist sheet, the Case of the Day notebook. */
export type DocFx = 'sheen' | 'snow' | 'pulse' | 'stars' | 'radar' | 'cipher' | 'swirl' | 'gold' | 'web' | 'rain' | 'xmas' | 'lantern' | 'ramadan' | 'valentine' | 'blueprint' | 'loot' | 'wanted' | 'cartridge' | 'tickets' | 'sprite';
export interface DocSkin {
  /** the surface (CSS background) */
  bg: string;
  /** text on it */
  ink: string;
  /** stamps, highlights, the folder tab */
  accent: string;
  /** ruled lines (notebook / sketch paper) */
  line?: string;
  /** the clipboard / binding / folder tab colour */
  edge?: string;
  fx?: DocFx;
  /** a drawing of its own over the corners (the Ramadan skins) */
  art?: DocArt;
}
export type DocArt = 'sahur' | 'arabesque' | 'journal' | 'admirer' | 'rosesketch' | 'lovenotes';

/** A Mafia role card: what the sealed back looks like. */
export interface CardSkin {
  back: string;
  edge: string;
  ink: string;
  stamp: string;
  emblem: 'eye' | 'moon' | 'skull' | 'crown' | 'key' | 'star4' | 'sun';
  fx?: 'sheen' | 'stars' | 'embers' | 'absolute' | 'snow' | 'waves' | 'math' | 'time' | 'xmas' | 'valentine' | 'contract' | 'revolver' | 'cigar' | 'bullets' | 'fedora' | 'catburglar' | 'donut' | 'bunnyboss' | 'duckie' | 'hamster' | 'paws' | 'berry' | 'heartlock' | 'cloud' | 'candy' | 'lantern' | 'ramadan' | 'sunkiss' | 'poolside' | 'aviator' | 'palms' | 'orangeslice' | 'aether' | 'chimes' | 'feather' | 'gust' | 'lining' | 'fullmoon' | 'moonlit' | 'pixelchase' | 'claw';
}
/** An Undercover polaroid on the board. */
export interface PolSkin {
  paper: string;
  ink: string;
  pin?: string;
  extra?: 'tape' | 'stain' | 'film' | 'uv' | 'nova' | 'xmas' | 'valentine' | 'summer' | 'blackhole' | 'angel' | 'kitty' | 'bakery' | 'stickers' | 'rainbow' | 'bubbles' | 'washi' | 'lantern' | 'ramadan' | 'heist' | 'arcade' | 'rainglass' | 'umbrella' | 'puddle' | 'warmcup';
  fx?: 'sheen' | 'pulse' | 'snow';
}

/** refund = shards for a duplicate; upgrade = shards for ★2 (★3 costs double) */
export const RARITY: Record<Rarity, { name: string; color: string; weight: number; refund: number; upgrade: number }> = {
  common: { name: 'Common', color: '#c9c3b8', weight: 60, refund: 5, upgrade: 20 },
  rare: { name: 'Rare', color: '#4aa3f0', weight: 28, refund: 15, upgrade: 45 },
  epic: { name: 'Epic', color: '#a45cff', weight: 10, refund: 40, upgrade: 90 },
  legendary: { name: 'Legendary', color: '#f2b134', weight: 2, refund: 100, upgrade: 180 },
  mythical: { name: 'Mythical', color: '#3fe6d0', weight: 0, refund: 250, upgrade: 360 },
  special: { name: 'Special', color: '#ff5f8a', weight: 0, refund: 70, upgrade: 90 },
  eternal: { name: 'Eternal', color: '#ffd98a', weight: 0, refund: 170, upgrade: 180 },
  celestial: { name: 'Celestial', color: '#b8c8ff', weight: 0, refund: 320, upgrade: 360 },
  sovereign: { name: 'Sovereign', color: '#ffe08a', weight: 0, refund: 400, upgrade: 520 }
};
/** Mythical is drawn as a teal-to-violet gradient wherever it appears. */
export const MYTHIC_GRADIENT = 'linear-gradient(135deg, #3fe6d0 0%, #4aa3f0 45%, #8a4dff 100%)';
/** Special (once-only event frames): rose and gold. */
export const SPECIAL_GRADIENT = 'linear-gradient(135deg, #ffd36b 0%, #ff5f8a 50%, #ffb347 100%)';
/** Eternal: white gold. Celestial: starlight, white through ice blue to lilac and rose. */
export const ETERNAL_GRADIENT = 'linear-gradient(135deg, #fff6d8 0%, #f2c14e 40%, #ffffff 60%, #e8a93a 100%)';
export const CELESTIAL_GRADIENT = 'linear-gradient(135deg, #ffffff 0%, #9fd8ff 30%, #c6a8ff 62%, #ffd1f0 100%)';
/** Sovereign: molten gold shot through with moonlight; drawn moving wherever it can (see .sov-text). */
export const SOVEREIGN_GRADIENT = 'linear-gradient(110deg, #fff6dc 0%, #e8c27a 18%, #fff2c4 30%, #9fd8ff 44%, #c6a8ff 56%, #ffd1f0 66%, #e8c27a 80%, #fff6dc 100%)';
/** The gradient a rarity's name is written in, if it has one. */
export const RARITY_GRADIENT: Partial<Record<Rarity, string>> = { mythical: MYTHIC_GRADIENT, special: SPECIAL_GRADIENT, eternal: ETERNAL_GRADIENT, celestial: CELESTIAL_GRADIENT, sovereign: SOVEREIGN_GRADIENT };
/** Lowest to highest. Each event tier sits just below its wish tier: Special under Epic, Eternal under Legendary,
 *  Celestial under Mythical; Sovereign stays on top. */
/** Each event tier sits one step above its partner: Special over Epic, Eternal over Legendary, Celestial over Mythical. */
export const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'special', 'legendary', 'eternal', 'mythical', 'celestial', 'sovereign'];

// ------------------------------------------------------------------ banners
export type BannerId = 'standard' | 'limited' | 'monsoon' | 'valentine' | 'train' | 'library' | 'origami' | 'clockwork' | 'observatory' | 'abyss' | 'swan' | 'carnival' | 'masquerade' | 'lantern' | 'moon' | 'lup' | 'xmas' | 'charm' | 'dusk' | 'ink' | 'lamp' | 'luna' | 'vigil' | 'oath' | 'dream' | 'sweet' | 'sticker' | 'aurora' | 'sunkiss' | 'aether' | 'ocean' | 'bloodmoon' | 'love' | 'express' | 'witching' | 'rainy' | 'charm2' | 'galaxy2' | 'ramadan' | 'sky' | 'dandelion' | 'lens' | 'wall';
export interface Banner {
  id: BannerId;
  /** what it drops: avatar frames, Mafia role cards, or Undercover polaroids */
  slot: Slot;
  /** a themed limited banner drops every kind of skin, not just one */
  slots?: Slot[];
  /** one line under the banner name */
  blurb?: string;
  name: string;
  /** chance of a Mythical in percent (limited only) */
  mythical: number;
  /** last moment the banner can be pulled on (ms since epoch), if limited */
  endsAt?: number;
  /** first moment it opens: a scheduled banner stays hidden until then */
  startsAt?: number;
  /** the frame rotation: a 2-week banner (three Mythicals, no pick) or a 21-day one (one or two, pick yours) */
  track?: 'fortnight' | 'triweek';
  /** a banner that comes back with its old frames and a few new ones */
  encore?: boolean;
  featured: string[];
}
/** Galaxy Rift runs for 24 days: 27 Nov to 21 Dec 2026 (ends at midnight, Jakarta time). */
/** Galaxy Rift closed early, on 15 Dec 2026, for Aurora. */
export const LIMITED_ENDS = Date.UTC(2026, 11, 14, 17, 0, 0);
/** 17 Dec 2026, 00:00 in Jakarta: the old limited banners closed and the new rotation began. */
export const ROTATION_STARTS = Date.UTC(2026, 11, 16, 17, 0, 0);
/** Aurora: 15 to 17 Dec 2026, closed early for the new rotation (Abyss). */
export const AURORA_ENDS = ROTATION_STARTS;
export const MYTHIC_PITY = 90;
/** How many pulls the wish history keeps. */
export const WISH_LOG_MAX = 600;
export interface WishEntry { at: number; banner: BannerId; id: string; pity: number; lost: boolean }
/** The wish history, newest first. */
export function wishHistory(): WishEntry[] {
  return (getPrefs().wishLog ?? []).map((e) => {
    const [ts, banner, id, pity, lost] = e.split('|');
    return { at: parseInt(ts.split('.')[0], 36), banner: banner as BannerId, id, pity: Number(pity) || 0, lost: lost === '1' };
  }).filter((e) => Number.isFinite(e.at) && !!e.id).reverse();
}
/** Blood Oath, Sweet Heist (Mafia cards), Sweet Dreams, Owl's Vigil (Luna) and Ribbon & Lace (frames) closed early on
 *  17 Dec 2026 for the first banners of the new rotation. Sticker Party and Silent Night still run to the end of December. */
export const OATH_ENDS = ROTATION_STARTS;
export const DREAM_ENDS = ROTATION_STARTS;
export const SWEET_ENDS = ROTATION_STARTS;
export const STICKER_ENDS = Date.UTC(2026, 11, 31, 17, 0, 0);
/** Rainy Season takes over the Undercover photo slot the moment Sticker Party ends: 1 Jan 00:00 WIB, for 21 days. */
export const MONSOON_STARTS = STICKER_ENDS;
export const MONSOON_ENDS = MONSOON_STARTS + 21 * 86400000;
/** Valentine's Night: the WISH banner of Valentine's Week, two weeks from 7 February */
export const VDAY_BANNER_STARTS = Date.UTC(2027, 1, 7) - 7 * 3600000;
export const VDAY_BANNER_ENDS = Date.UTC(2027, 1, 21) - 7 * 3600000;
export const XMAS_ENDS = Date.UTC(2026, 11, 31, 17, 0, 0);
export const CHARM_ENDS = ROTATION_STARTS;
export const VIGIL_ENDS = ROTATION_STARTS;
/** The frame rotation, all at midnight in Jakarta: 2-week banners and 21-day banners. */
const WIB = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) - 7 * 3600000;
export const OBSERVATORY_STARTS = WIB(2026, 12, 17);
export const OBSERVATORY_ENDS = WIB(2026, 12, 31);
export const SWAN_STARTS = WIB(2026, 12, 31);
export const SWAN_ENDS = WIB(2027, 1, 14);
export const ABYSS_STARTS = WIB(2026, 12, 17);
export const ABYSS_ENDS = WIB(2027, 1, 7);
export const CARNIVAL_STARTS = WIB(2027, 1, 14);
export const CARNIVAL_ENDS = WIB(2027, 1, 28);
export const MASQUERADE_STARTS = WIB(2027, 1, 7);
export const MASQUERADE_ENDS = WIB(2027, 1, 28);
/** After them: Midnight Express then Witching Hour on the 2-week track, Love Letter then Rainy Window on the 21-day
 *  track, then two banners come back: Ribbon & Lace Encore (2 weeks) and Galaxy Rift Encore (21 days). */
export const EXPRESS_STARTS = WIB(2027, 1, 28);
export const EXPRESS_ENDS = WIB(2027, 2, 11);
export const WITCHING_STARTS = WIB(2027, 2, 11);
export const WITCHING_ENDS = WIB(2027, 2, 25);
export const CHARM2_STARTS = WIB(2027, 2, 25);
export const CHARM2_ENDS = WIB(2027, 3, 11);
export const LOVE_STARTS = WIB(2027, 1, 28);
export const LOVE_ENDS = WIB(2027, 2, 18);
export const RAINY_STARTS = WIB(2027, 2, 18);
export const RAINY_ENDS = WIB(2027, 3, 11);
export const GALAXY2_STARTS = WIB(2027, 3, 11);
export const GALAXY2_ENDS = WIB(2027, 4, 1);
/** Lantern Night runs with the Lantern Festival (lantern.ts keeps the same dates; they can't be imported here without a cycle). */
/** Mafia cards and Luna, a new pair every 21 days: Sunkiss and Ocean Friends from 17 December, then
 *  Aether and The Wind and Blood Moon from 7 to 28 January (midnight in Jakarta). */
export const SUNKISS_STARTS = WIB(2026, 12, 17);
export const SUNKISS_ENDS = WIB(2027, 1, 7);
export const AETHER_STARTS = WIB(2027, 1, 7);
export const AETHER_ENDS = WIB(2027, 1, 28);
export const OCEAN_STARTS = SUNKISS_STARTS;
export const OCEAN_ENDS = SUNKISS_ENDS;
export const BLOODMOON_STARTS = AETHER_STARTS;
export const BLOODMOON_ENDS = AETHER_ENDS;
/** The next Luna limited banners, 21 days each: Sky Voyage from 22 February to 15 March 2027, then Dandelion Breeze
 *  to 5 April (midnight in Jakarta). */
export const SKY_STARTS = WIB(2027, 2, 22);
export const SKY_ENDS = WIB(2027, 3, 15);
export const DANDELION_STARTS = SKY_ENDS;
export const DANDELION_ENDS = WIB(2027, 4, 5);
/** Profiler limited banners: Sleeper Train right after Rainy Season, Old Library alongside Sky Voyage */
export const TRAIN_STARTS = WIB(2027, 1, 22);
export const TRAIN_ENDS = WIB(2027, 2, 5);
export const LIBRARY_STARTS = WIB(2027, 2, 22);
export const LIBRARY_ENDS = WIB(2027, 3, 15);
/** Deep Cover limited banners: Origami between Blood Moon and Valentine's Night, Clockwork after Dandelion Breeze */
export const ORIGAMI_STARTS = WIB(2027, 1, 28);
export const ORIGAMI_ENDS = WIB(2027, 2, 7);
export const CLOCKWORK_STARTS = DANDELION_ENDS;
export const CLOCKWORK_ENDS = WIB(2027, 4, 26);
export const LANTERN_BANNER_STARTS = WIB(2027, 1, 29);
export const LANTERN_BANNER_ENDS = WIB(2027, 2, 22);
/** Ramadan Nights runs with the Ramadan event (ramadan.ts keeps the same dates): 8 February to the end of 17 March 2027. */
export const RAMADAN_BANNER_STARTS = WIB(2027, 2, 8);
export const RAMADAN_BANNER_ENDS = WIB(2027, 3, 18);
export const BANNERS: Banner[] = [
  { id: 'xmas', slot: 'frame', name: 'Silent Night', mythical: 0.2, endsAt: XMAS_ENDS, slots: ['frame', 'card', 'polaroid', 'dossier', 'sketchbook', 'casefile', 'moth', 'clue', 'board'], featured: ['xmas-wreath', 'card-xmas', 'pol-xmas', 'cc-xmas', 'sk-xmas', 'cf-xmas', 'moth-xmas', 'clue-xmas', 'nb-xmas'], blurb: 'The Christmas set: a Mythical wreath frame and a Legendary skin for every game, from the Mafia card to Luna and the Profiler clue card. Every Mythical is a 50/50.' },
  { id: 'lantern', slot: 'frame', name: 'Lantern Night', mythical: 0.2, startsAt: LANTERN_BANNER_STARTS, endsAt: LANTERN_BANNER_ENDS, slots: ['frame', 'card', 'polaroid', 'dossier', 'sketchbook', 'casefile', 'moth', 'clue', 'board'], featured: ['lny-dragon', 'lny-sky', 'card-lny', 'pol-lny', 'cc-lny', 'sk-lny', 'cf-lny', 'moth-lny', 'clue-lny', 'nb-lny'], blurb: 'The Lantern Festival set: two Mythical frames (Golden Dragon, Sky Lanterns) and a Legendary skin for every game, from the Mafia card to Luna and the Profiler clue card. Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'valentine', slot: 'moth', name: "Valentine's Night", mythical: 0.2, startsAt: VDAY_BANNER_STARTS, endsAt: VDAY_BANNER_ENDS, slots: ['card', 'polaroid', 'dossier', 'sketchbook', 'casefile', 'moth', 'clue', 'board'], featured: ['moth-vday', 'clue-vday', 'card-vday', 'pol-vday', 'cc-vday', 'sk-vday', 'cf-vday', 'nb-vday'], blurb: 'The Valentine set: two Mythicals (Rosebud Luna for Deep Cover, Cupid’s Post Office for Profiler) and a Legendary skin for every other game, from the Mafia card to the Case of the Day notebook. No frames in this one. Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'ramadan', slot: 'frame', name: 'Ramadan Nights', mythical: 0.2, startsAt: RAMADAN_BANNER_STARTS, endsAt: RAMADAN_BANNER_ENDS, slots: ['frame', 'card', 'polaroid', 'dossier', 'sketchbook', 'casefile', 'moth', 'clue', 'board'], featured: ['rmd-hilal', 'rmd-maghrib', 'card-rmd', 'pol-rmd', 'cc-rmd', 'sk-rmd', 'cf-rmd', 'moth-rmd', 'clue-rmd', 'nb-rmd'], blurb: 'The Ramadan set: two Mythical frames (Hilal, Golden Maghrib) and a Legendary skin for every game, from the Mafia card to Luna and the Profiler clue card. Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'charm', slot: 'frame', name: 'Ribbon & Lace', mythical: 0.2, endsAt: CHARM_ENDS, featured: ['charm-kitten', 'charm-lace', 'charm-bunny', 'charm-gingham', 'charm-clover', 'charm-berry', 'charm-bakery', 'charm-citrus'], blurb: 'Cute frames with a round photo: two Mythicals (Sunny kitten, Black lace) and six Legendaries. Every Mythical is a 50/50.' },
  { id: 'carnival', slot: 'frame', name: 'Neon Carnival', mythical: 0.2, startsAt: CARNIVAL_STARTS, endsAt: CARNIVAL_ENDS, track: 'fortnight', featured: ['carn-midnight', 'carn-glass', 'carn-thunder', 'carn-noir', 'carn-obsidian', 'carn-ferris', 'carn-pixel', 'carn-candy', 'carn-copper'], blurb: 'A night fair in neon: three Mythicals (Midnight Carnival, Stained Glass, Thunder Crown) and three Legendaries. Win the 50/50 and one of the three comes at random.' },
  { id: 'masquerade', slot: 'frame', name: 'Eclipse Masquerade', mythical: 0.2, startsAt: MASQUERADE_STARTS, endsAt: MASQUERADE_ENDS, track: 'triweek', featured: ['masq-eclipse', 'masq-mask', 'masq-curtain', 'masq-silver', 'masq-ruby', 'masq-feather', 'masq-filigree', 'masq-ribbon'], blurb: 'A masked ball under a blood-red eclipse: two Mythicals (Crimson Eclipse, Masquerade Mask) and three Legendaries. Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'express', slot: 'frame', name: 'Midnight Express', mythical: 0.2, startsAt: EXPRESS_STARTS, endsAt: EXPRESS_ENDS, track: 'fortnight', featured: ['exp-loco', 'exp-ticket', 'exp-clock', 'exp-lantern', 'exp-signal', 'exp-rails', 'exp-punch', 'exp-rivets', 'exp-steam'], blurb: 'A night train through the stars: three Mythicals (Steam Locomotive, Golden Ticket, Station Clock) and three Legendaries. Win the 50/50 and one of the three comes at random.' },
  { id: 'witching', slot: 'frame', name: 'Witching Hour', mythical: 0.2, startsAt: WITCHING_STARTS, endsAt: WITCHING_ENDS, track: 'fortnight', featured: ['witch-cauldron', 'witch-ball', 'witch-stone', 'witch-cat', 'witch-broom', 'witch-book', 'witch-potions', 'witch-runes', 'witch-shrooms'], blurb: 'A witch’s study at midnight: three Mythicals (Bubbling Cauldron, Crystal Ball, Philosopher’s Stone) and three Legendaries. Win the 50/50 and one of the three comes at random.' },
  { id: 'charm2', slot: 'frame', name: 'Ribbon & Lace Encore', mythical: 0.2, startsAt: CHARM2_STARTS, endsAt: CHARM2_ENDS, track: 'fortnight', encore: true, featured: ['charm-kitten', 'charm-lace', 'charm-teddy', 'charm-cherry', 'charm-polka', 'charm-daisy', 'charm-bunny', 'charm-gingham', 'charm-clover', 'charm-berry', 'charm-bakery', 'charm-citrus'], blurb: 'Ribbon & Lace is back with something new: three Mythicals (Sunny kitten, Black lace and the new Teddy picnic) and nine Legendaries, three of them new. Win the 50/50 and one of the three comes at random.' },
  { id: 'love', slot: 'frame', name: 'Love Letter', mythical: 0.2, startsAt: LOVE_STARTS, endsAt: LOVE_ENDS, track: 'triweek', featured: ['love-cupid', 'love-letter', 'love-petals', 'love-birds', 'love-candy', 'love-stitch', 'love-kiss', 'love-note'], blurb: 'Valentine’s, written by hand and sealed in wax: two Mythicals (Cupid’s Arrow, Sealed Letter) and three Legendaries. Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'rainy', slot: 'frame', name: 'Rainy Window', mythical: 0.2, startsAt: RAINY_STARTS, endsAt: RAINY_ENDS, track: 'triweek', featured: ['rain-glass', 'rain-umbrella', 'rain-ripples', 'rain-boat', 'rain-fog', 'rain-drizzle', 'rain-grey', 'rain-snail'], blurb: 'A slow rainy afternoon by the window: two Mythicals (Raindrop Glass, Red Umbrella) and three Legendaries. Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'galaxy2', slot: 'frame', name: 'Galaxy Rift Encore', mythical: 0.2, startsAt: GALAXY2_STARTS, endsAt: GALAXY2_ENDS, track: 'triweek', encore: true, featured: ['galaxy', 'galaxy-nova', 'eclipse', 'galaxy-asteroid', 'galaxy-wormhole'], blurb: 'Galaxy Rift is back with something new: two Mythicals (Galaxy and the new Supernova) and three Legendaries, two of them new. Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'abyss', slot: 'frame', name: 'Abyss', mythical: 0.2, startsAt: ABYSS_STARTS, endsAt: ABYSS_ENDS, track: 'triweek', featured: ['abyss-jelly', 'abyss-angler', 'abyss-biolum', 'abyss-pearl', 'abyss-kraken', 'abyss-bubbles', 'abyss-coral', 'abyss-blue'], blurb: 'The deep sea, glowing in the dark: two Mythicals (Jellyfish Queen, Anglerfish) and three Legendaries. Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'swan', slot: 'frame', name: 'Swan Lake Garden', mythical: 0.2, startsAt: SWAN_STARTS, endsAt: SWAN_ENDS, track: 'fortnight', featured: ['swan-black', 'swan-koi', 'swan-sakura', 'swan-rose', 'swan-feather', 'swan-jade', 'swan-ivy', 'swan-pearls', 'swan-wave'], blurb: 'A garden lake at dusk: three Mythicals (Black Swan, Koi Pond, Sakura Storm) and three Legendaries. Win the 50/50 and one of the three comes at random.' },
  { id: 'observatory', slot: 'frame', name: 'Starlit Observatory', mythical: 0.2, startsAt: OBSERVATORY_STARTS, endsAt: OBSERVATORY_ENDS, track: 'fortnight', featured: ['obs-nebula', 'obs-clockmoon', 'obs-cometcrown', 'obs-comettail', 'obs-starfall', 'obs-moonlace', 'obs-dots', 'obs-moonstone', 'obs-smoke'], blurb: 'A night at the observatory: three Mythicals (Nebula Bloom, Clockwork Moon, Comet Crown) and three Legendaries. Win the 50/50 and one of the three comes at random.' },
  { id: 'aurora', slot: 'frame', name: 'Aurora', mythical: 0.2, endsAt: AURORA_ENDS, track: 'triweek', featured: ['aurora-veil', 'aurora-star', 'aurora-fox', 'aurora-crown', 'aurora-fern', 'aurora-glacier', 'aurora-drift', 'aurora-pine', 'aurora-night', 'aurora-mint'], blurb: 'Frames of the polar night: two Mythicals (Aurora veil, Polar star), three Legendaries (Snow fox, Ice crown, Frost fern) and five Epics. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'limited', slot: 'frame', name: 'Galaxy Rift', mythical: 0.2, endsAt: LIMITED_ENDS, featured: ['galaxy', 'eclipse'] },
  { id: 'standard', slot: 'frame', name: 'Night’s Fate', mythical: 0.2, featured: ['astrolabe', 'constellation', 'gold', 'blood-moon'] },
  { id: 'moon', slot: 'card', name: 'Moonlit Deck', mythical: 0.2, featured: ['card-math', 'card-time', 'card-absolute', 'card-midnight'] },
  { id: 'lup', slot: 'polaroid', name: 'Under the Lup', mythical: 0.2, featured: ['pol-blackhole', 'pol-angel', 'pol-nova', 'pol-uv'] },
  { id: 'dusk', slot: 'dossier', name: 'Classified', mythical: 0.2, featured: ['cc-area51', 'cc-ledger', 'cc-royal'] },
  { id: 'ink', slot: 'sketchbook', name: 'Ink & Paper', mythical: 0.2, featured: ['sk-starry', 'sk-atelier', 'sk-parchment'] },
  { id: 'lamp', slot: 'casefile', name: 'Lamplight Archive', mythical: 0.2, featured: ['cf-web', 'cf-rain', 'cf-yard'] },
  { id: 'luna', slot: 'moth', name: 'Moonward Wings', mythical: 0.2, featured: ['moth-deathshead', 'moth-phoenix', 'moth-aurora', 'moth-gold'] },
  { id: 'lens', slot: 'clue', name: 'Case Board', mythical: 0.2, featured: ['clue-board', 'clue-phantom', 'clue-moonlit', 'clue-lens', 'clue-safe', 'clue-lantern'] },
  { id: 'wall', slot: 'board', name: 'Blood Wall', mythical: 0.2, featured: ['nb-moonrite', 'nb-spirits', 'nb-masque', 'nb-chapel', 'nb-lab'] },
  { id: 'sunkiss', slot: 'card', name: 'Sunkiss', mythical: 0.2, startsAt: SUNKISS_STARTS, endsAt: SUNKISS_ENDS, featured: ['card-sunkiss', 'card-poolside', 'card-aviator', 'card-palms', 'card-orangeslice'], blurb: 'Limited Mafia cards for a summer on the Riviera: the Mythical Sunkissed Riviera, where the sun sinks into a glittering sea; the Legendary Poolside Don and Gold Aviators; the Epic Palm shade and Orange slice. Paid with Shards of Moon. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'aether', slot: 'card', name: 'Aether and The Wind', mythical: 0.2, startsAt: AETHER_STARTS, endsAt: AETHER_ENDS, featured: ['card-aether', 'card-chimes', 'card-feather', 'card-gust', 'card-lining'], blurb: 'Limited Mafia cards of the open sky: the Mythical Aether, where the wind writes its sigil across the clouds; the Legendary Wind Chimes and Skyward Feather; the Epic Gust and Silver lining. Paid with Shards of Moon. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'ocean', slot: 'moth', name: 'Ocean Friends', mythical: 0.2, startsAt: OCEAN_STARTS, endsAt: OCEAN_ENDS, featured: ['moth-whale', 'moth-seahorse', 'moth-shrimp', 'moth-coral', 'moth-tide', 'moth-seafoam', 'moth-lagoon', 'moth-sandbar'], blurb: 'Limited Luna skins from under the sea: two Mythicals with a shape of their own (Little Whale and Seahorse), the Legendary Sweet Shrimp and Jellyfish, and four Epics full of bubbles. Paid with Shards of Luna. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'bloodmoon', slot: 'moth', name: 'Blood Moon', mythical: 0.2, startsAt: BLOODMOON_STARTS, endsAt: BLOODMOON_ENDS, featured: ['moth-werewolf', 'moth-vampire', 'moth-crimsonmoon', 'moth-wolfsbane', 'moth-ashen', 'moth-gravemist', 'moth-rust', 'moth-nightshade'], blurb: 'Limited Luna skins for a red night: two Mythicals (the Werewolf, who leaps from cloud to cloud, and the Little Vampire, who sweeps its cape open), the Legendary Crimson Ghost and Blood Raven, and four Epics. Paid with Shards of Luna. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'train', slot: 'clue', name: 'Sleeper Train', mythical: 0.2, startsAt: TRAIN_STARTS, endsAt: TRAIN_ENDS, featured: ['clue-sleeper', 'clue-diningcar', 'clue-ticketbooth', 'clue-stationclock', 'clue-luggagetag', 'clue-signallamp'], blurb: 'Limited Profiler skins for a case on the night train: the Mythical Sleeper Car, with its own buttons, table and stamp at C2, C4 and C6, the Legendary Dining Car and Ticket Booth, and three Epics from the platform. Win the 50/50 and the Sleeper Car is yours.' },
  { id: 'library', slot: 'clue', name: 'Old Library', mythical: 0.2, startsAt: LIBRARY_STARTS, endsAt: LIBRARY_ENDS, featured: ['clue-archive', 'clue-waxseal', 'clue-readinglamp', 'clue-bookmark', 'clue-inkwell', 'clue-pressedflower'], blurb: 'Limited Profiler skins for a case among the old shelves: the Mythical Candlelit Archive, with its own buttons, table and stamp at C2, C4 and C6, the Legendary Wax Seal and Reading Lamp, and three Epics from the reading room. Win the 50/50 and the Archive is yours.' },
  { id: 'origami', slot: 'moth', name: 'Origami', mythical: 0.2, startsAt: ORIGAMI_STARTS, endsAt: ORIGAMI_ENDS, featured: ['moth-crane', 'moth-paperfox', 'moth-paperboat', 'moth-paperlantern', 'moth-ofrog', 'moth-ofish', 'moth-ostar', 'moth-oheart'], blurb: 'Limited Luna skins folded out of paper: two Mythicals (the Paper Crane, who unfolds into a flat sheet and folds back, and the Paper Fox, whose tail fans out fold by fold), the Legendary Folded Boat and Folding Lantern, and four Epic folded moths, each with a little folded friend.' },
  { id: 'clockwork', slot: 'moth', name: 'Clockwork', mythical: 0.2, startsAt: CLOCKWORK_STARTS, endsAt: CLOCKWORK_ENDS, featured: ['moth-pendulum', 'moth-musicbox', 'moth-pocketwatch', 'moth-windkey', 'moth-cog', 'moth-spring', 'moth-bolt', 'moth-dial'], blurb: 'Limited Luna skins in brass and springs: two Mythicals (the Pendulum, who swings in front of a clock that strikes the hour, and the Music Box, who turns as the drum plays), the Legendary Pocket Watch and Wind-up Key, and four Epic cog moths.' },
  { id: 'sky', slot: 'moth', name: 'Sky Voyage', mythical: 0.2, startsAt: SKY_STARTS, endsAt: SKY_ENDS, featured: ['moth-balloon', 'moth-kite', 'moth-pinwheel', 'moth-zeppelin', 'moth-sunbeam', 'moth-rainbow', 'moth-drizzle', 'moth-paperplane'], blurb: 'Limited Luna skins for a trip through the clouds: two Mythicals (the Hot-air Balloon, who fires her burner to climb, and the Kite, whose ribbon tail dances in the wind), the Legendary Pinwheel and Little Zeppelin, and four Epic little clouds. Paid with Shards of Luna. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'dandelion', slot: 'moth', name: 'Dandelion Breeze', mythical: 0.2, startsAt: DANDELION_STARTS, endsAt: DANDELION_ENDS, featured: ['moth-dandelion', 'moth-humming', 'moth-ladybug', 'moth-tulip', 'moth-blossom', 'moth-daisy', 'moth-clover', 'moth-violet'], blurb: 'Limited Luna skins for a spring wind: two Mythicals (the Dandelion, who sends her seeds off on the breeze, and the Hummingbird, who hovers and sips from the flowers), the Legendary Ladybug and Tulip Bud, and four Epic flowers. Paid with Shards of Luna. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'oath', slot: 'card', name: 'Blood Oath', mythical: 0.2, endsAt: OATH_ENDS, featured: ['card-contract', 'card-revolver', 'card-cigar', 'card-bullets', 'card-fedora'], blurb: 'Limited Mafia cards: the Mythical Bloody Contract, signed in blood under a beating wax seal; the Legendary Velvet Revolver and Cigar Lounge; the Epic Bullet holes and Fedora shadow. Paid with Shards of Moon. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'sweet', slot: 'card', name: 'Sweet Heist', mythical: 0.2, endsAt: SWEET_ENDS, featured: ['card-catburglar', 'card-donut', 'card-bunnyboss', 'card-duckie', 'card-hamster', 'card-paws', 'card-berry', 'card-heartlock', 'card-cloud', 'card-candy'], blurb: 'Cute limited Mafia cards: the Mythical Cat Burglar and Donut Detective, three Legendary crooks and five Epic sweet backs. Paid with Shards of Moon. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'monsoon', slot: 'polaroid', name: 'Rainy Season', mythical: 0.2, startsAt: MONSOON_STARTS, endsAt: MONSOON_ENDS, slots: ['polaroid', 'clue'], featured: ['pol-rainglass', 'clue-rainoffice', 'pol-umbrella', 'pol-puddle', 'pol-warmcup'], blurb: 'The rainy season set: the Mythical Misted Glass photo for Undercover and the Mythical Rainy Detective Office for Profiler, with three Legendary photos (Yellow Umbrella, Neon Puddle, Warm Coffee). Pick the Mythical you want; win the 50/50 and it is yours.' },
  { id: 'sticker', slot: 'polaroid', name: 'Sticker Party', mythical: 0.2, endsAt: STICKER_ENDS, featured: ['pol-kitty', 'pol-bakery', 'pol-stickers', 'pol-rainbow', 'pol-bubbles', 'pol-bubblegum', 'pol-lemonade', 'pol-matcha', 'pol-lavmilk', 'pol-peachsoda'], blurb: 'Cute limited Undercover photos: the Mythical Kitty Cam and Sweet Bakery, three Legendary sticker frames and five Epic pastel papers with washi tape. Paid with Shards of Lup. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'dream', slot: 'moth', name: 'Sweet Dreams', mythical: 0.2, endsAt: DREAM_ENDS, featured: ['moth-bunny', 'moth-kitty', 'moth-strawberry', 'moth-cottoncandy', 'moth-honeybee', 'moth-peach', 'moth-lavender', 'moth-mintchoco', 'moth-lemon', 'moth-blueberry'], blurb: 'Cute limited Luna skins: two Mythicals with a shape of their own (Moon Bunny and Cloud Kitten), three Legendaries and five Epics in pastel. Paid with Shards of Luna. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' },
  { id: 'vigil', slot: 'moth', name: 'Owl’s Vigil', mythical: 0.2, endsAt: VIGIL_ENDS, featured: ['moth-owl', 'moth-bat', 'moth-firefly', 'moth-wisp', 'moth-glowcap', 'moth-pine', 'moth-dewdrop', 'moth-mossy', 'moth-bark2'], blurb: 'Limited Luna skins of the night woods: the Mythical Night owl and Moonlit Bat, the Legendary Lantern firefly, Will-o’-wisp and Glowcap, and four Epics. Paid with Shards of Luna. Every Mythical is a 50/50; the featured Legendaries and Epics are a 50% rate-up.' }
];

/** The WISH screen groups banners by game: pick a game, then its Standard or Limited banner. */
export type WishGame = 'profile' | 'mafia' | 'uc' | 'cc' | 'sk' | 'cases' | 'dc' | 'pf' | 'nc';
export const WISH_GAMES: { id: WishGame; name: string; icon: string; banners: BannerId[] }[] = [
  { id: 'profile', name: 'Profile frames', icon: '🪞', banners: ['standard', 'observatory', 'swan', 'carnival', 'express', 'witching', 'charm2', 'masquerade', 'love', 'rainy', 'galaxy2', 'lantern', 'ramadan', 'abyss', 'aurora', 'charm', 'xmas', 'limited'] },
  { id: 'mafia', name: 'Mafia', icon: '🔪', banners: ['moon', 'sunkiss', 'aether', 'oath', 'sweet', 'lantern', 'valentine', 'ramadan', 'xmas'] },
  { id: 'uc', name: 'Undercover', icon: '🕵️', banners: ['lup', 'sticker', 'monsoon', 'lantern', 'valentine', 'ramadan', 'xmas'] },
  { id: 'cc', name: 'Cold Case', icon: '🗂️', banners: ['dusk', 'lantern', 'valentine', 'ramadan', 'xmas'] },
  { id: 'sk', name: 'Sketch Artist', icon: '✏️', banners: ['ink', 'lantern', 'valentine', 'ramadan', 'xmas'] },
  { id: 'cases', name: 'Case of the Day', icon: '🔍', banners: ['lamp', 'lantern', 'valentine', 'ramadan', 'xmas'] },
  { id: 'pf', name: 'Profiler', icon: '🔎', banners: ['lens', 'train', 'library', 'monsoon', 'valentine', 'xmas'] },
  { id: 'nc', name: 'Night Cipher', icon: '🩸', banners: ['wall', 'lantern', 'valentine', 'ramadan', 'xmas'] },
  { id: 'dc', name: 'Deep Cover', icon: '🦋', banners: ['luna', 'origami', 'clockwork', 'ocean', 'bloodmoon', 'sky', 'dandelion', 'dream', 'vigil', 'lantern', 'valentine', 'ramadan', 'xmas'] }
];
export const bannerOpen = (b: Banner, now = Date.now()) => (!b.startsAt || now >= b.startsAt) && (!b.endsAt || now < b.endsAt);
/** The banners a WISH tab shows right now. The Standard banner always stays, however many are open. */
export function wishBanners(game: WishGame, now = Date.now()): BannerId[] {
  return WISH_GAMES.find((g) => g.id === game)!.banners.filter((id) => bannerOpen(BANNERS.find((b) => b.id === id)!, now));
}
/** On a 2-week banner the Mythical is one of its three at random; elsewhere the player may pick theirs. */
export const canPick = (b: Banner) => b.track !== 'fortnight';
/** When a skin comes out: the first opening of a scheduled banner that shows it. A skin that no scheduled banner shows
 *  (the standing pools, an always-open banner, the event shops) is out from the start. */
let RELEASE: Map<string, number> | undefined;
export function releasedAt(id: string): number {
  if (!RELEASE) {
    RELEASE = new Map();
    const always = new Set(BANNERS.filter((b) => !b.startsAt).flatMap((b) => b.featured));
    for (const b of BANNERS) {
      if (!b.startsAt) continue;
      for (const f of b.featured) if (!always.has(f)) RELEASE.set(f, Math.min(RELEASE.get(f) ?? Infinity, b.startsAt));
    }
  }
  return RELEASE.get(id) ?? 0;
}
/** Out yet? Collection totals, medals and "still to find" count only skins that are out, so they grow with each banner. */
export const isReleased = (f: FrameDef | string, now = Date.now()) => now >= releasedAt(typeof f === 'string' ? f : f.id);
/** the skins that count toward a complete collection right now (out, and not an event-shop skin) */
export const collectibleFrames = (now = Date.now()) => FRAMES.filter((f) => !isEventTier(f.rarity) && isReleased(f, now));
/** What a banner holds besides the skins it shows: the Legendaries and Epics that can also drop. */
export function bannerExtras(b: Banner): { legendary: number; epic: number } {
  const slots = b.slots ?? [b.slot];
  const drops = (r: Rarity) => FRAMES.filter((f) => f.rarity === r && slots.includes(slotOf(f)) && f.pool !== 'event' && (f.pool !== 'limited' || (!!b.endsAt && b.featured.includes(f.id))));
  const shownLeg = b.featured.filter((id) => itemById(id)?.rarity === 'legendary').length;
  return { legendary: Math.max(0, drops('legendary').length - shownLeg), epic: drops('epic').length };
}
/** How this banner's pity works, in plain words (shown under the pity bars and in Details). */
export function pityRule(b: Banner): 'limited' | 'standard' | 'own' {
  if (b.endsAt) return 'limited';
  return b.slot === 'frame' ? 'standard' : 'own';
}
/** Another screen can open WISH on a given banner (e.g. the Christmas event on Silent Night). */
const WISH_START = 'nightfall.wish.start';
export function openWishOn(id: BannerId) { try { sessionStorage.setItem(WISH_START, id); } catch { /* private mode */ } }
export function wishStart(): BannerId | null {
  let id: string | null = null;
  try { id = sessionStorage.getItem(WISH_START); } catch { /* private mode */ }
  const b = BANNERS.find((x) => x.id === id);
  return b && bannerOpen(b) ? b.id : null;
}
export function clearWishStart() { try { sessionStorage.removeItem(WISH_START); } catch { /* private mode */ } }

/** Enhanced Night's Fate: the item every pull costs. */
/** Two kinds of Fate: Standard for the standard banner, Enhanced for the limited one. */
/** Shards of Moon pay for the Mafia card banner, Shards of Lup for the Undercover photo banner.
    Both come from playing (Mafia / Undercover games) or from coins, and never turn back into coins. */
export type FateKind = 'standard' | 'enhanced' | 'moon' | 'lup' | 'dusk' | 'ink' | 'lamp' | 'luna' | 'lens' | 'blood';
export const FATE_NAME = 'Enhanced Night’s Fate';
export const STD_FATE_NAME = 'Standard Night’s Fate';
export const MOON_NAME = 'Shards of Moon';
export const LUP_NAME = 'Shards of Lup';
/** Shards of Dusk (Cold Case), Ink (Sketch Artist) and Lamp (Case of the Day) work the same way for their games. */
export const fateName = (k: FateKind) => (k === 'enhanced' ? FATE_NAME : k === 'moon' ? MOON_NAME : k === 'lup' ? LUP_NAME : k === 'dusk' ? 'Shards of Dusk' : k === 'ink' ? 'Shards of Ink' : k === 'lamp' ? 'Shards of Lamp' : k === 'luna' ? 'Shards of Luna' : k === 'lens' ? 'Shards of Lens' : k === 'blood' ? 'Shards of Blood' : STD_FATE_NAME);
export const fateFor = (bannerId: BannerId): FateKind => bannerId === 'wall' ? 'blood' : (bannerId === 'limited' || bannerId === 'monsoon' || bannerId === 'valentine' || bannerId === 'observatory' || bannerId === 'abyss' || bannerId === 'swan' || bannerId === 'carnival' || bannerId === 'masquerade' || bannerId === 'lantern' || bannerId === 'ramadan' || bannerId === 'xmas' || bannerId === 'charm' || bannerId === 'aurora' || bannerId === 'love' || bannerId === 'express' || bannerId === 'witching' || bannerId === 'rainy' || bannerId === 'charm2' || bannerId === 'galaxy2' ? 'enhanced' : bannerId === 'moon' || bannerId === 'lup' || bannerId === 'dusk' || bannerId === 'ink' || bannerId === 'lamp' || bannerId === 'luna' || bannerId === 'lens' ? bannerId : bannerId === 'train' || bannerId === 'library' ? 'lens' : bannerId === 'vigil' || bannerId === 'dream' || bannerId === 'ocean' || bannerId === 'bloodmoon' || bannerId === 'sky' || bannerId === 'dandelion' || bannerId === 'origami' || bannerId === 'clockwork' ? 'luna' : bannerId === 'oath' || bannerId === 'sweet' || bannerId === 'sunkiss' || bannerId === 'aether' ? 'moon' : bannerId === 'sticker' ? 'lup' : 'standard');
/** the shard kinds that come from playing one game */
export const GAME_KINDS: FateKind[] = ['moon', 'lup', 'dusk', 'ink', 'lamp', 'luna', 'lens', 'blood'];
const FATE_FIELD: Record<FateKind, 'fates' | 'stdFates' | 'moonShards' | 'lupShards' | 'duskShards' | 'inkShards' | 'lampShards' | 'lunaShards' | 'lensShards' | 'bloodShards'> = { enhanced: 'fates', standard: 'stdFates', moon: 'moonShards', lup: 'lupShards', dusk: 'duskShards', ink: 'inkShards', lamp: 'lampShards', luna: 'lunaShards', lens: 'lensShards', blood: 'bloodShards' };
/** Constellations: each duplicate Legendary or Mythical lights one more star, up to C6. */
export const MAX_CONS = 6;
export const FATE_PRICE = 160;
export const TEN_FATE_PRICE = 1600;
export const FIRST_TEN_PRICE = 800;
export const SHARDS_PER_FATE = 60;
export const MAX_LEVEL = 3;
export const PITY = 50;
/** Mythical chances start climbing here (soft pity), so most land between pull 70 and 80. */
export const MYTHIC_SOFT = 72;
export const DAILY_BONUS = 80;
export const START_COINS = 1000;
export const PLAY_REWARD = 20;
export const WIN_REWARD = 40;
/** Shards of Moon (Mafia) / Shards of Lup (Undercover) paid per finished game. */
export const GAME_SHARDS = 1;

const solid = (c: string, w = 3): React.CSSProperties => ({ boxShadow: `0 0 0 ${w}px ${c}` });

export const FRAMES: FrameDef[] = [
  ...BOARD_SETS,
  // common
  { id: 'wood', name: 'Wooden', rarity: 'common', ring: { boxShadow: '0 0 0 4px #7a4f2a, 0 0 0 5px #3d2413' } },
  { id: 'paper', name: 'Paper clip', rarity: 'common', ring: { boxShadow: '0 0 0 3px #ece4d2, 0 0 0 4px #9a8f7c' } },
  { id: 'steel', name: 'Steel', rarity: 'common', ring: { boxShadow: '0 0 0 3px #9aa3ad, 0 0 0 5px #4a5058' } },
  { id: 'rope', name: 'Rope', rarity: 'common', ring: { outline: '4px dashed #c9a46a', outlineOffset: '1px' } },
  { id: 'ink', name: 'Ink', rarity: 'common', ring: { boxShadow: '0 0 0 4px #111, 0 0 0 5px #8a8278' } },
  // rare
  { id: 'neon-red', name: 'Red neon', rarity: 'rare', ring: { boxShadow: '0 0 0 3px #ff3b4e, 0 0 12px 3px #ff3b4e' } },
  { id: 'neon-blue', name: 'Blue neon', rarity: 'rare', ring: { boxShadow: '0 0 0 3px #39b6ff, 0 0 12px 3px #39b6ff' } },
  { id: 'tape', name: 'Police tape', rarity: 'rare', ring: { border: '4px solid transparent', borderImage: 'repeating-linear-gradient(45deg, #f2c40f 0 6px, #111 6px 12px) 4' } },
  { id: 'rose', name: 'Rose', rarity: 'rare', ring: { boxShadow: '0 0 0 3px #e86a92, 0 0 0 5px #8f2a4c' }, crown: '🌹' },
  { id: 'toxic', name: 'Toxic', rarity: 'rare', ring: { boxShadow: '0 0 0 3px #7ddc3c, 0 0 14px 2px #7ddc3c' } },
  // epic
  { id: 'fire', name: 'Inferno', rarity: 'epic', ring: { boxShadow: '0 0 0 3px #ff7a1a' }, anim: 'fx-fire', crown: '🔥' },
  { id: 'ice', name: 'Frostbite', rarity: 'epic', ring: { boxShadow: '0 0 0 3px #bfeaff, 0 0 16px 4px #7fd3ff' }, anim: 'fx-pulse', crown: '❄️' },
  { id: 'rainbow', name: 'Prism', rarity: 'epic', ring: {}, anim: 'fx-rainbow' },
  { id: 'matrix', name: 'Hacker', rarity: 'epic', ring: { boxShadow: '0 0 0 3px #4dff9a, 0 0 18px 3px #4dff9a' }, anim: 'fx-glitch' },
  // legendary
  { id: 'gold', name: 'Don’s gold', rarity: 'legendary', ring: {}, anim: 'fx-gold', crown: '👑' },
  { id: 'blood-moon', name: 'Blood moon', rarity: 'legendary', ring: { boxShadow: '0 0 0 3px #b3161b, 0 0 22px 6px #ff2b3d' }, anim: 'fx-pulse', crown: '🌕' },
  { id: 'ghost', name: 'Phantom', rarity: 'legendary', ring: { boxShadow: '0 0 0 3px #e8f4ff, 0 0 24px 8px rgba(200,230,255,0.9)' }, anim: 'fx-ghost', crown: '👻' },
  { id: 'spy', name: 'Secret agent', rarity: 'legendary', ring: {}, anim: 'fx-gold', crown: '🕵️' },
  { id: 'eclipse', name: 'Total eclipse', rarity: 'legendary', ring: {}, art: 'eclipse', pool: 'limited' },
  // mythical
  { id: 'galaxy', name: 'Galaxy', rarity: 'mythical', ring: {}, art: 'galaxy', pool: 'limited' },

  { id: 'astrolabe', name: 'Astrolabe', rarity: 'mythical', ring: {}, art: 'astrolabe', pool: 'standard' },
  { id: 'constellation', name: 'Star map', rarity: 'mythical', ring: {}, art: 'constellation', pool: 'standard' },

  // ---- more frames
  { id: 'brass', name: 'Brass', rarity: 'common', ring: { boxShadow: '0 0 0 3px #b58a3c, 0 0 0 5px #5e4318' } },
  { id: 'chalk', name: 'Chalk outline', rarity: 'common', ring: { outline: '3px dashed #f1efe4', outlineOffset: '2px' } },
  { id: 'violet', name: 'Violet neon', rarity: 'rare', ring: { boxShadow: '0 0 0 3px #b06bff, 0 0 14px 3px #b06bff' } },
  { id: 'cuffs', name: 'Handcuffs', rarity: 'rare', ring: { boxShadow: '0 0 0 2px #d8dde3, 0 0 0 4px #5a6068, 0 0 0 6px #c2c8cf' }, crown: '⛓️' },
  { id: 'storm', name: 'Thunderstorm', rarity: 'epic', ring: { boxShadow: '0 0 0 3px #ffe14a, 0 0 18px 4px #5aa8ff' }, anim: 'fx-glitch', crown: '⚡' },
  { id: 'sakura', name: 'Sakura', rarity: 'epic', ring: { boxShadow: '0 0 0 3px #ffb7d0, 0 0 16px 4px #ff8fb8' }, anim: 'fx-pulse', crown: '🌸' },
  { id: 'royal', name: 'Royal flush', rarity: 'legendary', ring: { boxShadow: '0 0 0 3px #7a3cff, 0 0 22px 6px #b07bff' }, anim: 'fx-gold', crown: '♠️' },

  // ---- more Mafia cards
  { id: 'card-newsprint', slot: 'card', name: 'Newsprint', rarity: 'common', ring: {}, card: { back: 'repeating-linear-gradient(90deg, transparent 0 30px, rgba(0,0,0,0.12) 30px 31px), repeating-linear-gradient(0deg, rgba(0,0,0,0.07) 0 1px, transparent 1px 5px), linear-gradient(160deg, #e9e3d4, #cfc6b2)', edge: '#3a352c', ink: '#2a251d', stamp: '#a1140f', emblem: 'eye' } },
  { id: 'card-carbon', slot: 'card', name: 'Carbon', rarity: 'common', ring: {}, card: { back: 'repeating-linear-gradient(45deg, #1b1c1f 0 4px, #24262a 4px 8px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.03) 0 4px, transparent 4px 8px)', edge: '#8a9099', ink: '#cfd4da', stamp: '#ff5a4a', emblem: 'key' } },
  { id: 'card-jade', slot: 'card', name: 'Jade', rarity: 'rare', ring: {}, card: { back: 'radial-gradient(60% 40% at 30% 30%, rgba(255,255,255,0.18), transparent 70%), radial-gradient(50% 30% at 70% 75%, rgba(0,0,0,0.25), transparent 70%), linear-gradient(135deg, #2fa37a, #136b4f 55%, #0b3f2f)', edge: '#d8c27a', ink: '#eafff4', stamp: '#d8c27a', emblem: 'moon' } },
  { id: 'card-casino', slot: 'card', name: 'Casino', rarity: 'rare', ring: {}, card: { back: 'linear-gradient(45deg, rgba(255,255,255,0.07) 25%, transparent 25% 75%, rgba(255,255,255,0.07) 75%) 0 0/18px 18px, linear-gradient(45deg, rgba(255,255,255,0.07) 25%, transparent 25% 75%, rgba(255,255,255,0.07) 75%) 9px 9px/18px 18px, linear-gradient(160deg, #a8141b, #5a070c)', edge: '#f2d58a', ink: '#fff3d6', stamp: '#f2d58a', emblem: 'crown' } },
  { id: 'card-aurora', slot: 'card', name: 'Aurora', rarity: 'epic', ring: {}, card: { back: 'radial-gradient(80% 30% at 30% 35%, rgba(80,255,170,0.45), transparent 70%), radial-gradient(70% 30% at 70% 50%, rgba(170,90,255,0.45), transparent 70%), linear-gradient(180deg, #0a1430, #05070f)', edge: '#7affc4', ink: '#c6ffe6', stamp: '#c49cff', emblem: 'moon', fx: 'stars' } },
  { id: 'card-sakura', slot: 'card', name: 'Sakura', rarity: 'epic', ring: {}, card: { back: 'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.35), transparent 35%), linear-gradient(160deg, #ffc4d8, #e86a96 60%, #8a2a52)', edge: '#fff0f5', ink: '#fff7fa', stamp: '#8a1a42', emblem: 'star4', fx: 'snow' } },
  { id: 'card-royal', slot: 'card', name: 'Royal flush', rarity: 'legendary', ring: {}, card: { back: 'linear-gradient(45deg, transparent 46%, rgba(242,201,107,0.55) 46% 54%, transparent 54%) 0 0/26px 26px, linear-gradient(-45deg, transparent 46%, rgba(242,201,107,0.55) 46% 54%, transparent 54%) 0 0/26px 26px, linear-gradient(160deg, #3a1470, #1a0838)', edge: '#f2c96b', ink: '#f2c96b', stamp: '#f2c96b', emblem: 'crown', fx: 'sheen' } },

  // ---- more Undercover photos
  { id: 'pol-graph', slot: 'polaroid', name: 'Graph paper', rarity: 'common', ring: {}, pol: { paper: 'linear-gradient(rgba(60,120,200,0.22) 1px, transparent 1px) 0 0/7px 7px, linear-gradient(90deg, rgba(60,120,200,0.22) 1px, transparent 1px) 0 0/7px 7px, linear-gradient(180deg, #fbfdff, #eef3f8)', ink: '#1f3f6a' } },
  { id: 'pol-lilac', slot: 'polaroid', name: 'Lilac', rarity: 'common', ring: {}, pol: { paper: 'linear-gradient(180deg, #e7dcf7, #cdb9ee)', ink: '#4a2a78', pin: '#7a4dd6' } },
  { id: 'pol-blueprint', slot: 'polaroid', name: 'Blueprint', rarity: 'rare', ring: {}, pol: { paper: 'linear-gradient(rgba(255,255,255,0.18) 1px, transparent 1px) 0 0/9px 9px, linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px) 0 0/9px 9px, linear-gradient(180deg, #2a62a8, #183f73)', ink: '#eaf4ff', pin: '#ffffff' } },
  { id: 'pol-newspaper', slot: 'polaroid', name: 'Newspaper', rarity: 'rare', ring: {}, pol: { paper: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.08) 0 1px, transparent 1px 4px), linear-gradient(180deg, #ece6d6, #d6ceb8)', ink: '#1c1816', extra: 'tape' } },
  { id: 'pol-holo', slot: 'polaroid', name: 'Hologram', rarity: 'epic', ring: {}, pol: { paper: 'linear-gradient(125deg, #ffd6f5, #c6e6ff 25%, #d6ffe8 45%, #fff3c4 65%, #ffd6f5 85%)', ink: '#3a2a5a', pin: '#9a6bff', fx: 'sheen' } },
  { id: 'pol-sakura', slot: 'polaroid', name: 'Cherry blossom', rarity: 'epic', ring: {}, pol: { paper: 'radial-gradient(circle at 80% 15%, rgba(255,255,255,0.7), transparent 35%), linear-gradient(180deg, #ffe0ea, #ffb7cc)', ink: '#8a1a42', pin: '#e86a96', fx: 'snow' } },
  { id: 'pol-royal', slot: 'polaroid', name: 'Royal seal', rarity: 'legendary', ring: {}, pol: { paper: 'linear-gradient(45deg, transparent 46%, rgba(242,201,107,0.35) 46% 54%, transparent 54%) 0 0/14px 14px, linear-gradient(160deg, #4a1c86, #200a42)', ink: '#f2d58a', pin: '#f2c96b', fx: 'pulse' } },

  // ---- limited theme sets
  { id: 'xmas-wreath', name: 'Frostlight wreath', rarity: 'mythical', ring: {}, art: 'wreath', pool: 'limited', round: true },
  { id: 'card-xmas', slot: 'card', name: 'Silent night', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #060a24, #1c3a6a)', edge: '#e0b23a', ink: '#ffe9a8', stamp: '#e8323c', emblem: 'star4', fx: 'xmas' } },
  { id: 'pol-xmas', slot: 'polaroid', name: 'Candy cane', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #fbfaf6, #e9f1ea)', ink: '#b3161b', pin: '#1f7a3a', extra: 'xmas', fx: 'snow' } },
  { id: 'cc-xmas', slot: 'dossier', name: 'Naughty or nice', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(80% 60% at 50% 0%, rgba(255,214,120,0.28), transparent 70%), repeating-linear-gradient(135deg, rgba(255,255,255,0.05) 0 6px, transparent 6px 14px), linear-gradient(170deg, #b3102a, #5a0612)', ink: '#fff3d6', accent: '#ffd27a', edge: '#1f7a3a', fx: 'xmas' } },
  { id: 'sk-xmas', slot: 'sketchbook', name: 'Christmas card', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 62%, rgba(31,122,58,0.35) 100%), radial-gradient(60% 40% at 50% 0%, rgba(255,214,120,0.35), transparent 70%), linear-gradient(180deg, #fffaf0, #f4ead2)', ink: '#2a1a0a', accent: '#d0142c', edge: '#1f7a3a', fx: 'xmas' } },
  { id: 'cf-xmas', slot: 'casefile', name: 'North Pole ledger', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(70% 50% at 50% 0%, rgba(255,214,120,0.25), transparent 70%), linear-gradient(180deg, #14502c, #072a16)', ink: '#fff3d6', accent: '#ffd27a', line: 'rgba(255,214,120,0.18)', fx: 'xmas' } },
  // a strawberry dragon in place of the butterfly (it was Snow-dusted Luna until 24.9; the id stays, so owned copies keep it)
  { id: 'moth-xmas', slot: 'moth', name: 'Strawberry Drake', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ff7a88', w2: '#e0243c', edge: '#6a0818', spot: '#fff2b0', body: '#fff1e0', eye: '#2a0a10', glow: '#ffd98a', fx: 'xmas', shape: 'drake', moon: [255, 232, 176] } },
  { id: 'clue-xmas', slot: 'clue', name: 'Gingerbread Cottage', rarity: 'legendary', pool: 'limited', ring: {}, clue: { paper: 'radial-gradient(80% 50% at 50% 0%, rgba(255,214,120,0.45), transparent 70%), radial-gradient(2px 2px at 18% 70%, rgba(224,40,60,0.35) 99%, transparent), radial-gradient(2px 2px at 82% 40%, rgba(47,168,79,0.35) 99%, transparent), linear-gradient(180deg, #fff6e2, #f3dfb8)', ink: '#4a2a10', accent: '#c0283c', back: 'linear-gradient(160deg, #8a1020, #3a0608)', art: 'ginger', frame: 'ginger' } },
  // Lantern Night and Ramadan Nights Profiler skins (26.0)
  { id: 'clue-lny', slot: 'clue', name: 'Red Lantern Pavilion', rarity: 'legendary', pool: 'limited', ring: {}, clue: { paper: 'radial-gradient(80% 45% at 50% 0%, rgba(255,190,90,0.4), transparent 70%), radial-gradient(120% 90% at 50% 50%, transparent 70%, rgba(212,20,44,0.18) 100%), linear-gradient(180deg, #fff4e0, #f6dcb4)', ink: '#4a0c10', accent: '#c8142c', back: 'linear-gradient(160deg, #a8101e, #3a0408)', art: 'pavilion', frame: 'pavilion' } },
  { id: 'clue-rmd', slot: 'clue', name: 'Crescent Lantern Gate', rarity: 'legendary', pool: 'limited', ring: {}, clue: { paper: 'radial-gradient(80% 45% at 50% 0%, rgba(255,217,138,0.4), transparent 70%), radial-gradient(120% 90% at 50% 50%, transparent 70%, rgba(31,106,86,0.16) 100%), linear-gradient(180deg, #fbf6e6, #efe3c2)', ink: '#0f3a30', accent: '#1f6a56', back: 'linear-gradient(160deg, #145a46, #06201a)', art: 'arch', frame: 'arch' } },
  // Sunburn (its banner has ended; owned copies stay in the Closet)
  { id: 'summer-sun', name: 'Midsummer sun', rarity: 'mythical', ring: {}, art: 'sun', pool: 'limited', round: true },
  { id: 'card-summer', slot: 'card', name: 'Golden hour', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'radial-gradient(circle at 50% 60%, #fff0b0 0 30px, rgba(255,210,110,0.55) 31px 44px, transparent 45px), linear-gradient(180deg, #ffb35c 0%, #ff6a7e 40%, #8a3aa8 60%, #1f5a96 60.5%, #0c2c5a 100%)', edge: '#ffd27a', ink: '#fff3d6', stamp: '#ff5e7a', emblem: 'sun', fx: 'waves' } },
  { id: 'pol-summer', slot: 'polaroid', name: 'Beach day', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'radial-gradient(circle at 20% 15%, rgba(255,255,255,0.65), transparent 40%), radial-gradient(1.2px 1.2px at 30% 70%, rgba(120,70,20,0.35) 99%, transparent), radial-gradient(1.2px 1.2px at 70% 40%, rgba(120,70,20,0.35) 99%, transparent), linear-gradient(180deg, #f8e3b4, #e9c47f)', ink: '#7a3d0e', pin: '#ff8a3c', extra: 'summer', fx: 'sheen' } },
  // Ribbon & Lace (limited): the photo turns round to fit
  // Lantern Festival (29 January – 21 February 2027): the Lantern Night WISH set
  { id: 'lny-dragon', name: 'Golden Dragon', rarity: 'mythical', ring: {}, art: 'lnydragon', pool: 'limited', round: true },
  { id: 'lny-sky', name: 'Sky Lanterns', rarity: 'mythical', ring: {}, art: 'lnysky', pool: 'limited', round: true },
  { id: 'card-lny', slot: 'card', name: 'Lantern night', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #140418, #6a1018)', edge: '#ffd25a', ink: '#fff2c4', stamp: '#d4142c', emblem: 'sun', fx: 'lantern' } },
  { id: 'pol-lny', slot: 'polaroid', name: 'Red envelope', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'radial-gradient(circle at 80% 12%, rgba(255,210,90,0.35), transparent 40%), linear-gradient(180deg, #fff8ec, #ffe6cc)', ink: '#9a0a1c', pin: '#d4142c', extra: 'lantern', fx: 'sheen' } },
  { id: 'cc-lny', slot: 'dossier', name: 'Year of fortune', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(80% 60% at 50% 0%, rgba(255,210,90,0.3), transparent 70%), repeating-linear-gradient(45deg, rgba(255,210,90,0.06) 0 6px, transparent 6px 14px), linear-gradient(170deg, #b00a20, #5a0410)', ink: '#fff2c4', accent: '#ffd25a', edge: '#ffd25a', fx: 'lantern' } },
  { id: 'sk-lny', slot: 'sketchbook', name: 'Ink and plum', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 62%, rgba(212,20,44,0.3) 100%), radial-gradient(60% 40% at 50% 0%, rgba(255,210,90,0.3), transparent 70%), linear-gradient(180deg, #fffaf0, #f6e6cc)', ink: '#2a0a0a', accent: '#d4142c', edge: '#b8862a', fx: 'lantern' } },
  { id: 'cf-lny', slot: 'casefile', name: 'Fortune ledger', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(70% 50% at 50% 0%, rgba(255,210,90,0.28), transparent 70%), linear-gradient(180deg, #7a0a18, #3a0408)', ink: '#fff2c4', accent: '#ffd25a', line: 'rgba(255,210,90,0.18)', fx: 'lantern' } },
  { id: 'moth-lny', slot: 'moth', name: 'Lantern Luna', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffcf6a', w2: '#d4142c', edge: '#7a0a14', spot: '#ffd25a', body: '#fff2dc', eye: '#2a0408', glow: '#ffb03a', fx: 'lantern', shape: 'lny', moon: [255, 214, 140] } },
  // Lantern Festival event frames: never from WISH, only from the lantern calendar and the Lantern shop
  { id: 'lny-coin', name: 'Gold Coin', rarity: 'special', pool: 'event', ring: {}, art: 'lnycoin', round: true },
  { id: 'lny-knot', name: 'Lucky Knot', rarity: 'special', pool: 'event', ring: {}, art: 'lnyknot', round: true },
  { id: 'lny-silk', name: 'Red Silk', rarity: 'special', pool: 'event', ring: {}, art: 'lnysilk', round: true },
  { id: 'lny-paper', name: 'Paper Lantern', rarity: 'eternal', pool: 'event', ring: {}, art: 'lnypaper', round: true },
  { id: 'lny-firecracker', name: 'Firecracker', rarity: 'eternal', pool: 'event', ring: {}, art: 'lnyfirecracker', round: true },
  { id: 'lny-plum', name: 'Plum Blossom', rarity: 'eternal', pool: 'event', ring: {}, art: 'lnyplum', round: true },
  { id: 'lny-moon', name: 'Lantern Moon', rarity: 'celestial', pool: 'event', ring: {}, art: 'lnymoon', round: true },
  // Ramadan Nights (8 February – 17 March 2027): the WISH set
  { id: 'rmd-hilal', name: 'Hilal', rarity: 'mythical', ring: {}, art: 'rmdhilal', pool: 'limited', round: true },
  { id: 'rmd-maghrib', name: 'Golden Maghrib', rarity: 'mythical', ring: {}, art: 'rmdmaghrib', pool: 'limited', round: true },
  { id: 'card-rmd', slot: 'card', name: 'Ngabuburit', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #0e1a3a, #3a2a5a 55%, #b8643a)', edge: '#ffd98a', ink: '#fff4dc', stamp: '#2a8a6a', emblem: 'moon', fx: 'ramadan' } },
  { id: 'pol-rmd', slot: 'polaroid', name: 'Takjil table', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'radial-gradient(circle at 82% 10%, rgba(255,246,208,0.55), transparent 30%), radial-gradient(130% 70% at 50% 105%, rgba(255,140,70,0.75), transparent 60%), linear-gradient(180deg, #2a2050, #6a3a6a 55%, #d8784a)', ink: '#fff4dc', pin: '#ffd98a', extra: 'ramadan' } },
  { id: 'cc-rmd', slot: 'dossier', name: 'Sahur watch', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(80% 60% at 50% 0%, rgba(255,217,138,0.26), transparent 70%), radial-gradient(circle at 30% 40%, rgba(255,255,255,0.05) 1px, transparent 2px) 0 0 / 14px 14px, linear-gradient(170deg, #12305a, #081830)', ink: '#fff4dc', accent: '#ffd98a', edge: '#ffd98a', fx: 'ramadan', art: 'sahur' } },
  { id: 'sk-rmd', slot: 'sketchbook', name: 'Arabesque ink', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 62%, rgba(42,138,106,0.25) 100%), radial-gradient(60% 40% at 50% 0%, rgba(255,217,138,0.3), transparent 70%), linear-gradient(180deg, #fffaf0, #f2e8d0)', ink: '#123a2e', accent: '#2a8a6a', edge: '#b8862a', fx: 'ramadan', art: 'arabesque' } },
  { id: 'cf-rmd', slot: 'casefile', name: 'Ramadan journal', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(70% 50% at 50% 0%, rgba(255,217,138,0.26), transparent 70%), linear-gradient(180deg, #145a46, #08261e)', ink: '#fff4dc', accent: '#ffd98a', line: 'rgba(255,217,138,0.16)', fx: 'ramadan', art: 'journal' } },
  { id: 'moth-rmd', slot: 'moth', name: 'Crescent Luna', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffe9a8', w2: '#1f6a56', edge: '#0a2a22', spot: '#ffd98a', body: '#fff6e0', eye: '#0a1a2a', glow: '#ffd98a', fx: 'ramadan', shape: 'hilal', moon: [255, 233, 168] } },
  // Ramadan event frames: never from WISH, only from the lamp calendar and the Ramadan shop
  { id: 'rmd-kurma', name: 'Date Palm', rarity: 'special', pool: 'event', ring: {}, art: 'rmdkurma', round: true },
  { id: 'rmd-bedug', name: 'Bedug', rarity: 'special', pool: 'event', ring: {}, art: 'rmdbedug', round: true },
  { id: 'rmd-ketupat', name: 'Ketupat', rarity: 'special', pool: 'event', ring: {}, art: 'rmdketupat', round: true },
  { id: 'rmd-pelita', name: 'Pelita', rarity: 'eternal', pool: 'event', ring: {}, art: 'rmdpelita', round: true },
  { id: 'rmd-colok', name: 'Lampu Colok', rarity: 'eternal', pool: 'event', ring: {}, art: 'rmdcolok', round: true },
  { id: 'rmd-mudik', name: 'Mudik Night', rarity: 'eternal', pool: 'event', ring: {}, art: 'rmdmudik', round: true },
  { id: 'rmd-fitri', name: 'Hari Raya', rarity: 'celestial', pool: 'event', ring: {}, art: 'rmdfitri', round: true },
  // Moon's Battle Pass I: Moon Heist (pass.ts). Event tiers, only from the pass.
  { id: 'bp1-crescent', name: 'Silver Crescent', rarity: 'special', pool: 'event', ring: {}, art: 'bpcrescent', round: true },
  { id: 'pol-bp1', slot: 'polaroid', name: 'Moonlit snapshot', rarity: 'special', pool: 'event', ring: {}, pol: { paper: 'radial-gradient(circle at 88% 6%, rgba(207,227,255,0.5), transparent 34%), radial-gradient(120% 80% at 50% 110%, rgba(60,90,170,0.5), transparent 60%), linear-gradient(180deg, #1e2a50, #0c1226)', ink: '#eaf2ff', pin: '#9fd8ff', extra: 'heist' } },
  { id: 'card-bp1', slot: 'card', name: 'Moonlight Drop', rarity: 'sovereign', pool: 'event', ring: {}, card: { back: 'radial-gradient(70% 50% at 50% 20%, rgba(159,216,255,0.28), transparent 70%), linear-gradient(180deg, #0a1030, #24386e)', edge: '#e8c27a', ink: '#eaf4ff', stamp: '#7cc4ff', emblem: 'moon', fx: 'moonlit' } },
  { id: 'moth-bp1', slot: 'moth', name: 'Moon Thief Luna', rarity: 'sovereign', pool: 'event', ring: {}, moth: { w1: '#dfeeff', w2: '#0e1022', edge: '#1c2a55', spot: '#9fd8ff', body: '#f4f8ff', eye: '#0a1430', glow: '#9fd8ff', fx: 'thief', shape: 'thief', moon: [220, 235, 255] } },
  { id: 'bp1-tide', name: 'Moon Vault', rarity: 'sovereign', pool: 'event', ring: {}, art: 'bptide', round: true },
  { id: 'cc-bp1', slot: 'dossier', name: 'Heist blueprint', rarity: 'sovereign', pool: 'event', ring: {}, doc: { bg: 'repeating-linear-gradient(0deg, rgba(234,244,255,0.08) 0 1px, transparent 1px 12px), repeating-linear-gradient(90deg, rgba(234,244,255,0.08) 0 1px, transparent 1px 12px), radial-gradient(90% 70% at 50% 40%, #1d4f9a, #0b2a5e)', ink: '#eaf4ff', accent: '#9fd8ff', edge: '#e8c27a', fx: 'blueprint' } },
  { id: 'cf-bp1', slot: 'casefile', name: 'Loot ledger', rarity: 'sovereign', pool: 'event', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 65%, rgba(90,60,20,0.22) 100%), linear-gradient(180deg, #f6eed8, #e9dcb8)', ink: '#1f3a2a', accent: '#2e6a4a', line: 'rgba(46,106,74,0.22)', edge: '#e8c27a', fx: 'loot' } },
  { id: 'card-bp1b', slot: 'card', name: 'Full Moon Job', rarity: 'sovereign', pool: 'event', ring: {}, card: { back: 'radial-gradient(45% 32% at 50% 30%, rgba(255,246,220,0.55), rgba(232,194,122,0.18) 55%, transparent 75%), linear-gradient(180deg, #070a1c, #1c2a55 60%, #0a1030)', edge: '#e8c27a', ink: '#fff6dc', stamp: '#e8c27a', emblem: 'crown', fx: 'fullmoon' } },
  { id: 'clue-bp1', slot: 'clue', name: 'Full Moon Dossier', rarity: 'sovereign', pool: 'event', ring: {}, clue: { paper: 'radial-gradient(60% 40% at 85% 0%, rgba(255,246,220,0.32), transparent 70%), radial-gradient(1px 1px at 20% 40%, #fff6dc 99%, transparent), radial-gradient(1px 1px at 70% 70%, #fff6dc 99%, transparent), linear-gradient(180deg, #0c1430, #1c2a55)', ink: '#fff6dc', accent: '#e8c27a', back: 'radial-gradient(50% 36% at 50% 38%, rgba(255,246,220,0.35), transparent 72%), linear-gradient(160deg, #1c2a55, #070a1c)', art: 'moonbp', frame: 'moon' } },
  { id: 'sk-bp1', slot: 'sketchbook', name: 'Wanted poster', rarity: 'sovereign', pool: 'event', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 58%, rgba(110,60,10,0.4) 100%), linear-gradient(180deg, #f4e6c4, #e4cc98)', ink: '#2a1a08', accent: '#8a1a14', edge: '#5a3a1a', fx: 'wanted' } },
  { id: 'moth-bp1b', slot: 'moth', name: 'Nine-Tail Luna', rarity: 'sovereign', pool: 'event', ring: {}, moth: { w1: '#e8f4ff', w2: '#7aa2ff', edge: '#c9a24e', spot: '#ffffff', body: '#fffaf0', eye: '#1a1040', glow: '#cfe3ff', fx: 'kitsune', shape: 'kitsune', moon: [255, 244, 214] } },
  { id: 'bp1-crown', name: 'Moon’s Crown', rarity: 'sovereign', pool: 'event', ring: {}, art: 'bpcrown', round: true, toneName: 'Gold' },
  // level 60: not a frame of its own but the Eclipse colour of Moon's Crown (its old name stays in the translations)
  { id: 'bp1-crown2', name: 'Moon’s Crown', rarity: 'sovereign', pool: 'event', ring: {}, art: 'bpcrown2', round: true, tone: { of: 'bp1-crown', name: 'Eclipse', lv: 60 } },
  // Moon's Battle Pass II: Arcade 1987 (pass.ts). Event tiers, only from the pass. Every piece has art of its own.
  { id: 'bp2-coin', name: 'Insert Coin', rarity: 'special', pool: 'event', ring: {}, art: 'bpcoin', round: true },
  { id: 'pol-bp2', slot: 'polaroid', name: 'Photo booth strip', rarity: 'special', pool: 'event', ring: {}, pol: { paper: 'linear-gradient(180deg, #1a0838, #2a0a4a 60%, #12052a)', ink: '#ffe9fb', pin: '#5ef2ff', extra: 'arcade' } },
  { id: 'bp2-player', name: 'Player One', rarity: 'sovereign', pool: 'event', ring: {}, art: 'bpplayer', round: true },
  { id: 'moth-bp2', slot: 'moth', name: 'Token Luna', rarity: 'sovereign', pool: 'event', ring: {}, moth: { w1: '#ff5ea8', w2: '#5ef2ff', edge: '#5a1a8a', spot: '#ffe45e', body: '#fff4fa', eye: '#1a0838', glow: '#ff5ea8', fx: 'token', shape: 'token', moon: [255, 210, 240] } },
  { id: 'card-bp2', slot: 'card', name: 'Pixel Chase', rarity: 'sovereign', pool: 'event', ring: {}, card: { back: 'linear-gradient(180deg, #12052a, #2a0a3a)', edge: '#5ef2ff', ink: '#ffe9fb', stamp: '#ff5ea8', emblem: 'star4', fx: 'pixelchase' } },
  { id: 'cc-bp2', slot: 'dossier', name: 'Save cartridge', rarity: 'sovereign', pool: 'event', ring: {}, doc: { bg: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 9px), linear-gradient(180deg, #3a3a4a, #23232e)', ink: '#f2f2f8', accent: '#ff5ea8', edge: '#5ef2ff', fx: 'cartridge' } },
  { id: 'bp2-cab', name: 'Arcade Cabinet', rarity: 'sovereign', pool: 'event', ring: {}, art: 'bpcab', round: true, toneName: 'Neon' },
  { id: 'cf-bp2', slot: 'casefile', name: 'Prize tickets', rarity: 'sovereign', pool: 'event', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 60%, rgba(120,20,60,0.25) 100%), linear-gradient(180deg, #fff0f6, #ffe0ec)', ink: '#3a0a2a', accent: '#e02a6a', line: 'rgba(224,42,106,0.2)', edge: '#ffd84a', fx: 'tickets' } },
  { id: 'card-bp2b', slot: 'card', name: 'Claw Crane', rarity: 'sovereign', pool: 'event', ring: {}, card: { back: 'linear-gradient(180deg, #0a1a3a, #1a0a3a)', edge: '#ffd84a', ink: '#fff6dc', stamp: '#5ef2ff', emblem: 'moon', fx: 'claw' } },
  { id: 'clue-bp2', slot: 'clue', name: 'Arcade Case', rarity: 'sovereign', pool: 'event', ring: {}, clue: { paper: 'repeating-linear-gradient(0deg, rgba(94,242,255,0.05) 0 1px, transparent 1px 3px), radial-gradient(80% 60% at 50% 40%, #1a1046, #07041a)', ink: '#e9fbff', accent: '#5ef2ff', back: 'repeating-linear-gradient(0deg, rgba(255,94,168,0.06) 0 1px, transparent 1px 3px), linear-gradient(160deg, #2a0a4a, #07041a)', art: 'arcade', frame: 'arcade' } },
  { id: 'sk-bp2', slot: 'sketchbook', name: 'Sprite sheet', rarity: 'sovereign', pool: 'event', ring: {}, doc: { bg: 'linear-gradient(rgba(90,120,200,0.18) 1px, transparent 1px) 0 0 / 10px 10px, linear-gradient(90deg, rgba(90,120,200,0.18) 1px, transparent 1px) 0 0 / 10px 10px, #f8f8ff', ink: '#1a1a3a', accent: '#ff3a8a', line: 'rgba(90,120,200,0.3)', edge: '#3a4a8a', fx: 'sprite' } },
  { id: 'moth-bp2b', slot: 'moth', name: 'Robo Luna', rarity: 'sovereign', pool: 'event', ring: {}, moth: { w1: '#ff3fd0', w2: '#4af0ff', edge: '#1a0838', spot: '#ffe45e', body: '#ffffff', eye: '#1a0838', glow: '#ff3fd0', fx: 'robo', shape: 'robo', moon: [255, 200, 120] } },
  { id: 'bp2-cab2', name: 'Arcade Cabinet', rarity: 'sovereign', pool: 'event', ring: {}, art: 'bpcab2', round: true, tone: { of: 'bp2-cab', name: 'Champion', lv: 60 } },
  // Christmas event: never from WISH, only from the advent calendar and the Christmas shop
  { id: 'evt-candycane', name: 'Peppermint twist', rarity: 'special', pool: 'event', ring: {}, art: 'xcane', round: true },
  { id: 'evt-reindeer', name: 'Rudolph’s harness', rarity: 'special', pool: 'event', ring: {}, art: 'xdeer', round: true },
  { id: 'evt-snowglobe', name: 'Snow globe', rarity: 'eternal', pool: 'event', ring: {}, art: 'xglobe', round: true },
  { id: 'evt-gingerbread', name: 'Gingerbread house', rarity: 'eternal', pool: 'event', ring: {}, art: 'xginger', round: true },
  { id: 'evt-santa', name: 'Santa’s night', rarity: 'celestial', pool: 'event', ring: {}, art: 'xsanta', round: true },
  // Starlit Observatory (2-week banner, 17–31 December 2026)
  { id: 'obs-nebula', name: 'Nebula Bloom', rarity: 'mythical', ring: {}, art: 'nebulabloom', pool: 'limited', round: true },
  { id: 'obs-clockmoon', name: 'Clockwork Moon', rarity: 'mythical', ring: {}, art: 'clockmoon', pool: 'limited', round: true },
  { id: 'obs-cometcrown', name: 'Comet Crown', rarity: 'mythical', ring: {}, art: 'cometcrown', pool: 'limited', round: true },
  { id: 'obs-comettail', name: 'Comet Tail', rarity: 'legendary', ring: {}, art: 'comettail', pool: 'limited', round: true },
  { id: 'obs-starfall', name: 'Starfall Ring', rarity: 'legendary', ring: {}, art: 'starfall', pool: 'limited', round: true },
  { id: 'obs-moonlace', name: 'Moonlit Lace', rarity: 'legendary', ring: {}, art: 'moonlace', pool: 'limited', round: true },
  { id: 'obs-dots', name: 'Starlit Dots', rarity: 'epic', ring: {}, art: 'starlitdots', pool: 'limited', round: true },
  { id: 'obs-moonstone', name: 'Moonstone', rarity: 'epic', ring: {}, art: 'moonstone', pool: 'limited', round: true },
  { id: 'obs-smoke', name: 'Smoke Ring', rarity: 'epic', ring: {}, art: 'smokering', pool: 'limited', round: true },
  // Abyss (21-day banner, 17 December 2026 – 7 January 2027)
  { id: 'abyss-jelly', name: 'Jellyfish Queen', rarity: 'mythical', ring: {}, art: 'jellyqueen', pool: 'limited', round: true },
  { id: 'abyss-angler', name: 'Anglerfish', rarity: 'mythical', ring: {}, art: 'angler', pool: 'limited', round: true },
  { id: 'abyss-biolum', name: 'Bioluminescent', rarity: 'legendary', ring: {}, art: 'biolum', pool: 'limited', round: true },
  { id: 'abyss-pearl', name: 'Sunken Pearl', rarity: 'legendary', ring: {}, art: 'sunkenpearl', pool: 'limited', round: true },
  { id: 'abyss-kraken', name: 'Kraken Arm', rarity: 'legendary', ring: {}, art: 'kraken', pool: 'limited', round: true },
  { id: 'abyss-bubbles', name: 'Bubble Ring', rarity: 'epic', ring: {}, art: 'bubblering', pool: 'limited', round: true },
  { id: 'abyss-coral', name: 'Coral', rarity: 'epic', ring: {}, art: 'coral', pool: 'limited', round: true },
  { id: 'abyss-blue', name: 'Deep Blue', rarity: 'epic', ring: {}, art: 'deepblue', pool: 'limited', round: true },
  // Swan Lake Garden (2-week banner, 31 December 2026 – 14 January 2027)
  { id: 'swan-black', name: 'Black Swan', rarity: 'mythical', ring: {}, art: 'blackswan', pool: 'limited', round: true },
  { id: 'swan-koi', name: 'Koi Pond', rarity: 'mythical', ring: {}, art: 'koipond', pool: 'limited', round: true },
  { id: 'swan-sakura', name: 'Sakura Storm', rarity: 'mythical', ring: {}, art: 'sakurastorm', pool: 'limited', round: true },
  { id: 'swan-rose', name: 'Velvet Rose', rarity: 'legendary', ring: {}, art: 'velvetrose', pool: 'limited', round: true },
  { id: 'swan-feather', name: 'Golden Feather', rarity: 'legendary', ring: {}, art: 'goldfeather', pool: 'limited', round: true },
  { id: 'swan-jade', name: 'Jade Vine', rarity: 'legendary', ring: {}, art: 'jadevine', pool: 'limited', round: true },
  { id: 'swan-ivy', name: 'Ivy Vine', rarity: 'epic', ring: {}, art: 'ivyvine', pool: 'limited', round: true },
  { id: 'swan-pearls', name: 'Pearl String', rarity: 'epic', ring: {}, art: 'pearlstring', pool: 'limited', round: true },
  { id: 'swan-wave', name: 'Ocean Wave', rarity: 'epic', ring: {}, art: 'oceanwave', pool: 'limited', round: true },
  // Neon Carnival (2-week banner, 29 January – 12 February 2027)
  { id: 'carn-midnight', name: 'Midnight Carnival', rarity: 'mythical', ring: {}, art: 'midcarnival', pool: 'limited', round: true },
  { id: 'carn-glass', name: 'Stained Glass', rarity: 'mythical', ring: {}, art: 'stainedglass', pool: 'limited', round: true },
  { id: 'carn-thunder', name: 'Thunder Crown', rarity: 'mythical', ring: {}, art: 'thundercrown', pool: 'limited', round: true },
  { id: 'carn-noir', name: 'Neon Noir', rarity: 'legendary', ring: {}, art: 'neonnoir', pool: 'limited', round: true },
  { id: 'carn-obsidian', name: 'Obsidian Shard', rarity: 'legendary', ring: {}, art: 'obsidian', pool: 'limited', round: true },
  { id: 'carn-ferris', name: 'Ferris Wheel', rarity: 'legendary', ring: {}, art: 'ferris', pool: 'limited', round: true },
  { id: 'carn-pixel', name: 'Pixel Border', rarity: 'epic', ring: {}, art: 'pixelborder', pool: 'limited', round: true },
  { id: 'carn-candy', name: 'Candy Stripe', rarity: 'epic', ring: {}, art: 'candystripe', pool: 'limited', round: true },
  { id: 'carn-copper', name: 'Copper Wire', rarity: 'epic', ring: {}, art: 'copperwire', pool: 'limited', round: true },
  /* Eclipse Masquerade (21 days, 5–26 February 2027): pick the Mythical */
  { id: 'masq-eclipse', name: 'Crimson Eclipse', rarity: 'mythical', ring: {}, art: 'crimsoneclipse', pool: 'limited', round: true },
  { id: 'masq-mask', name: 'Masquerade Mask', rarity: 'mythical', ring: {}, art: 'masqmask', pool: 'limited', round: true },
  { id: 'masq-curtain', name: 'Opera Curtain', rarity: 'legendary', ring: {}, art: 'operacurtain', pool: 'limited', round: true },
  { id: 'masq-silver', name: 'Silver Mask', rarity: 'legendary', ring: {}, art: 'silvermask', pool: 'limited', round: true },
  { id: 'masq-ruby', name: 'Ruby Veil', rarity: 'legendary', ring: {}, art: 'rubyveil', pool: 'limited', round: true },
  { id: 'masq-feather', name: 'Black Feather', rarity: 'epic', ring: {}, art: 'blackfeather', pool: 'limited', round: true },
  { id: 'masq-filigree', name: 'Gold Filigree', rarity: 'epic', ring: {}, art: 'goldfiligree', pool: 'limited', round: true },
  { id: 'masq-ribbon', name: 'Velvet Ribbon', rarity: 'epic', ring: {}, art: 'velvetribbon', pool: 'limited', round: true },
  // New Year 2027: never in a banner. The Eternal one is in the year-end exchange; the two Specials come once and never again
  { id: 'ny-nights', name: 'Nine Nights', rarity: 'eternal', pool: 'event', ring: {}, art: 'nynights', round: true },
  { id: 'ny-fireworks', name: 'Midnight Fireworks', rarity: 'eternal', pool: 'event', ring: {}, art: 'nyfireworks', round: true },
  { id: 'ny-midnight', name: 'Stroke of Midnight', rarity: 'special', pool: 'event', ring: {}, art: 'nymidnight', round: true },
  { id: 'ny-toast', name: 'Champagne Toast', rarity: 'special', pool: 'event', ring: {}, art: 'nytoast', round: true },
  { id: 'aurora-veil', name: 'Aurora veil', rarity: 'mythical', ring: {}, art: 'aurora', pool: 'limited', round: true },
  { id: 'aurora-star', name: 'Polar star', rarity: 'mythical', ring: {}, art: 'polarstar', pool: 'limited', round: true },
  { id: 'aurora-fox', name: 'Snow fox', rarity: 'legendary', ring: {}, art: 'snowfox', pool: 'limited', round: true },
  { id: 'aurora-crown', name: 'Ice crown', rarity: 'legendary', ring: {}, art: 'icecrown', pool: 'limited', round: true },
  { id: 'aurora-fern', name: 'Frost fern', rarity: 'legendary', ring: {}, art: 'frostfern', pool: 'limited', round: true },
  { id: 'aurora-glacier', name: 'Glacier', rarity: 'epic', ring: {}, art: 'glacier', pool: 'limited', round: true },
  { id: 'aurora-drift', name: 'Snowdrift', rarity: 'epic', ring: {}, art: 'snowdrift', pool: 'limited', round: true },
  { id: 'aurora-pine', name: 'Pine frost', rarity: 'epic', ring: {}, art: 'pinefrost', pool: 'limited', round: true },
  { id: 'aurora-night', name: 'Midnight sky', rarity: 'epic', ring: {}, art: 'midnight', pool: 'limited', round: true },
  { id: 'aurora-mint', name: 'Mint aurora', rarity: 'epic', ring: {}, art: 'mintaurora', pool: 'limited', round: true },
  { id: 'charm-kitten', name: 'Sunny kitten', rarity: 'mythical', ring: {}, art: 'kitten', pool: 'limited', round: true },
  { id: 'charm-lace', name: 'Black lace', rarity: 'mythical', ring: {}, art: 'lace', pool: 'limited', round: true },
  { id: 'charm-bunny', name: 'Bunny lace', rarity: 'legendary', ring: {}, art: 'bunny', pool: 'limited', round: true },
  { id: 'charm-gingham', name: 'Gingham bloom', rarity: 'legendary', ring: {}, art: 'gingham', pool: 'limited', round: true },
  { id: 'charm-clover', name: 'Lucky clover', rarity: 'legendary', ring: {}, art: 'clover', pool: 'limited', round: true },
  { id: 'charm-berry', name: 'Berry ribbon', rarity: 'legendary', ring: {}, art: 'berry', pool: 'limited', round: true },
  { id: 'charm-bakery', name: 'Bakery bow', rarity: 'legendary', ring: {}, art: 'bakery', pool: 'limited', round: true },
  { id: 'charm-citrus', name: 'Citrus pop', rarity: 'legendary', ring: {}, art: 'citrus', pool: 'limited', round: true },
  // new for Ribbon & Lace Encore (2-week banner, 25 February – 11 March 2027)
  { id: 'charm-teddy', name: 'Teddy picnic', rarity: 'mythical', ring: {}, art: 'teddy', pool: 'limited', round: true },
  { id: 'charm-cherry', name: 'Cherry bow', rarity: 'legendary', ring: {}, art: 'cherrybow', pool: 'limited', round: true },
  { id: 'charm-polka', name: 'Polka heart', rarity: 'legendary', ring: {}, art: 'polkaheart', pool: 'limited', round: true },
  { id: 'charm-daisy', name: 'Daisy chain', rarity: 'legendary', ring: {}, art: 'daisychain', pool: 'limited', round: true },
  // new for Galaxy Rift Encore (21-day banner, 11 March – 1 April 2027)
  { id: 'galaxy-nova', name: 'Supernova', rarity: 'mythical', ring: {}, art: 'supernova', pool: 'limited', round: true },
  { id: 'galaxy-asteroid', name: 'Asteroid belt', rarity: 'legendary', ring: {}, art: 'asteroids', pool: 'limited', round: true },
  { id: 'galaxy-wormhole', name: 'Wormhole', rarity: 'legendary', ring: {}, art: 'wormhole', pool: 'limited', round: true },
  // Midnight Express (2-week banner, 28 January – 11 February 2027)
  { id: 'exp-loco', name: 'Steam Locomotive', rarity: 'mythical', ring: {}, art: 'locomotive', pool: 'limited', round: true },
  { id: 'exp-ticket', name: 'Golden Ticket', rarity: 'mythical', ring: {}, art: 'goldticket', pool: 'limited', round: true },
  { id: 'exp-clock', name: 'Station Clock', rarity: 'mythical', ring: {}, art: 'stationclock', pool: 'limited', round: true },
  { id: 'exp-lantern', name: 'Railway Lantern', rarity: 'legendary', ring: {}, art: 'raillantern', pool: 'limited', round: true },
  { id: 'exp-signal', name: 'Signal Lights', rarity: 'legendary', ring: {}, art: 'signallights', pool: 'limited', round: true },
  { id: 'exp-rails', name: 'Starlit Rails', rarity: 'legendary', ring: {}, art: 'starlitrails', pool: 'limited', round: true },
  { id: 'exp-punch', name: 'Ticket Punch', rarity: 'epic', ring: {}, art: 'ticketpunch', pool: 'limited', round: true },
  { id: 'exp-rivets', name: 'Brass Rivets', rarity: 'epic', ring: {}, art: 'brassrivets', pool: 'limited', round: true },
  { id: 'exp-steam', name: 'Steam Puff', rarity: 'epic', ring: {}, art: 'steampuff', pool: 'limited', round: true },
  // Witching Hour (2-week banner, 11 – 25 February 2027)
  { id: 'witch-cauldron', name: 'Bubbling Cauldron', rarity: 'mythical', ring: {}, art: 'cauldron', pool: 'limited', round: true },
  { id: 'witch-ball', name: 'Crystal Ball', rarity: 'mythical', ring: {}, art: 'crystalball', pool: 'limited', round: true },
  { id: 'witch-stone', name: 'Philosopher’s Stone', rarity: 'mythical', ring: {}, art: 'philstone', pool: 'limited', round: true },
  { id: 'witch-cat', name: 'Black Cat', rarity: 'legendary', ring: {}, art: 'blackcat', pool: 'limited', round: true },
  { id: 'witch-broom', name: 'Broomstick', rarity: 'legendary', ring: {}, art: 'broomstick', pool: 'limited', round: true },
  { id: 'witch-book', name: 'Spell Book', rarity: 'legendary', ring: {}, art: 'spellbook', pool: 'limited', round: true },
  { id: 'witch-potions', name: 'Potion Bottles', rarity: 'epic', ring: {}, art: 'potions', pool: 'limited', round: true },
  { id: 'witch-runes', name: 'Rune Circle', rarity: 'epic', ring: {}, art: 'runecircle', pool: 'limited', round: true },
  { id: 'witch-shrooms', name: 'Toadstools', rarity: 'epic', ring: {}, art: 'toadstools', pool: 'limited', round: true },
  // Love Letter (21-day banner, 28 January – 18 February 2027)
  { id: 'love-cupid', name: 'Cupid’s Arrow', rarity: 'mythical', ring: {}, art: 'cupidarrow', pool: 'limited', round: true },
  { id: 'love-letter', name: 'Sealed Letter', rarity: 'mythical', ring: {}, art: 'sealedletter', pool: 'limited', round: true },
  { id: 'love-petals', name: 'Petal Rain', rarity: 'legendary', ring: {}, art: 'petalrain', pool: 'limited', round: true },
  { id: 'love-birds', name: 'Lovebirds', rarity: 'legendary', ring: {}, art: 'lovebirds', pool: 'limited', round: true },
  { id: 'love-candy', name: 'Candy Hearts', rarity: 'legendary', ring: {}, art: 'candyhearts', pool: 'limited', round: true },
  { id: 'love-stitch', name: 'Heart Stitch', rarity: 'epic', ring: {}, art: 'heartstitch', pool: 'limited', round: true },
  { id: 'love-kiss', name: 'Kiss Mark', rarity: 'epic', ring: {}, art: 'kissmark', pool: 'limited', round: true },
  { id: 'love-note', name: 'Love Note', rarity: 'epic', ring: {}, art: 'lovenote', pool: 'limited', round: true },
  // Rainy Window (21-day banner, 18 February – 11 March 2027)
  { id: 'rain-glass', name: 'Raindrop Glass', rarity: 'mythical', ring: {}, art: 'raindrop', pool: 'limited', round: true },
  { id: 'rain-umbrella', name: 'Red Umbrella', rarity: 'mythical', ring: {}, art: 'umbrella', pool: 'limited', round: true },
  { id: 'rain-ripples', name: 'Puddle Ripples', rarity: 'legendary', ring: {}, art: 'ripples', pool: 'limited', round: true },
  { id: 'rain-boat', name: 'Paper Boat', rarity: 'legendary', ring: {}, art: 'paperboat', pool: 'limited', round: true },
  { id: 'rain-fog', name: 'Window Fog', rarity: 'legendary', ring: {}, art: 'windowfog', pool: 'limited', round: true },
  { id: 'rain-drizzle', name: 'Drizzle', rarity: 'epic', ring: {}, art: 'drizzle', pool: 'limited', round: true },
  { id: 'rain-grey', name: 'Grey Sky', rarity: 'epic', ring: {}, art: 'greysky', pool: 'limited', round: true },
  { id: 'rain-snail', name: 'Snail Trail', rarity: 'epic', ring: {}, art: 'snailtrail', pool: 'limited', round: true },
  // cute round frames on every frame banner (Epic and Rare)
  { id: 'cute-pearl', name: 'Pearl blossom', rarity: 'epic', ring: {}, art: 'pearl', round: true },
  { id: 'cute-kitty', name: 'Kitty cloud', rarity: 'epic', ring: {}, art: 'kittycloud', round: true },
  { id: 'cute-cream', name: 'Cream scallop', rarity: 'rare', ring: {}, art: 'cream', round: true },
  { id: 'cute-sprinkles', name: 'Sprinkle ring', rarity: 'rare', ring: {}, art: 'sprinkles', round: true },

  // ---- Mafia role cards (standard banner only)
  { id: 'card-kraft', slot: 'card', name: 'Kraft file', rarity: 'common', ring: {}, card: { back: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.06) 0 1px, transparent 1px 14px), linear-gradient(160deg, #c49a64, #9a7040)', edge: '#5e3d18', ink: '#3b2610', stamp: '#8e1b12', emblem: 'eye' } },
  { id: 'card-blueprint', slot: 'card', name: 'Blueprint', rarity: 'common', ring: {}, card: { back: 'linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px) 0 0/16px 16px, linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px) 0 0/16px 16px, #1d4f8a', edge: '#9fd0ff', ink: '#dcefff', stamp: '#ffffff', emblem: 'key' } },
  { id: 'card-noir', slot: 'card', name: 'Noir', rarity: 'common', ring: {}, card: { back: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.04) 0 2px, transparent 2px 10px), #121112', edge: '#e8e2d8', ink: '#e8e2d8', stamp: '#e8e2d8', emblem: 'eye' } },
  { id: 'card-wax', slot: 'card', name: 'Wax seal', rarity: 'rare', ring: {}, card: { back: 'radial-gradient(circle at 50% 44%, #b3161b 0 46px, #7a0d10 47px 52px, transparent 53px), linear-gradient(160deg, #4a0c10, #24060a)', edge: '#d4a35a', ink: '#ffd9a0', stamp: '#ffd9a0', emblem: 'skull' } },
  { id: 'card-neon', slot: 'card', name: 'Neon alley', rarity: 'rare', ring: {}, card: { back: 'repeating-linear-gradient(90deg, rgba(255,79,216,0.18) 0 2px, transparent 2px 22px), repeating-linear-gradient(0deg, rgba(63,230,255,0.14) 0 2px, transparent 2px 22px), #0a0a18', edge: '#ff4fd8', ink: '#3fe6ff', stamp: '#ff4fd8', emblem: 'moon' } },
  { id: 'card-tarot', slot: 'card', name: 'Gilded tarot', rarity: 'epic', ring: {}, card: { back: 'radial-gradient(circle at 50% 42%, rgba(242,201,107,0.25), transparent 45%), repeating-conic-gradient(from 0deg at 50% 42%, rgba(242,201,107,0.12) 0 6deg, transparent 6deg 18deg), #1b1433', edge: '#f2c96b', ink: '#f2c96b', stamp: '#f2c96b', emblem: 'moon', fx: 'sheen' } },
  { id: 'card-ember', slot: 'card', name: 'Ember', rarity: 'epic', ring: {}, card: { back: 'radial-gradient(120% 70% at 50% 110%, #ff5a1a, #7a1606 45%, #1a0604 80%)', edge: '#ff9a3c', ink: '#ffb062', stamp: '#ffd27a', emblem: 'skull', fx: 'embers' } },
  { id: 'card-absolute', slot: 'card', name: 'The Absolute', rarity: 'mythical', pool: 'standard', ring: {}, card: { back: 'radial-gradient(circle at 50% 44%, rgba(240,90,110,0.45), transparent 38%), radial-gradient(1.5px 1.5px at 18% 22%, #fff 99%, transparent), radial-gradient(1px 1px at 72% 14%, #fff 99%, transparent), radial-gradient(1.5px 1.5px at 84% 70%, #ffd0d8 99%, transparent), radial-gradient(1px 1px at 30% 82%, #fff 99%, transparent), radial-gradient(1px 1px at 60% 90%, #fff 99%, transparent), radial-gradient(1px 1px at 10% 60%, #ffd0d8 99%, transparent), linear-gradient(180deg, #0a0204, #000 60%, #1a0307)', edge: '#f05a6e', ink: '#ff8a9a', stamp: '#f05a6e', emblem: 'star4', fx: 'absolute' } },
  { id: 'card-math', slot: 'card', name: 'Math Professor', rarity: 'mythical', pool: 'standard', ring: {}, card: { back: 'radial-gradient(60% 40% at 30% 25%, rgba(255,255,255,0.06), transparent 70%), radial-gradient(50% 35% at 75% 80%, rgba(255,255,255,0.05), transparent 70%), linear-gradient(160deg, #24453a, #16302a 60%, #0f221d)', edge: '#c9a46a', ink: '#f1efe4', stamp: '#f1efe4', emblem: 'key', fx: 'math' } },
  { id: 'card-time', slot: 'card', name: 'Sign of Time', rarity: 'mythical', pool: 'standard', ring: {}, card: { back: 'radial-gradient(circle at 50% 45%, rgba(242,201,107,0.22), transparent 55%), linear-gradient(170deg, #121a33, #0a0d1c 55%, #24160a)', edge: '#d9a94a', ink: '#f2d58a', stamp: '#f2d58a', emblem: 'key', fx: 'time' } },
  { id: 'card-contract', slot: 'card', name: 'Bloody Contract', rarity: 'mythical', pool: 'limited', ring: {}, card: { back: 'radial-gradient(90% 70% at 50% 40%, #f1dfb4, #d9bc84 60%, #a8834a)', edge: '#8a0a1a', ink: '#2a1408', stamp: '#b3001b', emblem: 'skull', fx: 'contract' } },
  { id: 'card-revolver', slot: 'card', name: 'Velvet Revolver', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'radial-gradient(80% 60% at 50% 40%, #2a0a12, #0e0306 70%)', edge: '#e9c46a', ink: '#e9c46a', stamp: '#e9c46a', emblem: 'crown', fx: 'revolver' } },
  { id: 'card-cigar', slot: 'card', name: 'Cigar Lounge', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'radial-gradient(80% 60% at 50% 30%, #4a2814, #1e0e06 70%)', edge: '#c9a36a', ink: '#f3d8a0', stamp: '#c9a36a', emblem: 'crown', fx: 'cigar' } },
  { id: 'card-bullets', slot: 'card', name: 'Bullet holes', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(170deg, #efe2c4, #d4bf94)', edge: '#5a3a1a', ink: '#3a2a1a', stamp: '#8a0a1a', emblem: 'skull', fx: 'bullets' } },
  { id: 'card-fedora', slot: 'card', name: 'Fedora shadow', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #1a1420, #2a1a24 70%, #120a10)', edge: '#ffe4a8', ink: '#ffe4a8', stamp: '#ffe4a8', emblem: 'eye', fx: 'fedora' } },
  { id: 'card-catburglar', slot: 'card', name: 'Cat Burglar', rarity: 'mythical', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #2a2a5a, #5a4a8a 60%, #8a6aaa)', edge: '#ffd0e8', ink: '#fff4fb', stamp: '#ff8ab8', emblem: 'moon', fx: 'catburglar' } },
  { id: 'card-donut', slot: 'card', name: 'Donut Detective', rarity: 'mythical', pool: 'limited', ring: {}, card: { back: 'radial-gradient(80% 60% at 50% 45%, #fff4f8, #ffd6e6 70%, #ffb8d0)', edge: '#ff8ab8', ink: '#5a2a3a', stamp: '#ff6a9a', emblem: 'eye', fx: 'donut' } },
  { id: 'card-bunnyboss', slot: 'card', name: 'Bunny Boss', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'radial-gradient(80% 60% at 50% 40%, #fff0f6, #ffd0e2 75%)', edge: '#3a2a3a', ink: '#4a2a3a', stamp: '#ff8ab8', emblem: 'crown', fx: 'bunnyboss' } },
  { id: 'card-duckie', slot: 'card', name: 'Duckie Don', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #d8f2ff, #a8dcff)', edge: '#2a2a3a', ink: '#2a3a5a', stamp: '#ffb02a', emblem: 'crown', fx: 'duckie' } },
  { id: 'card-hamster', slot: 'card', name: 'Hamster Heist', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'radial-gradient(80% 60% at 50% 40%, #fff8e4, #ffe0b0 75%)', edge: '#a87a3a', ink: '#5a3a1a', stamp: '#ffb02a', emblem: 'key', fx: 'hamster' } },
  { id: 'card-paws', slot: 'card', name: 'Paw prints', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #fff2f7, #ffe0ec)', edge: '#ff8ab8', ink: '#5a2a3a', stamp: '#ff8ab8', emblem: 'star4', fx: 'paws' } },
  { id: 'card-berry', slot: 'card', name: 'Strawberry crime', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #fff6f0, #ffe0dc)', edge: '#ff4a6a', ink: '#5a1a2a', stamp: '#ff4a6a', emblem: 'star4', fx: 'berry' } },
  { id: 'card-heartlock', slot: 'card', name: 'Heart lock', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #ffeef4, #ffd0e0)', edge: '#c9a020', ink: '#5a1a2a', stamp: '#ff4a7a', emblem: 'key', fx: 'heartlock' } },
  { id: 'card-cloud', slot: 'card', name: 'Cotton cloud', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #e8f0ff, #c8d8ff)', edge: '#8a9ae8', ink: '#2a3a6a', stamp: '#8a9ae8', emblem: 'moon', fx: 'cloud' } },
  { id: 'card-candy', slot: 'card', name: 'Candy file', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #fff8fc, #ffe6f2)', edge: '#ff6a9a', ink: '#5a2a3a', stamp: '#ff6a9a', emblem: 'star4', fx: 'candy' } },
  // limited: Sunkiss (1–22 January 2027)
  { id: 'card-sunkiss', slot: 'card', name: 'Sunkissed Riviera', rarity: 'mythical', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #ff9a5a, #ff5a7a 45%, #2a6aa8)', edge: '#ffe0a0', ink: '#fff6e0', stamp: '#ffd27a', emblem: 'sun', fx: 'sunkiss' } },
  { id: 'card-poolside', slot: 'card', name: 'Poolside Don', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #7ae0ff, #2ab0e0 60%, #1a7ab8)', edge: '#ffffff', ink: '#ffffff', stamp: '#ff7aa8', emblem: 'sun', fx: 'poolside' } },
  { id: 'card-aviator', slot: 'card', name: 'Gold Aviators', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #3a1a2a, #7a2a3a 55%, #ff8a4a)', edge: '#ffd24a', ink: '#ffe8a8', stamp: '#ffd24a', emblem: 'crown', fx: 'aviator' } },
  { id: 'card-palms', slot: 'card', name: 'Palm shade', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #fff2d0, #ffd89a)', edge: '#2a7a4a', ink: '#1a4a2a', stamp: '#ff7a3a', emblem: 'sun', fx: 'palms' } },
  { id: 'card-orangeslice', slot: 'card', name: 'Orange slice', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #fff8e8, #ffe0b0)', edge: '#ff8a1a', ink: '#5a2a0a', stamp: '#ff8a1a', emblem: 'sun', fx: 'orangeslice' } },
  // limited: Aether and The Wind (22 January – 12 February 2027)
  { id: 'card-aether', slot: 'card', name: 'Aether', rarity: 'mythical', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #eaf6ff, #a8d4ff 55%, #6a8ae0)', edge: '#f2d58a', ink: '#ffffff', stamp: '#f2d58a', emblem: 'star4', fx: 'aether' } },
  { id: 'card-chimes', slot: 'card', name: 'Wind Chimes', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #1a2a5a, #3a5a9a 60%, #8ab8e8)', edge: '#d8e8ff', ink: '#eaf4ff', stamp: '#d8e8ff', emblem: 'moon', fx: 'chimes' } },
  { id: 'card-feather', slot: 'card', name: 'Skyward Feather', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #f8f4ec, #d8e8f8)', edge: '#c9a36a', ink: '#3a4a6a', stamp: '#c9a36a', emblem: 'star4', fx: 'feather' } },
  { id: 'card-gust', slot: 'card', name: 'Gust', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #e8f4ff, #b8d8f8)', edge: '#5a8ac8', ink: '#2a4a7a', stamp: '#5a8ac8', emblem: 'star4', fx: 'gust' } },
  { id: 'card-lining', slot: 'card', name: 'Silver lining', rarity: 'epic', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #4a5a7a, #8a9ab8)', edge: '#eef2f8', ink: '#ffffff', stamp: '#eef2f8', emblem: 'moon', fx: 'lining' } },
  { id: 'card-midnight', slot: 'card', name: 'Midnight velvet', rarity: 'legendary', ring: {}, card: { back: 'radial-gradient(80% 60% at 50% 30%, #2a3a7a, #0b1030 60%, #05061a)', edge: '#ffe08a', ink: '#ffe08a', stamp: '#ffe08a', emblem: 'crown', fx: 'stars' } },

  // ---- Undercover polaroids (standard banner only)
  { id: 'pol-kraft', slot: 'polaroid', name: 'Kraft paper', rarity: 'common', ring: {}, pol: { paper: 'linear-gradient(180deg, #d1b083, #b8925f)', ink: '#3b2610' } },
  { id: 'pol-mint', slot: 'polaroid', name: 'Mint', rarity: 'common', ring: {}, pol: { paper: 'linear-gradient(180deg, #d8f3e6, #b9e2cf)', ink: '#1f4d3a', pin: '#2f9e6e' } },
  { id: 'pol-sticky', slot: 'polaroid', name: 'Sticky note', rarity: 'common', ring: {}, pol: { paper: 'linear-gradient(180deg, #fff27a, #f3d93a)', ink: '#5a4300', pin: '#2f6fd0' } },
  { id: 'pol-coffee', slot: 'polaroid', name: 'Coffee stain', rarity: 'rare', ring: {}, pol: { paper: 'linear-gradient(180deg, #f3e8d0, #e2d2ae)', ink: '#4a2e14', extra: 'stain' } },
  { id: 'pol-evidence', slot: 'polaroid', name: 'Evidence tape', rarity: 'rare', ring: {}, pol: { paper: 'linear-gradient(180deg, #fbfaf6, #ece7dc)', ink: '#1c1816', extra: 'tape' } },
  { id: 'pol-noir', slot: 'polaroid', name: 'Film noir', rarity: 'epic', ring: {}, pol: { paper: 'linear-gradient(180deg, #232120, #111010)', ink: '#f3ece0', pin: '#e8e2d8', extra: 'film' } },
  { id: 'pol-gold', slot: 'polaroid', name: 'Gold leaf', rarity: 'epic', ring: {}, pol: { paper: 'linear-gradient(135deg, #f7dc8a, #c9952c 45%, #ffe9a8 60%, #b07a18)', ink: '#3d2600', pin: '#7a0d10', fx: 'sheen' } },
  // ---- Rainy Season (Undercover photos and a Profiler clue card, 1 to 22 Jan 2027)
  { id: 'pol-rainglass', slot: 'polaroid', name: 'Misted Glass', rarity: 'mythical', pool: 'limited', ring: {}, pol: { paper: 'radial-gradient(70% 50% at 30% 15%, rgba(255,255,255,0.55), transparent 70%), linear-gradient(180deg, #dfe9f1, #b9cad8)', ink: '#234058', pin: '#7fb4d8', extra: 'rainglass' } },
  { id: 'pol-umbrella', slot: 'polaroid', name: 'Yellow Umbrella', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #eef1f4, #d2d9e0)', ink: '#3a3f46', pin: '#ffcc2a', extra: 'umbrella' } },
  { id: 'pol-puddle', slot: 'polaroid', name: 'Neon Puddle', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #1c1a2e, #0e0d1a)', ink: '#ff7ad9', pin: '#3ef0ff', extra: 'puddle' } },
  { id: 'pol-warmcup', slot: 'polaroid', name: 'Warm Coffee', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #f6ecdc, #e6d2b4)', ink: '#5a3418', pin: '#b86a2a', extra: 'warmcup' } },
  { id: 'clue-rainoffice', slot: 'clue', name: 'Rainy Detective Office', rarity: 'mythical', pool: 'limited', ring: {}, clue: { paper: 'radial-gradient(70% 40% at 50% 0%, rgba(255,214,140,0.35), transparent 70%), linear-gradient(180deg, #f1e7d2, #dccbaa)', ink: '#2a1e12', accent: '#e0a84a', back: 'linear-gradient(160deg, #3a2a1c, #160f0a)', art: 'office', frame: 'office', cons: 'rain' } },
  { id: 'moth-vday', slot: 'moth', name: 'Rosebud Luna', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#ffb3c6', w2: '#d6164a', edge: '#6a0824', spot: '#ffe0e8', body: '#fff0f3', eye: '#2a0612', glow: '#ff7a9a', fx: 'valentine', shape: 'rosebud', moon: [255, 182, 200] } },
  { id: 'clue-vday', slot: 'clue', name: 'Cupid’s Post Office', rarity: 'mythical', pool: 'limited', ring: {}, clue: { paper: 'radial-gradient(70% 40% at 50% 0%, rgba(255,170,190,0.4), transparent 70%), repeating-linear-gradient(135deg, rgba(214,22,74,0.05) 0 8px, transparent 8px 16px), linear-gradient(180deg, #fff4f0, #fbdcd8)', ink: '#4a0a1c', accent: '#d6164a', back: 'linear-gradient(160deg, #8a1030, #3a0414)', art: 'post', frame: 'post', cons: 'post' } },
  { id: 'card-vday', slot: 'card', name: 'Rooftop Date', rarity: 'legendary', pool: 'limited', ring: {}, card: { back: 'linear-gradient(180deg, #1a0820, #5a1030)', edge: '#ff9ab4', ink: '#ffe6ee', stamp: '#d6164a', emblem: 'star4', fx: 'valentine' } },
  { id: 'pol-vday', slot: 'polaroid', name: 'Photo Booth', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'radial-gradient(circle at 18% 12%, rgba(255,255,255,0.7), transparent 35%), linear-gradient(180deg, #fff2f5, #ffd6e0)', ink: '#8a1034', pin: '#d6164a', extra: 'valentine' } },
  { id: 'cc-vday', slot: 'dossier', name: 'Secret Admirer', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(80% 60% at 50% 0%, rgba(255,160,190,0.28), transparent 70%), repeating-linear-gradient(45deg, rgba(255,255,255,0.04) 0 6px, transparent 6px 14px), linear-gradient(170deg, #7a1030, #3a0618)', ink: '#ffe8ee', accent: '#ff8aa8', edge: '#d6164a', fx: 'valentine', art: 'admirer' } },
  { id: 'sk-vday', slot: 'sketchbook', name: 'Rose Sketch', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 62%, rgba(214,22,74,0.2) 100%), radial-gradient(60% 40% at 50% 0%, rgba(255,190,205,0.35), transparent 70%), linear-gradient(180deg, #fffaf8, #f8e8e4)', ink: '#3a0a14', accent: '#d6164a', edge: '#8a4a5a', fx: 'valentine', art: 'rosesketch' } },
  { id: 'cf-vday', slot: 'casefile', name: 'Love Notes', rarity: 'legendary', pool: 'limited', ring: {}, doc: { bg: 'radial-gradient(70% 50% at 50% 0%, rgba(255,190,205,0.4), transparent 70%), linear-gradient(180deg, #fff6f4, #fde2e2)', ink: '#4a0a1c', accent: '#d6164a', line: 'rgba(214,22,74,0.16)', fx: 'valentine', art: 'lovenotes' } },
  { id: 'vday-choco', name: 'Chocolate Box', rarity: 'special', pool: 'event', ring: {}, art: 'vdaychoco', round: true },
  { id: 'vday-ribbon', name: 'Satin Bow', rarity: 'special', pool: 'event', ring: {}, art: 'vdayribbon', round: true },
  { id: 'vday-lock', name: 'Love Lock', rarity: 'eternal', pool: 'event', ring: {}, art: 'vdaylock', round: true },
  { id: 'vday-rosemoon', name: 'Rose Moon', rarity: 'eternal', pool: 'event', ring: {}, art: 'vdayrosemoon', round: true },
  { id: 'clue-sleeper', slot: 'clue', name: 'Sleeper Car', rarity: 'mythical', pool: 'limited', ring: {}, clue: { paper: 'radial-gradient(70% 40% at 50% 0%, rgba(255,214,140,0.3), transparent 70%), linear-gradient(180deg, #f6e8c8, #e6d2a2)', ink: '#2a1608', accent: '#a01428', back: 'linear-gradient(160deg, #5a2a1a, #1a0a06)', art: 'sleeper', frame: 'sleeper', cons: 'sleeper' } },
  { id: 'clue-diningcar', slot: 'clue', name: 'Dining Car', rarity: 'legendary', pool: 'limited', ring: {}, clue: { paper: 'repeating-linear-gradient(90deg, rgba(160,20,40,0.06) 0 10px, transparent 10px 20px), linear-gradient(180deg, #fbf6ea, #ece2c8)', ink: '#2a1608', accent: '#1f5a8a', back: 'linear-gradient(160deg, #6a1424, #2a060c)', art: 'diningcar' } },
  { id: 'clue-ticketbooth', slot: 'clue', name: 'Ticket Booth', rarity: 'legendary', pool: 'limited', ring: {}, clue: { paper: 'linear-gradient(180deg, #2a2a2a, #141414)', ink: '#ffe8a8', accent: '#ffcf4a', back: 'linear-gradient(160deg, #3a3a3a, #0e0e0e)', art: 'ticketbooth' } },
  { id: 'clue-stationclock', slot: 'clue', name: 'Platform Clock', rarity: 'epic', pool: 'limited', ring: {}, clue: { paper: 'linear-gradient(180deg, #eef0f2, #d6dade)', ink: '#1a1a1a', accent: '#d0142c', back: 'linear-gradient(160deg, #2a3a4a, #0e161e)', art: 'stationclock' } },
  { id: 'clue-luggagetag', slot: 'clue', name: 'Luggage Tag', rarity: 'epic', pool: 'limited', ring: {}, clue: { paper: 'linear-gradient(180deg, #e8d4ae, #d2b484)', ink: '#2a1608', accent: '#a01428', back: 'linear-gradient(160deg, #6a4a24, #2a1a0a)', art: 'luggagetag' } },
  { id: 'clue-signallamp', slot: 'clue', name: 'Signal Lamp', rarity: 'epic', pool: 'limited', ring: {}, clue: { paper: 'linear-gradient(180deg, #2a2f36, #15181d)', ink: '#e8eef2', accent: '#3aff7a', back: 'linear-gradient(160deg, #1a1e24, #08090c)', art: 'signallamp' } },
  { id: 'clue-archive', slot: 'clue', name: 'Candlelit Archive', rarity: 'mythical', pool: 'limited', ring: {}, clue: { paper: 'radial-gradient(70% 40% at 30% 0%, rgba(255,200,110,0.35), transparent 70%), linear-gradient(180deg, #f2e6c8, #dcc898)', ink: '#2a1608', accent: '#c9a24a', back: 'linear-gradient(160deg, #3a2414, #140a04)', art: 'archive', frame: 'archive', cons: 'archive' } },
  { id: 'clue-waxseal', slot: 'clue', name: 'Wax Seal', rarity: 'legendary', pool: 'limited', ring: {}, clue: { paper: 'linear-gradient(180deg, #f6ecd6, #e2d0a8)', ink: '#2a1608', accent: '#9a1a24', back: 'linear-gradient(160deg, #6a1a14, #2a0806)', art: 'waxseal' } },
  { id: 'clue-readinglamp', slot: 'clue', name: 'Reading Lamp', rarity: 'legendary', pool: 'limited', ring: {}, clue: { paper: 'radial-gradient(60% 50% at 60% 80%, rgba(255,217,138,0.4), transparent 70%), linear-gradient(180deg, #2a3a2e, #121e16)', ink: '#f6ecd6', accent: '#c9a24a', back: 'linear-gradient(160deg, #1f3a2a, #0a140e)', art: 'readinglamp' } },
  { id: 'clue-bookmark', slot: 'clue', name: 'Bookmark', rarity: 'epic', pool: 'limited', ring: {}, clue: { paper: 'linear-gradient(180deg, #e8e4f2, #d0cae2)', ink: '#1a1a2a', accent: '#8a1424', back: 'linear-gradient(160deg, #2a2a4a, #0e0e1e)', art: 'bookmark' } },
  { id: 'clue-inkwell', slot: 'clue', name: 'Inkwell', rarity: 'epic', pool: 'limited', ring: {}, clue: { paper: 'linear-gradient(180deg, #f4ecd8, #e0d2b2)', ink: '#1a1a2a', accent: '#2a3a8a', back: 'linear-gradient(160deg, #1a1a2a, #08080e)', art: 'inkwell' } },
  { id: 'clue-pressedflower', slot: 'clue', name: 'Pressed Flower', rarity: 'epic', pool: 'limited', ring: {}, clue: { paper: 'linear-gradient(180deg, #f6eef0, #e6d6dc)', ink: '#3a1a2a', accent: '#8a4aa8', back: 'linear-gradient(160deg, #4a1a3a, #1e0a18)', art: 'pressedflower' } },
  { id: 'moth-crane', slot: 'moth', name: 'Paper Crane', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#fffaf2', w2: '#ff6a6a', edge: '#8a2a2a', spot: '#ff9a8a', body: '#fffdf6', eye: '#2a1414', glow: '#ffd0c8', fx: 'crane', shape: 'crane', moon: [255, 214, 200] } },
  { id: 'moth-paperfox', slot: 'moth', name: 'Paper Fox', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#ffb86a', w2: '#e0682a', edge: '#6a2a0a', spot: '#fff2e0', body: '#fff6ea', eye: '#2a1408', glow: '#ffcf9a', fx: 'paperfox', shape: 'paperfox', moon: [255, 210, 170] } },
  { id: 'moth-paperboat', slot: 'moth', name: 'Folded Boat', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#f6f8ff', w2: '#8ab4e8', edge: '#2a4a7a', spot: '#ff8a8a', body: '#fffaf2', eye: '#1a2030', glow: '#cfe4ff', fx: 'paperboat', shape: 'paperboat' } },
  { id: 'moth-paperlantern', slot: 'moth', name: 'Folding Lantern', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffe08a', w2: '#ff8a4a', edge: '#8a3a10', spot: '#d0142c', body: '#fff6dc', eye: '#2a1408', glow: '#ffcf6a', fx: 'paperlantern', shape: 'paperlantern' } },
  { id: 'moth-ofrog', slot: 'moth', name: 'Folded Frog Friend', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#d8f0c8', w2: '#8ac86a', edge: '#2a5a1a', spot: '#ffffff', body: '#fffdf6', eye: '#1a1a1a', glow: '#cfeeb8', fx: 'fold', shape: 'fold', acc: 'ofrog' } },
  { id: 'moth-ofish', slot: 'moth', name: 'Folded Fish Friend', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#d0e8ff', w2: '#6aa8e8', edge: '#1a3a6a', spot: '#ffffff', body: '#fffdf6', eye: '#1a1a1a', glow: '#c8e2ff', fx: 'fold', shape: 'fold', acc: 'ofish' } },
  { id: 'moth-ostar', slot: 'moth', name: 'Folded Star Friend', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#fff2c4', w2: '#e8c24a', edge: '#7a5a10', spot: '#ffffff', body: '#fffdf6', eye: '#1a1a1a', glow: '#ffe9a0', fx: 'fold', shape: 'fold', acc: 'ostar' } },
  { id: 'moth-oheart', slot: 'moth', name: 'Folded Heart Friend', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#ffe0e8', w2: '#ff8aa8', edge: '#8a1a3a', spot: '#ffffff', body: '#fffdf6', eye: '#1a1a1a', glow: '#ffc8d6', fx: 'fold', shape: 'fold', acc: 'oheart' } },
  { id: 'moth-pendulum', slot: 'moth', name: 'Pendulum', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#ffe9a8', w2: '#c8902a', edge: '#5a3a08', spot: '#fff2c4', body: '#fffaf0', eye: '#2a1a04', glow: '#ffe08a', fx: 'pendulum', shape: 'pendulum', moon: [255, 226, 160] } },
  { id: 'moth-musicbox', slot: 'moth', name: 'Music Box', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#ffd6e6', w2: '#b86a9a', edge: '#5a2a4a', spot: '#ffe08a', body: '#fff6fa', eye: '#2a1424', glow: '#ffc8e0', fx: 'musicbox', shape: 'musicbox', moon: [255, 210, 230] } },
  { id: 'moth-pocketwatch', slot: 'moth', name: 'Pocket Watch', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#fff2c4', w2: '#d8a84a', edge: '#7a5210', spot: '#d0142c', body: '#fffaf0', eye: '#2a1a04', glow: '#ffe08a', fx: 'pocketwatch', shape: 'pocketwatch' } },
  { id: 'moth-windkey', slot: 'moth', name: 'Wind-up Key', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#8ad0e8', w2: '#3a8aa8', edge: '#1a3a4a', spot: '#ffd24a', body: '#eef6f8', eye: '#0e1a20', glow: '#bfe8f6', fx: 'windkey', shape: 'windkey' } },
  { id: 'moth-cog', slot: 'moth', name: 'Cog Moth', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#e8c27a', w2: '#a8782a', edge: '#4a3008', spot: '#ffffff', body: '#fffaf2', eye: '#1a1a1a', glow: '#ffe2a0', fx: 'gearmoth', shape: 'gearmoth', acc: 'cog' } },
  { id: 'moth-spring', slot: 'moth', name: 'Spring Moth', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#d8dce4', w2: '#8a92a0', edge: '#3a3e46', spot: '#ffffff', body: '#fffaf2', eye: '#1a1a1a', glow: '#e8ecf2', fx: 'gearmoth', shape: 'gearmoth', acc: 'spring' } },
  { id: 'moth-bolt', slot: 'moth', name: 'Bolt Moth', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#c8d8c0', w2: '#7a9a6a', edge: '#2a3a22', spot: '#ffffff', body: '#fffaf2', eye: '#1a1a1a', glow: '#dcecd2', fx: 'gearmoth', shape: 'gearmoth', acc: 'bolt' } },
  { id: 'moth-dial', slot: 'moth', name: 'Dial Moth', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#f2d0b8', w2: '#c8784a', edge: '#5a2a10', spot: '#ffffff', body: '#fffaf2', eye: '#1a1a1a', glow: '#ffdcc4', fx: 'gearmoth', shape: 'gearmoth', acc: 'dial' } },
  { id: 'pol-kitty', slot: 'polaroid', name: 'Kitty Cam', rarity: 'mythical', pool: 'limited', ring: {}, pol: { paper: 'radial-gradient(circle at 80% 12%, rgba(255,255,255,0.8), transparent 35%), linear-gradient(180deg, #fff0f6, #ffd6e6)', ink: '#8a2a5a', pin: '#ff8ab8', extra: 'kitty', fx: 'sheen' } },
  { id: 'pol-bakery', slot: 'polaroid', name: 'Sweet Bakery', rarity: 'mythical', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #fffaf0, #fff0dc)', ink: '#8a3a2a', pin: '#ff3a5a', extra: 'bakery' } },
  { id: 'pol-stickers', slot: 'polaroid', name: 'Sticker bomb', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #fbfaff, #eef0ff)', ink: '#3a2a6a', pin: '#ffd24a', extra: 'stickers' } },
  { id: 'pol-rainbow', slot: 'polaroid', name: 'Rainbow', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #f4fbff, #e4f2ff)', ink: '#2a4a7a', pin: '#ff6a7a', extra: 'rainbow' } },
  { id: 'pol-bubbles', slot: 'polaroid', name: 'Soap bubbles', rarity: 'legendary', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(160deg, #f0fbff, #f6eaff)', ink: '#3a3a7a', pin: '#8ad8ff', extra: 'bubbles', fx: 'sheen' } },
  { id: 'pol-bubblegum', slot: 'polaroid', name: 'Bubblegum', rarity: 'epic', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #ffe6f2, #ffc4de)', ink: '#8a1a52', pin: '#ff6aa8', extra: 'washi' } },
  { id: 'pol-lemonade', slot: 'polaroid', name: 'Lemonade', rarity: 'epic', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #fffbe0, #fff0a8)', ink: '#6a5208', pin: '#ffc93a', extra: 'washi' } },
  { id: 'pol-matcha', slot: 'polaroid', name: 'Matcha latte', rarity: 'epic', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #eef8e4, #d4ecc0)', ink: '#2a4a1a', pin: '#7ac45a', extra: 'washi' } },
  { id: 'pol-lavmilk', slot: 'polaroid', name: 'Lavender milk', rarity: 'epic', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #f6f0ff, #e2d6ff)', ink: '#4a2a7a', pin: '#b79cf0', extra: 'washi' } },
  { id: 'pol-peachsoda', slot: 'polaroid', name: 'Peach soda', rarity: 'epic', pool: 'limited', ring: {}, pol: { paper: 'linear-gradient(180deg, #fff0e6, #ffd4bc)', ink: '#7a3a1a', pin: '#ff9a6a', extra: 'washi' } },
  { id: 'pol-nova', slot: 'polaroid', name: 'Crimson nova', rarity: 'mythical', pool: 'standard', ring: {}, pol: { paper: 'radial-gradient(circle at 80% 10%, rgba(255,140,160,0.55), transparent 30%), radial-gradient(1px 1px at 20% 30%, #fff 99%, transparent), radial-gradient(1px 1px at 70% 60%, #fff 99%, transparent), radial-gradient(1.5px 1.5px at 40% 85%, #ffd0d8 99%, transparent), linear-gradient(160deg, #3a0710, #0b0204 70%)', ink: '#ffb3c0', pin: '#f05a6e', extra: 'nova' } },
  { id: 'pol-blackhole', slot: 'polaroid', name: 'Black Hole', rarity: 'mythical', pool: 'standard', ring: {}, pol: { paper: 'radial-gradient(1px 1px at 15% 20%, #fff 99%, transparent), radial-gradient(1px 1px at 80% 30%, #fff 99%, transparent), radial-gradient(1.5px 1.5px at 60% 85%, #ffd2a8 99%, transparent), radial-gradient(1px 1px at 30% 70%, #fff 99%, transparent), radial-gradient(60% 50% at 20% 90%, rgba(255,140,60,0.25), transparent 70%), linear-gradient(160deg, #0b0818, #030208)', ink: '#ffc27a', pin: '#ff8a3c', extra: 'blackhole' } },
  { id: 'pol-angel', slot: 'polaroid', name: 'Angels of Heaven', rarity: 'mythical', pool: 'standard', ring: {}, pol: { paper: 'radial-gradient(70% 40% at 50% 0%, rgba(255,255,255,0.95), transparent 70%), linear-gradient(180deg, #fffdf4, #f4e5b4)', ink: '#8a6a10', pin: '#ffd24a', extra: 'angel' } },
  { id: 'pol-uv', slot: 'polaroid', name: 'Blacklight', rarity: 'legendary', ring: {}, pol: { paper: 'linear-gradient(180deg, #1d0d36, #10061f)', ink: '#d9ff3c', pin: '#b44dff', extra: 'uv', fx: 'pulse' } },

  // ---- Cold Case: the case folder (Shards of Dusk)
  { id: 'cc-grey', slot: 'dossier', name: 'Grey archive', rarity: 'common', ring: {}, doc: { bg: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.05) 0 1px, transparent 1px 6px), linear-gradient(180deg, #c3c7cb, #9ea4aa)', ink: '#1d2228', accent: '#b3161b', edge: '#8a9098' } },
  { id: 'cc-interpol', slot: 'dossier', name: 'Interpol blue', rarity: 'common', ring: {}, doc: { bg: 'linear-gradient(180deg, #8eb0d8, #5f86b8)', ink: '#0d1a2b', accent: '#9e1010', edge: '#4d74a8' } },
  { id: 'cc-red', slot: 'dossier', name: 'Red folder', rarity: 'rare', ring: {}, doc: { bg: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 9px), linear-gradient(180deg, #c03a32, #8c1f1a)', ink: '#fff1e0', accent: '#ffe08a', edge: '#a02a24' } },
  { id: 'cc-evidence', slot: 'dossier', name: 'Evidence bag', rarity: 'rare', ring: {}, doc: { bg: 'linear-gradient(115deg, rgba(255,255,255,0.55), transparent 30%, rgba(255,255,255,0.25) 55%, transparent 70%), linear-gradient(180deg, #e9eef0, #cfd8dc)', ink: '#14181b', accent: '#d0342c', edge: '#d0342c' } },
  { id: 'cc-vault', slot: 'dossier', name: 'Steel vault', rarity: 'epic', ring: {}, doc: { bg: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 3px), linear-gradient(180deg, #b9c0c8, #7d858f 55%, #a7aeb6)', ink: '#14171b', accent: '#e8a13a', edge: '#5d646d', fx: 'sheen' } },
  { id: 'cc-blackops', slot: 'dossier', name: 'Black ops', rarity: 'epic', ring: {}, doc: { bg: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.035) 0 8px, transparent 8px 16px), linear-gradient(180deg, #1c1f23, #0d0f11)', ink: '#e8e2d8', accent: '#ff3b3b', edge: '#2a2e33', fx: 'pulse' } },
  { id: 'cc-royal', slot: 'dossier', name: 'Royal archive', rarity: 'legendary', ring: {}, doc: { bg: 'linear-gradient(45deg, transparent 46%, rgba(242,201,107,0.3) 46% 54%, transparent 54%) 0 0/18px 18px, linear-gradient(160deg, #4a1c86, #200a42)', ink: '#f6e3b0', accent: '#f2c96b', edge: '#f2c96b', fx: 'sheen' } },
  { id: 'cc-area51', slot: 'dossier', name: 'Area 51', rarity: 'mythical', ring: {}, doc: { bg: 'linear-gradient(rgba(60,255,138,0.10) 1px, transparent 1px) 0 0/18px 18px, linear-gradient(90deg, rgba(60,255,138,0.10) 1px, transparent 1px) 0 0/18px 18px, radial-gradient(70% 60% at 50% 40%, #12301f, #06130b)', ink: '#c8ffd9', accent: '#3cff8a', edge: '#1f6a42', fx: 'radar' } },
  { id: 'cc-ledger', slot: 'dossier', name: 'Black Ledger', rarity: 'mythical', ring: {}, doc: { bg: 'radial-gradient(80% 60% at 50% 0%, rgba(242,201,107,0.18), transparent 70%), linear-gradient(180deg, #14100a, #070503)', ink: '#f6dc96', accent: '#f2c96b', edge: '#8a6a24', fx: 'cipher' } },

  // ---- Sketch Artist: the drawing paper (Shards of Ink). Kept light so every pen colour still reads.
  { id: 'sk-graph', slot: 'sketchbook', name: 'Graph paper', rarity: 'common', ring: {}, doc: { bg: 'linear-gradient(rgba(60,120,200,0.18) 1px, transparent 1px) 0 0/22px 22px, linear-gradient(90deg, rgba(60,120,200,0.18) 1px, transparent 1px) 0 0/22px 22px, #fbfdff', ink: '#1f3f6a', accent: '#3c78c8', edge: '#5a6b80' } },
  { id: 'sk-kraft', slot: 'sketchbook', name: 'Kraft', rarity: 'common', ring: {}, doc: { bg: 'radial-gradient(2px 2px at 20% 30%, rgba(90,60,20,0.25) 99%, transparent), radial-gradient(2px 2px at 70% 70%, rgba(90,60,20,0.25) 99%, transparent), linear-gradient(180deg, #e2c497, #d0ad78)', ink: '#3b2610', accent: '#8a5a20', edge: '#6b4a24' } },
  { id: 'sk-dots', slot: 'sketchbook', name: 'Dot journal', rarity: 'rare', ring: {}, doc: { bg: 'radial-gradient(circle, rgba(40,40,40,0.28) 1.3px, transparent 1.6px) 0 0/20px 20px, #fffdf6', ink: '#2a2a2a', accent: '#e0567a', edge: '#2f2f35' } },
  { id: 'sk-mint', slot: 'sketchbook', name: 'Mint sorbet', rarity: 'rare', ring: {}, doc: { bg: 'linear-gradient(180deg, #e9fbf2, #c9f0dd)', ink: '#1f4d3a', accent: '#2f9e6e', edge: '#2f9e6e' } },
  { id: 'sk-watercolor', slot: 'sketchbook', name: 'Watercolour', rarity: 'epic', ring: {}, doc: { bg: 'radial-gradient(40% 30% at 15% 20%, rgba(255,150,180,0.35), transparent 70%), radial-gradient(35% 30% at 85% 30%, rgba(120,190,255,0.35), transparent 70%), radial-gradient(40% 35% at 60% 90%, rgba(255,220,120,0.35), transparent 70%), #fffaf2', ink: '#3a2a4a', accent: '#d0567a', edge: '#8a6aa8' } },
  { id: 'sk-sakura', slot: 'sketchbook', name: 'Cherry petals', rarity: 'epic', ring: {}, doc: { bg: 'radial-gradient(circle at 85% 10%, rgba(255,255,255,0.8), transparent 35%), linear-gradient(180deg, #fff0f5, #ffd9e6)', ink: '#8a1a42', accent: '#e86a96', edge: '#e86a96', fx: 'snow' } },
  { id: 'sk-parchment', slot: 'sketchbook', name: 'Explorer\u2019s map', rarity: 'legendary', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 60%, rgba(120,60,10,0.45) 100%), radial-gradient(30% 20% at 80% 85%, rgba(120,70,20,0.18), transparent 70%), linear-gradient(180deg, #f6e7c4, #e8cf98)', ink: '#4a2a0a', accent: '#b3161b', edge: '#7a4a14', fx: 'sheen' } },
  { id: 'sk-starry', slot: 'sketchbook', name: 'Starry Canvas', rarity: 'mythical', ring: {}, doc: { bg: 'radial-gradient(120% 80% at 50% 0%, rgba(80,120,220,0.18), transparent 60%), linear-gradient(180deg, #f6f3ff, #e8ecff)', ink: '#1a2a6a', accent: '#f2c94a', edge: '#23357a', fx: 'swirl' } },
  { id: 'sk-atelier', slot: 'sketchbook', name: 'Golden Atelier', rarity: 'mythical', ring: {}, doc: { bg: 'radial-gradient(120% 90% at 50% 50%, transparent 70%, rgba(201,149,44,0.35) 100%), linear-gradient(180deg, #fffaf0, #f6ecd2)', ink: '#3d2600', accent: '#d9a21b', edge: '#b07a18', fx: 'gold' } },

  // ---- Case of the Day: the detective's notebook (Shards of Lamp)
  { id: 'cf-legal', slot: 'casefile', name: 'Legal pad', rarity: 'common', ring: {}, doc: { bg: 'linear-gradient(180deg, #fff59a, #f6e36a)', ink: '#2a2410', accent: '#d0342c', line: 'rgba(60,110,170,0.35)' } },
  { id: 'cf-grid', slot: 'casefile', name: 'Engineer\u2019s grid', rarity: 'common', ring: {}, doc: { bg: 'linear-gradient(rgba(40,140,90,0.16) 1px, transparent 1px) 0 0/14px 14px, linear-gradient(90deg, rgba(40,140,90,0.16) 1px, transparent 1px) 0 0/14px 14px, #eef8ee', ink: '#173a26', accent: '#2d8a45', line: 'rgba(40,140,90,0.35)' } },
  { id: 'cf-kraft', slot: 'casefile', name: 'Kraft notebook', rarity: 'rare', ring: {}, doc: { bg: 'linear-gradient(180deg, #d9b98a, #c49a64)', ink: '#2b1a08', accent: '#8e1b12', line: 'rgba(60,30,0,0.25)' } },
  { id: 'cf-onion', slot: 'casefile', name: 'Onion skin', rarity: 'rare', ring: {}, doc: { bg: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.035) 0 1px, transparent 1px 3px), linear-gradient(180deg, #f4f1e8, #e6e0d0)', ink: '#24211c', accent: '#2a4a8a', line: 'rgba(0,0,0,0.12)' } },
  { id: 'cf-noir', slot: 'casefile', name: 'Noir pad', rarity: 'epic', ring: {}, doc: { bg: 'linear-gradient(180deg, #232126, #141317)', ink: '#ece6da', accent: '#e8c66a', line: 'rgba(255,255,255,0.12)', fx: 'pulse' } },
  { id: 'cf-lab', slot: 'casefile', name: 'Forensic lab', rarity: 'epic', ring: {}, doc: { bg: 'linear-gradient(rgba(30,120,200,0.10) 1px, transparent 1px) 0 0/10px 10px, linear-gradient(180deg, #eaf5fb, #d3e8f3)', ink: '#0d2a40', accent: '#1f8ad0', line: 'rgba(30,120,200,0.3)', fx: 'sheen' } },
  { id: 'cf-yard', slot: 'casefile', name: 'Scotland Yard', rarity: 'legendary', ring: {}, doc: { bg: 'radial-gradient(90% 70% at 50% 30%, rgba(255,255,255,0.08), transparent 70%), repeating-linear-gradient(45deg, rgba(0,0,0,0.08) 0 2px, transparent 2px 6px), linear-gradient(160deg, #6a1414, #3a0808)', ink: '#f6e3b0', accent: '#f2c96b', line: 'rgba(242,201,107,0.22)', fx: 'sheen' } },
  // Profiler clue cards (Case Board banner): every one has its own emblem and motion
  { id: 'clue-manila', slot: 'clue', name: 'Manila', rarity: 'common', ring: {}, clue: { paper: 'linear-gradient(180deg, #f3e2b8, #e2cb94)', ink: '#3a2a10', accent: '#8a5a10', back: 'linear-gradient(160deg, #d9b26a, #a97a32)', art: 'clip' } },
  { id: 'clue-graph', slot: 'clue', name: 'Graph paper', rarity: 'common', ring: {}, clue: { paper: 'linear-gradient(rgba(90,140,200,0.18) 1px, transparent 1px) 0 0/14px 14px, linear-gradient(90deg, rgba(90,140,200,0.18) 1px, transparent 1px) 0 0/14px 14px, #fbfaf4', ink: '#1f2a3a', accent: '#2a6ab0', back: 'linear-gradient(160deg, #3a6ab0, #1f3a6a)', art: 'pencil' } },
  { id: 'clue-index', slot: 'clue', name: 'Index card', rarity: 'common', ring: {}, clue: { paper: 'repeating-linear-gradient(180deg, transparent 0 21px, rgba(90,140,200,0.35) 21px 22px), linear-gradient(180deg, #fffdf6, #f4efe2)', ink: '#222', accent: '#c0392b', back: 'linear-gradient(160deg, #e8e2d2, #c8bfa8)', art: 'holes' } },
  { id: 'clue-carbon', slot: 'clue', name: 'Carbon copy', rarity: 'common', ring: {}, clue: { paper: 'linear-gradient(180deg, #f2f4fa, #dde3f0)', ink: '#1f2f6a', accent: '#2a4ab0', back: 'linear-gradient(160deg, #2a3f8a, #13204a)', art: 'carbon' } },
  { id: 'clue-news', slot: 'clue', name: 'Newsprint', rarity: 'common', ring: {}, clue: { paper: 'repeating-linear-gradient(90deg, transparent 0 46px, rgba(0,0,0,0.06) 46px 47px), linear-gradient(180deg, #efe9dc, #ddd4c2)', ink: '#1a1a1a', accent: '#444', back: 'linear-gradient(160deg, #6a6a6a, #2a2a2a)', art: 'news' } },
  { id: 'clue-kraft', slot: 'clue', name: 'Kraft', rarity: 'common', ring: {}, clue: { paper: 'linear-gradient(180deg, #d2a670, #b98a52)', ink: '#2a1a08', accent: '#5a3410', back: 'linear-gradient(160deg, #a87a42, #6a4a22)', art: 'twine' } },
  { id: 'clue-typed', slot: 'clue', name: 'Typewriter', rarity: 'common', ring: {}, clue: { paper: 'linear-gradient(180deg, #fbf7ec, #ece4cf)', ink: '#1a1a1a', accent: '#b3161b', back: 'linear-gradient(160deg, #3a3a3a, #141414)', art: 'ribbon' } },
  { id: 'clue-coffee', slot: 'clue', name: 'Coffee break', rarity: 'rare', ring: {}, clue: { paper: 'linear-gradient(180deg, #f4e6cc, #e4cfa8)', ink: '#3a2410', accent: '#8a5a2a', back: 'linear-gradient(160deg, #8a5a2a, #4a2e12)', art: 'coffee' } },
  { id: 'clue-tape', slot: 'clue', name: 'Taped evidence', rarity: 'rare', ring: {}, clue: { paper: 'linear-gradient(180deg, #fbf8f0, #eae3d2)', ink: '#2a2a2a', accent: '#d08a1a', back: 'linear-gradient(160deg, #f2c14e, #b07a10)', art: 'tape' } },
  { id: 'clue-print', slot: 'clue', name: 'Fingerprint', rarity: 'rare', ring: {}, clue: { paper: 'linear-gradient(180deg, #eef4f8, #d6e2ea)', ink: '#14304a', accent: '#1f6aa0', back: 'linear-gradient(160deg, #1f4a6a, #0a1a2a)', art: 'print' } },
  { id: 'clue-string', slot: 'clue', name: 'Red string', rarity: 'rare', ring: {}, clue: { paper: 'radial-gradient(1.5px 1.5px at 30% 40%, rgba(90,50,20,0.3) 99%, transparent), linear-gradient(180deg, #d9b98a, #c29a66)', ink: '#2a1608', accent: '#c0392b', back: 'linear-gradient(160deg, #8a5a2a, #4a2a10)', art: 'string' } },
  { id: 'clue-height', slot: 'clue', name: 'Lineup', rarity: 'rare', ring: {}, clue: { paper: 'repeating-linear-gradient(180deg, transparent 0 27px, rgba(0,0,0,0.12) 27px 28px), linear-gradient(180deg, #e8e8e8, #cfcfcf)', ink: '#111', accent: '#333', back: 'linear-gradient(160deg, #555, #222)', art: 'height' } },
  { id: 'clue-secret', slot: 'clue', name: 'Top secret', rarity: 'rare', ring: {}, clue: { paper: 'linear-gradient(180deg, #f6efe0, #e8dcc2)', ink: '#2a1a10', accent: '#c0392b', back: 'linear-gradient(160deg, #6a1a14, #2a0806)', art: 'secret' } },
  { id: 'clue-ticket', slot: 'clue', name: 'Night train', rarity: 'rare', ring: {}, clue: { paper: 'linear-gradient(180deg, #f7e6c0, #e8cf98)', ink: '#3a2410', accent: '#a8783a', back: 'linear-gradient(160deg, #2a3a5a, #121a2a)', art: 'ticket' } },
  { id: 'clue-noir', slot: 'clue', name: 'Noir rain', rarity: 'epic', ring: {}, clue: { paper: 'linear-gradient(180deg, #2a2d36, #15171d)', ink: '#e8e2d4', accent: '#e8b45a', back: 'linear-gradient(160deg, #1a1d24, #08090c)', art: 'rain' } },
  { id: 'clue-uv', slot: 'clue', name: 'Blacklight', rarity: 'epic', ring: {}, clue: { paper: 'radial-gradient(80% 60% at 50% 40%, rgba(150,80,255,0.25), transparent 70%), linear-gradient(180deg, #1a1030, #0c0618)', ink: '#e6d8ff', accent: '#b78aff', back: 'linear-gradient(160deg, #2a1650, #0a0418)', art: 'uv' } },
  { id: 'clue-cipher', slot: 'clue', name: 'Cipher wheel', rarity: 'epic', ring: {}, clue: { paper: 'linear-gradient(180deg, #efe6cf, #ddcfa8)', ink: '#2a1a08', accent: '#8a2a1a', back: 'linear-gradient(160deg, #5a3a1a, #2a1808)', art: 'cipher' } },
  { id: 'clue-morse', slot: 'clue', name: 'Telegraph', rarity: 'epic', ring: {}, clue: { paper: 'linear-gradient(180deg, #f2ead8, #e0d2b2)', ink: '#2a1a08', accent: '#c07a1a', back: 'linear-gradient(160deg, #6a4a22, #2a1c0c)', art: 'morse' } },
  { id: 'clue-moonlit', slot: 'clue', name: 'Moonlit dossier', rarity: 'legendary', ring: {}, clue: { paper: 'radial-gradient(60% 40% at 80% 10%, rgba(207,227,255,0.35), transparent 70%), linear-gradient(180deg, #1c2550, #0b0f26)', ink: '#e8eeff', accent: '#cfe3ff', back: 'linear-gradient(160deg, #24306a, #0a0e24)', art: 'moon' } },
  { id: 'clue-lens', slot: 'clue', name: 'Detective’s lens', rarity: 'legendary', ring: {}, clue: { paper: 'linear-gradient(180deg, #f6ead0, #e6d2a6)', ink: '#2a1a08', accent: '#b07a10', back: 'linear-gradient(160deg, #a8783a, #4a2e10)', art: 'lens' } },
  { id: 'clue-safe', slot: 'clue', name: 'Vault', rarity: 'legendary', ring: {}, clue: { paper: 'linear-gradient(180deg, #4a505a, #2a2e35)', ink: '#eef2f6', accent: '#e8b45a', back: 'linear-gradient(160deg, #3a3f48, #16181c)', art: 'safe' } },
  { id: 'clue-lantern', slot: 'clue', name: 'Lantern alley', rarity: 'legendary', ring: {}, clue: { paper: 'radial-gradient(60% 50% at 50% 30%, rgba(255,207,106,0.35), transparent 70%), linear-gradient(180deg, #3a2a1a, #1a120a)', ink: '#fff1cc', accent: '#ffcf6a', back: 'linear-gradient(160deg, #2a1e14, #0e0a06)', art: 'lantern' } },
  { id: 'clue-board', slot: 'clue', name: 'Star case board', rarity: 'mythical', pool: 'standard', ring: {}, clue: { paper: 'radial-gradient(1px 1px at 20% 30%, #fff 99%, transparent), radial-gradient(1px 1px at 70% 60%, #fff 99%, transparent), radial-gradient(1px 1px at 40% 80%, #fff 99%, transparent), linear-gradient(180deg, #1a1440, #07061a)', ink: '#f2ecff', accent: '#ff6a6a', back: 'linear-gradient(160deg, #241a5a, #07061a)', art: 'board', frame: 'board' } },
  { id: 'clue-phantom', slot: 'clue', name: 'Phantom calling card', rarity: 'mythical', pool: 'standard', ring: {}, clue: { paper: 'radial-gradient(70% 50% at 50% 30%, rgba(212,175,55,0.22), transparent 70%), linear-gradient(180deg, #1a1220, #0a070e)', ink: '#f6efe0', accent: '#d4af37', back: 'linear-gradient(160deg, #2a1a2e, #0a070e)', art: 'phantom', frame: 'phantom' } },
  { id: 'cf-web', slot: 'casefile', name: 'Moriarty\u2019s Web', rarity: 'mythical', ring: {}, doc: { bg: 'radial-gradient(2px 2px at 20% 30%, rgba(90,50,10,0.35) 99%, transparent), radial-gradient(2px 2px at 60% 70%, rgba(90,50,10,0.35) 99%, transparent), radial-gradient(2px 2px at 85% 20%, rgba(90,50,10,0.35) 99%, transparent), linear-gradient(180deg, #d6b07a, #b98d55)', ink: '#2a1606', accent: '#d0142c', line: 'rgba(60,30,0,0.2)', fx: 'web' } },
  // ---- Luna the moth (Deep Cover, Shards of Luna)
  { id: 'moth-ash', slot: 'moth', name: 'Ash moth', rarity: 'common', ring: {}, moth: { w1: '#c9c6c1', w2: '#7d7a76', edge: '#4a4845', spot: '#3a3835', body: '#d8d4ce', eye: '#141414', glow: '#d8d4ce' } },
  { id: 'moth-bark', slot: 'moth', name: 'Bark moth', rarity: 'common', ring: {}, moth: { w1: '#c9a27a', w2: '#6e4a2a', edge: '#3e2814', spot: '#2a1a0c', body: '#d8b48a', eye: '#1a0f06', glow: '#e8c69a' } },
  { id: 'moth-lunagreen', slot: 'moth', name: 'Luna green', rarity: 'rare', ring: {}, moth: { w1: '#e6ffe0', w2: '#7fd6a0', edge: '#4a9a6a', spot: '#c9a24a', body: '#f6fff2', eye: '#10301c', glow: '#b8ffd0' } },
  { id: 'moth-rosy', slot: 'moth', name: 'Rosy maple', rarity: 'rare', ring: {}, moth: { w1: '#fff2a8', w2: '#ff8ab8', edge: '#c9507a', spot: '#ff5a96', body: '#fff6c4', eye: '#3a0a1c', glow: '#ffc6dc' } },
  { id: 'moth-atlas', slot: 'moth', name: 'Atlas', rarity: 'epic', ring: {}, moth: { w1: '#ffcf8a', w2: '#a8401a', edge: '#5a1e08', spot: '#2a0c04', body: '#e89a5a', eye: '#1a0602', glow: '#ffb06a', fx: 'atlas' } },
  { id: 'moth-crystal', slot: 'moth', name: 'Crystal', rarity: 'epic', ring: {}, moth: { w1: '#f2fbff', w2: '#8fd6ff', edge: '#5aa8d8', spot: '#ffffff', body: '#e6f6ff', eye: '#0a2a44', glow: '#bfe9ff', fx: 'frost' } },
  { id: 'moth-gold', slot: 'moth', name: 'Gilded', rarity: 'legendary', ring: {}, moth: { w1: '#fff3c4', w2: '#d9a21b', edge: '#7a5210', spot: '#7a1410', body: '#ffe48a', eye: '#2a1a05', glow: '#ffd96a', fx: 'dust' } },
  { id: 'moth-deathshead', slot: 'moth', name: 'Death\u2019s-head', rarity: 'mythical', ring: {}, moth: { w1: '#4a3a30', w2: '#0d0908', edge: '#c9a46a', spot: '#ff2a3a', body: '#2a201a', eye: '#ff2a3a', glow: '#ff4a5a', fx: 'skull', moon: [200, 238, 172] } },
  { id: 'moth-phoenix', slot: 'moth', name: 'Phoenix', rarity: 'mythical', ring: {}, moth: { w1: '#fff0a0', w2: '#ff3a1a', edge: '#ffb03a', spot: '#ffffff', body: '#ffd27a', eye: '#4a0a02', glow: '#ff8a3a', fx: 'fire', moon: [255, 198, 100] } },
  // limited: Owl's Vigil
  { id: 'moth-bunny', slot: 'moth', name: 'Moon Bunny', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#fff4fb', w2: '#ffc4e1', edge: '#c98aa8', spot: '#ff9ec7', body: '#ffffff', eye: '#3a2230', glow: '#ffd6ea', fx: 'bunny', shape: 'bunny', moon: [255, 214, 234] } },
  { id: 'moth-kitty', slot: 'moth', name: 'Cloud Kitten', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#e8f6ff', w2: '#b8c8ff', edge: '#8a8fc8', spot: '#ffadc8', body: '#fbfbff', eye: '#2a2440', glow: '#cfe0ff', fx: 'kitty', shape: 'kitty', moon: [206, 224, 255] } },
  { id: 'moth-strawberry', slot: 'moth', name: 'Strawberry milk', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffe4ee', w2: '#ff6f98', edge: '#c8486e', spot: '#ff8fb1', body: '#fff3f7', eye: '#3a0a1c', glow: '#ffb8cf', fx: 'berry' } },
  { id: 'moth-cottoncandy', slot: 'moth', name: 'Cotton candy', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffd6ec', w2: '#a8d8ff', edge: '#9a8ac8', spot: '#ffb0d6', body: '#fff6fb', eye: '#2a2244', glow: '#e0d4ff', fx: 'candy' } },
  { id: 'moth-honeybee', slot: 'moth', name: 'Honeybee', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#fff7c8', w2: '#ffc93a', edge: '#a87a10', spot: '#ffa8a0', body: '#ffd84a', eye: '#2a1c08', glow: '#ffe68a', fx: 'bee' } },
  { id: 'moth-peach', slot: 'moth', name: 'Peach fuzz', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#fff0e0', w2: '#ffb08a', edge: '#c87a5a', spot: '#ff8a7a', body: '#fff4ea', eye: '#3a1a10', glow: '#ffcfb0', fx: 'dust' } },
  { id: 'moth-lavender', slot: 'moth', name: 'Lavender dream', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#f4ecff', w2: '#b79cf0', edge: '#7a64b0', spot: '#d9b8ff', body: '#faf6ff', eye: '#22183a', glow: '#d8c8ff', fx: 'dust' } },
  { id: 'moth-mintchoco', slot: 'moth', name: 'Mint choco', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#e4fff4', w2: '#7fdcb8', edge: '#5a3a24', spot: '#6a4228', body: '#f0fff8', eye: '#2a1a10', glow: '#b8f0da', fx: 'dust' } },
  { id: 'moth-lemon', slot: 'moth', name: 'Lemon drop', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#fffbe0', w2: '#ffe45a', edge: '#b89a20', spot: '#ffb03a', body: '#fffdf0', eye: '#2a2208', glow: '#fff0a0', fx: 'dust' } },
  { id: 'moth-blueberry', slot: 'moth', name: 'Blueberry', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#e6eeff', w2: '#6a8ae8', edge: '#3a4a9a', spot: '#a8b8ff', body: '#f2f6ff', eye: '#141a3a', glow: '#b8c8ff', fx: 'dust' } },
  { id: 'moth-owl', slot: 'moth', name: 'Night owl', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#e9eef9', w2: '#262d4a', edge: '#aebcdc', spot: '#ffb23a', body: '#48537a', eye: '#07070d', glow: '#9fc2ff', fx: 'owl', shape: 'owl', moon: [176, 206, 255] } },
  { id: 'moth-bat', slot: 'moth', name: 'Moonlit Bat', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#6a5a9a', w2: '#2a2244', edge: '#1a1430', spot: '#ffd98a', body: '#4a3f6e', eye: '#0a0812', glow: '#c8b8ff', fx: 'bat', shape: 'bat', moon: [214, 200, 255] } },
  { id: 'moth-wisp', slot: 'moth', name: 'Will-o’-wisp', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#d8fbff', w2: '#2a6a8a', edge: '#1a3a52', spot: '#8af0ff', body: '#e8fcff', eye: '#0a1a24', glow: '#8af0ff', fx: 'wisp' } },
  { id: 'moth-glowcap', slot: 'moth', name: 'Glowcap', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#e8ffd0', w2: '#3a6a3a', edge: '#1a3a1a', spot: '#b8ff7a', body: '#f4ffe8', eye: '#0a1a0a', glow: '#b8ff7a', fx: 'shroom' } },
  { id: 'moth-pine', slot: 'moth', name: 'Pine shadow', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#cfe6d4', w2: '#2a4a3a', edge: '#14261c', spot: '#6a9a7a', body: '#dcefe0', eye: '#0a140e', glow: '#a8d8b8', fx: 'dust' } },
  { id: 'moth-dewdrop', slot: 'moth', name: 'Dewdrop', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#f0fbff', w2: '#8ab8d8', edge: '#3a5a7a', spot: '#d8f4ff', body: '#f6fdff', eye: '#0e1a26', glow: '#c8ecff', fx: 'frost' } },
  { id: 'moth-mossy', slot: 'moth', name: 'Mossy', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#e4f0c8', w2: '#6a8a3a', edge: '#3a4a1a', spot: '#a8c84a', body: '#eef4dc', eye: '#141a08', glow: '#c8e08a', fx: 'dust' } },
  { id: 'moth-bark2', slot: 'moth', name: 'Midnight bark', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#b8a8c8', w2: '#3a2a4a', edge: '#1a1222', spot: '#8a6aa8', body: '#c8bcd8', eye: '#0a0612', glow: '#b8a0d8', fx: 'dust' } },
  // limited: Ocean Friends (1–22 January 2027)
  { id: 'moth-whale', slot: 'moth', name: 'Little Whale', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#bfe8ff', w2: '#3a8ae0', edge: '#1a4a8a', spot: '#ffb3c8', body: '#5aa8f0', eye: '#0a1a3a', glow: '#8ad8ff', fx: 'whale', shape: 'whale', moon: [170, 220, 255] } },
  { id: 'moth-seahorse', slot: 'moth', name: 'Seahorse', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#fff0d8', w2: '#ffb06a', edge: '#c8602a', spot: '#ff7a9a', body: '#ffb878', eye: '#3a1a0a', glow: '#ffd0a0', fx: 'seahorse', shape: 'seahorse', moon: [255, 214, 170] } },
  { id: 'moth-shrimp', slot: 'moth', name: 'Sweet Shrimp', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffe4d8', w2: '#ff8a6a', edge: '#c8483a', spot: '#ffd0c0', body: '#ff9a7a', eye: '#2a0a08', glow: '#ffb8a0', fx: 'shrimp', shape: 'shrimp' } },
  { id: 'moth-coral', slot: 'moth', name: 'Jellyfish', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffd8f4', w2: '#b07ae8', edge: '#6a3aa8', spot: '#ff8ad0', body: '#f4e8ff', eye: '#3a1a5a', glow: '#e0a8ff', fx: 'jelly', shape: 'jelly' } },
  { id: 'moth-tide', slot: 'moth', name: 'Tide pool', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#e0fbff', w2: '#3ac8d8', edge: '#1a6a7a', spot: '#ffffff', body: '#effdff', eye: '#0a2a30', glow: '#a8f0ff', fx: 'bubble', shape: 'sea', acc: 'star' } },
  { id: 'moth-seafoam', slot: 'moth', name: 'Sea foam', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#f4fffa', w2: '#8ae8c8', edge: '#3a8a7a', spot: '#ffffff', body: '#f8fffc', eye: '#0a2a22', glow: '#c8fff0', fx: 'bubble', shape: 'sea', acc: 'foam' } },
  { id: 'moth-lagoon', slot: 'moth', name: 'Lagoon', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#d8f0ff', w2: '#2a6ad8', edge: '#14306a', spot: '#8ae8ff', body: '#e8f4ff', eye: '#0a142a', glow: '#8ab8ff', fx: 'bubble', shape: 'sea', acc: 'pearl' } },
  { id: 'moth-sandbar', slot: 'moth', name: 'Sandbar', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#fff8e8', w2: '#e8c88a', edge: '#9a7a4a', spot: '#5ad0e0', body: '#fffaf0', eye: '#2a1e0a', glow: '#ffe8b8', fx: 'bubble', shape: 'sea', acc: 'shell' } },
  // limited: Blood Moon (22 January – 12 February 2027)
  { id: 'moth-werewolf', slot: 'moth', name: 'Werewolf', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#c8c0d8', w2: '#5a5070', edge: '#2a2236', spot: '#ff3a3a', body: '#6a6080', eye: '#ffd24a', glow: '#ff5a5a', fx: 'werewolf', shape: 'werewolf', moon: [255, 120, 110] } },
  { id: 'moth-vampire', slot: 'moth', name: 'Little Vampire', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#c8102c', w2: '#1c0a14', edge: '#0a0408', spot: '#ff2a3a', body: '#f6e8ee', eye: '#d0142c', glow: '#ff3a4a', fx: 'vampire', shape: 'vampire', moon: [255, 140, 140] } },
  { id: 'moth-crimsonmoon', slot: 'moth', name: 'Crimson Ghost', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#f0e4ec', w2: '#f0e4ec', edge: '#8a6a7a', spot: '#ff3a3a', body: '#ffffff', eye: '#2a1420', glow: '#ff6a6a', fx: 'ghost', shape: 'ghost' } },
  { id: 'moth-wolfsbane', slot: 'moth', name: 'Blood Raven', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#6a5a80', w2: '#14101c', edge: '#05040a', spot: '#d0142c', body: '#1e1828', eye: '#ff2a3a', glow: '#ff4a5a', fx: 'raven', shape: 'raven' } },
  { id: 'moth-ashen', slot: 'moth', name: 'Ashen', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#d8d4d0', w2: '#5a5450', edge: '#2a2624', spot: '#ff5a3a', body: '#e4e0dc', eye: '#140e0c', glow: '#c8b8b0', fx: 'dust' } },
  { id: 'moth-gravemist', slot: 'moth', name: 'Grave mist', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#e0eae4', w2: '#5a7a6a', edge: '#24342c', spot: '#c8e8d8', body: '#eef4f0', eye: '#0a140e', glow: '#b8d8c8', fx: 'dust' } },
  { id: 'moth-rust', slot: 'moth', name: 'Rust', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#ffd8b8', w2: '#a84a1a', edge: '#4a1a08', spot: '#ffb06a', body: '#ffe8d4', eye: '#2a0e04', glow: '#ffa870', fx: 'dust' } },
  { id: 'moth-balloon', slot: 'moth', name: 'Hot-air Balloon', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#ffd36a', w2: '#ff6a5a', edge: '#7a2a2a', spot: '#ff9ab0', body: '#fff4e0', eye: '#2a1414', glow: '#ffd890', fx: 'balloon', shape: 'balloon', moon: [255, 226, 170] } },
  { id: 'moth-kite', slot: 'moth', name: 'Kite', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#7ad8ff', w2: '#ff7ab8', edge: '#2a3a6a', spot: '#ffe45e', body: '#fff8f0', eye: '#1a1430', glow: '#bfe6ff', fx: 'kite', shape: 'kite', moon: [200, 236, 255] } },
  { id: 'moth-pinwheel', slot: 'moth', name: 'Pinwheel', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffe07a', w2: '#5ac8ff', edge: '#2a4a7a', spot: '#ff8ab0', body: '#fff6e8', eye: '#1a1a30', glow: '#bfe8ff', fx: 'pinwheel', shape: 'pinwheel' } },
  { id: 'moth-zeppelin', slot: 'moth', name: 'Little Zeppelin', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#f4f0ff', w2: '#8a9ad8', edge: '#3a3a6a', spot: '#ff6a7a', body: '#d8dcf4', eye: '#1a1a30', glow: '#cfd8ff', fx: 'zeppelin', shape: 'zeppelin' } },
  { id: 'moth-sunbeam', slot: 'moth', name: 'Sunny cloud', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#ffffff', w2: '#ffe2a0', edge: '#c89a4a', spot: '#ffb07a', body: '#fffaf0', eye: '#3a2a14', glow: '#ffe9a0', fx: 'cloud', shape: 'cloud', acc: 'sun' } },
  { id: 'moth-rainbow', slot: 'moth', name: 'Rainbow cloud', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#ffffff', w2: '#e0d4ff', edge: '#8a7ac8', spot: '#ff9ac8', body: '#fbf8ff', eye: '#2a1a40', glow: '#e8d8ff', fx: 'cloud', shape: 'cloud', acc: 'rainbow' } },
  { id: 'moth-drizzle', slot: 'moth', name: 'Rain cloud', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#eef4fa', w2: '#9ab0c8', edge: '#4a5a72', spot: '#8ac8ff', body: '#f4f8fc', eye: '#1a2230', glow: '#b8d4f0', fx: 'cloud', shape: 'cloud', acc: 'drop' } },
  { id: 'moth-paperplane', slot: 'moth', name: 'Paper plane', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#ffffff', w2: '#bfe0ff', edge: '#5a7ab0', spot: '#ffb3c8', body: '#f8fcff', eye: '#1a2440', glow: '#cfe8ff', fx: 'cloud', shape: 'cloud', acc: 'plane' } },
  { id: 'moth-dandelion', slot: 'moth', name: 'Dandelion', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#ffffff', w2: '#f4e8a8', edge: '#7a8a4a', spot: '#ffd24a', body: '#fff8d8', eye: '#2a2a14', glow: '#fff6c8', fx: 'dandelion', shape: 'dandelion', moon: [255, 248, 210] } },
  { id: 'moth-humming', slot: 'moth', name: 'Hummingbird', rarity: 'mythical', pool: 'limited', ring: {}, moth: { w1: '#5ae8b8', w2: '#2a8aa8', edge: '#0e3a4a', spot: '#ff3a8a', body: '#f0f8e8', eye: '#0a1a20', glow: '#8affd8', fx: 'humming', shape: 'humming', moon: [210, 255, 236] } },
  { id: 'moth-ladybug', slot: 'moth', name: 'Ladybug', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ff5a4a', w2: '#c8142a', edge: '#4a0a10', spot: '#1a1018', body: '#2a1a22', eye: '#ffffff', glow: '#ff9a8a', fx: 'ladybug', shape: 'ladybug' } },
  { id: 'moth-tulip', slot: 'moth', name: 'Tulip Bud', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#ffb3c8', w2: '#ff5a8a', edge: '#8a1a3a', spot: '#ffe07a', body: '#7ac86a', eye: '#3a0a1a', glow: '#ffc8d8', fx: 'tulip', shape: 'tulip' } },
  { id: 'moth-blossom', slot: 'moth', name: 'Blossom', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#ffe4ee', w2: '#ff9ac0', edge: '#b8507a', spot: '#ffd24a', body: '#fff4d8', eye: '#3a1424', glow: '#ffc8dc', fx: 'bloom', shape: 'bloom', acc: 'sakura' } },
  { id: 'moth-daisy', slot: 'moth', name: 'Daisy', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#ffffff', w2: '#f0ecdc', edge: '#a8a07a', spot: '#ffc83a', body: '#ffd84a', eye: '#3a2a0a', glow: '#fff4c0', fx: 'bloom', shape: 'bloom', acc: 'daisy' } },
  { id: 'moth-clover', slot: 'moth', name: 'Clover', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#a8f0a0', w2: '#3aa85a', edge: '#1a5a2a', spot: '#ffffff', body: '#f4ffe8', eye: '#0e2a14', glow: '#b8ffb0', fx: 'bloom', shape: 'bloom', acc: 'clover' } },
  { id: 'moth-violet', slot: 'moth', name: 'Violet', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#e0c8ff', w2: '#8a5ad8', edge: '#3a1a6a', spot: '#ffe07a', body: '#fff8e0', eye: '#1a0a30', glow: '#d8c0ff', fx: 'bloom', shape: 'bloom', acc: 'violet' } },
  { id: 'moth-nightshade', slot: 'moth', name: 'Nightshade', rarity: 'epic', pool: 'limited', ring: {}, moth: { w1: '#d8c8f0', w2: '#3a1a5a', edge: '#160a24', spot: '#ff4a8a', body: '#e8dcf8', eye: '#0e0618', glow: '#c8a0ff', fx: 'dust' } },
  { id: 'moth-firefly', slot: 'moth', name: 'Lantern firefly', rarity: 'legendary', pool: 'limited', ring: {}, moth: { w1: '#e8f4ff', w2: '#2a1d12', edge: '#120b05', spot: '#d8ff5a', body: '#1a120a', eye: '#000000', glow: '#e6ff7a', fx: 'firefly', shape: 'firefly' } },
  { id: 'cf-rain', slot: 'casefile', name: 'Lamplight Noir', rarity: 'mythical', ring: {}, doc: { bg: 'radial-gradient(60% 50% at 80% 0%, rgba(255,214,120,0.35), transparent 70%), linear-gradient(180deg, #16202c, #0a0f16)', ink: '#ffe9b0', accent: '#ffd27a', line: 'rgba(255,233,176,0.14)', fx: 'rain' } },
  // ---- the December drop: more skins for every game
  // avatar frames
  { id: 'denim', name: 'Denim', rarity: 'common', ring: { boxShadow: '0 0 0 4px #3d5a80, 0 0 0 5px #1d2d44' } },
  { id: 'cork', name: 'Corkboard', rarity: 'common', ring: { boxShadow: '0 0 0 4px #b98b5a, 0 0 0 5px #6e4b26' } },
  { id: 'polaroid-edge', name: 'Snapshot', rarity: 'common', ring: { boxShadow: '0 0 0 4px #f4f1ea, 0 0 0 5px #b8b2a6' } },
  { id: 'jade', name: 'Jade ring', rarity: 'rare', ring: { boxShadow: '0 0 0 3px #3fbf8f, 0 0 0 5px #1d6b4f, 0 0 10px 2px rgba(63,191,143,0.6)' } },
  { id: 'cherry', name: 'Cherry neon', rarity: 'rare', ring: { boxShadow: '0 0 0 3px #ff4f8b, 0 0 14px 3px #ff4f8b' }, crown: '🍒' },
  { id: 'casino-chip', name: 'Casino chip', rarity: 'rare', ring: { border: '4px solid transparent', borderImage: 'repeating-conic-gradient(#d0342c 0 20deg, #f4f1ea 20deg 40deg) 4' }, crown: '🎰' },
  { id: 'moonlight', name: 'Moonlight', rarity: 'rare', ring: { boxShadow: '0 0 0 3px #cfe3ff, 0 0 16px 3px rgba(207,227,255,0.8)' }, crown: '🌙' },
  { id: 'candle', name: 'Candlelight', rarity: 'epic', ring: { boxShadow: '0 0 0 3px #f5c26b, 0 0 18px 5px rgba(245,194,107,0.75)' }, anim: 'fx-pulse', crown: '🕯️' },
  { id: 'venom', name: 'Venom', rarity: 'epic', ring: { boxShadow: '0 0 0 3px #a3ff3c, 0 0 18px 4px #5aff3c' }, anim: 'fx-glitch', crown: '🐍' },
  { id: 'nebula', name: 'Nebula', rarity: 'epic', ring: { boxShadow: '0 0 0 3px #ff7ae0, 0 0 20px 5px #7a5cff' }, anim: 'fx-pulse', crown: '🌌' },
  { id: 'godfather', name: 'The Godfather', rarity: 'legendary', ring: { boxShadow: '0 0 0 3px #1a1a1a, 0 0 0 5px #d9a21b, 0 0 22px 6px rgba(217,162,27,0.7)' }, anim: 'fx-gold', crown: '🌹' },
  { id: 'wraith', name: 'Wraith', rarity: 'legendary', ring: { boxShadow: '0 0 0 3px #9fd8ff, 0 0 26px 8px rgba(120,200,255,0.85)' }, anim: 'fx-ghost', crown: '💀' },
  // Mafia role cards
  { id: 'card-brownkraft', slot: 'card', name: 'Butcher paper', rarity: 'common', ring: {}, card: { back: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.04) 0 1px, transparent 1px 4px), linear-gradient(160deg, #c9a375, #a8814f)', edge: '#5a3d1c', ink: '#3a2510', stamp: '#8a1c14', emblem: 'key' } },
  { id: 'card-slate', slot: 'card', name: 'Slate', rarity: 'common', ring: {}, card: { back: 'linear-gradient(160deg, #4a5058, #2a2e33)', edge: '#9aa3ad', ink: '#e6e9ec', stamp: '#e6e9ec', emblem: 'eye' } },
  { id: 'card-highroller', slot: 'card', name: 'High roller', rarity: 'rare', ring: {}, card: { back: 'radial-gradient(70% 50% at 50% 40%, #1f6a42, #0c2a1a)', edge: '#d9a21b', ink: '#f6e3a8', stamp: '#d0342c', emblem: 'crown', fx: 'sheen' } },
  { id: 'card-bloodline', slot: 'card', name: 'Bloodline', rarity: 'rare', ring: {}, card: { back: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.25) 0 6px, transparent 6px 12px), linear-gradient(160deg, #7a1014, #3a0608)', edge: '#ff6a6a', ink: '#ffd6d6', stamp: '#ffd6d6', emblem: 'skull' } },
  { id: 'card-tide', slot: 'card', name: 'Low tide', rarity: 'epic', ring: {}, card: { back: 'radial-gradient(80% 40% at 50% 100%, rgba(80,200,255,0.35), transparent 70%), linear-gradient(180deg, #0a2a4a, #04121f)', edge: '#7fd3ff', ink: '#d6f2ff', stamp: '#7fd3ff', emblem: 'moon', fx: 'waves' } },
  { id: 'card-lastember', slot: 'card', name: 'Last ember', rarity: 'epic', ring: {}, card: { back: 'radial-gradient(70% 40% at 50% 100%, rgba(255,120,40,0.5), transparent 70%), linear-gradient(180deg, #2a0d06, #0d0402)', edge: '#ff8a3c', ink: '#ffd9b0', stamp: '#ff8a3c', emblem: 'sun', fx: 'embers' } },
  { id: 'card-frost-crown', slot: 'card', name: 'Frost crown', rarity: 'legendary', ring: {}, card: { back: 'radial-gradient(80% 60% at 50% 30%, #dff4ff, #7fb8e0 55%, #2a4a6a)', edge: '#ffffff', ink: '#0d2a44', stamp: '#0d2a44', emblem: 'crown', fx: 'snow' } },
  // Undercover polaroids
  { id: 'pol-sepia', slot: 'polaroid', name: 'Sepia', rarity: 'common', ring: {}, pol: { paper: 'linear-gradient(180deg, #efe0c4, #d8c39c)', ink: '#4a3416', extra: 'stain' } },
  { id: 'pol-taped', slot: 'polaroid', name: 'Taped up', rarity: 'common', ring: {}, pol: { paper: 'linear-gradient(180deg, #fbfaf6, #ece8de)', ink: '#2a2a2a', extra: 'tape' } },
  { id: 'pol-mintfresh', slot: 'polaroid', name: 'Peppermint', rarity: 'rare', ring: {}, pol: { paper: 'linear-gradient(180deg, #dffaf0, #b8ecd9)', ink: '#14503a', pin: '#3fbf8f' } },
  { id: 'pol-negative', slot: 'polaroid', name: 'Negative', rarity: 'rare', ring: {}, pol: { paper: 'linear-gradient(180deg, #2a2420, #14110e)', ink: '#ffb36a', pin: '#ff7a1a', extra: 'film' } },
  { id: 'pol-sunset', slot: 'polaroid', name: 'Dusk glow', rarity: 'epic', ring: {}, pol: { paper: 'linear-gradient(180deg, #ffd6a0, #ff9a7a 55%, #b86aa8)', ink: '#3a1430', pin: '#ff6a3c', fx: 'sheen' } },
  { id: 'pol-arctic', slot: 'polaroid', name: 'Arctic', rarity: 'epic', ring: {}, pol: { paper: 'linear-gradient(180deg, #f2fbff, #cfe9f7)', ink: '#123a5a', pin: '#5ab8ff', fx: 'snow' } },
  { id: 'pol-neon-noir', slot: 'polaroid', name: 'Neon noir', rarity: 'legendary', ring: {}, pol: { paper: 'radial-gradient(70% 50% at 50% 0%, rgba(255,60,120,0.35), transparent 70%), linear-gradient(180deg, #1a0d1f, #0a050d)', ink: '#ff7ab0', pin: '#3cf0ff', fx: 'pulse' } },
  // Cold Case folders
  { id: 'cc-manila', slot: 'dossier', name: 'Manila', rarity: 'common', ring: {}, doc: { bg: 'linear-gradient(180deg, #ecd9a8, #d8bf82)', ink: '#3a2a10', accent: '#b3161b', edge: '#b89a5a' } },
  { id: 'cc-redline', slot: 'dossier', name: 'Red tape', rarity: 'rare', ring: {}, doc: { bg: 'repeating-linear-gradient(45deg, rgba(179,22,27,0.08) 0 10px, transparent 10px 20px), linear-gradient(180deg, #f2ece0, #ddd3c0)', ink: '#2a1a14', accent: '#b3161b', edge: '#8a1c14' } },
  { id: 'cc-bureau', slot: 'dossier', name: 'Interpol', rarity: 'rare', ring: {}, doc: { bg: 'linear-gradient(180deg, #1f3a6a, #0f1f3d)', ink: '#e6eeff', accent: '#ffd23c', edge: '#2a4a8a', fx: 'sheen' } },
  { id: 'cc-cipher', slot: 'dossier', name: 'Enigma', rarity: 'epic', ring: {}, doc: { bg: 'linear-gradient(180deg, #23272b, #121417)', ink: '#c8f7ff', accent: '#3cd8ff', edge: '#3a4048', fx: 'cipher' } },
  { id: 'cc-blizzard', slot: 'dossier', name: 'Cold front', rarity: 'legendary', ring: {}, doc: { bg: 'radial-gradient(70% 60% at 50% 0%, rgba(255,255,255,0.4), transparent 70%), linear-gradient(180deg, #cfe6f7, #8db8d8)', ink: '#0d2a44', accent: '#ffffff', edge: '#5a8ab0', fx: 'snow' } },
  { id: 'cc-nightwatch', slot: 'dossier', name: 'Night watch', rarity: 'mythical', ring: {}, doc: { bg: 'radial-gradient(60% 50% at 50% 0%, rgba(120,160,255,0.25), transparent 70%), linear-gradient(180deg, #0f1430, #05071a)', ink: '#dfe6ff', accent: '#9db8ff', edge: '#2a3570', fx: 'stars' } },
  // Sketch Artist paper
  { id: 'sk-brownpaper', slot: 'sketchbook', name: 'Brown paper', rarity: 'common', ring: {}, doc: { bg: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.03) 0 1px, transparent 1px 5px), linear-gradient(180deg, #d9b98a, #c4a06c)', ink: '#2a1a08', accent: '#7a3c10', edge: '#7a5a30' } },
  { id: 'sk-blueprint', slot: 'sketchbook', name: 'Draftsman', rarity: 'rare', ring: {}, doc: { bg: 'linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px) 0 0/26px 26px, linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px) 0 0/26px 26px, #1f4f8a', ink: '#ffffff', accent: '#ffe14a', edge: '#123461' } },
  { id: 'sk-dotgrid', slot: 'sketchbook', name: 'Dot grid', rarity: 'rare', ring: {}, doc: { bg: 'radial-gradient(circle, rgba(60,60,60,0.25) 1px, transparent 1.5px) 0 0/20px 20px, #fdfcf8', ink: '#1d1d1d', accent: '#d0342c', edge: '#4a4a4a' } },
  { id: 'sk-chalkboard', slot: 'sketchbook', name: 'Chalkboard', rarity: 'epic', ring: {}, doc: { bg: 'radial-gradient(80% 60% at 50% 40%, #2f4a3a, #1a2b21)', ink: '#f1efe4', accent: '#ffe08a', edge: '#6a4a2a', fx: 'pulse' } },
  { id: 'sk-goldleaf', slot: 'sketchbook', name: 'Gilded page', rarity: 'legendary', ring: {}, doc: { bg: 'linear-gradient(180deg, #fff8e6, #f6e8c0)', ink: '#3a2a08', accent: '#d9a21b', edge: '#a8801c', fx: 'gold' } },
  { id: 'sk-snowglobe', slot: 'sketchbook', name: 'Snow globe', rarity: 'mythical', ring: {}, doc: { bg: 'radial-gradient(90% 70% at 50% 30%, #f4fbff, #d6ecfa 60%, #a8cde8)', ink: '#123a5a', accent: '#d0342c', edge: '#5a8ab0', fx: 'snow' } },
  // Case of the Day notebooks
  { id: 'cf-pocket', slot: 'casefile', name: 'Pocket notebook', rarity: 'common', ring: {}, doc: { bg: 'linear-gradient(180deg, #fbfaf4, #efece0)', ink: '#1d1d1d', accent: '#2f6fd0', line: 'rgba(60,110,170,0.3)' } },
  { id: 'cf-carbon', slot: 'casefile', name: 'Carbon copy', rarity: 'rare', ring: {}, doc: { bg: 'linear-gradient(180deg, #e6ecf7, #cfd8ea)', ink: '#14285a', accent: '#3c5ad0', line: 'rgba(20,40,90,0.2)' } },
  { id: 'cf-ledger', slot: 'casefile', name: 'Ledger', rarity: 'rare', ring: {}, doc: { bg: 'linear-gradient(90deg, transparent 0 38px, rgba(208,52,44,0.4) 38px 39px, transparent 39px), linear-gradient(180deg, #f3f7ec, #e2ead2)', ink: '#1f3014', accent: '#1f6a42', line: 'rgba(31,106,66,0.25)' } },
  { id: 'cf-moonlit', slot: 'casefile', name: 'Moonlit desk', rarity: 'epic', ring: {}, doc: { bg: 'radial-gradient(60% 50% at 80% 0%, rgba(207,227,255,0.3), transparent 70%), linear-gradient(180deg, #1a2238, #0d1222)', ink: '#e6eeff', accent: '#9db8ff', line: 'rgba(207,227,255,0.12)', fx: 'stars' } },
  { id: 'cf-detective', slot: 'casefile', name: 'Inspector’s gold', rarity: 'legendary', ring: {}, doc: { bg: 'linear-gradient(180deg, #2a2116, #16110a)', ink: '#f6e3a8', accent: '#d9a21b', line: 'rgba(217,162,27,0.18)', fx: 'gold' } },
  { id: 'cf-cipherbook', slot: 'casefile', name: 'Codebreaker', rarity: 'mythical', ring: {}, doc: { bg: 'linear-gradient(180deg, #0f1a14, #06100a)', ink: '#b8ffd6', accent: '#3cff8a', line: 'rgba(60,255,138,0.12)', fx: 'cipher' } },
  // Luna
  { id: 'moth-dusk', slot: 'moth', name: 'Dusk moth', rarity: 'common', ring: {}, moth: { w1: '#d8b9a0', w2: '#8a5f4a', edge: '#4a3022', spot: '#2a1a12', body: '#e0c4ad', eye: '#141010', glow: '#e0c4ad' } },
  { id: 'moth-sky', slot: 'moth', name: 'Sky blue', rarity: 'rare', ring: {}, moth: { w1: '#cfeaff', w2: '#5aa8e8', edge: '#1f4f80', spot: '#0d2a4a', body: '#e6f4ff', eye: '#0a1a2a', glow: '#9fd2ff', fx: 'dust' } },
  { id: 'moth-rose', slot: 'moth', name: 'Pink maple', rarity: 'rare', ring: {}, moth: { w1: '#ffe6a8', w2: '#ff8fb8', edge: '#a83c6a', spot: '#7a1a44', body: '#ffd84a', eye: '#2a0a1a', glow: '#ffb8d6', fx: 'dust' } },
  { id: 'moth-ember', slot: 'moth', name: 'Cinder', rarity: 'epic', ring: {}, moth: { w1: '#ffd06a', w2: '#e8541a', edge: '#6a1a06', spot: '#2a0802', body: '#ffb04a', eye: '#1a0602', glow: '#ff8a3c', fx: 'fire' } },
  { id: 'moth-glacier', slot: 'moth', name: 'Glacier', rarity: 'epic', ring: {}, moth: { w1: '#ffffff', w2: '#9fd8ff', edge: '#3a7ab0', spot: '#1a4a7a', body: '#e6f6ff', eye: '#0a1a2a', glow: '#bfeaff', fx: 'frost' } },
  { id: 'moth-shadow', slot: 'moth', name: 'Shadow', rarity: 'legendary', ring: {}, moth: { w1: '#5a5a6a', w2: '#1a1a24', edge: '#000000', spot: '#ff2b3d', body: '#2a2a34', eye: '#ff2b3d', glow: '#ff2b3d', fx: 'skull' } },
  { id: 'moth-aurora', slot: 'moth', name: 'Northern lights', rarity: 'mythical', ring: {}, moth: { w1: '#b8ffe6', w2: '#7a5cff', edge: '#2a1a7a', spot: '#3cf0c0', body: '#e6fff6', eye: '#0a0a2a', glow: '#7affd4', fx: 'frost' } }

];

/** A worn look travels as "frame[@level][~polaroid]", e.g. "gold@2~pol-uv" or "~pol-mint". */
/* Tag format: "frame[@level][#cons][~polaroid[#cons]]", e.g. "gold@2#3~pol-uv#1". */
const consIn = (part: string) => Math.max(0, Math.min(MAX_CONS, Number(part.split('#')[1]) || 0));
/** A limited banner's featured Mythicals: the ones a player can choose between. */
export const bannerMythicals = (b: Banner) => (b.endsAt ? b.featured.map((id) => itemById(id)).filter((f): f is FrameDef => !!f && f.rarity === 'mythical') : []);
export const mythicTarget = (b: Banner) => { if (!canPick(b)) return undefined; const id = getPrefs().mythicTargets?.[b.id]; return bannerMythicals(b).some((f) => f.id === id) ? id : undefined; };
export function setMythicTarget(bannerId: BannerId, id: string) { setPrefs({ mythicTargets: { ...(getPrefs().mythicTargets ?? {}), [bannerId]: id } }); }

/** How a skin's constellation looks: its own colour and a little charm that suits it. */
export type ConsCharm = 'star' | 'heart' | 'snow' | 'paw' | 'pearl' | 'clover' | 'flower' | 'sun' | 'moon' | 'planet' | 'bow' | 'berry' | 'flame' | 'bauble' | 'tree' | 'cane' | 'gift' | 'bell' | 'stocking' | 'skull' | 'feather';
/** the Christmas charms: their constellations string fairy lights instead of a plain ring and, at C6, bring snow */
export const XMAS_CHARMS: ConsCharm[] = ['bauble', 'tree', 'cane', 'gift', 'bell', 'stocking'];
const CONS_BY_ART: Record<string, [string, ConsCharm]> = {
  galaxy: ['#b48cff', 'planet'], eclipse: ['#ffe7a8', 'moon'], astrolabe: ['#f2c46b', 'star'], constellation: ['#9fd8ff', 'star'], wreath: ['#ffd98a', 'bauble'], sun: ['#ffcf4a', 'sun'],
  kitten: ['#ffb347', 'paw'], lace: ['#f4f1ea', 'pearl'], bunny: ['#ff9ec0', 'bow'], gingham: ['#8fbbe6', 'heart'], clover: ['#8ddc7e', 'clover'], berry: ['#e0566a', 'berry'],
  bakery: ['#e7a85a', 'heart'], citrus: ['#ff9a1f', 'flower'], pearl: ['#f6a8bf', 'pearl'], kittycloud: ['#f7a8c4', 'paw'], cream: ['#f5a3bd', 'heart'], sprinkles: ['#ff7aa8', 'star'],
  aurora: ['#7affd4', 'snow'], polarstar: ['#bfeaff', 'star'], snowfox: ['#e6f2ff', 'paw'], icecrown: ['#9fd8ff', 'star'], frostfern: ['#bfeaff', 'snow'],
  xcane: ['#ff8a9a', 'heart'], xdeer: ['#e0a060', 'star'], xglobe: ['#cfefff', 'snow'], xginger: ['#e7a85a', 'heart'], xsanta: ['#ffd86b', 'star'],
  cupidarrow: ['#ff5a86', 'heart'], sealedletter: ['#ff8aac', 'heart'], petalrain: ['#ff7a9a', 'flower'], lovebirds: ['#5ac8a0', 'feather'], candyhearts: ['#ffb3c8', 'heart'],
  locomotive: ['#ffd98a', 'star'], goldticket: ['#f0c050', 'star'], stationclock: ['#e8c27a', 'moon'], raillantern: ['#ffc84a', 'flame'], signallights: ['#3aff7a', 'star'], starlitrails: ['#fff2cc', 'star'],
  cauldron: ['#7aff6a', 'flame'], crystalball: ['#c48aff', 'moon'], philstone: ['#ff3a4a', 'flame'], blackcat: ['#b48cff', 'paw'], broomstick: ['#ffb84a', 'star'], spellbook: ['#e8c8ff', 'star'],
  raindrop: ['#bfe0ff', 'pearl'], umbrella: ['#ff4a4a', 'heart'], ripples: ['#8ab8e8', 'pearl'], paperboat: ['#e8f4ff', 'star'], windowfog: ['#d8e4f0', 'heart'],
  teddy: ['#e8b07a', 'paw'], cherrybow: ['#ff4a6a', 'berry'], polkaheart: ['#ff9ab4', 'heart'], daisychain: ['#ffd24a', 'flower'], supernova: ['#9af4ff', 'star'], asteroids: ['#c8b8a8', 'planet'], wormhole: ['#c8a8ff', 'planet'],
  vdaychoco: ['#c8783a', 'heart'], vdayribbon: ['#ff8aac', 'heart'], vdaylock: ['#ffd27a', 'heart'], vdayrosemoon: ['#ffb3c6', 'moon'],
  rmdhilal: ['#ffe9a8', 'moon'], rmdmaghrib: ['#ffb45a', 'sun'], rmdfitri: ['#cfe8ff', 'moon'], rmdkurma: ['#c8823a', 'star'], rmdbedug: ['#d89a4a', 'star'], rmdketupat: ['#9ad86a', 'star'], rmdpelita: ['#ffc44a', 'flame'], rmdcolok: ['#ff9a3a', 'flame'], rmdmudik: ['#ffd98a', 'star']
};
const CONS_BY_ID: Record<string, [string, ConsCharm]> = {
  gold: ['#f2c94a', 'star'], 'blood-moon': ['#ff3b4e', 'moon'], ghost: ['#e8f4ff', 'star'], spy: ['#f2c94a', 'star'], fire: ['#ff7a1a', 'flame'], ice: ['#bfeaff', 'snow'], rose: ['#e86a92', 'flower'],
  'card-contract': ['#ff3045', 'skull'], 'card-revolver': ['#e9c46a', 'star'], 'card-cigar': ['#ffb86a', 'flame'], 'card-catburglar': ['#ffb3d6', 'paw'], 'card-donut': ['#ff8ab8', 'heart'], 'card-bunnyboss': ['#ffb3cf', 'bow'], 'card-duckie': ['#ffd84a', 'star'], 'card-hamster': ['#ffd24a', 'sun'], 'card-sunkiss': ['#ffb04a', 'sun'], 'card-poolside': ['#5ad8ff', 'pearl'], 'card-aviator': ['#ffd24a', 'star'], 'card-aether': ['#bfe6ff', 'feather'], 'card-chimes': ['#d8e8ff', 'star'], 'card-feather': ['#f2e6c8', 'feather'], 'pol-kitty': ['#ff8ab8', 'paw'], 'pol-bakery': ['#ff5a7a', 'berry'], 'pol-stickers': ['#ffd24a', 'star'], 'pol-rainbow': ['#8ab8ff', 'heart'], 'pol-bubbles': ['#8ad8ff', 'pearl'], 'card-xmas': ['#ffd24a', 'tree'], 'pol-xmas': ['#ff6a78', 'cane'], 'cc-xmas': ['#ffd27a', 'gift'], 'sk-xmas': ['#ff5a6a', 'bell'], 'cf-xmas': ['#7fe0a0', 'stocking'], 'moth-xmas': ['#ffe9a8', 'bauble'],
  'moth-gold': ['#ffd96a', 'star'], 'moth-shadow': ['#ff2b3d', 'moon'], 'moth-deathshead': ['#ff4a5a', 'skull'], 'moth-phoenix': ['#ff8a3a', 'flame'], 'moth-aurora': ['#7affd4', 'snow'], 'moth-balloon': ['#ffd36a', 'sun'], 'moth-kite': ['#7ad8ff', 'star'], 'moth-pinwheel': ['#ffe07a', 'star'], 'moth-zeppelin': ['#cfd8ff', 'star'], 'moth-dandelion': ['#fff6c8', 'flower'], 'moth-humming': ['#5ae8b8', 'heart'], 'moth-ladybug': ['#ff5a4a', 'clover'], 'moth-tulip': ['#ff9ab8', 'flower'], 'moth-owl': ['#9fc2ff', 'feather'], 'moth-whale': ['#6ac8ff', 'pearl'], 'moth-seahorse': ['#ffb08a', 'heart'], 'moth-shrimp': ['#ff8a6a', 'star'], 'moth-coral': ['#e0a8ff', 'pearl'], 'moth-werewolf': ['#ff3a3a', 'moon'], 'moth-vampire': ['#ff2a3a', 'skull'], 'moth-crimsonmoon': ['#ff4a4a', 'flame'], 'moth-wolfsbane': ['#ff4a5a', 'feather'], 'moth-bat': ['#c8b8ff', 'moon'], 'moth-wisp': ['#8af0ff', 'flame'], 'moth-glowcap': ['#b8ff7a', 'clover'], 'moth-bunny': ['#ff9ec7', 'heart'], 'moth-kitty': ['#b8c8ff', 'paw'], 'moth-strawberry': ['#ff6f98', 'berry'], 'moth-cottoncandy': ['#e0b8ff', 'star'], 'moth-honeybee': ['#ffc93a', 'flower'], 'moth-firefly': ['#e6ff7a', 'star']
};
export function consTheme(f: FrameDef): { color: string; charm: ConsCharm } {
  const t = (f.art && CONS_BY_ART[f.art]) || CONS_BY_ID[f.id];
  if (t) return { color: t[0], charm: t[1] };
  return { color: f.rarity === 'mythical' ? '#ff8a9a' : RARITY[f.rarity].color, charm: 'star' };
}

export function parseFrame(v?: string | null): { def: FrameDef; level: number; cons: number } | undefined {
  if (!v) return undefined;
  const part = v.split('^')[0].split('~')[0];
  const [id, lv] = part.split('#')[0].split('@');
  const def = FRAMES.find((f) => f.id === id && slotOf(f) === 'frame');
  if (!def) return undefined;
  return { def, level: Math.max(1, Math.min(MAX_LEVEL, Number(lv) || 1)), cons: consIn(part) };
}
/** Constellation level of the polaroid inside a worn tag. */
export const polaroidCons = (v?: string | null) => { const h = v?.split('^')[0]; return h?.includes('~') ? consIn(h.split('~')[1]) : 0; };
/** The Mafia card skin inside a worn tag (after "^"), with its constellation. */
export function parseCard(v?: string | null): { def: FrameDef; skin: CardSkin; cons: number } | undefined {
  const part = v?.split('^')[1];
  if (!part) return undefined;
  const def = itemById(part.split('#')[0]);
  return def?.card ? { def, skin: def.card, cons: consIn(part) } : undefined;
}
/** Constellation level the player has reached on an item. */
export const consOf = (id?: string | null) => (id ? getPrefs().cons?.[id] ?? 0 : 0);
export const frameById = (v?: string | null) => parseFrame(v)?.def;
export const itemById = (id?: string | null) => (id ? FRAMES.find((f) => f.id === id) : undefined);
/** The polaroid skin inside a worn tag. */
export function parsePolaroid(v?: string | null): FrameDef | undefined {
  const id = v?.split('^')[0].split('~')[1]?.split('#')[0];
  const def = itemById(id);
  return def && slotOf(def) === 'polaroid' ? def : undefined;
}
/** The id worn in a slot right now. */
export function wornIn(slot: Slot): string | undefined {
  return getPrefs()[SLOT_FIELD[slot]];
}
export const cardSkin = () => itemById(getPrefs().cardSkin)?.card;
/** The paper skin worn for a game (Cold Case folder, Sketch sheet, Case notebook), if any. */
export const docSkin = (slot: 'dossier' | 'sketchbook' | 'casefile') => itemById(wornIn(slot))?.doc;

// ------------------------------------------------------------------ wallet
/** Stellas waiting per skin, never more than the stars it has left to light: past C6 there is nothing to light,
 *  so nothing shows as waiting (a save from before the cloud fix could hold more than that). */
function stellasLeft(st: Record<string, number>, cons: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(st)) { const v = Math.max(0, Math.min(n, MAX_CONS - (cons[id] ?? 0))); if (v) out[id] = v; }
  return out;
}
export function wallet() {
  const p = getPrefs();
  return { stellas: stellasLeft(p.stellas ?? {}, p.cons ?? {}), moon: p.moonShards ?? 0, lup: p.lupShards ?? 0, dusk: p.duskShards ?? 0, ink: p.inkShards ?? 0, lamp: p.lampShards ?? 0, lens: p.lensShards ?? 0, blood: p.bloodShards ?? 0, bpity: p.bannerPity ?? {}, coins: p.coins ?? START_COINS, moonstones: p.moonstones ?? 0, owned: p.owned ?? [], frame: p.frame, pity: p.pity ?? 0, pulls: p.pulls ?? 0, fates: p.fates ?? 0, shards: p.shards ?? 0, levels: p.levels ?? {}, stdFates: p.stdFates ?? 0, cons: p.cons ?? {}, firstTenUsed: !!p.firstTenUsed, mythicPity: p.mythicPity ?? 0, mythicPityStd: p.mythicPityStd ?? 0, guaranteed: !!p.mythicGuaranteed };
}

/** The worn frame with its level, as it is sent to other players. */
export function wornTag(): string | null {
  const p = getPrefs();
  const lv = p.frame ? p.levels?.[p.frame] ?? 1 : 1;
  const c = (id: string) => (p.cons?.[id] ? `#${p.cons[id]}` : '');
  const frame = p.frame ? (lv > 1 ? `${p.frame}@${lv}` : p.frame) + c(p.frame) : '';
  const pol = p.polaroid && itemById(p.polaroid) ? `~${p.polaroid}${c(p.polaroid)}` : '';
  // the Mafia card skin rides along after "^", so other players see it when a role is revealed
  const card = p.cardSkin && itemById(p.cardSkin)?.card ? `^${p.cardSkin}${c(p.cardSkin)}` : '';
  return frame + pol + card || null;
}

/** The frame I wear, with its level and constellation, for my own avatar (`frame={myFrame()}`). */
export function myFrame(): string | undefined {
  const p = getPrefs();
  if (!p.frame) return undefined;
  const lv = p.levels?.[p.frame] ?? 1;
  const c = p.cons?.[p.frame];
  return (lv > 1 ? `${p.frame}@${lv}` : p.frame) + (c ? `#${c}` : '');
}

/** Buy Fates with coins. The very first ten are half price. */
export function buyFates(n: 1 | 10, kind: FateKind = 'enhanced'): boolean {
  const w = wallet();
  const deal = kind === 'standard' && n === 10 && !w.firstTenUsed;
  const cost = n === 10 ? (deal ? FIRST_TEN_PRICE : TEN_FATE_PRICE) : FATE_PRICE;
  if (w.coins < cost) return false;
  setPrefs({ coins: w.coins - cost, [FATE_FIELD[kind]]: fatesOf(kind) + n, ...(deal ? { firstTenUsed: true } : {}) });
  return true;
}
export function fatesOf(kind: FateKind): number {
  const p = getPrefs();
  return (p[FATE_FIELD[kind]] as number | undefined) ?? 0;
}
/** Hand out Fates/Shards of a kind (rewards). */
export function giveFates(kind: FateKind, n: number) {
  if (n > 0) setPrefs({ [FATE_FIELD[kind]]: fatesOf(kind) + n });
}

/** Trade shards for Fates. */
export function exchangeShards(kind: FateKind = 'standard'): boolean {
  const w = wallet();
  if (w.shards < SHARDS_PER_FATE) return false;
  if (kind !== 'enhanced' && kind !== 'standard') return false; // Moon/Lup only come from playing or coins
  setPrefs({ shards: w.shards - SHARDS_PER_FATE, [FATE_FIELD[kind]]: fatesOf(kind) + 1 });
  return true;
}

export function upgradeCost(id: string): number | null {
  const def = frameById(id);
  const lv = wallet().levels[id] ?? 1;
  if (!def || slotOf(def) !== 'frame' || lv >= MAX_LEVEL) return null;
  return RARITY[def.rarity].upgrade * lv;
}

/** Spend shards to raise an owned frame one star. */
export function upgradeFrame(id: string): boolean {
  const w = wallet();
  const cost = upgradeCost(id);
  if (cost === null || !w.owned.includes(id) || w.shards < cost) return false;
  const lv = (w.levels[id] ?? 1) + 1;
  // a frame's colours are one frame: they share its stars
  const levels = { ...w.levels, [id]: lv };
  for (const c of tonesOf(id)) levels[c.id] = lv;
  setPrefs({ shards: w.shards - cost, levels });
  if (w.frame === id || toneBase(w.frame) === id) syncProfile();
  return true;
}

/* ------------------------------------------------------------ colours of one frame
 * A battle pass's level-60 piece is a second colour of its level-30 frame (Eclipse for Moon's Crown, Champion for
 * the Arcade Cabinet). Each colour keeps its own id, so what is worn and what other players see stays as it was;
 * the closet shows the frame once, with its colours to pick, and only the frame counts in the collection. */
export const isTone = (f?: FrameDef) => !!f?.tone;
/** how many skins a player has, a frame's colours counted once with it */
export const ownedCount = (owned: string[]) => owned.filter((id) => !itemById(id)?.tone).length;
/** the frame a colour belongs to (an id that is not a colour is its own frame) */
export const toneBase = (id?: string) => (id ? itemById(id)?.tone?.of ?? id : id);
/** the other colours of a frame */
export const tonesOf = (baseId?: string) => (baseId ? FRAMES.filter((f) => f.tone?.of === baseId) : []);
/** a frame's colours, its own first, or [] when it has only the one */
export function colourways(id?: string): { id: string; name: string; lv?: number }[] {
  const base = itemById(toneBase(id));
  const rest = tonesOf(base?.id);
  if (!base || !rest.length) return [];
  return [{ id: base.id, name: base.toneName ?? 'Original' }, ...rest.map((f) => ({ id: f.id, name: f.tone!.name, lv: f.tone!.lv }))];
}
/** Players who earned a colour before it was one (Eclipse Crown, Champion Cabinet were frames of their own):
 *  they own the frame too, and its colours share its stars. What they wear stays as it is. Runs once at start. */
export function settleTones() {
  const p = getPrefs();
  const owned = p.owned ?? [];
  const levels = { ...(p.levels ?? {}) };
  let more: string[] = [], moved = false;
  for (const f of FRAMES) {
    if (!f.tone || !owned.includes(f.id)) continue;
    if (!owned.includes(f.tone.of) && !more.includes(f.tone.of)) more.push(f.tone.of);
    const lv = Math.max(levels[f.id] ?? 1, levels[f.tone.of] ?? 1);
    if ((levels[f.id] ?? 1) !== lv || (levels[f.tone.of] ?? 1) !== lv) { levels[f.id] = lv; levels[f.tone.of] = lv; moved = true; }
  }
  if (more.length || moved) setPrefs({ owned: [...owned, ...more], levels });
}

/** Spend one Stella to light the next constellation star. Returns the new level, or null. */
export function constellate(id: string): number | null {
  const w = wallet();
  const have = w.stellas[id] ?? 0;
  const lit = w.cons[id] ?? 0;
  if (have < 1 || lit >= MAX_CONS) return null;
  setPrefs({ cons: { ...w.cons, [id]: lit + 1 }, stellas: { ...w.stellas, [id]: have - 1 } });
  const p = getPrefs();
  if (p.frame === id || p.polaroid === id || p.cardSkin === id) syncProfile(); // the room sees the new effect
  return lit + 1;
}

/** Tell the room (if any) that our look changed. */
export function syncProfile() {
  const p = getPrefs();
  send({ t: 'updateProfile', name: p.name, avatar: p.avatar, photo: p.photo ?? null, frame: wornTag(), fid: p.friendId ?? null, ...profileExtra() });
}

export function equip(id: string | undefined, slot: Slot = 'frame') {
  if (id && !wallet().owned.includes(id)) return;
  const def = itemById(id);
  const s = def ? slotOf(def) : slot;
  setPrefs({ [SLOT_FIELD[s]]: id });
  if (s === 'frame' || s === 'polaroid' || s === 'card' || s === 'board') syncProfile();
}

/** Once per calendar day: a few free coins. Returns the bonus paid, or 0. */
/** The daily bonus is now the login streak (see progress.ts). */
export function claimDaily(): number {
  return claimStreak()?.coins ?? 0;
}

/** Coins for finishing a game, paid once per game id. */
export function rewardGame(gameId: string, won: boolean, info?: Omit<GameInfo, 'won'>): number {
  const p = getPrefs();
  const paid = p.paidGames ?? [];
  if (!gameId || paid.includes(gameId)) return 0;
  const g = info?.game ?? 'mafia';
  // the Christmas event pays candy; a Silent Night skin adds 10% coins and 50% candy
  const amount = boostCoins(snCoins(g, PLAY_REWARD + (won ? WIN_REWARD : 0)));
  setPrefs({ coins: wallet().coins + amount, paidGames: [...paid, gameId].slice(-60) });
  candyForGame(g);
  orangesForGame(g);
  datesForGame(g);
  chocsForGame(g as VGame);
  if (snBonus(g)) setTimeout(() => toast(t('Silent Night: +10% Stardust, +50% gingerbread'), 'success'), 1600);
  // every finished game also pays one shard for that game's own banner
  giveFates(info?.game === 'uc' ? 'lup' : info?.game === 'cc' ? 'dusk' : info?.game === 'sk' ? 'ink' : 'moon', GAME_SHARDS);
  recordGame({ game: 'mafia', ...info, won });
  return amount;
}

// ------------------------------------------------------------------- gacha
export interface PullResult {
  frame: FrameDef;
  duplicate: boolean;
  refund: number;
  /** a limited-banner Mythical that was not the featured one (lost the 50/50) */
  lost?: boolean;
  /** a duplicate Legendary/Mythical became a Stella: kept for the player to constellate in the Closet */
  stella?: boolean;
}

/** Chance of a Mythical on this pull, in percent: flat until soft pity, then climbing to certain at 90. */
export function mythicChance(banner: Banner, mpity: number): number {
  if (banner.mythical <= 0) return 0;
  const n = mpity + 1;
  if (n >= MYTHIC_PITY) return 100;
  if (n < MYTHIC_SOFT) return banner.mythical;
  return Math.min(100, banner.mythical + (n - MYTHIC_SOFT + 1) * 6);
}

function rollRarity(rng: () => number, pity: number, atLeastRare: boolean, banner: Banner, mpity: number): Rarity {
  if (rng() * 100 < mythicChance(banner, mpity)) return 'mythical';
  if (pity + 1 >= PITY) return 'legendary';
  const order: Rarity[] = ['legendary', 'epic', 'rare', 'common'];
  const total = order.reduce((a, r) => a + RARITY[r].weight, 0);
  let x = rng() * total;
  for (const r of order) {
    x -= RARITY[r].weight;
    if (x < 0) return atLeastRare && r === 'common' ? 'rare' : r;
  }
  return atLeastRare ? 'rare' : 'common';
}

/** Spend Fates and draw 1 or 10 frames. Duplicates turn into shards. Returns null without enough Fates. */
export function pull(count: 1 | 10, bannerId: Banner['id'] = 'standard', rng: () => number = Math.random): PullResult[] | null {
  const w = wallet();
  const banner = BANNERS.find((b) => b.id === bannerId) ?? BANNERS[1];
  const limited = !!banner.endsAt; // every limited banner shares one pity and one 50/50 guarantee
  const own = !limited && banner.slot !== 'frame'; // the card and photo banners keep their own pity
  const slots = banner.slots ?? [banner.slot];
  const kind = fateFor(banner.id);
  const have = fatesOf(kind);
  if (have < count || !bannerOpen(banner)) return null;
  let pity = own ? w.bpity[banner.id]?.leg ?? 0 : w.pity;
  const cons = { ...w.cons };
  const stellas = { ...w.stellas };
  let mpity = own ? w.bpity[banner.id]?.myth ?? 0 : limited ? w.mythicPity : w.mythicPityStd;
  let guaranteed = w.guaranteed;
  // A quiet welcome for signed-in accounts (Google or email), never shown in the game: one Mythical is certain
  // somewhere in their first 10 to 20 pulls. On a limited banner it is a 25% win / 75% loss instead of 50/50.
  const p = getPrefs();
  let luckyAt = p.luckyAt;
  let luckyDone = !!p.luckyDone;
  if (p.cloudUid && !luckyDone) {
    if (w.pulls >= 20) luckyDone = true; // signed in too late: the window has passed
    else if (!luckyAt) luckyAt = Math.max(w.pulls + 1, 10 + Math.floor(rng() * 11));
  }
  const owned = new Set(w.owned);
  let shardTotal = 0;
  const out: PullResult[] = [];
  const log: string[] = [];
  const stamp = Date.now().toString(36);
  for (let i = 0; i < count; i++) {
    // a ten-pull always holds at least one Rare or better: the last card is upgraded if needed
    const needRare = count === 10 && i === 9 && out.every((r) => r.frame.rarity === 'common');
    const lucky = !!p.cloudUid && !luckyDone && !!luckyAt && w.pulls + i + 1 >= luckyAt && banner.mythical > 0;
    const rarity = lucky ? 'mythical' : rollRarity(rng, pity, needRare, banner, mpity);
    if (rarity === 'mythical') luckyDone = true; // a Mythical that came by itself counts as the welcome one too
    // the pity count this one came at (for the wish history)
    const at = rarity === 'mythical' ? mpity + 1 : rarity === 'legendary' ? pity + 1 : 0;
    pity = rarity === 'legendary' || rarity === 'mythical' ? 0 : pity + 1;
    mpity = rarity === 'mythical' ? 0 : mpity + 1;
    // role cards and polaroids live on the standard banner only
    let pool = FRAMES.filter((f) => f.rarity === rarity && slots.includes(slotOf(f)) && f.pool !== 'event');
    let lost = false;
    // Limited-only frames never drop on the standard banner; the limited Legendary is a 50% rate-up there.
    if (rarity === 'legendary' || rarity === 'epic') {
      const special = pool.filter((f) => f.pool === 'limited' && banner.featured.includes(f.id));
      const regular = pool.filter((f) => f.pool !== 'limited');
      pool = limited && special.length && rng() < 0.5 ? special : regular;
    }
    if (rarity === 'mythical') {
      if (own) pool = pool.filter((f) => f.pool !== 'limited'); // one Mythical per skin banner, no 50/50; limited ones stay on their own banner
      else if (!limited) pool = pool.filter((f) => f.pool === 'standard');
      else if (guaranteed || rng() < (lucky ? 0.25 : 0.5)) {
        // won the 50/50 (or it was guaranteed): one of this banner's own
        pool = pool.filter((f) => f.pool === 'limited' && banner.featured.includes(f.id));
        // the player's chosen Mythical, if they picked one on this banner
        const want = canPick(banner) ? getPrefs().mythicTargets?.[banner.id] : undefined;
        if (want && pool.some((f) => f.id === want)) pool = pool.filter((f) => f.id === want);
        guaranteed = false;
      } else {
        // lost the 50/50: a standard Mythical of the same kind (a frame on the frame and theme banners)
        // (a banner with no frames in it, like Rainy Season or Valentine's Night, gives a standard Mythical of one of its own games)
        pool = banner.slots && !banner.slots.includes('frame') ? pool.filter((f) => f.pool !== 'limited')
          : banner.slot === 'frame' || banner.slots ? pool.filter((f) => f.pool === 'standard' && slotOf(f) === 'frame') : pool.filter((f) => f.pool !== 'limited' && slotOf(f) === banner.slot);
        guaranteed = true;
        lost = true;
      }
    }
    const frame = pool[Math.floor(rng() * pool.length)];
    const duplicate = owned.has(frame.id);
    let refund = duplicate ? RARITY[rarity].refund : 0;
    let stella = false;
    // a duplicate Legendary or Mythical becomes a Stella (the player lights the star themselves in the Closet);
    // once every star is lit or waiting, duplicates turn into shards again
    if (duplicate && (rarity === 'legendary' || rarity === 'mythical') && (cons[frame.id] ?? 0) + (stellas[frame.id] ?? 0) < MAX_CONS) {
      stellas[frame.id] = (stellas[frame.id] ?? 0) + 1;
      stella = true;
      refund = Math.round(refund / 4);
    }
    shardTotal += refund;
    owned.add(frame.id);
    out.push({ frame, duplicate, refund, lost, stella });
    log.push(`${stamp}.${i}|${banner.id}|${frame.id}|${at}|${lost ? 1 : 0}`);
  }
  recordWishes(count);
  setPrefs({
    wishLog: [...(p.wishLog ?? []), ...log].slice(-WISH_LOG_MAX),
    [FATE_FIELD[kind]]: have - count, cons, stellas, shards: w.shards + shardTotal, owned: [...owned], pulls: w.pulls + count, luckyAt, luckyDone,
    ...(own ? { bannerPity: { ...w.bpity, [banner.id]: { leg: pity, myth: mpity } } } : { pity, ...(limited ? { mythicPity: mpity } : { mythicPityStd: mpity }), mythicGuaranteed: guaranteed })
  });
  return out;
}
