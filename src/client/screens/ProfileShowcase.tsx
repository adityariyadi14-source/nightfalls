import { GAME_LINKS, rememberGame } from '../lib/recentGames';
import { NightScene } from '../components/NightScene';
import { useEffect, useState } from 'react';
import { MiniClue } from '../profiler/ClueSkins';
import { MiniBoard } from '../wordgrid/BoardSets';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { MiniCard, MiniPolaroid } from '../components/Skins';
import { MiniDoc } from '../components/DocSkins';
import { MiniMoth } from '../components/Luna';
import { Still } from '../components/Still';
import { FlexPicker, openProfile } from '../components/PlayerProfile';
import { IOS } from '../components/ios';
import { ThemedCard, ThemeAura } from '../components/ProfileThemes';
import { FRAMES, collectibleFrames, countedOwned, isReleased, itemById, myFrame, RARITY, slotOf, wallet, type Slot } from '../lib/cosmetics';
import { myFlex, useSocial, type FlexItem } from '../lib/social';
import { ACHIEVEMENTS, XP_EACH, achState, nextLevelMilestone, playerLevel, playerXp, stats } from '../lib/progress';
import { setPrefs, usePrefs, type Prefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { useCalm } from '../lib/motion';
import { useLook } from '../lib/look';
import { residentNumber } from '../components/ResidentCard';
import { numbers, shareCard } from './ProfileScreen';

/* ============================================================ the showcase profile
 * On a wide screen (a laptop, an iPad, a phone on its side) the profile becomes a showcase: a menu on the left,
 * your pass with your medals in the middle, and your best skins on a lit stage on the right. On a phone held
 * upright the usual page stays. */

const RCOL: Record<string, string> = { mythical: '#ff8ad8', legendary: '#ffc94a', epic: '#c77dff', rare: '#5ab0ff', common: '#c9c3b8' };
const fmt = (n: number) => Math.round(n).toLocaleString('id-ID');

/** Wide enough for the showcase: a laptop, an iPad, or a phone turned on its side. */
export function useWide() {
  const get = () => typeof window !== 'undefined' && ((window.innerWidth >= 760) || (window.innerWidth > window.innerHeight && window.innerWidth >= 560));
  const [wide, setWide] = useState(get);
  useEffect(() => { const f = () => setWide(get()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return wide;
}
function useSize() {
  const get = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [s, setS] = useState(get);
  useEffect(() => { const f = () => setS(get()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return s;
}

// the level lives in progress.ts now (milestones pay out from it); kept here for older imports
export { XP_EACH, playerLevel, playerXp, xpFor } from '../lib/progress';

/** The XP bar under the name; a tap tells where XP comes from. */
function XpBar({ p, accent }: { p: Prefs; accent: string }) {
  const [open, setOpen] = useState(false);
  const x = playerXp(p);
  const max = x.level >= 99;
  const nextMile = nextLevelMilestone();
  const k = max ? 1 : (x.xp - x.from) / (x.to - x.from);
  const rows: [string, string, number][] = [
    [t('Finished game'), `+${XP_EACH.game}`, x.parts.game],
    [t('Win'), `+${XP_EACH.win}`, x.parts.win],
    [t('Achievement claimed'), `+${XP_EACH.ach}`, x.parts.ach],
    [t('Skin owned'), `+${XP_EACH.skin}`, x.parts.skin],
    ...(x.parts.bonus > 0 ? [[t('XP card'), '2×', x.parts.bonus] as [string, string, number]] : [])
  ];
  return (
    <div className="mt-2 max-w-[22rem]">
      <button type="button" data-xp-bar onClick={() => { sfx.click(); setOpen((o) => !o); }} className="block w-full text-left">
        <div className="flex items-baseline justify-between text-[10px] font-semibold uppercase tracking-wider text-white/55">
          <span>{max ? t('Max level') : t('Next: Lv {n}', { n: x.level + 1 })}</span>
          <span className="tabular-nums text-white/75">{fmtN(x.xp)}{max ? '' : ` / ${fmtN(x.to)}`} XP <span aria-hidden>ⓘ</span></span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full" style={{ width: `${Math.max(3, k * 100)}%`, background: `linear-gradient(90deg, ${accent}99, ${accent})` }} />
        </div>
      </button>
      {open && (
        <div data-xp-info className="mt-2 rounded-[12px] bg-black/45 p-2.5 text-[11px] text-white/80">
          {rows.map(([l, each, got]) => (
            <div key={l} className="flex justify-between gap-3 py-0.5"><span>{l} <b className="text-white">{each}</b></span><span className="tabular-nums text-white/55">{fmtN(got)} XP</span></div>
          ))}
          {!max && <div className="mt-1.5 border-t border-white/10 pt-1.5 text-white/60">{t('{n} XP to the next level', { n: fmtN(x.to - x.xp) })}</div>}
          {nextMile && <button type="button" data-next-milestone onClick={() => { sfx.click(); navigate('/rewards/milestones'); }} className="mt-1 block w-full text-left text-white/60">{t('Next level reward at Lv {n}', { n: nextMile.level })} <span style={{ color: accent }}>→</span></button>}
        </div>
      )}
    </div>
  );
}
const fmtN = (n: number) => n.toLocaleString('id-ID');
/** A title from the collection: what the rarest skins say about you. */
function collectorTitle() {
  const owned = countedOwned();
  const count = (r: string) => owned.filter((id) => itemById(id)?.rarity === r).length;
  const m = count('mythical'), l = count('legendary');
  // the bar rises with every banner: a share of the Mythicals that are out so far
  const all = collectibleFrames();
  const myths = all.filter((f) => f.rarity === 'mythical').length;
  const curator = Math.max(3, Math.ceil(myths * 0.1)), expert = Math.max(2, Math.ceil(myths * 0.05));
  const name = m >= curator ? 'Mythic curator' : m >= expert ? 'Expert collector' : m >= 1 ? 'Collector' : l >= 1 ? 'Rising collector' : 'Newcomer';
  const share = owned.length / Math.max(1, all.length);
  return `${t(name)} ${share >= 0.66 ? 'III' : share >= 0.33 ? 'II' : 'I'}`;
}

/* ------------------------------------------------------------ medals
 * Seven tiers: Bronze, Silver, Gold, Platinum, Diamond, Mythic and Master, each a step grander than the last:
 *  Gold      gold leaf, small wings, a star on top, a glint across the face
 *  Platinum  white metal with a cool sheen, laurel wings, sparkles
 *  Diamond   ice-blue crystal with facets, crystal wings, a diamond on top, a slow fan of blue light
 *  Mythic    a holographic face, two-layer crystal wings, a crown with a pink gem, rays in pink and blue
 *  Master    obsidian and gold: great gold wings, a ruby crown, gold and crimson rays turning against each other,
 *            embers rising
 * Only transforms and opacity move (the glint inside the SVG stops on the battery saver); Max holds them all still. */
const TIERS = [
  { a: '#4a4a52', b: '#24242a', ring: '#5c5c66' },
  { a: '#e0a06a', b: '#7a4120', ring: '#f3c597' },
  { a: '#eef3fb', b: '#7d8aa0', ring: '#ffffff' },
  { a: '#ffd25a', b: '#a8650c', ring: '#fff3c4' },
  { a: '#e9f2f7', b: '#8fa3b8', ring: '#ffffff' },
  { a: '#9fe8ff', b: '#2a6fd6', ring: '#e8fbff' },
  { a: '#ffb3ec', b: '#6a3cc9', ring: '#ffe6fb' },
  { a: '#ffcf5a', b: '#3a0a14', ring: '#ffe9a8' }
];
const TOP = 7;
/** 0 locked, then a tier for every step passed (seven steps). */
const tierOf = (v: number, steps: number[]) => Math.min(TOP, Math.max(v > 0 ? 1 : 0, steps.filter((s) => v >= s).length));
/** The Collection medal's seven steps, as shares of the skins out so far: each new banner raises every step. */
export function collectionSteps(of: number): number[] {
  const out: number[] = [];
  for (const f of [0.033, 0.1, 0.2, 0.33, 0.5, 0.66]) out.push(Math.max((out[out.length - 1] ?? 0) + 1, Math.round(of * f)));
  out.push(Math.max(of, (out[out.length - 1] ?? 0) + 1));
  return out;
}
const TIER_NAME = ['', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Mythic', 'Master'];
/** the colours each tier glows and sparkles in */
const TIER_FX: Record<number, { glow: string; spark: string[]; rays?: [string, string]; rays2?: [string, string] }> = {
  3: { glow: 'rgba(255,200,80,0.45)', spark: [] },
  4: { glow: 'rgba(210,235,255,0.45)', spark: ['#ffffff', '#cfeaff'] },
  5: { glow: 'rgba(120,210,255,0.55)', spark: ['#ffffff', '#9fe8ff', '#6fb6ff'], rays: ['rgba(150,220,255,0.55)', 'rgba(255,255,255,0.3)'] },
  6: { glow: 'rgba(255,150,230,0.6)', spark: ['#ffb3ec', '#c79bff', '#7fb8ff', '#7affd4', '#ffd36b'], rays: ['rgba(255,170,230,0.55)', 'rgba(140,210,255,0.45)'] },
  7: { glow: 'rgba(255,170,60,0.6)', spark: ['#ffe9a8', '#ffcf5a', '#ff6a3d'], rays: ['rgba(255,210,100,0.6)', 'rgba(255,240,200,0.3)'], rays2: ['rgba(220,30,60,0.5)', 'rgba(255,120,60,0.3)'] }
};
const HOLO_STOPS = ['#ffb3ec', '#c79bff', '#7fb8ff', '#7affd4', '#ffd36b'];

function Medal({ icon, tier, size = 58, glow }: { icon: string; tier: number; size?: number; glow?: boolean }) {
  const tr = Math.max(0, Math.min(TOP, tier));
  const c = TIERS[tr];
  const id = `md${tr}`;
  const fx = TIER_FX[tr];
  const shield = 'M30 2 54 14v22c0 13-11 22-24 27C17 58 6 49 6 36V14z';
  const stops: [number, string][] = tr === 6 ? HOLO_STOPS.map((col, k) => [k / (HOLO_STOPS.length - 1), col])
    : tr === 7 ? [[0, '#4a1020'], [0.5, '#1e050c'], [1, '#0a0206']]
    : tr === 5 ? [[0, '#e8fbff'], [0.35, '#9fe8ff'], [0.7, '#4a9cf0'], [1, '#1d4fb0']]
    : tr === 4 ? [[0, '#ffffff'], [0.4, '#dfe8f0'], [0.75, '#a9b9c9'], [1, '#6f8296']]
    : tr === 3 ? [[0, '#fff3c4'], [0.35, '#ffd25a'], [0.7, '#c98a1e'], [1, '#7a4a08']]
    : [[0, c.a], [1, c.b]];
  const rim: [number, string][] = tr === 7 ? [[0, '#fff3c4'], [0.5, '#ffcf5a'], [1, '#a8650c']] : tr === 6 ? [[0, '#ffffff'], [0.5, '#ffd6f6'], [1, '#b8e2ff']]
    : tr === 5 ? [[0, '#ffffff'], [0.5, '#c9f3ff'], [1, '#6fb6ff']] : tr === 4 ? [[0, '#ffffff'], [0.5, '#e6f2ff'], [1, '#9fb2c6']] : [[0, '#fffbe6'], [0.5, '#ffe08a'], [1, '#b8801c']];
  const fancy = tr >= 3;
  const fan = (cols: [string, string], cls: string, op: number) => (
    <div className={`${cls} pointer-events-none absolute left-1/2 top-1/2`} style={{ width: size * 1.8, height: size * 1.8, marginLeft: -size * 0.9, marginTop: -size * 0.94, opacity: op,
      background: `repeating-conic-gradient(${cols[0]} 0deg 6deg, transparent 6deg 18deg, ${cols[1]} 18deg 23deg, transparent 23deg 36deg)`,
      WebkitMaskImage: 'radial-gradient(closest-side, #000 25%, transparent 70%)', maskImage: 'radial-gradient(closest-side, #000 25%, transparent 70%)' }} />
  );
  const wingFill = `url(#${id}g)`;
  return (
    <div className="relative" style={{ width: size, height: size * 1.08 }}>
      {fx?.rays && fan(fx.rays, 'nf-rot30', 0.85)}
      {fx?.rays2 && fan(fx.rays2, 'nf-rot80r', 0.75)}
      {(glow || fancy) && <div className="pointer-events-none absolute -inset-[18%] rounded-full blur-lg" style={{ background: `radial-gradient(closest-side, ${fx ? fx.glow : `${c.a}55`}, transparent)` }} />}
      <svg viewBox="-8 -8 76 76" width={size} height={size * 1.08} className="relative overflow-visible">
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">{stops.map(([o, col], k) => <stop key={k} offset={o} stopColor={col} />)}</linearGradient>
          <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">{rim.map(([o, col], k) => <stop key={k} offset={o} stopColor={col} />)}</linearGradient>
          <linearGradient id={`${id}gold`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.45" stopColor="#ffcf5a" /><stop offset="1" stopColor="#a8650c" /></linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <clipPath id={`${id}clip`}><path d={shield} /></clipPath>
        </defs>
        {/* wings */}
        {tr === 3 && <path d="M8 26 0 18l3 16 7 6M52 26l8-8-3 16-7 6" fill={wingFill} opacity="0.9" />}
        {tr === 4 && <>
          <path d="M8 26 0 18l3 16 7 6M52 26l8-8-3 16-7 6" fill={wingFill} opacity="0.95" />
          {[0, 1, 2].map((k) => <g key={k} fill="#dfe8f0" stroke="#8fa3b8" strokeWidth="0.4"><ellipse cx={3 - k * 0.5} cy={28 + k * 8} rx="4" ry="2" transform={`rotate(-40 ${3 - k * 0.5} ${28 + k * 8})`} /><ellipse cx={57 + k * 0.5} cy={28 + k * 8} rx="4" ry="2" transform={`rotate(40 ${57 + k * 0.5} ${28 + k * 8})`} /></g>)}
        </>}
        {(tr === 5 || tr === 6) && <>
          <path d="M8 22-5 10l3 20 10 10M52 22l13-12-3 20-10 10" fill={wingFill} opacity="0.95" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.8" />
          {tr === 6 && <path d="M8 30-3 26l4 12 8 4M52 30l11-4-4 12-8 4" fill={wingFill} opacity="0.7" />}
        </>}
        {tr === 7 && <>
          {/* great gold wings, three feathers a side, a crimson underwing */}
          <path d="M8 30-6 24l2 14 12 6M52 30l14-6-2 14-12 6" fill="#8a1028" opacity="0.9" />
          <path d="M8 20-8 4l2 22 14 12M52 20l16-16-2 22-14 12" fill={`url(#${id}gold)`} stroke="#fff3c4" strokeWidth="0.8" />
          <path d="M8 26-7 16l3 16 12 8M52 26l15-10-3 16-12 8" fill={`url(#${id}gold)`} opacity="0.85" />
        </>}
        <path d={shield} fill={`url(#${id}g)`} stroke={fancy ? `url(#${id}rim)` : c.ring} strokeWidth={tr === 7 ? 3.2 : fancy ? 2.6 : 2} />
        <path d="M30 8 48 17.5v18c0 10-8.5 17.5-18 21.5-9.5-4-18-11.5-18-21.5v-18z" fill={tr === 7 ? 'rgba(0,0,0,0.15)' : tr === 6 ? 'rgba(40,10,70,0.35)' : tr === 5 ? 'rgba(10,40,90,0.3)' : 'rgba(0,0,0,0.28)'} stroke={tr === 7 ? '#ffcf5a' : undefined} strokeOpacity={tr === 7 ? 0.6 : undefined} strokeWidth={tr === 7 ? 0.8 : undefined} />
        {/* Diamond: facets cut into the face */}
        {tr === 5 && <g stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.7" fill="none"><path d="M30 2 30 63M6 14l24 16 24-16M6 36l24-6 24 6" /></g>}
        <path d="M30 2 54 14v10C40 20 20 20 6 24V14z" fill={`url(#${id}s)`} />
        {fancy && <g clipPath={`url(#${id}clip)`}><rect className="nf-medal-glint" x="-30" y="-10" width="14" height="90" fill="#fff" opacity={tr === 7 ? 0.35 : 0.55} transform="rotate(20 30 30)" /></g>}
        {/* what sits on top */}
        {(tr === 3 || tr === 4) && <path d="M30-3l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill={tr === 4 ? '#ffffff' : '#fff3c4'} stroke={tr === 4 ? '#8fa3b8' : '#b8801c'} strokeWidth="0.5" />}
        {tr === 5 && <path d="M30-6l5 5-5 6-5-6z" fill="#e8fbff" stroke="#6fb6ff" strokeWidth="0.7" />}
        {tr === 6 && <><path d="M22 3l4-7 4 5 4-5 4 7z" fill={`url(#${id}rim)`} stroke="#fff" strokeWidth="0.6" /><circle cx="30" cy="-1.5" r="2" fill="#ff8fd8" stroke="#fff" strokeWidth="0.6" /></>}
        {tr === 7 && <><path d="M19 4l3-10 5 6 3-8 3 8 5-6 3 10z" fill={`url(#${id}gold)`} stroke="#fff3c4" strokeWidth="0.7" /><circle cx="30" cy="-1" r="2.4" fill="#e0103a" stroke="#fff3c4" strokeWidth="0.7" /><circle cx="23" cy="0" r="1.2" fill="#e0103a" /><circle cx="37" cy="0" r="1.2" fill="#e0103a" /></>}
      </svg>
      <div className="absolute inset-x-0 flex justify-center" style={{ top: size * 0.3, color: tr === 7 ? '#ffcf5a' : tr ? '#fff' : 'rgba(255,255,255,0.35)', filter: fx ? `drop-shadow(0 0 4px ${fx.spark[0] ?? '#ffcf5a'})` : undefined }}><Icon name={icon} size={size * 0.38} /></div>
      {/* sparkles round it, embers rising from a Master */}
      {fx && fx.spark.length > 0 && [[-8, 18, 0], [size - 4, 10, 0.7], [size - 2, size * 0.8, 1.4], [-6, size * 0.75, 2.1]].map(([x, y, d], k) => (
        <span key={k} className="nf-medal-spark pointer-events-none absolute text-[10px] leading-none" style={{ left: x, top: y, color: fx.spark[k % fx.spark.length], textShadow: `0 0 6px ${fx.spark[k % fx.spark.length]}`, animationDelay: `${d}s` }}>✦</span>
      ))}
      {tr === 7 && [0, 1, 2, 3, 4].map((k) => (
        <span key={`e${k}`} className="nf-ember pointer-events-none absolute rounded-full" style={{ left: `${18 + k * 16}%`, bottom: '6%', width: 3, height: 3, background: k % 2 ? '#ffcf5a' : '#ff6a3d', boxShadow: '0 0 6px #ff8a3d', animationDelay: `${k * 0.55}s` }} />
      ))}
    </div>
  );
}
/** the tier under a medal: a plain pill up to Silver, then each tier's own */
const PILL: Record<number, { bg: string; fg: string; glow: string; mark: string }> = {
  3: { bg: 'linear-gradient(180deg, #fff3c4, #ffd25a 55%, #c98a1e)', fg: '#2a1a04', glow: 'rgba(255,200,80,0.55)', mark: '◆' },
  4: { bg: 'linear-gradient(180deg, #ffffff, #dfe8f0 55%, #9fb2c6)', fg: '#1d2733', glow: 'rgba(210,235,255,0.55)', mark: '◇' },
  5: { bg: 'linear-gradient(180deg, #e8fbff, #9fe8ff 50%, #4a9cf0)', fg: '#06244d', glow: 'rgba(120,210,255,0.6)', mark: '◆' },
  6: { bg: 'linear-gradient(90deg, #ffb3ec, #c79bff, #7fb8ff, #7affd4)', fg: '#1a0f22', glow: 'rgba(255,155,230,0.6)', mark: '✦' },
  7: { bg: 'linear-gradient(180deg, #3a0a14, #12030a)', fg: '#ffcf5a', glow: 'rgba(255,170,60,0.65)', mark: '♛' }
};
function TierPill({ tier }: { tier: number }) {
  const tr = Math.min(TOP, tier);
  if (!tier) return <div className="mt-0.5 rounded-full px-1.5 text-[9px] font-bold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.3)' }}>{t('Locked')}</div>;
  const pl = PILL[tr];
  if (!pl) return <div className="mt-0.5 rounded-full px-1.5 text-[9px] font-bold uppercase tracking-wider" style={{ color: TIERS[tr].a, background: `${TIERS[tr].a}1f` }}>{t(TIER_NAME[tr])}</div>;
  return (
    <div className="relative mt-0.5 overflow-hidden rounded-full px-2 py-[1px] text-[9px] font-extrabold uppercase tracking-[0.18em]" style={{ color: pl.fg, background: pl.bg, boxShadow: `0 0 10px ${pl.glow}${tr === 7 ? ', inset 0 0 0 1px #ffcf5a' : ''}` }}>
      {pl.mark} {t(TIER_NAME[tr])} {pl.mark}
      <span className="nf-pill-glint pointer-events-none absolute inset-y-0 w-1/3" style={{ background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.75), transparent)' }} />
    </div>
  );
}

/* ------------------------------------------------------------ one skin, big */
function SkinView({ item, avatar, photo, size, still }: { item: FlexItem; avatar: number; photo?: string; size: number; still?: boolean }) {
  const def = itemById(item.id);
  if (!def) return null;
  const slot = slotOf(def);
  const tag = `${def.id}${item.level > 1 ? `@${item.level}` : ''}${item.cons ? `#${item.cons}` : ''}`;
  const el = slot === 'frame' ? <Avatar index={avatar} photo={photo} frame={tag} size={size} ring={false} />
    : slot === 'card' ? <MiniCard def={def} size={size} cons={item.cons} />
    : slot === 'polaroid' ? <MiniPolaroid def={def} size={size} cons={item.cons} />
    : def.moth ? <MiniMoth def={def} size={size} cons={item.cons} />
    : def.doc ? <MiniDoc def={def} size={size} cons={item.cons} />
    : def.clue ? <MiniClue def={def} size={size} /> : def.board ? <MiniBoard def={def} size={size} /> : null;
  return still ? <Still>{el}</Still> : el;
}

/* ------------------------------------------------------------ the stage */
function Stage({ items, sel, setSel, size, onFlex, compact }: { items: FlexItem[]; sel: number; setSel: (n: number) => void; size: number; onFlex: () => void; compact?: boolean }) {
  const prefs = usePrefs();
  const calm = useCalm();
  const cur = items[sel];
  const def = cur ? itemById(cur.id) : undefined;
  const col = def ? RARITY[def.rarity].color : '#9db8ff';
  const step = (d: number) => { if (items.length < 2) return; sfx.select(); setSel((sel + d + items.length) % items.length); };
  // a short screen (a phone on its side) or an upright phone: icon-only side buttons, the pedestal higher so the name fits under it
  const short = !!compact || (typeof window !== 'undefined' && window.innerHeight < 520);
  const side = `flex ${short ? 'w-[44px] py-1.5' : 'w-[64px] py-2'} flex-col items-center gap-1 rounded-[12px] border border-white/10 bg-black/35 text-[10px] font-semibold text-white/85 backdrop-blur-sm transition active:scale-95`;
  return (
    <div data-stage className="relative h-full min-h-0 overflow-hidden rounded-[20px]">
      <NightScene scene={prefs.profileScene} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090712] via-transparent to-[#0b0814]/20" />
      <div className="absolute inset-y-0 left-0" style={{ right: short ? 56 : 80 }}>
      {/* the spotlight from above */}
      <div className="nf-glow pointer-events-none absolute left-1/2 top-[-10%] h-[85%] -translate-x-1/2" style={{ width: `min(70%, ${Math.round(size * 4.2)}px)`, filter: 'blur(10px)' }}>
        <div className="h-full w-full" style={{ background: `linear-gradient(180deg, ${col}55, ${col}10 70%, transparent)`, clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)' }} />
      </div>
      {/* the pedestal */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ bottom: short ? '27%' : '17%', width: size * 2.6, height: size * 0.62 }}>
        <div className="absolute inset-0 rounded-[50%]" style={{ background: `radial-gradient(closest-side, ${col}66, ${col}18 60%, transparent)` }} />
        <div className="absolute inset-[12%] rounded-[50%] border-2" style={{ borderColor: `${col}aa`, boxShadow: `0 0 24px ${col}88, inset 0 0 18px ${col}66` }} />
        <svg viewBox="0 0 200 50" className="absolute inset-0 h-full w-full">
          <ellipse className="nf-dash" cx="100" cy="25" rx="96" ry="22" fill="none" stroke={col} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="6 10" />
        </svg>
      </div>
      <AnimatePresence mode="wait">
        {cur ? (
          <motion.div key={cur.id} className="absolute inset-x-0 z-10 flex flex-col items-center" style={{ bottom: `calc(${short ? 27 : 17}% + ${size * 0.12}px)` }} initial={{ opacity: 0, y: 24, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16, scale: 0.95 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <div className="nf-hover flex items-center justify-center" style={{ width: size * 1.9, height: size * 1.9 }}>
              <SkinView item={cur} avatar={prefs.avatar} photo={prefs.photo} size={size} />
            </div>
          </motion.div>
        ) : (
          <motion.div key="none" className="absolute inset-x-0 z-10 flex flex-col items-center" style={{ bottom: `calc(${short ? 27 : 17}% + ${size * 0.12}px)` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-center justify-center" style={{ width: size * 1.9, height: size * 1.9 }}><Avatar index={prefs.avatar} photo={prefs.photo} frame={myFrame()} size={size} ring={false} /></div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* what is on the stage */}
      <div className="absolute inset-x-0 bottom-[3%] z-10 flex flex-col items-center px-16 text-center">
        {def ? (
          <>
            <div className="text-[11px] font-bold uppercase tracking-[0.25em]" style={{ color: col }}>{t(RARITY[def.rarity].name)}</div>
            <div className="line-clamp-1 text-[clamp(16px,2.2vw,24px)] font-bold text-white drop-shadow">{t(def.name)}</div>
            <div className="mt-1 flex gap-1">
              {[1, 2, 3, 4, 5, 6].map((c) => <span key={c} className="rounded-full px-1.5 text-[9px] font-bold" style={{ background: c <= cur.cons ? col : 'rgba(255,255,255,0.08)', color: c <= cur.cons ? '#16101e' : 'rgba(255,255,255,0.4)' }}>C{c}</span>)}
            </div>
          </>
        ) : <div className="text-[13px] text-white/60">{t('Pick the skins you want to show off on your profile.')}</div>}
        {items.length > 1 && <div className="mt-2 flex gap-1.5">{items.map((f, k) => <button key={f.id} type="button" aria-label={t(itemById(f.id)?.name ?? '')} onClick={() => { sfx.select(); setSel(k); }} className="h-1.5 rounded-full transition-all" style={{ width: k === sel ? 18 : 6, background: k === sel ? col : 'rgba(255,255,255,0.3)' }} />)}</div>}
      </div>
      </div>
      {items.length > 1 && (
        <>
          <button type="button" data-stage-prev onClick={() => step(-1)} aria-label={t('Back')} className="absolute left-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-sm"><Icon name="back" size={18} /></button>
          <button type="button" data-stage-next onClick={() => step(1)} aria-label={t('Next')} style={{ right: short ? 60 : 86 }} className="absolute top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 rotate-180 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-sm"><Icon name="back" size={18} /></button>
        </>
      )}
      {/* the side buttons */}
      <div className={`absolute right-2 top-1/2 z-20 flex -translate-y-1/2 flex-col ${short ? 'gap-1.5' : 'gap-2'}`}>
        <button type="button" data-showcase-flex onClick={() => { sfx.click(); onFlex(); }} className={side}><span className={short ? 'text-[16px]' : 'text-[18px]'}>✨</span>{!short && <>{t('Flex')}</>}</button>
        <button type="button" onClick={() => { sfx.click(); navigate('/closet'); }} className={side}><span className={short ? 'text-[16px]' : 'text-[18px]'}>👔</span>{!short && <>{t('Closet')}</>}</button>
        <button type="button" onClick={() => { sfx.click(); navigate('/gacha'); }} className={side}><span className={short ? 'text-[16px]' : 'text-[18px]'}>🌠</span>{!short && <>WISH</>}</button>
        <button type="button" onClick={() => { sfx.click(); shareCard(); }} className={side}><span className={short ? 'text-[16px]' : 'text-[18px]'}>↗</span>{!short && <>{t('Share')}</>}</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ the tabs */
type Tab = 'profile' | 'collection' | 'record' | 'achievements';
const TABS: [Tab, string, string][] = [['profile', 'Profile', 'citizen'], ['collection', 'Collection', 'crown'], ['record', 'Record', 'chart'], ['achievements', 'Achievements', 'sheriff']];

function ProfileTab({ accent, display, onPick, onEdit }: { accent: string; display: string; onPick: (id: string) => void; onEdit: () => void }) {
  const prefs = usePrefs();
  const so = useSocial();
  const st = stats();
  const n = numbers();
  const flex = myFlex();
  const worn = myFrame();
  const wornDef = worn ? itemById(worn.split(/[@#]/)[0]) : undefined;
  const tint = wornDef ? RARITY[wornDef.rarity].color : accent;
  const id = prefs.friendId ?? '';
  const copy = () => { sfx.click(); navigator.clipboard?.writeText(id).then(() => toast(t('Copied'), 'success'), () => {}); };
  const medals: { icon: string; tier: number; value: string; label: string }[] = [
    { icon: 'moon', tier: tierOf(n.dcBest, [100, 300, 600, 1000, 2000, 3500, 6000]), value: `${fmt(n.dcBest)} m`, label: t('Deepest dive') },
    { icon: 'crown', tier: tierOf(st.wins, [5, 20, 50, 100, 200, 400, 800]), value: fmt(st.wins), label: t('Wins') },
    { icon: 'sheriff', tier: tierOf(n.owned, collectionSteps(n.of)), value: `${n.owned}/${n.of}`, label: t('Collection') },
    { icon: 'mafia', tier: tierOf(st.mafiaGames, [5, 20, 50, 100, 200, 400, 800]), value: fmt(st.mafiaGames), label: t('Mafia games') },
    { icon: 'witness', tier: tierOf(st.ucGames, [5, 20, 50, 100, 200, 400, 800]), value: fmt(st.ucGames), label: t('Undercover games') },
    { icon: 'detective', tier: tierOf(n.caseStars, [3, 10, 25, 50, 100, 200, 400]), value: `${n.caseStars} ★`, label: t('Case stars') }
  ];
  const opened = (prefs.recentGames ?? (prefs.lastGame ? [prefs.lastGame] : [])).filter(id => Object.hasOwn(GAME_LINKS, id));
  const recent = (prefs.recent ?? []).slice(0, 6);
  const big = typeof window !== 'undefined' && window.innerWidth >= 1100 && window.innerHeight >= 760;
  const av = big ? 80 : 64;
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState(prefs.profileBio ?? '');
  return (
    <div className="flex flex-1 flex-col gap-3">
      {/* the pass: the frame gets its own room, the name sits clear of it */}
      <ThemedCard data="pass" frame={worn} className="rounded-[20px]" plain={{ border: `1px solid ${tint}55`, background: `radial-gradient(70% 140% at 0% 50%, ${tint}38, transparent 60%), radial-gradient(60% 90% at 100% 100%, ${accent}26, transparent 70%), linear-gradient(135deg, rgba(30,24,48,0.94), rgba(10,8,18,0.94))` }}>
        <div className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{ background: 'repeating-linear-gradient(135deg, #fff 0 1px, transparent 1px 9px)' }} />
        <div className="relative flex items-center gap-4 pr-4">
          <button type="button" onClick={() => { sfx.click(); onEdit(); }} className="flex shrink-0 items-center justify-center" style={{ width: av * 1.9, height: av * 1.9 }} aria-label={t('Change photo')}>
            <Avatar index={prefs.avatar} photo={prefs.photo} frame={worn} size={av} />
          </button>
          <div className="min-w-0 flex-1 py-3">
            <div className="flex items-center gap-2">
              <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-black tabular-nums" style={{ background: accent, color: '#120d1c' }}>Lv {playerLevel(prefs)}</span>
              <span className="truncate text-[clamp(20px,2.4vw,30px)] font-bold leading-tight text-white" style={{ fontFamily: display }}>{prefs.name}</span>
            </div>
            <button type="button" onClick={copy} className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 text-[11px] text-white/75" title={t('Copied')}>
              <span className="text-white/50">{t('Friend code')}</span><span className="font-mono font-semibold tracking-wider text-white">{id || '—'}</span><span aria-hidden>⧉</span>
            </button>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold uppercase tracking-wider">
              <span className="rounded-full px-2 py-0.5" style={{ background: `${accent}26`, color: accent }}>✦ {collectorTitle()}</span>
              {wornDef && <span className="rounded-full px-2 py-0.5" style={{ background: `${tint}26`, color: tint }}>{t(wornDef.name)}</span>}
            </div>
            <XpBar p={prefs} accent={accent} />
            {!prefs.cloudUid && <button type="button" data-showcase-signin onClick={() => { sfx.click(); onEdit(); }} className="mt-2 text-left text-[11px] text-white/55 underline decoration-white/25 underline-offset-2">{t('Guest · sign in to keep your progress')}</button>}
          </div>
        </div>
        <div className="relative border-t border-white/10 px-4 py-3">
        {editing ? <form onSubmit={e => { e.preventDefault(); setPrefs({ profileBio: bio.trim() }); setEditing(false); }}>
          <input autoFocus data-bio-input className="w-full rounded-[10px] border border-white/20 bg-black/40 p-2 text-base" maxLength={84} value={bio} aria-label={t('About me')} onChange={e => setBio(e.target.value)} />
          <div className="mt-2 flex items-center gap-4 text-[12px]"><span className="mr-auto text-white/60">{bio.length}/84</span>
            <button type="button" onClick={() => setEditing(false)}>{t('Cancel')}</button>
            <button type="submit" className="rounded-full bg-[#ffdfa0] px-4 py-2 font-bold text-black">{t('Save')}</button>
          </div>
        </form> : <button type="button" data-edit-bio onClick={() => { setBio(prefs.profileBio ?? ''); setEditing(true); }}
          className="flex min-h-9 w-full items-center justify-between gap-3 text-left text-[13px] text-white/85">
          <span className="break-words [overflow-wrap:anywhere]">{prefs.profileBio || t('Add a short bio')}</span><span aria-hidden>✎</span>
        </button>}
        <div role="group" aria-label={t('Showcase background')} className="mt-2 flex gap-1.5">
          {(['skyline','aurora','eclipse'] as const).map((scene, i) => (
            <button type="button" key={scene} data-scene={scene} onClick={() => setPrefs({ profileScene: scene })}
              aria-pressed={(prefs.profileScene ?? 'skyline') === scene}
              className="relative h-12 min-w-0 flex-1 overflow-hidden rounded-[10px] border border-white/20 aria-pressed:border-[#ffde96] aria-pressed:ring-1 aria-pressed:ring-[#ffde96]">
              <NightScene scene={scene} />
              <span className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black to-transparent pb-1 text-[11px] font-semibold">{t(['Skyline','Aurora','Eclipse'][i])}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-white/60">{t('Bio and backdrop are local to this device.')}</p>
      </div>
      <div className="relative grid grid-cols-4 border-t border-white/10 text-center">
        {[[fmt(so.likers.length), t('Likes')], [fmt(so.followers.length), t('Followers')], [fmt(n.games), t('Games')], [st.games ? Math.round(st.wins / st.games * 100) + '%' : '—', t('Win rate')]].map(([value,label], k) =>
          <div key={label} className={`px-0.5 py-3 ${k ? 'border-l border-white/10' : ''}`}>
            <div className="text-[17px] font-bold tabular-nums text-white">{value}</div><div className="text-[11px] text-white/70">{label}</div>
          </div>)}
      </div>
      </ThemedCard>
      {/* the flex, big enough to see, and the people met lately; this card takes the rest of the height */}
      <div className="flex flex-col rounded-[20px] border border-white/10 bg-black/30 p-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-white/55">✨ {t('Flex')}</div>
        {flex.length === 0 ? <p className="mt-2 text-[12px] text-white/45">{t('Pick the skins you want to show off on your profile.')}</p> : (
          <div className="mt-2 grid grid-cols-3 gap-2">
            {flex.map((f) => {
              const d = itemById(f.id);
              return (
                <button key={f.id} type="button" data-flex-chip={f.id} aria-label={d ? t(d.name) : f.id} onClick={() => { sfx.select(); onPick(f.id); }} className="flex flex-col items-center gap-1 rounded-[12px] bg-white/[0.04] p-1.5" style={{ boxShadow: `inset 0 0 0 1px ${RCOL[d?.rarity ?? 'common']}55` }}>
                  <span className="flex h-[74px] w-full items-center justify-center"><SkinView item={f} avatar={prefs.avatar} photo={prefs.photo} size={40} still /></span>
                  {f.cons > 0 && <span className="rounded-full px-1 text-[9px] font-bold" style={{ background: `${RCOL[d?.rarity ?? 'common']}33`, color: RCOL[d?.rarity ?? 'common'] }}>C{f.cons}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {opened.length > 0 && <div className="rounded-[20px] border border-white/10 bg-black/30 p-3">
        <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[.15em] text-white/65">{t('Recently opened')}</h3>
        <div className="flex flex-wrap gap-2">
          {opened.map(id => <button key={id} type="button" className="rounded-full bg-white/10 px-3 py-2.5 text-[12px]" onClick={() => { rememberGame(id); navigate(GAME_LINKS[id][1]); }}>{GAME_LINKS[id][0]} ↗</button>)}
        </div>
      </div>}
      {/* the medals */}
      <div data-medals className={`relative isolate grid grid-cols-3 gap-x-2 overflow-hidden rounded-[20px] border border-white/10 bg-black/30 p-3 ${big ? 'gap-y-6 py-6' : 'gap-y-4 py-4'}`}>
        {medals.map((m, k) => (
          <motion.div key={m.label} data-medal className="flex flex-col items-center text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * k }}>
            <Medal icon={m.icon} tier={m.tier} glow={m.tier >= 3} size={big ? 60 : 48} />
            <div className="mt-1 text-[15px] font-bold tabular-nums text-white">{m.value}</div>
            <div className="line-clamp-1 text-[11px] text-white/60">{m.label}</div>
            <TierPill tier={m.tier} />
          </motion.div>
        ))}
      </div>
      <div className="rounded-[20px] border border-white/10 bg-black/30 p-3">
        <div>
          <div className="border-t border-white/10 pt-3 text-[11px] font-bold uppercase tracking-[0.15em] text-white/55">{t('Played with')}</div>
          {recent.length === 0 ? <p className="mt-1.5 text-[12px] text-white/45">{t('Play a game in a room: the people you meet show up here.')}</p> : (
            <div className="mt-2 flex gap-2">
              {recent.map((r) => (
                <button key={r.fid} type="button" title={r.name} onClick={() => { sfx.click(); openProfile({ fid: r.fid, name: r.name, avatar: r.avatar, photo: r.photo, frame: r.frame }); }} className="flex w-12 flex-col items-center gap-1"><Avatar index={r.avatar} photo={r.photo} size={34} /><span className="w-full truncate text-center text-[10px] text-white/65">{r.name}</span></button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const SLOTS: [Slot, string][] = [['frame', 'Profile frame'], ['card', 'Mafia card'], ['polaroid', 'Undercover photo'], ['dossier', 'Cold Case folder'], ['sketchbook', 'Sketch Artist paper'], ['casefile', 'Case of the Day notebook'], ['moth', 'Luna'], ['clue', 'Profiler clue card'], ['board', 'Night Cipher board']];
function CollectionTab({ onFlex, onPick, accent }: { onFlex: () => void; onPick: (id: string) => void; accent: string }) {
  const prefs = usePrefs();
  const owned = wallet().owned;
  const flex = myFlex();
  return (
    <div className="space-y-3">
      <div className="rounded-[18px] border border-white/10 bg-black/30 p-3">
        <div className="flex items-center justify-between"><div className="text-[13px] font-bold text-white">✨ {t('Flex')} · {flex.length}/6</div><button type="button" onClick={onFlex} className="text-[13px] font-semibold" style={{ color: accent }}>{t('Choose')}</button></div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {flex.map((f) => {
            const d = itemById(f.id)!;
            return (
              <button key={f.id} type="button" onClick={() => { sfx.select(); onPick(f.id); }} className="flex flex-col items-center gap-1 rounded-[12px] bg-white/5 p-2">
                <div className="flex h-[64px] items-center justify-center"><SkinView item={f} avatar={prefs.avatar} photo={prefs.photo} size={34} still /></div>
                <div className="line-clamp-1 text-[11px] text-white/85">{t(d.name)}</div>
                <div className="text-[9px] font-bold uppercase" style={{ color: RCOL[d.rarity] }}>{t(RARITY[d.rarity].name)}{f.cons ? ` · C${f.cons}` : ''}</div>
              </button>
            );
          })}
        </div>
      </div>
      <div className="rounded-[18px] border border-white/10 bg-black/30 p-3">
        {SLOTS.map(([slot, name]) => {
          const all = FRAMES.filter((f) => !f.tone && slotOf(f) === slot && (owned.includes(f.id) || isReleased(f)));
          const have = all.filter((f) => owned.includes(f.id)).length;
          return (
            <div key={slot} className="py-1.5">
              <div className="flex justify-between text-[12px]"><span className="text-white/85">{t(name)}</span><span className="tabular-nums text-white/60">{have}/{all.length}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${all.length ? (have / all.length) * 100 : 0}%`, background: accent }} /></div>
            </div>
          );
        })}
        <button type="button" onClick={() => { sfx.click(); navigate('/closet'); }} className="mt-2 w-full rounded-[10px] bg-white/10 py-2 text-[13px] font-semibold text-white">{t('Closet')} →</button>
      </div>
    </div>
  );
}

function RecordTab() {
  const n = numbers();
  const tiles: [string, string, string][] = [
    [t('Games played'), fmt(n.games), '#fff'], [t('Wins'), `${fmt(n.wins)} · ${n.rate}%`, '#30d158'],
    [t('Deep Cover best'), `${fmt(n.dcBest)} m`, '#9db8ff'], [t('Daily streak'), `${n.streak} 🔥`, '#ff9f0a'],
    [t('Eclipse answers'), String(n.eclipses), '#ffe7a8'], [t('Deep Cover days'), String(n.dcDays), '#9db8ff'],
    [t('Mafia games'), String(n.mafia), '#ff453a'], [t('Undercover games'), String(n.uc), '#ff9f0a'],
    [t('Case stars'), `${n.caseStars} ★`, '#30d158'], [t('Daily cases solved'), String(n.caseDays), '#30d158']
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        {tiles.map(([l, v, c]) => <div key={l} className="rounded-[14px] border border-white/10 bg-black/30 px-3 py-2"><div className="text-[11px] text-white/55">{l}</div><div className="text-[20px] font-bold tabular-nums" style={{ color: c }}>{v}</div></div>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => { sfx.click(); navigate('/stats'); }} className="rounded-[12px] bg-white/10 py-2.5 text-[13px] font-semibold text-white">{t('Mafia match history')} →</button>
        <button type="button" onClick={() => { sfx.click(); navigate('/deepcover-board'); }} className="rounded-[12px] bg-white/10 py-2.5 text-[13px] font-semibold text-white">{t('Deep Cover leaderboard')} →</button>
      </div>
    </div>
  );
}

function AchievementsTab() {
  usePrefs();
  const done = ACHIEVEMENTS.filter((a) => achState(a).claimed).length;
  return (
    <div className="relative isolate overflow-hidden rounded-[18px] border border-white/10 bg-black/30 p-3">
      <div className="flex items-center justify-between"><div className="text-[13px] font-bold text-white">{t('Achievements')} · {done}/{ACHIEVEMENTS.length}</div><button type="button" onClick={() => { sfx.click(); navigate('/rewards'); }} className="text-[13px] font-semibold text-[#ffd98a]">{t('Rewards')} →</button></div>
      <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3 lg:grid-cols-4">
        {ACHIEVEMENTS.map((a, k) => {
          const s = achState(a);
          const tier = s.claimed ? (a.goal >= 500 ? 6 : a.goal >= 100 ? 5 : a.goal >= 50 ? 4 : a.goal >= 25 ? 3 : a.goal >= 5 ? 2 : 1) : 0;
          return (
            <button key={a.id} type="button" data-ach={a.id} onClick={() => toast(`${t(a.name)}: ${t(a.text)} (${s.v}/${a.goal})`, 'info')} className="flex flex-col items-center text-center" style={{ opacity: s.claimed || s.done ? 1 : 0.55 }}>
              <Medal icon={a.icon} tier={tier} size={42} glow={s.done && !s.claimed} />
              <div className="mt-1 line-clamp-1 text-[11px] font-semibold text-white">{t(a.name)}</div>
              {!s.claimed && <div className="mt-0.5 h-1 w-12 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#ffd98a]" style={{ width: `${(s.v / a.goal) * 100}%` }} /></div>}
              <span className="sr-only">{k}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ the page */
export function ProfileShowcase({ onEdit }: { onEdit: () => void }) {
  usePrefs();
  const classic = useLook() === 'classic';
  const { w, h } = useSize();
  const land = w > h;
  /** a phone held upright */
  const phone = !land && w < 600;
  const [tab, setTab] = useState<Tab>('profile');
  const [sel, setSel] = useState(0);
  const [picking, setPicking] = useState(false);
  const items = myFlex();
  useEffect(() => { if (sel >= items.length) setSel(0); }, [items.length, sel]);
  const accent = classic ? '#ffdb92' : '#8f9bff';
  const display = IOS.display;
  const stageSize = Math.round(phone ? Math.max(64, Math.min(h * 0.12, w * 0.24, 120))
    : Math.max(64, Math.min(land ? h * (h < 520 ? 0.2 : 0.24) : h * 0.13, land ? w * 0.11 : w * 0.17, w >= 1400 && h >= 800 ? 220 : 170)));
  const pick = (id: string) => { const k = items.findIndex((f) => f.id === id); if (k >= 0) setSel(k); };
  const bg = classic
    ? 'radial-gradient(120% 90% at 35% 0%, #322147, #0b0813 80%)'
    : 'radial-gradient(60% 70% at 78% 40%, rgba(143,155,255,0.2), transparent 70%), radial-gradient(70% 60% at 20% 0%, rgba(191,90,242,0.18), transparent 70%), linear-gradient(180deg, #0b0a1c, #03030a)';
  const tabBtn = (on: boolean) => `relative flex items-center gap-2 rounded-[12px] ${phone ? 'px-2.5 py-2 text-[13px]' : 'px-3 py-2.5 text-[14px]'} text-left font-semibold transition ${on ? 'text-white' : 'text-white/55 hover:text-white/80'}`;
  const panel = (
    <AnimatePresence mode="wait">
      <motion.div key={tab} className="flex flex-1 flex-col" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
        {tab === 'profile' && <ProfileTab accent={accent} display={display} onPick={pick} onEdit={onEdit} />}
        {tab === 'collection' && <CollectionTab accent={accent} onFlex={() => setPicking(true)} onPick={pick} />}
        {tab === 'record' && <RecordTab />}
        {tab === 'achievements' && <AchievementsTab />}
      </motion.div>
    </AnimatePresence>
  );
  return (
    <div data-profile-showcase className={`fixed inset-0 z-[5] flex overflow-hidden text-white ${land ? 'flex-row' : 'flex-col'}`} style={{ background: bg, fontFamily: IOS.font, paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>
      {/* stars */}
      <div className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: 'radial-gradient(1px 1px at 12% 18%, #fff, transparent), radial-gradient(1px 1px at 32% 72%, #fff, transparent), radial-gradient(1.5px 1.5px at 58% 12%, #fff, transparent), radial-gradient(1px 1px at 72% 58%, #fff, transparent), radial-gradient(1.5px 1.5px at 88% 22%, #fff, transparent), radial-gradient(1px 1px at 46% 40%, #fff, transparent), radial-gradient(1px 1px at 92% 82%, #fff, transparent)' }} />
      <ThemeAura frame={myFrame()} />
      {/* the menu */}
      <nav className={`relative z-10 flex shrink-0 ${land ? 'w-[148px] flex-col border-r lg:w-[190px]' : 'items-center gap-1 overflow-x-auto border-b px-3'} border-white/10 bg-black/30 py-3 backdrop-blur-sm`} style={land ? { paddingTop: 'max(12px, env(safe-area-inset-top))' } : { paddingTop: 'max(8px, env(safe-area-inset-top))' }}>
        <button type="button" data-edge="left" onClick={() => { sfx.click(); history.length > 1 ? history.back() : navigate('/'); }} aria-label={t('Back')} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 ${land ? 'mx-3 mb-3' : 'mr-2'}`}><Icon name="back" size={18} /></button>
        {TABS.map(([k, label, icon]) => (
          <button key={k} type="button" data-tab={k} onClick={() => { sfx.select(); setTab(k); }} className={`${tabBtn(tab === k)} ${land ? 'mx-2' : 'shrink-0'}`}>
            {tab === k && <motion.span layoutId="sc-tab" className="absolute inset-0 rounded-[12px]" style={{ background: `linear-gradient(90deg, ${accent}44, ${accent}11)`, boxShadow: `inset 3px 0 0 ${accent}` }} />}
            <span className="relative"><Icon name={icon} size={16} /></span><span className="relative">{t(label)}</span>
          </button>
        ))}
        <div className={land ? 'flex-1' : 'hidden'} />
        <button type="button" data-edit-profile onClick={() => { sfx.click(); onEdit(); }} aria-label={t('Edit & settings')} className={`${tabBtn(false)} ${land ? 'mx-2' : 'shrink-0'}`}><Icon name="gear" size={16} />{!phone && t('Edit & settings')}</button>
      </nav>
      {/* the pass and the stage */}
      <div className={`relative z-10 flex min-h-0 min-w-0 flex-1 ${land ? 'flex-row' : 'flex-col-reverse'}`}>
        <div className={`flex min-h-0 flex-col overflow-y-auto p-3 lg:p-5 ${land ? 'w-[52%] max-w-[560px] shrink-0 2xl:max-w-[640px]' : 'flex-1'}`} style={{ paddingTop: land ? 'max(12px, env(safe-area-inset-top))' : undefined, paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
          <div className={`mb-2 text-[11px] font-bold uppercase tracking-[0.3em] text-white/45 ${land ? '' : 'hidden'}`}>Nightfalls · {t('Profile')}</div>
          {panel}
        </div>
        <div className={`min-w-0 p-2 ${land ? 'flex-1' : phone ? 'h-[36%] shrink-0' : 'h-[40%] shrink-0'}`}><Stage items={items} sel={Math.min(sel, Math.max(0, items.length - 1))} setSel={setSel} size={stageSize} onFlex={() => setPicking(true)} compact={phone} /></div>
      </div>
      <AnimatePresence>{picking && <FlexPicker onClose={() => setPicking(false)} />}</AnimatePresence>
    </div>
  );
}
