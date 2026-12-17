import { useMemo } from 'react';

/*
 * Moon's Battle Pass I: Silver Moon (17 December 2026 – 25 January 2027).
 * Event tiers, never in a WISH: Silver Crescent (Special, free track), Silver Tide and Moon's Crown
 * (Sovereign, the paid track: gilt rings, god rays, wings, comets).
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));

const SILVER = '#dfe9f7', ICE = '#9fd8ff', NAVY = '#1c2a55', GOLD = '#e8c27a', PALE = '#f4f8ff';
/** a crescent opening to the right, radius 7, centred on 0,0 */
const CRESCENT = 'M0 -7 A7 7 0 1 0 0 7 A9 9 0 0 1 0 -7 Z';
const STAR4 = 'M0 -3 L0.7 -0.7 L3 0 L0.7 0.7 L0 3 L-0.7 0.7 L-3 0 L-0.7 -0.7 Z';

const spinAt = (dur: number, reverse = false) => (
  <animateTransform attributeName="transform" type="rotate" from={`${reverse ? 360 : 0} 50 50`} to={`${reverse ? 0 : 360} 50 50`} dur={`${dur}s`} repeatCount="indefinite" />
);

/* ---------------------------------------------------------------- Special: Silver Crescent (free, level 20) */
export function SilverCrescent({ id, small }: { id: string; small: boolean }) {
  const stars = around(small ? 5 : 8, 60, -60);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={PALE} /><stop offset="0.5" stopColor="#8fa6c8" /><stop offset="1" stopColor={SILVER} /></linearGradient>
        <radialGradient id={`${id}-g`}><stop offset="0" stopColor={ICE} stopOpacity="0.55" /><stop offset="1" stopColor={ICE} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="3" />
      {stars.map(([x, y], k) => (
        <path key={k} d={STAR4} transform={`translate(${x} ${y}) scale(${k % 2 ? 0.8 : 1.2})`} fill={PALE}>
          <animate attributeName="opacity" values="0.25;1;0.25" dur="2.8s" begin={`${-k * 0.45}s`} repeatCount="indefinite" />
        </path>
      ))}
      <g transform="translate(92 8)">
        <circle r="16" fill={`url(#${id}-g)`}><animate attributeName="opacity" values="0.5;1;0.5" dur="3.2s" repeatCount="indefinite" /></circle>
        <g transform="rotate(-30) scale(1.9)">
          <path d={CRESCENT} fill={`url(#${id}-r)`} stroke="#6a7fa6" strokeWidth="0.3" />
        </g>
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- the Sovereign pieces, shared by both premium frames */
const ROSE = '#ffd1f0', LILAC = '#c6a8ff';

/** God rays: thin wedges of light fanning from the photo, turning slowly and breathing. */
function Rays({ n, r, dur, colors, op = 0.22, rev }: { n: number; r: number; dur: number; colors: string[]; op?: number; rev?: boolean }) {
  const w = 360 / n / 2.6;
  return (
    <g>{spinAt(dur, rev)}
      {Array.from({ length: n }, (_, k) => {
        const [x1, y1] = P(k * (360 / n) - w, r);
        const [x2, y2] = P(k * (360 / n) + w, r);
        return (
          <path key={k} d={`M50 50 L${x1} ${y1} L${x2} ${y2} Z`} fill={colors[k % colors.length]} opacity={op}>
            <animate attributeName="opacity" values={`${op * 0.35};${op};${op * 0.35}`} dur={`${3 + (k % 4) * 0.7}s`} begin={`${-k * 0.4}s`} repeatCount="indefinite" />
          </path>
        );
      })}
    </g>
  );
}

/** Motes of light drifting up past the photo and fading out. */
function Motes({ n, color, spread = 90 }: { n: number; color: string; spread?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, k) => {
        const x = 50 - spread / 2 + ((k * 37) % spread);
        const d = 4 + (k % 4) * 1.3;
        return (
          <circle key={k} cx={x} cy="128" r={k % 3 ? 0.9 : 1.6} fill={color}>
            <animate attributeName="cy" values="132;-28" dur={`${d}s`} begin={`${-k * 0.9}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.7;1" dur={`${d}s`} begin={`${-k * 0.9}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
    </>
  );
}

/** A comet that streaks across now and then. */
function Comet({ from, to, dur, delay, color }: { from: [number, number]; to: [number, number]; dur: number; delay: number; color: string }) {
  const ang = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  return (
    <g opacity="0">
      <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.04;0.16;0.22;1" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
      <animateTransform attributeName="transform" type="translate" values={`${from[0]} ${from[1]};${to[0]} ${to[1]};${to[0]} ${to[1]}`} keyTimes="0;0.22;1" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
      <g transform={`rotate(${ang})`}>
        <path d="M0 0 L-26 -1.4 L-26 1.4 Z" fill={color} opacity="0.55" />
        <circle r="1.8" fill="#ffffff" />
        <circle r="4" fill={color} opacity="0.35" />
      </g>
    </g>
  );
}

/** A thick gilded ring with a band of light running round it, and engraved ticks outside. */
function GiltRing({ id, r, w, ticks }: { id: string; r: number; w: number; ticks: number }) {
  const c = 2 * Math.PI * r;
  return (
    <>
      {Array.from({ length: ticks }, (_, k) => {
        const [x1, y1] = P(k * (360 / ticks), r + w / 2 + 1.2);
        const [x2, y2] = P(k * (360 / ticks), r + w / 2 + (k % 3 ? 3 : 5.5));
        return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={GOLD} strokeWidth={k % 3 ? 0.5 : 0.9} opacity="0.85" />;
      })}
      <circle cx="50" cy="50" r={r} fill="none" stroke={`url(#${id}-gilt)`} strokeWidth={w} />
      <circle cx="50" cy="50" r={r} fill="none" stroke="#ffffff" strokeWidth={w * 0.55} strokeLinecap="round" strokeDasharray={`${c * 0.12} ${c * 0.88}`} opacity="0.85">
        <animate attributeName="stroke-dashoffset" values={`0;${-c}`} dur="3.6s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r={r - w / 2 - 0.4} fill="none" stroke="#8a5a14" strokeWidth="0.5" />
      <circle cx="50" cy="50" r={r + w / 2 + 0.4} fill="none" stroke="#8a5a14" strokeWidth="0.5" />
    </>
  );
}

const gilt = (id: string) => (
  <linearGradient id={`${id}-gilt`} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor="#fff6dc" /><stop offset="0.22" stopColor={GOLD} /><stop offset="0.45" stopColor="#9a6a20" />
    <stop offset="0.6" stopColor="#fff2c4" /><stop offset="0.8" stopColor={ICE} /><stop offset="1" stopColor={GOLD} />
  </linearGradient>
);

/* ---------------------------------------------------------------- Sovereign: Silver Tide (premium, level 20) */
export function SilverTide({ id, small }: { id: string; small: boolean }) {
  // the eight phases of the moon round the photo: new, crescent, quarter, gibbous, full and back
  const phases = around(8, 66, -90);
  const lit = [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25];
  return (
    <>
      <defs>
        {gilt(id)}
        <radialGradient id={`${id}-m`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#b8cbe6" /></radialGradient>
        <radialGradient id={`${id}-h`}><stop offset="0.55" stopColor={ICE} stopOpacity="0.45" /><stop offset="0.8" stopColor={LILAC} stopOpacity="0.15" /><stop offset="1" stopColor={ICE} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-w`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={ICE} stopOpacity="0" /><stop offset="0.5" stopColor={PALE} /><stop offset="1" stopColor={ICE} stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}-c`}><circle r="5.4" /></clipPath>
      </defs>
      <circle cx="50" cy="50" r="90" fill={`url(#${id}-h)`}><animate attributeName="opacity" values="0.55;1;0.55" dur="4.4s" repeatCount="indefinite" /></circle>
      <Rays n={small ? 10 : 18} r={96} dur={70} colors={[ICE, PALE, GOLD]} op={0.2} />
      {/* the tide: three silver waves rolling under the photo */}
      {[0, 1, 2].map((k) => (
        <path key={k} d="M-30 0 Q-15 -5 0 0 T30 0 T60 0 T90 0 T120 0 T150 0" transform={`translate(0 ${118 + k * 6})`} fill="none" stroke={`url(#${id}-w)`} strokeWidth={1.6 - k * 0.4} opacity={0.9 - k * 0.25}>
          <animateTransform attributeName="transform" type="translate" values={`0 ${118 + k * 6};-30 ${118 + k * 6}`} dur={`${2.6 + k}s`} repeatCount="indefinite" />
        </path>
      ))}
      <g>{spinAt(40)}<circle cx="50" cy="50" r="60" fill="none" stroke={ICE} strokeWidth="1.3" strokeDasharray="10 5" opacity="0.6" /></g>
      {!small && <g>{spinAt(60, true)}<circle cx="50" cy="50" r="76" fill="none" stroke={SILVER} strokeWidth="0.6" strokeDasharray="2 6" opacity="0.6" /></g>}
      {!small && <Motes n={12} color={PALE} />}
      <GiltRing id={id} r={54} w={4} ticks={small ? 24 : 36} />
      {phases.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <circle r="7.5" fill={ICE} opacity="0.18"><animate attributeName="opacity" values="0.05;0.4;0.05" dur="4s" begin={`${-(k / 8) * 4}s`} repeatCount="indefinite" /></circle>
          <circle r="5.4" fill={NAVY} stroke={GOLD} strokeWidth="0.7" />
          {lit[k] === 1 && <circle r="5.4" fill={`url(#${id}-m)`} />}
          {lit[k] > 0 && lit[k] < 1 && <ellipse cx={k < 4 ? 5.4 * (1 - lit[k]) : -5.4 * (1 - lit[k])} rx={5.4 * lit[k] + 0.4} ry="5.3" fill={`url(#${id}-m)`} clipPath={`url(#${id}-c)`} />}
          <circle r="5.4" fill="#ffffff" opacity="0"><animate attributeName="opacity" values="0;0.6;0" dur="4s" begin={`${-(k / 8) * 4}s`} repeatCount="indefinite" /></circle>
        </g>
      ))}
      {/* the full moon on top gets a flare */}
      <g transform="translate(50 -16)">
        <path d={STAR4} transform="scale(4.2)" fill="#ffffff" opacity="0.8"><animate attributeName="opacity" values="0.2;0.95;0.2" dur="2.6s" repeatCount="indefinite" /></path>
      </g>
      {!small && <Comet from={[-30, 10]} to={[140, 80]} dur={7} delay={1} color={ICE} />}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Sovereign: Moon's Crown (premium, level 60) */
export function MoonsCrown({ id, small }: { id: string; small: boolean }) {
  const ring = useMemo(() => around(small ? 8 : 16, 70, -90), [small]);
  // a wing of light: long feathers fanning out from the side of the photo
  const wing = (side: 1 | -1) => (
    <g transform={`translate(${50 + side * 50} 58) scale(${side} 1)`}>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0;-7;0" dur="4.2s" repeatCount="indefinite" />
        {[0, 1, 2, 3, 4].map((k) => (
          <path key={k} d={`M0 0 Q14 ${-10 - k * 6} ${26 + k * 3} ${-18 - k * 9} Q${18 + k * 2} ${-6 - k * 5} 0 0 Z`} fill={`url(#${id}-f)`} opacity={0.95 - k * 0.12} stroke={GOLD} strokeWidth="0.35" />
        ))}
      </g>
    </g>
  );
  return (
    <>
      <defs>
        {gilt(id)}
        <radialGradient id={`${id}-h`}><stop offset="0.5" stopColor="#fff2c4" stopOpacity="0.5" /><stop offset="0.72" stopColor={ICE} stopOpacity="0.25" /><stop offset="0.88" stopColor={LILAC} stopOpacity="0.14" /><stop offset="1" stopColor={ROSE} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbea" /><stop offset="0.5" stopColor={GOLD} /><stop offset="1" stopColor="#8a5a14" /></linearGradient>
        <linearGradient id={`${id}-f`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor={GOLD} /><stop offset="0.45" stopColor={PALE} /><stop offset="1" stopColor={ICE} stopOpacity="0.2" /></linearGradient>
        <radialGradient id={`${id}-m`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c8d8f0" /></radialGradient>
        <radialGradient id={`${id}-j`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor={ICE} /><stop offset="1" stopColor="#3a5aa8" /></radialGradient>
        <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={ICE} stopOpacity="0" /><stop offset="0.3" stopColor={ICE} /><stop offset="0.6" stopColor={LILAC} /><stop offset="0.85" stopColor={ROSE} /><stop offset="1" stopColor={ROSE} stopOpacity="0" /></linearGradient>
      </defs>
      {/* the great halo and the god rays behind everything */}
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-h)`}><animate attributeName="opacity" values="0.65;1;0.65" dur="3.6s" repeatCount="indefinite" /></circle>
      <Rays n={small ? 12 : 24} r={100} dur={55} colors={['#fff2c4', ICE, GOLD, LILAC]} op={0.26} />
      {!small && <Rays n={10} r={84} dur={80} rev colors={[PALE]} op={0.14} />}
      {/* an aurora ribbon arching over the crown */}
      {!small && [0, 1].map((k) => (
        <path key={k} fill="none" stroke={`url(#${id}-a)`} strokeWidth={5 - k * 2} strokeLinecap="round" opacity={0.55 - k * 0.15}
          d={k ? 'M-20 30 Q20 -40 50 -30 T120 30' : 'M-24 40 Q10 -30 50 -22 T124 40'}>
          <animate attributeName="d" dur={`${6 + k * 2}s`} repeatCount="indefinite"
            values={k ? 'M-20 30 Q20 -40 50 -30 T120 30;M-20 26 Q16 -30 50 -36 T120 26;M-20 30 Q20 -40 50 -30 T120 30' : 'M-24 40 Q10 -30 50 -22 T124 40;M-24 36 Q14 -22 50 -28 T124 36;M-24 40 Q10 -30 50 -22 T124 40'} />
        </path>
      ))}
      {/* wings of light either side */}
      {wing(1)}{wing(-1)}
      {/* three moons on their orbits */}
      <g>{spinAt(18)}<g transform="translate(50 -28)"><circle r="7" fill={ICE} opacity="0.25" /><circle r="4.6" fill={`url(#${id}-m)`} /></g></g>
      {!small && <g>{spinAt(26, true)}<g transform="translate(130 50)"><circle r="3.2" fill={`url(#${id}-m)`} opacity="0.9" /></g></g>}
      {!small && <g>{spinAt(34)}<g transform="translate(-26 64)"><circle r="2.4" fill="#fff2c4" /></g></g>}
      {/* a ring of four-point stars, turning slowly, each twinkling in turn */}
      <g>{spinAt(90)}
        {ring.map(([x, y], k) => (
          <path key={k} d={STAR4} transform={`translate(${x} ${y}) scale(${k % 3 === 0 ? 1.6 : 0.95})`} fill={k % 2 ? GOLD : PALE}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="3s" begin={`${-(k / ring.length) * 3}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
      {!small && <Motes n={16} color="#fff2c4" />}
      <g>{spinAt(50, true)}<circle cx="50" cy="50" r="61" fill="none" stroke={SILVER} strokeWidth="0.8" strokeDasharray="1 4" opacity="0.85" /></g>
      <GiltRing id={id} r={54} w={5} ticks={small ? 24 : 48} />
      {/* jewels set in the ring at the four corners */}
      {around(4, 54, 0).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <circle r="3.6" fill={`url(#${id}-j)`} stroke={GOLD} strokeWidth="0.8" />
          <circle r="1" cx="-1" cy="-1" fill="#ffffff"><animate attributeName="opacity" values="0.3;1;0.3" dur="2.2s" begin={`${-k * 0.5}s`} repeatCount="indefinite" /></circle>
        </g>
      ))}
      {/* the crown: five points with pearls, a sapphire in the band, the crescent over the middle */}
      <g transform="translate(50 -2)">
        <ellipse cx="0" cy="-4" rx="30" ry="18" fill="#fff2c4" opacity="0.18"><animate attributeName="opacity" values="0.08;0.32;0.08" dur="2.8s" repeatCount="indefinite" /></ellipse>
        <path d="M-24 8 L-20 -8 L-12 1 L-7 -13 L0 -2 L7 -13 L12 1 L20 -8 L24 8 Z" fill={`url(#${id}-g)`} stroke="#6a4410" strokeWidth="0.6" strokeLinejoin="round" />
        <path d="M0 -2 L0 -18" stroke={`url(#${id}-g)`} strokeWidth="3.2" strokeLinecap="round" />
        <rect x="-24" y="6" width="48" height="5" rx="2" fill={`url(#${id}-g)`} stroke="#6a4410" strokeWidth="0.5" />
        {[[-20, -8], [-7, -13], [7, -13], [20, -8]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.1" fill={PALE} stroke={GOLD} strokeWidth="0.4" />)}
        {[-16, -8, 8, 16].map((x, k) => <circle key={k} cx={x} cy="8.5" r="1.2" fill={ICE} />)}
        <ellipse cx="0" cy="8.5" rx="3" ry="2.2" fill={`url(#${id}-j)`} stroke={GOLD} strokeWidth="0.5" />
        <g transform="translate(0 -26) rotate(-30) scale(1.35)">
          <path d={CRESCENT} fill={`url(#${id}-m)`} stroke={GOLD} strokeWidth="0.4" />
          <animateTransform attributeName="transform" type="scale" values="1.1;1.24;1.1" dur="3.4s" additive="sum" repeatCount="indefinite" />
        </g>
        <g transform="translate(0 -18)">
          <path d={STAR4} transform="scale(1.6)" fill="#ffffff"><animate attributeName="opacity" values="0.4;1;0.4" dur="1.8s" repeatCount="indefinite" /></path>
          <path d={STAR4} transform="rotate(45) scale(0.9)" fill="#fff2c4" />
        </g>
        {/* a glint that runs across the crown */}
        <rect x="-30" y="-16" width="5" height="30" fill="#ffffff" opacity="0.55" transform="skewX(-20)">
          <animate attributeName="x" values="-40;40;40" keyTimes="0;0.35;1" dur="3.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.7;0;0" keyTimes="0;0.18;0.35;1" dur="3.2s" repeatCount="indefinite" />
        </rect>
      </g>
      {!small && <Comet from={[150, -20]} to={[-40, 60]} dur={6} delay={0.5} color="#fff2c4" />}
      {!small && <Comet from={[-40, -10]} to={[150, 40]} dur={8} delay={3.5} color={ICE} />}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff6dc" strokeWidth="1.1" />
    </>
  );
}
