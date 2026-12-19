import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, animate, motion, useAnimationControls, useMotionValue, useMotionValueEvent, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { Icon } from '../components/Icon';
import { CircleButton, IOS, IosButton, IosPage, NavBar, Segmented, Sheet, SPRING } from '../components/ios';
import { SoftMoon } from '../screens/Home';
import { BoardCard } from './Board';
import { connect, send, useOnline } from '../online/socket';
import { ROOMS_AVAILABLE } from '../lib/env';
import { Luna, LunaTrail, hasShow, useIdleShow } from '../components/Luna';
import { candyForGame, snCoins, snLevel } from '../lib/xmas';
import { orangesForGame } from '../lib/lantern';
import { datesForGame } from '../lib/ramadan';
import { XmasGameFx, XmasMoonDress } from '../components/XmasFx';
import { PassMoonDress, hasMoodFx, hasPassFx, type LunaMood } from '../components/PassLunaFx';
import { LunaCons } from '../components/LunaCons';
import { Avatar } from '../components/Avatar';
import { navigate } from '../lib/router';
import { useLook } from '../lib/look';
import { preloadVoice, say } from '../lib/voice';
import { FileCheck } from './FileCheck';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { giveFates, itemById, myFrame, wallet } from '../lib/cosmetics';
import { useCalm } from '../lib/motion';
import { todayKey } from '../../cases/engine';
import { dailyCases, dailyReward, DEPTH, depthOf, emptySeen, endlessCases, markSeen, match, MISS_MOON, MOLE_MOON, randomCases, shareText, TIER_SQUARE, TRIES } from '../../deepcover/engine';
import type { Seen } from '../../deepcover/engine';
import type { Answer, Case, Tier } from '../../deepcover/engine';
import { accessCode, boardId, checkIssue, checkRemote, remoteEnabled, setAccessCode, submitDaily, tryUnlock } from './remote';
import type { Placed } from './remote';
import { ASCENT_LENGTHS, LENGTH_GOAL, moonState, SECRET_LABEL, TIER_LABEL, zoneOf, ZONES } from '../../deepcover/sky';
import type { AscentLength } from '../../deepcover/sky';

/* ============================================================ Deep Cover · Luna
 * Luna the moth flies up towards the moon. Every answer lifts her: a flutter for an obvious one,
 * a long climb for a rare one. The city drops away below, the ruler races past, and case by case
 * the moon turns: blood red by the 7th, glitching by the 10th, cracking by the 15th, broken by the 20th. */

export const MOONLIGHT = '#eef1fa';
export const PALE = '#b9c4d8';
export const DIM = '#6f7d96';
export const GLOW = '#cfe3ff';
export const SERIF = "Georgia, 'Times New Roman', serif";
export const MONO = "'JetBrains Mono', ui-monospace, monospace";
/** Screen pixels for an altitude: generous for the first metres (so even a 10 m hop is felt), a steady
 *  ~1.7 px per metre after, so a 250 m climb sweeps the whole screen past. */
export const vis = (a: number) => 1.6 * a + 300 * Math.log(1 + a / 30);
/** the altitude at a given pixel height (vis is increasing, so a short bisection does it) */
const unvis = (px: number) => { let lo = 0, hi = Math.max(10, px); for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (vis(mid) < px) lo = mid; else hi = mid; } return lo; };
/** real heights on the way up, so the climb has something to pass */
const LANDMARKS: [number, string][] = [
  [6, 'atap rumah'], [12, 'tiang lampu jalan'], [25, 'pucuk pohon kelapa'], [46, 'gedung 15 lantai'], [93, 'Patung Liberty'],
  [132, 'puncak Monas'], [169, 'Monumen Washington'], [300, 'Menara Eiffel'], [452, 'Menara Petronas'], [634, 'Tokyo Skytree'],
  [828, 'Burj Khalifa'], [1500, 'burung camar berhenti di sini'], [2000, 'awan kumulus'], [3676, 'Gunung Semeru'], [4884, 'Puncak Jaya'],
  [6000, 'napas mulai tersengal'], [8849, 'Gunung Everest'], [10700, 'pesawat jet melintas'], [12000, 'cuaca berakhir di sini'],
  [15000, 'langit mulai hitam'], [18000, 'balon cuaca pecah'], [20000, 'ujung cerita'],
];
/** cheap stable hash → 0..1, so the clouds and birds of a stretch of sky are the same every visit */
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** where Luna hovers, from the top of the screen */
const LUNA_Y = 0.66;
export const TIER_GLOW: Record<Tier, string> = { 1: '#8d99b3', 2: '#a9c0ff', 3: '#c2b3ff', 4: '#f3c9ff', 5: '#ffe7a8' };
const RISE: Record<Tier, number> = DEPTH;
export const SECRET_GLOW = '#fff3c4';
const LEN_KEY = 'nightfall.dc.len';
/** Which cases this phone has been asked, and when (so Ascent can favour the ones not seen lately). */
const SEEN_KEY = 'nightfall.dc.seen.v1';
function loadSeen(): Seen { try { const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? 'null'); return v && typeof v.n === 'number' && v.at ? v : emptySeen(); } catch { return emptySeen(); } }
function recordSeen(id: string) { try { localStorage.setItem(SEEN_KEY, JSON.stringify(markSeen(loadSeen(), id))); } catch { /* storage blocked */ } }
/** seconds to answer each case */
const ANSWER_TIME = 30;
export const fmt = (n: number) => Math.round(n).toLocaleString('id-ID');
const dateLabel = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long' });
export const lunaSkin = () => itemById(getPrefs().lunaSkin)?.moth;
/* The case clock ticks every second and redraws the game screen; these pieces only change on a real change
 * (Luna's mood, a new case, a climb), so they skip the redraw. Redoing Luna's drawing, the stars and the
 * decorations every second was a small stall each second, the stutter in a solo game. */
const LunaM = memo(Luna);
const ConsM = memo(LunaCons);
const TrailM = memo(LunaTrail);
const XmasM = memo(XmasGameFx);
export type Run = { mode: 'daily' } | { mode: 'ascent'; n: AscentLength };

/** Sky colour by altitude: city violet → deep space, warmed by the red moon. */
export function skyFor(alt: number, red: number) {
  const f = Math.min(1, alt / 6000);
  const top = `rgb(${Math.round(16 + red * 40 - f * 10)}, ${Math.round(18 + 4 * (1 - f) - red * 10)}, ${Math.round(42 - f * 26 - red * 18)})`;
  const mid = `rgb(${Math.round(30 + red * 50 - f * 22)}, ${Math.round(26 - f * 18 - red * 12)}, ${Math.round(62 - f * 46 - red * 30)})`;
  return `radial-gradient(70% 50% at 50% 12%, rgba(${Math.round(207 + red * 48)},${Math.round(227 - red * 170)},${Math.round(255 - red * 200)},${0.16 + red * 0.14}), transparent 70%), linear-gradient(180deg, ${top}, ${mid} 70%, #05040a)`;
}

// ------------------------------------------------------------------ the moon
/** The moon after `done` cases: pale → blood red (1-7), glitching (8-10), cracking (11-20). */
export function Moon({ done, size, flash }: { done: number; size: number; flash: number }) {
  const m = moonState(done);
  const calm = useCalm();
  // a Mythical Luna brings her own moon colour; it still bleeds to the same red
  const [r0, g0, b0] = lunaSkin()?.moon ?? [238, 241, 250];
  const r = Math.round(r0 + (255 - r0) * m.red), g = Math.round(g0 + (51 - g0) * m.red), b = Math.round(b0 + (45 - b0) * m.red);
  const face = `radial-gradient(circle at 36% 32%, #fff, rgb(${r},${g},${b}) 42%, rgb(${Math.round(r * 0.84)},${Math.round(g * 0.72)},${Math.round(b * 0.74)}) 82%)`;
  const glow = `rgba(${r},${g},${b},${0.25 + m.red * 0.25})`;
  const cracks = [
    'M50 6 L46 22 L54 30 L44 44 L52 56 L46 70 L54 82 L50 94',
    'M46 22 L30 28 L22 40', 'M54 30 L70 26 L80 34', 'M44 44 L28 50 L16 62', 'M52 56 L68 60 L82 54', 'M46 70 L32 78', 'M54 82 L66 88'
  ];
  const broken = m.crack >= 1;
  return (
    <div className="relative" style={{ width: size, height: size }} data-moon={`${m.red.toFixed(2)}/${m.glitch.toFixed(2)}/${m.crack.toFixed(2)}`}>
      <div className="dc-moonglow absolute -inset-[75%] rounded-full" style={{ background: `radial-gradient(circle, ${glow}, rgba(${r},${g},${b},0.07) 38%, transparent 66%)` }} />
      {flash > 0 && <motion.div key={flash} className="absolute -inset-[120%] rounded-full" initial={{ opacity: 0.9, scale: 0.6 }} animate={{ opacity: 0, scale: 1.4 }} transition={{ duration: 1.6, ease: 'easeOut' }} style={{ background: `radial-gradient(circle, ${SECRET_GLOW}, transparent 60%)` }} />}
      {/* the disc, split in two once it breaks */}
      {[0, 1].map((half) => (
        <motion.div key={half} className="absolute inset-0 overflow-hidden rounded-full" style={{ boxShadow: `0 0 ${size * 0.3}px rgba(${r},${g},${b},0.28)`, background: face, clipPath: broken ? (half ? 'polygon(52% 0, 100% 0, 100% 100%, 50% 100%, 54% 82%, 46% 70%, 52% 56%, 44% 44%, 54% 30%, 46% 22%)' : 'polygon(0 0, 52% 0, 46% 22%, 54% 30%, 44% 44%, 52% 56%, 46% 70%, 54% 82%, 50% 100%, 0 100%)') : half ? 'inset(0 0 0 100%)' : undefined }} animate={{ x: broken ? (half ? 8 : -8) : 0, rotate: broken ? (half ? 4 : -4) : 0 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}>
          {[[28, 36, 16], [58, 26, 10], [60, 60, 18], [34, 68, 9], [72, 44, 7]].map(([x, y, s], k) => <span key={k} className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, height: `${s}%`, background: `radial-gradient(circle at 40% 40%, rgba(90,40,40,${0.18 + m.red * 0.2}), rgba(120,60,60,0.08))` }} />)}
        </motion.div>
      ))}
      {broken && <motion.div className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2" initial={{ opacity: 0 }} animate={{ opacity: [0.6, 1, 0.6] }} transition={{ repeat: Infinity, duration: 2 }} style={{ background: 'linear-gradient(180deg, transparent, #ff2a3a, #fff3c4, #ff2a3a, transparent)' }} />}
      <XmasMoonDress size={size} />
      <PassMoonDress size={size} />
      {/* cracks spreading */}
      {m.crack > 0 && !broken && (
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
          {cracks.map((d, k) => <motion.path key={k} d={d} fill="none" stroke="#2a0306" strokeWidth={k ? 1.2 : 2} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: Math.max(0, Math.min(1, m.crack * 1.6 - k * 0.12)) }} transition={{ duration: 1.2 }} />)}
          {cracks.slice(0, 3).map((d, k) => <motion.path key={`g${k}`} d={d} fill="none" stroke="#ff6a5a" strokeWidth="0.6" opacity={0.7} initial={{ pathLength: 0 }} animate={{ pathLength: Math.max(0, Math.min(1, m.crack * 1.6 - k * 0.12)) }} transition={{ duration: 1.2 }} />)}
        </svg>
      )}
      {/* the glitch: colour-split ghosts, torn slices and an error that flickers through */}
      {m.glitch > 0 && !calm && (
        <>
          <div className="dc-glitch-a absolute inset-0 rounded-full mix-blend-screen" style={{ background: face, opacity: 0.35 * m.glitch, filter: 'hue-rotate(160deg)' }} />
          <div className="dc-glitch-b absolute inset-0 rounded-full mix-blend-screen" style={{ background: face, opacity: 0.3 * m.glitch, filter: 'hue-rotate(-90deg)' }} />
          <div className="dc-slice absolute inset-x-[-6%] h-[10%]" style={{ top: '30%', background: face, opacity: 0.8 * m.glitch }} />
          <div className="dc-slice dc-slice-2 absolute inset-x-[-8%] h-[7%]" style={{ top: '62%', background: face, opacity: 0.7 * m.glitch }} />
          {m.glitch >= 1 && <div className="dc-error absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[10px]" style={{ fontFamily: MONO, color: '#fff', textShadow: '1px 0 #f0f, -1px 0 #0ff' }}>ERR_MOON.EXE</div>}
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ the world below and around Luna
/** The ticks between two altitudes: fine near the ground, coarser higher up; numbers on the major ones. */
function ticksBetween(m0: number, m1: number) {
  const step = (m: number) => (m < 100 ? 5 : m < 1000 ? 25 : 50);
  const out: { m: number; label: boolean }[] = [];
  let m = Math.max(0, Math.floor(m0 / step(m0)) * step(m0));
  while (m <= m1) {
    out.push({ m, label: m < 100 ? m % 10 === 0 : m < 1000 ? m % 50 === 0 : m % 100 === 0 });
    m += step(m);
  }
  return out;
}

/** Decor for one 100-pixel stretch of sky: birds low down, clouds in the middle, jets and satellites up high. */
function decorAt(band: number) {
  const m = unvis(band * 100);
  const r = hash(band), r2 = hash(band + 0.5), x = 6 + hash(band + 0.25) * 70;
  if (m < 60) return null;
  if (m < 1500 && r < 0.3) return { kind: 'bird' as const, x, s: 0.7 + r2 * 0.6 };
  if (m >= 600 && m < 9000 && r > 0.55) return { kind: 'cloud' as const, x: x - 10, s: 0.6 + r2 * 1.2 };
  if (m >= 9000 && m < 13000 && r < 0.12) return { kind: 'jet' as const, x, s: 1 };
  if (m >= 13000 && r < 0.1) return { kind: 'sat' as const, x, s: 1 };
  if (m >= 9000 && r > 0.8) return { kind: 'wisp' as const, x: x - 10, s: 0.6 + r2 };
  return null;
}
function Decor({ kind, s }: { kind: 'bird' | 'cloud' | 'jet' | 'sat' | 'wisp'; s: number }) {
  if (kind === 'bird') return <svg width={22 * s} height={8 * s} viewBox="0 0 22 8" style={{ opacity: 0.55 }}><path d="M1 2 Q6 7 11 3 Q16 7 21 2" fill="none" stroke="#0b0d1c" strokeWidth="1.8" strokeLinecap="round" /></svg>;
  if (kind === 'cloud') return <div className="rounded-full" style={{ width: 160 * s, height: 46 * s, background: 'radial-gradient(ellipse at 50% 60%, rgba(207,227,255,0.16), rgba(207,227,255,0.06) 55%, transparent 72%)' }} />;
  if (kind === 'wisp') return <div style={{ width: 220 * s, height: 3, background: 'linear-gradient(90deg, transparent, rgba(207,227,255,0.18), transparent)' }} />;
  if (kind === 'jet') return <div className="flex items-center gap-1" style={{ opacity: 0.7 }}><div style={{ width: 120, height: 2, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.35))' }} /><span className="text-[14px]" style={{ color: PALE }}>✈</span></div>;
  return <span className="text-[13px]" style={{ color: PALE, opacity: 0.7 }}>🛰</span>;
}

/** The sky around Luna, which slides down as she climbs: tick ruler on the right with a marker at her height,
 *  real landmarks at their real heights, the tier lines she is aiming for this case, and drifting decor. */
export function World({ alt, top, vh, base, aiming, clipTop, dim }: { alt: MotionValue<number>; top: number; vh: number; base: number; aiming: boolean; clipTop: number; /** a room: many Lunas fly over the landmark names, so they sit back */ dim?: boolean }) {
  const y = useTransform(alt, (a) => vis(a));
  // only build the stretch of sky near the camera
  const [cam, setCam] = useState(0);
  useMotionValueEvent(alt, 'change', (a) => { const c = Math.floor(vis(a) / 250); if (c !== cam) setCam(c); });
  const lo = cam * 250 - vh * 0.6, hi = cam * 250 + vh * 1.4;
  const m0 = unvis(Math.max(0, lo)), m1 = unvis(hi);
  const ticks = useMemo(() => ticksBetween(m0, m1), [cam, vh]);
  const bands = useMemo(() => { const out: number[] = []; for (let b2 = Math.max(0, Math.floor(lo / 100)); b2 <= Math.ceil(hi / 100); b2++) out.push(b2); return out; }, [cam, vh]);
  const marks = LANDMARKS.filter(([m]) => m >= m0 - 50 && m <= m1 + 50);
  // the labelled layer stops just under the case text (a plain clip: Safari leaves trails behind moving lines under a CSS mask)
  const clip = `inset(${Math.max(0, clipTop)}px 0 0 0)`;
  const at = (m: number) => ({ top: -vis(m) });
  return (
    <>
      {/* drifting decor: not masked, it lives behind everything */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div className="absolute inset-x-0" style={{ top, y }}>
          {bands.map((b2) => { const d = decorAt(b2); return d && <div key={b2} className="absolute" style={{ top: -b2 * 100, left: `${d.x}%` }}><Decor kind={d.kind} s={d.s} /></div>; })}
        </motion.div>
      </div>
      <div className="pointer-events-none absolute inset-0" style={{ clipPath: clip, WebkitClipPath: clip }}>
        <div className="absolute inset-y-0 right-3 w-px" style={{ background: 'rgba(207,227,255,0.28)' }} />
        <motion.div className="absolute inset-x-0" style={{ top, y, willChange: 'transform' }}>
          {/* landmarks, on the left */}
          {marks.map(([m, name]) => (
            <div key={`l${m}`} className="absolute left-0 flex -translate-y-1/2 items-center gap-2 pl-3" style={at(m)}>
              <span className="h-px w-6" style={{ background: 'rgba(185,196,216,0.5)' }} />
              <span className="whitespace-nowrap text-[10px] tracking-[0.12em]" style={{ fontFamily: MONO, color: PALE, opacity: dim ? 0.32 : 0.75 }}>{name} · {fmt(m)} m</span>
            </div>
          ))}
          {/* where each kind of answer would take her from here */}
          {aiming && ([1, 2, 3, 4, 5] as Tier[]).map((tr) => (
            <div key={`t${tr}`} data-tierline={tr} className="absolute inset-x-0" style={at(base + RISE[tr])}>
              <div className="ml-3 mr-12 h-px" style={{ backgroundImage: `repeating-linear-gradient(90deg, ${TIER_GLOW[tr]}66 0 6px, transparent 6px 12px)` }} />
              <div className="absolute right-14 top-1.5 whitespace-nowrap text-[10px] uppercase tracking-[0.25em]" style={{ fontFamily: MONO, color: TIER_GLOW[tr], opacity: 0.85 }}>{TIER_SQUARE[tr]} {TIER_LABEL[tr]} · {RISE[tr]}</div>
            </div>
          ))}
          {/* the ruler, on the right */}
          {ticks.map(({ m, label }) => {
            const big = m % 1000 === 0 && m > 0;
            const zone = big ? ZONES.find((z) => z.from === m) : undefined;
            return (
              <div key={m} className="absolute inset-x-0" style={at(m)}>
                {big ? (
                  <div className="relative px-3">
                    <div className="h-px w-full" style={{ background: 'linear-gradient(90deg, transparent, rgba(207,227,255,0.35) 30%, rgba(207,227,255,0.5))' }} />
                    <div className="absolute right-5 top-1 text-right text-[9px] uppercase leading-tight tracking-[0.25em]" style={{ fontFamily: MONO, color: PALE }}>{zone && <div>{zone.icon} {zone.name}</div>}<div style={{ color: MOONLIGHT }}>{fmt(m)} m</div></div>
                  </div>
                ) : (
                  <div className="absolute right-3 flex -translate-y-1/2 items-center gap-1.5">
                    {label && <span className="text-[10px] tabular-nums" style={{ fontFamily: MONO, color: PALE, opacity: 0.85 }}>{fmt(m)}</span>}
                    <span className="h-px" style={{ width: label ? 14 : 7, background: label ? 'rgba(207,227,255,0.7)' : 'rgba(185,196,216,0.4)' }} />
                  </div>
                )}
              </div>
            );
          })}
        </motion.div>
      </div>
      {/* Luna's height on the rail */}
      <div data-altmark className="pointer-events-none absolute right-0 z-10 flex -translate-y-1/2 items-center" style={{ top }}>
        <span className="h-0 w-0" style={{ borderTop: '6px solid transparent', borderBottom: '6px solid transparent', borderRight: `9px solid ${GLOW}`, filter: `drop-shadow(0 0 6px ${GLOW})` }} />
        <span className="h-[2px] w-3" style={{ background: GLOW, boxShadow: `0 0 8px ${GLOW}` }} />
      </div>
    </>
  );
}

/** The rooftops of Nightfalls, falling away below as Luna rises. */
export function City({ alt }: { alt: MotionValue<number> }) {
  const y = useTransform(alt, (a) => Math.min(vis(a), 1400));
  const opacity = 1;
  const roofs = useMemo(() => Array.from({ length: 16 }, (_, k) => ({ w: 6 + ((k * 37) % 9), h: 40 + ((k * 53) % 90), win: (k * 7) % 5 })), []);
  return (
    <motion.div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end" style={{ y, opacity }}>
      {roofs.map((r, k) => (
        <div key={k} className="relative shrink-0" style={{ width: `${r.w}%`, height: r.h, background: '#05060c', boxShadow: 'inset 0 1px 0 rgba(207,227,255,0.08)' }}>
          {k % 5 === 2 && <div className="absolute -top-6 left-1/2 h-6 w-1 -translate-x-1/2 bg-[#05060c]" />}
          {Array.from({ length: r.win }, (_, j) => <span key={j} className="absolute h-1.5 w-1" style={{ left: `${20 + j * 18}%`, top: 12 + ((j * 17) % (r.h - 20)), background: j % 2 ? '#ffd27a' : '#ffe9b0', opacity: 0.55 }} />)}
        </div>
      ))}
    </motion.div>
  );
}

const MoonM = memo(Moon);
const CityM = memo(City);

/** Stars streaming down past Luna while she climbs: the faster the climb, the longer the streaks. */
export function Stream({ speed }: { speed: number }) {
  const calm = useCalm();
  const parts = useMemo(() => Array.from({ length: 22 }, (_, k) => ({ x: (k * 41.7) % 100, d: 0.5 + (k % 5) * 0.12, dl: (k % 7) * 0.08 })), []);
  if (!speed || calm) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* moved with transform, not `top`: moving `top` redid the page layout every frame of every climb */}
      {parts.map((p, k) => <motion.span key={`${speed}-${k}`} className="absolute top-0 w-px rounded-full" style={{ left: `${p.x}%`, height: 10 + speed * 60, background: 'linear-gradient(180deg, transparent, rgba(207,227,255,0.7))', willChange: 'transform, opacity' }} initial={{ y: '-20vh', opacity: 0 }} animate={{ y: '120vh', opacity: [0, 1, 0] }} transition={{ duration: p.d / Math.max(0.6, speed), delay: p.dl, repeat: 2, ease: 'linear' }} />)}
    </div>
  );
}

const StreamM = memo(Stream);
const WorldM = memo(World);

// ------------------------------------------------------------------ bits
function Pill({ children, onClick, ghost, className = '', submit, disabled }: { children: ReactNode; onClick?: () => void; ghost?: boolean; className?: string; submit?: boolean; disabled?: boolean }) {
  return (
    <motion.button type={submit ? 'submit' : 'button'} disabled={disabled} whileTap={{ scale: 0.97 }} onClick={() => { sfx.click(); onClick?.(); }} className={`rounded-full px-6 py-3 text-[12px] uppercase tracking-[0.3em] disabled:opacity-30 ${className}`} style={ghost ? { fontFamily: MONO, color: PALE, boxShadow: 'inset 0 0 0 1px rgba(185,196,216,0.3)' } : { fontFamily: MONO, color: '#07081a', background: MOONLIGHT, boxShadow: '0 0 24px rgba(207,227,255,0.35)' }}>{children}</motion.button>
  );
}
function BackBtn({ to }: { to: string }) {
  return <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate(to); }} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ color: PALE, boxShadow: 'inset 0 0 0 1px rgba(185,196,216,0.25)' }} aria-label={t('Back')}><Icon name="back" size={16} /></button>;
}
function saveOf() { const s = getPrefs().deepcover; return { daily: s?.daily ?? {}, best: s?.best ?? 0, ascent: s?.ascent ?? {} }; }
const moonsOf = (tiers: number[]) => tiers.map((tr) => (tr === 0 ? MISS_MOON : tr === 6 ? MOLE_MOON : TIER_SQUARE[tr as Tier])).join('');
export const Stars = memo(({ n, alt = 0 }: { n: number; alt?: number }) => <>{Array.from({ length: n }, (_, k) => <span key={k} className="skin-star" style={{ left: `${(k * 37.3) % 100}%`, top: `${(k * 23.7) % (alt ? 100 : 70)}%`, width: k % 7 ? 1.5 : 2.5, height: k % 7 ? 1.5 : 2.5, background: '#fff', color: '#fff', opacity: 0.25 + (k % 4) * 0.13, animationDuration: `${4 + (k % 5)}s` }} />)}</>);

// ------------------------------------------------------------------ hub
export function DeepCoverHub() {
  return useLook() === 'classic' ? <DeepCoverHubClassic /> : <DeepCoverHubModern />;
}

// ------------------------------------------------------------------ hub, classic look (the original serif sky)
function DeepCoverHubClassic() {
  const prefs = usePrefs();
  const online = useOnline();
  const today = todayKey();
  const s = saveOf();
  const done = s.daily[today];
  // the chosen length is remembered, so a reload (or a cloud sync) never quietly puts it back to 7
  const [n, setNState] = useState<AscentLength>(() => { try { const raw = localStorage.getItem(LEN_KEY); const v = raw === null ? 7 : Number(raw); return (ASCENT_LENGTHS as readonly number[]).includes(v) ? (v as AscentLength) : 7; } catch { return 7; } });
  const setN = (k: AscentLength) => { setNState(k); try { localStorage.setItem(LEN_KEY, String(k)); } catch { /* private mode */ } };
  const [how, setHow] = useState(false);
  const hubIdle = useIdleShow(hasShow(lunaSkin()));
  // Ascent opens with a code from the admin; a kept code is re-checked quietly in case it was taken back
  const [unlocked, setUnlocked] = useState(() => !!accessCode());
  const [code, setCode] = useState('');
  const [codeMsg, setCodeMsg] = useState('');
  const [codeShake, setCodeShake] = useState(0);
  const [trying, setTrying] = useState(false);
  useEffect(() => { const c = accessCode(); if (c) tryUnlock(c).then((r) => { if (r === 'bad') { setAccessCode(''); setUnlocked(false); } }); }, []);
  const unlock = async () => {
    if (!code.trim() || trying) return;
    setTrying(true); setCodeMsg('');
    const r = await tryUnlock(code);
    setTrying(false);
    if (r === 'ok') { setAccessCode(code.trim()); setUnlocked(true); setCode(''); sfx.success(); toast(t('Ascent is open.'), 'success'); return; }
    sfx.nomatch(); setCodeShake((x) => x + 1);
    setCodeMsg(r === 'bad' ? t('That code is not right.') : r === 'busy' ? t('Too many tries. Wait a minute.') : t('Cannot reach the server. Check your connection.'));
  };
  // rooms: create one (this phone hosts) or join with a code
  const [name, setName] = useState(prefs.name);
  const [joining, setJoining] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [busy, setBusy] = useState<'' | 'create' | 'join'>('');
  useEffect(() => { if (ROOMS_AVAILABLE) connect(); }, []);
  useEffect(() => {
    if (!busy || !online.room) return;
    if (busy === 'create' && online.room.gameType !== 'deepcover') send({ t: 'setGameType', gameType: 'deepcover' });
    navigate('/room');
  }, [busy, online.room?.code]);
  const ready = !!name.trim();
  const saveName = () => setPrefs({ name: name.trim().slice(0, 20) || prefs.name, onboarded: true });
  const create = () => { if (!ready) return; saveName(); setBusy('create'); send({ t: 'createRoom', isPublic: false }); };
  const join = () => { const c = roomCode.trim().toUpperCase(); if (!ready || c.length < 4) return; saveName(); setBusy('join'); send({ t: 'joinRoom', code: c }); };
  const box = { background: 'rgba(8,10,28,0.65)', boxShadow: 'inset 0 0 0 1px rgba(185,196,216,0.15)' };
  const field = { fontFamily: MONO, color: MOONLIGHT, boxShadow: 'inset 0 0 0 1px rgba(185,196,216,0.3)' };
  return (
    <div className="relative min-h-full overflow-hidden pb-10" style={{ color: MOONLIGHT, background: skyFor(0, 0) }}>
      <Stars n={36} />
      <XmasGameFx game="dc" z={5} />
      <div className="hub-scale relative mx-auto max-w-md px-6 pt-4">
        <BackBtn to="/" />
        <div className="mt-2 flex justify-center"><Moon done={0} size={110} flash={0} /></div>
        <div className="mt-6 text-center">
          <div className="whitespace-nowrap text-[clamp(2.2rem,10.5vw,3.6rem)] uppercase leading-none tracking-[0.1em]" style={{ fontFamily: SERIF, textShadow: '0 0 30px rgba(207,227,255,0.35)' }}>Deep Cover</div>
          <p className="mx-auto mt-3 max-w-[19rem] text-[15px] italic leading-relaxed" style={{ fontFamily: SERIF, color: PALE }}>{t('Help Luna fly to the moon. The rarer your answer, the higher she climbs.')}</p>
        </div>
        <motion.div className="mt-3 flex justify-center" animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}><div className="relative" style={{ width: 104, height: 104 }}><LunaCons id={getPrefs().lunaSkin} size={104} /><Luna skin={lunaSkin()} size={104} idle={hubIdle} /></div></motion.div>

        {/* daily */}
        <div className="mt-4 rounded-[18px] p-4 text-center" style={box}>
          <div className="text-[10px] uppercase tracking-[0.4em]" style={{ fontFamily: MONO, color: GLOW }}>{t('Daily')} · {dateLabel(today)}</div>
          {done ? (
            <div className="mt-2">
              <div className="text-[24px] tracking-[0.15em]">{moonsOf(done.tiers)}</div>
              <div className="mt-1 text-[22px] italic" style={{ fontFamily: SERIF }}>{fmt(done.depth)} m · {zoneOf(done.depth).name}</div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.35em]" style={{ fontFamily: MONO, color: DIM }}>{t('new cases at midnight')}</div>
            </div>
          ) : (
            <>
              <p className="mt-2 text-[13px] italic" style={{ fontFamily: SERIF, color: PALE }}>{t('Seven cases, the same for everyone. Reach the red moon.')}</p>
              <Pill className="mt-3" onClick={() => navigate('/deepcover-daily')}>{t('Fly')} ↑</Pill>
            </>
          )}
        </div>


        {/* together */}
        <div className="mt-3 rounded-[18px] p-4 text-center" style={box}>
          <div className="text-[10px] uppercase tracking-[0.4em]" style={{ fontFamily: MONO, color: GLOW }}>{t('Play together')} · {t('Up to {n} Lunas', { n: 6 })}</div>
          <p className="mx-auto mt-2 max-w-[19rem] text-[13px] italic leading-relaxed" style={{ fontFamily: SERIF, color: PALE }}>{t('Same cases for everyone. Answers stay secret until all are in, then every Luna flies at once.')}</p>
          {ROOMS_AVAILABLE ? (
            <>
              <input id="dc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder={t('Your name')} aria-label={t('Your name')} className="mx-auto mt-3 block w-full max-w-[16rem] rounded-full bg-transparent px-4 py-2 text-center text-[14px] outline-none" style={field} />
              {joining ? (
                <form className="mx-auto mt-3 flex max-w-[16rem] gap-2" onSubmit={(e) => { e.preventDefault(); join(); }}>
                  <input id="dc-room-code" value={roomCode} onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCDE" aria-label={t('Room code')} className="min-w-0 flex-1 rounded-full bg-transparent px-4 py-2 text-center text-[16px] uppercase tracking-[0.3em] outline-none" style={field} />
                  <button id="dc-join-go" type="submit" disabled={roomCode.length < 4 || busy === 'join'} className="rounded-full px-4 py-2 text-[12px] uppercase tracking-[0.3em] disabled:opacity-30" style={{ fontFamily: MONO, color: '#07081a', background: MOONLIGHT }}>{busy === 'join' ? '…' : t('Join')}</button>
                </form>
              ) : (
                <div className="mt-3 flex justify-center gap-2">
                  <button id="dc-create" type="button" disabled={!ready || !!busy} onClick={() => { sfx.click(); create(); }} className="rounded-full px-5 py-3 text-[12px] uppercase tracking-[0.3em] disabled:opacity-30" style={{ fontFamily: MONO, color: '#07081a', background: MOONLIGHT, boxShadow: '0 0 24px rgba(207,227,255,0.35)' }}>{busy === 'create' ? t('Creating…') : t('Create room')}</button>
                  <button id="dc-join" type="button" disabled={!ready || !!busy} onClick={() => { sfx.click(); setJoining(true); }} className="rounded-full px-5 py-3 text-[12px] uppercase tracking-[0.3em] disabled:opacity-30" style={{ fontFamily: MONO, color: PALE, boxShadow: 'inset 0 0 0 1px rgba(185,196,216,0.35)' }}>{t('Join')}</button>
                </div>
              )}
            </>
          ) : <p className="mt-2 text-[11px]" style={{ fontFamily: MONO, color: DIM }}>{t('Rooms need an internet connection.')}</p>}
        </div>

        {/* ascent */}
        <div className="mt-3 rounded-[18px] p-4 text-center" style={box}>
          <div className="text-[10px] uppercase tracking-[0.4em]" style={{ fontFamily: MONO, color: GLOW }}>{t('Ascent')}</div>
          {unlocked ? (
            <>
          <div className="mt-3 flex justify-center gap-2">
            {ASCENT_LENGTHS.map((k) => (
              <button key={k} type="button" onClick={() => { sfx.select(); setN(k); }} className="h-11 min-w-11 rounded-full px-3 text-[14px]" style={{ fontFamily: MONO, color: n === k ? '#07081a' : PALE, background: n === k ? MOONLIGHT : 'transparent', boxShadow: n === k ? '0 0 16px rgba(207,227,255,0.4)' : 'inset 0 0 0 1px rgba(185,196,216,0.3)' }}>{k === 0 ? '∞' : k}</button>
            ))}
          </div>
          <div className="mt-3 text-[14px] italic" style={{ fontFamily: SERIF, color: PALE }}>{n === 0 ? t('Cases never end. Land whenever you like.') : t('{n} cases · until the {goal}', { n, goal: LENGTH_GOAL[n] })}</div>
          {(s.ascent[String(n)] ?? 0) > 0 && <div className="mt-1 text-[10px] uppercase tracking-[0.3em]" style={{ fontFamily: MONO, color: DIM }}>{t('Highest')}: {fmt(s.ascent[String(n)])} m</div>}
          <Pill ghost className="mt-3" onClick={() => navigate(`/deepcover-ascent-${n === 0 ? 'unlimited' : n}`)}>{t('Start')} · {n === 0 ? '∞' : t('{n} cases', { n })} ↑</Pill>
            </>
          ) : (
            <div className="mt-3">
              <div className="text-[22px]">🔒</div>
              <p className="mx-auto mt-1 max-w-[17rem] text-[13px] italic leading-relaxed" style={{ fontFamily: SERIF, color: PALE }}>{t('Ascent is for invited players. Ask the admin for an access code.')}</p>
              <motion.form className="mx-auto mt-3 flex max-w-[16rem] gap-2" animate={{ x: codeShake ? [0, -8, 7, -4, 0] : 0 }} transition={{ duration: 0.4 }} onSubmit={(e) => { e.preventDefault(); unlock(); }}>
                <input id="dc-code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={64} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder={t('access code')} aria-label={t('access code')} className="min-w-0 flex-1 rounded-full bg-transparent px-4 py-2 text-center text-[14px] outline-none" style={{ fontFamily: MONO, color: MOONLIGHT, boxShadow: 'inset 0 0 0 1px rgba(185,196,216,0.35)' }} />
                <Pill submit ghost disabled={!code.trim() || trying} className="!px-4 !py-2">{trying ? '…' : t('Open')}</Pill>
              </motion.form>
              {codeMsg && <div className="mt-2 text-[11px]" style={{ fontFamily: MONO, color: '#e3a3b0' }}>{codeMsg}</div>}
            </div>
          )}
        </div>
        <div className="mt-3"><BoardCard /></div>
        <button type="button" onClick={() => { sfx.click(); setHow(true); }} className="mx-auto mt-4 block text-[10px] uppercase tracking-[0.35em]" style={{ fontFamily: MONO, color: DIM }}>{t('How to play')}</button>
      </div>
      <AnimatePresence>
        {how && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setHow(false)}>
            <motion.div className="w-full max-w-sm space-y-3 rounded-[18px] p-6 text-[15px] leading-relaxed" style={{ background: '#0a0e22', boxShadow: 'inset 0 0 0 1px rgba(185,196,216,0.18)', fontFamily: SERIF, color: PALE }} initial={{ y: 20 }} animate={{ y: 0 }} onClick={(e) => e.stopPropagation()}>
              <div className="text-[11px] uppercase tracking-[0.4em]" style={{ fontFamily: MONO, color: GLOW }}>{t('How to play')}</div>
              <p>{t('Each case names a category. Give one answer: the fewer people who would say it, the higher Luna flies.')}</p>
              <div className="grid grid-cols-3 gap-2 text-center text-[12px]" style={{ fontFamily: MONO }}>
                {([1, 2, 3, 4, 5] as Tier[]).map((tr) => <div key={tr} style={{ color: TIER_GLOW[tr] }}>{TIER_LABEL[tr]}<div style={{ color: DIM }}>+{RISE[tr]} m</div></div>)}
                <div style={{ color: SECRET_GLOW }}>???<div style={{ color: DIM }}>+? m</div></div>
              </div>
              <p>{t('The moon changes as the cases go by: red by the 7th, glitching by the 10th, cracking by the 15th, broken by the 20th.')}</p>
              <p>{t('Not in the files? You have {n} tries per case.', { n: TRIES })}</p>
              <p>{t('Each case gives you {n} seconds. When time runs out, the case counts as unanswered.', { n: ANSWER_TIME })}</p>
              <Pill className="mt-2 w-full" onClick={() => setHow(false)}>{t('Got it')}</Pill>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ------------------------------------------------------------------ hub, modern look
function DeepCoverHubModern() {
  const prefs = usePrefs();
  const online = useOnline();
  const today = todayKey();
  const s = saveOf();
  const done = s.daily[today];
  // the chosen length is remembered, so a reload (or a cloud sync) never quietly puts it back to 7
  const [n, setNState] = useState<AscentLength>(() => { try { const raw = localStorage.getItem(LEN_KEY); const v = raw === null ? 7 : Number(raw); return (ASCENT_LENGTHS as readonly number[]).includes(v) ? (v as AscentLength) : 7; } catch { return 7; } });
  const setN = (k: AscentLength) => { setNState(k); try { localStorage.setItem(LEN_KEY, String(k)); } catch { /* private mode */ } };
  const [how, setHow] = useState(false);
  const hubIdle = useIdleShow(hasShow(lunaSkin()));
  // Ascent opens with a code from the admin; a kept code is re-checked quietly in case it was taken back
  const [unlocked, setUnlocked] = useState(() => !!accessCode());
  const [code, setCode] = useState('');
  const [codeMsg, setCodeMsg] = useState('');
  const [codeShake, setCodeShake] = useState(0);
  const [trying, setTrying] = useState(false);
  useEffect(() => { const c = accessCode(); if (c) tryUnlock(c).then((r) => { if (r === 'bad') { setAccessCode(''); setUnlocked(false); } }); }, []);
  const unlock = async () => {
    if (!code.trim() || trying) return;
    setTrying(true); setCodeMsg('');
    const r = await tryUnlock(code);
    setTrying(false);
    if (r === 'ok') { setAccessCode(code.trim()); setUnlocked(true); setCode(''); sfx.success(); toast(t('Ascent is open.'), 'success'); return; }
    sfx.nomatch(); setCodeShake((x) => x + 1);
    setCodeMsg(r === 'bad' ? t('That code is not right.') : r === 'busy' ? t('Too many tries. Wait a minute.') : t('Cannot reach the server. Check your connection.'));
  };
  // rooms: create one (this phone hosts) or join with a code
  const [name, setName] = useState(prefs.name);
  const [joining, setJoining] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [busy, setBusy] = useState<'' | 'create' | 'join'>('');
  useEffect(() => { if (ROOMS_AVAILABLE) connect(); }, []);
  useEffect(() => {
    if (!busy || !online.room) return;
    if (busy === 'create' && online.room.gameType !== 'deepcover') send({ t: 'setGameType', gameType: 'deepcover' });
    navigate('/room');
  }, [busy, online.room?.code]);
  const ready = !!name.trim();
  const saveName = () => setPrefs({ name: name.trim().slice(0, 20) || prefs.name, onboarded: true });
  const create = () => { if (!ready) return; saveName(); setBusy('create'); send({ t: 'createRoom', isPublic: false }); };
  const join = () => { const c = roomCode.trim().toUpperCase(); if (!ready || c.length < 4) return; saveName(); setBusy('join'); send({ t: 'joinRoom', code: c }); };
  const TINT = '#9db8ff', INK = '#06081a';
  const card = 'rounded-[22px] p-5';
  const cardStyle = { background: 'rgba(16,18,40,0.62)', backdropFilter: 'saturate(180%) blur(24px)', WebkitBackdropFilter: 'saturate(180%) blur(24px)', boxShadow: '0 0 0 0.5px rgba(255,255,255,0.08) inset' };
  const caption = 'text-[13px] font-semibold uppercase leading-[18px] tracking-[0.04em]';
  return (
    <div className="relative min-h-full overflow-hidden" style={{ color: MOONLIGHT, background: skyFor(0, 0) }}>
      <Stars n={36} />
      <XmasGameFx game="dc" z={5} />
      <IosPage wide>
        <NavBar back="/" backLabel="Nightfalls" tint={TINT} right={<CircleButton label={t('How to play')} onClick={() => setHow(true)} tint={TINT}>?</CircleButton>} />
        <div className="md:grid md:min-h-[calc(100dvh-80px)] md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-8">
          {/* left on a wide screen: the moon, Luna and the title, staying put while the cards scroll */}
          <div className="md:sticky md:top-14 md:flex md:h-[calc(100dvh-96px)] md:flex-col md:justify-center md:self-start">
        {/* the moon and Luna, calm */}
        <div className="relative mt-2 flex flex-col items-center">
          <div className="relative"><SoftMoon size={104} tint={snLevel('dc') >= 0 && lunaSkin()?.moon ? lunaSkin()!.moon!.join(',') : undefined} /><XmasMoonDress size={104} /></div>
          <motion.div className="-mt-3" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3.6, ease: 'easeInOut' }}><div className="relative" style={{ width: 96, height: 96 }}><LunaCons id={getPrefs().lunaSkin} size={96} /><Luna skin={lunaSkin()} size={96} idle={hubIdle} /></div></motion.div>
        </div>
        <div className="mt-2 text-center">
          <h1 className="text-[34px] font-bold leading-[41px] tracking-[-0.025em]" style={{ fontFamily: IOS.display }}>Deep Cover</h1>
          <p className="mx-auto mt-1 max-w-[22rem] text-[17px] leading-[22px]" style={{ color: IOS.label2 }}>{t('Help Luna fly to the moon. The rarer your answer, the higher she climbs.')}</p>
        </div>

          </div>
          <div className="md:py-4">
        <div className="mt-7 grid gap-4 sm:grid-cols-2 md:mt-0">
          {/* daily */}
          <motion.section className={`${card} flex flex-col`} style={cardStyle} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.05 }}>
            <div className={caption} style={{ color: TINT }}>{t('Daily')} · {dateLabel(today)}</div>
            {done ? (
              <>
                <div className="mt-3 text-[26px] tracking-[0.12em]">{moonsOf(done.tiers)}</div>
                <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{fmt(done.depth)} m</div>
                <div className="text-[15px]" style={{ color: IOS.label2 }}>{zoneOf(done.depth).name} · {t('new cases at midnight')}</div>
              </>
            ) : (
              <>
                <div className="mt-2 text-[22px] font-semibold leading-7 tracking-[-0.02em]">{t('Seven cases')}</div>
                <p className="mt-1 text-[15px] leading-5" style={{ color: IOS.label2 }}>{t('The same for everyone today. Reach the red moon.')}</p>
                <div className="flex-1" />
                <IosButton id="dc-daily" className="mt-4 w-full" tint={TINT} ink={INK} onClick={() => navigate('/deepcover-daily')}>{t('Fly')}</IosButton>
              </>
            )}
          </motion.section>

          {/* together */}
          <motion.section className={card} style={cardStyle} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.1 }}>
            <div className="flex items-center justify-between"><div className={caption} style={{ color: TINT }}>{t('Play together')}</div><span className="rounded-full px-2 py-[2px] text-[11px] font-semibold" style={{ background: TINT, color: INK }}>{t('New')}</span></div>
            <div className="mt-2 text-[22px] font-semibold leading-7 tracking-[-0.02em]">{t('Up to {n} Lunas', { n: 6 })}</div>
            <p className="mt-1 text-[15px] leading-5" style={{ color: IOS.label2 }}>{t('Same cases for everyone. Answers stay secret until all are in, then every Luna flies at once.')}</p>
            {ROOMS_AVAILABLE ? (
              <>
                <input id="dc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder={t('Your name')} aria-label={t('Your name')} className="mt-4 h-11 w-full rounded-[10px] px-3 text-[17px] outline-none" style={{ background: IOS.fill, color: IOS.label }} />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <IosButton id="dc-create" tint={TINT} ink={INK} disabled={!ready || !!busy} onClick={create}><span className="whitespace-nowrap">{busy === 'create' ? t('Creating…') : t('Create room')}</span></IosButton>
                  <IosButton id="dc-join" kind="gray" tint={TINT} disabled={!ready || !!busy} onClick={() => setJoining(true)}><span className="whitespace-nowrap">{t('Join')}</span></IosButton>
                </div>
              </>
            ) : <p className="mt-3 text-[13px]" style={{ color: IOS.label2 }}>{t('Rooms need an internet connection.')}</p>}
          </motion.section>
        </div>

        <div className="mt-4"><BoardCard /></div>

        {/* ascent */}
        <motion.section className={`${card} mt-4`} style={cardStyle} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.15 }}>
          <div className={caption} style={{ color: TINT }}>{t('Ascent')}</div>
          {unlocked ? (
            <>
              <div className="mt-3"><Segmented id="dc-len" value={n} onChange={(k) => setN(k)} options={ASCENT_LENGTHS.map((k) => ({ value: k, label: k === 0 ? '∞' : String(k) }))} /></div>
              <p className="mt-3 text-[15px] leading-5" style={{ color: IOS.label2 }}>{n === 0 ? t('Cases never end. Land whenever you like.') : t('{n} cases · until the {goal}', { n, goal: LENGTH_GOAL[n] })}{(s.ascent[String(n)] ?? 0) > 0 ? ` · ${t('Highest')}: ${fmt(s.ascent[String(n)])} m` : ''}</p>
              <IosButton className="mt-4 w-full" kind="gray" tint={TINT} onClick={() => navigate(`/deepcover-ascent-${n === 0 ? 'unlimited' : n}`)}>{t('Start')} · {n === 0 ? '∞' : t('{n} cases', { n })}</IosButton>
            </>
          ) : (
            <>
              <p className="mt-2 text-[15px] leading-5" style={{ color: IOS.label2 }}>🔒 {t('Ascent is for invited players. Ask the admin for an access code.')}</p>
              <motion.form className="mt-3 flex gap-2" animate={{ x: codeShake ? [0, -8, 7, -4, 0] : 0 }} transition={{ duration: 0.4 }} onSubmit={(e) => { e.preventDefault(); unlock(); }}>
                <input id="dc-code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={64} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder={t('access code')} aria-label={t('access code')} className="h-11 min-w-0 flex-1 rounded-[10px] px-3 text-[17px] outline-none" style={{ background: IOS.fill, color: IOS.label }} />
                <IosButton submit size="large" kind="gray" tint={TINT} disabled={!code.trim() || trying} className="!h-11 !rounded-[10px] !px-4">{trying ? '…' : t('Open')}</IosButton>
              </motion.form>
              {codeMsg && <div className="mt-2 text-[13px]" style={{ color: '#ff6961' }}>{codeMsg}</div>}
            </>
          )}
        </motion.section>
          </div>
        </div>
      </IosPage>

      <AnimatePresence>
        {joining && (
          <Sheet open onClose={() => setJoining(false)} title={t('Join a room')}>
            <form onSubmit={(e) => { e.preventDefault(); join(); }}>
              <input id="dc-room-code" value={roomCode} onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCDE" aria-label={t('Room code')} className="h-[56px] w-full rounded-[12px] text-center text-[28px] font-bold tracking-[0.3em] outline-none" style={{ background: IOS.fill, color: IOS.label, fontFamily: IOS.rounded }} />
              <p className="mt-2 text-center text-[13px]" style={{ color: IOS.label2 }}>{t('Ask the host for the code on their screen.')}</p>
              <IosButton id="dc-join-go" submit className="mt-4 w-full" tint={TINT} ink={INK} disabled={roomCode.length < 4 || busy === 'join'}>{busy === 'join' ? t('Joining…') : t('Join')}</IosButton>
            </form>
          </Sheet>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {how && (
          <Sheet open onClose={() => setHow(false)} title={t('How to play')}>
            <div className="space-y-3 text-[15px] leading-5" style={{ color: IOS.label2 }}>
              <p>{t('Each case names a category. Give one answer: the fewer people who would say it, the higher Luna flies.')}</p>
              <div className="grid grid-cols-3 gap-2 text-center text-[13px]">
                {([1, 2, 3, 4, 5] as Tier[]).map((tr) => <div key={tr} className="rounded-[10px] py-2" style={{ background: IOS.fill2, color: TIER_GLOW[tr] }}>{TIER_LABEL[tr]}<div style={{ color: IOS.label2 }}>+{RISE[tr]} m</div></div>)}
                <div className="rounded-[10px] py-2" style={{ background: IOS.fill2, color: SECRET_GLOW }}>???<div style={{ color: IOS.label2 }}>+? m</div></div>
              </div>
              <p>{t('The moon changes as the cases go by: red by the 7th, glitching by the 10th, cracking by the 15th, broken by the 20th.')}</p>
              <p>{t('Not in the files? You have {n} tries per case.', { n: TRIES })} {t('Each case gives you {n} seconds. When time runs out, the case counts as unanswered.', { n: ANSWER_TIME })}</p>
              <IosButton className="mt-2 w-full" tint={TINT} ink={INK} onClick={() => setHow(false)}>{t('Got it')}</IosButton>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}

// ------------------------------------------------------------------ a flight
export const ISSUE_TEXT: Record<NonNullable<ReturnType<typeof checkIssue>>, string> = {
  offline: 'The AI checker could not be reached. Check your connection, and open the game at nightfalls.my.id. Your try was not used.',
  busy: 'The AI checker is busy or has used today’s checks. Wait a moment and try again. Your try was not used.',
  error: 'The AI checker had a problem. Try again. Your try was not used.',
  locked: 'Ascent needs an access code for the AI checker. Your try was not used.'
};
const LUNA_LINES = ['luna_1', 'luna_2', 'luna_3', 'luna_4', 'luna_5', 'luna_secret', 'luna_miss'] as const;
/** A Daily opens on a lobby first: my banner (frame, name, my Luna under it and my highest Daily) beside today's seven
 *  sealed cases, and a big Fly. Ascent goes straight up. */
export function DeepCoverRun({ run }: { run: Run }) {
  const [lobby, setLobby] = useState(() => run.mode === 'daily' && !saveOf().daily[todayKey()]);
  if (lobby) return <DailyLobby onFly={() => setLobby(false)} />;
  return <DeepCoverFlight run={run} />;
}

function DailyLobby({ onFly }: { onFly: () => void }) {
  const prefs = usePrefs();
  const today = todayKey();
  const s = saveOf();
  // my highest Daily, and how that day's seven cases went
  const top = Object.values(s.daily).reduce<{ depth: number; tiers: number[] } | null>((b, d) => (d && (!b || d.depth > b.depth) ? d : b), null);
  const best = Math.max(s.best, top?.depth ?? 0);
  const skin = lunaSkin();
  const GOLD = 'linear-gradient(180deg, #fff1c2, #d8a84a 40%, #8a5a1a 75%, #f2d48a)';
  const notch = 'polygon(0 0, 100% 0, 100% 90%, 50% 100%, 0 90%)';
  return (
    <div className="relative min-h-full overflow-hidden" style={{ color: MOONLIGHT, background: skyFor(0, 0) }}>
      <Stars n={28} />
      <IosPage wide>
        <NavBar back="/deepcover" backLabel="Deep Cover" tint="#9db8ff" title={`${t('Daily')} · ${dateLabel(today)}`} />
        <div className="mx-auto mt-2 flex max-w-[860px] items-start gap-4 sm:gap-6">
          {/* my banner: a pennant in gold, my frame and name, my Luna under them, my highest Daily */}
          <div className="w-[46%] max-w-[230px] shrink-0" style={{ clipPath: notch, background: GOLD, padding: 2.5 }}>
            <div className="flex flex-col items-center px-3 pb-12 pt-4" style={{ clipPath: notch, background: 'linear-gradient(180deg, #1c2350 0%, #121638 55%, #0a0c22 100%)' }}>
              <svg width="34" height="14" viewBox="0 0 34 14" aria-hidden><path d="M17 1 L20 7 L17 13 L14 7 Z" fill="#f2d48a" /><path d="M2 7 H12 M22 7 H32" stroke="#f2d48a" strokeWidth="1" opacity="0.7" /></svg>
              <div className="mt-2"><Avatar index={prefs.avatar} photo={prefs.photo} frame={myFrame()} size={76} ring={false} /></div>
              <div className="mt-3 max-w-full truncate text-[17px] font-semibold" style={{ fontFamily: IOS.display }}>{prefs.name || t('Player')}</div>
              <div className="my-3 h-px w-3/4" style={{ background: 'linear-gradient(90deg, transparent, #f2d48a, transparent)' }} />
              <div style={{ width: 92, height: 92 }}><Luna skin={skin} size={92} /></div>
              <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: '#f2d48a' }}>{t('Highest Daily')}</div>
              {best > 0 ? (
                <>
                  <div className="mt-1 text-[24px] font-bold tabular-nums tracking-[-0.02em]">{fmt(best)} m</div>
                  <div className="text-[12px]" style={{ color: IOS.label2 }}>{zoneOf(best).name}</div>
                  {top && <div className="mt-1 text-[14px] tracking-[0.1em]">{moonsOf(top.tiers)}</div>}
                </>
              ) : <div className="mt-1 text-[13px]" style={{ color: IOS.label2 }}>{t('No Daily flown yet')}</div>}
            </div>
          </div>
          {/* today's seven cases, sealed until she flies, and the red moon at the end */}
          <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 8 }, (_, k) => (
              <div key={k} className="flex aspect-[3/4] flex-col items-center justify-center rounded-[14px]" style={{ background: k < 7 ? 'linear-gradient(180deg, rgba(60,80,170,0.38), rgba(20,26,70,0.55))' : 'radial-gradient(circle at 50% 40%, rgba(255,90,90,0.35), rgba(40,10,24,0.6))', boxShadow: `0 0 0 1px ${k < 7 ? 'rgba(157,184,255,0.22)' : 'rgba(255,120,120,0.35)'} inset` }}>
                {k < 7 ? (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center rounded-[8px] text-[24px] font-bold" style={{ background: 'rgba(6,8,26,0.7)', color: '#9db8ff', boxShadow: '0 0 0 1px rgba(157,184,255,0.35) inset' }}>?</div>
                    <div className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: IOS.label2 }}>{k + 1} / 7</div>
                  </>
                ) : (
                  <>
                    <div className="h-11 w-11 rounded-full" style={{ background: 'radial-gradient(circle at 38% 34%, #ffd0c0, #e0504a 60%, #7a1420)', boxShadow: '0 0 18px rgba(255,90,80,0.55)' }} />
                    <div className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: '#ffb0a8' }}>{t('Red moon')}</div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center pb-10">
          <button id="dc-lobby-fly" type="button" onClick={() => { sfx.click(); onFly(); }} className="min-w-[220px] rounded-full px-10 py-4 text-[22px] font-bold tracking-[0.04em]" style={{ background: 'linear-gradient(180deg, #fff6d8, #f2c45a 55%, #d8962a)', color: '#2a1a04', boxShadow: '0 0 0 2px #fff3c4 inset, 0 8px 24px rgba(242,196,90,0.35)', fontFamily: IOS.display }}>{t('Fly')} ↑</button>
          <p className="mt-3 max-w-[22rem] text-center text-[14px]" style={{ color: IOS.label2 }}>{t('The same for everyone today. Reach the red moon.')}</p>
        </div>
      </IosPage>
    </div>
  );
}

function DeepCoverFlight({ run }: { run: Run }) {
  // Luna's voice is fetched and decoded before the first answer, so her reaction comes at once
  useEffect(() => { preloadVoice([...LUNA_LINES]); }, []);
  usePrefs();
  const today = todayKey();
  const endless = run.mode === 'ascent' && run.n === 0;
  const total = run.mode === 'daily' ? 7 : run.n;
  const [seed, setSeed] = useState(0);
  const cases = useMemo(() => (run.mode === 'daily' ? dailyCases(today) : endless ? endlessCases(400, Math.random, loadSeen()) : randomCases(Math.random, run.n, loadSeen())), [seed]);
  const [picks, setPicks] = useState<(Answer | null)[]>([]);
  /** what the player actually typed for each case (the board re-checks these) */
  const typed = useRef<(string | null)[]>([]);
  const [placed, setPlaced] = useState<Placed | null | 'pending'>(null);
  const [guess, setGuess] = useState('');
  const [miss, setMiss] = useState(0);
  const [shake, setShake] = useState(0);
  const [reveal, setReveal] = useState<Answer | null | undefined>(undefined);
  const [flash, setFlash] = useState(0);
  const [climb, setClimb] = useState(0);
  const [zoneBanner, setZoneBanner] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [lunaY, setLunaY] = useState(0);
  const [tilt, setTilt] = useState(0);
  const [flight, setFlight] = useState({ n: 0, dur: 1 });
  const skin = lunaSkin();
  const calm = useCalm();
  /** Luna's own moves: idle wanders and dances, and reactions to what happens in the case */
  const act = useAnimationControls();
  const idleN = useIdleShow(!finished);
  const [showN, setShowN] = useState(0);
  const [roaming, setRoaming] = useState(false);
  const caseRef = useRef<HTMLDivElement>(null);
  const [caseBottom, setCaseBottom] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alt = useMotionValue(0);
  const shownAlt = useTransform(alt, (a) => `${fmt(a)} m`);
  const height = picks.reduce((a, p) => a + (p ? depthOf(p) : 0), 0);
  const i = picks.length - (reveal !== undefined ? 1 : 0);
  const c: Case | undefined = cases[i];
  const done = picks.length;
  const [vh, setVh] = useState(typeof window !== 'undefined' ? window.innerHeight : 800);
  useEffect(() => { const f = () => setVh(window.innerHeight); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  useEffect(() => { if (run.mode === 'daily' && saveOf().daily[today]) navigate('/deepcover'); }, []);
  // Ascent without an access code: back to the hub, where the code is asked for
  useEffect(() => { if (run.mode === 'ascent' && !accessCode()) { toast(t('Ascent needs an access code from the admin.'), 'info'); navigate('/deepcover'); } }, []);
  useEffect(() => { if (reveal === undefined) setTimeout(() => input.current?.focus(), 300); }, [i, reveal]);
  // every case shown counts towards the history, the Daily's too
  useEffect(() => { if (c && !finished) recordSeen(c.id); }, [i, seed]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  /** Fly up by `rise` metres: a hop for a small one, a long climb with streaming stars for a big one. */
  const fly = (from: number, rise: number) => {
    const to = from + rise;
    const dur = rise <= 10 ? 1.3 : Math.min(3, 1.3 + Math.log10(rise) * 0.55);
    setClimb(rise >= 100 ? Math.max(0.9, Math.min(3, rise / 250)) : 0.7);
    setLunaY(-Math.min(170, 90 + Math.log10(rise + 1) * 26));
    setTilt(skin?.fx === 'kitsune' ? 0 : skin?.fx === 'owl' ? -3 : rise >= 250 ? -8 : -5);
    setFlight((f) => ({ n: f.n + 1, dur }));
    // in Silent Night, Luna flies a happy corkscrew, a second loop from C4
    if (skin?.fx === 'xmas' && !calm) act.start({ rotate: [0, snLevel('dc') >= 4 ? 720 : 360], transition: { duration: dur * 0.85, ease: [0.4, 0, 0.2, 1] } });
    // the battle-pass Lunas each go up their own way: the thief swings up on her line, the fox turns her face to the
    // moon and surges straight up with her nine tails fanned beneath her, the coin
    // bounces up a step at a time, the robot goes straight up like a rocket with a shudder at lift-off
    if (!calm && hasPassFx(skin)) {
      const d = dur * 0.85;
      if (skin!.fx === 'thief') act.start({ x: [0, -26, 22, -12, 0], rotate: [0, -20, 18, -8, 0], transition: { duration: d, ease: 'easeInOut' } });
      else if (skin!.fx === 'kitsune') act.start({ y: [0, 8, -16, -6, -12, 0], scale: [1, 0.94, 1.07, 1, 1.03, 1], transition: { duration: d, ease: 'easeOut', times: [0, 0.12, 0.35, 0.6, 0.8, 1] } });
      else if (skin!.fx === 'token') act.start({ y: [0, 10, -14, 4, -10, 2, 0], scale: [1, 1.1, 0.92, 1.06, 0.95, 1, 1], transition: { duration: d, ease: 'easeOut' } });
      else if (skin!.fx === 'robo') act.start({ x: [0, -2, 2, -2, 2, 0, 0], scale: [1, 0.94, 1.08, 1, 1, 1, 1], transition: { duration: d, times: [0, 0.05, 0.1, 0.15, 0.2, 0.3, 1] } });
    }
    // the Sky Voyage and Dandelion Breeze Mythicals: the balloon rises steadily with a gentle sway, the kite swoops up
    // on a gust, the dandelion drifts up like a seed on the wind, the hummingbird darts up in quick hops
    if (!calm && (skin?.fx === 'balloon' || skin?.fx === 'kite' || skin?.fx === 'dandelion' || skin?.fx === 'humming')) {
      const d = dur * 0.85;
      if (skin.fx === 'balloon') act.start({ y: [0, 4, -6, -10, -4, 0], rotate: [0, -3, 3, -2, 1, 0], transition: { duration: d, ease: 'easeInOut' } });
      else if (skin.fx === 'kite') act.start({ x: [0, -20, 16, -8, 0], rotate: [0, -18, 14, -5, 0], transition: { duration: d, ease: 'easeInOut' } });
      else if (skin.fx === 'dandelion') act.start({ x: [0, 10, -8, 6, 0], rotate: [0, 6, -5, 3, 0], transition: { duration: d, ease: 'easeInOut' } });
      else act.start({ y: [0, -10, -4, -14, -6, 0], x: [0, 4, -2, 3, 0, 0], transition: { duration: d, ease: 'easeOut' } });
    }
    setTimeout(() => { setLunaY(0); setTilt(0); }, dur * 800);
    setTimeout(() => setClimb(0), dur * 1000);
    animate(alt, to, { duration: dur, ease: [0.3, 0, 0.2, 1] });
    if (Math.floor(to / 1000) > Math.floor(from / 1000)) {
      setTimeout(() => { setZoneBanner(zoneOf(to).name); sfx.notify(); }, dur * 700);
      setTimeout(() => setZoneBanner(null), dur * 700 + 2200);
    }
  };

  const finish = (all: (Answer | null)[]) => {
    const tot = all.reduce((a, p) => a + (p ? depthOf(p) : 0), 0);
    setFinished(true);
    candyForGame('dc');
    orangesForGame('dc'); datesForGame('dc');
    sfx.wishFanfare(tot >= 3000 ? 3 : 1);
    const s = saveOf();
    if (run.mode === 'daily') {
      if (s.daily[today]) return;
      const coins = snCoins('dc', dailyReward(tot));
      const typedNow = all.map((p, k) => (p ? typed.current[k] ?? p.name : null));
      setPrefs({ deepcover: { ...s, daily: { ...s.daily, [today]: { depth: tot, picks: all.map((p) => p?.name ?? null), tiers: all.map((p) => (!p ? 0 : p.mole ? 6 : p.tier)), typed: typedNow } }, best: Math.max(s.best, tot) }, coins: wallet().coins + coins });
      // onto today's board: the Worker scores the answers itself
      setPlaced('pending');
      const pr = getPrefs();
      submitDaily(today, boardId(pr), pr.name, typedNow).then((r) => {
        setPlaced(r);
        if (r) { const s2 = saveOf(); const d = s2.daily[today]; if (d) setPrefs({ deepcover: { ...s2, daily: { ...s2.daily, [today]: { ...d, placed: { rank: r.rank, total: r.total } } } } }); }
      });
      giveFates('luna', 1);
      setTimeout(() => toast(t('+{n} Stardust · +1 Shards of Luna', { n: coins }), 'success'), 900);
    } else {
      const key = String(run.n);
      setPrefs({ deepcover: { ...s, ascent: { ...s.ascent, [key]: Math.max(s.ascent[key] ?? 0, tot) } } });
      const shards = endless ? Math.floor(all.length / 10) : 1;
      if (shards > 0) { giveFates('luna', shards); setTimeout(() => toast(t('+{n} Shards of Luna', { n: shards }), 'success'), 900); }
    }
  };
  const advance = (all: (Answer | null)[]) => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (!endless && all.length >= total) { finish(all); return; }
    // the clock is reset in the same update that shows the next case, so it never starts at zero
    setGuess(''); setMiss(0); setLeft(ANSWER_TIME); setTimedOut(false); setReveal(undefined); sfx.whoosh();
  };
  const settle = (a: Answer | null, text?: string) => {
    typed.current = [...typed.current.slice(0, picks.length), a ? text ?? a.name : null];
    const all = [...picks, a];
    const before = height;
    setPicks(all);
    setReveal(a);
    if (a) fly(before, depthOf(a));
    timer.current = setTimeout(() => advance(all), a ? (a.mole ? 3400 : a.tier >= 4 ? 2800 : 2100) : 2000);
  };
  const [checking, setChecking] = useState(false);
  // 30 seconds a case: the clock starts when the case appears and runs through wrong guesses
  const [left, setLeft] = useState(ANSWER_TIME);
  const [timedOut, setTimedOut] = useState(false);
  const answering = !finished && reveal === undefined && !!c;
  // the clock stands still while the files are being checked, and runs on once the answer is back
  const checkingRef = useRef(false);
  checkingRef.current = checking;
  useEffect(() => {
    if (!answering) return;
    setLeft(ANSWER_TIME); setTimedOut(false);
    let last = Date.now(), remaining = ANSWER_TIME * 1000;
    const id = setInterval(() => {
      const now = Date.now();
      if (!checkingRef.current) remaining -= now - last;
      last = now;
      setLeft(Math.max(0, Math.ceil(remaining / 1000)));
    }, 250);
    return () => clearInterval(id);
  }, [answering, i, seed]);
  useEffect(() => {
    if (answering && left <= 0 && !checking) { setTimedOut(true); setGuess(''); sfx.error(); settle(null); }
  }, [left, checking, answering]);
  // idle: a wander round the sky, a little dance, and for a Mythical its own show, in turn
  useEffect(() => {
    if (!idleN || reveal !== undefined || finished) return;
    const seq = hasShow(skin) ? ['roam', 'show', 'dance'] : ['roam', 'dance'];
    const kind = calm ? 'show' : seq[(idleN - 1) % seq.length];
    if (kind === 'show') { if (hasShow(skin)) setShowN((x) => x + 1); return; }
    if (kind === 'roam') {
      const w = Math.min(window.innerWidth, 1100) * 0.33;
      setRoaming(true);
      act.start({ x: [0, -w, -w * 0.55, w, w * 0.7, 0], y: [0, -120, -30, -160, -60, 0], rotate: [0, -18, -6, 16, 6, 0], transition: { duration: 5.5, ease: 'easeInOut' } }).then(() => setRoaming(false));
    } else {
      act.start({ x: [0, -16, 16, -16, 16, 0, 0], y: [0, -12, 0, -12, 0, -26, 0], rotate: [0, -14, 14, -14, 14, 360, 360], scale: [1, 1.06, 1, 1.06, 1, 1.12, 1], transition: { duration: 3.6, ease: 'easeInOut' } });
    }
  }, [idleN]);
  // typing calls her back to her place
  useEffect(() => { if (guess) { setRoaming(false); act.start({ x: 0, y: 0, rotate: 0, scale: 1, transition: { duration: 0.35 } }); } }, [guess]);
  // a wrong answer makes her flinch; the last seconds make her jittery
  useEffect(() => { if (shake && !calm) act.start({ x: [0, -12, 10, -6, 0], rotate: [0, -14, 10, -6, 0], transition: { duration: 0.5 } }); }, [shake]);
  useEffect(() => { if (answering && left > 0 && left <= 5 && !calm) act.start({ x: [0, -3, 3, -2, 0], transition: { duration: 0.35 } }); }, [left]);
  // the battle-pass Lunas show it on their faces: a wince at a wrong guess, sweat in the last seconds, tears when the
  // light is lost and a daze when the clock runs out
  const [wince, setWince] = useState(false);
  useEffect(() => { if (!shake) return; setWince(true); const h = setTimeout(() => setWince(false), 1300); return () => clearTimeout(h); }, [shake]);
  const mood: LunaMood | undefined = !hasMoodFx(skin) ? undefined
    : reveal === null ? (timedOut ? 'late' : 'lost')
    : answering ? (wince ? 'miss' : left > 0 && left <= 5 ? 'hurry' : undefined) : undefined;
  // a rare answer gets a loop, the secret one a double spin
  useEffect(() => {
    if (!reveal || calm) return;
    if (reveal.mole) act.start({ rotate: [0, 720], scale: [1, 1.25, 1], transition: { duration: 1.4, ease: [0.22, 1, 0.36, 1] } });
    else if (reveal.tier >= 4) act.start({ rotate: [0, 360], transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } });
    else act.start({ y: [0, -14, 0], transition: { duration: 0.5 } });
  }, [reveal]);
  // keep Luna below the case text, whatever the screen's height
  useEffect(() => {
    const el = caseRef.current;
    if (!el) return;
    const measure = () => setCaseBottom(el.getBoundingClientRect().bottom);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [i, seed, finished, vh]);
  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!c || reveal !== undefined || !guess.trim() || checking) return;
    let a = match(c, guess);
    // not in the game's list: ask the checker (if one is set up); its verdict is shared by every player
    if (!a && remoteEnabled()) {
      setChecking(true);
      a = await checkRemote(c.id, c.q, guess.trim(), undefined, undefined, run.mode);
      setChecking(false);
      const issue = checkIssue();
      if (!a && issue) {
        // the checker did not answer: not a wrong answer, so no try is used up
        setShake((x) => x + 1);
        toast(t(ISSUE_TEXT[issue]), 'warn', 6000);
        return;
      }
    }
    if (!a) {
      const m = miss + 1;
      setMiss(m); setShake((x) => x + 1); setGuess(''); input.current?.focus();
      sfx.nomatch();
      if (m >= TRIES) { sfx.error(); say('luna_miss'); settle(null); }
      return;
    }
    if (a.mole) { setFlash((x) => x + 1); sfx.jackpot(); } else if (a.tier >= 4) sfx.success(); else if (a.tier >= 2) sfx.match(); else sfx.pop();
    say(a.mole ? 'luna_secret' : (`luna_${a.tier}` as 'luna_1'));
    settle(a, guess.trim());
  };
  const again = () => { typed.current = []; setSeed((x) => x + 1); setPicks([]); setGuess(''); setMiss(0); setLeft(ANSWER_TIME); setTimedOut(false); setReveal(undefined); setFinished(false); alt.set(0); };

  const m = moonState(done);
  const label = run.mode === 'daily' ? `${t('Daily')} · ${dateLabel(today)}` : endless ? `${t('Ascent')} · ∞` : `${t('Ascent')} · ${run.n}`;
  if (finished) return <Results height={height} picks={picks} cases={cases.slice(0, picks.length)} run={run} label={label} onAgain={again} placed={placed} />;
  if (!c) return null;
  const glow = reveal ? (reveal.mole ? SECRET_GLOW : TIER_GLOW[reveal.tier]) : GLOW;
  const moonSize = Math.min(190, 70 + done * 7, Math.max(56, vh * 0.15));
  // Luna hovers two-thirds down, lower if the case needs the room, never so low her height reading falls off
  const lunaTop = Math.min(vh - 95, Math.max(vh * LUNA_Y, caseBottom + 64));
  return (
    <div className="relative h-[100dvh] overflow-hidden" style={{ color: MOONLIGHT, background: skyFor(height, m.red), transition: 'background 1.2s' }} onClick={() => { if (reveal !== undefined) advance(picks); }}>
      <Stars n={30 + Math.min(40, Math.floor(height / 150))} alt={1} />
      <XmasM game="dc" z={5} />
      <StreamM speed={climb} />
      <CityM alt={alt} />
      <WorldM alt={alt} top={lunaTop} clipTop={caseBottom - 24} vh={vh} base={height - (reveal ? depthOf(reveal) : 0)} aiming={!finished} />

      {/* the moon, bigger and redder case by case */}
      <div className="pointer-events-none absolute left-1/2 top-[60px] -translate-x-1/2"><MoonM done={done} size={moonSize} flash={flash} /></div>
      {m.cycle > 0 && <div className="absolute left-1/2 top-[44px] -translate-x-1/2 text-[9px] uppercase tracking-[0.4em]" style={{ fontFamily: MONO, color: '#ff8a8a' }}>{t('Moon {n}', { n: m.cycle + 1 })}</div>}

      {/* the bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 pt-3">
        <BackBtn to="/deepcover" />
        <div className="flex-1 truncate text-center text-[10px] uppercase tracking-[0.35em]" style={{ fontFamily: MONO, color: PALE }}>{label}</div>
        {endless ? <button type="button" onClick={(e) => { e.stopPropagation(); sfx.click(); finish(picks); }} className="rounded-full px-3 py-1.5 text-[10px] uppercase tracking-[0.25em]" style={{ fontFamily: MONO, color: PALE, boxShadow: 'inset 0 0 0 1px rgba(185,196,216,0.3)' }}>{t('Land')}</button> : <div className="w-9" />}
      </div>

      {/* the case */}
      <div ref={caseRef} className="absolute inset-x-0 z-10 px-6 text-center" style={{ top: 60 + moonSize + 22 }}>
        <div className="text-[10px] uppercase tracking-[0.45em]" style={{ fontFamily: MONO, color: DIM }}>{t('Case {n}', { n: i + 1 })}{!endless ? ` / ${total}` : ''}</div>
        {reveal === undefined && (
          <div data-clock={left} className="mx-auto mt-2 flex max-w-[12rem] items-center gap-2" aria-label={t('{n} seconds left', { n: left })}>
            <div className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: 'rgba(185,196,216,0.18)' }}>
              <div className="h-full rounded-full" style={{ width: `${(left / ANSWER_TIME) * 100}%`, background: left <= 10 ? '#ff6a7a' : GLOW, transition: 'width 0.25s linear, background 0.3s' }} />
            </div>
            <span className="w-7 text-right text-[11px] tabular-nums" style={{ fontFamily: MONO, color: checking ? GLOW : left <= 10 ? '#ff8a96' : PALE }}>{checking ? '⏸' : left}</span>
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div key={`${seed}-${i}`} data-q initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.5 }} className="mx-auto mt-2 max-w-[22rem] text-[clamp(1.4rem,6.4vw,2.1rem)] leading-tight" style={{ fontFamily: SERIF, textShadow: '0 0 20px rgba(0,0,0,0.6)' }}>{c.q}</motion.div>
        </AnimatePresence>
        <div className="mt-4 min-h-[7.5rem]">
          {reveal === undefined ? (
            <motion.form key="f" onSubmit={submit} animate={{ x: shake === 0 ? 0 : shake % 2 ? [0, -10, 9, -6, 3, 0] : [0, 10, -9, 6, -3, 0] }} transition={{ duration: 0.4 }} className="mx-auto max-w-xs" onClick={(e) => e.stopPropagation()}>
              <input ref={input} value={guess} disabled={checking} onChange={(e) => setGuess(e.target.value)} maxLength={40} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="go" placeholder={t('type an answer')} className="w-full rounded-none border-0 border-b bg-transparent pb-2 text-center text-[22px] italic outline-none ring-0 placeholder:not-italic placeholder:opacity-40 focus:outline-none focus:ring-0" style={{ fontFamily: SERIF, color: MOONLIGHT, borderColor: 'rgba(185,196,216,0.35)', outline: 'none', boxShadow: 'none' }} />
              {checking ? <FileCheck answer={guess.trim()} tint={GLOW} /> : (
                <>
                  <div className="mt-2 text-[10px] uppercase tracking-[0.3em]" style={{ fontFamily: MONO, color: miss ? '#e3a3b0' : DIM }}>{miss ? `${t('not in the files')} · ${t('{n} left', { n: TRIES - miss })}` : t('press enter to fly')}</div>
                  <Pill submit disabled={!guess.trim()} className="mt-3 !py-2.5">{t('Fly')} ↑</Pill>
                </>
              )}
            </motion.form>
          ) : (
            <motion.div data-reveal={reveal ? depthOf(reveal) : 0} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {reveal ? (
                <>
                  <div className="text-[clamp(1.6rem,7.5vw,2.3rem)] italic" style={{ fontFamily: SERIF, color: glow, textShadow: `0 0 ${12 + (reveal.mole ? 30 : reveal.tier * 5)}px ${glow}` }}>{reveal.name}</div>
                  <div data-tier className="mt-1 text-[11px] uppercase tracking-[0.45em]" style={{ fontFamily: MONO, color: glow }}>{reveal.mole ? SECRET_LABEL : TIER_LABEL[reveal.tier]}</div>
                </>
              ) : (
                <div className="text-[20px] italic" style={{ fontFamily: SERIF, color: '#e3a3b0' }}>{timedOut ? t('Time ran out.') : t('Luna lost the light.')}</div>
              )}
              <div className="mt-4 text-[9px] uppercase tracking-[0.45em]" style={{ fontFamily: MONO, color: DIM }}>{t('tap to continue')}</div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Luna, and the height she has reached */}
      <motion.div className="pointer-events-none absolute left-1/2 z-10" style={{ top: lunaTop, x: '-50%', y: '-50%' }} animate={{ y: `calc(-50% + ${lunaY}px)`, rotate: tilt }} transition={{ type: 'spring', stiffness: 60, damping: 12 }}>
        {reveal?.mole && <motion.div className="absolute left-1/2 w-56 -translate-x-1/2" style={{ bottom: '30%', height: '130vh', background: `linear-gradient(180deg, transparent, ${SECRET_GLOW}33 35%, ${SECRET_GLOW}99 92%, transparent)`, clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent)', maskImage: 'linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent)', transformOrigin: '50% 100%' }} initial={{ opacity: 0, scaleX: 0.3 }} animate={{ opacity: [0, 1, 0], scaleX: [0.3, 1, 0.8] }} transition={{ duration: 2.6, ease: 'easeOut' }} />}
        <motion.div animate={act}>
        <motion.div className={reveal === null ? '' : 'nf-bob6'} animate={reveal === null ? { x: [0, -8, 7, -5, 0], y: [0, 14, 6, 0] } : { x: 0, y: 0 }} transition={{ duration: reveal === null ? 0.9 : 0.3 }}>
          <TrailM skin={skin} run={flight.n} dur={flight.dur} calm={calm} />
          <ConsM id={getPrefs().lunaSkin} size={92} />
          <LunaM skin={skin} size={92} idle={showN} flying={climb > 0 || roaming} rising={climb > 0} mood={climb > 0 ? undefined : mood} beat={climb || roaming ? (skin?.fx === 'owl' ? 0.9 : 0.16) : left <= 5 && reveal === undefined ? 0.2 : reveal === undefined ? 0.55 : 0.32} />
        </motion.div>
        </motion.div>
      </motion.div>
      <div className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 text-center" style={{ top: lunaTop + 50 }}>
        <motion.div data-alt className="rounded-md px-2 text-[20px] tracking-[0.08em]" style={{ fontFamily: MONO, color: GLOW, textShadow: '0 0 12px rgba(207,227,255,0.5)', background: 'rgba(6,7,18,0.6)' }}>{shownAlt}</motion.div>
        <div className="whitespace-nowrap text-[9px] uppercase tracking-[0.4em]" style={{ fontFamily: MONO, color: DIM }}>{zoneOf(height).name}</div>
        <AnimatePresence>{reveal && <motion.div key={done} className="absolute left-1/2 top-[-118px] -translate-x-1/2 whitespace-nowrap text-[18px]" style={{ fontFamily: MONO, color: glow }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: [0, 1, 1, 0], y: [30, 0, -20, -40] }} transition={{ duration: 2 }}>+{fmt(depthOf(reveal))} m</motion.div>}</AnimatePresence>
      </div>

      {/* crossing into a new stretch of sky */}
      <AnimatePresence>
        {zoneBanner && (
          <motion.div className="pointer-events-none absolute inset-x-0 top-[44%] z-30 py-3 text-center" style={{ background: 'linear-gradient(90deg, transparent, rgba(6,7,18,0.75) 25%, rgba(6,7,18,0.75) 75%, transparent)' }} initial={{ opacity: 0, scale: 1.15 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
            <div className="text-[10px] uppercase tracking-[0.4em]" style={{ fontFamily: MONO, color: PALE }}>{t('now entering')}</div>
            <div className="mt-1 text-[26px] italic" style={{ fontFamily: SERIF, textShadow: '0 0 20px rgba(207,227,255,0.6)' }}>{zoneBanner}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Results({ height, picks, cases, run, label, onAgain, placed }: { height: number; picks: (Answer | null)[]; cases: Case[]; run: Run; label: string; onAgain: () => void; placed?: Placed | null | 'pending' }) {
  const z = zoneOf(height);
  const share = shareText(todayKey(), picks, height, z.name);
  const copy = async () => { try { await navigator.clipboard.writeText(share); toast(t('Copied!'), 'success'); } catch { toast(share, 'info'); } };
  const m = moonState(picks.length);
  return (
    <div className="relative min-h-full overflow-hidden pb-12" style={{ color: MOONLIGHT, background: skyFor(height, m.red) }}>
      <Stars n={40} alt={1} />
      <div className="relative mx-auto max-w-md px-6 pt-4 text-center">
        <div className="flex items-center gap-3"><BackBtn to="/deepcover" /><div className="flex-1 text-[10px] uppercase tracking-[0.35em]" style={{ fontFamily: MONO, color: PALE }}>{label}</div><div className="w-9" /></div>
        {/* Luna against the moon she reached */}
        <div className="relative mx-auto mt-6 flex h-[220px] w-[220px] items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center"><Moon done={picks.length} size={200} flash={0} /></div>
          <motion.div initial={{ y: 160, opacity: 0, scale: 0.6 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 60, damping: 12, delay: 0.3 }}><Luna skin={lunaSkin()} size={110} style={{ filter: 'brightness(0.15) drop-shadow(0 0 1px rgba(255,255,255,0.6))' }} /></motion.div>
        </div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
          <div className="mt-4 text-[10px] uppercase tracking-[0.45em]" style={{ fontFamily: MONO, color: DIM }}>{t('Luna reached')}</div>
          <div className="mt-1 text-[clamp(3rem,15vw,4.6rem)] leading-none" style={{ fontFamily: SERIF, textShadow: '0 0 30px rgba(207,227,255,0.35)' }}>{fmt(height)} m</div>
          <div className="mt-2 text-[20px] italic" style={{ fontFamily: SERIF, color: PALE }}>{z.icon} {z.name}</div>
          <div className="mt-4 text-[26px] tracking-[0.15em]">{share.split('\n')[1]}</div>
          {run.mode === 'daily' && placed && (
            <motion.button data-placed type="button" onClick={() => { sfx.click(); navigate('/deepcover-board'); }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto mt-4 flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold" style={{ background: 'rgba(157,184,255,0.18)', color: GLOW, fontFamily: IOS.font }}>
              {placed === 'pending' ? t('Joining today’s board…') : placed.rank ? <>🏆 {t('#{rank} of {total} today', { rank: placed.rank, total: placed.total })} <span style={{ color: PALE }}>›</span></> : t('See today’s board')}
            </motion.button>
          )}
        </motion.div>
        <div className="mx-auto mt-6 max-w-sm space-y-2 text-left">
          {cases.map((c, k) => {
            const p = picks[k];
            return (
              <motion.div key={`${c.id}-${k}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 + Math.min(k, 12) * 0.06 }} className="flex items-baseline gap-3 border-b pb-2" style={{ borderColor: 'rgba(185,196,216,0.12)' }}>
                <span className="min-w-0 flex-1 truncate text-[13px]" style={{ fontFamily: SERIF, color: DIM }}>{c.q.replace(/^Sebutkan /, '')}</span>
                <span className="text-[15px] italic" style={{ fontFamily: SERIF, color: p ? (p.mole ? SECRET_GLOW : TIER_GLOW[p.tier]) : '#e3a3b0' }}>{p ? p.name : '—'}</span>
                <span className="w-16 text-right text-[12px]" style={{ fontFamily: MONO, color: GLOW }}>+{p ? fmt(depthOf(p)) : 0}</span>
              </motion.div>
            );
          })}
        </div>
        <div className="mt-8 flex justify-center gap-3">
          <Pill onClick={copy}>{t('Share')}</Pill>
          {run.mode === 'ascent' ? <Pill ghost onClick={onAgain}>{t('Again')}</Pill> : <Pill ghost onClick={() => navigate('/deepcover')}>{t('Done')}</Pill>}
        </div>
      </div>
    </div>
  );
}
