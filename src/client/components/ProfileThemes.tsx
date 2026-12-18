import type { CSSProperties, ReactNode } from 'react';
import { useSaverLevel } from '../lib/motion';

/* ============================================================ profile themes
 * The Mythical frames of the three-week banners (Aurora, Abyss, Eclipse Masquerade, Love Letter, Rainy Window, Galaxy Rift
 * and its Encore), Silent Night and
 * Lantern Night dress the
 * profile card of whoever wears them, and everyone who opens that profile sees it. The frame's constellation
 * decides how far it goes:
 *   C0  the card takes the frame's colour, with a few ornaments
 *   C1  richer colours
 *   C2  the ornaments start to move
 *   C3  a shine sweeps across, the edge glows
 *   C4  the frame's own pattern, more ornaments
 *   C5  a turning edge of light and particles inside the card
 *   C6  the theme spills over the whole profile, not just the card
 * Each frame has its own colours, ornament, pattern and particles.
 * Battery saver: from Balanced up nothing moves, but the lights stay (glow, a still shine, particles resting in place);
 * from High up only the ornaments are left, standing still, with no glow and no particles. */

type Fx = 'snow' | 'stars' | 'bubbles' | 'plankton' | 'embers' | 'confetti' | 'cosmos' | 'lanterns' | 'petals' | 'rain';
interface Theme {
  id: string;
  /** main and second colour, and the dark of the card */
  a: string; b: string; deep: string;
  glyph: (c: string) => ReactNode;
  pattern: (a: string, b: string) => string;
  fx: Fx;
  /** a big, faint ornament for the whole profile at C6 */
  hero: (a: string, b: string) => ReactNode;
  /** the constellation it always shows at least (the Sovereign battle-pass frames arrive fully dressed) */
  floor?: number;
}

/* ---------------------------------------------------------------- ornaments, drawn in a -10..10 box */
const Snowflake = (c: string) => (
  <g stroke={c} strokeWidth="1.3" strokeLinecap="round" fill="none">
    {[0, 60, 120].map((r) => <g key={r} transform={`rotate(${r})`}><path d="M0 -9 V9" /><path d="M-2.6 -6.4 L0 -4 L2.6 -6.4 M-2.6 6.4 L0 4 L2.6 6.4" /></g>)}
  </g>
);
const Star4 = (c: string) => <path d="M0 -9.5 L2 -2 L9.5 0 L2 2 L0 9.5 L-2 2 L-9.5 0 L-2 -2Z" fill={c} />;
const Jelly = (c: string) => (
  <g>
    <path d="M-7 0 C-7 -9 7 -9 7 0 Z" fill={c} opacity="0.9" />
    <path d="M-7 0 Q0 2 7 0" fill="none" stroke={c} strokeWidth="1" />
    {[-5, -2, 1, 4].map((x, i) => <path key={i} d={`M${x} 1 q1.5 3 -0.5 5 q-1.5 2 0.5 4`} fill="none" stroke={c} strokeWidth="0.9" opacity="0.8" />)}
  </g>
);
const Lure = (c: string) => (
  <g>
    <path d="M-7 9 Q-6 -4 3 -5" fill="none" stroke={c} strokeWidth="1.1" opacity="0.7" />
    <circle cx="4.5" cy="-5.5" r="5" fill={c} opacity="0.25" />
    <circle cx="4.5" cy="-5.5" r="2.6" fill={c} />
    <circle cx="3.6" cy="-6.4" r="0.9" fill="#fff" />
  </g>
);
const EclipseDisc = (c: string) => (
  <g>
    <circle r="9" fill={c} opacity="0.3" />
    <circle r="7" fill={c} />
    <circle cx="1.6" cy="-0.8" r="6.4" fill="#120206" />
  </g>
);
const Mask = (c: string) => (
  <g>
    <path d="M-9.5 -2 C-8 -6 -3 -6 0 -3 C3 -6 8 -6 9.5 -2 C9 3 5 5 2 3 L0 1.5 L-2 3 C-5 5 -9 3 -9.5 -2 Z" fill={c} />
    <ellipse cx="-4.4" cy="-1.4" rx="2.4" ry="1.4" fill="#140a1e" />
    <ellipse cx="4.4" cy="-1.4" rx="2.4" ry="1.4" fill="#140a1e" />
    <path d="M7 -5 Q11 -11 6 -10" fill="none" stroke={c} strokeWidth="1" />
  </g>
);
const Planet = (c: string) => (
  <g>
    <circle r="5.5" fill={c} />
    <ellipse rx="9.5" ry="2.8" fill="none" stroke={c} strokeWidth="1.2" transform="rotate(-20)" opacity="0.85" />
    <circle cx="-1.8" cy="-1.8" r="1.6" fill="#fff" opacity="0.5" />
  </g>
);
const HeartG = (c: string) => (
  <g>
    <path d="M0 8 C-11 0 -6 -9 0 -3.4 C6 -9 11 0 0 8 Z" fill={c} />
    <path d="M-4.6 -3 Q-6 0 -3.6 2" fill="none" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
  </g>
);
const EnvelopeG = (c: string) => (
  <g>
    <rect x="-9" y="-6" width="18" height="12" rx="1.4" fill={c} />
    <path d="M-9 -6 L0 1.4 L9 -6" fill="none" stroke="#2a0614" strokeWidth="1" opacity="0.55" />
    <circle cx="0" cy="1.6" r="2.4" fill="#c8102e" />
  </g>
);
const DropG = (c: string) => (
  <g>
    <path d="M0 -9 C4 -3 6.4 0 6.4 3 A6.4 6.4 0 0 1 -6.4 3 C-6.4 0 -4 -3 0 -9 Z" fill={c} />
    <ellipse cx="-2.2" cy="2" rx="1.2" ry="2.2" fill="#fff" opacity="0.6" />
  </g>
);
const UmbrellaG = (c: string) => (
  <g>
    <path d="M-9.5 0 C-9 -9 9 -9 9.5 0 Q7 -2 4.8 0 Q2.4 -2 0 0 Q-2.4 -2 -4.8 0 Q-7 -2 -9.5 0 Z" fill={c} />
    <path d="M0 0 L0 7 Q0 9.4 -2.4 9.4" fill="none" stroke={c} strokeWidth="1.3" strokeLinecap="round" />
  </g>
);
const NovaG = (c: string) => (
  <g>
    <circle r="9" fill="none" stroke={c} strokeWidth="0.8" opacity="0.6" />
    <path d="M0 -9.5 L1.6 -1.6 L9.5 0 L1.6 1.6 L0 9.5 L-1.6 1.6 L-9.5 0 L-1.6 -1.6 Z" fill={c} />
    <circle r="2.2" fill="#fff" />
  </g>
);

const Wreath = (c: string) => (
  <g>
    {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx="0" cy="-6.4" rx="2" ry="3.4" fill={c} transform={`rotate(${i * 40}) rotate(28 0 -6.4)`} />)}
    {[20, 140, 260].map((r) => <g key={r} transform={`rotate(${r})`}><circle cx="0" cy="-6.6" r="1.4" fill="#e8323c" /><circle cx="1.4" cy="-5.6" r="1.1" fill="#e8323c" /></g>)}
    <path d="M-2.6 6.2 L0 4.6 L2.6 6.2 L1.6 9 L0 7.4 L-1.6 9 Z" fill="#e8323c" />
  </g>
);
const Cloud = (c: string) => (
  <g>
    <path d="M-9.5 4 Q-10 -1 -5 -1.4 Q-4.4 -7 1 -6.6 Q6.6 -6.4 6.6 -1.4 Q10 -1.2 9.6 4 Z" fill={c} opacity="0.92" />
    <path d="M-5 2.4 q0 -2.6 2.4 -2.6 q2 0 2 1.8 q0 1.4 -1.4 1.4 q-1 0 -1 -1" fill="none" stroke="#2a0408" strokeWidth="0.9" strokeLinecap="round" />
    <path d="M2 2.4 q0 -2.6 2.4 -2.6 q2 0 2 1.8" fill="none" stroke="#2a0408" strokeWidth="0.9" strokeLinecap="round" />
    <circle cx="0" cy="-8.4" r="1.6" fill="#fff6d0" />
  </g>
);
const CrescentG = (c: string) => (
  <g>
    <circle r="9.6" fill={c} opacity="0.2" />
    <path d="M1 -8.4 A8.6 8.6 0 1 0 1 8.4 A6.6 7.6 0 1 1 1 -8.4 Z" fill={c} transform="rotate(-20)" />
    <path d="M5.4 -3 L6.1 -1.3 L7.9 -1.2 L6.5 -0.1 L7 1.7 L5.4 0.7 L3.8 1.7 L4.3 -0.1 L2.9 -1.2 L4.7 -1.3 Z" fill="#fff6d0" />
  </g>
);
const DomeG = (c: string) => (
  <g>
    <circle cy="-2" r="9.6" fill={c} opacity="0.18" />
    <path d="M-8 7 L-8 2 Q-8 -6 0 -7.4 Q8 -6 8 2 L8 7 Z" fill={c} />
    <rect x="-1.4" y="2" width="2.8" height="5" rx="1.4" fill="#2a1408" opacity="0.6" />
    <path d="M0 -7.4 L0 -10 M-1.4 -10.6 A1.6 1.6 0 1 0 1.2 -9.2 A1.2 1.2 0 1 1 -1.4 -10.6" stroke={c} strokeWidth="0.7" fill={c} />
  </g>
);
const Lantern = (c: string) => (
  <g>
    <circle r="9.4" fill={c} opacity="0.22" />
    <ellipse rx="6" ry="7" fill={c} />
    <path d="M-2 -6.8 Q-3.6 0 -2 6.8 M2 -6.8 Q3.6 0 2 6.8" fill="none" stroke="#7a1a08" strokeWidth="0.7" opacity="0.6" />
    <rect x="-3" y="-8.6" width="6" height="2" rx="0.6" fill="#7a1a08" />
    <rect x="-3" y="6.6" width="6" height="2" rx="0.6" fill="#7a1a08" />
    <ellipse cx="-1.6" cy="-2" rx="1.4" ry="2.6" fill="#fff6d0" opacity="0.55" />
  </g>
);

/* ---------------------------------------------------------------- the big ornaments for C6 */
const AuroraCurtains = (a: string, b: string) => (
  <>
    <div className="pt-drift absolute -left-[10%] top-[4%] h-[42%] w-[120%] rounded-[50%] opacity-50 blur-[40px]" style={{ background: `linear-gradient(100deg, transparent, ${a}aa 30%, ${b}88 60%, transparent)` }} />
    <div className="pt-drift-rev absolute -left-[10%] top-[16%] h-[30%] w-[120%] rounded-[50%] opacity-40 blur-[50px]" style={{ background: `linear-gradient(80deg, transparent, ${b}99 35%, ${a}77 70%, transparent)` }} />
  </>
);
const HeroGlyph = (glyph: (c: string) => ReactNode, size: number, pos: CSSProperties, c: string, cls = 'pt-float-slow') => (
  <svg viewBox="-10 -10 20 20" width={size} height={size} className={`absolute ${cls}`} style={{ ...pos, opacity: 0.18, filter: `drop-shadow(0 0 18px ${c})` }} aria-hidden>{glyph(c)}</svg>
);

/* the Sovereign frames of Moon's Battle Pass I: Moon Heist, the Mafia crew robbing the museum of the Moon's Crown */
const CrownG = (c: string) => (
  <g>
    <path d="M-7.6 -6.4 L-7.6 -9 Q-7.6 -10 0 -10 Q7.6 -10 7.6 -9 L7.6 -6.4" fill="none" stroke={c} strokeWidth="0.7" opacity="0.6" />
    <path d="M-7.6 -6.4 V4 M7.6 -6.4 V4" stroke={c} strokeWidth="0.7" opacity="0.6" />
    <path d="M-5.6 2 L-4.8 -4.2 L-2.2 -1.2 L0 -6 L2.2 -1.2 L4.8 -4.2 L5.6 2 Z" fill={c} />
    <circle cy="-2" r="1.2" fill="#fff" opacity="0.8" />
    <rect x="-9.4" y="4" width="18.8" height="2.4" rx="0.6" fill={c} opacity="0.85" />
    <rect x="-7.4" y="6.4" width="14.8" height="3.2" fill={c} opacity="0.55" />
  </g>
);
const VaultG = (c: string) => (
  <g>
    <circle r="9" fill="none" stroke={c} strokeWidth="1.6" />
    {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 -9 V-6.6" stroke={c} strokeWidth={i % 3 ? 0.6 : 1.2} transform={`rotate(${i * 30})`} />)}
    <circle r="4.4" fill={c} opacity="0.9" />
    <path d="M0 -4.4 V-8" stroke={c} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M1.4 -2.6 A3 3 0 1 0 1.4 2.6 A2.4 2.4 0 1 1 1.4 -2.6 Z" fill="#070c24" />
  </g>
);
/* a big vault dial with the moon's phases round it, turning one way then back, as if someone were cracking it */
const VaultHero = (a: string, b: string) => (
  <>
    <svg viewBox="-100 -100 200 200" className="absolute -right-[120px] -top-[110px] h-[440px] w-[440px]" style={{ opacity: 0.3 }} aria-hidden>
      <circle r="96" fill="none" stroke={a} strokeWidth="9" opacity="0.55" />
      {Array.from({ length: 24 }, (_, i) => <circle key={i} cx="0" cy="-96" r="2.2" fill={b} transform={`rotate(${i * 15})`} />)}
      <g className="pt-spin-slow" style={{ transformOrigin: '0 0' }}>
        {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M0 -84 V${i % 5 ? -79 : -73}`} stroke={a} strokeWidth={i % 5 ? 1 : 2} transform={`rotate(${i * 6})`} />)}
        {Array.from({ length: 8 }, (_, i) => {
          const f = i / 8;
          return (
            <g key={i} transform={`rotate(${i * 45}) translate(0 -60)`}>
              <circle r="9" fill={a} opacity="0.18" />
              <circle r="7" fill="none" stroke={a} strokeWidth="1" />
              <circle cx={Math.cos(f * Math.PI * 2) * 7} r="7" fill={b} opacity="0.7" />
            </g>
          );
        })}
        <circle r="38" fill="none" stroke={a} strokeWidth="2" />
        {[0, 120, 240].map((r) => <rect key={r} x="-3" y="-36" width="6" height="30" rx="3" fill={a} opacity="0.7" transform={`rotate(${r})`} />)}
        <circle r="9" fill={b} opacity="0.8" />
      </g>
      <path d="M0 -82 L-5 -92 H5 Z" fill="#ff2a4a" />
    </svg>
    {/* the bolts of the door, standing out of the edge */}
    <div className="absolute right-[2%] top-[42%] flex flex-col gap-3 opacity-25">
      {[0, 1, 2].map((i) => <div key={i} className="h-3 w-16 rounded-r-full" style={{ background: `linear-gradient(90deg, ${a}, ${b})` }} />)}
    </div>
    {/* gold spilling along the floor */}
    <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[70px] w-full" style={{ opacity: 0.32 }} aria-hidden>
      {Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={10 + i * 18 + (i % 3) * 4} cy={48 - (i % 4) * 5} rx="9" ry="3.4" fill={b} stroke="#8a6420" strokeWidth="1" />)}
      {[40, 150, 260, 350].map((x, i) => <rect key={i} x={x} y={36 - (i % 2) * 6} width="26" height="9" rx="1.5" fill={b} stroke="#8a6420" strokeWidth="1" />)}
    </svg>
  </>
);
/* the museum hall at night: red lasers sweeping, a searchlight, and the crown under its glass */
const HeistHero = (a: string, b: string) => (
  <>
    <div className="pt-pulse absolute -left-[20%] top-0 h-[110%] w-[60%] origin-top-left opacity-25" style={{ background: `linear-gradient(115deg, ${b}66, transparent 70%)`, clipPath: 'polygon(0 0, 18% 0, 100% 100%, 40% 100%)' }} />
    {[18, 38, 58, 78].map((top, i) => (
      <div key={i} className={`absolute -left-[10%] h-[2px] w-[120%] ${i % 2 ? 'pt-drift-rev' : 'pt-drift'}`} style={{ top: `${top}%`, background: 'linear-gradient(90deg, transparent, #ff2a4acc 20%, #ff2a4acc 80%, transparent)', boxShadow: '0 0 8px #ff2a4a', transform: `rotate(${i % 2 ? -8 : 8}deg)`, opacity: 0.45 }} />
    ))}
    <svg viewBox="-10 -10 20 20" className="pt-float-slow absolute bottom-[6%] left-[4%] h-[180px] w-[180px]" style={{ opacity: 0.24 }} aria-hidden>{CrownG(a)}</svg>
    {/* the velvet rope in front of it */}
    <svg viewBox="0 0 200 40" className="absolute bottom-[4%] left-0 h-[46px] w-[260px]" style={{ opacity: 0.3 }} aria-hidden>
      <rect x="8" y="6" width="6" height="34" rx="2" fill={a} />
      <rect x="186" y="6" width="6" height="34" rx="2" fill={a} />
      <circle cx="11" cy="6" r="5" fill={a} /><circle cx="189" cy="6" r="5" fill={a} />
      <path d="M11 10 Q100 46 189 10" fill="none" stroke="#a0142a" strokeWidth="6" strokeLinecap="round" />
    </svg>
    <div className="absolute inset-x-0 bottom-0 h-[26%]" style={{ background: 'linear-gradient(0deg, #ff2a4a14, transparent)' }} />
  </>
);

/* the Sovereign frames of Moon's Battle Pass II: Arcade 1987, a neon game centre after dark */
const JoystickG = (c: string) => (
  <g>
    <path d="M-9 5 L-7 2 H7 L9 5 V8 H-9 Z" fill={c} opacity="0.55" />
    <ellipse cy="2" rx="4" ry="1.4" fill={c} />
    <path d="M0 2 V-5" stroke={c} strokeWidth="1.4" strokeLinecap="round" />
    <circle cy="-6.6" r="2.8" fill={c} />
    <circle cx="-0.9" cy="-7.5" r="0.8" fill="#fff" opacity="0.8" />
    <circle cx="5" cy="3" r="1.2" fill="#fff" opacity="0.8" />
  </g>
);
const ShipG = (c: string) => (
  <g fill={c}>
    {[[0, -9, 2, 4], [-2, -5, 6, 4], [-6, -1, 14, 4], [-8, 3, 4, 4], [6, 3, 4, 4], [-2, 3, 6, 2]].map(([x, y, w, h], k) => <rect key={k} x={x - 1} y={y} width={w} height={h} />)}
    <rect x="-3" y="7" width="2" height="2" opacity="0.6" /><rect x="1" y="7" width="2" height="2" opacity="0.6" />
  </g>
);
/* a striped sunset over a neon grid floor, pixel moths hanging in the sky */
const ArcadeHero = (a: string, b: string) => (
  <>
    <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[60%] w-full" style={{ opacity: 0.3 }} aria-hidden>
      <defs>
        <linearGradient id="pt-arc-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe45e" /><stop offset="0.6" stopColor={a} /><stop offset="1" stopColor="#6a1aff" /></linearGradient>
      </defs>
      <circle cx="200" cy="120" r="80" fill="url(#pt-arc-sun)" />
      {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x="110" y={84 + k * 7} width="180" height={1.6 + k * 0.9} fill="#0a0418" />)}
      <rect x="0" y="120" width="400" height="100" fill="#0a0418" />
      <g stroke={a} strokeWidth="1.2">
        {Array.from({ length: 21 }, (_, k) => <line key={k} x1={200 + (k - 10) * 8} y1="120" x2={200 + (k - 10) * 60} y2="220" />)}
        {[124, 130, 140, 154, 174, 200].map((y) => <line key={y} x1="0" x2="400" y1={y} y2={y} />)}
      </g>
      <line x1="0" x2="400" y1="120" y2="120" stroke={b} strokeWidth="2" />
    </svg>
    <div className="pt-drift absolute left-[8%] top-[10%] flex gap-6 opacity-25">
      {[0, 1, 2, 3].map((k) => (
        <svg key={k} viewBox="0 0 7 6" width="34" height="29" shapeRendering="crispEdges" aria-hidden>
          <path d="M0 0h1v1H0zM6 0h1v1H6zM1 1h1v1H1zM5 1h1v1H5zM0 2h7v2H0zM1 4h1v1H1zM3 4h1v1H3zM5 4h1v1H5zM2 5h1v1H2zM4 5h1v1H4z" fill={k % 2 ? b : a} />
        </svg>
      ))}
    </div>
    <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 1px, transparent 1px 4px)', opacity: 0.5 }} />
  </>
);

export const THEMES: Record<string, Theme> = {
  'bp2-player': {
    id: 'bp2-player', a: '#5ef2ff', b: '#ff3fd0', deep: '#0a0620', glyph: ShipG, fx: 'stars', floor: 6,
    pattern: (a, b) => `radial-gradient(circle, ${a}66 1px, transparent 1.6px) 0 0 / 22px 22px, linear-gradient(90deg, ${b}14 1px, transparent 1px) 0 0 / 44px 100%, radial-gradient(60% 50% at 100% 0%, ${b}26, transparent 70%)`,
    hero: (a, b) => ArcadeHero(b, a)
  },
  'bp2-cab': {
    id: 'bp2-cab', a: '#ff3fd0', b: '#5ef2ff', deep: '#12052a', glyph: JoystickG, fx: 'confetti', floor: 6,
    pattern: (a, b) => `linear-gradient(${a}18 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, ${b}18 1px, transparent 1px) 0 0 / 24px 24px, radial-gradient(70% 50% at 50% 100%, ${a}22, transparent 70%)`,
    hero: (a, b) => ArcadeHero(a, b)
  },
  'bp2-cab2': {
    id: 'bp2-cab2', a: '#ffd84a', b: '#ff4a3a', deep: '#140c04', glyph: JoystickG, fx: 'embers', floor: 6,
    pattern: (a, b) => `linear-gradient(${a}18 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, ${a}14 1px, transparent 1px) 0 0 / 24px 24px, radial-gradient(70% 50% at 50% 100%, ${b}22, transparent 70%)`,
    hero: (a, b) => ArcadeHero(a, b)
  },
  'bp1-crown': {
    id: 'bp1-crown', a: '#f2cf7e', b: '#9fd8ff', deep: '#0b0814', glyph: CrownG, fx: 'embers', floor: 6,
    pattern: (a) => `repeating-linear-gradient(35deg, transparent 0 22px, #ff2a4a1f 22px 23px), repeating-linear-gradient(-35deg, transparent 0 30px, #ff2a4a17 30px 31px), linear-gradient(90deg, ${a}10 1px, transparent 1px) 0 0 / 44px 100%`,
    hero: (a, b) => HeistHero(a, b)
  },
  'bp1-crown2': {
    id: 'bp1-crown2', a: '#dfe8fb', b: '#b06aff', deep: '#07061a', glyph: CrownG, fx: 'stars', floor: 6,
    pattern: (a) => `repeating-linear-gradient(35deg, transparent 0 22px, #b06aff22 22px 23px), repeating-linear-gradient(-35deg, transparent 0 30px, #b06aff18 30px 31px), linear-gradient(90deg, ${a}10 1px, transparent 1px) 0 0 / 44px 100%`,
    hero: (a, b) => HeistHero(a, b)
  },
  'bp1-tide': {
    id: 'bp1-tide', a: '#b8c4d8', b: '#f2cf7e', deep: '#070c24', glyph: VaultG, fx: 'stars', floor: 6,
    pattern: (a, b) => `radial-gradient(circle, ${a}55 1.3px, transparent 1.8px) 0 0 / 26px 26px, repeating-linear-gradient(0deg, ${a}12 0 1px, transparent 1px 26px), radial-gradient(60% 50% at 100% 0%, ${b}22, transparent 70%)`,
    hero: (a, b) => VaultHero(a, b)
  },
  'aurora-veil': {
    id: 'aurora-veil', a: '#7affd4', b: '#b48cff', deep: '#061826', glyph: Snowflake, fx: 'snow',
    pattern: (a, b) => `repeating-linear-gradient(168deg, ${a}26 0 6px, transparent 6px 20px), radial-gradient(80% 40% at 50% 0%, ${b}33, transparent 70%)`,
    hero: (a, b) => AuroraCurtains(a, b)
  },
  'aurora-star': {
    id: 'aurora-star', a: '#bfeaff', b: '#7cc4ff', deep: '#06102a', glyph: Star4, fx: 'stars',
    pattern: (a) => `radial-gradient(circle, ${a}aa 0.8px, transparent 1.4px) 0 0 / 16px 16px, linear-gradient(135deg, transparent 48%, ${a}22 49%, ${a}22 51%, transparent 52%) 0 0 / 60px 60px`,
    hero: (a) => <>{HeroGlyph(Star4, 260, { right: '-40px', top: '-30px' }, a, 'pt-spin-slow')}{HeroGlyph(Star4, 120, { left: '6%', bottom: '10%' }, a, 'pt-twinkle')}</>
  },
  'abyss-jelly': {
    id: 'abyss-jelly', a: '#ff8ae0', b: '#8a7aff', deep: '#0a0624', glyph: Jelly, fx: 'bubbles',
    pattern: (a) => `radial-gradient(circle at 50% 50%, transparent 3px, ${a}55 3.5px, transparent 4.6px) 0 0 / 26px 30px, radial-gradient(circle at 50% 50%, transparent 1.6px, ${a}44 2px, transparent 3px) 13px 15px / 26px 30px`,
    hero: (a, b) => <>{HeroGlyph(Jelly, 220, { right: '-20px', top: '6%' }, a)}{HeroGlyph(Jelly, 140, { left: '4%', bottom: '14%' }, b, 'pt-float')}</>
  },
  'abyss-angler': {
    id: 'abyss-angler', a: '#5affd0', b: '#ffd24a', deep: '#020d12', glyph: Lure, fx: 'plankton',
    pattern: (a, b) => `radial-gradient(circle, ${a}99 1px, transparent 1.8px) 0 0 / 14px 22px, radial-gradient(circle, ${b}66 1px, transparent 1.8px) 7px 11px / 28px 30px`,
    hero: (a, b) => <>
      <div className="pt-pulse absolute right-[8%] top-[10%] h-[180px] w-[180px] rounded-full blur-[30px]" style={{ background: `radial-gradient(circle, ${b}88, transparent 70%)` }} />
      {HeroGlyph(Lure, 240, { right: '2%', top: '4%' }, b)}
      <div className="absolute inset-x-0 bottom-0 h-[40%]" style={{ background: `linear-gradient(0deg, ${a}1a, transparent)` }} />
    </>
  },
  'masq-eclipse': {
    id: 'masq-eclipse', a: '#ff3a4a', b: '#ff9a3a', deep: '#160206', glyph: EclipseDisc, fx: 'embers',
    pattern: (a) => `repeating-conic-gradient(from 0deg at 88% 18%, ${a}26 0 3deg, transparent 3deg 11deg)`,
    hero: (a, b) => <>
      <div className="pt-pulse absolute -right-[60px] -top-[60px] h-[300px] w-[300px] rounded-full" style={{ background: `radial-gradient(circle, transparent 42%, ${a}cc 46%, ${b}55 54%, transparent 70%)`, filter: 'blur(2px)' }} />
      <div className="absolute -right-[20px] -top-[20px] h-[220px] w-[220px] rounded-full" style={{ background: '#0c0104', boxShadow: `0 0 60px ${a}` }} />
    </>
  },
  'masq-mask': {
    id: 'masq-mask', a: '#ffd98a', b: '#b04aff', deep: '#140a1e', glyph: Mask, fx: 'confetti',
    pattern: (a) => `repeating-linear-gradient(45deg, ${a}22 0 1px, transparent 1px 14px), repeating-linear-gradient(-45deg, ${a}22 0 1px, transparent 1px 14px)`,
    hero: (a, b) => <>{HeroGlyph(Mask, 260, { right: '-30px', top: '2%' }, a)}<div className="absolute inset-x-0 top-0 h-[30%]" style={{ background: `linear-gradient(180deg, ${b}33, transparent)` }} /></>
  },
  'xmas-wreath': {
    id: 'xmas-wreath', a: '#8fe8c0', b: '#ffd25a', deep: '#060a24', glyph: Wreath, fx: 'snow',
    pattern: (a, b) => `repeating-linear-gradient(0deg, ${b}1c 0 2px, transparent 2px 22px), repeating-linear-gradient(90deg, #e8323c1c 0 2px, transparent 2px 22px), radial-gradient(circle, ${a}66 0.8px, transparent 1.4px) 0 0 / 11px 11px`,
    hero: (a, b) => <>
      {HeroGlyph(Wreath, 260, { right: '-30px', top: '0%' }, a, 'pt-spin-slow')}
      {HeroGlyph(Star4, 70, { right: '84px', top: '96px' }, b, 'pt-twinkle')}
      <div className="absolute inset-x-0 bottom-0 h-[26%]" style={{ background: `linear-gradient(0deg, #ffffff22, transparent)` }} />
    </>
  },
  'lny-dragon': {
    id: 'lny-dragon', a: '#ffd25a', b: '#ff4a3a', deep: '#2a0408', glyph: Cloud, fx: 'embers',
    pattern: (a) => `radial-gradient(circle at 50% 100%, transparent 5px, ${a}44 5.6px, transparent 7px) 0 0 / 14px 9px, radial-gradient(circle at 50% 100%, transparent 5px, ${a}44 5.6px, transparent 7px) 7px 4.5px / 14px 9px`,
    hero: (a, b) => <>
      <div className="pt-pulse absolute right-[6%] top-[6%] h-[160px] w-[160px] rounded-full blur-[24px]" style={{ background: `radial-gradient(circle, ${a}aa, ${b}55 50%, transparent 72%)` }} />
      {HeroGlyph(Cloud, 280, { right: '-50px', top: '10%' }, a)}
      {HeroGlyph(Cloud, 160, { left: '-20px', bottom: '8%' }, b, 'pt-float')}
    </>
  },
  'lny-sky': {
    id: 'lny-sky', a: '#ffb03a', b: '#ff6a4a', deep: '#14081e', glyph: Lantern, fx: 'lanterns',
    pattern: (a, b) => `radial-gradient(circle, ${a}55 1.2px, transparent 3px) 0 0 / 30px 34px, radial-gradient(circle, ${b}44 1px, transparent 2.6px) 15px 17px / 30px 34px, linear-gradient(0deg, ${a}1a, transparent 60%)`,
    hero: (a, b) => <>
      {HeroGlyph(Lantern, 180, { right: '4%', top: '4%' }, a)}
      {HeroGlyph(Lantern, 110, { left: '10%', top: '22%' }, b, 'pt-float')}
      {HeroGlyph(Lantern, 80, { right: '30%', bottom: '18%' }, a, 'pt-float')}
      <div className="absolute inset-x-0 bottom-0 h-[34%]" style={{ background: `linear-gradient(0deg, ${a}22, transparent)` }} />
    </>
  },
  'rmd-hilal': {
    id: 'rmd-hilal', a: '#ffe29a', b: '#8af0b0', deep: '#06101e', glyph: CrescentG, fx: 'stars',
    pattern: (a, b) => `radial-gradient(circle, ${a}66 0.8px, transparent 1.4px) 0 0 / 18px 18px, conic-gradient(from 45deg at 50% 50%, ${b}14 0 25%, transparent 0 50%, ${b}14 0 75%, transparent 0) 0 0 / 28px 28px`,
    hero: (a, b) => <>
      <div className="pt-pulse absolute right-[4%] top-[4%] h-[180px] w-[180px] rounded-full blur-[26px]" style={{ background: `radial-gradient(circle, ${a}88, ${b}33 50%, transparent 72%)` }} />
      {HeroGlyph(CrescentG, 240, { right: '-20px', top: '2%' }, a, 'pt-float-slow')}
      {HeroGlyph(Star4, 50, { left: '14%', top: '24%' }, b, 'pt-twinkle')}
    </>
  },
  'rmd-maghrib': {
    id: 'rmd-maghrib', a: '#ffb45a', b: '#ff7a5a', deep: '#1a0a22', glyph: DomeG, fx: 'embers',
    pattern: (a, b) => `linear-gradient(0deg, ${a}2a, transparent 55%), radial-gradient(circle at 50% 100%, transparent 6px, ${b}33 6.6px, transparent 8px) 0 0 / 18px 12px`,
    hero: (a, b) => <>
      <div className="absolute inset-x-0 bottom-0 h-[50%]" style={{ background: `linear-gradient(0deg, ${a}44, ${b}22 50%, transparent)` }} />
      {HeroGlyph(DomeG, 220, { right: '-10px', bottom: '-6%' }, '#1a0a22')}
      {HeroGlyph(CrescentG, 70, { right: '40%', top: '10%' }, a, 'pt-float')}
    </>
  },
  'love-cupid': {
    id: 'love-cupid', a: '#ff5a86', b: '#f0c060', deep: '#1e0612', glyph: HeartG, fx: 'petals',
    pattern: (a) => `radial-gradient(circle, ${a}55 1.2px, transparent 2px) 0 0 / 18px 18px, radial-gradient(circle, ${a}33 1px, transparent 1.8px) 9px 9px / 18px 18px`,
    hero: (a, b) => <>
      <div className="pt-pulse absolute right-[4%] top-[6%] h-[200px] w-[200px] rounded-full blur-[30px]" style={{ background: `radial-gradient(circle, ${a}88, transparent 70%)` }} />
      {HeroGlyph(HeartG, 240, { right: '-20px', top: '4%' }, a)}
      {HeroGlyph(Star4, 70, { right: '58%', top: '12%' }, b, 'pt-twinkle')}
    </>
  },
  'love-letter': {
    id: 'love-letter', a: '#ffb3c8', b: '#c8102e', deep: '#1a0810', glyph: EnvelopeG, fx: 'petals',
    pattern: (a) => `repeating-linear-gradient(0deg, ${a}1f 0 1px, transparent 1px 16px), linear-gradient(135deg, transparent 47%, ${a}22 48%, ${a}22 52%, transparent 53%) 0 0 / 80px 80px`,
    hero: (a, b) => <>{HeroGlyph(EnvelopeG, 240, { right: '-30px', top: '6%' }, a)}{HeroGlyph(HeartG, 90, { left: '6%', bottom: '12%' }, b, 'pt-float')}</>
  },
  'rain-glass': {
    id: 'rain-glass', a: '#bfe0ff', b: '#8aa8d8', deep: '#0e1420', glyph: DropG, fx: 'rain',
    pattern: (a) => `linear-gradient(90deg, transparent 49.4%, ${a}22 49.6%, ${a}22 50.4%, transparent 50.6%) 0 0 / 90px 90px, linear-gradient(0deg, transparent 49.4%, ${a}22 49.6%, ${a}22 50.4%, transparent 50.6%) 0 0 / 90px 90px, radial-gradient(ellipse 1.2px 2px, ${a}88, transparent 2px) 0 0 / 22px 26px`,
    hero: (a, b) => <>{HeroGlyph(DropG, 220, { right: '-10px', top: '4%' }, a)}<div className="absolute inset-x-0 bottom-0 h-[34%]" style={{ background: `linear-gradient(0deg, ${b}26, transparent)` }} /></>
  },
  'rain-umbrella': {
    id: 'rain-umbrella', a: '#ff4a4a', b: '#bfe0ff', deep: '#12141e', glyph: UmbrellaG, fx: 'rain',
    pattern: (a, b) => `repeating-linear-gradient(105deg, ${b}1c 0 1px, transparent 1px 12px), radial-gradient(70% 40% at 80% 0%, ${a}22, transparent 70%)`,
    hero: (a, b) => <>{HeroGlyph(UmbrellaG, 260, { right: '-30px', top: '0%' }, a)}<div className="absolute inset-x-0 bottom-0 h-[20%]" style={{ background: `linear-gradient(0deg, ${b}22, transparent)` }} /></>
  },
  'galaxy-nova': {
    id: 'galaxy-nova', a: '#9af4ff', b: '#ff4ad8', deep: '#08061e', glyph: NovaG, fx: 'cosmos',
    pattern: (a, b) => `radial-gradient(circle at 85% 20%, ${a}44, transparent 30%), repeating-radial-gradient(circle at 85% 20%, transparent 0 18px, ${b}22 19px 20px), radial-gradient(circle, #ffffff88 0.7px, transparent 1.3px) 0 0 / 20px 20px`,
    hero: (a, b) => <>
      <div className="pt-pulse absolute -right-[80px] -top-[80px] h-[320px] w-[320px] rounded-full" style={{ background: `radial-gradient(circle, #ffffffcc 6%, ${a}88 18%, ${b}44 40%, transparent 66%)`, filter: 'blur(2px)' }} />
      {HeroGlyph(NovaG, 110, { left: '6%', bottom: '12%' }, a, 'pt-twinkle')}
    </>
  },
  galaxy: {
    id: 'galaxy', a: '#b48cff', b: '#ff8ac8', deep: '#0a0620', glyph: Planet, fx: 'cosmos',
    pattern: (a, b) => `conic-gradient(from 30deg at 82% 28%, ${a}33, ${b}26, transparent 40%, ${a}26 70%, ${a}33), radial-gradient(circle, #ffffff88 0.7px, transparent 1.3px) 0 0 / 20px 20px`,
    hero: (a, b) => <>
      <div className="pt-spin-slow absolute -right-[120px] -top-[120px] h-[420px] w-[420px] rounded-full opacity-50 blur-[6px]" style={{ background: `conic-gradient(from 0deg, ${a}88, transparent 25%, ${b}88 50%, transparent 75%, ${a}88)`, maskImage: 'radial-gradient(circle, black 20%, transparent 68%)', WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 68%)' }} />
      {HeroGlyph(Planet, 120, { left: '6%', bottom: '12%' }, b)}
    </>
  }
};

/** the frame's id and constellation from a worn-frame tag like "galaxy@3#4" */
export function parseFrame(tag?: string): { id: string; cons: number } | null {
  if (!tag) return null;
  const id = tag.split(/[@#~]/)[0];
  const cons = Math.max(0, Math.min(6, Number(tag.match(/#(\d)/)?.[1] ?? 0)));
  return { id, cons };
}
export function themeOf(tag?: string): { theme: Theme; cons: number } | null {
  const p = parseFrame(tag);
  if (!p || !THEMES[p.id]) return null;
  const T = THEMES[p.id];
  return { theme: T, cons: Math.max(p.cons, T.floor ?? 0) };
}

/* ---------------------------------------------------------------- particles */
const SPOTS = Array.from({ length: 22 }, (_, i) => ({ x: (i * 41.3 + 7) % 100, y: (i * 67.1 + 13) % 100, d: 4 + ((i * 7) % 6), dl: -((i * 13) % 9), s: 0.7 + ((i * 3) % 5) / 6 }));
const CONFETTI = ['#ffd98a', '#ff8ac8', '#b48cff', '#7cc4ff', '#fff4d6'];
function Particles({ fx, a, b, n, h, still }: { fx: Fx; a: string; b: string; n: number; h: number; still?: boolean }) {
  const rise = fx === 'bubbles' || fx === 'embers' || fx === 'plankton' || fx === 'lanterns';
  const fall = fx === 'snow' || fx === 'confetti' || fx === 'petals' || fx === 'rain';
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {SPOTS.slice(0, n).map((s, i) => {
        const size = (fx === 'confetti' ? 6 : fx === 'bubbles' ? 7 : fx === 'lanterns' ? 7 : fx === 'petals' ? 6 : fx === 'rain' ? 1.2 : fx === 'snow' ? 4 : 3) * s.s;
        const st: CSSProperties = {
          left: `${s.x}%`, width: size, height: fx === 'confetti' ? size * 0.5 : fx === 'lanterns' ? size * 1.25 : fx === 'rain' ? 12 * s.s : fx === 'petals' ? size * 0.7 : size,
          ['--h' as string]: `${h}px`, animationDuration: `${s.d + (rise || fall ? 3 : 0)}s`, animationDelay: `${s.dl}s`
        };
        if (still) Object.assign(st, { top: `${s.y}%`, opacity: 0.75, animation: 'none' });
        else if (rise) Object.assign(st, { bottom: -10 });
        else if (fall) Object.assign(st, { top: -10 });
        else Object.assign(st, { top: `${s.y}%` });
        if (fx === 'rain' && !still) st.animationDuration = `${1.2 + s.d * 0.12}s`;
        const col = fx === 'confetti' ? CONFETTI[i % 5] : i % 3 ? a : b;
        const look: CSSProperties = fx === 'bubbles'
          ? { border: `1px solid ${col}`, background: `radial-gradient(circle at 30% 30%, #ffffffaa, transparent 45%)`, borderRadius: '50%' }
          : fx === 'confetti' ? { background: col, borderRadius: 1 }
          : fx === 'petals' ? { background: col, borderRadius: '70% 0 70% 0', opacity: 0.85 }
          : fx === 'rain' ? { background: `linear-gradient(180deg, transparent, ${col})`, borderRadius: 1 }
          : fx === 'lanterns' ? { background: `radial-gradient(circle at 50% 40%, #fff3c4, ${col} 55%, #9a2a0a)`, borderRadius: '45%', boxShadow: `0 0 10px ${col}, 0 0 22px ${col}88` }
          : { background: col, borderRadius: '50%', boxShadow: `0 0 ${fx === 'snow' ? 3 : 8}px ${col}` };
        return <span key={i} className={`absolute ${still ? '' : rise ? 'pt-rise' : fall ? (fx === 'confetti' || fx === 'petals' ? 'pt-fall-spin' : 'pt-fall') : 'pt-twinkle'}`} style={{ ...st, ...look }} />;
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- the card */
const ORN = [
  { x: '88%', y: '14%', s: 26, r: 12 }, { x: '6%', y: '82%', s: 20, r: -18 }, { x: '96%', y: '78%', s: 16, r: 24 },
  { x: '50%', y: '6%', s: 12, r: 0 }, { x: '72%', y: '90%', s: 14, r: -8 }, { x: '28%', y: '10%', s: 12, r: 16 }
];

/** A box dressed by the worn frame. With no themed frame it is a plain box with `plain` as its look. */
export function ThemedCard({ frame, className = '', plain, children, data }: { frame?: string; className?: string; plain?: CSSProperties; children: ReactNode; data?: string }) {
  const lv = useSaverLevel();
  const still = lv >= 3; // Balanced: nothing moves, the lights stay
  const bare = lv >= 4; // High and Max: only the ornaments, standing still
  const th = themeOf(frame);
  if (!th) return <div data-themed-card={data} className={`relative overflow-hidden ${className}`} style={plain}>{children}</div>;
  const { theme: T, cons: c } = th;
  const bg = c >= 1
    ? `radial-gradient(70% 140% at 0% 50%, ${T.a}40, transparent 62%), radial-gradient(70% 100% at 100% 100%, ${T.b}38, transparent 70%), linear-gradient(135deg, ${T.deep}, #05040c)`
    : `radial-gradient(70% 140% at 0% 50%, ${T.a}22, transparent 60%), linear-gradient(135deg, rgba(30,24,48,0.94), rgba(10,8,18,0.94))`;
  const orn = ORN.slice(0, c >= 4 ? 6 : 3);
  return (
    <div data-themed-card={data} data-theme={T.id} data-cons={c} data-still={still ? (bare ? 'bare' : 'lit') : undefined} className={`relative isolate overflow-hidden ${className}`}
      style={{ border: c >= 5 && !bare ? 'none' : `1px solid ${T.a}${c >= 3 ? 'cc' : '88'}`, background: bg, boxShadow: c >= 3 && !bare ? `0 0 24px ${T.a}44, inset 0 0 30px ${T.a}1a` : undefined }}>
      {/* C5: a turning edge of light (held still from Balanced, gone from High) */}
      {c >= 5 && !bare && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
          <div className={`${still ? '' : 'pt-spin'} absolute left-1/2 top-1/2 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2`} style={{ background: `conic-gradient(from 0deg, ${T.a}, transparent 20%, ${T.b} 50%, transparent 70%, ${T.a})` }} />
          <div className="absolute inset-[1.5px] rounded-[inherit]" style={{ background: bg }} />
        </div>
      )}
      {/* C4: the frame's own pattern */}
      {c >= 4 && <div aria-hidden className="pointer-events-none absolute inset-0 -z-[5] opacity-60" style={{ background: T.pattern(T.a, T.b) }} />}
      {/* the ornaments; from C2 they move */}
      {orn.map((o, i) => (
        <svg key={i} aria-hidden viewBox="-10 -10 20 20" width={o.s} height={o.s} className={`pointer-events-none absolute -z-[1] ${c >= 2 && !still ? (i % 2 ? 'pt-float' : 'pt-twinkle') : ''}`}
          style={{ left: o.x, top: o.y, transform: `translate(-50%,-50%) rotate(${o.r}deg)`, opacity: c >= 1 ? 0.9 : 0.6, filter: c >= 3 && !bare ? `drop-shadow(0 0 4px ${T.a})` : undefined, animationDelay: `${-i * 0.7}s` }}>
          {T.glyph(i % 3 === 2 ? T.b : T.a)}
        </svg>
      ))}
      {/* C5: particles in the card */}
      {c >= 5 && !bare && <div className="-z-[1]"><Particles fx={T.fx} a={T.a} b={T.b} n={12} h={220} still={still} /></div>}
      {/* C3: a shine sweeps across; from Balanced it rests in place */}
      {c >= 3 && !bare && (still
        ? <div aria-hidden className="pointer-events-none absolute inset-0 z-[1]" style={{ background: 'linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.1) 46%, transparent 62%)', mixBlendMode: 'screen' }} />
        : <div aria-hidden className="pt-sheen pointer-events-none absolute inset-0 z-[1]" />)}
      {children}
    </div>
  );
}

/** At C6 the theme spills over the whole profile. Put it behind the profile's content. */
export function ThemeAura({ frame, fixed }: { frame?: string; fixed?: boolean }) {
  const lv = useSaverLevel();
  const th = themeOf(frame);
  if (!th || th.cons < 6) return null;
  const T = th.theme;
  return (
    <div aria-hidden data-theme-aura={T.id} className={`pointer-events-none ${fixed ? 'fixed' : 'absolute'} inset-0 z-0 overflow-hidden ${lv >= 4 ? 'pt-still pt-bare' : lv >= 3 ? 'pt-still' : ''}`}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(60% 50% at 80% 10%, ${T.a}30, transparent 70%), radial-gradient(60% 50% at 10% 90%, ${T.b}2a, transparent 70%)` }} />
      {T.hero(T.a, T.b)}
      {lv < 4 && <Particles fx={T.fx} a={T.a} b={T.b} n={22} h={typeof window !== 'undefined' ? window.innerHeight + 40 : 900} still={lv >= 3} />}
    </div>
  );
}

/** a short line for a themed frame's card effect, for the Closet and the wish result */
export const hasProfileTheme = (id?: string) => !!id && !!THEMES[id];
