import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { MiniCard, MiniPolaroid } from '../components/Skins';
import { MiniDoc } from '../components/DocSkins';
import { MiniMoth } from '../components/Luna';
import { Still } from '../components/Still';
import { FlexPicker, openProfile } from '../components/PlayerProfile';
import { IOS } from '../components/ios';
import { FRAMES, itemById, myFrame, RARITY, slotOf, wallet, type Slot } from '../lib/cosmetics';
import { myFlex, useSocial, type FlexItem } from '../lib/social';
import { ACHIEVEMENTS, achState, stats } from '../lib/progress';
import { usePrefs, type Prefs } from '../lib/prefs';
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

/** The player's level: grows with games, wins, achievements and the collection. */
export const XP_EACH = { game: 10, win: 6, ach: 25, skin: 3 };
/** XP needed to reach a level: 12·(L−1)². */
export const xpFor = (lv: number) => 12 * (lv - 1) * (lv - 1);
export function playerXp(p: Prefs) {
  const s = stats();
  const ach = ACHIEVEMENTS.filter((a) => (p.achClaimed ?? []).includes(a.id)).length;
  const skins = wallet().owned.length;
  const parts = { game: s.games * XP_EACH.game, win: s.wins * XP_EACH.win, ach: ach * XP_EACH.ach, skin: skins * XP_EACH.skin };
  const xp = parts.game + parts.win + parts.ach + parts.skin;
  const level = Math.min(99, Math.floor(Math.sqrt(xp / 12)) + 1);
  return { xp, level, from: xpFor(level), to: level >= 99 ? xpFor(99) : xpFor(level + 1), parts };
}
export function playerLevel(p: Prefs) { return playerXp(p).level; }

/** The XP bar under the name; a tap tells where XP comes from. */
function XpBar({ p, accent }: { p: Prefs; accent: string }) {
  const [open, setOpen] = useState(false);
  const x = playerXp(p);
  const max = x.level >= 99;
  const k = max ? 1 : (x.xp - x.from) / (x.to - x.from);
  const rows: [string, string, number][] = [
    [t('Finished game'), `+${XP_EACH.game}`, x.parts.game],
    [t('Win'), `+${XP_EACH.win}`, x.parts.win],
    [t('Achievement claimed'), `+${XP_EACH.ach}`, x.parts.ach],
    [t('Skin owned'), `+${XP_EACH.skin}`, x.parts.skin]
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
        </div>
      )}
    </div>
  );
}
const fmtN = (n: number) => n.toLocaleString('id-ID');
/** A title from the collection: what the rarest skins say about you. */
function collectorTitle() {
  const owned = wallet().owned;
  const count = (r: string) => owned.filter((id) => itemById(id)?.rarity === r).length;
  const m = count('mythical'), l = count('legendary');
  const name = m >= 6 ? 'Mythic curator' : m >= 3 ? 'Expert collector' : m >= 1 ? 'Collector' : l >= 1 ? 'Rising collector' : 'Newcomer';
  const share = owned.length / FRAMES.length;
  return `${t(name)} ${share >= 0.66 ? 'III' : share >= 0.33 ? 'II' : 'I'}`;
}

/* ------------------------------------------------------------ medals */
const TIERS = [
  { a: '#4a4a52', b: '#24242a', ring: '#5c5c66' },
  { a: '#e0a06a', b: '#7a4120', ring: '#f3c597' },
  { a: '#eef3fb', b: '#7d8aa0', ring: '#ffffff' },
  { a: '#ffe08a', b: '#a8650c', ring: '#fff3c4' },
  { a: '#ffb3ec', b: '#6a3cc9', ring: '#ffe6fb' }
];
/** 0 locked, then Bronze, Silver, Gold and Mythic as the four steps are passed. */
const tierOf = (v: number, steps: number[]) => Math.min(4, Math.max(v > 0 ? 1 : 0, steps.filter((s) => v >= s).length));
const TIER_NAME = ['', 'Bronze', 'Silver', 'Gold', 'Mythic'];

/* Gold and Mythic medals are dressed up: a slow fan of light behind them, a glint that sweeps across, laurel wings
 * (gold) or crystal wings and a crown gem (Mythic), a holographic face for Mythic, and sparkles round it.
 * Only transforms and opacity move; the battery saver's Max holds them still. */
const HOLO_STOPS = ['#ffb3ec', '#c79bff', '#7fb8ff', '#7affd4', '#ffd36b'];
function Medal({ icon, tier, size = 58, glow }: { icon: string; tier: number; size?: number; glow?: boolean }) {
  const c = TIERS[Math.max(0, Math.min(4, tier))];
  const id = `md${tier}`;
  const myth = tier >= 4, gold = tier === 3;
  const fancy = myth || gold;
  const shield = 'M30 2 54 14v22c0 13-11 22-24 27C17 58 6 49 6 36V14z';
  return (
    <div className="relative" style={{ width: size, height: size * 1.08 }}>
      {/* a fan of light turning slowly behind a Gold or Mythic medal */}
      {fancy && (
        <div className="nf-rot30 pointer-events-none absolute left-1/2 top-1/2" style={{ width: size * 2, height: size * 2, marginLeft: -size, marginTop: -size * 1.04, opacity: myth ? 0.85 : 0.7,
          background: myth ? 'repeating-conic-gradient(rgba(255,170,230,0.55) 0deg 6deg, transparent 6deg 18deg, rgba(140,210,255,0.45) 18deg 24deg, transparent 24deg 36deg)' : 'repeating-conic-gradient(rgba(255,214,120,0.6) 0deg 6deg, transparent 6deg 20deg)',
          WebkitMaskImage: 'radial-gradient(closest-side, #000 25%, transparent 70%)', maskImage: 'radial-gradient(closest-side, #000 25%, transparent 70%)' }} />
      )}
      {glow && <div className="absolute inset-0 rounded-full blur-xl" style={{ background: myth ? 'radial-gradient(circle, rgba(255,150,230,0.6), rgba(120,170,255,0.3) 60%, transparent)' : `${c.a}55` }} />}
      <svg viewBox="-6 -4 72 72" width={size} height={size * 1.08} className="relative overflow-visible">
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            {myth ? HOLO_STOPS.map((col, k) => <stop key={k} offset={k / (HOLO_STOPS.length - 1)} stopColor={col} />)
              : gold ? <><stop offset="0" stopColor="#fff3c4" /><stop offset="0.35" stopColor="#ffd25a" /><stop offset="0.7" stopColor="#c98a1e" /><stop offset="1" stopColor="#7a4a08" /></>
              : <><stop offset="0" stopColor={c.a} /><stop offset="1" stopColor={c.b} /></>}
          </linearGradient>
          <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
            {myth ? <><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#ffd6f6" /><stop offset="1" stopColor="#b8e2ff" /></>
              : <><stop offset="0" stopColor="#fffbe6" /><stop offset="0.5" stopColor="#ffe08a" /><stop offset="1" stopColor="#b8801c" /></>}
          </linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <clipPath id={`${id}clip`}><path d={shield} /></clipPath>
        </defs>
        {/* laurel wings (gold), crystal wings (Mythic) */}
        {gold && <path d="M8 26 0 18l3 16 7 6M52 26l8-8-3 16-7 6" fill={`url(#${id}g)`} opacity="0.9" />}
        {gold && [0, 1, 2].map((k) => <g key={k}><ellipse cx={4 - k * 0.5} cy={28 + k * 8} rx="4" ry="2" transform={`rotate(-40 ${4 - k * 0.5} ${28 + k * 8})`} fill="#e8b33a" /><ellipse cx={56 + k * 0.5} cy={28 + k * 8} rx="4" ry="2" transform={`rotate(40 ${56 + k * 0.5} ${28 + k * 8})`} fill="#e8b33a" /></g>)}
        {myth && <path d="M8 22-5 10l3 20 10 10M52 22l13-12-3 20-10 10" fill={`url(#${id}g)`} opacity="0.95" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.8" />}
        {myth && <path d="M8 30-3 26l4 12 8 4M52 30l11-4-4 12-8 4" fill={`url(#${id}g)`} opacity="0.7" />}
        <path d={shield} fill={`url(#${id}g)`} stroke={fancy ? `url(#${id}rim)` : c.ring} strokeWidth={fancy ? 2.6 : 2} />
        <path d="M30 8 48 17.5v18c0 10-8.5 17.5-18 21.5-9.5-4-18-11.5-18-21.5v-18z" fill={myth ? 'rgba(40,10,70,0.35)' : 'rgba(0,0,0,0.28)'} />
        <path d="M30 2 54 14v10C40 20 20 20 6 24V14z" fill={`url(#${id}s)`} />
        {/* a glint sweeping across the face */}
        {fancy && (
          <g clipPath={`url(#${id}clip)`}>
            <rect className="nf-medal-glint" x="-30" y="-10" width="14" height="90" fill="#fff" opacity="0.55" transform="rotate(20 30 30)" />
          </g>
        )}
        {/* a crown gem on top of a Mythic, a star on a Gold */}
        {myth && <><path d="M22 3l4-7 4 5 4-5 4 7z" fill="url(#md4rim)" stroke="#fff" strokeWidth="0.6" /><circle cx="30" cy="-1.5" r="2" fill="#ff8fd8" stroke="#fff" strokeWidth="0.6" /></>}
        {gold && <path d="M30-3l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#fff3c4" stroke="#b8801c" strokeWidth="0.5" />}
      </svg>
      <div className="absolute inset-x-0 flex justify-center" style={{ top: size * 0.3, color: tier ? '#fff' : 'rgba(255,255,255,0.35)', filter: fancy ? `drop-shadow(0 0 4px ${myth ? '#ff9be6' : '#ffcf5a'})` : undefined }}><Icon name={icon} size={size * 0.38} /></div>
      {/* sparkles round it */}
      {fancy && [[-8, 18, 0], [size - 4, 10, 0.7], [size - 2, size * 0.8, 1.4], [-6, size * 0.75, 2.1]].map(([x, y, d], k) => (
        <span key={k} className="nf-medal-spark pointer-events-none absolute text-[10px] leading-none" style={{ left: x, top: y, color: myth ? HOLO_STOPS[k % HOLO_STOPS.length] : '#ffe9a8', textShadow: `0 0 6px ${myth ? '#ff9be6' : '#ffcf5a'}`, animationDelay: `${d}s` }}>✦</span>
      ))}
    </div>
  );
}
/** the tier under a medal: a plain pill, or gold leaf / a holographic one for Gold and Mythic */
function TierPill({ tier }: { tier: number }) {
  const tr = Math.min(4, tier);
  if (!tier) return <div className="mt-0.5 rounded-full px-1.5 text-[9px] font-bold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.3)' }}>{t('Locked')}</div>;
  if (tr < 3) return <div className="mt-0.5 rounded-full px-1.5 text-[9px] font-bold uppercase tracking-wider" style={{ color: TIERS[tr].a, background: `${TIERS[tr].a}1f` }}>{t(TIER_NAME[tr])}</div>;
  const myth = tr === 4;
  return (
    <div className="relative mt-0.5 overflow-hidden rounded-full px-2 py-[1px] text-[9px] font-extrabold uppercase tracking-[0.18em]" style={{ color: '#1a0f22', background: myth ? 'linear-gradient(90deg, #ffb3ec, #c79bff, #7fb8ff, #7affd4)' : 'linear-gradient(180deg, #fff3c4, #ffd25a 55%, #c98a1e)', boxShadow: myth ? '0 0 10px rgba(255,155,230,0.6)' : '0 0 10px rgba(255,200,80,0.55)' }}>
      {myth ? '✦ ' : '◆ '}{t(TIER_NAME[tr])}{myth ? ' ✦' : ' ◆'}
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
    : def.doc ? <MiniDoc def={def} size={size} cons={item.cons} /> : null;
  return still ? <Still>{el}</Still> : el;
}

/* ------------------------------------------------------------ the stage, dressed for the rarest
 * A Legendary gets a gold stage: a slow fan of gold rays, gold dust rising, a gilded rim on the pedestal.
 * A Mythical gets the most: two sets of holographic rays turning against each other, an aurora, stars in orbit
 * round the skin, prism shards drifting up and a holographic pedestal. Only transforms and opacity move
 * (the compositor's work); the battery saver's Max holds them all still. */
const HOLO = 'conic-gradient(from 0deg, #ff8fb1, #ffd36b, #7affd4, #7fb8ff, #c79bff, #ff8fb1)';
function StageFx({ tier, size, bottom }: { tier: number; size: number; bottom: string }) {
  if (tier < 3) return null;
  const myth = tier === 4;
  const R = size * 2.3;
  const centre = { left: '50%', bottom: `calc(${bottom} + ${size * 0.12 + size * 0.95}px)`, width: R * 2, height: R * 2, marginLeft: -R, marginBottom: -R };
  const rays = (colA: string, colB: string, cls: string, op: number, step: number) => (
    <div className={`${cls} pointer-events-none absolute`} style={{ ...centre, opacity: op, background: `repeating-conic-gradient(${colA} 0deg ${step * 0.25}deg, transparent ${step * 0.25}deg ${step * 0.5}deg, ${colB} ${step * 0.5}deg ${step * 0.7}deg, transparent ${step * 0.7}deg ${step}deg)`, WebkitMaskImage: 'radial-gradient(closest-side, #000 18%, transparent 72%)', maskImage: 'radial-gradient(closest-side, #000 18%, transparent 72%)' }} />
  );
  const motes = Array.from({ length: myth ? 18 : 14 }, (_, k) => ({ x: 50 + Math.sin(k * 2.4) * (18 + (k % 5) * 6), d: 4 + (k % 5) * 0.9, dl: -(k * 0.73) % 5, s: 2 + (k % 3) }));
  return (
    <>
      {/* a soft halo in the rarity's colours behind everything */}
      <div className="pointer-events-none absolute" style={{ ...centre, background: myth ? 'radial-gradient(closest-side, rgba(255,143,177,0.38), rgba(127,184,255,0.18) 45%, transparent 75%)' : 'radial-gradient(closest-side, rgba(255,201,74,0.4), rgba(255,160,40,0.12) 45%, transparent 75%)' }} />
      {myth && <div className="nf-rot90 pointer-events-none absolute" style={{ ...centre, opacity: 0.32, background: HOLO, WebkitMaskImage: 'radial-gradient(closest-side, #000 30%, transparent 70%)', maskImage: 'radial-gradient(closest-side, #000 30%, transparent 70%)' }} />}
      {rays(myth ? 'rgba(255,170,210,0.55)' : 'rgba(255,214,120,0.6)', myth ? 'rgba(140,220,255,0.35)' : 'rgba(255,240,200,0.3)', 'nf-rot60', myth ? 0.9 : 0.85, 15)}
      {myth && rays('rgba(200,160,255,0.4)', 'rgba(255,230,140,0.3)', 'nf-rot80r', 0.7, 22.5)}
      {/* stars in orbit round the skin */}
      {myth && (
        <div className="nf-rot30 pointer-events-none absolute" style={{ ...centre, width: size * 2.2, height: size * 2.2, marginLeft: -size * 1.1, marginBottom: -size * 1.1 }}>
          {Array.from({ length: 6 }, (_, k) => {
            const a = (k / 6) * Math.PI * 2;
            return <span key={k} className="absolute text-[14px] leading-none" style={{ left: `${50 + Math.cos(a) * 50}%`, top: `${50 + Math.sin(a) * 50}%`, transform: 'translate(-50%, -50%)', color: ['#ff8fb1', '#ffd36b', '#7affd4', '#7fb8ff', '#c79bff', '#fff'][k], textShadow: '0 0 8px currentColor' }}>✦</span>;
          })}
        </div>
      )}
      {/* gold dust, or prism shards, drifting up */}
      {motes.map((m, k) => (
        <span key={`m${k}`} className="nf-mote pointer-events-none absolute" style={{ left: `${m.x}%`, bottom: bottom, width: myth && k % 3 === 0 ? m.s + 3 : m.s, height: myth && k % 3 === 0 ? m.s + 3 : m.s, borderRadius: myth && k % 3 === 0 ? 1 : 999, rotate: myth ? '45deg' : undefined,
          background: myth ? ['#ff8fb1', '#ffd36b', '#7affd4', '#7fb8ff', '#c79bff'][k % 5] : k % 3 ? '#ffd36b' : '#fff6d0', boxShadow: `0 0 6px ${myth ? '#ffb3d6' : '#ffc94a'}`, animationDuration: `${m.d}s`, animationDelay: `${m.dl}s` }} />
      ))}
    </>
  );
}
/** the pedestal's rim: gold leaf, or a turning holographic band */
function StageRim({ tier }: { tier: number }) {
  if (tier < 3) return null;
  const myth = tier === 4;
  const ring = { WebkitMask: 'radial-gradient(closest-side, transparent 80%, #000 82%, #000 97%, transparent 99%)', mask: 'radial-gradient(closest-side, transparent 80%, #000 82%, #000 97%, transparent 99%)' } as React.CSSProperties;
  return (
    <>
      <div className={`absolute inset-[4%] rounded-[50%] ${myth ? '' : ''}`} style={{ ...ring, background: myth ? HOLO : 'conic-gradient(from 30deg, #fff2b8, #c99a2e, #ffe08a, #8a5c12, #fff2b8, #c99a2e, #ffe08a, #fff2b8)', filter: myth ? 'saturate(1.3)' : undefined }} />
      <div className="nf-glow absolute inset-[4%] rounded-[50%]" style={{ boxShadow: myth ? '0 0 34px rgba(255,143,177,0.7), 0 0 60px rgba(127,184,255,0.35)' : '0 0 34px rgba(255,201,74,0.7)' }} />
    </>
  );
}

/* ------------------------------------------------------------ the stage */
function Stage({ items, sel, setSel, size, onFlex }: { items: FlexItem[]; sel: number; setSel: (n: number) => void; size: number; onFlex: () => void }) {
  const prefs = usePrefs();
  const calm = useCalm();
  const cur = items[sel];
  const def = cur ? itemById(cur.id) : undefined;
  const col = def ? RCOL[def.rarity] : '#9db8ff';
  const tier = def ? (def.rarity === 'mythical' ? 4 : def.rarity === 'legendary' ? 3 : 0) : 0;
  const step = (d: number) => { if (items.length < 2) return; sfx.select(); setSel((sel + d + items.length) % items.length); };
  const short = typeof window !== 'undefined' && window.innerHeight < 520;
  const side = `flex ${short ? 'w-[44px] py-1.5' : 'w-[64px] py-2'} flex-col items-center gap-1 rounded-[12px] border border-white/10 bg-black/35 text-[10px] font-semibold text-white/85 backdrop-blur-sm transition active:scale-95`;
  return (
    <div data-stage className="relative h-full min-h-0 overflow-hidden">
      <div className="absolute inset-y-0 left-0" style={{ right: short ? 56 : 80 }}>
      {/* the spotlight from above */}
      <div className="nf-glow pointer-events-none absolute left-1/2 top-[-10%] h-[85%] w-[70%] -translate-x-1/2" style={{ background: `linear-gradient(180deg, ${col}55, ${col}10 70%, transparent)`, clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)', filter: 'blur(6px)' }} />
      {/* Legendary and Mythical: rays, a halo, dust or shards, stars in orbit */}
      <AnimatePresence>{tier >= 3 && <motion.div key={`fx-${cur?.id}`} className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}><StageFx tier={tier} size={size} bottom={short ? '27%' : '17%'} /></motion.div>}</AnimatePresence>
      {/* the pedestal */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ bottom: short ? '27%' : '17%', width: size * 2.6, height: size * 0.62 }}>
        <div className="absolute inset-0 rounded-[50%]" style={{ background: `radial-gradient(closest-side, ${col}66, ${col}18 60%, transparent)` }} />
        <div className="absolute inset-[12%] rounded-[50%] border-2" style={{ borderColor: `${col}aa`, boxShadow: `0 0 24px ${col}88, inset 0 0 18px ${col}66` }} />
        <svg viewBox="0 0 200 50" className="absolute inset-0 h-full w-full">
          <ellipse className="nf-dash" cx="100" cy="25" rx="96" ry="22" fill="none" stroke={col} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="6 10" />
        </svg>
        <StageRim tier={tier} />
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
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em]" style={{ color: col, textShadow: tier >= 3 ? `0 0 10px ${col}` : undefined }}>
              {tier >= 3 && <span className="h-px w-8" style={{ background: `linear-gradient(90deg, transparent, ${col})` }} />}
              {tier >= 3 && <span>{tier === 4 ? '✦' : '◆'}</span>}
              {t(RARITY[def.rarity].name)}
              {tier >= 3 && <span>{tier === 4 ? '✦' : '◆'}</span>}
              {tier >= 3 && <span className="h-px w-8" style={{ background: `linear-gradient(270deg, transparent, ${col})` }} />}
            </div>
            {tier >= 3 && <div className="text-[11px] tracking-[0.3em]" style={{ color: col }}>{'★'.repeat(tier + 2)}</div>}
            <div className="line-clamp-1 text-[clamp(16px,2.2vw,24px)] font-bold drop-shadow" style={tier >= 3 ? { backgroundImage: tier === 4 ? 'linear-gradient(90deg, #ff8fb1, #ffd36b, #7affd4, #7fb8ff, #c79bff)' : 'linear-gradient(180deg, #fff6c8, #ffd36b 50%, #c99a2e)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 0 10px ${col}88)` } : { color: '#fff' }}>{t(def.name)}</div>
            <div className="mt-1 flex gap-1">
              {[1, 2, 3, 4, 5, 6].map((c) => <span key={c} className="rounded-full px-1.5 text-[9px] font-bold" style={{ background: c <= cur.cons ? (tier === 4 ? 'linear-gradient(135deg, #ff8fb1, #c79bff, #7fb8ff)' : tier === 3 ? 'linear-gradient(180deg, #fff2b8, #e0b13e)' : col) : 'rgba(255,255,255,0.08)', color: c <= cur.cons ? '#16101e' : 'rgba(255,255,255,0.4)', boxShadow: c <= cur.cons && tier >= 3 ? `0 0 8px ${col}88` : undefined }}>C{c}</span>)}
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
  const tint = wornDef ? RCOL[wornDef.rarity] : accent;
  const id = prefs.friendId ?? '';
  const copy = () => { sfx.click(); navigator.clipboard?.writeText(id).then(() => toast(t('Copied'), 'success'), () => {}); };
  const medals: { icon: string; tier: number; value: string; label: string }[] = [
    { icon: 'moon', tier: tierOf(n.dcBest, [200, 500, 1000, 2000]), value: `${fmt(n.dcBest)} m`, label: t('Deepest dive') },
    { icon: 'crown', tier: tierOf(st.wins, [10, 50, 150, 400]), value: fmt(st.wins), label: t('Wins') },
    { icon: 'sheriff', tier: tierOf(n.owned, [10, 30, 60, 100]), value: `${n.owned}/${n.of}`, label: t('Collection') },
    { icon: 'mafia', tier: tierOf(st.mafiaGames, [10, 50, 150, 400]), value: fmt(st.mafiaGames), label: t('Mafia games') },
    { icon: 'witness', tier: tierOf(st.ucGames, [10, 50, 150, 400]), value: fmt(st.ucGames), label: t('Undercover games') },
    { icon: 'detective', tier: tierOf(n.caseStars, [5, 20, 50, 100]), value: `${n.caseStars} ★`, label: t('Case stars') }
  ];
  const recent = (prefs.recent ?? []).slice(0, 6);
  const big = typeof window !== 'undefined' && window.innerWidth >= 1100 && window.innerHeight >= 760;
  const av = big ? 80 : 64;
  return (
    <div className="flex flex-1 flex-col gap-3">
      {/* the pass: the frame gets its own room, the name sits clear of it */}
      <div data-showcase-pass className="relative overflow-hidden rounded-[20px] border" style={{ borderColor: `${tint}55`, background: `radial-gradient(70% 140% at 0% 50%, ${tint}38, transparent 60%), radial-gradient(60% 90% at 100% 100%, ${accent}26, transparent 70%), linear-gradient(135deg, rgba(30,24,48,0.94), rgba(10,8,18,0.94))` }}>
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
          </div>
        </div>
        {/* likes, followers and games along the bottom */}
        <div className="relative grid grid-cols-3 border-t border-white/10 text-center">
          {[[so.likers.length, t('Likes')], [so.followers.length, t('Followers')], [n.games, t('Games')]].map(([v, l], k) => (
            <div key={String(l)} className={`py-2 ${k ? 'border-l border-white/10' : ''}`}><div className="text-[17px] font-bold tabular-nums text-white">{fmt(Number(v))}</div><div className="text-[10px] uppercase tracking-wider text-white/50">{l}</div></div>
          ))}
        </div>
      </div>
      {/* the medals */}
      <div className={`grid grid-cols-3 gap-x-2 rounded-[20px] border border-white/10 bg-black/30 p-3 ${big ? 'gap-y-5 py-5' : 'gap-y-3'}`}>
        {medals.map((m, k) => (
          <motion.div key={m.label} data-medal className="flex flex-col items-center text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * k }}>
            <Medal icon={m.icon} tier={m.tier} glow={m.tier >= 3} size={big ? 60 : 48} />
            <div className="mt-1 text-[15px] font-bold tabular-nums text-white">{m.value}</div>
            <div className="line-clamp-1 text-[11px] text-white/60">{m.label}</div>
            <TierPill tier={m.tier} />
          </motion.div>
        ))}
      </div>
      {/* the flex, big enough to see, and the people met lately; this card takes the rest of the height */}
      <div className="flex flex-1 flex-col rounded-[20px] border border-white/10 bg-black/30 p-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-white/55">✨ {t('Flex')}</div>
        {flex.length === 0 ? <p className="mt-2 text-[12px] text-white/45">{t('Pick the skins you want to show off on your profile.')}</p> : (
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {flex.map((f) => {
              const d = itemById(f.id);
              return (
                <button key={f.id} type="button" data-flex-chip={f.id} onClick={() => { sfx.select(); onPick(f.id); }} className="flex flex-col items-center gap-1 rounded-[12px] bg-white/[0.04] p-1.5" style={{ boxShadow: `inset 0 0 0 1px ${RCOL[d?.rarity ?? 'common']}55` }}>
                  <span className="flex h-14 w-full items-center justify-center"><SkinView item={f} avatar={prefs.avatar} photo={prefs.photo} size={30} still /></span>
                  {f.cons > 0 && <span className="rounded-full px-1 text-[9px] font-bold" style={{ background: `${RCOL[d?.rarity ?? 'common']}33`, color: RCOL[d?.rarity ?? 'common'] }}>C{f.cons}</span>}
                </button>
              );
            })}
          </div>
        )}
        <div className="mt-auto pt-3">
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

const SLOTS: [Slot, string][] = [['frame', 'Profile frame'], ['card', 'Mafia card'], ['polaroid', 'Undercover photo'], ['dossier', 'Cold Case folder'], ['sketchbook', 'Sketch Artist paper'], ['casefile', 'Case of the Day notebook'], ['moth', 'Luna']];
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
          const all = FRAMES.filter((f) => slotOf(f) === slot);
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
    [t('Case stars'), `${n.caseStars} ★`, '#30d158'], [t('Daily cases solved'), String(n.caseDays), '#30d158'],
    [t('Casino best'), fmt(n.casinoBest), '#ff375f'], [t('Vaults cracked'), String(n.heists), '#ff375f']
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
    <div className="rounded-[18px] border border-white/10 bg-black/30 p-3">
      <div className="flex items-center justify-between"><div className="text-[13px] font-bold text-white">{t('Achievements')} · {done}/{ACHIEVEMENTS.length}</div><button type="button" onClick={() => { sfx.click(); navigate('/rewards'); }} className="text-[13px] font-semibold text-[#ffd98a]">{t('Rewards')} →</button></div>
      <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3 lg:grid-cols-4">
        {ACHIEVEMENTS.map((a, k) => {
          const s = achState(a);
          const tier = s.claimed ? (a.goal >= 100 ? 4 : a.goal >= 25 ? 3 : a.goal >= 5 ? 2 : 1) : 0;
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
  const [tab, setTab] = useState<Tab>('profile');
  const [sel, setSel] = useState(0);
  const [picking, setPicking] = useState(false);
  const items = myFlex();
  useEffect(() => { if (sel >= items.length) setSel(0); }, [items.length, sel]);
  const accent = classic ? '#e6b04a' : '#8f9bff';
  const display = classic ? "'Anton', sans-serif" : IOS.display;
  const stageSize = Math.round(Math.max(64, Math.min(land ? h * (h < 520 ? 0.2 : 0.24) : h * 0.13, land ? w * 0.11 : w * 0.17, 170)));
  const pick = (id: string) => { const k = items.findIndex((f) => f.id === id); if (k >= 0) setSel(k); };
  const bg = classic
    ? 'radial-gradient(60% 70% at 78% 40%, rgba(230,176,74,0.16), transparent 70%), radial-gradient(120% 90% at 30% 20%, #221712, #090605 80%)'
    : 'radial-gradient(60% 70% at 78% 40%, rgba(143,155,255,0.2), transparent 70%), radial-gradient(70% 60% at 20% 0%, rgba(191,90,242,0.18), transparent 70%), linear-gradient(180deg, #0b0a1c, #03030a)';
  const tabBtn = (on: boolean) => `relative flex items-center gap-2 rounded-[12px] px-3 py-2.5 text-left text-[14px] font-semibold transition ${on ? 'text-white' : 'text-white/55 hover:text-white/80'}`;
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
    <div data-profile-showcase className={`fixed inset-0 z-[5] flex overflow-hidden text-white ${land ? 'flex-row' : 'flex-col'}`} style={{ background: bg, fontFamily: classic ? undefined : IOS.font, paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>
      {/* stars */}
      <div className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: 'radial-gradient(1px 1px at 12% 18%, #fff, transparent), radial-gradient(1px 1px at 32% 72%, #fff, transparent), radial-gradient(1.5px 1.5px at 58% 12%, #fff, transparent), radial-gradient(1px 1px at 72% 58%, #fff, transparent), radial-gradient(1.5px 1.5px at 88% 22%, #fff, transparent), radial-gradient(1px 1px at 46% 40%, #fff, transparent), radial-gradient(1px 1px at 92% 82%, #fff, transparent)' }} />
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
        <button type="button" data-edit-profile onClick={() => { sfx.click(); onEdit(); }} className={`${tabBtn(false)} ${land ? 'mx-2' : 'shrink-0'}`}><Icon name="gear" size={16} />{t('Edit & settings')}</button>
      </nav>
      {/* the pass and the stage */}
      <div className={`relative z-10 flex min-h-0 min-w-0 flex-1 ${land ? 'flex-row' : 'flex-col-reverse'}`}>
        <div className={`flex min-h-0 flex-col overflow-y-auto p-3 lg:p-5 ${land ? 'w-[52%] max-w-[560px] shrink-0' : 'flex-1'}`} style={{ paddingTop: land ? 'max(12px, env(safe-area-inset-top))' : undefined, paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
          <div className={`mb-2 text-[11px] font-bold uppercase tracking-[0.3em] text-white/45 ${land ? '' : 'hidden'}`}>Nightfalls · {t('Profile')}</div>
          {panel}
        </div>
        <div className={`min-w-0 ${land ? 'flex-1' : 'h-[40%] shrink-0'}`}><Stage items={items} sel={Math.min(sel, Math.max(0, items.length - 1))} setSel={setSel} size={stageSize} onFlex={() => setPicking(true)} /></div>
      </div>
      <AnimatePresence>{picking && <FlexPicker onClose={() => setPicking(false)} />}</AnimatePresence>
    </div>
  );
}
