import type { ReactNode } from 'react';
import { useCalm } from '../lib/motion';

/* Clue card frames: a few skins turn the whole card into something, drawn around and over its edges.
 * Every frame is drawn for a 270×320 card at (0,0); `PAD` says how far it spills past each edge so the
 * card can be fitted with room for it. `back` layers sit behind the card, `front` layers over its border. */

export type FrameKind = 'ginger' | 'board' | 'phantom';
export const CARD = { w: 270, h: 320 };
export const PAD: Record<FrameKind, { t: number; p: number; b: number }> = {
  ginger: { t: 104, p: 26, b: 22 },
  board: { t: 44, p: 30, b: 30 },
  phantom: { t: 70, p: 38, b: 36 }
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

const FRAMES: Record<FrameKind, { back: L; front: L }> = { ginger, board, phantom };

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
