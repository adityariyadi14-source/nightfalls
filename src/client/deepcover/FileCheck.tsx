import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { t } from '../lib/i18n';

/* ============================================================ checking the files
 * Shown while the AI checker thinks about an answer (often a few seconds): a case folder whose pages
 * flip, a magnifying glass sweeping across the answer, a status line that changes as time passes and an
 * endless progress bar. Everything moves, so nobody mistakes the wait for a frozen phone. The clock is
 * paused meanwhile, and the card says so. Only transforms and opacity animate. */

const STEPS = ['Opening the archive…', 'Looking through the files…', 'Asking the archivist…', 'Comparing every name…', 'Almost there…'];

export function FileCheck({ answer, tint = '#cfe3ff' }: { answer: string; tint?: string }) {
  const [step, setStep] = useState(0);
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const iv = setInterval(() => {
      const s = (Date.now() - started) / 1000;
      setSecs(Math.floor(s));
      setStep(Math.min(STEPS.length - 1, Math.floor(s / 1.4)));
    }, 250);
    return () => clearInterval(iv);
  }, []);
  return (
    <motion.div data-checking role="status" aria-live="polite" initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}
      className="mx-auto mt-3 flex max-w-[22rem] items-center gap-4 rounded-[16px] px-4 py-3 text-left" style={{ background: 'rgba(8,10,28,0.72)', boxShadow: `inset 0 0 0 1px ${tint}33, 0 10px 30px -12px ${tint}55` }}>
      {/* the folder, its pages flipping */}
      <div className="relative h-12 w-14 shrink-0" aria-hidden>
        <div className="absolute inset-x-0 bottom-0 h-9 rounded-[4px]" style={{ background: 'linear-gradient(180deg, #b78a3c, #8a6224)' }} />
        <div className="absolute left-0 top-[6px] h-3 w-6 rounded-t-[4px]" style={{ background: '#b78a3c' }} />
        {[0, 1, 2].map((k) => (
          <motion.div key={k} className="absolute left-[6px] right-[6px] top-[8px] h-8 rounded-[2px]" style={{ background: k % 2 ? '#efe7d4' : '#f7f1e3', transformOrigin: '50% 100%', willChange: 'transform' }}
            animate={{ y: [0, -9, 0], rotateX: [0, 55, 0], opacity: [1, 0.6, 1] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.3, ease: 'easeInOut' }}>
            <div className="mx-1.5 mt-1.5 h-[2px] rounded bg-black/20" />
            <div className="mx-1.5 mt-1 h-[2px] w-2/3 rounded bg-black/15" />
          </motion.div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-6 rounded-[4px]" style={{ background: 'linear-gradient(180deg, #c99a48, #9a6e2a)' }} />
      </div>
      <div className="min-w-0 flex-1">
        {/* the answer under the glass */}
        <div className="relative overflow-hidden rounded-[6px] px-2 py-0.5" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <span className="block truncate text-[15px] italic" style={{ fontFamily: "Georgia, 'Times New Roman', serif", color: '#eef1fa' }}>“{answer}”</span>
          <motion.span className="pointer-events-none absolute top-1/2 h-6 w-6 rounded-full" style={{ marginTop: -12, border: `2px solid ${tint}`, background: `${tint}22`, willChange: 'transform' }} animate={{ x: ['-10%', '900%', '-10%'] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}>
            <span className="absolute -bottom-2 -right-1.5 h-2.5 w-[3px] rotate-[-45deg] rounded" style={{ background: tint }} />
          </motion.span>
        </div>
        {/* what is happening, changing as the seconds pass */}
        <div className="relative mt-1.5 h-4 overflow-hidden text-[10.5px] uppercase tracking-[0.08em]" style={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace", color: tint }}>
          <AnimatePresence mode="wait">
            <motion.span key={step} className="absolute inset-0 truncate" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.25 }}>{t(STEPS[step])}</motion.span>
          </AnimatePresence>
        </div>
        {/* an endless bar, and the paused clock */}
        <div className="relative mt-1.5 h-[3px] overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }}>
          <motion.div className="absolute inset-y-0 w-1/3 rounded-full" style={{ background: `linear-gradient(90deg, transparent, ${tint}, transparent)`, willChange: 'transform' }} animate={{ x: ['-100%', '300%'] }} transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }} />
        </div>
        <div className="mt-1 text-[10px]" style={{ color: 'rgba(235,235,245,0.45)' }}>⏸ {t('The clock waits for you')}{secs >= 3 ? ` · ${secs}s` : ''}</div>
      </div>
    </motion.div>
  );
}
