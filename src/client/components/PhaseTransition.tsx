import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { Phase } from '../../engine';
import { t } from '../lib/i18n';
import { sfx } from '../lib/audio';

const TITLES: Partial<Record<Phase, { title: string; sub: (day: number) => string; tone: 'blood' | 'bone' }>> = {
  night: { title: 'Night falls', sub: (d) => t('night {n} // curfew in effect // close your eyes', { n: String(d).padStart(2, '0') }), tone: 'blood' },
  dayAnnounce: { title: 'Dawn', sub: (d) => t('day {n} // counting the living', { n: String(d).padStart(2, '0') }), tone: 'bone' },
  voting: { title: 'Verdict', sub: () => t('the town will now vote // choose carefully'), tone: 'blood' },
  defense: { title: 'On trial', sub: () => t('the accused may speak // everyone else, listen'), tone: 'blood' },
  judgment: { title: 'Judgment', sub: () => t('guilty or not guilty // the town decides'), tone: 'blood' },
  gameOver: { title: 'Case closed', sub: () => t('all files declassified'), tone: 'bone' }
};

const SKYLINE = [
  [0, 30], [6, 44], [12, 36], [18, 52], [22, 40], [30, 58], [36, 34], [42, 46], [48, 62], [52, 38], [60, 50], [66, 30], [72, 54], [78, 42], [84, 60], [90, 36], [96, 48]
];

/** Night falling or dawn breaking over a little skyline. */
function Sky({ toNight }: { toNight: boolean }) {
  const dusk = 'linear-gradient(#1b1430 0%, #6b2e3e 45%, #e07a4a 80%, #f2b26a 100%)';
  const night = 'linear-gradient(#020208 0%, #07081a 50%, #12132a 100%)';
  const dawn = 'linear-gradient(#1a2244 0%, #7a4a6a 45%, #f0a060 80%, #ffd9a0 100%)';
  const from = toNight ? dusk : night;
  const to = toNight ? night : dawn;
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: from }} />
      <motion.div className="absolute inset-0" style={{ background: to }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.8, ease: 'easeInOut' }} />
      {/* stars */}
      {Array.from({ length: 40 }, (_, i) => (
        <motion.span key={i} className="absolute block h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 55}%` }} initial={{ opacity: toNight ? 0 : 0.9 }} animate={{ opacity: toNight ? [0, 0.9, 0.5, 0.9] : 0 }} transition={{ delay: toNight ? 0.8 + (i % 8) * 0.08 : 0.2, duration: toNight ? 1.6 : 1.2 }} />
      ))}
      {/* sun */}
      <motion.div className="absolute h-[22vmin] w-[22vmin] rounded-full" style={{ left: 'calc(62% - 11vmin)', background: 'radial-gradient(circle, #fff3c4 0%, #ffb14a 55%, rgba(255,140,60,0) 72%)' }} initial={{ top: toNight ? '48%' : '92%' }} animate={{ top: toNight ? '92%' : '46%' }} transition={{ duration: 2, ease: 'easeInOut' }} />
      {/* moon */}
      <motion.div className="absolute h-[14vmin] w-[14vmin] rounded-full bg-[#e9e4d4]" style={{ left: 'calc(28% - 7vmin)', boxShadow: '0 0 40px rgba(233,228,212,0.45)' }} initial={{ top: toNight ? '95%' : '16%', opacity: toNight ? 0 : 1 }} animate={{ top: toNight ? '16%' : '95%', opacity: toNight ? 1 : 0 }} transition={{ duration: 2, ease: 'easeInOut' }}>
        <div className="absolute right-[18%] top-[22%] h-[22%] w-[22%] rounded-full bg-black/10" />
        <div className="absolute bottom-[25%] left-[25%] h-[15%] w-[15%] rounded-full bg-black/10" />
      </motion.div>
      {/* skyline with windows switching off (night) or on (dawn) */}
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-[34vh] w-full">
        <path d={`M0 30 ${SKYLINE.map(([x, h], i) => `L${x} ${30 - h / 2.4} L${(SKYLINE[i + 1]?.[0] ?? 100)} ${30 - h / 2.4}`).join(' ')} L100 30 Z`} fill="#050508" />
        {SKYLINE.flatMap(([x, h], i) => {
          const w = (SKYLINE[i + 1]?.[0] ?? 100) - x;
          return Array.from({ length: Math.floor(h / 12) }, (_, k) => (
            <motion.rect key={`${i}-${k}`} x={x + w / 2 - 0.6} y={30 - h / 2.4 + 2 + k * 4} width={1.2} height={1.6} fill="#ffd27a" initial={{ opacity: toNight ? 0.9 : 0 }} animate={{ opacity: toNight ? 0 : 0.9 }} transition={{ delay: 0.4 + ((i * 7 + k * 3) % 12) * 0.12, duration: 0.15 }} />
          ));
        })}
      </svg>
      <motion.div className="absolute inset-0 bg-ink" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.45] }} transition={{ duration: 2.2, times: [0, 0.6, 1] }} />
    </div>
  );
}

/** Dawn after a floodlight: the lighthouse on the cliff sweeps its beam across the town, then the sun comes up. */
function LighthouseSky() {
  const night = 'linear-gradient(#01020a 0%, #060a1e 55%, #0d1630 100%)';
  const dawn = 'linear-gradient(#1a2244 0%, #6a5a8a 45%, #f0b070 82%, #ffe2a8 100%)';
  // lamp position (percent of the screen)
  // the lighthouse svg is H tall, anchored to the bottom; its lamp sits 16.5% from its top
  const H = 'min(64vh, 95vw)';
  const lx = 16;
  const ly = `calc(100vh - ${H} * 0.835)`;
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: night }} />
      <motion.div className="absolute inset-0" style={{ background: dawn }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: 4, times: [0, 0.6, 1], ease: 'easeInOut' }} />
      {Array.from({ length: 46 }, (_, i) => (
        <motion.span key={i} className="absolute block h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 50}%` }} initial={{ opacity: 0.8 }} animate={{ opacity: [0.8, 0.3, 0.9, 0] }} transition={{ duration: 4, times: [0, 0.3, 0.55, 1] }} />
      ))}
      {/* sun, late */}
      <motion.div className="absolute h-[20vmin] w-[20vmin] rounded-full" style={{ left: 'calc(70% - 10vmin)', background: 'radial-gradient(circle, #fff3c4 0%, #ffb14a 55%, rgba(255,140,60,0) 72%)' }} initial={{ top: '95%' }} animate={{ top: ['95%', '95%', '50%'] }} transition={{ duration: 4, times: [0, 0.55, 1], ease: 'easeOut' }} />
      {/* the beam: swings across the town, shortens as it turns away, then fades with the sunrise */}
      <motion.div
        className="absolute"
        style={{ left: `${lx}%`, top: ly, width: '120vw', height: '34vh', marginTop: '-17vh', transformOrigin: '0% 50%', background: 'linear-gradient(90deg, rgba(255,244,190,0.85), rgba(255,236,160,0.35) 40%, rgba(255,236,160,0) 85%)', clipPath: 'polygon(0 48%, 100% 0, 100% 100%, 0 52%)', mixBlendMode: 'screen', filter: 'blur(2px)' }}
        initial={{ rotate: -38, scaleX: 0.15, opacity: 0 }}
        animate={{ rotate: [-38, 14, -20, 22, -6], scaleX: [0.15, 1, 0.35, 1, 0.8], opacity: [0, 1, 0.7, 1, 0] }}
        transition={{ duration: 4, times: [0, 0.25, 0.45, 0.7, 1], ease: 'easeInOut' }}
      />
      {/* lamp glare */}
      <motion.div className="absolute h-[18vmin] w-[18vmin] rounded-full" style={{ left: `calc(${lx}% - 9vmin)`, top: `calc(${ly} - 9vmin)`, background: 'radial-gradient(circle, #fffbe6 0%, rgba(255,226,140,0.7) 25%, rgba(255,200,90,0) 70%)' }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.4, 0.9, 1.3, 1], opacity: [0, 1, 0.8, 1, 0.5] }} transition={{ duration: 3.6, times: [0, 0.2, 0.45, 0.7, 1] }} />
      {/* town skyline catching the light */}
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute bottom-[8vh] left-[22%] h-[26vh] w-[78%]">
        <path d={`M0 30 ${SKYLINE.map(([x, h], i) => `L${x} ${30 - h / 2.4} L${(SKYLINE[i + 1]?.[0] ?? 100)} ${30 - h / 2.4}`).join(' ')} L100 30 Z`} fill="#06070d" />
        {SKYLINE.flatMap(([x, h], i) => {
          const w = (SKYLINE[i + 1]?.[0] ?? 100) - x;
          return Array.from({ length: Math.floor(h / 12) }, (_, k) => (
            <motion.rect key={`${i}-${k}`} x={x + w / 2 - 0.6} y={30 - h / 2.4 + 2 + k * 4} width={1.2} height={1.6} fill="#fff0b0" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.9] }} transition={{ delay: 0.6 + (x / 100) * 0.9 + k * 0.03, duration: 0.25 }} />
          ));
        })}
      </svg>
      {/* sea with glints */}
      <div className="absolute bottom-0 left-0 h-[9vh] w-full" style={{ background: 'linear-gradient(#0b1530, #04070f)' }} />
      {Array.from({ length: 14 }, (_, i) => (
        <motion.span key={i} className="absolute block h-[2px] rounded-full bg-[#fff0b0]" style={{ left: `${18 + ((i * 41) % 80)}%`, bottom: `${1 + ((i * 17) % 7)}vh`, width: `${2 + (i % 3) * 2}vw` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.8, 0] }} transition={{ delay: 0.7 + (i % 7) * 0.25, duration: 0.9, repeat: 1 }} />
      ))}
      {/* cliff + lighthouse */}
      <svg viewBox="0 0 40 100" preserveAspectRatio="xMidYMax meet" className="absolute bottom-0" style={{ height: H, width: `calc(${H} * 0.4)`, left: `calc(${lx}% - ${H} * 0.2)` }} aria-hidden>
        <path d="M0 100 L0 74 Q8 70 14 72 L20 69 Q30 71 34 78 L40 100 Z" fill="#05060b" />
        {/* tower */}
        <path d="M15.5 70 L17.4 22 L22.6 22 L24.5 70 Z" fill="#e9e4d4" />
        {[30, 44, 58].map((y) => <path key={y} d={`M${15.5 + (70 - y) * 0.04} ${y} L${15.5 + (70 - y - 7) * 0.04 + 0.1} ${y - 7} L${24.5 - (70 - y - 7) * 0.04 - 0.1} ${y - 7} L${24.5 - (70 - y) * 0.04} ${y} Z`} fill="#c0392b" />)}
        <rect x="15.8" y="20" width="8.4" height="2.4" fill="#1a1a22" />
        {/* lamp room */}
        <motion.rect x="17" y="13.5" width="6" height="6.5" fill="#ffe9a0" initial={{ opacity: 0.2 }} animate={{ opacity: [0.2, 1, 0.8, 1] }} transition={{ duration: 1.2 }} />
        <path d="M16.6 13.5 L20 9.5 L23.4 13.5 Z" fill="#1a1a22" />
        <rect x="19.6" y="7.5" width="0.8" height="2.2" fill="#1a1a22" />
        <rect x="17.8" y="40" width="1.2" height="2.6" fill="#1a1a22" opacity="0.7" />
      </svg>
      <motion.div className="absolute inset-0 bg-[#fff6d8]" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.35, 0] }} transition={{ duration: 1.6, times: [0, 0.45, 0.55, 1] }} />
      <motion.div className="absolute inset-0 bg-ink" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.4] }} transition={{ duration: 4.2, times: [0, 0.8, 1] }} />
    </div>
  );
}

/** Full-screen cut whenever the phase changes: black frame, glitching title, typed status line. */
export function PhaseTransition({ phase, day, lighthouse = false }: { phase: Phase; day: number; lighthouse?: boolean }) {
  const [show, setShow] = useState<{ phase: Phase; key: number } | null>(null);
  useEffect(() => {
    const tt0 = TITLES[phase];
    // A phase without its own title card (e.g. the verdict) still has to clear the previous one:
    // its hide-timer was cancelled when the phase changed, which left "On trial" stuck on screen.
    if (!tt0) {
      const timer = setTimeout(() => setShow(null), 300);
      return () => clearTimeout(timer);
    }
    setShow({ phase, key: Date.now() });
    if (phase === 'night') sfx.night();
    else if (phase === 'dayAnnounce') (lighthouse ? sfx.lighthouse() : sfx.day());
    else if (phase === 'voting' || phase === 'judgment') { sfx.glitch(); sfx.gavel(); }
    else if (phase === 'defense') sfx.whoosh();
    else if (phase === 'gameOver') sfx.glitch();
    const timer = setTimeout(() => setShow(null), phase === 'dayAnnounce' && lighthouse ? 4300 : phase === 'night' || phase === 'dayAnnounce' ? 2700 : 2100);
    return () => clearTimeout(timer);
  }, [phase, day]);
  const tt = show ? TITLES[show.phase] : null;
  return (
    <AnimatePresence>
      {show && tt && (
        <motion.div key={show.key} className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04, filter: 'blur(6px)' }} transition={{ duration: 0.45 }}>
          {show.phase === 'dayAnnounce' && lighthouse ? <LighthouseSky /> : show.phase === 'night' || show.phase === 'dayAnnounce' ? <Sky toNight={show.phase === 'night'} /> : <div className="absolute inset-0 bg-ink/95" />}
          {show.phase !== 'night' && show.phase !== 'dayAnnounce' && <motion.div className="absolute left-0 right-0 h-px bg-accent" initial={{ top: '50%', scaleX: 0 }} animate={{ scaleX: [0, 1, 1], top: ['50%', '50%', '0%'] }} transition={{ duration: 1.2, times: [0, 0.3, 1] }} />}
          {(show.phase === 'voting' || show.phase === 'judgment') && <motion.div className="absolute inset-0 bg-accent" initial={{ opacity: 0.35 }} animate={{ opacity: 0 }} transition={{ delay: 0.15, duration: 0.5 }} />}
          <motion.div className="relative w-full px-6 text-center" initial={show.phase === 'voting' || show.phase === 'judgment' ? { scale: 1.6 } : { y: 12 }} animate={show.phase === 'voting' || show.phase === 'judgment' ? { scale: 1 } : { y: 0 }} transition={show.phase === 'voting' || show.phase === 'judgment' ? { type: 'spring', stiffness: 500, damping: 20, delay: 0.1 } : { duration: 0.8, delay: 0.5 }}>
            <motion.h2
              className={`title glitch text-[clamp(3.5rem,15vw,9rem)] leading-none ${tt.tone === 'blood' ? 'text-accent' : 'text-fg'}`}
              style={{ textShadow: '0 4px 30px rgba(0,0,0,0.8)' }}
              initial={{ opacity: 0, letterSpacing: '0.4em', filter: 'blur(6px)' }}
              animate={{ opacity: [0, 1, 0.6, 1], letterSpacing: '0.04em', filter: 'blur(0px)' }}
              transition={{ duration: 0.6, times: [0, 0.5, 0.65, 1] }}
            >
              {t(tt.title)}
            </motion.h2>
            <motion.p className="mt-4 text-[12px] uppercase tracking-[0.25em] text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>
              <span className="text-accent">&gt;</span> {show.phase === 'dayAnnounce' && lighthouse ? t('day {n} // the lighthouse kept watch all night', { n: String(day).padStart(2, '0') }) : tt.sub(day)}
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
