import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePrefs } from '../lib/prefs';
import { openPresent, presentsLeft, xmasOn } from '../lib/xmas';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';
import { shouldPlayIntro } from './Intro';

/* ============================================================ Christmas, everywhere
 * Snow drifting over the whole app, a string of lights for the home screens, presents hidden on
 * the screens you visit, and a Christmas layer over the intro. Only during the event, and the
 * snow can be turned off on the event screen. Only transforms and opacity animate. */

function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

export function useXmasFx() { const p = usePrefs(); return xmasOn() && p.xmasFx !== false; }

/** Snow over everything (it never catches a tap). */
export function Snowfall({ n = 38, z = 40 }: { n?: number; z?: number }) {
  const flakes = useMemo(() => { const r = seeded(25); return Array.from({ length: n }, () => ({ x: r() * 100, s: 2 + r() * 4, d: 7 + r() * 9, b: -r() * 16, sway: 10 + r() * 30, o: 0.35 + r() * 0.5 })); }, [n]);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: z }}>
      {flakes.map((f, i) => (
        <motion.span key={i} className="absolute top-[-3%] rounded-full bg-white" style={{ left: `${f.x}%`, width: f.s, height: f.s, opacity: f.o, filter: 'blur(0.4px)', willChange: 'transform' }}
          animate={{ y: ['0vh', '106vh'], x: [0, f.sway, -f.sway / 2, 0] }} transition={{ duration: f.d, repeat: Infinity, delay: f.b, ease: 'linear' }} />
      ))}
    </div>
  );
}

/** A string of twinkling lights along the top of a home screen. */
export function XmasLights() {
  const on = useXmasFx();
  if (!on) return null;
  const colours = ['#ff3b4e', '#ffd60a', '#30d158', '#64d2ff', '#ff9f0a'];
  const n = 22;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-10 overflow-hidden">
      <svg className="absolute inset-x-0 top-0 h-6 w-full" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 1 Q5 8 10 2 T20 2 T30 2 T40 2 T50 2 T60 2 T70 2 T80 2 T90 2 T100 2" stroke="#1f4d2b" strokeWidth="0.6" fill="none" /></svg>
      {Array.from({ length: n }, (_, i) => {
        const x = (i + 0.5) * (100 / n);
        const y = 4 + Math.abs(Math.sin((x / 10) * Math.PI)) * 9;
        const c = colours[i % colours.length];
        return <motion.span key={i} className="absolute h-2.5 w-2 rounded-b-full" style={{ left: `${x}%`, top: y, background: c, boxShadow: `0 0 10px 2px ${c}` }} animate={{ opacity: [1, 0.35, 1] }} transition={{ duration: 1.6 + (i % 4) * 0.4, repeat: Infinity, delay: i * 0.15 }} />;
      })}
    </div>
  );
}

/** The app-wide layer: snow, and now and then a present hidden somewhere on screen. */
export function XmasLayer({ route, inGame }: { route: string; inGame: boolean }) {
  const on = useXmasFx();
  const [present, setPresent] = useState<{ x: number; y: number; key: number } | null>(null);
  useEffect(() => {
    setPresent(null);
    if (!xmasOn() || inGame || !presentsLeft() || Math.random() > 0.45) return;
    const id = setTimeout(() => setPresent({ x: 8 + Math.random() * 74, y: 25 + Math.random() * 55, key: Date.now() }), 1800 + Math.random() * 4000);
    return () => clearTimeout(id);
  }, [route, inGame]);
  const open = () => {
    const n = openPresent();
    setPresent(null);
    if (!n) return;
    sfx.success();
    toast(t('You found a present! +{n} candy canes', { n }), 'success');
  };
  if (!xmasOn()) return null;
  return (
    <>
      {on && !inGame && <Snowfall />}
      <AnimatePresence>
        {present && !inGame && (
          <motion.button key={present.key} type="button" data-present aria-label={t('A present')} onClick={open} className="fixed z-[60] text-[34px]" style={{ left: `${present.x}%`, top: `${present.y}%`, filter: 'drop-shadow(0 0 10px rgba(255,214,90,0.8))' }}
            initial={{ scale: 0, rotate: -30, opacity: 0 }} animate={{ scale: [0, 1.2, 1], rotate: [-30, 10, 0], opacity: 1, y: [0, -6, 0] }} exit={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.6, y: { duration: 1.4, repeat: Infinity } }}>
            🎁
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

/** Over the intro: snow, a "Merry Christmas" line and a Santa hat dropping onto the title. */
export function XmasIntroLayer() {
  // only alongside the intro itself (it plays once per visit)
  const [show, setShow] = useState(shouldPlayIntro);
  useEffect(() => { if (!show) return; const id = setTimeout(() => setShow(false), 6200); return () => clearTimeout(id); }, []);
  if (!xmasOn()) return null;
  return (
    <AnimatePresence>
      {show && (
        <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[300]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          <Snowfall n={60} z={300} />
          <motion.div className="absolute inset-x-0 bottom-[12%] text-center" initial={{ opacity: 0, y: -16 }} animate={{ opacity: [0, 1, 1, 0], y: 0 }} transition={{ delay: 0.4, duration: 5.2, times: [0, 0.15, 0.8, 1] }}>
            <div className="text-[12px] font-bold uppercase tracking-[0.5em] text-[#ffd98a]">✦ {t('Merry Christmas')} ✦</div>
            <div className="mt-2 text-[28px]">🎄 🎁 ❄️</div>
          </motion.div>
          <motion.div className="absolute left-1/2 top-[38%] text-[54px]" initial={{ y: -300, x: '-160%', rotate: -40, opacity: 0 }} animate={{ y: 0, rotate: -18, opacity: [0, 1, 1, 0] }} transition={{ delay: 2.9, duration: 3, times: [0, 0.1, 0.85, 1], type: 'spring', stiffness: 90 }}>🎅</motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
