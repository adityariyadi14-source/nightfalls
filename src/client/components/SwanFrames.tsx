import { useMemo } from 'react';

/*
 * "Swan Lake Garden" (2-week frame banner, 31 December 2026 – 14 January 2027): a garden lake at dusk.
 * Mythicals (one at random on a won 50/50): Black Swan, Koi Pond, Sakura Storm.
 * Legendaries: Velvet Rose, Golden Feather, Jade Vine. Epics: Ivy Vine, Pearl String, Ocean Wave.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

const PETAL = 'M0 -4.2 C2.8 -4.2 4 -0.6 0 4.2 C-4 -0.6 -2.8 -4.2 0 -4.2 Z';
const FEATHER = 'M0 0 C-3 -6 -3 -16 0 -22 C3 -16 3 -6 0 0 Z';

/* ---------------------------------------------------------------- Mythical: Black Swan */
/** Two great black wings fold round the photo and beat slowly; the swan's neck curves over the top with its
 *  red beak; black feathers with a violet sheen drift down; a gold ring with a dark ribbon of light. */
function Wing({ side, n }: { side: 1 | -1; n: number }) {
  // rows of feathers along an arc down the side of the photo, longest at the top
  const rows = [
    { r: 62, len: 1, from: -60, to: 60, c: '#1a1424' },
    { r: 70, len: 1.25, from: -50, to: 50, c: '#0c0a12' },
    { r: 78, len: 1.45, from: -40, to: 35, c: '#06050a' }
  ];
  return (
    <>
      {rows.map((row, ri) => Array.from({ length: n }, (_, i) => {
        const a = row.from + ((row.to - row.from) * i) / (n - 1);
        const ang = side === 1 ? a : 180 - a;
        const [x, y] = P(ang, row.r - 8);
        const tilt = ang + 90 + side * 18;
        return (
          <g key={`${ri}-${i}`} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${row.len * (1.25 - Math.abs(a) / 160)})`}>
            <path d={FEATHER} fill={row.c} stroke="#5a3a7a" strokeWidth="0.4" />
            <path d="M0 -1 L0 -20" stroke="#8a6ab0" strokeWidth="0.3" opacity="0.6" />
          </g>
        );
      }))}
    </>
  );
}
export function BlackSwan({ id, small }: { id: string; small: boolean }) {
  const drift = useMemo(() => { const r = seeded(91); return Array.from({ length: small ? 2 : 5 }, () => ({ x: -30 + r() * 160, d: 8 + r() * 6, b: r() * 10, a: r() * 360 })); }, [small]);
  const n = small ? 5 : 8;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-dusk`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#2a1440" stopOpacity="0" /><stop offset="75%" stopColor="#4a2060" stopOpacity="0.6" /><stop offset="100%" stopColor="#100818" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c8" /><stop offset="0.5" stopColor="#c9953e" /><stop offset="1" stopColor="#6a4a18" /></linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b48cff" stopOpacity="0" /><stop offset="0.5" stopColor="#d9c6ff" stopOpacity="0.55" /><stop offset="1" stopColor="#b48cff" stopOpacity="0" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="92" fill={`url(#${id}-dusk)`} />
      {/* the wings, beating slowly from the shoulders */}
      {([1, -1] as const).map((side) => (
        <g key={side}>
          <animateTransform attributeName="transform" type="rotate" values={`0 50 0;${side * -7} 50 0;0 50 0`} dur="4.2s" repeatCount="indefinite" />
          <Wing side={side} n={n} />
        </g>
      ))}
      {/* the gold ring, a violet sheen sweeping round */}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#06050a" strokeWidth="7" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="3" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#d9c6ff" strokeWidth="2" strokeLinecap="round" strokeDasharray="14 325" opacity="0.8">
        <animate attributeName="stroke-dashoffset" values="0;-339" dur="5s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff0c8" strokeWidth="0.9" />
      {/* the neck curving over the top, the head bowing gently */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 70 2;-4 70 2;0 70 2" dur="4.2s" repeatCount="indefinite" />
        <path d="M70 4 C80 -10 78 -28 62 -32 C50 -35 40 -28 40 -18" fill="none" stroke="#06050a" strokeWidth="7" strokeLinecap="round" />
        <path d="M70 4 C80 -10 78 -28 62 -32 C50 -35 40 -28 40 -18" fill="none" stroke={`url(#${id}-sheen)`} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
        <path d="M40 -18 L30 -12 L39 -13 Z" fill="#d0142c" />
        <path d="M34 -14.6 L31 -12.6" stroke="#fff0c8" strokeWidth="0.8" />
        <circle cx="43.5" cy="-20.5" r="1.2" fill="#ff3a52" />
      </g>
      {/* black feathers drifting down */}
      {drift.map((f, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`${f.x} -40;${f.x + 10} 55;${f.x - 6} 150`} dur={`${f.d}s`} begin={`${-f.b}s`} repeatCount="indefinite" />
          <g transform={`rotate(${f.a}) scale(0.4)`}><path d={FEATHER} fill="#100a18" stroke="#8a6ab0" strokeWidth="0.8" /></g>
        </g>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Koi Pond */
/** The photo sits in a pond: ripples spread from it, two koi (red-white and gold) swim round it, lily pads float,
 *  and a pink lotus opens below. */
function Koi({ a, b }: { a: string; b: string }) {
  return (
    <g>
      <path d="M-11 0 C-9 -4.6 2 -5.4 8 -1.4 L15 -6 L13.4 0 L15 6 L8 1.4 C2 5.4 -9 4.6 -11 0 Z" fill={a} stroke="#7a2a10" strokeWidth="0.4" />
      <path d="M-4 -3.6 C-1 -1 1 -1 4 -3.4 M-3 3.4 C0 1.2 2 1.4 5 3" fill="none" stroke={b} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M-2 -4.4 L1 -8 L3 -4.6 Z M-2 4.4 L1 8 L3 4.6 Z" fill={a} opacity="0.75" />
      <circle cx="-8" cy="-1.6" r="0.8" fill="#1a0a04" />
    </g>
  );
}
export function KoiPond({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-water`} cx="50%" cy="50%" r="50%"><stop offset="52%" stopColor="#1a5a6a" stopOpacity="0" /><stop offset="64%" stopColor="#2a8a9a" stopOpacity="0.55" /><stop offset="88%" stopColor="#0e3a4a" stopOpacity="0.5" /><stop offset="100%" stopColor="#0e3a4a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-lotus`} cx="50%" cy="80%" r="80%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#ff8fb1" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="90" fill={`url(#${id}-water)`} />
      {/* ripples spreading out from the photo */}
      {[0, 1, 2].slice(0, small ? 2 : 3).map((k) => (
        <circle key={k} cx="50" cy="50" r="56" fill="none" stroke="#bff7ff" strokeWidth="0.8">
          <animate attributeName="r" values="55;90" dur="4.5s" begin={`${-k * 1.5}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0" dur="4.5s" begin={`${-k * 1.5}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {/* lily pads */}
      {[[-14, 26, 20], [116, 40, -30], [104, 104, 60], [-6, 96, 140]].slice(0, small ? 2 : 4).map(([x, y, r], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 0 L9 -3 A9.5 9.5 0 1 1 9 3 Z" fill="#3a9a5a" stroke="#1a5a2a" strokeWidth="0.6" />
          <path d="M0 0 L-6 -4 M0 0 L-7 2 M0 0 L-2 7" stroke="#6ac08a" strokeWidth="0.5" />
        </g>
      ))}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#bfe6e0" strokeWidth="3.4" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2 6" opacity="0.7" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e6fbff" strokeWidth="0.9" />
      {/* two koi circling: one each way round */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="360 50 50;0 50 50" dur="12s" repeatCount="indefinite" />
        <g transform="translate(50 -16)"><g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="0.9s" repeatCount="indefinite" /><Koi a="#ffffff" b="#e8402a" /></g></g>
      </g>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="15s" repeatCount="indefinite" />
        <g transform="translate(50 117)"><g><animateTransform attributeName="transform" type="rotate" values="6;-6;6" dur="1.1s" repeatCount="indefinite" /><Koi a="#ffb347" b="#fff3c4" /></g></g>
      </g>
      {/* the lotus opening below */}
      <g transform="translate(50 108)">
        <g>
          <animateTransform attributeName="transform" type="scale" values="0.9;1.05;0.9" dur="5s" repeatCount="indefinite" />
          {[-60, -30, 0, 30, 60].map((a) => <path key={a} d="M0 0 C-4 -5 -3 -13 0 -16 C3 -13 4 -5 0 0 Z" fill={`url(#${id}-lotus)`} stroke="#e86a9a" strokeWidth="0.4" transform={`rotate(${a})`} />)}
          <circle r="2.4" fill="#ffd36b" />
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Sakura Storm */
/** A storm of cherry petals whirls round the photo in two currents, a blossoming branch reaches over the top,
 *  and a pink ring with a white glint runs round. */
export function SakuraStorm({ id, small }: { id: string; small: boolean }) {
  const petals = useMemo(() => { const r = seeded(17); return Array.from({ length: small ? 12 : 30 }, (_, k) => ({ a: r() * 360, r: 58 + r() * 30, s: 0.7 + r() * 0.7, spin: 1.6 + r() * 2.5, c: k % 3 === 0 ? '#ffffff' : k % 3 === 1 ? '#ffc6dc' : '#ff9ac0', outer: k % 2 === 0 })); }, [small]);
  const blossoms = [[66, -14, 1.2], [80, -4, 1], [90, 10, 0.9], [56, -22, 0.85], [100, 24, 0.8]];
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#ffb3cf" stopOpacity="0" /><stop offset="74%" stopColor="#ffb3cf" stopOpacity="0.42" /><stop offset="100%" stopColor="#ff8fb1" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe3ee" /><stop offset="0.5" stopColor="#ff9ac0" /><stop offset="1" stopColor="#ffd1e3" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="86" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="4s" repeatCount="indefinite" /></circle>
      {/* two currents of petals, each petal tumbling as it goes */}
      {([true, false] as const).map((outer) => (
        <g key={String(outer)}>
          <animateTransform attributeName="transform" type="rotate" values={outer ? '0 50 50;360 50 50' : '360 50 50;0 50 50'} dur={outer ? '14s' : '10s'} repeatCount="indefinite" />
          {petals.filter((p) => p.outer === outer).map((p, k) => {
            const [x, y] = P(p.a, p.r);
            return (
              <g key={k} transform={`translate(${x} ${y}) scale(${p.s})`}>
                <g>
                  <animateTransform attributeName="transform" type="rotate" values="0;360" dur={`${p.spin}s`} repeatCount="indefinite" />
                  <path d={PETAL} fill={p.c} stroke="#e86a9a" strokeWidth="0.3" />
                </g>
              </g>
            );
          })}
        </g>
      ))}
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="4" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="10 329" opacity="0.9">
        <animate attributeName="stroke-dashoffset" values="0;-339" dur="4.5s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff0f6" strokeWidth="0.9" />
      {/* the branch over the top right, swaying */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 120 30;-3 120 30;0 120 30" dur="5s" repeatCount="indefinite" />
        <path d="M128 36 C112 20 92 2 70 -12 C62 -17 54 -20 46 -22" fill="none" stroke="#4a2a1a" strokeWidth="3" strokeLinecap="round" />
        <path d="M96 6 C100 -4 106 -10 112 -12 M78 -6 C76 -16 78 -22 84 -28" fill="none" stroke="#4a2a1a" strokeWidth="1.6" strokeLinecap="round" />
        {blossoms.concat(small ? [] : [[112, -12, 0.9], [84, -28, 0.8]]).map(([x, y, s], k) => (
          <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>
            {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 0 C-3 -2 -3 -6 0 -7 C3 -6 3 -2 0 0 Z" fill={k % 2 ? '#ffd1e3' : '#ffffff'} stroke="#ff9ac0" strokeWidth="0.4" transform={`rotate(${a})`} />)}
            <circle r="1.2" fill="#e8406a" />
          </g>
        ))}
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Velvet Rose */
export function VelvetRose({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-rose`} cx="45%" cy="40%" r="60%"><stop offset="0" stopColor="#ff5a6e" /><stop offset="0.7" stopColor="#a8102a" /><stop offset="1" stopColor="#5a0414" /></radialGradient>
      </defs>
      {/* a thorny vine round the photo */}
      <circle cx="50" cy="50" r="55" fill="none" stroke="#2a4a1a" strokeWidth="2.6" />
      {around(small ? 10 : 18, 55).map(([x, y], k) => <path key={k} d="M0 0 L3 -3 L1 1 Z" fill="#3a6a2a" transform={`translate(${x} ${y}) rotate(${k * 20})`} />)}
      {around(small ? 4 : 8, 57, -60).map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="4" ry="2" fill="#3a8a3a" transform={`rotate(${k * 45} ${x} ${y})`} />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffd1d8" strokeWidth="0.9" />
      {/* the rose at the bottom, breathing */}
      <g transform="translate(50 108)">
        <g>
          <animateTransform attributeName="transform" type="scale" values="1;1.06;1" dur="4s" repeatCount="indefinite" />
          <circle r="11" fill={`url(#${id}-rose)`} />
          <path d="M-8 2 C-8 -8 8 -8 8 2 M-5 -1 C-4 -6 4 -6 5 -1 M-3 -3 C-1 -5 2 -5 3 -2" fill="none" stroke="#5a0414" strokeWidth="0.9" />
          <path d="M-11 0 C-14 6 -8 12 0 11 C8 12 14 6 11 0" fill="none" stroke="#7a0a1e" strokeWidth="1.2" />
        </g>
        <path d="M-10 8 C-18 10 -24 6 -26 0 C-20 0 -14 2 -10 8 Z M10 8 C18 10 24 6 26 0 C20 0 14 2 10 8 Z" fill="#3a8a3a" />
      </g>
      {/* one petal falling */}
      {!small && (
        <g>
          <animateTransform attributeName="transform" type="translate" values="58 112;66 128;56 146" dur="6s" repeatCount="indefinite" />
          <path d={PETAL} fill="#c8142e" opacity="0.9" />
        </g>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Golden Feather */
export function GoldenFeather({ id, small }: { id: string; small: boolean }) {
  const n = small ? 14 : 24;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#8a5a18" /><stop offset="0.5" stopColor="#f2c14e" /><stop offset="1" stopColor="#fff3c4" /></linearGradient>
      </defs>
      {around(n, 54).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${(k * 360) / n + 60}) scale(0.55)`}>
          <path d={FEATHER} fill={`url(#${id}-gold)`} stroke="#8a5a18" strokeWidth="0.6" />
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff3c4" strokeWidth="1.2" />
      <circle cx="50" cy="50" r="57" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="8 350" opacity="0.85">
        <animate attributeName="stroke-dashoffset" values="0;-358" dur="4s" repeatCount="indefinite" />
      </circle>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Jade Vine */
export function JadeVine({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-jade`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bff7e6" /><stop offset="1" stopColor="#2ac0a0" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#2a5a3a" strokeWidth="2.4" />
      {around(small ? 8 : 14, 54).map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="4.4" ry="2.2" fill="#3a8a4a" transform={`rotate(${k * 26 + 30} ${x} ${y})`} />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#d8fff0" strokeWidth="0.9" />
      {/* jade flower clusters hanging from the top, swaying */}
      {[[18, -2, 1], [50, -6, 1.2], [82, -2, 1]].map(([x, y, s], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur={`${3 + k * 0.6}s`} repeatCount="indefinite" />
            <line x1="0" y1="0" x2="0" y2={-10 * Number(s)} stroke="#2a5a3a" strokeWidth="1" />
            {[0, 1, 2, 3].slice(0, small ? 3 : 4).map((i) => <path key={i} d="M0 0 C-2.4 -2 -2.4 -6 0 -8 C1 -5 1 -2 0 0 Z" fill={`url(#${id}-jade)`} transform={`translate(${(i % 2 ? 2.4 : -2.4) * Number(s)} ${(i * 5 - 12) * Number(s)}) rotate(${i % 2 ? 150 : 210}) scale(${Number(s)})`} />)}
          </g>
        </g>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
export function IvyVine({ small }: { id: string; small: boolean }) {
  const n = small ? 12 : 22;
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#3a5a2a" strokeWidth="1.6" />
      {around(n, 54).map(([x, y], k) => (
        <path key={k} d="M0 0 L-3 -2 L-2.4 -5 L0 -3.6 L2.4 -5 L3 -2 Z" fill={k % 2 ? '#4a9a3a' : '#2a7a2a'} transform={`translate(${x} ${y}) rotate(${(k * 360) / n + (k % 2 ? 60 : -60)}) scale(1.4)`} />
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e0f5d8" strokeWidth="0.9" />
    </>
  );
}

export function PearlString({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs><radialGradient id={`${id}-p`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#f4eee6" /><stop offset="1" stopColor="#c8b8a8" /></radialGradient></defs>
      {around(small ? 20 : 34, 54).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.7" fill={`url(#${id}-p)`} />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="0.9" />
    </>
  );
}

export function OceanWave({ id }: { id: string; small: boolean }) {
  const wave = Array.from({ length: 24 }, (_, i) => { const a = (i * 360) / 24 - 90; const [x0, y0] = P(a, 54); const [cx, cy] = P(a + 7.5, 60); const [x1, y1] = P(a + 15, 54); return `${i ? '' : `M${x0} ${y0} `}Q${cx} ${cy} ${x1} ${y1}`; }).join(' ');
  return (
    <>
      <defs><linearGradient id={`${id}-sea`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#bff7ff" /><stop offset="1" stopColor="#2a7ab0" /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#1a5a8a" strokeWidth="3" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;15 50 50" dur="3s" repeatCount="indefinite" />
        <path d={wave} fill="none" stroke={`url(#${id}-sea)`} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e6fbff" strokeWidth="0.9" />
    </>
  );
}
