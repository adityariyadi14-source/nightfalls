import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { IOS } from './ios';
import { t } from '../lib/i18n';
import { useCalm } from '../lib/motion';
import { setIntroActive } from '../lib/introBus';
import { lookOf } from '../lib/look';

/* ============================================================ the way in
 * A short film about a blood moon, picking up where the loading screen leaves off:
 *   0.0  the dark; stars come out one by one
 *   0.6  "In a city that never sleeps…"
 *   1.0  the skyline rises, windows light up, a pale moon climbs from behind the roofs; the camera drifts in
 *   2.8  "…every night has its own game."
 *   3.4  the eclipse: the earth's shadow slides across the moon; as it covers it, the moon turns blood red
 *        and a red glow swells round it
 *   5.2  NIGHTFALLS writes itself in with a sweep of light, then the tagline
 *   6.9  the landing, no fade: the city drops away like a camera lifting; the shadow slides off, the moon
 *        pales again and flies to its place on the home screen; the title flies to the home title
 * Smoothness: only transforms and opacity are animated; stars and windows are plain CSS; nothing blurs.
 * A tap (or Skip) jumps straight to the landing. Once per browser session; never with reduced motion. */
const KEY = 'nightfall.intro.session';
export function shouldPlayIntro() { try { return !sessionStorage.getItem(KEY); } catch { return false; } }
const EASE = [0.22, 1, 0.36, 1] as const;
const LAND_AT = 6900;
const LAND_S = 1.1;
const PALE = 'radial-gradient(circle at 36% 32%, #fff, #eef1fa 42%, #c4cbe0 82%)';
const BLOOD = 'radial-gradient(circle at 38% 34%, #ff8a6e, #d8352a 46%, #7a1010 88%)';
type Box = { x: number; y: number; w: number; h: number };
const boxOf = (el: Element | null): Box | null => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };

/** The moon: a pale disc, a red one over it, and the earth's shadow sliding across. */
function EclipseMoon({ red, shadow, size }: { red: number | number[]; shadow: number | string | (number | string)[]; size: string }) {
  return (
    <div className={`relative overflow-hidden rounded-full ${size}`} style={{ background: PALE }}>
      <motion.div className="absolute inset-0 rounded-full" style={{ background: BLOOD, willChange: 'opacity' }} initial={{ opacity: 0 }} animate={{ opacity: red }} transition={{ delay: 3.9, duration: 1.4, ease: 'easeInOut' }} />
      {/* the shadow: a soft dark disc that slides in from the left, then thins as the red comes through */}
      <motion.div className="absolute inset-[-6%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(8,4,10,0.92) 55%, rgba(8,4,10,0.6) 68%, transparent 72%)', willChange: 'transform, opacity' }}
        initial={{ x: '-120%', opacity: 1 }} animate={{ x: shadow, opacity: [1, 1, 0.35] }} transition={{ delay: 3.4, duration: 2.0, times: [0, 0.55, 1], ease: [0.45, 0, 0.25, 1] }} />
    </div>
  );
}

export function Intro() {
  const [look] = useState(lookOf);
  return look === 'classic' ? <ClassicIntro /> : <ModernIntro />;
}

/* ============================================================ the classic way in
 * Film noir, like the classic home: rain on the glass, two lines typed like a terminal, a flash of
 * lightning, then NIGHTFALLS slams in red with a glitch and lands on the home title. No moon.
 *   0.3  "> In a city that never sleeps…" typed
 *   1.5  "> …every night has its own game." typed
 *   2.8  lightning
 *   3.0  NIGHTFALLS, glitching; 3.8 "Choose your game"
 *   4.9  the landing: the dark lifts and the title flies to the home title */
const C_LAND_AT = 4900;
function ClassicIntro() {
  const calm = useCalm();
  const [on, setOn] = useState(() => shouldPlayIntro() && !calm);
  const [L, setL] = useState<null | { title: Box | null; titleTo: Box | null; size: number; toSize: number }>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const landed = useRef(false);
  const land = () => {
    if (landed.current) return;
    landed.current = true;
    const to = document.querySelector('[data-home-title]');
    // both headings are measured as boxes; the home one is full width with its text centred, so the flight
    // lines up the centres and the tops, never the left edges
    setL({ title: boxOf(titleRef.current), titleTo: boxOf(to), size: titleRef.current ? parseFloat(getComputedStyle(titleRef.current).fontSize) : 64, toSize: to ? parseFloat(getComputedStyle(to).fontSize) : 64 });
    setTimeout(() => { setOn(false); setIntroActive(false); }, 900);
  };
  useEffect(() => {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    if (!on) { setIntroActive(false); return; }
    setIntroActive(true);
    const id = setTimeout(land, C_LAND_AT);
    return () => clearTimeout(id);
  }, []);
  const drops = useMemo(() => Array.from({ length: 46 }, (_, k) => ({ x: (k * 23.7) % 104, d: 0.55 + ((k * 7) % 10) * 0.05, delay: -((k * 13) % 20) * 0.07, o: 0.25 + (k % 5) * 0.12 })), []);
  const lines: [string, number][] = [['In a city that never sleeps…', 0.3], ['…every night has its own game.', 1.5]];
  return (
    <AnimatePresence>
      {on && (
        <motion.div key="cintro" data-intro className="fixed inset-0 z-[100] cursor-pointer overflow-hidden font-mono text-[#e8e2d8]" initial={{ backgroundColor: 'rgba(6,5,6,1)' }} animate={{ backgroundColor: L ? 'rgba(6,5,6,0)' : 'rgba(6,5,6,1)' }} transition={{ duration: 0.7, ease: 'easeInOut' }} onClick={land}>
          {!L && (
            <>
              {/* a red glow from a neon sign somewhere off screen */}
              <motion.div className="absolute inset-0" style={{ background: 'radial-gradient(60% 45% at 50% 55%, rgba(222,28,48,0.28), transparent 70%)', willChange: 'opacity' }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.4, 0.15, 0.5, 1] }} transition={{ delay: 2.9, duration: 1.2, times: [0, 0.2, 0.3, 0.5, 1] }} />
              {drops.map((r, k) => <span key={k} className="nf-rain" style={{ left: `${r.x}%`, opacity: r.o, animationDuration: `${r.d}s`, animationDelay: `${r.delay}s` }} />)}
              {/* scanlines and grain, as on the Mafia poster */}
              <div className="pointer-events-none absolute inset-0 opacity-40" style={{ background: 'repeating-linear-gradient(0deg, transparent 0 3px, rgba(222,28,48,0.08) 3px 4px)' }} />
              {/* lightning */}
              <motion.div className="pointer-events-none absolute inset-0 bg-white" style={{ willChange: 'opacity' }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.85, 0, 0.5, 0] }} transition={{ delay: 2.75, duration: 0.45, times: [0, 0.15, 0.35, 0.5, 1] }} />
              {/* the typed lines */}
              <div className="absolute inset-x-0 top-[20%] mx-auto max-w-md space-y-2 px-6 text-[13px] uppercase tracking-[0.18em] sm:text-[15px]">
                {lines.map(([text, delay]) => (
                  <motion.p key={text} className="flex gap-2" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0.45] }} transition={{ delay, duration: 2.6, times: [0, 0.05, 0.8, 1] }}>
                    <span className="shrink-0 text-[#de1c30]">&gt;</span>
                    <span className="min-w-0" style={{ animation: `nf-type 1s steps(28) ${delay}s both` }}>{t(text)}</span>
                  </motion.p>
                ))}
              </div>
              {/* the title, slammed in with a glitch */}
              <div className="absolute inset-x-0 top-[44%] flex flex-col items-center">
                <motion.div className="relative" initial={{ opacity: 0, scale: 1.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 3.0, duration: 0.35, ease: [0.2, 0.9, 0.3, 1.2] }}>
                  <motion.h1 aria-hidden className="title absolute inset-0 text-[clamp(3rem,13vw,6.5rem)] leading-[0.85] text-[#de1c30]" style={{ mixBlendMode: 'screen' }} initial={{ x: 0 }} animate={{ x: [0, -6, 4, -2, 0, 3, 0], opacity: [0.9, 0.9, 0.6, 0.9, 0.3, 0.7, 0] }} transition={{ delay: 3.05, duration: 0.9 }}>Nightfalls</motion.h1>
                  <motion.h1 aria-hidden className="title absolute inset-0 text-[clamp(3rem,13vw,6.5rem)] leading-[0.85] text-[#5ff0c0]" style={{ mixBlendMode: 'screen' }} initial={{ x: 0 }} animate={{ x: [0, 6, -4, 3, 0, -2, 0], opacity: [0.6, 0.6, 0.4, 0.6, 0.2, 0.4, 0] }} transition={{ delay: 3.05, duration: 0.9 }}>Nightfalls</motion.h1>
                  <h1 ref={titleRef} className="title text-glow relative text-[clamp(3rem,13vw,6.5rem)] leading-[0.85]">Nightfalls</h1>
                </motion.div>
                <motion.p className="mt-3 text-[12px] uppercase tracking-[0.3em] text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.8, duration: 0.5 }}>{t('Choose your game')}</motion.p>
              </div>
              <button type="button" onClick={(e) => { e.stopPropagation(); land(); }} className="absolute right-4 top-[max(14px,env(safe-area-inset-top))] z-10 border border-white/20 bg-black/50 px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-[#c9bfae]">{t('Skip')}</button>
            </>
          )}
          {/* the landing: the title flies onto the home title; the posters are already there underneath */}
          {L?.title && L.titleTo && (
            <motion.h1 className="title text-glow pointer-events-none fixed m-0 whitespace-nowrap text-center leading-[0.85]" style={{ left: L.titleTo.x, top: L.titleTo.y, width: L.titleTo.w, fontSize: L.toSize, transformOrigin: '50% 0', willChange: 'transform' }}
              initial={{ x: L.title.x + L.title.w / 2 - (L.titleTo.x + L.titleTo.w / 2), y: L.title.y - L.titleTo.y, scale: L.size / L.toSize }}
              animate={{ x: 0, y: 0, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}>Nightfalls</motion.h1>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ModernIntro() {
  const calm = useCalm();
  const [on, setOn] = useState(() => shouldPlayIntro() && !calm);
  const [landing, setLanding] = useState<null | { moon: Box | null; moonTo: Box | null; title: Box | null; titleTo: Box | null; titleSize: number; titleToSize: number }>(null);
  const moonRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const city = useAnimationControls();
  const landed = useRef(false);
  const startedAt = useRef(Date.now());

  const land = () => {
    if (landed.current) return;
    landed.current = true;
    const homeTitle = document.querySelector('[data-home-title]');
    const homeMoon = document.querySelector('[data-home-moon="home"] > div:last-child') ?? document.querySelector('[data-home-moon="home"]');
    const titleSize = titleRef.current ? parseFloat(getComputedStyle(titleRef.current).fontSize) : 52;
    const titleToSize = homeTitle ? parseFloat(getComputedStyle(homeTitle).fontSize) : 34;
    setLanding({ moon: boxOf(moonRef.current), moonTo: boxOf(homeMoon), title: boxOf(titleRef.current?.firstElementChild ?? null), titleTo: boxOf(homeTitle), titleSize, titleToSize });
    city.start({ y: '110%', transition: { duration: LAND_S * 0.9, ease: [0.5, 0, 0.75, 0] } });
    setTimeout(() => { setOn(false); setIntroActive(false); }, LAND_S * 1000 + 60);
  };
  useEffect(() => {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    if (!on) { setIntroActive(false); return; }
    setIntroActive(true);
    const id = setTimeout(land, LAND_AT);
    return () => clearTimeout(id);
  }, []);

  const stars = useMemo(() => Array.from({ length: 70 }, (_, k) => ({ x: (k * 37.7) % 100, y: (k * 23.3) % 70, s: k % 9 ? 1.5 : 2.5, d: 0.1 + (k % 14) * 0.08, o: 0.35 + (k % 4) * 0.15 })), []);
  const roofs = useMemo(() => Array.from({ length: 22 }, (_, k) => ({ w: 3 + ((k * 37) % 6), h: 110 + ((k * 53) % 190), win: 2 + ((k * 7) % 5), spire: k % 6 === 3 })), []);
  const name = 'Nightfalls';
  const L = landing;
  // how red the moon was when the landing began (a skip before the eclipse lands a pale moon)
  const redAtLanding = Date.now() - startedAt.current > 5200 ? 1 : 0;
  return (
    <AnimatePresence>
      {on && (
        <motion.div
          key="intro"
          data-intro
          className="fixed inset-0 z-[100] cursor-pointer overflow-hidden"
          style={{ fontFamily: IOS.display, color: '#fff' }}
          initial={{ backgroundColor: 'rgba(0,0,0,1)' }}
          animate={{ backgroundColor: L ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)' }}
          transition={{ duration: LAND_S * 0.8, ease: 'easeInOut' }}
          onClick={land}
        >
          <motion.div className="absolute inset-0" style={{ willChange: 'transform' }} initial={{ scale: 1 }} animate={{ scale: 1.08 }} transition={{ duration: 7.2, ease: 'easeInOut' }}>
            {!L && (
              <>
                {/* the sky: cool blue at first, warmed red by the eclipse */}
                <motion.div className="absolute inset-0" style={{ background: 'radial-gradient(70% 55% at 50% 42%, rgba(70,90,170,0.42), rgba(20,22,50,0.3) 45%, transparent 75%)', willChange: 'opacity' }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0.35] }} transition={{ duration: 5.6, times: [0, 0.4, 0.7, 1] }} />
                <motion.div className="absolute inset-0" style={{ background: 'radial-gradient(65% 50% at 50% 40%, rgba(200,40,40,0.4), rgba(80,10,20,0.25) 45%, transparent 75%)', willChange: 'opacity' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.2, duration: 1.6, ease: 'easeInOut' }} />
                {stars.map((s, k) => <span key={k} className="intro-on absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s`, ['--o' as string]: s.o }} />)}
                <motion.span className="absolute h-px w-40" style={{ left: '62%', top: '14%', background: 'linear-gradient(90deg, transparent, #fff)', rotate: '-24deg', willChange: 'transform, opacity' }} initial={{ opacity: 0, x: 0, y: 0 }} animate={{ opacity: [0, 1, 0], x: -260, y: 120 }} transition={{ delay: 2.2, duration: 0.9, ease: 'easeIn' }} />
                {/* the moon, climbing from behind the roofs */}
                <motion.div className="absolute left-1/2" style={{ top: '38%', x: '-50%', willChange: 'transform' }} initial={{ y: 260 }} animate={{ y: -30 }} transition={{ delay: 1.0, duration: 3.0, ease: EASE }}>
                  {/* halos: pale, then a blood-red one that swells with the eclipse */}
                  <motion.div className="absolute -inset-[110%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(238,241,250,0.24), rgba(238,241,250,0.05) 40%, transparent 68%)', willChange: 'opacity' }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ delay: 1.2, duration: 4.2, times: [0, 0.3, 0.7, 1] }} />
                  <motion.div className="absolute -inset-[150%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,70,50,0.38), rgba(160,20,20,0.12) 38%, transparent 66%)', willChange: 'transform, opacity' }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: [0.6, 1.08, 1] }} transition={{ delay: 4.4, duration: 1.8, ease: EASE }} />
                  <div ref={moonRef}><EclipseMoon red={1} shadow={['-120%', '0%', '0%']} size="h-[124px] w-[124px] sm:h-[156px] sm:w-[156px]" /></div>
                </motion.div>
              </>
            )}
            {/* the city: in the landing it drops away below, the camera lifting into the home sky */}
            <motion.div className="absolute inset-x-0 bottom-0" style={{ willChange: 'transform' }} initial={{ y: 0 }} animate={city}>
              <motion.div className="flex items-end" style={{ willChange: 'transform' }} initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ delay: 0.9, duration: 2.2, ease: EASE }}>
                {roofs.map((r, k) => (
                  <div key={k} className="relative shrink-0" style={{ width: `${r.w}%`, height: r.h, background: 'linear-gradient(180deg, #11142a, #06070f)', boxShadow: 'inset 0 1px 0 rgba(207,227,255,0.28), inset 1px 0 0 rgba(207,227,255,0.06)' }}>
                    {r.spire && <div className="absolute -top-8 left-1/2 h-8 w-1 -translate-x-1/2 bg-[#11142a]" />}
                    {Array.from({ length: r.win * 2 }, (_, j) => <span key={j} className="intro-on absolute h-1.5 w-1" style={{ left: `${14 + (j % 4) * 20}%`, top: 16 + ((j * 29 + k * 11) % Math.max(10, r.h - 30)), background: j % 2 ? '#ffd27a' : '#ffe9b0', animationDelay: `${1.6 + ((k * 7 + j * 3) % 20) * 0.07}s`, animationDuration: '0.25s', ['--o' as string]: 0.7 }} />)}
                  </div>
                ))}
              </motion.div>
            </motion.div>
          </motion.div>

          {!L && (
            <>
              {[['In a city that never sleeps…', 0.6, 2.1], ['…every night has its own game.', 2.8, 2.2]].map(([text, delay, dur]) => (
                <div key={text as string} className="absolute inset-x-0 top-[15%] px-6 text-center" style={{ fontFamily: IOS.font }}>
                  <motion.p className="text-[17px] tracking-[0.01em] sm:text-[20px]" style={{ color: 'rgba(235,235,245,0.75)', willChange: 'transform, opacity' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: [0, 1, 1, 0], y: [8, 0, 0, -6] }} transition={{ delay: delay as number, duration: dur as number, times: [0, 0.25, 0.8, 1] }}>{t(text as string)}</motion.p>
                </div>
              ))}
              {/* the title */}
              <div className="absolute inset-x-0 top-[54%] flex flex-col items-center sm:top-[58%]">
                <div ref={titleRef} className="relative flex overflow-hidden text-[46px] font-bold tracking-[-0.035em] sm:text-[72px]" aria-label={name}>
                  <span className="relative flex">
                    {name.split('').map((ch, k) => <motion.span key={k} style={{ willChange: 'transform, opacity' }} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 5.2 + k * 0.055, duration: 0.7, ease: EASE }}>{ch}</motion.span>)}
                  </span>
                  <motion.span className="pointer-events-none absolute inset-y-0 w-1/3" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,180,160,0.5), transparent)', mixBlendMode: 'overlay', willChange: 'transform' }} initial={{ x: '-120%' }} animate={{ x: '360%' }} transition={{ delay: 6.0, duration: 0.8, ease: 'easeInOut' }} />
                </div>
                <motion.p className="mt-2 text-[15px] tracking-[0.02em] sm:text-[17px]" style={{ color: IOS.label2, fontFamily: IOS.font }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 6.15, duration: 0.6 }}>{t('The night is young.')}</motion.p>
              </div>
              {/* letterbox bars */}
              <motion.div className="pointer-events-none absolute inset-x-0 top-0 h-[8vh] origin-top bg-black" style={{ willChange: 'transform' }} initial={{ scaleY: 1 }} animate={{ scaleY: [1, 1, 0] }} transition={{ duration: 6.9, times: [0, 0.88, 1] }} />
              <motion.div className="pointer-events-none absolute inset-x-0 bottom-0 h-[8vh] origin-bottom bg-black" style={{ willChange: 'transform' }} initial={{ scaleY: 1 }} animate={{ scaleY: [1, 1, 0] }} transition={{ duration: 6.9, times: [0, 0.88, 1] }} />
              <button type="button" onClick={(e) => { e.stopPropagation(); land(); }} className="absolute right-4 top-[max(14px,env(safe-area-inset-top))] z-10 h-8 rounded-full px-3.5 text-[13px] font-semibold" style={{ background: 'rgba(118,118,128,0.3)', color: '#fff', fontFamily: IOS.font }}>{t('Skip')}</button>
            </>
          )}

          {/* the landing: the shadow slides off, the moon pales and flies to its place; the title follows */}
          {L?.moon && L.moonTo && (
            // sits where it will end up and is moved/scaled from where it was: transform only, so it stays on the GPU
            <motion.div className="pointer-events-none fixed overflow-hidden rounded-full" style={{ left: L.moonTo.x, top: L.moonTo.y, width: L.moonTo.w, height: L.moonTo.h, background: PALE, boxShadow: '0 0 40px rgba(238,241,250,0.3)', transformOrigin: '0 0', willChange: 'transform' }}
              initial={{ x: L.moon.x - L.moonTo.x, y: L.moon.y - L.moonTo.y, scale: L.moon.w / L.moonTo.w }}
              animate={{ x: 0, y: 0, scale: 1 }}
              transition={{ duration: LAND_S, ease: [0.65, 0, 0.35, 1] }}>
              <motion.div className="absolute inset-0" style={{ background: BLOOD }} initial={{ opacity: redAtLanding }} animate={{ opacity: 0 }} transition={{ duration: LAND_S * 0.9, ease: 'easeInOut' }} />
              <motion.div className="absolute inset-[-6%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(8,4,10,0.92) 55%, rgba(8,4,10,0.6) 68%, transparent 72%)' }} initial={{ x: '0%', opacity: redAtLanding ? 0.35 : 0 }} animate={{ x: '125%', opacity: 0 }} transition={{ duration: LAND_S * 0.8, ease: 'easeIn' }} />
            </motion.div>
          )}
          {L?.title && L.titleTo && (
            <motion.div className="pointer-events-none fixed whitespace-nowrap font-bold leading-none" style={{ fontFamily: IOS.display, letterSpacing: '-0.025em', left: L.titleTo.x, top: L.titleTo.y + (L.titleTo.h - L.titleToSize) / 2, fontSize: L.titleToSize, transformOrigin: '0 0', willChange: 'transform' }}
              initial={{ x: L.title.x - L.titleTo.x, y: L.title.y + (L.title.h - L.titleSize) / 2 - (L.titleTo.y + (L.titleTo.h - L.titleToSize) / 2), scale: L.titleSize / L.titleToSize }}
              animate={{ x: 0, y: 0, scale: 1 }}
              transition={{ duration: LAND_S, ease: [0.65, 0, 0.35, 1] }}>{name}</motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
