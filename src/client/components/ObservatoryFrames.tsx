import { useMemo } from 'react';

/*
 * "Starlit Observatory" (the first 2-week frame banner, 17–31 December 2026): brass, deep navy and nebula light.
 * Mythicals: Nebula Bloom, Clockwork Moon, Comet Crown. Legendaries: Comet Tail, Starfall Ring, Moonlit Lace.
 * Epics: Starlit Dots, Moonstone, Smoke Ring.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }
/** an arc of the circle round the photo, from angle a0 to a1 (degrees, 0 = right, -90 = top) */
function arc(r: number, a0: number, a1: number) {
  const [x0, y0] = P(a0, r);
  const [x1, y1] = P(a1, r);
  return `M${x0} ${y0} A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x1} ${y1}`;
}

function Twinkle({ x, y, s, c = '#ffffff', dur = 2, begin = 0 }: { x: number; y: number; s: number; c?: string; dur?: number; begin?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g>
        <animateTransform attributeName="transform" type="scale" values="0.15;1;0.15" dur={`${dur}s`} begin={`${-begin}s`} repeatCount="indefinite" />
        <path d={`M0 ${-s} Q${s * 0.16} ${-s * 0.16} ${s} 0 Q${s * 0.16} ${s * 0.16} 0 ${s} Q${-s * 0.16} ${s * 0.16} ${-s} 0 Q${-s * 0.16} ${-s * 0.16} 0 ${-s} Z`} fill={c} />
      </g>
    </g>
  );
}

/** a few twinkling stars scattered round the frame */
function Stars({ n, seed, r0 = 62, r1 = 90, c = ['#ffffff', '#cfe0ff'] }: { n: number; seed: number; r0?: number; r1?: number; c?: string[] }) {
  const stars = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => { const [x, y] = P(r() * 360, r0 + r() * (r1 - r0)); return { x, y, s: 0.9 + r() * 1.8, d: 1.5 + r() * 2.2, b: r() * 3 }; }); }, [n, seed, r0, r1]);
  return <>{stars.map((s, k) => <Twinkle key={k} x={s.x} y={s.y} s={s.s} dur={s.d} begin={s.b} c={c[k % c.length]} />)}</>;
}

/** a comet whose head rides the circle of radius r at the top (angle -90), its tail trailing back `len` degrees */
function Comet({ id, r, len, head = 2.6, col = '#bfe6ff', core = '#ffffff', w = 3.2 }: { id: string; r: number; len: number; head?: number; col?: string; core?: string; w?: number }) {
  const segs = 7;
  return (
    <>
      {Array.from({ length: segs }, (_, i) => {
        const a1 = -90 - (i * len) / segs;
        const a0 = -90 - ((i + 1) * len) / segs;
        const f = 1 - i / segs;
        return <path key={i} d={arc(r, a0, a1)} fill="none" stroke={col} strokeWidth={w * f} strokeLinecap="round" opacity={0.85 * f * f} />;
      })}
      <circle cx={50} cy={50 - r} r={head * 2.6} fill={`url(#${id}-chalo)`} />
      <circle cx={50} cy={50 - r} r={head} fill={core} />
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Nebula Bloom */
/** Clouds of rose, violet and teal nebula turning slowly round the photo; star-flowers open and close in them;
 *  a violet ring with a pulse of light running round. */
export function NebulaBloom({ id, small }: { id: string; small: boolean }) {
  const clouds = [
    { a: -120, r: 70, s: 34, c: '#ff6fb5' }, { a: -40, r: 72, s: 30, c: '#8a5cff' }, { a: 40, r: 70, s: 32, c: '#3fe6d0' },
    { a: 130, r: 72, s: 30, c: '#b06bff' }, { a: 200, r: 70, s: 28, c: '#ff8fd1' }
  ];
  const blooms = useMemo(() => { const r = seeded(41); return Array.from({ length: small ? 4 : 9 }, (_, k) => { const [x, y] = P(k * (360 / (small ? 4 : 9)) + r() * 20, 64 + r() * 20); return { x, y, s: 3 + r() * 3, d: 3 + r() * 2.5, b: r() * 5, c: ['#ffd1ec', '#d9c6ff', '#bff7ef'][k % 3] }; }); }, [small]);
  return (
    <>
      <defs>
        {clouds.map((c, k) => (
          <radialGradient key={k} id={`${id}-c${k}`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={c.c} stopOpacity="0.75" /><stop offset="0.55" stopColor={c.c} stopOpacity="0.28" /><stop offset="1" stopColor={c.c} stopOpacity="0" /></radialGradient>
        ))}
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff9ad5" /><stop offset="0.5" stopColor="#a77bff" /><stop offset="1" stopColor="#5fe8d8" /></linearGradient>
      </defs>
      {/* the nebula, two layers turning opposite ways */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="60s" repeatCount="indefinite" />
        {clouds.map((c, k) => { const [x, y] = P(c.a, c.r); return <ellipse key={k} cx={x} cy={y} rx={c.s} ry={c.s * 0.7} transform={`rotate(${c.a + 90} ${x} ${y})`} fill={`url(#${id}-c${k})`} />; })}
      </g>
      {!small && (
        <g>
          <animateTransform attributeName="transform" type="rotate" values="360 50 50;0 50 50" dur="80s" repeatCount="indefinite" />
          {clouds.map((c, k) => { const [x, y] = P(c.a + 36, c.r + 8); return <ellipse key={k} cx={x} cy={y} rx={c.s * 0.7} ry={c.s * 0.45} transform={`rotate(${c.a + 126} ${x} ${y})`} fill={`url(#${id}-c${(k + 2) % clouds.length})`} opacity="0.8" />; })}
        </g>
      )}
      {/* star-flowers: five petals opening, holding, closing */}
      {blooms.map((b, k) => (
        <g key={k} transform={`translate(${b.x} ${b.y})`}>
          <g>
            <animateTransform attributeName="transform" type="scale" values="0;1;1;0;0" keyTimes="0;0.25;0.6;0.85;1" dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy={-b.s * 0.55} rx={b.s * 0.32} ry={b.s * 0.6} fill={b.c} opacity="0.9" transform={`rotate(${a})`} />)}
            <circle r={b.s * 0.28} fill="#ffffff" />
          </g>
        </g>
      ))}
      <Stars n={small ? 4 : 12} seed={43} />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="4.5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="12 327" opacity="0.9">
        <animate attributeName="stroke-dashoffset" values="0;-339" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe3f4" strokeWidth="1" opacity="0.85" />
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Clockwork Moon */
function gearPath(n: number, R: number, r: number) {
  const step = (Math.PI * 2) / n;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = i * step;
    for (const [rad, f] of [[r, 0], [R, 0.18], [R, 0.42], [r, 0.6]] as const) pts.push(`${(Math.cos(t + step * f) * rad).toFixed(2)} ${(Math.sin(t + step * f) * rad).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

/** A brass orrery round the photo: gears turning against each other, a crescent moon glowing above,
 *  a little planet riding the outer track, the ring ticking like a clock. */
export function ClockworkMoon({ id, small }: { id: string; small: boolean }) {
  const gears = [
    { x: -6, y: 86, n: 12, R: 17, r: 14, dur: 14, rev: false },
    { x: 106, y: 86, n: 10, R: 14, r: 11.5, dur: 11.6, rev: true },
    { x: 12, y: 118, n: 8, R: 10, r: 8, dur: 8.6, rev: true },
    { x: 92, y: 120, n: 8, R: 9, r: 7.2, dur: 8, rev: false }
  ];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe6a8" /><stop offset="0.45" stopColor="#c9953e" /><stop offset="1" stopColor="#7a5418" /></linearGradient>
        <radialGradient id={`${id}-moon`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fffbea" /><stop offset="0.7" stopColor="#ffe8a8" /><stop offset="1" stopColor="#e2b85a" /></radialGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="0.3" stopColor="#fff2c2" stopOpacity="0.7" /><stop offset="1" stopColor="#ffd36b" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-planet`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#d8f0ff" /><stop offset="0.6" stopColor="#5a8cff" /><stop offset="1" stopColor="#1a2a6a" /></radialGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#1a2a6a" stopOpacity="0" /><stop offset="75%" stopColor="#2a3a8a" stopOpacity="0.55" /><stop offset="100%" stopColor="#0a1030" stopOpacity="0" /></radialGradient>
        <mask id={`${id}-cres`}><rect x="-40" y="-40" width="80" height="80" fill="#fff" /><circle cx="6" cy="-4" r="11" fill="#000" /></mask>
      </defs>
      <circle cx="50" cy="50" r="90" fill={`url(#${id}-glow)`} />
      {/* the gears, meshing */}
      {gears.slice(0, small ? 2 : 4).map((g, k) => (
        <g key={k} transform={`translate(${g.x} ${g.y})`}>
          <g>
            <animateTransform attributeName="transform" type="rotate" values={g.rev ? '360;0' : '0;360'} dur={`${g.dur}s`} repeatCount="indefinite" />
            <path d={gearPath(g.n, g.R, g.r)} fill={`url(#${id}-brass)`} stroke="#5a3a0c" strokeWidth="0.6" />
            <circle r={g.r * 0.62} fill="#1a1630" stroke="#e8c770" strokeWidth="0.8" />
            {[0, 1, 2, 3].map((s) => <rect key={s} x="-0.8" y={-g.r * 0.6} width="1.6" height={g.r * 1.2} fill={`url(#${id}-brass)`} transform={`rotate(${s * 45})`} />)}
            <circle r={g.r * 0.18} fill="#e8c770" />
          </g>
        </g>
      ))}
      {/* the outer orrery track and its little planet */}
      <circle cx="50" cy="50" r="68" fill="none" stroke="#c9953e" strokeWidth="0.8" strokeDasharray="1 3" opacity="0.8" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="16s" repeatCount="indefinite" />
        <circle cx="118" cy="50" r="4.2" fill={`url(#${id}-planet)`} />
        <ellipse cx="118" cy="50" rx="7.5" ry="2" fill="none" stroke="#bfe0ff" strokeWidth="0.7" transform="rotate(-20 118 50)" />
      </g>
      {/* the brass clock ring with its ticks */}
      <circle cx="50" cy="50" r="55" fill="none" stroke="#5a3a0c" strokeWidth="8" opacity="0.5" />
      <circle cx="50" cy="50" r="54.5" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="6" />
      {around(small ? 12 : 24, 54.5).map(([x, y], k) => (
        <line key={k} x1={x} y1={y} x2={50 + (x - 50) * (k % 2 ? 1.04 : 1.07)} y2={50 + (y - 50) * (k % 2 ? 1.04 : 1.07)} stroke="#3a2608" strokeWidth={k % 2 ? 0.6 : 1.1} />
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe6a8" strokeWidth="1.1" />
      {/* a tick-tock hand riding the ring */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;30 50 50;30 50 50;60 50 50;60 50 50;90 50 50;90 50 50;120 50 50;120 50 50;150 50 50;150 50 50;180 50 50;180 50 50;210 50 50;210 50 50;240 50 50;240 50 50;270 50 50;270 50 50;300 50 50;300 50 50;330 50 50;330 50 50;360 50 50" dur="12s" repeatCount="indefinite" />
        <path d="M50 -11 L52 -3 L50 -0.5 L48 -3 Z" fill="#fff3c4" stroke="#7a5418" strokeWidth="0.4" />
      </g>
      {/* the crescent moon above */}
      <g transform="translate(50 -16)">
        <circle r="17" fill={`url(#${id}-halo)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="4s" repeatCount="indefinite" /></circle>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-8;8;-8" dur="6s" repeatCount="indefinite" />
          <circle r="11" fill={`url(#${id}-moon)`} mask={`url(#${id}-cres)`} />
          <circle cx="-5" cy="3" r="1.3" fill="#e2b85a" opacity="0.6" />
          <circle cx="-3" cy="-5" r="0.9" fill="#e2b85a" opacity="0.6" />
        </g>
      </g>
      <Stars n={small ? 3 : 9} seed={51} c={['#fff3c4', '#ffffff']} />
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Comet Crown */
/** A crown of five comets rising over the photo, their tails flickering upward; one more comet circling the
 *  photo with a long tail; a silver-blue ring and star dust. */
export function CometCrown({ id, small }: { id: string; small: boolean }) {
  const crown = [-150, -120, -90, -60, -30];
  return (
    <>
      <defs>
        <radialGradient id={`${id}-chalo`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.9" /><stop offset="0.4" stopColor="#bfe6ff" stopOpacity="0.5" /><stop offset="1" stopColor="#7fb6ff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-tail`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor="#9fd8ff" stopOpacity="0.8" /><stop offset="1" stopColor="#8a7dff" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9f6ff" /><stop offset="0.5" stopColor="#7fb6ff" /><stop offset="1" stopColor="#b9a6ff" /></linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="40%" r="55%"><stop offset="55%" stopColor="#5a8cff" stopOpacity="0" /><stop offset="76%" stopColor="#7fb6ff" stopOpacity="0.4" /><stop offset="100%" stopColor="#8a7dff" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="86" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="4.4s" repeatCount="indefinite" /></circle>
      {/* the crown: comets standing on the ring, tails streaming up and out */}
      {crown.map((a, k) => {
        const [x, y] = P(a, 57);
        const h = k === 2 ? 34 : k === 1 || k === 3 ? 27 : 20;
        return (
          <g key={k} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
            <g>
              <animateTransform attributeName="transform" type="scale" values="1 0.8;1 1.12;1 0.86;1 1;1 0.8" dur={`${1.6 + k * 0.23}s`} repeatCount="indefinite" />
              <path d={`M-3.2 0 Q-2 ${-h * 0.6} 0 ${-h} Q2 ${-h * 0.6} 3.2 0 Z`} fill={`url(#${id}-tail)`} />
            </g>
            <circle r="5.2" fill={`url(#${id}-chalo)`} />
            <circle r={k === 2 ? 2.8 : 2.1} fill="#ffffff" />
          </g>
        );
      })}
      {/* one comet circling the photo */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="7s" repeatCount="indefinite" />
        <Comet id={id} r={70} len={small ? 70 : 110} head={2.2} />
      </g>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="4.5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="1.2 4" opacity="0.9" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e9f6ff" strokeWidth="1" />
      <Stars n={small ? 4 : 12} seed={61} c={['#ffffff', '#cfe6ff', '#d9ccff']} />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Comet Tail */
export function CometTail({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-chalo`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.9" /><stop offset="0.4" stopColor="#ffe3a8" stopOpacity="0.5" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="54.5" fill="none" stroke="#2a3366" strokeWidth="6" />
      <circle cx="50" cy="50" r="54.5" fill="none" stroke="#9fb6ff" strokeWidth="1" opacity="0.7" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#dfe8ff" strokeWidth="1" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="6s" repeatCount="indefinite" />
        <Comet id={id} r={62} len={small ? 80 : 130} head={2.6} col="#ffe3a8" core="#fffbe6" w={3.6} />
      </g>
      {!small && <Stars n={6} seed={71} r0={66} r1={84} />}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Starfall Ring */
export function StarfallRing({ id, small }: { id: string; small: boolean }) {
  const falls = useMemo(() => { const r = seeded(81); return Array.from({ length: small ? 3 : 6 }, () => ({ x: -30 + r() * 150, y: -40 + r() * 60, d: 2.6 + r() * 2.4, b: r() * 5 })); }, [small]);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-streak`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.5" stopColor="#b9c8ff" /><stop offset="1" stopColor="#7f6bff" /></linearGradient>
      </defs>
      {/* shooting stars streaking down to the right, now and then */}
      {falls.map((f, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`${f.x} ${f.y};${f.x + 46} ${f.y + 34};${f.x + 46} ${f.y + 34}`} keyTimes="0;0.3;1" dur={`${f.d}s`} begin={`${-f.b}s`} repeatCount="indefinite" />
          <g>
            <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.08;0.3;1" dur={`${f.d}s`} begin={`${-f.b}s`} repeatCount="indefinite" />
            <g transform="rotate(36)">
              <rect x="-18" y="-0.6" width="18" height="1.2" rx="0.6" fill={`url(#${id}-streak)`} />
              <circle r="1.3" fill="#ffffff" />
            </g>
          </g>
        </g>
      ))}
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="4.5" />
      {around(small ? 8 : 16, 54).map(([x, y], k) => <Twinkle key={k} x={x} y={y} s={k % 2 ? 1.6 : 2.6} dur={1.6 + (k % 4) * 0.5} begin={k * 0.3} c={k % 3 ? '#ffffff' : '#fff3c4'} />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#eef0ff" strokeWidth="1" />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Moonlit Lace */
/** White lace scallops round the photo, the eight phases of the moon set in it, silver light drifting round. */
export function MoonlitLace({ id, small }: { id: string; small: boolean }) {
  const scallops = small ? 16 : 24;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#dfe8ff" stopOpacity="0" /><stop offset="72%" stopColor="#dfe8ff" stopOpacity="0.4" /><stop offset="100%" stopColor="#9fb6ff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-moon`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d6def5" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="80" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="5s" repeatCount="indefinite" /></circle>
      {/* scalloped lace edge */}
      {around(scallops, 60).map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={small ? 7.2 : 5.2} fill="#f5f7ff" stroke="#c9d3f0" strokeWidth="0.6" />
          <circle cx={x} cy={y} r={small ? 2.8 : 2} fill="none" stroke="#c9d3f0" strokeWidth="0.5" />
        </g>
      ))}
      <circle cx="50" cy="50" r="55.5" fill="none" stroke="#f5f7ff" strokeWidth="10" />
      <circle cx="50" cy="50" r="55.5" fill="none" stroke="#c9d3f0" strokeWidth="0.5" strokeDasharray="1.4 1.8" />
      {/* the eight phases of the moon set into the lace */}
      {!small && around(8, 66).map(([x, y], k) => {
        // the lit disc slides across the dark one: new (k 0) .. full (k 4) .. waning
        const off = 9.2 * (1 - (2 * k) / 8);
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <circle r="4.6" fill="#2a3366" />
            <clipPath id={`${id}-ph${k}`}><circle r="4.6" /></clipPath>
            <g clipPath={`url(#${id}-ph${k})`}><circle cx={off} r="4.6" fill={`url(#${id}-moon)`} /></g>
            <circle r="4.6" fill="none" stroke="#e9eeff" strokeWidth="0.6" />
          </g>
        );
      })}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#b9c6ea" strokeWidth="1.1" />
      {/* silver light drifting round */}
      <circle cx="50" cy="50" r="55" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeDasharray="10 336" opacity="0.9">
        <animate attributeName="stroke-dashoffset" values="0;-346" dur="6s" repeatCount="indefinite" />
      </circle>
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
export function StarlitDots({ small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54.5" fill="none" stroke="#1c2350" strokeWidth="7" />
      {around(small ? 10 : 20, 54.5).map(([x, y], k) => <Twinkle key={k} x={x} y={y} s={k % 2 ? 1.3 : 2.1} dur={1.8 + (k % 5) * 0.4} begin={k * 0.37} c={k % 4 ? '#ffffff' : '#ffe9a8'} />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#8fa2ff" strokeWidth="1" />
    </>
  );
}

export function Moonstone({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-opal`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2f6ff" /><stop offset="0.3" stopColor="#bfd6ff" /><stop offset="0.55" stopColor="#f4e6ff" /><stop offset="0.8" stopColor="#c6f2ff" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-opal)`} strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#9fd8ff" strokeWidth="6" opacity="0.4" strokeDasharray="20 320">
        <animate attributeName="stroke-dashoffset" values="0;-340" dur="7s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="1" />
    </>
  );
}

export function SmokeRing({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-puff`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#c8c0e0" stopOpacity="0.6" /><stop offset="1" stopColor="#8a7fb0" stopOpacity="0" /></radialGradient>
      </defs>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="24s" repeatCount="indefinite" />
        {around(small ? 6 : 10, 58).map(([x, y], k) => <circle key={k} cx={x} cy={y} r={9 + (k % 3) * 2} fill={`url(#${id}-puff)`} />)}
      </g>
      <circle cx="50" cy="50" r="53.5" fill="none" stroke="#a89cc8" strokeWidth="3" opacity="0.8" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e6e0f5" strokeWidth="1" />
    </>
  );
}
