import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePrefs } from '../lib/prefs';
import { openPresent, presentsLeft, snLevel, xmasOn, type XGame } from '../lib/xmas';
import type { ConsCharm } from '../lib/cosmetics';
import { Charm } from './ConsAura';
import { useCalm, useSaverLevel } from '../lib/motion';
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

/** Snow over everything (it never catches a tap). Pure CSS, so it costs nothing on the main thread. */
export function Snowfall({ n: want = 24, z = 40 }: { n?: number; z?: number }) {
  // the battery saver thins the snow out: half from Gentle (phones), none from High
  const lv = useSaverLevel();
  const n = lv >= 4 ? 0 : lv >= 2 ? Math.ceil(want / 2) : want;
  const flakes = useMemo(() => { const r = seeded(25); return Array.from({ length: n }, () => ({ x: r() * 100, s: 2 + r() * 4, d: 7 + r() * 9, b: -r() * 16, sway: 10 + r() * 30, o: 0.35 + r() * 0.5 })); }, [n]);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: z }}>
      {flakes.map((f, i) => (
        <span key={i} className="xmas-flake" style={{ left: `${f.x}%`, width: f.s, height: f.s, opacity: f.o, animationDuration: `${f.d}s`, animationDelay: `${f.b}s`, ['--sway' as string]: `${f.sway}px` }} />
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
        return <span key={i} className="xmas-bulb absolute h-2.5 w-2 rounded-b-full" style={{ left: `${x}%`, top: y, background: c, boxShadow: `0 0 10px 2px ${c}`, animationDuration: `${1.6 + (i % 4) * 0.4}s`, animationDelay: `${i * 0.15}s` }} />;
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
    toast(t('You found a present! +{n} gingerbread', { n }), 'success');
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

/* ============================================================ Silent Night, inside the games
 * Worn for a game (or with the Frostlight wreath), a Silent Night skin dresses that game for Christmas.
 * Every constellation adds one more thing:
 *  C0 fairy lights along the top and soft snow     C1 a warm glow in the corners
 *  C2 the game's own decorations hanging and swinging (baubles for Mafia, candy canes for Undercover,
 *     presents for Cold Case, bells for Sketch Artist, stockings for Case of the Day)
 *  C3 holly in the bottom corners                  C4 an aurora rippling across the top
 *  C5 golden sparkles                              C6 Santa's sleigh crossing the sky now and then */
const HANG: Record<XGame, ConsCharm> = { mafia: 'bauble', uc: 'cane', cc: 'gift', sk: 'bell', cases: 'stocking', dc: 'bauble' };
const HANG_COL = ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff', '#ff8af0'];

export function XmasGameFx({ game, z = 25 }: { game: XGame; z?: number }) {
  usePrefs();
  const calm = useCalm();
  const lv = snLevel(game);
  if (lv < 0) return null;
  const bulbs = 18;
  return (
    <div aria-hidden data-xmas-game={game} data-xmas-level={lv} className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: z }}>
      {/* C0: fairy lights along the top, soft snow */}
      <svg className="absolute inset-x-0 top-0 h-5 w-full" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 1 Q5 7 10 2 T20 2 T30 2 T40 2 T50 2 T60 2 T70 2 T80 2 T90 2 T100 2" stroke="#1f4d2b" strokeWidth="0.5" fill="none" /></svg>
      {Array.from({ length: bulbs }, (_, i) => {
        const x = (i + 0.5) * (100 / bulbs);
        const c = HANG_COL[i % 4];
        return <span key={i} className={`${calm ? '' : 'xmas-bulb '}absolute h-2 w-1.5 rounded-b-full`} style={{ left: `${x}%`, top: 3 + Math.abs(Math.sin((x / 10) * Math.PI)) * 7, background: c, boxShadow: `0 0 9px 2px ${c}`, animationDuration: '2s', animationDelay: `${(i / bulbs) * 2}s` }} />;
      })}
      {!calm && <Snowfall n={16 + lv * 3} z={0} />}
      {/* C1: a warm glow in the corners */}
      {lv >= 1 && <div className="absolute inset-0" style={{ background: 'radial-gradient(40% 30% at 0% 100%, rgba(255,190,110,0.16), transparent 70%), radial-gradient(40% 30% at 100% 100%, rgba(255,90,100,0.12), transparent 70%)' }} />}
      {/* C2: the game's own decorations, hanging and swinging */}
      {lv >= 2 && [3, 33, 67, 97].map((x, k) => (
        <motion.div key={k} className="absolute top-0 flex flex-col items-center" style={{ left: `${x}%`, transformOrigin: '50% 0%' }} animate={calm ? undefined : { rotate: [-7, 7, -7] }} transition={{ duration: 2.6 + k * 0.4, repeat: Infinity, ease: 'easeInOut' }}>
          <span className="w-px" style={{ height: 14 + (k % 2) * 16, background: 'rgba(255,230,170,0.55)' }} />
          <Charm kind={HANG[game]} color={HANG_COL[(k + 1) % 5]} size={k % 2 ? 22 : 18} />
        </motion.div>
      ))}
      {/* C3: holly in the bottom corners */}
      {lv >= 3 && [0, 1].map((r) => (
        <svg key={r} viewBox="0 0 26 22" className="absolute bottom-1 w-12" style={r ? { right: 4, transform: 'scaleX(-1)' } : { left: 4 }}>
          <path d="M13 12 C8 4 2 6 1 9 C4 9 4 12 2 14 C6 15 10 14 13 12 Z" fill="#1f7a3a" stroke="#0d4a21" strokeWidth="0.8" />
          <path d="M13 12 C18 4 24 6 25 9 C22 9 22 12 24 14 C20 15 16 14 13 12 Z" fill="#26914a" stroke="#0d4a21" strokeWidth="0.8" />
          <circle cx="11" cy="14" r="2.6" fill="#d0142c" /><circle cx="15" cy="14.5" r="2.4" fill="#e8323c" /><circle cx="13" cy="11" r="2.2" fill="#b3102a" />
        </svg>
      ))}
      {/* C4: an aurora rippling across the top */}
      {lv >= 4 && !calm && <motion.div className="absolute inset-x-[-20%] top-[-6%] h-[22%]" style={{ background: 'linear-gradient(90deg, transparent, rgba(60,240,192,0.22), rgba(138,106,255,0.2), rgba(255,138,240,0.14), transparent)', filter: 'blur(22px)', borderRadius: '50%' }} animate={{ x: ['-6%', '6%', '-6%'], scaleY: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }} />}
      {/* C5: golden sparkles */}
      {lv >= 5 && !calm && [[12, 30], [86, 24], [70, 62], [20, 70], [50, 16], [92, 80]].map(([x, y], k) => (
        <motion.span key={k} className="absolute text-[14px]" style={{ left: `${x}%`, top: `${y}%`, color: '#ffe9a8', textShadow: '0 0 8px #ffd24a' }} animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5], rotate: [0, 90] }} transition={{ duration: 2.4, repeat: Infinity, delay: k * 0.7 }}>✦</motion.span>
      ))}
      {/* C6: Santa's sleigh crossing the sky now and then */}
      {lv >= 6 && !calm && (
        <motion.div className="absolute top-[7%] text-[26px]" style={{ filter: 'drop-shadow(0 0 8px rgba(255,224,138,0.9))' }} initial={{ left: '-30%' }} animate={{ left: ['-30%', '115%'], y: [0, -24, 6, -10] }} transition={{ duration: 7, repeat: Infinity, repeatDelay: 14, ease: 'easeInOut' }}>
          <span className="inline-block -scale-x-100">🦌🦌🛷</span>
          <span className="absolute -left-4 top-1/2 h-1 w-16 -translate-y-1/2 rounded-full" style={{ background: 'linear-gradient(270deg, rgba(255,233,168,0.9), transparent)' }} />
        </motion.div>
      )}
    </div>
  );
}

/** Luna's moon in a Silent Night skin: a Santa hat (C2), a holly sprig (C4), a ring of lights (C6). */
export function XmasMoonDress({ size }: { size: number }) {
  usePrefs();
  const lv = snLevel('dc');
  if (lv < 0) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {lv >= 6 && (
        <svg viewBox="-10 -10 120 120" className="absolute -inset-[12%] h-[124%] w-[124%] overflow-visible">
          {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const c = HANG_COL[i % 4]; return <circle key={i} cx={50 + Math.cos(a) * 56} cy={50 + Math.sin(a) * 56} r="2.6" fill={c} style={{ filter: `drop-shadow(0 0 3px ${c})` }}><animate attributeName="opacity" values="0.3;1;0.3" dur="2s" begin={`${(i / 16) * 2}s`} repeatCount="indefinite" /></circle>; })}
        </svg>
      )}
      {lv >= 2 && (
        <svg viewBox="0 0 60 50" className="absolute overflow-visible" style={{ width: size * 0.62, left: size * 0.02, top: -size * 0.3, transform: 'rotate(-22deg)', filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.45))' }}>
          <path d="M6 38 C10 16 26 4 44 8 C50 10 54 16 52 24 C46 20 40 22 38 30 C36 34 40 38 46 38 Z" fill="#d0142c" stroke="#7a0a18" strokeWidth="1" />
          <rect x="2" y="34" width="48" height="10" rx="5" fill="#fff" />
          {[8, 16, 24, 32, 40].map((x) => <circle key={x} cx={x} cy={39} r="3.6" fill="#fff" />)}
          <g><animateTransform attributeName="transform" type="rotate" values="-12 50 24;12 50 24;-12 50 24" dur="2.2s" repeatCount="indefinite" /><circle cx="50" cy="34" r="6" fill="#fff" /></g>
        </svg>
      )}
      {lv >= 4 && (
        <svg viewBox="0 0 26 22" className="absolute" style={{ width: size * 0.3, right: size * 0.02, bottom: size * 0.04 }}>
          <path d="M13 12 C8 4 2 6 1 9 C4 9 4 12 2 14 C6 15 10 14 13 12 Z" fill="#1f7a3a" stroke="#0d4a21" strokeWidth="0.8" />
          <path d="M13 12 C18 4 24 6 25 9 C22 9 22 12 24 14 C20 15 16 14 13 12 Z" fill="#26914a" stroke="#0d4a21" strokeWidth="0.8" />
          <circle cx="11" cy="14" r="2.6" fill="#d0142c" /><circle cx="15" cy="14.5" r="2.4" fill="#e8323c" /><circle cx="13" cy="11" r="2.2" fill="#b3102a" />
        </svg>
      )}
    </div>
  );
}
