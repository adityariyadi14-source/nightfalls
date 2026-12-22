import { useMemo } from 'react';

/*
 * New Year 2027 frames. The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 *  - Midnight Fireworks (Mythical): rockets climb past the photo and burst in gold, rose and teal over a gilded ring,
 *    with a "2027" plaque underneath.
 *  - Stroke of Midnight (Special, never returns): the photo set in a midnight clock. The second hand sweeps the
 *    bezel and every time it reaches XII the bell glows and confetti bursts from the top. Dated 31 · XII · 2026.
 *  - Champagne Toast (Special, never returns): two flutes clink under the photo, bubbles rise round it, a ring of
 *    champagne pearls, streamers and confetti.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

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

const CONFETTI = ['#ffd36b', '#ff6f9f', '#6fe3ff', '#ffffff', '#b98cff', '#ffb347'];

/** confetti drifting down past the frame */
function Confetti({ n, seed, top = -40, bottom = 150 }: { n: number; seed: number; top?: number; bottom?: number }) {
  const bits = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, (_, k) => ({ x: -35 + r() * 170, w: 1.6 + r() * 1.6, h: 2.6 + r() * 2, a: r() * 180, d: 6 + r() * 6, b: r() * 10, sway: 5 + r() * 9, c: CONFETTI[k % CONFETTI.length] })); }, [n, seed]);
  return (
    <>
      {bits.map((f, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`0 ${top};${f.sway} ${(top + bottom) / 2};${-f.sway / 2} ${bottom}`} dur={`${f.d}s`} begin={`${-f.b}s`} repeatCount="indefinite" />
          <rect x={f.x} y="0" width={f.w} height={f.h} rx="0.4" fill={f.c} transform={`rotate(${f.a} ${f.x} 0)`} opacity="0.9" />
        </g>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Midnight Fireworks */
const BURSTS = [
  { x: 50, y: -17, r: 20, c: '#ffd36b', c2: '#fff4c2', dur: 3.6, begin: 0, from: 50 },
  { x: -14, y: 6, r: 19, c: '#ff6f9f', c2: '#ffd1e3', dur: 4.2, begin: 1.4, from: -4 },
  { x: 116, y: 2, r: 20, c: '#6fe3ff', c2: '#d8f8ff', dur: 3.9, begin: 2.5, from: 106 },
  { x: -22, y: 64, r: 16, c: '#b98cff', c2: '#ecdcff', dur: 4.6, begin: 0.8, from: -16 },
  { x: 122, y: 66, r: 17, c: '#ffb347', c2: '#ffe7c2', dur: 4.4, begin: 3.1, from: 116 }
];

/** a rocket climbing to (x, y), then a burst of streaks and sparks that blooms and fades */
function Burst({ b, small, id, k }: { b: (typeof BURSTS)[number]; small: boolean; id: string; k: number }) {
  const n = small ? 10 : 16;
  const kt = '0;0.26;0.27;0.55;0.8;1';
  return (
    <>
      {/* the rocket and its trail */}
      <g>
        <animateTransform attributeName="transform" type="translate" values={`${b.from} 150;${b.x} ${b.y};${b.x} ${b.y}`} keyTimes="0;0.26;1" dur={`${b.dur}s`} begin={`${-b.begin}s`} repeatCount="indefinite" />
        <g>
          <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.04;0.24;0.27;1" dur={`${b.dur}s`} begin={`${-b.begin}s`} repeatCount="indefinite" />
          <rect x="-0.7" y="0" width="1.4" height="14" rx="0.7" fill={`url(#${id}-trail)`} />
          <circle r="1.6" fill="#fffbe6" />
        </g>
      </g>
      {/* the burst */}
      <g transform={`translate(${b.x} ${b.y})`}>
        <g>
          <animateTransform attributeName="transform" type="scale" values="0.05;0.05;0.35;1;1.12;1.12" keyTimes={kt} dur={`${b.dur}s`} begin={`${-b.begin}s`} repeatCount="indefinite" />
          <g>
            <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes={kt} dur={`${b.dur}s`} begin={`${-b.begin}s`} repeatCount="indefinite" />
            <circle r={b.r * 0.55} fill={`url(#${id}-flash${k})`} />
            {Array.from({ length: n }, (_, i) => {
              const a = (i * 360) / n + (k * 11);
              const rad = (a * Math.PI) / 180;
              const long = i % 2 === 0 ? 1 : 0.78;
              return (
                <g key={i}>
                  <line x1={Math.cos(rad) * b.r * 0.28} y1={Math.sin(rad) * b.r * 0.28} x2={Math.cos(rad) * b.r * long} y2={Math.sin(rad) * b.r * long} stroke={b.c} strokeWidth={small ? 1.6 : 1.2} strokeLinecap="round" />
                  <circle cx={Math.cos(rad) * b.r * long * 1.1} cy={Math.sin(rad) * b.r * long * 1.1 + 1.5} r={small ? 1.3 : 1} fill={b.c2} />
                </g>
              );
            })}
          </g>
        </g>
      </g>
    </>
  );
}

export function MidnightFireworks({ id, small }: { id: string; small: boolean }) {
  const stars = useMemo(() => { const r = seeded(2027); return Array.from({ length: small ? 6 : 14 }, () => { const [x, y] = P(r() * 360, 62 + r() * 28); return { x, y, s: 0.9 + r() * 1.8, d: 1.4 + r() * 2.2, b: r() * 3 }; }); }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-sky`} cx="50%" cy="45%" r="50%"><stop offset="52%" stopColor="#1b1450" stopOpacity="0" /><stop offset="70%" stopColor="#2a1a6e" stopOpacity="0.75" /><stop offset="100%" stopColor="#0a0820" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.35" stopColor="#f2c14e" /><stop offset="0.7" stopColor="#b8862b" /><stop offset="1" stopColor="#ffe08a" /></linearGradient>
        <linearGradient id={`${id}-trail`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbe6" /><stop offset="1" stopColor="#ffd36b" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}-plaque`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1b8" /><stop offset="0.5" stopColor="#e9b440" /><stop offset="1" stopColor="#9a6a1c" /></linearGradient>
        {BURSTS.map((b, k) => (
          <radialGradient key={k} id={`${id}-flash${k}`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.9" /><stop offset="0.4" stopColor={b.c} stopOpacity="0.45" /><stop offset="1" stopColor={b.c} stopOpacity="0" /></radialGradient>
        ))}
      </defs>
      <circle cx="50" cy="50" r="92" fill={`url(#${id}-sky)`}><animate attributeName="opacity" values="0.7;1;0.7" dur="4s" repeatCount="indefinite" /></circle>
      {stars.map((s, k) => <Twinkle key={k} x={s.x} y={s.y} s={s.s} dur={s.d} begin={s.b} c={k % 3 ? '#fff4c2' : '#ffffff'} />)}
      {BURSTS.slice(0, small ? 3 : 5).map((b, k) => <Burst key={k} b={b} small={small} id={id} k={k} />)}
      {/* the gilded ring, light running round it */}
      <circle cx="50" cy="50" r="54.5" fill="none" stroke="#5a3a0c" strokeWidth="7" opacity="0.55" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#fffbe6" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="10 74" opacity="0.95">
        <animate attributeName="stroke-dashoffset" values="0;-339" dur="3.6s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff3c4" strokeWidth="1" opacity="0.85" />
      {/* tiny star studs on the ring */}
      {around(small ? 8 : 16, 54).map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r="1" fill="#fffbe6"><animate attributeName="opacity" values="0.3;1;0.3" dur={`${1.6 + (k % 4) * 0.4}s`} begin={`${-k * 0.2}s`} repeatCount="indefinite" /></circle>
      ))}
      {/* the 2027 plaque */}
      <g transform="translate(50 110)">
        <path d="M-34 -3 L-26 -9 L26 -9 L34 -3 L26 3 L-26 3 Z" fill="#7a4a12" opacity="0.6" transform="translate(0 6)" />
        <rect x="-26" y="-9" width="52" height="18" rx="4" fill={`url(#${id}-plaque)`} stroke="#fff3c4" strokeWidth="0.9" />
        <text x="0" y="5.6" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="15" letterSpacing="2" fill="#2a1450">2027</text>
        <g>
          <animateTransform attributeName="transform" type="translate" values="-30 0;30 0;-30 0" dur="5s" repeatCount="indefinite" />
          <rect x="-1.5" y="-9" width="3" height="18" fill="#ffffff" opacity="0.35" transform="skewX(-20)" />
        </g>
        <Twinkle x={-27} y={-9} s={3} dur={1.8} c="#fffbe6" />
        <Twinkle x={27} y={8} s={2.6} dur={2.2} begin={1} c="#fffbe6" />
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Special: Stroke of Midnight */
const NUMERALS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

export function StrokeOfMidnight({ id, small }: { id: string; small: boolean }) {
  const T = 6; // one sweep of the hand, in seconds; the bell rings and confetti flies at the top of each
  const pieces = useMemo(() => { const r = seeded(31); return Array.from({ length: small ? 10 : 22 }, (_, k) => { const a = -170 + r() * 160; const d = 26 + r() * 34; return { x: Math.cos((a * Math.PI) / 180) * d, y: Math.sin((a * Math.PI) / 180) * d, fall: 30 + r() * 40, w: 1.6 + r() * 1.4, h: 2.6 + r() * 2, rot: r() * 180, c: CONFETTI[k % CONFETTI.length] }; }); }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-night`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#10163a" stopOpacity="0" /><stop offset="72%" stopColor="#1c2560" stopOpacity="0.8" /><stop offset="100%" stopColor="#060818" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.4" stopColor="#e8b544" /><stop offset="0.75" stopColor="#a8761f" /><stop offset="1" stopColor="#ffe08a" /></linearGradient>
        <radialGradient id={`${id}-bezel`} cx="50%" cy="50%" r="50%"><stop offset="0.8" stopColor="#1a2150" /><stop offset="0.9" stopColor="#0d1130" /><stop offset="1" stopColor="#1a2150" /></radialGradient>
        <radialGradient id={`${id}-bell`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor="#ffe9a8" stopOpacity="0.9" /><stop offset="1" stopColor="#ffd36b" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-ribbon`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a4796" /><stop offset="1" stopColor="#1a2150" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="90" fill={`url(#${id}-night)`} />
      {/* the bezel: a midnight-blue band between two gold rims, minute and hour marks, Roman numerals */}
      <circle cx="50" cy="50" r="60" fill="none" stroke={`url(#${id}-bezel)`} strokeWidth="16" />
      <circle cx="50" cy="50" r="52" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.6" />
      <circle cx="50" cy="50" r="68" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.4" />
      <circle cx="50" cy="50" r="69.6" fill="none" stroke="#5a3a0c" strokeWidth="0.8" opacity="0.6" />
      {!small && Array.from({ length: 60 }, (_, k) => k % 5 !== 0 && (
        <line key={k} x1="50" y1="-15.8" x2="50" y2="-13.6" stroke="#e8c770" strokeWidth="0.5" transform={`rotate(${k * 6} 50 50)`} opacity="0.8" />
      ))}
      {NUMERALS.map((n, k) => {
        const [x, y] = P(-90 + k * 30, 60);
        return (
          <text key={n} x={x} y={y + 2.3} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize={k === 0 ? 7.2 : small ? 0 : 6} fill={k === 0 ? '#fff3c4' : '#e8c770'} letterSpacing="-0.3">{n}</text>
        );
      })}
      {/* the bell at XII: it glows each time the hand arrives */}
      <g transform="translate(50 -20)">
        <circle r="13" fill={`url(#${id}-bell)`} opacity="0">
          <animate attributeName="opacity" values="1;0.15;0;0.6;1" keyTimes="0;0.15;0.8;0.96;1" dur={`${T}s`} repeatCount="indefinite" />
        </circle>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0;14;-12;8;-4;0;0" keyTimes="0;0.04;0.08;0.12;0.16;0.2;1" dur={`${T}s`} repeatCount="indefinite" />
          <path d="M0 -8 C-5 -8 -6.5 -3 -6.5 1 L-8.5 4.5 L8.5 4.5 L6.5 1 C6.5 -3 5 -8 0 -8 Z" fill={`url(#${id}-gold)`} stroke="#fff3c4" strokeWidth="0.6" />
          <circle cx="0" cy="6" r="1.6" fill="#e8b544" />
          <circle cx="0" cy="-9" r="1.3" fill="none" stroke="#e8b544" strokeWidth="0.8" />
        </g>
      </g>
      {/* confetti bursting from XII on every stroke */}
      {pieces.map((c, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`50 -20;${50 + c.x} ${-20 + c.y};${50 + c.x * 1.15} ${-20 + c.y + c.fall}`} keyTimes="0;0.22;1" dur={`${T}s`} repeatCount="indefinite" />
          <g>
            <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.55;0.85;1" dur={`${T}s`} repeatCount="indefinite" />
            <rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} rx="0.4" fill={c.c} transform={`rotate(${c.rot})`} />
          </g>
        </g>
      ))}
      {/* the sweeping second hand, riding the bezel */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur={`${T}s`} repeatCount="indefinite" />
        <path d="M50 -22 L52.4 -8 L50 -4.5 L47.6 -8 Z" fill={`url(#${id}-gold)`} stroke="#fff3c4" strokeWidth="0.5" />
        <circle cx="50" cy="-22" r="1.8" fill="#ffffff"><animate attributeName="r" values="1.4;2.2;1.4" dur="1s" repeatCount="indefinite" /></circle>
      </g>
      {/* a slow glint on the gold */}
      <circle cx="50" cy="50" r="68" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="14 413" opacity="0.8">
        <animate attributeName="stroke-dashoffset" values="0;-427" dur="7s" repeatCount="indefinite" />
      </circle>
      {/* the date ribbon */}
      <g transform="translate(50 124)">
        <path d="M-40 -6 L-32 0 L-40 6 L-24 6 L-24 -6 Z" fill="#141a44" />
        <path d="M40 -6 L32 0 L40 6 L24 6 L24 -6 Z" fill="#141a44" />
        <rect x="-30" y="-7.5" width="60" height="15" rx="2" fill={`url(#${id}-ribbon)`} stroke={`url(#${id}-gold)`} strokeWidth="1" />
        <text x="0" y="3.4" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="8.4" letterSpacing="0.6" fill="#ffe9a8">31 · XII · 2026</text>
      </g>
      {!small && <Twinkle x={-12} y={-6} s={3} dur={2.4} c="#ffe9a8" />}
      {!small && <Twinkle x={114} y={4} s={2.6} dur={2} begin={1.2} c="#ffffff" />}
    </>
  );
}

/* ---------------------------------------------------------------- Special: Champagne Toast */
/** one champagne flute, foot at (0,0), tilted by `tilt` */
function Flute({ id, tilt, k }: { id: string; tilt: number; k: number }) {
  return (
    <g transform={`rotate(${tilt})`}>
      <g>
        {/* the clink: both glasses lean in together, then settle */}
        <animateTransform attributeName="transform" type="rotate" values={`0;${k ? -7 : 7};${k ? -7 : 7};0;0`} keyTimes="0;0.18;0.26;0.42;1" dur="3.4s" repeatCount="indefinite" />
        <ellipse cx="0" cy="0" rx="7" ry="1.8" fill="#e9f4ff" opacity="0.8" />
        <line x1="0" y1="0" x2="0" y2="-15" stroke="#e9f4ff" strokeWidth="1.3" opacity="0.85" />
        <path d="M-5.2 -40 C-5.6 -28 -3.8 -18 0 -15 C3.8 -18 5.6 -28 5.2 -40 Z" fill="rgba(233,244,255,0.16)" stroke="#e9f4ff" strokeWidth="0.9" />
        <path d="M-5 -33 C-5 -25 -3.4 -18.4 0 -16.2 C3.4 -18.4 5 -25 5 -33 Z" fill={`url(#${id}-bub)`} />
        <ellipse cx="0" cy="-33" rx="5" ry="1" fill="#fff6d6" />
        <path d="M-3 -38 C-3.4 -30 -2.6 -24 -1.2 -20" fill="none" stroke="#ffffff" strokeWidth="0.8" opacity="0.7" />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={-1.5 + i * 1.5} cy="-18" r="0.6" fill="#ffffff">
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -14" dur={`${1.2 + i * 0.3}s`} begin={`${-i * 0.4}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    </g>
  );
}

export function ChampagneToast({ id, small }: { id: string; small: boolean }) {
  const bubbles = useMemo(() => { const r = seeded(77); return Array.from({ length: small ? 8 : 20 }, () => { const side = r() < 0.5 ? -1 : 1; return { x: 50 + side * (56 + r() * 26), s: 0.8 + r() * 1.8, d: 4 + r() * 4, b: r() * 8, sway: 2 + r() * 4 }; }); }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="55%" r="50%"><stop offset="55%" stopColor="#ffd98a" stopOpacity="0" /><stop offset="74%" stopColor="#ffcf7a" stopOpacity="0.45" /><stop offset="100%" stopColor="#ff8fb1" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-bub`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2c2" /><stop offset="1" stopColor="#e9b440" /></linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3d6" /><stop offset="0.45" stopColor="#efc46a" /><stop offset="1" stopColor="#c48a3a" /></linearGradient>
        <radialGradient id={`${id}-pearl`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#fbe7c4" /><stop offset="1" stopColor="#d6a95a" /></radialGradient>
        <radialGradient id={`${id}-spark`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor="#fff2c2" stopOpacity="0.8" /><stop offset="1" stopColor="#fff2c2" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="86" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="4.5s" repeatCount="indefinite" /></circle>
      {/* streamers curling down from the top corners */}
      {!small && [[-1, '#ff8fb1'], [1, '#ffd36b']].map(([s, c], k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="rotate" values={`${-3 * Number(s)} 50 -10;${4 * Number(s)} 50 -10;${-3 * Number(s)} 50 -10`} dur={`${5 + k}s`} repeatCount="indefinite" />
          <path d={`M${50 + Number(s) * 18} -16 C${50 + Number(s) * 50} -30 ${50 + Number(s) * 78} -6 ${50 + Number(s) * 72} 18 C${50 + Number(s) * 66} 36 ${50 + Number(s) * 88} 44 ${50 + Number(s) * 92} 30`} fill="none" stroke={String(c)} strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
        </g>
      ))}
      {/* bubbles rising up both sides */}
      {bubbles.map((b, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`0 130;${b.sway} 50;0 -30`} dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
          <circle cx={b.x} cy="0" r={b.s} fill="rgba(255,250,230,0.25)" stroke="#fff6d6" strokeWidth="0.5" />
        </g>
      ))}
      {/* the ring: a gold band strung with champagne pearls */}
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="3.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff3d6" strokeWidth="1" opacity="0.9" />
      {around(small ? 18 : 32, 57.6).map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={k % 4 === 0 ? 2.6 : 1.9} fill={`url(#${id}-pearl)`} />
      ))}
      <circle cx="50" cy="50" r="57.6" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="8 354" opacity="0.85">
        <animate attributeName="stroke-dashoffset" values="0;-362" dur="5s" repeatCount="indefinite" />
      </circle>
      {/* a bow at the top */}
      <g transform="translate(50 -8)">
        <path d="M0 0 C-8 -9 -18 -6 -16 1 C-14 7 -6 4 0 0 Z" fill="#ff8fb1" stroke="#ffd1e3" strokeWidth="0.6" />
        <path d="M0 0 C8 -9 18 -6 16 1 C14 7 6 4 0 0 Z" fill="#ff8fb1" stroke="#ffd1e3" strokeWidth="0.6" />
        <path d="M-2 1 L-7 13 M2 1 L7 13" stroke="#ff8fb1" strokeWidth="2.2" strokeLinecap="round" />
        <circle r="2.6" fill={`url(#${id}-pearl)`} />
      </g>
      {/* the two flutes clinking under the photo, a sparkle where they meet */}
      <g transform="translate(36 146)"><Flute id={id} tilt={14} k={0} /></g>
      <g transform="translate(64 146)"><Flute id={id} tilt={-14} k={1} /></g>
      <g transform="translate(50 108)">
        <circle r="9" fill={`url(#${id}-spark)`} opacity="0">
          <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.17;0.22;0.4;1" dur="3.4s" repeatCount="indefinite" />
        </circle>
        <g opacity="0">
          <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.17;0.22;0.42;1" dur="3.4s" repeatCount="indefinite" />
          <Twinkle x={0} y={0} s={5} dur={0.8} c="#ffffff" />
        </g>
      </g>
      {!small && <Confetti n={14} seed={9} />}
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Nine Nights */
/** Nine sparklers fanned over the photo, one for each night before the new year, each over its own number (9 down
 *  to 1). They catch one after another from the left, crackling; once the ninth is lit they all flare together, a
 *  star bursts at the top, "2027" lights up on the ribbon, and they go out at once to start again. */
export function NineNights({ id, small }: { id: string; small: boolean }) {
  const T = 11; // one round, in seconds
  const ang = Array.from({ length: 9 }, (_, k) => -168 + k * 19.5);
  const lit = (k: number) => (0.6 + k * 0.85) / T;
  const flare = 8.4 / T, peak = flare + 0.03, out = 9.6 / T;
  const f = (n: number) => n.toFixed(3);
  const rays = small ? 6 : 10;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="0.55" stopColor="#2a1a5e" stopOpacity="0" /><stop offset="0.75" stopColor="#3a2380" stopOpacity="0.55" /><stop offset="1" stopColor="#0a0620" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.45" stopColor="#e8b544" /><stop offset="0.8" stopColor="#a8761f" /><stop offset="1" stopColor="#ffe08a" /></linearGradient>
        <radialGradient id={`${id}-spark`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor="#fff0b8" stopOpacity="0.95" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-ribbon`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a2f9a" /><stop offset="1" stopColor="#1e1250" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="90" fill={`url(#${id}-halo)`} />
      <circle cx="50" cy="50" r="52.5" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.6" />
      {!small && <circle cx="50" cy="50" r="56.5" fill="none" stroke="#ffe9a8" strokeWidth="1.1" strokeDasharray="0.1 4.4" strokeLinecap="round" opacity="0.7" />}
      {ang.map((a, k) => {
        const [bx, by] = P(a, 55), [hx, hy] = P(a, 61), [tx, ty] = P(a, 79), [nx, ny] = P(a, 88);
        const t0 = lit(k);
        const kt = `0;${f(t0)};${f(t0 + 0.02)};${f(flare)};${f(peak)};${f(out)};1`;
        return (
          <g key={k}>
            {/* the wire, its gold grip resting on the ring */}
            <line x1={hx} y1={hy} x2={tx} y2={ty} stroke="#9aa0ae" strokeWidth="1.1" strokeLinecap="round" />
            <line x1={bx} y1={by} x2={hx} y2={hy} stroke={`url(#${id}-gold)`} strokeWidth="2" strokeLinecap="round" />
            <text x={nx} y={ny + 2} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize={small ? 0 : 6} fill="#ffe9a8" opacity="0.4">
              {9 - k}
              <animate attributeName="opacity" values="0.4;0.4;1;1;1;0.4;0.4" keyTimes={kt} dur={`${T}s`} repeatCount="indefinite" />
            </text>
            {/* the burning tip: a glow and crackling rays, flaring with the others at the end */}
            <g transform={`translate(${tx} ${ty})`}>
              <circle r="4" fill={`url(#${id}-spark)`} opacity="0">
                <animate attributeName="opacity" values="0;0;1;1;1;0;0" keyTimes={kt} dur={`${T}s`} repeatCount="indefinite" />
                <animate attributeName="r" values="4;4;5.5;5.5;10;3;3" keyTimes={kt} dur={`${T}s`} repeatCount="indefinite" />
              </circle>
              <g opacity="0">
                <animate attributeName="opacity" values="0;0;1;1;1;0;0" keyTimes={kt} dur={`${T}s`} repeatCount="indefinite" />
                <g>
                  <animateTransform attributeName="transform" type="rotate" values={`0;${k % 2 ? -360 : 360}`} dur={`${0.5 + (k % 3) * 0.15}s`} repeatCount="indefinite" />
                  {Array.from({ length: rays }, (_, j) => {
                    const ra = (j * 360) / rays + k * 11, r2 = 5 + (j % 3) * 2.2;
                    const c = Math.cos((ra * Math.PI) / 180), s = Math.sin((ra * Math.PI) / 180);
                    return <line key={j} x1={c * 2} y1={s * 2} x2={c * r2} y2={s * r2} stroke={j % 2 ? '#fff3c4' : '#ffd36b'} strokeWidth="0.7" strokeLinecap="round" />;
                  })}
                </g>
              </g>
            </g>
          </g>
        );
      })}
      {/* the star that bursts over the top when all nine are lit */}
      <g transform="translate(50 -36)">
        <g opacity="0">
          <animate attributeName="opacity" values="0;0;1;0;0" keyTimes={`0;${f(flare)};${f(peak)};${f(out)};1`} dur={`${T}s`} repeatCount="indefinite" />
          <g>
            <animateTransform attributeName="transform" type="scale" values="0.2;0.2;1.3;0.9;0.2" keyTimes={`0;${f(flare)};${f(peak)};${f(out)};1`} dur={`${T}s`} repeatCount="indefinite" />
            <path d="M0 -9 Q1.4 -1.4 9 0 Q1.4 1.4 0 9 Q-1.4 1.4 -9 0 Q-1.4 -1.4 0 -9 Z" fill="#fff7d6" />
            <circle r="5" fill={`url(#${id}-spark)`} />
          </g>
        </g>
      </g>
      {/* the ribbon: 2027 lights up at the flare */}
      <g transform="translate(50 122)">
        <path d="M-36 -6 L-28 0 L-36 6 L-20 6 L-20 -6 Z" fill="#1e1250" />
        <path d="M36 -6 L28 0 L36 6 L20 6 L20 -6 Z" fill="#1e1250" />
        <rect x="-24" y="-7.5" width="48" height="15" rx="2" fill={`url(#${id}-ribbon)`} stroke={`url(#${id}-gold)`} strokeWidth="1" />
        <text x="0" y="3.6" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="9" letterSpacing="1" fill="#c9a24e">2027</text>
        <text x="0" y="3.6" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="9" letterSpacing="1" fill="#fff7d6" opacity="0">
          2027
          <animate attributeName="opacity" values="0;0;1;0.7;0;0" keyTimes={`0;${f(flare)};${f(peak)};${f(out - 0.03)};${f(out)};1`} dur={`${T}s`} repeatCount="indefinite" />
        </text>
      </g>
      {!small && <Twinkle x={-14} y={70} s={2.6} dur={2.2} c="#ffe9a8" />}
      {!small && <Twinkle x={116} y={64} s={2.4} dur={2.6} begin={1.1} c="#ffffff" />}
    </>
  );
}
