import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ the photo booth (profile frame wishes)
 * A frame is worn round your own face, so a frame wish is a trip to an old photo booth:
 *  1. the booth turns round on the spot (its back, its side, then its front) and faces you. Tap to step in.
 *  2. the camera moves in through the curtain: 3·2·1 on the lens, then ONE flash and a heavy shutter clack.
 *  3. a Mythical jams the machine first: it shudders, a red lamp blinks, smoke.
 *  4. the strips come out and the camera tours them close up, photo by photo down each strip, the way you
 *     would look at a fresh strip: each photo develops as the camera reaches it, rarest last, with a reveal
 *     that grows with its rarity (see Photo). Then the camera pulls back to all the strips.
 * A tap always moves things on. */

export interface BoothPhoto { key: string | number; rank: number; mythic?: boolean; color: string; face: (size: number) => ReactNode; name: string; badge: ReactNode }
type Phase = 'turn' | 'booth' | 'enter' | 'shoot' | 'jam' | 'print' | 'done';

const RED = '#b3122a', CREAM = '#f6efe2', GOLDLINE = '#c9a24a';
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
function Photo({ p, w, at, instant, wait, onOpen }: { p: BoothPhoto; w: number; at: number; instant?: boolean; wait?: boolean; onOpen?: () => void }) {
  const r = p.rank;
  const go = instant || !wait; // the photo stays blank until the camera reaches it
  const dev = DEV[r];
  const after = instant ? 0 : at + dev * 0.8;
  const tint = TINT[r];
  const now = instant ? { duration: 0 } : null;
  return (
    <motion.div className="relative" style={{ width: w, height: w * 1.05 }}
      initial={false} animate={r >= 3 && !instant && go ? { scale: [1, r === 4 ? 1.16 : 1.1, 1] } : { scale: 1 }}
      transition={{ delay: after, duration: 0.55, ease: [0.3, 1.6, 0.5, 1] }}>
      {/* the glow behind a Legendary or Mythical */}
      {r >= 3 && <motion.div className="pointer-events-none absolute -inset-[18%] rounded-full" style={{ background: `radial-gradient(closest-side, ${tint}66, transparent 70%)` }} initial={{ opacity: 0 }} animate={{ opacity: go ? [0, 1, 0.55] : 0 }} transition={now ?? { delay: after, duration: 1.4 }} />}
      {/* the holographic edge of a Mythical */}
      {r === 4 && <motion.div className="booth-holo pointer-events-none absolute -inset-[5px] rounded-[4px]" initial={{ opacity: 0 }} animate={{ opacity: go ? 1 : 0 }} transition={now ?? { delay: after, duration: 0.6 }} />}
      {/* gold foil edge */}
      {r === 3 && <motion.div className="pointer-events-none absolute -inset-[4px] rounded-[3px]" style={{ background: 'linear-gradient(135deg, #fff2b8, #c99a2e 30%, #ffe08a 50%, #a8761a 70%, #fff2b8)' }} initial={{ opacity: 0 }} animate={{ opacity: go ? 1 : 0 }} transition={now ?? { delay: after, duration: 0.5 }} />}
      <button type="button" data-booth-photo={r} onClick={(e) => { if (onOpen) { e.stopPropagation(); onOpen(); } }} className="relative block h-full w-full overflow-hidden" style={{ background: '#d8cdb8' }}>
        <motion.div className="absolute inset-0 flex items-center justify-center" style={{ background: BACKDROP[r] }}
          initial={instant ? false : { opacity: 0, filter: 'sepia(1) brightness(1.6) contrast(0.6)' }}
          animate={go ? { opacity: 1, filter: 'sepia(0) brightness(1) contrast(1)' } : { opacity: 0, filter: 'sepia(1) brightness(1.6) contrast(0.6)' }}
          transition={now ?? { duration: dev, delay: at, ease: 'easeOut' }}>
          {p.face(Math.round(w / 2.05))}
        </motion.div>
        {/* a sheen sweeping across, in the rarity's colour */}
        {r >= 1 && !instant && go && (
          <motion.span className="pointer-events-none absolute inset-y-0 w-[45%]" style={{ background: `linear-gradient(100deg, transparent, ${tint}${r >= 3 ? 'cc' : '88'}, transparent)`, mixBlendMode: 'screen' }}
            initial={{ x: '-120%' }} animate={{ x: '260%' }} transition={{ delay: after, duration: r >= 3 ? 0.9 : 0.7, ease: 'easeInOut' }} />
        )}
        {/* the paper's own sheen */}
        <span className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.18), transparent 40%)' }} />
      </button>
      {/* stars popping round an Epic and up */}
      {r >= 2 && !instant && go && Array.from({ length: r >= 3 ? 8 : 6 }, (_, k) => {
        const ang = (k / (r >= 3 ? 8 : 6)) * Math.PI * 2 + 0.4;
        return (
          <motion.span key={k} className="pointer-events-none absolute left-1/2 top-1/2 text-[13px] leading-none" style={{ color: tint, textShadow: `0 0 6px ${tint}` }}
            initial={{ x: '-50%', y: '-50%', scale: 0, opacity: 0 }}
            animate={{ x: ['-50%', `calc(-50% + ${Math.cos(ang) * w * 0.62}px)`], y: ['-50%', `calc(-50% + ${Math.sin(ang) * w * 0.66}px)`], scale: [0, 1.2, 0], opacity: [0, 1, 0] }}
            transition={{ delay: after + k * 0.04, duration: 0.9, ease: 'easeOut' }}>✦</motion.span>
        );
      })}
      {/* gold dust (or rose sparks) rising from a Legendary or Mythical */}
      {r >= 3 && !instant && go && Array.from({ length: r === 4 ? 14 : 9 }, (_, k) => (
        <motion.span key={`d${k}`} className="pointer-events-none absolute rounded-full" style={{ left: `${8 + ((k * 37) % 84)}%`, bottom: '4%', width: 2 + (k % 3), height: 2 + (k % 3), background: k % 3 ? tint : '#ffffff', boxShadow: `0 0 6px ${tint}` }}
          initial={{ y: 0, opacity: 0 }} animate={{ y: -w * (0.7 + (k % 4) * 0.15), opacity: [0, 1, 0] }} transition={{ delay: after + 0.15 + (k % 5) * 0.08, duration: 1.6, ease: 'easeOut' }} />
      ))}
    </motion.div>
  );
}


/** The booth as a box in 3D: front (marquee, curtain, panel), back, both sides and the roof. */
function Booth3D({ w, phase, jam, curtainOpen }: { w: number; phase: Phase; jam: boolean; curtainOpen: boolean }) {
  const h = Math.round(w * 1.5), d = Math.round(w * 0.62);
  const face = (style: React.CSSProperties, children: ReactNode, key: string) => (
    <div key={key} className="absolute left-1/2 top-1/2 overflow-hidden" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', ...style }}>{children}</div>
  );
  const side = (shade: number) => `linear-gradient(180deg, rgba(0,0,0,${shade}), rgba(0,0,0,${shade + 0.15})), linear-gradient(180deg, #5a0e1c, #2a060d)`;
  return (
    <div className="relative" style={{ width: w, height: h, transformStyle: 'preserve-3d' }}>
      {/* front */}
      {face({ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `translateZ(${d / 2}px)` }, (
        <div className="flex h-full w-full flex-col" style={{ border: `3px solid ${GOLDLINE}`, borderRadius: '22px 22px 4px 4px', background: '#1a0d10' }}>
          <div className="px-3 pb-2 pt-3 text-center" style={{ background: 'linear-gradient(180deg, #5a0e1c, #320710)', borderBottom: `3px solid ${GOLDLINE}` }}>
            <div className="flex justify-center gap-[6px]"><Bulbs n={11} on /></div>
            <div className="my-1 font-['Anton'] text-[clamp(26px,9vw,34px)] uppercase leading-none tracking-[0.25em]" style={{ color: '#ffe3a0', textShadow: '0 0 10px rgba(255,200,90,0.45)' }}>{t('Photos')}</div>
            <div className="flex justify-center gap-[6px]"><Bulbs n={11} on={!jam} /></div>
          </div>
          <div className="relative flex-1 overflow-hidden">
            <motion.div className="absolute inset-y-0 left-0 w-[60%]" style={{ background: `repeating-linear-gradient(90deg, ${RED} 0 14px, #8a0c20 14px 22px, #c41a34 22px 30px)`, boxShadow: 'inset -10px 0 18px rgba(0,0,0,0.45)', transformOrigin: '0 50%' }}
              initial={false} animate={{ scaleX: curtainOpen ? 0.18 : 1 }} transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }} />
            <div className="absolute inset-y-0 right-0 flex w-[40%] flex-col items-center justify-center gap-3" style={{ background: 'linear-gradient(180deg, #2a1418, #120709)' }}>
              <div className="h-[26px] w-[8px] rounded-full bg-black" style={{ boxShadow: `inset 0 0 0 2px ${GOLDLINE}` }} />
              <motion.span className="h-3 w-3 rounded-full" style={{ background: jam ? '#ff2a3a' : '#4a0d15' }} animate={jam ? { opacity: [1, 0.2, 1] } : { opacity: 1 }} transition={jam ? { duration: 0.35, repeat: Infinity } : undefined} />
              <div className="mt-2 h-[7px] w-[70%] rounded-full bg-black" style={{ boxShadow: `inset 0 0 0 2px ${GOLDLINE}` }} />
            </div>
            {jam && [0, 1, 2, 3].map((k) => (
              <motion.span key={k} className="absolute rounded-full" style={{ left: `${58 + k * 8}%`, bottom: '6%', width: 26 + k * 6, height: 26 + k * 6, background: 'radial-gradient(circle, rgba(200,200,210,0.55), transparent 70%)' }}
                initial={{ y: 0, opacity: 0, scale: 0.5 }} animate={{ y: -120 - k * 20, opacity: [0, 0.8, 0], scale: 1.6 }} transition={{ duration: 1.8, delay: 0.4 + k * 0.35, ease: 'easeOut' }} />
            ))}
          </div>
        </div>
      ), 'front')}
      {/* back: the maker's plate and vents */}
      {face({ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `rotateY(180deg) translateZ(${d / 2}px)` }, (
        <div className="flex h-full w-full flex-col items-center justify-between py-6" style={{ border: `3px solid ${GOLDLINE}`, borderRadius: '22px 22px 4px 4px', background: side(0.25) }}>
          <div className="font-mono text-[11px] uppercase tracking-[0.4em] text-[#f0d9a0]/80">Nightfalls</div>
          <div className="flex flex-col gap-2">{Array.from({ length: 7 }, (_, k) => <span key={k} className="block h-[4px] w-24 rounded-full bg-black/60" />)}</div>
          <div className="font-['Anton'] text-[22px] uppercase tracking-[0.3em] text-[#f0d9a0]/70">{t('Photo')}</div>
        </div>
      ), 'back')}
      {/* the two sides */}
      {[-1, 1].map((sgn) => face({ width: d, height: h, marginLeft: -d / 2, marginTop: -h / 2, transform: `rotateY(${sgn * 90}deg) translateZ(${w / 2}px)` }, (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4" style={{ border: `3px solid ${GOLDLINE}`, borderRadius: '18px 18px 4px 4px', background: side(sgn < 0 ? 0.35 : 0.2) }}>
          <div className="rotate-90 whitespace-nowrap font-['Anton'] text-[18px] uppercase tracking-[0.35em] text-[#ffe3a0]/80">{sgn < 0 ? t('4 poses') : '★ ★ ★'}</div>
        </div>
      ), `s${sgn}`))}
      {/* the roof */}
      {face({ width: w, height: d, marginLeft: -w / 2, marginTop: -d / 2, transform: `rotateX(90deg) translateZ(${h / 2}px)` }, <div className="h-full w-full" style={{ background: '#3a0812', border: `3px solid ${GOLDLINE}` }} />, 'roof')}
      {/* its shadow on the floor */}
      <div className="absolute left-1/2 top-1/2" style={{ width: w * 1.3, height: d * 1.1, marginLeft: -w * 0.65, marginTop: -d * 0.55, transform: `rotateX(90deg) translateZ(${-h / 2 - 2}px)`, background: 'radial-gradient(closest-side, rgba(0,0,0,0.7), transparent)' }} />
    </div>
  );
}

export function PhotoBooth({ photos, onDone }: { photos: BoothPhoto[]; onDone: () => void }) {
  const n = photos.length;
  const single = n === 1;
  const best = Math.max(...photos.map((p) => p.rank));
  const hasMythic = photos.some((p) => p.mythic);
  const [phase, setPhase] = useState<Phase>('turn');
  const [count, setCount] = useState(3);
  const [flash, setFlash] = useState(false);
  const [focus, setFocus] = useState(-1); // the photo the camera is on (-1: the strips coming out; n: all of them)
  const [instant, setInstant] = useState(false);
  const [big, setBig] = useState<BoothPhoto | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const boothW = Math.min(280, vw * 0.62, vh * 0.38);

  /* ------------------------------------------------ the strips, laid out in a "world" the camera moves over */
  const CELL = 150, LABEL = 24, GAPY = 10, PAD = 10, GAPX = 54, TOP = 50;
  const stripW = CELL + PAD * 2;
  const rowH = CELL * 1.05 + LABEL + GAPY;
  // strips lie on the table a little crooked and not quite level, like real ones tossed down
  const TILTS = [-4, 3, -2.5, 4, -3.5, 2];
  const DROP = [0, 34, 12, 40, 6, 28];
  /** n photos dealt into strips as even as they go (10 → 4·3·3), the length that shows them biggest */
  const layout = useMemo(() => {
    const deal = (len: number) => {
      const k = Math.ceil(n / len), out: number[][] = [];
      let i = 0;
      for (let s = 0; s < k; s++) { const m = Math.ceil((n - i) / (k - s)); out.push(Array.from({ length: m }, (_, j) => i + j)); i += m; }
      return out;
    };
    let bestL: { strips: number[][]; w: number; h: number; fit: number } | null = null;
    for (const len of n <= 4 ? [n] : [4, 3, 2]) {
      const st = deal(len);
      const w = st.length * stripW + (st.length - 1) * GAPX + 60;
      const h = TOP + Math.max(...st.map((x, s) => x.length * rowH + DROP[s % DROP.length])) + PAD + 70;
      const f = Math.min((vw * 0.94) / w, (vh - 170) / h, single ? 1.7 : 1.6);
      if (!bestL || f > bestL.fit * 1.08) bestL = { strips: st, w, h, fit: f };
    }
    return bestL!;
  }, [n, vw, vh]);
  const strips = layout.strips;
  const where = useMemo(() => { const m: { s: number; k: number }[] = []; strips.forEach((st, s) => st.forEach((i, k) => { m[i] = { s, k }; })); return m; }, [strips]);
  const stripX = (s: number) => 30 + s * (stripW + GAPX);
  // the centre of photo i in world coordinates (each strip is tilted round its top-left corner)
  const centre = (i: number) => {
    const { s, k } = where[i];
    const dx = PAD + CELL / 2, dy = PAD + k * rowH + (CELL * 1.05) / 2;
    const a = (TILTS[s % TILTS.length] * Math.PI) / 180;
    return { x: stripX(s) + dx * Math.cos(a) - dy * Math.sin(a), y: TOP + DROP[s % DROP.length] + dx * Math.sin(a) + dy * Math.cos(a) };
  };
  const worldW = layout.w, worldH = layout.h, fit = layout.fit;
  const close = Math.min(3.2, (Math.min(vw, vh * 0.7) * 0.66) / CELL); // a photo about two-thirds of the screen wide
  const cam = focus >= 0 && focus < n
    ? (() => { const c = centre(focus); const z = close * (photos[focus].rank === 4 ? 1.18 : 1); return { x: vw / 2 - c.x * z, y: vh * 0.46 - c.y * z, scale: z }; })()
    : { x: (vw - worldW * fit) / 2, y: Math.max(56, (vh - 110 - worldH * fit) / 2), scale: fit };

  // how many photos have been developed: one per tap, the camera on each in turn
  const [shown, setShown] = useState(0);
  const readyAt = useRef(0); // a tap too soon after the last one is ignored, so one tap never skips two photos
  /** develop photo i (the camera is already on it, or on its way: `delay` ms) */
  const develop = (i: number, delay: number) => {
    const p = photos[i];
    later(delay, () => setShown(i + 1));
    later(delay + 550, () => (p.rank >= 1 ? sfx.wishItem(p.rank) : sfx.paper()));
    if (p.rank === 4) later(delay + 400, () => { sfx.wishMerge(); later(900, () => sfx.wishFanfare(4)); });
    readyAt.current = Date.now() + delay + [350, 450, 650, 1000, 1500][p.rank];
  };
  const overview = () => { setFocus(n); setShown(n); setPhase('done'); best >= 3 ? sfx.wishFanfare(best) : sfx.success(); };

  /* ------------------------------------------------ the clock */
  useEffect(() => {
    clear();
    if (phase === 'turn') { sfx.whoosh(); later(2300, () => setPhase('booth')); }
    if (phase === 'booth') later(700, () => setPhase('enter')); // it faces you, then in you go by yourself
    if (phase === 'enter') { sfx.whoosh(); later(1100, () => setPhase('shoot')); }
    if (phase === 'shoot') {
      setCount(3);
      [2, 1].forEach((c, k) => later(600 * (k + 1), () => { setCount(c); sfx.tick(); }));
      sfx.tick();
      // one flash, one heavy clack
      later(1800, () => { setFlash(true); sfx.bigShutter(); });
      later(2900, () => setPhase(hasMythic ? 'jam' : 'print'));
    }
    if (phase === 'jam') {
      sfx.glitch(); later(500, () => sfx.buzz()); later(1500, () => sfx.glitch());
      later(2700, () => setPhase('print'));
    }
    if (phase === 'print') {
      // the strips come out, the camera moves onto the first photo, and waits for your tap
      setFocus(-1); setShown(0);
      sfx.paper();
      readyAt.current = Date.now() + 1300;
      later(1100, () => setFocus(0));
    }
  }, [phase]);

  /** a tap always moves things on */
  const advance = () => {
    if (big) return;
    if (phase === 'turn' || phase === 'booth') { setPhase('enter'); return; }
    if (phase === 'enter' || phase === 'shoot') { setFlash(false); setPhase(hasMythic ? 'jam' : 'print'); return; }
    if (phase === 'jam') { setPhase('print'); return; }
    if (phase === 'print') {
      // each tap develops one photo: the one the camera is on, or it moves on to the next and develops that
      if (focus < 0 || Date.now() < readyAt.current) return;
      if (shown <= focus) { develop(focus, 0); return; }
      if (focus + 1 < n) { setFocus(focus + 1); develop(focus + 1, 450); return; }
      overview();
    }
  };

  const outside = phase === 'turn' || phase === 'booth' || phase === 'enter' || phase === 'jam';
  const onFocus = focus >= 0 && focus < n ? photos[focus] : null;
  return (
    <div data-photo-booth className="absolute inset-0 overflow-hidden" style={{ background: 'radial-gradient(70% 50% at 50% 35%, #2a1418, #0a0506 75%)' }} onClick={advance}>
      {/* the booth, in 3D: it turns round to face you; stepping in, the camera moves through the curtain */}
      <AnimatePresence>
        {outside && (
          <motion.div key="booth" className="absolute inset-0 flex items-center justify-center" style={{ perspective: 1100 }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
            <motion.div style={{ transformStyle: 'preserve-3d' }}
              initial={{ rotateY: 200, rotateX: -10, y: 30, scale: 0.85 }}
              animate={phase === 'enter' ? { rotateY: 0, rotateX: 0, y: 0, scale: 3.4, z: 0 } : phase === 'jam' ? { rotateY: 0, rotateX: -4, y: 0, scale: 1, x: [0, -6, 7, -5, 6, -3, 0] } : { rotateY: 0, rotateX: -6, y: 0, scale: 1 }}
              transition={phase === 'turn' ? { duration: 2.2, ease: [0.25, 0.1, 0.1, 1] } : phase === 'enter' ? { duration: 1.1, ease: [0.5, 0, 0.75, 0.2] } : phase === 'jam' ? { x: { duration: 0.6, repeat: 3 } } : { duration: 0.5 }}>
              <Booth3D w={boothW} phase={phase} jam={phase === 'jam'} curtainOpen={phase === 'enter'} />
            </motion.div>
            <div className="pointer-events-none absolute inset-x-0 bottom-[9%] text-center text-[13px] uppercase tracking-[0.3em] text-white/70">
              {phase === 'jam' ? t('The machine is stuck…') : ''}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* inside: 3·2·1 on the lens, then one flash */}
      {phase === 'shoot' && (
        <motion.div className="absolute inset-0 flex flex-col items-center justify-center" initial={{ opacity: 0 }} animate={flash ? { opacity: 1, x: [0, -8, 7, -4, 0], y: [0, 4, -3, 0] } : { opacity: 1 }} transition={{ duration: 0.4 }}>
          <div className="relative flex h-44 w-44 items-center justify-center rounded-full" style={{ background: 'radial-gradient(circle at 40% 35%, #3a3f4a, #0b0c10 70%)', boxShadow: '0 0 0 10px #1c1e24, 0 0 0 12px #c9a24a55' }}>
            <div className="h-20 w-20 rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #6a7a9a, #10131c 65%)' }} />
            {!flash && <motion.div key={count} className="absolute font-['Anton'] text-[64px] text-white" initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{count}</motion.div>}
          </div>
          <div className="mt-6 font-mono text-[13px] uppercase tracking-[0.3em] text-white/70">{flash ? `📸 × ${n}` : t('Smile!')}</div>
        </motion.div>
      )}
      {/* the one flash: quick to come, slow to fade, warm if something good is coming */}
      <AnimatePresence>
        {flash && phase === 'shoot' && (
          <motion.div key="flash" className="pointer-events-none absolute inset-0" style={{ background: best >= 4 ? '#ffe4ea' : best === 3 ? '#fff3d6' : '#ffffff' }} initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
        )}
      </AnimatePresence>

      {/* the strips, close up: the camera tours them photo by photo, then pulls back */}
      {(phase === 'print' || phase === 'done') && (
        <motion.div className="absolute left-0 top-0" style={{ width: worldW, height: worldH, transformOrigin: '0 0', willChange: 'transform' }}
          initial={{ x: cam.x, y: cam.y - 60, scale: cam.scale * 0.9, opacity: 0 }}
          animate={{ x: cam.x, y: cam.y, scale: cam.scale, opacity: 1 }}
          transition={instant ? { duration: 0.5 } : { duration: focus === n ? 0.9 : 0.55, ease: [0.45, 0, 0.25, 1] }}>
          {strips.map((st, s) => (
            <motion.div key={s} data-booth-strip className="absolute flex flex-col p-[10px]" style={{ left: stripX(s), top: TOP + DROP[s % DROP.length], width: stripW, gap: GAPY, background: CREAM, boxShadow: '0 22px 40px -16px #000, 0 2px 0 rgba(0,0,0,0.25)', transformOrigin: '0 0', rotate: TILTS[s % TILTS.length] }}
              initial={{ y: -500, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: s * 0.2, type: 'spring', stiffness: 70, damping: 15 }}>
              {st.map((i) => (
                <div key={photos[i].key} className="flex flex-col items-center">
                  <Photo p={photos[i]} w={CELL} wait={shown <= i} at={shown === i + 1 && focus === i ? 0.05 : 0} instant={instant} onOpen={phase === 'done' ? () => { sfx.select(); setBig(photos[i]); } : undefined} />
                  <div className="w-full truncate pt-1 text-center text-[13px] font-semibold leading-tight text-[#2a1a10]" style={{ height: LABEL - 4 }}>{photos[i].name}</div>
                </div>
              ))}
            </motion.div>
          ))}
        </motion.div>
      )}
      {/* while the camera is on a Legendary or a Mythical: its name, big */}
      <AnimatePresence>
        {phase === 'print' && onFocus && onFocus.rank >= 3 && shown > focus && (
          <motion.div key={`name-${focus}`} className="pointer-events-none absolute inset-x-0 bottom-0 pb-[max(28px,env(safe-area-inset-bottom))] pt-16 text-center" style={{ background: 'linear-gradient(transparent, rgba(5,2,3,0.92) 45%)' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.9 }}>
            {onFocus.rank === 4 && <div className="font-serif text-[clamp(1rem,4.5vw,1.5rem)] italic tracking-[0.08em] text-[#ffd0d8]">{t('The Absolute Mythical.')}</div>}
            <div className="font-['Anton'] text-[clamp(1.6rem,7vw,2.4rem)] uppercase leading-tight tracking-wide" style={{ color: onFocus.color, textShadow: `0 0 18px ${onFocus.color}88` }}>{onFocus.name}</div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* tap, photo by photo */}
      {phase === 'print' && focus >= 0 && !(onFocus && onFocus.rank >= 3 && shown > focus) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[max(22px,env(safe-area-inset-bottom))] flex flex-col items-center gap-1 text-center">
          <motion.div key={shown <= focus ? 'dev' : 'next'} className="rounded-full bg-black/55 px-4 py-1.5 text-[12px] uppercase tracking-[0.25em] text-white/85" initial={{ opacity: 0 }} animate={{ opacity: [0.55, 1, 0.55] }} transition={{ duration: 1.6, repeat: Infinity, delay: 0.4 }}>
            {shown <= focus ? t('Tap to develop') : focus + 1 < n ? t('Tap for the next photo') : t('Tap to see them all')}
          </motion.div>
          <div className="font-mono text-[11px] tracking-[0.2em] text-white/50">{Math.min(shown + (shown <= focus ? 1 : 0), n)} / {n}</div>
        </div>
      )}

      {phase === 'done' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] flex flex-col items-center">
          {single && <div className="mb-2">{photos[0].badge}</div>}
          <motion.button type="button" data-booth-done onClick={(e) => { e.stopPropagation(); sfx.click(); onDone(); }} className="pointer-events-auto rounded-full bg-white px-8 py-2.5 text-[14px] font-bold uppercase tracking-[0.2em] text-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>{t('Done')}</motion.button>
          {!single && <div className="mt-2 text-[11px] text-white/50">{t('Tap a photo to see it big')}</div>}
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
