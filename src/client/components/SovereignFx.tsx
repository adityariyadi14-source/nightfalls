import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useSaverLevel } from '../lib/motion';
import { SOVEREIGN_GRADIENT } from '../lib/cosmetics';

/* Sovereign, the tier above Celestial: the paid track of a battle pass, bought with Moonstone.
 * Wherever a Sovereign item shows it gets a court of its own: god rays turning behind it, a breathing glow of gold
 * and moonlight, sparks circling it, and its name written in moving gold.
 * Battery saver: from Balanced up nothing moves but the light stays; from High up only a soft glow is left. */

const STAR = 'M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z';

/** A Sovereign item's court: put the item's preview inside. */
export function SovereignHalo({ size, children }: { size: number; children: ReactNode }) {
  const lv = useSaverLevel();
  const still = lv >= 3, bare = lv >= 4;
  const big = size * 1.9;
  return (
    <div data-sovereign className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <span aria-hidden className={`pointer-events-none absolute rounded-full ${still ? '' : 'sov-breathe'}`} style={{ width: size * 1.45, height: size * 1.45, background: 'radial-gradient(circle, rgba(255,242,196,0.55), rgba(159,216,255,0.28) 45%, rgba(198,168,255,0.12) 62%, transparent 72%)' }} />
      {!bare && (
        <span aria-hidden className={`pointer-events-none absolute rounded-full ${still ? '' : 'sov-spin'}`} style={{ width: big, height: big, background: 'repeating-conic-gradient(from 0deg, rgba(255,236,170,0.5) 0 5deg, transparent 5deg 20deg, rgba(159,216,255,0.35) 20deg 24deg, transparent 24deg 36deg)', maskImage: 'radial-gradient(circle, black 18%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle, black 18%, transparent 62%)' }} />
      )}
      {!still && Array.from({ length: 6 }, (_, k) => (
        <span key={k} aria-hidden className="sov-orbit pointer-events-none absolute left-1/2 top-1/2" style={{ ['--r' as string]: `${size * (0.62 + (k % 2) * 0.12)}px`, animationDuration: `${6 + (k % 3) * 2}s`, animationDelay: `${-k * 1.3}s` }}>
          <svg viewBox="-5 -5 10 10" width={k % 2 ? 8 : 12} height={k % 2 ? 8 : 12} className="sov-twinkle" style={{ animationDelay: `${-k * 0.4}s` }}><path d={STAR} fill={k % 3 ? '#fff2c4' : '#9fd8ff'} /></svg>
        </span>
      ))}
      <div className="relative">{children}</div>
    </div>
  );
}

/** Text in moving gold and moonlight. */
export function SovereignText({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`sov-text ${className}`} style={{ background: SOVEREIGN_GRADIENT, backgroundSize: '250% 100%', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{children}</span>;
}

/** A gilt edge with a band of light running round it, for a Sovereign tile or button. Sits inside a relative box. */
export function GiltEdge({ radius = 14, width = 1.5 }: { radius?: number; width?: number }) {
  const lv = useSaverLevel();
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: radius }}>
      <span className={`absolute left-1/2 top-1/2 aspect-square w-[180%] -translate-x-1/2 -translate-y-1/2 ${lv >= 3 ? '' : 'sov-spin-fast'}`} style={{ background: 'conic-gradient(from 0deg, #e8c27a, #fff6dc 8%, #e8c27a 16%, #6a4410 30%, #9fd8ff 46%, #e8c27a 56%, #fff6dc 64%, #c6a8ff 78%, #e8c27a)' }} />
      <span className="absolute" style={{ inset: width, borderRadius: radius - width, background: 'linear-gradient(170deg, #1a1530, #0b0a1e 60%, #120c22)' }} />
    </span>
  );
}

/** The moment Premium is bought: the crown comes down in a storm of light. Tap to close. */
export function SovereignCelebration({ plus, hero, onDone, title, sub, tapText }: { plus: boolean; hero: ReactNode; onDone: () => void; title: string; sub: string; tapText: string }) {
  const lv = useSaverLevel();
  const still = lv >= 3;
  useEffect(() => {
    const k = setTimeout(onDone, 9000);
    return () => clearTimeout(k);
  }, [onDone]);
  return (
    <motion.div data-sovereign-celebration className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden px-6 text-center" style={{ background: 'radial-gradient(60% 50% at 50% 42%, #2a2148, #07060f 75%)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onDone}>
      {!still && <motion.div className="absolute left-1/2 top-[42%] h-[160vmax] w-[160vmax]" style={{ x: '-50%', y: '-50%', background: 'repeating-conic-gradient(from 0deg, rgba(255,236,170,0.16) 0 4deg, transparent 4deg 12deg, rgba(159,216,255,0.12) 12deg 15deg, transparent 15deg 24deg)' }} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 40, ease: 'linear' }} />}
      <motion.div className="absolute left-1/2 top-[42%] h-[70vmin] w-[70vmin] rounded-full" style={{ x: '-50%', y: '-50%', background: 'radial-gradient(circle, rgba(255,242,196,0.6), rgba(159,216,255,0.25) 40%, transparent 70%)' }} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
      {!still && [0, 1, 2].map((k) => (
        <motion.span key={k} className="absolute left-1/2 top-[42%] rounded-full" style={{ x: '-50%', y: '-50%', width: 180, height: 180, border: '2px solid #f2cf7e', boxShadow: '0 0 30px #f2cf7e' }} initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 4, opacity: 0 }} transition={{ duration: 1.6, delay: 0.6 + k * 0.25, ease: [0.16, 1, 0.3, 1] }} />
      ))}
      {!still && Array.from({ length: 36 }, (_, k) => (
        <motion.span key={`c${k}`} className="absolute top-0 rounded-[1px]" style={{ left: `${(k * 29 + 3) % 100}%`, width: k % 3 ? 5 : 8, height: k % 3 ? 9 : 12, background: k % 4 === 0 ? '#9fd8ff' : k % 4 === 1 ? '#c6a8ff' : 'linear-gradient(135deg, #fff6dc, #e8c27a 60%, #8a5a14)' }}
          initial={{ y: -40, rotate: 0, opacity: 0 }} animate={{ y: '110vh', rotate: 540 + k * 20, opacity: [0, 1, 1, 0] }} transition={{ duration: 3.4 + (k % 5) * 0.5, delay: 0.7 + (k % 9) * 0.12, ease: 'easeIn' }} />
      ))}
      <motion.div className="relative" initial={{ y: -180, scale: 0.6, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ duration: 1.1, delay: 0.2, ease: [0.22, 1.4, 0.36, 1] }}>{hero}</motion.div>
      <motion.div className="relative mt-8 text-[11px] font-bold uppercase tracking-[0.4em] text-[#f2cf7e]" initial={{ opacity: 0, letterSpacing: '1em' }} animate={{ opacity: 1, letterSpacing: '0.4em' }} transition={{ delay: 1.1, duration: 0.8 }}>{sub}</motion.div>
      <motion.div className="relative mt-2 font-['Anton'] text-[clamp(2.4rem,11vw,4.6rem)] uppercase leading-none" initial={{ opacity: 0, scale: 1.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.3, duration: 0.7, ease: [0.16, 1, 0.3, 1] }} style={{ filter: 'drop-shadow(0 0 24px rgba(242,207,126,0.6))' }}>
        <SovereignText>{title}</SovereignText>
      </motion.div>
      {plus && <motion.div className="relative mt-2 font-['Anton'] text-[22px] text-[#9fd8ff]" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8 }}>+15 LV</motion.div>}
      <motion.div className="relative mt-8 text-[11px] uppercase tracking-[0.3em] text-white/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 }}>{tapText}</motion.div>
    </motion.div>
  );
}
