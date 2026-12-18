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
const SHOWS = new Set(['skull', 'fire', 'owl', 'bunny', 'kitty', 'bat', 'whale', 'seahorse', 'werewolf', 'vampire', 'thief', 'kitsune']);
export const hasShow = (s?: MothSkin) => !!s?.fx && SHOWS.has(s.fx);
export const hasTrail = (s?: MothSkin) => hasShow(s) || s?.fx === 'firefly' || s?.fx === 'xmas' || s?.fx === 'lantern' || s?.fx === 'ramadan' || s?.fx === 'shrimp' || s?.fx === 'jelly' || s?.fx === 'ghost' || s?.fx === 'raven';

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
  if (s.shape === 'whale') return <Whale {...p} s={s} />;
  if (s.shape === 'seahorse') return <Seahorse {...p} s={s} />;
  if (s.shape === 'shrimp') return <Shrimp {...p} s={s} />;
  if (s.shape === 'werewolf') return <Werewolf {...p} s={s} />;
  if (s.shape === 'vampire') return <Vampire {...p} s={s} />;
  if (s.shape === 'jelly') return <Jelly {...p} s={s} />;
  if (s.shape === 'ghost') return <Ghost {...p} s={s} />;
  if (s.shape === 'raven') return <Raven {...p} s={s} />;
  if (s.shape === 'thief') return <Thief {...p} s={s} />;
  if (s.shape === 'kitsune') return <Kitsune {...p} s={s} />;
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
      {s.fx === 'ramadan' && (
        <>
          {/* gold arabesque lines on the wing, and a little crescent with a star swinging from its tip */}
          <path d="M-14 -14 l-6 -6 l6 -6 l6 6 Z M-32 -24 l-4 -4 l4 -4 l4 4 Z M-20 20 l-5 5 l5 5 l5 -5 Z" fill="none" stroke="#ffd98a" strokeWidth="1" opacity="0.85" />
          <path d="M-14 -14 L-32 -24 M-14 -14 L-20 20" stroke="#ffd98a" strokeWidth="0.5" strokeDasharray="1 2" opacity="0.6" />
          <g transform="translate(-54 -24)">
            <g><animateTransform attributeName="transform" type="rotate" values="-14;14;-14" dur="2s" repeatCount="indefinite" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#ffd98a" strokeWidth="0.8" />
              <circle cy="11" r="7" fill="#ffe9a8" opacity="0.3"><animate attributeName="opacity" values="0.15;0.45;0.15" dur="2.2s" repeatCount="indefinite" /></circle>
              <path d="M0 5 A6 6 0 1 0 0 17 A4.4 5.4 0 1 1 0 5 Z" fill="#ffd98a" stroke="#c8902a" strokeWidth="0.4" transform="rotate(-20 0 11)" />
              <path d="M3 9 L3.6 10.6 L5.3 10.7 L4 11.7 L4.4 13.3 L3 12.4 L1.6 13.3 L2 11.7 L0.7 10.7 L2.4 10.6 Z" fill="#fff6d0" />
            </g>
          </g>
        </>
      )}
      {s.fx === 'bubble' && [[-46, -22, 4], [-34, -30, 2.6], [-50, -10, 2], [-26, -18, 3], [-30, 20, 3.4], [-22, 34, 2.2], [-36, 30, 1.8]].map(([x, y, r], k) => (
        <g key={`bb${k}`}><circle cx={x} cy={y} r={r} fill="#fff" fillOpacity="0.15" stroke="#fff" strokeWidth="0.7" strokeOpacity="0.85" /><circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#fff" /></g>
      ))}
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
      {s.fx === 'ramadan' && [0, 1, 2, 3, 4, 5].map((k) => <circle key={`rm${k}`} className="luna-ember" cx={(k - 2.5) * 10} cy="34" r={k % 2 ? 1.2 : 1.8} fill={k % 3 ? '#ffd98a' : '#8af0b0'} style={{ animationDelay: `${k * 0.3}s` }} />)}
      {s.fx === 'xmas' && [0, 1, 2, 3, 4, 5].map((k) => <circle key={k} className="luna-ember" cx={(k - 2.5) * 10} cy="34" r={k % 2 ? 1.2 : 1.8} fill={k % 3 ? '#ffffff' : '#ffd24a'} style={{ animationDelay: `${k * 0.3}s` }} />)}
      {(s.fx === 'wisp' || s.fx === 'shroom') && [0, 1, 2, 3].map((k) => <circle key={`g${k}`} className="luna-ember" cx={(k - 1.5) * 12} cy="32" r="1.5" fill={s.fx === 'wisp' ? '#8af0ff' : '#b8ff7a'} style={{ animationDelay: `${k * 0.35}s` }} />)}
      {(s.fx === 'berry' || s.fx === 'candy' || s.fx === 'bee') && [0, 1, 2, 3].map((k) => <circle key={`c${k}`} className="luna-ember" cx={(k - 1.5) * 12} cy="32" r="1.4" fill={k % 2 ? '#fff' : s.spot} style={{ animationDelay: `${k * 0.35}s` }} />)}
      {s.fx === 'dust' && [0, 1, 2, 3, 4].map((k) => <circle key={k} className="luna-ember" cx={(k - 2) * 10} cy="34" r="1.2" fill={s.glow} style={{ animationDelay: `${k * 0.3}s` }} />)}
      {s.fx === 'bubble' && <Bubbles n={5} spread={34} y={30} color="#ffffff" />}
    </svg>
  );
}

const R4 = 'M0 -3 L0.7 -0.7 L3 0 L0.7 0.7 L0 3 L-0.7 0.7 L-3 0 L-0.7 -0.7 Z';
/* The Moon Heist Lunas (the paid battle-pass track): not moths but members of the crew. */

/** Moon Thief Luna: a white rabbit in a black domino mask and a striped shirt, a loot sack with the moon on it slung
 *  over one shoulder, flying on a thief's cape that flaps like wings. Her show: her eyes dart left and right,
 *  she slips a moon gem out of the sack, it flashes, she tucks it back and winks. */
function Thief({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const cape = `c${id}`, lining = `l${id}`, aura = `a${id}`, sack = `s${id}`, shirt = `t${id}`;
  const showing = idle > 0;
  const capeL = (
    <>
      <path d="M-4 -6 C-20 -24 -48 -26 -60 -10 C-53 -8 -55 0 -49 3 C-53 10 -47 14 -40 12 C-42 21 -34 25 -27 20 C-23 27 -15 25 -11 16 C-8 8 -6 0 -4 -6 Z" fill={`url(#${cape})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-6 -4 C-20 -16 -40 -18 -50 -8 C-44 -4 -44 2 -40 5 C-30 6 -18 10 -10 14 Z" fill={`url(#${lining})`} opacity="0.9" />
      <path d="M-8 -2 C-22 -8 -36 -8 -46 -2 M-8 4 C-18 6 -28 10 -34 16" stroke={s.edge} strokeWidth="0.6" fill="none" opacity="0.6" />
    </>
  );
  return (
    <svg key={idle} viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={cape} x1="0" y1="0" x2="-1" y2="0.4"><stop offset="0" stopColor="#2a2f48" /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={lining} x1="0" y1="0" x2="-1" y2="0.2"><stop offset="0" stopColor="#5a2a8a" /><stop offset="1" stopColor="#9a4ac8" stopOpacity="0.4" /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.45" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={sack} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c9a26a" /><stop offset="1" stopColor="#7a5a2a" /></linearGradient>
        <clipPath id={shirt}><ellipse cx="0" cy="17" rx="15" ry="16" /></clipPath>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* a crescent moon behind her, the thing she came for */}
      <path d="M-30 -36 A24 24 0 1 0 6 -54 A18 18 0 1 1 -30 -36 Z" fill={s.glow} opacity="0.45" />
      <Wings beat={beat}>{capeL}</Wings>
      {/* the loot sack over her right shoulder, bobbing */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-4 10 -2;4 10 -2;-4 10 -2" dur="1.8s" repeatCount="indefinite" />
        <path d="M14 -4 C30 -8 40 4 38 18 C36 30 22 32 16 24 C10 16 8 4 14 -4 Z" fill={`url(#${sack})`} stroke="#4a3414" strokeWidth="1" />
        <path d="M14 -4 C16 -8 20 -9 22 -6" fill="none" stroke="#4a3414" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M18 -2 C22 4 30 2 34 6" fill="none" stroke="#4a3414" strokeWidth="0.6" opacity="0.6" />
        <g transform="translate(26 14)">
          <circle r="6.2" fill="#f6efe0" opacity="0.9" />
          <path d="M-1 -4.6 A4.6 4.6 0 1 0 2.6 3.8 A3.6 3.6 0 1 1 -1 -4.6 Z" fill="#3a5aa8" />
        </g>
        {/* the gem she slips out in her show */}
        {showing && (
          <g opacity="0">
            <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.3;0.36;0.66;0.72" dur="4.6s" fill="freeze" />
            <animateTransform attributeName="transform" type="translate" values="22 -4;22 -4;18 -20;18 -20;22 -4" keyTimes="0;0.3;0.38;0.64;0.72" dur="4.6s" fill="freeze" />
            <path d="M0 -6 L4 -1 L0 6 L-4 -1 Z" fill={s.spot} stroke="#ffffff" strokeWidth="0.6" />
            <path d="M-4 -1 L4 -1 M0 -6 L-1.4 -1 L0 6 M0 -6 L1.4 -1" stroke="#ffffff" strokeWidth="0.3" opacity="0.8" />
            {[0, 1, 2, 3].map((k) => <path key={k} d={R4} transform={`rotate(${k * 90}) translate(9 0) scale(0.8)`} fill="#ffffff"><animate attributeName="opacity" values="0;1;0" dur="0.6s" begin={`${1.7 + k * 0.1}s`} repeatCount="3" /></path>)}
          </g>
        )}
      </g>
      {/* the ears: one straight up, one bent at the tip */}
      <g>
        <ellipse cx="-6" cy="-40" rx="5" ry="16" transform="rotate(-8 -6 -40)" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <ellipse cx="-6.4" cy="-39" rx="2.4" ry="11" transform="rotate(-8 -6 -40)" fill="#ffc6d8" opacity="0.85" />
      </g>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 7 -26;6 7 -26;0 7 -26" dur="2.6s" repeatCount="indefinite" />
        <path d="M3 -26 C2 -38 6 -48 12 -50 C16 -51 18 -48 14 -45 C11 -42 12 -34 11 -26 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
        <path d="M6 -28 C5 -36 8 -44 11 -46" fill="none" stroke="#ffc6d8" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      </g>
      {/* body in a striped shirt */}
      <ellipse cx="0" cy="17" rx="15" ry="16" fill="#ffffff" stroke={s.edge} strokeWidth="1" />
      <g clipPath={`url(#${shirt})`}>
        {[4, 10, 16, 22, 28].map((y) => <rect key={y} x="-16" y={y} width="32" height="3" fill="#1a1d2e" />)}
      </g>
      <ellipse cx="0" cy="17" rx="15" ry="16" fill="none" stroke={s.edge} strokeWidth="1" />
      {/* feet */}
      {[-7, 7].map((x) => <ellipse key={x} cx={x} cy="33" rx="5" ry="2.8" fill={s.body} stroke={s.edge} strokeWidth="0.8" />)}
      {/* the head with its mask */}
      <circle cx="0" cy="-12" r="15" fill={s.body} stroke={s.edge} strokeWidth="1" />
      <path d="M-15 -15 C-10 -20 -4 -18 0 -16 C4 -18 10 -20 15 -15 C14 -9 9 -7 5 -9 C3 -10 1 -11 0 -11 C-1 -11 -3 -10 -5 -9 C-9 -7 -14 -9 -15 -15 Z" fill="#14161f" />
      <path d="M-15 -14 L-22 -18 M-15 -13 L-21 -11" stroke="#14161f" strokeWidth="1.4" strokeLinecap="round" />
      {[-7, 7].map((x, k) => (
        <g key={x}>
          <ellipse cx={x} cy="-13.6" rx="3" ry="2.6" fill="#ffffff" />
          <g>
            {showing && <animateTransform attributeName="transform" type="translate" values="0 0;-1.6 0;-1.6 0;1.6 0;1.6 0;0 0;0 0" keyTimes="0;0.06;0.14;0.2;0.28;0.32;1" dur="4.6s" fill="freeze" />}
            <circle cx={x + 0.6} cy="-13.4" r="1.6" fill={s.eye} />
            <circle cx={x + 1.2} cy="-14.2" r="0.5" fill="#ffffff" />
          </g>
          {showing && k === 1 && (
            <rect x={x - 3.4} y="-17" width="6.8" height="0" fill="#14161f">
              <animate attributeName="height" values="0;0;4;4;0" keyTimes="0;0.76;0.8;0.9;0.94" dur="4.6s" fill="freeze" />
              <animate attributeName="y" values="-17;-17;-15.6;-15.6;-17" keyTimes="0;0.76;0.8;0.9;0.94" dur="4.6s" fill="freeze" />
            </rect>
          )}
        </g>
      ))}
      <path d="M-1.4 -6.4 L1.4 -6.4 L0 -5 Z" fill="#ff8aa8" />
      <path d="M-3 -3.4 Q0 -1.4 3.4 -4" stroke={s.edge} strokeWidth="0.9" fill="none" strokeLinecap="round" />
      {/* a paw on the sack's neck */}
      <ellipse cx="12" cy="4" rx="3.6" ry="3" fill={s.body} stroke={s.edge} strokeWidth="0.8" />
    </svg>
  );
}

/** Nine-Tail Luna: a white moon fox who flies on nine tails of light, a foxfire flame at the tip of each, and wears
 *  the stolen Moon's Crown tilted on one ear. Her show: the tails fan out wide, the flames light one by one,
 *  her eyes open and the crown flashes, then the tails settle. */
function Kitsune({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const tail = `t${id}`, aura = `a${id}`, fire = `f${id}`, gold = `g${id}`;
  const showing = idle > 0;
  const angles = Array.from({ length: 9 }, (_, k) => -168 + k * 19.5);
  const sway = Math.max(1.6, beat * 4);
  return (
    <svg key={idle} viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={tail} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={s.body} /><stop offset="0.45" stopColor={s.w1} /><stop offset="0.8" stopColor={s.w2} stopOpacity="0.85" /><stop offset="1" stopColor={s.w2} stopOpacity="0.2" /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.5" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id={fire} cx="50%" cy="70%" r="60%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#bfe6ff" /><stop offset="1" stopColor="#6a8aff" stopOpacity="0" /></radialGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbea" /><stop offset="0.5" stopColor="#e8c27a" /><stop offset="1" stopColor="#7a4a10" /></linearGradient>
      </defs>
      <circle r={flying ? 76 : 64} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* the nine tails, fanning up behind her, each swaying on its own */}
      <g transform="translate(0 20)">
        <g>
          {showing && <animateTransform attributeName="transform" type="scale" values="1;1;1.16;1.16;1" keyTimes="0;0.08;0.24;0.78;1" dur="4.6s" fill="freeze" />}
          {angles.map((a, k) => (
            <g key={k}>
              <animateTransform attributeName="transform" type="rotate" values={`${a - 4};${a + 4};${a - 4}`} dur={`${sway + (k % 3) * 0.3}s`} begin={`${-k * 0.25}s`} repeatCount="indefinite" />
              <path d="M0 -3.5 C14 -12 34 -13 54 -3 C46 0 40 2 36 3 C24 6 12 8 0 3.5 Z" fill={`url(#${tail})`} stroke={s.edge} strokeWidth="0.6" strokeOpacity="0.7" />
              <path d="M8 -1 C22 -6 36 -7 48 -3" fill="none" stroke="#ffffff" strokeWidth="0.8" opacity="0.6" />
              {/* foxfire at the tip */}
              <g transform="translate(56 -3) rotate(90)">
                <path d="M0 -7 C3 -3 4 1 0 4 C-4 1 -3 -3 0 -7 Z" fill={`url(#${fire})`}>
                  <animateTransform attributeName="transform" type="scale" values={showing ? '0.6;0.6;1.6;1.2' : '0.8;1.15;0.8'} keyTimes={showing ? `0;${(0.2 + k * 0.04).toFixed(2)};${(0.26 + k * 0.04).toFixed(2)};1` : undefined} dur={showing ? '4.6s' : `${0.9 + (k % 4) * 0.2}s`} fill={showing ? 'freeze' : undefined} repeatCount={showing ? undefined : 'indefinite'} />
                </path>
              </g>
            </g>
          ))}
        </g>
      </g>
      {/* the body, sitting, with a fluffy chest */}
      <path d="M-14 34 C-18 18 -14 4 0 2 C14 4 18 18 14 34 Z" fill={s.body} stroke={s.edge} strokeWidth="1" />
      <path d="M-8 6 C-6 14 -4 18 0 22 C4 18 6 14 8 6 C4 10 -4 10 -8 6 Z" fill="#ffffff" />
      {[-6, 6].map((x) => <path key={x} d={`M${x - 3} 34 L${x - 2.4} 22 M${x + 3} 34 L${x + 2.4} 22`} stroke={s.edge} strokeWidth="0.7" opacity="0.6" />)}
      {[-6, 6].map((x) => <ellipse key={`p${x}`} cx={x} cy="34" rx="4" ry="2.4" fill={s.body} stroke={s.edge} strokeWidth="0.8" />)}
      {/* the head: long ears, a narrow muzzle, red marks under the eyes and a crescent on the brow */}
      <g transform="translate(0 -14)">
        <path d="M-12 -6 L-16 -30 L-3 -13 Z M12 -6 L16 -30 L3 -13 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
        <path d="M-12 -9 L-14.4 -25 L-6 -13 Z M12 -9 L14.4 -25 L6 -13 Z" fill="#ffc69a" opacity="0.9" />
        <path d="M-15 -2 C-15 -12 -8 -16 0 -16 C8 -16 15 -12 15 -2 C15 4 8 10 0 16 C-8 10 -15 4 -15 -2 Z" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <path d="M-15 0 C-11 2 -6 6 -3 10 L-6 4 Z M15 0 C11 2 6 6 3 10 L6 4 Z" fill="#ffffff" />
        <path d="M-11 -1 L-6 2 M11 -1 L6 2" stroke="#e0457a" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M-1.6 -12 A2.6 2.6 0 1 0 1.6 -8.6 A2 2 0 1 1 -1.6 -12 Z" fill="#3a5aa8" />
        {/* eyes: half-closed, open wide in her show */}
        {[-6, 6].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="-4" rx="2.8" ry="2.2" fill="#ffd27a" />
            <ellipse cx={x} cy="-4" rx="1" ry="2" fill={s.eye} />
            <path d={`M${x - 3.2} -4.4 Q${x} -6 ${x + 3.2} -4.4 L${x + 3.2} -6.6 L${x - 3.2} -6.6 Z`} fill={s.body}>
              {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -2.4;0 -2.4;0 0" keyTimes="0;0.5;0.56;0.86;0.92" dur="4.6s" fill="freeze" />}
            </path>
            <path d={`M${x - 3.2} -4.6 Q${x} -6.2 ${x + 3.2} -4.6`} stroke={s.eye} strokeWidth="0.8" fill="none">
              {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -2.4;0 -2.4;0 0" keyTimes="0;0.5;0.56;0.86;0.92" dur="4.6s" fill="freeze" />}
            </path>
          </g>
        ))}
        <ellipse cx="0" cy="13.4" rx="2" ry="1.4" fill={s.eye} />
        {/* the stolen crown, tilted on her right ear */}
        <g transform="translate(9 -16) rotate(20)">
          <path d="M-6 2 L-6.6 -5 L-3 -2 L0 -7 L3 -2 L6.6 -5 L6 2 Z" fill={`url(#${gold})`} stroke="#6a4410" strokeWidth="0.4" />
          <rect x="-6.2" y="0.6" width="12.4" height="2" rx="0.6" fill={`url(#${gold})`} />
          <circle cy="-3.4" r="1.2" fill="#1c2a55" /><circle cx="0.4" cy="-3.6" r="0.7" fill="#eaf4ff" />
          <path d={R4} transform="translate(5 -6) scale(0.8)" fill="#ffffff">
            <animate attributeName="opacity" values={showing ? '0;0;1;0;1;0' : '0;1;0'} keyTimes={showing ? '0;0.55;0.6;0.66;0.72;0.8' : undefined} dur={showing ? '4.6s' : '2.4s'} fill={showing ? 'freeze' : undefined} repeatCount={showing ? undefined : 'indefinite'} />
          </path>
        </g>
      </g>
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

/** Bubbles rising off a skin: hollow rings with a glint, each drifting a little sideways as it climbs. */
function Bubbles({ n = 5, spread = 40, y = 20, color = '#ffffff', delay = 0 }: { n?: number; spread?: number; y?: number; color?: string; delay?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, k) => {
        const x = (k / Math.max(1, n - 1) - 0.5) * spread * 2;
        const r = 1.6 + (k % 3) * 0.9;
        return (
          <g key={`b${k}`} className="luna-bubble" style={{ ['--bx' as string]: `${(k % 2 ? 1 : -1) * (4 + (k % 3) * 3)}px`, animationDelay: `${delay + k * 0.45}s`, animationDuration: `${2 + (k % 3) * 0.6}s` }}>
            <circle cx={x} cy={y - (k % 2) * 8} r={r} fill={color} fillOpacity="0.12" stroke={color} strokeWidth="0.7" strokeOpacity="0.9" />
            <circle cx={x - r * 0.35} cy={y - (k % 2) * 8 - r * 0.35} r={r * 0.28} fill="#fff" />
          </g>
        );
      })}
    </>
  );
}

/** a soft cloud for the Werewolf to land on */
function Puff({ x, y, s = 1, fill = '#e8e4f0' }: { x: number; y: number; s?: number; fill?: string }) {
  return <path d={`M${x - 16 * s} ${y + 4 * s} a6 6 0 0 1 3 -10 a8 8 0 0 1 13 -4 a7 7 0 0 1 12 4 a6 6 0 0 1 4 10 z`} transform={s !== 1 ? `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})` : undefined} fill={fill} />;
}

/** a Mythical's crown: a ring of little stars turning round */
function StarRing({ c, dur = 14 }: { c: string; dur?: number }) {
  return (
    <g>
      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={`${dur}s`} repeatCount="indefinite" />
      {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; const x = Math.cos(a) * 54, y = Math.sin(a) * 46; const r = k % 2 ? 2 : 3.2; return <path key={k} d={`M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`} fill={k % 2 ? '#fff' : c}><animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" begin={`${k * 0.22}s`} repeatCount="indefinite" /></path>; })}
    </g>
  );
}

/** Little Whale (Mythical, Ocean Friends): a round blue whale paddling with its flippers, its tail flicking
 *  above its head, a little spout puffing now and then and bubbles rising round it. Its show: it dips, then
 *  blows a great fountain of water that rains down in drops, with a rainbow over it. */
function Whale({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const fin = `f${id}`, aura = `a${id}`, belly = `b${id}`;
  const showing = idle > 0;
  const flipper = <path d="M-16 6 C-30 2 -46 8 -50 18 C-46 24 -32 22 -16 14 Z" fill={`url(#${fin})`} stroke={s.edge} strokeWidth="1.1" strokeLinejoin="round" />;
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={fin} x1="0" y1="0" x2="-1" y2="0.4"><stop offset="0" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={belly} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor="#ffffff" /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* water rings spreading under it */}
      {[0, 1].map((k) => (
        <ellipse key={`wr${k}`} cx="0" cy="40" rx="16" ry="4" fill="none" stroke={s.w1} strokeWidth="1" opacity="0">
          <animate attributeName="rx" values="16;52" dur="3s" begin={`${k * 1.5}s`} repeatCount="indefinite" />
          <animate attributeName="ry" values="4;12" dur="3s" begin={`${k * 1.5}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0" dur="3s" begin={`${k * 1.5}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
      <StarRing c={s.spot} />
      <g key={idle}>
        {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 6;0 6;0 -6;0 0;0 0" keyTimes="0;0.15;0.25;0.35;0.5;1" dur="4.6s" fill="freeze" />}
        {/* the tail, flicking above the head */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-10 0 -14;10 0 -14;-10 0 -14" dur="1.8s" repeatCount="indefinite" />
          <path d="M0 -14 C-2 -24 -1 -30 0 -34 C 1 -30 2 -24 0 -14 Z" fill={s.body} stroke={s.edge} strokeWidth="1" />
          <path d="M0 -34 C-6 -42 -18 -44 -24 -38 C-16 -38 -8 -34 0 -30 C 8 -34 16 -38 24 -38 C 18 -44 6 -42 0 -34 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
        </g>
        <Wings beat={beat * 1.4}>{flipper}</Wings>
        {/* the body: one round shape with a pale grooved belly */}
        <ellipse cx="0" cy="8" rx="28" ry="26" fill={s.body} stroke={s.edge} strokeWidth="1.1" />
        <path d="M-20 14 C-14 34 14 34 20 14 C 12 20 -12 20 -20 14 Z" fill={`url(#${belly})`} />
        {[-8, -3, 2, 7].map((x) => <path key={x} d={`M${x} 20 Q${x * 0.9} 26 ${x * 0.8} 30`} stroke={s.w2} strokeWidth="0.8" fill="none" opacity="0.5" />)}
        {/* a few freckles of light on its back */}
        {[[-14, -6], [12, -8], [-4, -12], [18, 2]].map(([x, y], k) => <circle key={`d${k}`} cx={x} cy={y} r="1.3" fill={s.w1} opacity="0.7" />)}
        {/* face */}
        {[-10, 10].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="4" rx="2.8" ry="3.4" fill={s.eye} />
            <circle cx={x + 1} cy="2.6" r="1.1" fill="#fff" />
            <ellipse cx={x * 1.55} cy="11" rx="3.8" ry="2.2" fill={s.spot} opacity="0.7" />
          </g>
        ))}
        <path d="M-4 11 Q0 14.6 4 11" stroke={s.eye} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        {/* the blowhole and its little puffs */}
        <ellipse cx="0" cy="-15" rx="3" ry="1.2" fill={s.edge} opacity="0.7" />
        {!showing && [0, 1, 2].map((k) => (
          <circle key={`p${k}`} cx={(k - 1) * 4} cy="-18" r="2.2" fill={s.w1} opacity="0">
            <animate attributeName="cy" values="-18;-34" dur="3.6s" begin={`${k * 0.15}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.9;0;0" keyTimes="0;0.1;0.35;1" dur="3.6s" begin={`${k * 0.15}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {/* the show: a fountain, drops raining down and a rainbow */}
        {showing && (
          <>
            <path d="M0 -16 C-3 -34 -2 -48 0 -58 C 2 -48 3 -34 0 -16 Z" fill={s.w1} opacity="0">
              <animate attributeName="opacity" values="0;0;0.95;0.95;0" keyTimes="0;0.33;0.38;0.6;0.7" dur="4.6s" fill="freeze" />
            </path>
            {Array.from({ length: 10 }, (_, k) => { const dx = (k - 4.5) * 9; return (
              <path key={`dr${k}`} d="M0 -3 C2 0 2 2 0 3 C-2 2 -2 0 0 -3 Z" fill={s.w1} transform="translate(0 -56)" opacity="0">
                <animateTransform attributeName="transform" type="translate" values={`0 -56;${dx} -62;${dx * 1.4} 30`} keyTimes="0;0.3;1" begin={`${1.7 + (k % 3) * 0.1}s`} dur="1.8s" fill="freeze" />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.8;1" begin={`${1.7 + (k % 3) * 0.1}s`} dur="1.8s" fill="freeze" />
              </path>
            ); })}
            {['#ff8a8a', '#ffd27a', '#8ae8a8', '#8ac8ff'].map((c, k) => (
              <path key={`rb${k}`} d={`M${-40 + k * 3} -20 A${40 - k * 3} ${30 - k * 2.4} 0 0 1 ${40 - k * 3} -20`} stroke={c} strokeWidth="2.2" fill="none" opacity="0">
                <animate attributeName="opacity" values="0;0;0.8;0.8;0" keyTimes="0;0.45;0.55;0.85;1" dur="4.6s" fill="freeze" />
              </path>
            ))}
          </>
        )}
      </g>
      <Bubbles n={6} spread={36} y={26} color={s.w1} />
    </svg>
  );
}

/** Seahorse (Mythical, Ocean Friends): a curly seahorse with a little crown of spines, its fan fins
 *  fluttering, its tail curled, bobbing in place as seahorses do. Its show: a twirl, then a string of
 *  heart bubbles blown from its snout. */
function Seahorse({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const fin = `f${id}`, aura = `a${id}`, body = `b${id}`;
  const showing = idle > 0;
  const fan = (
    <>
      <path d="M-8 -2 C-22 -16 -40 -12 -42 0 C-40 10 -24 12 -8 4 Z" fill={`url(#${fin})`} fillOpacity="0.85" stroke={s.edge} strokeWidth="0.9" />
      {[-30, -20, -12].map((x) => <path key={x} d={`M-8 1 L${x} ${-6 - (x + 30) * 0.1}`} stroke={s.edge} strokeWidth="0.5" opacity="0.6" />)}
    </>
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={fin} x1="0" y1="0" x2="-1" y2="0"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={body} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <StarRing c={s.spot} />
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur="2.4s" repeatCount="indefinite" additive="sum" />
        <g>
          {showing && <animateTransform attributeName="transform" type="rotate" values="0;0;360;360" keyTimes="0;0.1;0.35;1" dur="4.6s" fill="freeze" />}
          <Wings beat={beat * 0.7}>{fan}</Wings>
          {/* the curled tail */}
          <path d="M4 24 C 10 34, 6 44, -2 44 C -9 44, -10 36, -4 34 C 0 33, 2 37, -1 39" fill="none" stroke={s.edge} strokeWidth="7.2" strokeLinecap="round" />
          <path d="M4 24 C 10 34, 6 44, -2 44 C -9 44, -10 36, -4 34 C 0 33, 2 37, -1 39" fill="none" stroke={s.body} strokeWidth="5.4" strokeLinecap="round" />
          {/* the belly, with its rings */}
          <path d="M-6 -16 C -16 -6, -14 14, 0 26 C 10 18, 12 2, 6 -12 Z" fill={`url(#${body})`} stroke={s.edge} strokeWidth="1" />
          {[-8, -2, 4, 10, 16].map((y) => <path key={y} d={`M${-10 + Math.abs(y - 4) * 0.2} ${y} Q-1 ${y + 2.4} ${8 - Math.abs(y - 4) * 0.25} ${y}`} stroke={s.edge} strokeWidth="0.7" fill="none" opacity="0.55" />)}
          {/* the head, with its snout and crown */}
          <ellipse cx="0" cy="-20" rx="11" ry="10" fill={s.body} stroke={s.edge} strokeWidth="1" />
          <path d="M8 -22 C 16 -22, 22 -20, 24 -17 C 22 -15, 16 -15, 8 -16 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
          <ellipse cx="24" cy="-16.6" rx="1.4" ry="1.8" fill={s.edge} />
          {[[-6, -30], [-1, -32], [4, -30]].map(([x, y], k) => <path key={k} d={`M${x - 2.4} ${y + 2} L${x} ${y - 3} L${x + 2.4} ${y + 2} Z`} fill={s.spot} stroke={s.edge} strokeWidth="0.6" strokeLinejoin="round" />)}
          {/* the back fin, fluttering fast */}
          <path d="M-10 -6 C -20 -4, -22 8, -14 12 C -14 6, -12 0, -10 -6 Z" fill={s.w1} stroke={s.edge} strokeWidth="0.7" opacity="0.9">
            <animateTransform attributeName="transform" type="skewY" values="-8;8;-8" dur="0.3s" repeatCount="indefinite" />
          </path>
          <ellipse cx="2" cy="-21" rx="3" ry="3.4" fill={s.eye} />
          <circle cx="3" cy="-22.4" r="1.1" fill="#fff" />
          <ellipse cx="-4" cy="-15" rx="3" ry="1.8" fill={s.spot} opacity="0.6" />
        </g>
        {/* the show: hearts blown from the snout */}
        {showing && [0, 1, 2, 3].map((k) => (
          <g key={`h${k}`} opacity="0" transform="translate(28 -18)">
            <animateTransform attributeName="transform" type="translate" values={`28 -18;${40 + k * 6} ${-30 - k * 10}`} begin={`${1.8 + k * 0.4}s`} dur="1.8s" fill="freeze" />
            <animate attributeName="opacity" values="0;1;0" begin={`${1.8 + k * 0.4}s`} dur="1.8s" fill="freeze" />
            <circle r="5" fill={s.w1} fillOpacity="0.2" stroke="#fff" strokeWidth="0.7" />
            <path d="M0 2 C-3 -0.6 -3 -3.4 0 -1.6 C3 -3.4 3 -0.6 0 2 Z" fill={s.spot} />
          </g>
        ))}
      </g>
      <Bubbles n={5} spread={34} y={22} color={s.w1} delay={0.3} />
    </svg>
  );
}

/** Sweet Shrimp (Legendary, Ocean Friends): a curled pink shrimp, its little legs paddling, long feelers
 *  waving and a fan tail; bubbles rise round it. */
function Shrimp({ s, size = 120, beat = 0.55, style, className = '', flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, shell = `s${id}`;
  const paddle = <path d="M-6 10 C-16 12 -24 20 -22 26 C-16 26 -10 20 -6 14 Z" fill={s.w1} fillOpacity="0.8" stroke={s.edge} strokeWidth="0.8" />;
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={shell} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="0.5" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
      </defs>
      <circle r={flying ? 72 : 58} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 -2;0 2;0 -2" dur="2s" repeatCount="indefinite" />
        <Wings beat={beat * 0.6}>{paddle}</Wings>
        {/* the feelers */}
        {[-1, 1].map((d) => (
          <path key={d} d={`M${d * 4} -22 C ${d * 14} -40, ${d * 30} -44, ${d * 44} -36`} stroke={s.edge} strokeWidth="1" fill="none" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" values={`${-d * 6} ${d * 4} -22;${d * 8} ${d * 4} -22;${-d * 6} ${d * 4} -22`} dur="1.6s" repeatCount="indefinite" />
          </path>
        ))}
        {/* the curled body: shell segments round to the fan tail */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur="1.2s" repeatCount="indefinite" />
          {[[0, -14, 12], [6, -2, 11], [8, 10, 10], [4, 20, 9], [-4, 26, 8]].map(([x, y, r], k) => <ellipse key={k} cx={x} cy={y} rx={r} ry={r * 0.82} fill={`url(#${shell})`} stroke={s.edge} strokeWidth="0.9" />)}
          {[[4, -8], [8, 4], [6, 15], [0, 23]].map(([x, y], k) => <path key={`l${k}`} d={`M${x - 8} ${y} q${8} -3 ${16} 0`} stroke={s.edge} strokeWidth="0.6" fill="none" opacity="0.6" />)}
          <path d="M-8 28 C-16 26 -22 32 -18 38 C-14 36 -12 34 -8 32 C-10 38 -6 42 -2 40 C-2 36 -4 32 -6 30 Z" fill={s.w2} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
          {/* the head */}
          <ellipse cx="-2" cy="-20" rx="10" ry="8" fill={s.body} stroke={s.edge} strokeWidth="0.9" />
          <path d="M6 -24 L16 -30 L10 -22 Z" fill={s.w2} stroke={s.edge} strokeWidth="0.7" />
          <circle cx="-6" cy="-22" r="2.4" fill={s.eye} /><circle cx="2" cy="-22" r="2.4" fill={s.eye} />
          <circle cx="-5.4" cy="-23" r="0.9" fill="#fff" /><circle cx="2.6" cy="-23" r="0.9" fill="#fff" />
          <ellipse cx="-9" cy="-17" rx="2.4" ry="1.4" fill={s.spot} opacity="0.8" /><ellipse cx="5" cy="-17" rx="2.4" ry="1.4" fill={s.spot} opacity="0.8" />
          <path d="M-4 -16 q2 2 4 0" stroke={s.eye} strokeWidth="0.9" fill="none" strokeLinecap="round" />
        </g>
      </g>
      <Bubbles n={5} spread={30} y={24} color="#ffffff" />
    </svg>
  );
}

/** the Werewolf's leap, cloud to cloud and back: a parabola sampled finely, with a short crouch on each cloud */
const LEAP = (() => {
  const v: string[] = [], k: string[] = [];
  const arc = (from: number, to: number, t0: number, t1: number) => {
    for (let i = 0; i <= 10; i++) { const u = i / 10; v.push(`${(from + (to - from) * u).toFixed(1)} ${(-32 * 4 * u * (1 - u)).toFixed(1)}`); k.push((t0 + (t1 - t0) * u).toFixed(3)); }
  };
  arc(-30, 30, 0, 0.4); v.push('30 2'); k.push('0.45'); v.push('30 0'); k.push('0.5');
  arc(30, -30, 0.5, 0.9); v.push('-30 2'); k.push('0.95'); v.push('-30 0'); k.push('1');
  return { values: v.join(';'), times: k.join(';') };
})();

/** Little Vampire (Mythical, Blood Moon): a chibi vampire floating over a red mist, slicked hair, pointed ears and
 *  tiny fangs, a high-collared cape lined in red that ripples behind it like wings. Its show: it sweeps the cape
 *  wide open, its eyes glow, and three little bats flutter out. */
function Vampire({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, cape = `c${id}`, skin = `s${id}`;
  const showing = idle > 0;
  const capeL = (
    <>
      <path d="M-4 -6 C-20 -8 -40 -2 -46 14 C-42 16 -40 22 -40 28 C-34 26 -30 30 -28 36 C-22 32 -16 34 -12 40 C-8 30 -6 18 -4 -6 Z" fill={`url(#${cape})`} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
      <path d="M-6 -2 C-18 -2 -34 4 -40 16 C-36 18 -34 22 -34 26 C-28 24 -26 28 -24 32 C-18 28 -14 30 -10 34 C-8 24 -7 14 -6 -2 Z" fill={s.w1} opacity="0.9" />
    </>
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.5" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={cape} x1="0" y1="0" x2="-1" y2="1"><stop offset="0" stopColor={s.w2} /><stop offset="1" stopColor="#000" /></linearGradient>
        <radialGradient id={skin} cx="45%" cy="40%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor={s.body} /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* red mist drifting under it */}
      {[-24, 0, 22].map((x, k) => (
        <ellipse key={`mi${k}`} cx={x} cy="46" rx="18" ry="5" fill={s.spot} opacity="0.25">
          <animate attributeName="cx" values={`${x - 4};${x + 4};${x - 4}`} dur={`${3 + k}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.12;0.3;0.12" dur={`${2.4 + k * 0.6}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur="2.6s" repeatCount="indefinite" additive="sum" />
        {/* the cape, rippling like wings; in the show it sweeps wide */}
        <g>
          {showing && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1.45 1.15;1.45 1.15;1 1" keyTimes="0;0.12;0.22;0.75;0.9" dur="4.6s" fill="freeze" />}
          <Wings beat={beat * 2.2}>{capeL}</Wings>
        </g>
        {/* the body: a little black coat, a white shirt and a red brooch */}
        <path d="M-12 8 C-14 22 -12 32 -8 38 L8 38 C12 32 14 22 12 8 Z" fill={s.w2} stroke={s.edge} strokeWidth="1" />
        <path d="M-5 8 L0 22 L5 8 Z" fill="#f4f0f2" />
        <circle cx="0" cy="12" r="2.4" fill={s.spot} stroke="#7a0a14" strokeWidth="0.5" />
        <rect x="-7" y="36" width="5" height="6" rx="2" fill={s.edge} /><rect x="2" y="36" width="5" height="6" rx="2" fill={s.edge} />
        {/* the high collar behind the head */}
        <path d="M-12 8 L-20 -12 L-8 -2 Z M12 8 L20 -12 L8 -2 Z" fill={s.w1} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
        {/* the head */}
        <path d="M-15 -12 L-21 -18 L-14 -6 Z M15 -12 L21 -18 L14 -6 Z" fill={s.body} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
        <circle cx="0" cy="-10" r="14" fill={`url(#${skin})`} stroke={s.edge} strokeWidth="1" />
        {/* slicked hair with a widow's peak */}
        <path d="M-14.6 -12 C-15 -24 -6 -28 0 -28 C6 -28 15 -24 14.6 -12 C10 -16 6 -18 3 -18 L0 -13 L-3 -18 C-6 -18 -10 -16 -14.6 -12 Z" fill={s.w2} stroke={s.edge} strokeWidth="0.8" />
        <path d="M-6 -24 C-2 -26 3 -26 7 -23" stroke="#fff" strokeWidth="1" fill="none" opacity="0.35" strokeLinecap="round" />
        {/* eyes, glowing in the show */}
        {[-5.4, 5.4].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="-8" rx="2.6" ry="3.2" fill={s.eye} />
            <circle cx={x + 0.9} cy="-9.4" r="1" fill="#fff" />
            {showing && <circle cx={x} cy="-8" r="3" fill="#ff2a3a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.15;0.25;0.7;0.85" dur="4.6s" fill="freeze" /><animate attributeName="r" values="3;3;6;5;3" keyTimes="0;0.15;0.25;0.7;0.85" dur="4.6s" fill="freeze" /></circle>}
          </g>
        ))}
        {[-9, 9].map((x) => <ellipse key={`bl${x}`} cx={x} cy="-3" rx="2.6" ry="1.5" fill={s.spot} opacity="0.45" />)}
        <path d="M-3 -1.6 Q0 0.8 3 -1.6" stroke={s.edge} strokeWidth="1" fill="none" strokeLinecap="round" />
        <path d="M-2.2 -1.2 l0.7 2 l0.7 -1.8 M0.8 -1.2 l0.7 2 l0.7 -1.8" fill="#fff" stroke="#fff" strokeWidth="0.4" strokeLinejoin="round" />
        {/* the show: three bats flutter out of the cape */}
        {showing && [0, 1, 2].map((k) => (
          <g key={`vb${k}`} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`0 10;${(k - 1) * 52} ${-36 - (k % 2) * 16}`} begin={`${1 + k * 0.25}s`} dur="1.9s" fill="freeze" />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.75;1" begin={`${1 + k * 0.25}s`} dur="1.9s" fill="freeze" />
            <path d="M0 0 C-3 -3 -7 -3 -9 -1 C-7 -1 -6 1 -6 2 C-4 1 -2 1 0 2 C2 1 4 1 6 2 C6 1 7 -1 9 -1 C7 -3 3 -3 0 0 Z" fill="#1a0a10"><animateTransform attributeName="transform" type="scale" values="1 1;1 0.4;1 1" dur="0.25s" repeatCount="indefinite" /></path>
            <circle cx="-1" cy="-0.6" r="0.6" fill="#ff2a3a" /><circle cx="1" cy="-0.6" r="0.6" fill="#ff2a3a" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Werewolf (Mythical, Blood Moon): a little grey wolf under a red moon who never flies; it leaps from cloud to
 *  cloud, each cloud squashing as it lands and drifting off as it springs away. Its show: it sits on a cloud,
 *  throws back its head and howls, the moon flaring and rings of sound rolling out. */
function Werewolf({ s, size = 120, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, fur = `f${id}`, moon = `m${id}`;
  const showing = idle > 0;
  const hop = flying ? 0.9 : 1.6; // one leap, cloud to cloud
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.5" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id={moon} cx="40%" cy="40%"><stop offset="0" stopColor="#ffb0a0" /><stop offset="0.6" stopColor={s.spot} /><stop offset="1" stopColor="#7a0a10" /></radialGradient>
        <linearGradient id={fur} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.body} /></linearGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* the blood moon behind */}
      <g>
        <circle cx="0" cy="-22" r="30" fill={s.spot} opacity="0.18"><animate attributeName="r" values="28;34;28" dur="3s" repeatCount="indefinite" /></circle>
        <circle cx="0" cy="-22" r="24" fill={`url(#${moon})`} opacity="0.85">
          {showing && <animate attributeName="opacity" values="0.85;0.85;1;1;0.85" keyTimes="0;0.3;0.4;0.8;1" dur="4.6s" fill="freeze" />}
        </circle>
        <circle cx="-8" cy="-28" r="3.4" fill="#000" opacity="0.15" /><circle cx="7" cy="-16" r="4.6" fill="#000" opacity="0.12" />
      </g>
      <g key={`${idle}-${flying ? 1 : 0}`}>
        {/* two clouds, each squashing as the wolf lands on it */}
        {[-30, 30].map((x, k) => (
          <g key={x}>
            {!showing && <animateTransform attributeName="transform" type="translate" values={k ? '0 0;0 0;0 3;0 0;0 0' : '0 3;0 0;0 0;0 0;0 3'} keyTimes={k ? '0;0.4;0.45;0.55;1' : '0;0.1;0.5;0.95;1'} dur={`${hop * 2}s`} repeatCount="indefinite" />}
            <Puff x={x} y={34} s={1.05} fill="#3a3448" />
            <Puff x={x} y={32} s={1} fill="#e8e4f0" />
          </g>
        ))}
        {/* the wolf: leaps in an arc from cloud to cloud and back, turning to face where it goes */}
        <g transform={showing ? 'translate(-30 0)' : undefined}>
          {!showing && <animateTransform attributeName="transform" type="translate" values={LEAP.values} keyTimes={LEAP.times} dur={`${hop * 2}s`} repeatCount="indefinite" />}
          <g>
            {!showing && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;-1 1;-1 1;1 1" keyTimes="0;0.49;0.5;0.99;1" calcMode="discrete" dur={`${hop * 2}s`} repeatCount="indefinite" />}
            {/* bushy tail */}
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-12 -10 20;14 -10 20;-12 -10 20" dur="0.8s" repeatCount="indefinite" />
              <path d="M-10 20 C-24 18 -30 6 -26 -2 C-22 6 -16 10 -8 12 Z" fill={`url(#${fur})`} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
              <path d="M-26 -2 C-27 2 -26 5 -23 6" stroke="#fff" strokeWidth="1.6" fill="none" opacity="0.8" />
            </g>
            {/* body and legs */}
            <ellipse cx="0" cy="18" rx="13" ry="11" fill={`url(#${fur})`} stroke={s.edge} strokeWidth="1" />
            {[-7, -1, 5, 10].map((x, k) => <rect key={x} x={x - 2.4} y="24" width="4.8" height="8" rx="2.4" fill={s.body} stroke={s.edge} strokeWidth="0.8" transform={`rotate(${k < 2 ? 10 : -10} ${x} 24)`} />)}
            <path d="M-6 10 C-2 18 4 18 8 10 C 4 12 -2 12 -6 10 Z" fill="#ffffff" opacity="0.85" />
            {/* the head, thrown back to howl in the show */}
            <g>
              {showing && <animateTransform attributeName="transform" type="rotate" values="0 4 6;0 4 6;-34 4 6;-34 4 6;0 4 6" keyTimes="0;0.3;0.38;0.82;0.9" dur="4.6s" fill="freeze" />}
              <path d="M-4 -12 L-2 -26 L5 -15 Z M10 -13 L15 -26 L16 -11 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
              <path d="M-1.6 -14 L-0.8 -22 L3 -15 Z M11 -14 L14 -22 L14.6 -12.6 Z" fill={s.spot} opacity="0.55" />
              <circle cx="5" cy="-4" r="12" fill={`url(#${fur})`} stroke={s.edge} strokeWidth="1" />
              <path d="M10 -2 C 18 -2, 22 1, 23 4 C 20 7, 14 7, 9 6 Z" fill={s.w1} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
              <ellipse cx="22.4" cy="3.4" rx="1.8" ry="1.4" fill={s.edge} />
              <path d="M14 6.4 l1 2.4 l1.2 -2.2 M18 6.2 l0.8 2 l1 -2" fill="#fff" stroke="#fff" strokeWidth="0.5" />
              <path d="M-2 -7 l4 1" stroke={s.edge} strokeWidth="1.2" strokeLinecap="round" />
              <ellipse cx="4" cy="-5" rx="2.4" ry="2.6" fill={s.eye} />
              <circle cx="4.6" cy="-5.6" r="0.9" fill="#fff" />
              <circle cx="4" cy="-5" r="5" fill={s.eye} opacity="0.2"><animate attributeName="opacity" values="0.1;0.35;0.1" dur="1.6s" repeatCount="indefinite" /></circle>
              {[-3, 0].map((y) => <path key={y} d={`M-6 ${y} l-4 1`} stroke={s.w1} strokeWidth="1.2" strokeLinecap="round" />)}
            </g>
          </g>
        </g>
        {/* the show: the howl */}
        {showing && (
          <>
            {[0, 1, 2].map((k) => (
              <path key={`hw${k}`} d="M-2 -18 a12 12 0 0 0 10 -10" fill="none" stroke={s.glow} strokeWidth="1.6" strokeLinecap="round" opacity="0">
                <animateTransform attributeName="transform" type="translate" values={`0 0;${6 + k * 6} ${-8 - k * 6}`} begin={`${1.8 + k * 0.4}s`} dur="1.2s" fill="freeze" />
                <animate attributeName="opacity" values="0;1;0" begin={`${1.8 + k * 0.4}s`} dur="1.2s" fill="freeze" />
              </path>
            ))}
            <text x="4" y="-44" fontSize="8" fill={s.glow} opacity="0" style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>awoo~<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.8;1" begin="1.9s" dur="2s" fill="freeze" /></text>
          </>
        )}
      </g>
    </svg>
  );
}

/** Jellyfish (Legendary, Ocean Friends): a glowing bell that pulses as it swims, a frilly skirt of arms, long
 *  tentacles swaying under it and little lights blinking along its rim; bubbles rise round it. */
function Jelly({ s, size = 120, style, className = '', flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, bell = `b${id}`;
  const pulse = flying ? '0.9s' : '1.6s';
  const tent = (x: number, k: number) => {
    const a = `M${x} 8 C${x - 5} 20 ${x + 5} 30 ${x} 42 C${x - 4} 50 ${x + 3} 56 ${x} 62`;
    const b = `M${x} 8 C${x + 5} 20 ${x - 5} 30 ${x} 42 C${x + 4} 50 ${x - 3} 56 ${x} 62`;
    return <path key={k} d={a} stroke={k % 2 ? s.w1 : s.spot} strokeWidth={k % 2 ? 1.2 : 0.9} fill="none" strokeLinecap="round" opacity="0.85"><animate attributeName="d" values={`${a};${b};${a}`} dur={`${2 + (k % 3) * 0.4}s`} repeatCount="indefinite" /></path>;
  };
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.6" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id={bell} cx="50%" cy="30%" r="70%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.95" /><stop offset="0.45" stopColor={s.w1} stopOpacity="0.85" /><stop offset="1" stopColor={s.w2} stopOpacity="0.75" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <g>
        {/* it rises a little on each push of the bell */}
        <animateTransform attributeName="transform" type="translate" values="0 2;0 -4;0 2" dur={pulse} repeatCount="indefinite" />
        <g transform="translate(0 -10)">
          {[-14, -8, -3, 3, 8, 14].map((x, k) => tent(x, k))}
          {/* the frilly arms */}
          {[-5, 0, 5].map((x, k) => (
            <path key={`ar${k}`} d={`M${x} 6 q-4 6 0 12 q4 6 0 12 q-4 6 0 10`} stroke={s.w2} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7">
              <animateTransform attributeName="transform" type="rotate" values={`-6 ${x} 6;6 ${x} 6;-6 ${x} 6`} dur={`${1.8 + k * 0.3}s`} repeatCount="indefinite" />
            </path>
          ))}
          {/* the bell, squeezing as it swims */}
          <g>
            <animateTransform attributeName="transform" type="scale" values="1 1;0.88 1.1;1 1" dur={pulse} repeatCount="indefinite" />
            <path d="M-26 8 C-28 -14 -14 -26 0 -26 C14 -26 28 -14 26 8 C20 4 16 10 10 6 C6 10 2 6 0 9 C-2 6 -6 10 -10 6 C-16 10 -20 4 -26 8 Z" fill={`url(#${bell})`} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
            <path d="M-18 -10 C-14 -18 -6 -22 2 -22" stroke="#fff" strokeWidth="2" fill="none" opacity="0.6" strokeLinecap="round" />
            {[-20, -12, -4, 4, 12, 20].map((x, k) => <circle key={`rl${k}`} cx={x} cy={Math.abs(x) > 15 ? 4 : 6} r="1.3" fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur="1.4s" begin={`${k * 0.2}s`} repeatCount="indefinite" /></circle>)}
            {/* a sleepy little face */}
            <path d="M-8 -6 q2 2 4 0 M4 -6 q2 2 4 0" stroke={s.eye} strokeWidth="1.3" fill="none" strokeLinecap="round" />
            <ellipse cx="-10" cy="-2" rx="2.6" ry="1.5" fill={s.spot} opacity="0.6" /><ellipse cx="10" cy="-2" rx="2.6" ry="1.5" fill={s.spot} opacity="0.6" />
            <path d="M-2 -1.6 q2 1.8 4 0" stroke={s.eye} strokeWidth="1" fill="none" strokeLinecap="round" />
          </g>
        </g>
      </g>
      <Bubbles n={5} spread={36} y={20} color="#ffffff" delay={0.2} />
    </svg>
  );
}

/** Crimson Ghost (Legendary, Blood Moon): a little sheet ghost drifting side to side, its hem rippling, holding
 *  a lantern with a red moon inside that swings and glows; wisps trail off it. */
function Ghost({ s, size = 120, style, className = '', flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, sheet = `s${id}`, lamp = `l${id}`;
  const hemA = 'M-22 30 Q-17 36 -12 30 Q-6 36 0 30 Q6 36 12 30 Q17 36 22 30';
  const hemB = 'M-22 30 Q-17 26 -12 32 Q-6 26 0 32 Q6 26 12 32 Q17 26 22 30';
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={sheet} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor={s.w1} /></linearGradient>
        <radialGradient id={lamp}><stop offset="0" stopColor="#ffd0c0" /><stop offset="0.5" stopColor={s.spot} /><stop offset="1" stopColor="#7a0a10" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {/* wisps drifting up behind it */}
      {[0, 1, 2].map((k) => (
        <circle key={`ws${k}`} cx={(k - 1) * 14} cy="36" r="3" fill={s.w1} opacity="0">
          <animate attributeName="cy" values="36;6" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.5;0" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <g>
        <animateTransform attributeName="transform" type="translate" values="-4 -3;4 3;-4 -3" dur={flying ? '1.4s' : '3s'} repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-5;5;-5" dur={flying ? '1.4s' : '3s'} repeatCount="indefinite" />
          {/* the sheet, with a rippling hem */}
          <path d="M-22 30 C-24 6 -22 -28 0 -28 C22 -28 24 6 22 30 Z" fill={`url(#${sheet})`} />
          <path d={hemA} fill={`url(#${sheet})`} stroke="none"><animate attributeName="d" values={`${hemA};${hemB};${hemA}`} dur="1.2s" repeatCount="indefinite" /></path>
          <path d={`M-22 30 C-24 6 -22 -28 0 -28 C22 -28 24 6 22 30`} fill="none" stroke={s.edge} strokeWidth="1" />
          <path d={hemA} fill="none" stroke={s.edge} strokeWidth="1"><animate attributeName="d" values={`${hemA};${hemB};${hemA}`} dur="1.2s" repeatCount="indefinite" /></path>
          <path d="M-14 -16 C-12 -22 -6 -24 -2 -24" stroke="#fff" strokeWidth="2" fill="none" opacity="0.8" strokeLinecap="round" />
          {/* face */}
          <ellipse cx="-7" cy="-8" rx="3" ry="4" fill={s.eye} /><ellipse cx="7" cy="-8" rx="3" ry="4" fill={s.eye} />
          <circle cx="-6" cy="-9.6" r="1.1" fill="#fff" /><circle cx="8" cy="-9.6" r="1.1" fill="#fff" />
          <ellipse cx="0" cy="0" rx="2.2" ry="2.8" fill={s.eye} />
          <ellipse cx="-12" cy="-2" rx="3" ry="1.7" fill={s.spot} opacity="0.5" /><ellipse cx="12" cy="-2" rx="3" ry="1.7" fill={s.spot} opacity="0.5" />
          {/* a little arm holding out the lantern */}
          <path d="M18 2 C24 2 28 4 30 8" stroke={s.edge} strokeWidth="1" fill="#fff" />
          <g transform="translate(30 8)">
            <animateTransform attributeName="transform" type="rotate" values="-16;16;-16" dur="1.8s" repeatCount="indefinite" additive="sum" />
            <line x1="0" y1="0" x2="0" y2="6" stroke={s.edge} strokeWidth="0.8" />
            <circle cy="14" r="12" fill={s.spot} opacity="0.25"><animate attributeName="r" values="10;14;10" dur="2s" repeatCount="indefinite" /></circle>
            <rect x="-4" y="5" width="8" height="2" rx="1" fill="#2a1a1a" />
            <rect x="-5" y="7" width="10" height="13" rx="3" fill="#2a1a1a" opacity="0.35" stroke="#2a1a1a" strokeWidth="0.8" />
            <circle cy="13.5" r="4.4" fill={`url(#${lamp})`}><animate attributeName="opacity" values="0.75;1;0.75" dur="1.3s" repeatCount="indefinite" /></circle>
            <rect x="-4" y="20" width="8" height="2" rx="1" fill="#2a1a1a" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Blood Raven (Legendary, Blood Moon): a black raven with glowing red eyes, ragged feathered wings beating, a
 *  sprig of purple wolfsbane in its beak and a red moon behind it; feathers drift off as it flies. */
function Raven({ s, size = 120, beat = 0.55, style, className = '', flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, wing = `w${id}`;
  const wingL = (
    <>
      <path d="M-6 -2 C-18 -20 -40 -26 -58 -18 C-52 -14 -54 -10 -48 -8 C-54 -4 -50 0 -44 0 C-48 4 -42 8 -36 6 C-38 10 -32 12 -26 10 C-22 12 -14 10 -6 6 Z" fill={`url(#${wing})`} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
      <path d="M-10 -6 C-22 -14 -36 -16 -50 -14 M-10 -2 C-22 -6 -34 -6 -44 -4 M-10 2 C-20 2 -28 4 -34 4" stroke={s.w1} strokeWidth="0.8" fill="none" opacity="0.6" />
    </>
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.5" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={wing} x1="0" y1="0" x2="-1" y2="0"><stop offset="0" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <circle cx="0" cy="-20" r="22" fill={s.spot} opacity="0.3"><animate attributeName="r" values="20;25;20" dur="3s" repeatCount="indefinite" /></circle>
      <circle cx="0" cy="-20" r="17" fill={s.spot} opacity="0.55" />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 -2;0 3;0 -2" dur={`${beat * 2}s`} repeatCount="indefinite" />
        <Wings beat={beat}>{wingL}</Wings>
        {/* tail feathers */}
        <path d="M-6 22 L-10 42 L-4 38 L0 46 L4 38 L10 42 L6 22 Z" fill={s.w2} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
        {/* body */}
        <ellipse cx="0" cy="10" rx="11" ry="16" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <path d="M-6 4 l3 3 M0 6 l0 4 M6 4 l-3 3 M-4 14 l2 3 M4 14 l-2 3" stroke={s.w1} strokeWidth="0.8" opacity="0.5" />
        {/* head */}
        <circle cx="0" cy="-12" r="10" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <path d="M-2 -22 L0 -28 L2 -21 L4 -26 L5 -20 Z" fill={s.body} stroke={s.edge} strokeWidth="0.7" strokeLinejoin="round" />
        {/* the beak, with a sprig of wolfsbane */}
        <path d="M-3.4 -8 L0 2 L3.4 -8 Z" fill="#3a3440" stroke={s.edge} strokeWidth="0.7" strokeLinejoin="round" />
        <path d="M1 -2 C6 0 10 2 14 6" stroke="#4a7a3a" strokeWidth="1" fill="none" />
        {[[10, 3], [14, 6], [12, 9]].map(([x, y], k) => <g key={`wf${k}`} transform={`translate(${x} ${y})`}>{[0, 90, 180, 270].map((a) => <ellipse key={a} cy="-1.6" rx="1" ry="1.8" fill="#9a5ad8" transform={`rotate(${a + k * 20})`} />)}<circle r="0.8" fill="#ffd24a" /></g>)}
        {/* glowing red eyes */}
        {[-4.6, 4.6].map((x) => (
          <g key={x}>
            <circle cx={x} cy="-13" r="4" fill={s.eye} opacity="0.3"><animate attributeName="opacity" values="0.15;0.5;0.15" dur="1.6s" repeatCount="indefinite" /></circle>
            <circle cx={x} cy="-13" r="2.2" fill={s.eye} />
            <circle cx={x + 0.7} cy="-13.8" r="0.7" fill="#fff" />
          </g>
        ))}
      </g>
      {/* feathers drifting down */}
      {[0, 1].map((k) => (
        <path key={`fe${k}`} d="M0 -5 C3 -2 3 3 0 5 C-3 3 -3 -2 0 -5 Z M0 -5 L0 6" fill={s.w2} stroke={s.edge} strokeWidth="0.5" opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${k ? 18 : -22} 20;${k ? 28 : -30} 56`} dur="3.2s" begin={`${k * 1.6}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0" dur="3.2s" begin={`${k * 1.6}s`} repeatCount="indefinite" />
        </path>
      ))}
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
      {parts.map((q, k) => kind === 'whale' || kind === 'seahorse' || kind === 'shrimp' || kind === 'jelly' ? (
        <motion.span key={k} className="absolute rounded-full" style={{ left: q.x, top: 16, width: 5 + q.r * 7, height: 5 + q.r * 7, border: '1.2px solid rgba(255,255,255,0.85)', background: `radial-gradient(circle at 32% 30%, #fff 0 18%, ${s.w1}33 22%, transparent 70%)` }} initial={{ opacity: 0, y: 0, scale: 0.6 }} animate={{ opacity: [0, 0.95, 0], y: [0, 80 + q.r * 150], x: [0, (q.r - 0.5) * 50, (q.r - 0.5) * 20], scale: [0.6, 1.1, 1.3] }} transition={{ duration: 1.6 + q.r, delay: q.d, ease: 'easeOut' }} />
      ) : kind === 'werewolf' ? (
        <motion.span key={k} className="absolute rounded-full" style={{ left: q.x, top: 24, width: 14 + q.r * 16, height: 9 + q.r * 9, background: k % 4 ? 'rgba(232,228,240,0.8)' : s.spot, filter: 'blur(1.5px)' }} initial={{ opacity: 0, y: 0, scale: 0.4 }} animate={{ opacity: [0, 0.85, 0], y: [0, 70 + q.r * 120], scale: [0.4, 1.4] }} transition={{ duration: 1.4 + q.r, delay: q.d, ease: 'easeOut' }} />
      ) : kind === 'owl' || kind === 'raven' ? (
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
