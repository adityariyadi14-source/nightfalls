import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useEffect, useSyncExternalStore } from 'react';
import { useSaverLevel } from '../lib/motion';
import { SovereignHalo, SovereignText } from './SovereignFx';

/* ============================================================ claiming a battle-pass reward
 * Three ways it can land, the Moon Heist way:
 *   loot     an ordinary reward (Stardust, shards, Fates, Moonstone): the haul tumbles out of a sack onto the screen,
 *            each piece popping in with a burst of moonlight. Claim all shows the whole haul at once.
 *   sovereign a Sovereign skin: the museum at night. Red lasers cross the screen, then snap off one by one, a
 *            spotlight drops on a pedestal, the glass case lifts and the skin rises in its court of light.
 *   finale   level 60: the big vault. Its dial spins and clicks, the door swings open, light floods out, gold rains,
 *            the Moon's Crown rises and the whole level-60 haul is laid out under it.
 * Battery saver: from Balanced up nothing moves (each scene shows its last frame, still); tap closes it at once. */

export interface Haul<R> { r: R; premium: boolean; level: number; sovereign: boolean }
export type RevealKind = 'loot' | 'sovereign' | 'finale';
interface Show<R> { kind: RevealKind; haul: Haul<R>[] }

let current: Show<unknown> | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
/** Show what was just claimed: the finale if level 60 is in it, the museum if a Sovereign skin is, else the loot. */
export function showPassReward<R>(haul: Haul<R>[]) {
  if (!haul.length) return;
  const kind: RevealKind = haul.some((h) => h.level === 60) ? 'finale' : haul.some((h) => h.sovereign) ? 'sovereign' : 'loot';
  current = { kind, haul };
  emit();
}
const close = () => { current = null; emit(); };
function useShow<R>() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current as Show<R> | null, () => current as Show<R> | null);
}

const GOLD = '#f2cf7e', ICE = '#9fd8ff', RED = '#ff2a4a';
const EASE = [0.16, 1, 0.3, 1] as const;

/** Put this once on the pass screen. `art` draws a reward, `label` names it. */
export function PassRewardHost<R>({ art, label, words, onSound }: { art: (r: R, size: number) => ReactNode; label: (r: R) => string; words: { tap: string; got: string; sovereign: string; finale: string; finaleSub: string; level: (n: number) => string }; onSound?: (k: RevealKind) => void }) {
  const show = useShow<R>();
  useEffect(() => { if (show) onSound?.(show.kind); }, [show, onSound]);
  return (
    <AnimatePresence>
      {show && (show.kind === 'loot'
        ? <Loot key="loot" haul={show.haul} art={art} label={label} words={words} />
        : show.kind === 'sovereign'
          ? <Museum key="museum" haul={show.haul} art={art} label={label} words={words} />
          : <Vault key="vault" haul={show.haul} art={art} label={label} words={words} />)}
    </AnimatePresence>
  );
}

type Props<R> = { haul: Haul<R>[]; art: (r: R, size: number) => ReactNode; label: (r: R) => string; words: { tap: string; got: string; sovereign: string; finale: string; finaleSub: string; level: (n: number) => string } };

function Shell({ children, bg, ms, still }: { children: ReactNode; bg: string; ms: number; still: boolean }) {
  useEffect(() => { const k = setTimeout(close, still ? Math.min(ms, 4000) : ms); return () => clearTimeout(k); }, [ms, still]);
  return (
    <motion.div data-pass-reward className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden px-5 text-center" style={{ background: bg }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={close}>
      {children}
    </motion.div>
  );
}

/** the haul laid out: up to 8 pieces, then "+n more" */
function HaulGrid<R>({ haul, art, label, still, delay, size = 56 }: { haul: Haul<R>[]; art: Props<R>['art']; label: Props<R>['label']; still: boolean; delay: number; size?: number }) {
  const shown = haul.slice(0, 8);
  return (
    <div className="relative mt-5 flex max-w-[440px] flex-wrap items-start justify-center gap-x-3 gap-y-4">
      {shown.map((h, i) => (
        <motion.div key={i} className="flex w-[84px] flex-col items-center gap-1.5" initial={still ? false : { opacity: 0, y: -60, scale: 0.3, rotate: (i % 2 ? 1 : -1) * 30 }} animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }} transition={{ delay: delay + i * 0.12, type: 'spring', stiffness: 380, damping: 18 }}>
          <span className="relative flex h-[68px] w-[68px] items-center justify-center rounded-[16px]" style={{ background: h.premium ? 'linear-gradient(180deg, rgba(242,207,126,0.2), rgba(242,207,126,0.04))' : 'linear-gradient(180deg, rgba(159,216,255,0.18), rgba(159,216,255,0.03))', boxShadow: `inset 0 0 0 1px ${h.premium ? 'rgba(242,207,126,0.55)' : 'rgba(159,216,255,0.4)'}` }}>
            {!still && <motion.span aria-hidden className="absolute inset-0 rounded-[16px]" style={{ boxShadow: `0 0 0 2px ${h.premium ? GOLD : ICE}` }} initial={{ opacity: 1, scale: 1 }} animate={{ opacity: 0, scale: 1.6 }} transition={{ delay: delay + i * 0.12 + 0.15, duration: 0.7, ease: EASE }} />}
            {art(h.r, size * 0.72)}
          </span>
          <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-white/85">{label(h.r)}</span>
          <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: h.premium ? GOLD : ICE }}>Lv {h.level}</span>
        </motion.div>
      ))}
      {haul.length > shown.length && <div className="flex h-[68px] w-[84px] items-center justify-center text-[15px] font-bold text-white/70">+{haul.length - shown.length}</div>}
    </div>
  );
}

/** moonlit sparks bursting out of one point */
function Burst({ n, color, still, delay = 0, dist = 150 }: { n: number; color: string; still: boolean; delay?: number; dist?: number }) {
  if (still) return null;
  return (
    <>
      {Array.from({ length: n }, (_, k) => {
        const a = (k / n) * Math.PI * 2 + (k % 3) * 0.2, d = dist * (0.6 + ((k * 37) % 10) / 22);
        return <motion.span key={k} aria-hidden className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full" style={{ background: k % 3 ? color : '#fff', boxShadow: `0 0 8px ${color}` }} initial={{ x: 0, y: 0, opacity: 1, scale: 1 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 0.3 }} transition={{ delay, duration: 0.9 + (k % 4) * 0.15, ease: EASE }} />;
      })}
    </>
  );
}

/** coins raining down */
function CoinRain({ n, still, delay }: { n: number; still: boolean; delay: number }) {
  if (still) return null;
  return (
    <>
      {Array.from({ length: n }, (_, k) => (
        <motion.span key={k} aria-hidden className="absolute top-0 rounded-full" style={{ left: `${(k * 37 + 5) % 100}%`, width: k % 3 ? 12 : 16, height: k % 3 ? 12 : 16, background: k % 5 === 0 ? 'radial-gradient(circle at 35% 30%, #eaf6ff, #9fd8ff 60%, #3a6a9a)' : 'radial-gradient(circle at 35% 30%, #fff6dc, #e8c27a 55%, #8a5a14)', boxShadow: 'inset 0 0 0 1.5px rgba(90,60,10,0.5)' }}
          initial={{ y: -40, opacity: 0, rotateY: 0 }} animate={{ y: '110vh', opacity: [0, 1, 1, 0.8], rotateY: 720 }} transition={{ delay: delay + (k % 11) * 0.13, duration: 2.6 + (k % 5) * 0.4, ease: 'easeIn' }} />
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- loot */
function Loot<R>({ haul, art, label, words }: Props<R>) {
  const still = useSaverLevel() >= 3;
  const one = haul.length === 1;
  return (
    <Shell bg="radial-gradient(60% 45% at 50% 45%, rgba(40,52,96,0.96), rgba(5,6,14,0.96) 75%)" ms={one ? 2600 : 3600} still={still}>
      <div className="relative">
        {/* the sack, tipped open */}
        <motion.svg viewBox="-40 -40 80 80" width={96} height={96} className="mx-auto" initial={still ? false : { y: -120, rotate: -20, opacity: 0 }} animate={{ y: 0, rotate: [0, 0, 18, 0], opacity: 1 }} transition={{ duration: 0.9, times: [0, 0.5, 0.75, 1], ease: EASE }} aria-hidden>
          <path d="M-22 -6 Q-30 30 0 32 Q30 30 22 -6 Q12 -14 0 -14 Q-12 -14 -22 -6 Z" fill="#3a2a1a" stroke="#1a1008" strokeWidth="2" />
          <path d="M-12 -14 Q-14 -24 -6 -26 L6 -26 Q14 -24 12 -14" fill="#4a3624" stroke="#1a1008" strokeWidth="2" />
          <path d="M-12 -16 Q0 -10 12 -16" fill="none" stroke={GOLD} strokeWidth="2.5" />
          <path d="M6 6 A9 9 0 1 0 6 22 A7 7 0 1 1 6 6 Z" fill={GOLD} opacity="0.9" />
        </motion.svg>
        <Burst n={18} color={ICE} still={still} delay={0.55} />
      </div>
      <motion.div className="relative mt-3 text-[11px] font-bold uppercase tracking-[0.35em]" style={{ color: GOLD }} initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>{words.got}</motion.div>
      <HaulGrid haul={haul} art={art} label={label} still={still} delay={0.6} size={one ? 72 : 56} />
      <motion.div className="relative mt-6 text-[10px] uppercase tracking-[0.3em] text-white/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: still ? 0 : 1.2 }}>{words.tap}</motion.div>
    </Shell>
  );
}

/* ---------------------------------------------------------------- the museum (a Sovereign skin) */
function Museum<R>({ haul, art, label, words }: Props<R>) {
  const still = useSaverLevel() >= 3;
  const star = haul.find((h) => h.sovereign) ?? haul[0];
  const rest = haul.filter((h) => h !== star);
  const T = still ? 0 : 1;
  return (
    <Shell bg="radial-gradient(70% 55% at 50% 40%, #1a1428, #050409 80%)" ms={7500} still={still}>
      {/* the lasers, snapping off one by one */}
      {!still && [14, 30, 46, 62, 78].map((top, i) => (
        <motion.span key={i} aria-hidden className="absolute -left-[10%] h-[2px] w-[120%]" style={{ top: `${top}%`, background: RED, boxShadow: `0 0 10px ${RED}, 0 0 2px #fff`, rotate: `${i % 2 ? -9 : 9}deg` }}
          initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: [0, 1, 1, 1, 0], scaleX: [0, 1, 1, 1, 1] }} transition={{ duration: 1.9 + i * 0.16, times: [0, 0.15, 0.6, 0.94, 1] }} />
      ))}
      {/* the spotlight */}
      <motion.div aria-hidden className="absolute left-1/2 top-0 h-[78%] w-[min(520px,120vw)]" style={{ x: '-50%', background: 'linear-gradient(180deg, rgba(255,242,196,0.32), rgba(255,242,196,0.06) 80%, transparent)', clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)' }} initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 * T, duration: 0.25 }} />
      <div className="relative flex flex-col items-center">
        <div className="relative flex h-[230px] w-[230px] items-end justify-center">
          {/* the skin rises out of the case */}
          <motion.div className="absolute left-1/2 top-1/2" style={{ x: '-50%', y: '-58%' }} initial={still ? false : { opacity: 0, y: '-30%', scale: 0.7 }} animate={{ opacity: 1, y: '-58%', scale: 1 }} transition={{ delay: 3.3 * T, duration: 1, ease: [0.22, 1.3, 0.36, 1] }}>
            <SovereignHalo size={130}>{art(star.r, 120)}</SovereignHalo>
          </motion.div>
          {/* the glass case, lifting away */}
          <motion.svg viewBox="0 0 120 120" width={190} height={190} className="absolute left-1/2 top-[6px]" style={{ x: '-50%' }} initial={still ? { opacity: 0 } : { y: 0, opacity: 1 }} animate={{ y: -260, opacity: 0 }} transition={{ delay: 2.8 * T, duration: 0.9, ease: 'easeIn' }} aria-hidden>
            <path d="M18 112 V34 Q18 8 60 8 Q102 8 102 34 V112" fill="rgba(200,230,255,0.08)" stroke="rgba(220,240,255,0.7)" strokeWidth="2" />
            <path d="M30 30 Q32 18 46 14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            <circle cx="60" cy="6" r="4" fill={GOLD} />
          </motion.svg>
          {/* the pedestal */}
          <svg viewBox="0 0 160 40" width={200} height={50} className="relative" aria-hidden>
            <rect x="20" y="0" width="120" height="8" rx="2" fill="#8a1a24" />
            <rect x="10" y="8" width="140" height="10" rx="2" fill="#d8d2c4" />
            <rect x="22" y="18" width="116" height="22" fill="#bdb6a6" />
            <rect x="10" y="18" width="140" height="3" fill="#9c9585" />
          </svg>
        </div>
        <Burst n={28} color={GOLD} still={still} delay={3.4} dist={190} />
        <motion.div className="relative mt-5 text-[11px] font-bold uppercase tracking-[0.4em]" style={{ color: GOLD }} initial={still ? false : { opacity: 0, letterSpacing: '1em' }} animate={{ opacity: 1, letterSpacing: '0.4em' }} transition={{ delay: 3.9 * T, duration: 0.8 }}>{words.sovereign} · Lv {star.level}</motion.div>
        <motion.div className="relative mt-2 max-w-[90vw] font-['Anton'] text-[clamp(1.9rem,8vw,3.4rem)] uppercase leading-none" style={{ filter: 'drop-shadow(0 0 22px rgba(242,207,126,0.55))' }} initial={still ? false : { opacity: 0, scale: 1.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 4.1 * T, duration: 0.6, ease: EASE }}>
          <SovereignText>{label(star.r)}</SovereignText>
        </motion.div>
        {rest.length > 0 && <HaulGrid haul={rest} art={art} label={label} still={still} delay={4.6 * T} size={44} />}
        <motion.div className="relative mt-6 text-[10px] uppercase tracking-[0.3em] text-white/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.8 * T }}>{words.tap}</motion.div>
      </div>
      <CoinRain n={22} still={still} delay={3.6} />
    </Shell>
  );
}

/* ---------------------------------------------------------------- the vault (level 60) */
function Vault<R>({ haul, art, label, words }: Props<R>) {
  const still = useSaverLevel() >= 3;
  const star = haul.find((h) => h.level === 60 && h.sovereign) ?? haul.find((h) => h.level === 60) ?? haul[0];
  const rest = haul.filter((h) => h !== star);
  const T = still ? 0 : 1;
  const R = 'min(36vmin, 170px)';
  return (
    <Shell bg="radial-gradient(70% 55% at 50% 42%, #141a30, #030409 80%)" ms={10000} still={still}>
      {/* light flooding out of the open door */}
      <motion.div aria-hidden className="absolute left-1/2 top-[38%] h-[170vmax] w-[170vmax]" style={{ x: '-50%', y: '-50%', background: 'repeating-conic-gradient(from 0deg, rgba(255,236,170,0.2) 0 4deg, transparent 4deg 12deg, rgba(159,216,255,0.12) 12deg 15deg, transparent 15deg 24deg)' }} initial={still ? false : { opacity: 0, rotate: 0 }} animate={still ? { opacity: 1 } : { opacity: 1, rotate: 90 }} transition={{ opacity: { delay: 3.2 * T, duration: 0.6 }, rotate: { delay: 3.2, duration: 30, ease: 'linear' } }} />
      <motion.div aria-hidden className="absolute left-1/2 top-[38%] h-[80vmin] w-[80vmin] rounded-full" style={{ x: '-50%', y: '-50%', background: 'radial-gradient(circle, rgba(255,242,196,0.75), rgba(159,216,255,0.3) 40%, transparent 70%)' }} initial={still ? false : { scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 3.1 * T, duration: 1, ease: EASE }} />
      <div className="relative flex flex-col items-center">
        <div className="relative flex items-center justify-center" style={{ width: `calc(${R} * 2)`, height: `calc(${R} * 2)` }}>
          {/* the crown rises behind the door */}
          <motion.div className="absolute" initial={still ? false : { opacity: 0, scale: 0.5, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 3.5 * T, duration: 1.1, ease: [0.22, 1.3, 0.36, 1] }}>
            <SovereignHalo size={150}>{art(star.r, 140)}</SovereignHalo>
          </motion.div>
          {/* the vault door: the dial spins and clicks, then the door swings open on its left hinge */}
          {!still && (
            <motion.svg viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full" style={{ transformOrigin: '0% 50%' }} initial={{ rotateY: 0, opacity: 1 }} animate={{ rotateY: -100, opacity: [1, 1, 0] }} transition={{ delay: 2.6, duration: 1, times: [0, 0.8, 1], ease: 'easeIn' }} aria-hidden>
              <defs>
                <radialGradient id="pv-steel" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#c9d2e4" /><stop offset="0.6" stopColor="#6e7890" /><stop offset="1" stopColor="#2e3446" /></radialGradient>
              </defs>
              <circle r="96" fill="url(#pv-steel)" stroke="#1a1e2a" strokeWidth="4" />
              <circle r="82" fill="none" stroke="#2e3446" strokeWidth="3" />
              {Array.from({ length: 16 }, (_, k) => <circle key={k} cx="0" cy="-89" r="3.2" fill="#e8c27a" stroke="#6a4410" transform={`rotate(${k * 22.5})`} />)}
              <motion.g initial={{ rotate: 0 }} animate={{ rotate: [0, -200, -200, 140, 140, -60, -60, 0] }} transition={{ duration: 2.3, times: [0, 0.22, 0.3, 0.55, 0.62, 0.82, 0.88, 1], ease: 'easeInOut' }}>
                <circle r="44" fill="#141a2e" stroke="#e8c27a" strokeWidth="3" />
                {Array.from({ length: 40 }, (_, k) => <path key={k} d={`M0 -41 V${k % 5 ? -37 : -32}`} stroke="#e8c27a" strokeWidth={k % 5 ? 1 : 2} transform={`rotate(${k * 9})`} />)}
                {Array.from({ length: 8 }, (_, k) => <circle key={k} cx={Math.sin((k / 8) * Math.PI * 2) * 22} cy={-Math.cos((k / 8) * Math.PI * 2) * 22} r="4.2" fill={k % 2 ? '#9fd8ff' : '#f2cf7e'} opacity="0.85" />)}
                <circle r="9" fill="#e8c27a" />
              </motion.g>
              <path d="M0 -48 L-6 -60 H6 Z" fill={RED} />
              {[-30, 0, 30].map((x, k) => <motion.circle key={k} cx={x} cy="66" r="5" initial={{ fill: RED }} animate={{ fill: [RED, RED, '#46f08a'] }} transition={{ duration: 2.3, times: [0, 0.3 + k * 0.28, 0.32 + k * 0.28] }} />)}
            </motion.svg>
          )}
        </div>
        <Burst n={36} color={GOLD} still={still} delay={3.5} dist={230} />
        <motion.div className="relative mt-4 text-[11px] font-bold uppercase tracking-[0.4em]" style={{ color: GOLD }} initial={still ? false : { opacity: 0, letterSpacing: '1em' }} animate={{ opacity: 1, letterSpacing: '0.4em' }} transition={{ delay: 4.2 * T, duration: 0.8 }}>{words.level(60)} · {words.finaleSub}</motion.div>
        <motion.div className="relative mt-2 max-w-[92vw] font-['Anton'] text-[clamp(2.2rem,10vw,4.4rem)] uppercase leading-none" style={{ filter: 'drop-shadow(0 0 26px rgba(242,207,126,0.6))' }} initial={still ? false : { opacity: 0, scale: 1.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 4.4 * T, duration: 0.7, ease: EASE }}>
          <SovereignText>{words.finale}</SovereignText>
        </motion.div>
        <motion.div className="relative mt-1 text-[14px] font-semibold text-white/80" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.8 * T }}>{label(star.r)}</motion.div>
        {rest.length > 0 && <HaulGrid haul={rest} art={art} label={label} still={still} delay={5.1 * T} size={44} />}
        <motion.div className="relative mt-6 text-[10px] uppercase tracking-[0.3em] text-white/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 5.6 * T }}>{words.tap}</motion.div>
      </div>
      <CoinRain n={44} still={still} delay={3.3} />
    </Shell>
  );
}
