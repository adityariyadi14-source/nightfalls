import { useEffect, useId, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';
import type { FrameDef, MothSkin } from '../lib/cosmetics';
import { consTheme } from '../lib/cosmetics';
import { LunaCons } from './LunaCons';

/* Luna, the moth who flies to the moon. Drawn in SVG so every skin is just a set of colours and a
 * pattern; her wings beat on the compositor (CSS), faster when she climbs. Some skins change her shape
 * (an owl, a firefly), and the Mythical ones have a show of their own when left alone for a while
 * (`idle` counts the shows: each new number plays it once) and a trail when they fly (`LunaTrail`). */

export const LUNA_DEFAULT: MothSkin = { w1: '#f1ecff', w2: '#b8c6ff', edge: '#8e97d8', spot: '#7380f0', body: '#f6f2ff', eye: '#1b1530', glow: '#cfe3ff' };

/** the skins that put on an idle show and leave a trail */
export const hasShow = (s?: MothSkin) => s?.fx === 'skull' || s?.fx === 'fire' || s?.fx === 'owl' || s?.fx === 'bunny' || s?.fx === 'kitty' || s?.fx === 'bat';
export const hasTrail = (s?: MothSkin) => hasShow(s) || s?.fx === 'firefly' || s?.fx === 'xmas' || s?.fx === 'lantern';

/** A small skull, for the Death's-head. */
const SKULL = 'M0 -5 C3 -5 5 -3 5 0 C5 2 4 3 3 3.5 L3 5 L-3 5 L-3 3.5 C-4 3 -5 2 -5 0 C-5 -3 -3 -5 0 -5 Z M-2.2 -0.8 a1.3 1.4 0 1 0 0.01 0 Z M2.2 -0.8 a1.3 1.4 0 1 0 0.01 0 Z';

type P = { skin?: MothSkin; size?: number; beat?: number; style?: CSSProperties; className?: string; idle?: number; flying?: boolean };

export function Luna(p: P) {
  const s = p.skin ?? LUNA_DEFAULT;
  if (s.shape === 'owl') return <Owl {...p} s={s} />;
  if (s.shape === 'firefly') return <Firefly {...p} s={s} />;
  if (s.shape === 'bunny') return <Bunny {...p} s={s} />;
  if (s.shape === 'kitty') return <Kitty {...p} s={s} />;
  if (s.shape === 'bat') return <Bat {...p} s={s} />;
  return <Moth {...p} s={s} />;
}

/** a pair of wings: the outer group takes the one-off show (fold, spread), the inner one the steady beat */
function Wings({ beat, show, children }: { beat: number; show?: string; children: React.ReactNode }) {
  return (
    <>
      <g className={show ? `${show}` : undefined}><g className="luna-wing" style={{ animationDuration: `${beat}s` }}>{children}</g></g>
      <g className={show ? `${show} luna-show-r` : undefined}><g className="luna-wing luna-wing-r" style={{ animationDuration: `${beat}s` }}><g transform="scale(-1 1)">{children}</g></g></g>
    </>
  );
}

function Moth({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const wing = `w${id}`, hind = `h${id}`, aura = `a${id}`;
  const showing = idle > 0 && hasShow(s);
  const fold = showing ? (s.fx === 'fire' ? 'luna-show-rise' : 'luna-show-fold') : undefined;
  const wingL = (
    <>
      <path d="M0 -6 C-18 -34 -52 -40 -58 -24 C-62 -12 -44 2 -6 4 Z" fill={`url(#${wing})`} stroke={s.edge} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M-2 4 C-30 6 -46 22 -38 34 C-34 40 -26 38 -22 46 C-18 54 -14 52 -12 44 C-10 30 -4 18 -2 8 Z" fill={`url(#${hind})`} stroke={s.edge} strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="-36" cy="-18" r="5.5" fill={s.spot} opacity="0.9" />
      <circle cx="-36" cy="-18" r="2.4" fill="#fff" opacity="0.85" />
      <circle cx="-24" cy="24" r="4" fill={s.spot} opacity="0.75" />
      <path d="M-4 -2 C-20 -16 -36 -26 -54 -26 M-4 0 C-22 -6 -40 -8 -58 -16" stroke={s.edge} strokeWidth="0.7" fill="none" opacity="0.45" />
      {s.fx === 'atlas' && <path d="M-46 -22 l6 -4 l2 7 z M-30 20 l5 -3 l2 6 z" fill="#fff6d6" opacity="0.9" />}
      {s.fx === 'berry' && (
        <>
          {/* strawberry seeds and a little leaf at the wing root */}
          {[[-44, -24], [-50, -18], [-38, -30], [-30, -22], [-42, -12], [-20, -14], [-30, 14], [-36, 26], [-24, 30], [-18, 40]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="1.1" ry="1.7" transform={`rotate(-20 ${x} ${y})`} fill="#fff6c4" opacity="0.9" />)}
          <path d="M-6 -4 q-6 -6 -12 -4 q4 4 12 4z" fill="#5ac46a" />
        </>
      )}
      {s.fx === 'candy' && (
        <>
          {/* cotton-candy puffs and sparkles */}
          {[[-46, -22, 6], [-36, -30, 5], [-52, -12, 4], [-30, 24, 5], [-22, 36, 4]].map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill="#fff" opacity="0.35" />)}
          {[[-28, -16], [-44, 4], [-30, 34]].map(([x, y], k) => <path key={`s${k}`} d={`M${x} ${y - 3} L${x + 1} ${y - 1} L${x + 3} ${y} L${x + 1} ${y + 1} L${x} ${y + 3} L${x - 1} ${y + 1} L${x - 3} ${y} L${x - 1} ${y - 1} Z`} fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" begin={`${k * 0.5}s`} repeatCount="indefinite" /></path>)}
        </>
      )}
      {s.fx === 'wisp' && [[-44, -22, 0], [-30, -30, 0.6], [-30, 22, 1.2]].map(([x, y, d], k) => (
        <g key={`wp${k}`}><path d={`M${x} ${y + 4} C${x - 4} ${y}, ${x - 1} ${y - 4}, ${x} ${y - 8} C${x + 1} ${y - 4}, ${x + 4} ${y}, ${x} ${y + 4} Z`} fill="#8af0ff" opacity="0.85"><animate attributeName="opacity" values="0.4;1;0.4" dur="1.4s" begin={`${d}s`} repeatCount="indefinite" /></path><circle cx={x} cy={y + 1} r="1.4" fill="#fff" /></g>
      ))}
      {s.fx === 'shroom' && [[-46, -18], [-34, -28], [-24, -16], [-40, -6], [-28, 18], [-34, 30], [-20, 34]].map(([x, y], k) => <circle key={`sh${k}`} cx={x} cy={y} r={k % 3 ? 1.6 : 2.4} fill="#b8ff7a"><animate attributeName="opacity" values="0.35;1;0.35" dur={`${1.6 + (k % 3) * 0.5}s`} begin={`${k * 0.3}s`} repeatCount="indefinite" /></circle>)}
      {s.fx === 'bee' && <path d="M-14 -20 L-26 -32 M-22 -10 L-40 -18 M-12 10 L-26 22" stroke="#3a2a10" strokeWidth="2.6" opacity="0.55" strokeLinecap="round" />}
      {s.fx === 'lantern' && (
        <>
          {/* gold cloud scrolls painted on the wing, and a little red lantern swinging from its tip */}
          <path d="M-14 -16 c-4 -4 -10 -2 -9 3 c-6 -2 -9 5 -4 7 M-30 -26 c-3 -4 -9 -2 -8 2 c-5 -1 -7 5 -3 6 M-20 20 c-4 -2 -8 1 -6 5 c-5 0 -5 6 0 6" fill="none" stroke="#ffd25a" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
          <g transform="translate(-54 -24)">
            <g><animateTransform attributeName="transform" type="rotate" values="-14;14;-14" dur="1.8s" repeatCount="indefinite" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#ffd25a" strokeWidth="0.8" />
              <circle cy="10" r="7" fill="#ffb03a" opacity="0.3"><animate attributeName="opacity" values="0.15;0.5;0.15" dur="2s" repeatCount="indefinite" /></circle>
              <rect x="-2.6" y="4.6" width="5.2" height="1.2" fill="#ffd25a" />
              <ellipse cy="10" rx="5" ry="4.2" fill="#d4142c" stroke="#7a0a14" strokeWidth="0.4" />
              <rect x="-2.6" y="14.2" width="5.2" height="1.2" fill="#ffd25a" />
              <line x1="0" y1="15.4" x2="0" y2="20" stroke="#ffd25a" strokeWidth="0.7" />
            </g>
          </g>
        </>
      )}
      {s.fx === 'xmas' && (
        <>
          {/* candy stripes, a frosted edge, and fairy lights along the wing */}
          <path d="M-10 -10 L-46 -32 M-14 -4 L-56 -20 M-10 8 L-34 30 M-6 14 L-22 42" stroke="#fff" strokeWidth="2.2" opacity="0.55" strokeLinecap="round" />
          <path d="M0 -6 C-18 -34 -52 -40 -58 -24" fill="none" stroke="#f4fbff" strokeWidth="2.4" strokeDasharray="2 2.6" strokeLinecap="round" />
          {[[-50, -30, '#ff4d5a'], [-40, -34, '#ffd24a'], [-28, -31, '#4dd68a'], [-16, -22, '#5ab4ff'], [-36, 34, '#ffd24a'], [-24, 44, '#ff4d5a']].map(([x, y, c], k) => (
            <circle key={k} cx={x as number} cy={y as number} r="2.1" fill={c as string}>
              <animate attributeName="opacity" values="0.35;1;0.35" dur="1.6s" begin={`${k * 0.27}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </>
      )}
    </>
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={wing} x1="0" y1="0" x2="-1" y2="-0.6"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={hind} x1="0" y1="0" x2="-0.5" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying && hasTrail(s) ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <g key={idle} className={showing && s.fx === 'fire' ? 'luna-show-flare' : undefined}>
        <Wings beat={showing ? beat * 2.2 : beat} show={fold}>{wingL}</Wings>
        <ellipse cx="0" cy="16" rx="6" ry="17" fill={s.body} stroke={s.edge} strokeWidth="1" />
        {[8, 14, 20, 26].map((y) => <path key={y} d={`M-5.5 ${y} Q0 ${y + 2} 5.5 ${y}`} stroke={s.fx === 'bee' ? '#2a1c08' : s.edge} strokeWidth={s.fx === 'bee' ? 3 : 0.7} fill="none" opacity={s.fx === 'bee' ? 0.85 : 0.5} />)}
        <ellipse cx="0" cy="-4" rx="8" ry="8" fill={s.body} stroke={s.edge} strokeWidth="1" />
        {s.fx === 'skull' && <path className={showing ? 'luna-show-skull' : undefined} d={SKULL} transform="translate(0 -3) scale(1.05)" fill="#e8d9a8" fillRule="evenodd" />}
        <circle cx="0" cy="-14" r="7" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <circle cx="-3" cy="-15" r="2.4" fill={s.eye} /><circle cx="3" cy="-15" r="2.4" fill={s.eye} />
        {(s.fx === 'berry' || s.fx === 'candy' || s.fx === 'bee') && [-5.6, 5.6].map((x) => <ellipse key={x} cx={x} cy="-10.6" rx="2" ry="1.2" fill={s.spot} opacity="0.7" />)}
        {s.fx === 'bee' && <path d="M-4.5 -21 L-4.5 -25 L-2.2 -23 L0 -26.5 L2.2 -23 L4.5 -25 L4.5 -21 Z" fill="#ffd24a" stroke="#a87a10" strokeWidth="0.6" strokeLinejoin="round" />}
        <circle cx="-2.4" cy="-15.8" r="0.8" fill="#fff" /><circle cx="3.6" cy="-15.8" r="0.8" fill="#fff" />
        {[-1, 1].map((d) => (
          <g key={d} transform={`scale(${d} 1)`}>
            <path d="M2 -20 C6 -32 12 -38 18 -42" stroke={s.edge} strokeWidth="1.3" fill="none" strokeLinecap="round" />
            {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${4 + k * 3} ${-24 - k * 3.6} l4 -1.5 M${4 + k * 3} ${-24 - k * 3.6} l1.5 3`} stroke={s.edge} strokeWidth="0.8" opacity="0.7" />)}
          </g>
        ))}
        {s.fx === 'xmas' && (
          <>
            {/* a striped scarf with a tail that flutters */}
            <path d="M-7.5 -8.5 Q0 -4.5 7.5 -8.5 L7.5 -5 Q0 -1 -7.5 -5 Z" fill="#d0142c" stroke="#7a0a18" strokeWidth="0.6" />
            <path d="M-5 -7 L-3.6 -3.4 M-1 -6.2 L0.2 -2.6 M3 -6.6 L4.2 -3.2" stroke="#fff" strokeWidth="1.1" />
            <g><animateTransform attributeName="transform" type="rotate" values="-8 5 -5;14 5 -5;-8 5 -5" dur="1.4s" repeatCount="indefinite" />
              <path d="M4 -5.6 L12 6 L8.6 7.4 L1.6 -4 Z" fill="#d0142c" stroke="#7a0a18" strokeWidth="0.6" />
              <path d="M7 -0.8 L9.6 -1.8 M9.4 3 L11.6 2" stroke="#fff" strokeWidth="1" />
            </g>
            {/* a Santa hat, the tip flopping over, its pompom swinging */}
            <path d="M-7.6 -18.6 C-6 -30 4 -34 12 -30 C15 -28 16 -24 15 -21 C12 -23 9 -22 8 -18.6 Z" fill="#d0142c" stroke="#7a0a18" strokeWidth="0.7" />
            <rect x="-9" y="-20.6" width="19" height="4.4" rx="2.2" fill="#fff" stroke="#dfe6ea" strokeWidth="0.5" />
            <g><animateTransform attributeName="transform" type="rotate" values="-14 14 -24;14 14 -24;-14 14 -24" dur="1.8s" repeatCount="indefinite" /><circle cx="15.4" cy="-19.4" r="3" fill="#fff" stroke="#dfe6ea" strokeWidth="0.5" /></g>
          </>
        )}
        {/* the shows */}
        {showing && s.fx === 'skull' && (
          <>
            {[-14, -7, 0, 7, 14, -4, 4].map((dx, k) => <circle key={k} className="luna-show-smoke" cx={dx * 0.6} cy={-2} r={5 + (k % 3)} fill="#120a08" style={{ ['--dx' as string]: `${dx * 2.4}px`, animationDelay: `${0.5 + k * 0.18}s` }} />)}
            {[-3, 3].map((x) => <circle key={x} className="luna-show-eyes" cx={x} cy={-15} r={3.4} fill="#ff2a3a" />)}
          </>
        )}
        {showing && s.fx === 'fire' && (
          <>
            <circle className="luna-show-ring" r="28" fill="none" stroke="#ffb03a" strokeWidth="3" />
            <circle className="luna-show-ring luna-show-ring-2" r="28" fill="none" stroke="#ff5a1a" strokeWidth="2" />
            {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return <circle key={k} className="luna-show-burst" r={2 + (k % 2)} fill={k % 2 ? '#ffd27a' : '#ff5a1a'} style={{ ['--dx' as string]: `${Math.cos(a) * 58}px`, ['--dy' as string]: `${Math.sin(a) * 58}px` }} />; })}
          </>
        )}
      </g>
      {s.fx === 'fire' && [0, 1, 2, 3, 4, 5].map((k) => <circle key={k} className="luna-ember" cx={(k - 2.5) * 8} cy="40" r={1.6 + (k % 2)} fill={k % 2 ? '#ffd27a' : '#ff5a1a'} style={{ animationDelay: `${k * 0.25}s` }} />)}
      {s.fx === 'frost' && [0, 1, 2, 3].map((k) => <circle key={k} className="luna-ember" cx={(k - 1.5) * 14} cy="30" r="1.4" fill="#e6f6ff" style={{ animationDelay: `${k * 0.4}s` }} />)}
      {s.fx === 'lantern' && [0, 1, 2, 3, 4, 5].map((k) => <circle key={`ln${k}`} className="luna-ember" cx={(k - 2.5) * 10} cy="34" r={k % 2 ? 1.2 : 1.8} fill={k % 3 ? '#ffd25a' : '#ff4a3a'} style={{ animationDelay: `${k * 0.3}s` }} />)}
      {s.fx === 'xmas' && [0, 1, 2, 3, 4, 5].map((k) => <circle key={k} className="luna-ember" cx={(k - 2.5) * 10} cy="34" r={k % 2 ? 1.2 : 1.8} fill={k % 3 ? '#ffffff' : '#ffd24a'} style={{ animationDelay: `${k * 0.3}s` }} />)}
      {(s.fx === 'wisp' || s.fx === 'shroom') && [0, 1, 2, 3].map((k) => <circle key={`g${k}`} className="luna-ember" cx={(k - 1.5) * 12} cy="32" r="1.5" fill={s.fx === 'wisp' ? '#8af0ff' : '#b8ff7a'} style={{ animationDelay: `${k * 0.35}s` }} />)}
      {(s.fx === 'berry' || s.fx === 'candy' || s.fx === 'bee') && [0, 1, 2, 3].map((k) => <circle key={`c${k}`} className="luna-ember" cx={(k - 1.5) * 12} cy="32" r="1.4" fill={k % 2 ? '#fff' : s.spot} style={{ animationDelay: `${k * 0.35}s` }} />)}
      {s.fx === 'dust' && [0, 1, 2, 3, 4].map((k) => <circle key={k} className="luna-ember" cx={(k - 2) * 10} cy="34" r="1.2" fill={s.glow} style={{ animationDelay: `${k * 0.3}s` }} />)}
    </svg>
  );
}

/** The Night owl: broad scalloped wings, ear tufts, a facial disc and two lantern eyes.
 *  Her show: a curious head tilt, a slow blink, the head turned right round and back, then a soft hoot. */
function Owl({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const wing = `w${id}`, aura = `a${id}`, iris = `i${id}`;
  const showing = idle > 0;
  const wingL = (
    <>
      <path d="M-8 -8 C-26 -18 -50 -18 -64 -8 C-58 -4 -60 1 -54 3 C-58 8 -54 12 -47 12 C-49 18 -43 21 -38 20 C-37 27 -30 28 -25 25 C-19 22 -12 17 -8 12 Z" fill={`url(#${wing})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-14 -6 C-30 -10 -46 -10 -58 -6 M-14 0 C-28 2 -40 4 -50 9 M-12 6 C-22 10 -32 14 -40 19" stroke={s.edge} strokeWidth="0.7" fill="none" opacity="0.5" />
      {[[-50, -8], [-42, 0], [-34, 8], [-28, 16], [-40, -10], [-30, -2]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.3" fill={s.w1} opacity="0.7" />)}
    </>
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={wing} x1="0" y1="0" x2="-1" y2="0.3"><stop offset="0" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.5" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id={iris}><stop offset="0" stopColor="#fff3b0" /><stop offset="0.55" stopColor={s.spot} /><stop offset="1" stopColor="#a8520a" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <g key={idle}>
        <Wings beat={showing ? beat * 2.4 : beat} show={showing ? 'luna-show-tuck' : undefined}>{wingL}</Wings>
        {/* body, with a pale chest of little chevrons */}
        <ellipse cx="0" cy="12" rx="17" ry="23" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <ellipse cx="0" cy="15" rx="11" ry="16" fill={s.w1} opacity="0.85" />
        {[[-5, 6], [3, 8], [-2, 14], [5, 16], [-6, 20], [1, 23]].map(([x, y], k) => <path key={k} d={`M${x - 2} ${y} l2 2 l2 -2`} stroke={s.w2} strokeWidth="1" fill="none" opacity="0.7" />)}
        {/* talons */}
        {[-6, 6].map((x) => <path key={x} d={`M${x - 3} 34 l1 4 M${x} 34 l0 4.5 M${x + 3} 34 l-1 4`} stroke="#e8b84a" strokeWidth="1.4" strokeLinecap="round" />)}
        {/* the head */}
        <g className={showing ? 'owl-head' : undefined}>
          <path d="M-14 -27 L-18 -44 L-6 -32 Z M14 -27 L18 -44 L6 -32 Z" fill={s.w2} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
          <circle cx="0" cy="-18" r="17" fill={s.body} stroke={s.edge} strokeWidth="1" />
          <g className={showing ? 'owl-face' : undefined}>
            {[-7.5, 7.5].map((x) => <circle key={x} cx={x} cy="-18" r="8.6" fill={s.w1} opacity="0.95" />)}
            {[-7.5, 7.5].map((x) => (
              <g key={x}>
                <circle cx={x} cy="-18" r="5.6" fill={`url(#${iris})`} />
                <circle cx={x} cy="-18" r="2.7" fill={s.eye} />
                <circle cx={x - 1.4} cy="-19.6" r="1" fill="#fff" />
                {showing && <ellipse className="owl-lid" cx={x} cy="-18" rx="6.2" ry="6.2" fill={s.body} />}
              </g>
            ))}
            <path d="M-2.6 -13 L2.6 -13 L0 -6.5 Z" fill="#e8b84a" stroke="#7a5210" strokeWidth="0.6" strokeLinejoin="round" />
          </g>
        </g>
        {showing && ['hoo', 'hoo'].map((w, k) => <text key={k} className="owl-hoot" x={18 + k * 10} y={-34 - k * 8} fontSize="8" fill={s.glow} style={{ animationDelay: `${3.2 + k * 0.35}s`, fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>{w}</text>)}
      </g>
    </svg>
  );
}

/** Moon Bunny (Mythical, Sweet Dreams): a round white rabbit on little pastel moth wings, hugging a mochi.
 *  Her show: the ears flop, she hops twice, blushes, and hearts float up. */
function Bunny({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const wing = `w${id}`, aura = `a${id}`;
  const showing = idle > 0;
  const wingL = (
    <>
      <path d="M-6 -2 C-22 -26 -50 -30 -54 -14 C-57 -2 -40 8 -8 6 Z" fill={`url(#${wing})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-6 8 C-24 10 -38 22 -32 32 C-28 38 -18 34 -8 18 Z" fill={`url(#${wing})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="-34" cy="-12" r="3.6" fill="#fff" opacity="0.8" />
      <circle cx="-22" cy="22" r="2.6" fill="#fff" opacity="0.7" />
    </>
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={wing} x1="0" y1="0" x2="-1" y2="-0.4"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* a Mythical's crown: a crescent behind the head and a ring of little stars turning round */}
      <path d="M-20 -34 A22 22 0 1 0 18 -48 A17 17 0 1 1 -20 -34 Z" fill={s.glow} opacity="0.55" />
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="14s" repeatCount="indefinite" />
        {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; const x = Math.cos(a) * 52, y = Math.sin(a) * 46; const r = k % 2 ? 2.2 : 3.4; return <path key={k} d={`M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`} fill={k % 2 ? '#fff' : s.spot}><animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" begin={`${k * 0.22}s`} repeatCount="indefinite" /></path>; })}
      </g>
      <g key={idle}>
        {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 -10;0 0;0 -7;0 0;0 0" keyTimes="0;0.08;0.16;0.24;0.32;1" dur="4.6s" begin="0.4s" fill="freeze" />}
        <Wings beat={beat}>{wingL}</Wings>
        {/* the ears: long, pink inside; they flop in her show */}
        {[-1, 1].map((d) => (
          <g key={d} transform={`scale(${d} 1)`}>
            <g>
              {showing && <animateTransform attributeName="transform" type="rotate" values="0 6 -22;0 6 -22;-55 6 -22;-55 6 -22;0 6 -22" keyTimes="0;0.35;0.45;0.7;0.8" dur="4.6s" fill="freeze" />}
              <ellipse cx="6" cy="-40" rx="5.4" ry="17" transform="rotate(10 6 -40)" fill={s.body} stroke={s.edge} strokeWidth="1" />
              <ellipse cx="6.4" cy="-39" rx="2.6" ry="12" transform="rotate(10 6 -40)" fill={s.spot} opacity="0.75" />
            </g>
          </g>
        ))}
        {/* body and head, one soft round shape */}
        <ellipse cx="0" cy="16" rx="17" ry="18" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <circle cx="0" cy="-10" r="16" fill={s.body} stroke={s.edge} strokeWidth="1" />
        {/* face */}
        {[-6, 6].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="-11" rx="2.6" ry="3.2" fill={s.eye} />
            <circle cx={x + 0.9} cy="-12.4" r="1" fill="#fff" />
            <ellipse cx={x * 1.6} cy="-4.5" rx="3.6" ry="2.2" fill={s.spot} opacity={showing ? 0.95 : 0.55}>
              {showing && <animate attributeName="opacity" values="0.55;0.55;1;1;0.55" keyTimes="0;0.4;0.5;0.85;1" dur="4.6s" fill="freeze" />}
            </ellipse>
          </g>
        ))}
        <path d="M-2.4 -5.6 Q-1.2 -3.6 0 -5.2 Q1.2 -3.6 2.4 -5.6" stroke={s.edge} strokeWidth="0.9" fill="none" strokeLinecap="round" />
        <path d="M-1.2 -7.4 L1.2 -7.4 L0 -6 Z" fill={s.spot} />
        {/* the mochi she hugs, with two little paws */}
        <ellipse cx="0" cy="17" rx="9.5" ry="7" fill="#fffaf2" stroke={s.edge} strokeWidth="0.8" />
        <circle cx="0" cy="16" r="2.2" fill={s.spot} opacity="0.8" />
        {[-8, 8].map((x) => <ellipse key={x} cx={x} cy="14" rx="3.6" ry="3" fill={s.body} stroke={s.edge} strokeWidth="0.8" />)}
        {/* hearts */}
        {showing && [0, 1, 2].map((k) => (
          <path key={k} d="M0 0 C-2 -2 -5 0 0 4 C5 0 2 -2 0 0 Z" fill={s.spot} transform={`translate(${16 + k * 8} -20)`} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`${16 + k * 8} -20;${20 + k * 10} -46`} begin={`${2.2 + k * 0.35}s`} dur="1.6s" fill="freeze" />
            <animate attributeName="opacity" values="0;1;0" begin={`${2.2 + k * 0.35}s`} dur="1.6s" fill="freeze" />
          </path>
        ))}
      </g>
    </svg>
  );
}

/** Cloud Kitten (Mythical, Sweet Dreams): a round kitten on butterfly wings, its tail curled like a cloud.
 *  Its show: a slow stretch and a yawn, the tail swishing, a soft "nya~" and a few twinkles. */
function Kitty({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const wing = `w${id}`, aura = `a${id}`;
  const showing = idle > 0;
  const wingL = (
    <>
      <path d="M-8 -6 C-20 -36 -54 -40 -56 -20 C-58 -6 -36 2 -8 2 Z" fill={`url(#${wing})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-8 6 C-30 6 -44 26 -34 36 C-26 42 -14 30 -8 14 Z" fill={`url(#${wing})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="-38" cy="-18" r="5" fill="#fff" opacity="0.55" /><circle cx="-38" cy="-18" r="2.4" fill={s.spot} opacity="0.85" />
      <circle cx="-26" cy="26" r="3" fill="#fff" opacity="0.55" />
    </>
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={wing} x1="0" y1="0" x2="-1" y2="-0.5"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* a Mythical's crown: a crescent behind the head and a ring of little stars turning round */}
      <path d="M-20 -34 A22 22 0 1 0 18 -48 A17 17 0 1 1 -20 -34 Z" fill={s.glow} opacity="0.55" />
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="14s" repeatCount="indefinite" />
        {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; const x = Math.cos(a) * 52, y = Math.sin(a) * 46; const r = k % 2 ? 2.2 : 3.4; return <path key={k} d={`M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`} fill={k % 2 ? '#fff' : s.spot}><animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" begin={`${k * 0.22}s`} repeatCount="indefinite" /></path>; })}
      </g>
      <g key={idle}>
        <Wings beat={showing ? beat * 2 : beat}>{wingL}</Wings>
        {/* the cloud tail */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values={showing ? '0 10 24;18 10 24;-10 10 24;14 10 24;0 10 24' : '0 10 24;6 10 24;0 10 24'} dur={showing ? '2.2s' : '3s'} repeatCount="indefinite" />
          <path d="M10 24 C24 28 30 18 26 10 C23 4 16 6 18 12" stroke={s.edge} strokeWidth="7.4" fill="none" strokeLinecap="round" />
          <path d="M10 24 C24 28 30 18 26 10 C23 4 16 6 18 12" stroke={s.body} strokeWidth="5.6" fill="none" strokeLinecap="round" />
        </g>
        <ellipse cx="0" cy="16" rx="15" ry="16" fill={s.body} stroke={s.edge} strokeWidth="1" />
        {[-6, 6].map((x) => <ellipse key={x} cx={x} cy="30" rx="4.4" ry="3" fill={s.body} stroke={s.edge} strokeWidth="0.8" />)}
        {/* the head, stretching up in the show */}
        <g>
          {showing && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1.04 0.92;0.98 1.08;1 1" keyTimes="0;0.2;0.32;0.5;0.62" dur="4.6s" fill="freeze" />}
          {[-1, 1].map((d) => <path key={d} transform={`scale(${d} 1)`} d="M5 -22 L13 -36 L16 -18 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />)}
          {[-1, 1].map((d) => <path key={`i${d}`} transform={`scale(${d} 1)`} d="M8 -22 L12.6 -31 L14 -21 Z" fill={s.spot} opacity="0.7" />)}
          <ellipse cx="0" cy="-10" rx="17" ry="14.5" fill={s.body} stroke={s.edge} strokeWidth="1" />
          {/* eyes: happy arcs, open wide in the yawn */}
          {[-6.5, 6.5].map((x) => (
            <g key={x}>
              <path d={`M${x - 3} -11 Q${x} -15 ${x + 3} -11`} stroke={s.eye} strokeWidth="1.6" fill="none" strokeLinecap="round" />
            </g>
          ))}
          {[-10.5, 10.5].map((x) => <ellipse key={x} cx={x} cy="-5" rx="3.2" ry="2" fill={s.spot} opacity="0.6" />)}
          <path d="M-1.4 -7 L1.4 -7 L0 -5.4 Z" fill={s.spot} />
          <path d="M-3 -4.2 Q-1.5 -2.6 0 -4 Q1.5 -2.6 3 -4.2" stroke={s.edge} strokeWidth="0.9" fill="none" strokeLinecap="round" />
          {showing && <ellipse cx="0" cy="-2" rx="2.6" ry="0" fill={s.edge}><animate attributeName="ry" values="0;0;3;3;0" keyTimes="0;0.25;0.33;0.5;0.58" dur="4.6s" fill="freeze" /></ellipse>}
          {/* whiskers */}
          {[-1, 1].map((d) => <path key={`w${d}`} transform={`scale(${d} 1)`} d="M8 -6 L18 -8 M8 -4 L18 -3" stroke={s.edge} strokeWidth="0.6" opacity="0.6" />)}
        </g>
        {showing && <text x="20" y="-30" fontSize="8" fill={s.glow} opacity="0" style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>nya~<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.8;1" begin="2.4s" dur="1.8s" fill="freeze" /></text>}
        {showing && [[-26, -30], [28, -10], [-30, 8]].map(([x, y], k) => (
          <path key={k} d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z" fill="#fff" transform={`translate(${x} ${y})`} opacity="0">
            <animate attributeName="opacity" values="0;1;0" begin={`${2 + k * 0.4}s`} dur="1.2s" fill="freeze" />
          </path>
        ))}
      </g>
    </svg>
  );
}

/** Moonlit Bat (Mythical, Owl's Vigil): a little fruit bat with scalloped leathery wings, big ears and a moon
 *  on its chest. Its show: it folds its wings round itself, sends out three rings of sound, and its eyes
 *  glint silver before it spreads its wings again. */
function Bat({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const wing = `w${id}`, aura = `a${id}`;
  const showing = idle > 0;
  const wingL = (
    <>
      <path d="M-8 -6 C-20 -26 -44 -34 -62 -20 C-56 -14 -58 -8 -52 -4 C-54 2 -48 6 -42 4 C-42 12 -34 14 -28 10 C-26 18 -18 18 -14 12 C-12 6 -9 0 -8 -6 Z" fill={`url(#${wing})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
      {/* the finger bones under the skin */}
      <path d="M-10 -4 L-58 -18 M-10 -2 L-50 -2 M-10 0 L-40 6 M-10 2 L-28 12" stroke={s.edge} strokeWidth="0.8" opacity="0.6" fill="none" />
      {[[-46, -16], [-36, -6], [-24, 4]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.3" fill={s.spot} opacity="0.8" />)}
    </>
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={wing} x1="0" y1="0" x2="-1" y2="-0.3"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* a Mythical's crown: a full moon behind and stars turning round */}
      <circle cx="0" cy="-6" r="30" fill={s.glow} opacity="0.22" />
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="16s" repeatCount="indefinite" />
        {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; const x = Math.cos(a) * 54, y = Math.sin(a) * 46; const r = k % 2 ? 2 : 3.2; return <path key={k} d={`M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`} fill={k % 2 ? '#fff' : s.spot}><animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" begin={`${k * 0.22}s`} repeatCount="indefinite" /></path>; })}
      </g>
      <g key={idle}>
        <Wings beat={showing ? beat * 2.4 : beat} show={showing ? 'luna-show-tuck' : undefined}>{wingL}</Wings>
        {/* body with a crescent on the chest */}
        <ellipse cx="0" cy="10" rx="13" ry="18" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <path d="M-4 4 A7 7 0 1 0 5 14 A5.5 5.5 0 1 1 -4 4 Z" fill={s.spot} opacity="0.9" />
        {[-5, 5].map((x) => <path key={x} d={`M${x - 2} 27 l2 4 l2 -4`} stroke={s.edge} strokeWidth="1.2" fill="none" strokeLinecap="round" />)}
        {/* head: big ears, a little nose, fluffy cheeks */}
        {[-1, 1].map((d) => <path key={d} transform={`scale(${d} 1)`} d="M4 -18 L14 -40 L18 -16 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />)}
        {[-1, 1].map((d) => <path key={`i${d}`} transform={`scale(${d} 1)`} d="M8 -19 L13.6 -34 L15.6 -18 Z" fill={s.spot} opacity="0.6" />)}
        <circle cx="0" cy="-12" r="13" fill={s.body} stroke={s.edge} strokeWidth="1" />
        {[-5, 5].map((x) => (
          <g key={x}>
            <circle cx={x} cy="-13" r="3" fill={s.eye} />
            <circle cx={x + 1} cy="-14" r="1.1" fill="#fff">{showing && <animate attributeName="r" values="1.1;1.1;2.6;1.1" keyTimes="0;0.5;0.58;0.7" dur="4.6s" fill="freeze" />}</circle>
          </g>
        ))}
        <path d="M-1.6 -8 L1.6 -8 L0 -6 Z" fill={s.edge} />
        <path d="M-2.4 -4.6 l1.2 1.6 l1.2 -1.6 l1.2 1.6 l1.2 -1.6" stroke="#fff" strokeWidth="0.8" fill="none" />
        {[-9, 9].map((x) => <ellipse key={x} cx={x} cy="-7" rx="2.6" ry="1.6" fill={s.spot} opacity="0.5" />)}
        {/* the show: rings of sound */}
        {showing && [0, 1, 2].map((k) => (
          <circle key={k} cx="0" cy="-12" r="14" fill="none" stroke={s.glow} strokeWidth="1.6" opacity="0">
            <animate attributeName="r" values="14;52" begin={`${1.2 + k * 0.35}s`} dur="1.2s" fill="freeze" />
            <animate attributeName="opacity" values="0.9;0" begin={`${1.2 + k * 0.35}s`} dur="1.2s" fill="freeze" />
          </circle>
        ))}
      </g>
    </svg>
  );
}

/** The Lantern firefly: hard dark wing cases, glassy wings beating under them, and a glowing tail. */
function Firefly({ s, size = 120, beat = 0.55, style, className = '', flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const lamp = `l${id}`, aura = `a${id}`;
  const glass = (
    <path d="M-2 -2 C-24 -22 -52 -22 -56 -8 C-58 2 -38 10 -4 6 Z" fill={s.w1} fillOpacity="0.35" stroke={s.w1} strokeOpacity="0.7" strokeWidth="1" />
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={lamp}><stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor={s.spot} /><stop offset="1" stopColor={s.spot} stopOpacity="0.2" /></radialGradient>
        <radialGradient id={aura} cy="0.7"><stop offset="0" stopColor={s.glow} stopOpacity="0.7" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cy="20" r={flying ? 70 : 56} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <Wings beat={beat}>{glass}</Wings>
      {/* the lantern */}
      <ellipse cx="0" cy="26" rx="10" ry="16" fill={`url(#${lamp})`} />
      {[20, 26, 32].map((y) => <path key={y} d={`M-8 ${y} Q0 ${y + 2} 8 ${y}`} stroke="#fff" strokeOpacity="0.45" strokeWidth="0.7" fill="none" />)}
      {/* the wing cases, held open */}
      {[-1, 1].map((d) => <path key={d} transform={`scale(${d} 1) rotate(-14)`} d="M2 -6 C-10 -6 -14 6 -12 24 C-11 30 -6 30 -4 24 C-2 14 0 4 2 -6 Z" fill={s.w2} stroke={s.edge} strokeWidth="1" />)}
      <ellipse cx="0" cy="-10" rx="8" ry="6" fill="#ff7a3a" stroke={s.edge} strokeWidth="1" />
      <circle cx="0" cy="-17" r="5" fill={s.body} stroke={s.edge} strokeWidth="1" />
      <circle cx="-2.4" cy="-18" r="1.6" fill={s.eye} /><circle cx="2.4" cy="-18" r="1.6" fill={s.eye} />
      {[-1, 1].map((d) => <path key={d} transform={`scale(${d} 1)`} d="M2 -21 C6 -32 10 -38 16 -42" stroke={s.body} strokeWidth="1.3" fill="none" strokeLinecap="round" />)}
    </svg>
  );
}

/** What a Mythical (or the firefly) leaves behind when Luna climbs: smoke and red sparks, a tail of
 *  flame, falling feathers, or drifting sparks of light. `run` counts flights; each new one spawns a burst. */
export function LunaTrail({ skin, run, dur, calm }: { skin?: MothSkin; run: number; dur: number; calm?: boolean }) {
  const kind = skin?.fx;
  const parts = useMemo(() => Array.from({ length: calm ? 0 : kind === 'owl' ? 9 : 16 }, (_, k) => ({ x: (Math.random() - 0.5) * 60, d: (k / 16) * dur, r: Math.random() })), [run, kind, dur, calm]);
  if (!run || !hasTrail(skin)) return null;
  const s = skin!;
  return (
    <div key={run} className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0">
      {/* the streak straight below her */}
      <motion.div className="absolute left-0 top-0 -translate-x-1/2" style={{ width: kind === 'fire' ? 26 : 14, height: 260, transformOrigin: '50% 0%', background: kind === 'fire' ? 'linear-gradient(180deg, #fff3c4, #ffb03a 20%, #ff3a1a 55%, transparent)' : kind === 'skull' ? 'linear-gradient(180deg, rgba(255,42,58,0.7), rgba(20,10,8,0.6) 40%, transparent)' : kind === 'owl' ? `linear-gradient(180deg, ${s.glow}aa, transparent)` : `linear-gradient(180deg, ${s.spot}, transparent)`, filter: 'blur(4px)', borderRadius: 999 }} initial={{ scaleY: 0, opacity: 0 }} animate={{ scaleY: [0, 1, 1, 0.2], opacity: [0, 0.9, 0.7, 0] }} transition={{ duration: dur + 0.6, times: [0, 0.25, 0.75, 1] }} />
      {parts.map((q, k) => kind === 'owl' ? (
        <motion.svg key={k} width="14" height="22" viewBox="0 0 14 22" className="absolute" style={{ left: q.x, top: 10 }} initial={{ opacity: 0, y: 0, rotate: 0 }} animate={{ opacity: [0, 0.9, 0], y: [0, 120 + q.r * 160], x: [0, (q.r - 0.5) * 70], rotate: [0, (q.r - 0.5) * 300] }} transition={{ duration: 2.4 + q.r, delay: q.d, ease: 'easeOut' }}>
          <path d="M7 1 C12 6 12 15 7 21 C2 15 2 6 7 1 Z M7 3 L7 21" fill={s.w1} fillOpacity="0.85" stroke={s.w2} strokeWidth="0.8" />
        </motion.svg>
      ) : (
        <motion.span key={k} className="absolute rounded-full" style={{ left: q.x, top: 20, width: kind === 'skull' && k % 2 ? 14 : 4 + q.r * 3, height: kind === 'skull' && k % 2 ? 14 : 4 + q.r * 3, background: kind === 'skull' ? (k % 2 ? 'radial-gradient(circle, rgba(18,10,8,0.8), transparent 70%)' : '#ff2a3a') : kind === 'fire' ? (k % 3 ? '#ff7a1a' : '#ffe08a') : s.spot, boxShadow: kind === 'skull' && k % 2 ? 'none' : `0 0 8px ${kind === 'skull' ? '#ff2a3a' : kind === 'fire' ? '#ffb03a' : s.spot}` }} initial={{ opacity: 0, y: 0, scale: 1 }} animate={{ opacity: [0, 1, 0], y: [0, 90 + q.r * 140], x: [0, (q.r - 0.5) * 40], scale: kind === 'skull' && k % 2 ? [0.6, 2.4] : [1, 0.3] }} transition={{ duration: 1.1 + q.r * 0.8, delay: q.d, ease: 'easeOut' }} />
      ))}
    </div>
  );
}

/** Counts idle shows: the first after 10–20 s with no taps or keys, then one a minute while still idle. */
export function useIdleShow(enabled: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;
    const arm = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => { setN((x) => x + 1); arm(60000); }, ms); };
    const reset = () => arm(10000 + Math.random() * 10000);
    reset();
    const evs = ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart'] as const;
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => { clearTimeout(timer); evs.forEach((e) => window.removeEventListener(e, reset)); };
  }, [enabled]);
  return n;
}

/** A small Luna wearing a skin, for the Closet and the WISH screen. A big Mythical preview plays its show once. */
export function MiniMoth({ def, size, cons }: { def: FrameDef; size: number; cons?: number }) {
  const th = consTheme(def);
  const glow = th.color;
  const [idle, setIdle] = useState(0);
  useEffect(() => { if (size < 80 || !hasShow(def.moth)) return; const tm = setTimeout(() => setIdle(1), 700); return () => clearTimeout(tm); }, [size, def.id]);
  return (
    <div data-skin={size} className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <div className="absolute inset-[10%] rounded-full" style={{ background: `radial-gradient(circle, ${glow}33, transparent 70%)` }} />
      <Luna skin={def.moth} size={size} beat={def.rarity === 'mythical' ? 0.45 : 0.8} idle={idle} />
      <span className="pointer-events-none absolute inset-0"><LunaCons id={def.id} size={size} cons={cons} /></span>
    </div>
  );
}
