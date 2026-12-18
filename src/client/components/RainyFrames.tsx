import { useMemo } from 'react';

/*
 * "Rainy Window" (21-day frame banner, 18 February to 11 March 2027): a slow rainy afternoon, seen from inside by the window.
 * Mythicals (pick one): Raindrop Glass, Red Umbrella. Legendaries: Puddle Ripples, Paper Boat, Window Fog.
 * Epics: Drizzle, Grey Sky, Snail Trail.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box; nothing is drawn over it.
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }
/** is this point clear of the photo (with a little margin)? */
const clear = (x: number, y: number, m = 54) => (x - 50) ** 2 + (y - 50) ** 2 > m * m;

/** falling rain: short slanted streaks that never cross the photo */
function Rain({ n, seed, c = '#cfe4ff', slant = 6, top = -40, bottom = 140, dur = [0.7, 1.1] }: { n: number; seed: number; c?: string; slant?: number; top?: number; bottom?: number; dur?: [number, number] }) {
  const drops = useMemo(() => {
    const r = seeded(seed);
    const out: { x: number; d: number; b: number; l: number }[] = [];
    while (out.length < n) {
      const x = -40 + r() * 180;
      if (x > -6 && x < 106) continue; // keep the streaks to either side of the photo
      out.push({ x, d: dur[0] + r() * (dur[1] - dur[0]), b: r() * 2, l: 6 + r() * 6 });
    }
    return out;
  }, [n, seed, dur]);
  return (
    <>
      {drops.map((d, k) => (
        <line key={k} x1={d.x} y1={top} x2={d.x - slant * (d.l / 10)} y2={top + d.l} stroke={c} strokeWidth="0.9" strokeLinecap="round" opacity="0.8">
          <animateTransform attributeName="transform" type="translate" values={`0 0;${-slant * ((bottom - top) / 10) * 0.2} ${bottom - top}`} dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
        </line>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Raindrop Glass */
/** The photo is behind a rainy window: drops gather on the glass round it and slide down leaving trails,
 *  the wooden frame and its cross bars hold the pane, and now and then lightning lights the grey sky. */
export function RaindropGlass({ id, small }: { id: string; small: boolean }) {
  const drops = useMemo(() => {
    const r = seeded(83);
    const out: { x: number; y: number; d: number; b: number; s: number; fall: number }[] = [];
    let guard = 0;
    while (out.length < (small ? 8 : 18) && guard++ < 400) {
      const x = -12 + r() * 124, y = -12 + r() * 80;
      if (!clear(x, y, 57) || !clear(x, y + 30, 57)) continue; // the whole slide stays off the photo
      out.push({ x, y, d: 3 + r() * 4, b: r() * 6, s: 1.2 + r() * 1.6, fall: 18 + r() * 14 });
    }
    return out;
  }, [small]);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a6a8a" /><stop offset="1" stopColor="#2a3448" /></linearGradient>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c89a6a" /><stop offset="0.5" stopColor="#8a5a34" /><stop offset="1" stopColor="#5a3418" /></linearGradient>
        <radialGradient id={`${id}-drop`} cx="35%" cy="35%" r="65%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor="#d8ecff" stopOpacity="0.8" /><stop offset="1" stopColor="#8aa8d8" stopOpacity="0.3" /></radialGradient>
        <mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="-45" y="-45" width="190" height="190"><rect x="-45" y="-45" width="190" height="190" fill="#fff" /><circle cx="50" cy="50" r="51" fill="#000" /></mask>
      </defs>
      <g mask={`url(#${id}-hole)`}>
        {/* the grey sky behind the glass, lit now and then by lightning */}
        <rect x="-16" y="-16" width="132" height="132" fill={`url(#${id}-sky)`} />
        <rect x="-16" y="-16" width="132" height="132" fill="#eef4ff" opacity="0">
          <animate attributeName="opacity" values="0;0;0.7;0;0.45;0;0" keyTimes="0;0.86;0.87;0.89;0.9;0.93;1" dur="7s" repeatCount="indefinite" />
        </rect>
        {/* drops gathering and sliding down the glass */}
        {drops.map((d, k) => (
          <g key={k}>
            <path d={`M${d.x} ${d.y} L${d.x + 0.6} ${d.y + d.fall}`} stroke="#d8ecff" strokeWidth={d.s * 0.5} strokeLinecap="round" opacity="0">
              <animate attributeName="opacity" values="0;0;0.35;0" keyTimes="0;0.5;0.75;1" dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
            </path>
            <ellipse cx={d.x} cy={d.y} rx={d.s} ry={d.s * 1.2} fill={`url(#${id}-drop)`}>
              <animate attributeName="cy" values={`${d.y};${d.y};${d.y + d.fall}`} keyTimes="0;0.5;1" dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
              <animate attributeName="rx" values={`${d.s * 0.6};${d.s};${d.s * 0.8}`} keyTimes="0;0.5;1" dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.9;1" dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
            </ellipse>
          </g>
        ))}
        {/* the window frame and its cross bars */}
        <rect x="-16" y="-16" width="132" height="132" rx="3" fill="none" stroke={`url(#${id}-wood)`} strokeWidth="7" />
        <line x1="50" y1="-16" x2="50" y2="116" stroke={`url(#${id}-wood)`} strokeWidth="5" />
        <line x1="-16" y1="50" x2="116" y2="50" stroke={`url(#${id}-wood)`} strokeWidth="5" />
      </g>
      <circle cx="50" cy="50" r="52.2" fill="none" stroke="#d8ecff" strokeWidth="2" opacity="0.8" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#2a3448" strokeWidth="0.9" />
      {/* the sill, with a little plant in a pot */}
      <rect x="-24" y="116" width="148" height="6" rx="1.6" fill={`url(#${id}-wood)`} />
      {!small && (
        <g transform="translate(100 116)">
          <path d="M-6 0 L-5 -8 L5 -8 L6 0 Z" fill="#d8784a" />
          {[-30, 0, 30].map((a) => <ellipse key={a} cx="0" cy="-14" rx="2.2" ry="5" fill="#5ab86a" transform={`rotate(${a} 0 -8)`}><animateTransform attributeName="transform" type="rotate" values={`${a - 4} 0 -8;${a + 4} 0 -8;${a - 4} 0 -8`} dur="4s" repeatCount="indefinite" /></ellipse>)}
        </g>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Red Umbrella */
/** A red umbrella opens over the photo: rain pours down round it and splashes off the canopy's edge,
 *  the handle hooks down at the side, and ripples spread in the puddle below. */
export function RedUmbrella({ id, small }: { id: string; small: boolean }) {
  const ribs = [-60, -30, 0, 30, 60];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cloth`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5a5a" /><stop offset="1" stopColor="#a8101e" /></linearGradient>
        <radialGradient id={`${id}-mist`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#8aa8d8" stopOpacity="0" /><stop offset="75%" stopColor="#8aa8d8" stopOpacity="0.3" /><stop offset="100%" stopColor="#2a3448" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-mist)`} />
      <Rain n={small ? 10 : 26} seed={7} top={-10} bottom={124} />
      <circle cx="50" cy="50" r="53" fill="none" stroke="#c8d8f0" strokeWidth="2" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#2a3448" strokeWidth="0.9" />
      {/* the puddle and its ripples */}
      <ellipse cx="50" cy="124" rx="44" ry="7" fill="#8aa8d8" opacity="0.35" />
      {[0, 1, 2].map((k) => (
        <ellipse key={k} cx={k === 1 ? 30 : k === 2 ? 72 : 50} cy="124" rx="2" ry="0.6" fill="none" stroke="#e8f0ff" strokeWidth="0.7">
          <animate attributeName="rx" values="1;14" dur="1.8s" begin={`${-k * 0.6}s`} repeatCount="indefinite" />
          <animate attributeName="ry" values="0.4;3" dur="1.8s" begin={`${-k * 0.6}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur="1.8s" begin={`${-k * 0.6}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
      {/* the umbrella: canopy over the top, shaft and hooked handle down the right side */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-3 50 50;3 50 50;-3 50 50" dur="5s" repeatCount="indefinite" />
        <g transform="translate(0 -10)">
        <path d="M108 2 L116 96 Q118 108 110 108 Q104 108 104 102" fill="none" stroke="#3a2418" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-12 8 C-6 -36 106 -36 112 8 Q99 2 86 8 Q73 2 60 8 Q50 2 40 8 Q27 2 14 8 Q1 2 -12 8 Z" fill={`url(#${id}-cloth)`} stroke="#6a0410" strokeWidth="0.8" />
        {ribs.map((a, k) => <path key={k} d={`M50 -24 Q${50 + a * 0.5} -14 ${50 + a * 1.05} 6`} fill="none" stroke="#6a0410" strokeWidth="0.6" opacity="0.6" />)}
        <path d="M2 -6 C10 -22 30 -28 44 -26" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.35" />
        <line x1="50" y1="-24" x2="50" y2="-32" stroke="#3a2418" strokeWidth="1.6" strokeLinecap="round" />
        {/* drops sliding off the canopy's points */}
        {(small ? [-12, 112] : [-12, 112, -12, 112]).map((x, k) => (
          <circle key={k} cx={x} cy="9" r="1.2" fill="#e8f0ff">
            <animate attributeName="cy" values="9;9;30" keyTimes="0;0.6;1" dur="1.4s" begin={`${-k * 0.35}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6;1" dur="1.4s" begin={`${-k * 0.35}s`} repeatCount="indefinite" />
          </circle>
        ))}
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Puddle Ripples */
/** Drops fall into a puddle at the foot of a blue ring and send out rings of ripples. */
export function PuddleRipples({ small }: { id: string; small: boolean }) {
  const spots = small ? [[34, 0], [66, 0.9]] : [[20, 0], [40, 0.7], [62, 1.4], [82, 0.35]];
  return (
    <>
      <circle cx="50" cy="50" r="53.6" fill="none" stroke="#8ab8e8" strokeWidth="3" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e8f4ff" strokeWidth="0.8" />
      <ellipse cx="50" cy="118" rx="48" ry="9" fill="#6a98d0" opacity="0.3" />
      {spots.map(([x, b], k) => (
        <g key={k}>
          <circle cx={x} r="1" fill="#d8ecff">
            <animate attributeName="cy" values="100;118" dur="2.1s" begin={`${-b}s`} keyTimes="0;1" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.4;0.42" dur="2.1s" begin={`${-b}s`} repeatCount="indefinite" />
          </circle>
          {[0, 0.35].map((o) => (
            <ellipse key={o} cx={x} cy="118" rx="1" ry="0.3" fill="none" stroke="#e8f4ff" strokeWidth="0.7">
              <animate attributeName="rx" values="1;1;12" keyTimes="0;0.4;1" dur="2.1s" begin={`${-b + o}s`} repeatCount="indefinite" />
              <animate attributeName="ry" values="0.3;0.3;3" keyTimes="0;0.4;1" dur="2.1s" begin={`${-b + o}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4;1" dur="2.1s" begin={`${-b + o}s`} repeatCount="indefinite" />
            </ellipse>
          ))}
        </g>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Paper Boat */
/** A folded paper boat sails round a ring of rippling water, bobbing on the waves. */
export function PaperBoat({ small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="56" fill="none" stroke="#5a8ac8" strokeWidth="7" opacity="0.6" />
      <circle cx="50" cy="50" r="56" fill="none" stroke="#bfe0ff" strokeWidth="1" strokeDasharray="5 4">
        <animate attributeName="stroke-dashoffset" values="0;-36" dur="3s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e8f4ff" strokeWidth="0.8" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur={small ? '14s' : '18s'} repeatCount="indefinite" />
        <g transform={`translate(${P(-90, 61)[0]} ${P(-90, 61)[1]})`}>
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-8;8;-8" dur="1.6s" repeatCount="indefinite" />
            <path d="M-10 0 L10 0 L7 4 L-7 4 Z" fill="#fbfbf4" stroke="#a8b0c0" strokeWidth="0.5" />
            <path d="M-5 0 L0 -10 L5 0 Z" fill="#ffffff" stroke="#a8b0c0" strokeWidth="0.5" />
            <path d="M0 -10 L0 0" stroke="#d0d6e0" strokeWidth="0.4" />
            <path d={`M-4 -1 L0 -7`} stroke="#ff8a8a" strokeWidth="0.5" opacity="0.6" />
          </g>
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Window Fog */
/** A misty ring like breath on a cold window, with a heart drawn in it by a fingertip and a drip running down. */
export function WindowFog({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-fog`} cx="50%" cy="50%" r="50%"><stop offset="64%" stopColor="#ffffff" stopOpacity="0" /><stop offset="70%" stopColor="#eef4fa" stopOpacity="0.75" /><stop offset="86%" stopColor="#d8e4f0" stopOpacity="0.35" /><stop offset="100%" stopColor="#d8e4f0" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="80" fill={`url(#${id}-fog)`}><animate attributeName="opacity" values="0.75;1;0.75" dur="4s" repeatCount="indefinite" /></circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="1" />
      <path d="M100 -8 C96 -14 90 -10 96 -3 L100 1 L104 -3 C110 -10 104 -14 100 -8 Z" fill="none" stroke="#7a9ab8" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="40" strokeDashoffset="40">
        <animate attributeName="stroke-dashoffset" values="40;0;0;40" keyTimes="0;0.3;0.85;1" dur="6s" repeatCount="indefinite" />
      </path>
      {!small && (
        <circle cx="100" r="1" fill="#9ab8d8">
          <animate attributeName="cy" values="2;2;16" keyTimes="0;0.4;1" dur="6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4;1" dur="6s" repeatCount="indefinite" />
        </circle>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
/** Light drizzle slanting past a pale blue ring. */
export function Drizzle({ small }: { id: string; small: boolean }) {
  return (
    <>
      <Rain n={small ? 6 : 14} seed={41} c="#a8c0e0" slant={4} top={-20} bottom={120} dur={[1.2, 1.8]} />
      <circle cx="50" cy="50" r="53.4" fill="none" stroke="#a8c0e0" strokeWidth="2.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="0.8" />
    </>
  );
}
/** A soft ring of grey cloud. */
export function GreySky(_: { id: string; small: boolean }) {
  return (
    <>
      {around(14, 56).map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k % 2 ? 7 : 8.4} fill={k % 3 ? '#c4ccd8' : '#d8dee8'} />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#8a94a8" strokeWidth="1" />
    </>
  );
}
/** A little snail creeping along the bottom of a green ring, leaving a shiny trail. */
export function SnailTrail(_: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="53.4" fill="none" stroke="#9ac88a" strokeWidth="2.6" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e8f8e0" strokeWidth="0.8" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="30 50 50;-30 50 50;30 50 50" dur="40s" repeatCount="indefinite" />
        <path d={`M${P(100, 58)[0]} ${P(100, 58)[1]} A58 58 0 0 1 ${P(140, 58)[0]} ${P(140, 58)[1]}`} fill="none" stroke="#e8f4ff" strokeWidth="1.2" opacity="0.6" />
        <g transform={`translate(${P(90, 59)[0]} ${P(90, 59)[1]})`}>
          <path d="M-7 3 L6 3 Q9 3 9 0 L7 -1 L6 1 L-7 1 Z" fill="#e8c8a0" />
          <circle cx="-2" cy="-2" r="4.4" fill="#c88a5a" stroke="#8a5a34" strokeWidth="0.6" />
          <path d="M-2 -2 m-2 0 a2 2 0 1 1 2 2" fill="none" stroke="#8a5a34" strokeWidth="0.6" />
          <path d="M7 -1 L8 -5 M8 0 L10 -4" stroke="#c8a07a" strokeWidth="0.6" />
        </g>
      </g>
    </>
  );
}
