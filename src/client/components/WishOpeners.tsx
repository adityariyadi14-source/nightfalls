import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ how a pull opens, per game
 * Mafia cards come in a sealed foil pack: tear the top strip off (tap, or swipe across it), light of the
 * best rarity leaks out, and the cards slide out in a fan before each is turned over.
 * Luna skins come with the moon: it rises over the horizon, taking on the colour of the best rarity,
 * and bursts into light. Both end by handing over to the item-by-item reveal. */

export function CardPack({ count, color, rare, onDone }: { count: number; color: string; rare: boolean; onDone: () => void }) {
  const [phase, setPhase] = useState<'sealed' | 'torn' | 'out'>('sealed');
  const start = useRef<number | null>(null);
  const done = useRef(false);
  const tear = () => {
    if (phase !== 'sealed') return;
    setPhase('torn');
    sfx.paper(); sfx.whoosh();
    setTimeout(() => { setPhase('out'); for (let k = 0; k < Math.min(count, 5); k++) setTimeout(() => sfx.cardDeal(), k * 90); }, 900);
    setTimeout(() => { if (!done.current) { done.current = true; onDone(); } }, 2700);
  };
  useEffect(() => { sfx.cardSpin(); }, []);
  const fan = Math.min(count, 5);
  return (
    <motion.div data-card-pack className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden" style={{ background: 'radial-gradient(60% 55% at 50% 45%, #2a1220, #050306 75%)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => { e.stopPropagation(); tear(); }}
      onPointerDown={(e) => { start.current = e.clientX; }}
      onPointerMove={(e) => { if (start.current !== null && Math.abs(e.clientX - start.current) > 60) { start.current = null; tear(); } }}
      onPointerUp={() => { start.current = null; }}>
      {/* the light leaking out once it is open */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <motion.div className="h-[90vmin] w-[90vmin] rounded-full" style={{ background: `radial-gradient(circle, ${color}aa, ${color}33 35%, transparent 65%)` }} initial={{ opacity: 0, scale: 0.4 }} animate={phase === 'sealed' ? { opacity: 0.15, scale: 0.6 } : { opacity: rare ? 1 : 0.7, scale: 1.1 }} transition={{ duration: 0.8 }} />
      </div>
      <div className="relative" style={{ width: 'min(46vw, 230px)', height: 'min(70vw, 340px)' }}>
        {/* the cards inside, sliding out in a fan */}
        {Array.from({ length: fan }, (_, k) => {
          const mid = (fan - 1) / 2;
          return (
            <motion.div key={k} className="absolute left-[8%] right-[8%] top-[6%] h-[82%] rounded-[12px]" style={{ background: 'repeating-linear-gradient(45deg, #1c1022 0 8px, #2a1430 8px 16px)', border: `2px solid ${color}`, boxShadow: `0 0 20px ${color}66`, zIndex: 1 }}
              initial={{ y: 0, rotate: 0, opacity: 0 }}
              animate={phase === 'out' ? { y: '-8%', x: `${(k - mid) * 34}%`, rotate: (k - mid) * 9, opacity: 1 } : { y: 0, opacity: phase === 'torn' ? 1 : 0 }}
              transition={{ type: 'spring', stiffness: 160, damping: 16, delay: phase === 'out' ? k * 0.08 : 0 }} />
          );
        })}
        {/* the pack */}
        <motion.div className="absolute inset-0" style={{ zIndex: 2 }} animate={phase === 'out' ? { y: '70%', opacity: 0, rotate: 6 } : { y: [0, -6, 0] }} transition={phase === 'out' ? { duration: 0.7, ease: [0.4, 0, 0.6, 1] } : { repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}>
          <div className="absolute inset-x-0 bottom-0 top-[13%] overflow-hidden rounded-b-[18px] rounded-t-[6px]" style={{ background: 'linear-gradient(160deg, #3a0d16, #1a0508 60%, #0c0204)', boxShadow: '0 30px 60px -20px #000, inset 0 0 0 2px rgba(255,255,255,0.08)' }}>
            {/* holographic foil */}
            <motion.div className="absolute -inset-[40%]" style={{ background: `conic-gradient(from 0deg, transparent, ${color}55, transparent 30%, rgba(120,220,255,0.35), transparent 55%, rgba(255,120,220,0.35), transparent 80%)`, mixBlendMode: 'screen' }} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 6, ease: 'linear' }} />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <svg viewBox="0 0 64 40" className="w-[46%]" aria-hidden><path d="M8 32c6-2 42-2 48 0M14 31l4-18c1-5 5-6 8-4l6 4 6-4c3-2 7-1 8 4l4 18" fill="none" stroke="#f3d8a0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M17 24c10 2 20 2 30 0" stroke="#e0303f" strokeWidth="3" /></svg>
              <div className="title mt-2 text-[clamp(18px,5vw,28px)] leading-none tracking-[0.12em] text-[#f3d8a0]">MAFIA</div>
              <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.3em] text-white/60">{t('Card pack')} · {count}</div>
            </div>
          </div>
          {/* the strip you tear off */}
          <motion.div className="absolute inset-x-0 top-0 h-[14%] rounded-t-[18px]" style={{ background: 'linear-gradient(180deg, #6a1222, #3a0d16)', borderBottom: '2px dashed rgba(255,255,255,0.45)', transformOrigin: '0% 100%' }}
            animate={phase === 'sealed' ? { rotate: 0, x: 0, y: 0, opacity: 1 } : { rotate: -28, x: '-40%', y: '-160%', opacity: 0 }} transition={{ duration: 0.7, ease: [0.3, 0, 0.2, 1] }}>
            <div className="flex h-full items-center justify-center text-[10px] font-bold uppercase tracking-[0.3em] text-white/70">{'⟵ ' + t('Tear') + ' ⟶'}</div>
          </motion.div>
        </motion.div>
      </div>
      <AnimatePresence>
        {phase === 'sealed' && <motion.div className="mt-10 text-[14px] uppercase tracking-[0.3em] text-white/70" initial={{ opacity: 0 }} animate={{ opacity: [0.4, 1, 0.4] }} exit={{ opacity: 0 }} transition={{ repeat: Infinity, duration: 1.8 }}>{t('Tap or swipe to open')}</motion.div>}
      </AnimatePresence>
    </motion.div>
  );
}

export function MoonRise({ color, rare, onDone }: { color: string; rare: boolean; onDone: () => void }) {
  const done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  useEffect(() => {
    sfx.wishOrbit();
    const a = setTimeout(() => sfx.wishStep(rare ? 2 : 0), 1800);
    const b = setTimeout(() => { sfx.wishMerge(); }, 3200);
    const c = setTimeout(finish, 4100);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, []);
  const size = 'min(52vmin, 300px)';
  return (
    <motion.div data-moon-rise className="absolute inset-0 overflow-hidden" style={{ background: 'linear-gradient(180deg, #02030a, #0a1030 70%, #141a44)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { e.stopPropagation(); finish(); }}>
      {Array.from({ length: 40 }, (_, k) => <span key={k} className="absolute rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, top: `${(k * 23) % 60}%`, width: k % 5 ? 2 : 3, height: k % 5 ? 2 : 3, opacity: 0.3 + (k % 4) * 0.15 }} />)}
      {/* the moon rises, warming to the best rarity's colour */}
      <motion.div className="absolute left-1/2 -translate-x-1/2 rounded-full" style={{ width: size, height: size }}
        initial={{ bottom: '-45%' }} animate={{ bottom: ['-45%', '30%', '30%'] }} transition={{ duration: 3, times: [0, 0.7, 1], ease: [0.2, 0.8, 0.3, 1] }}>
        <motion.div className="absolute -inset-[60%] rounded-full" style={{ background: `radial-gradient(circle, ${color}88, ${color}22 40%, transparent 65%)` }} animate={{ opacity: [0.2, 0.6, 1], scale: [0.8, 1, 1.2] }} transition={{ duration: 3.2 }} />
        <motion.div className="absolute inset-0 rounded-full" initial={{ background: 'radial-gradient(circle at 36% 32%, #ffffff, #dfe6f5 45%, #aab4cc)' }} animate={{ background: ['radial-gradient(circle at 36% 32%, #ffffff, #dfe6f5 45%, #aab4cc)', `radial-gradient(circle at 36% 32%, #ffffff, ${color} 55%, ${color})`] }} transition={{ delay: 1.6, duration: 1.4 }} style={{ boxShadow: `0 0 80px ${color}` }}>
          {[[28, 36, 16], [58, 24, 10], [60, 60, 18], [34, 68, 9]].map(([x, y, s], k) => <span key={k} className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, height: `${s}%`, background: 'radial-gradient(circle at 40% 40%, rgba(40,40,80,0.22), rgba(40,40,80,0.06))' }} />)}
        </motion.div>
        {/* halo rings when it settles */}
        {[0, 1].map((k) => <motion.div key={k} className="absolute inset-0 rounded-full border-2" style={{ borderColor: color }} initial={{ scale: 1, opacity: 0 }} animate={{ scale: [1, 1.8], opacity: [0, 0.8, 0] }} transition={{ delay: 2.2 + k * 0.4, duration: 1.2 }} />)}
      </motion.div>
      {/* the horizon */}
      <div className="absolute inset-x-0 bottom-0 h-[30%]" style={{ background: 'linear-gradient(180deg, transparent, #04050c 25%)' }} />
      {/* the burst */}
      <motion.div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 50%, #fff, ${color} 30%, transparent 70%)` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 0] }} transition={{ duration: 4.1, times: [0, 0.75, 0.88, 1] }} />
    </motion.div>
  );
}
