import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { MothSkin } from '../lib/cosmetics';
import { Face, Frame } from './BreezeLunas';
import type { LunaMood } from './PassLunaFx';

/* The Origami Lunas (28 January – 7 February 2027). Luna has been folded out of paper: every piece is flat facets in
 * a light and a dark shade with crisp creases. The Mythicals are the Paper Crane, whose show unfolds her into a flat
 * square and folds her back while little cranes fly off, and the Paper Fox, whose tail fans out fold by fold as she
 * hops. The Legendaries are the Paper Boat, rocking on a drawn sea, and the Paper Lantern, whose folds breathe with
 * the light inside. The four Epics are a folded paper moth, each with a little folded friend (`acc`). */

type P = { s: MothSkin; size?: number; beat?: number; style?: CSSProperties; className?: string; idle?: number; flying?: boolean; mood?: LunaMood; rising?: boolean };
const D = '4.6s';

/** a paper crane that flies off during a show */
function MiniCrane({ x, y, d, c }: { x: number; y: number; d: number; c: string }) {
  return (
    <g opacity="0">
      <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.5;0.6;1" dur={D} fill="freeze" />
      <animateTransform attributeName="transform" type="translate" values={`0 0;0 0;${x} ${y}`} keyTimes="0;0.5;1" dur={D} fill="freeze" />
      <path d="M-6 0 L0 -2 L6 0 L0 1.4 Z M0 -1 L-3 -6 L0 -2 Z M0 -1 L3 -6 L0 -2 Z" fill={c} stroke="#ffffff" strokeWidth="0.3">
        <animateTransform attributeName="transform" type="scale" values="1 1;1 -0.4;1 1" dur={`${0.4 + d * 0.1}s`} repeatCount="indefinite" />
      </path>
    </g>
  );
}

export function CraneLuna({ s, size, style, className, idle = 0, flying, mood, rising }: P) {
  const showing = idle > 0;
  const flap = flying || rising ? '0.4s' : '1.6s';
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth>
      {/* the show: a flat sheet of paper with its crease lines, where she unfolds */}
      {showing && (
        <g opacity="0">
          <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.15;0.25;0.42;0.55" dur={D} fill="freeze" />
          <g transform="rotate(45)">
            <rect x="-30" y="-30" width="60" height="60" fill={s.w1} stroke={s.edge} strokeWidth="0.8" />
            <path d="M-30 -30 L30 30 M30 -30 L-30 30 M0 -30 V30 M-30 0 H30" stroke={s.edge} strokeWidth="0.5" strokeDasharray="2 1.5" opacity="0.7" />
          </g>
        </g>
      )}
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur={flying ? '1.4s' : '3.6s'} repeatCount="indefinite" />
        <g>
          {showing && <animateTransform attributeName="transform" type="scale" values="1;1;0.05;0.05;1;1" keyTimes="0;0.12;0.22;0.44;0.56;1" dur={D} fill="freeze" />}
          <g>
            {showing && <animateTransform attributeName="transform" type="rotate" values="0;0;360;360" keyTimes="0;0.44;0.62;1" dur={D} fill="freeze" />}
            {/* the wings: two tall folded triangles, beating */}
            {[-1, 1].map((d) => (
              <g key={d}>
                <animateTransform attributeName="transform" type="scale" values="1 1;1 0.35;1 1" dur={flap} begin={`${d > 0 ? 0.05 : 0}s`} repeatCount="indefinite" />
                <path d={`M0 -2 L${d * 40} -46 L${d * 10} -4 Z`} fill={s.w1} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
                <path d={`M0 -2 L${d * 40} -46 L${d * 4} -10 Z`} fill={s.w2} opacity="0.55" />
              </g>
            ))}
            {/* the neck and head, the tail */}
            <path d="M-6 4 L-34 -16 L-30 -14 L-38 -18 L-26 -8 Z" fill={s.w2} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M6 4 L34 -18 L10 8 Z" fill={s.w1} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
            {/* the body: a folded diamond with her face on it */}
            <path d="M0 -10 L16 6 L0 18 L-16 6 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
            <path d="M0 -10 L0 18 M-16 6 L16 6" stroke={s.edge} strokeWidth="0.5" opacity="0.4" />
            <path d="M0 -10 L16 6 L0 6 Z" fill={s.w2} opacity="0.25" />
            <Face s={s} y={4} w={5} mood={mood} />
          </g>
        </g>
      </g>
      {showing && [[-56, -40, 0], [52, -48, 1], [-40, 36, 2], [60, 30, 3]].map(([x, y, d]) => <MiniCrane key={d} x={x} y={y} d={d} c={d % 2 ? s.w1 : s.w2} />)}
    </Frame>
  );
}

export function PaperFoxLuna({ s, size, style, className, idle = 0, flying, mood }: P) {
  const showing = idle > 0;
  const tails = [-36, -18, 0, 18, 36];
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth>
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -2;0 2;0 -2" dur={flying ? '1.4s' : '3.4s'} repeatCount="indefinite" />
        <g>
          {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -18;0 0;0 -8;0 0" keyTimes="0;0.5;0.6;0.7;0.78;0.86" dur={D} fill="freeze" />}
          {/* the tail: one fold at rest, a fan of folds in the show */}
          <g transform="translate(14 22)">
            {tails.map((r, i) => (
              <g key={i} opacity={i === 2 ? 1 : showing ? 0 : 0}>
                {showing && i !== 2 && <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.15;0.3;0.8;0.95" dur={D} fill="freeze" />}
                <g transform={`rotate(${r - 40})`}>
                  {i === 2 && <animateTransform attributeName="transform" type="rotate" values="-48;-32;-48" dur="1.6s" repeatCount="indefinite" />}
                  <path d="M0 0 L8 -34 L-4 -30 Z" fill={i % 2 ? s.w2 : s.w1} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
                  <path d="M8 -34 L2 -40 L-4 -30 Z" fill="#ffffff" stroke={s.edge} strokeWidth="0.6" />
                </g>
              </g>
            ))}
          </g>
          {/* the body: a folded triangle */}
          <path d="M-16 6 L18 6 L4 34 Z" fill={s.w2} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
          <path d="M-16 6 L4 34 L0 6 Z" fill={s.w1} opacity="0.6" />
          {/* the head: ears, a wide folded face and a pointed muzzle */}
          {[-1, 1].map((d) => (
            <g key={d}>
              <animateTransform attributeName="transform" type="rotate" values={`0 ${d * 16} -18;${d * -10} ${d * 16} -18;0 ${d * 16} -18;0 ${d * 16} -18`} keyTimes="0;0.1;0.2;1" dur={`${2.8 + (d > 0 ? 0.5 : 0)}s`} repeatCount="indefinite" />
              <path d={`M${d * 6} -18 L${d * 24} -40 L${d * 26} -14 Z`} fill={s.w1} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
              <path d={`M${d * 12} -20 L${d * 22} -34 L${d * 22} -18 Z`} fill={s.spot} opacity="0.7" />
            </g>
          ))}
          <path d="M-30 -18 L30 -18 L0 14 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
          <path d="M-30 -18 L0 -6 L30 -18 M0 -6 L0 14" stroke={s.edge} strokeWidth="0.5" opacity="0.4" fill="none" />
          <path d="M-30 -18 L0 -6 L-14 -2 Z" fill={s.w1} opacity="0.35" />
          <path d="M-3 9 L3 9 L0 14 Z" fill={s.eye} />
          <Face s={s} y={-8} w={8} mood={mood} mouth={false} />
        </g>
      </g>
      {/* the show: paper confetti */}
      {showing && Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return (
        <rect key={k} x="-2" y="-2" width="4" height="4" fill={k % 2 ? s.w1 : s.w2} opacity="0" transform={`rotate(${k * 30})`}>
          <animateTransform attributeName="transform" type="translate" values={`0 0;0 0;${Math.cos(a) * 54} ${Math.sin(a) * 46}`} keyTimes="0;0.6;0.9" dur={D} fill="freeze" />
          <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.6;0.66;0.95" dur={D} fill="freeze" />
        </rect>
      ); })}
    </Frame>
  );
}

export function PaperBoatLuna({ s, size, style, className, idle = 0, flying, mood }: P) {
  const id = useId().replace(/:/g, '');
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying}>
      {/* the drawn sea, sliding */}
      <defs><clipPath id={`sea${id}`}><rect x="-60" y="18" width="120" height="30" /></clipPath></defs>
      <g clipPath={`url(#sea${id})`}>
        <g><animateTransform attributeName="transform" type="translate" values="0 0;-24 0" dur="2s" repeatCount="indefinite" />
          {[24, 32].map((y, i) => <path key={y} d={`M-72 ${y} ${Array.from({ length: 8 }, () => 'q6 -5 12 0 t12 0').join(' ')}`} stroke={i ? s.w2 : s.edge} strokeWidth="1.4" fill="none" opacity={i ? 0.5 : 0.8} />)}
        </g>
      </g>
      <g key={idle}>
        <animateTransform attributeName="transform" type="rotate" values="-6 0 24;6 0 24;-6 0 24" dur={flying ? '1.2s' : '3s'} repeatCount="indefinite" />
        {/* the sail: a folded triangle with a little flag */}
        <path d="M0 -40 L0 8 L24 8 Z" fill={s.w1} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M0 -40 L0 8 L10 8 Z" fill={s.w2} opacity="0.35" />
        <path d="M0 -40 L-14 -34 L0 -30 Z" fill={s.spot}><animateTransform attributeName="transform" type="scale" values="1 1;0.6 1;1 1" dur="0.8s" repeatCount="indefinite" /></path>
        {/* Luna in the boat: her face peeking over the side, her little moth wings behind */}
        {[-1, 1].map((d) => <path key={d} d={`M${d * 4} -2 C${d * 18} -16 ${d * 26} -10 ${d * 20} 2 Z`} fill={s.w2} stroke={s.edge} strokeWidth="0.6" opacity="0.9"><animateTransform attributeName="transform" type="scale" values="1 1;0.7 1;1 1" dur="1.2s" repeatCount="indefinite" /></path>)}
        <circle cx="-12" cy="4" r="9" fill={s.body} stroke={s.edge} strokeWidth="0.8" />
        <g transform="translate(-12 0)"><Face s={s} y={3} w={3.6} mood={mood} /></g>
        {/* the paper boat */}
        <path d="M-34 10 L34 10 L24 26 L-24 26 Z" fill={s.w1} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
        <path d="M-34 10 L-12 10 L0 -4 L12 10 L34 10" fill={s.w2} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" opacity="0.85" />
        <path d="M-24 26 L0 10 L24 26" stroke={s.edge} strokeWidth="0.5" fill="none" opacity="0.4" />
      </g>
    </Frame>
  );
}

export function PaperLanternLuna({ s, size, style, className, idle = 0, flying, mood }: P) {
  const id = useId().replace(/:/g, '');
  const folds = [-24, -12, 0, 12, 24];
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={<radialGradient id={`lg${id}`}><stop offset="0" stopColor="#fff6c8" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>}>
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur={flying ? '1.4s' : '3.6s'} repeatCount="indefinite" />
        <path d="M0 -50 V-36" stroke={s.edge} strokeWidth="1" />
        <rect x="-10" y="-38" width="20" height="5" rx="1.5" fill={s.edge} />
        <g>
          <animateTransform attributeName="transform" type="scale" values="1 1;1.04 0.94;1 1" dur="2.6s" repeatCount="indefinite" />
          <ellipse cx="0" cy="0" rx="28" ry="30" fill={`url(#lg${id})`}><animate attributeName="opacity" values="0.7;1;0.8;1;0.7" dur="1.8s" repeatCount="indefinite" /></ellipse>
          {/* the accordion folds, light and dark in turn */}
          {folds.map((y, i) => { const w = 26 - Math.abs(y) * 0.35; return <path key={y} d={`M${-w} ${y - 6} L${w} ${y - 6} L${w + 2} ${y + 6} L${-w - 2} ${y + 6} Z`} fill={i % 2 ? s.w2 : s.w1} stroke={s.edge} strokeWidth="0.6" opacity="0.88" />; })}
          <ellipse cx="0" cy="2" rx="14" ry="11" fill={s.body} opacity="0.85" />
          <Face s={s} y={0} w={5} mood={mood} />
        </g>
        <rect x="-10" y="31" width="20" height="5" rx="1.5" fill={s.edge} />
        <g><animateTransform attributeName="transform" type="rotate" values="-10 0 36;10 0 36;-10 0 36" dur="2.2s" repeatCount="indefinite" />
          <path d="M0 36 V44" stroke={s.spot} strokeWidth="1" />
          <path d="M-3 44 L3 44 L2 56 L-2 56 Z" fill={s.spot} />
        </g>
      </g>
    </Frame>
  );
}

export function FoldLuna({ s, size, style, className, idle = 0, flying, mood }: P) {
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying}>
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -2;0 2;0 -2" dur={flying ? '1.3s' : '3.2s'} repeatCount="indefinite" />
        {/* four folded wings */}
        {[-1, 1].map((d) => (
          <g key={d}>
            <animateTransform attributeName="transform" type="scale" values="1 1;0.55 1;1 1" dur={flying ? '0.35s' : '1s'} repeatCount="indefinite" />
            <path d={`M${d * 3} -4 L${d * 34} -30 L${d * 30} 0 Z`} fill={s.w1} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
            <path d={`M${d * 3} -4 L${d * 34} -30 L${d * 20} -6 Z`} fill={s.w2} opacity="0.4" />
            <path d={`M${d * 3} 2 L${d * 26} 4 L${d * 16} 24 Z`} fill={s.w2} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
          </g>
        ))}
        <path d="M0 -14 L6 0 L0 22 L-6 0 Z" fill={s.body} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
        {[-1, 1].map((d) => <path key={`a${d}`} d={`M${d * 2} -13 L${d * 10} -26`} stroke={s.edge} strokeWidth="1" strokeLinecap="round" />)}
        <Face s={s} y={-4} w={3.4} mood={mood} />
      </g>
      {/* her little folded friend */}
      {s.acc === 'ofrog' && (
        <g transform="translate(30 30)"><g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 0;-6 -12;-12 0;-12 0;-6 -12;0 0" keyTimes="0;0.2;0.3;0.4;0.6;0.7;0.8" dur="3s" repeatCount="indefinite" />
          <path d="M-8 4 L0 -6 L8 4 Z" fill="#7ac85a" stroke="#2a6a2a" strokeWidth="0.6" /><path d="M-8 4 L-11 8 L-4 6 Z M8 4 L11 8 L4 6 Z" fill="#5aa83a" />
          <circle cx="-3" cy="-3" r="1.4" fill="#fff" /><circle cx="3" cy="-3" r="1.4" fill="#fff" /><circle cx="-3" cy="-3" r="0.6" fill="#000" /><circle cx="3" cy="-3" r="0.6" fill="#000" />
        </g></g>
      )}
      {s.acc === 'ofish' && (
        <g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="7s" repeatCount="indefinite" />
          <g transform="translate(0 44)"><path d="M-8 0 L4 -5 L8 0 L4 5 Z" fill="#ff9a4a" stroke="#a84a1a" strokeWidth="0.6" /><path d="M-8 0 L-14 -5 L-14 5 Z" fill="#ff7a2a"><animateTransform attributeName="transform" type="scale" values="1 1;1 0.5;1 1" dur="0.5s" repeatCount="indefinite" /></path><circle cx="3" cy="-1" r="0.8" fill="#000" /></g>
        </g>
      )}
      {s.acc === 'ostar' && (
        <g transform="translate(-34 -34)"><g><animateTransform attributeName="transform" type="rotate" values="0;72" dur="2.4s" repeatCount="indefinite" />
          <path d="M0 -9 L2.6 -3 L9 -3 L4 1.4 L5.6 8 L0 4.4 L-5.6 8 L-4 1.4 L-9 -3 L-2.6 -3 Z" fill="#ffd84a" stroke="#a8781a" strokeWidth="0.6" />
          <path d="M0 -9 L0 4.4 M-9 -3 L4 1.4" stroke="#a8781a" strokeWidth="0.4" opacity="0.6" />
          <animate attributeName="opacity" values="0.7;1;0.7" dur="1.2s" repeatCount="indefinite" />
        </g></g>
      )}
      {s.acc === 'oheart' && (
        <g transform="translate(32 -30)"><g><animateTransform attributeName="transform" type="scale" values="1;1.2;1;1.12;1;1" keyTimes="0;0.1;0.2;0.3;0.4;1" dur="1.6s" repeatCount="indefinite" />
          <path d="M0 8 L-9 -1 L-5 -6 L0 -2 L5 -6 L9 -1 Z" fill="#ff6a8a" stroke="#a8143a" strokeWidth="0.6" strokeLinejoin="round" />
          <path d="M0 -2 L0 8 M-5 -6 L-2 2 M5 -6 L2 2" stroke="#a8143a" strokeWidth="0.4" opacity="0.6" />
        </g></g>
      )}
    </Frame>
  );
}
