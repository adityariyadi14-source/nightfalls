import { useMemo } from 'react';

/*
 * Ramadan Nights (8 February – 17 March 2027).
 * WISH banner Mythicals: Hilal, Golden Maghrib.
 * Event shop (event tiers, never in a WISH): Date Palm, Bedug, Ketupat (Special); Pelita, Lampu Colok,
 * Mudik Night (Eternal). The thirtieth lamp of the calendar, on Lebaran: Hari Raya (Celestial).
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box: nothing is drawn
 * over it, and big soft shapes go through a mask with a hole the size of the photo.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

const GOLD = '#ffd98a', DEEPGOLD = '#c8902a', PALE = '#fff4dc', NIGHT = '#0c1838', GREEN = '#2a8a6a', DEEPGREEN = '#0f3d30';

/** the mask that keeps big shapes off the photo */
function Hole({ id, r = 51 }: { id: string; r?: number }) {
  return (
    <mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="-45" y="-45" width="190" height="190">
      <rect x="-45" y="-45" width="190" height="190" fill="#fff" />
      <circle cx="50" cy="50" r={r} fill="#000" />
    </mask>
  );
}

/** a crescent moon centred on 0,0, its hollow to the right */
export function Crescent({ r = 10, fill = GOLD, stroke }: { r?: number; fill?: string; stroke?: string }) {
  return <path d={`M0 ${-r} A ${r} ${r} 0 1 0 0 ${r} A ${r * 0.74} ${r * 0.92} 0 1 1 0 ${-r} Z`} fill={fill} stroke={stroke} strokeWidth={stroke ? 0.5 : 0} transform={`rotate(-20)`} />;
}

/** a small five-pointed star centred on 0,0 */
export function Star5({ r = 3, fill = GOLD }: { r?: number; fill?: string }) {
  const d = Array.from({ length: 10 }, (_, k) => { const a = (-90 + k * 36) * (Math.PI / 180); const rr = k % 2 ? r * 0.45 : r; return `${k ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`; }).join(' ');
  return <path d={`${d} Z`} fill={fill} />;
}

/** an eight-pointed star (two squares), the shape of Islamic geometric tiles */
function Star8({ r = 4, fill = GOLD, stroke }: { r?: number; fill?: string; stroke?: string }) {
  const s = r * 0.72;
  return (
    <g>
      <rect x={-s} y={-s} width={s * 2} height={s * 2} fill={fill} stroke={stroke} strokeWidth="0.4" />
      <rect x={-s} y={-s} width={s * 2} height={s * 2} fill={fill} stroke={stroke} strokeWidth="0.4" transform="rotate(45)" />
    </g>
  );
}

/** a ketupat hanging from 0,0: a woven diamond of young coconut leaf with two tails */
export function Ketupat({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      <line x1="0" y1="0" x2="0" y2="3" stroke="#6a8a2a" strokeWidth="0.7" />
      <path d="M0 3 L8 11 L0 19 L-8 11 Z" fill="#8ac84a" stroke="#3a6a1a" strokeWidth="0.6" />
      {/* the weave */}
      <path d="M-4 7 L4 15 M0 3 L8 11 M-8 11 L0 19 M4 7 L-4 15 M0 3 L-8 11 M8 11 L0 19" stroke="#c8e87a" strokeWidth="1.3" opacity="0.75" />
      <path d="M-4 7 L4 15 M4 7 L-4 15" stroke="#3a6a1a" strokeWidth="0.35" />
      <path d="M-1 18 C-3 22 -2 26 -4 30 M1 18 C3 22 2 26 4 29" fill="none" stroke="#8ac84a" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  );
}

/** a brass oil lamp (pelita) sitting on 0,0, its flame flickering */
export function Pelita({ s = 1, d = 0 }: { s?: number; d?: number }) {
  return (
    <g transform={`scale(${s})`}>
      <ellipse cx="0" cy="-9" rx="7" ry="9" fill="#ffb03a" opacity="0.25"><animate attributeName="opacity" values="0.15;0.4;0.2;0.35;0.15" dur="1.6s" begin={`${-d}s`} repeatCount="indefinite" /></ellipse>
      <path d="M-6 -2 C-6 -5 6 -5 6 -2 L4 1 L-4 1 Z" fill="#d8a040" stroke="#7a5010" strokeWidth="0.5" />
      <path d="M5 -3 L9 -5 L9 -4 L5.4 -1.6 Z" fill="#d8a040" stroke="#7a5010" strokeWidth="0.4" />
      <path d="M-3 1 L3 1 L4 3 L-4 3 Z" fill="#a8701a" />
      <path d="M-3 -3.6 C-2 -4.6 2 -4.6 3 -3.6" fill="none" stroke="#fff0b0" strokeWidth="0.5" opacity="0.7" />
      <path d="M9 -5 C7 -8 8 -11 9.4 -13 C11 -11 11.6 -8 9 -5 Z" fill="#ffcf4a">
        <animate attributeName="d" values="M9 -5 C7 -8 8 -11 9.4 -13 C11 -11 11.6 -8 9 -5 Z;M9 -5 C7.4 -8 7 -12 9 -14.4 C11.4 -12 11 -8 9 -5 Z;M9 -5 C7 -8 8.4 -10 9.8 -12 C11 -10 11.4 -8 9 -5 Z;M9 -5 C7 -8 8 -11 9.4 -13 C11 -11 11.6 -8 9 -5 Z" dur="0.9s" begin={`${-d}s`} repeatCount="indefinite" />
      </path>
      <path d="M9 -5.4 C8.2 -7 8.6 -8.6 9.3 -9.6 C10 -8.6 10.2 -7 9 -5.4 Z" fill="#fff6d0" />
    </g>
  );
}

/** a bedug, the big mosque drum, lying on its side and centred on 0,0 */
function Bedug({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      <rect x="-12" y="-7" width="24" height="14" rx="3" fill="#8a4a1a" stroke="#3a1a08" strokeWidth="0.7" />
      <path d="M-12 -3 H12 M-12 3 H12" stroke="#5a2a0a" strokeWidth="0.5" opacity="0.7" />
      <ellipse cx="-12" cy="0" rx="3.4" ry="7.4" fill="#e8d0a0" stroke="#3a1a08" strokeWidth="0.7" />
      <ellipse cx="12" cy="0" rx="3.4" ry="7.4" fill="#d8b880" stroke="#3a1a08" strokeWidth="0.7" />
      {[-8, -4, 0, 4, 8].map((x) => <circle key={x} cx={x} cy="-6.4" r="0.7" fill={GOLD} />)}
      {[-8, -4, 0, 4, 8].map((x) => <circle key={`b${x}`} cx={x} cy="6.4" r="0.7" fill={GOLD} />)}
    </g>
  );
}

/** a single date (kurma) */
function Date1({ r = 1, rot = 0 }: { r?: number; rot?: number }) {
  return (
    <g transform={`rotate(${rot}) scale(${r})`}>
      <ellipse rx="2.2" ry="3.4" fill="#7a3a12" stroke="#3a1808" strokeWidth="0.35" />
      <ellipse cx="-0.7" cy="-1.2" rx="0.6" ry="1.4" fill="#c8823a" opacity="0.7" />
    </g>
  );
}

/** a mosque skyline along a baseline at y=0, from x=0 to x=w */
function Skyline({ w = 120, fill = '#120a22' }: { w?: number; fill?: string }) {
  const k = w / 120;
  return (
    <g transform={`scale(${k} 1)`}>
      <path fill={fill} d="M0 0 L0 -8 L10 -8 L10 -14 L14 -14 L14 -8 L22 -8 Q24 -20 34 -22 Q44 -20 46 -8 L52 -8 L52 -30 L53 -34 L54 -38 L55 -34 L56 -30 L56 -8 L62 -8 Q64 -28 78 -31 Q92 -28 94 -8 L100 -8 L100 -30 L101 -34 L102 -38 L103 -34 L104 -30 L104 -8 L110 -8 L110 -12 L120 -12 L120 0 Z" />
      {/* finials: a small crescent atop each dome */}
      <path d="M34 -22 L34 -25 M78 -31 L78 -35" stroke={fill} strokeWidth="0.8" />
      <circle cx="34" cy="-26" r="1.2" fill={fill} /><circle cx="78" cy="-36" r="1.5" fill={fill} />
    </g>
  );
}

/* ---------------------------------------------------------------- Mythical: Hilal */
/** The new crescent hangs at the top of the photo, swaying gently, three stars dangling from it on gold
 *  threads; an arabesque ring of eight-pointed stars turns slowly behind, the night sky twinkles, a shooting
 *  star crosses now and then and a light runs round the gold rim. */
export function Hilal({ id, small }: { id: string; small: boolean }) {
  const stars = useMemo(() => { const r = seeded(1448); return Array.from({ length: small ? 8 : 26 }, () => { const [x, y] = P(r() * 360, 58 + r() * 34); return { x, y, s: 0.4 + r() * 0.9, d: 1.6 + r() * 2.4, b: r() * 3 }; }); }, [small]);
  return (
    <>
      <defs>
        <Hole id={id} />
        <radialGradient id={`${id}-sky`} cx="50%" cy="50%" r="50%"><stop offset="52%" stopColor={NIGHT} stopOpacity="0" /><stop offset="62%" stopColor="#1a2a5a" stopOpacity="0.85" /><stop offset="86%" stopColor="#0a1430" stopOpacity="0.5" /><stop offset="100%" stopColor="#050a1a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-moon`} cx="35%" cy="40%" r="70%"><stop offset="0" stopColor="#fffbe8" /><stop offset="0.55" stopColor="#ffe9a8" /><stop offset="1" stopColor="#e0a840" /></radialGradient>
        <radialGradient id={`${id}-glow`}><stop offset="0" stopColor="#ffe9a8" stopOpacity="0.7" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6d0" /><stop offset="0.5" stopColor="#e8b04a" /><stop offset="1" stopColor="#8a5a10" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-sky)`} />
      {/* twinkling stars */}
      {stars.map((s, k) => (
        <g key={k} transform={`translate(${s.x} ${s.y}) scale(${s.s})`}>
          <path d="M0 -2.4 L0.6 -0.6 L2.4 0 L0.6 0.6 L0 2.4 L-0.6 0.6 L-2.4 0 L-0.6 -0.6 Z" fill="#fff">
            <animate attributeName="opacity" values="0.15;1;0.15" dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
      {/* the arabesque ring, turning slowly */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="80s" repeatCount="indefinite" />
        <circle cx="50" cy="50" r="62" fill="none" stroke={GOLD} strokeWidth="0.5" strokeDasharray="1 2.4" opacity="0.6" />
        {around(small ? 8 : 16, 62).map(([x, y], k) => (
          <g key={k} transform={`translate(${x} ${y}) rotate(${k * 22.5})`} opacity={k % 2 ? 0.55 : 0.9}>
            <Star8 r={k % 2 ? 2.2 : 3.2} fill="none" stroke={GOLD} />
          </g>
        ))}
      </g>
      {/* a shooting star now and then */}
      {!small && (
        <g mask={`url(#${id}-hole)`}>
          <line x1="0" y1="0" x2="-18" y2="-8" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" opacity="0">
            <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.8;0.84;0.9;1" dur="7s" repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="translate" values="130 -20;130 -20;70 6;60 10;60 10" keyTimes="0;0.8;0.88;0.9;1" dur="7s" repeatCount="indefinite" />
          </line>
        </g>
      )}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#050a1a" strokeWidth="4" />
      <circle cx="50" cy="50" r="53.5" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1.8" />
      <circle cx="50" cy="50" r="53.5" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="5 331" opacity="0.85">
        <animate attributeName="stroke-dashoffset" values="0;-336" dur="4.2s" repeatCount="indefinite" />
      </circle>
      {/* the crescent at the top right, swaying, with three stars dangling from it */}
      <g transform="translate(88 -6)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="5s" repeatCount="indefinite" />
          <circle r="22" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="3.4s" repeatCount="indefinite" /></circle>
          <Crescent r={15} fill={`url(#${id}-moon)`} stroke="#c8902a" />
          {!small && ([[-4, 14, 12], [4, 13, 20], [11, 8, 9]] as const).map(([x, y, len], k) => (
            <g key={k} transform={`translate(${x} ${y})`}>
              <g>
                <animateTransform attributeName="transform" type="rotate" values="-12;12;-12" dur={`${2 + k * 0.5}s`} repeatCount="indefinite" />
                <line x1="0" y1="0" x2="0" y2={len} stroke={GOLD} strokeWidth="0.4" />
                <g transform={`translate(0 ${len + 2.6})`}>
                  <Star5 r={2.8} fill={GOLD} />
                  <circle r="4" fill="#ffe9a8" opacity="0"><animate attributeName="opacity" values="0;0.5;0" dur="2.2s" begin={`${k * 0.7}s`} repeatCount="indefinite" /></circle>
                </g>
              </g>
            </g>
          ))}
        </g>
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Golden Maghrib */
/** Maghrib over the town: the sun sinks behind a skyline of domes and minarets below the photo, the sky
 *  glows from gold to rose to violet round it, birds fly home across it, the minaret windows light up one by
 *  one and the first stars come out above. */
export function GoldenMaghrib({ id, small }: { id: string; small: boolean }) {
  const birds = useMemo(() => { const r = seeded(77); return Array.from({ length: small ? 2 : 5 }, () => ({ y: -10 + r() * 30, d: 10 + r() * 8, b: r() * 18, s: 0.7 + r() * 0.5 })); }, [small]);
  return (
    <>
      <defs>
        <Hole id={id} />
        <radialGradient id={`${id}-sky`} cx="50%" cy="78%" r="72%"><stop offset="0" stopColor="#ffd46a" stopOpacity="0.95" /><stop offset="0.35" stopColor="#ff8a4a" stopOpacity="0.8" /><stop offset="0.62" stopColor="#b8406a" stopOpacity="0.55" /><stop offset="0.9" stopColor="#3a1a5a" stopOpacity="0.35" /><stop offset="1" stopColor="#120a2a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-sun`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fff6d0" /><stop offset="0.6" stopColor="#ffc44a" /><stop offset="1" stopColor="#ff7a2a" /></radialGradient>
        <radialGradient id={`${id}-sunglow`}><stop offset="0" stopColor="#ffc44a" stopOpacity="0.8" /><stop offset="1" stopColor="#ff7a2a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd98a" /><stop offset="0.6" stopColor="#ff9a5a" /><stop offset="1" stopColor="#c8507a" /></linearGradient>
      </defs>
      {/* the glowing sky, breathing a little */}
      <g mask={`url(#${id}-hole)`}>
        <circle cx="50" cy="50" r="95" fill={`url(#${id}-sky)`}><animate attributeName="opacity" values="0.85;1;0.85" dur="6s" repeatCount="indefinite" /></circle>
        {/* the sun sinking behind the skyline and rising again, slowly */}
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 -4;0 6;0 -4" dur="16s" repeatCount="indefinite" />
          <circle cx="50" cy="118" r="30" fill={`url(#${id}-sunglow)`} />
          <circle cx="50" cy="118" r="15" fill={`url(#${id}-sun)`} />
        </g>
        {/* the skyline below the photo */}
        <g transform="translate(-10 140)"><Skyline w={120} fill="#1a0a24" /></g>
        <rect x="-45" y="139.6" width="190" height="10" fill="#1a0a24" />
        {/* the minaret windows lighting up */}
        {!small && ([[44, 120], [92, 120], [24, 132], [76, 130]] as const).map(([x, y], k) => (
          <rect key={k} x={x - 0.8} y={y} width="1.6" height="2.4" fill="#ffd46a">
            <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.2;0.3;0.9;1" dur="8s" begin={`${k * 1.4}s`} repeatCount="indefinite" />
          </rect>
        ))}
      </g>
      {/* the first stars and a thin crescent high above */}
      {!small && [[2, 4], [16, -18], [-24, 34], [116, 18], [126, 44], [84, -22]].map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r="0.8" fill="#fff"><animate attributeName="opacity" values="0;1;0.3;1;0" dur={`${3 + (k % 3)}s`} begin={`${k * 0.6}s`} repeatCount="indefinite" /></circle>
      ))}
      <g transform="translate(14 -14)"><Crescent r={6} fill="#fff4dc" /></g>
      {/* birds flying home */}
      {birds.map((b, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`150 ${b.y};-50 ${b.y + 14}`} dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
          <path d={`M${-3 * b.s} 0 Q${-1.5 * b.s} ${-2 * b.s} 0 0 Q${1.5 * b.s} ${-2 * b.s} ${3 * b.s} 0`} fill="none" stroke="#2a0a2a" strokeWidth="0.7">
            <animate attributeName="d" values={`M${-3 * b.s} 0 Q${-1.5 * b.s} ${-2 * b.s} 0 0 Q${1.5 * b.s} ${-2 * b.s} ${3 * b.s} 0;M${-3 * b.s} -1 Q${-1.5 * b.s} ${1 * b.s} 0 0 Q${1.5 * b.s} ${1 * b.s} ${3 * b.s} -1;M${-3 * b.s} 0 Q${-1.5 * b.s} ${-2 * b.s} 0 0 Q${1.5 * b.s} ${-2 * b.s} ${3 * b.s} 0`} dur="0.6s" repeatCount="indefinite" />
          </path>
        </g>
      ))}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#1a0a24" strokeWidth="4" />
      <circle cx="50" cy="50" r="53.5" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="2" />
      <circle cx="50" cy="50" r="53.5" fill="none" stroke="#fff6d0" strokeWidth="1.1" strokeLinecap="round" strokeDasharray="4 332" opacity="0.8">
        <animate attributeName="stroke-dashoffset" values="0;336" dur="5s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff4dc" strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Celestial: Hari Raya (the 30th lamp) */
/** Lebaran: the photo stands in a mosque gateway. A pointed arch of green and gold mosaic rises over it to the
 *  Syawal crescent at its peak, two minarets stand either side with their windows lighting one by one, ketupat
 *  swing from the arch, takbiran fireworks burst in the sky behind and the celestial rim glitters with stars. */
const ARCH_R = 80, ARCH_C = 72, ARCH_Y = 40, ARCH_FOOT = 116;
const archY = (x: number) => ARCH_Y - Math.sqrt(ARCH_R * ARCH_R - (x < 50 ? x - ARCH_C : x - (100 - ARCH_C)) ** 2);
const ARCH = `M-8 ${ARCH_FOOT} L-8 ${ARCH_Y} A${ARCH_R} ${ARCH_R} 0 0 1 50 ${archY(50).toFixed(1)} A${ARCH_R} ${ARCH_R} 0 0 1 108 ${ARCH_Y} L108 ${ARCH_FOOT}`;
function Minaret({ x, d }: { x: number; d: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M-5 120 L-5 22 L5 22 L5 120 Z" fill="#14324a" stroke={DEEPGOLD} strokeWidth="0.6" />
      {[34, 58, 82].map((y) => <rect key={y} x="-7" y={y} width="14" height="2.4" rx="0.6" fill={DEEPGOLD} />)}
      <path d="M-6 22 L6 22 L4 14 L-4 14 Z" fill="#14324a" stroke={DEEPGOLD} strokeWidth="0.5" />
      <path d="M-4.6 14 C-6 8 -2 4 0 0 C2 4 6 8 4.6 14 Z" fill={GREEN} stroke={GOLD} strokeWidth="0.5" />
      <line x1="0" y1="0" x2="0" y2="-4" stroke={GOLD} strokeWidth="0.6" />
      <g transform="translate(0 -6.5)"><Crescent r={2.4} /></g>
      {[44, 68, 92, 108].map((y, k) => (
        <path key={y} d={`M-1.6 ${y + 4} L-1.6 ${y + 1} A1.6 1.6 0 0 1 1.6 ${y + 1} L1.6 ${y + 4} Z`} fill="#ffcf6a">
          <animate attributeName="opacity" values="0.25;1;1;0.25" keyTimes="0;0.15;0.6;1" dur="4s" begin={`${-(d + k * 0.7)}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  );
}
export function HariRaya({ id, small }: { id: string; small: boolean }) {
  const bursts = useMemo(() => { const r = seeded(310); return Array.from({ length: small ? 3 : 6 }, (_, k) => ({ x: [-30, 130, -20, 120, 6, 94][k], y: [-28, -24, 6, 10, -40, -38][k], c: k % 2 ? '#8af0b0' : GOLD, d: 2.6 + r() * 1.4, b: r() * 3 })); }, [small]);
  const tiles = useMemo(() => { const out: [number, number][] = []; for (let x = -8; x <= 108.01; x += 116 / 14) out.push([x, archY(x)]); return [...[96, 80, 64].map((y) => [-8, y] as [number, number]), ...out, ...[64, 80, 96].map((y) => [108, y] as [number, number])]; }, []);
  return (
    <>
      <defs>
        <Hole id={id} />
        <radialGradient id={`${id}-sky`} cx="50%" cy="40%" r="60%"><stop offset="50%" stopColor="#0a2a3a" stopOpacity="0" /><stop offset="78%" stopColor="#123a4a" stopOpacity="0.55" /><stop offset="100%" stopColor="#040a18" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-moon`} cx="35%" cy="40%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#e8f4ff" /><stop offset="1" stopColor="#a8c8ff" /></radialGradient>
        <radialGradient id={`${id}-glow`}><stop offset="0" stopColor="#e8f4ff" stopOpacity="0.8" /><stop offset="1" stopColor="#a8c8ff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-cel`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor="#9fd8ff" /><stop offset="0.62" stopColor="#c6a8ff" /><stop offset="1" stopColor="#ffd1f0" /></linearGradient>
      </defs>
      <path d={`${ARCH} Z`} fill={`url(#${id}-sky)`} mask={`url(#${id}-hole)`} />
      {/* takbiran fireworks in the sky behind the gateway */}
      <g mask={`url(#${id}-hole)`}>
        {bursts.map((b, k) => (
          <g key={k} transform={`translate(${b.x} ${b.y})`}>
            {Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return (
              <circle key={j} r="0.9" fill={j % 3 ? b.c : '#fff'}>
                <animate attributeName="cx" values={`0;${(Math.cos(a) * 11).toFixed(1)}`} dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
                <animate attributeName="cy" values={`0;${(Math.sin(a) * 11 + 3).toFixed(1)}`} dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2;1" dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
              </circle>
            ); })}
          </g>
        ))}
      </g>
      {/* the minarets */}
      {!small && <><Minaret x={-28} d={0} /><Minaret x={128} d={2} /></>}
      {/* the mosaic arch */}
      <path d={ARCH} fill="none" stroke="#0a1a24" strokeWidth="9" strokeLinejoin="round" />
      <path d={ARCH} fill="none" stroke={DEEPGREEN} strokeWidth="7" strokeLinejoin="round" />
      <path d={ARCH} fill="none" stroke={GOLD} strokeWidth="0.7" opacity="0.9" />
      {tiles.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${k * 11})`}>
          <Star8 r={2.6} fill={k % 2 ? GREEN : GOLD} stroke={DEEPGOLD} />
          <circle r="0.7" fill={k % 2 ? GOLD : '#fff'}><animate attributeName="opacity" values="0.4;1;0.4" dur="3s" begin={`${-k * 0.2}s`} repeatCount="indefinite" /></circle>
        </g>
      ))}
      {/* ketupat swinging from the arch */}
      {[16, 84].map((x, k) => (
        <g key={x} transform={`translate(${x} ${archY(x) + 3})`}>
          <g><animateTransform attributeName="transform" type="rotate" values="-10;10;-10" dur={`${2.4 + k * 0.5}s`} repeatCount="indefinite" /><Ketupat s={0.58} /></g>
        </g>
      ))}
      {/* the celestial rim, glittering with stars */}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#040a18" strokeWidth="5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-cel)`} strokeWidth="2.4" />
      {around(small ? 6 : 12, 54).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <path d="M0 -2.6 L0.6 -0.6 L2.6 0 L0.6 0.6 L0 2.6 L-0.6 0.6 L-2.6 0 L-0.6 -0.6 Z" fill="#fff">
            <animate attributeName="opacity" values="0;1;0" dur="2.6s" begin={`${-(k * 2.6) / (small ? 6 : 12)}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
      {/* the Syawal crescent in its medallion at the peak */}
      <g transform={`translate(50 ${(archY(50) + 5).toFixed(1)})`}>
        <circle r="17" fill={`url(#${id}-glow)`}><animate attributeName="r" values="15;19;15" dur="4s" repeatCount="indefinite" /></circle>
        <circle r="10.5" fill={NIGHT} stroke={GOLD} strokeWidth="1.1" />
        <circle r="8.6" fill="none" stroke={DEEPGOLD} strokeWidth="0.5" strokeDasharray="1 1.4" />
        <g transform="translate(-1 0)"><Crescent r={6.4} fill={`url(#${id}-moon)`} stroke="#9fc8ff" /></g>
        <g transform="translate(3.6 -2.4)"><Star5 r={2.2} fill="#fff" /></g>
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Special: Date Palm */
/** Palm fronds arch over the photo from both sides, swaying, with clusters of dates hanging under them. */
export function DatePalm({ id, small }: { id: string; small: boolean }) {
  const frond = (len: number) => {
    const leaves = Array.from({ length: 9 }, (_, k) => { const t = (k + 1) / 10; const x = t * len; const y = -Math.sin(t * Math.PI) * len * 0.22; return { x, y, l: 7 - t * 4 }; });
    return (
      <g>
        <path d={`M0 0 Q${len / 2} ${-len * 0.34} ${len} ${-len * 0.05}`} fill="none" stroke="#3a6a1a" strokeWidth="1.3" strokeLinecap="round" />
        {leaves.map((f, k) => (
          <g key={k} transform={`translate(${f.x} ${f.y})`}>
            <path d={`M0 0 L${f.l * 0.4} ${-f.l} M0 0 L${f.l * 0.4} ${f.l * 0.9}`} stroke="#5aa83a" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        ))}
      </g>
    );
  };
  return (
    <>
      <defs><linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0c878" /><stop offset="1" stopColor="#8a5a1a" /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#3a2008" strokeWidth="3.4" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1.6" />
      {/* fronds from the top left and top right */}
      {([[6, 2, -30, 1], [94, 2, 210, -1]] as const).map(([x, y, rot, flip], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g>
            <animateTransform attributeName="transform" type="rotate" values={`${rot - 4};${rot + 4};${rot - 4}`} dur={`${4 + k}s`} repeatCount="indefinite" />
            <g transform={`scale(1 ${flip})`}>{frond(small ? 30 : 40)}</g>
          </g>
        </g>
      ))}
      {/* clusters of dates */}
      {([[0, 16], [100, 16], ...(small ? [] : [[-4, 84], [104, 84]])] as const).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur={`${2.6 + (k % 2) * 0.5}s`} repeatCount="indefinite" />
            <path d="M0 -8 L0 0" stroke="#c8902a" strokeWidth="0.7" />
            {[[-2.6, 1, -14], [2.4, 1.6, 12], [0, 4.6, 0], [-3, 6, -10], [3, 6.8, 16]].map(([dx, dy, r], j) => <g key={j} transform={`translate(${dx} ${dy})`}><Date1 r={0.9} rot={r} /></g>)}
          </g>
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.8" />
    </>
  );
}

/* ---------------------------------------------------------------- Special: Bedug */
/** A carved wooden rim, a bedug hung under the photo; the stick strikes it and rings of sound pulse out. */
export function BedugFrame({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <Hole id={id} />
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c8823a" /><stop offset="0.5" stopColor="#8a4a1a" /><stop offset="1" stopColor="#4a2008" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="55" fill="none" stroke={`url(#${id}-wood)`} strokeWidth="5" />
      <circle cx="50" cy="50" r="55" fill="none" stroke="#3a1a08" strokeWidth="0.5" strokeDasharray="1 3" />
      <circle cx="50" cy="50" r="57.6" fill="none" stroke={GOLD} strokeWidth="0.5" opacity="0.7" />
      {/* the sound rings, after each strike */}
      <g mask={`url(#${id}-hole)`}>
        {[0, 1, 2].map((k) => (
          <circle key={k} cx="50" cy="114" r="10" fill="none" stroke={GOLD} strokeWidth="1">
            <animate attributeName="r" values="10;40" dur="2.4s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0" dur="2.4s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
      {/* the stand and the drum */}
      <path d="M30 104 L34 126 M70 104 L66 126 M28 104 L72 104" stroke="#4a2008" strokeWidth="2" strokeLinecap="round" />
      <g transform="translate(50 114)">
        <g><animateTransform attributeName="transform" type="scale" values="1;1.06;1;1;1" keyTimes="0;0.08;0.2;0.5;1" dur="0.8s" repeatCount="indefinite" /><Bedug s={1.1} /></g>
      </g>
      {/* the stick */}
      {!small && (
        <g transform="translate(74 98)">
          <g><animateTransform attributeName="transform" type="rotate" values="-30;6;-30" keyTimes="0;0.12;1" dur="0.8s" repeatCount="indefinite" />
            <line x1="0" y1="0" x2="-6" y2="14" stroke="#e8c890" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="-6.4" cy="15" r="2" fill="#c8302a" />
          </g>
        </g>
      )}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.8" />
    </>
  );
}

/* ---------------------------------------------------------------- Special: Ketupat */
/** A rim woven in green and gold like a ketupat, three ketupat hanging along the top and swaying. */
export function KetupatFrame({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#3a6a1a" strokeWidth="4.6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#8ac84a" strokeWidth="3.4" strokeDasharray="4 4" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#e8e07a" strokeWidth="3.4" strokeDasharray="4 4" strokeDashoffset="4" opacity="0.8" />
      <circle cx="50" cy="50" r="56.6" fill="none" stroke={DEEPGOLD} strokeWidth="0.6" />
      <circle cx="50" cy="50" r="51.4" fill="none" stroke={DEEPGOLD} strokeWidth="0.6" />
      {([[18, 4, 1], [50, -8, 1.2], [82, 4, 1], ...(small ? [] : [[50, 106, 0.8]])] as const).map(([x, y, s], k) => (
        <g key={`${id}-${k}`} transform={`translate(${x} ${y - 6})`}>
          <g><animateTransform attributeName="transform" type="rotate" values="-8;8;-8" dur={`${2.4 + k * 0.4}s`} repeatCount="indefinite" /><Ketupat s={s} /></g>
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.7" />
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Pelita */
/** Eight brass oil lamps round the photo, their flames flickering in turn, a warm glow breathing behind
 *  them and a brass rim. */
export function PelitaFrame({ id, small }: { id: string; small: boolean }) {
  const n = small ? 6 : 8;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-warm`} cx="50%" cy="50%" r="50%"><stop offset="54%" stopColor="#ff9a2a" stopOpacity="0" /><stop offset="66%" stopColor="#ff9a2a" stopOpacity="0.35" /><stop offset="100%" stopColor="#ff9a2a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0b0" /><stop offset="0.5" stopColor="#d8a040" /><stop offset="1" stopColor="#7a5010" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="90" fill={`url(#${id}-warm)`}><animate attributeName="opacity" values="0.7;1;0.7" dur="3s" repeatCount="indefinite" /></circle>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#3a2008" strokeWidth="4" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="2.2" />
      {around(n, 54).map(([x, y], k) => <circle key={`d${k}`} cx={x} cy={y} r="1.6" fill={GOLD} stroke="#7a5010" strokeWidth="0.4" />)}
      {around(n, 66, -90 + 180 / n).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y + 4})`}><Pelita s={1.05} d={k * 0.3} /></g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.8" />
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Lampu Colok */
/** Bamboo torches stand in an arc under the photo the way villages line their roads on the last nights of
 *  Ramadan: flames dancing, sparks rising, thin smoke curling up, and a rim of bamboo. */
export function LampuColok({ id, small }: { id: string; small: boolean }) {
  const torches = small ? [40, 90, 140] : [20, 45, 70, 90, 110, 135, 160];
  const sparks = useMemo(() => { const r = seeded(29); return Array.from({ length: small ? 4 : 14 }, () => ({ x: -20 + r() * 140, d: 2.4 + r() * 2, b: r() * 4 })); }, [small]);
  return (
    <>
      <defs>
        <Hole id={id} />
        <linearGradient id={`${id}-bamboo`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a6a1a" /><stop offset="0.5" stopColor="#e8c86a" /><stop offset="1" stopColor="#8a6a1a" /></linearGradient>
        <radialGradient id={`${id}-glow`}><stop offset="0" stopColor="#ff9a2a" stopOpacity="0.55" /><stop offset="1" stopColor="#ff9a2a" stopOpacity="0" /></radialGradient>
      </defs>
      {/* the bamboo rim, with its joints */}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#5a4008" strokeWidth="4.6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#c8a84a" strokeWidth="3" />
      {around(12, 54).map(([x, y], k) => { const a = -90 + k * 30; return <rect key={k} x={x - 0.6} y={y - 2.6} width="1.2" height="5.2" fill="#5a4008" transform={`rotate(${a + 90} ${x} ${y})`} />; })}
      {/* the torches, in an arc below */}
      {torches.map((a, k) => {
        const [x, y] = P(a, 70);
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <g mask={`url(#${id}-hole)`}><circle cx={0} cy={-14} r="12" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.7;1;0.6" dur="1.4s" begin={`${-k * 0.3}s`} repeatCount="indefinite" /></circle></g>
            <rect x="-1.6" y="-10" width="3.2" height="22" rx="0.6" fill={`url(#${id}-bamboo)`} stroke="#5a4008" strokeWidth="0.4" />
            <rect x="-1.8" y="-1" width="3.6" height="0.8" fill="#5a4008" />
            <rect x="-2.2" y="-12" width="4.4" height="2.6" rx="0.4" fill="#3a2008" />
            <path d="M0 -12 C-3 -15 -2 -19 0 -22 C2 -19 3 -15 0 -12 Z" fill="#ff8a2a">
              <animate attributeName="d" values="M0 -12 C-3 -15 -2 -19 0 -22 C2 -19 3 -15 0 -12 Z;M0 -12 C-3.4 -16 -1 -21 0.6 -24 C2.6 -20 3 -15 0 -12 Z;M0 -12 C-2.6 -15 -2.6 -18 -0.6 -21 C1.6 -18 3 -15 0 -12 Z;M0 -12 C-3 -15 -2 -19 0 -22 C2 -19 3 -15 0 -12 Z" dur="0.8s" begin={`${-k * 0.2}s`} repeatCount="indefinite" />
            </path>
            <path d="M0 -12.6 C-1.4 -14.4 -1 -16.6 0 -18 C1 -16.6 1.4 -14.4 0 -12.6 Z" fill="#ffe08a" />
          </g>
        );
      })}
      {/* sparks rising */}
      <g mask={`url(#${id}-hole)`}>
        {sparks.map((s, k) => (
          <circle key={k} cx={s.x} cy="130" r="0.8" fill="#ffc44a">
            <animate attributeName="cy" values="128;40" dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.8" />
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Mudik Night */
/** Going home for Lebaran: a night road runs round the photo with cars' headlights and tail lights moving
 *  along it, a little train with lit windows crosses the top, village windows glow along the bottom and a
 *  crescent watches over the way. */
export function MudikNight({ id, small }: { id: string; small: boolean }) {
  const cars = small ? 3 : 6;
  return (
    <>
      <defs>
        <Hole id={id} />
        <radialGradient id={`${id}-sky`} cx="50%" cy="50%" r="50%"><stop offset="54%" stopColor={NIGHT} stopOpacity="0" /><stop offset="70%" stopColor="#162a5a" stopOpacity="0.7" /><stop offset="100%" stopColor="#050a1a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="92" fill={`url(#${id}-sky)`} />
      {/* the road */}
      <circle cx="50" cy="50" r="60" fill="none" stroke="#1a1a24" strokeWidth="7" />
      <circle cx="50" cy="50" r="60" fill="none" stroke="#ffe9a8" strokeWidth="0.5" strokeDasharray="3 4" opacity="0.7" />
      {/* cars going round: headlights in front, tail lights behind */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="30s" repeatCount="indefinite" />
        {around(cars, 60).map(([x, y], k) => { const a = -90 + (k * 360) / cars; return (
          <g key={k} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
            <rect x="-3.4" y="-1.8" width="6.8" height="3.6" rx="1.2" fill={k % 2 ? '#3a5aa8' : '#c8443a'} />
            <circle cx="3.6" cy="-1" r="0.7" fill="#fff8d0" /><circle cx="3.6" cy="1" r="0.7" fill="#fff8d0" />
            <path d="M4 -1.6 L10 -3.4 L10 3.4 L4 1.6 Z" fill="#fff8d0" opacity="0.28" />
            <circle cx="-3.6" cy="-1" r="0.6" fill="#ff3a3a" /><circle cx="-3.6" cy="1" r="0.6" fill="#ff3a3a" />
          </g>
        ); })}
      </g>
      {/* a little train crossing the top, back and forth */}
      {!small && (
        <g mask={`url(#${id}-hole)`}>
          <g>
            <animateTransform attributeName="transform" type="translate" values="-70 -22;150 -22" dur="12s" repeatCount="indefinite" />
            <path d="M-46 4 H22" stroke="#3a3a4a" strokeWidth="0.8" />
            {[0, 1, 2].map((c) => (
              <g key={c} transform={`translate(${-c * 15} 0)`}>
                <rect x="-6" y="-5" width="13" height="8" rx="1.4" fill={c ? '#2a4a7a' : '#c8443a'} />
                {[-4, -0.5, 3].map((wx) => <rect key={wx} x={wx} y="-3.6" width="2.4" height="2.4" fill="#ffd46a" />)}
              </g>
            ))}
            <circle cx="8" cy="-1" r="1" fill="#fff8d0" />
          </g>
        </g>
      )}
      {/* village windows along the bottom */}
      {([[16, 118], [30, 124], [70, 124], [84, 118], ...(small ? [] : [[50, 128], [6, 108], [94, 108]])] as const).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <path d="M-5 0 L0 -4 L5 0 L5 5 L-5 5 Z" fill="#1a1428" />
          <rect x="-1.4" y="1" width="2.8" height="2.6" fill="#ffc44a"><animate attributeName="opacity" values="0.6;1;0.6" dur={`${2.4 + (k % 3) * 0.6}s`} repeatCount="indefinite" /></rect>
        </g>
      ))}
      <g transform="translate(92 6)"><Crescent r={8} fill="#ffe9a8" /></g>
      <circle cx="50" cy="50" r="53.4" fill="none" stroke={GOLD} strokeWidth="1.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.8" />
    </>
  );
}

export { GREEN as RMD_GREEN, DEEPGREEN as RMD_DEEPGREEN, GOLD as RMD_GOLD, Bedug, Date1, Skyline, Star8 };
