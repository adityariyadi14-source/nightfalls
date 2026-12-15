import { useMemo } from 'react';

/*
 * The "Aurora" frames (limited, December 2026): the polar night round a round photo. The photo is the circle
 * at 50,50 with radius 50 inside MythicArt's -45..145 view box. Two Mythicals (Aurora veil, Polar star),
 * three Legendaries (Snow fox, Ice crown, Frost fern) and five Epics. SVG + SMIL, one animateTransform per
 * element (nested groups when a piece both sways and drifts), so lib/perf.ts can hand them to the GPU.
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

/** a four-point twinkle */
function Twinkle({ x, y, s, c = '#ffffff', dur = 2, begin = 0 }: { x: number; y: number; s: number; c?: string; dur?: number; begin?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g>
        <animateTransform attributeName="transform" type="scale" values="0.2;1;0.2" dur={`${dur}s`} begin={`${-begin}s`} repeatCount="indefinite" />
        <path d={`M0 ${-s} Q${s * 0.16} ${-s * 0.16} ${s} 0 Q${s * 0.16} ${s * 0.16} 0 ${s} Q${-s * 0.16} ${s * 0.16} ${-s} 0 Q${-s * 0.16} ${-s * 0.16} 0 ${-s} Z`} fill={c} />
      </g>
    </g>
  );
}

/** a six-armed snowflake */
function Flake({ s, c = '#eaf8ff', w = 0.9 }: { s: number; c?: string; w?: number }) {
  return (
    <g stroke={c} strokeWidth={w} strokeLinecap="round" fill="none">
      {[0, 60, 120].map((a) => <line key={a} x1={-s} y1="0" x2={s} y2="0" transform={`rotate(${a})`} />)}
      {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d={`M${s * 0.55} 0 l${s * 0.25} ${-s * 0.22} M${s * 0.55} 0 l${s * 0.25} ${s * 0.22}`} transform={`rotate(${a})`} />)}
    </g>
  );
}

/** snow drifting down past the frame */
function Snow({ n, seed, top = -40, bottom = 150, c = '#ffffff' }: { n: number; seed: number; top?: number; bottom?: number; c?: string }) {
  const flakes = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: -30 + r() * 160, s: 0.8 + r() * 1.6, d: 6 + r() * 6, b: r() * 8, sway: 4 + r() * 8 })); }, [n, seed]);
  return (
    <>
      {flakes.map((f, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`0 ${top};${f.sway} ${(top + bottom) / 2};0 ${bottom}`} dur={`${f.d}s`} begin={`${-f.b}s`} repeatCount="indefinite" />
          <circle cx={f.x} cy="0" r={f.s} fill={c} opacity="0.85" />
        </g>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Aurora veil */
/** Curtains of green, teal and violet light rippling over the photo, a frost ring with light running round it,
 *  stars twinkling in the polar sky and snow drifting through the light. */
/** an arc of the circle round the photo, from angle a0 to a1 (degrees, 0 = right, -90 = top) */
function arc(r: number, a0: number, a1: number) {
  const [x0, y0] = P(a0, r);
  const [x1, y1] = P(a1, r);
  return `M${x0} ${y0} A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}
const CURTAINS = [
  { r: 74, w: 30, from: -178, to: -92, col: '#5dffb0', col2: '#3fe6d0', sway: 9, dur: 9 },
  { r: 78, w: 34, from: -120, to: -20, col: '#7affd4', col2: '#8a7dff', sway: 7, dur: 11 },
  { r: 70, w: 24, from: -150, to: -60, col: '#3fe6d0', col2: '#c48cff', sway: 11, dur: 7.5 },
  { r: 84, w: 26, from: -95, to: -2, col: '#4af0a0', col2: '#5dffb0', sway: 8, dur: 10 },
  { r: 86, w: 22, from: -175, to: -110, col: '#b48cff', col2: '#ff9ae6', sway: 10, dur: 12 }
];

export function AuroraVeil({ id, small }: { id: string; small: boolean }) {
  const stars = useMemo(() => { const r = seeded(11); return Array.from({ length: small ? 8 : 18 }, () => { const [x, y] = P(-180 + r() * 180, 66 + r() * 22); return { x, y, s: 1.2 + r() * 2.4, d: 1.6 + r() * 2.2, b: r() * 3 }; }); }, [small]);
  return (
    <>
      <defs>
        {CURTAINS.map((c, k) => (
          <radialGradient key={k} id={`${id}-r${k}`} gradientUnits="userSpaceOnUse" cx="50" cy="50" r={c.r + c.w / 2}>
            <stop offset={(c.r - c.w / 2) / (c.r + c.w / 2)} stopColor={c.col} stopOpacity="0.9" />
            <stop offset={(c.r + c.w * 0.1) / (c.r + c.w / 2)} stopColor={c.col2} stopOpacity="0.55" />
            <stop offset="1" stopColor={c.col2} stopOpacity="0" />
          </radialGradient>
        ))}
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7affd4" /><stop offset="0.5" stopColor="#bfeaff" /><stop offset="1" stopColor="#b48cff" /></linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="40%" r="60%"><stop offset="55%" stopColor="#3fe6d0" stopOpacity="0" /><stop offset="78%" stopColor="#5dffb0" stopOpacity="0.35" /><stop offset="100%" stopColor="#8a7dff" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="84" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.5;1;0.5" dur="5s" repeatCount="indefinite" /></circle>
      {stars.map((s, k) => <Twinkle key={k} x={s.x} y={s.y} s={s.s} dur={s.d} begin={s.b} c={k % 4 ? '#ffffff' : '#bfeaff'} />)}
      {/* the curtains: arcs of light over the top, streaked like real aurora (a radial fade, combed into
          rays by a fine dash), each band drifting sideways and breathing on its own clock */}
      {CURTAINS.slice(0, small ? 3 : 5).map((c, k) => {
        const d = arc(c.r, c.from, c.to);
        return (
          <g key={k}>
            <animateTransform attributeName="transform" type="rotate" values={`${-c.sway} 50 50;${c.sway} 50 50;${-c.sway} 50 50`} dur={`${c.dur}s`} begin={`${-k * 1.3}s`} repeatCount="indefinite" />
            <g>
              <animate attributeName="opacity" values="0.35;0.95;0.55;1;0.35" dur={`${c.dur * 0.8}s`} begin={`${-k * 0.9}s`} repeatCount="indefinite" />
              <path d={d} fill="none" stroke={`url(#${id}-r${k})`} strokeWidth={c.w} opacity="0.45" />
              <path d={d} fill="none" stroke={`url(#${id}-r${k})`} strokeWidth={c.w} strokeDasharray="0.9 1.6" />
            </g>
          </g>
        );
      })}
      {/* the frost ring with light running round it */}
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="16 68" opacity="0.9">
        <animate attributeName="stroke-dashoffset" values="0;-339" dur="4.5s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e9fbff" strokeWidth="1.2" opacity="0.8" />
      {/* ice beads round the lower half */}
      {around(small ? 6 : 12, 58.5, 20).filter(([, y]) => y > 50).map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r="2.2" fill="#dff8ff" stroke="#7affd4" strokeWidth="0.6">
          <animate attributeName="opacity" values="0.5;1;0.5" dur={`${2 + (k % 3) * 0.5}s`} begin={`${-k * 0.3}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {!small && <Snow n={14} seed={5} />}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Polar star */
/** A ring of ice crystals turning slowly round the photo, the pole star blazing above with a slow glint,
 *  frost shards on a counter-turning ring, and fine diamond dust in the air. */
export function PolarStar({ id, small }: { id: string; small: boolean }) {
  const shards = small ? 8 : 12;
  const dust = useMemo(() => { const r = seeded(29); return Array.from({ length: small ? 6 : 16 }, () => { const [x, y] = P(r() * 360, 64 + r() * 24); return { x, y, s: 0.8 + r() * 1.6, d: 1.4 + r() * 2, b: r() * 3 }; }); }, [small]);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-ice`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#bfeaff" /><stop offset="1" stopColor="#5aa8ff" /></linearGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="62%" stopColor="#9fd8ff" stopOpacity="0" /><stop offset="76%" stopColor="#bfeaff" stopOpacity="0.55" /><stop offset="100%" stopColor="#5aa8ff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-star`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor="#e6f7ff" stopOpacity="0.9" /><stop offset="1" stopColor="#9fd8ff" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="80" fill={`url(#${id}-halo)`}><animate attributeName="opacity" values="0.55;1;0.55" dur="3.6s" repeatCount="indefinite" /></circle>
      {/* crystal spikes turning slowly */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="60s" repeatCount="indefinite" />
        {Array.from({ length: shards }, (_, k) => {
          const a = (k * 360) / shards;
          const long = k % 2 === 0;
          return (
            <g key={k} transform={`rotate(${a} 50 50)`}>
              <path d={`M50 ${long ? -22 : -12} L${long ? 54.5 : 53} -1 L50 3 L${long ? 45.5 : 47} -1 Z`} fill={`url(#${id}-ice)`} stroke="#e9fbff" strokeWidth="0.6" opacity={long ? 0.95 : 0.75} />
            </g>
          );
        })}
      </g>
      {/* frost shards on a counter-turning ring */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="360 50 50;0 50 50" dur="40s" repeatCount="indefinite" />
        {around(small ? 6 : 10, 66).map(([x, y], k) => (
          <g key={k} transform={`translate(${x} ${y}) rotate(${k * 36})`}><Flake s={small ? 4 : 3.4} /></g>
        ))}
      </g>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ice)`} strokeWidth="5.5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="1.5 5" opacity="0.8" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e9fbff" strokeWidth="1.2" />
      {/* the pole star above, breathing, with a slow glint turning through it */}
      <g transform="translate(50 -13)">
        <circle r="16" fill={`url(#${id}-star)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="2.8s" repeatCount="indefinite" /></circle>
        <g>
          <animateTransform attributeName="transform" type="scale" values="0.92;1.08;0.92" dur="2.8s" repeatCount="indefinite" />
          <path d="M0 -15 L2.6 -2.6 L15 0 L2.6 2.6 L0 15 L-2.6 2.6 L-15 0 L-2.6 -2.6 Z" fill="#ffffff" stroke="#9fd8ff" strokeWidth="0.6" />
          <path d="M0 -8 L1.4 -1.4 L8 0 L1.4 1.4 L0 8 L-1.4 1.4 L-8 0 L-1.4 -1.4 Z" fill="#e6f7ff" transform="rotate(45)" />
        </g>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0;360" dur="9s" repeatCount="indefinite" />
          <rect x="-0.6" y="-24" width="1.2" height="48" fill="#ffffff" opacity="0.55" />
        </g>
      </g>
      {dust.map((d, k) => <Twinkle key={k} x={d.x} y={d.y} s={d.s} dur={d.d} begin={d.b} c={k % 3 ? '#e6f7ff' : '#ffffff'} />)}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Snow fox */
/** A white fox curled round the bottom of the photo, its tail sweeping, ears over the top, snow falling. */
export function SnowFox({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-fur`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d8e8f6" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54.5" fill="none" stroke="#cfe6f7" strokeWidth="6" />
      <circle cx="50" cy="50" r="54.5" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2 4" opacity="0.8" />
      {/* ears */}
      {[-118, -62].map((a, k) => {
        const [x, y] = P(a, 55);
        return (
          <g key={k} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
            <g>
              <animateTransform attributeName="transform" type="rotate" values={`0 0 6;${k ? 7 : -7} 0 6;0 0 6`} dur="3.4s" begin={`${-k * 1.2}s`} repeatCount="indefinite" />
              <path d="M-12 6 L0 -20 L12 6 Z" fill={`url(#${id}-fur)`} stroke="#9fb8cf" strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M-6 4 L0 -10 L6 4 Z" fill="#ffc6d0" />
            </g>
          </g>
        );
      })}
      {/* the bushy tail curling up the left side, its white tip swishing */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-5 50 108;6 50 108;-5 50 108" dur="4.2s" repeatCount="indefinite" />
        <path d="M66 108 Q14 120 -4 78 Q-12 50 4 30" fill="none" stroke="#9fb8cf" strokeWidth="19" strokeLinecap="round" />
        <path d="M66 108 Q14 120 -4 78 Q-12 50 4 30" fill="none" stroke={`url(#${id}-fur)`} strokeWidth="16" strokeLinecap="round" />
        <path d="M-6 50 Q-9 38 4 30" fill="none" stroke="#ffffff" strokeWidth="16" strokeLinecap="round" />
        <path d="M60 110 Q20 116 4 86" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </g>
      {/* paws on the rim */}
      {[112, 68].map((a, k) => { const [x, y] = P(a, 57); return <ellipse key={k} cx={x} cy={y} rx="6.5" ry="4.5" fill="#ffffff" stroke="#9fb8cf" strokeWidth="1.2" />; })}
      {around(small ? 3 : 5, 68, -150).filter((_, k) => k !== 2).map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}><Flake s={3.2} c="#ffffff" /></g>)}
      {!small && <Snow n={8} seed={17} />}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Ice crown */
/** A crown of ice crystals on top of a frosted ring, the jewels glinting in turn. */
export function IceCrown({ id, small }: { id: string; small: boolean }) {
  const spikes = [-150, -130, -110, -90, -70, -50, -30];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-ice`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#7cc4ff" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54.5" fill="none" stroke={`url(#${id}-ice)`} strokeWidth="6" />
      <circle cx="50" cy="50" r="50.8" fill="none" stroke="#ffffff" strokeWidth="1.1" />
      {spikes.map((a, k) => {
        const h = a === -90 ? 30 : Math.abs(a + 90) === 20 ? 22 : 15;
        return (
          <g key={k} transform={`rotate(${a + 90} 50 50)`}>
            <path d={`M45.5 -2 L50 ${-2 - h} L54.5 -2 Z`} fill={`url(#${id}-ice)`} stroke="#e9fbff" strokeWidth="0.7" strokeLinejoin="round" />
            <circle cx="50" cy={-4 - h * 0.35} r={a === -90 ? 3.2 : 2} fill={k % 2 ? '#b48cff' : '#5ad8ff'}>
              <animate attributeName="opacity" values="0.45;1;0.45" dur="2.4s" begin={`${-k * 0.34}s`} repeatCount="indefinite" />
            </circle>
          </g>
        );
      })}
      {!small && around(8, 66, 10).filter(([, y]) => y > 40).map(([x, y], k) => <Twinkle key={k} x={x} y={y} s={2.6} dur={2.2} begin={k * 0.4} c="#e6f7ff" />)}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Frost fern */
/** Frost ferns growing along the ring like on a winter window, swaying a little, with a cold shimmer running round. */
export function FrostFern({ id, small }: { id: string; small: boolean }) {
  const fern = (k: number) => (
    <g>
      <path d="M0 0 Q4 -10 2 -22" fill="none" stroke="#e9fbff" strokeWidth="1.3" strokeLinecap="round" />
      {[4, 9, 14, 18].map((t, j) => (
        <g key={j}>
          <path d={`M${t * 0.12} ${-t} q${5 - j} -2 ${7 - j} -6`} fill="none" stroke="#cfefff" strokeWidth="0.9" strokeLinecap="round" />
          <path d={`M${t * 0.12} ${-t} q${-5 + j} -2 ${-7 + j} -6`} fill="none" stroke="#cfefff" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      ))}
      {k % 2 === 0 && <circle cx="2" cy="-23" r="1.4" fill="#ffffff" />}
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#bfeaff" /><stop offset="1" stopColor="#7affd4" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="4.5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="10 74" opacity="0.85">
        <animate attributeName="stroke-dashoffset" values="0;339" dur="6s" repeatCount="indefinite" />
      </circle>
      {around(small ? 8 : 14, 56).map(([x, y], k) => {
        const a = -90 + (k * 360) / (small ? 8 : 14);
        return (
          <g key={k} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
            <g>
              <animateTransform attributeName="transform" type="rotate" values={`-5;5;-5`} dur={`${3 + (k % 3) * 0.7}s`} begin={`${-k * 0.5}s`} repeatCount="indefinite" />
              <g transform={`scale(${k % 2 ? 0.8 : 1.05})`}>{fern(k)}</g>
            </g>
          </g>
        );
      })}
    </>
  );
}

/* ---------------------------------------------------------------- Epics: simple rings with one small motion each */
export function Glacier({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9fbff" /><stop offset="0.5" stopColor="#7cc4ff" /><stop offset="1" stopColor="#2a6fdb" /></linearGradient></defs>
      <polygon points={around(12, 58).map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke={`url(#${id}-g)`} strokeWidth="5" strokeLinejoin="round" />
      <circle cx="50" cy="50" r="51" fill="none" stroke="#e9fbff" strokeWidth="1.2" />
      <g><animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="14s" repeatCount="indefinite" /><circle cx="50" cy="-8" r="2.4" fill="#ffffff" /></g>
    </>
  );
}
export function Snowdrift({ small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#9fc4e6" strokeWidth="4" />
      {around(small ? 5 : 9, 56, -170).filter(([, y]) => y < 20).map(([x, y], k) => <ellipse key={k} cx={x} cy={y - 2} rx="9" ry="5" fill="#ffffff" stroke="#cfe6f7" strokeWidth="0.8" />)}
      <circle cx="50" cy="50" r="50.8" fill="none" stroke="#ffffff" strokeWidth="1" />
      {!small && <Snow n={6} seed={41} />}
    </>
  );
}
export function PineFrost({ small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#2f6b4f" strokeWidth="5" />
      {around(small ? 8 : 12, 55).map(([x, y], k) => {
        const a = -90 + (k * 360) / (small ? 8 : 12);
        return (
          <g key={k} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
            <path d="M0 -10 L5 0 L2 0 L6 6 L-6 6 L-2 0 L-5 0 Z" fill="#3f8a63" stroke="#e9fbff" strokeWidth="0.8" strokeLinejoin="round" />
            <circle cx="0" cy="-10" r="1.2" fill="#ffffff"><animate attributeName="opacity" values="0.3;1;0.3" dur="2.2s" begin={`${-k * 0.3}s`} repeatCount="indefinite" /></circle>
          </g>
        );
      })}
      <circle cx="50" cy="50" r="50.8" fill="none" stroke="#e9fbff" strokeWidth="1" />
    </>
  );
}
export function MidnightSky({ small }: { id: string; small: boolean }) {
  const stars = around(small ? 8 : 16, 56, -80);
  return (
    <>
      <circle cx="50" cy="50" r="55" fill="none" stroke="#141a3a" strokeWidth="9" />
      <circle cx="50" cy="50" r="59.5" fill="none" stroke="#5a6ab8" strokeWidth="0.8" />
      {stars.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k % 3 ? 0.9 : 1.6} fill="#ffffff"><animate attributeName="opacity" values="0.2;1;0.2" dur={`${1.6 + (k % 4) * 0.5}s`} begin={`${-k * 0.27}s`} repeatCount="indefinite" /></circle>)}
      <path d="M86 6 A10 10 0 1 0 96 20 A8 8 0 1 1 86 6 Z" fill="#fff4c8" />
    </>
  );
}
export function MintAurora({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5dffb0" /><stop offset="0.5" stopColor="#3fe6d0" /><stop offset="1" stopColor="#b48cff" /></linearGradient></defs>
      <g><animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="10s" repeatCount="indefinite" /><circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-m)`} strokeWidth="5.5" /></g>
      <circle cx="50" cy="50" r="50.8" fill="none" stroke="#e9fbff" strokeWidth="1" />
    </>
  );
}
