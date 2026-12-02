import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/** Glitchy error card: a jammed power at night, or corrupted results at dawn. */
export function SignalError({ kind, text }: { kind: 'jammed' | 'corrupted'; text: string }) {
  useEffect(() => {
    sfx.glitch();
    const tm = setTimeout(() => sfx.error(), 350);
    return () => clearTimeout(tm);
  }, []);
  const title = kind === 'jammed' ? 'SIGNAL JAMMED' : 'DATA CORRUPTED';
  return (
    <motion.div className="relative overflow-hidden border border-danger/70 bg-black p-4 font-mono" initial={{ opacity: 0 }} animate={{ opacity: 1, x: [0, -4, 3, -2, 0] }} transition={{ duration: 0.5 }}>
      <div className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgb(var(--c-danger)) 0 1px, transparent 1px 4px)' }} />
      {Array.from({ length: 6 }, (_, i) => (
        <motion.div key={i} className="pointer-events-none absolute inset-x-0 h-2" style={{ top: `${(i * 37) % 100}%`, background: i % 2 ? 'rgb(var(--c-danger) / 0.35)' : 'rgba(0,220,255,0.2)' }} animate={{ x: ['-10%', '10%', '-5%'], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 0.7 + i * 0.13, delay: i * 0.2 }} />
      ))}
      <div className="relative flex items-center gap-3">
        <motion.span className="text-3xl text-danger" animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }}>⚠</motion.span>
        <div>
          <motion.div className="text-[15px] font-bold uppercase tracking-[0.25em] text-danger" style={{ textShadow: '-2px 0 rgba(0,220,255,0.6), 2px 0 rgba(255,0,40,0.7)' }} animate={{ x: [0, 2, -2, 0] }} transition={{ repeat: Infinity, duration: 0.3, repeatDelay: 1.6 }}>
            {t(title)}
          </motion.div>
          <div className="mt-1 text-[12px] text-fg/80">{t(text)}</div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted">err_0x{kind === 'jammed' ? '4A4D' : 'C0DE'} · {t('interference detected')}</div>
        </div>
      </div>
    </motion.div>
  );
}
