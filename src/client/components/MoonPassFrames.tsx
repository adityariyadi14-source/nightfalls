import { useMemo } from 'react';

/*
 * Moon's Battle Pass I: Silver Moon (17 December 2026 – 25 January 2027).
 * Event tiers, never in a WISH: Silver Crescent (Special, free track), Silver Tide (Eternal, premium),
 * Moon's Crown (Celestial, the last premium level).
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

/* ---------------------------------------------------------------- Eternal: Silver Tide (premium, level 20) */
export function SilverTide({ id, small }: { id: string; small: boolean }) {
  // the eight phases of the moon round the photo: new, crescent, quarter, gibbous, full and back
  const phases = around(8, 64, -90);
  const lit = [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={PALE} /><stop offset="0.55" stopColor={ICE} /><stop offset="1" stopColor="#3a5aa8" /></linearGradient>
        <radialGradient id={`${id}-m`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#b8cbe6" /></radialGradient>
      </defs>
      {/* the tide: a dashed ring that rolls round, and a slower one the other way */}
      <g>{spinAt(40)}<circle cx="50" cy="50" r="58.5" fill="none" stroke={ICE} strokeWidth="1.4" strokeDasharray="10 5" opacity="0.55" /></g>
      {!small && <g>{spinAt(60, true)}<circle cx="50" cy="50" r="70" fill="none" stroke={SILVER} strokeWidth="0.6" strokeDasharray="2 7" opacity="0.5" /></g>}
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="3.4" />
      {phases.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <circle r="5" fill={NAVY} stroke={SILVER} strokeWidth="0.5" />
          {lit[k] === 1 && <circle r="5" fill={`url(#${id}-m)`} />}
          {lit[k] > 0 && lit[k] < 1 && <ellipse cx={k < 4 ? 5 * (1 - lit[k]) : -5 * (1 - lit[k])} rx={5 * lit[k] + 0.4} ry="4.9" fill={`url(#${id}-m)`} clipPath={`url(#${id}-c)`} />}
          <circle r="5" fill="#ffffff" opacity="0"><animate attributeName="opacity" values="0;0.5;0" dur="4s" begin={`${-(k / 8) * 4}s`} repeatCount="indefinite" /></circle>
        </g>
      ))}
      <clipPath id={`${id}-c`}><circle r="5" /></clipPath>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Celestial: Moon's Crown (premium, level 60) */
export function MoonsCrown({ id, small }: { id: string; small: boolean }) {
  const ring = useMemo(() => around(small ? 8 : 14, 67, -90), [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-h`}><stop offset="0.6" stopColor={ICE} stopOpacity="0.35" /><stop offset="0.8" stopColor="#c6a8ff" stopOpacity="0.18" /><stop offset="1" stopColor={ICE} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6dc" /><stop offset="0.35" stopColor={GOLD} /><stop offset="0.65" stopColor={SILVER} /><stop offset="1" stopColor="#8fa6c8" /></linearGradient>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6dc" /><stop offset="0.6" stopColor={GOLD} /><stop offset="1" stopColor="#9a6a20" /></linearGradient>
        <radialGradient id={`${id}-m`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c8d8f0" /></radialGradient>
      </defs>
      {/* the halo */}
      <circle cx="50" cy="50" r="86" fill={`url(#${id}-h)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="4s" repeatCount="indefinite" /></circle>
      {/* two moons on their orbits */}
      <g>{spinAt(18)}<g transform="translate(50 -26)"><circle r="4.5" fill={`url(#${id}-m)`} /></g></g>
      {!small && <g>{spinAt(26, true)}<g transform="translate(126 50)"><circle r="3" fill={`url(#${id}-m)`} opacity="0.85" /></g></g>}
      {/* a ring of four-point stars, turning slowly, each twinkling in turn */}
      <g>{spinAt(90)}
        {ring.map(([x, y], k) => (
          <path key={k} d={STAR4} transform={`translate(${x} ${y}) scale(${k % 3 === 0 ? 1.4 : 0.9})`} fill={k % 2 ? GOLD : PALE}>
            <animate attributeName="opacity" values="0.3;1;0.3" dur="3s" begin={`${-(k / ring.length) * 3}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
      <g>{spinAt(50, true)}<circle cx="50" cy="50" r="58" fill="none" stroke={SILVER} strokeWidth="0.8" strokeDasharray="1 4" opacity="0.8" /></g>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="4.2" />
      {/* the crown: three points with pearls, a crescent over the middle one */}
      <g transform="translate(50 -1)">
        <path d="M-19 7 L-14 -9 L-7 1 L0 -14 L7 1 L14 -9 L19 7 Z" fill={`url(#${id}-g)`} stroke="#8a5a14" strokeWidth="0.6" strokeLinejoin="round" />
        <rect x="-19" y="5" width="38" height="4" rx="1.5" fill={`url(#${id}-g)`} stroke="#8a5a14" strokeWidth="0.5" />
        {[[-14, -9], [14, -9]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2" fill={PALE} stroke={GOLD} strokeWidth="0.4" />)}
        {[-9, 0, 9].map((x, k) => <circle key={k} cx={x} cy="7" r="1.3" fill={ICE} />)}
        <g transform="translate(0 -21) rotate(-30) scale(1.15)">
          <path d={CRESCENT} fill={`url(#${id}-m)`} stroke={GOLD} strokeWidth="0.4" />
          <animateTransform attributeName="transform" type="scale" values="1.1;1.22;1.1" dur="3.4s" additive="sum" repeatCount="indefinite" />
        </g>
        <path d={STAR4} transform="translate(0 -14) scale(0.8)" fill="#ffffff"><animate attributeName="opacity" values="0.4;1;0.4" dur="1.8s" repeatCount="indefinite" /></path>
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="1" />
    </>
  );
}
