import type { ReactNode } from 'react';
import { useCalm } from '../lib/motion';

/* Clue card frames: a few skins turn the whole card into something, drawn around and over its edges.
 * Every frame is drawn for a 270×320 card at (0,0); `PAD` says how far it spills past each edge so the
 * card can be fitted with room for it. `back` layers sit behind the card, `front` layers over its border. */

export type FrameKind = 'ginger' | 'board' | 'phantom' | 'moon' | 'arcade' | 'pavilion' | 'arch' | 'office' | 'post' | 'sleeper' | 'archive';
export const CARD = { w: 270, h: 320 };
export const PAD: Record<FrameKind, { t: number; p: number; b: number }> = {
  ginger: { t: 104, p: 26, b: 22 },
  board: { t: 44, p: 30, b: 30 },
  phantom: { t: 70, p: 38, b: 36 },
  moon: { t: 104, p: 48, b: 48 },
  arcade: { t: 90, p: 52, b: 82 },
  pavilion: { t: 110, p: 58, b: 26 },
  arch: { t: 112, p: 44, b: 28 },
  office: { t: 100, p: 46, b: 56 },
  post: { t: 96, p: 46, b: 76 },
  sleeper: { t: 104, p: 50, b: 66 },
  archive: { t: 100, p: 52, b: 90 }
};

type L = (on: boolean) => ReactNode;
const anim = (on: boolean, el: ReactNode) => (on ? el : null);
const T = (on: boolean, type: 'rotate' | 'translate' | 'scale', values: string, dur: string, begin = '0s') => anim(on, <animateTransform attributeName="transform" type={type} values={values} dur={dur} begin={begin} repeatCount="indefinite" />);
const V = (on: boolean, attributeName: string, values: string, dur: string, begin = '0s') => anim(on, <animate attributeName={attributeName} values={values} dur={dur} begin={begin} repeatCount="indefinite" />);

/* ---------------------------------------------------------------- gingerbread cottage */
const scallop = (x0: number, x1: number, y: number, r: number) => { let d = `M${x0} ${y}`; for (let x = x0; x < x1; x += r * 2) d += ` q${r} ${r * 1.4} ${r * 2} 0`; return d; };
const GUM = ['#e0283c', '#2fa84f', '#ffcf3a', '#3a8ee0', '#ff7ab8'];
const ginger: { back: L; front: L } = {
  back: () => (
    <g>
      {/* gingerbread walls round the card */}
      <path fillRule="evenodd" d="M-20 -2 H290 V334 H-20 Z M0 0 H270 V320 H0 Z" fill="#a8652e" stroke="#6b3a14" strokeWidth="2.5" />
      {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={i % 2 ? 280 : -10} cy={18 + i * 14} r="1.6" fill="#7a4418" />)}
    </g>
  ),
  front: (on) => (
    <g>
      {/* icing piped round the window the card sits in */}
      <rect x="-3" y="-3" width="276" height="326" rx="6" fill="none" stroke="#fffaf0" strokeWidth="4" strokeDasharray="2 7" strokeLinecap="round" />
      {/* chimney behind the roof, smoking */}
      <g><rect x="194" y="-90" width="26" height="46" fill="#a8652e" stroke="#6b3a14" strokeWidth="2.5" /><path d="M190 -92 q15 -8 34 0 v6 h-34 Z" fill="#fffaf0" />
        {[0, 1, 2].map((i) => <circle key={i} cx="207" cy="-98" r="7" fill="#f4efe8" opacity="0">{V(on, 'opacity', '0;0.8;0', '3s', `${i}s`)}{V(on, 'r', '5;14', '3s', `${i}s`)}{T(on, 'translate', `0 0;${10 + i * 4} -54`, '3s', `${i}s`)}</circle>)}
      </g>
      {/* roof */}
      <path d="M-34 -6 L135 -100 L304 -6 Z" fill="#8a4a1c" stroke="#5a2c0c" strokeWidth="3" strokeLinejoin="round" />
      <path d="M135 -100 L-34 -6 M135 -100 L304 -6" stroke="#fffaf0" strokeWidth="9" strokeLinecap="round" />
      {[-74, -48].map((y, r) => { const w = ((y + 100) / 94) * 169; return <path key={r} d={scallop(135 - w + 8, 135 + w - 8, y, 6)} fill="none" stroke="#fffaf0" strokeWidth="2.5" opacity="0.9" />; })}
      {/* icing drips along the eaves */}
      <path d={`M-34 -6 ${Array.from({ length: 17 }, (_, i) => `q10 ${i % 3 === 0 ? 18 : 10} 20 0`).join(' ')}`} fill="#fffaf0" stroke="#e8e0d4" strokeWidth="1" />
      {/* snow on the peak */}
      <path d="M112 -88 q23 -24 46 0 q-10 6 -23 2 q-13 4 -23 -2 Z" fill="#ffffff" />
      {/* the round attic window, lit from inside */}
      <circle cx="135" cy="-50" r="16" fill="#ffd56a" stroke="#fffaf0" strokeWidth="4">{V(on, 'fill', '#ffd56a;#ffe9a8;#ffc94a;#ffd56a', '2.4s')}</circle>
      <path d="M135 -66 V-34 M119 -50 H151" stroke="#8a4a1c" strokeWidth="3" />
      {/* gumdrops on the roof edge */}
      {[[-14, -17], [30, -41], [74, -65], [196, -65], [240, -41], [284, -17]].map(([x, y], i) => <path key={i} d={`M${x - 7} ${y + 4} q7 -16 14 0 Z`} fill={GUM[i % GUM.length]} stroke="#fff" strokeWidth="1" />)}
      {/* fairy lights strung under the eaves */}
      <path d="M-4 -24 Q60 -14 135 -24 T274 -24" fill="none" stroke="#3a2a1a" strokeWidth="1.5" />
      {Array.from({ length: 8 }, (_, i) => { const x = 8 + i * 36; const y = -21 + Math.sin(i * 0.9) * 4; return <circle key={i} cx={x} cy={y} r="4" fill={GUM[i % GUM.length]}>{V(on, 'opacity', '1;0.3;1', `${1 + (i % 3) * 0.4}s`, `${i * 0.2}s`)}</circle>; })}
      {/* candy canes at the corners */}
      {[-28, 298].map((x, i) => (
        <g key={i} transform={i ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
          <path d={`M${x} 336 V214 a9 9 0 0 1 18 0`} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
          <path d={`M${x} 336 V214 a9 9 0 0 1 18 0`} fill="none" stroke="#e0283c" strokeWidth="8" strokeLinecap="round" strokeDasharray="6 8" />
        </g>
      ))}
      {/* snow along the base */}
      <path d="M-40 332 q30 -14 60 0 q40 -16 80 0 q40 -14 80 0 q40 -16 80 0 q30 -12 50 0 v12 H-40 Z" fill="#ffffff" />
      {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={-20 + i * 60} cy="-124" r="2.2" fill="#fff" opacity="0">{V(on, 'opacity', '0;1;1;0', '5s', `${i * 0.8}s`)}{T(on, 'translate', `0 0;${i % 2 ? 12 : -12} 440`, '5s', `${i * 0.8}s`)}</circle>)}
    </g>
  )
};

/* ---------------------------------------------------------------- star case board */
const STARS: [number, number, number][] = [[-16, -22, 9], [80, -34, 6], [190, -28, 7], [292, -14, 8], [300, 110, 6], [292, 236, 7], [288, 344, 9], [150, 350, 6], [24, 346, 7], [-22, 260, 6], [-26, 130, 8]];
const star = (x: number, y: number, r: number) => `M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28} Z`;
const board: { back: L; front: L } = {
  back: (on) => (
    <g>
      <defs><radialGradient id="pf-neb"><stop offset="0" stopColor="#8a5cff" stopOpacity="0.7" /><stop offset="1" stopColor="#8a5cff" stopOpacity="0" /></radialGradient>
        <radialGradient id="pf-neb2"><stop offset="0" stopColor="#3ad6c8" stopOpacity="0.55" /><stop offset="1" stopColor="#3ad6c8" stopOpacity="0" /></radialGradient></defs>
      {/* nebula clouds glowing out from behind the card */}
      <ellipse cx="-10" cy="60" rx="80" ry="70" fill="url(#pf-neb)">{V(on, 'opacity', '0.6;1;0.6', '4s')}</ellipse>
      <ellipse cx="290" cy="270" rx="90" ry="80" fill="url(#pf-neb2)">{V(on, 'opacity', '1;0.6;1', '5s')}</ellipse>
      {/* a planet's orbit ringing the card; the planet slips behind it and out again */}
      <g transform="rotate(-18 135 160)">
        <ellipse cx="135" cy="160" rx="200" ry="54" fill="none" stroke="#c9b8ff" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.6" />
        <g>{on ? <animateMotion dur="10s" repeatCount="indefinite" path="M335 160 A200 54 0 1 1 -65 160 A200 54 0 1 1 335 160" /> : null}
          <g transform={on ? undefined : 'translate(-65 160)'}><circle r="13" fill="#ffb86a" /><ellipse rx="22" ry="5" fill="none" stroke="#ffe0b0" strokeWidth="2" transform="rotate(-20)" /><path d="M-9 -6 a13 13 0 0 1 12 -6" stroke="#fff" strokeWidth="2" fill="none" opacity="0.6" /></g>
        </g>
      </g>
    </g>
  ),
  front: (on) => (
    <g>
      <rect x="-2" y="-2" width="274" height="324" rx="7" fill="none" stroke="#c9b8ff" strokeWidth="2" opacity="0.7" />
      {/* red string pinned star to star round the card, drawn on and off */}
      {STARS.map(([x, y], i) => { const [x2, y2] = STARS[(i + 1) % STARS.length]; const len = Math.hypot(x2 - x, y2 - y) + 2; return <path key={i} d={`M${x} ${y} L${x2} ${y2}`} stroke="#ff5a6a" strokeWidth="2" strokeDasharray={len} strokeDashoffset="0" strokeLinecap="round">{V(on, 'stroke-dashoffset', `${len};0;0;${-len}`, '6s', `${i * 0.35}s`)}</path>; })}
      {STARS.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r * 1.6} fill="#fff6c4" opacity="0.25">{V(on, 'r', `${r};${r * 2.2};${r}`, '2.2s', `${i * 0.2}s`)}</circle>
          <path d={star(x, y, r)} fill="#fff6c4"><animateTransform attributeName="transform" type="rotate" values={`0 ${x} ${y};${on ? 90 : 0} ${x} ${y}`} dur="4s" repeatCount="indefinite" /></path>
        </g>
      ))}
      {/* the moon pinned at the top middle, rocking */}
      <g transform="translate(151 -12) scale(1.3)"><g>{T(on, 'rotate', '-8 -16 -22;8 -16 -22;-8 -16 -22', '4s')}<circle cx="-16" cy="-22" r="22" fill="#fff6c4" opacity="0.2" /><path d="M-6 -40 A18 18 0 1 0 -6 -4 A14 14 0 1 1 -6 -40 Z" fill="#fff1b0" stroke="#c9a640" strokeWidth="1.5" /></g></g>
      {/* a shooting star over the top now and then */}
      <g opacity="0">{V(on, 'opacity', '0;1;0;0', '5s')}{T(on, 'translate', '330 -60;-60 30;-60 30;-60 30', '5s')}<path d="M0 0 L60 -14" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" /><path d={star(0, 0, 6)} fill="#fff" /></g>
      {/* sparks orbiting the card */}
      {on && [0, 1, 2, 3].map((i) => <circle key={i} r="2.4" fill="#d9ccff"><animateMotion dur="9s" begin={`${-i * 2.25}s`} repeatCount="indefinite" path="M-14 -14 H284 V334 H-14 Z" /></circle>)}
    </g>
  )
};

/* ---------------------------------------------------------------- phantom calling card */
const phantom: { back: L; front: L } = {
  back: (on) => (
    <g>
      {/* a cape spread out behind the card, its hem rippling */}
      <path d="M40 -10 C-10 40 -40 200 -36 350 Q-10 330 14 352 Q40 330 70 350 L200 350 Q230 330 256 352 Q280 330 306 350 C310 200 280 40 230 -10 Z" fill="#5a0c1c" stroke="#2a040c" strokeWidth="2">
        {V(on, 'd', 'M40 -10 C-10 40 -40 200 -36 350 Q-10 330 14 352 Q40 330 70 350 L200 350 Q230 330 256 352 Q280 330 306 350 C310 200 280 40 230 -10 Z;M40 -10 C-14 40 -46 200 -30 352 Q-6 336 18 346 Q44 336 70 354 L200 354 Q226 336 252 346 Q276 336 300 352 C316 200 284 40 230 -10 Z;M40 -10 C-10 40 -40 200 -36 350 Q-10 330 14 352 Q40 330 70 350 L200 350 Q230 330 256 352 Q280 330 306 350 C310 200 280 40 230 -10 Z', '3.6s')}
      </path>
      <path d="M40 -10 C10 30 -6 120 -14 220 M230 -10 C260 30 276 120 284 220" stroke="#8a1a30" strokeWidth="2" fill="none" opacity="0.7" />
    </g>
  ),
  front: (on) => (
    <g>
      {/* gold filigree corners */}
      {[[0, 0, 0], [270, 0, 90], [270, 320, 180], [0, 320, 270]].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-6 30 V-6 H30 M-6 -6 q16 4 20 20 q-12 0 -20 -20" fill="none" stroke="#d4af37" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="-6" cy="-6" r="3.5" fill="#f4d46a" />
        </g>
      ))}
      {/* top hat tipped on the top-left corner, doffing now and then */}
      <g>{T(on, 'rotate', '-14 30 -6;-14 30 -6;-30 30 -6;-14 30 -6;-14 30 -6', '5s')}
        <g transform="translate(-24 -66)">
          <ellipse cx="54" cy="58" rx="56" ry="10" fill="#14101a" stroke="#d4af37" strokeWidth="1.5" />
          <path d="M20 58 L26 6 Q54 -2 82 6 L88 58 Z" fill="#14101a" stroke="#2a2232" strokeWidth="2" />
          <path d="M22 44 Q54 50 86 44 L87 54 Q54 60 21 54 Z" fill="#8a1a30" />
          <path d="M30 14 Q34 30 30 40" stroke="#ffffff" strokeWidth="2" opacity="0.18" fill="none" />
        </g>
      </g>
      {/* white mask resting on the top-right corner */}
      <g>{T(on, 'translate', '0 0;0 -3;0 0', '2.6s')}<path d="M226 -26 q26 -18 52 0 q-4 18 -26 18 q-22 0 -26 -18 Z" fill="#f6f2ea" stroke="#d4af37" strokeWidth="1.5" /><ellipse cx="243" cy="-20" rx="6" ry="3.5" fill="#14101a" /><ellipse cx="261" cy="-20" rx="6" ry="3.5" fill="#14101a" /></g>
      {/* a rose laid over the bottom-right corner, shedding petals */}
      <g>
        <path d="M236 352 Q262 330 300 300" stroke="#2f6a2a" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M262 334 q-14 -16 -26 -8 q10 14 26 8 Z M278 318 q16 -12 24 2 q-14 8 -24 -2 Z" fill="#3f8a38" />
        <g>{T(on, 'rotate', '-6 300 300;6 300 300;-6 300 300', '3s')}
          <circle cx="300" cy="300" r="16" fill="#c0143c" />
          <path d="M290 296 q10 -12 20 0 q-4 10 -10 10 q-8 0 -10 -10 Z M294 302 q6 -6 12 0" fill="#8a0c28" stroke="#e0204a" strokeWidth="1.2" />
        </g>
        {[0, 1, 2].map((i) => <path key={i} d="M0 0 q5 -5 10 0 q-5 5 -10 0" fill="#e0204a" opacity="0">{V(on, 'opacity', '0;1;1;0', `${3.4 + i * 0.5}s`, `${i * 1.1}s`)}{T(on, 'translate', `296 306;${270 - i * 30} 376`, `${3.4 + i * 0.5}s`, `${i * 1.1}s`)}</path>)}
      </g>
    </g>
  )
};


/* ---------------------------------------------------------------- Rainy Season: the rainy detective office
 * A tall office window behind the card with rain running down it and the city's lights blurred beyond, a green
 * banker's lamp leaning in over the top left, a wet fedora hung on the top right and a dripping umbrella propped at
 * the foot, its drops landing in a little puddle. Every piece is drawn for this skin. */
const RAIN_COLS = [-30, -12, 8, 30, 52, 76, 98, 122, 146, 170, 194, 218, 240, 262, 284, 302];
const office: { back: L; front: L } = {
  back: (on) => (
    <g>
      {/* the window: dark wet glass in a wooden frame, wider and taller than the card */}
      <rect x="-40" y="-92" width="350" height="440" rx="6" fill="#3a2414" />
      <rect x="-32" y="-84" width="334" height="424" rx="3" fill="#0f1a2a" />
      {/* the city beyond, blurred into soft lights */}
      {[[-8, -40, 10, '#ffcf6a'], [40, -64, 7, '#ff8a6a'], [210, -58, 9, '#7fd0ff'], [262, -30, 6, '#ffcf6a'], [-16, 120, 8, '#ff8ad0'], [292, 160, 9, '#ffcf6a'], [-20, 300, 7, '#7fd0ff'], [290, 310, 8, '#ff8a6a'], [130, -74, 6, '#ffe6a8']].map(([x, y, r, c], i) => (
        <circle key={i} cx={x as number} cy={y as number} r={r as number} fill={c as string} opacity="0.35">{V(on, 'opacity', '0.25;0.45;0.25', `${3 + (i % 3)}s`, `${i * 0.4}s`)}</circle>
      ))}
      {/* rain running down the glass */}
      {RAIN_COLS.map((x, i) => (
        <path key={i} d={`M${x} ${-84 + ((i * 53) % 90)} l-3 26`} stroke="#bcd6ee" strokeWidth="1.1" strokeLinecap="round" opacity="0.5">
          {T(on, 'translate', `0 0;-14 ${420 - ((i * 53) % 90)}`, `${1.1 + (i % 4) * 0.25}s`, `${-(i % 5) * 0.37}s`)}
        </path>
      ))}
      {/* a few heavy drops sliding slowly, each with its wet trail */}
      {[[-18, 0], [286, 1.8], [118, 3.1]].map(([x, b], i) => (
        <g key={i}>{T(on, 'translate', '0 -80;0 330', `${5 + i}s`, `${-b}s`)}
          <path d={`M${x} -30 V-2`} stroke="#d6e8f8" strokeWidth="1.6" opacity="0.35" />
          <path d={`M${x} 0 q-3.5 5 0 7 q3.5 -2 0 -7 Z`} fill="#e8f4ff" opacity="0.85" />
        </g>
      ))}
      {/* the window's cross bars */}
      <rect x="128" y="-84" width="14" height="424" fill="#4a2e18" />
      <rect x="-32" y="128" width="334" height="12" fill="#4a2e18" />
      <rect x="-32" y="-84" width="334" height="424" rx="3" fill="none" stroke="#6a4424" strokeWidth="4" />
    </g>
  ),
  front: (on) => (
    <g>
      {/* a thin wet-wood border with beads of rain on it */}
      <rect x="-3" y="-3" width="276" height="326" rx="4" fill="none" stroke="#5a3a1e" strokeWidth="4" />
      <rect x="-3" y="-3" width="276" height="326" rx="4" fill="none" stroke="#c9a46a" strokeWidth="0.8" opacity="0.6" />
      {[[22, -3], [96, -3], [190, -3], [273, 70], [273, 210], [-3, 150], [-3, 260], [140, 323]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.2" fill="#e6f2ff" opacity="0.8" />)}
      {/* the banker's lamp leaning in over the top left, its warm light falling across the card */}
      <path d="M-30 -96 Q-20 -60 6 -46" stroke="#2a2a2a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M40 -30 L130 150 L-10 150 L-10 -14 Z" fill="#ffd98a" opacity="0.10">{V(on, 'opacity', '0.08;0.13;0.09;0.12;0.08', '3.4s')}</path>
      <g transform="translate(18 -44) rotate(24)">
        <path d="M-30 0 Q-28 -20 0 -22 Q28 -20 30 0 Z" fill="#1f6a3a" stroke="#0e3a1e" strokeWidth="2" />
        <path d="M-24 -6 Q0 -16 24 -6" stroke="#5ac07a" strokeWidth="1.4" fill="none" opacity="0.7" />
        <rect x="-30" y="-1" width="60" height="4" rx="2" fill="#c9a46a" />
        <ellipse cx="0" cy="6" rx="22" ry="5" fill="#fff2c4" opacity="0.85">{V(on, 'opacity', '0.75;0.95;0.8;0.95;0.75', '3.4s')}</ellipse>
      </g>
      {/* a wet fedora hung on the top right corner, a drop gathering on its brim */}
      <g transform="translate(262 -14) rotate(14)">
        <ellipse cx="0" cy="0" rx="34" ry="8" fill="#2a2420" stroke="#4a3e34" strokeWidth="1.5" />
        <path d="M-20 0 L-16 -26 Q0 -34 16 -26 L20 0 Z" fill="#3a3028" stroke="#4a3e34" strokeWidth="1.5" />
        <path d="M-6 -30 Q0 -24 6 -30" stroke="#2a2420" strokeWidth="2" fill="none" />
        <path d="M-19 -8 Q0 -4 19 -8 L19.5 -2 Q0 2 -19.5 -2 Z" fill="#7a2a1a" />
        <path d="M-12 -22 Q-10 -14 -12 -8" stroke="#ffffff" strokeWidth="1.5" opacity="0.2" fill="none" />
        <g>
          <path d="M30 6 q-3 4.5 0 6 q3 -1.5 0 -6 Z" fill="#e6f2ff" opacity="0">{V(on, 'opacity', '0;1;1;0', '2.6s')}{T(on, 'translate', '0 0;0 0;0 40;0 40', '2.6s')}</path>
        </g>
      </g>
      {/* a black umbrella propped at the foot, dripping into a small puddle */}
      <g transform="translate(-24 300) rotate(-18)">
        <path d="M0 0 L0 64 q0 8 -8 8" stroke="#2a2a2a" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M-6 0 Q-14 -40 0 -62 Q14 -40 6 0 Z" fill="#1c1c22" stroke="#3a3a46" strokeWidth="1.5" />
        <path d="M0 -62 L0 0" stroke="#3a3a46" strokeWidth="1" />
        <path d="M-3 -40 Q-1 -24 -3 -8" stroke="#8fa8c8" strokeWidth="1" opacity="0.5" fill="none" />
      </g>
      <ellipse cx="-8" cy="372" rx="28" ry="5" fill="#9fc0e0" opacity="0.25" />
      {[0, 1].map((i) => (
        <g key={i}>
          <path d="M-4 312 q-2.5 3.5 0 5 q2.5 -1.5 0 -5 Z" fill="#cfe4f8" opacity="0">{V(on, 'opacity', '0;1;1;0', '1.8s', `${i * 0.9}s`)}{T(on, 'translate', '0 0;0 0;-4 52;-4 52', '1.8s', `${i * 0.9}s`)}</path>
          <ellipse cx="-8" cy="372" rx="2" ry="0.6" fill="none" stroke="#cfe4f8" strokeWidth="1" opacity="0">{V(on, 'opacity', '0;0;0.9;0', '1.8s', `${i * 0.9}s`)}{V(on, 'rx', '2;2;14;20', '1.8s', `${i * 0.9}s`)}{V(on, 'ry', '0.6;0.6;3;4', '1.8s', `${i * 0.9}s`)}</ellipse>
        </g>
      ))}
    </g>
  )
};

/* ---------------------------------------------------------------- Valentine's Night: Cupid's Post Office
 * The wall of a little post office behind the card: wooden pigeonholes full of pink and red letters, a garland of
 * paper hearts across the top. The card's edge is airmail stripes; a heart stamp is stuck on the top right with
 * its postmark, a wax heart seal sits on the top edge, winged letters flutter in over the top and a red postbox
 * stands at the foot, a letter sliding into its slot now and then. Every piece is drawn for this skin. */
const POST_ENV = ['#ffd0dc', '#d6164a', '#fff6f2', '#ff8aac', '#ffe9a8'];
const envelope = (x: number, y: number, w: number, c: string, k = 0) => (
  <g key={`e${k}`} transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-w * 0.32} width={w} height={w * 0.64} rx="1.2" fill={c} stroke="#8a3a4a" strokeWidth="0.8" />
    <path d={`M${-w / 2} ${-w * 0.32} L0 ${w * 0.08} L${w / 2} ${-w * 0.32}`} fill="none" stroke="#8a3a4a" strokeWidth="0.8" />
    <path d={`M0 ${w * 0.16} C${-w * 0.14} ${w * 0.04} ${-w * 0.07} ${-w * 0.05} 0 ${w * 0.02} C${w * 0.07} ${-w * 0.05} ${w * 0.14} ${w * 0.04} 0 ${w * 0.16} Z`} fill="#b80c3a" />
  </g>
);
const post: { back: L; front: L } = {
  back: (on) => (
    <g>
      {/* the pigeonhole wall, wider and taller than the card */}
      <rect x="-40" y="-90" width="350" height="440" rx="6" fill="#5a2a1e" />
      {Array.from({ length: 6 }, (_, c) => Array.from({ length: 8 }, (_, r) => {
        const x = -34 + c * 57, y = -84 + r * 54;
        const k = c * 8 + r;
        return (
          <g key={k}>
            <rect x={x} y={y} width="53" height="50" rx="2" fill="#2a1008" />
            <rect x={x} y={y} width="53" height="50" rx="2" fill="none" stroke="#8a5a3a" strokeWidth="2" />
            {k % 3 !== 1 && envelope(x + 26 + ((k * 7) % 9) - 4, y + 32, 34, POST_ENV[k % POST_ENV.length], k)}
            {k % 4 === 0 && <g>{T(on, 'translate', '0 0;0 -3;0 0', `${2.4 + (k % 3) * 0.6}s`, `${k * 0.2}s`)}{envelope(x + 22, y + 22, 26, POST_ENV[(k + 2) % POST_ENV.length], k + 100)}</g>}
          </g>
        );
      }))}
      {/* a warm glow from above and a garland of hearts */}
      <ellipse cx="135" cy="-80" rx="200" ry="70" fill="#ffb3c6" opacity="0.18">{V(on, 'opacity', '0.14;0.22;0.14', '4s')}</ellipse>
      <path d="M-40 -70 Q135 -30 310 -70" fill="none" stroke="#3a1a10" strokeWidth="1.5" />
      {Array.from({ length: 11 }, (_, i) => { const x = -30 + i * 32, y = -70 + Math.sin(((x + 40) / 350) * Math.PI) * 40 * 0.98; return (
        <g key={`g${i}`} transform={`translate(${x} ${y})`}>
          <g>{T(on, 'rotate', '-9;9;-9', `${2 + (i % 3) * 0.4}s`)}
            <path d="M0 0 V4" stroke="#3a1a10" strokeWidth="1" />
            <path d="M0 22 C-13 13 -7 3 0 9 C7 3 13 13 0 22 Z" fill={i % 2 ? '#ff8aac' : '#d6164a'} stroke="#7a0824" strokeWidth="0.8" />
          </g>
        </g>
      ); })}
    </g>
  ),
  front: (on) => (
    <g>
      {/* airmail stripes round the edge */}
      <defs><pattern id="pf-airmail" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="18" height="18" fill="#fff6f2" /><rect width="6" height="18" fill="#d6164a" /><rect x="9" width="6" height="18" fill="#ff8aac" /></pattern></defs>
      <path fillRule="evenodd" d="M-7 -7 H277 V327 H-7 Z M0 0 H270 V320 H0 Z" fill="url(#pf-airmail)" stroke="#7a0824" strokeWidth="1" />
      {/* the heart stamp stuck on the top right, perforated, and its postmark */}
      <g transform="translate(236 -18) rotate(8)">
        <path d={`M-22 -26 ${Array.from({ length: 10 }, (_, i) => `a2.2 2.2 0 0 0 4.4 0`).join(' ')} V26 ${Array.from({ length: 10 }, () => `a2.2 2.2 0 0 0 -4.4 0`).join(' ')} Z`} fill="#fffaf2" stroke="#c8a0a8" strokeWidth="0.6" />
        <rect x="-17" y="-21" width="34" height="42" fill="#ffd0dc" />
        <path d="M0 14 C-18 3 -10 -12 0 -3 C10 -12 18 3 0 14 Z" fill="#d6164a">{V(on, 'opacity', '0.85;1;0.85', '1.6s')}</path>
        <text x="0" y="-12" textAnchor="middle" fontFamily="'Anton', sans-serif" fontSize="6" fill="#7a0824">LOVE</text>
      </g>
      <g opacity="0.7">
        <circle cx="206" cy="-4" r="16" fill="none" stroke="#3a2a4a" strokeWidth="1.4" />
        <text x="206" y="-1" textAnchor="middle" fontFamily="'Anton', sans-serif" fontSize="6" fill="#3a2a4a">14 · II</text>
        {[0, 6, 12].map((d) => <path key={d} d={`M222 ${-10 + d} q6 -3 12 0 t12 0`} stroke="#3a2a4a" strokeWidth="1.2" fill="none" />)}
      </g>
      {/* the wax heart seal on the top edge */}
      <g transform="translate(135 -4)">
        <circle r="16" fill="#b80c3a" stroke="#7a0824" strokeWidth="1.5" />
        {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 15} cy={Math.sin(a) * 15} r="3" fill="#b80c3a" />; })}
        <path d="M0 7 C-10 1 -5.6 -7 0 -2.4 C5.6 -7 10 1 0 7 Z" fill="#7a0824" />
        <path d="M-8 -8 Q-4 -11 0 -10" stroke="#ff8aac" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.7" />
      </g>
      {/* winged letters fluttering in over the top */}
      {[[40, -56, 0], [96, -78, 1.4], [196, -64, 2.6]].map(([x, y, b], i) => (
        <g key={`w${i}`}>
          {T(on, 'translate', `0 0;${i % 2 ? -10 : 10} -6;0 0`, `${3 + i * 0.5}s`, `${b}s`)}
          <g transform={`translate(${x} ${y})`}>
            {[-1, 1].map((d) => <path key={d} d={`M${d * 10} -4 C${d * 20} -18 ${d * 30} -12 ${d * 28} -4 C${d * 24} -2 ${d * 16} -2 ${d * 10} 0 Z`} fill="#ffffff" stroke="#c8a0a8" strokeWidth="0.8">{T(on, 'rotate', `0 ${d * 10} -2;${d * -26} ${d * 10} -2;0 ${d * 10} -2`, '0.5s', `${i * 0.1}s`)}</path>)}
            {envelope(0, 0, 26, POST_ENV[i % POST_ENV.length], i)}
          </g>
        </g>
      ))}
      {/* the red postbox at the foot, a letter sliding into its slot */}
      <g transform="translate(-26 296)">
        <rect x="-4" y="62" width="44" height="8" rx="2" fill="#2a1008" />
        <path d="M0 62 V8 Q0 -14 18 -14 Q36 -14 36 8 V62 Z" fill="#d6164a" stroke="#7a0824" strokeWidth="2" />
        <path d="M-2 4 H38" stroke="#7a0824" strokeWidth="3" />
        <rect x="7" y="12" width="22" height="4" rx="2" fill="#2a0410" />
        <path d="M18 46 C6 38 11 28 18 34 C25 28 30 38 18 46 Z" fill="#ffd27a" />
        <path d="M4 -4 Q10 -12 18 -12" stroke="#ff8aac" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
        <g>
          {T(on, 'translate', '0 -26;0 -26;0 0;0 0;0 -26', '3.4s')}
          <g opacity={on ? 1 : 0}>{V(on, 'opacity', '1;1;1;0;0', '3.4s')}
            <rect x="9" y="-4" width="18" height="12" rx="1" fill="#fff6f2" stroke="#8a3a4a" strokeWidth="0.7" />
            <path d="M18 5 C14 2 16 -1 18 1 C20 -1 22 2 18 5 Z" fill="#d6164a" />
          </g>
        </g>
      </g>
    </g>
  )
};

/* ---------------------------------------------------------------- Sleeper Train: the sleeper car
 * The card sits in a night-train compartment: a wide window behind it with the night sliding past (hills, a moon,
 * telegraph poles flicking by), dark wood panelling and a red velvet seat below. Over the top a brass luggage rack
 * with a suitcase and a hatbox that jiggle with the rails, velvet curtains tied back at the sides, a little brass
 * lamp at the foot and a ticket tucked into the top corner. Every piece is drawn for this skin. */
const sleeper: { back: L; front: L } = {
  back: (on) => (
    <g>
      <rect x="-48" y="-92" width="366" height="476" rx="6" fill="#3a1e12" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${-48 + i * 61} -92 V384`} stroke="#2a140a" strokeWidth="2" opacity="0.6" />)}
      {/* the window and the night outside */}
      <defs><linearGradient id="pf-sl-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a1030" /><stop offset="1" stopColor="#2a2a5a" /></linearGradient><clipPath id="pf-sl-win"><rect x="-34" y="-78" width="338" height="300" rx="14" /></clipPath></defs>
      <g clipPath="url(#pf-sl-win)">
        <rect x="-34" y="-78" width="338" height="300" fill="url(#pf-sl-sky)" />
        {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={(i * 47) % 330 - 30} cy={-70 + ((i * 29) % 120)} r={i % 3 ? 1 : 1.6} fill="#fff">{V(on, 'opacity', '0.3;1;0.3', `${2 + (i % 3)}s`, `${i * 0.3}s`)}</circle>)}
        <circle cx="236" cy="-30" r="22" fill="#fff2c4" /><circle cx="228" cy="-36" r="22" fill="url(#pf-sl-sky)" opacity="0" />
        {/* far hills sliding slowly, near hills faster, poles flicking past */}
        <g>{T(on, 'translate', '0 0;-340 0', '24s')}{[0, 340].map((o) => <path key={o} d={`M${-40 + o} 222 L${-40 + o} 150 Q${30 + o} 110 ${90 + o} 146 Q${160 + o} 100 ${220 + o} 140 Q${270 + o} 116 ${300 + o} 150 L${300 + o} 222 Z`} fill="#1a1a40" />)}</g>
        <g>{T(on, 'translate', '0 0;-340 0', '9s')}{[0, 340].map((o) => <path key={o} d={`M${-40 + o} 222 L${-40 + o} 186 Q${40 + o} 166 ${110 + o} 184 Q${190 + o} 160 ${260 + o} 182 L${300 + o} 178 L${300 + o} 222 Z`} fill="#0e0e26" />)}</g>
        <g>{T(on, 'translate', '360 0;-60 0', '1.6s')}<path d="M0 110 V222" stroke="#0a0a1a" strokeWidth="5" /><path d="M-12 118 H12" stroke="#0a0a1a" strokeWidth="3" /><path d="M12 118 Q160 140 340 116" stroke="#0a0a1a" strokeWidth="0.8" fill="none" /></g>
      </g>
      <rect x="-34" y="-78" width="338" height="300" rx="14" fill="none" stroke="#b8862a" strokeWidth="5" />
      <rect x="-34" y="-78" width="338" height="300" rx="14" fill="none" stroke="#5a3a10" strokeWidth="1" />
      {/* the red velvet seat under the card */}
      <rect x="-44" y="312" width="358" height="70" rx="14" fill="#8a1424" />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={-24 + i * 40} cy="340" r="3" fill="#5a0a14" />)}
    </g>
  ),
  front: (on) => (
    <g>
      <g>{T(on, 'rotate', '-0.5 135 160;0.5 135 160;-0.5 135 160', '1.8s')}
        {/* the brass luggage rack with a suitcase and a hatbox */}
        <path d="M-30 -40 H300 M-30 -52 H300" stroke="#c9a24a" strokeWidth="3.5" strokeLinecap="round" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${-24 + i * 28} -52 V-40`} stroke="#c9a24a" strokeWidth="1.5" />)}
        <g>{T(on, 'translate', '0 0;0 -1.5;0 0;0 -0.6;0 0', '0.9s')}
          <rect x="20" y="-92" width="96" height="42" rx="6" fill="#7a4a24" stroke="#3a1e0a" strokeWidth="2" />
          <path d="M20 -78 H116 M20 -64 H116" stroke="#5a3214" strokeWidth="2" />
          <rect x="56" y="-100" width="24" height="10" rx="4" fill="none" stroke="#3a1e0a" strokeWidth="3" />
          {[30, 106].map((x) => <rect key={x} x={x - 5} y="-92" width="10" height="42" fill="#c9a24a" opacity="0.8" />)}
          <g transform="translate(100 -70) rotate(-12)"><rect x="0" y="0" width="22" height="13" rx="2" fill="#f2e2b8" stroke="#8a6a3a" /><path d="M4 6 H18" stroke="#8a6a3a" /></g>
        </g>
        <g>{T(on, 'translate', '0 0;0 -1;0 0;0 -2;0 0', '1.1s', '0.3s')}
          <ellipse cx="200" cy="-52" rx="34" ry="7" fill="#2a3a5a" />
          <rect x="166" y="-86" width="68" height="34" fill="#3a5a8a" />
          <ellipse cx="200" cy="-86" rx="34" ry="7" fill="#5a7aaa" />
          <path d="M166 -70 H234" stroke="#e8d4a0" strokeWidth="4" />
        </g>
      </g>
      {/* velvet curtains tied back at both sides */}
      {[-1, 1].map((d) => (
        <g key={d} transform={d < 0 ? '' : 'translate(270 0) scale(-1 1)'}>
          <path d="M-40 -86 Q-8 -86 -6 -40 Q-2 40 -26 120 Q-34 70 -40 40 Z" fill="#a01428" stroke="#5a0a14" strokeWidth="1.5" />
          {[0, 1, 2].map((k) => <path key={k} d={`M${-34 + k * 8} -80 Q${-24 + k * 6} 0 ${-30 + k * 2} 100`} stroke="#6a0a1a" strokeWidth="1.2" fill="none" opacity="0.6" />)}
          <path d="M-36 44 Q-14 40 -4 52" stroke="#e8c24a" strokeWidth="3" fill="none" strokeLinecap="round" />
          <g transform="translate(-6 54)"><g>{T(on, 'rotate', '-8;8;-8', '1.8s')}<path d="M0 0 V10" stroke="#e8c24a" strokeWidth="1.5" /><path d="M-4 10 L4 10 L3 22 L-3 22 Z" fill="#e8c24a" /></g></g>
        </g>
      ))}
      {/* a ticket tucked into the top left corner */}
      <g transform="translate(-10 -6) rotate(-14)">
        <path d="M0 0 H54 V10 a5 5 0 0 0 0 10 V30 H0 V20 a5 5 0 0 0 0 -10 Z" fill="#f2dca8" stroke="#8a6a3a" strokeWidth="1" />
        <path d="M38 0 V30" stroke="#8a6a3a" strokeDasharray="2 2" />
        <text x="19" y="19" textAnchor="middle" fontFamily="'Anton', sans-serif" fontSize="9" fill="#7a1a14">SLEEPER</text>
        <circle cx="46" cy="15" r="3" fill="#3a1e0a" />
      </g>
      {/* the little brass lamp at the foot, glowing */}
      <g transform="translate(262 300)">
        <ellipse cx="0" cy="-26" rx="34" ry="30" fill="#ffd98a" opacity="0.18">{V(on, 'opacity', '0.14;0.24;0.16;0.22;0.14', '2.6s')}</ellipse>
        <path d="M-14 -18 Q0 -42 14 -18 Z" fill="#f2c48a" stroke="#8a5a1a" strokeWidth="1.5" />
        <path d="M0 -18 V14 M-10 14 H10" stroke="#c9a24a" strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  )
};

/* ---------------------------------------------------------------- Old Library: the candlelit archive
 * The card leans against the shelves of an old library: rows of leather books behind it, a rolling ladder at the
 * side and dust turning slowly in a shaft of light. A brass candelabra stands at the top left with its three
 * flames flickering and wax running down, a stack of books sits at the foot with an inkwell and a quill that writes
 * on its own, and a ribbon bookmark hangs from the top edge. Every piece is drawn for this skin. */
const BOOKC = ['#6a1a14', '#1f3a2a', '#2a2a4a', '#8a5a1a', '#4a1a3a', '#3a2a1a', '#1a3a4a'];
const archive: { back: L; front: L } = {
  back: (on) => (
    <g>
      <rect x="-46" y="-96" width="362" height="482" rx="4" fill="#2a1a0e" />
      {Array.from({ length: 6 }, (_, r) => {
        const y = -90 + r * 78;
        let x = -42;
        const books: ReactNode[] = [];
        let k = r * 7;
        while (x < 300) {
          const w = 10 + ((k * 7) % 9), h = 52 + ((k * 13) % 18);
          books.push(<g key={k}><rect x={x} y={y + 66 - h} width={w} height={h} fill={BOOKC[k % BOOKC.length]} stroke="#140a04" strokeWidth="0.8" /><path d={`M${x + 1} ${y + 72 - h} H${x + w - 1} M${x + 1} ${y + 60} H${x + w - 1}`} stroke="#c9a24a" strokeWidth="1" opacity="0.7" /></g>);
          x += w + 1; k++;
          if (k % 11 === 0) { books.push(<rect key={`l${k}`} x={x} y={y + 30} width="36" height="10" fill={BOOKC[(k + 3) % BOOKC.length]} transform={`rotate(-22 ${x} ${y + 40})`} />); x += 22; }
        }
        return <g key={r}>{books}<rect x="-46" y={y + 66} width="362" height="8" fill="#4a2e18" /></g>;
      })}
      {/* the rolling ladder on the right */}
      <path d="M290 -96 L268 390 M318 -96 L296 390" stroke="#6a4424" strokeWidth="5" />
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${290 - i * 2.2} ${-80 + i * 48} H${318 - i * 2.2}`} stroke="#6a4424" strokeWidth="4" />)}
      {/* a shaft of light with dust turning in it */}
      <path d="M40 -96 L180 -96 L260 386 L60 386 Z" fill="#ffd98a" opacity="0.08" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={70 + ((i * 41) % 150)} cy={-60 + ((i * 67) % 420)} r="1.4" fill="#fff2c4" opacity="0.6">{T(on, 'translate', `0 0;${i % 2 ? 8 : -8} -24;0 0`, `${6 + (i % 4)}s`, `${i * 0.5}s`)}</circle>
      ))}
    </g>
  ),
  front: (on) => (
    <g>
      {/* the ribbon bookmark hanging over the top edge */}
      <g transform="translate(190 -6)"><g>{T(on, 'rotate', '-5;5;-5', '3s')}<path d="M0 0 V44 L6 38 L12 44 V0 Z" fill="#8a1424" /><path d="M2 0 V40" stroke="#c9a24a" strokeWidth="0.8" /></g></g>
      {/* the candelabra at the top left */}
      <g transform="translate(-14 -30)">
        <path d="M0 60 V8 M-26 20 Q-26 34 0 34 Q26 34 26 20" stroke="#c9a24a" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M-12 62 H12 L8 70 H-8 Z" fill="#c9a24a" />
        {[-26, 0, 26].map((x, i) => (
          <g key={x} transform={`translate(${x} ${i === 1 ? -6 : 8})`}>
            <rect x="-5" y="-26" width="10" height="26" rx="2" fill="#f6ecd6" />
            <path d={`M-5 -24 q-2 8 0 ${10 + i * 3}`} stroke="#f6ecd6" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <circle cx="0" cy="-34" r="12" fill="#ffd98a" opacity="0.25">{V(on, 'r', '10;13;11;12;10', `${1.4 + i * 0.3}s`)}</circle>
            <path d="M0 -27 q-4 -6 0 -14 q4 8 0 14 Z" fill="#ffb84a">{V(on, 'd', 'M0 -27 q-4 -6 0 -14 q4 8 0 14 Z;M0 -27 q-3 -7 1 -15 q3 9 -1 15 Z;M0 -27 q-4 -6 0 -14 q4 8 0 14 Z', `${0.7 + i * 0.15}s`)}</path>
            <path d="M0 -27 q-1.6 -3 0 -7 q1.6 4 0 7 Z" fill="#fff6d0" />
          </g>
        ))}
      </g>
      {/* a stack of books at the foot with the inkwell and a quill writing */}
      <g transform="translate(-36 300)">
        {[[0, 0, 96, '#6a1a14'], [6, -16, 84, '#1f3a2a'], [-2, -30, 90, '#2a2a4a']].map(([x, y, w, c], i) => <g key={i}><rect x={x as number} y={y as number} width={w as number} height="15" rx="2" fill={c as string} stroke="#140a04" /><path d={`M${(x as number) + 4} ${(y as number) + 4} H${(x as number) + (w as number) - 4}`} stroke="#c9a24a" strokeWidth="1.2" /></g>)}
        <g transform="translate(70 -46)">
          <path d="M-10 0 Q-12 14 0 14 Q12 14 10 0 Z" fill="#1a1a2a" stroke="#c9a24a" strokeWidth="1.5" />
          <ellipse cx="0" cy="0" rx="10" ry="3" fill="#0a0a14" />
          <g>{T(on, 'rotate', '-8 0 0;6 0 0;-8 0 0', '2.2s')}<path d="M0 0 L-24 -50" stroke="#3a2a1a" strokeWidth="1.5" /><path d="M-24 -50 Q-40 -40 -30 -20 Q-20 -30 -10 -24 Q-18 -40 -24 -50 Z" fill="#f6f0e0" stroke="#a89878" /></g>
        </g>
      </g>
    </g>
  )
};

/* ---------------------------------------------------------------- Moon's Battle Pass I: Full Moon Dossier
 * A full moon rising behind the card, the heist's crown floating over it, the tide lapping at its foot and
 * Luna moths circling in the moonlight. */
const MOTH = (k: number) => (
  <g>
    <path d="M0 0 C-8 -10 -16 -6 -14 2 C-12 8 -4 6 0 2 Z M0 0 C8 -10 16 -6 14 2 C12 8 4 6 0 2 Z" fill="#cff5dc" stroke="#7ac8a0" strokeWidth="0.8">
      <animateTransform attributeName="transform" type="scale" values="1 1;1 0.35;1 1" dur={`${0.32 + k * 0.05}s`} repeatCount="indefinite" />
    </path>
    <path d="M-4 2 q-2 8 -6 12 M4 2 q2 8 6 12" stroke="#cff5dc" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    <ellipse cx="0" cy="2" rx="1.6" ry="5" fill="#fff6dc" />
  </g>
);
const wave = (x0: number, x1: number, y: number, a: number, len: number) => { let d = `M${x0} ${y}`; for (let x = x0; x < x1; x += len) d += ` q${len / 4} ${-a} ${len / 2} 0 t${len / 2} 0`; return d; };
const moon: { back: L; front: L } = {
  back: (on) => (
    <g>
      <defs><radialGradient id="pf-moon-halo"><stop offset="0.55" stopColor="#fff6dc" stopOpacity="0.45" /><stop offset="1" stopColor="#fff6dc" stopOpacity="0" /></radialGradient>
        <radialGradient id="pf-moon-face" cx="0.4" cy="0.35"><stop offset="0" stopColor="#fffdf2" /><stop offset="0.7" stopColor="#f1e2b6" /><stop offset="1" stopColor="#d8c38c" /></radialGradient></defs>
      <circle cx="230" cy="-14" r="132" fill="url(#pf-moon-halo)">{V(on, 'r', '120;140;120', '5s')}</circle>
      <circle cx="230" cy="-14" r="84" fill="url(#pf-moon-face)" />
      {[[204, -40, 12], [256, -24, 8], [236, 20, 14], [198, 6, 6], [266, -60, 7]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#d6c08a" opacity="0.55" />)}
      {[[-30, 40], [-36, 170], [304, 120], [310, 220], [40, -50], [-20, -30]].map(([x, y], i) => <path key={i} d={star(x, y, 4)} fill="#fff6dc">{V(on, 'opacity', '0.2;1;0.2', `${1.6 + (i % 3) * 0.5}s`, `${i * 0.3}s`)}</path>)}
    </g>
  ),
  front: (on) => (
    <g>
      <rect x="-3" y="-3" width="276" height="326" rx="8" fill="none" stroke="#e8c27a" strokeWidth="2.5" />
      <rect x="-9" y="-9" width="288" height="338" rx="12" fill="none" stroke="#e8c27a" strokeWidth="1" opacity="0.5" strokeDasharray="2 6" />
      {/* the heist crown floating over the card */}
      <g>{T(on, 'translate', '0 0;0 -6;0 0', '3s')}
        <ellipse cx="80" cy="-22" rx="40" ry="6" fill="#e8c27a" opacity="0.25" />
        <path d="M50 -28 L54 -62 L66 -44 L80 -70 L94 -44 L106 -62 L110 -28 Z" fill="#e8c27a" stroke="#8a6420" strokeWidth="2" strokeLinejoin="round" />
        <rect x="50" y="-32" width="60" height="9" rx="2" fill="#c99a3e" stroke="#8a6420" strokeWidth="1.5" />
        {[[54, -62], [80, -70], [106, -62]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill={['#9fd8ff', '#ff8aa8', '#9fd8ff'][i]} stroke="#fff6dc" strokeWidth="1" />)}
        <circle cx="80" cy="-27" r="3" fill="#ff5a6a" />
        <path d="M60 -50 l2 -6" stroke="#fff" strokeWidth="2" opacity="0.7" strokeLinecap="round">{V(on, 'opacity', '0;0.9;0', '2.4s')}</path>
      </g>
      {/* the tide lapping at the foot of the card, kept inside the frame's width */}
      <clipPath id="pf-moon-tide"><rect x="-46" y="290" width="362" height="80" /></clipPath>
      {/* the water fades out below and at both ends, so it never ends on a hard edge */}
      <linearGradient id="pf-tide-a" gradientUnits="userSpaceOnUse" x1="0" y1="318" x2="0" y2="366"><stop offset="0" stopColor="#1c3a7a" stopOpacity="0.9" /><stop offset="1" stopColor="#1c3a7a" stopOpacity="0" /></linearGradient>
      <linearGradient id="pf-tide-b" gradientUnits="userSpaceOnUse" x1="0" y1="326" x2="0" y2="366"><stop offset="0" stopColor="#2a5aa8" /><stop offset="1" stopColor="#2a5aa8" stopOpacity="0" /></linearGradient>
      <linearGradient id="pf-tide-x" gradientUnits="userSpaceOnUse" x1="-46" y1="0" x2="316" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.12" stopColor="#fff" /><stop offset="0.88" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <mask id="pf-tide-m"><rect x="-46" y="290" width="362" height="80" fill="url(#pf-tide-x)" /></mask>
      <g clipPath="url(#pf-moon-tide)" mask="url(#pf-tide-m)">
      <g>{T(on, 'translate', '0 0;-40 0', '4s')}<path d={`${wave(-40, 360, 326, 7, 40)} V366 H-40 Z`} fill="url(#pf-tide-a)" /></g>
      <g>{T(on, 'translate', '-40 0;0 0', '3s')}<path d={`${wave(-40, 360, 334, 6, 40)} V366 H-40 Z`} fill="url(#pf-tide-b)" /><path d={wave(-40, 360, 334, 6, 40)} fill="none" stroke="#cfe8ff" strokeWidth="1.5" opacity="0.8" /></g>
      </g>
      {/* Luna moths circling the card in the moonlight */}
      {on && [0, 1, 2].map((i) => <g key={i}><animateMotion dur={`${9 + i * 2}s`} begin={`${-i * 3}s`} repeatCount="indefinite" rotate="auto" path="M-26 300 C-60 160 -40 -20 60 -40 C180 -60 330 -10 300 140 C280 260 230 350 135 350 C40 350 -10 330 -26 300 Z" /><g transform="rotate(90)">{MOTH(i)}</g></g>)}
      {!on && [[-22, 120], [298, 200]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}>{MOTH(i)}</g>)}
    </g>
  )
};

/* ---------------------------------------------------------------- Moon's Battle Pass II: Arcade Case
 * The card becomes the screen of an arcade cabinet: a marquee with chasing lights on top, a neon bezel, and the
 * control panel below with a joystick that wiggles, buttons that blink and a coin slot asking for a coin. */
const PIX = (cells: string, x: number, y: number, s: number, fill: string) => <g fill={fill}>{cells.split('/').flatMap((row, r) => row.split('').map((c, k) => (c === '#' ? <rect key={`${r}-${k}`} x={x + k * s} y={y + r * s} width={s} height={s} /> : null)))}</g>;
const LENS = '.###./#...#/#...#/#...#/.###.#/......#';
const arcade: { back: L; front: L } = {
  back: () => (
    <g>
      <path d="M-30 -86 H300 V-14 L308 -8 V328 L318 340 V400 H-48 V340 L-38 328 V-8 L-30 -14 Z" fill="#1a0a3a" stroke="#ff5ea8" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M-30 -14 H300 M-38 328 H308" stroke="#5ef2ff" strokeWidth="2" opacity="0.8" />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-34 ${30 + i * 50} l-8 18`} stroke="#ff5ea8" strokeWidth="3" opacity="0.6" />)}
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M304 ${30 + i * 50} l8 18`} stroke="#5ef2ff" strokeWidth="3" opacity="0.6" />)}
    </g>
  ),
  front: (on) => (
    <g>
      {/* neon bezel round the screen */}
      <rect x="-6" y="-6" width="282" height="332" rx="10" fill="none" stroke="#5ef2ff" strokeWidth="3">{V(on, 'stroke-opacity', '0.6;1;0.6', '1.6s')}</rect>
      {/* the marquee */}
      <rect x="-18" y="-78" width="306" height="56" rx="6" fill="#2a0a4a" stroke="#ffd84a" strokeWidth="2" />
      <text x="135" y="-42" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="900" fontSize="24" letterSpacing="4" fill="#ffe9fb" stroke="#ff5ea8" strokeWidth="1">CASE FILE</text>
      {Array.from({ length: 14 }, (_, i) => <circle key={`t${i}`} cx={-8 + i * 22} cy="-72" r="3" fill="#ffd84a">{V(on, 'opacity', '1;0.15;0.15;1', '1.4s', `${(i % 4) * 0.35}s`)}</circle>)}
      {Array.from({ length: 14 }, (_, i) => <circle key={`b${i}`} cx={-8 + i * 22} cy="-28" r="3" fill="#ffd84a">{V(on, 'opacity', '0.15;1;0.15;0.15', '1.4s', `${(i % 4) * 0.35}s`)}</circle>)}
      {/* a pixel magnifier sprite scooting along the ledge under the screen */}
      <g transform={on ? undefined : 'translate(12 320)'}>{T(on, 'translate', '-10 320;250 320;-10 320', '7s')}{PIX(LENS, 0, 0, 2.6, '#5ef2ff')}</g>
      {/* the control panel */}
      <path d="M-40 340 H310 L300 392 H-30 Z" fill="#2a0a4a" stroke="#ff5ea8" strokeWidth="2" />
      <g>
        <ellipse cx="40" cy="374" rx="16" ry="5" fill="#0a0418" />
        <g>{T(on, 'rotate', '-18 40 374;18 40 374;0 40 374;-18 40 374', '1.8s')}<path d="M40 374 V350" stroke="#c8c8d8" strokeWidth="4" strokeLinecap="round" /><circle cx="40" cy="348" r="8" fill="#ff3a5a" stroke="#fff" strokeWidth="1" /></g>
      </g>
      {[['#5ef2ff', 110], ['#ffd84a', 140], ['#ff5ea8', 170]].map(([c, x], i) => <g key={i}><circle cx={x as number} cy="370" r="9" fill={c as string} stroke="#fff" strokeWidth="1.2">{V(on, 'opacity', '1;0.4;1', '1.2s', `${i * 0.4}s`)}</circle></g>)}
      <rect x="216" y="352" width="44" height="30" rx="3" fill="#0a0418" stroke="#ffd84a" strokeWidth="1.5" />
      <rect x="236" y="358" width="4" height="12" fill="#ffd84a" />
      <text x="238" y="379" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="900" fontSize="6.5" fill="#ff5ea8">INSERT COIN{V(on, 'opacity', '1;0;1', '1s')}</text>
      {on && <circle r="5" fill="#ffd84a" stroke="#c99a3e" strokeWidth="1.5" opacity="0"><animate attributeName="opacity" values="0;1;1;0" dur="3s" repeatCount="indefinite" /><animateTransform attributeName="transform" type="translate" values="238 320;238 360;238 360;238 360" dur="3s" repeatCount="indefinite" /></circle>}
    </g>
  )
};

/* ---------------------------------------------------------------- Lantern Night: red lantern pavilion */
/** a round red lantern hanging on a cord from (x, y), swaying; k scales the lantern (about 68 tall at k = 1) */
export const redLantern = (on: boolean, x: number, y: number, len: number, k: number, dur: string) => (
  <g transform={`translate(${x} ${y})`}><g>{T(on, 'rotate', '-7;7;-7', dur)}
    <path d={`M0 0 V${len}`} stroke="#3a1a0a" strokeWidth="1.5" />
    <g transform={`translate(0 ${len}) scale(${k})`}>
      <circle cy="22" r="30" fill="#ffb03a" opacity="0.22">{V(on, 'opacity', '0.12;0.32;0.12', '1.6s')}</circle>
      <rect x="-8" y="0" width="16" height="5" rx="1.5" fill="#e8b84a" />
      <ellipse cy="22" rx="19" ry="18" fill="#d4142c" stroke="#8a0a18" strokeWidth="1.2" />
      <ellipse cy="22" rx="13" ry="12" fill="#ff8a3a" opacity="0.35">{V(on, 'opacity', '0.25;0.55;0.3;0.5;0.25', '1.1s')}</ellipse>
      <ellipse cy="22" rx="11" ry="18" fill="none" stroke="#ffcf5a" strokeWidth="1" opacity="0.85" />
      <ellipse cy="22" rx="4" ry="18" fill="none" stroke="#ffcf5a" strokeWidth="1" opacity="0.85" />
      <rect x="-8" y="38" width="16" height="5" rx="1.5" fill="#e8b84a" />
      <g>{T(on, 'rotate', '-12 0 44;12 0 44;-12 0 44', '1.3s')}<path d="M-3 46 L-4 66 M0 46 V68 M3 46 L4 66" stroke="#d4142c" strokeWidth="1.6" strokeLinecap="round" /><circle cy="46" r="2.6" fill="#ffcf5a" /></g>
    </g>
  </g></g>
);
/** a paper sky lantern drifting up and fading */
const skyLantern = (on: boolean, x: number, y: number, k: number, rise: number, dur: string, begin: string) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}><g opacity={on ? 0 : 0.8}>{V(on, 'opacity', '0;1;1;0', dur, begin)}{T(on, 'translate', `0 0;${rise / 8} ${-rise}`, dur, begin)}
    <circle r="12" fill="#ffb84a" opacity="0.25" /><path d="M-6 -8 H6 L8 8 H-8 Z" fill="#ffb84a" /><path d="M-4 -6 H4 L5 6 H-5 Z" fill="#ffe2a0" opacity="0.7" /><path d="M-8 8 H8" stroke="#a8601a" strokeWidth="1.4" />
  </g></g>
);
const blossom = (x: number, y: number, r: number) => (
  <g transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="0" cy={-r} r={r * 0.75} fill="#ffb3c6" stroke="#e0708e" strokeWidth="0.6" transform={`rotate(${a})`} />)}<circle r={r * 0.45} fill="#ffd25a" /></g>
);
const pavilion: { back: L; front: L } = {
  back: () => (
    <g>
      {/* red lacquered posts and sill round the card */}
      <path fillRule="evenodd" d="M-24 -6 H294 V338 H-24 Z M0 0 H270 V320 H0 Z" fill="#a3121f" stroke="#5a0810" strokeWidth="2.5" />
      <rect x="-7" y="-7" width="284" height="334" rx="2" fill="none" stroke="#e8b84a" strokeWidth="1.5" opacity="0.8" />
      {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i % 2 ? 283 : -13} cy={24 + Math.floor(i / 2) * 54} r="2.2" fill="#e8b84a" />)}
    </g>
  ),
  front: (on) => {
    const lerp = (a: number[], b: number[], f: number) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    return (
      <g>
        {/* gold fretwork in the four corners of the window */}
        {[[0, 0, 0], [270, 0, 90], [270, 320, 180], [0, 320, 270]].map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M-2 28 V-2 H28 M6 20 V6 H20 V13 H13" fill="none" stroke="#e8b84a" strokeWidth="2.2" strokeLinecap="square" /></g>)}
        {/* sky lanterns drifting up behind the roof */}
        {skyLantern(on, 30, -48, 1, 60, '6s', '0s')}{skyLantern(on, 240, -44, 0.85, 56, '7s', '2.4s')}{skyLantern(on, 176, -72, 0.7, 40, '5.5s', '4s')}
        {/* the beam under the roof, with little lights along it */}
        <rect x="-26" y="-22" width="322" height="16" rx="2" fill="#b0182a" stroke="#5a0810" strokeWidth="2" />
        {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={-6 + i * 35} cy="-14" r="3.2" fill="#ffcf5a">{V(on, 'opacity', '1;0.35;1', `${1.2 + (i % 3) * 0.4}s`, `${i * 0.2}s`)}</circle>)}
        {/* the jade-tiled roof with upturned eaves */}
        <path d="M-44 -16 Q-26 -14 -12 -30 L135 -70 L282 -30 Q296 -14 314 -16 Q304 -34 286 -40 L135 -84 L-16 -40 Q-34 -34 -44 -16 Z" fill="#1f5c4c" stroke="#0e2e26" strokeWidth="2" strokeLinejoin="round" />
        {[0.34, 0.67].map((f) => { const l = lerp([-12, -30], [-16, -40], f), a = lerp([135, -70], [135, -84], f), r = lerp([282, -30], [286, -40], f); return <path key={f} d={`M${l[0]} ${l[1]} L${a[0]} ${a[1]} L${r[0]} ${r[1]}`} fill="none" stroke="#3a8a70" strokeWidth="1.6" />; })}
        {Array.from({ length: 13 }, (_, i) => { const f = (i + 1) / 14; const b = f < 0.5 ? lerp([-12, -30], [135, -70], f * 2) : lerp([135, -70], [282, -30], f * 2 - 1); const t = f < 0.5 ? lerp([-16, -40], [135, -84], f * 2) : lerp([135, -84], [286, -40], f * 2 - 1); return <path key={i} d={`M${b[0]} ${b[1]} L${t[0]} ${t[1]}`} stroke="#164638" strokeWidth="1.2" />; })}
        <path d="M-44 -16 Q-26 -14 -12 -30 L135 -70 L282 -30 Q296 -14 314 -16" fill="none" stroke="#e8b84a" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M-16 -40 L135 -84 L286 -40" fill="none" stroke="#e8b84a" strokeWidth="2.5" strokeLinecap="round" />
        {/* curled ridge ends and the flaming pearl on top */}
        {[[-16, -40, 1], [286, -40, -1]].map(([x, y, d], i) => <path key={i} d={`M${x} ${y} q${-10 * d} -3 ${-12 * d} -16 q${6 * d} 7 ${13 * d} 5 Z`} fill="#e8b84a" stroke="#8a6420" strokeWidth="1" />)}
        <circle cx="135" cy="-92" r="12" fill="#ffb03a" opacity="0.3">{V(on, 'r', '9;15;9', '2s')}</circle>
        <path d="M135 -106 q7 8 4 14 q-4 -3 -4 -1 q0 -2 -4 1 q-3 -6 4 -14 Z" fill="#ff7a2a">{V(on, 'opacity', '0.7;1;0.8;1;0.7', '0.9s')}</path>
        <circle cx="135" cy="-90" r="5.5" fill="#ffe08a" stroke="#c99a3e" strokeWidth="1.2" />
        {/* red lanterns hanging from the eave tips */}
        {redLantern(on, -40, -18, 8, 0.85, '3s')}{redLantern(on, 310, -18, 8, 0.85, '3.4s')}
        {/* a sill to stand on, a lucky coin and a plum branch in bloom */}
        <rect x="-32" y="334" width="334" height="10" rx="2" fill="#5a0810" stroke="#e8b84a" strokeWidth="1.2" />
        <g transform="translate(-14 330)"><g>{T(on, 'scale', '1 1;0.2 1;1 1', '3.6s')}<circle r="11" fill="#e8b84a" stroke="#8a6420" strokeWidth="1.5" /><circle r="7.5" fill="none" stroke="#8a6420" strokeWidth="1" /><rect x="-3" y="-3" width="6" height="6" fill="#5a0810" /></g></g>
        <path d="M302 336 Q270 330 252 314 M276 330 q-6 -10 -2 -20 M262 322 q-12 -2 -20 4" fill="none" stroke="#4a2a14" strokeWidth="3" strokeLinecap="round" />
        {blossom(252, 312, 4)}{blossom(274, 308, 3.4)}{blossom(240, 326, 3.6)}{blossom(290, 326, 3)}
        {on && [0, 1, 2].map((i) => <path key={i} d="M0 0 q3 -3 6 0 q-3 3 -6 0" fill="#ffb3c6" opacity="0">{V(on, 'opacity', '0;1;1;0', `${3.4 + i * 0.5}s`, `${i * 1.2}s`)}{T(on, 'translate', `${256 - i * 8} 314;${210 - i * 20} 350`, `${3.4 + i * 0.5}s`, `${i * 1.2}s`)}</path>)}
      </g>
    );
  }
};

/* ---------------------------------------------------------------- Ramadan Nights: crescent lantern gate */
/** a fanous: a domed lantern with coloured glass, hanging on a chain from (x, y); about 74 tall at k = 1 */
export const fanous = (on: boolean, x: number, y: number, len: number, k: number, dur: string) => (
  <g transform={`translate(${x} ${y})`}><g>{T(on, 'rotate', '-6;6;-6', dur)}
    <path d={`M0 0 V${len}`} stroke="#d9b25a" strokeWidth="1.4" strokeDasharray="3 2" />
    <g transform={`translate(0 ${len}) scale(${k})`}>
      <circle cy="38" r="30" fill="#ffd98a" opacity="0.2">{V(on, 'opacity', '0.12;0.3;0.12', '1.8s')}</circle>
      <circle cy="2.5" r="2.8" fill="none" stroke="#d9b25a" strokeWidth="1.5" />
      <path d="M0 5 V10" stroke="#d9b25a" strokeWidth="2" />
      <path d="M-12 23 Q-12 10 0 10 Q12 10 12 23 Z" fill="#c99a3e" stroke="#8a6420" strokeWidth="1" />
      <path d="M-6 21 Q-6 14 0 13" fill="none" stroke="#ffe9a8" strokeWidth="1.2" opacity="0.7" />
      <rect x="-15" y="23" width="30" height="4" rx="1" fill="#d9b25a" />
      <path d="M-13 27 H13 L11 52 H-11 Z" fill="#2a1a0a" />
      <path d="M-11.5 29 H-4.5 L-5 50 H-9.6 Z" fill="#e0584a" />
      <path d="M-3 29 H3 V50 H-3 Z" fill="#ffe08a" />
      <path d="M4.5 29 H11.5 L9.6 50 H5 Z" fill="#3ab89a" />
      <rect x="-11" y="29" width="22" height="21" fill="#fff4c4" opacity="0.2">{V(on, 'opacity', '0.08;0.4;0.15;0.32;0.08', '0.9s')}</rect>
      <path d="M-12 52 H12 L0 68 Z" fill="#c99a3e" stroke="#8a6420" strokeWidth="1" />
      <path d="M0 68 V73" stroke="#d9b25a" strokeWidth="1.5" /><circle cy="74.5" r="1.8" fill="#d9b25a" />
    </g>
  </g></g>
);
/** a crescent of radius r with its hollow facing right, centred on (x, y) */
export const crescent = (x: number, y: number, r: number, fill: string) => <path d={`M${x + r * 0.5} ${y - r * 0.866} A${r} ${r} 0 1 0 ${x + r * 0.5} ${y + r * 0.866} A${r * 0.92} ${r * 0.92} 0 0 1 ${x + r * 0.5} ${y - r * 0.866} Z`} fill={fill} />;
const star8 = (x: number, y: number, r: number, fill: string) => <g transform={`translate(${x} ${y})`}><rect x={-r} y={-r} width={2 * r} height={2 * r} fill={fill} /><rect x={-r} y={-r} width={2 * r} height={2 * r} fill={fill} transform="rotate(45)" /></g>;
const ketupat = (on: boolean, x: number, y: number, k: number, dur: string) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}><g>{T(on, 'rotate', '-8 0 -14;8 0 -14;-8 0 -14', dur)}
    <path d="M-2 -10 q-6 -8 -4 -16 M2 -10 q6 -8 4 -16" fill="none" stroke="#6a9a2a" strokeWidth="2" strokeLinecap="round" />
    <path d="M0 -12 L12 0 L0 12 L-12 0 Z" fill="#a8cf5a" stroke="#4a7a1a" strokeWidth="1.4" />
    <path d="M-6 -6 L6 6 M6 -6 L-6 6 M-3 -9 L9 3 M3 -9 L-9 3 M-9 -3 L3 9 M9 -3 L-3 9" stroke="#5a8a22" strokeWidth="1" />
  </g></g>
);
const arch: { back: L; front: L } = {
  back: (on) => (
    <g>
      {/* the green gate round the card, with a pointed arch over it */}
      <path fillRule="evenodd" d="M-28 338 V-2 Q-28 -62 135 -106 Q298 -62 298 -2 V338 Z M0 0 H270 V320 H0 Z" fill="#0e3b33" stroke="#d9b25a" strokeWidth="2.5" />
      {/* night sky inside the arch */}
      <path d="M4 0 Q4 -46 135 -86 Q266 -46 266 0 Z" fill="#0a1d36" />
      {[[52, -18, 1.6], [92, -48, 1.2], [182, -56, 1.5], [222, -24, 1.2], [158, -16, 1], [70, -6, 1], [204, -8, 1.3], [118, -70, 1]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff6dc">{V(on, 'opacity', '1;0.2;1', `${1.4 + (i % 4) * 0.4}s`, `${i * 0.3}s`)}</circle>)}
    </g>
  ),
  front: (on) => (
    <g>
      {/* gold arch lines, a dotted inlay and a border round the card */}
      <path d="M-21 338 V-2 Q-21 -57 135 -99 Q291 -57 291 -2 V338" fill="none" stroke="#d9b25a" strokeWidth="1.8" />
      <path d="M-10 0 Q-10 -52 135 -94 Q280 -52 280 0" fill="none" stroke="#f4d68a" strokeWidth="2" strokeDasharray="1.5 6" strokeLinecap="round" />
      <path d="M2 2 Q2 -46 135 -88 Q268 -46 268 2" fill="none" stroke="#d9b25a" strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="-2" y="-2" width="274" height="324" rx="3" fill="none" stroke="#d9b25a" strokeWidth="3" />
      {[-12, 282].map((x) => Array.from({ length: 14 }, (_, i) => { const y = 14 + i * 23; return <path key={`${x}-${i}`} d={`M${x} ${y - 5} L${x + 4} ${y} L${x} ${y + 5} L${x - 4} ${y} Z`} fill="#d9b25a" opacity="0.8" />; }))}
      {/* the star on the apex, turning slowly */}
      <g transform="translate(135 -104)"><circle r="14" fill="#ffd98a" opacity="0.25">{V(on, 'r', '10;16;10', '3s')}</circle><g>{T(on, 'rotate', '0;90', '8s')}{star8(0, 0, 7, '#d9b25a')}</g><circle r="3" fill="#0e3b33" /></g>
      {/* the crescent moon in the arch, glowing */}
      <g><g>{T(on, 'translate', '0 0;0 -4;0 0', '4s')}
        <circle cx="128" cy="-46" r="26" fill="#ffe9a8" opacity="0.18">{V(on, 'r', '22;30;22', '3.5s')}</circle>
        {crescent(128, -46, 18, '#ffe9a8')}
        <path d="M150 -58 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6 -4 l-4 -1.6 l4 -1.6 Z" fill="#fff6dc">{V(on, 'opacity', '1;0.3;1', '1.6s')}</path>
      </g></g>
      {/* lanterns hanging from the shoulders of the arch */}
      {fanous(on, -12, -18, 6, 0.95, '3.2s')}{fanous(on, 282, -18, 6, 0.95, '3.6s')}
      {/* a step at the foot of the gate, with ketupat hung at the corners */}
      <rect x="-34" y="336" width="338" height="10" rx="2" fill="#0a2a24" stroke="#d9b25a" strokeWidth="1.2" />
      {star8(-21, 341, 3, '#d9b25a')}{star8(291, 341, 3, '#d9b25a')}
      {ketupat(on, 6, 326, 0.9, '2.8s')}{ketupat(on, 264, 326, 0.9, '3.2s')}
    </g>
  )
};

const FRAMES: Record<FrameKind, { back: L; front: L }> = { ginger, board, phantom, moon, arcade, pavilion, arch, office, post, sleeper, archive };

/** one layer of a frame, laid over a card whose box is `scale`× the 270×320 card */
export function ClueFrameLayer({ kind, layer, still, scale = 1 }: { kind: FrameKind; layer: 'back' | 'front'; still?: boolean; scale?: number }) {
  const calm = useCalm();
  const p = PAD[kind];
  const vw = CARD.w + 2 * p.p, vh = CARD.h + p.t + p.b;
  return (
    <svg aria-hidden className="pointer-events-none absolute" viewBox={`${-p.p} ${-p.t} ${vw} ${vh}`}
      style={{ left: -p.p * scale, top: -p.t * scale, width: vw * scale, height: vh * scale, overflow: 'visible', zIndex: layer === 'front' ? 2 : 0 }}>
      {FRAMES[kind][layer](!calm && !still)}
    </svg>
  );
}

/* ---------------------------------------------------------------- lobby seats
 * The same three skins dress a player's seat card in the room lobby. A seat's width follows the grid, so every
 * piece is drawn from the measured width and height, never stretched: corners and edges stay put and sharp. */

type S = (w: number, h: number, on: boolean) => ReactNode;
const SEAT: Record<FrameKind, { back: S; front: S }> = {
  sleeper: {
    back: (w, h, on) => (
      <g>
        <rect x="-10" y="-30" width={w + 20} height="34" rx="6" fill="#0a1030" />
        <g>{T(on, 'translate', `${w + 20} 0;-20 0`, '1.6s')}<path d="M0 -26 V4" stroke="#05051a" strokeWidth="3" /></g>
        <path d={`M-10 2 Q${w / 3} -12 ${w / 2} -4 Q${w * 0.75} -14 ${w + 10} 2 Z`} fill="#1a1a40" />
        <rect x="-10" y="-30" width={w + 20} height="34" rx="6" fill="none" stroke="#b8862a" strokeWidth="2.5" />
      </g>
    ),
    front: (w, h, on) => (
      <g>
        <rect x="-2" y="-2" width={w + 4} height={h + 4} rx="4" fill="none" stroke="#7a4a24" strokeWidth="2.5" />
        <g transform="translate(-6 -4) rotate(-14)"><path d="M0 0 H26 V5 a3 3 0 0 0 0 6 V16 H0 V11 a3 3 0 0 0 0 -6 Z" fill="#f2dca8" stroke="#8a6a3a" strokeWidth="0.8" /><circle cx="21" cy="8" r="1.8" fill="#3a1e0a" /></g>
      </g>
    )
  },
  archive: {
    back: (w, h) => (
      <g>
        <rect x="-10" y="-30" width={w + 20} height="34" rx="3" fill="#2a1a0e" />
        {Array.from({ length: Math.max(6, Math.round(w / 9)) }, (_, i) => <rect key={i} x={-8 + i * 9} y={-26 + (i % 3) * 3} width="8" height={30 - (i % 3) * 3} fill={BOOKC[i % BOOKC.length]} stroke="#140a04" strokeWidth="0.5" />)}
      </g>
    ),
    front: (w, h, on) => (
      <g>
        <rect x="-2" y="-2" width={w + 4} height={h + 4} rx="3" fill="none" stroke="#c9a24a" strokeWidth="2" />
        <g transform={`translate(${w - 14} -6)`}><g>{T(on, 'rotate', '-5;5;-5', '3s')}<path d="M0 0 V22 L4 18 L8 22 V0 Z" fill="#8a1424" /></g></g>
        <g transform="translate(8 -2)"><rect x="-3" y="-12" width="6" height="12" rx="1" fill="#f6ecd6" /><path d="M0 -13 q-2 -3 0 -7 q2 4 0 7 Z" fill="#ffb84a">{V(on, 'opacity', '0.8;1;0.85;1', '0.8s')}</path></g>
      </g>
    )
  },
  post: {
    back: (w, h, on) => (
      <g>
        {/* a strip of pigeonholes behind the top of the seat, letters in them */}
        <rect x="-10" y="-30" width={w + 20} height="34" rx="3" fill="#5a2a1e" />
        {Array.from({ length: Math.max(3, Math.round(w / 34)) }, (_, i) => { const cw = (w + 12) / Math.max(3, Math.round(w / 34)); return (
          <g key={i}>
            <rect x={-6 + i * cw + 1} y="-26" width={cw - 2} height="28" rx="1.5" fill="#2a1008" />
            {i % 2 === 0 && <g>{T(on, 'translate', '0 0;0 -2;0 0', `${2.2 + i * 0.3}s`)}{envelope(-6 + i * cw + cw / 2, -8, Math.min(22, cw - 8), POST_ENV[i % POST_ENV.length], i)}</g>}
          </g>
        ); })}
      </g>
    ),
    front: (w, h, on) => (
      <g>
        <defs><pattern id="pf-airmail-s" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fff6f2" /><rect width="3.4" height="10" fill="#d6164a" /><rect x="5" width="3.4" height="10" fill="#ff8aac" /></pattern></defs>
        <path fillRule="evenodd" d={`M-4 -4 H${w + 4} V${h + 4} H-4 Z M0 0 H${w} V${h} H0 Z`} fill="url(#pf-airmail-s)" />
        <g transform={`translate(${w / 2} -2)`}>
          <circle r="8" fill="#b80c3a" stroke="#7a0824" strokeWidth="1" />
          <path d="M0 3.6 C-5 0.6 -2.8 -3.6 0 -1.2 C2.8 -3.6 5 0.6 0 3.6 Z" fill="#7a0824">{V(on, 'opacity', '0.8;1;0.8', '1.6s')}</path>
        </g>
      </g>
    )
  },
  office: {
    back: (w, h, on) => (
      <g>
        {/* a strip of rainy window behind the top of the seat */}
        <rect x="-10" y="-30" width={w + 20} height="34" rx="3" fill="#3a2414" />
        <rect x="-6" y="-26" width={w + 12} height="28" rx="2" fill="#0f1a2a" />
        {Array.from({ length: Math.max(4, Math.round(w / 22)) }, (_, i) => (
          <path key={i} d={`M${4 + i * 22} -26 l-2 10`} stroke="#bcd6ee" strokeWidth="1" strokeLinecap="round" opacity="0.5">{T(on, 'translate', '0 0;-4 26', `${0.9 + (i % 3) * 0.2}s`, `${-(i % 4) * 0.3}s`)}</path>
        ))}
        <rect x={w / 2 - 3} y="-26" width="6" height="28" fill="#4a2e18" />
      </g>
    ),
    front: (w, h, on) => (
      <g>
        <rect x="-2" y="-2" width={w + 4} height={h + 4} rx="3" fill="none" stroke="#5a3a1e" strokeWidth="2.5" />
        {[[0.2, -2], [0.62, -2], [1, 0.4], [0, 0.7]].map(([fx, fy], i) => <circle key={i} cx={w * fx + (fx === 1 ? 2 : fx === 0 ? -2 : 0)} cy={fy < 0 ? -2 : h * fy} r="1.6" fill="#e6f2ff" opacity="0.8" />)}
        {/* a drop gathering at the bottom edge and falling */}
        <path d={`M${w * 0.8} ${h + 2} q-2 3 0 4 q2 -1 0 -4 Z`} fill="#cfe4f8" opacity="0">{V(on, 'opacity', '0;1;1;0', '2.2s')}{T(on, 'translate', '0 0;0 0;0 14;0 14', '2.2s')}</path>
      </g>
    )
  },
  pavilion: {
    back: (w, h) => <path fillRule="evenodd" d={`M-9 -4 H${w + 9} V${h + 8} H-9 Z M0 0 H${w} V${h} H0 Z`} fill="#a3121f" stroke="#5a0810" strokeWidth="2" />,
    front: (w, h, on) => (
      <g>
        <rect x="-2" y="-2" width={w + 4} height={h + 4} rx="4" fill="none" stroke="#e8b84a" strokeWidth="2" />
        {skyLantern(on, w * 0.25, -30, 0.6, 26, '6s', '0s')}{skyLantern(on, w * 0.75, -34, 0.5, 22, '7s', '3s')}
        <path d={`M-20 -2 Q-10 -3 -6 -12 L${w * 0.18} -24 H${w * 0.82} L${w + 6} -12 Q${w + 10} -3 ${w + 20} -2 Q${w + 12} -18 ${w * 0.82} -31 H${w * 0.18} Q-12 -18 -20 -2 Z`} fill="#1f5c4c" stroke="#0e2e26" strokeWidth="1.5" strokeLinejoin="round" />
        {Array.from({ length: Math.max(5, Math.round(w / 14)) }, (_, i) => { const n = Math.max(5, Math.round(w / 14)), x = w * 0.18 + (w * 0.64 * (i + 0.5)) / n; return <path key={i} d={`M${x} -25 V-30`} stroke="#164638" strokeWidth="1.2" />; })}
        <path d={`M-20 -2 Q-10 -3 -6 -12 L${w * 0.18} -24 H${w * 0.82} L${w + 6} -12 Q${w + 10} -3 ${w + 20} -2`} fill="none" stroke="#e8b84a" strokeWidth="2" strokeLinecap="round" />
        <path d={`M${w * 0.18} -31 H${w * 0.82}`} stroke="#e8b84a" strokeWidth="2" strokeLinecap="round" />
        <circle cx={w / 2} cy="-36" r="7" fill="#ffb03a" opacity="0.3">{V(on, 'r', '5;9;5', '2s')}</circle>
        <circle cx={w / 2} cy="-35" r="3.5" fill="#ffe08a" stroke="#c99a3e" strokeWidth="1" />
        {redLantern(on, -13, -3, 4, 0.48, '3s')}{redLantern(on, w + 13, -3, 4, 0.48, '3.4s')}
        {blossom(w - 6, h + 4, 2.6)}{blossom(w - 18, h + 6, 2.2)}
      </g>
    )
  },
  arch: {
    back: (w, h, on) => (
      <g>
        <path fillRule="evenodd" d={`M-9 ${h + 7} V0 Q-9 -26 ${w / 2} -42 Q${w + 9} -26 ${w + 9} 0 V${h + 7} Z M0 0 H${w} V${h} H0 Z`} fill="#0e3b33" stroke="#d9b25a" strokeWidth="1.5" />
        <path d={`M2 0 Q2 -19 ${w / 2} -33 Q${w - 2} -19 ${w - 2} 0 Z`} fill="#0a1d36" />
        {[[0.22, -8], [0.36, -20], [0.7, -22], [0.82, -8], [0.6, -6]].map(([f, y], i) => <circle key={i} cx={w * f} cy={y} r="1.1" fill="#fff6dc">{V(on, 'opacity', '1;0.2;1', `${1.4 + (i % 3) * 0.4}s`, `${i * 0.3}s`)}</circle>)}
      </g>
    ),
    front: (w, h, on) => (
      <g>
        <path d={`M1 1 Q1 -18 ${w / 2} -32 Q${w - 1} -18 ${w - 1} 1`} fill="none" stroke="#d9b25a" strokeWidth="2.2" />
        <rect x="-2" y="-2" width={w + 4} height={h + 4} rx="3" fill="none" stroke="#d9b25a" strokeWidth="2" />
        <g transform={`translate(${w / 2} -44)`}><g>{T(on, 'rotate', '0;90', '8s')}{star8(0, 0, 4, '#d9b25a')}</g></g>
        <g><g>{T(on, 'translate', '0 0;0 -2;0 0', '4s')}<circle cx={w / 2 - 2} cy="-16" r="11" fill="#ffe9a8" opacity="0.2" />{crescent(w / 2 - 2, -16, 7.5, '#ffe9a8')}</g></g>
        {fanous(on, -6, -4, 3, 0.42, '3.2s')}{fanous(on, w + 6, -4, 3, 0.42, '3.6s')}
      </g>
    )
  },
  moon: {
    back: (w, _h, on) => (
      <g>
        <defs><radialGradient id="pf-seat-halo"><stop offset="0.55" stopColor="#fff6dc" stopOpacity="0.45" /><stop offset="1" stopColor="#fff6dc" stopOpacity="0" /></radialGradient></defs>
        <circle cx={w - 4} cy="-8" r="56" fill="url(#pf-seat-halo)">{V(on, 'r', '50;60;50', '5s')}</circle>
        <circle cx={w - 4} cy="-8" r="34" fill="#f6ebc8" />
        {[[w - 14, -18, 6], [w + 6, -4, 4], [w - 6, 10, 7]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#d6c08a" opacity="0.55" />)}
      </g>
    ),
    front: (w, h, on) => (
      <g>
        <rect x="-2" y="-2" width={w + 4} height={h + 4} rx="7" fill="none" stroke="#e8c27a" strokeWidth="2" />
        <g transform={`translate(${w / 2} 0)`}><g>{T(on, 'translate', '0 0;0 -4;0 0', '3s')}
          <path d="M-20 -6 L-18 -28 L-10 -16 L0 -34 L10 -16 L18 -28 L20 -6 Z" fill="#e8c27a" stroke="#8a6420" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="-20" y="-9" width="40" height="6" rx="1.5" fill="#c99a3e" stroke="#8a6420" strokeWidth="1" />
          {[[-18, -28], [0, -34], [18, -28]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill={['#9fd8ff', '#ff8aa8', '#9fd8ff'][i]} />)}
        </g></g>
        <clipPath id={`pf-seat-tide-${w}`}><rect x="-30" y={h - 10} width={w + 60} height="34" /></clipPath>
        <g clipPath={`url(#pf-seat-tide-${w})`}><g>{T(on, 'translate', '0 0;-24 0', '3.5s')}<linearGradient id={`pf-seat-tide-g-${w}`} gradientUnits="userSpaceOnUse" x1="0" y1={h + 2} x2="0" y2={h + 22}><stop offset="0" stopColor="#2a5aa8" /><stop offset="1" stopColor="#2a5aa8" stopOpacity="0" /></linearGradient><path d={`${wave(-24, w + 48, h + 6, 4, 24)} V${h + 22} H-24 Z`} fill={`url(#pf-seat-tide-g-${w})`} /><path d={wave(-24, w + 48, h + 6, 4, 24)} fill="none" stroke="#cfe8ff" strokeWidth="1.2" opacity="0.8" /></g></g>
        {on ? [0, 1].map((i) => <g key={i}><animateMotion dur={`${8 + i * 2}s`} begin={`${-i * 4}s`} repeatCount="indefinite" rotate="auto" path={`M-16 ${h - 20} C-30 ${h * 0.3} 0 -20 ${w * 0.3} -22 C${w * 0.8} -26 ${w + 30} ${h * 0.4} ${w + 14} ${h - 10} C${w * 0.6} ${h + 24} ${w * 0.2} ${h + 20} -16 ${h - 20} Z`} /><g transform="rotate(90) scale(0.7)">{MOTH(i)}</g></g>) : <g transform={`translate(-14 ${h * 0.4}) scale(0.7)`}>{MOTH(0)}</g>}
      </g>
    )
  },
  arcade: {
    back: (w, h) => <path d={`M-12 -38 H${w + 12} V-6 L${w + 16} -2 V${h + 2} L${w + 20} ${h + 8} V${h + 32} H-20 V${h + 8} L-16 ${h + 2} V-2 L-12 -6 Z`} fill="#1a0a3a" stroke="#ff5ea8" strokeWidth="2" strokeLinejoin="round" />,
    front: (w, h, on) => (
      <g>
        <rect x="-4" y="-4" width={w + 8} height={h + 8} rx="7" fill="none" stroke="#5ef2ff" strokeWidth="2.5">{V(on, 'stroke-opacity', '0.6;1;0.6', '1.6s')}</rect>
        <rect x="-8" y="-34" width={w + 16} height="26" rx="4" fill="#2a0a4a" stroke="#ffd84a" strokeWidth="1.5" />
        <text x={w / 2} y="-16" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="900" fontSize="12" letterSpacing="3" fill="#ffe9fb" stroke="#ff5ea8" strokeWidth="0.6">PLAYER</text>
        {Array.from({ length: Math.max(4, Math.floor((w + 8) / 16)) }, (_, i) => <circle key={i} cx={-2 + i * 16} cy="-31" r="2" fill="#ffd84a">{V(on, 'opacity', '1;0.15;0.15;1', '1.4s', `${(i % 4) * 0.35}s`)}</circle>)}
        <g>{T(on, 'rotate', `-18 ${w * 0.2} ${h + 22};18 ${w * 0.2} ${h + 22};-18 ${w * 0.2} ${h + 22}`, '1.8s')}<path d={`M${w * 0.2} ${h + 22} V${h + 10}`} stroke="#c8c8d8" strokeWidth="3" strokeLinecap="round" /><circle cx={w * 0.2} cy={h + 9} r="5" fill="#ff3a5a" /></g>
        {['#5ef2ff', '#ffd84a', '#ff5ea8'].map((c, i) => <circle key={i} cx={w * 0.55 + i * 14} cy={h + 20} r="5" fill={c}>{V(on, 'opacity', '1;0.4;1', '1.2s', `${i * 0.4}s`)}</circle>)}
      </g>
    )
  },
  ginger: {
    back: (w, h) => <path fillRule="evenodd" d={`M-9 -2 H${w + 9} V${h + 8} H-9 Z M0 0 H${w} V${h} H0 Z`} fill="#a8652e" stroke="#6b3a14" strokeWidth="2" />,
    front: (w, h, on) => {
      const m = w / 2, eave = -2, peak = -44;
      const drips = Math.max(6, Math.round((w + 28) / 16));
      const step = (w + 28) / drips;
      return (
        <g>
          <rect x="-2" y="-2" width={w + 4} height={h + 4} rx="5" fill="none" stroke="#fffaf0" strokeWidth="3" strokeDasharray="1.5 6" strokeLinecap="round" />
          <g><rect x={w * 0.7} y={peak + 4} width="14" height="26" fill="#a8652e" stroke="#6b3a14" strokeWidth="2" /><path d={`M${w * 0.7 - 2} ${peak + 4} q9 -5 18 0 v4 h-18 Z`} fill="#fffaf0" />
            {[0, 1].map((i) => <circle key={i} cx={w * 0.7 + 7} cy={peak} r="4" fill="#f4efe8" opacity={on ? 0 : 0.6}>{V(on, 'opacity', '0;0.8;0', '3s', `${i * 1.5}s`)}{T(on, 'translate', `0 0;${6 + i * 3} -22`, '3s', `${i * 1.5}s`)}</circle>)}
          </g>
          <path d={`M-14 ${eave} L${m} ${peak} L${w + 14} ${eave} Z`} fill="#8a4a1c" stroke="#5a2c0c" strokeWidth="2" strokeLinejoin="round" />
          <path d={`M${m} ${peak} L-14 ${eave} M${m} ${peak} L${w + 14} ${eave}`} stroke="#fffaf0" strokeWidth="5" strokeLinecap="round" />
          <path d={scallop(m - (w + 28) * 0.28, m + (w + 28) * 0.28, peak + 22, 4)} fill="none" stroke="#fffaf0" strokeWidth="1.8" />
          <path d={`M-14 ${eave} ${Array.from({ length: drips }, (_, i) => `q${step / 2} ${i % 3 === 0 ? 9 : 5} ${step} 0`).join(' ')}`} fill="#fffaf0" />
          <path d={`M${m - 12} ${peak + 6} q12 -14 24 0 q-6 3 -12 1 q-6 2 -12 -1 Z`} fill="#fff" />
          <circle cx={m} cy={peak + 24} r="6.5" fill="#ffd56a" stroke="#fffaf0" strokeWidth="2.5">{V(on, 'fill', '#ffd56a;#ffe9a8;#ffc94a;#ffd56a', '2.4s')}</circle>
          {[0.08, 0.3, 0.7, 0.92].map((f, i) => { const x = -14 + f * (w + 28); const y = eave + (peak - eave) * (1 - Math.abs(x - m) / (m + 14)); return <path key={i} d={`M${x - 5} ${y + 3} q5 -11 10 0 Z`} fill={GUM[i]} stroke="#fff" strokeWidth="0.8" />; })}
          {[-15, w + 15].map((x, i) => <g key={i}><path d={`M${x} ${h + 8} V${h - 42} a5 5 0 0 ${i ? 0 : 1} ${i ? -10 : 10} 0`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><path d={`M${x} ${h + 8} V${h - 42} a5 5 0 0 ${i ? 0 : 1} ${i ? -10 : 10} 0`} fill="none" stroke="#e0283c" strokeWidth="5" strokeLinecap="round" strokeDasharray="4 5" /></g>)}
          <path d={`M-14 ${h + 6} ${Array.from({ length: 4 }, () => `q${(w + 28) / 8} -8 ${(w + 28) / 4} 0`).join(' ')} v7 H-14 Z`} fill="#fff" />
        </g>
      );
    }
  },
  board: {
    back: (w, h, on) => (
      <g>
        <ellipse cx="0" cy="0" rx="46" ry="40" fill="url(#pf-seat-neb)" />
        <ellipse cx={w} cy={h} rx="52" ry="44" fill="url(#pf-seat-neb2)" />
        <g transform={`rotate(-12 ${w / 2} ${h / 2})`}>
          <ellipse cx={w / 2} cy={h / 2} rx={w / 2 + 22} ry={h / 2 * 0.45} fill="none" stroke="#c9b8ff" strokeWidth="1.2" strokeDasharray="3 5" opacity="0.6" />
          <g>{on ? <animateMotion dur="9s" repeatCount="indefinite" path={`M${w + 22} ${h / 2} A${w / 2 + 22} ${h * 0.225} 0 1 1 -22 ${h / 2} A${w / 2 + 22} ${h * 0.225} 0 1 1 ${w + 22} ${h / 2}`} /> : null}
            <g transform={on ? undefined : `translate(-22 ${h / 2})`}><circle r="7" fill="#ffb86a" /><ellipse rx="12" ry="3" fill="none" stroke="#ffe0b0" strokeWidth="1.5" transform="rotate(-20)" /></g>
          </g>
        </g>
      </g>
    ),
    front: (w, h, on) => {
      const pts: [number, number, number][] = [[-10, -12, 6], [w * 0.3, -18, 4], [w * 0.7, -16, 5], [w + 10, -8, 6], [w + 12, h * 0.55, 4], [w + 8, h + 10, 6], [w * 0.5, h + 14, 4], [-10, h + 8, 5], [-13, h * 0.45, 4]];
      return (
        <g>
          <rect x="-1.5" y="-1.5" width={w + 3} height={h + 3} rx="6" fill="none" stroke="#c9b8ff" strokeWidth="1.5" opacity="0.7" />
          {pts.map(([x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; const len = Math.hypot(x2 - x, y2 - y) + 2; return <path key={i} d={`M${x} ${y} L${x2} ${y2}`} stroke="#ff5a6a" strokeWidth="1.5" strokeDasharray={len} strokeDashoffset="0">{V(on, 'stroke-dashoffset', `${len};0;0;${-len}`, '6s', `${i * 0.4}s`)}</path>; })}
          {pts.map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r * 1.6} fill="#fff6c4" opacity="0.25">{V(on, 'r', `${r};${r * 2.2};${r}`, '2.2s', `${i * 0.2}s`)}</circle><path d={star(x, y, r)} fill="#fff6c4" /></g>)}
          <g transform={`translate(${w / 2} -20)`}><g>{T(on, 'rotate', '-10;10;-10', '4s')}<circle r="13" fill="#fff6c4" opacity="0.2" /><path d="M6 -11 A11 11 0 1 0 6 11 A8.5 8.5 0 1 1 6 -11 Z" fill="#fff1b0" stroke="#c9a640" strokeWidth="1" /></g></g>
          <g opacity="0">{V(on, 'opacity', '0;1;0;0', '5s', '1s')}{T(on, 'translate', `${w + 40} -40;-40 10;-40 10;-40 10`, '5s', '1s')}<path d="M0 0 L36 -8" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.8" /><path d={star(0, 0, 4)} fill="#fff" /></g>
        </g>
      );
    }
  },
  phantom: {
    back: (w, h, on) => {
      const cape = (k: number) => `M${w * 0.15} -6 C${-14 - k} ${h * 0.3} ${-22 - k} ${h * 0.7} ${-20 + k} ${h + 16} Q${w * 0.12} ${h + 6 + k} ${w * 0.25} ${h + 18} L${w * 0.75} ${h + 18} Q${w * 0.88} ${h + 6 + k} ${w + 20 - k} ${h + 16} C${w + 22 + k} ${h * 0.7} ${w + 14 + k} ${h * 0.3} ${w * 0.85} -6 Z`;
      return <path d={cape(0)} fill="#5a0c1c" stroke="#2a040c" strokeWidth="1.5">{V(on, 'd', `${cape(0)};${cape(5)};${cape(0)}`, '3.4s')}</path>;
    },
    front: (w, h, on) => (
      <g>
        {[[0, 0, 0], [w, 0, 90], [w, h, 180], [0, h, 270]].map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M-4 20 V-4 H20 M-4 -4 q11 3 14 14 q-8 0 -14 -14" fill="none" stroke="#d4af37" strokeWidth="2" strokeLinecap="round" /><circle cx="-4" cy="-4" r="2.5" fill="#f4d46a" /></g>)}
        {/* the top hat on the top-right corner, doffed now and then (top-left is the Host tag's) */}
        <g transform={`translate(${w - 26} -4)`}><g>{T(on, 'rotate', '14;14;30;14;14', '5s')}
          <ellipse cx="0" cy="0" rx="30" ry="6" fill="#14101a" stroke="#d4af37" strokeWidth="1.2" />
          <path d="M-18 0 L-15 -30 Q0 -35 15 -30 L18 0 Z" fill="#14101a" stroke="#2a2232" strokeWidth="1.5" />
          <path d="M-17 -8 Q0 -4 17 -8 L17.5 -2 Q0 2 -17.5 -2 Z" fill="#8a1a30" />
        </g></g>
        {/* a rose laid on the bottom-left corner, shedding petals */}
        <g transform={`translate(0 ${h})`}>
          <path d="M28 10 Q10 2 -10 -16" stroke="#2f6a2a" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M12 4 q-2 -12 -12 -10 q2 10 12 10 Z" fill="#3f8a38" />
          <g>{T(on, 'rotate', '-6 -10 -16;6 -10 -16;-6 -10 -16', '3s')}<circle cx="-10" cy="-16" r="10" fill="#c0143c" /><path d="M-16 -18 q6 -8 12 0 q-2 6 -6 6 q-5 0 -6 -6 Z" fill="#8a0c28" stroke="#e0204a" strokeWidth="1" /></g>
          {on && [0, 1].map((i) => <path key={i} d="M0 0 q3 -3 6 0 q-3 3 -6 0" fill="#e0204a" opacity="0">{V(on, 'opacity', '0;1;1;0', `${3.2 + i * 0.6}s`, `${i * 1.3}s`)}{T(on, 'translate', `-10 -10;${8 + i * 14} 26`, `${3.2 + i * 0.6}s`, `${i * 1.3}s`)}</path>)}
        </g>
      </g>
    )
  }
};
/** how far a seat's dressing reaches past the card, so the grid can leave room */
export const SEAT_PAD: Record<FrameKind, { t: number; p: number; b: number }> = { ginger: { t: 50, p: 20, b: 16 }, board: { t: 36, p: 36, b: 26 }, phantom: { t: 42, p: 26, b: 24 }, moon: { t: 70, p: 34, b: 22 }, arcade: { t: 40, p: 22, b: 34 }, pavilion: { t: 46, p: 28, b: 14 }, arch: { t: 50, p: 20, b: 12 }, office: { t: 34, p: 14, b: 12 }, post: { t: 34, p: 10, b: 10 }, sleeper: { t: 34, p: 12, b: 10 }, archive: { t: 34, p: 12, b: 10 } };

export function SeatFrameLayer({ kind, layer, w, h }: { kind: FrameKind; layer: 'back' | 'front'; w: number; h: number }) {
  const calm = useCalm();
  const p = SEAT_PAD[kind];
  const vw = w + 2 * p.p, vh = h + p.t + p.b;
  return (
    <svg aria-hidden className="pointer-events-none absolute" viewBox={`${-p.p} ${-p.t} ${vw} ${vh}`}
      style={{ left: -p.p, top: -p.t, width: vw, height: vh, overflow: 'visible', zIndex: layer === 'front' ? 2 : 0 }}>
      {kind === 'board' && layer === 'back' && <defs><radialGradient id="pf-seat-neb"><stop offset="0" stopColor="#8a5cff" stopOpacity="0.7" /><stop offset="1" stopColor="#8a5cff" stopOpacity="0" /></radialGradient><radialGradient id="pf-seat-neb2"><stop offset="0" stopColor="#3ad6c8" stopOpacity="0.55" /><stop offset="1" stopColor="#3ad6c8" stopOpacity="0" /></radialGradient></defs>}
      {SEAT[kind][layer](w, h, !calm)}
    </svg>
  );
}
