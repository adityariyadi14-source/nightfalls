import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ how a pull opens, per game
 * Mafia cards come in a sealed foil pack. Slash across the top (or tap): a streak of light cuts it, the strip
 * flies off, the pack sinks and the cards rise out of it as a stack, each back already glowing in its rarity's
 * colour. Tap to flip the top card, tap again to toss it aside and meet the next. A ten-pull ends with every
 * card spread out in a fan (5 · 4 · 1).
 * Luna skins hatch: pick one of the cocoons hanging under the moon and crack it open (see CocoonHatch). */

export interface PackCard { key: string | number; color: string; rank: number; mythic?: boolean; face: (h: number) => ReactNode; caption: ReactNode }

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
function CardBackFace({ color, rank, live, mythic }: { color: string; rank: number; live: boolean; mythic?: boolean }) {
  if (mythic) return (
    <div className="absolute inset-0 overflow-hidden rounded-[14px]" style={{ background: 'radial-gradient(80% 60% at 50% 45%, #2a0008, #050001 80%)', boxShadow: `0 0 0 2px #ff2a44, 0 0 ${live ? 60 : 16}px #ff2a44`, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
      {/* the back is splitting: red light through the cracks */}
      <svg viewBox="0 0 70 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <motion.g animate={live ? { opacity: [0.55, 1, 0.55] } : { opacity: 0.6 }} transition={{ repeat: Infinity, duration: 1.1 }}>
          {['M35 50 L28 38 L31 24 L24 8', 'M35 50 L46 41 L52 27 L63 18', 'M35 50 L41 63 L37 78 L44 95', 'M35 50 L22 58 L12 56 L4 66', 'M35 50 L52 60 L60 74 L68 77', 'M28 38 L16 34 L8 24'].map((d, k) => (
            <g key={k}><path d={d} stroke="#ff2a44" strokeWidth="3" strokeOpacity="0.35" fill="none" /><path d={d} stroke="#ffd0d8" strokeWidth="0.7" fill="none" /></g>
          ))}
        </motion.g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <Emblem className="w-[40%] opacity-90" />
        <div className="mt-2 text-[clamp(11px,3vw,16px)] tracking-[0.3em] text-[#ff8a9a]" style={{ fontFamily: 'Georgia, serif' }}>??????</div>
      </div>
    </div>
  );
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

/* The pack, drawn once and used both in the carousel and when it is opened, so the chosen one simply grows
 * into place. The foil is the same neutral shimmer on every pack: the choice gives nothing away. */
const BODY_CLIP = 'polygon(0 2%, 4% 0, 8% 2%, 12% 0, 16% 2%, 20% 0, 24% 2%, 28% 0, 32% 2%, 36% 0, 40% 2%, 44% 0, 48% 2%, 52% 0, 56% 2%, 60% 0, 64% 2%, 68% 0, 72% 2%, 76% 0, 80% 2%, 84% 0, 88% 2%, 92% 0, 96% 2%, 100% 0, 100% 100%, 96% 98.5%, 92% 100%, 88% 98.5%, 84% 100%, 80% 98.5%, 76% 100%, 72% 98.5%, 68% 100%, 64% 98.5%, 60% 100%, 56% 98.5%, 52% 100%, 48% 98.5%, 44% 100%, 40% 98.5%, 36% 100%, 32% 98.5%, 28% 100%, 24% 98.5%, 20% 100%, 16% 98.5%, 12% 100%, 8% 98.5%, 4% 100%, 0 98.5%)';
const STRIP_STYLE = { background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0 1px, transparent 1px 3px), linear-gradient(180deg, #7a1628, #3a0d16)', borderBottom: '2px dashed rgba(255,255,255,0.5)', clipPath: 'polygon(0 18%, 4% 0, 8% 18%, 12% 0, 16% 18%, 20% 0, 24% 18%, 28% 0, 32% 18%, 36% 0, 40% 18%, 44% 0, 48% 18%, 52% 0, 56% 18%, 60% 0, 64% 18%, 68% 0, 72% 18%, 76% 0, 80% 18%, 84% 0, 88% 18%, 92% 0, 96% 18%, 100% 0, 100% 100%, 0 100%)' } as const;

/** The scene printed on the pack: a wet night street, the moon behind the rooftops, a man in a hat under the
 * only lamp that works. Drawn in SVG so it stays sharp at any size. */
function PackScene() {
  return (
    <svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="ps-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14050b" /><stop offset="0.45" stopColor="#3d0c19" /><stop offset="0.8" stopColor="#5a1424" /><stop offset="1" stopColor="#1a0509" /></linearGradient>
        <radialGradient id="ps-moon" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffe9c9" stopOpacity="0.55" /><stop offset="1" stopColor="#ffe9c9" stopOpacity="0" /></radialGradient>
        <linearGradient id="ps-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd08a" stopOpacity="0.55" /><stop offset="1" stopColor="#ffd08a" stopOpacity="0" /></linearGradient>
        <linearGradient id="ps-wet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffcf8a" stopOpacity="0.35" /><stop offset="1" stopColor="#ffcf8a" stopOpacity="0" /></linearGradient>
        <pattern id="ps-rain" width="6" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(14)"><line x1="0" y1="0" x2="0" y2="5" stroke="#f3d8c0" strokeWidth="0.25" strokeOpacity="0.35" /></pattern>
        <radialGradient id="ps-vig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.75" /></radialGradient>
      </defs>
      <rect width="100" height="150" fill="url(#ps-sky)" />
      {/* the moon, with a cloud across it */}
      <circle cx="68" cy="36" r="26" fill="url(#ps-moon)" />
      <circle cx="68" cy="36" r="13" fill="#f4e2c6" />
      <circle cx="64" cy="33" r="2.2" fill="#d9c3a2" opacity="0.6" /><circle cx="72" cy="40" r="3" fill="#d9c3a2" opacity="0.5" />
      <path d="M40 40 q10 -5 22 -1 q8 -4 18 0 q10 0 14 4 q-20 3 -54 -3z" fill="#2a0810" opacity="0.85" />
      {/* far rooftops */}
      <path d="M0 96 V80 h8 v-6 h6 v10 h7 V70 h4 v-4 h3 v4 h4 v18 h9 V76 h10 v-8 h3 v8 h6 v20 h8 V72 h7 v-5 h2 v5 h6 v29 h7 V84 h10 v12z" fill="#1d060c" />
      {/* near buildings with lit windows */}
      <path d="M0 150 V98 h14 V86 h12 v20 h10 V92 h4 v-6 h2 v6 h6 v14 h6 v-8 h12 V94 h16 v8 h8 V90 h10 v60z" fill="#0b0305" />
      {[[4, 102], [9, 108], [18, 92], [30, 110], [58, 104], [66, 100], [78, 98], [88, 96], [92, 104]].map(([x, y], k) => <rect key={k} x={x} y={y} width="2.2" height="3" fill={k === 5 ? '#ff3a3a' : '#ffcf7a'} opacity={k % 3 ? 0.85 : 0.5} />)}
      <g transform="translate(0 -16)">
      {/* the street, wet */}
      <rect x="0" y="122" width="100" height="44" fill="#070203" />
      <ellipse cx="33" cy="128" rx="20" ry="3.5" fill="url(#ps-wet)" />
      {/* the lamp and its pool of light */}
      <polygon points="31,74 16,124 50,124" fill="url(#ps-cone)" />
      <path d="M33 124 V72 q0 -4 -4 -4 h-3" stroke="#120407" strokeWidth="1.4" fill="none" />
      <path d="M24 70 h6 l-1 3 h-4z" fill="#120407" />
      <circle cx="27" cy="73.5" r="1.6" fill="#ffe4b0" />
      {/* the man in the hat */}
      <path d="M42 124 l1.2 -14 l-2.8 -1 l1.6 -12 q0.6 -3 3.6 -3.6 l1.2 -0.4 v-2 q-2 -1 -1.8 -3.4 h-2.4 q0 -1.6 2.6 -2 q0.6 -3 3.6 -3 q3 0 3.6 3 q2.6 0.4 2.6 2 h-2.4 q0.2 2.4 -1.8 3.4 v2 l1.2 0.4 q3 0.6 3.6 3.6 l1.6 12 l-2.8 1 l1.2 14 h-2.6 l-1.6 -12 h-1.6 l-1.6 12z" fill="#050102" />
      <ellipse cx="48" cy="124.6" rx="7" ry="0.9" fill="#000" opacity="0.6" />
      </g>
      <rect width="100" height="150" fill="url(#ps-rain)" />
      <rect width="100" height="150" fill="url(#ps-vig)" />
    </svg>
  );
}

function PackBody({ n, w }: { n: number; w: number }) {
  const fs = (k: number) => Math.max(7, Math.round(w * k));
  return (
    <div className="absolute inset-x-0 bottom-0 top-[7%] overflow-hidden" style={{ background: '#0b0305', boxShadow: '0 40px 70px -24px #000', clipPath: BODY_CLIP }}>
      <PackScene />
      {/* the holographic film over the whole pack, faint, and a gloss that sweeps across */}
      <div className="pack-foil absolute -inset-[45%] opacity-40" style={{ background: 'conic-gradient(from 0deg, transparent, rgba(243,216,160,0.4), transparent 30%, rgba(120,220,255,0.35), transparent 55%, rgba(255,120,220,0.35), transparent 80%)', mixBlendMode: 'overlay' }} />
      <div className="pack-gloss absolute inset-y-0 w-[35%]" style={{ background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.16), transparent)' }} />
      {/* the seams down the sides catch the light */}
      <div className="absolute inset-y-0 left-0 w-[4%]" style={{ background: 'linear-gradient(90deg, rgba(255,255,255,0.18), transparent)' }} />
      <div className="absolute inset-y-0 right-0 w-[4%]" style={{ background: 'linear-gradient(270deg, rgba(0,0,0,0.55), transparent)' }} />
      {/* top line */}
      <div className="absolute inset-x-[7%] top-[5%] flex items-center justify-between font-bold uppercase text-[#f3d8a0]/80" style={{ fontSize: fs(0.032), letterSpacing: '0.22em' }}>
        <span>Nightfalls</span><span>Series I</span>
      </div>
      <div className="absolute inset-x-[7%] top-[9%] h-px" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}aa, transparent)` }} />
      {/* the title plate */}
      <div className="absolute inset-x-0 bottom-[6%] flex flex-col items-center">
        <div className="h-px w-[78%]" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
        <div className="relative w-full py-[3%] text-center" style={{ background: 'linear-gradient(180deg, rgba(8,2,4,0.2), rgba(8,2,4,0.85) 30%, rgba(8,2,4,0.85) 70%, rgba(8,2,4,0.2))' }}>
          <div className="font-['Anton'] uppercase leading-none" style={{ fontSize: fs(0.2), letterSpacing: '0.06em', background: 'linear-gradient(180deg, #fff3d6 0%, #f0cb7e 45%, #b07a2e 60%, #f3d8a0 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 2px 0 rgba(0,0,0,0.6))' }}>Mafia</div>
          <div className="mt-[2%] font-bold uppercase text-white/70" style={{ fontSize: fs(0.03), letterSpacing: '0.38em' }}>{t('Card pack')} · {n}</div>
        </div>
        <div className="h-px w-[78%]" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
      </div>
      {/* a crimped seal along the bottom */}
      <div className="absolute inset-x-0 bottom-0 h-[4%]" style={{ background: 'repeating-linear-gradient(90deg, #3a0d16 0 2px, #5a1424 2px 4px)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12)' }} />
    </div>
  );
}

function StripLabel() {
  return <div className="flex h-full items-end justify-center pb-[3%] text-[9px] font-bold uppercase tracking-[0.3em] text-white/70">{'⟵ ' + t('Slash') + ' ⟶'}</div>;
}

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Ten packs rise from below and spin on a ring; drag to turn it, tap one and it glides to the middle. */
function PackCarousel({ w, h, n, picked, onPick, onPlaced }: { w: number; h: number; n: number; picked: number | null; onPick: (k: number) => void; onPlaced: () => void }) {
  const N = 10;
  const BASE = 0.5; // packs on the ring are half the size of the opened one
  const R = Math.min(window.innerWidth * 0.5, w * BASE * 2.8);
  const [, setFrame] = useState(0);
  const vel = useRef(-520); // degrees a second: a fast spin that settles into a slow turn
  const drag = useRef<{ x: number; t: number } | null>(null);
  const rotRef = useRef(0);
  const moved = useRef(0);
  const pickT = useRef(0);
  const pickedRef = useRef<number | null>(picked);
  pickedRef.current = picked;
  const placed = useRef(false);
  useEffect(() => {
    sfx.cardSpin();
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (pickedRef.current !== null) {
        // the chosen pack comes round to the front while it grows into the middle
        pickT.current = Math.min(1, pickT.current + dt / 1.0);
        const want = -pickedRef.current * (360 / N);
        const d = ((((want - rotRef.current) % 360) + 540) % 360) - 180;
        rotRef.current += d * Math.min(1, dt * 10);
        if (pickT.current >= 1 && !placed.current) { placed.current = true; onPlaced(); }
      } else if (!drag.current) {
        vel.current += (-24 - vel.current) * Math.min(1, dt * 1.6);
        rotRef.current += vel.current * dt;
      }
      setFrame((f) => f + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const rot = rotRef.current;
  const pt = easeInOut(pickT.current);
  const lerp = (a: number, b: number) => a + (b - a) * pt;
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
        const ring = { x: Math.sin(th) * R, y: depth * h * BASE * 0.22, s: BASE * (0.5 + 0.5 * ((depth + 1) / 2)), r: -Math.sin(th) * 38, b: 0.45 + 0.55 * ((depth + 1) / 2) };
        const at = chosen ? { x: lerp(ring.x, 0), y: lerp(ring.y, 0), s: lerp(ring.s, 1), r: lerp(ring.r, 0), b: lerp(ring.b, 1) } : ring;
        return (
          <div key={k} className="absolute left-1/2 top-1/2" style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, zIndex: chosen ? 300 : Math.round(depth * 100) + 100, transform: `translate(${at.x}px, ${at.y}px) scale(${at.s}) rotateY(${at.r}deg)`, filter: at.b < 0.999 ? `brightness(${at.b})` : undefined }}>
            <motion.button type="button" data-pack-choice={k} aria-label={t('Pick a pack')} className="absolute inset-0 block"
              initial={{ y: '150vh', opacity: 0 }}
              animate={other ? { y: '160vh', opacity: 0, rotate: k % 2 ? 12 : -12 } : { y: 0, opacity: 1 }}
              transition={other ? { duration: 0.6, ease: [0.5, 0, 0.75, 0], delay: (k % 5) * 0.03 } : { y: { duration: 1.1, delay: 0.15 + k * 0.08, ease: [0.2, 0.9, 0.3, 1] }, opacity: { duration: 0.4, delay: 0.15 + k * 0.08 } }}
              onClick={(e) => { e.stopPropagation(); if (moved.current < 12) onPick(k); }}>
              <PackBody n={n} w={w} />
              <div className="absolute inset-x-0 top-0 h-[7.5%]" style={STRIP_STYLE}><StripLabel /></div>
            </motion.button>
          </div>
        );
      })}
    </div>
  );
}

type Phase = 'choose' | 'sealed' | 'slash' | 'rise' | 'deck' | 'fan';

export function CardPack({ cards, color, rare, onDone, mythicFx }: { cards: PackCard[]; color: string; rare: boolean; onDone: () => void; mythicFx?: ReactNode }) {
  const n = cards.length;
  const anyMythic = cards.some((c) => c.mythic);
  const [charging, setCharging] = useState(false); // a Mythical holds its breath before it turns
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
  };

  const slash = (at = 0.5) => {
    if (phase !== 'sealed') return;
    setCut(at);
    setPhase('slash');
    sfx.stab(); later(120, () => sfx.whoosh());
    setShake((s) => s + 1);
    if (anyMythic) { later(200, () => sfx.wishMerge()); later(380, () => setShake((s) => s + 1)); }
    later(700, () => { setPhase('rise'); sfx.cardSpin(); });
    later(2000, () => setPhase('deck'));
  };

  const cur = cards[top];
  const tap = () => {
    if (phase === 'sealed') return slash();
    if (phase === 'fan') return onDone();
    if (phase !== 'deck' || !cur || charging) return;
    if (!flipped && cur.mythic) {
      // everything goes dark, the card shakes, then it breaks open
      setCharging(true);
      sfx.wishStep(0); later(550, () => sfx.wishStep(1)); later(1050, () => sfx.wishStep(2));
      later(1500, () => { setCharging(false); setFlipped(true); setShake((s) => s + 1); sfx.wishMerge(); sfx.wishFanfare(4); });
      return;
    }
    if (!flipped) {
      setFlipped(true);
      sfx.cardDeal();
      later(180, () => sfx.wishItem(cur.rank));
      if (cur.rank >= 4) { later(220, () => setShake((s) => s + 1)); }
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

  const packW = Math.round(W * 1.08); // a real foil pack: a little wider than a card, much taller (about 0.56)
  const packH = Math.round(packW / 0.56);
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
          animate={!anyMythic && (phase === 'choose' || phase === 'sealed' || phase === 'slash' || phase === 'rise') ? { opacity: 0, scale: 0.6 } : phase === 'choose' ? { opacity: 0.08, scale: 0.8 } : phase === 'sealed' ? { opacity: [0.1, 0.2, 0.1], scale: 0.6 } : phase === 'fan' ? { opacity: 0.45, scale: 1.3 } : { opacity: rare ? 0.9 : 0.6, scale: 1.1 }}
          transition={phase === 'sealed' ? { repeat: Infinity, duration: 2.4 } : { duration: 0.8 }} />
      </div>

      {phase === 'deck' && flipped && cur?.mythic && <div key={`mfx-${top}`} className="pointer-events-none absolute inset-0">{mythicFx}</div>}
      <motion.div className="pointer-events-none absolute inset-0 bg-black" initial={false} animate={{ opacity: charging ? 0.88 : 0 }} transition={{ duration: charging ? 0.5 : 0.15 }} />
      <motion.div key={shake} className="absolute inset-0 flex items-center justify-center" animate={shake ? { x: [0, -10, 8, -5, 3, 0], y: [0, 5, -4, 2, -1, 0] } : {}} transition={{ duration: 0.45 }}>
        {/* ---------------- choose one of ten ---------------- */}
        {phase === 'choose' && <PackCarousel w={packW} h={packH} n={n} picked={picked} onPick={pick} onPlaced={() => setPhase('sealed')} />}

        {/* ---------------- the pack ---------------- */}
        <AnimatePresence>
          {(phase === 'sealed' || phase === 'slash' || phase === 'rise') && (
            <motion.div key="pack" className="absolute" style={{ width: packW, height: packH, zIndex: 3 }}
              initial={{ y: 0, opacity: 1, rotate: 0 }}
              animate={phase === 'rise' ? { y: '85vh', rotate: 4, opacity: 1 } : { y: [0, -8, 0], opacity: 1, rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={phase === 'rise' ? { duration: 0.75, delay: 0.55, ease: [0.5, 0, 0.75, 0] } : { y: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' }, opacity: { duration: 0.4 }, rotate: { duration: 0.5 } }}>
              {/* body */}
              <motion.div className="absolute inset-0" animate={anyMythic && phase === 'sealed' ? { rotate: [0, 0, -1.6, 1.6, -1.2, 1, 0], x: [0, 0, -3, 3, -2, 1, 0] } : { rotate: 0, x: 0 }} transition={anyMythic && phase === 'sealed' ? { repeat: Infinity, duration: 2.2, times: [0, 0.55, 0.62, 0.7, 0.78, 0.86, 1] } : { duration: 0.2 }}>
                {anyMythic && <motion.div className="pointer-events-none absolute inset-x-[2%] bottom-0 top-[7%]" style={{ boxShadow: '0 0 40px 6px #ff2a44' }} animate={{ opacity: phase === 'sealed' ? [0.15, 0.7, 0.15] : 1 }} transition={{ repeat: Infinity, duration: 2.2 }} />}
                <PackBody n={n} w={packW} />
              </motion.div>
              {/* light leaking out of the cut */}
              {anyMythic && phase !== 'sealed' && <motion.div className="pointer-events-none absolute inset-x-0 top-[7%] h-1/4" style={{ background: `linear-gradient(180deg, ${color}, transparent)` }} initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ duration: 0.3 }} />}
              {/* the strip: it flies off when slashed (swoosh!) */}
              <motion.div className="absolute inset-x-0 top-0 h-[7.5%]" style={{ ...STRIP_STYLE, transformOrigin: '0% 100%' }}
                animate={phase === 'sealed' ? { rotate: 0, x: 0, y: 0, opacity: 1 } : { rotate: [0, -6, 24], x: ['0%', '8%', '140%'], y: ['0%', '-60%', '-420%'], opacity: [1, 1, 0] }}
                transition={{ duration: 0.75, times: [0, 0.25, 1], ease: [0.3, 0, 0.2, 1] }}>
                <StripLabel />
              </motion.div>
              {/* the blade's streak */}
              {phase === 'slash' && (
                <motion.div className="pointer-events-none absolute top-[7%] h-[6px] -translate-y-1/2 rounded-full" style={{ left: '-30%', right: '-30%', background: `linear-gradient(90deg, transparent, #fff ${Math.round(cut * 60 + 20)}%, transparent)`, boxShadow: `0 0 24px #fff, 0 0 50px ${anyMythic ? color : 'rgba(255,255,255,0.6)'}` }}
                  initial={{ scaleX: 0, opacity: 1, originX: 0 }} animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }} transition={{ duration: 0.45, times: [0, 0.4, 1] }} />
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ---------------- the stack ---------------- */}
        {(phase === 'rise' || phase === 'deck') && (
          <motion.div className="absolute" style={{ width: W, height: H, perspective: 1200, zIndex: 2 }} initial={{ y: packH * 0.05 }} animate={phase === 'rise' ? { y: [packH * 0.05, -H * 0.5, 0] } : { y: 0 }} transition={phase === 'rise' ? { duration: 1.3, times: [0, 0.42, 1], ease: [0.3, 0, 0.2, 1] } : { duration: 0.2 }}>
            {cards.map((c, k) => {
              const d = k - top;
              const gone = d < 0;
              const isTop = d === 0;
              return (
                <motion.div key={c.key} data-pack-card={k} className="absolute inset-0" style={{ zIndex: gone ? 50 + k : n - d, transformStyle: 'preserve-3d' }}
                  initial={false}
                  animate={gone
                    ? { x: '-130vw', y: 40, rotate: -28, opacity: 1, scale: 0.95 }
                    : phase === 'deck' ? { x: Math.min(d, 4) * 4, y: Math.min(d, 4) * 5, rotate: isTop ? 0 : jitter[k], opacity: d > 5 ? 0 : 1, scale: 1 - Math.min(d, 4) * 0.012 } : { x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
                  transition={gone ? { duration: 0.5, ease: [0.5, 0, 0.75, 0] } : { type: 'spring', stiffness: 260, damping: 24 }}>
                  {isTop && !flipped && phase === 'deck' && <Sparks color={c.color} n={10 + c.rank * 3} />}
                  <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }} animate={isTop && charging ? { x: [0, -5, 5, -4, 4, -6, 6, 0], scale: [1, 0.97, 1.02, 0.96, 1.03, 0.95, 1.04, 0.98] } : { x: 0, scale: 1 }} transition={isTop && charging ? { duration: 1.5 } : { duration: 0.2 }}>
                  <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }} animate={{ rotateY: (isTop && flipped) || gone ? 180 : 0, scale: isTop && flipped ? [1, 1.06, 1] : 1 }} transition={{ duration: 0.55, ease: [0.3, 0, 0.2, 1] }}>
                    <CardBackFace color={c.color} rank={c.rank} live={isTop && phase === 'deck'} mythic={c.mythic} />
                    {/* the face */}
                    <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[14px]" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', boxShadow: `0 0 0 2px ${c.color}, 0 0 ${30 + c.rank * 12}px ${c.color}` }}>
                      {(isTop || gone) && c.face(H)}
                      {isTop && flipped && c.rank >= 3 && <motion.div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(105deg, transparent 30%, ${c.color}99 50%, transparent 70%)` }} initial={{ x: '-120%' }} animate={{ x: '120%' }} transition={{ delay: 0.45, duration: 0.8 }} />}
                    </div>
                  </motion.div>
                  </motion.div>
                </motion.div>
              );
            })}

          </motion.div>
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

      {/* the flash when a big one turns over */}
      <AnimatePresence>
        {flipped && cur && cur.rank >= 3 && <motion.div key={`flash-${top}`} className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 45%, #fff, ${cur.color} 30%, transparent 70%)`, zIndex: 80 }} initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }} />}
      </AnimatePresence>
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

/* ============================================================ Luna: pick a cocoon, crack it, a moth comes out
 * Cocoons hang from a branch under a small moon, swaying in the wind. Pick one: it comes down to the middle.
 * Tap it (or rub it) three times; each tap cracks it a little more. The third splits it open, the moth climbs
 * out, unfolds its wings and flies up towards the moon, lighting up in the best rarity's colour. No colour
 * shows before that, unless a Mythical is inside: then the moon goes into a red eclipse, the cocoon's veins
 * glow red and it beats like a heart. */

const COCOONS = 7;

function CocoonArt({ mythic, cracks }: { mythic: boolean; cracks: number }) {
  const CRACKS = [
    ['M24 30 L20 40 L25 48', 'M28 70 L33 78 L29 86'],
    ['M20 40 L13 46', 'M25 48 L30 58 L26 66', 'M33 78 L38 84'],
    ['M26 66 L22 74 L28 70', 'M13 46 L16 56', 'M30 58 L36 54 L40 62'],
  ];
  return (
    <svg viewBox="0 0 50 110" className="block h-full w-full overflow-visible" aria-hidden>
      <defs>
        <radialGradient id={mythic ? 'cc-body-m' : 'cc-body'} cx="0.38" cy="0.35" r="0.75"><stop offset="0" stopColor={mythic ? '#6a2a30' : '#e9e2cf'} /><stop offset="0.55" stopColor={mythic ? '#3a0f14' : '#bdb293'} /><stop offset="1" stopColor={mythic ? '#1a0306' : '#6f6650'} /></radialGradient>
      </defs>
      {/* the silk pad it hangs from */}
      <path d="M21 4 q4 -4 8 0 l-1 6 h-6z" fill={mythic ? '#3a1015' : '#cfc6ad'} />
      <path d="M25 8 C 8 18, 6 52, 14 78 C 18 92, 22 104, 25 106 C 28 104, 32 92, 36 78 C 44 52, 42 18, 25 8 Z" fill={mythic ? 'url(#cc-body-m)' : 'url(#cc-body)'} />
      {/* silk wrapped round it */}
      {[22, 34, 46, 58, 70, 82, 92].map((y, k) => <path key={k} d={`M${11 + k * 0.4} ${y} q14 ${k % 2 ? 6 : 4} 28 ${k % 2 ? -2 : 1}`} stroke={mythic ? '#ff2a44' : '#fffaf0'} strokeOpacity={mythic ? 0.45 : 0.35} strokeWidth="0.8" fill="none" />)}
      <path d="M17 20 C 13 40, 14 62, 19 84" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" fill="none" strokeLinecap="round" />
      {mythic && (
        <motion.g animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.9 }}>
          {['M25 14 C 20 30, 30 44, 22 60 C 18 72, 28 84, 25 98', 'M25 30 C 32 40, 30 50, 36 62', 'M22 60 C 16 64, 15 72, 17 80'].map((d, k) => <path key={k} d={d} stroke="#ff2a44" strokeWidth="1.2" fill="none" />)}
        </motion.g>
      )}
      {/* cracks, more with each tap */}
      {CRACKS.slice(0, cracks).flat().map((d, k) => (
        <g key={k}>
          <motion.path d={d} stroke={mythic ? '#ff2a44' : '#fff5d6'} strokeWidth="3" strokeOpacity="0.35" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />
          <motion.path d={d} stroke={mythic ? '#ffd0d8' : '#fffdf5'} strokeWidth="0.9" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />
        </g>
      ))}
    </svg>
  );
}

/** Half of a split cocoon, falling away. */
function CocoonHalf({ side, mythic }: { side: 'l' | 'r'; mythic: boolean }) {
  const d = side === 'l' ? 'M25 8 C 8 18, 6 52, 14 78 C 18 92, 22 104, 25 106 L 26 66 L 22 48 L 26 30 Z' : 'M25 8 C 42 18, 44 52, 36 78 C 32 92, 28 104, 25 106 L 26 66 L 22 48 L 26 30 Z';
  return <svg viewBox="0 0 50 110" className="block h-full w-full overflow-visible" aria-hidden><path d={d} fill={mythic ? '#3a0f14' : '#c9bf9f'} stroke={mythic ? '#ff2a44' : '#fff'} strokeOpacity="0.4" strokeWidth="0.8" /></svg>;
}

/** A luna moth: pale green wings with long tails and eye spots, drawn as two halves so each wing can fold
 * and open in 3D from the body. */
function LunaWing({ side, tint, dark }: { side: 'l' | 'r'; tint: string; dark: boolean }) {
  const flip = side === 'l' ? 'scale(-1,1) translate(-60,0)' : undefined;
  const edge = dark ? '#ff2a44' : '#9a6f8e';
  const fill = dark ? '#2a0610' : tint;
  return (
    <svg viewBox="0 0 60 100" className="block h-full w-full overflow-visible" aria-hidden>
      <g transform={flip}>
        {/* forewing */}
        <path d="M2 34 C 14 10, 40 2, 56 6 C 54 18, 44 34, 28 42 C 18 46, 8 44, 2 40 Z" fill={fill} stroke={edge} strokeWidth="1.6" />
        {/* hindwing and its long tail */}
        <path d="M2 44 C 16 44, 34 50, 38 64 C 40 76, 34 84, 30 98 C 26 86, 22 76, 14 70 C 8 64, 3 56, 2 48 Z" fill={fill} stroke={edge} strokeWidth="1.3" />
        {/* eye spots and veins */}
        <circle cx="30" cy="24" r="4" fill={dark ? '#ff2a44' : '#f3e6b8'} stroke={dark ? '#ffd0d8' : '#7a5a74'} strokeWidth="0.8" />
        <circle cx="22" cy="56" r="3.2" fill={dark ? '#ff2a44' : '#f3e6b8'} stroke={dark ? '#ffd0d8' : '#7a5a74'} strokeWidth="0.7" />
        <path d="M4 36 C 20 26, 36 16, 52 8 M4 40 C 18 38, 30 34, 40 28 M4 46 C 16 52, 26 62, 32 90" stroke={dark ? '#ff2a44' : '#ffffff'} strokeOpacity="0.35" strokeWidth="0.6" fill="none" />
      </g>
    </svg>
  );
}

function LunaMoth({ size, open, flap, tint = '#cfeedd', dark = false }: { size: number; open: number; flap: boolean; tint?: string; dark?: boolean }) {
  // open: 0 = folded flat against the body, 1 = wide open
  const fold = 82 * (1 - open);
  const wing = (side: 'l' | 'r') => (
    <motion.div className="absolute top-0 h-full" style={{ width: '50%', [side === 'l' ? 'right' : 'left']: '50%', transformOrigin: side === 'l' ? 'right center' : 'left center' } as CSSProperties}
      initial={{ rotateY: side === 'l' ? 84 : -84 }}
      animate={flap ? { rotateY: side === 'l' ? [fold, 55, fold] : [-fold, -55, -fold] } : { rotateY: side === 'l' ? fold : -fold }}
      transition={flap ? { repeat: Infinity, duration: 0.42, ease: 'easeInOut' } : { duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}>
      <LunaWing side={side} tint={tint} dark={dark} />
    </motion.div>
  );
  return (
    <div className="relative" style={{ width: size, height: size * 0.85, perspective: size * 3 }}>
      {wing('l')}
      {wing('r')}
      {/* body and feathery antennae */}
      <div className="absolute left-1/2 top-[30%] h-[34%] w-[7%] -translate-x-1/2 rounded-full" style={{ background: dark ? 'linear-gradient(180deg, #4a0a14, #1a0206)' : 'linear-gradient(180deg, #fbf7ea, #d9d1b6)' }} />
      <svg viewBox="0 0 20 20" className="absolute left-1/2 top-[18%] w-[16%] -translate-x-1/2" aria-hidden><path d="M9 18 C 7 10, 4 6, 2 2 M11 18 C 13 10, 16 6, 18 2" stroke={dark ? '#ff8a9a' : '#e8dcc0'} strokeWidth="1.2" fill="none" strokeLinecap="round" /></svg>
    </div>
  );
}

type HatchPhase = 'choose' | 'crack' | 'hatch' | 'fly';

export function CocoonHatch({ color, mythic, hero, onDone }: { color: string; mythic: boolean; hero?: ReactNode; onDone: () => void }) {
  const [phase, setPhase] = useState<HatchPhase>('choose');
  const [picked, setPicked] = useState<number | null>(null);
  const [cracks, setCracks] = useState(0);
  const [hit, setHit] = useState(0); // bumps on every crack, for a little squash
  const rub = useRef<{ x: number; y: number; d: number } | null>(null);
  const done = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
  useEffect(() => { sfx.wishOrbit(); return () => timers.current.forEach(clearTimeout); }, []);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  const stars = useMemo(() => Array.from({ length: 60 }, (_, k) => ({ x: (k * 37.7) % 100, y: (k * 23.3) % 70, s: k % 7 ? 1.4 : 2.2, o: 0.2 + (k %4) * 0.14, tw: k % 5 === 0 })), []);
  const flies = useMemo(() => Array.from({ length: 14 }, (_, k) => ({ x: 6 + ((k * 41) % 88), y: 40 + ((k * 29) % 45), dx: ((k * 13) % 9) - 4, dy: ((k * 7) % 7) - 3, d: 5 + (k % 4) * 1.5, delay: -(k * 0.9) })), []);
  const hang = useMemo(() => Array.from({ length: COCOONS }, (_, k) => ({ x: 12 + k * (76 / (COCOONS - 1)), len: 4 + ((k * 5) % 9), delay: -(k * 0.7), dur: 3.4 + (k % 3) * 0.7 })), []);
  // where the branch is at x (both in % of the screen), read off its curve
  const BR = [[0, 17.4], [10, 19.6], [20, 21.6], [30, 23.3], [40, 24.5], [50, 25.1], [60, 25], [70, 23.4], [80, 21], [90, 18], [100, 15]];
  const branchY = (x: number) => { const i = Math.min(BR.length - 2, Math.floor(x / 10)); const [x0, y0] = BR[i]; const [, y1] = BR[i + 1]; return 9 + y0 + ((y1 - y0) * (x - x0)) / 10 - 0.4; };
  const glow = mythic ? '#ff2a44' : color;

  const pick = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    sfx.select(); later(150, () => sfx.whoosh());
    if (mythic) later(600, () => sfx.wishStep(0));
    later(1300, () => setPhase('crack'));
  };
  const crack = () => {
    if (phase !== 'crack' || cracks >= 3) return;
    const next = cracks + 1;
    setCracks(next);
    setHit((h) => h + 1);
    sfx.paper();
    if (mythic) sfx.wishStep(Math.min(next, 2));
    if (next >= 3) {
      later(350, () => { setPhase('hatch'); sfx.whoosh(); if (mythic) sfx.wishMerge(); });
      later(2300, () => { setPhase('fly'); sfx.wishStep(2); });
      later(4400, finish);
    }
  };

  const CW = 'min(11vw, 58px)';
  const moonGlow = phase === 'fly' ? glow : mythic && picked !== null ? '#ff2a44' : '#c9d4ff';
  return (
    <motion.div data-moon-rise data-cocoon className="absolute inset-0 select-none overflow-hidden" style={{ background: 'linear-gradient(180deg, #02030a 0%, #070b24 55%, #141838 85%, #1c1a36 100%)', touchAction: 'none' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}
      onClick={(e) => { e.stopPropagation(); if (phase === 'crack') crack(); else if (phase === 'fly') finish(); }}
      onPointerDown={(e) => { rub.current = { x: e.clientX, y: e.clientY, d: 0 }; }}
      onPointerMove={(e) => {
        // rubbing the cocoon cracks it too
        if (!rub.current || phase !== 'crack') return;
        rub.current.d += Math.hypot(e.clientX - rub.current.x, e.clientY - rub.current.y);
        rub.current.x = e.clientX; rub.current.y = e.clientY;
        if (rub.current.d > 160) { rub.current.d = 0; crack(); }
      }}
      onPointerUp={() => { rub.current = null; }}>
      {stars.map((s, k) => <motion.span key={k} className="absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: s.o }} animate={s.tw ? { opacity: [s.o, 0.9, s.o] } : undefined} transition={s.tw ? { repeat: Infinity, duration: 2.2 + (k % 3) * 0.6 } : undefined} />)}

      {/* the moon: small; a red eclipse slides over it when a Mythical is inside */}
      <div className="absolute right-[12%] top-[3%] rounded-full" style={{ width: 'min(12vmin, 84px)', height: 'min(12vmin, 84px)' }}>
        <motion.div className="absolute -inset-[70%] rounded-full" style={{ background: `radial-gradient(circle, ${moonGlow}40, transparent 62%)` }} animate={{ opacity: phase === 'fly' ? 1 : 0.7 }} transition={{ duration: 1.6 }} />
        <motion.div className="absolute inset-0 rounded-full" animate={{ background: mythic && picked !== null ? 'radial-gradient(circle at 40% 38%, #ff8a7a, #b0101c 60%, #4a0008)' : 'radial-gradient(circle at 36% 32%, #ffffff, #e6ebf7 45%, #aeb8cf)' }} transition={{ duration: 1.6 }} />
        {mythic && picked !== null && <motion.div className="absolute inset-0 rounded-full bg-[#05000a]" initial={{ x: '-110%' }} animate={{ x: phase === 'fly' ? '-110%' : '-16%' }} transition={{ duration: 2.4, ease: 'easeInOut' }} />}
      </div>

      {/* the branch */}
      <svg className="absolute inset-x-0 top-[9%] h-[40%] w-full" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden>
        <path d="M-4 17 C 20 24, 45 27, 60 25 S 90 18, 104 14" stroke="#0b0708" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M60 25 C 66 20, 70 18, 76 17" stroke="#0b0708" strokeWidth="1" fill="none" />
        {[[18, 21], [40, 25.5], [76, 17], [88, 16.5]].map(([x, y], k) => <path key={k} d={`M${x} ${y} q3 -4 7 -3 q-3 3 -7 3z`} fill="#0f1a12" />)}
      </svg>

      {/* fireflies drifting in the dark */}
      {flies.map((f, k) => (
        <motion.span key={k} className="pointer-events-none absolute h-[3px] w-[3px] rounded-full" style={{ left: `${f.x}%`, top: `${f.y}%`, background: '#e9ff9a', boxShadow: '0 0 8px 2px rgba(220,255,140,0.55)' }}
          animate={{ x: [0, f.dx * 6, f.dx * -4, 0], y: [0, f.dy * 6, f.dy * -5, 0], opacity: [0, 0.9, 0.4, 0] }} transition={{ repeat: Infinity, duration: f.d, delay: f.delay, ease: 'easeInOut' }} />
      ))}

      {/* the cocoons: everything here moves by transform only, so it stays smooth */}
      {hang.map((h, k) => {
        const chosen = picked === k;
        const other = picked !== null && !chosen;
        const top = branchY(h.x);
        return (
          <div key={k} className="absolute" style={{ left: `${h.x}%`, top: `${top}%`, width: CW, marginLeft: `calc(${CW} / -2)`, zIndex: chosen ? 5 : 2 }}>
            <motion.div data-cocoon-choice={k} className="origin-top"
              initial={{ opacity: 0, y: -12 }}
              animate={chosen ? { x: `${50 - h.x}vw`, y: `${34 - top}vh`, opacity: 1 } : other ? { opacity: 0.12, y: 0 } : { opacity: 1, y: 0 }}
              transition={chosen ? { type: 'spring', stiffness: 38, damping: 13, mass: 1 } : { duration: 0.8, delay: picked === null ? 0.15 + k * 0.08 : 0, ease: 'easeOut' }}
              onClick={(e) => { if (picked === null) { e.stopPropagation(); pick(k); } }}>
              <div className="origin-top" style={picked === null ? { animation: `cocoon-sway ${h.dur}s ease-in-out ${h.delay}s infinite` } : { transition: 'transform 0.8s ease-out', transform: 'rotate(0deg)' }}>
                <motion.div className="mx-auto w-px" style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.12), rgba(255,255,255,0.45))', height: `${h.len}vh` }} animate={{ opacity: chosen ? 0 : 1 }} transition={{ duration: 0.5 }} />
                <motion.div className="relative mx-auto" style={{ width: CW, aspectRatio: '50 / 110', transformOrigin: '50% 30%' }} animate={{ scale: chosen ? 3 : 1, y: chosen ? `-${h.len}vh` : 0 }} transition={{ type: 'spring', stiffness: 40, damping: 14 }}>
                  {/* something alive inside: it breathes, and squashes when you tap */}
                  <motion.div key={`w${hit}`} className="absolute inset-0" style={{ transformOrigin: '50% 8%' }}
                    animate={chosen && phase === 'crack' ? (hit ? { rotate: [0, -5, 4, -2, 0], scaleY: [1, 0.94, 1.03, 1] } : { scaleY: mythic ? [1, 1.04, 1, 1.05, 1] : [1, 1.02, 1], rotate: [0, 1.2, -1.2, 0] }) : {}}
                    transition={chosen && phase === 'crack' && !hit ? { repeat: Infinity, duration: mythic ? 1.1 : 2.8, ease: 'easeInOut' } : { duration: 0.5, ease: 'easeOut' }}>
                    {!(chosen && (phase === 'hatch' || phase === 'fly')) && <CocoonArt mythic={mythic && chosen} cracks={chosen ? cracks : 0} />}
                  </motion.div>
                  {chosen && (phase === 'hatch' || phase === 'fly') && (
                    <>
                      <motion.div className="absolute inset-0" style={{ transformOrigin: '50% 10%' }} initial={{ rotate: 0, x: 0, y: 0, opacity: 1 }} animate={{ rotate: -28, x: '-40%', y: '70%', opacity: 0 }} transition={{ duration: 1.6, ease: [0.4, 0, 0.6, 1] }}><CocoonHalf side="l" mythic={mythic} /></motion.div>
                      <motion.div className="absolute inset-0" style={{ transformOrigin: '50% 10%' }} initial={{ rotate: 0, x: 0, y: 0, opacity: 1 }} animate={{ rotate: 28, x: '40%', y: '70%', opacity: 0 }} transition={{ duration: 1.6, ease: [0.4, 0, 0.6, 1] }}><CocoonHalf side="r" mythic={mythic} /></motion.div>
                    </>
                  )}
                </motion.div>
              </div>
            </motion.div>
          </div>
        );
      })}

      {/* the moth climbs out, opens its wings slowly, then flutters up towards the moon */}
      {(phase === 'hatch' || phase === 'fly') && (
        <motion.div className="pointer-events-none absolute left-1/2 top-[40%]" style={{ zIndex: 6, x: '-50%', y: '-50%' }}
          initial={{ opacity: 0, y: '-30%', scale: 0.7 }}
          animate={phase === 'fly' ? { opacity: 1, x: ['-50%', '-20%', '10%', '-10%'], y: ['-50%', '-110%', '-170%', '-150%'], scale: [1, 0.95, 0.9, 1] } : { opacity: 1, y: '-50%', scale: 1 }}
          transition={phase === 'fly' ? { duration: 2.1, ease: 'easeInOut', times: [0, 0.35, 0.75, 1] } : { duration: 0.9, ease: 'easeOut' }}>
          {/* a soft glow, never a flash */}
          <motion.div className="absolute -inset-[35%] rounded-full" style={{ background: `radial-gradient(circle, ${glow}33, transparent 65%)` }} initial={{ opacity: 0 }} animate={{ opacity: phase === 'fly' ? 1 : 0.4 }} transition={{ duration: 1.2 }} />
          <AnimatePresence mode="wait">
            {phase === 'fly' && hero ? (
              <motion.div key="hero" className="relative" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }} transition={{ opacity: { duration: 0.6, delay: 1.2 }, scale: { duration: 0.6, delay: 1.2 }, y: { repeat: Infinity, duration: 1.4, ease: 'easeInOut' } }}>{hero}</motion.div>
            ) : null}
          </AnimatePresence>
          <motion.div className="relative" animate={{ opacity: phase === 'fly' && hero ? 0 : 1 }} transition={{ duration: 0.6, delay: phase === 'fly' ? 1.2 : 0 }} style={phase === 'fly' && hero ? { position: 'absolute', inset: 0 } : undefined}>
            <LunaMoth size={Math.min(200, Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.36))} open={1} flap={phase === 'fly'} dark={mythic} />
          </motion.div>
        </motion.div>
      )}
      {/* a few scales of light drift down from the wings */}
      {phase === 'fly' && Array.from({ length: 16 }, (_, k) => (
        <motion.span key={k} className="pointer-events-none absolute h-1 w-1 rounded-full" style={{ left: `${46 + (k % 8)}%`, top: '30%', background: glow, boxShadow: `0 0 6px ${glow}`, zIndex: 6 }} initial={{ y: 0, opacity: 0 }} animate={{ y: [0, 90 + (k % 5) * 20], x: [0, ((k % 7) - 3) * 10], opacity: [0, 0.8, 0] }} transition={{ duration: 2.4, delay: 0.3 + k * 0.08, ease: 'easeOut' }} />
      ))}
      {/* a Mythical: a red pulse and thin lightning, kept in check */}
      {mythic && phase === 'hatch' && (
        <>
          <motion.div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(40% 35% at 50% 40%, rgba(255,42,68,0.45), transparent 70%)', zIndex: 4 }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.5] }} transition={{ duration: 1.2 }} />
          <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 4 }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {['M48 0 L44 14 L50 22 L42 38', 'M72 0 L68 10 L75 20 L69 32'].map((d, k) => <motion.path key={k} d={d} stroke="#ff3a52" strokeWidth="0.5" fill="none" vectorEffect="non-scaling-stroke" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0.2, 0.7, 0] }} transition={{ duration: 0.8, delay: 0.1 + k * 0.35 }} />)}
          </svg>
        </>
      )}

      {/* the hills */}
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] w-full" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 55 Q60 30 120 50 T240 45 T400 40 V100 H0z" fill="#0b0c22" />
        <path d="M0 75 Q80 55 160 70 T320 62 T400 70 V100 H0z" fill="#05060f" />
      </svg>

      {/* the night fades into the reveal */}
      {phase === 'fly' && <motion.div className="pointer-events-none absolute inset-0 bg-black" style={{ zIndex: 8 }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.85] }} transition={{ duration: 2.1, times: [0, 0.75, 1] }} />}

      <div className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-[12px] uppercase tracking-[0.3em] text-white/60" style={{ zIndex: 9 }}>
        {phase === 'choose' && picked === null && <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.8 }}>{t('Pick a cocoon')}</motion.span>}
        {phase === 'crack' && <span>{t('Tap or rub it to crack it open')} · {cracks}/3</span>}
      </div>
    </motion.div>
  );
}
