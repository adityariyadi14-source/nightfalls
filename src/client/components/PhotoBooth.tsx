import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ the photo booth (profile frame wishes)
 * A frame is worn round your own face, so a frame wish is a trip to an old photo booth:
 *  1. the booth: a velvet curtain, a marquee of bulbs. Tap to step in.
 *  2. inside: 3·2·1 and a flash for every wish (the last one a little warm when something good is coming).
 *  3. the strips come out of the slot: one big photo for a single wish, strips of four for ten. The photos
 *     develop one by one, rarest last, each with a reveal that grows with its rarity (see Photo).
 *  4. a Mythical jams the machine: it shudders, a red lamp blinks, a puff of smoke, and the Mythical
 *     comes out on its own, big, developing slowly.
 *  5. the strips: names and New / duplicate marks; tap a photo to see it big.
 * Light stays soft (no white-out flashes), and a tap always moves things on. */

export interface BoothPhoto { key: string | number; rank: number; mythic?: boolean; color: string; face: (size: number) => ReactNode; name: string; badge: ReactNode }
type Phase = 'booth' | 'curtain' | 'shoot' | 'jam' | 'mythic' | 'print' | 'done';

const RED = '#b3122a', CREAM = '#f6efe2';
/** the backdrop behind you in each photo, by rarity (common → mythical) */
const BACKDROP = [
  'linear-gradient(160deg, #6b6f78, #3b3e45)',
  'linear-gradient(160deg, #2f6fb5, #173a63)',
  'linear-gradient(160deg, #7a3fc0, #3a1d63)',
  'linear-gradient(160deg, #c99a2e, #6b4810)',
  'radial-gradient(circle at 50% 40%, #ff6f8a, #8a0f2a 70%, #3a0410)'
];

function Bulbs({ n, on }: { n: number; on: boolean }) {
  return (
    <>
      {Array.from({ length: n }, (_, k) => (
        <span key={k} className="inline-block h-[7px] w-[7px] rounded-full" style={{ background: on && k % 2 === 0 ? '#ffe9a8' : '#7a5a2a', boxShadow: on && k % 2 === 0 ? '0 0 6px #ffd56a' : undefined, transition: 'background 0.4s' }} />
      ))}
    </>
  );
}

/** How long each rarity takes to develop, and how long to wait before the next photo starts (s). */
const DEV = [0.6, 0.8, 1.0, 1.4, 1.8];
const GAP = [0.28, 0.4, 0.6, 1.1, 1.4];
const TINT = ['#ffffff', '#7fb8ff', '#c79bff', '#ffd36b', '#ff8fb1'];

/**
 * One photo: a blank that develops into the picture at `at` seconds, and then a reveal that grows with
 * its rarity. Common: just the picture. Rare: a blue sheen sweeps across. Epic: a violet sheen and stars
 * popping round it. Legendary: a gold foil edge, a gold sheen, gold dust rising and a little jump.
 * Mythical: a turning holographic edge, a rose glow, sparks and a bigger jump. `instant`: all shown at once.
 */
function Photo({ p, w, at, instant, onOpen }: { p: BoothPhoto; w: number; at: number; instant?: boolean; onOpen?: () => void }) {
  const r = p.rank;
  const dev = DEV[r];
  const after = instant ? 0 : at + dev * 0.8;
  const tint = TINT[r];
  const now = instant ? { duration: 0 } : null;
  return (
    <motion.div className="relative" style={{ width: w, height: w * 1.05 }}
      initial={false} animate={r >= 3 && !instant ? { scale: [1, r === 4 ? 1.16 : 1.1, 1] } : { scale: 1 }}
      transition={{ delay: after, duration: 0.55, ease: [0.3, 1.6, 0.5, 1] }}>
      {/* the glow behind a Legendary or Mythical */}
      {r >= 3 && <motion.div className="pointer-events-none absolute -inset-[18%] rounded-full" style={{ background: `radial-gradient(closest-side, ${tint}66, transparent 70%)` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.55] }} transition={now ?? { delay: after, duration: 1.4 }} />}
      {/* the holographic edge of a Mythical */}
      {r === 4 && <motion.div className="booth-holo pointer-events-none absolute -inset-[5px] rounded-[4px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={now ?? { delay: after, duration: 0.6 }} />}
      {/* gold foil edge */}
      {r === 3 && <motion.div className="pointer-events-none absolute -inset-[4px] rounded-[3px]" style={{ background: 'linear-gradient(135deg, #fff2b8, #c99a2e 30%, #ffe08a 50%, #a8761a 70%, #fff2b8)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={now ?? { delay: after, duration: 0.5 }} />}
      <button type="button" data-booth-photo={r} onClick={(e) => { e.stopPropagation(); onOpen?.(); }} className="relative block h-full w-full overflow-hidden" style={{ background: '#d8cdb8' }}>
        <motion.div className="absolute inset-0 flex items-center justify-center" style={{ background: BACKDROP[r] }}
          initial={instant ? false : { opacity: 0, filter: 'sepia(1) brightness(1.6) contrast(0.6)' }}
          animate={{ opacity: 1, filter: 'sepia(0) brightness(1) contrast(1)' }}
          transition={now ?? { duration: dev, delay: at, ease: 'easeOut' }}>
          {p.face(Math.round(w / 2.05))}
        </motion.div>
        {/* a sheen sweeping across, in the rarity's colour */}
        {r >= 1 && !instant && (
          <motion.span className="pointer-events-none absolute inset-y-0 w-[45%]" style={{ background: `linear-gradient(100deg, transparent, ${tint}${r >= 3 ? 'cc' : '88'}, transparent)`, mixBlendMode: 'screen' }}
            initial={{ x: '-120%' }} animate={{ x: '260%' }} transition={{ delay: after, duration: r >= 3 ? 0.9 : 0.7, ease: 'easeInOut' }} />
        )}
        {/* the paper's own sheen */}
        <span className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.18), transparent 40%)' }} />
      </button>
      {/* stars popping round an Epic and up */}
      {r >= 2 && !instant && Array.from({ length: r >= 3 ? 8 : 6 }, (_, k) => {
        const ang = (k / (r >= 3 ? 8 : 6)) * Math.PI * 2 + 0.4;
        return (
          <motion.span key={k} className="pointer-events-none absolute left-1/2 top-1/2 text-[13px] leading-none" style={{ color: tint, textShadow: `0 0 6px ${tint}` }}
            initial={{ x: '-50%', y: '-50%', scale: 0, opacity: 0 }}
            animate={{ x: ['-50%', `calc(-50% + ${Math.cos(ang) * w * 0.62}px)`], y: ['-50%', `calc(-50% + ${Math.sin(ang) * w * 0.66}px)`], scale: [0, 1.2, 0], opacity: [0, 1, 0] }}
            transition={{ delay: after + k * 0.04, duration: 0.9, ease: 'easeOut' }}>✦</motion.span>
        );
      })}
      {/* gold dust (or rose sparks) rising from a Legendary or Mythical */}
      {r >= 3 && !instant && Array.from({ length: r === 4 ? 14 : 9 }, (_, k) => (
        <motion.span key={`d${k}`} className="pointer-events-none absolute rounded-full" style={{ left: `${8 + ((k * 37) % 84)}%`, bottom: '4%', width: 2 + (k % 3), height: 2 + (k % 3), background: k % 3 ? tint : '#ffffff', boxShadow: `0 0 6px ${tint}` }}
          initial={{ y: 0, opacity: 0 }} animate={{ y: -w * (0.7 + (k % 4) * 0.15), opacity: [0, 1, 0] }} transition={{ delay: after + 0.15 + (k % 5) * 0.08, duration: 1.6, ease: 'easeOut' }} />
      ))}
    </motion.div>
  );
}

export function PhotoBooth({ photos, onDone }: { photos: BoothPhoto[]; onDone: () => void }) {
  const n = photos.length;
  const single = n === 1;
  const best = Math.max(...photos.map((p) => p.rank));
  const mythics = photos.filter((p) => p.mythic);
  const [phase, setPhase] = useState<Phase>('booth');
  const [count, setCount] = useState(3);
  const [shut, setShut] = useState(false); // the shutter blades are closed
  const [snapped, setSnapped] = useState(false);
  const [instant, setInstant] = useState(false); // a tap during printing: everything developed at once
  const [mythicShown, setMythicShown] = useState(false);
  const [big, setBig] = useState<BoothPhoto | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const strips = useMemo(() => { const out: BoothPhoto[][] = []; for (let i = 0; i < n; i += 4) out.push(photos.slice(i, i + 4)); return out; }, [photos]);
  // a photo's width: one big one for a single wish; strips of four side by side for ten
  // when each photo starts developing (s after the strips start coming out), in the order they sit in the strips
  const times = useMemo(() => { let t = single ? 0.6 : 1.0; return photos.map((p) => { const at = t; t += GAP[p.rank]; return at; }); }, [photos]);
  const finishAt = photos.length ? times[times.length - 1] + DEV[photos[photos.length - 1].rank] + 0.9 : 1;
  const cellW = single ? Math.min(240, vw * 0.6) : Math.max(64, Math.min(118, (vw - 40) / strips.length - 26, (vh - 250) / 4.6));

  // the booth's own clock
  useEffect(() => {
    clear();
    if (phase === 'curtain') { sfx.whoosh(); later(900, () => setPhase('shoot')); }
    if (phase === 'shoot') {
      setCount(3);
      setSnapped(false);
      [2, 1].forEach((c, k) => later(650 * (k + 1), () => { setCount(c); sfx.tick(); }));
      sfx.tick();
      // one heavy shot: the blades close, hold, and open again (no flash)
      later(1950, () => { setShut(true); sfx.shutter(); });
      later(2130, () => sfx.stamp()); // the blades meet: a heavy, dull thud in the dark
      later(2500, () => { setShut(false); setSnapped(true); });
      later(3500, () => setPhase(mythics.length ? 'jam' : 'print'));
    }
    if (phase === 'jam') {
      sfx.glitch();
      later(500, () => sfx.buzz());
      later(1500, () => sfx.glitch());
      later(2600, () => setPhase('mythic'));
    }
    if (phase === 'mythic') {
      sfx.wishMerge();
      later(1400, () => sfx.wishFanfare(4));
    }
    if (phase === 'print') {
      sfx.paper();
      // a sound for each photo as it develops, rising with its rarity
      photos.forEach((p, k) => later((times[k] + DEV[p.rank] * 0.8) * 1000, () => (p.rank >= 1 ? sfx.wishItem(p.rank) : sfx.paper())));
      later(finishAt * 1000, () => { setPhase('done'); best >= 3 ? sfx.wishFanfare(best) : sfx.success(); });
    }
  }, [phase]);

  /** a tap always moves things on */
  const advance = () => {
    if (phase === 'booth') { sfx.click(); setPhase('curtain'); return; }
    if (phase === 'curtain' || phase === 'shoot') { setShut(false); setPhase(mythics.length ? 'jam' : 'print'); return; }
    if (phase === 'jam') { setPhase('mythic'); return; }
    if (phase === 'mythic') { setMythicShown(true); setPhase('print'); return; }
    if (phase === 'print') { clear(); setInstant(true); setPhase('done'); }
  };

  const outside = phase === 'booth' || phase === 'curtain' || phase === 'jam';
  return (
    <div data-photo-booth className="absolute inset-0 overflow-hidden" style={{ background: 'radial-gradient(70% 50% at 50% 30%, #2a1418, #0a0506 75%)' }} onClick={advance}>
      {/* the booth from outside: the curtain, the marquee, the slot */}
      <AnimatePresence>
        {outside && (
          <motion.div key="booth" className="absolute inset-0 flex items-center justify-center" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.5 }}>
            <motion.div className="relative flex flex-col items-center" style={{ width: Math.min(300, vw * 0.72) }}
              animate={phase === 'jam' ? { x: [0, -5, 6, -4, 5, -3, 0], rotate: [0, -0.8, 0.9, -0.6, 0.5, 0] } : { x: 0, rotate: 0 }}
              transition={phase === 'jam' ? { duration: 0.6, repeat: 3 } : undefined}>
              {/* marquee */}
              <div className="relative w-full rounded-t-[22px] border-[3px] px-4 pb-2 pt-3 text-center" style={{ borderColor: '#c9a24a', background: 'linear-gradient(180deg, #5a0e1c, #320710)' }}>
                <div className="flex justify-center gap-[6px]"><Bulbs n={12} on /></div>
                <div className="my-1 font-['Anton'] text-[34px] uppercase leading-none tracking-[0.25em]" style={{ color: '#ffe3a0', textShadow: '0 0 10px rgba(255,200,90,0.45)' }}>{t('Photos')}</div>
                <div className="flex justify-center gap-[6px]"><Bulbs n={12} on={phase !== 'jam'} /></div>
              </div>
              {/* the cabinet and its curtain */}
              <div className="relative w-full overflow-hidden border-x-[3px] border-b-[3px]" style={{ borderColor: '#c9a24a', height: Math.min(330, vh * 0.42), background: '#1a0d10' }}>
                <motion.div className="absolute inset-y-0 left-0 w-[58%]" style={{ background: `repeating-linear-gradient(90deg, ${RED} 0 14px, #8a0c20 14px 22px, #c41a34 22px 30px)`, boxShadow: 'inset -10px 0 18px rgba(0,0,0,0.45)', transformOrigin: '0 50%' }}
                  animate={phase === 'curtain' ? { scaleX: 0.25 } : { scaleX: 1 }} transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }} />
                <div className="absolute inset-y-0 right-0 flex w-[42%] flex-col items-center justify-center gap-3" style={{ background: 'linear-gradient(180deg, #2a1418, #120709)' }}>
                  <div className="rounded-[6px] border border-[#c9a24a]/60 px-2 py-1 text-center font-mono text-[10px] uppercase leading-tight tracking-[0.15em] text-[#f0d9a0]">{n} {t(n === 1 ? 'pose' : 'poses')}</div>
                  <div className="h-[26px] w-[8px] rounded-full bg-black shadow-[inset_0_0_0_2px_#c9a24a]" title="coin slot" />
                  {/* the red lamp that blinks when the machine jams */}
                  <motion.span className="h-3 w-3 rounded-full" style={{ background: phase === 'jam' ? '#ff2a3a' : '#4a0d15' }} animate={phase === 'jam' ? { opacity: [1, 0.2, 1] } : { opacity: 1 }} transition={phase === 'jam' ? { duration: 0.35, repeat: Infinity } : undefined} />
                </div>
                {/* smoke when it jams */}
                {phase === 'jam' && [0, 1, 2, 3].map((k) => (
                  <motion.span key={k} className="absolute rounded-full" style={{ left: `${62 + k * 7}%`, bottom: '8%', width: 26 + k * 6, height: 26 + k * 6, background: 'radial-gradient(circle, rgba(200,200,210,0.55), transparent 70%)' }}
                    initial={{ y: 0, opacity: 0, scale: 0.5 }} animate={{ y: -120 - k * 20, opacity: [0, 0.8, 0], scale: 1.6 }} transition={{ duration: 1.8, delay: 0.6 + k * 0.35, ease: 'easeOut' }} />
                ))}
              </div>
              {/* the print slot */}
              <div className="mt-2 h-[8px] w-[60%] rounded-full bg-black shadow-[inset_0_0_0_2px_#c9a24a]" />
            </motion.div>
            <div className="pointer-events-none absolute inset-x-0 bottom-[9%] text-center text-[13px] uppercase tracking-[0.3em] text-white/70">
              {phase === 'booth' ? t('Tap to step in') : phase === 'jam' ? t('The machine is stuck…') : ''}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* inside: the countdown, then one heavy shot of the shutter */}
      {phase === 'shoot' && (
        <motion.div className="absolute inset-0 flex flex-col items-center justify-center" animate={shut ? { x: [0, -6, 5, -3, 0], y: [0, 3, -2, 0] } : { x: 0, y: 0 }} transition={{ duration: 0.35 }}>
          <div className="relative flex h-44 w-44 items-center justify-center rounded-full" style={{ background: 'radial-gradient(circle at 40% 35%, #3a3f4a, #0b0c10 70%)', boxShadow: '0 0 0 10px #1c1e24, 0 0 0 12px #c9a24a55' }}>
            <div className="h-20 w-20 rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #6a7a9a, #10131c 65%)' }} />
            {!snapped && !shut && <motion.div key={count} className="absolute font-['Anton'] text-[64px] text-white" initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{count}</motion.div>}
            {snapped && <motion.div className="absolute text-[14px] font-bold uppercase tracking-[0.3em] text-[#ffe3a0]" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>{t('Snap!')}</motion.div>}
          </div>
          <div className="mt-6 font-mono text-[13px] uppercase tracking-[0.3em] text-white/70">{snapped ? `📸 × ${n}` : t('Smile!')}</div>
        </motion.div>
      )}
      {/* the shutter: an iris closing over the whole screen to dark and opening again (no white flash) */}
      {phase === 'shoot' && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <defs>
            <mask id="booth-iris">
              <rect x="-200" y="-200" width="400" height="400" fill="white" />
              <motion.circle cx="0" cy="0" fill="black" initial={false} animate={{ r: shut ? 0 : 170 }} transition={{ duration: shut ? 0.2 : 0.5, ease: shut ? [0.7, 0, 1, 1] : [0, 0, 0.25, 1] }} />
            </mask>
          </defs>
          <rect x="-200" y="-200" width="400" height="400" fill="#0b0a0c" mask="url(#booth-iris)" />
          {/* the seams between the blades, turning as the iris closes */}
          <motion.g initial={false} animate={{ rotate: shut ? 40 : 0, opacity: shut ? 1 : 0 }} transition={{ duration: shut ? 0.2 : 0.5 }} style={{ transformOrigin: '0px 0px' }}>
            {Array.from({ length: 7 }, (_, k) => {
              const a = (k * 2 * Math.PI) / 7;
              return <line key={k} x1="0" y1="0" x2={Math.cos(a) * 30 - Math.sin(a) * 200} y2={Math.sin(a) * 30 + Math.cos(a) * 200} stroke="#2c2832" strokeWidth="1.2" />;
            })}
          </motion.g>
        </svg>
      )}

      {/* a Mythical comes out on its own */}
      <AnimatePresence>
        {phase === 'mythic' && mythics[0] && (
          <motion.div key="myth" className="absolute inset-0 flex flex-col items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="absolute inset-x-0 top-[8%] text-center font-serif text-[clamp(1rem,4.5vw,1.6rem)] italic tracking-[0.08em] text-[#ffd0d8]" initial={{ opacity: 0, scaleX: 1.3 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ delay: 0.6, duration: 0.8 }}>{t('The Absolute Mythical.')}</motion.div>
            <motion.div className="rounded-[6px] p-3 pb-12" style={{ background: CREAM, boxShadow: '0 30px 60px -20px #000, 0 0 60px -10px rgba(255,120,150,0.45)' }}
              initial={{ y: vh * 0.6, rotate: 6 }} animate={{ y: 0, rotate: -2 }} transition={{ type: 'spring', stiffness: 60, damping: 14 }}>
              <Photo p={mythics[0]} w={Math.min(260, vw * 0.66)} at={0.9} />
              <div className="mt-3 text-center font-['Permanent_Marker'] text-[22px] text-[#2a1a10]">{mythics[0].name}</div>
            </motion.div>
            <div className="mt-6 text-[12px] uppercase tracking-[0.3em] text-white/60">{t('Tap to continue')}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the strips, out of the slot */}
      {(phase === 'print' || phase === 'done') && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
          <div className="flex items-start justify-center gap-4">
            {strips.map((strip, s) => (
              <motion.div key={s} data-booth-strip className="flex flex-col gap-2 p-2 pb-3" style={{ background: CREAM, boxShadow: '0 20px 40px -18px #000' }}
                initial={{ y: -vh * 0.5, opacity: 0, rotate: 0 }} animate={{ y: 0, opacity: 1, rotate: (s - (strips.length - 1) / 2) * 2.5 }} transition={{ delay: s * 0.25, type: 'spring', stiffness: 70, damping: 15 }}>
                {strip.map((p, k) => (
                  <div key={p.key} className="flex flex-col items-center">
                    <Photo p={p} w={cellW} at={times[s * 4 + k]} instant={instant} onOpen={() => { if (phase === 'done') { sfx.select(); setBig(p); } }} />
                    {!single && <div className="mt-0.5 w-full truncate text-center text-[10px] font-semibold leading-tight text-[#2a1a10]" style={{ maxWidth: cellW }}>{p.name}</div>}
                  </div>
                ))}
              </motion.div>
            ))}
          </div>
          {single && phase === 'done' && (
            <motion.div className="mt-4 flex flex-col items-center text-center" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div className="font-['Anton'] text-[26px] uppercase leading-none tracking-wide" style={{ color: photos[0].color }}>{photos[0].name}</div>
              <div className="mt-2">{photos[0].badge}</div>
            </motion.div>
          )}
          {phase === 'done' && (
            <motion.button type="button" data-booth-done onClick={(e) => { e.stopPropagation(); sfx.click(); onDone(); }} className="mt-6 rounded-full bg-white px-8 py-2.5 text-[14px] font-bold uppercase tracking-[0.2em] text-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>{t('Done')}</motion.button>
          )}
          {phase === 'done' && !single && <div className="mt-2 text-[11px] text-white/50">{t('Tap a photo to see it big')}</div>}
        </div>
      )}

      {/* a photo, big */}
      <AnimatePresence>
        {big && (
          <motion.div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { e.stopPropagation(); setBig(null); }}>
            <motion.div className="rounded-[6px] p-3 pb-10" style={{ background: CREAM }} initial={{ scale: 0.6, rotate: -4 }} animate={{ scale: 1, rotate: -1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
              <Photo p={big} w={Math.min(250, vw * 0.64)} at={0} instant />
            </motion.div>
            <div className="mt-4 font-['Anton'] text-[24px] uppercase tracking-wide" style={{ color: big.color }}>{big.name}</div>
            <div className="mt-2">{big.badge}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
