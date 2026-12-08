import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ how a pull opens, per game
 * Mafia cards come in a sealed foil pack. Slash across the top (or tap): a streak of light cuts it, the strip
 * flies off, the pack sinks and the cards rise out of it as a stack, each back already glowing in its rarity's
 * colour. Tap to flip the top card, tap again to toss it aside and meet the next. A ten-pull ends with every
 * card spread out in a fan (5 · 4 · 1).
 * Luna skins come with the moon: a small moon rises over the hills, a moth's silhouette flutters across it, the
 * moon takes on the best rarity's colour and the moth lights up as the skin you pulled. */

export interface PackCard { key: string | number; color: string; rank: number; face: (h: number) => ReactNode; caption: ReactNode }

const BACK_BG = 'linear-gradient(160deg, #3a0d16 0%, #1a0508 55%, #0c0204 100%)';
const GOLD = '#f3d8a0';

function Emblem({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden>
      <path d="M8 32c6-2 42-2 48 0M14 31l4-18c1-5 5-6 8-4l6 4 6-4c3-2 7-1 8 4l4 18" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 24c10 2 20 2 30 0" stroke="#e0303f" strokeWidth="3" />
    </svg>
  );
}

/** The back every card shares: dark red foil, a gold frame and the hat, glowing in the card's colour. */
function CardBackFace({ color, rank, live }: { color: string; rank: number; live: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[14px]" style={{ background: BACK_BG, boxShadow: `0 0 0 2px ${color}, 0 0 ${live ? 26 + rank * 8 : 10}px ${color}${live ? 'cc' : '55'}`, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
      <div className="absolute inset-[7%] rounded-[10px] border" style={{ borderColor: `${GOLD}66` }} />
      <div className="absolute inset-[11%] rounded-[8px]" style={{ background: 'repeating-linear-gradient(45deg, rgba(243,216,160,0.05) 0 6px, transparent 6px 12px)' }} />
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <Emblem className="w-[44%]" />
        <div className="title mt-2 text-[clamp(12px,3.4vw,18px)] tracking-[0.22em]" style={{ color: GOLD }}>NIGHTFALLS</div>
      </div>
      {/* a sheen that sweeps across the foil */}
      {live && <motion.div className="pointer-events-none absolute -inset-y-4 w-1/2" style={{ background: `linear-gradient(100deg, transparent, ${color}55, rgba(255,255,255,0.25), transparent)` }} initial={{ x: '-120%' }} animate={{ x: '320%' }} transition={{ repeat: Infinity, duration: 2.2, repeatDelay: 0.6, ease: 'easeInOut' }} />}
    </div>
  );
}

/** Little sparks around a glowing card (the lines in the sketch). */
function Sparks({ color, n }: { color: string; n: number }) {
  const bits = useMemo(() => Array.from({ length: n }, (_, k) => ({ a: (k / n) * Math.PI * 2 + (k % 3) * 0.2, d: 56 + (k % 4) * 6, delay: (k % 5) * 0.25 })), [n]);
  return (
    <div className="pointer-events-none absolute inset-0">
      {bits.map((b, k) => (
        <motion.span key={k} className="absolute left-1/2 top-1/2 h-[3px] w-[14px] rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}`, rotate: `${(b.a * 180) / Math.PI}deg` }}
          initial={{ x: '-50%', y: '-50%', opacity: 0 }}
          animate={{ x: [`calc(-50% + ${Math.cos(b.a) * b.d * 0.8}%)`, `calc(-50% + ${Math.cos(b.a) * b.d * 1.05}%)`], y: [`calc(-50% + ${Math.sin(b.a) * b.d * 0.62}%)`, `calc(-50% + ${Math.sin(b.a) * b.d * 0.8}%)`], opacity: [0, 1, 0] }}
          transition={{ repeat: Infinity, duration: 1.4, delay: b.delay, ease: 'easeOut' }} />
      ))}
    </div>
  );
}

function cardHeight() {
  if (typeof window === 'undefined') return 340;
  return Math.round(Math.min(window.innerHeight * 0.56, 380, (window.innerWidth * 0.62) / 0.7));
}

/** rows of the final spread: 10 → 5 · 4 · 1, otherwise rows of up to five */
function fanRows(n: number) {
  if (n === 10) return [5, 4, 1];
  const rows: number[] = [];
  for (let left = n; left > 0; left -= 5) rows.push(Math.min(5, left));
  return rows;
}

/** One pack in the carousel: the same foil for all ten, so the choice gives nothing away. */
function MiniPack({ w, h }: { w: number; h: number }) {
  return (
    <div className="relative overflow-hidden" style={{ width: w, height: h, borderRadius: w * 0.04, background: 'linear-gradient(160deg, #4a1020, #1a0508 60%, #0c0204)', boxShadow: `0 ${h * 0.08}px ${h * 0.14}px -${h * 0.05}px #000, inset 0 0 0 2px rgba(255,255,255,0.08)` }}>
      <div className="absolute -inset-[45%] pack-foil" style={{ background: 'conic-gradient(from 0deg, transparent, rgba(243,216,160,0.35), transparent 30%, rgba(120,220,255,0.28), transparent 55%, rgba(255,120,220,0.28), transparent 80%)', mixBlendMode: 'screen' }} />
      <div className="absolute inset-x-0 top-0" style={{ height: '12%', background: 'linear-gradient(180deg, #7a1628, #3a0d16)', borderBottom: '1.5px dashed rgba(255,255,255,0.45)' }} />
      <div className="absolute inset-[7%] top-[16%] rounded-[4px] border" style={{ borderColor: `${GOLD}40` }} />
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <Emblem className="w-[46%]" />
        <div className="title mt-1 leading-none tracking-[0.12em]" style={{ color: GOLD, fontSize: Math.max(11, w * 0.15) }}>MAFIA</div>
      </div>
    </div>
  );
}

/** Ten packs rise from below and spin on a ring; drag to turn it, tap one to take it. */
function PackCarousel({ w, h, picked, onPick }: { w: number; h: number; picked: number | null; onPick: (k: number) => void }) {
  const N = 10;
  const R = Math.min(window.innerWidth * 0.5, w * 2.8);
  const [rot, setRot] = useState(0);
  const vel = useRef(-520); // degrees a second: a fast spin that settles into a slow turn
  const drag = useRef<{ x: number; t: number } | null>(null);
  const rotRef = useRef(0);
  const moved = useRef(0);
  useEffect(() => {
    sfx.cardSpin();
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag.current) {
        const target = pickedRef.current === null ? -24 : 0;
        vel.current += (target - vel.current) * Math.min(1, dt * 1.6);
        if (pickedRef.current !== null) {
          // bring the chosen pack round to the front
          const want = -pickedRef.current * (360 / N);
          let d = ((want - rotRef.current) % 360 + 540) % 360 - 180;
          rotRef.current += d * Math.min(1, dt * 9);
        } else rotRef.current += vel.current * dt;
      }
      setRot(rotRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const pickedRef = useRef<number | null>(picked);
  pickedRef.current = picked;
  return (
    <div className="absolute inset-0" style={{ perspective: 900 }}
      onPointerDown={(e) => { moved.current = 0; if (picked === null) drag.current = { x: e.clientX, t: performance.now() }; }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x;
        moved.current += Math.abs(dx);
        const now = performance.now();
        rotRef.current += dx * 0.35;
        vel.current = (dx * 0.35) / Math.max(0.016, (now - drag.current.t) / 1000);
        drag.current = { x: e.clientX, t: now };
      }}
      onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}>
      {Array.from({ length: N }, (_, k) => {
        const th = ((rot + k * (360 / N)) * Math.PI) / 180;
        const depth = Math.cos(th); // 1 = front, -1 = back
        const chosen = picked === k;
        const other = picked !== null && !chosen;
        const sc = 0.5 + 0.5 * ((depth + 1) / 2);
        return (
          <div key={k} className="absolute left-1/2 top-1/2" style={{ zIndex: chosen ? 300 : Math.round(depth * 100) + 100, transform: `translate(-50%, -50%) translateX(${Math.sin(th) * R}px) translateY(${depth * h * 0.22}px) scale(${sc}) rotateY(${-Math.sin(th) * 38}deg)`, filter: `brightness(${0.45 + 0.55 * ((depth + 1) / 2)})` }}>
            <motion.button type="button" data-pack-choice={k} aria-label={t('Pick a pack')} className="block"
              initial={{ y: '75vh', opacity: 0 }}
              animate={other ? { y: '80vh', opacity: 0, rotate: (k % 2 ? 12 : -12) } : chosen ? { y: 0, scale: 1 / 0.5 / sc, opacity: 1 } : { y: [0, -6, 0], opacity: 1 }}
              transition={other ? { duration: 0.6, ease: [0.5, 0, 0.75, 0], delay: (k % 5) * 0.03 } : chosen ? { duration: 0.6, ease: [0.2, 0.9, 0.3, 1] } : { y: { duration: 1.1, delay: 0.15 + k * 0.08, ease: [0.2, 0.9, 0.3, 1] }, opacity: { duration: 0.4, delay: 0.15 + k * 0.08 } }}
              onClick={(e) => { e.stopPropagation(); if (moved.current < 12) onPick(k); }}>
              <MiniPack w={w} h={h} />
            </motion.button>
          </div>
        );
      })}
    </div>
  );
}

type Phase = 'choose' | 'sealed' | 'slash' | 'rise' | 'deck' | 'fan';

export function CardPack({ cards, color, rare, onDone }: { cards: PackCard[]; color: string; rare: boolean; onDone: () => void }) {
  const n = cards.length;
  const [phase, setPhase] = useState<Phase>('choose');
  const [picked, setPicked] = useState<number | null>(null);
  const [top, setTop] = useState(0); // cards already tossed aside
  const [flipped, setFlipped] = useState(false);
  const [shake, setShake] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [cut, setCut] = useState(0.5); // where the blade crossed, 0..1 across the pack
  const H = useMemo(cardHeight, []);
  const W = Math.round(H * 0.7);
  const jitter = useMemo(() => cards.map((_, k) => ((k * 37) % 7) - 3), [n]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const pick = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    sfx.select(); later(150, () => sfx.cardSpin());
    later(900, () => setPhase('sealed'));
  };

  const slash = (at = 0.5) => {
    if (phase !== 'sealed') return;
    setCut(at);
    setPhase('slash');
    sfx.stab(); later(120, () => sfx.whoosh());
    setShake((s) => s + 1);
    later(700, () => { setPhase('rise'); sfx.cardSpin(); });
    later(1500, () => setPhase('deck'));
  };

  const cur = cards[top];
  const tap = () => {
    if (phase === 'sealed') return slash();
    if (phase === 'fan') return onDone();
    if (phase !== 'deck' || !cur) return;
    if (!flipped) {
      setFlipped(true);
      sfx.cardDeal();
      later(180, () => sfx.wishItem(cur.rank));
      if (cur.rank >= 4) { later(220, () => { sfx.wishMerge(); setShake((s) => s + 1); }); }
      return;
    }
    // toss it aside
    sfx.whoosh();
    setFlipped(false);
    if (top + 1 >= n) {
      setTop(n);
      if (n === 1) later(350, onDone);
      else later(380, () => { setPhase('fan'); cards.forEach((_, k) => later(k * 70, () => sfx.cardDeal())); });
    } else setTop(top + 1);
  };

  const packW = Math.round(W * 1.12);
  const packH = Math.round(H * 1.12);
  const rows = fanRows(n);
  const small = Math.round(Math.min(H * 0.48, (window.innerWidth * 0.86) / 5 / 0.7 / 1.05));

  return (
    <motion.div data-card-pack className="absolute inset-0 select-none overflow-hidden" style={{ background: 'radial-gradient(60% 55% at 50% 45%, #2a1220, #050306 75%)', touchAction: 'none' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => { e.stopPropagation(); tap(); }}
      onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
      onPointerMove={(e) => {
        if (!start.current || phase !== 'sealed') return;
        if (Math.abs(e.clientX - start.current.x) > 60) { const r = e.currentTarget.getBoundingClientRect(); start.current = null; slash(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); }
      }}
      onPointerUp={() => { start.current = null; }}>
      {/* light from inside, brighter once it is open, in the best card's colour */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <motion.div className="h-[95vmin] w-[95vmin] rounded-full" style={{ background: `radial-gradient(circle, ${color}aa, ${color}33 35%, transparent 65%)` }} initial={{ opacity: 0, scale: 0.4 }}
          animate={phase === 'choose' ? { opacity: 0.08, scale: 0.8 } : phase === 'sealed' ? { opacity: [0.1, 0.2, 0.1], scale: 0.6 } : phase === 'fan' ? { opacity: 0.45, scale: 1.3 } : { opacity: rare ? 0.9 : 0.6, scale: 1.1 }}
          transition={phase === 'sealed' ? { repeat: Infinity, duration: 2.4 } : { duration: 0.8 }} />
      </div>

      <motion.div key={shake} className="absolute inset-0 flex items-center justify-center" animate={shake ? { x: [0, -10, 8, -5, 3, 0], y: [0, 5, -4, 2, -1, 0] } : {}} transition={{ duration: 0.45 }}>
        {/* ---------------- choose one of ten ---------------- */}
        {phase === 'choose' && <PackCarousel w={Math.round(packW * 0.5)} h={Math.round(packH * 0.5)} picked={picked} onPick={pick} />}

        {/* ---------------- the pack ---------------- */}
        <AnimatePresence>
          {(phase === 'sealed' || phase === 'slash' || phase === 'rise') && (
            <motion.div key="pack" className="absolute" style={{ width: packW, height: packH, zIndex: 3 }}
              initial={{ y: 0, opacity: 1, rotate: 0 }}
              animate={phase === 'rise' ? { y: '85vh', rotate: 4, opacity: 1 } : { y: [0, -8, 0], opacity: 1, rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={phase === 'rise' ? { duration: 0.8, ease: [0.5, 0, 0.75, 0] } : { y: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' }, opacity: { duration: 0.4 }, rotate: { duration: 0.5 } }}>
              {/* body */}
              <div className="absolute inset-x-0 bottom-0 top-[12%] overflow-hidden" style={{ background: 'linear-gradient(160deg, #4a1020, #1a0508 60%, #0c0204)', boxShadow: '0 40px 70px -24px #000, inset 0 0 0 2px rgba(255,255,255,0.07)', clipPath: 'polygon(0 2%, 4% 0, 8% 2%, 12% 0, 16% 2%, 20% 0, 24% 2%, 28% 0, 32% 2%, 36% 0, 40% 2%, 44% 0, 48% 2%, 52% 0, 56% 2%, 60% 0, 64% 2%, 68% 0, 72% 2%, 76% 0, 80% 2%, 84% 0, 88% 2%, 92% 0, 96% 2%, 100% 0, 100% 100%, 96% 98.5%, 92% 100%, 88% 98.5%, 84% 100%, 80% 98.5%, 76% 100%, 72% 98.5%, 68% 100%, 64% 98.5%, 60% 100%, 56% 98.5%, 52% 100%, 48% 98.5%, 44% 100%, 40% 98.5%, 36% 100%, 32% 98.5%, 28% 100%, 24% 98.5%, 20% 100%, 16% 98.5%, 12% 100%, 8% 98.5%, 4% 100%, 0 98.5%)' }}>
                <motion.div className="absolute -inset-[45%]" style={{ background: `conic-gradient(from 0deg, transparent, ${color}55, transparent 30%, rgba(120,220,255,0.3), transparent 55%, rgba(255,120,220,0.3), transparent 80%)`, mixBlendMode: 'screen' }} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 7, ease: 'linear' }} />
                <div className="absolute inset-[6%] rounded-[6px] border" style={{ borderColor: `${GOLD}40` }} />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <Emblem className="w-[46%]" />
                  <div className="title mt-2 text-[clamp(20px,5.5vw,32px)] leading-none tracking-[0.12em]" style={{ color: GOLD }}>MAFIA</div>
                  <div className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-white/60">{t('Card pack')} · {n}</div>
                </div>
                {/* light leaking out of the cut */}
                {phase !== 'sealed' && <motion.div className="absolute inset-x-0 top-0 h-1/3" style={{ background: `linear-gradient(180deg, ${color}, transparent)` }} initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ duration: 0.3 }} />}
              </div>
              {/* the strip: it flies off when slashed (swoosh!) */}
              <motion.div className="absolute inset-x-0 top-0 h-[13%]" style={{ background: 'linear-gradient(180deg, #7a1628, #3a0d16)', borderBottom: '2px dashed rgba(255,255,255,0.5)', transformOrigin: '0% 100%', clipPath: 'polygon(0 18%, 4% 0, 8% 18%, 12% 0, 16% 18%, 20% 0, 24% 18%, 28% 0, 32% 18%, 36% 0, 40% 18%, 44% 0, 48% 18%, 52% 0, 56% 18%, 60% 0, 64% 18%, 68% 0, 72% 18%, 76% 0, 80% 18%, 84% 0, 88% 18%, 92% 0, 96% 18%, 100% 0, 100% 100%, 0 100%)' }}
                animate={phase === 'sealed' ? { rotate: 0, x: 0, y: 0, opacity: 1 } : { rotate: [0, -6, 24], x: ['0%', '8%', '140%'], y: ['0%', '-60%', '-420%'], opacity: [1, 1, 0] }}
                transition={{ duration: 0.75, times: [0, 0.25, 1], ease: [0.3, 0, 0.2, 1] }}>
                <div className="flex h-full items-end justify-center pb-[2%] text-[10px] font-bold uppercase tracking-[0.3em] text-white/70">{'⟵ ' + t('Slash') + ' ⟶'}</div>
              </motion.div>
              {/* the blade's streak */}
              {phase === 'slash' && (
                <motion.div className="pointer-events-none absolute top-[12%] h-[6px] -translate-y-1/2 rounded-full" style={{ left: '-30%', right: '-30%', background: `linear-gradient(90deg, transparent, #fff ${Math.round(cut * 60 + 20)}%, transparent)`, boxShadow: `0 0 24px #fff, 0 0 50px ${color}` }}
                  initial={{ scaleX: 0, opacity: 1, originX: 0 }} animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }} transition={{ duration: 0.45, times: [0, 0.4, 1] }} />
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ---------------- the stack ---------------- */}
        {(phase === 'rise' || phase === 'deck') && (
          <div className="absolute" style={{ width: W, height: H, perspective: 1200 }}>
            {cards.map((c, k) => {
              const d = k - top;
              const gone = d < 0;
              const isTop = d === 0;
              return (
                <motion.div key={c.key} data-pack-card={k} className="absolute inset-0" style={{ zIndex: gone ? 50 + k : n - d, transformStyle: 'preserve-3d' }}
                  initial={{ y: H * 0.12, opacity: 1, scale: 0.92 }}
                  animate={gone
                    ? { x: '-130vw', y: 40, rotate: -28, opacity: 1, scale: 0.95 }
                    : { x: Math.min(d, 4) * 4, y: Math.min(d, 4) * 5, rotate: isTop ? 0 : jitter[k], opacity: d > 5 ? 0 : 1, scale: 1 - Math.min(d, 4) * 0.012 }}
                  transition={gone ? { duration: 0.5, ease: [0.5, 0, 0.75, 0] } : phase === 'rise' ? { type: 'spring', stiffness: 120, damping: 15, delay: (n - k) * 0.02 } : { type: 'spring', stiffness: 260, damping: 24 }}>
                  {isTop && !flipped && phase === 'deck' && <Sparks color={c.color} n={10 + c.rank * 3} />}
                  <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }} animate={{ rotateY: (isTop && flipped) || gone ? 180 : 0, scale: isTop && flipped ? [1, 1.06, 1] : 1 }} transition={{ duration: 0.55, ease: [0.3, 0, 0.2, 1] }}>
                    <CardBackFace color={c.color} rank={c.rank} live={isTop && phase === 'deck'} />
                    {/* the face */}
                    <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[14px]" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', boxShadow: `0 0 0 2px ${c.color}, 0 0 ${30 + c.rank * 12}px ${c.color}` }}>
                      {(isTop || gone) && c.face(H)}
                      {isTop && flipped && c.rank >= 3 && <motion.div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(105deg, transparent 30%, ${c.color}99 50%, transparent 70%)` }} initial={{ x: '-120%' }} animate={{ x: '120%' }} transition={{ delay: 0.45, duration: 0.8 }} />}
                    </div>
                  </motion.div>
                </motion.div>
              );
            })}
            {/* the flash when a big one turns over */}
            <AnimatePresence>
              {flipped && cur && cur.rank >= 3 && <motion.div key={`flash-${top}`} className="pointer-events-none fixed inset-0" style={{ background: `radial-gradient(circle at 50% 45%, #fff, ${cur.color} 30%, transparent 70%)`, zIndex: 80 }} initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }} />}
            </AnimatePresence>
          </div>
        )}

        {/* ---------------- the spread ---------------- */}
        {phase === 'fan' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[1.5vh]">
            {(() => {
              let idx = 0;
              return rows.map((count, row) => (
                <div key={row} className="flex justify-center" style={{ marginTop: row ? -small * 0.18 : 0 }}>
                  {Array.from({ length: count }, (_, j) => {
                    const k = idx++;
                    const c = cards[k];
                    const mid = (count - 1) / 2;
                    const off = j - mid;
                    return (
                      <motion.div key={c.key} className="relative" style={{ width: small * 0.7, height: small, marginLeft: j ? -small * 0.04 : 0, zIndex: 10 + row * 10 + j }}
                        initial={{ y: '60vh', x: 0, rotate: 0, opacity: 0 }}
                        animate={{ y: Math.abs(off) * Math.abs(off) * (small * 0.05), rotate: off * 6, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 140, damping: 16, delay: k * 0.07 }}>
                        <div className="absolute inset-0 overflow-hidden rounded-[8px]" style={{ boxShadow: `0 0 0 1.5px ${c.color}, 0 0 ${c.rank >= 3 ? 22 : 8}px ${c.color}` }}>{c.face(small)}</div>
                      </motion.div>
                    );
                  })}
                </div>
              ));
            })()}
          </div>
        )}
      </motion.div>

      {/* caption under the turned card */}
      <AnimatePresence>
        {phase === 'deck' && flipped && cur && (
          <motion.div key={`cap-${top}`} className="pointer-events-none absolute inset-x-0 text-center" style={{ top: `calc(50% + ${H / 2 + 14}px)`, zIndex: 90 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.3 }}>{cur.caption}</motion.div>
        )}
      </AnimatePresence>

      {/* hints */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-[12px] uppercase tracking-[0.3em] text-white/60" style={{ zIndex: 90 }}>
        {phase === 'choose' && picked === null && <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.8 }}>{t('Pick a pack')}</motion.span>}
        {phase === 'sealed' && <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.8 }}>{t('Swipe across to slash it open')}</motion.span>}
        {phase === 'deck' && <span>{n > 1 ? `${top + 1} / ${n} · ` : ''}{t(flipped ? 'Tap for the next card' : 'Tap to flip')}</span>}
        {phase === 'fan' && <span>{t('Tap to finish')}</span>}
      </div>
    </motion.div>
  );
}

/* ============================================================ Luna: the moon and the moth */

function Moth({ className = '', color = '#05060d' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden>
      <g fill={color}>
        <path d="M60 40C48 18 22 6 8 14c-8 6 2 24 18 28C12 48 10 66 22 70c12 4 28-10 38-26z" />
        <path d="M60 40c12-22 38-34 52-26 8 6-2 24-18 28 14 6 16 24 4 28-12 4-28-10-38-26z" />
        <ellipse cx="60" cy="42" rx="4" ry="16" />
        <path d="M58 26c-4-10-10-16-16-18M62 26c4-10 10-16 16-18" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function MoonRise({ color, rare, hero, onDone }: { color: string; rare: boolean; hero?: ReactNode; onDone: () => void }) {
  const done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  const [lit, setLit] = useState(false);
  useEffect(() => {
    sfx.wishOrbit();
    const a = setTimeout(() => sfx.whoosh(), 1500);
    const b = setTimeout(() => { setLit(true); sfx.wishStep(rare ? 2 : 0); }, 2700);
    const c = setTimeout(() => sfx.wishMerge(), 3900);
    const d = setTimeout(finish, 4800);
    return () => { [a, b, c, d].forEach(clearTimeout); };
  }, []);
  const moon = 'min(26vmin, 150px)';
  const stars = useMemo(() => Array.from({ length: 70 }, (_, k) => ({ x: (k * 37.7) % 100, y: (k * 23.3) % 68, s: k % 7 ? 1.5 : 2.6, o: 0.25 + (k % 4) * 0.17, tw: k % 5 === 0 })), []);
  return (
    <motion.div data-moon-rise className="absolute inset-0 overflow-hidden" style={{ background: 'linear-gradient(180deg, #02030a 0%, #070b24 55%, #1a1640 82%, #2a1a3a 100%)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { e.stopPropagation(); finish(); }}>
      {/* stars, a few twinkling */}
      {stars.map((s, k) => <motion.span key={k} className="absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: s.o }} animate={s.tw ? { opacity: [s.o, 1, s.o] } : undefined} transition={s.tw ? { repeat: Infinity, duration: 1.6 + (k % 3) * 0.5 } : undefined} />)}
      {/* a shooting star */}
      <motion.div className="absolute left-[12%] top-[12%] h-[2px] w-[120px] origin-left rounded-full" style={{ background: 'linear-gradient(90deg, transparent, #fff)', rotate: '18deg' }} initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: [0, 260], y: [0, 85], opacity: [0, 1, 0] }} transition={{ delay: 0.6, duration: 0.9 }} />

      {/* the moon: small, rising over the hills */}
      <motion.div className="absolute left-1/2 rounded-full" style={{ width: moon, height: moon, x: '-50%' }} initial={{ top: '78%' }} animate={{ top: ['78%', '26%'] }} transition={{ duration: 2.4, ease: [0.2, 0.8, 0.3, 1] }}>
        <motion.div className="absolute -inset-[120%] rounded-full" style={{ background: `radial-gradient(circle, ${lit ? color : '#c9d4ff'}66, transparent 60%)` }} animate={{ opacity: lit ? [0.6, 1] : 0.5, scale: lit ? 1.2 : 1 }} transition={{ duration: 0.8 }} />
        <motion.div className="absolute inset-0 rounded-full" style={{ boxShadow: `0 0 50px ${lit ? color : '#c9d4ff'}` }} animate={{ background: lit ? `radial-gradient(circle at 36% 32%, #ffffff, ${color} 60%, ${color})` : 'radial-gradient(circle at 36% 32%, #ffffff, #e6ebf7 45%, #aeb8cf)' }} transition={{ duration: 0.8 }}>
          {[[26, 34, 16], [58, 22, 10], [58, 58, 18], [32, 66, 9]].map(([x, y, s], k) => <span key={k} className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, height: `${s}%`, background: 'radial-gradient(circle at 40% 40%, rgba(40,40,80,0.22), rgba(40,40,80,0.05))' }} />)}
        </motion.div>
        {lit && [0, 1, 2].map((k) => <motion.div key={k} className="absolute inset-0 rounded-full border-2" style={{ borderColor: color }} initial={{ scale: 1, opacity: 0.9 }} animate={{ scale: 2.6, opacity: 0 }} transition={{ delay: k * 0.3, duration: 1.3 }} />)}
      </motion.div>

      {/* thin clouds drifting past */}
      {[0, 1, 2].map((k) => (
        <motion.div key={k} className="absolute h-[26px] rounded-full" style={{ top: `${30 + k * 9}%`, width: `${30 + k * 12}vw`, background: 'radial-gradient(50% 50% at 50% 50%, rgba(190,200,255,0.16), transparent)', filter: 'blur(6px)' }} initial={{ x: k % 2 ? '110vw' : '-60vw' }} animate={{ x: k % 2 ? '-60vw' : '110vw' }} transition={{ duration: 7 + k * 2, ease: 'linear' }} />
      ))}

      {/* the moth: a silhouette that flutters up and crosses the moon, then lights up as the skin */}
      <motion.div className="absolute left-1/2 top-0" style={{ x: '-50%' }} initial={{ top: '96%', x: '-160%' }} animate={{ top: ['96%', '44%', '22%', '30%'], x: ['-160%', '60%', '-50%', '-50%'] }} transition={{ duration: 3.1, times: [0, 0.45, 0.8, 1], ease: 'easeInOut' }}>
        <motion.div animate={{ scaleY: [1, 0.55, 1] }} transition={{ repeat: Infinity, duration: 0.32 }}>
          {!lit && <Moth className="w-[min(18vmin,100px)]" />}
        </motion.div>
      </motion.div>
      {lit && (
        <motion.div className="absolute left-1/2 top-[30%]" style={{ x: '-50%', y: '-50%' }} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: [0.4, 1.15, 1], opacity: 1 }} transition={{ duration: 0.9, ease: [0.2, 0.9, 0.3, 1.2] }}>
          <div className="absolute -inset-[40%] rounded-full" style={{ background: `radial-gradient(circle, ${color}88, transparent 65%)` }} />
          <div className="relative">{hero ?? <Moth className="w-[min(22vmin,120px)]" color={color} />}</div>
        </motion.div>
      )}
      {/* moth dust */}
      {lit && Array.from({ length: 22 }, (_, k) => {
        const a = (k / 22) * Math.PI * 2;
        return <motion.span key={k} className="absolute left-1/2 top-[30%] h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * 160, y: Math.sin(a) * 120 + 40, opacity: 0 }} transition={{ duration: 1.6, ease: 'easeOut' }} />;
      })}

      {/* the hills and the town on the horizon */}
      <svg className="absolute inset-x-0 bottom-0 h-[30%] w-full" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 55 Q60 30 120 50 T240 45 T400 40 V100 H0z" fill="#0b0c22" />
        <path d="M0 75 Q80 55 160 70 T320 62 T400 70 V100 H0z" fill="#05060f" />
        {[40, 70, 150, 230, 300, 350].map((x, k) => <rect key={k} x={x} y={72 - (k % 3) * 3} width="2" height="2" fill="#ffd98a" opacity="0.7" />)}
      </svg>

      {/* the burst into the reveal */}
      <motion.div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 30%, #fff, ${color} 30%, transparent 70%)` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 0] }} transition={{ duration: 4.8, times: [0, 0.8, 0.9, 1] }} />
      <div className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-[11px] uppercase tracking-[0.3em] text-white/45">{t('tap to continue')}</div>
    </motion.div>
  );
}
