import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

const WING = 'M0 0 C-14 -10 -34 -12 -52 -4 C-40 -2 -32 2 -28 8 C-42 6 -52 10 -60 18 C-46 18 -36 22 -30 28 C-42 30 -50 36 -54 44 C-38 40 -24 38 -12 30 C-6 22 -2 12 0 0 Z';

/** Wings and holy light at the edges of the screen when a Doctor saved someone. */
export function DawnBlessing({ kind, onDone }: { kind: 'healed' | 'guarded' | null; onDone: () => void }) {
  useEffect(() => {
    if (!kind) return;
    if (kind === 'healed') sfx.angel();
    else sfx.shield();
    const tm = setTimeout(onDone, 4200);
    return () => clearTimeout(tm);
  }, [kind]);
  const gold = kind === 'guarded' ? '#e6cc80' : '#fff3c4';
  return (
    <AnimatePresence>
      {kind && (
        <motion.div className="pointer-events-none fixed inset-0 z-[50] overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.9 } }}>
          <motion.div className="absolute inset-0 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} />
          {/* warm wash */}
          <motion.div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 50% 0%, ${gold}40, transparent 60%)` }} animate={{ opacity: [0, 1, 0.7] }} transition={{ duration: 2 }} />
          {/* light pillars from both sides */}
          {[0, 1].map((side) => (
            <div key={side} className="absolute inset-y-0 w-1/2" style={{ [side ? 'right' : 'left']: 0 } as React.CSSProperties}>
              {[0, 1, 2, 3].map((i) => (
                <motion.div
                  key={i}
                  className="absolute -top-10 h-[130%] w-10 origin-top"
                  style={{ [side ? 'right' : 'left']: `${i * 9}%`, background: `linear-gradient(${gold}aa, transparent 80%)`, filter: 'blur(10px)', rotate: side ? `${-14 - i * 5}deg` : `${14 + i * 5}deg` } as React.CSSProperties}
                  initial={{ opacity: 0, scaleY: 0.2 }}
                  animate={{ opacity: [0, 0.8, 0.45, 0.7], scaleY: 1 }}
                  transition={{ delay: 0.15 * i, duration: 1.6, ease: 'easeOut' }}
                />
              ))}
            </div>
          ))}
          {/* wings on the edges */}
          {kind === 'healed' && [0, 1].map((side) => (
            <motion.svg
              key={side}
              viewBox="-64 -16 68 64"
              className="absolute top-[42%] h-auto w-[30vw] max-w-[220px] opacity-80"
              style={{ [side ? 'right' : 'left']: '-8vw', transform: side ? 'scaleX(1)' : 'scaleX(-1)', filter: `drop-shadow(0 0 18px ${gold})` } as React.CSSProperties}
              initial={{ opacity: 0, rotate: side ? 25 : -25 }}
              animate={{ opacity: [0, 0.95, 0.85], rotate: side ? [25, -6, 0] : [-25, 6, 0] }}
              transition={{ duration: 1.4, ease: 'easeOut' }}
            >
              <path d={WING} fill={gold} opacity={0.85} />
              <path d={WING} transform="translate(-4 6) scale(0.8)" fill="#ffffff" opacity={0.5} />
            </motion.svg>
          ))}
          {/* halo + caption */}
          <div className="absolute inset-x-0 top-[16%] flex flex-col items-center">
            <div className="absolute -inset-x-4 -inset-y-6 bg-black/55 blur-2xl" />
            {kind === 'healed' ? (
              <motion.div className="relative h-6 w-28 rounded-[50%] border-[3px]" style={{ borderColor: gold, boxShadow: `0 0 24px ${gold}, inset 0 0 12px ${gold}` }} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4, duration: 0.8 }} />
            ) : (
              <motion.svg viewBox="0 0 24 24" className="relative h-20 w-20" initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 15 }} style={{ filter: `drop-shadow(0 0 14px ${gold})` }}>
                <path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z" fill="none" stroke={gold} strokeWidth={1.6} />
              </motion.svg>
            )}
            <motion.p className="title relative mt-4 px-6 text-center text-3xl sm:text-4xl" style={{ color: gold, textShadow: `0 0 18px ${gold}` }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
              {kind === 'healed' ? t('An angel watched over the town tonight') : t('A shield held firm tonight')}
            </motion.p>
            <motion.p className="relative mt-1 text-[12px] uppercase tracking-[0.2em] text-fg/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
              {kind === 'healed' ? t('Someone was attacked, and saved.') : t('An attack was blocked.')}
            </motion.p>
          </div>
          {/* falling feathers / sparks */}
          {Array.from({ length: 18 }, (_, i) => (
            <motion.span
              key={i}
              className="absolute block rounded-full"
              style={{ left: `${(i * 53) % 100}%`, top: -10, width: kind === 'healed' ? 6 : 3, height: kind === 'healed' ? 14 : 3, background: gold, boxShadow: `0 0 8px ${gold}` }}
              initial={{ y: 0, opacity: 0, rotate: 0 }}
              animate={{ y: '105vh', opacity: [0, 0.9, 0.9, 0], rotate: (i % 2 ? 1 : -1) * 220, x: [0, (i % 2 ? 20 : -20), 0] }}
              transition={{ duration: 3.4 + (i % 4) * 0.4, delay: (i % 6) * 0.15, ease: 'easeIn' }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
