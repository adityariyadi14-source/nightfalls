import { MarketSky } from '../components/MarketSky';
import { useCover } from '../lib/cover';
import { MiniClue } from '../profiler/ClueSkins';
import { MiniBoard } from '../wordgrid/BoardSets';
import { StardustIcon } from '../components/Stardust';
import { hasProfileTheme } from '../components/ProfileThemes';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Target, TargetAndTransition, Transition, Variants } from 'framer-motion';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar, FrameRing } from '../components/Avatar';
import { MiniCard, MiniPolaroid } from '../components/Skins';
import { MiniDoc } from '../components/DocSkins';
import { MiniMoth } from '../components/Luna';
import { Icon } from '../components/Icon';
import { setPrefs, usePrefs, getPrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import {
  BANNERS, WISH_GAMES, colourways, toneBase, isEventTier, bannerOpen, wishBanners, canPick, bannerExtras, pityRule, wishHistory, WISH_LOG_MAX, buyFates, fateFor, fateName, fatesOf, MAX_CONS, STD_FATE_NAME, claimDaily, MYTHIC_GRADIENT, RARITY_GRADIENT, MYTHIC_PITY, MYTHIC_SOFT, RARITY_ORDER, equip, exchangeShards, FATE_NAME, FATE_PRICE, FIRST_TEN_PRICE, FRAMES, frameById, itemById, slotOf, SLOTS, wornIn, MAX_LEVEL, pull, PITY,
  RARITY, SHARDS_PER_FATE, TEN_FATE_PRICE, upgradeCost, upgradeFrame, wallet, constellate, consOf,
  bannerMythicals,
  setMythicTarget,
  clearWishStart,
  wishStart,
  isReleased,
} from '../lib/cosmetics';
import type { Banner, BannerId, FateKind, FrameDef, PullResult, Rarity, Slot, WishGame } from '../lib/cosmetics';
import { AccountChip } from './AccountScreen';
import { claimable } from '../lib/progress';
import { useLook } from '../lib/look';
import { saverLevel, useLite, useCalm, useSaverLevel } from '../lib/motion';
import { MOON_SHOP, MOON_PACKS, buyMoon, packBonus, packFirst, DAILY_MS, msClaimedToday, claimDailyMs, WEEK_PACK_COST, WEEK_PACK_DAYS, weekPackDay, weekPackReady, buyWeekPack, claimWeekPack } from '../lib/shop';
import type { MoonItem, MoonPack } from '../lib/shop';
import { MoonstoneIcon } from '../components/Moonstone';
import { FREE_TRACK, PREMIUM_TRACK, PASS_ITEMS, PASS_NAME, PASS_DAYS, PASS_STARTS, PASS_ENDS, PASS_LEVELS, LEVEL_XP, LEVEL_PRICE, PREMIUM_PRICE, PREMIUM_PLUS_PRICE, PLUS_LEVELS, XP_GAME, XP_WIN, TASKS, PERIODS, passState, passLevel, passOpen, claimWaiting, claimLevel, claimAll, buyPremium, buyLevel, trackTotal, checkedIn, passCheckIn, passTrack, taskState, claimTask, claimTasks, tasksReady, periodEnds, shopStart, doubleXpOn, doubleXpSoon, passUpgrade, SEASON, passCarry, clearCarry } from '../lib/pass';
import type { PassTask, Period, Metric } from '../lib/pass';
import type { PassReward as PassRewardT, Track } from '../lib/pass';
import { starLegendaries, starMythicals, starLeft, buyStar, copyState, tradesLeft, tradeForGame, boosts, buyBoost, todaysDeals, dealBought, buyDeal, WHEEL, spunToday, spin, dayEnds, weekEnds, starRound, STAR_LEG_PRICE, STAR_LEG_LIMIT, STAR_MYTH_PRICE, STAR_MYTH_LIMIT, STAR_MYTHS, TRADE_LIMIT, XP_CARD_PRICE, COIN_CARD_PRICE, BOOST_GAMES } from '../lib/shop';
import type { BuyResult, Deal } from '../lib/shop';
import { Group, IOS, IosButton, IosPage, NavBar, Row, Segmented, Sheet, SPRING } from '../components/ios';
import { Still } from '../components/Still';
import { CardPack, CocoonHatch } from '../components/WishOpeners';
import { PhotoBooth } from '../components/PhotoBooth';
import { GiltEdge, SovereignCelebration, SovereignHalo, SovereignText } from '../components/SovereignFx';
import { PassRewardHost, showPassReward } from '../components/PassRewardFx';

/** The wish tiers, for a wish's stars, sounds and reveal; an event tier counts as the wish tier just above it. */
const WISH_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythical'];
const WISH_BASE: Partial<Record<Rarity, Rarity>> = { special: 'epic', eternal: 'legendary', celestial: 'mythical', sovereign: 'mythical' };
const KIND_COLOR: Record<FateKind, string> = { enhanced: '#d9c6ff', standard: '#a8d4ff', moon: '#c6d6ff', lup: '#ffc27a', dusk: '#c9a8ff', ink: '#7fe0cf', lamp: '#ffd27a', luna: '#cfe3ff', lens: '#e8b45a', blood: '#ff5a5a' };
const rank = (r: Rarity) => WISH_ORDER.indexOf(WISH_BASE[r] ?? r);
/** Where a skin sorts in the Closet, every tier included. */
const sortRank = (r: Rarity) => RARITY_ORDER.indexOf(r);

// ------------------------------------------------------------------ icons
/** Enhanced Night's Fate: a crescent moon cradled in a four-pointed star. */
export function FateIcon({ size = 22, kind = 'enhanced' }: { size?: number; kind?: FateKind }) {
  if (kind !== 'enhanced' && kind !== 'standard') return <MoonLupIcon size={size} kind={kind} />;
  const enh = kind === 'enhanced';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className={`shrink-0 ${enh ? 'drop-shadow-[0_0_6px_rgba(170,120,255,0.8)]' : 'drop-shadow-[0_0_5px_rgba(120,190,255,0.7)]'}`}>
      <defs>
        <radialGradient id="fate-g" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#fff6d8" /><stop offset="0.45" stopColor="#c9a2ff" /><stop offset="1" stopColor="#4b1f9a" /></radialGradient>
        <radialGradient id="fate-s" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor="#a8d4ff" /><stop offset="1" stopColor="#1d4a8a" /></radialGradient>
      </defs>
      <path d="M20 1 C21.5 14 26 18.5 39 20 C26 21.5 21.5 26 20 39 C18.5 26 14 21.5 1 20 C14 18.5 18.5 14 20 1 Z" fill={enh ? 'url(#fate-g)' : 'url(#fate-s)'} stroke={enh ? '#2a0f5c' : '#0e2a55'} strokeWidth="1" />
      <path d="M23.5 13.5 A7.5 7.5 0 1 0 23.5 26.5 A6 6 0 1 1 23.5 13.5 Z" fill="#1a0b3a" opacity="0.9" />
    </svg>
  );
}

/** Shards of Moon: a silver-blue crystal holding a crescent. Shards of Lup: an amber crystal holding a magnifying lens. */
function MoonLupIcon({ size, kind }: { size: number; kind: Exclude<FateKind, 'enhanced' | 'standard'> }) {
  if (kind !== 'moon' && kind !== 'lup') return <GameShardIcon size={size} kind={kind} />;
  const moon = kind === 'moon';
  const id = `ml-${kind}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0" style={{ filter: `drop-shadow(0 0 5px ${moon ? 'rgba(160,200,255,0.8)' : 'rgba(255,170,80,0.8)'})` }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {moon ? <><stop offset="0" stopColor="#f4f8ff" /><stop offset="0.5" stopColor="#9fb8e8" /><stop offset="1" stopColor="#3b4f86" /></> : <><stop offset="0" stopColor="#fff1d6" /><stop offset="0.5" stopColor="#f0a646" /><stop offset="1" stopColor="#8a3d0e" /></>}
        </linearGradient>
      </defs>
      <path d="M20 2 L33 13 L28 36 L12 36 L7 13 Z" fill={`url(#${id})`} stroke={moon ? '#1f2c52' : '#5a2508'} strokeWidth="1.2" />
      <path d="M20 2 L20 36 M7 13 L33 13" stroke="#fff" strokeWidth="0.7" opacity="0.45" />
      {moon
        ? <path d="M23 16 A6.5 6.5 0 1 0 23 28 A5 5 0 1 1 23 16 Z" fill="#1a2550" />
        : <><circle cx="18.5" cy="20.5" r="5" fill="none" stroke="#4a1d05" strokeWidth="2" /><path d="M22 24 L26.5 28.5" stroke="#4a1d05" strokeWidth="2.4" strokeLinecap="round" /></>}
    </svg>
  );
}

/** Shards of Dusk (a violet crystal with a folder), Ink (teal, a pen nib) and Lamp (gold, a bulb). */
function GameShardIcon({ size, kind }: { size: number; kind: 'dusk' | 'ink' | 'lamp' | 'luna' | 'lens' | 'blood' }) {
  const c = { dusk: ['#f1e6ff', '#a47aff', '#3b1a7a', '#1f0d45'], ink: ['#e6fff9', '#3fc9b0', '#0d5a50', '#06302a'], lamp: ['#fff6d6', '#f2b134', '#8a5a10', '#4a2e05'], luna: ['#ffffff', '#b8c6ff', '#3a4280', '#1a1f45'], lens: ['#fff6e0', '#e8b45a', '#7a4a12', '#3a2208'], blood: ['#ffe0dc', '#e0242f', '#6a0610', '#2a0206'] }[kind];
  const id = `gs-${kind}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0" style={{ filter: `drop-shadow(0 0 5px ${c[1]}cc)` }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c[0]} /><stop offset="0.5" stopColor={c[1]} /><stop offset="1" stopColor={c[2]} /></linearGradient></defs>
      <path d="M20 2 L33 13 L28 36 L12 36 L7 13 Z" fill={`url(#${id})`} stroke={c[3]} strokeWidth="1.2" />
      <path d="M20 2 L20 36 M7 13 L33 13" stroke="#fff" strokeWidth="0.7" opacity="0.45" />
      {kind === 'dusk' && <><path d="M13 18 h5 l1.5 2 H27 v9 H13 Z" fill={c[3]} /></>}
      {kind === 'ink' && <><path d="M20 15 L25 23 L20 31 L15 23 Z" fill={c[3]} /><circle cx="20" cy="23" r="1.6" fill={c[0]} /></>}
      {kind === 'lamp' && <><circle cx="20" cy="21" r="5" fill={c[3]} /><rect x="17.5" y="26" width="5" height="4" rx="1" fill={c[3]} /></>}
      {kind === 'blood' && <path d="M20 12 C24 18 27 22 27 26 a7 7 0 0 1 -14 0 C13 22 16 18 20 12 Z" fill={c[3]} opacity="0.85" />}
      {kind === 'lens' && <><circle cx="18.5" cy="21" r="5" fill="none" stroke={c[3]} strokeWidth="2.4" /><path d="M22 24.5 L27 29.5" stroke={c[3]} strokeWidth="3" strokeLinecap="round" /></>}
      {kind === 'luna' && <><path d="M20 21 C14 13 9 15 10 20 C11 24 16 23 20 22 C24 23 29 24 30 20 C31 15 26 13 20 21 Z" fill={c[3]} /><path d="M20 22 L20 29" stroke={c[3]} strokeWidth="2" strokeLinecap="round" /></>}
    </svg>
  );
}

function ShardIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className="shrink-0">
      <path d="M10 1 L16 7 L12 19 L5 12 L3 6 Z" fill="#7fe3ff" stroke="#1d5f7a" strokeWidth="1" />
      <path d="M10 1 L12 19 M3 6 L16 7" stroke="#e8fbff" strokeWidth="0.8" opacity="0.7" />
    </svg>
  );
}

function CoinIcon({ size = 18 }: { size?: number }) {
  return <StardustIcon size={size} />;
}

function Count({ icon, n, plus }: { icon: JSX.Element; n: number; plus?: boolean }) {
  return <span className="inline-flex h-8 items-center gap-1.5 rounded-full pl-2 pr-3 text-[15px] font-semibold tabular-nums text-white" style={{ background: 'rgba(118,118,128,0.2)', backdropFilter: 'blur(20px)' }}>{icon}{n.toLocaleString('id-ID')}{plus && <span className="ml-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full text-[13px] leading-none" style={{ background: '#ffd60a', color: '#000' }}>+</span>}</span>;
}

/** What is still to find in a slot: small locked tiles by rarity, instead of a wall of "???" cards. */
function MissingStrip({ items, classic }: { items: FrameDef[]; classic?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const by = [...RARITY_ORDER].reverse().map((r) => [r, items.filter((f) => f.rarity === r)] as const).filter(([, l]) => l.length);
  return (
    <div data-missing className={`mt-5 rounded-[16px] p-3 ${classic ? 'border border-white/10 bg-black/30' : ''}`} style={classic ? undefined : { background: 'rgba(255,255,255,0.04)' }}>
      <button type="button" onClick={() => { sfx.click(); setOpen((v) => !v); }} className="flex w-full items-center justify-between text-left">
        <span className={classic ? "font-['Anton'] text-[14px] uppercase tracking-[0.15em] text-[#c9bfe0]" : 'text-[15px] font-semibold'}>🔒 {t('Still to find')} · {items.length}</span>
        <span className="text-[13px] text-white/60">{open ? t('Hide') : t('Show')}</span>
      </button>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{by.map(([r, l]) => <span key={r} className="text-[12px] font-semibold" style={{ color: RARITY[r].color }}>{t(RARITY[r].name)} {l.length}</span>)}</div>
      {open && by.map(([r, l]) => (
        <div key={r} className="mt-3 flex flex-wrap gap-1.5">
          {l.map((f) => <span key={f.id} data-locked={f.id} className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[13px]" style={{ background: 'rgba(118,118,128,0.14)', boxShadow: `inset 0 0 0 1.5px ${RARITY[r].color}66` }}>🔒</span>)}
        </div>
      ))}
    </div>
  );
}

/** Your face wearing a frame, at a given star level. A Sovereign item is shown in its court of light. */
function Preview(p: { previewCons?: number; frame?: FrameDef; level?: number; size?: number; plain?: boolean }) {
  const inner = <PreviewInner {...p} />;
  return p.frame?.rarity === 'sovereign' && !p.plain ? <SovereignHalo size={p.size ?? 72}>{inner}</SovereignHalo> : inner;
}
function PreviewInner({ frame, level = 1, size = 72, previewCons }: { previewCons?: number; frame?: FrameDef; level?: number; size?: number }) {
  const prefs = usePrefs();
  if (frame && slotOf(frame) === 'card') return <div className="flex items-center justify-center" style={{ width: size, height: size }}><MiniCard def={frame} size={size} /></div>;
  if (frame?.moth) return <div className="flex items-center justify-center" style={{ width: size, height: size }}><MiniMoth def={frame} size={size} /></div>;
  if (frame?.doc) return <div className="flex items-center justify-center" style={{ width: size, height: size }}><MiniDoc def={frame} size={size} /></div>;
  if (frame?.clue) return <div className="flex items-center justify-center" style={{ width: size, height: size }}><MiniClue def={frame} size={size} /></div>;
  if (frame?.board) return <div className="flex items-center justify-center" style={{ width: size, height: size }}><MiniBoard def={frame} size={size * 0.92} /></div>;
  if (frame && slotOf(frame) === 'polaroid') return <div className="flex items-center justify-center" style={{ width: size, height: size }}><MiniPolaroid def={frame} size={size} /></div>;
  return (
    <div data-skin={size} className="relative" style={{ width: size, height: size }}>
      <Avatar index={prefs.avatar} photo={prefs.photo} size={size} ring={false} round={frame?.round} />
      {frame && <FrameRing def={frame} size={size} level={level} cons={previewCons ?? consOf(frame.id)} />}
    </div>
  );
}

// -------------------------------------------------------------- the cinematic
/** In the wish cinematic a Mythical burns crimson, like the reference: red star, red flash, red name. */
const CRIMSON = '#f05a6e';
const tierColor = (r: Rarity) => (r === 'common' ? '#ffffff' : r === 'mythical' ? CRIMSON : RARITY[r].color);
const tierBg = (r: Rarity) => (r === 'mythical' ? 'radial-gradient(circle at 50% 45%, #ff6a7e, #b0001c 50%, #3a0008)' : r === 'common' ? '#d8d4cc' : RARITY[r].color);

/** Four long rays with curved (concave) sides: the sparkle from the wish videos. */
export const STAR4 = 'M50 0 C53.5 36 64 46.5 100 50 C64 53.5 53.5 64 50 100 C46.5 64 36 53.5 0 50 C36 46.5 46.5 36 50 0 Z';

/** The wish star: a curved sparkle, with a smaller one turned 45° behind it (eight points in all). */
function Star8({ rarity, size, glow = true, ghost = true }: { rarity: Rarity; size: number; glow?: boolean; ghost?: boolean }) {
  const id = useMemo(() => `s8-${Math.random().toString(36).slice(2, 8)}`, []);
  const c = tierColor(rarity);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden style={glow ? { filter: `drop-shadow(0 0 ${size * 0.05}px ${c}) drop-shadow(0 0 ${size * 0.16}px ${c})`, overflow: 'visible' } : { overflow: 'visible' }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd0d8" /><stop offset="0.45" stopColor="#f05a6e" /><stop offset="1" stopColor="#b3102a" /></linearGradient>
      </defs>
      {ghost && <path d={STAR4} transform="rotate(45 50 50) translate(50 50) scale(0.62) translate(-50 -50)" fill={rarity === 'common' ? '#ffd6de' : '#ffffff'} opacity="0.75" />}
      <path d={STAR4} fill={rarity === 'mythical' ? `url(#${id})` : c} />
      <circle cx="50" cy="50" r="3.5" fill="#fff" opacity="0.95" />
    </svg>
  );
}

/** Spins in quarter turns that speed up and slow down (an eased curve), never at a flat speed. */
function CurveSpin({ children, period = 1.15, delay = 0 }: { children: ReactNode; period?: number; delay?: number }) {
  // turns a quarter at a time on a soft in-out curve (the "curve" in the spin), run by the compositor so it never stutters
  return <div className="wish-curve" style={{ animationDuration: `${period * 1.9}s`, animationDelay: `${delay}s` }}>{children}</div>;
}

type WishStage = 'summon' | 'meteor' | 'orbit' | 'climb' | 'name' | 'item' | 'summary';

/** Two layers of stars that move at different speeds as the "camera" moves, so the sky has depth. */
function Sky({ stage }: { stage: WishStage }) {
  const far = useMemo(() => Array.from({ length: 70 }, (_, k) => ({ l: (k * 37.7) % 100, t: (k * 61.3) % 100, s: k % 9 === 0 ? 2.5 : 1.2, d: 2 + (k % 5), dl: (k % 7) * 0.3 })), []);
  const near = useMemo(() => Array.from({ length: 26 }, (_, k) => ({ l: (k * 53.1 + 11) % 100, t: (k * 29.7 + 7) % 100, s: 2 + (k % 3), d: 1.6 + (k % 4) * 0.5, dl: (k % 5) * 0.2 })), []);
  const move: Record<WishStage, { far: TargetAndTransition; near: TargetAndTransition; t: Transition }> = {
    summon: { far: { y: [90, 40], scale: 1.05 }, near: { y: [220, 120], scale: 1.15 }, t: { duration: 1.3, ease: [0.45, 0, 0.25, 1] } },
    meteor: { far: { x: [30, -10], y: [30, 6], rotate: [-2, 0.5], scale: 1.05 }, near: { x: [90, -30], y: [-50, 18], rotate: [-3, 1], scale: 1.12 }, t: { duration: 1.8, ease: [0.45, 0.05, 0.25, 1] } },
    orbit: { far: { x: -10, y: 6, rotate: [0.5, 3], scale: [1.05, 1.1] }, near: { x: -30, y: 18, rotate: [1, 6], scale: [1.12, 1.3] }, t: { duration: 2.6, ease: [0.45, 0.05, 0.25, 1] } },
    climb: { far: { x: 0, y: 0, rotate: 0, scale: [1.1, 1.18] }, near: { x: 0, y: 0, rotate: 0, scale: [1.3, 1.7] }, t: { duration: 4.5, ease: [0.45, 0.05, 0.25, 1] } },
    name: { far: { x: 0, y: 0, rotate: [0, -1], scale: [1.18, 1.08] }, near: { x: 0, y: 0, rotate: [0, -2], scale: [1.7, 1.2] }, t: { duration: 1.6, ease: [0.16, 1, 0.3, 1] } },
    item: { far: {}, near: {}, t: {} },
    summary: { far: {}, near: {}, t: {} }
  };
  const m = move[stage];
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 50% at 30% 30%, rgba(80,60,160,0.25), transparent 70%), radial-gradient(50% 40% at 75% 70%, rgba(40,120,160,0.2), transparent 70%), #04040a' }} />
      <motion.div className="absolute -inset-[20%]" animate={m.far} transition={m.t}>
        {far.map((p, k) => <span key={k} className="skin-star" style={{ left: `${p.l}%`, top: `${p.t}%`, width: p.s, height: p.s, background: '#fff', animationDuration: `${p.d}s`, animationDelay: `${p.dl}s` }} />)}
      </motion.div>
      <motion.div className="absolute -inset-[20%]" animate={m.near} transition={m.t}>
        {near.map((p, k) => <span key={k} className="skin-star" style={{ left: `${p.l}%`, top: `${p.t}%`, width: p.s, height: p.s, background: '#dfe8ff', animationDuration: `${p.d}s`, animationDelay: `${p.dl}s` }} />)}
      </motion.div>
    </>
  );
}

/** A shooting star that bends along a curve (a sampled Bézier), its tail always pointing back along the path. */
function Comet({ k, total, tint = '#ffffff' }: { k: number; total: number; tint?: string }) {
  const path = useMemo(() => {
    const W = typeof window !== 'undefined' ? window.innerWidth : 400;
    const H = typeof window !== 'undefined' ? window.innerHeight : 800;
    const p0 = { x: W * (1.15 + k * 0.08), y: -H * 0.12 + k * H * 0.08 };
    const p1 = { x: W * (0.95 - k * 0.15), y: H * (0.62 + k * 0.06) };
    const p2 = { x: W * 0.5, y: H * 0.5 };
    const N = 28;
    const xs: number[] = [], ys: number[] = [], rs: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const x = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
      const y = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
      const dx = 2 * (1 - u) * (p1.x - p0.x) + 2 * u * (p2.x - p1.x);
      const dy = 2 * (1 - u) * (p1.y - p0.y) + 2 * u * (p2.y - p1.y);
      xs.push(x); ys.push(y); rs.push((Math.atan2(dy, dx) * 180) / Math.PI);
    }
    return { xs, ys, rs };
  }, [k]);
  return (
    <motion.div className="absolute left-0 top-0 h-0 w-0" style={{ transformOrigin: '0 0' }} initial={{ x: path.xs[0], y: path.ys[0], rotate: path.rs[0], opacity: 0 }} animate={{ x: path.xs, y: path.ys, rotate: path.rs, opacity: [0, 1, 1, total > 1 ? 0.9 : 1] }} transition={{ duration: 1.35, delay: k * 0.14, ease: [0.45, 0, 0.25, 1] }}>
      <span className="absolute right-0 top-[-2px] h-[4px] w-[42vmax] rounded-full" style={{ background: `linear-gradient(90deg, transparent, ${tint}88 55%, #fff)`, boxShadow: `0 0 16px 3px ${tint}aa` }} />
      <span className="absolute right-0 top-[-0.5px] h-[1px] w-[26vmax] rounded-full bg-white/80" />
      <span className="absolute -left-[8px] -top-[8px] h-[16px] w-[16px] rounded-full bg-white" style={{ boxShadow: `0 0 18px 8px ${tint}, 0 0 40px 14px ${tint}88` }} />
    </motion.div>
  );
}

/** Speed lines rushing out of the centre while the star climbs: the camera is flying into it. */
function Warp({ color }: { color: string }) {
  const lines = useMemo(() => Array.from({ length: 28 }, (_, k) => ({ a: (k / 28) * 360 + (k % 3) * 4, d: 0.55 + (k % 5) * 0.12, dl: (k % 7) * 0.09, w: 1 + (k % 3) })), []);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      {lines.map((l, k) => (
        <div key={k} className="absolute h-0 w-0" style={{ transform: `rotate(${l.a}deg)` }}>
          <span className="wish-warp absolute left-0 top-0 block rounded-full" style={{ height: l.w, width: 90, background: `linear-gradient(90deg, transparent, ${color})`, animationDuration: `${l.d * 1.3}s`, animationDelay: `${l.dl}s` }} />
        </div>
      ))}
    </div>
  );
}

/** The Fates you spent rise from below in a spiral and are flung up into the night. */
function Summon({ count, kind }: { count: number; kind: FateKind }) {
  const n = Math.min(count, 10);
  return (
    <div className="absolute inset-0">
      <motion.div className="absolute bottom-[-20%] left-1/2 h-[60vh] w-[120vw] rounded-[50%]" style={{ x: '-50%', background: 'radial-gradient(closest-side, rgba(170,140,255,0.55), rgba(90,60,200,0.18) 55%, transparent)' }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: [0, 1, 0.4], scale: [0.6, 1, 1.2] }} transition={{ duration: 1.25 }} />
      {Array.from({ length: n }, (_, k) => {
        const a = (k / n) * Math.PI * 2;
        const r1 = n > 1 ? 70 : 0;
        return (
          <motion.div key={k} className="absolute left-1/2 top-[78%]" initial={{ x: 0, y: 40, opacity: 0, scale: 0.4 }} animate={{ x: [0, Math.cos(a) * r1, Math.cos(a + 2) * r1 * 0.5, 0], y: [40, -40 + Math.sin(a) * r1 * 0.4, -160 + Math.sin(a + 2) * 30, -900], opacity: [0, 1, 1, 0], scale: [0.4, 1, 0.9, 0.3] }} transition={{ duration: 1.25, delay: k * 0.03, times: [0, 0.35, 0.7, 1], ease: [0.45, 0, 0.55, 1] }}>
            <div style={{ transform: 'translate(-50%, -50%)' }}><FateIcon size={n > 1 ? 30 : 54} kind={kind} /></div>
          </motion.div>
        );
      })}
      <motion.div className="absolute left-1/2 top-0 h-full w-[3px] bg-white" style={{ x: '-50%', boxShadow: '0 0 24px 8px rgba(200,180,255,0.7)' }} initial={{ scaleY: 0, opacity: 0, originY: 1 }} animate={{ scaleY: [0, 1], opacity: [0, 1, 0] }} transition={{ duration: 0.5, delay: 0.85 }} />
    </div>
  );
}

/** Soft out-of-focus lights drifting in front of the camera: depth. */
function Bokeh({ color }: { color: string }) {
  const dots = useMemo(() => Array.from({ length: 9 }, (_, k) => ({ l: (k * 37 + 5) % 100, t: (k * 53 + 15) % 100, s: 40 + (k % 4) * 30, d: 6 + (k % 3) * 2 })), []);
  return (
    <div className="pointer-events-none absolute -inset-[10%]">
      {dots.map((b, k) => <span key={k} className="wish-drift absolute rounded-full" style={{ left: `${b.l}%`, top: `${b.t}%`, width: b.s, height: b.s, background: `radial-gradient(circle, ${k % 2 ? color : '#ffffff'}40, transparent 65%)`, animationDuration: `${b.d * 1.4}s`, animationDirection: k % 2 ? 'alternate-reverse' : 'alternate' }} />)}
    </div>
  );
}

/** A column of light falling on a Legendary or Mythical as it appears. */
function Pillar({ color }: { color: string }) {
  return (
    <>
      <motion.div className="pointer-events-none absolute left-1/2 top-0 h-[60%] w-40" style={{ x: '-50%', background: `linear-gradient(180deg, transparent, ${color}55 40%, ${color}aa 85%, transparent)`, WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 35%, #000 65%, transparent)', maskImage: 'linear-gradient(90deg, transparent, #000 35%, #000 65%, transparent)' }} initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: [0, 1.4, 1], opacity: [0, 1, 0.7] }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
      <motion.div className="pointer-events-none absolute left-1/2 top-[42%] h-10 w-[70vw]" style={{ x: '-50%', y: '60px', background: `radial-gradient(closest-side, ${color}aa, transparent)` }} initial={{ scaleX: 0.2, opacity: 0 }} animate={{ scaleX: [0.2, 1.3, 1], opacity: [0, 1, 0.5] }} transition={{ duration: 0.8, delay: 0.25 }} />
    </>
  );
}

/** Sparks thrown out from the item, more of them for rarer ones. */
function Sparkburst({ color, n }: { color: string; n: number }) {
  const parts = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
    const d = 110 + Math.random() * 160;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, s: 2 + Math.random() * 4, dl: 0.1 + Math.random() * 0.15 };
  }), [n]);
  return (
    <div className="pointer-events-none absolute left-1/2 top-[42%]">
      {parts.map((p, i) => <motion.span key={i} className="absolute rounded-full" style={{ width: p.s, height: p.s, background: i % 3 ? color : '#fff', boxShadow: `0 0 8px ${color}` }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: p.x, y: p.y + 30, opacity: 0 }} transition={{ duration: 1.3, delay: p.dl, ease: [0.1, 0.8, 0.3, 1] }} />)}
    </div>
  );
}

/** Crimson lightning forking across the screen at random moments. */
function Lightning({ count = 6 }: { count?: number }) {
  const bolts = useMemo(() => Array.from({ length: count }, (_, k) => {
    let x = 10 + Math.random() * 80, y = -5;
    const pts = [`${x},${y}`];
    while (y < 105) { x += (Math.random() - 0.5) * 16; y += 6 + Math.random() * 10; pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
    return { d: `M${pts.join(' L')}`, delay: Math.random() * 1.6, every: 1.4 + Math.random() * 2.2, w: 0.5 + Math.random() * 0.8, k };
  }), [count]);
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {bolts.map((b) => (
        <motion.g key={b.k} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.35, 0.9, 0] }} transition={{ duration: 0.5, delay: b.delay, repeat: Infinity, repeatDelay: b.every * 1.8, times: [0, 0.15, 0.35, 0.5, 1] }}>
          <path d={b.d} fill="none" stroke="#ff2a44" strokeWidth={b.w * 7} strokeOpacity={0.22} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={b.d} fill="none" stroke={b.k % 3 ? '#ff3a52' : '#ffffff'} strokeWidth={b.w} vectorEffect="non-scaling-stroke" />
        </motion.g>
      ))}
    </svg>
  );
}

/** The screen cracks open from the centre in red light. */
function CrackOverlay() {
  const cracks = useMemo(() => Array.from({ length: 11 }, (_, k) => {
    const a = (k / 11) * Math.PI * 2 + Math.random() * 0.3;
    let x = 50, y = 50;
    const pts = ['50,50'];
    for (let i = 0; i < 5; i++) { const r = 9 + i * 10; x = 50 + Math.cos(a + (Math.random() - 0.5) * 0.35) * r; y = 50 + Math.sin(a + (Math.random() - 0.5) * 0.35) * r * 1.6; pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
    return `M${pts.join(' L')}`;
  }), []);
  return (
    <svg className="pointer-events-none absolute -inset-[10%] h-[120%] w-[120%]" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {cracks.map((d, k) => (
        <motion.path key={k} d={d} fill="none" stroke="#ffd0d8" strokeWidth="1.4" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: [1, 1, 0] }} transition={{ pathLength: { duration: 0.35, delay: k * 0.015, ease: 'easeOut' }, opacity: { duration: 1.6, times: [0, 0.6, 1] } }} />
      ))}
    </svg>
  );
}

/** A turning ring of runes: MYTHICAL written round a circle, with a second ring of ticks turning the other way. */
function RuneRing({ size = 320 }: { size?: number }) {
  const id = useMemo(() => `rr-${Math.random().toString(36).slice(2, 8)}`, []);
  return (
    <svg width={size} height={size} viewBox="-100 -100 200 200" aria-hidden style={{ overflow: 'visible' }}>
      <circle r="92" fill="none" stroke="#ff2a44" strokeWidth="6" opacity="0.12" />
      <defs><path id={id} d="M-80 0 A80 80 0 1 1 80 0 A80 80 0 1 1 -80 0" /></defs>
      <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="30s" repeatCount="indefinite" />
        <circle r="92" fill="none" stroke="#ff3a52" strokeWidth="0.8" opacity="0.7" />
        <text fontSize="11" fill="#ffb3c0" letterSpacing="5.5" fontFamily="Georgia, serif"><textPath href={`#${id}`}>MYTHICAL ✦ ABSOLUTE ✦ MYTHICAL ✦ ABSOLUTE ✦ MYTHICAL ✦ ABSOLUTE ✦</textPath></text>
      </g>
      <g><animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="22s" repeatCount="indefinite" />
        {Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; const r1 = i % 4 ? 66 : 60; return <line key={i} x1={Math.cos(a) * r1} y1={Math.sin(a) * r1} x2={Math.cos(a) * 70} y2={Math.sin(a) * 70} stroke="#ff8a9a" strokeWidth={i % 4 ? 0.6 : 1.4} />; })}
        <circle r="70" fill="none" stroke="#ff3a52" strokeWidth="0.6" strokeDasharray="2 4" />
      </g>
    </svg>
  );
}

/** Embers rising forever behind a Mythical. */
function Embers() {
  const e = useMemo(() => Array.from({ length: 22 }, (_, k) => ({ l: (k * 29 + 3) % 100, s: 2 + (k % 4), d: 4 + (k % 5) * 0.8, dl: -((k * 0.61) % 4) })), []);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {e.map((p, k) => <span key={k} className={`${k % 2 ? 'wish-ember-l' : 'wish-ember-r'} absolute bottom-0 rounded-full`} style={{ left: `${p.l}%`, width: p.s, height: p.s, background: k % 3 ? '#ff3a52' : '#ffd0d8', boxShadow: '0 0 6px #ff2a44', animationDuration: `${p.d}s`, animationDelay: `${p.dl}s` }} />)}
    </div>
  );
}

/** The title split into red and cyan ghosts that shiver apart, like a lens that can't hold it. */
function ChromaTitle({ text }: { text: string }) {
  const cls = "pointer-events-none absolute inset-x-0 top-0 font-['Anton'] text-[clamp(3.2rem,15vw,7rem)] leading-none mix-blend-screen";
  const st = { fontFamily: "Georgia, 'Times New Roman', serif", fontWeight: 400 } as const;
  return (
    <>
      <motion.div className={cls} style={{ ...st, color: '#ff0033' }} initial={{ x: -14, opacity: 0.9 }} animate={{ x: [-14, 4, -2, 0], opacity: [0.9, 0.7, 0.5, 0.35] }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>{text}</motion.div>
      <motion.div className={cls} style={{ ...st, color: '#00e5ff' }} initial={{ x: 14, opacity: 0.6 }} animate={{ x: [14, -4, 2, 0], opacity: [0.6, 0.4, 0.25, 0.15] }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>{text}</motion.div>
    </>
  );
}

/** Each stage's camera: where it starts, where it glides to, and on which curve. */
const SMOOTH: [number, number, number, number] = [0.45, 0.05, 0.25, 1];
const CAMERA_START: Target = { x: 0, y: 60, rotate: 0, scale: 1.15 };
const CAMERA: Record<WishStage, { animate: TargetAndTransition; transition: Transition }> = {
  summon: { animate: { x: 0, y: 30, rotate: 0, scale: 1.05 }, transition: { duration: 1.3, ease: SMOOTH } },
  meteor: { animate: { x: -6, y: 4, rotate: 0.6, scale: 1 }, transition: { duration: 1.8, ease: SMOOTH } },
  orbit: { animate: { x: 0, y: 0, rotate: 3, scale: 1.18 }, transition: { duration: 2.6, ease: SMOOTH } },
  climb: { animate: { x: 0, y: 0, rotate: 0, scale: 1.08 }, transition: { duration: 1.6, ease: SMOOTH } },
  name: { animate: { x: 0, y: 0, rotate: 0, scale: 1 }, transition: { duration: 1.6, ease: SMOOTH } },
  item: { animate: { x: 0, y: 0, rotate: 0, scale: 1 }, transition: { duration: 1.2, ease: SMOOTH } },
  summary: { animate: {}, transition: {} }
};

/**
 * The pull:
 *  1. shooting stars cross the night,
 *  2. (ten pulls) one star in the middle, nine circling it faster and faster, then they collapse into it,
 *  3. the star climbs tier by tier, flashing each tier's colour, until it reaches the best one pulled,
 *  4. the rarity is named, then each item is shown on its own, and a ten-pull ends on a summary.
 */
/** The wish: the full show, or in lite mode (Battery saver on) the results at once. */
function WishCinematic(props: { results: PullResult[]; onClose: () => void; kind?: FateKind }) {
  // frames still go to the photo booth on the saver, in its light 2D version
  const frames = props.results.every((r) => slotOf(r.frame) === 'frame');
  return useLite() && !frames ? <WishSimple results={props.results} onClose={props.onClose} /> : <WishShow {...props} />;
}

/** Lite mode's wish: no stars, comets or openers, just what came out, best first, and OK. */
function WishSimple({ results, onClose }: { results: PullResult[]; onClose: () => void }) {
  const coverRef = useRef<HTMLDivElement>(null);
  useCover(coverRef, 0);
  // in the order they were pulled, not sorted: a Mythical on the 4th pull shows 4th
  const order = results;
  const best = results.reduce<Rarity>((b, r) => (rank(r.frame.rarity) > rank(b) ? r.frame.rarity : b), 'common');
  const one = order.length === 1;
  useEffect(() => { sfx.wishItem(rank(best)); }, []);
  return (
    <div ref={coverRef} className="fixed inset-0 z-[70] overflow-y-auto bg-[#07060b] text-white" style={{ background: `radial-gradient(70% 45% at 50% 25%, ${tierColor(best)}26, #07060b 75%)` }}>
      <div className="flex min-h-full flex-col items-center justify-center px-3 py-8 text-center">
        <div className="font-['Anton'] text-[clamp(2rem,9vw,3.4rem)] uppercase leading-none"><RarityName r={best} /></div>
        <div className="mt-1 text-[18px] tracking-[0.3em]" style={{ color: tierColor(best) }}>{'★'.repeat(rank(best) + 2)}</div>
        <div className={one ? 'mt-6 flex justify-center' : 'mt-6 grid w-full max-w-3xl grid-cols-5 gap-2'}>
          {order.map((r, k) => {
            const c = tierColor(r.frame.rarity);
            return (
              <div key={k} data-wish-result className={`flex flex-col items-center rounded-[8px] border pb-1.5 pt-3 ${one ? 'w-60 px-3 pb-4' : ''}`} style={{ borderColor: c, background: `linear-gradient(180deg, ${c}2e, #0b0810 70%)` }}>
                <Preview frame={r.frame} size={one ? 150 : 40} />
                <div className={`${one ? 'mt-3 text-[16px]' : 'mt-2 text-[9px]'} leading-none`} style={{ color: c }}>{'★'.repeat(rank(r.frame.rarity) + 2)}</div>
                <div className={`mt-1 w-full truncate px-1 ${one ? "font-['Anton'] text-[24px] uppercase" : 'text-[10px] text-white/85'}`}>{t(r.frame.name)}</div>
                {one && <div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-white/70"><RarityName r={r.frame.rarity} /> · {t(ITEM_LABEL[slotOf(r.frame)])}</div>}
                <div className={one ? 'mt-3 text-[13px]' : 'mt-0.5 text-[10px]'}>
                  {r.stella ? <span className="font-bold text-[#ffe08a]">✦ {t('+1 Stella')}</span>
                    : r.duplicate ? <span className="inline-flex items-center gap-0.5 text-[#7fe3ff]"><ShardIcon size={one ? 14 : 11} />{one ? ` ${t('Duplicate → +{n} shards', { n: r.refund })}` : `+${r.refund}`}</span>
                    : <span className="font-bold uppercase text-[#ff6b5e]">{t('New!')}</span>}
                </div>
              </div>
            );
          })}
        </div>
        {order.some((r) => r.lost) && <div className="mt-4 max-w-sm text-[12px] uppercase tracking-[0.2em] text-[#ffb3c0]">{t('Lost the 50/50. Your next Mythical here is guaranteed to be a featured one.')}</div>}
        {order.some((r) => r.stella) && <div className="mt-3 max-w-xs text-[12px] text-white/70">{t('Open the Closet and tap ✦ to light the next star of this constellation.')}</div>}
        <button type="button" onClick={() => { sfx.click(); onClose(); }} className="mt-6 rounded-[10px] bg-[#efe9df] px-8 py-2.5 font-['Anton'] text-[18px] uppercase text-[#1c1816]">{t('OK')}</button>
      </div>
    </div>
  );
}

function WishShow({ results, onClose, kind = 'enhanced' }: { results: PullResult[]; onClose: () => void; kind?: FateKind }) {
  const coverRef = useRef<HTMLDivElement>(null);
  useCover(coverRef);
  const best = results.reduce<Rarity>((b, r) => (rank(r.frame.rarity) > rank(b) ? r.frame.rarity : b), 'common');
  const ten = results.length > 1;
  const steps = WISH_ORDER.slice(1, rank(best) + 1); // tiers to climb through after white
  // shown one by one in the order they were pulled, so the good one can come at any point (not saved for last)
  const order = results;
  const [stage, setStage] = useState<WishStage>('summon');
  // Mafia cards open from a pack, Luna skins rise with the moon; everything else gets the star show
  const opener = results.every((r) => slotOf(r.frame) === 'card') ? 'pack' : results.every((r) => slotOf(r.frame) === 'moth') ? 'moon' : results.every((r) => slotOf(r.frame) === 'frame') ? 'booth' : null;
  const [opening, setOpening] = useState(!!opener);
  const hint = rank(best) >= 2 ? tierColor(best) : '#ffffff'; // the lead comet already glows a little in the best colour
  const [tier, setTier] = useState<Rarity>('common');
  const [hush, setHush] = useState(false);
  const [crack, setCrack] = useState(false);
  const [i, setI] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (opening) return;
    if (stage === 'summon') { sfx.wishOrbit(); later(1250, () => setStage('meteor')); }
    if (stage === 'meteor') { sfx.wishMeteor(); later(1500, () => setStage(ten ? 'orbit' : 'climb')); }
    if (stage === 'orbit') { sfx.wishOrbit(); later(2100, () => sfx.wishMerge()); later(2300, () => setStage('climb')); }
    if (stage === 'climb') {
      setTier('common');
      setHush(false);
      setCrack(false);
      const PAUSE = 1700; // the climb seems to stop at gold... then it breaks
      steps.forEach((r, k) => {
        const at = 700 + k * 950 + (r === 'mythical' ? PAUSE : 0);
        if (r === 'mythical') {
          later(at - PAUSE + 500, () => { setHush(true); sfx.wishStep(0); });
          later(at - PAUSE + 1150, () => sfx.wishStep(1));
          later(at, () => { setHush(false); setCrack(true); setTier(r); sfx.wishMerge(); sfx.wishFanfare(4); });
        } else later(at, () => { setTier(r); sfx.wishStep(k); });
      });
      later(700 + steps.length * 950 + 500 + (best === 'mythical' ? PAUSE + 900 : 0), () => setStage('name'));
    }
    if (stage === 'name') {
      if (best === 'mythical') { sfx.wishStep(3); later(1700, () => sfx.wishMerge()); later(1950, () => sfx.wishFanfare(4)); later(5200, () => setStage('item')); }
      else { sfx.wishFanfare(rank(best)); later(2200, () => setStage('item')); }
    }
  }, [stage, opening]);

  // A Mythical gets its own trailer before it is shown.
  const [teased, setTeased] = useState<number[]>([]);
  const teaser = stage === 'item' && !!order[i] && order[i].frame.rarity === 'mythical' && !teased.includes(i);
  const endTeaser = () => setTeased((v) => (v.includes(i) ? v : [...v, i]));

  useEffect(() => {
    if (stage !== 'item' || !order[i] || teaser) return;
    const r = order[i];
    sfx.wishItem(rank(r.frame.rarity));
    // the fanfare already played when the star turned mythical: only a soft swell here
    if (r.frame.rarity === 'mythical') sfx.wishMerge();
    if (r.stella) setTimeout(() => sfx.wishStep(3), 800);
  }, [stage, i, teaser]);

  const next = () => {
    if (stage === 'summary') return;
    if (teaser) { endTeaser(); return; }
    if (stage !== 'item') { setStage('item'); return; }
    if (i + 1 < order.length) setI(i + 1);
    else if (ten) setStage('summary');
    else onClose();
  };
  const skip = () => { setOpening(false); ten ? setStage('summary') : onClose(); };
  const cur = order[i];

  return (
    <motion.div ref={coverRef} data-live className="fixed inset-0 z-[70] overflow-hidden bg-black text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={next}>
      {opening && (
        <div className="absolute inset-0 z-10">
          {opener === 'booth' ? <PhotoBooth onDone={onClose} flat={saverLevel() >= 4}
            photos={results.map((r, k) => ({ // in the order they were pulled (the tour reveals them as they came)
              key: k,
              rank: rank(r.frame.rarity),
              mythic: r.frame.rarity === 'mythical',
              color: tierColor(r.frame.rarity),
              name: t(r.frame.name),
              face: (s: number) => <span className="relative flex items-center justify-center" style={{ width: s, height: s }}><Avatar index={getPrefs().avatar} photo={getPrefs().photo} frame={r.frame.id} size={s} ring={false} round={r.frame.round} /></span>,
              badge: r.stella ? <span className="text-[13px] font-bold text-[#ffe08a]">✦ {t('+1 Stella')}</span>
                : r.duplicate ? <span className="inline-flex items-center gap-2 rounded-full border border-[#7fe3ff]/50 bg-[#7fe3ff]/10 px-3 py-1 text-[13px]"><ShardIcon /> {t('Duplicate → +{n} shards', { n: r.refund })}</span>
                : <span className="rounded-full bg-[#d01f1f] px-3 py-1 text-[12px] font-bold uppercase tracking-wider">{t('New!')}</span>
            }))} />
          : opener === 'pack' ? <CardPack color={tierColor(best)} rare={rank(best) >= 3} onDone={onClose}
            mythicFx={<>
              <MythicBurst quiet limited={results.some((r) => r.frame.rarity === 'mythical' && r.frame.pool === 'limited')} />
              <Embers />
              <div className="absolute left-1/2 top-1/2" style={{ transform: 'translate(-50%, -50%)' }}><RuneRing size={Math.min(520, Math.round(window.innerHeight * 0.75))} /></div>
              <motion.div className="absolute inset-x-0 top-[8%] text-center font-serif text-[clamp(1rem,4.5vw,1.6rem)] italic tracking-[0.08em] text-[#ffd0d8]" initial={{ opacity: 0, scaleX: 1.3 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ delay: 0.4, duration: 0.8 }}>{t('The Absolute Mythical.')}</motion.div>
            </>}
            cards={order.map((r, k) => ({
              key: k,
              color: tierColor(r.frame.rarity),
              rank: rank(r.frame.rarity),
              mythic: r.frame.rarity === 'mythical',
              face: (h: number) => <MiniCard def={r.frame} size={h} />,
              caption: (
                <div className="flex flex-col items-center">
                  <div className="text-[18px] tracking-[0.3em]" style={{ color: tierColor(r.frame.rarity) }}>{'★'.repeat(rank(r.frame.rarity) + 2)}</div>
                  <div className="font-['Anton'] text-[26px] uppercase leading-none tracking-wide">{t(r.frame.name)}</div>
                  <div className="mt-2">
                    {r.stella ? <span className="text-[13px] font-bold text-[#ffe08a]">✦ {t('+1 Stella')}</span>
                      : r.duplicate ? <span className="inline-flex items-center gap-2 rounded-full border border-[#7fe3ff]/50 bg-[#7fe3ff]/10 px-3 py-1 text-[13px]"><ShardIcon /> {t('Duplicate → +{n} shards', { n: r.refund })}</span>
                      : <span className="rounded-full bg-[#d01f1f] px-3 py-1 text-[12px] font-bold uppercase tracking-wider">{t('New!')}</span>}
                  </div>
                </div>
              )
            }))} />
            : <CocoonHatch color={tierColor(best)} mythic={best === 'mythical'} hero={(() => { const f = results.reduce((b, r) => (rank(r.frame.rarity) > rank(b.frame.rarity) ? r : b), results[0]).frame; return <MiniMoth def={f} size={Math.min(160, Math.round(window.innerWidth * 0.36))} />; })()} onDone={() => { setOpening(false); setStage('item'); }} />}
        </div>
      )}
      {stage !== 'summary' && stage !== 'item' && <Sky stage={stage} />}
      {stage !== 'summary' && (
        <button type="button" onClick={(e) => { e.stopPropagation(); skip(); }} className="absolute right-4 top-4 z-20 rounded-full border border-white/25 bg-black/40 px-4 py-1.5 text-[12px] uppercase tracking-[0.2em] text-white/80">{t('Skip')} ▸▸</button>
      )}

      <div className="absolute inset-0">
      <motion.div className="absolute inset-0" style={{ willChange: 'transform' }} initial={CAMERA_START} animate={CAMERA[stage].animate} transition={CAMERA[stage].transition}>
      <AnimatePresence>
      <motion.div key={`st-${stage}`} className="absolute inset-0" initial={{ opacity: stage === 'summon' ? 1 : 0, scale: stage === 'summon' ? 1 : 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}>

      {stage === 'summon' && <Summon count={ten ? 10 : 1} kind={kind} />}
      {stage === 'meteor' && (
        <>
          {Array.from({ length: ten ? 3 : 1 }, (_, k) => <Comet key={k} k={k} total={ten ? 3 : 1} tint={k === 0 ? hint : '#ffffff'} />)}
          <motion.div className="absolute left-1/2 top-1/2 h-40 w-40 rounded-full" style={{ x: '-50%', y: '-50%', background: `radial-gradient(circle, #ffffff, ${hint}99 30%, rgba(255,255,255,0) 62%)` }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 0, 1.4], opacity: [0, 0, 1] }} transition={{ duration: 1.55, times: [0, 0.8, 1] }} />
        </>
      )}

      {stage === 'orbit' && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: 800 }}>
          <motion.div className="absolute" animate={{ scale: [0.4, 0.8, 0.8, 1.3], opacity: [0, 1, 1, 1] }} transition={{ duration: 2.3, times: [0, 0.2, 0.85, 1] }}><CurveSpin period={0.9}><Star8 rarity="common" size={130} /></CurveSpin></motion.div>
          <motion.div className="absolute h-0 w-0" style={{ transformStyle: 'preserve-3d' }} initial={{ rotateX: 64 }} animate={{ rotateX: [64, 58, 0] }} transition={{ duration: 2.3, times: [0, 0.7, 1], ease: [0.7, 0, 0.3, 1] }}>
          <motion.div className="absolute h-0 w-0" style={{ transformStyle: 'preserve-3d' }} animate={{ rotate: [0, 540] }} transition={{ duration: 2.3, ease: [0.45, 0.05, 0.55, 0.95] }}>
            {Array.from({ length: 9 }, (_, k) => {
              const a = (k / 9) * Math.PI * 2;
              return (
                <motion.div key={k} className="absolute" style={{ left: 0, top: 0 }} initial={{ x: Math.cos(a) * 30 - 18, y: Math.sin(a) * 30 - 18, opacity: 0, scale: 0.4 }} animate={{ x: [Math.cos(a) * 30 - 18, Math.cos(a) * 150 - 18, Math.cos(a) * 120 - 18, -18], y: [Math.sin(a) * 30 - 18, Math.sin(a) * 150 - 18, Math.sin(a) * 120 - 18, -18], opacity: [0, 1, 1, 0.9], scale: [0.4, 1, 1, 0.3] }} transition={{ duration: 2.2, times: [0, 0.25, 0.75, 1], ease: 'easeInOut' }}>
                  <CurveSpin period={0.7} delay={k * 0.05}><Star8 rarity="common" size={36} ghost={false} /></CurveSpin>
                </motion.div>
              );
            })}
          </motion.div>
          </motion.div>
          <motion.div className="absolute -inset-[35%] bg-white" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 0] }} transition={{ duration: 2.6, times: [0, 0.82, 0.88, 1] }} />
        </div>
      )}

      {stage === 'climb' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div key={`flash-${tier}`} className="absolute -inset-[35%]" style={{ background: `radial-gradient(circle at 50% 50%, ${tierColor(tier)}cc 0%, ${tierColor(tier)}55 22%, transparent 55%)` }} initial={{ opacity: tier === 'common' ? 0 : 1, scale: 0.6 }} animate={{ opacity: 0, scale: 1.25 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }} />
          {tier !== 'common' && <motion.div key={`wave-${tier}`} className="absolute left-1/2 top-1/2 h-40 w-40 rounded-full" style={{ x: '-50%', y: '-50%', border: `3px solid ${tierColor(tier)}`, boxShadow: `0 0 30px ${tierColor(tier)}, inset 0 0 20px ${tierColor(tier)}` }} initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 5, opacity: 0 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }} />}
          <Warp color={tierColor(tier)} />
          {/* the hush: everything dims, the star holds its breath */}
          <motion.div className="pointer-events-none absolute -inset-[35%] bg-black" initial={{ opacity: 0 }} animate={{ opacity: hush ? 0.72 : 0 }} transition={{ duration: hush ? 0.6 : 0.15 }} />
          {crack && <CrackOverlay />}
          {crack && <motion.div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 rounded-full" style={{ x: '-50%', y: '-50%', background: 'radial-gradient(circle, #fff 0%, rgba(255,208,216,0.7) 25%, transparent 65%)' }} initial={{ opacity: 1, scale: 0.3 }} animate={{ opacity: 0, scale: 2.2 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />}
          {crack && <Lightning count={7} />}
          <Bokeh color={tierColor(tier)} />
          <motion.div key={`punch-${tier}`} className="absolute inset-0 flex items-center justify-center" initial={tier === 'common' ? { scale: 1 } : { scale: 1.1, rotate: rank(tier) % 2 ? 2.5 : -2.5 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 90, damping: 14, mass: 1 }}>
            <motion.div key={`star-${tier}`} className="absolute" initial={tier === 'common' ? { scale: 0.25, rotate: -90 } : { scale: 1.3, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 70, damping: 12, mass: 1 }}>
              <motion.div animate={hush ? { scale: [1, 0.86, 0.95, 0.84] } : crack ? { x: [0, -8, 6, -4, 2, 0], y: [0, 5, -4, 2, -1, 0], scale: 1 } : { y: [0, -5, 0, 5, 0], scale: 1 }} transition={hush ? { duration: 1.2, times: [0, 0.3, 0.55, 1] } : crack ? { duration: 0.6 } : { repeat: Infinity, duration: 5, ease: 'easeInOut' }}>
                <CurveSpin period={1.05}><Star8 rarity={tier} size={210} /></CurveSpin>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      )}

      {stage === 'name' && (
        <motion.div className="absolute inset-0 flex items-center justify-center" animate={best === 'mythical' ? { x: [0, -7, 5, -3, 1, 0], y: [0, 4, -3, 2, -1, 0] } : {}} transition={{ duration: 0.9, delay: best === 'mythical' ? 2 : 0 }}>
          {best === 'mythical' ? (
            <>
              {/* 1. the star turns slowly on its curve while a line is written beneath it */}
              <motion.div className="absolute" initial={{ scale: 1, opacity: 1 }} animate={{ scale: [1, 1.15, 1.1, 9], opacity: [1, 1, 1, 0] }} transition={{ duration: 2, times: [0, 0.3, 0.8, 1], ease: [0.6, 0, 0.9, 0.4] }}>
                <CurveSpin period={1.4}><Star8 rarity="mythical" size={210} /></CurveSpin>
              </motion.div>
              <Embers />
              <motion.div className="absolute" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: [0, 0, 1], scale: [0.6, 0.6, 1] }} transition={{ duration: 2.4, times: [0, 0.85, 1] }}><RuneRing size={340} /></motion.div>
              <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: 2.1, times: [0, 0.95, 1] }}><Lightning count={9} /></motion.div>
              <motion.div className="absolute top-[64%] font-serif text-[clamp(1rem,4.5vw,1.5rem)] italic tracking-wide text-white/90" initial={{ opacity: 0, scaleX: 1.35 }} animate={{ opacity: [0, 1, 1, 0], scaleX: [1.35, 1, 1, 1] }} style={{ letterSpacing: '0.08em' }} transition={{ duration: 1.9, times: [0, 0.35, 0.85, 1] }}>{t('The Absolute Mythical.')}</motion.div>
              {/* 2. the flash, the shockwaves and the name */}
              <motion.div className="absolute -inset-[35%]" style={{ background: tierBg(best) }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 0.2] }} transition={{ duration: 3, times: [0, 0.62, 0.68, 1] }} />
              <motion.div className="absolute -inset-[35%]" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: 2.2, times: [0, 0.9, 1] }}><MythicBurst limited={results.some((r) => r.frame.rarity === 'mythical' && r.frame.pool === 'limited')} /></motion.div>
            </>
          ) : (
            <>
              <motion.div className="absolute -inset-[35%]" style={{ background: `radial-gradient(circle at 50% 50%, ${tierColor(best)}ee 0%, ${tierColor(best)}66 25%, transparent 62%)` }} initial={{ opacity: 1, scale: 0.5 }} animate={{ opacity: 0.35, scale: 1.3 }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }} />
              <motion.div className="absolute" initial={{ scale: 1, opacity: 1, rotate: 0 }} animate={{ scale: 0.2, opacity: 0, rotate: 180 }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}><Star8 rarity={best} size={210} /></motion.div>
            </>
          )}
          <motion.div className="relative text-center" style={{ letterSpacing: '0.06em' }} initial={{ opacity: 0, scale: 1.5, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: best === 'mythical' ? 2.15 : 0.35, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            {best === 'mythical' && <ChromaTitle text={t(RARITY[best].name)} />}
            <div className="relative font-['Anton'] text-[clamp(3.2rem,15vw,7rem)] uppercase leading-none" style={best === 'mythical' ? { fontFamily: "Georgia, 'Times New Roman', serif", textTransform: 'none', fontWeight: 400, color: '#ff2a44', textShadow: '0 0 18px rgba(255,42,68,0.9), 0 0 50px rgba(176,0,28,0.9)' } : { color: tierColor(best), textShadow: `0 0 30px ${tierColor(best)}` }}>{t(RARITY[best].name)}</div>
            <div className="mt-2 text-[22px] tracking-[0.35em]" style={{ color: tierColor(best) }}>{'★'.repeat(rank(best) + 2)}</div>
          </motion.div>
        </motion.div>
      )}

      {teaser && cur && <MythicTeaser key={`teaser-${i}`} f={cur.frame} onDone={endTeaser} />}
      {stage === 'item' && cur && !teaser && (
        <AnimatePresence mode="wait">
          <motion.div key={i} className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="pointer-events-none absolute inset-0" style={{ background: cur.frame.rarity === 'mythical' ? 'radial-gradient(50% 42% at 50% 42%, rgba(255,42,68,0.32), transparent 70%), radial-gradient(120% 90% at 50% 50%, #140810, #000 80%)' : `radial-gradient(55% 45% at 50% 42%, ${tierColor(cur.frame.rarity)}55, transparent 70%), radial-gradient(120% 90% at 50% 50%, #120d1c, #000 80%)` }} />
            {cur.frame.rarity !== 'mythical' && <div className="wish-rays pointer-events-none absolute left-1/2 top-[42%] h-[120vmax] w-[120vmax]" style={{ background: `repeating-conic-gradient(from 0deg, ${tierColor(cur.frame.rarity)}1c 0 6deg, transparent 6deg 18deg)`, WebkitMaskImage: 'radial-gradient(circle, #000 15%, transparent 60%)', maskImage: 'radial-gradient(circle, #000 15%, transparent 60%)' }} />}
            <motion.div className="pointer-events-none absolute -inset-[35%]" style={{ background: `radial-gradient(circle at 50% 42%, ${cur.frame.rarity === 'mythical' ? '#ff2a44aa' : `${tierColor(cur.frame.rarity)}cc`} 0%, transparent 55%)` }} initial={{ opacity: 0.9, scale: 0.5 }} animate={{ opacity: 0, scale: 1.4 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
            {rank(cur.frame.rarity) >= 3 && cur.frame.rarity !== 'mythical' && <Pillar color={tierColor(cur.frame.rarity)} />}
            {rank(cur.frame.rarity) >= 2 && cur.frame.rarity !== 'mythical' && <Sparkburst color={tierColor(cur.frame.rarity)} n={rank(cur.frame.rarity) >= 3 ? 40 : 22} />}
            {cur.frame.rarity === 'mythical' && <MythicBurst quiet limited={cur.frame.pool === 'limited'} />}
            {cur.frame.rarity === 'mythical' && (
              <>
                <Embers />
                <div className="pointer-events-none absolute left-1/2 top-[42%] opacity-70" style={{ transform: 'translate(-50%, -50%)' }}><RuneRing size={300} /></div>
              </>
            )}
            <motion.div className="relative" style={{ transformStyle: 'preserve-3d' }} {...(cur.frame.rarity === 'mythical'
              ? { initial: { y: -420, scale: 1.8, opacity: 0, rotate: 8 }, animate: { y: [-420, 0, -14, 0], scale: [1.8, 0.94, 1.03, 1], opacity: [0, 1, 1, 1], rotate: [8, 0, 0, 0] }, transition: { duration: 0.85, times: [0, 0.55, 0.75, 1], ease: [0.7, 0, 0.3, 1] } }
              : { initial: { x: -170, y: 90, opacity: 0, scale: 0.6, rotate: -14, rotateY: -50 }, animate: { x: [-170, -50, 0], y: [90, -36, 0], opacity: [0, 1, 1], scale: [0.6, 1.08, 1], rotate: [-14, 4, 0], rotateY: [-50, 12, 0] }, transition: { duration: 0.95, ease: [0.22, 1, 0.36, 1], delay: 0.08 } })}>
              <Preview frame={cur.frame} size={150} />
            </motion.div>
            <motion.div className="relative mt-10" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
              <div className="text-[22px] tracking-[0.3em]" style={{ color: tierColor(cur.frame.rarity) }}>{'★'.repeat(rank(cur.frame.rarity) + 2)}</div>
              <div className="mt-1 flex justify-center font-['Anton'] text-[34px] uppercase leading-none tracking-wide">
                {Array.from(t(cur.frame.name)).map((ch, k) => <motion.span key={k} initial={{ opacity: 0, y: 16, rotateX: -90 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.35 + k * 0.035, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>{ch === ' ' ? '\u00a0' : ch}</motion.span>)}
              </div>
              <div className="mt-1 text-[12px] uppercase tracking-[0.25em] text-white/70"><RarityName r={cur.frame.rarity} /> · {t(ITEM_LABEL[slotOf(cur.frame)])}</div>
              <div className="mt-4">
                {cur.stella && (
                  <motion.div className="mb-3 flex flex-col items-center" initial={{ opacity: 0, scale: 0.6, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 0.5, type: 'spring', stiffness: 140, damping: 12 }}>
                    <StellaIcon size={64} color={tierColor(cur.frame.rarity)} />
                    <div className="mt-1 font-['Anton'] text-[18px] uppercase tracking-wide" style={{ color: tierColor(cur.frame.rarity) }}>{t('+1 Stella')}</div>
                    <div className="max-w-[16rem] text-[12px] text-white/70">{t('Open the Closet and tap ✦ to light the next star of this constellation.')}</div>
                  </motion.div>
                )}
                {cur.lost && <div className="mb-2 text-[12px] uppercase tracking-[0.2em] text-[#ffb3c0]">{t('Lost the 50/50. Your next Mythical here is guaranteed to be a featured one.')}</div>}
                {cur.duplicate ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#7fe3ff]/50 bg-[#7fe3ff]/10 px-3 py-1 text-[13px]"><ShardIcon /> {t('Duplicate → +{n} shards', { n: cur.refund })}</span>
                ) : (
                  <span className="rounded-full bg-[#d01f1f] px-3 py-1 text-[12px] font-bold uppercase tracking-wider">{t('New!')}</span>
                )}
              </div>
            </motion.div>
            <div className="absolute bottom-6 text-[11px] uppercase tracking-[0.3em] text-white/45">{ten ? `${i + 1} / ${order.length} · ` : ''}{t('tap to continue')}</div>
          </motion.div>
        </AnimatePresence>
      )}

      </motion.div>
      </AnimatePresence>
      </motion.div>
      </div>

      {stage === 'summary' && (
        <div className="absolute inset-0 overflow-y-auto" style={{ background: `radial-gradient(70% 50% at 50% 30%, ${tierColor(best)}33, #000 80%)` }} onClick={(e) => e.stopPropagation()}>
          <div className="flex min-h-full flex-col items-center justify-center px-3 py-8">
            <div className="grid w-full max-w-3xl grid-cols-5 gap-2" style={{ perspective: 900 }}>
              {results.map((r, k) => {
                const c = tierColor(r.frame.rarity);
                const big = rank(r.frame.rarity) >= 3;
                const flipAt = 0.5 + k * 0.16;
                return (
                  <motion.div key={k} initial={{ y: -40, opacity: 0, rotate: (k % 2 ? 6 : -6) }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ y: { delay: k * 0.04, type: 'spring', stiffness: 220, damping: 18 }, opacity: { delay: k * 0.04 }, rotate: { delay: k * 0.04, duration: 0.4 } }} onAnimationStart={() => setTimeout(() => (big ? sfx.wishItem(rank(r.frame.rarity)) : sfx.select()), flipAt * 1000 + 200)}>
                  <motion.div className="relative" style={{ transformStyle: 'preserve-3d' }} initial={{ rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ delay: flipAt, duration: 0.55, ease: [0.3, 0, 0.2, 1] }}>
                    {/* face */}
                    <div className="relative flex flex-col items-center overflow-hidden rounded-[8px] border pb-1.5 pt-3" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', borderColor: c, background: r.frame.rarity === 'mythical' ? 'linear-gradient(180deg, rgba(240,90,110,0.45), rgba(120,0,20,0.35) 50%, #0b0810)' : `linear-gradient(180deg, ${c}33, #0b0810 70%)`, boxShadow: big ? `0 0 20px ${c}` : undefined }}>
                      {big && <motion.span className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(105deg, transparent 30%, ${c}88 50%, transparent 70%)` }} initial={{ x: '-120%' }} animate={{ x: '120%' }} transition={{ delay: flipAt + 0.5, duration: 0.9 }} />}
                      <Preview frame={r.frame} size={40} />
                      <div className="mt-2 text-[9px] leading-none" style={{ color: c }}>{'★'.repeat(rank(r.frame.rarity) + 2)}</div>
                      <div className="mt-1 w-full truncate px-1 text-center text-[10px] text-white/85">{t(r.frame.name)}</div>
                      {r.stella ? <div className="mt-0.5 text-[10px] font-bold text-[#ffe08a]">✦ {t('Stella')}</div> : r.duplicate ? <div className="mt-0.5 flex items-center gap-0.5 text-[10px] text-[#7fe3ff]"><ShardIcon size={11} />+{r.refund}</div> : <div className="mt-0.5 text-[9px] font-bold uppercase text-[#ff6b5e]">{t('New!')}</div>}
                    </div>
                    {/* back: a starry card, already leaking its colour if it is a big one */}
                    <div className="absolute inset-0 flex items-center justify-center rounded-[8px] border border-white/20" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)', background: 'radial-gradient(circle at 50% 45%, #2a2048, #0b0814 75%)', boxShadow: rank(r.frame.rarity) >= 2 ? `0 0 16px ${c}, inset 0 0 14px ${c}88` : undefined }}>
                      <Star8 rarity="common" size={26} ghost={false} glow={false} />
                    </div>
                  </motion.div>
                  </motion.div>
                );
              })}
            </div>
            <button type="button" onClick={() => { sfx.click(); onClose(); }} className="mt-6 rounded-[10px] bg-[#efe9df] px-8 py-2.5 font-['Anton'] text-[18px] uppercase text-[#1c1816] shadow-[0_5px_0_#8f877b]">{t('OK')}</button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

/** A rarity's name in its colour (Mythical in its gradient). */
function RarityName({ r }: { r: Rarity }) {
  if (r === 'sovereign') return <SovereignText>{t(RARITY[r].name)}</SovereignText>;
  return RARITY_GRADIENT[r]
    ? <span style={{ background: RARITY_GRADIENT[r], WebkitBackgroundClip: 'text', color: 'transparent' }}>{t(RARITY[r].name)}</span>
    : <span style={{ color: tierColor(r) }}>{t(RARITY[r].name)}</span>;
}

const ITEM_LABEL: Record<Slot, string> = { frame: 'Avatar frame', card: 'Mafia card', polaroid: 'Undercover photo', dossier: 'Cold Case folder', sketchbook: 'Sketch Artist paper', casefile: 'Case of the Day notebook', moth: 'Luna skin', clue: 'Profiler clue card', board: 'Night Cipher board set' };

// ------------------------------------------------------------------ screen
/* ------------------------------------------------------------ the Shop, a night market
 * Keep the masthead in place. Categories scroll across on phones and down beside the catalogue on tablets. */
const SHOP_VIEWPORT = 'flex h-screen h-[100dvh] flex-col pb-[max(0.75rem,env(safe-area-inset-bottom))]';
type MallCat = 'hot' | 'pass' | 'deals' | 'moon' | 'fates' | 'star' | 'trade' | 'boost' | 'wheel' | 'rewards';
type MallItem = { key: string; name: string; art: ReactNode; price: ReactNode; tone: 'warm' | 'violet' | 'ice' | 'rose' | 'gold' | 'green'; badge?: string; sub?: string; count?: number; disabled?: boolean; soldOut?: string; onBuy: () => void };
/** each kind of item glows in one colour behind its art; the card itself stays dark */
const TONE: Record<MallItem['tone'], string> = { warm: '#f0a35e', violet: '#9d8cff', ice: '#7cc4ff', rose: '#ff7f8f', gold: '#e8c27a', green: '#5fd4a0' };
const GOLD = '#e8c27a';
const PURSE_CLASS = 'flex min-h-10 items-center gap-1 rounded-full border border-white/15 bg-[#100b20]/90 px-2 sm:gap-1.5 sm:px-3';
const SHOP_CARD = '#17161d';
const SHOP_LINE = 'rgba(255,255,255,0.07)';
const SHOP_GAME_KINDS = ['moon', 'lup', 'dusk', 'ink', 'lamp', 'luna', 'lens', 'blood'] as const;
const KIND_FOR: Record<FateKind, string> = { enhanced: 'Limited banners', standard: 'Standard banner', moon: 'Mafia cards', lup: 'Undercover photos', dusk: 'Cold Case folders', ink: 'Sketch papers', lamp: 'Case notebooks', luna: 'Luna skins', lens: 'Profiler clue cards', blood: 'Night Cipher boards' };
const num = (n: number) => n.toLocaleString('id-ID');

/** the shop's category icons: thin line drawings, like the rest of the app's icons */
const CAT_PATH: Record<MallCat, string> = {
  hot: 'M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-3.9 2.3-5 .3 1.6 1 2.6 2 3 0-3 .2-5.5.7-8z',
  pass: 'M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z M14.5 9.2a2.8 2.8 0 1 0 0 5.6 2.2 2.2 0 1 1 0-5.6z',
  deals: 'M3.5 12.5 11 5h8v8l-7.5 7.5z M15.5 8.5h.01',
  moon: 'M12 2.5 19.5 7v10L12 21.5 4.5 17V7z M14 8.5a3.8 3.8 0 1 0 0 7 3 3 0 1 1 0-7z',
  fates: 'M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z',
  trade: 'M12 3 18 9 12 21 6 9z M6 9h12',
  boost: 'M13 2 4 14h7l-1 8 9-12h-7z',
  wheel: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 3v18 M3 12h18 M5.6 5.6l12.8 12.8 M18.4 5.6 5.6 18.4',
  rewards: 'M4 10h16v10H4z M3 7h18v3H3z M12 7v13 M12 7c-1.5-3.5-5.5-3.5-4.5-.5 M12 7c1.5-3.5 5.5-3.5 4.5-.5'
};
function CatIcon({ id, size = 17 }: { id: MallCat; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={CAT_PATH[id]} /></svg>;
}

function MallCard({ it, k }: { it: MallItem; k: number }) {
  const glow = TONE[it.tone];
  const off = it.disabled || !!it.soldOut;
  const sale = it.badge?.startsWith('−');
  return (
    <motion.button type="button" data-mall-item={it.key} data-buy={it.key} whileTap={off ? undefined : { scale: 0.97 }} disabled={off}
      onClick={it.onBuy} className="pane-row group flex min-w-0 flex-col overflow-hidden rounded-[17px] border border-white/10 bg-[#191524] text-left transition-colors enabled:hover:border-white/40 disabled:opacity-60"
      style={{ animationDelay: `${Math.min(25 * k, 250)}ms` }}>
      <span className="relative flex min-h-[122px] w-full items-center justify-center overflow-hidden pt-4 sm:min-h-[137px]"
        style={{ background: `radial-gradient(ellipse at 50% 55%, ${glow}55, transparent 68%), linear-gradient(160deg, ${glow}29, transparent)` }}>
        <span aria-hidden className="absolute h-[88px] w-[88px] rounded-full border border-white/10 ring-1 ring-white/5 ring-offset-[7px] ring-offset-transparent" />
        <span aria-hidden className="absolute left-[15%] top-[42%] text-[10px]" style={{ color: glow }}>✦</span>
        <span aria-hidden className="absolute right-[14%] top-[64%] text-[13px]" style={{ color: glow }}>✧</span>
        <span className="scale-[0.84] motion-safe:transition-transform motion-safe:duration-300 sm:scale-95 sm:motion-safe:group-[:enabled:hover]:scale-100" style={{ filter: 'drop-shadow(0 6px 10px #0c071990)' }}>{it.art}</span>
        {it.badge && <span className={`absolute left-2 top-2 max-w-[90%] rounded-[6px] px-1.5 py-0.5 text-[10px] font-bold leading-tight ${sale ? 'bg-[#ae2949] text-white' : 'bg-[#181125]/95 text-[#ffdc97] ring-1 ring-[#ffdc97]/30'}`}>{it.badge}</span>}
        {it.count !== undefined && it.count > 1 && <span className="absolute bottom-1 right-2 rounded-[6px] bg-black/50 px-1.5 py-0.5 text-[11px] font-bold">×{it.count}</span>}
        {it.soldOut && <span className="absolute inset-x-0 bottom-0 bg-black/80 py-1 text-center text-[12px] font-semibold">{it.soldOut}</span>}
      </span>
      <span className="flex w-full flex-1 flex-col gap-1 px-2.5 pb-2.5 pt-2 sm:px-3 sm:pb-3">
        <span className="text-[14px] font-bold leading-snug [overflow-wrap:anywhere] sm:text-[15px]">{it.name}</span>
        {it.sub && <span className="mb-1.5 text-[12px] leading-snug text-[#bbb4cb] [overflow-wrap:anywhere]">{it.sub}</span>}
        <span className="mt-auto flex min-h-9 flex-wrap items-center justify-center gap-1 rounded-[10px] bg-[#ffda94]/10 px-1 py-1 text-center text-[13px] font-bold tabular-nums text-[#ffda94] transition-colors group-[:enabled:hover]:bg-[#ffda94]/20 sm:text-[14px]">{it.price}</span>
      </span>
    </motion.button>
  );
}

/** a boost card's picture: a little card with what it doubles */
function BoostArt({ kind, size = 58 }: { kind: 'xp' | 'coin'; size?: number }) {
  return (
    <span className="relative flex flex-col items-center justify-center rounded-[10px] border-2 border-white/80 font-black text-white" style={{ width: size * 0.78, height: size, background: kind === 'xp' ? 'linear-gradient(160deg, #3affc0, #1a8a6a)' : 'linear-gradient(160deg, #ffe08a, #d8901a)', boxShadow: 'inset 0 0 0 3px rgba(0,0,0,0.12)' }}>
      {kind === 'xp' ? <span className="text-[17px] leading-none tracking-tight">XP</span> : <StardustIcon size={size * 0.36} />}
      <span className="mt-0.5 text-[14px] leading-none">2×</span>
    </span>
  );
}
/** what a deal holds, drawn */
function DealArt({ d }: { d: Deal }) {
  if (d.icon === 'cards') return <span className="flex items-center"><BoostArt kind="xp" size={50} /><span className="-ml-3 rotate-6"><BoostArt kind="coin" size={50} /></span></span>;
  if (d.icon === 'shards') return <ShardIcon size={58} />;
  if (d.icon === 'games') return <span className="grid grid-cols-3 gap-1">{SHOP_GAME_KINDS.map((k) => <FateIcon key={k} size={24} kind={k} />)}</span>;
  if (d.icon === 'luna') return <span className="flex items-end"><FateIcon size={52} kind="luna" /><span className="-ml-3"><FateIcon size={36} kind="moon" /></span></span>;
  if (d.icon === 'mix') return <span className="flex items-end"><FateIcon size={50} kind="enhanced" /><span className="-ml-3"><FateIcon size={40} kind="standard" /></span></span>;
  if (d.icon === 'standard') return <span className="flex items-end"><FateIcon size={56} kind="standard" /><span className="-ml-3 mb-1"><BoostArt kind="xp" size={34} /></span></span>;
  return <FateIcon size={58} kind="enhanced" />;
}
function MiniWheel({ size = 64 }: { size?: number }) {
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} aria-hidden>
      {WHEEL.map((s, i) => { const a0 = (i * 45 - 90) * Math.PI / 180, a1 = ((i + 1) * 45 - 90) * Math.PI / 180; return <path key={s.id} d={`M0 0 L${46 * Math.cos(a0)} ${46 * Math.sin(a0)} A46 46 0 0 1 ${46 * Math.cos(a1)} ${46 * Math.sin(a1)} Z`} fill={s.color} stroke="rgba(232,194,122,0.5)" strokeWidth="1" />; })}
      <circle r="47" fill="none" stroke={GOLD} strokeWidth="2.5" />
      <circle r="10" fill={GOLD} />
      <path d="M0 -50 L-6 -38 L6 -38 Z" fill={GOLD} />
    </svg>
  );
}

/** a strip above a grid: what the limits are and when they come back */
function ShopStrip({ text, end }: { text: string; end?: number }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[12px] border px-3 py-2 text-[12px] text-white/60 sm:text-[13px]" style={{ borderColor: SHOP_LINE, background: 'rgba(255,255,255,0.025)' }}>
      <span>{text}</span>
      {end && <span className="flex items-center gap-1.5 font-semibold tabular-nums" style={{ color: GOLD }}>{t('Resets in')} <EndsIn end={end} /></span>}
    </div>
  );
}

/* ------------------------------------------------------------ the daily roulette */
const SLICE_WORD: Record<string, string> = { c150: 'Stardust', c300: 'Stardust', ms50: 'Moonstone', sh90: 'shards', std: 'Standard Fate', enh: 'Enhanced Fate', xp: 'XP card', coin: 'Stardust card' };
/** the short word under a slice's number, so it fits inside the slice */
const SLICE_SHORT: Record<string, string> = { c150: 'Stardust', c300: 'Stardust', ms50: 'Moonstone', sh90: 'shards', std: 'Standard', enh: 'Enhanced', xp: 'card', coin: 'Stardust' };
function Roulette() {
  usePrefs();
  const calm = useCalm() || useSaverLevel() >= 3;
  const [turn, setTurn] = useState(0);
  const [won, setWon] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const used = spunToday();
  const go = () => {
    if (rolling || used) return;
    const i = spin();
    if (i === null) return;
    passTrack('spin');
    sfx.dice();
    // the slice's middle stops under the pointer at the top
    const to = turn - (turn % 360) + 360 * (calm ? 1 : 6) + (360 - (i * 45 + 22.5));
    setTurn(to);
    if (calm) { setWon(i); return; }
    setRolling(true);
    setTimeout(() => { setRolling(false); setWon(i); sfx.reveal(); }, 4300);
  };
  const r = 46;
  return (
    <div data-roulette className="mt-3 flex flex-col items-center gap-5 rounded-[18px] border px-3 py-6 md:flex-row md:items-center md:justify-center md:gap-12 md:py-9" style={{ borderColor: SHOP_LINE, background: `radial-gradient(60% 70% at 35% 50%, rgba(232,194,122,0.08), transparent 70%)` }}>
      <div className="relative w-full max-w-[300px]" style={{ aspectRatio: '1' }}>
        {/* the wheel turns inside a round clip, so its turned corners never push the page sideways */}
        <div className="absolute inset-0 overflow-hidden rounded-full">
        <svg viewBox="-50 -50 100 100" className="h-full w-full" style={{ transform: `rotate(${turn}deg)`, transition: calm ? 'none' : 'transform 4.2s cubic-bezier(0.12, 0.7, 0.12, 1)' }}>
          {WHEEL.map((s, i) => {
            const a0 = (i * 45 - 90) * Math.PI / 180, a1 = ((i + 1) * 45 - 90) * Math.PI / 180;
            return (
              <g key={s.id}>
                <path d={`M0 0 L${r * Math.cos(a0)} ${r * Math.sin(a0)} A${r} ${r} 0 0 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)} Z`} fill={s.color} stroke="rgba(232,194,122,0.45)" strokeWidth="0.5" />
                {/* a label that would rest upside down (the bottom half, where the wheel stops) is turned round to read upright */}
                {(() => { const mid = i * 45 + 22.5, at = (((mid + turn) % 360) + 360) % 360, flip = at > 90 && at < 270; return (
                <g transform={`rotate(${mid}) translate(0 -27)${flip ? ' rotate(180)' : ''}`}>
                  <text y={flip ? 12.5 : -4} textAnchor="middle" fontSize="8.5" fontWeight="800" fill={s.id === 'ms50' ? '#1c1408' : '#fff'}>{s.label}</text>
                  <text y={flip ? 0 : 3.5} textAnchor="middle" fontSize="3.3" fontWeight="600" fill={s.id === 'ms50' ? '#1c1408' : GOLD} opacity="0.9">{t(SLICE_SHORT[s.id])}</text>
                </g>); })()}
              </g>
            );
          })}
          {Array.from({ length: 16 }, (_, k) => <circle key={k} cx={48 * Math.cos(k * Math.PI / 8)} cy={48 * Math.sin(k * Math.PI / 8)} r="0.9" fill={GOLD} opacity={k % 2 ? 0.5 : 1} />)}
          <circle r="48" fill="none" stroke={GOLD} strokeWidth="1.6" />
        </svg>
        </div>
        <span className="absolute left-1/2 top-[-4px] h-0 w-0 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-[#e8c27a]" style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.5))' }} />
        <button type="button" data-spin onClick={go} disabled={used || rolling} className="absolute left-1/2 top-1/2 flex h-[28%] w-[28%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full text-[13px] font-bold uppercase leading-tight tracking-wide sm:text-[15px]" style={used || rolling ? { background: '#26252c', color: 'rgba(235,235,245,0.55)', boxShadow: `inset 0 0 0 1.5px ${SHOP_LINE}, 0 4px 14px rgba(0,0,0,0.5)` } : { background: `linear-gradient(180deg, #f3d79c, #c99a4e)`, color: '#1c1408', boxShadow: '0 4px 16px rgba(232,194,122,0.35)' }}>
          {rolling ? '…' : used ? t('Done') : t('Spin')}
          {!used && !rolling && <span className="text-[9px] font-bold normal-case opacity-90 sm:text-[10px]">{t('Free')}</span>}
        </button>
      </div>
      <div className="max-w-[20rem] text-center md:text-left">
        <div className="text-[20px] font-bold tracking-tight text-white sm:text-[24px]" style={{ fontFamily: IOS.display }}>{t('Daily Roulette')}</div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-white/55 sm:text-[14px]">{t('One free spin every day. Land on Stardust, shards, a Fate or a boost card. The 50 Moonstone jackpot is the rarest.')}</p>
        {won !== null && (
          <motion.div data-roulette-won initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING} className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-semibold" style={{ background: 'rgba(232,194,122,0.14)', color: GOLD, boxShadow: 'inset 0 0 0 1px rgba(232,194,122,0.35)' }}>
            {t('You won')} {WHEEL[won].label} {t(SLICE_WORD[WHEEL[won].id])}
          </motion.div>
        )}
        {used && won === null && <div className="mt-3 flex items-center justify-center gap-1.5 text-[13px] font-semibold tabular-nums md:justify-start" style={{ color: GOLD }}>{t('Next spin in')} <EndsIn end={dayEnds()} /></div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Moon's Battle Pass I
 * The night-market look in moonlight: the same charcoal, silver-blue for the pass, gold for what is ready.
 * A hero bar (level, XP, the time left, Premium), three goals that fill the pass, the 60 levels as a row you
 * scroll sideways (free above, Premium below) that opens on your level, and the skins it holds. */
const ICE = '#9fd8ff';
function PassReward({ r, size = 40 }: { r: PassRewardT; size?: number }) {
  const f = r.item ? itemById(r.item) : undefined;
  if (f) return <Preview frame={f} size={size + 8} />;
  if (r.ms) return <MoonstoneIcon size={size} />;
  if (r.fates?.enhanced) return <FateIcon size={size} kind="enhanced" />;
  if (r.std || r.fates?.standard) return <FateIcon size={size} kind="standard" />;
  if (r.fates?.moon || r.fates?.luna) return <span className="flex items-end"><FateIcon size={size * 0.8} kind="luna" /><span className="-ml-2"><FateIcon size={size * 0.62} kind="moon" /></span></span>;
  if (r.xpCard) return <BoostArt kind="xp" size={size} />;
  if (r.coinCard) return <BoostArt kind="coin" size={size} />;
  if (r.shards) return <ShardIcon size={size * 0.9} />;
  return <StardustIcon size={size} />;
}
const isSovereign = (r: PassRewardT) => !!r.item && itemById(r.item)?.rarity === 'sovereign';
/** the reward claim scene: one per pass screen */
const PASS_FX_WORDS = () => ({ tap: t('tap to continue'), got: t(SEASON.words.got), sovereign: 'Sovereign', finale: t(SEASON.words.finale), finaleSub: t(SEASON.words.finaleSub), level: (n: number) => t('Level {n}', { n }) });
function passFxSound(k: 'loot' | 'sovereign' | 'finale') { if (k === 'loot') sfx.reveal(); else sfx.wishFanfare(k === 'finale' ? 4 : 3); }
/** an item's name; a frame's second colour says which colour it is */
const nameOf = (f: FrameDef) => (f.tone ? t('{frame}: {colour} colour', { frame: t(f.name), colour: t(f.tone.name) }) : t(f.name));
/** The colours of the worn frame, to pick from (a battle-pass frame and its level-60 colour). */
function ColourPick({ id, owned, classic }: { id?: string; owned: Set<string>; classic?: boolean }) {
  const ways = colourways(id);
  if (!ways.length) return null;
  return (
    <div data-colours className={`flex flex-wrap items-center justify-center gap-1.5 ${classic ? 'mb-3' : 'mt-3'}`}>
      <span className={classic ? 'text-[11px] text-[#c9bfe0]' : 'text-[13px]'} style={classic ? undefined : { color: IOS.label2 }}>{t('Colour')}</span>
      {ways.map((c) => {
        const have = owned.has(c.id);
        const on = id === c.id;
        return (
          <button key={c.id} type="button" data-colour={c.id} aria-pressed={on} onClick={() => {
            if (!have) { sfx.error(); toast(t('Unlocks at level {n} of the Premium pass.', { n: c.lv ?? 60 }), 'info'); return; }
            if (!on) { equip(c.id); sfx.select(); }
          }} className={`flex h-7 items-center gap-1 rounded-full px-3 text-[12px] font-semibold ${have ? '' : 'opacity-50'}`} style={on ? { background: classic ? '#a45cff' : '#fff', color: classic ? '#fff' : '#000' } : { background: classic ? 'rgba(255,255,255,0.08)' : IOS.fill, color: classic ? '#e8dfd0' : IOS.label }}>
            {!have && <span>🔒</span>}{t(c.name)}
          </button>
        );
      })}
    </div>
  );
}
/** the words under a reward: the item's name, or the amounts */
function passLabel(r: PassRewardT) {
  const f = r.item ? itemById(r.item) : undefined;
  if (f) return nameOf(f);
  const parts: string[] = [];
  if (r.ms) parts.push(`${num(r.ms)} Moonstone`);
  if (r.fates?.enhanced) parts.push(`${r.fates.enhanced} Enhanced`);
  if (r.std || r.fates?.standard) parts.push(`${(r.std ?? 0) + (r.fates?.standard ?? 0)} Standard`);
  if (r.fates?.moon) parts.push(t('Moon + Luna shards'));
  if (r.xpCard) parts.push(t('XP card'));
  if (r.coinCard) parts.push(t('Stardust card'));
  if (r.shards) parts.push(`${num(r.shards)} ${t('shards')}`);
  if (r.coins) parts.push(`${num(r.coins)} Stardust`);
  return parts.slice(0, 2).join(' + ');
}
function PassTile({ track, n, r }: { track: Track; n: number; r: PassRewardT }) {
  const s = passState();
  const reached = n <= passLevel(s.xp).level;
  const done = (track === 'free' ? s.free : s.prem).includes(n);
  const locked = track === 'premium' && !s.premium;
  const ready = reached && !done && !locked;
  const f = r.item ? itemById(r.item) : undefined;
  const col = f ? (RARITY_GRADIENT[f.rarity] ? GOLD : RARITY[f.rarity].color) : track === 'premium' ? GOLD : ICE;
  const sov = f?.rarity === 'sovereign';
  const go = () => {
    if (!ready) { if (locked) { sfx.error(); toast(t('Unlock Premium to claim this.'), 'warn'); } return; }
    const got = claimLevel(track, n);
    if (got) showPassReward([{ r: got, premium: track === 'premium', level: n, sovereign: isSovereign(got) }]);
  };
  return (
    <motion.button type="button" data-pass-tile={`${track}-${n}`} whileTap={ready ? { scale: 0.94 } : undefined} onClick={go}
      className={`relative flex h-[118px] w-[96px] shrink-0 flex-col items-center justify-between overflow-hidden rounded-[14px] border px-1.5 pb-1.5 pt-2 text-center sm:h-[128px] sm:w-[104px] ${sov ? 'sov-sheen' : ''}`}
      style={{ background: f ? `radial-gradient(70% 55% at 50% 40%, ${col}2e, transparent 75%), ${SHOP_CARD}` : track === 'premium' ? `linear-gradient(180deg, rgba(232,194,122,0.08), transparent 60%), ${SHOP_CARD}` : SHOP_CARD, borderColor: sov ? 'transparent' : ready ? GOLD : f ? `${col}66` : SHOP_LINE, boxShadow: ready ? `0 0 0 1px ${GOLD}, 0 0 16px rgba(232,194,122,0.35)` : sov ? '0 0 18px rgba(242,207,126,0.3)' : undefined, opacity: reached || f ? 1 : 0.6 }}>
      {sov && <GiltEdge radius={14} />}
      <span className="relative flex flex-1 items-center justify-center" style={{ filter: locked ? 'brightness(0.85)' : undefined }}><PassReward r={r} size={34} /></span>
      <span className="relative line-clamp-2 w-full text-[10.5px] font-semibold leading-tight text-white/85 sm:text-[11px]">{sov ? <SovereignText>{passLabel(r)}</SovereignText> : passLabel(r)}</span>
      {done && <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[22px]" style={{ color: ICE }}>✓</span>}
      {locked && !done && <span className="absolute right-1.5 top-1.5 text-[11px] opacity-80">🔒</span>}
      {ready && <span className="absolute left-1.5 top-1.5 rounded-[5px] px-1 text-[9px] font-bold uppercase" style={{ background: GOLD, color: '#1c1408' }}>{t('Claim')}</span>}
    </motion.button>
  );
}
const METRIC_ICON: Record<Metric, string> = { checkin: '📅', game: '🎲', win: '🏆', mafia: '🕴️', uc: '🕵️', online: '🌐', wish: '✨', spin: '🎡' };
const PERIOD_NAME: Record<Period, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };
/** one task: what to do, how far along, its XP, and Claim once done */
function PassTaskRow({ task, open }: { task: PassTask; open: boolean }) {
  const st = taskState(task);
  const ready = st.done && !st.claimed && open;
  const checkin = task.id === 'd-checkin' && !st.claimed && open;
  const claim = () => {
    const n = checkin ? passCheckIn() : claimTask(task.id);
    if (n) { sfx.reveal(); toast(`+${num(n)} XP`, 'success'); }
  };
  return (
    <div data-pass-task={task.id} className="flex items-center gap-3 rounded-[14px] border px-3 py-2.5" style={{ borderColor: ready || checkin ? 'rgba(232,194,122,0.55)' : SHOP_LINE, background: ready || checkin ? 'linear-gradient(90deg, rgba(232,194,122,0.12), rgba(255,255,255,0.02))' : 'rgba(255,255,255,0.025)', opacity: st.claimed ? 0.55 : 1 }}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[19px]" style={{ background: st.claimed ? 'rgba(159,216,255,0.14)' : IOS.fill2 }}>{st.claimed ? <span style={{ color: ICE }}>✓</span> : METRIC_ICON[task.metric]}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[13px] font-semibold text-white sm:text-[14px]">{t(task.title, { n: task.goal })}</span>
        <span className="mt-1.5 flex items-center gap-2">
          <span className="block h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${(st.have / task.goal) * 100}%`, background: st.done ? `linear-gradient(90deg, ${GOLD}, #fff2c4)` : `linear-gradient(90deg, ${ICE}, #e4f1ff)` }} /></span>
          <span className="shrink-0 text-[11px] tabular-nums text-white/55">{st.have}/{task.goal}</span>
        </span>
      </span>
      <span className="flex w-[78px] shrink-0 flex-col items-end gap-1">
        <span className="text-[12px] font-bold tabular-nums" style={{ color: GOLD }}>+{num(task.xp)} XP</span>
        {(ready || checkin)
          ? <motion.button type="button" data-pass-task-claim={task.id} {...(checkin ? { 'data-pass-checkin': true } : {})} whileTap={{ scale: 0.94 }} onClick={claim} className="sov-sheen rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: 'linear-gradient(180deg, #f6dfa8, #c99a4e)', color: '#1c1408' }}>{t(checkin ? 'Check in' : 'Claim')}</motion.button>
          : <span className="text-[11px] text-white/40">{st.claimed ? t('Claimed') : t('In progress')}</span>}
      </span>
    </div>
  );
}

/** Daily, weekly and monthly tasks, each tab with its own reset timer and Claim all. */
function PassTasks({ open }: { open: boolean }) {
  usePrefs();
  const [period, setPeriod] = useState<Period>('daily');
  const calm = useCalm() || useSaverLevel() >= 3;
  const periodBar = useRef<HTMLDivElement>(null);
  const holdP = useRef<(() => void) | null>(null);
  useLayoutEffect(() => runHold(holdP), [period]);
  const prevP = useRef(period);
  const pDir = Math.sign(PERIODS.indexOf(period) - PERIODS.indexOf(prevP.current)) || 1;
  // the list moves only when you switch period here, not when the whole Tasks tab comes in (that has its own slide)
  const switched = useRef(false);
  if (prevP.current !== period) switched.current = true;
  useEffect(() => { prevP.current = period; });
  const listFx = !switched.current ? '' : calm ? 'pane-fade' : pDir > 0 ? 'pane-in-r' : 'pane-in-l';
  // what you can claim on top, then what's still going, then what's claimed; it re-sorts as you claim, and the
  // rows glide to their new places
  const rankT = (x: PassTask) => { const s = taskState(x); const ready = (s.done && !s.claimed) || (x.id === 'd-checkin' && open && !s.claimed); return ready ? 0 : !s.claimed ? 1 : 2; };
  const list = TASKS.filter((x) => x.period === period).map((x, i) => ({ x, i, r: rankT(x) })).sort((a, b) => a.r - b.r || a.i - b.i).map((o) => o.x);
  const ready = tasksReady(period) + (period === 'daily' && open && !checkedIn() ? 1 : 0);
  return (
    <div data-pass-tasks className="flex flex-col gap-2">
      <div ref={periodBar} className="relative grid grid-cols-3 gap-1 rounded-[12px] p-1" style={{ background: 'rgba(255,255,255,0.05)' }}>
        <span aria-hidden className="pointer-events-none absolute rounded-[9px]" style={{ top: 4, bottom: 4, left: 4, width: 'calc((100% - 16px) / 3)', transform: `translateX(calc(${PERIODS.indexOf(period)} * (100% + 4px)))`, transition: calm ? 'none' : 'transform 0.42s cubic-bezier(0.34, 1.25, 0.64, 1)', background: 'linear-gradient(180deg, rgba(159,216,255,0.22), rgba(159,216,255,0.08))', boxShadow: 'inset 0 0 0 1px rgba(159,216,255,0.4)' }} />
        {PERIODS.map((p) => {
          const on = p === period;
          const n = tasksReady(p) + (p === 'daily' && open && !checkedIn() ? 1 : 0);
          return (
            <button key={p} type="button" data-pass-period={p} onClick={() => { if (on) return; sfx.select(); holdP.current = holdInPlace(periodBar.current); setPeriod(p); }} className="relative flex h-9 items-center justify-center gap-1.5 rounded-[9px] text-[13px] font-semibold" style={{ color: on ? '#fff' : 'rgba(235,235,245,0.6)', transition: 'color 0.25s ease' }}>
              <span className="relative">{t(PERIOD_NAME[p])}</span>
              {n > 0 && <span className="relative flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold" style={{ background: GOLD, color: '#1c1408' }}>{n}</span>}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between px-1 text-[12px] text-white/55">
        <span className="flex items-center gap-1.5">{t('Resets in')} <span style={{ color: ICE }}><EndsIn end={periodEnds(period)} /></span></span>
        {tasksReady(period) > 1 && <motion.button type="button" data-pass-tasks-claim-all whileTap={{ scale: 0.95 }} onClick={() => { const n = claimTasks(period); if (n) { sfx.reveal(); toast(`+${num(n)} XP`, 'success'); } }} className="rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: GOLD, color: '#1c1408' }}>{t('Claim all')} ({tasksReady(period)})</motion.button>}
        {ready === 0 && <span>{t('{n} XP up for grabs', { n: num(list.reduce((a, x) => a + (taskState(x).claimed ? 0 : x.xp), 0)) })}</span>}
      </div>
      <div key={period} className={`flex flex-col gap-2 ${listFx}`}>
        {list.map((x, i) => <motion.div key={x.id} layout="position" transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 36 }}><div className={calm ? '' : 'pane-row'} style={calm ? undefined : { animationDelay: `${Math.min(i, 8) * 35}ms` }}><PassTaskRow task={x} open={open} /></div></motion.div>)}
      </div>
      <ShopStrip text={t('Every finished game also gives {g} XP ({w} for a win). An XP card doubles it.', { g: XP_GAME, w: XP_GAME + XP_WIN })} />
    </div>
  );
}

/** What Premium holds: the Sovereign skins in their light, and the two ways to buy it. */
function PremiumOffer({ onBuy }: { onBuy: (plus: boolean) => void }) {
  const tot = trackTotal(PREMIUM_TRACK);
  const show = SEASON.show;
  return (
    <div data-pass-offer className="relative overflow-hidden rounded-[18px] p-4 sm:p-5" style={{ boxShadow: '0 0 40px rgba(242,207,126,0.18)' }}>
      <GiltEdge radius={18} width={2} />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(60% 60% at 50% 0%, rgba(255,242,196,0.22), transparent 70%), radial-gradient(50% 50% at 100% 100%, rgba(159,216,255,0.14), transparent 70%)' }} />
      <div className="relative text-center">
        <div className="text-[11px] font-bold uppercase tracking-[0.3em]"><SovereignText>{t('Sovereign · above Celestial')}</SovereignText></div>
        <div className="mt-1 font-['Anton'] text-[26px] uppercase leading-none tracking-wide sm:text-[32px]"><SovereignText>{t('Unlock Premium')}</SovereignText></div>
        {/* the two headline rewards side by side, each in a slot of the same size; anything that reaches past its
            slot is cut at the edge */}
        <div data-pass-offer-show className="mx-auto mt-4 grid max-w-[360px] grid-cols-2 gap-2">
          {show.slice(0, 2).map((id) => (
            <span key={id} className="flex min-w-0 flex-col items-center rounded-[14px] px-1.5 pb-2 pt-1.5" style={{ background: 'rgba(255,255,255,0.05)', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.08)' }}>
              <span className="relative flex w-full items-center justify-center overflow-hidden rounded-[10px]" style={{ height: 112 }}><Preview frame={itemById(id)} size={64} /></span>
              <span className="mt-1 block w-full overflow-hidden text-center text-[11px] font-semibold text-white/75" style={{ height: 28, lineHeight: '14px' }}>{nameOf(itemById(id)!)}</span>
            </span>
          ))}
        </div>
        <div className="mx-auto mt-4 grid max-w-[520px] grid-cols-3 gap-2 text-center">
          {[[num(tot.ms), 'Moonstone back'], [String(tot.enh), 'Enhanced Fates'], [String(tot.items), 'Sovereign skins']].map(([v, l]) => (
            <span key={l} className="rounded-[12px] px-1 py-2" style={{ background: 'rgba(255,255,255,0.05)' }}><span className="block font-['Anton'] text-[22px] leading-none" style={{ color: GOLD }}>{v}</span><span className="mt-1 block text-[10px] leading-tight text-white/60">{t(l)}</span></span>
          ))}
        </div>
        <p className="mx-auto mt-3 max-w-[520px] text-[12px] leading-relaxed text-white/60">{t('Premium costs {p} Moonstone and gives back {ms} over the pass, plus 10% more pass XP. Premium+ also jumps you {lv} levels.', { p: num(PREMIUM_PRICE), ms: num(tot.ms), lv: PLUS_LEVELS })}</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <motion.button type="button" data-pass-premium whileTap={{ scale: 0.96 }} onClick={() => onBuy(false)} className="sov-sheen flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold" style={{ background: 'linear-gradient(180deg, #fff2c4, #e8c27a 45%, #b07f34)', color: '#1c1408', boxShadow: '0 6px 24px rgba(232,194,122,0.45)' }}>Premium · <MoonstoneIcon size={17} />{num(PREMIUM_PRICE)}</motion.button>
          <motion.button type="button" data-pass-premium-plus whileTap={{ scale: 0.96 }} onClick={() => onBuy(true)} className="sov-sheen flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold" style={{ background: 'linear-gradient(180deg, #e8f4ff, #9fd8ff 45%, #5a7fd0)', color: '#0a1030', boxShadow: '0 6px 24px rgba(159,216,255,0.4)' }}>Premium+ · <MoonstoneIcon size={17} />{num(PREMIUM_PLUS_PRICE)}</motion.button>
        </div>
      </div>
    </div>
  );
}

/** Arcade 1987: behind the pass card, a neon game centre after dark: a striped sunset, a grid floor running
 *  toward it, pixel stars blinking, and a scanline wash like an old screen. */
function ArcadeHeroBack() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: 'linear-gradient(180deg, #12052a, #2a0a3a 55%, #0a0418)' }}>
      <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="ah-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe45e" /><stop offset="0.5" stopColor="#ff5ea8" /><stop offset="1" stopColor="#8a2aff" /></linearGradient>
          <clipPath id="ah-cut"><rect x="0" y="0" width="400" height="128" /></clipPath>
        </defs>
        <g clipPath="url(#ah-cut)" opacity="0.75">
          <circle cx="300" cy="128" r="58" fill="url(#ah-sun)" />
          {[0, 1, 2, 3, 4].map((k) => <rect key={k} x="230" y={92 + k * 8} width="140" height={1.5 + k * 0.9} fill="#2a0a3a" />)}
        </g>
        <rect x="0" y="128" width="400" height="72" fill="#14052a" />
        <g stroke="#ff3fd0" strokeWidth="1" opacity="0.55">
          {Array.from({ length: 17 }, (_, k) => <line key={k} x1={300 + (k - 8) * 6} y1="128" x2={300 + (k - 8) * 70} y2="200" />)}
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <line key={`h${k}`} x1="0" x2="400" y1="130" y2="130">
              <animate attributeName="y1" values="129;200" dur="3s" begin={`${-k * 0.5}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.5 0 1 1" />
              <animate attributeName="y2" values="129;200" dur="3s" begin={`${-k * 0.5}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.5 0 1 1" />
            </line>
          ))}
        </g>
        <line x1="0" y1="128" x2="400" y2="128" stroke="#5ef2ff" strokeWidth="1.4" opacity="0.8" />
        {Array.from({ length: 22 }, (_, k) => (
          <rect key={`s${k}`} x={(k * 53) % 400} y={(k * 31) % 110} width="3" height="3" fill={k % 3 ? '#ffffff' : '#5ef2ff'}>
            <animate attributeName="opacity" values="0.2;1;0.2" dur={`${1.6 + (k % 5) * 0.4}s`} begin={`${-k * 0.3}s`} repeatCount="indefinite" calcMode="discrete" />
          </rect>
        ))}
      </svg>
      <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0 1px, transparent 1px 3px)' }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(10,4,24,0.92) 0%, rgba(10,4,24,0.55) 55%, transparent 100%)' }} />
    </div>
  );
}

function BattlePass() {
  usePrefs();
  useEffect(() => passUpgrade(), []);
  const s = passState();
  const w = wallet();
  const carry = passCarry();
  const arcade = SEASON.id === 'moon2';
  const { level, into, need, bonusEarned } = passLevel(s.xp);
  const open = passOpen();
  const waiting = claimWaiting();
  const taskCount = tasksReady() + (open && !checkedIn() ? 1 : 0);
  const [tab, setTab] = useState<'rewards' | 'tasks'>(() => (waiting === 0 && (tasksReady() > 0 || !checkedIn()) ? 'tasks' : 'rewards'));
  const [party, setParty] = useState<null | boolean>(null);
  const [allSkins, setAllSkins] = useState(false);
  const calm = useCalm() || useSaverLevel() >= 3;
  const row = useRef<HTMLDivElement>(null);
  // the Tasks / Rewards switch stays exactly where it was on screen when you switch
  const tabBar = useRef<HTMLDivElement>(null);
  const holdTab = useRef<(() => void) | null>(null);
  useLayoutEffect(() => runHold(holdTab), [tab]);
  useEffect(() => {
    if (tab !== 'rewards') return;
    const el = row.current?.querySelector<HTMLElement>(`[data-pass-level="${Math.max(1, level - 1)}"]`);
    if (el && row.current) row.current.scrollLeft = el.offsetLeft - 8;
    // only when the rewards open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  const poorMs = () => { sfx.error(); toast(t('Not enough Moonstone. Claim your free Moonstone every day, or get it from achievements, level rewards, events and the roulette jackpot.'), 'warn'); };
  const premium = (plus: boolean) => {
    const r = buyPremium(plus);
    if (r === 'ok') { sfx.wishFanfare(4); setParty(plus); }
    else if (r === 'poor') poorMs();
  };
  const oneLevel = () => {
    const r = buyLevel();
    if (r === 'ok') { sfx.coin(); toast(t('Level {n}!', { n: passLevel().level }), 'success'); }
    else if (r === 'poor') poorMs();
  };
  const skins = [...Object.entries(PASS_ITEMS.free).map(([n, id]) => ({ n: +n, id, prem: false })), ...Object.entries(PASS_ITEMS.premium).map(([n, id]) => ({ n: +n, id, prem: true }))].sort((a, b) => a.n - b.n);
  const btn = 'rounded-full px-4 py-2 text-[13px] font-bold sm:text-[14px]';
  const tabBtn = (id: 'rewards' | 'tasks', label: string, n: number) => (
    <button type="button" data-pass-tab={id} onClick={() => { if (tab === id) return; sfx.select(); holdTab.current = holdInPlace(tabBar.current); setTab(id); }} className="relative flex h-11 flex-1 items-center justify-center gap-2 rounded-[12px] text-[15px] font-bold" style={{ color: tab === id ? '#fff' : 'rgba(235,235,245,0.6)', transition: 'color 0.25s ease' }}>
      <span className="relative">{t(label)}</span>
      {n > 0 && <span className="relative flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold" style={{ background: GOLD, color: '#1c1408' }}>{n}</span>}
    </button>
  );
  const tabDir = tab === 'rewards' ? 1 : -1;
  return (
    <div data-battle-pass className="mt-3 flex flex-col gap-3">
      {carry && (
        <div data-pass-carry className="flex items-center gap-3 rounded-[14px] px-4 py-3 text-[13px] text-white/80" style={{ background: 'rgba(232,194,122,0.1)', boxShadow: 'inset 0 0 0 1px rgba(232,194,122,0.4)' }}>
          <span className="min-w-0 flex-1">{t('{name} has closed. The {n} rewards you had not claimed are in your collection now.', { name: carry.name, n: carry.n })}</span>
          <button type="button" onClick={() => { sfx.select(); clearCarry(); }} className="shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold" style={{ background: GOLD, color: '#1c1408' }}>OK</button>
        </div>
      )}
      <PassRewardHost<PassRewardT> art={(r, size) => <PassReward r={r} size={size} />} label={passLabel} words={PASS_FX_WORDS()} onSound={passFxSound} />
      <AnimatePresence>{party !== null && <SovereignCelebration plus={party} hero={<Preview frame={itemById(SEASON.vault)} size={150} />} title={party ? 'Premium+' : 'Premium'} sub={t('Sovereign unlocked')} tapText={t('tap to continue')} onDone={() => setParty(null)} />}</AnimatePresence>
      {/* the hero: on Premium it turns to gold */}
      <div className={`relative overflow-hidden rounded-[18px] p-4 sm:p-5 ${s.premium ? '' : 'border'}`} style={{ borderColor: 'rgba(159,216,255,0.22)', background: s.premium ? undefined : 'radial-gradient(55% 80% at 88% 20%, rgba(159,216,255,0.2), transparent 70%), radial-gradient(40% 60% at 10% 100%, rgba(232,194,122,0.1), transparent 70%), linear-gradient(160deg, #141a30, #0e0d12 70%)', boxShadow: s.premium ? '0 0 36px rgba(242,207,126,0.25)' : undefined }}>
        {arcade && <ArcadeHeroBack />}
        {s.premium && <><GiltEdge radius={18} width={2} /><div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(55% 80% at 88% 20%, rgba(255,242,196,0.22), transparent 70%), radial-gradient(40% 60% at 10% 100%, rgba(159,216,255,0.14), transparent 70%)' }} /></>}
        {!arcade && Array.from({ length: 18 }, (_, k) => <span key={k} className="pointer-events-none absolute h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${(k * 41) % 100}%`, top: `${(k * 29) % 100}%`, opacity: 0.15 + ((k * 7) % 10) / 30 }} />)}
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="mx-auto shrink-0 px-3 pb-6 pt-3 sm:mx-0 sm:pb-3"><Preview frame={itemById(SEASON.hero)} size={104} /></span>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: arcade ? '#5ef2ff' : ICE, fontFamily: arcade ? 'ui-monospace, Menlo, monospace' : undefined, letterSpacing: arcade ? '0.22em' : undefined }}>{t(SEASON.theme)} · {PASS_DAYS} {t('days')}</div>
            <div className="text-[22px] font-bold leading-tight tracking-tight text-white sm:text-[28px]" style={{ fontFamily: IOS.display }}>{PASS_NAME}</div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12px] text-white/55 sm:justify-start sm:text-[13px]">
              {open ? <span className="flex items-center gap-1.5 font-semibold tabular-nums" style={{ color: GOLD }}>{t('Ends in')} <EndsIn end={PASS_ENDS} /></span> : <span style={{ color: GOLD }}>{t(Date.now() < PASS_STARTS ? 'Not open yet' : 'Ended: claim what you earned')}</span>}
              {(doubleXpOn() || doubleXpSoon()) && <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider" style={{ background: 'linear-gradient(180deg, #2f8a4a, #1c5a30)', color: '#fff6d8', boxShadow: 'inset 0 0 0 1px rgba(255,214,120,0.5)' }}>🎄 {doubleXpOn() ? t('2× pass XP for Christmas') : t('2× pass XP on 24 to 26 Dec')}</span>}
              {s.premium && <span className="sov-sheen rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider" style={{ background: 'linear-gradient(180deg, #fff2c4, #e8c27a 50%, #b07f34)', color: '#1c1408' }}>Premium · Sovereign</span>}
            </div>
            {/* level and XP */}
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[12px] leading-none" style={{ background: s.premium ? 'rgba(232,194,122,0.16)' : 'rgba(159,216,255,0.12)', boxShadow: `inset 0 0 0 1px ${s.premium ? 'rgba(232,194,122,0.5)' : 'rgba(159,216,255,0.35)'}` }}>
                <span className="text-[9px] font-semibold uppercase text-white/55">Lv</span><span className="text-[20px] font-bold tabular-nums text-white">{level}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block h-2.5 overflow-hidden rounded-full bg-white/10"><span className={`block h-full rounded-full ${s.premium ? 'sov-sheen' : ''}`} style={{ width: `${(into / need) * 100}%`, background: s.premium ? 'linear-gradient(90deg, #e8c27a, #fff2c4)' : `linear-gradient(90deg, ${ICE}, #e4f1ff)` }} /></span>
                <span className="mt-1 flex justify-between text-[11px] tabular-nums text-white/55 sm:text-[12px]">
                  <span>{level < PASS_LEVELS ? `${num(into)} / ${num(need)} XP` : t('Bonus: {n} / {m} XP', { n: num(into), m: num(need) })}</span>
                  <span>{level < PASS_LEVELS ? t('Level {n} next', { n: level + 1 }) : t('{n} bonus levels', { n: bonusEarned })}</span>
                </span>
              </span>
            </div>
          </div>
        </div>
        <div className="relative mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
          {waiting > 0 && <motion.button type="button" data-pass-claim-all whileTap={{ scale: 0.95 }} onClick={() => { const got: { r: PassRewardT; track: Track; level: number }[] = []; if (claimAll(got)) showPassReward(got.map((h) => ({ r: h.r, premium: h.track === 'premium', level: h.level, sovereign: isSovereign(h.r) }))); }} className={`${btn} sov-sheen`} style={{ background: `linear-gradient(180deg, #f3d79c, #c99a4e)`, color: '#1c1408' }}>{t('Claim all rewards')} ({waiting})</motion.button>}
          {open && level < PASS_LEVELS && <motion.button type="button" data-pass-level-up whileTap={{ scale: 0.95 }} onClick={oneLevel} className={`${btn} flex items-center gap-1.5 text-white/80`} style={{ background: IOS.fill2 }}>{t('+1 level')} · <MoonstoneIcon size={14} />{LEVEL_PRICE}</motion.button>}
          <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-white/50"><MoonstoneIcon size={13} />{num(w.moonstones)}</span>
        </div>
      </div>

      <div ref={tabBar} data-pass-switch className="relative flex gap-1 rounded-[14px] p-1" style={{ background: 'rgba(255,255,255,0.05)' }}>
        {/* this switch's own light: one box that slides between its two buttons, nothing shared with the
            Daily / Weekly / Monthly switch below */}
        <span aria-hidden className="pointer-events-none absolute rounded-[12px]" style={{ top: 4, bottom: 4, left: 4, width: 'calc(50% - 6px)', transform: tab === 'rewards' ? 'translateX(calc(100% + 4px))' : 'translateX(0)', transition: calm ? 'none' : 'transform 0.42s cubic-bezier(0.34, 1.25, 0.64, 1)', background: 'linear-gradient(180deg, rgba(232,194,122,0.25), rgba(232,194,122,0.08))', boxShadow: 'inset 0 0 0 1px rgba(232,194,122,0.55)' }} />
        {tabBtn('tasks', 'Tasks', taskCount)}
        {tabBtn('rewards', 'Rewards', waiting)}
      </div>

      {/* the tab's content is always at least a screen tall, so the page under the switch never gets too short to
          stay where it is: the switch stays under your finger. The new tab slides in from its side by CSS, and
          if that animation doesn't run the content is simply there */}
      <div key={tab} className={`flex min-h-[calc(100dvh-4rem)] flex-col gap-3 ${calm ? 'pane-fade' : tabDir > 0 ? 'pane-in-r' : 'pane-in-l'}`} style={{ overflowAnchor: 'none' }}>
      {tab === 'tasks' ? <PassTasks open={open} /> : <>
        {!s.premium && open && <PremiumOffer onBuy={premium} />}
        {/* the levels */}
        <div className="rounded-[18px] border p-2.5 sm:p-3" style={{ borderColor: SHOP_LINE, background: 'rgba(255,255,255,0.02)' }}>
          <div className="flex gap-2">
            <div className="flex w-[22px] shrink-0 flex-col items-center gap-2 pt-[26px] sm:w-[26px]">
              <span className="flex h-[118px] items-center sm:h-[128px]"><span className="-rotate-90 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: ICE }}>{t('Free')}</span></span>
              <span className="flex h-[118px] items-center sm:h-[128px]"><span className="-rotate-90 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.18em]"><SovereignText>Premium</SovereignText></span></span>
            </div>
            <div ref={row} data-pass-row className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
              {FREE_TRACK.map((r, i) => {
                const n = i + 1;
                const here = n === level;
                return (
                  <div key={n} data-pass-level={n} className="flex shrink-0 flex-col items-center gap-2">
                    <span className="flex h-[18px] min-w-[30px] items-center justify-center rounded-full px-2 text-[11px] font-bold tabular-nums" style={here ? { background: ICE, color: '#0a1030' } : n < level ? { color: ICE } : { color: 'rgba(235,235,245,0.4)' }}>{n}</span>
                    <PassTile track="free" n={n} r={r} />
                    <PassTile track="premium" n={n} r={PREMIUM_TRACK[i]} />
                  </div>
                );
              })}
              <div className="flex w-[120px] shrink-0 flex-col items-center justify-center gap-2 rounded-[14px] border px-2 text-center" style={{ borderColor: SHOP_LINE }}>
                <StardustIcon size={34} />
                <span className="text-[11px] font-semibold leading-tight text-white/80">{t('After 60: every {n} XP is a bonus level', { n: num(LEVEL_XP) })}</span>
                <span className="text-[10px] leading-tight text-white/45">{t('200 Stardust, +1 Standard Fate on Premium')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* the skins it holds: one button, and the list (still pictures) only once you open it */}
        <motion.button type="button" data-pass-skins whileTap={{ scale: 0.97 }} onClick={() => { sfx.click(); setAllSkins(true); }} className="flex h-12 items-center justify-between rounded-[14px] px-4 text-[14px] font-semibold text-white" style={{ background: 'rgba(255,255,255,0.05)', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.1)' }}>
          <span>{t('Event-only skins in this pass')}</span>
          <span className="flex items-center gap-1.5 text-white/60">{t('See all skins ({n})', { n: skins.length })} <span aria-hidden>›</span></span>
        </motion.button>
        <Sheet open={allSkins} onClose={() => setAllSkins(false)} title={t('Event-only skins in this pass')}>
          <div onClick={(e) => e.stopPropagation()}>
          <div className="scrollbar-thin grid max-h-[62vh] grid-cols-3 gap-2 overflow-y-auto pb-1 min-[480px]:grid-cols-4">
              {skins.map(({ n, id, prem }) => {
                const f = itemById(id)!;
                const mine = w.owned.includes(id);
                const sov = f.rarity === 'sovereign';
                return (
                  <div key={id} className={`relative flex flex-col items-center gap-1 overflow-hidden rounded-[14px] px-1.5 pb-2 pt-3 text-center ${sov ? '' : 'border'}`} style={{ borderColor: SHOP_LINE, background: sov ? undefined : `radial-gradient(70% 55% at 50% 38%, ${RARITY[f.rarity].color}26, transparent 75%), ${SHOP_CARD}` }}>
                    {sov && <GiltEdge radius={14} />}
                    <span className="relative"><Still><Preview frame={f} size={58} /></Still></span>
                    <span className="relative line-clamp-1 text-[11px] font-semibold text-white sm:text-[12px]">{t(f.name)}</span>
                    <span className="relative text-[10px] font-semibold uppercase tracking-wide">{mine ? <span style={{ color: ICE }}>{t('Yours')}</span> : prem ? <SovereignText>{`Lv ${n} · Sovereign`}</SovereignText> : <span style={{ color: ICE }}>{`Lv ${n} · ${t('Free')}`}</span>}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Sheet>
      </>}
      </div>
    </div>
  );
}

function ShopMall() {
  usePrefs();
  const w = wallet();
  const [cat, setCat] = useState<MallCat>(() => { const s = shopStart(); return s === 'pass' ? 'pass' : s === 'moon' ? 'moon' : 'hot'; });
  const [sub, setSub] = useState(0);
  const poor = (what: 'coins' | 'shards' | 'ms') => { sfx.error(); toast(what === 'coins' ? t('Not enough Stardust. Play a game or claim the daily bonus.') : what === 'ms' ? t('Not enough Moonstone. Claim your free Moonstone every day, or get it from achievements, level rewards, events and the roulette jackpot.') : t('Not enough shards. Duplicates from wishes turn into shards.'), 'warn'); };
  const after = (r: BuyResult, ok: () => void, what: 'coins' | 'shards' | 'ms') => { if (r === 'ok') ok(); else if (r === 'poor') poor(what); else { sfx.error(); toast(r === 'full' ? t('That one is already at C6.') : t('Sold out for now. It comes back when the timer runs out.'), 'warn'); } };
  const buy = (n: 1 | 10, kind: FateKind) => () => {
    if (buyFates(n, kind)) { sfx.coin(); toast(t('+{n} {item}', { n, item: t(fateName(kind)) }), 'success'); } else poor('coins');
  };
  const coin = (n: number, old?: number) => <><CoinIcon size={16} />{num(n)}{old && <span className="ml-1 text-[11px] font-medium text-white/65 line-through">{num(old)}</span>}</>;
  const shard = (n: number) => <><ShardIcon size={15} />{num(n)}</>;
  const moon = (n: number) => <><MoonstoneIcon size={16} />{num(n)}</>;
  const fateItem = (kind: FateKind, n: 1 | 10, tone: MallItem['tone']): MallItem => {
    const deal = kind === 'standard' && n === 10 && !w.firstTenUsed;
    return {
      key: `${kind}-${n}`, name: t(fateName(kind)), art: <FateIcon size={n === 10 ? 66 : 56} kind={kind} />, count: n, tone,
      price: coin(deal ? FIRST_TEN_PRICE : n === 10 ? TEN_FATE_PRICE : FATE_PRICE, deal ? TEN_FATE_PRICE : undefined),
      badge: deal ? `−50% · ${t('Once only')}` : undefined, sub: `${t(KIND_FOR[kind])} · ${t('you have {n}', { n: fatesOf(kind) })}`, onBuy: buy(n, kind)
    };
  };
  const fateTrade = (kind: 'enhanced' | 'standard'): MallItem => ({
    key: `trade-${kind}`, name: t(fateName(kind)), art: <FateIcon size={56} kind={kind} />, tone: 'ice', disabled: w.shards < SHARDS_PER_FATE,
    price: shard(SHARDS_PER_FATE), sub: t('No weekly limit'),
    onBuy: () => { if (exchangeShards(kind)) { sfx.reveal(); toast(t('+1 {item}', { item: t(fateName(kind)) }), 'success'); } }
  });
  const left = tradesLeft();
  const gameTrade = (kind: FateKind): MallItem => ({
    key: `trade-${kind}`, name: t(fateName(kind)), art: <FateIcon size={56} kind={kind} />, tone: 'ice', soldOut: left <= 0 ? t('Sold out') : undefined,
    price: shard(SHARDS_PER_FATE), sub: t('{n} of {m} left this week', { n: left, m: TRADE_LIMIT }),
    onBuy: () => after(tradeForGame(kind), () => { sfx.reveal(); toast(t('+1 {item}', { item: t(fateName(kind)) }), 'success'); }, 'shards')
  });
  const starItem = (f: FrameDef): MallItem => {
    const myth = STAR_MYTHS.includes(f.id);
    const n = starLeft(f.id), st = copyState(f.id), c = consOf(f.id) + (w.stellas[f.id] ?? 0);
    return {
      key: `star-${f.id}`, name: t(f.name), art: <Preview frame={f} size={62} />, tone: myth ? 'violet' : 'gold',
      badge: st === 'new' ? t('New') : undefined, price: shard(myth ? STAR_MYTH_PRICE : STAR_LEG_PRICE),
      sub: `${st === 'new' ? t(myth ? 'Mythical' : 'Legendary') : st === 'full' ? 'C6' : `C${c} → C${c + 1}`} · ${n}/${myth ? STAR_MYTH_LIMIT : STAR_LEG_LIMIT}`,
      soldOut: n <= 0 ? t('Sold out') : st === 'full' ? t('Maxed') : undefined,
      onBuy: () => after(buyStar(f.id), () => { sfx.reveal(); toast(st === 'new' ? t('{name} is yours!', { name: t(f.name) }) : t('A new star for {name}. Light it in the Closet.', { name: t(f.name) }), 'success'); }, 'shards')
    };
  };
  const b = boosts();
  const boostItem = (kind: 'xp' | 'coin'): MallItem => ({
    key: `boost-${kind}`, name: t(kind === 'xp' ? 'XP card' : 'Stardust card'), art: <BoostArt kind={kind} />, tone: kind === 'xp' ? 'green' : 'gold',
    price: coin(kind === 'xp' ? XP_CARD_PRICE : COIN_CARD_PRICE), badge: (kind === 'xp' ? b.xp : b.coin) > 0 ? t('{n} games left', { n: kind === 'xp' ? b.xp : b.coin }) : undefined,
    sub: t(kind === 'xp' ? '2× XP for your next {n} games' : '2× Stardust for your next {n} games', { n: BOOST_GAMES }),
    onBuy: () => after(buyBoost(kind), () => { sfx.coin(); toast(t(kind === 'xp' ? 'XP card on: 2× XP for your next {n} games' : 'Stardust card on: 2× Stardust for your next {n} games', { n: BOOST_GAMES }), 'success'); }, 'coins')
  });
  const dealItem = (d: Deal): MallItem => {
    const done = dealBought(d.id);
    return {
      key: `deal-${d.id}`, name: t(d.name), art: <DealArt d={d} />, tone: 'rose', badge: `−${Math.round((1 - d.price / d.was) * 100)}%`,
      price: coin(d.price, d.was), sub: t('One a day'), soldOut: done ? t('Bought') : undefined,
      onBuy: () => after(buyDeal(d.id), () => { sfx.coin(); toast(t('Deal bought: {name}', { name: t(d.name) }), 'success'); }, 'coins')
    };
  };
  const spun = spunToday();
  const wheelItem: MallItem = { key: 'wheel', name: t('Daily Roulette'), art: <MiniWheel />, tone: 'violet', badge: spun ? undefined : t('Free'), sub: spun ? t('Come back tomorrow') : t('One free spin today'), price: <>{t(spun ? 'Look' : 'Spin')} ›</>, onBuy: () => { sfx.click(); setCat('wheel'); setSub(0); } };
  const rewardsItem: MallItem = { key: 'rewards', name: t('Rewards'), art: <span style={{ color: GOLD }}><CatIcon id="rewards" size={56} /></span>, tone: 'gold', badge: claimable() > 0 ? String(claimable()) : undefined, sub: t('Streak, missions, achievements'), price: <>{t('Open')} ›</>, onBuy: () => { sfx.click(); navigate('/rewards'); } };
  const moonArt = (m: MoonItem) => m.icon === 'shards' ? <ShardIcon size={56} /> : m.icon === 'coins' ? <StardustIcon size={58} /> : m.icon === 'cards' ? <span className="flex items-center"><BoostArt kind="xp" size={50} /><span className="-ml-3 rotate-6"><BoostArt kind="coin" size={50} /></span></span> : <FateIcon size={m.count ? 66 : 56} kind={m.icon} />;
  const moonItem = (m: MoonItem): MallItem => ({
    key: m.id, name: t(m.name), art: moonArt(m), tone: 'ice', count: m.count, price: moon(m.cost), disabled: w.moonstones < m.cost, sub: t('Paid with Moonstone'),
    onBuy: () => after(buyMoon(m.id), () => { sfx.coin(); toast(t('Bought: {name}', { name: m.count ? `${m.count}× ${t(m.name)}` : t(m.name) }), 'success'); }, 'ms')
  });
  const packItem = (pk: MoonPack, k: number): MallItem => {
    const first = packFirst(pk), bonus = packBonus(pk);
    return {
      key: `pack-${pk.ms}`, name: `${num(pk.ms)} Moonstone`, tone: 'ice', badge: first ? t('First buy ×2') : `+${num(bonus)} ${t('bonus')}`,
      sub: `${t('You get')} ${num(pk.ms + bonus)}`, soldOut: t('Coming soon'),
      art: <span className="flex items-end">{Array.from({ length: Math.min(Math.ceil((k + 1) / 2), 4) }, (_, j) => <span key={j} className={j ? '-ml-4' : ''}><MoonstoneIcon size={56 - j * 6} /></span>)}</span>,
      price: <>Rp {num(pk.price)}</>, onBuy: () => {}
    };
  };
  const msDone = msClaimedToday();
  const dailyMsItem: MallItem = {
    key: 'daily-ms', name: t('Daily Moonstone'), tone: 'ice', badge: msDone ? undefined : t('Free'),
    art: <span className="flex items-end"><MoonstoneIcon size={56} /><span className="-ml-4"><MoonstoneIcon size={44} /></span></span>,
    sub: msDone ? t('Come back tomorrow') : t('{n} Moonstone, once a day', { n: DAILY_MS }), soldOut: msDone ? t('Claimed') : undefined,
    price: <>{t('Claim')} ›</>,
    onBuy: () => after(claimDailyMs(), () => { sfx.coin(); toast(t('+{n} Moonstone', { n: DAILY_MS }), 'success'); }, 'ms')
  };
  const wpDay = weekPackDay(), wpReady = weekPackReady();
  const weekPackItem: MallItem = wpDay === null ? {
    key: 'week-pack', name: t('Weekly Moon Pack'), tone: 'ice', badge: t('Worth {n}', { n: '182 🌙' }),
    art: <span className="flex items-center"><FateIcon size={56} kind="enhanced" /><span className="-ml-3"><ShardIcon size={40} /></span></span>,
    sub: t('1 Enhanced Fate + 100 shards a day for {n} days', { n: WEEK_PACK_DAYS }), price: moon(WEEK_PACK_COST), disabled: w.moonstones < WEEK_PACK_COST,
    onBuy: () => after(buyWeekPack(), () => { sfx.coin(); toast(t('Weekly Moon Pack on: claim day 1 now'), 'success'); }, 'ms')
  } : {
    key: 'week-pack', name: t('Weekly Moon Pack'), tone: 'ice', badge: t('Day {n} of {m}', { n: wpDay + 1, m: WEEK_PACK_DAYS }),
    art: <span className="flex items-center"><FateIcon size={56} kind="enhanced" /><span className="-ml-3"><ShardIcon size={40} /></span></span>,
    sub: wpReady ? t('1 Enhanced Fate + 100 shards') : t('Come back tomorrow'), soldOut: wpReady ? undefined : t('Claimed'), price: <>{t('Claim')} ›</>,
    onBuy: () => after(claimWeekPack(), () => { sfx.coin(); toast(t('+1 Enhanced Fate, +100 shards'), 'success'); }, 'ms')
  };
  const pw = claimWaiting(), pl = passLevel().level;
  const passItem: MallItem = { key: 'pass', name: PASS_NAME, art: <Preview frame={itemById(SEASON.hero)} size={70} />, tone: 'ice', badge: pw > 0 ? t('{n} to claim', { n: pw }) : t('New'), sub: `Lv ${pl} / ${PASS_LEVELS} · ${t(SEASON.theme)}`, price: <>{t('Open')} ›</>, onBuy: () => { sfx.click(); setCat('pass'); setSub(0); } };
  const deals = todaysDeals();
  const legs = starLegendaries();
  const round = starRound();

  const CATS: { id: MallCat; label: string; icon: string; dot?: boolean; tabs: { label: string; strip?: ReactNode; items?: MallItem[]; body?: ReactNode }[] }[] = [
    { id: 'hot', label: 'Hot Picks', icon: '🔥', tabs: [{ label: 'Hot Picks', items: [
      ...(passOpen() || claimWaiting() > 0 ? [passItem] : []), ...(msDone ? [] : [dailyMsItem]), ...(wpReady ? [weekPackItem] : []), wheelItem, ...deals.slice(0, 2).map(dealItem), ...(!w.firstTenUsed ? [fateItem('standard', 10, 'violet')] : []), fateItem('enhanced', 10, 'violet'), fateItem('enhanced', 1, 'violet'), fateItem('standard', 1, 'warm'), boostItem('coin'), ...starMythicals().slice(0, 1).map(starItem), rewardsItem
    ] }] },
    { id: 'pass', label: 'Battle Pass', icon: '🎫', dot: passOpen() && (claimWaiting() > 0 || !checkedIn()), tabs: [{ label: 'Battle Pass', body: <BattlePass /> }] },
    { id: 'moon', label: 'Moonstone', icon: '🌙', dot: !msDone || wpReady, tabs: [
      { label: 'Spend', strip: <ShopStrip text={t('Moonstone is the premium currency. Spend it for Fates, shards and Stardust at a much better rate.')} />, items: [dailyMsItem, weekPackItem, ...MOON_SHOP.map(moonItem)] },
      { label: 'Top up', strip: <ShopStrip text={t('The first buy of each pack doubles it, every buy after that adds 20%. Buying is not open yet: for now you get Moonstone every day for free, and from achievements, level rewards, events and the roulette jackpot.')} />, items: MOON_PACKS.map(packItem) }
    ] },
    { id: 'deals', label: 'Deals!', icon: '🏷️', tabs: [{ label: 'Today’s Deals', strip: <ShopStrip text={t('Three new deals every day, one of each.')} end={dayEnds()} />, items: deals.map(dealItem) }] },
    { id: 'fates', label: 'Fates', icon: '✦', tabs: [
      { label: 'Banner Fates', items: (['enhanced', 'standard'] as const).flatMap((k) => ([1, 10] as const).map((n) => fateItem(k, n, k === 'enhanced' ? 'violet' : 'warm'))) },
      { label: 'Game Fates', items: SHOP_GAME_KINDS.flatMap((k) => ([1, 10] as const).map((n) => fateItem(k, n, 'warm'))) }
    ] },
    { id: 'star', label: 'Star Shop', icon: '🌟', tabs: [
      { label: 'Mythical', strip: <ShopStrip text={t('Trade shards for a standard Mythical, or the next star of its constellation. One of each a week.')} end={weekEnds()} />, items: starMythicals().map(starItem) },
      { label: 'Legendary', strip: <ShopStrip text={t('Four Legendaries, picked again every 7 weeks. Two of each per round.')} end={round.ends} />, items: legs.map(starItem) }
    ] },
    { id: 'trade', label: 'Shard Exchange', icon: '💎', tabs: [
      { label: 'Night’s Fate', strip: <ShopStrip text={t('{n} shards → 1', { n: SHARDS_PER_FATE })} />, items: [fateTrade('enhanced'), fateTrade('standard')] },
      { label: 'Game currency', strip: <ShopStrip text={t('{n} trades a week in all, for any game.', { n: TRADE_LIMIT })} end={weekEnds()} />, items: SHOP_GAME_KINDS.map(gameTrade) }
    ] },
    { id: 'boost', label: 'Boost Cards', icon: '⚡', tabs: [{ label: 'Boost Cards', strip: <ShopStrip text={t('A card works for your next {n} finished games. Buy more and the games add up.', { n: BOOST_GAMES })} />, items: [boostItem('xp'), boostItem('coin')] }] },
    { id: 'wheel', label: 'Daily Roulette', icon: '🎡', dot: !spun, tabs: [{ label: 'Daily Roulette', body: <Roulette /> }] },
    { id: 'rewards', label: 'Rewards', icon: '🎁', tabs: [{ label: 'Rewards', items: [rewardsItem] }] }
  ];
  const catalog = useRef<HTMLElement>(null);
  const categories = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (catalog.current) catalog.current.scrollTop = 0;
  }, [cat, sub]);
  useLayoutEffect(() => {
    // Also reveal the selection after a wallet shortcut or a change of orientation.
    const reveal = () => categories.current?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
    reveal();
    window.addEventListener('resize', reveal);
    return () => window.removeEventListener('resize', reveal);
  }, [cat]);

  const selectCategory = (id: MallCat) => {
    sfx.select();
    setCat(id);
    setSub(0);
  };
  const cur = CATS.find((c) => c.id === cat)!;
  const tab = cur.tabs[Math.min(sub, cur.tabs.length - 1)];
  return (
    <div data-shop-mall className="mt-3 flex min-h-0 flex-1 flex-col text-white" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <header className="relative isolate shrink-0 overflow-hidden rounded-[20px] border border-white/15 bg-gradient-to-br from-[#211735] via-[#402865] to-[#8d589b]">
        <MarketSky />
        <div className="relative flex min-h-[122px] flex-col items-start justify-center gap-3 bg-gradient-to-r from-[#140e26] via-[#211532]/50 via-40% to-transparent to-80% px-3 py-3 sm:min-h-[156px] sm:px-7 [@media(max-height:700px)]:!min-h-0 [@media(max-height:700px)]:gap-1 [@media(max-height:700px)]:py-1.5">
          <h2 className="text-[26px] font-bold capitalize leading-tight tracking-tight min-[375px]:text-[30px] text-[#ffedc9] sm:text-[42px] [@media(max-height:560px)]:hidden" style={{ fontFamily: 'Georgia, serif', textShadow: '0 2px 10px #130b23' }}>{t('Night market')}</h2>
          <div className="flex max-w-full flex-wrap items-center gap-1.5 text-[12px] font-semibold tabular-nums sm:gap-2 sm:text-[14px]">
            <span className={PURSE_CLASS}><span className="sr-only">{t('Stardust')} </span><CoinIcon size={17} />{num(w.coins)}</span>
            <span className={PURSE_CLASS}><span className="sr-only">{t('shards')} </span><ShardIcon size={16} />{num(w.shards)}</span>
            <button type="button" data-moon-purse onClick={() => selectCategory('moon')} className={PURSE_CLASS + ' hover:bg-[#332b59]'}><span className="sr-only">{t('Moonstone')} </span><MoonstoneIcon size={17} />{num(w.moonstones)}<span aria-hidden className="text-[16px] text-[#acdfff]">+</span></button>
          </div>
        </div>
      </header>

      <div className="mt-2 flex min-h-0 flex-1 flex-col gap-3 md:mt-4 md:flex-row md:gap-5">
        <nav ref={categories} aria-label={t('Shop')}
          className="no-scrollbar -mx-4 flex shrink-0 gap-4 overflow-x-auto overscroll-contain border-b border-white/10 px-4 [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%_-_24px),transparent)] md:mx-0 md:w-[184px] md:px-0 md:[mask-image:none] md:flex-col md:gap-0 md:overflow-x-hidden md:overflow-y-auto md:border-b-0 md:border-r lg:w-[204px]">
          {CATS.map((c) => {
            const on = cat === c.id;
            return (
              <button key={c.id} type="button" data-mall-cat={c.id} aria-pressed={on} onClick={() => selectCategory(c.id)}
                className={`relative flex min-h-[60px] shrink-0 flex-col items-center justify-center gap-1.5 whitespace-nowrap px-1 text-[12px] font-semibold transition-colors focus-visible:outline-offset-[-2px] md:min-h-11 md:grow md:flex-row md:justify-start md:gap-2.5 md:px-3 md:text-[13px] lg:text-[14px] ${on ? 'text-[#ffda94]' : 'text-[#bdb4cf] hover:text-white'}`}>
                <CatIcon id={c.id} size={19} /><span>{t(c.label)}</span>
                {on && <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-current md:inset-x-auto md:inset-y-2 md:left-0 md:h-auto md:w-[3px]" />}
                {c.id === 'rewards' && claimable() > 0 && <span className="absolute right-0 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c63358] px-1 text-[10px] text-white md:static md:ml-auto">{claimable()}</span>}
                {c.dot && <span className="absolute left-1/2 top-1 ml-3 h-1.5 w-1.5 rounded-full bg-[#ff627e] md:static md:ml-auto" />}
              </button>
            );
          })}
        </nav>
        <section data-shop-catalog ref={catalog} aria-label={t(cur.label)} tabIndex={0}
          className={`min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain pb-4 [scrollbar-width:thin] [scrollbar-color:#786891_transparent] focus-visible:outline-offset-[-2px] ${tab.items ? '[mask-image:linear-gradient(black_calc(100%_-_16px),transparent)]' : ''}`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <CatIcon id={cat} size={22} />
            <h3 className="mr-auto text-[20px] font-bold tracking-tight sm:text-[23px]">{t(cur.label)}</h3>
            {cur.tabs.length > 1 && (
              <div className="flex max-w-full flex-wrap gap-0.5 rounded-[12px] p-0.5" style={{ background: IOS.fill2 }}>
                {cur.tabs.map((tb, k) => (
                  <button key={tb.label} type="button" data-mall-tab={k} aria-pressed={tab === tb} onClick={() => { sfx.click(); setSub(k); }} className="relative min-h-10 rounded-[10px] px-2.5 py-1 text-[13px] font-semibold text-white/90 lg:text-[14px]">
                    {tab === tb && <motion.span layoutId="mall-tab" transition={SPRING} className="absolute inset-0 rounded-[7px]" style={{ background: '#584175', boxShadow: '0 1px 3px rgba(0,0,0,0.4)' }} />}
                    <span className="relative">{t(tb.label)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {tab.strip}
          {/* the goods */}
          {/* a plain box that fades in by CSS: if the animation never runs, the goods are simply there */}
          <div key={`${cat}-${sub}`} className="pane-fade">
              {tab.body ?? (
                <div className="mt-3 grid grid-cols-2 gap-2.5 min-[520px]:grid-cols-3 sm:gap-3 lg:grid-cols-4">
                  {tab.items!.map((it, k) => <MallCard key={it.key} it={it} k={k} />)}
                </div>
              )}
          </div>
          <div className="mt-5 flex flex-col gap-1 border-t py-3 text-[12px] text-white/65 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: SHOP_LINE }}>
            <span>{t('Earn Stardust: +20 for every game you finish, +40 more when you win, and a daily bonus.')}</span>
            <span className="shrink-0">{t('Duplicates turn into shards.')}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

/** One row of tabs that slides sideways at every size, never a second row: swipe it, use the trackpad, or turn the
 * mouse wheel over it. Soft fades show there is more, arrows appear where there is a pointer, and the tab you're on
 * (`active`, a selector) is slid into the middle when it changes. */
function SlideStrip({ children, data, active, calm, className = '', equal = false }: { children: ReactNode; data: string; active: string; calm: boolean; className?: string; equal?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const look = () => setEdge((o) => { const l = el.scrollLeft > 2, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 2; return o.l === l && o.r === r ? o : { l, r }; });
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth + 1) return;
      const max = el.scrollWidth - el.clientWidth;
      if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return; // at the end the page scrolls on
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    look();
    el.addEventListener('scroll', look, { passive: true });
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('resize', look);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(look);
    ro?.observe(el);
    return () => { el.removeEventListener('scroll', look); el.removeEventListener('wheel', wheel); window.removeEventListener('resize', look); ro?.disconnect(); };
  }, []);
  useEffect(() => {
    const el = ref.current;
    const tab = el?.querySelector<HTMLElement>(active);
    if (!el || !tab) return;
    const left = Math.max(0, tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2);
    if (Math.abs(left - el.scrollLeft) > 2) el.scrollTo?.({ left, behavior: calm ? 'auto' : 'smooth' });
  }, [active, calm]);
  const nudge = (d: number) => { const el = ref.current; if (el) el.scrollBy?.({ left: d * el.clientWidth * 0.7, behavior: calm ? 'auto' : 'smooth' }); };
  const fade = `linear-gradient(to right, ${edge.l ? 'transparent 0, #000 36px' : '#000 0'}, ${edge.r ? '#000 calc(100% - 36px), transparent 100%' : '#000 100%'})`;
  const arrow = 'absolute top-1/2 z-[2] hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[15px] font-bold text-white/85 [@media(hover:hover)]:flex';
  const arrowStyle: CSSProperties = { background: 'rgba(30,30,36,0.92)', boxShadow: '0 2px 10px rgba(0,0,0,0.5), inset 0 0 0 0.5px rgba(255,255,255,0.2)' };
  return (
    <div className={`relative ${className}`}>
      <div ref={ref} data-slide-strip={data} className="no-scrollbar relative -mx-4 overflow-x-auto px-4 pt-1 lg:mx-0 lg:px-0" style={{ scrollSnapType: 'x proximity', scrollPaddingInline: 16, WebkitMaskImage: fade, maskImage: fade, overscrollBehaviorX: 'contain' }}>
        <div className={`${equal ? 'grid grid-flow-col auto-cols-fr' : 'flex'} w-max min-w-full gap-1 rounded-[16px] p-1`} style={{ background: 'rgba(255,255,255,0.04)', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.12)' }} {...{ [`data-${data}`]: '' }}>{children}</div>
      </div>
      {edge.l && <button type="button" aria-label={t('Back')} className={`${arrow} -left-2 lg:-left-3`} style={arrowStyle} onClick={() => { sfx.select(); nudge(-1); }}>‹</button>}
      {edge.r && <button type="button" aria-label={t('More')} className={`${arrow} -right-2 lg:-right-3`} style={arrowStyle} onClick={() => { sfx.select(); nudge(1); }}>›</button>}
    </div>
  );
}

/** a tab in a SlideStrip: the same size everywhere, and on wider screens they share out any spare room */
const STRIP_TAB = 'relative w-[78px] shrink-0 cursor-pointer rounded-[12px] sm:w-auto sm:min-w-[104px] sm:flex-1';
const STRIP_SNAP: CSSProperties = { height: 58, scrollSnapAlign: 'center' };

/** Local collection tools shared by both looks. Filters only touch the owned grid. */
function useWardrobe(slot: Slot) {
  const prefs = usePrefs();
  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState<Rarity | ''>('');
  const [pinned, setPinned] = useState(false);
  useEffect(() => { setQuery(''); setRarity(''); setPinned(false); }, [slot]);
  const ids = new Set(prefs.owned);
  const stars = new Set(prefs.favouriteSkins);
  const all = FRAMES.filter(f => !f.tone && slotOf(f) === slot && ids.has(f.id));
  const term = query.trim().toLowerCase();
  const matches = all.filter(f => (!rarity || f.rarity === rarity) && (!pinned || stars.has(f.id))
    && (t(f.name) + ' ' + f.name).toLowerCase().includes(term));
  const controls = (
    <div className="mb-3 font-sans text-[13px]">
      <div className="flex gap-2">
        <input data-skin-search type="search" value={query} onChange={e => setQuery(e.target.value)}
          aria-label={t('Search collection')} placeholder={t('Search collection')}
          className="h-11 min-w-0 flex-1 rounded-[12px] border border-white/15 bg-black/25 px-3 text-[16px] text-white placeholder:text-white/55" />
        <select data-rarity-filter value={rarity} onChange={e => setRarity(e.target.value as Rarity | '')}
          aria-label={t('All rarities')} className="max-w-[36%] rounded-[12px] border border-white/15 bg-[#1b1726] px-2 text-white">
          <option value="">{t('All rarities')}</option>
          {[...RARITY_ORDER].reverse().filter(r => all.some(f => f.rarity === r)).map(r =>
            <option key={r} value={r}>{t(RARITY[r].name)}</option>)}
        </select>
        <button type="button" data-favourites aria-label={t('Favourites')} title={t('Favourites')} aria-pressed={pinned}
          className="h-11 w-11 shrink-0 rounded-full border border-white/15 text-xl text-[#ffe1a0] aria-pressed:bg-[#ffe1a0] aria-pressed:text-black"
          onClick={() => setPinned(!pinned)}>{pinned ? '★' : '☆'}</button>
      </div>
      {!matches.length && (term || rarity || pinned) && <p role="status" className="py-6 text-center text-white/70">{t('No matches in this collection.')}</p>}
    </div>
  );
  const pin = (f: FrameDef) => (
    <button type="button" data-favourite={f.id} aria-pressed={stars.has(f.id)} aria-label={t('Favourites') + ' · ' + t(f.name)}
      className="absolute left-0 top-0 z-10 grid h-8 w-8 place-items-center rounded-full text-[19px] text-white/65 drop-shadow-md aria-pressed:text-[#ffda83]"
      onClick={() => {
        const next = new Set(stars);
        if (next.has(f.id)) next.delete(f.id); else next.add(f.id);
        setPrefs({ favouriteSkins: [...next] });
      }}>{stars.has(f.id) ? '★' : '☆'}</button>
  );
  return { matches, controls, pin, total: all.length };
}

export function GachaScreen({ tab = 'wish' }: { tab?: 'wish' | 'closet' | 'shop' }) {
  return useLook() === 'classic' ? <GachaClassic initial={tab} /> : <GachaModern tab={tab} />;
}

function GachaModern({ tab = 'wish' }: { tab?: 'wish' | 'closet' | 'shop' }) {
  const prefs = usePrefs();
  const w = wallet();
  const [results, setResults] = useState<PullResult[] | null>(null);
  const [buying, setBuying] = useState<1 | 10 | null>(null);
  const [consOf, setConsOf] = useState<string | null>(null);
  const [upgraded, setUpgraded] = useState<{ id: string; level: number } | null>(null);
  const [slot, setSlot] = useState<Slot>('frame');
  const wardrobe = useWardrobe(slot);
  const worn = itemById(wornIn(slot));
  const SLOT_LABEL: Record<Slot, string> = { frame: 'Frames', card: 'Mafia cards', polaroid: 'Undercover photos', dossier: 'Cold Case folders', sketchbook: 'Sketch papers', casefile: 'Case notebooks', moth: 'Luna', clue: 'Profiler cards', board: 'Night Cipher boards' };
  const NONE_LABEL: Record<Slot, string> = { frame: 'No frame', card: 'Default card', polaroid: 'Default photo', dossier: 'Default folder', sketchbook: 'Default paper', casefile: 'Default notebook', moth: 'Classic Luna', clue: 'Default card', board: 'Blood wall' };
  const SLOT_HELP: Record<Slot, string> = {
    frame: '', card: 'The back of your role card when Mafia deals the roles. From the Moonlit Deck banner.', polaroid: '',
    dossier: 'The case folder that holds the secret in Cold Case. From the Classified banner.',
    sketchbook: 'The paper you draw on in Sketch Artist. From the Ink & Paper banner.',
    casefile: 'Your notebook and case file in Case of the Day. From the Lamplight Archive banner.',
    moth: 'Luna the moth, who flies to the moon in Deep Cover. From the Moonward Wings banner.',
    clue: 'Your clue cards in Profiler. From the Case Board banner.',
    board: 'The whole board in Night Cipher: stones, wall, trail and splash. From the Blood Wall banner.'
  };
  const today = new Date().toISOString().slice(0, 10);
  const dailyReady = prefs.lastDaily !== today;
  const calmCloset = useCalm() || useSaverLevel() >= 3;

  // first visit: a starting purse
  useEffect(() => {
    if (prefs.coins === undefined) {
      setPrefs({ coins: w.coins });
      setTimeout(() => toast(t('Welcome! Here are {n} Stardust to start.', { n: w.coins }), 'success'), 300);
    }
  }, []);

  const [game, setGame] = useState<WishGame>('profile');
  const [bannerId, setBannerId] = useState<BannerId>(() => wishStart() ?? (bannerOpen(BANNERS.find((x) => x.id === 'aurora')!) ? 'aurora' : bannerOpen(BANNERS.find((x) => x.id === 'charm')!) ? 'charm' : 'standard'));
  useEffect(() => { const id = setTimeout(clearWishStart, 500); return () => clearTimeout(id); }, []);
  const pickGame = (g: WishGame) => { setGame(g); const first = wishBanners(g)[0]; if (first) setBannerId(first); };
  useEffect(() => { const shown = wishBanners(game); if (WISH_GAMES.find((x) => x.id === game)!.banners.includes(bannerId) && !shown.includes(bannerId) && shown[0]) setBannerId(shown[0]); }, [game, bannerId]);
  const cur = BANNERS.find((b) => b.id === bannerId)!;
  const ownPity = !cur.endsAt && cur.slot !== 'frame' ? w.bpity[bannerId] ?? { leg: 0, myth: 0 } : null;
  const gameKinds = [...new Set(WISH_GAMES.find((x) => x.id === game)!.banners.filter((b) => bannerOpen(BANNERS.find((x) => x.id === b)!)).map(fateFor))];
  const doPull = (n: 1 | 10) => {
    sfx.click();
    if (fatesOf(fateFor(bannerId)) < n) { setBuying(n); return; }
    const res = pull(n, bannerId);
    if (res) setResults(res);
  };
  const tenPrice = w.firstTenUsed ? TEN_FATE_PRICE : FIRST_TEN_PRICE;
  const owned = new Set(w.owned);

  return (
    <div className={`ios relative overflow-x-clip ${tab === 'shop' ? '' : 'min-h-screen pb-12'} ${tab === 'closet' ? 'lg:flex lg:h-[100dvh] lg:flex-col lg:overflow-hidden lg:pb-0' : ''}`} style={{ fontFamily: IOS.font, color: IOS.label, background: tab === 'wish' ? 'radial-gradient(70% 45% at 50% 0%, rgba(160,110,255,0.22), transparent 70%), linear-gradient(180deg, #0d0a16, #000 70%)' : tab === 'closet' ? 'radial-gradient(70% 45% at 50% 0%, rgba(255,255,255,0.06), transparent 70%), linear-gradient(180deg, #0c0c0f, #000 70%)' : 'radial-gradient(70% 45% at 50% 0%, rgba(149,99,219,0.2), transparent 70%), linear-gradient(180deg, #110d1c, #07050b 70%)' }}>
      {Array.from({ length: 30 }, (_, k) => <span key={k} className="pointer-events-none absolute h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, top: `${(k * 53) % 50}%`, opacity: 0.1 + ((k * 7) % 10) / 40 }} />)}
      <div className={`relative mx-auto px-4 ${tab === 'closet' || tab === 'shop' ? 'max-w-3xl lg:max-w-6xl' : 'max-w-3xl'} ${tab === 'shop' ? SHOP_VIEWPORT : tab === 'closet' ? 'lg:flex lg:min-h-0 lg:w-full lg:flex-1 lg:flex-col' : ''}`}>
        <NavBar back="/" backLabel="Nightfalls" title={tab === 'wish' ? 'WISH' : tab === 'closet' ? t('Closet') : t('Shop')} tint="#c9a2ff" right={
          <div className="flex gap-1.5">
            {([['closet', '👔', t('Closet')], ['wish', '✨', 'WISH'], ['shop', '🛍️', t('Shop')]] as const).filter(([k]) => k !== tab).map(([k, icon, label]) => (
              <motion.button key={k} type="button" whileTap={{ scale: 0.9 }} onClick={() => { sfx.click(); navigate('/' + k); }} aria-label={label} title={label} className="flex h-9 w-9 items-center justify-center rounded-full text-[16px]" style={{ background: IOS.fill2 }}>{icon}</motion.button>
            ))}
          </div>
        } />
        {tab === 'wish' && (
          <div className="mt-1 flex flex-wrap justify-center gap-2">
            {gameKinds.map((k) => <Count key={k} icon={<FateIcon size={18} kind={k} />} n={fatesOf(k)} />)}
            <button type="button" onClick={() => { sfx.click(); navigate('/shop'); }} className="contents"><Count icon={<CoinIcon size={16} />} n={w.coins} plus /></button>
            <Count icon={<ShardIcon size={16} />} n={w.shards} />
          </div>
        )}

        {tab === 'wish' && <WishTab game={game} setGame={pickGame} bannerId={bannerId} setBannerId={setBannerId} pity={ownPity ? ownPity.leg : w.pity} mpity={ownPity ? ownPity.myth : BANNERS.find((x) => x.id === bannerId)?.endsAt ? w.mythicPity : w.mythicPityStd} guaranteed={w.guaranteed} fates={fatesOf(fateFor(bannerId))} firstTenUsed={w.firstTenUsed} onPull={doPull} />}

        {tab === 'shop' && <ShopMall />}

        {tab === 'closet' && (() => {
          const closetCalm = calmCloset;
          const slotIcon: Record<Slot, string> = { frame: '👤', card: '🃏', polaroid: '📸', dossier: '🗂️', sketchbook: '✏️', casefile: '📒', moth: '🦋', clue: '🔎', board: '🩸' };
          // a frame's second colour is picked on the frame, not shown or counted on its own
          const items = FRAMES.filter((f) => !f.tone && slotOf(f) === slot && (owned.has(f.id) || isReleased(f)));
          const have = items.filter((f) => owned.has(f.id)).length;
          const shown = [...wardrobe.matches].sort((a, b) => sortRank(b.rarity) - sortRank(a.rarity));
          const missing = items.filter((f) => !owned.has(f.id));
          return (
          <div className="pb-6 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[320px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-6 lg:pb-0">
            {/* on a tablet or laptop the screen is split in two that never move against each other: what you
                wear on the left, and the collection on the right, which scrolls inside its own box. The page
                itself doesn't scroll there, so the left side can't slide away and nothing passes under the
                title. On a phone it is one page with what you wear on top */}
            <div className="lg:min-h-0 lg:overflow-y-auto lg:pb-6" style={{ overscrollBehavior: 'contain' }}>
            {/* what you are wearing */}
            <motion.div key={`${slot}:${worn?.id ?? ''}`} className={`${closetCalm ? 'pane-fade' : 'pane-pop'} relative mt-3 flex flex-col items-center overflow-hidden rounded-[22px] px-5`} style={{ height: 404, paddingTop: 16, background: worn ? `radial-gradient(80% 70% at 50% 0%, ${RARITY[worn.rarity].color}40, transparent 70%), ${IOS.cell}` : IOS.cell, boxShadow: '0 0 0 0.5px rgba(255,255,255,0.08) inset' }}>
              {/* one size for every tab and item: the art in a fixed box, one line of name, four lines of text, then a
                  row kept for colours and one for the button even when there are none, so nothing below it moves */}
              <div className="flex w-full shrink-0 items-center justify-center" style={{ height: 150 }}><div className="nf-hover"><Preview frame={worn} level={worn ? w.levels[worn.id] ?? 1 : 1} size={slot === 'frame' ? 96 : 112} /></div></div>
              <div className="mt-2 shrink-0 text-[13px] font-semibold uppercase tracking-[0.06em]" style={{ height: 18, lineHeight: '18px', color: worn ? RARITY[worn.rarity].color : IOS.label2 }}>{worn ? t(RARITY[worn.rarity].name) : t('Wearing')}</div>
              <div className="w-full shrink-0 truncate text-center text-[22px] font-bold tracking-[-0.02em]" style={{ fontFamily: IOS.display, height: 30, lineHeight: '30px' }}>{worn ? t(worn.name) : t(NONE_LABEL[slot])}{worn && slot === 'frame' ? ` ${'★'.repeat(w.levels[worn.id] ?? 1)}` : ''}</div>
              <p className="mt-1 max-w-[26rem] shrink-0 overflow-hidden text-center text-[13px] leading-[18px]" style={{ color: IOS.label2, height: 72, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical' }}>{slot !== 'frame' && isSilentNight(wornIn(slot)) ? t('A Christmas skin from the Silent Night banner. In its game: +10% Stardust, +50% gingerbread, and Christmas all around, more with every constellation.') : slot === 'frame' ? (hasProfileTheme(wornIn('frame')) ? t('This Mythical frame also dresses your profile card, and friends see it too. Every constellation adds more: moving ornaments, a shine, its own pattern, and at C6 it fills your whole profile.') : t('Tap a frame to wear it. Spend shards to raise it to ★{n}: each star adds more light.', { n: MAX_LEVEL })) : slot === 'polaroid' ? t('Your photo on the Undercover board. Everyone at the table sees it. From the Under the Lup banner.') : t(SLOT_HELP[slot])}</p>
              <div className="flex shrink-0 items-start justify-center [&>[data-colours]]:mt-1" style={{ height: 40 }}>{slot === 'frame' && <ColourPick id={wornIn('frame')} owned={owned} />}</div>
              <div className="flex shrink-0 items-center justify-center" style={{ height: 48 }}>{worn && <IosButton size="medium" kind="gray" tint={IOS.label} onClick={() => { equip(undefined, slot); sfx.click(); }}>{t('Take off')}</IosButton>}</div>
            </motion.div>
            </div>
            <div data-closet-scroll className="min-w-0 lg:min-h-0 lg:overflow-y-auto lg:pb-10 lg:pr-1" style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch', willChange: 'scroll-position' }}>

            {/* which slot */}
            {/* the same slim strip as on WISH: one game per column, every column the same width */}
            <SlideStrip data="slot-strip" active={`[data-slot-tab="${slot}"]`} calm={closetCalm} className="mt-4">
                {SLOTS.map((k) => {
                  const on = slot === k;
                  const g = WISH_GAMES.find((x) => x.id === SLOT_GAME[k]);
                  return (
                    <motion.div key={k} role="button" tabIndex={0} aria-pressed={on} data-slot-tab={k} whileTap={{ scale: 0.94 }}
                      onClick={() => { sfx.select(); setSlot(k); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sfx.select(); setSlot(k); } }}
                      className={STRIP_TAB} style={STRIP_SNAP}>
                      {on && <motion.span layoutId={closetCalm ? undefined : 'closet-slot-pill'} transition={TAB_SPRING} className="absolute inset-0 rounded-[12px]" style={{ background: 'rgba(255,255,255,0.09)', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.16)' }} />}
                      <motion.span className="absolute inset-x-0 flex justify-center text-[18px] leading-none" style={{ top: 9 }} animate={closetCalm ? { opacity: on ? 1 : 0.7 } : { opacity: on ? 1 : 0.7, scale: on ? 1.14 : 1, y: on ? -1 : 0 }} transition={TAB_SPRING}>{g?.icon ?? slotIcon[k]}</motion.span>
                      <span className="absolute inset-x-1 overflow-hidden text-ellipsis whitespace-nowrap text-center text-[11.5px] font-semibold leading-none" style={{ top: 34, color: on ? '#fff' : 'rgba(255,255,255,0.55)', transition: 'color 0.3s ease' }}>{t(g ? GAME_SHORT[g.id] ?? g.name : SLOT_LABEL[k])}</span>
                      {on && <motion.span layoutId={closetCalm ? undefined : 'closet-slot-line'} transition={TAB_SPRING} className="absolute left-1/2 rounded-full bg-white/80" style={{ bottom: 3, width: 22, height: 2.5, marginLeft: -11 }} />}
                    </motion.div>
                  );
                })}
            </SlideStrip>

            {/* progress and filter */}
            <div className="mt-4 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex justify-between text-[13px]" style={{ color: IOS.label2 }}><span>{t('{n} of {m} collected', { n: have, m: items.length })}</span><span className="tabular-nums">{items.length ? Math.round((have / items.length) * 100) : 0}%</span></div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: IOS.fill }}><motion.div className="h-full rounded-full" style={{ background: 'rgba(255,255,255,0.82)' }} initial={{ width: 0 }} animate={{ width: `${items.length ? (have / items.length) * 100 : 0}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} /></div>
              </div>
            </div>

            <div className="mt-4">{wardrobe.controls}</div>
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
              {shown.map((f, k) => {
                const mine = owned.has(f.id);
                const on = toneBase(wornIn(slot)) === f.id;
                const lv = w.levels[f.id] ?? 1;
                const cost = upgradeCost(f.id);
                const col = RARITY[f.rarity].color;
                return (
                  <motion.div key={f.id} data-item={f.id} className="pane-row relative flex flex-col items-center rounded-[16px] px-2 pb-2.5 pt-2" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 170px', contain: 'layout paint style', background: on ? `linear-gradient(180deg, ${col}26, ${IOS.cell})` : IOS.cell, boxShadow: on ? `0 0 0 2px ${col} inset, 0 10px 24px -14px ${col}` : `inset 0 3px 0 ${col}, 0 0 0 0.5px rgba(255,255,255,0.08) inset` }}>
                    {wardrobe.pin(f)}
                    <button type="button" disabled={!mine} onClick={() => { equip(f.id); sfx.select(); }} className="flex w-full flex-col items-center">
                      {/* the frame's art reaches well past the photo: give it room so the name stays clear */}
                      {mine ? <NearView className="flex w-full items-center justify-center" style={{ height: slot === 'frame' ? 96 : 84 }}><Still><Preview frame={f} level={lv} size={slot === 'frame' ? 52 : 70} /></Still></NearView> : (
                        // not yours yet: a still silhouette (an animated frame under a grey filter repaints every frame)
                        <div className="flex items-center justify-center" style={{ width: slot === 'frame' ? 54 : 70, height: slot === 'frame' ? 54 : 70 }}>
                          <div className={slot === 'frame' ? 'h-full w-full rounded-[10px]' : 'h-[80%] w-[64%] rounded-[6px]'} style={{ background: 'rgba(118,118,128,0.14)', boxShadow: `0 0 0 2px ${col}40 inset` }} />
                        </div>
                      )}
                      <div className="mt-2.5 w-full truncate text-center text-[13px] font-medium leading-[18px]">{mine ? t(f.name) : '???'}</div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.04em]" style={{ color: col }}>{t(RARITY[f.rarity].name)}</div>
                    </button>
                    {mine && slot === 'frame' && (cost !== null ? (
                      <button type="button" disabled={w.shards < cost} onClick={() => { if (upgradeFrame(f.id)) setUpgraded({ id: f.id, level: lv + 1 }); }} className="mt-1.5 flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-semibold disabled:opacity-40" style={{ background: 'rgba(100,210,255,0.16)', color: '#64d2ff' }}>▲ ★{lv + 1} · <ShardIcon size={10} />{cost}</button>
                    ) : <span className="mt-1.5 text-[11px] font-semibold" style={{ color: '#ffd60a' }}>{t('Max ★')}</span>)}
                    {mine && (f.rarity === 'legendary' || f.rarity === 'mythical') && (
                      <button type="button" data-inspect={f.id} onClick={() => { sfx.click(); setConsOf(f.id); }} className="relative mt-1 flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-semibold" style={{ background: (w.stellas[f.id] ?? 0) > 0 ? 'rgba(255,214,10,0.25)' : 'rgba(255,214,10,0.1)', color: '#ffd60a' }}>✦ C{w.cons[f.id] ?? 0}{(w.stellas[f.id] ?? 0) > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white" style={{ background: '#ff453a' }}>{w.stellas[f.id]}</span>}</button>
                    )}
                    {on && <span className="absolute right-1.5 top-2 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold" style={{ background: col, color: '#000' }}>✓</span>}
                    {!mine && <span className="absolute left-1/2 top-[34px] -translate-x-1/2 text-[18px]">🔒</span>}
                  </motion.div>
                );
              })}
            </div>
            {!wardrobe.total && <p className="mt-8 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('Nothing here yet. Wish on a banner to find some.')}</p>}
            <MissingStrip items={missing} />
            <div className="mt-6 flex justify-center"><IosButton size="medium" kind="gray" tint={IOS.label} onClick={() => navigate('/wish')}>✨ {t('Find more on WISH')}</IosButton></div>
            </div>
          </div>
          );
        })()}
      </div>

      {/* not enough Fates: buy them on the spot */}
      <AnimatePresence>
        {buying && (() => {
          const kind = fateFor(bannerId);
          const need = buying - fatesOf(kind);
          const n = buying === 10 && need > 1 ? 10 : 1;
          const amount = n === 10 ? 1 : need;
          const price = n === 10 ? (kind === 'standard' ? tenPrice : TEN_FATE_PRICE) : FATE_PRICE * need;
          return (
            <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-6 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBuying(null)}>
              <motion.div className="w-full max-w-xs rounded-[14px] border border-[#a45cff]/40 bg-[#140c22] p-5 text-center text-white" initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}>
                <div className="mx-auto w-fit"><FateIcon size={56} kind={kind} /></div>
                <div className="mt-3 font-['Anton'] text-[20px] uppercase leading-tight">{t('Not enough {item}', { item: t(fateName(kind)) })}</div>
                <p className="mt-2 text-[13px] text-[#d9c6ff]">{t('Buy {n} for', { n: n === 10 ? 10 : amount })} <span className="inline-flex items-center gap-1 text-[#ffe08a]"><CoinIcon size={14} />{price.toLocaleString('id-ID')}</span>?</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setBuying(null)} className="rounded-[10px] border border-white/20 py-2.5 text-[14px]">{t('Cancel')}</button>
                  <button type="button" onClick={() => {
                    const ok = n === 10 ? buyFates(10, kind) : Array.from({ length: amount }).every(() => buyFates(1, kind));
                    const want = buying;
                    setBuying(null);
                    if (!ok) { sfx.error(); toast(t('Not enough Stardust. Play a game or claim the daily bonus.'), 'warn'); return; }
                    const res = pull(want, bannerId);
                    if (res) setResults(res);
                  }} className="rounded-[10px] bg-gradient-to-b from-[#a45cff] to-[#5a22b8] py-2.5 font-['Anton'] text-[16px] uppercase">{t('Buy & wish')}</button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <AnimatePresence>{consOf && <ConstellationModal id={consOf} onClose={() => setConsOf(null)} />}</AnimatePresence>
      <AnimatePresence>{upgraded && <UpgradeFx id={upgraded.id} level={upgraded.level} onClose={() => setUpgraded(null)} />}</AnimatePresence>
      <AnimatePresence>{results && <WishCinematic results={results} kind={fateFor(bannerId)} onClose={() => setResults(null)} />}</AnimatePresence>
    </div>
  );
}

function useCountdown(end?: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!end) return;
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [end]);
  if (!end) return null;
  const ms = Math.max(0, end - now);
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  return { d, h, m, s: sec, over: ms <= 0 };
}

/** The banner's countdown. Its own component, so the tick each second redraws these few digits and not
 *  the whole WISH tab with its banner art (that redraw was the drop in frames every second). */
function EndsIn({ end }: { end?: number }) {
  const left = useCountdown(end);
  if (!left) return null;
  return <span className="font-['Anton'] tracking-wide tabular-nums">{left.d}{t('d')} {String(left.h).padStart(2, '0')}:{String(left.m).padStart(2, '0')}:{String(left.s).padStart(2, '0')}</span>;
}

/** a Christmas skin from Silent Night (the slot's own banner text would name the wrong banner) */
const isSilentNight = (id?: string | null) => !!id && BANNERS.find((b) => b.id === 'xmas')!.featured.includes(id);
const BANNER_LOOK: Record<BannerId, { bg: string; glow: string; accent: string }> = {
  sunkiss: { bg: 'radial-gradient(55% 45% at 72% 30%, rgba(255,214,122,0.55), transparent 60%), radial-gradient(70% 60% at 20% 85%, rgba(255,90,122,0.40), transparent 65%), linear-gradient(170deg, #7a2a3a, #3a1430 55%, #0e1a3a)', glow: '#ffb04a', accent: '#ff6a8a' },
  aether: { bg: 'radial-gradient(60% 55% at 70% 22%, rgba(234,246,255,0.45), transparent 60%), radial-gradient(70% 60% at 20% 85%, rgba(242,213,138,0.28), transparent 65%), linear-gradient(170deg, #2a4a8a, #1a2a5a 55%, #0a1230)', glow: '#bfe6ff', accent: '#f2d58a' },
  ocean: { bg: 'radial-gradient(60% 55% at 72% 22%, rgba(138,216,255,0.45), transparent 60%), radial-gradient(70% 60% at 20% 85%, rgba(255,179,200,0.30), transparent 65%), linear-gradient(175deg, #0a4a7a, #062a4a 55%, #021428)', glow: '#8ad8ff', accent: '#ffb3c8' },
  bloodmoon: { bg: 'radial-gradient(45% 40% at 72% 24%, rgba(255,58,58,0.55), transparent 60%), radial-gradient(70% 60% at 20% 85%, rgba(106,96,128,0.40), transparent 65%), linear-gradient(170deg, #2a0810, #140408 55%, #050204)', glow: '#ff5a5a', accent: '#c8c0d8' },
  sky: { bg: 'radial-gradient(50% 45% at 74% 22%, rgba(255,226,150,0.55), transparent 60%), radial-gradient(70% 55% at 20% 88%, rgba(255,154,190,0.38), transparent 65%), linear-gradient(175deg, #3a7ad8, #2a5ab0 50%, #1a2a6a)', glow: '#ffe29a', accent: '#8ad8ff' },
  dandelion: { bg: 'radial-gradient(50% 45% at 72% 22%, rgba(255,248,200,0.55), transparent 60%), radial-gradient(70% 60% at 20% 88%, rgba(255,154,192,0.36), transparent 65%), linear-gradient(170deg, #3a8a5a, #1f5a42 55%, #0e2a22)', glow: '#fff4b0', accent: '#ffb3c8' },
  abyss: { bg: 'radial-gradient(60% 60% at 70% 20%, rgba(122,255,230,0.28), transparent 60%), radial-gradient(60% 60% at 20% 80%, rgba(255,154,230,0.25), transparent 65%), linear-gradient(175deg, #06244a, #04122a 55%, #01040c)', glow: '#7affe6', accent: '#3a7aff' },
  ramadan: { bg: 'radial-gradient(45% 40% at 75% 18%, rgba(255,233,168,0.42), transparent 60%), radial-gradient(70% 55% at 50% 100%, rgba(255,138,74,0.38), transparent 65%), linear-gradient(170deg, #0e1a3a, #1a1a4a 50%, #3a1a3a 80%, #5a2a2a)', glow: '#ffe9a8', accent: '#8af0b0' },
  lantern: { bg: 'radial-gradient(55% 50% at 75% 20%, rgba(255,210,90,0.38), transparent 60%), radial-gradient(70% 60% at 15% 90%, rgba(212,20,44,0.45), transparent 65%), linear-gradient(165deg, #5a0812, #2a0408 55%, #0c0204)', glow: '#ffb03a', accent: '#ffd25a' },
  masquerade: { bg: 'radial-gradient(45% 45% at 72% 22%, rgba(255,58,74,0.42), transparent 60%), radial-gradient(60% 50% at 20% 85%, rgba(226,176,74,0.22), transparent 65%), linear-gradient(170deg, #2a0410, #12020a 55%, #050104)', glow: '#ff4a5a', accent: '#e2b04a' },
  express: { bg: 'radial-gradient(55% 50% at 75% 20%, rgba(255,216,106,0.30), transparent 60%), radial-gradient(70% 60% at 20% 85%, rgba(90,120,220,0.30), transparent 65%), linear-gradient(170deg, #0e1838, #0a0f26 55%, #03050e)', glow: '#ffd98a', accent: '#d8a84a' },
  witching: { bg: 'radial-gradient(55% 50% at 72% 22%, rgba(122,255,106,0.26), transparent 60%), radial-gradient(70% 60% at 20% 85%, rgba(168,106,255,0.36), transparent 65%), linear-gradient(170deg, #1a0a2e, #10061e 55%, #04020a)', glow: '#9aff8a', accent: '#a86aff' },
  charm2: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(255,190,210,0.48), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(232,176,122,0.32), transparent 65%), linear-gradient(160deg, #5a2440, #2a1230 60%, #0e0814)', glow: '#ffc2d4', accent: '#e8b07a' },
  love: { bg: 'radial-gradient(55% 50% at 72% 22%, rgba(255,90,134,0.42), transparent 60%), radial-gradient(70% 60% at 20% 85%, rgba(240,192,96,0.22), transparent 65%), linear-gradient(170deg, #3a0a22, #1e0614 55%, #080206)', glow: '#ff8aac', accent: '#f0c060' },
  rainy: { bg: 'radial-gradient(60% 50% at 70% 20%, rgba(191,224,255,0.26), transparent 60%), radial-gradient(60% 50% at 20% 85%, rgba(255,74,74,0.20), transparent 65%), linear-gradient(175deg, #2a3448, #161c2a 55%, #06080e)', glow: '#bfe0ff', accent: '#ff5a5a' },
  galaxy2: { bg: 'radial-gradient(80% 70% at 70% 30%, rgba(154,244,255,0.32), transparent 60%), radial-gradient(70% 70% at 20% 80%, rgba(255,74,216,0.36), transparent 65%), linear-gradient(160deg, #0b1a2e, #12072a 60%, #05030c)', glow: '#9af4ff', accent: '#ff4ad8' },
  carnival: { bg: 'radial-gradient(60% 60% at 75% 20%, rgba(255,58,154,0.34), transparent 60%), radial-gradient(60% 60% at 20% 80%, rgba(58,230,255,0.28), transparent 65%), radial-gradient(50% 40% at 50% 100%, rgba(255,211,107,0.22), transparent 70%), linear-gradient(165deg, #1a0630, #0e0420 55%, #04020a)', glow: '#ff6fc0', accent: '#3ae6ff' },
  swan: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(255,154,192,0.38), transparent 60%), radial-gradient(70% 70% at 20% 85%, rgba(42,138,154,0.38), transparent 65%), linear-gradient(165deg, #2a1440, #160a26 55%, #06030c)', glow: '#ffb3cf', accent: '#c9953e' },
  observatory: { bg: 'radial-gradient(60% 60% at 75% 22%, rgba(255,111,181,0.32), transparent 60%), radial-gradient(60% 60% at 20% 30%, rgba(138,92,255,0.38), transparent 65%), radial-gradient(70% 70% at 60% 100%, rgba(201,149,62,0.25), transparent 70%), linear-gradient(165deg, #0c0f2e, #120a2c 55%, #04040e)', glow: '#c9a8ff', accent: '#8a5cff' },
  xmas: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(255,224,138,0.35), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(224,27,56,0.38), transparent 65%), linear-gradient(160deg, #0f3d24, #0a1f14 60%, #040a06)', glow: '#ffe08a', accent: '#d0142c' },
  aurora: { bg: 'radial-gradient(70% 60% at 70% 20%, rgba(93,255,176,0.38), transparent 60%), radial-gradient(60% 60% at 25% 35%, rgba(138,125,255,0.40), transparent 65%), radial-gradient(70% 70% at 50% 100%, rgba(63,230,208,0.22), transparent 70%), linear-gradient(170deg, #06142a, #071a2a 55%, #02060e)', glow: '#7affd4', accent: '#3fbfa0' },
  charm: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(255,190,210,0.45), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(255,190,90,0.30), transparent 65%), linear-gradient(160deg, #5a2440, #2a1230 60%, #0e0814)', glow: '#ffc2d4', accent: '#ff8fb1' },
  moon: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(220,230,255,0.35), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(240,90,110,0.30), transparent 65%), linear-gradient(160deg, #141a33, #0a0b18 60%, #040409)', glow: '#c6d6ff', accent: '#f05a6e' },
  lup: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(255,170,80,0.35), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(208,31,31,0.30), transparent 65%), linear-gradient(160deg, #2a1810, #120a07 60%, #060403)', glow: '#ffc27a', accent: '#d0451f' },
  limited: { bg: 'radial-gradient(80% 70% at 70% 30%, rgba(63,230,208,0.35), transparent 60%), radial-gradient(70% 70% at 20% 80%, rgba(138,77,255,0.45), transparent 65%), linear-gradient(160deg, #0b1a2e, #12072a 60%, #05030c)', glow: '#3fe6d0', accent: '#8a4dff' },
  standard: { bg: 'radial-gradient(80% 70% at 75% 25%, rgba(242,177,52,0.32), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(164,92,255,0.35), transparent 65%), linear-gradient(160deg, #2b1650, #120a22 60%, #07040c)', glow: '#f2b134', accent: '#a45cff' },
  dusk: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(60,255,138,0.22), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(164,92,255,0.35), transparent 65%), linear-gradient(160deg, #161a2a, #0b0d16 60%, #040508)', glow: '#c9a8ff', accent: '#3cff8a' },
  ink: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(242,201,74,0.30), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(63,201,176,0.35), transparent 65%), linear-gradient(160deg, #10263a, #0a1420 60%, #04070b)', glow: '#7fe0cf', accent: '#f2c94a' },
  luna: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(207,227,255,0.35), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(255,58,82,0.28), transparent 65%), linear-gradient(160deg, #18203f, #0a0d1f 60%, #03040a)', glow: '#cfe3ff', accent: '#ff3a52' },
  vigil: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(176,206,255,0.38), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(255,178,58,0.30), transparent 65%), linear-gradient(160deg, #141a36, #090c1c 60%, #020309)', glow: '#ffb23a', accent: '#5a7cff' },
  sweet: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(255,214,234,0.45), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(255,210,120,0.30), transparent 65%), linear-gradient(160deg, #4a2a4a, #2a1830 60%, #140a18)', glow: '#ff9ec7', accent: '#ffd24a' },
  valentine: { bg: 'radial-gradient(45% 40% at 76% 20%, rgba(255,179,198,0.45), transparent 60%), radial-gradient(70% 55% at 20% 100%, rgba(214,22,74,0.38), transparent 65%), linear-gradient(170deg, #3a0a24, #1a0616 60%, #0e0410)', glow: '#ff9ab4', accent: '#ff6a8a' },
  train: { bg: 'radial-gradient(45% 40% at 76% 20%, rgba(255,242,196,0.35), transparent 60%), radial-gradient(70% 55% at 20% 100%, rgba(160,20,40,0.35), transparent 65%), linear-gradient(170deg, #0a1030, #1a1a40 60%, #2a140a)', glow: '#ffe08a', accent: '#c9a24a' },
  library: { bg: 'radial-gradient(45% 40% at 20% 20%, rgba(255,200,110,0.4), transparent 60%), repeating-linear-gradient(90deg, rgba(0,0,0,0.12) 0 10px, transparent 10px 22px), linear-gradient(170deg, #3a2414, #1f3a2a 60%, #0e1e14)', glow: '#ffd98a', accent: '#c9a24a' },
  origami: { bg: 'linear-gradient(135deg, rgba(255,255,255,0.08) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.08) 75%, transparent 75%) 0 0 / 28px 28px, radial-gradient(70% 55% at 80% 10%, rgba(255,154,138,0.4), transparent 65%), linear-gradient(170deg, #3a2a3e, #1e1626)', glow: '#ffd0c8', accent: '#ff8a7a' },
  clockwork: { bg: 'radial-gradient(45% 40% at 76% 20%, rgba(255,226,160,0.35), transparent 60%), radial-gradient(70% 55% at 20% 100%, rgba(168,120,42,0.35), transparent 65%), linear-gradient(170deg, #2a1e10, #14100a)', glow: '#ffe08a', accent: '#d8a84a' },
  monsoon: { bg: 'radial-gradient(55% 45% at 74% 26%, rgba(255,204,42,0.30), transparent 60%), radial-gradient(70% 60% at 18% 86%, rgba(62,240,255,0.18), transparent 65%), repeating-linear-gradient(105deg, rgba(188,214,238,0.07) 0 1px, transparent 1px 14px), linear-gradient(170deg, #22303e, #121a26 60%, #070b12)', glow: '#9fd0f0', accent: '#e0a84a' },
  sticker: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(138,216,255,0.40), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(255,158,199,0.40), transparent 65%), linear-gradient(160deg, #2a3a5a, #1a2240 60%, #0c1024)', glow: '#8ad8ff', accent: '#ff9ec7' },
  dream: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(255,214,234,0.45), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(184,200,255,0.40), transparent 65%), linear-gradient(160deg, #3a2a5a, #241a40 60%, #120c24)', glow: '#ffb8d8', accent: '#b8c8ff' },
  oath: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(241,223,180,0.30), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(179,0,27,0.45), transparent 65%), linear-gradient(160deg, #2a0a10, #120306 60%, #050102)', glow: '#ff3045', accent: '#e9c46a' },
  lamp: { bg: 'radial-gradient(60% 60% at 75% 25%, rgba(255,210,122,0.38), transparent 60%), radial-gradient(70% 70% at 15% 85%, rgba(208,20,44,0.30), transparent 65%), linear-gradient(160deg, #1a2430, #0c1118 60%, #040608)', glow: '#ffd27a', accent: '#d0142c' },
  wall: { bg: 'radial-gradient(55% 45% at 50% 0%, rgba(255,214,160,0.22), transparent 70%), radial-gradient(80% 60% at 50% 110%, rgba(200,20,31,0.45), transparent 65%), linear-gradient(170deg, #1c0a0c, #070304)', glow: '#ff3b30', accent: '#c8141f' },
  lens: { bg: 'radial-gradient(55% 50% at 50% 35%, rgba(255,196,120,0.38), transparent 70%), repeating-linear-gradient(0deg, rgba(20,10,4,0.4) 0 2px, transparent 2px 90px), linear-gradient(170deg, #7a4e2a, #3e2410)', glow: '#e8b45a', accent: '#c0392b' }
};
const SLOT_BANNER_LABEL: Record<Slot, string> = { frame: 'Standard banner', card: 'Mafia card banner', polaroid: 'Undercover photo banner', dossier: 'Cold Case banner', sketchbook: 'Sketch Artist banner', casefile: 'Case of the Day banner', moth: 'Deep Cover banner', clue: 'Profiler banner', board: 'Night Cipher banner' };
const SLOT_BLURB: Record<Slot, string> = {
  frame: 'Avatar frames for your profile, seen in every game.', card: 'Skins for the back of your Mafia role card. Paid with Shards of Moon.', polaroid: '',
  dossier: 'Folders for Cold Case: the file that holds the secret. Paid with Shards of Dusk.',
  sketchbook: 'Paper for Sketch Artist: what you draw on. Paid with Shards of Ink.',
  casefile: 'Notebooks for Case of the Day: your notes and the case file. Paid with Shards of Lamp.',
  moth: 'Skins for Luna, the moth who flies to the moon in Deep Cover. Paid with Shards of Luna.',
  clue: 'Clue cards for Profiler: the paper each clue is written on. Paid with Shards of Lens.',
  board: 'Board sets for Night Cipher: the stones, the wall, the trail and the splash, as one. Paid with Shards of Blood.'
};

/** The banner's Mythicals at the top. With two or more, the player taps the one they want: winning the 50/50 gives that one. */
function BannerHeroes({ banner, heroes, classic }: { banner: Banner; heroes: FrameDef[]; classic?: boolean }) {
  const prefs = usePrefs();
  const pickable = heroes.length > 1 && canPick(banner);
  const pick = pickable ? (prefs.mythicTargets?.[banner.id] && heroes.some((f) => f.id === prefs.mythicTargets![banner.id]) ? prefs.mythicTargets[banner.id] : undefined) : undefined;
  const narrow = typeof window !== 'undefined' && window.innerWidth < 480;
  const size = heroes.length > 2 ? 58 : heroes.length > 1 ? 70 : narrow && heroes[0]?.art ? 68 : 92;
  return (
    <div className={`flex flex-col items-center sm:justify-self-center ${narrow && heroes.length === 1 && heroes[0]?.art ? 'pr-4' : ''}`}>
      <div className={`flex ${heroes.length > 2 ? 'gap-6' : heroes.length > 1 ? 'gap-9' : ''}`}>
        {heroes.map((h, k) => {
          const on = pick === h.id;
          const Tag = pickable ? motion.button : motion.div;
          return (
            <Tag key={h.id} {...(pickable ? { type: 'button' as const, 'data-target': h.id, onClick: () => { sfx.select(); setMythicTarget(banner.id, h.id); } } : {})} className={`nf-bob7 relative flex flex-col items-center ${h.art ? 'pt-9' : 'pt-6'} ${pickable && pick && !on ? 'opacity-55' : ''}`} style={{ animationDelay: `${k * 0.6}s` }}>
              <Preview frame={h} size={size} />
              <span className={`${h.art ? 'mt-10' : 'mt-3'} text-[10px] font-bold uppercase tracking-wider`}><RarityName r={h.rarity} /></span>
              <span className={`max-w-[6.5rem] truncate text-white ${classic ? "font-['Anton'] text-[13px] uppercase" : 'text-[14px] font-semibold'}`}>{t(h.name)}</span>
              {pickable && <span className="mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={on ? { background: '#ffd60a', color: '#1c1400' } : { background: 'rgba(0,0,0,0.4)', color: 'rgba(255,255,255,0.75)' }}>{on ? `✓ ${t('Your pick')}` : t('Tap to pick')}</span>}
            </Tag>
          );
        })}
      </div>
      {pickable && <p className="mt-2 max-w-[15rem] text-center text-[10.5px] leading-snug text-white/70">{pick ? t('Win the 50/50 and you get your pick.') : t('Pick the Mythical you want. Until then, a win gives either one.')}</p>}
      {heroes.length > 1 && !pickable && <p className="mt-2 max-w-[15rem] text-center text-[10.5px] leading-snug text-white/70">{t('Win the 50/50 and you get one of these {n} at random.', { n: heroes.length })}</p>}
    </div>
  );
}

/** A banner's details: the rates and rules, and every skin in it to look at up close. */
function BannerInfo({ banner, onClose }: { banner: Banner; onClose: () => void }) {
  // a scheduled frame banner shows its Mythicals and Legendaries; the rest is only counted
  const items = banner.featured.map((id) => itemById(id)).filter((f): f is FrameDef => !!f && (!banner.track || f.rarity === 'mythical' || f.rarity === 'legendary'));
  const extra = bannerExtras(banner);
  const [focus, setFocus] = useState<FrameDef | null>(items[0] ?? null);
  const big = typeof window !== 'undefined' && window.innerWidth >= 640 ? 150 : 116;
  return (
    <motion.div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 px-4 py-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div data-banner-info className="max-h-full w-full max-w-sm overflow-y-auto rounded-[18px] border border-white/15 bg-[#120c1e] p-5 text-white sm:max-w-4xl sm:p-6" initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}>
        <div className="font-['Anton'] text-[24px] uppercase">{t(banner.name)}</div>
        <div className="sm:grid sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] sm:gap-6">
          {/* the skins, up close */}
          <div>
            {focus && (
              <div data-focus={focus.id} className="relative mt-3 flex flex-col items-center overflow-hidden rounded-[16px] border border-white/10 px-3 pb-4" style={{ background: `radial-gradient(70% 60% at 50% 40%, ${RARITY[focus.rarity].color}33, rgba(0,0,0,0.3) 75%)` }}>
                <AnimatePresence mode="wait">
                  <motion.div key={focus.id} className="flex flex-col items-center" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.25 }}>
                    <div className="flex items-center justify-center" style={{ padding: focus.art ? `${big * 0.5}px ${big * 0.45}px` : `${big * 0.2}px` }}><Preview frame={focus} size={big} /></div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.2em]"><RarityName r={focus.rarity} /></div>
                    <div className="text-center text-[20px] font-bold">{t(focus.name)}</div>
                    <div className="text-[12px] text-white/60">{t(SLOT_NAME[slotOf(focus)])}</div>
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((f) => (
                <button key={f.id} type="button" data-info-item={f.id} onClick={() => { sfx.select(); setFocus(f); }} className="flex flex-col items-center gap-1 rounded-[12px] p-2 transition" style={{ background: focus?.id === f.id ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)', boxShadow: focus?.id === f.id ? `inset 0 0 0 1.5px ${RARITY[f.rarity].color}` : undefined }}>
                  <div className={`flex items-center justify-center ${f.art ? 'h-[68px] w-[68px]' : 'h-[52px]'}`}><Still><Preview frame={f} size={f.art ? 38 : 44} /></Still></div>
                  <span className="line-clamp-2 text-center text-[10px] leading-tight text-white/85">{t(f.name)}</span>
                </button>
              ))}
            </div>
            {banner.track && (
              <p data-extras className="mt-3 rounded-[10px] bg-white/5 px-3 py-2 text-center text-[12px] text-white/75">
                {t('This banner also holds {l} more Legendaries and {e} Epics.', { l: extra.legendary, e: extra.epic })}
              </p>
            )}
          </div>
          {/* the rates and the rules */}
          <div>
            <div className="mt-4 space-y-1.5 text-[13px] sm:mt-3">
              {[...RARITY_ORDER].reverse().filter((r) => !isEventTier(r) && (r !== 'mythical' || banner.mythical > 0)).map((r) => (
                <div key={r} className="flex justify-between border-b border-white/10 pb-1.5"><RarityName r={r} /><span>{r === 'mythical' ? `${String(banner.mythical).replace('.', ',')}%` : `${RARITY[r].weight}%`}</span></div>
              ))}
            </div>
            <ul className="mt-3 space-y-1 text-[12px] text-white/75">
              <li>• {t('Legendary guaranteed within {n} pulls.', { n: PITY })}</li>
              <li>• {t('Mythical guaranteed within {n} pulls. From pull {m} the chance climbs fast, so most land between 70 and 80.', { n: MYTHIC_PITY, m: MYTHIC_SOFT })}</li>
              {banner.endsAt && <li>• {canPick(banner) ? t('50/50: a Mythical here may be a standard one. If so, the next is guaranteed to be featured.') : t('50/50: win it and you get one of this banner’s Mythicals at random (no pick here). Lose it and the next one is guaranteed to be featured.')}</li>}
              <li data-pity-rule>• {t(PITY_TEXT[pityRule(banner)])}</li>
              {banner.track && <li>• {t(banner.encore ? (banner.track === 'fortnight' ? 'A banner that came back, with a new Mythical among its three: win the 50/50 and one of them comes at random.' : 'A banner that came back, with a new Mythical to pick from. Pick the Mythical you want.') : banner.track === 'fortnight' ? 'A limited banner with three new Mythicals: win the 50/50 and one of them comes at random.' : 'A limited banner with the grandest frames. Pick the Mythical you want.')}</li>}
              <li>• {t('Ten pulls always include a Rare or better.')}</li>
              <li>• {t('Duplicates become shards: trade them for Fates or upgrade your frames.')}</li>
            </ul>
            <button type="button" onClick={onClose} className="mt-4 w-full rounded-[10px] bg-[#efe9df] py-2.5 font-['Anton'] text-[16px] uppercase text-[#1c1816]">{t('OK')}</button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
/** How the pity of each kind of banner works, said plainly. */
const PITY_TEXT = {
  limited: 'Pity is shared: every limited banner counts toward the same Mythical pity and the same 50/50 guarantee, and both carry over when a banner ends. The Legendary pity is shared with Night’s Fate too.',
  standard: 'Night’s Fate keeps its own Mythical pity. Its Legendary pity is shared with the limited banners.',
  own: 'This banner keeps its own pity. Nothing is shared with other banners.'
} as const;
const PITY_SHORT = { limited: 'Shared by every limited banner · carries over', standard: 'Mythical pity: this banner’s own', own: 'This banner’s own pity' } as const;
/** Small label on a banner tile: Standard, Limited, or which part of the frame rotation it is. */
const bannerTag = (b: Banner) => (b.endsAt ? t('Limited') : t('Standard'));

/** Every wish, newest first: when, where, what came, and at which pity. */
function WishHistory({ onClose, classic }: { onClose: () => void; classic?: boolean }) {
  const all = useMemo(() => wishHistory(), []);
  const [only, setOnly] = useState<'top' | 'all'>('top');
  const rows = (only === 'top' ? all.filter((e) => { const r = itemById(e.id)?.rarity; return r === 'mythical' || r === 'legendary'; }) : all).slice(0, 300);
  const count = (r: Rarity) => all.filter((e) => itemById(e.id)?.rarity === r).length;
  const fmt = (ms: number) => new Date(ms).toLocaleString(getPrefs().lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 px-4 py-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div data-wish-history className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-[18px] border border-white/15 bg-[#120c1e] text-white" initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}>
        <div className="p-5 pb-3">
          <div className={classic ? "font-['Anton'] text-[24px] uppercase" : 'text-[22px] font-bold'}>{t('Wish history')}</div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {([[t('Wishes'), all.length, '#fff'], [t('Mythical'), count('mythical'), '#3fe6d0'], [t('Legendary'), count('legendary'), RARITY.legendary.color]] as const).map(([k, v, c]) => (
              <div key={k} className="rounded-[10px] bg-white/5 py-2"><div className="text-[20px] font-bold tabular-nums" style={{ color: c }}>{v}</div><div className="text-[10px] uppercase tracking-wider text-white/55">{k}</div></div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            {(['top', 'all'] as const).map((k) => (
              <button key={k} type="button" data-history-filter={k} onClick={() => { sfx.select(); setOnly(k); }} className="rounded-full px-3 py-1 text-[12px] font-semibold" style={only === k ? { background: '#fff', color: '#000' } : { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.75)' }}>{k === 'top' ? t('Legendary and up') : t('Every wish')}</button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5">
          {rows.length === 0 && <p className="py-8 text-center text-[13px] text-white/55">{all.length ? t('No Legendary or Mythical yet.') : t('No wishes yet. Your wishes from now on show up here.')}</p>}
          {rows.map((e, k) => {
            const f = itemById(e.id);
            const b = BANNERS.find((x) => x.id === e.banner);
            if (!f) return null;
            return (
              <div key={k} data-history-row className="flex items-center gap-3 border-b border-white/10 py-2">
                <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: f.rarity === 'mythical' ? MYTHIC_GRADIENT : RARITY[f.rarity].color }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold" style={{ color: f.rarity === 'mythical' ? '#7af0e0' : f.rarity === 'legendary' ? RARITY.legendary.color : undefined }}>{t(f.name)}</span>
                  <span className="block truncate text-[11px] text-white/50">{b ? t(b.name) : ''} · {fmt(e.at)}</span>
                </span>
                <span className="shrink-0 text-right text-[11px] text-white/60">
                  {e.pity > 0 && <span className="block tabular-nums">{t('Pity {n}', { n: e.pity })}</span>}
                  {e.lost && <span className="block text-[#ffb3c0]">{t('Lost 50/50')}</span>}
                </span>
              </div>
            );
          })}
        </div>
        <div className="p-5 pt-3">
          <p className="mb-2 text-center text-[10.5px] text-white/40">{t('The last {n} wishes are kept.', { n: WISH_LOG_MAX })}</p>
          <button type="button" onClick={onClose} className="w-full rounded-[10px] bg-[#efe9df] py-2.5 font-['Anton'] text-[16px] uppercase text-[#1c1816]">{t('OK')}</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Draws its children only while it is on screen or close to it, and an empty box of the same size otherwise.
 *  A frame thumbnail is a few hundred SVG nodes with glows: a closet tab can hold over a hundred of them, and
 *  keeping them all on the page made scrolling stutter on a tablet. It watches the box that scrolls (the closet
 *  column on a tablet or laptop, the page on a phone). */
function NearView({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const box = el.closest('[data-closet-scroll]') as HTMLElement | null;
    const root = box && box.scrollHeight > box.clientHeight + 1 && getComputedStyle(box).overflowY !== 'visible' ? box : null;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root, rootMargin: '360px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={className} style={style}>{near ? children : null}</div>;
}

/** Which WISH game each closet slot belongs to, so both screens use one icon and one short name. */
const SLOT_GAME: Record<Slot, WishGame> = { frame: 'profile', card: 'mafia', polaroid: 'uc', dossier: 'cc', sketchbook: 'sk', casefile: 'cases', moth: 'dc', clue: 'pf', board: 'nc' };

/** The Wish tab's motion. Springs for anything that moves, so it settles the way iOS does. */
const TAB_SPRING = { type: 'spring', stiffness: 520, damping: 40, mass: 0.9 } as const;
const SOFT_SPRING = { type: 'spring', stiffness: 300, damping: 30 } as const;
const CARD_SLIDE: Variants = {
  enter: (d: number) => ({ opacity: 0, x: 70 * d, scale: 0.965 }),
  center: { opacity: 1, x: 0, scale: 1, transition: { x: { type: 'spring', stiffness: 260, damping: 32 }, scale: { type: 'spring', stiffness: 260, damping: 32 }, opacity: { duration: 0.28, ease: [0.22, 1, 0.36, 1] }, delayChildren: 0.08, staggerChildren: 0.055 } },
  exit: (d: number) => ({ opacity: 0, x: -45 * d, scale: 0.975, transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } }),
};
const CARD_FADE: Variants = { enter: { opacity: 0 }, center: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.15 } } };
const CARD_ITEM: Variants = { enter: { opacity: 0, y: 14 }, center: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 320, damping: 30 } } };
const CARD_HERO: Variants = { enter: { opacity: 0, x: 30, scale: 0.9 }, center: { opacity: 1, x: 0, scale: 1, transition: { type: 'spring', stiffness: 190, damping: 22, delay: 0.1 } } };

/** The box that actually scrolls around an element: a scrolling parent, or else the page. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p;
  }
  return null;
}
/** Notes where an element sits on screen now, and gives back a function that scrolls so it sits there again. If the
 *  page has become too short to scroll that far, it adds just enough room at the bottom first. */
function holdInPlace(el: HTMLElement | null): (() => void) | null {
  if (!el) return null;
  document.querySelectorAll('[data-hold-pad]').forEach((x) => x.remove());
  const before = el.getBoundingClientRect().top;
  return () => {
    const d = el.getBoundingClientRect().top - before;
    if (Math.abs(d) < 0.5) return;
    const box = scrollerOf(el);
    const root = (box ?? document.scrollingElement ?? document.documentElement) as HTMLElement;
    const view = box ? box.clientHeight : window.innerHeight;
    const short = root.scrollTop + d + view - root.scrollHeight;
    if (short > 0) {
      const pad = document.createElement('div');
      pad.setAttribute('data-hold-pad', '');
      pad.style.height = `${Math.ceil(short)}px`;
      (box ?? document.body).appendChild(pad);
      // the room goes once you scroll up far enough not to need it, so it never pulls the page later
      const target: HTMLElement | Window = box ?? window;
      const done = () => { if (root.scrollTop + view <= root.scrollHeight - pad.offsetHeight - 1 || !el.isConnected) { pad.remove(); target.removeEventListener('scroll', done); } };
      target.addEventListener('scroll', done, { passive: true });
    }
    if (box) box.scrollTop += d; else window.scrollBy(0, d);
  };
}
/** Runs a pending hold now, on the next frame and once the slide-in is over, so the spot holds while it settles. */
function runHold(ref: { current: (() => void) | null }) {
  const fix = ref.current;
  ref.current = null;
  if (!fix) return;
  fix();
  requestAnimationFrame(fix);
  setTimeout(fix, 120);
  setTimeout(fix, 460);
}

/** Short names for the game strip on the Wish tab, so every game fits one line. */
const GAME_SHORT: Partial<Record<WishGame, string>> = { profile: 'Frames', sk: 'Sketch', cases: 'Daily case' };

const SLOT_NAME: Record<Slot, string> = { frame: 'Profile frame', card: 'Mafia card', polaroid: 'Undercover photo', dossier: 'Cold Case folder', sketchbook: 'Sketch Artist paper', casefile: 'Case of the Day notebook', moth: 'Luna', clue: 'Profiler clue card', board: 'Night Cipher board' };

/** The wish tab: pick a banner, look at what it holds, and pull. */
function WishTab({ game, setGame, bannerId, setBannerId, pity, mpity, guaranteed, fates, firstTenUsed, onPull }: { game: WishGame; setGame: (g: WishGame) => void; bannerId: BannerId; setBannerId: (b: BannerId) => void; pity: number; mpity: number; guaranteed: boolean; fates: number; firstTenUsed: boolean; onPull: (n: 1 | 10) => void }) {
  const banner = BANNERS.find((b) => b.id === bannerId)!;
  const open = bannerOpen(banner);
  const [info, setInfo] = useState(false);
  const look = BANNER_LOOK[banner.id];
  const featured = banner.featured.map((id) => itemById(id)!).filter(Boolean);
  const heroes = bannerMythicals(banner).length ? bannerMythicals(banner) : featured.slice(0, 1);
  const rest = featured.filter((f) => !heroes.includes(f) && (!banner.track || f.rarity === 'legendary'));
  const [history, setHistory] = useState(false);
  const [wideCard, setWideCard] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 640);
  useEffect(() => { const on = () => setWideCard(window.innerWidth >= 640); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  // motion: springs that settle like iOS, and the way you moved (left or right) so the banner slides with you.
  // Reduce motion and the Battery saver from Medium up get plain fades instead.
  const calm = useCalm() || useSaverLevel() >= 3;
  const gameIdx = WISH_GAMES.findIndex((g) => g.id === game);
  const shownIds = wishBanners(game);
  const bIdx = shownIds.indexOf(bannerId);
  const prevPos = useRef({ g: gameIdx, b: bIdx });
  const gameDir = useRef(1);
  // a new game moves everything the way the strip moved; the banner it lands on follows that same way
  if (gameIdx !== prevPos.current.g) gameDir.current = Math.sign(gameIdx - prevPos.current.g) || 1;
  const dir = gameIdx !== prevPos.current.g || prevPos.current.b < 0 ? gameDir.current : Math.sign(bIdx - prevPos.current.b) || 1;
  useEffect(() => { prevPos.current = { g: gameIdx, b: bIdx }; });
  const tilesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const how: ScrollBehavior = calm ? 'auto' : 'smooth';
    tilesRef.current?.querySelector(`[data-banner-tab="${bannerId}"]`)?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: how });
  }, [game, bannerId, calm]);
  return (
    <div className="mt-4">
      {/* first the game: one slim strip, every game the same width, in one row that slides sideways at every size. The game you're on gets a soft glow and a short accent
          line under it, the others stay quiet. Plain boxes, not <button>s, so Safari lays them out as written */}
      <SlideStrip data="game-strip" active={`[data-game-tab="${game}"]`} calm={calm}>
          {WISH_GAMES.map((g) => {
            const on = g.id === game;
            const lim = g.banners.some((b) => { const x = BANNERS.find((y) => y.id === b)!; return !!x.endsAt && bannerOpen(x); });
            return (
              <motion.div key={g.id} role="button" tabIndex={0} aria-pressed={on} data-game-tab={g.id} whileTap={{ scale: 0.94 }}
                onClick={() => { sfx.select(); setGame(g.id); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sfx.select(); setGame(g.id); } }}
                className={STRIP_TAB} style={STRIP_SNAP}>
                {/* the light behind the game you're on glides over to the next one */}
                {on && <motion.span layoutId={calm ? undefined : 'wish-game-pill'} transition={TAB_SPRING} className="absolute inset-0 rounded-[12px]" style={{ background: 'rgba(255,255,255,0.09)', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.16)' }} />}
                <motion.span className="absolute inset-x-0 flex justify-center text-[18px] leading-none" style={{ top: 9 }} animate={calm ? { opacity: on ? 1 : 0.7 } : { opacity: on ? 1 : 0.7, scale: on ? 1.14 : 1, y: on ? -1 : 0 }} transition={TAB_SPRING}>{g.icon}</motion.span>
                <span className="absolute inset-x-1 overflow-hidden text-ellipsis whitespace-nowrap text-center text-[11.5px] font-semibold leading-none" style={{ top: 34, color: on ? '#fff' : 'rgba(255,255,255,0.55)', transition: 'color 0.3s ease' }}>{t(GAME_SHORT[g.id] ?? g.name)}</span>
                {on && <motion.span layoutId={calm ? undefined : 'wish-game-line'} transition={TAB_SPRING} className="absolute left-1/2 rounded-full" style={{ bottom: 3, width: 22, height: 2.5, marginLeft: -11 }} initial={false} animate={{ backgroundColor: look.glow }} />}
                {lim && <span className="absolute rounded-full bg-[#ff5a7a]" style={{ top: 6, right: 7, width: 6, height: 6 }} />}
              </motion.div>
            );
          })}
      </SlideStrip>
      {/* ...then its banners, as tiles of one size: the banner's own colours with its Mythical on the right,
          and the label and name on the left over a soft dark fade. A plain box, not a <button>: Safari lays out
          what sits inside a button its own way */}
      <div ref={tilesRef} className="scrollbar-thin -mx-4 mt-3 flex gap-2.5 overflow-x-auto px-4 pb-3 pt-2">
        {shownIds.map((id) => BANNERS.find((b) => b.id === id)!).map((b, i) => {
          const on = b.id === bannerId;
          const lk = BANNER_LOOK[b.id];
          const hero = bannerMythicals(b)[0] ?? itemById(b.featured[0]);
          return (
            <motion.div key={`${game}:${b.id}`} role="button" tabIndex={0} aria-pressed={on} data-banner-tab={b.id} whileTap={{ scale: 0.95 }}

              onClick={() => { sfx.select(); setBannerId(b.id); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sfx.select(); setBannerId(b.id); } }}
              className={`${calm ? 'pane-fade' : dir > 0 ? 'pane-in-r' : 'pane-in-l'} relative shrink-0 cursor-pointer overflow-hidden rounded-[14px]`} style={{ width: 184, height: 78, flex: '0 0 184px', background: `linear-gradient(100deg, #111114 0%, #15151a 55%, ${lk.accent}40 100%)`, opacity: on ? 1 : 0.7, boxShadow: on ? `inset 0 0 0 1.5px ${lk.glow}` : 'inset 0 0 0 0.5px rgba(255,255,255,0.14)', transition: 'opacity 0.3s, box-shadow 0.3s', animationDelay: `${Math.min(i, 8) * 35}ms` }}>
              <span aria-hidden className="pointer-events-none absolute" style={{ right: -8, top: '50%', width: 84, height: 84, marginTop: -42, background: `radial-gradient(circle, ${lk.glow}40, transparent 65%)` }} />
              {hero && <span aria-hidden className="pointer-events-none absolute flex items-center justify-center" style={{ right: 6, top: 12, width: 52, height: 52 }}><Still><Preview frame={hero} size={slotOf(hero) === 'frame' ? 30 : 40} /></Still></span>}
              {/* every line at a fixed spot with a fixed line height: the label, then the name on at most two
                  whole lines, ending with room to spare at the bottom */}
              <span className="absolute block text-left font-bold uppercase" style={{ left: 12, right: 62, top: 13, fontSize: 9.5, lineHeight: '11px', letterSpacing: '0.12em', color: lk.glow }}>{bannerTag(b)}</span>
              <span className="absolute block overflow-hidden text-left font-semibold text-white" style={{ left: 12, right: 62, top: 29, fontSize: 13.5, lineHeight: '17px', maxHeight: 34 }}>{t(b.name)}</span>
            </motion.div>
          );
        })}
      </div>

      {/* the banner itself: every banner exactly the same size, everything in the same place */}
      {/* the new banner glides in from the side you moved to, then its title, text and Mythicals settle in one
          after another. All by CSS that only animates the start, so if it never runs the banner is simply there */}
      <div className="relative mt-2" style={{ height: wideCard ? 400 : 540 }}>
        <div key={banner.id} data-banner-card
          className={`${calm ? 'pane-fade' : dir > 0 ? 'card-in-r' : 'card-in-l'} absolute inset-0 overflow-hidden rounded-[22px]`} style={{ background: look.bg, boxShadow: `0 0 0 0.5px rgba(255,255,255,0.18), 0 24px 50px -24px ${look.glow}88` }}>
          {Array.from({ length: 18 }, (_, k) => <span key={k} className="skin-star pointer-events-none" style={{ left: `${(k * 41) % 100}%`, top: `${(k * 67) % 100}%`, background: '#fff', color: '#fff', animationDuration: `${4 + (k % 4)}s`, animationDelay: `${-k * 0.4}s` }} />)}
          <div className="nf-spin pointer-events-none absolute" style={{ right: '-35%', top: wideCard ? '-30%' : '15%', width: wideCard ? '110%' : '130%', height: wideCard ? '150%' : '110%', background: `repeating-conic-gradient(from 0deg at 50% 50%, ${look.glow}26 0 5deg, transparent 5deg 15deg)`, WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 10%, transparent 55%)', maskImage: 'radial-gradient(circle at 50% 50%, black 10%, transparent 55%)' }} />
          {/* left (top on a phone): the kind of banner, its name, what is up and the time left */}
          <div className="absolute left-0 top-0 flex flex-col" style={wideCard ? { width: '46%', bottom: 0, padding: '0 20px 20px' } : { right: 0, height: 250, padding: '0 20px' }}>
            <motion.div className="card-item mb-3 mt-5 flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white" style={{ background: `${look.accent}cc`, boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.25)' }}>
              <FateIcon size={13} kind={fateFor(bannerId)} /> {banner.endsAt ? t('Limited banner') : t(SLOT_BANNER_LABEL[banner.slot])}
            </motion.div>
            <motion.h2 className="card-item font-extrabold tracking-[-0.03em] text-white" style={{ fontFamily: IOS.display, textShadow: `0 4px 30px ${look.accent}`, fontSize: wideCard ? 40 : 30, lineHeight: 1.08, maxHeight: '2.2em', overflow: 'hidden', flexShrink: 0 }}>{t(banner.name)}</motion.h2>
            <motion.div className="card-item mt-3 border-l-2 pl-3" style={{ borderColor: look.glow, flexShrink: 0 }}>
              <div className="text-[13px] font-bold" style={{ color: look.glow }}>{banner.endsAt ? t('Rate up!') : t('Always open')}</div>
              <p className="mt-1 text-[12.5px] leading-snug text-white/80" style={{ maxHeight: wideCard ? '5.6em' : '2.8em', overflow: 'hidden' }}>{banner.blurb ? t(banner.blurb) : banner.endsAt ? t('Two limited Mythical frames. Every Mythical is a 50/50: lose it and the next one is guaranteed to be featured.') : banner.slot === 'card' ? t('Skins for the back of your Mafia role card. Paid with Shards of Moon.') : banner.slot === 'polaroid' ? t('Skins for your photo on the Undercover board. Paid with Shards of Lup.') : banner.slot === 'frame' ? t('Two Mythical frames and four Legendary ones, always available.') : t(SLOT_BLURB[banner.slot])}</p>
            </motion.div>
            <motion.div className="card-item mt-auto pt-2 text-[12px] text-white/85">
              {banner.endsAt && open ? <><div className="text-[11px] uppercase tracking-[0.16em] text-white/60">{t('Time remaining')}</div><EndsIn end={banner.endsAt} /></> : <span className="text-white/55">{t('No end date')}</span>}
            </motion.div>
          </div>
          {/* right (bottom on a phone): the Mythicals */}
          <motion.div className="card-hero absolute flex items-center justify-center" style={wideCard ? { right: 0, top: 0, bottom: 56, width: '54%' } : { left: 0, right: 0, top: 250, bottom: 56 }}>
            <BannerHeroes banner={banner} heroes={heroes} />
          </motion.div>
          {rest.length > 0 && (
            <motion.div className="card-item absolute bottom-3 right-3 flex items-end gap-2 rounded-[14px] bg-black/30 px-2.5 py-1.5 backdrop-blur-md">
              {rest.slice(0, 4).map((f) => <span key={f.id} title={t(f.name)} className="flex h-10 w-10 items-center justify-center"><Still><Preview frame={f} size={slotOf(f) === 'frame' ? 22 : 30} /></Still></span>)}
              {rest.length > 4 && <button type="button" onClick={() => { sfx.click(); setInfo(true); }} className="flex h-10 items-center px-1 text-[12px] font-semibold text-white/85">+{rest.length - 4}</button>}
            </motion.div>
          )}
        </div>
      </div>

      {/* the bar under it: what you have and the details on the left, the wishes on the right */}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]" style={{ color: 'rgba(235,235,245,0.65)' }}>
            <span className="flex items-center gap-1 font-semibold text-white"><FateIcon size={15} kind={fateFor(bannerId)} /> {fates}</span>
            <span data-pity-note title={t(PITY_SHORT[pityRule(banner)])}>{t('Legendary')} <b className="tabular-nums text-white/90">{pity}/{PITY}</b></span>
            <span>{t('Mythical')} <b className="tabular-nums text-white/90">{mpity}/{MYTHIC_PITY}</b></span>
          </div>
          {banner.endsAt && guaranteed && <div className="mt-1 text-[12px] font-semibold" style={{ color: '#ffd60a' }}>✦ {t('Next Mythical is guaranteed to be featured')}</div>}
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => { sfx.click(); setInfo(true); }} className="h-9 rounded-full px-4 text-[13px] font-semibold text-white" style={{ background: 'rgba(118,118,128,0.28)' }}>{t('Details')}</button>
            <button type="button" data-history onClick={() => { sfx.click(); setHistory(true); }} className="h-9 rounded-full px-4 text-[13px] font-semibold text-white" style={{ background: 'rgba(118,118,128,0.28)' }}>{t('History')}</button>
          </div>
        </div>
        <div className="ml-auto flex gap-3">
          {([1, 10] as const).map((n) => (
            <motion.button key={n} type="button" disabled={!open} whileTap={{ scale: 0.96 }} onClick={() => onPull(n)} className="relative flex h-[64px] w-[10.5rem] flex-col items-center justify-center overflow-hidden rounded-[20px] px-4 text-white disabled:opacity-40 sm:h-[70px] sm:w-[14rem]"
              style={n === 10 ? { background: `linear-gradient(160deg, ${look.accent}, ${look.accent}8c)`, boxShadow: `0 12px 30px -12px ${look.accent}` } : { background: 'rgba(118,118,128,0.3)', boxShadow: '0 0 0 0.5px rgba(255,255,255,0.18) inset' }}>
              {n === 10 && <span className="nf-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/25" />}
              {n === 10 && !firstTenUsed && bannerId === 'standard' && <span className="absolute -right-0.5 -top-0.5 rotate-6 rounded-full bg-[#d01f1f] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">−50%</span>}
              <div className="relative text-[18px] font-bold leading-tight tracking-[-0.01em]">{t(n === 1 ? 'Wish ×1' : 'Wish ×10')}</div>
              <div className="relative mt-0.5 flex items-center justify-center gap-1 text-[13px] opacity-90"><FateIcon size={15} kind={fateFor(bannerId)} /> ×{n}</div>
            </motion.button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {info && <BannerInfo banner={banner} onClose={() => setInfo(false)} />}
        {history && <WishHistory onClose={() => setHistory(false)} />}
      </AnimatePresence>
    </div>
  );
}

// ------------------------------------------------------------- constellations
const CONS_NAMES = ['Shadow', 'Whisper', 'Footprint', 'Witness', 'Betrayal', 'Fate'];

/** Six stars in a pattern of their own for every frame; the lit ones glow in the frame's colour. */
export function ConstellationChart({ id, lit, highlight, size = 260, color }: { id: string; lit: number; highlight?: number; size?: number; color: string }) {
  const still = useCalm();
  const isFrame = !!frameById(id);
  const nodes = useMemo(() => {
    let h = 7;
    for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const r = () => ((h = (Math.imul(h, 1103515245) + 12345) >>> 0) / 4294967296);
    // spread round the centre so the item can sit in the middle
    return Array.from({ length: MAX_CONS }, (_, i) => {
      const a = (i / MAX_CONS) * Math.PI * 2 - Math.PI / 2 + (r() - 0.5) * 0.5;
      const rad = 70 + r() * 22;
      return { x: 100 + Math.cos(a) * rad, y: 100 + Math.sin(a) * rad };
    });
  }, [id]);
  const dust = useMemo(() => Array.from({ length: 26 }, (_, k) => ({ x: (k * 53 + 11) % 200, y: (k * 37 + 29) % 200, r: 0.4 + (k % 3) * 0.35, d: 1.6 + (k % 5) * 0.5 })), []);
  const fresh = highlight ? nodes[highlight - 1] : undefined;
  return (
    <svg width={size} height={size} viewBox="-16 -16 232 232" className="max-h-full max-w-full overflow-visible" aria-hidden>
      <defs>
        <radialGradient id={`cg-${id}`}><stop offset="0" stopColor={color} stopOpacity="0.35" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
      </defs>
      {/* Keep the chart stationary around a frame so its own silhouette reads clearly. */}
      <circle cx="100" cy="100" r="100" fill={`url(#cg-${id})`} opacity={0.25 + lit * 0.1} />
      {!still && dust.map((d, k) => <circle key={k} cx={d.x} cy={d.y} r={d.r} fill="#fff"><animate attributeName="opacity" values="0.1;0.8;0.1" dur={`${d.d}s`} repeatCount="indefinite" /></circle>)}
      {!isFrame && !still && <><g><animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="60s" repeatCount="indefinite" />
        <circle cx="100" cy="100" r="96" fill="none" stroke={color} strokeOpacity="0.22" strokeDasharray="2 5" /></g>
      <g><animateTransform attributeName="transform" type="rotate" from="360 100 100" to="0 100 100" dur="90s" repeatCount="indefinite" />
        <circle cx="100" cy="100" r="58" fill="none" stroke={color} strokeOpacity="0.12" strokeDasharray="1 7" /></g></>}
      {nodes.map((n, i) => {
        const m = nodes[(i + 1) % nodes.length];
        const on = i + 1 < lit || lit === MAX_CONS;
        return (
          <g key={`l${i}`}>
            <motion.line x1={n.x} y1={n.y} x2={m.x} y2={m.y} stroke={color} strokeWidth={on ? 1.4 : 0.6} strokeOpacity={on ? 0.85 : 0.18} strokeLinecap="round" initial={highlight === i + 2 ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.8, delay: 0.9 }} />
            {/* light running along every lit line */}
            {on && !still && <line x1={n.x} y1={n.y} x2={m.x} y2={m.y} stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 70" opacity="0.9"><animate attributeName="stroke-dashoffset" values="73;0" dur={`${1.8 + i * 0.2}s`} repeatCount="indefinite" /></line>}
          </g>
        );
      })}
      {/* when a star is being lit: stardust streams from the centre into it */}
      {fresh && Array.from({ length: 14 }, (_, k) => (
        <motion.circle key={`p${k}`} r={1.2 + (k % 3) * 0.5} fill={k % 2 ? '#fff' : color} initial={{ cx: 100 + Math.cos(k) * 14, cy: 100 + Math.sin(k) * 14, opacity: 0 }} animate={{ cx: [100 + Math.cos(k) * 14, (100 + fresh.x) / 2 + Math.sin(k * 2) * 18, fresh.x], cy: [100 + Math.sin(k) * 14, (100 + fresh.y) / 2 + Math.cos(k * 2) * 18, fresh.y], opacity: [0, 1, 0] }} transition={{ duration: 0.9, delay: k * 0.03, ease: [0.5, 0, 0.3, 1] }} />
      ))}
      {nodes.map((n, i) => {
        const on = i < lit;
        const isFresh = highlight === i + 1;
        return (
          <g key={i} transform={`translate(${n.x} ${n.y})`}>
            {isFresh && [0, 1, 2].map((k) => (
              <motion.circle key={k} r="6" fill="none" stroke={color} strokeWidth="1.5" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: [0.5, 5], opacity: [1, 0] }} transition={{ duration: 1.4, delay: 0.85 + k * 0.3, repeat: Infinity, repeatDelay: 1 }} />
            ))}
            {on && !still && <circle r="7" fill={color} opacity="0.25"><animate attributeName="r" values="5;10;5" dur={`${2 + i * 0.3}s`} repeatCount="indefinite" /><animate attributeName="opacity" values="0.35;0.08;0.35" dur={`${2 + i * 0.3}s`} repeatCount="indefinite" /></circle>}
            {on && <circle r="4.5" fill={color} opacity="0.55" />}
            <motion.path d="M0 -9 L2 -2 L9 0 L2 2 L0 9 L-2 2 L-9 0 L-2 -2 Z" fill={on ? '#fff' : color} fillOpacity={on ? 1 : 0.22} initial={isFresh ? { scale: 0, opacity: 0, rotate: -180 } : false} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 9, delay: isFresh ? 0.8 : 0 }} />
            {/* the label sits outside the star, away from the centre, so no line runs through it */}
            <text x={((n.x - 100) / Math.hypot(n.x - 100, n.y - 100)) * 17} y={((n.y - 100) / Math.hypot(n.x - 100, n.y - 100)) * 17 + 3} textAnchor="middle" fontSize="8" fill={on ? '#fff' : color} fillOpacity={on ? 0.9 : 0.35} fontFamily="Anton, Impact" letterSpacing="1">C{i + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** A Stella: the duplicate kept as a star the player lights in the Closet. */
function StellaIcon({ size = 40, color = '#ffe08a' }: { size?: number; color?: string }) {
  return (
    <motion.svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden style={{ overflow: 'visible', filter: `drop-shadow(0 0 ${size * 0.12}px ${color})` }} animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}>
      <circle r="40" fill="none" stroke={color} strokeWidth="2" strokeDasharray="3 6" opacity="0.7" />
      <circle r="30" fill={color} opacity="0.18" />
      <path d={STAR4} transform="translate(-50 -50)" fill="#fff" />
      <path d={STAR4} transform="rotate(45) scale(0.55) translate(-50 -50)" fill={color} />
    </motion.svg>
  );
}

function ConstellationModal({ id, onClose }: { id: string; onClose: () => void }) {
  usePrefs();
  const wideCons = typeof window !== 'undefined' && window.innerWidth >= 640;
  const f = itemById(id)!;
  const w = wallet();
  const lit = w.cons[id] ?? 0;
  const [sample, setSample] = useState<number | null>(null);
  useEffect(() => {
    const dismiss = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [onClose]);
  const framePreview = slotOf(f) === 'frame';
  const shown = sample ?? lit;
  const pending = w.stellas[id] ?? 0;
  const col = f.rarity === 'mythical' ? '#ff8a9a' : RARITY[f.rarity].color;
  const [fresh, setFresh] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const light = () => {
    const n = constellate(id);
    if (!n) return;
    setSample(null);
    setFresh(n);
    setRun((k) => k + 1);
    sfx.wishStep(2);
    setTimeout(() => sfx.wishFanfare(3), 800);
  };
  return (
    <motion.div className="fixed inset-0 z-[65] flex items-start justify-center overflow-y-auto bg-black/85 px-5 py-8 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={t(f.name)} key={`shake-${run}`} className="relative my-auto w-full max-w-sm overflow-hidden rounded-[18px] border border-white/15 p-5 text-center text-white sm:max-w-3xl sm:p-7" style={{ background: `radial-gradient(70% 50% at 50% 35%, ${col}22, #0b0814 75%), #0b0814` }} initial={run ? { x: 0 } : { scale: 0.9, y: 20 }} animate={run ? { x: [0, -6, 5, -4, 3, 0], transition: { delay: 0.85, duration: 0.5 } } : { scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}>
        {run > 0 && <motion.div key={`flash-${run}`} className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 40%, ${col}, transparent 70%)` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.9, 0] }} transition={{ duration: 1.6, times: [0, 0.5, 0.58, 1] }} />}
        <div className="relative sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-6 sm:text-left">
        <div>
        <div className="relative text-[11px] uppercase tracking-[0.3em] sm:hidden"><RarityName r={f.rarity} /></div>
        <div className="relative font-['Anton'] text-[28px] uppercase leading-tight sm:hidden">{t(f.name)}</div>
        <div className="relative mx-auto mt-2 flex aspect-square w-full max-w-[280px] items-center justify-center sm:max-w-[360px]">
          <div className="absolute inset-0 flex items-center justify-center"><ConstellationChart key={`c-${run}`} id={id} lit={shown} highlight={sample === null ? fresh ?? undefined : undefined} size={wideCons ? 360 : 280} color={col} /></div>
          <motion.div key={`item-${run}`} className="relative" initial={run ? { scale: 1 } : false} animate={run ? { scale: [1, 0.85, 1.18, 1] } : {}} transition={{ duration: 1.2, times: [0, 0.4, 0.7, 1] }}><Preview frame={f} level={w.levels[id]} previewCons={shown} size={wideCons ? 99 : 72} /></motion.div>
        </div>
        </div>
        <div>
        <div className="relative hidden text-[11px] uppercase tracking-[0.3em] sm:block"><RarityName r={f.rarity} /></div>
        <div className="relative hidden font-['Anton'] text-[34px] uppercase leading-tight sm:block">{t(f.name)}</div>
        <motion.div key={`lv-${run}`} className="relative font-['Anton'] text-[22px] tracking-wide" style={{ color: col }} initial={run ? { scale: 2.2, opacity: 0, letterSpacing: '0.5em' } : false} animate={{ scale: 1, opacity: 1, letterSpacing: '0.04em' }} transition={{ delay: run ? 1 : 0, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>{t('Constellation')} C{lit}{fresh ? ` · ${t(CONS_NAMES[fresh - 1])}` : ''}</motion.div>
        <div className="relative mt-3">
          {framePreview ? <>
            <div className="mb-1.5 flex items-center justify-between text-[13px] font-semibold">
              <span>{t('Preview')} · C{shown}</span>
              <button type="button" className="px-2 py-1 text-[#ffdb97]" onClick={() => setSample(null)}>{t('Current level')} · C{lit}</button>
            </div>
            <div className="grid grid-cols-7 gap-1" role="group" aria-label={t('Preview')}>
              {Array.from({ length: MAX_CONS + 1 }, (_, i) => (
                <button type="button" key={i} data-preview-level={i} aria-pressed={shown === i} onClick={() => setSample(i)}
                  className="h-10 rounded-[8px] bg-white/10 text-[13px] font-semibold text-white aria-pressed:bg-[#ffde98] aria-pressed:text-[#211731]">C{i}</button>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-white/75">{t('Preview only. Your frame and Stellas stay unchanged.')}</p>
          </> : <div className="grid grid-cols-3 gap-1.5">
          {CONS_NAMES.map((n, i) => (
            <motion.div key={n} className={`flex min-h-[46px] flex-col items-center justify-center rounded-[8px] border px-1 py-1 text-center ${i < lit ? 'border-white/30 bg-white/10 text-white' : 'border-white/10 text-white/35'}`} animate={fresh === i + 1 ? { boxShadow: [`0 0 0 ${col}00`, `0 0 18px ${col}`, `0 0 6px ${col}`] } : {}} transition={{ delay: 1, duration: 1 }}>
              <span className="font-['Anton'] text-[13px] leading-none tracking-wide" style={i < lit ? { color: col } : undefined}>C{i + 1}</span>
              <span className="mt-1 w-full truncate text-[11px] leading-none">{t(n)}</span>
            </motion.div>
          ))}
          </div>}
        </div>
        {f.clue && (
          <div className="relative mt-3 space-y-1 text-left text-[12px] leading-snug">
            {([[2, 'Accuse and Next clue buttons in this skin'], [4, 'The table becomes this skin\u2019s desk'], [6, 'A Case closed stamp in this skin']] as const).map(([n, s]) => (
              <div key={n} className={lit >= n ? 'text-white' : 'text-white/45'}><span className="font-['Anton'] tracking-wide" style={lit >= n ? { color: col } : undefined}>C{n}</span> · {t(s)}</div>
            ))}
          </div>
        )}
        {lit < MAX_CONS && (
          <motion.button type="button" disabled={pending < 1} whileTap={{ scale: 0.95 }} onClick={light} className="relative mt-4 flex w-full items-center justify-center gap-2 overflow-hidden rounded-[12px] py-3 font-['Anton'] text-[18px] uppercase tracking-wide disabled:opacity-40" style={{ background: pending ? `linear-gradient(180deg, ${col}, #3a1a5a)` : 'rgba(255,255,255,0.08)', boxShadow: pending ? `0 0 20px ${col}88` : undefined }}>
            {pending > 0 && <motion.span className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-white/30" initial={{ x: '-150%' }} animate={{ x: '400%' }} transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 0.8 }} />}
            <StellaIcon size={24} color="#fff" /> <span className="relative">{t('Constellate')} ({pending})</span>
          </motion.button>
        )}
        <p className="relative mt-3 text-[12px] text-white/65">{t('Every duplicate becomes a Stella. Spend one here to light the next star, up to C{n}.', { n: MAX_CONS })}</p>
        <button type="button" onClick={onClose} className="relative mt-3 w-full rounded-[10px] bg-[#efe9df] py-2.5 font-['Anton'] text-[16px] uppercase text-[#1c1816]">{t('OK')}</button>
        </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Raising a skin's ★: shards rush in on curves, a ring tightens, it bursts and the new stars pop in. */
function UpgradeFx({ id, level, onClose }: { id: string; level: number; onClose: () => void }) {
  const f = itemById(id)!;
  const col = f.rarity === 'mythical' ? '#ff8a9a' : RARITY[f.rarity].color;
  const shards = useMemo(() => Array.from({ length: 14 }, (_, k) => {
    const a = (k / 14) * Math.PI * 2;
    const d = 260 + (k % 3) * 60;
    return { x0: Math.cos(a) * d, y0: Math.sin(a) * d, xm: Math.cos(a + 0.9) * d * 0.45, ym: Math.sin(a + 0.9) * d * 0.45, dl: (k % 7) * 0.05 };
  }), []);
  const [done, setDone] = useState(false);
  useEffect(() => {
    sfx.wishOrbit();
    const a = setTimeout(() => { sfx.angel(); setDone(true); }, 1300);
    return () => clearTimeout(a);
  }, []);
  return (
    <motion.div className="fixed inset-0 z-[75] flex items-center justify-center overflow-hidden bg-black/90 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => done && onClose()}>
      <motion.div className="absolute left-1/2 top-[44%] h-[140vmax] w-[140vmax]" style={{ x: '-50%', y: '-50%', background: `repeating-conic-gradient(from 0deg, ${col}1f 0 5deg, transparent 5deg 14deg)` }} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 30, ease: 'linear' }} />
      <div className="relative flex flex-col items-center">
        <div className="relative flex h-48 w-48 items-center justify-center">
          {shards.map((p, k) => (
            <motion.span key={k} className="absolute left-1/2 top-1/2" style={{ x: '-50%', y: '-50%' }} initial={{ opacity: 0 }} animate={{ x: [p.x0, p.xm, 0], y: [p.y0, p.ym, 0], opacity: [0, 1, 0], rotate: [0, 360] }} transition={{ duration: 1.1, delay: p.dl, ease: [0.5, 0, 0.3, 1] }}><ShardIcon size={18} /></motion.span>
          ))}
          <motion.span className="absolute rounded-full" style={{ width: 160, height: 160, border: `3px solid ${col}`, boxShadow: `0 0 24px ${col}, inset 0 0 24px ${col}` }} initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: [2.2, 1, 0.6], opacity: [0, 1, 0] }} transition={{ duration: 1.35, ease: [0.6, 0, 0.4, 1] }} />
          {done && [0, 1].map((k) => <motion.span key={k} className="absolute rounded-full" style={{ width: 120, height: 120, border: `2px solid ${col}` }} initial={{ scale: 0.6, opacity: 1 }} animate={{ scale: 3.4, opacity: 0 }} transition={{ duration: 1, delay: k * 0.18, ease: [0.16, 1, 0.3, 1] }} />)}
          {done && <motion.span className="absolute h-56 w-56 rounded-full" style={{ background: `radial-gradient(circle, #fff, ${col}88 35%, transparent 70%)` }} initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.8 }} />}
          <motion.div animate={done ? { scale: [1, 1.18, 1] } : { scale: [1, 0.92, 0.96] }} transition={{ duration: done ? 0.6 : 1.3 }}><Preview frame={f} level={done ? level : level - 1} size={96} /></motion.div>
        </div>
        <div className="mt-8 flex gap-2 text-[34px]">
          {Array.from({ length: level }, (_, k) => (
            <motion.span key={k} style={{ color: col, textShadow: `0 0 14px ${col}` }} initial={{ scale: k < level - 1 ? 1 : 0, rotate: k < level - 1 ? 0 : -180 }} animate={done || k < level - 1 ? { scale: 1, rotate: 0 } : {}} transition={{ type: 'spring', stiffness: 220, damping: 10, delay: done ? 0.15 : 0 }}>★</motion.span>
          ))}
        </div>
        <motion.div className="mt-2 font-['Anton'] text-[26px] uppercase tracking-wide text-white" initial={{ opacity: 0, y: 10 }} animate={done ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.3 }}>{t('{name} is now ★{n}!', { name: t(f.name), n: level })}</motion.div>
        <motion.div className="mt-6 text-[11px] uppercase tracking-[0.3em] text-white/45" initial={{ opacity: 0 }} animate={done ? { opacity: 1 } : {}} transition={{ delay: 0.8 }}>{t('tap to continue')}</motion.div>
      </div>
    </motion.div>
  );
}

/**
 * The trailer before a Mythical: letterbox bars, a crimson sky pushing in, the item as a silhouette
 * with a rim of light, a line of text, the name spelled out, two heartbeats, then light cracks open.
 */
function MythicTeaser({ f, onDone }: { f: FrameDef; onDone: () => void }) {
  const name = t(f.name);
  useEffect(() => {
    const ts = [setTimeout(() => sfx.wishStep(1), 2300), setTimeout(() => sfx.wishStep(2), 2800), setTimeout(() => sfx.wishMerge(), 3500), setTimeout(onDone, 4100)];
    return () => ts.forEach(clearTimeout);
  }, []);
  return (
    <motion.div className="absolute inset-0 z-10 overflow-hidden bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="absolute -inset-[20%]" style={{ background: 'radial-gradient(45% 35% at 50% 45%, rgba(176,0,28,0.55), transparent 70%), radial-gradient(30% 25% at 30% 30%, rgba(255,90,110,0.25), transparent 70%), radial-gradient(35% 25% at 72% 70%, rgba(120,0,30,0.4), transparent 70%)' }} initial={{ scale: 1, rotate: -4, opacity: 0 }} animate={{ scale: 1.3, rotate: 3, opacity: 1 }} transition={{ duration: 4, ease: [0.4, 0, 0.2, 1] }} />
      {Array.from({ length: 40 }, (_, k) => <motion.span key={k} className="absolute rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, top: `${(k * 61) % 100}%`, width: 1.5, height: 1.5 }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.8, 0.2], x: (50 - ((k * 37) % 100)) * -0.6, y: (50 - ((k * 61) % 100)) * -0.6 }} transition={{ duration: 4, ease: 'easeIn' }} />)}
      {/* the silhouette */}
      <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: 800 }}>
        <motion.div initial={{ scale: 0.7, rotateY: -35, opacity: 0, y: 20 }} animate={{ scale: [0.7, 1, 1, 1.07, 1, 1.09, 1.25], rotateY: [-35, -8, 0, 0, 0, 0, 0], opacity: [0, 1, 1, 1, 1, 1, 1], y: [20, 0, 0, 0, 0, 0, 0] }} transition={{ duration: 3.9, times: [0, 0.4, 0.55, 0.6, 0.67, 0.73, 1], ease: 'easeInOut' }} style={{ willChange: 'transform, opacity' }}>
          <div className="relative">
            <div className="absolute -inset-6 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,42,68,0.55), transparent 65%)' }} />
            <div style={{ filter: 'brightness(0)' }}><Preview frame={f} size={170} /></div>
          </div>
        </motion.div>
        {/* a slit of light sweeps across */}
        <motion.div className="absolute h-[60vh] w-16" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,200,210,0.35) 30%, rgba(255,220,225,0.55) 50%, rgba(255,200,210,0.35) 70%, transparent)' }} initial={{ x: -260, opacity: 0, rotate: 14 }} animate={{ x: [-260, 260], opacity: [0, 1, 0] }} transition={{ duration: 1.4, delay: 1, ease: [0.45, 0, 0.55, 1] }} />
      </div>
      {/* lines of text */}
      <motion.div className="absolute inset-x-0 top-[70%] text-center font-serif text-[clamp(0.95rem,4vw,1.3rem)] italic text-white/85" initial={{ opacity: 0, y: 8 }} animate={{ opacity: [0, 1, 1, 0], y: [8, 0, 0, -4] }} transition={{ duration: 1.9, times: [0, 0.25, 0.8, 1], delay: 0.3 }}>{t('Something ancient answers your call…')}</motion.div>
      <div className="absolute inset-x-0 top-[70%] flex justify-center font-serif text-[clamp(1.6rem,8vw,2.6rem)]" style={{ color: '#ff3a52', textShadow: '0 0 18px rgba(255,42,68,0.9)' }}>
        {Array.from(name).map((ch, k) => (
          <motion.span key={k} className="inline-block" initial={{ opacity: 0, y: 14, scale: 1.3 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 2.1 + k * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>{ch === ' ' ? ' ' : ch}</motion.span>
        ))}
      </div>
      {/* letterbox */}
      <motion.div className="absolute inset-x-0 top-0 h-[11vh] bg-black" initial={{ y: '-100%' }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
      <motion.div className="absolute inset-x-0 bottom-0 h-[11vh] bg-black" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
      {/* light cracks open */}
      <motion.div className="absolute left-1/2 top-0 h-full w-[3px] bg-white" style={{ x: '-50%', boxShadow: '0 0 30px 10px rgba(255,220,225,0.9)' }} initial={{ scaleY: 0, opacity: 0 }} animate={{ scaleY: [0, 1, 1], scaleX: [1, 1, 300], opacity: [0, 1, 1] }} transition={{ duration: 0.6, delay: 3.45, times: [0, 0.4, 1], ease: 'easeIn' }} />
      <div className="absolute bottom-[3vh] inset-x-0 z-10 text-center text-[11px] uppercase tracking-[0.3em] text-white/40">{t('tap to skip')}</div>
    </motion.div>
  );
}

// ----------------------------------------------------------- mythical burst
/** The big moment: the screen shakes, shockwaves roll out, god rays turn and stardust explodes. */
/** quiet: only the one-off burst (rings, sparks, a soft flash), with no rays left turning behind the item, so a
 *  Mythical reveal has one calm background instead of several patterns spinning against each other. */
function MythicBurst({ limited, quiet }: { limited?: boolean; quiet?: boolean }) {
  const parts = useMemo(() => Array.from({ length: 56 }, (_, i) => {
    const a = (i / 56) * Math.PI * 2 + Math.random() * 0.2;
    const d = 160 + Math.random() * 320;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, s: 2 + Math.random() * 5, c: ['#ffffff', '#f05a6e', '#ff2a44', '#ffd0d8', '#ff8a9a'][i % 5], delay: Math.random() * 0.25 };
  }), []);
  return (
    <div className="pointer-events-none absolute -inset-[35%] overflow-hidden">
      {!quiet && <motion.div className="absolute left-1/2 top-1/2 h-[150vmax] w-[150vmax]" style={{ x: '-50%', y: '-50%', willChange: 'transform', background: 'repeating-conic-gradient(from 0deg, rgba(255,120,140,0.2) 0 4deg, transparent 4deg 12deg, rgba(255,42,68,0.16) 12deg 16deg, transparent 16deg 24deg)' }} initial={{ opacity: 0, rotate: 0 }} animate={{ opacity: 1, rotate: 120 }} transition={{ opacity: { duration: 0.4 }, rotate: { duration: 8, ease: 'linear' } }} />}
      {limited && !quiet && <div className="wish-rays absolute left-1/2 top-1/2 h-[120vmax] w-[120vmax]" style={{ background: 'radial-gradient(circle, rgba(255,42,68,0.35), transparent 60%), conic-gradient(from 0deg, rgba(255,42,68,0.25), rgba(120,0,20,0.2), rgba(255,160,180,0.2), rgba(255,42,68,0.25))', WebkitMaskImage: 'radial-gradient(circle, #000 20%, transparent 62%)', maskImage: 'radial-gradient(circle, #000 20%, transparent 62%)', animationDuration: '24s' }} />}
      {[0, 1, 2].map((k) => (
        <motion.div key={k} className="absolute left-1/2 top-1/2 h-24 w-24 rounded-full" style={{ x: '-50%', y: '-50%', border: `${4 - k}px solid ${k === 1 ? '#ff2a44' : '#ffb3c0'}`, boxShadow: '0 0 30px #f05a6e' }} initial={{ scale: 0.2, opacity: 1 }} animate={{ scale: 14, opacity: 0 }} transition={{ duration: 1.3, delay: k * 0.22, ease: [0.2, 0.7, 0.3, 1] }} />
      ))}
      {parts.map((p, i) => (
        <motion.span key={i} className="absolute left-1/2 top-1/2 rounded-full" style={{ width: p.s, height: p.s, background: p.c, boxShadow: `0 0 8px ${p.c}` }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: p.x, y: p.y, opacity: 0 }} transition={{ duration: 1.6, delay: p.delay, ease: [0.1, 0.8, 0.3, 1] }} />
      ))}
      {/* lens flare across */}
      <motion.div className="absolute left-0 top-1/2 h-[3px] w-full" style={{ y: '-50%', background: 'linear-gradient(90deg, transparent, #ffc2cc 40%, #fff 50%, #ff8a9a 60%, transparent)', boxShadow: '0 0 24px 6px rgba(255,90,110,0.7)' }} initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: [0, 1.2, 1], opacity: [0, 1, 0] }} transition={{ duration: 1.4, delay: 0.15 }} />
      <motion.div className="absolute inset-0" style={{ background: "#ff3a52" }} initial={{ opacity: quiet ? 0.45 : 1 }} animate={{ opacity: 0 }} transition={{ duration: quiet ? 0.7 : 0.9 }} />
    </div>
  );
}

// ------------------------------------------------------------- the classic look (the original WISH hall)

function CountClassic({ icon, n }: { icon: JSX.Element; n: number }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 py-1 pl-1.5 pr-3 font-['Anton'] text-[15px] tracking-wide text-[#f3ece0]">{icon}{n.toLocaleString('id-ID')}</span>;
}

function GachaClassic({ initial = 'wish' }: { initial?: 'wish' | 'closet' | 'shop' }) {
  const calmCloset = useCalm();
  const prefs = usePrefs();
  const w = wallet();
  const [tab, setTab] = useState<'wish' | 'closet' | 'shop'>(initial);
  const [results, setResults] = useState<PullResult[] | null>(null);
  const [buying, setBuying] = useState<1 | 10 | null>(null);
  const [consOf, setConsOf] = useState<string | null>(null);
  const [upgraded, setUpgraded] = useState<{ id: string; level: number } | null>(null);
  const [slot, setSlot] = useState<Slot>('frame');
  const wardrobe = useWardrobe(slot);
  const worn = itemById(wornIn(slot));
  const SLOT_LABEL: Record<Slot, string> = { frame: 'Frames', card: 'Mafia cards', polaroid: 'Undercover photos', dossier: 'Cold Case folders', sketchbook: 'Sketch papers', casefile: 'Case notebooks', moth: 'Luna', clue: 'Profiler cards', board: 'Night Cipher boards' };
  const NONE_LABEL: Record<Slot, string> = { frame: 'No frame', card: 'Default card', polaroid: 'Default photo', dossier: 'Default folder', sketchbook: 'Default paper', casefile: 'Default notebook', moth: 'Classic Luna', clue: 'Default card', board: 'Blood wall' };
  const SLOT_HELP: Record<Slot, string> = {
    frame: '', card: 'The back of your role card when Mafia deals the roles. From the Moonlit Deck banner.', polaroid: '',
    dossier: 'The case folder that holds the secret in Cold Case. From the Classified banner.',
    sketchbook: 'The paper you draw on in Sketch Artist. From the Ink & Paper banner.',
    casefile: 'Your notebook and case file in Case of the Day. From the Lamplight Archive banner.',
    moth: 'Luna the moth, who flies to the moon in Deep Cover. From the Moonward Wings banner.',
    clue: 'Your clue cards in Profiler. From the Case Board banner.',
    board: 'The whole board in Night Cipher: stones, wall, trail and splash. From the Blood Wall banner.'
  };
  const today = new Date().toISOString().slice(0, 10);
  const dailyReady = prefs.lastDaily !== today;

  // first visit: a starting purse
  useEffect(() => {
    if (prefs.coins === undefined) {
      setPrefs({ coins: w.coins });
      setTimeout(() => toast(t('Welcome! Here are {n} Stardust to start.', { n: w.coins }), 'success'), 300);
    }
  }, []);

  const [game, setGame] = useState<WishGame>('profile');
  const [bannerId, setBannerId] = useState<BannerId>(() => wishStart() ?? (bannerOpen(BANNERS.find((x) => x.id === 'aurora')!) ? 'aurora' : bannerOpen(BANNERS.find((x) => x.id === 'charm')!) ? 'charm' : 'standard'));
  useEffect(() => { const id = setTimeout(clearWishStart, 500); return () => clearTimeout(id); }, []);
  const pickGame = (g: WishGame) => { setGame(g); const first = wishBanners(g)[0]; if (first) setBannerId(first); };
  useEffect(() => { const shown = wishBanners(game); if (WISH_GAMES.find((x) => x.id === game)!.banners.includes(bannerId) && !shown.includes(bannerId) && shown[0]) setBannerId(shown[0]); }, [game, bannerId]);
  const cur = BANNERS.find((b) => b.id === bannerId)!;
  const ownPity = !cur.endsAt && cur.slot !== 'frame' ? w.bpity[bannerId] ?? { leg: 0, myth: 0 } : null;
  const gameKinds = [...new Set(WISH_GAMES.find((x) => x.id === game)!.banners.filter((b) => bannerOpen(BANNERS.find((x) => x.id === b)!)).map(fateFor))];
  const doPull = (n: 1 | 10) => {
    sfx.click();
    if (fatesOf(fateFor(bannerId)) < n) { setBuying(n); return; }
    const res = pull(n, bannerId);
    if (res) setResults(res);
  };
  const tenPrice = w.firstTenUsed ? TEN_FATE_PRICE : FIRST_TEN_PRICE;
  const owned = new Set(w.owned);

  return (
    <div className={`relative overflow-hidden ${tab === 'shop' ? '' : 'min-h-screen pb-12'}`} style={{ background: 'radial-gradient(70% 50% at 50% 0%, rgba(160,110,255,0.18), transparent 70%), radial-gradient(120% 90% at 50% 40%, #171024, #07050b 80%)' }}>
      {Array.from({ length: 40 }, (_, k) => <span key={k} className="pointer-events-none absolute h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, top: `${(k * 53) % 70}%`, opacity: 0.15 + ((k * 7) % 10) / 25 }} />)}
      <div className={`relative mx-auto px-4 pt-4 ${tab === 'shop' ? SHOP_VIEWPORT : ''} ${tab === 'closet' || tab === 'shop' ? 'max-w-3xl lg:max-w-6xl' : 'max-w-3xl'}`}>
        <div className="flex items-center justify-between gap-2">
          <button type="button" data-edge="left" onClick={() => { sfx.click(); history.length > 1 ? history.back() : navigate('/'); }} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#efe9df] text-[#1c1816] shadow-[0_4px_0_rgba(0,0,0,0.5)]" aria-label={t('Back')}><Icon name="back" size={18} /></button>
          <span data-edge="right"><AccountChip /></span>
        </div>
        {tab !== 'shop' && (
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {(tab === 'wish' ? gameKinds : (['enhanced', 'standard'] as FateKind[])).map((k) => <CountClassic key={k} icon={<FateIcon size={20} kind={k} />} n={fatesOf(k)} />)}
            <CountClassic icon={<CoinIcon />} n={w.coins} />
            <CountClassic icon={<ShardIcon />} n={w.shards} />
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-black/45 p-1">
          {(['wish', 'closet', 'shop'] as const).map((k) => (
            <button key={k} type="button" onClick={() => { sfx.click(); setTab(k); }} className={`rounded-full py-2 font-['Anton'] text-[15px] uppercase tracking-wide ${tab === k ? 'bg-gradient-to-b from-[#a45cff] to-[#5a22b8] text-white shadow-[0_0_14px_rgba(164,92,255,0.6)]' : 'text-[#c9bfe0]'}`}>{t(k === 'wish' ? 'Wish' : k === 'closet' ? 'Closet' : 'Shop')}</button>
          ))}
        </div>

        {tab === 'wish' && <WishTabClassic game={game} setGame={pickGame} bannerId={bannerId} setBannerId={setBannerId} pity={ownPity ? ownPity.leg : w.pity} mpity={ownPity ? ownPity.myth : BANNERS.find((x) => x.id === bannerId)?.endsAt ? w.mythicPity : w.mythicPityStd} guaranteed={w.guaranteed} fates={fatesOf(fateFor(bannerId))} firstTenUsed={w.firstTenUsed} onPull={doPull} />}

        {tab === 'shop' && <ShopMall />}

        {tab === 'closet' && (
          <div className="mt-4 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-6">
            <div className="lg:sticky lg:top-3">
            <div className="mb-3 flex min-h-[100px] items-center gap-2 rounded-[12px] border border-white/10 bg-white/5 p-3">
              <div className="flex w-[84px] shrink-0 justify-center">
                <Preview frame={worn} level={worn ? w.levels[worn.id] ?? 1 : 1} size={slot === 'frame' && worn ? 40 : 60} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-['Anton'] text-[18px] uppercase tracking-wide text-[#f3ece0]">{prefs.name}</div>
                <div className="text-[12px] text-[#c9bfe0]">{worn ? <><span style={{ color: RARITY[worn.rarity].color }}>{t(RARITY[worn.rarity].name)}</span> · {t(worn.name)} {slot === 'frame' ? '★'.repeat(w.levels[worn.id] ?? 1) : ''}</> : t(NONE_LABEL[slot])}</div>
              </div>
              <button type="button" onClick={() => { equip(undefined, slot); sfx.click(); }} className="min-h-10 max-w-[32%] rounded-full border border-white/20 px-2 py-1 font-sans text-[12px] text-[#c9bfe0]">{t(NONE_LABEL[slot])}</button>
            </div>
            {slot === 'frame' && <ColourPick classic id={wornIn('frame')} owned={owned} />}
            <p className="mb-3 text-[12px] text-[#c9bfe0] lg:hidden">{slot !== 'frame' && isSilentNight(wornIn(slot)) ? t('A Christmas skin from the Silent Night banner. In its game: +10% Stardust, +50% gingerbread, and Christmas all around, more with every constellation.') : slot === 'frame' ? (hasProfileTheme(wornIn('frame')) ? t('This Mythical frame also dresses your profile card, and friends see it too. Every constellation adds more: moving ornaments, a shine, its own pattern, and at C6 it fills your whole profile.') : t('Tap a frame to wear it. Spend shards to raise it to ★{n}: each star adds more light.', { n: MAX_LEVEL })) : slot === 'polaroid' ? t('Your photo on the Undercover board. Everyone at the table sees it. From the Under the Lup banner.') : t(SLOT_HELP[slot])}</p>
            </div>
            <div className="min-w-0">
            <SlideStrip data="classic-slots" active={`[data-slot-tab="${slot}"]`} calm={calmCloset} equal className="mb-3">
              {SLOTS.map(k => (
                <button key={k} type="button" data-slot-tab={k} aria-pressed={slot === k}
                  onClick={() => { sfx.select(); setSlot(k); }}
                  className="h-11 snap-center whitespace-nowrap rounded-[12px] px-3 font-sans text-[12px] font-semibold text-white/75 transition-colors aria-pressed:bg-[#ffde98] aria-pressed:text-[#221731]">
                  {t(SLOT_LABEL[k])}
                </button>
              ))}
            </SlideStrip>
            {wardrobe.controls}
            {[...RARITY_ORDER].reverse().filter(r => wardrobe.matches.some(f => f.rarity === r)).map((r) => (
              <div key={r} className="mb-4">
                <div className="mb-2 font-['Anton'] text-[15px] uppercase tracking-[0.15em]" style={{ color: RARITY[r].color }}>{t(RARITY[r].name)}</div>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
                  {wardrobe.matches.filter(f => f.rarity === r).map((f) => {
                    const have = owned.has(f.id);
                    const on = toneBase(wornIn(slot)) === f.id;
                    const lv = w.levels[f.id] ?? 1;
                    const cost = upgradeCost(f.id);
                    return (
                      <div key={f.id} data-item={f.id} className="relative flex flex-col items-center rounded-[10px] border bg-black/30 p-2 pt-4" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 140px', contain: 'layout paint', borderColor: on ? RARITY[r].color : 'rgba(255,255,255,0.1)', boxShadow: on ? `0 0 18px -4px ${RARITY[r].color}` : undefined }}>
                        {wardrobe.pin(f)}
                        <button type="button" disabled={!have} onClick={() => { equip(f.id); sfx.select(); }} className="flex w-full min-w-0 flex-col items-center">
                          {have ? <div className="flex items-center justify-center" style={{ height: slot === 'frame' ? 92 : 80 }}><Still><Preview frame={f} level={lv} size={slot === 'frame' ? 50 : 66} /></Still></div> : (
                            <div className="flex items-center justify-center" style={{ width: slot === 'frame' ? 50 : 66, height: slot === 'frame' ? 50 : 66 }}>
                              <div className={slot === 'frame' ? 'h-full w-full rounded-[10px]' : 'h-[80%] w-[64%] rounded-[6px]'} style={{ background: 'rgba(118,118,128,0.14)', boxShadow: `0 0 0 2px ${RARITY[r].color}40 inset` }} />
                            </div>
                          )}
                          <div className="mt-3 w-full truncate text-[11px] text-[#e8dfd0]">{have ? t(f.name) : '???'}</div>
                        </button>
                        {have && slot === 'frame' && (cost !== null ? (
                          <button type="button" disabled={w.shards < cost} onClick={() => { if (upgradeFrame(f.id)) setUpgraded({ id: f.id, level: lv + 1 }); }} className="mt-1.5 flex items-center gap-1 rounded-full border border-[#7fe3ff]/50 px-2 py-0.5 text-[10px] text-[#bdefff] disabled:opacity-40">
                            ▲ ★{lv + 1} <ShardIcon size={10} />{cost}
                          </button>
                        ) : <span className="mt-1.5 text-[10px] text-[#f2b134]">{t('Max ★')}</span>)}
                        {have && (r === 'legendary' || r === 'mythical') && (
                          <button type="button" data-inspect={f.id} onClick={() => { sfx.click(); setConsOf(f.id); }} className={`relative mt-1 flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${(w.stellas[f.id] ?? 0) > 0 ? 'border-[#ffe08a] bg-[#f2b134]/20 text-[#fff3c4] shadow-[0_0_12px_rgba(242,177,52,0.7)]' : 'border-[#f2b134]/50 text-[#ffe08a]'}`}>✦ C{w.cons[f.id] ?? 0}{(w.stellas[f.id] ?? 0) > 0 && <span className="absolute -right-2 -top-2 flex h-4 min-w-4 animate-pulse items-center justify-center rounded-full bg-[#d01f1f] px-1 text-[9px] font-bold text-white">{w.stellas[f.id]}</span>}</button>
                        )}
                        {on && <span className="absolute right-1 top-1 rounded-full bg-[#a45cff] px-1.5 text-[9px] font-bold uppercase text-white">{t('Worn')}</span>}
                        {!have && <span className="absolute inset-0 flex items-center justify-center text-[22px]">🔒</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {!FRAMES.some((f) => slotOf(f) === slot && owned.has(f.id)) && <p className="my-6 text-center text-[13px] text-[#c9bfe0]">{t('Nothing here yet. Wish on a banner to find some.')}</p>}
            <MissingStrip classic items={FRAMES.filter((f) => !f.tone && slotOf(f) === slot && !owned.has(f.id) && isReleased(f))} />
            <p className="mt-3 text-center text-[12px] text-[#9d93b4]">{t('{n} of {m} collected', { n: FRAMES.filter((f) => !f.tone && slotOf(f) === slot && owned.has(f.id)).length, m: FRAMES.filter((f) => !f.tone && slotOf(f) === slot && (owned.has(f.id) || isReleased(f))).length })}</p>
            </div>
          </div>
        )}
      </div>

      {/* not enough Fates: buy them on the spot */}
      <AnimatePresence>
        {buying && (() => {
          const kind = fateFor(bannerId);
          const need = buying - fatesOf(kind);
          const n = buying === 10 && need > 1 ? 10 : 1;
          const amount = n === 10 ? 1 : need;
          const price = n === 10 ? (kind === 'standard' ? tenPrice : TEN_FATE_PRICE) : FATE_PRICE * need;
          return (
            <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-6 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBuying(null)}>
              <motion.div className="w-full max-w-xs rounded-[14px] border border-[#a45cff]/40 bg-[#140c22] p-5 text-center text-white" initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}>
                <div className="mx-auto w-fit"><FateIcon size={56} kind={kind} /></div>
                <div className="mt-3 font-['Anton'] text-[20px] uppercase leading-tight">{t('Not enough {item}', { item: t(fateName(kind)) })}</div>
                <p className="mt-2 text-[13px] text-[#d9c6ff]">{t('Buy {n} for', { n: n === 10 ? 10 : amount })} <span className="inline-flex items-center gap-1 text-[#ffe08a]"><CoinIcon size={14} />{price.toLocaleString('id-ID')}</span>?</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setBuying(null)} className="rounded-[10px] border border-white/20 py-2.5 text-[14px]">{t('Cancel')}</button>
                  <button type="button" onClick={() => {
                    const ok = n === 10 ? buyFates(10, kind) : Array.from({ length: amount }).every(() => buyFates(1, kind));
                    const want = buying;
                    setBuying(null);
                    if (!ok) { sfx.error(); toast(t('Not enough Stardust. Play a game or claim the daily bonus.'), 'warn'); return; }
                    const res = pull(want, bannerId);
                    if (res) setResults(res);
                  }} className="rounded-[10px] bg-gradient-to-b from-[#a45cff] to-[#5a22b8] py-2.5 font-['Anton'] text-[16px] uppercase">{t('Buy & wish')}</button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <AnimatePresence>{consOf && <ConstellationModal id={consOf} onClose={() => setConsOf(null)} />}</AnimatePresence>
      <AnimatePresence>{upgraded && <UpgradeFx id={upgraded.id} level={upgraded.level} onClose={() => setUpgraded(null)} />}</AnimatePresence>
      <AnimatePresence>{results && <WishCinematic results={results} kind={fateFor(bannerId)} onClose={() => setResults(null)} />}</AnimatePresence>
    </div>
  );
}

function WishTabClassic({ game, setGame, bannerId, setBannerId, pity, mpity, guaranteed, fates, firstTenUsed, onPull }: { game: WishGame; setGame: (g: WishGame) => void; bannerId: BannerId; setBannerId: (b: BannerId) => void; pity: number; mpity: number; guaranteed: boolean; fates: number; firstTenUsed: boolean; onPull: (n: 1 | 10) => void }) {
  const banner = BANNERS.find((b) => b.id === bannerId)!;
  const open = bannerOpen(banner);
  const [info, setInfo] = useState(false);
  const look = BANNER_LOOK[banner.id];
  const featured = banner.featured.map((id) => itemById(id)!).filter(Boolean);
  const heroes = bannerMythicals(banner).length ? bannerMythicals(banner) : featured.slice(0, 1);
  const rest = featured.filter((f) => !heroes.includes(f) && (!banner.track || f.rarity === 'legendary'));
  const [history, setHistory] = useState(false);
  return (
    <div className="mt-4">
      {/* first the game... */}
      <div className="scrollbar-thin -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
        {WISH_GAMES.map((g) => {
          const on = g.id === game;
          const lim = g.banners.some((b) => { const x = BANNERS.find((y) => y.id === b)!; return !!x.endsAt && bannerOpen(x); });
          return (
            <motion.button key={g.id} type="button" whileTap={{ scale: 0.94 }} onClick={() => { sfx.select(); setGame(g.id); }} className={`relative flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[13px] font-bold ${on ? 'border-white/70 bg-white/15 text-white' : 'border-white/10 bg-black/40 text-[#9d93b4]'}`}>
              <span className="text-[16px]">{g.icon}</span>{t(g.name)}
              {lim && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse rounded-full bg-[#ff5a7a]" />}
              {on && <motion.span layoutId="game-dot" className="absolute inset-0 -z-10 rounded-full" style={{ boxShadow: '0 0 16px rgba(164,92,255,0.6)' }} />}
            </motion.button>
          );
        })}
      </div>
      {/* ...then its Standard or Limited banner */}
      <div className="mt-1 grid grid-cols-2 gap-2">
        {wishBanners(game).map((id) => BANNERS.find((b) => b.id === id)!).map((b) => {
          const on = b.id === bannerId;
          const f = itemById(b.featured[0]);
          return (
            <motion.button key={b.id} type="button" whileTap={{ scale: 0.95 }} onClick={() => { sfx.select(); setBannerId(b.id); }} className={`relative flex flex-1 items-center gap-2 overflow-hidden rounded-[12px] border p-2 text-left transition ${on ? 'border-white/60' : 'border-white/10 opacity-60'}`} style={{ background: BANNER_LOOK[b.id].bg }}>
              {/* the frame's art spills well past its size: give it a box of its own so the name stays clear */}
              {f && <span className="flex h-12 w-12 shrink-0 items-center justify-center"><Still><Preview frame={f} size={slotOf(f) === 'frame' ? 24 : 34} /></Still></span>}
              <span className="min-w-0">
                <span className="block truncate font-['Anton'] text-[14px] uppercase leading-tight text-white">{t(b.name)}</span>
                <span className="block text-[10px] uppercase tracking-wider" style={{ color: BANNER_LOOK[b.id].glow }}>{bannerTag(b)}</span>
              </span>
              {on && <motion.span layoutId="banner-dot" className="absolute bottom-0 left-0 h-[3px] w-full" style={{ background: BANNER_LOOK[b.id].glow }} />}
            </motion.button>
          );
        })}
      </div>

      {/* the banner itself */}
      <AnimatePresence mode="wait">
        <motion.div key={banner.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="relative mt-3 overflow-hidden rounded-[18px] border border-white/15" style={{ background: look.bg, minHeight: 330 }}>
          {Array.from({ length: 18 }, (_, k) => <span key={k} className="skin-star pointer-events-none" style={{ left: `${(k * 41) % 100}%`, top: `${(k * 67) % 100}%`, background: '#fff', color: '#fff', animationDuration: `${4 + (k % 4)}s`, animationDelay: `${-k * 0.4}s` }} />)}
          {/* rays behind the hero frame */}
          <div className="nf-spin pointer-events-none absolute right-[-30%] top-[-30%] h-[130%] w-[130%] sm:right-[-40%]" style={{ background: `repeating-conic-gradient(from 0deg at 50% 50%, ${look.glow}26 0 5deg, transparent 5deg 15deg)`, WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 10%, transparent 55%)', maskImage: 'radial-gradient(circle at 50% 50%, black 10%, transparent 55%)' }} />
          <div className={`relative grid gap-2 p-5 ${heroes.length > 1 ? 'grid-cols-1' : 'grid-cols-[1fr_auto]'} sm:grid-cols-2 sm:items-center`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-white/75"><FateIcon size={14} kind={fateFor(bannerId)} /> {banner.endsAt ? t('Limited banner') : t(SLOT_BANNER_LABEL[banner.slot])}</div>
              <div className="mt-1 font-['Anton'] text-[clamp(1.9rem,8.5vw,3.2rem)] uppercase leading-[0.9] tracking-wide text-white" style={{ textShadow: `0 0 24px ${look.accent}` }}>{t(banner.name)}</div>
              {!!banner.endsAt && open && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3 py-1 text-[12px] text-white">
                  <span className="h-2 w-2 animate-pulse rounded-full" style={{ background: look.glow }} />
                  {t('Ends in')} <EndsIn end={banner.endsAt} />
                </div>
              )}
              <p className="mt-3 max-w-[15rem] text-[12px] leading-relaxed text-white/80">
                {banner.blurb ? t(banner.blurb) : banner.endsAt ? t('Two limited Mythical frames. Every Mythical is a 50/50: lose it and the next one is guaranteed to be featured.') : banner.slot === 'card' ? t('Skins for the back of your Mafia role card. Paid with Shards of Moon.') : banner.slot === 'polaroid' ? t('Skins for your photo on the Undercover board. Paid with Shards of Lup.') : banner.slot === 'frame' ? t('Two Mythical frames and four Legendary ones, always available.') : t(SLOT_BLURB[banner.slot])}
              </p>
            </div>
            <BannerHeroes banner={banner} heroes={heroes} classic />
          </div>
          <div className="relative flex flex-wrap items-end justify-between gap-3 px-5 pb-4">
            <div className="flex min-w-0 grow basis-[15rem] flex-wrap gap-x-3 gap-y-2">
              {rest.map((f, k) => (
                <div key={f.id} className="nf-bob4 flex flex-col items-center" style={{ animationDelay: `${k * 0.4}s` }}>
                  <Preview frame={f} size={40} />
                  <span className="mt-1.5 max-w-[4rem] truncate text-[9px] text-white/80">{t(f.name)}</span>
                </div>
              ))}
            </div>
            <div className="ml-auto flex shrink-0 gap-2">
              <button type="button" data-history onClick={() => { sfx.click(); setHistory(true); }} className="rounded-full border border-white/30 bg-black/40 px-3 py-1 text-[11px] uppercase tracking-wider text-white/85">{t('History')}</button>
              <button type="button" onClick={() => { sfx.click(); setInfo(true); }} className="rounded-full border border-white/30 bg-black/40 px-3 py-1 text-[11px] uppercase tracking-wider text-white/85">{t('Details')}</button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="mt-3 flex justify-between text-[11px] text-white/60">
        <span>{t('Legendary pity')}: {pity}/{PITY}</span>
        <span>{t('Mythical pity')}: {mpity}/{MYTHIC_PITY}{banner.endsAt && guaranteed ? ` · ${t('Guaranteed')}` : ''}</span>
      </div>
      <p data-pity-note className="mt-1 text-center text-[10.5px] text-white/40">{t(PITY_SHORT[pityRule(banner)])}</p>

      {/* pull buttons */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        {([1, 10] as const).map((n) => (
          <motion.button key={n} type="button" disabled={!open} whileTap={{ scale: 0.96 }} onClick={() => onPull(n)} className={`relative overflow-hidden rounded-[14px] px-3 py-3 disabled:opacity-40 ${n === 1 ? 'bg-[#efe9df] text-[#1c1816] shadow-[0_6px_0_#8f877b]' : 'text-white shadow-[0_6px_0_#2e0f66]'}`} style={n === 10 ? { background: `linear-gradient(180deg, ${look.accent}, #3a1490)` } : undefined}>
            {n === 10 && <span className="nf-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/25" />}
            {n === 10 && !firstTenUsed && bannerId === 'standard' && <span className="absolute -right-1 -top-1 rotate-6 rounded-bl-[8px] rounded-tr-[12px] bg-[#d01f1f] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">−50%</span>}
            <div className="relative font-['Anton'] text-[21px] uppercase">{t(n === 1 ? 'Wish ×1' : 'Wish ×10')}</div>
            <div className="relative mt-0.5 flex items-center justify-center gap-1 text-[13px]"><FateIcon size={16} kind={fateFor(bannerId)} /> ×{n}</div>
          </motion.button>
        ))}
      </div>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-white/50"><FateIcon size={13} kind={fateFor(bannerId)} /> {t('{item}: {n}', { item: t(fateName(fateFor(bannerId))), n: fates })}</p>

      <AnimatePresence>
        {info && <BannerInfo banner={banner} onClose={() => setInfo(false)} />}
        {history && <WishHistory onClose={() => setHistory(false)} classic />}
      </AnimatePresence>
    </div>
  );
}

