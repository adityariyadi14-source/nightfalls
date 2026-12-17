import { useMemo } from 'react';

/*
 * "Abyss" (21-day frame banner, 17 December 2026 – 7 January 2027): the deep sea, glowing in the dark.
 * Mythicals (pick one): Jellyfish Queen, Anglerfish. Legendaries: Bioluminescent, Sunken Pearl, Kraken Arm.
 * Epics: Bubble Ring, Coral, Deep Blue.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

/** bubbles rising past the frame */
function Bubbles({ n, seed, x0 = -30, x1 = 130, c = '#bff7ff' }: { n: number; seed: number; x0?: number; x1?: number; c?: string }) {
  const bs = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: x0 + r() * (x1 - x0), s: 0.8 + r() * 2.2, d: 5 + r() * 5, b: r() * 10, sway: 2 + r() * 5 })); }, [n, seed, x0, x1]);
  return (
    <>
      {bs.map((b, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`0 150;${b.sway} 55;${-b.sway} -40`} dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
          <circle cx={b.x} cy="0" r={b.s} fill="rgba(191,247,255,0.12)" stroke={c} strokeWidth="0.5" />
          <circle cx={b.x - b.s * 0.35} cy={-b.s * 0.35} r={b.s * 0.25} fill="#ffffff" opacity="0.8" />
        </g>
      ))}
    </>
  );
}

/** plankton: tiny lights drifting and blinking in the dark */
function Plankton({ n, seed, c = ['#7affe6', '#bff7ff', '#ff9ae6'] }: { n: number; seed: number; c?: string[] }) {
  const ps = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => { const [x, y] = P(r() * 360, 60 + r() * 32); return { x, y, s: 0.5 + r() * 1.1, d: 1.6 + r() * 2.4, b: r() * 4 }; }); }, [n, seed]);
  return (
    <>
      {ps.map((p, k) => (
        <circle key={k} cx={p.x} cy={p.y} r={p.s} fill={c[k % c.length]}>
          <animate attributeName="opacity" values="0.15;1;0.15" dur={`${p.d}s`} begin={`${-p.b}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Jellyfish Queen */
/** A great glowing jellyfish crowns the photo: its bell breathes, frilled arms and long tentacles stream down
 *  both sides, little jellies drift up, plankton blink, and a glass ring holds the photo with light pulsing round. */
const TENTACLES = [
  { a: 'M24 -2 C10 20 -6 34 -4 62 C-2 84 -12 100 -8 124', b: 'M24 -2 C6 18 -12 38 -8 64 C-4 86 -4 104 -14 126', w: 1.6, c: '#ff9ae6', d: 5.4 },
  { a: 'M30 0 C20 24 4 40 6 70 C8 92 0 108 4 132', b: 'M30 0 C16 22 0 44 2 72 C4 94 8 112 -2 134', w: 1.2, c: '#c9a8ff', d: 6.2 },
  { a: 'M76 -2 C90 20 106 34 104 62 C102 84 112 100 108 124', b: 'M76 -2 C94 18 112 38 108 64 C104 86 104 104 114 126', w: 1.6, c: '#ff9ae6', d: 5.8 },
  { a: 'M70 0 C80 24 96 40 94 70 C92 92 100 108 96 132', b: 'M70 0 C84 22 100 44 98 72 C96 94 92 112 102 134', w: 1.2, c: '#c9a8ff', d: 6.6 },
  { a: 'M22 0 C12 10 2 16 -6 30', b: 'M22 0 C10 8 -2 18 -10 32', w: 2.6, c: '#ffd1f0', d: 4.4 },
  { a: 'M78 0 C88 10 98 16 106 30', b: 'M78 0 C90 8 102 18 110 32', w: 2.6, c: '#ffd1f0', d: 4.8 }
];
function Jelly({ id, s, c }: { id: string; s: number; c: string }) {
  return (
    <g transform={`scale(${s})`}>
      <path d="M-6 0 C-6 -8 6 -8 6 0 Q4 1.5 2 0 Q0 1.5 -2 0 Q-4 1.5 -6 0 Z" fill={`url(#${id}-bab)`} stroke={c} strokeWidth="0.4" />
      <path d="M-3 0.5 Q-4 5 -3 9 M0 0.8 Q1 5 0 10 M3 0.5 Q4 5 3 9" fill="none" stroke={c} strokeWidth="0.5" opacity="0.8" />
    </g>
  );
}
export function JellyfishQueen({ id, small }: { id: string; small: boolean }) {
  const babies = useMemo(() => { const r = seeded(13); return Array.from({ length: small ? 2 : 5 }, (_, k) => ({ x: k % 2 ? 110 + r() * 20 : -14 - r() * 18, s: 0.7 + r() * 0.6, d: 9 + r() * 6, b: r() * 12, c: ['#7affe6', '#ff9ae6', '#c9a8ff'][k % 3] })); }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-deep`} cx="50%" cy="40%" r="55%"><stop offset="50%" stopColor="#0a1a3a" stopOpacity="0" /><stop offset="72%" stopColor="#123a6a" stopOpacity="0.65" /><stop offset="100%" stopColor="#040a1a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-bell`} cx="50%" cy="85%" r="85%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.95" /><stop offset="0.3" stopColor="#ffc6ef" stopOpacity="0.85" /><stop offset="0.7" stopColor="#b48cff" stopOpacity="0.7" /><stop offset="1" stopColor="#5a3ad0" stopOpacity="0.55" /></radialGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="0.25" stopColor="#ffb3ec" stopOpacity="0.7" /><stop offset="1" stopColor="#8a5cff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-bab`} cx="50%" cy="80%" r="80%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.9" /><stop offset="1" stopColor="#7affe6" stopOpacity="0.35" /></radialGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#bff7ff" /><stop offset="0.5" stopColor="#7a9cff" /><stop offset="1" stopColor="#ff9ae6" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-deep)`} />
      <Plankton n={small ? 6 : 18} seed={17} />
      {/* little jellies rising */}
      {babies.map((b, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`${b.x} 150;${b.x + 6} 50;${b.x - 4} -40`} dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
          <Jelly id={id} s={b.s} c={b.c} />
        </g>
      ))}
      {/* tentacles and frilled arms streaming down both sides */}
      {TENTACLES.slice(0, small ? 4 : 6).map((tt, k) => (
        <path key={k} d={tt.a} fill="none" stroke={tt.c} strokeWidth={tt.w} strokeLinecap="round" opacity="0.85" strokeDasharray={k >= 4 ? '3 1.6' : undefined}>
          <animate attributeName="d" values={`${tt.a};${tt.b};${tt.a}`} dur={`${tt.d}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* the glass ring, light pulsing round it */}
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-glass)`} strokeWidth="4" opacity="0.9" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="6 30" opacity="0.8">
        <animate attributeName="stroke-dashoffset" values="0;-36" dur="1.8s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e6fbff" strokeWidth="1" />
      {/* the bell, breathing */}
      <g transform="translate(50 -10)">
        <circle r="34" fill={`url(#${id}-halo)`}><animate attributeName="opacity" values="0.55;1;0.55" dur="2.6s" repeatCount="indefinite" /></circle>
        <g>
          <animateTransform attributeName="transform" type="scale" values="1 1;1.07 0.88;1 1" keyTimes="0;0.35;1" dur="2.6s" repeatCount="indefinite" />
          <path d="M-30 8 C-30 -30 30 -30 30 8 Q27 12 24 8 Q21 12 18 8 Q15 12 12 8 Q9 12 6 8 Q3 12 0 8 Q-3 12 -6 8 Q-9 12 -12 8 Q-15 12 -18 8 Q-21 12 -24 8 Q-27 12 -30 8 Z" fill={`url(#${id}-bell)`} stroke="#ffe3f8" strokeWidth="0.8" />
          {/* the bell's ribs and glowing gonads */}
          {[-20, -10, 0, 10, 20].map((x, k) => <path key={k} d={`M${x * 0.4} -18 Q${x * 0.8} -4 ${x} 8`} fill="none" stroke="#ffffff" strokeWidth="0.5" opacity="0.55" />)}
          {[-10, 0, 10].map((x, k) => (
            <ellipse key={k} cx={x} cy="-4" rx="4" ry="2.6" fill="#ff6fd0" opacity="0.7">
              <animate attributeName="opacity" values="0.4;0.95;0.4" dur="2.6s" begin={`${-k * 0.4}s`} repeatCount="indefinite" />
            </ellipse>
          ))}
          <path d="M-22 -10 C-16 -20 -6 -22 2 -22" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        </g>
        {/* a tiara of light on the bell */}
        {[-16, -8, 0, 8, 16].map((x, k) => (
          <circle key={k} cx={x} cy={-22 + Math.abs(x) * 0.35} r={k === 2 ? 1.8 : 1.2} fill="#ffffff">
            <animate attributeName="r" values={k === 2 ? '1.2;2.2;1.2' : '0.8;1.5;0.8'} dur="1.8s" begin={`${-k * 0.3}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Anglerfish */
/** Out of the dark under the photo an anglerfish opens its jaws; its lure arches over the top and sways,
 *  blazing and dimming, and each time it blazes the fish's eye catches the light. Marine snow drifts down. */
export function Anglerfish({ id, small }: { id: string; small: boolean }) {
  const snow = useMemo(() => { const r = seeded(23); return Array.from({ length: small ? 6 : 16 }, () => ({ x: -30 + r() * 160, s: 0.4 + r() * 0.9, d: 7 + r() * 6, b: r() * 12 })); }, [small]);
  const teeth = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  return (
    <>
      <defs>
        <radialGradient id={`${id}-dark`} cx="50%" cy="55%" r="55%"><stop offset="50%" stopColor="#020814" stopOpacity="0" /><stop offset="70%" stopColor="#041228" stopOpacity="0.9" /><stop offset="100%" stopColor="#000" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-lure`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.25" stopColor="#d8fff4" /><stop offset="0.55" stopColor="#3fe6d0" stopOpacity="0.55" /><stop offset="1" stopColor="#3fe6d0" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a3a5a" /><stop offset="1" stopColor="#0a1020" /></linearGradient>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1a5a7a" /><stop offset="0.5" stopColor="#3fe6d0" /><stop offset="1" stopColor="#123a5a" /></linearGradient>
        <radialGradient id={`${id}-eye`} cx="40%" cy="40%" r="60%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor="#d8fff4" /><stop offset="1" stopColor="#3fe6d0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-dark)`} />
      {/* marine snow */}
      {snow.map((f, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values="0 -40;3 50;-2 150" dur={`${f.d}s`} begin={`${-f.b}s`} repeatCount="indefinite" />
          <circle cx={f.x} cy="0" r={f.s} fill="#cfe6ff" opacity="0.55" />
        </g>
      ))}
      {/* the ring: deep teal with a faint glow that follows the lure */}
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#7affe6" strokeWidth="5" opacity="0">
        <animate attributeName="opacity" values="0;0.45;0;0" keyTimes="0;0.2;0.5;1" dur="3.2s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#bff7ff" strokeWidth="0.9" opacity="0.8" />
      {/* the fish under the photo: lower jaw, rows of teeth, fins */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="4s" repeatCount="indefinite" />
        <path d="M-26 112 C-20 96 -4 92 10 100 C30 110 70 110 90 100 C104 92 120 96 126 112 C120 140 80 150 50 150 C20 150 -20 140 -26 112 Z" fill={`url(#${id}-skin)`} stroke="#3a5a8a" strokeWidth="0.8" />
        <path d="M-20 110 C0 124 100 124 120 110" fill="none" stroke="#04080f" strokeWidth="3" />
        {teeth.map((i) => { const x = -12 + i * 12.4; const y = 110 + Math.sin((i / 9) * Math.PI) * 8.6; return <path key={i} d={`M${x - 2.4} ${y} L${x} ${y + (i % 2 ? 5 : 7.5)} L${x + 2.4} ${y} Z`} fill="#e9f4ff" />; })}
        {teeth.slice(1, 9).map((i) => { const x = -6 + i * 12.4; const y = 116 + Math.sin((i / 9) * Math.PI) * 9; return <path key={i} d={`M${x - 2} ${y} L${x} ${y - (i % 2 ? 4.5 : 6)} L${x + 2} ${y} Z`} fill="#cfe0f0" />; })}
        <path d="M-26 112 L-40 100 L-36 116 L-42 130 L-24 122 Z" fill="#1a2a4a" stroke="#3a5a8a" strokeWidth="0.6" />
        <path d="M126 112 L140 100 L136 116 L142 130 L124 122 Z" fill="#1a2a4a" stroke="#3a5a8a" strokeWidth="0.6" />
        {/* the eye catching the lure's light */}
        <circle cx="-6" cy="102" r="4.6" fill="#0a1020" stroke="#3a5a8a" strokeWidth="0.6" />
        <circle cx="-6" cy="102" r="3" fill={`url(#${id}-eye)`}>
          <animate attributeName="opacity" values="0.25;1;0.25;0.25" keyTimes="0;0.2;0.5;1" dur="3.2s" repeatCount="indefinite" />
        </circle>
        <circle cx="-6" cy="102" r="1.2" fill="#04080f" />
      </g>
      {/* the rod arching over the left side of the photo to the lure above, swaying */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-5 -14 96;6 -14 96;-5 -14 96" dur="5s" repeatCount="indefinite" />
        <path d="M-14 96 C-36 60 -24 2 4 -14 C20 -24 38 -26 50 -22" fill="none" stroke="#3a5a8a" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M-14 96 C-36 60 -24 2 4 -14 C20 -24 38 -26 50 -22" fill="none" stroke="#7a9cc8" strokeWidth="0.6" strokeLinecap="round" opacity="0.7" />
        <g transform="translate(50 -20)">
          <circle r="22" fill={`url(#${id}-lure)`}>
            <animate attributeName="opacity" values="0.35;1;0.35;0.35" keyTimes="0;0.2;0.5;1" dur="3.2s" repeatCount="indefinite" />
          </circle>
          <path d="M0 -3 C-2 1 -3 5 0 8 C3 5 2 1 0 -3 Z" fill="#d8fff4" transform="translate(0 -1)" />
          <circle r="3.6" fill="#ffffff">
            <animate attributeName="r" values="2.6;4.4;2.6;2.6" keyTimes="0;0.2;0.5;1" dur="3.2s" repeatCount="indefinite" />
          </circle>
        </g>
      </g>
      {!small && <Bubbles n={6} seed={29} x0={-20} x1={10} />}
      <Plankton n={small ? 4 : 10} seed={31} c={['#7affe6', '#bff7ff']} />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Bioluminescent */
export function Bioluminescent({ id, small }: { id: string; small: boolean }) {
  const n = small ? 16 : 28;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-dot`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor="#7affe6" /><stop offset="1" stopColor="#3fe6d0" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="55" fill="none" stroke="#06223a" strokeWidth="9" />
      {/* a wave of light running round, one dot at a time */}
      {around(n, 55).map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r="3.6" fill={`url(#${id}-dot)`}>
          <animate attributeName="opacity" values="0.15;1;0.15;0.15" keyTimes="0;0.12;0.35;1" dur="2.8s" begin={`${(k / n) * 2.8}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#bff7ff" strokeWidth="0.9" />
      <Plankton n={small ? 4 : 10} seed={37} />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Sunken Pearl */
export function SunkenPearl({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-shell`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9f2" /><stop offset="1" stopColor="#d89ab8" /></linearGradient>
        <radialGradient id={`${id}-pearl`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#f2ecff" /><stop offset="1" stopColor="#bfa8e0" /></radialGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="0.2" stopColor="#fff6ff" stopOpacity="0.9" /><stop offset="1" stopColor="#c9a8ff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3d6" /><stop offset="0.5" stopColor="#d9b46a" /><stop offset="1" stopColor="#9a7a3a" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="3.5" />
      {around(small ? 14 : 26, 57.5).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.9" fill={`url(#${id}-pearl)`} />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff3f8" strokeWidth="1" />
      {/* the clam under the photo, its lid breathing open, the pearl glowing */}
      <g transform="translate(50 116)">
        <path d="M-24 0 C-22 14 22 14 24 0 Z" fill={`url(#${id}-shell)`} stroke="#b07a98" strokeWidth="0.7" />
        {[-16, -8, 0, 8, 16].map((x) => <path key={x} d={`M0 2 L${x} 10`} stroke="#b07a98" strokeWidth="0.5" />)}
        <circle cy="-4" r="14" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.5;1;0.5" dur="3s" repeatCount="indefinite" /></circle>
        <circle cy="-4" r="6" fill={`url(#${id}-pearl)`} />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 -24 0;-14 -24 0;0 -24 0" dur="5s" repeatCount="indefinite" />
          <path d="M-24 0 C-22 -18 22 -18 24 0" fill={`url(#${id}-shell)`} stroke="#b07a98" strokeWidth="0.7" opacity="0.95" />
          {[-14, -6, 2, 10, 18].map((x) => <path key={x} d={`M0 -2 L${x - 2} -12`} stroke="#b07a98" strokeWidth="0.5" />)}
        </g>
      </g>
      {!small && <Bubbles n={6} seed={41} x0={30} x1={70} c="#ffe9f2" />}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Kraken Arm */
export function KrakenArm({ id, small }: { id: string; small: boolean }) {
  const arm = 'M-20 140 C-30 100 -16 60 -4 30 C6 6 30 -10 56 -8 C80 -6 96 10 104 28';
  const arm2 = 'M-20 140 C-28 98 -12 58 0 28 C10 4 32 -12 58 -10 C82 -8 100 6 110 22';
  return (
    <>
      <defs>
        <linearGradient id={`${id}-skin`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#3a0a4a" /><stop offset="0.6" stopColor="#7a2a8a" /><stop offset="1" stopColor="#b04aa8" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#1a0a2a" strokeWidth="6" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#d9a8e8" strokeWidth="1" />
      <path d={arm} fill="none" stroke="#2a0636" strokeWidth="15" strokeLinecap="round">
        {!small && <animate attributeName="d" values={`${arm};${arm2};${arm}`} dur="6s" repeatCount="indefinite" />}
      </path>
      <path d={arm} fill="none" stroke={`url(#${id}-skin)`} strokeWidth="12" strokeLinecap="round">
        {!small && <animate attributeName="d" values={`${arm};${arm2};${arm}`} dur="6s" repeatCount="indefinite" />}
      </path>
      {/* suckers along the inside of the arm */}
      <path d={arm} fill="none" stroke="#f2c6e8" strokeWidth="4.4" strokeLinecap="round" strokeDasharray="0.1 7.5" transform="translate(1.5 2.5)" opacity="0.9">
        {!small && <animate attributeName="d" values={`${arm};${arm2};${arm}`} dur="6s" repeatCount="indefinite" />}
      </path>
      <Bubbles n={small ? 3 : 6} seed={47} x0={90} x1={130} c="#e6c6ff" />
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
export function BubbleRing({ small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#2a7ab0" strokeWidth="3" opacity="0.8" />
      {around(small ? 10 : 18, 56).map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={1.6 + (k % 3)} fill="rgba(191,247,255,0.15)" stroke="#bff7ff" strokeWidth="0.6">
          <animate attributeName="r" values={`${1.4 + (k % 3)};${2.4 + (k % 3)};${1.4 + (k % 3)}`} dur={`${2 + (k % 4) * 0.5}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#dff8ff" strokeWidth="1" />
    </>
  );
}

export function Coral({ small }: { id: string; small: boolean }) {
  const branch = (x: number, h: number, lean: number, c: string) => `M${x} 104 Q${x + lean * 0.4} ${104 - h * 0.5} ${x + lean} ${104 - h} M${x + lean * 0.3} ${104 - h * 0.45} Q${x + lean * 0.3 - 6} ${104 - h * 0.7} ${x + lean * 0.3 - 8} ${104 - h * 0.82} M${x + lean * 0.5} ${104 - h * 0.6} Q${x + lean * 0.5 + 6} ${104 - h * 0.78} ${x + lean * 0.5 + 8} ${104 - h * 0.9}${c}`;
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#e86a5a" strokeWidth="3.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe0d8" strokeWidth="1" />
      {[[-2, 34, -14, '#ff7a6a'], [14, 26, -6, '#ffb36a'], [86, 26, 6, '#ff8fb1'], [102, 34, 14, '#ff7a6a']].slice(0, small ? 2 : 4).map(([x, h, l, c], k) => (
        <path key={k} d={branch(Number(x), Number(h), Number(l), '')} fill="none" stroke={String(c)} strokeWidth="3" strokeLinecap="round" />
      ))}
    </>
  );
}

export function DeepBlue({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-deep`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3aa8e8" /><stop offset="1" stopColor="#0a2a6a" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-deep)`} strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#bff7ff" strokeWidth="1.2" strokeDasharray="3 5 8 6" opacity="0.6">
        <animate attributeName="stroke-dashoffset" values="0;-44" dur="5s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#cfeaff" strokeWidth="1" />
    </>
  );
}
