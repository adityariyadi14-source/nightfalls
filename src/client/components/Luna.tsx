import { useEffect, useId, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';
import type { FrameDef, MothSkin } from '../lib/cosmetics';
import { consTheme } from '../lib/cosmetics';
import { LunaCons } from './LunaCons';
import { MoodEmote, MoodEye, MoodMouth, PassAscent, type LunaMood } from './PassLunaFx';
import { DrakeLuna } from './DrakeLuna';
import { RosebudLuna } from './ValentineLuna';
import { CraneLuna, FoldLuna, PaperBoatLuna, PaperFoxLuna, PaperLanternLuna } from './OrigamiLunas';
import { GearLuna, MusicBoxLuna, PendulumLuna, PocketWatchLuna, WindKeyLuna } from './ClockworkLunas';
import { BalloonLuna, BloomLuna, CloudLuna, DandelionLuna, HummingLuna, KiteLuna, LadybugLuna, PinwheelLuna, TulipLuna, ZeppelinLuna } from './BreezeLunas';

/* Luna, the moth who flies to the moon. Drawn in SVG so every skin is just a set of colours and a
 * pattern; her wings beat on the compositor (CSS), faster when she climbs. Some skins change her shape
 * (an owl, a firefly), and the Mythical ones have a show of their own when left alone for a while
 * (`idle` counts the shows: each new number plays it once) and a trail when they fly (`LunaTrail`). */

export const LUNA_DEFAULT: MothSkin = { w1: '#f1ecff', w2: '#b8c6ff', edge: '#8e97d8', spot: '#7380f0', body: '#f6f2ff', eye: '#1b1530', glow: '#cfe3ff' };

/** the skins that put on an idle show and leave a trail */
const SHOWS = new Set(['skull', 'fire', 'owl', 'bunny', 'kitty', 'bat', 'whale', 'seahorse', 'werewolf', 'vampire', 'thief', 'kitsune', 'lantern', 'ramadan', 'valentine', 'crane', 'paperfox', 'pendulum', 'musicbox', 'token', 'robo']);
export const hasShow = (s?: MothSkin) => (!!s?.fx && SHOWS.has(s.fx)) || s?.shape === 'drake';
export const hasTrail = (s?: MothSkin) => hasShow(s) || s?.fx === 'firefly' || s?.fx === 'xmas' || s?.fx === 'lantern' || s?.fx === 'ramadan' || s?.fx === 'valentine' || s?.fx === 'shrimp' || s?.fx === 'jelly' || s?.fx === 'ghost' || s?.fx === 'raven';

/** A small skull, for the Death's-head. */
const SKULL = 'M0 -5 C3 -5 5 -3 5 0 C5 2 4 3 3 3.5 L3 5 L-3 5 L-3 3.5 C-4 3 -5 2 -5 0 C-5 -3 -3 -5 0 -5 Z M-2.2 -0.8 a1.3 1.4 0 1 0 0.01 0 Z M2.2 -0.8 a1.3 1.4 0 1 0 0.01 0 Z';

type P = { skin?: MothSkin; size?: number; beat?: number; style?: CSSProperties; className?: string; idle?: number; flying?: boolean; mood?: LunaMood;
  /** climbing to the moon after a right answer (Deep Cover): a skin may take a pose of its own for it */
  rising?: boolean };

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
  if (s.shape === 'lny') return <LanternSpirit {...p} s={s} kind="lny" />;
  if (s.shape === 'hilal') return <Hilal {...p} s={s} />;
  if (s.shape === 'rosebud') return <RosebudLuna {...p} s={s} />;
  if (s.shape === 'crane') return <CraneLuna {...p} s={s} />;
  if (s.shape === 'paperfox') return <PaperFoxLuna {...p} s={s} />;
  if (s.shape === 'paperboat') return <PaperBoatLuna {...p} s={s} />;
  if (s.shape === 'paperlantern') return <PaperLanternLuna {...p} s={s} />;
  if (s.shape === 'fold') return <FoldLuna {...p} s={s} />;
  if (s.shape === 'pendulum') return <PendulumLuna {...p} s={s} />;
  if (s.shape === 'musicbox') return <MusicBoxLuna {...p} s={s} />;
  if (s.shape === 'pocketwatch') return <PocketWatchLuna {...p} s={s} />;
  if (s.shape === 'windkey') return <WindKeyLuna {...p} s={s} />;
  if (s.shape === 'gearmoth') return <GearLuna {...p} s={s} />;
  if (s.shape === 'sea') return <SeaBubble {...p} s={s} />;
  if (s.shape === 'token') return <TokenLuna {...p} s={s} />;
  if (s.shape === 'robo') return <RoboLuna {...p} s={s} />;
  if (s.shape === 'drake') return <DrakeLuna {...p} s={s} />;
  if (s.shape === 'balloon') return <BalloonLuna {...p} s={s} />;
  if (s.shape === 'kite') return <KiteLuna {...p} s={s} />;
  if (s.shape === 'pinwheel') return <PinwheelLuna {...p} s={s} />;
  if (s.shape === 'zeppelin') return <ZeppelinLuna {...p} s={s} />;
  if (s.shape === 'cloud') return <CloudLuna {...p} s={s} />;
  if (s.shape === 'dandelion') return <DandelionLuna {...p} s={s} />;
  if (s.shape === 'humming') return <HummingLuna {...p} s={s} />;
  if (s.shape === 'ladybug') return <LadybugLuna {...p} s={s} />;
  if (s.shape === 'tulip') return <TulipLuna {...p} s={s} />;
  if (s.shape === 'bloom') return <BloomLuna {...p} s={s} />;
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
  const clipF = `cf${id}`, clipH = `ch${id}`, root = `rt${id}`, sheen = `sh${id}`, bodyG = `bg${id}`;
  const showing = idle > 0 && hasShow(s);
  const fold = showing ? (s.fx === 'fire' ? 'luna-show-rise' : 'luna-show-fold') : undefined;
  const wingL = (
    <>
      {/* the hind wing first, so the forewing overlaps it at the root */}
      <path d={HIND} fill={`url(#${hind})`} />
      <g clipPath={`url(#${clipH})`}>
        {/* a darker band along the edge, dotted with light scales, veins fanning from the root and soft fur there */}
        <path d={HIND} fill="none" stroke={s.edge} strokeWidth="7" opacity="0.32" />
        {[[-40, 28], [-34, 37], [-27, 41], [-21.5, 49], [-15, 52], [-42, 20]].map(([x, y]) => <circle key={`hd${x}`} cx={x} cy={y} r="1" fill={s.w1} opacity="0.9" />)}
        <path d="M-3 6 C-16 12 -30 20 -38 30 M-3 8 C-12 18 -20 30 -22 44 M-3 10 C-8 22 -12 34 -14 48 M-3 6 C-20 8 -34 12 -42 18" stroke={s.edge} strokeWidth="0.55" fill="none" opacity="0.4" />
        <circle cx="-4" cy="6" r="14" fill={`url(#${root})`} />
      </g>
      <path d={HIND} fill="none" stroke={s.edge} strokeWidth="1.4" strokeLinejoin="round" />
      {/* the hind eyespot: ringed, with a bright pupil */}
      <circle cx="-24" cy="24" r="5.4" fill={s.edge} opacity="0.7" />
      <circle cx="-24" cy="24" r="4.2" fill={s.spot} />
      <circle cx="-24" cy="24" r="2.5" fill="none" stroke={s.glow} strokeWidth="0.9" opacity="0.9" />
      <circle cx="-24.8" cy="23.2" r="1.1" fill="#fff" opacity="0.9" />
      <path d={FORE} fill={`url(#${wing})`} />
      <g clipPath={`url(#${clipF})`}>
        <path d={FORE} fill="none" stroke={s.edge} strokeWidth="8" opacity="0.32" />
        {[[-52, -31], [-45, -34], [-37, -35.5], [-29, -34], [-21, -29.5], [-56.5, -23], [-56, -15], [-51, -8.5], [-43, -3.5]].map(([x, y]) => <circle key={`fd${x}${y}`} cx={x} cy={y} r="1.15" fill={s.w1} opacity="0.95" />)}
        {/* veins, and the little cell around the eyespot */}
        <path d="M-3 -2 C-18 -14 -36 -28 -54 -30 M-3 -1 C-16 -18 -26 -30 -36 -36 M-3 -1 C-22 -8 -42 -14 -58 -18 M-3 0 C-20 -2 -36 -4 -50 -6 M-3 1 C-14 2 -26 2 -36 1" stroke={s.edge} strokeWidth="0.55" fill="none" opacity="0.42" />
        <path d="M-27 -12 C-29 -24 -42 -27 -45 -18 C-47 -10 -36 -7 -27 -12 Z" fill={s.w1} opacity="0.22" />
        {/* a row of little crescents inside the band, and light catching the leading edge */}
        {[[-48, -27.5], [-40, -30], [-32, -29], [-24.5, -25], [-51.5, -18], [-48, -11], [-40.5, -6.5]].map(([x, y]) => <path key={`cr${x}`} d={`M${x - 2} ${y - 0.6} Q${x} ${y + 1.8} ${x + 2} ${y - 0.6}`} stroke={s.w2} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.85" />)}
        <path d="M-2 -6.5 C-18 -33 -48 -39 -56.5 -26" stroke="#fff" strokeWidth="1.6" fill="none" opacity="0.4" />
        <circle cx="-4" cy="-2" r="16" fill={`url(#${root})`} />
        {/* a sheen of light that sweeps across now and then */}
        <rect x="-10" y="-50" width="12" height="70" fill={`url(#${sheen})`} transform="rotate(24)">
          <animateTransform attributeName="transform" type="translate" values="10 0;-70 0;-70 0" keyTimes="0;0.4;1" dur="4.2s" repeatCount="indefinite" additive="sum" />
        </rect>
      </g>
      <path d={FORE} fill="none" stroke={s.edge} strokeWidth="1.4" strokeLinejoin="round" />
      {/* the forewing eyespot, ringed like a peacock moth's */}
      <circle cx="-36" cy="-18" r="7" fill={s.edge} opacity="0.75" />
      <circle cx="-36" cy="-18" r="5.6" fill={s.spot} />
      <circle cx="-36" cy="-18" r="3.3" fill="none" stroke={s.glow} strokeWidth="1.1" opacity="0.95" />
      <circle cx="-37.3" cy="-19.3" r="1.7" fill="#fff" opacity="0.92" />
      <circle cx="-34.4" cy="-16.5" r="0.7" fill="#fff" opacity="0.7" />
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
        <clipPath id={clipF}><path d={FORE} /></clipPath>
        <clipPath id={clipH}><path d={HIND} /></clipPath>
        <radialGradient id={root}><stop offset="0" stopColor={s.body} stopOpacity="0.95" /><stop offset="0.55" stopColor={s.body} stopOpacity="0.45" /><stop offset="1" stopColor={s.body} stopOpacity="0" /></radialGradient>
        <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.38" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <linearGradient id={bodyG} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying && hasTrail(s) ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <g key={idle} className={showing && s.fx === 'fire' ? 'luna-show-flare' : undefined}>
        <Wings beat={showing ? beat * 2.2 : beat} show={fold}>{wingL}</Wings>
        <ellipse cx="0" cy="16" rx="6" ry="17" fill={`url(#${bodyG})`} stroke={s.edge} strokeWidth="1" />
        {[8, 14, 20, 26].map((y) => <path key={y} d={`M-5.5 ${y} Q0 ${y + 2} 5.5 ${y}`} stroke={s.fx === 'bee' ? '#2a1c08' : s.edge} strokeWidth={s.fx === 'bee' ? 3 : 0.7} fill="none" opacity={s.fx === 'bee' ? 0.85 : 0.5} />)}
        <ellipse cx="0" cy="-4" rx="8" ry="8" fill={s.body} stroke={s.edge} strokeWidth="1" />
        {/* a fluffy ruff of fur between head and body */}
        {[-7, -4.7, -2.3, 0, 2.3, 4.7, 7].map((x, k) => <circle key={`ruff${k}`} cx={x} cy={-7.6 + Math.abs(x) * 0.22} r={2.6 - Math.abs(x) * 0.08} fill={s.w1} stroke={s.edge} strokeWidth="0.35" strokeOpacity="0.6" />)}
        {[-4.7, 0, 4.7].map((x) => <circle key={`ruffhi${x}`} cx={x - 0.6} cy={-8.6 + Math.abs(x) * 0.22} r="0.9" fill="#fff" opacity="0.7" />)}
        {s.fx === 'skull' && <path className={showing ? 'luna-show-skull' : undefined} d={SKULL} transform="translate(0 -3) scale(1.05)" fill="#e8d9a8" fillRule="evenodd" />}
        <circle cx="0" cy="-14" r="7" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <circle cx="-3" cy="-15" r="2.6" fill={s.eye} /><circle cx="3" cy="-15" r="2.6" fill={s.eye} />
        {s.fx !== 'skull' && [-5.4, 5.4].map((x) => <ellipse key={`bl${x}`} cx={x} cy="-11.4" rx="1.7" ry="1" fill={s.glow} opacity="0.45" />)}
        {(s.fx === 'berry' || s.fx === 'candy' || s.fx === 'bee') && [-5.6, 5.6].map((x) => <ellipse key={x} cx={x} cy="-10.6" rx="2" ry="1.2" fill={s.spot} opacity="0.7" />)}
        {s.fx === 'bee' && <path d="M-4.5 -21 L-4.5 -25 L-2.2 -23 L0 -26.5 L2.2 -23 L4.5 -25 L4.5 -21 Z" fill="#ffd24a" stroke="#a87a10" strokeWidth="0.6" strokeLinejoin="round" />}
        <circle cx="-2.2" cy="-16" r="0.95" fill="#fff" /><circle cx="3.8" cy="-16" r="0.95" fill="#fff" />
        <circle cx="-3.8" cy="-14" r="0.45" fill="#fff" opacity="0.8" /><circle cx="2.2" cy="-14" r="0.45" fill="#fff" opacity="0.8" />
        {[-1, 1].map((d) => (
          <g key={d} transform={`scale(${d} 1)`}>
            {/* feathered antennae, swaying a little */}
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-5 2 -20;5 2 -20;-5 2 -20" dur="2.6s" begin={d > 0 ? '-1.3s' : '0s'} repeatCount="indefinite" />
              <path d="M2 -20 C6 -32 12 -38 18 -42" stroke={s.edge} strokeWidth="1.3" fill="none" strokeLinecap="round" />
              {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${4 + k * 3} ${-24 - k * 3.6} l4 -1.5 M${4 + k * 3} ${-24 - k * 3.6} l1.5 3`} stroke={s.edge} strokeWidth="0.8" opacity="0.7" />)}
              <circle cx="18" cy="-42" r="1.3" fill={s.glow} />
            </g>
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
      {/* a few glints twinkling around her */}
      {[[-62, -38, 1.1, 0], [61, -32, 0.9, 0.9], [-52, 42, 0.8, 1.7], [56, 40, 1, 2.4]].map(([x, y, k, d]) => (
        <path key={`gl${x}`} d={R4} transform={`translate(${x} ${y}) scale(${k})`} fill={s.glow} opacity="0">
          <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.15;0.35;1" dur="3.2s" begin={`${d}s`} repeatCount="indefinite" />
        </path>
      ))}
      {s.fx === 'bubble' && <Bubbles n={5} spread={34} y={30} color="#ffffff" />}
    </svg>
  );
}

export const R4 = 'M0 -3 L0.7 -0.7 L3 0 L0.7 0.7 L0 3 L-0.7 0.7 L-3 0 L-0.7 -0.7 Z';
/** the classic Luna's left wings (the right ones are these mirrored) */
const FORE = 'M0 -6 C-18 -34 -52 -40 -58 -24 C-62 -12 -44 2 -6 4 Z';
const HIND = 'M-2 4 C-30 6 -46 22 -38 34 C-34 40 -26 38 -22 46 C-20 52 -22 58 -27 64 C-19 62 -13 55 -12 44 C-10 30 -4 18 -2 8 Z';
/* The Moon Heist Lunas (the paid battle-pass track): not moths but members of the crew. */

/** Moon Thief Luna: a white rabbit in a black domino mask and a striped shirt, a loot sack with the moon on it slung
 *  over one shoulder, flying on a thief's cape that flaps like wings. Her show: her eyes dart left and right,
 *  she slips a moon gem out of the sack, it flashes, she tucks it back and winks. */
function Thief({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying, mood, rising }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  if (rising) return <ThiefRise s={s} size={size} style={style} className={className} />;
  const face = mood && mood !== 'hurry' ? mood : undefined;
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
    <svg key={`${idle}${mood ?? ''}`} viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={cape} x1="0" y1="0" x2="-1" y2="0.4"><stop offset="0" stopColor="#2a2f48" /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={lining} x1="0" y1="0" x2="-1" y2="0.2"><stop offset="0" stopColor="#5a2a8a" /><stop offset="1" stopColor="#9a4ac8" stopOpacity="0.4" /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.45" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={sack} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c9a26a" /><stop offset="1" stopColor="#7a5a2a" /></linearGradient>
        <clipPath id={shirt}><ellipse cx="0" cy="17" rx="15" ry="16" /></clipPath>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {flying && <PassAscent fx="thief" s={s} />}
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
      {face && [-7, 7].map((x, k) => <MoodEye key={x} x={x} y={-13.6} r={2.8} side={k ? 1 : -1} mood={face} ink="#ffffff" />)}
      {!face && [-7, 7].map((x, k) => (
        <g key={x}>
          <ellipse cx={x} cy="-13.6" rx="3" ry="2.6" fill="#ffffff" />
          <g>
            {mood === 'hurry' && <animateTransform attributeName="transform" type="translate" values="-1.4 0;1.4 0;-1.4 0" dur="0.5s" repeatCount="indefinite" />}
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
      {face ? <MoodMouth y={-3} mood={face} ink={s.edge} /> : <path d="M-3 -3.4 Q0 -1.4 3.4 -4" stroke={s.edge} strokeWidth="0.9" fill="none" strokeLinecap="round" />}
      {/* a paw on the sack's neck */}
      <ellipse cx="12" cy="4" rx="3.6" ry="3" fill={s.body} stroke={s.edge} strokeWidth="0.8" />
      <MoodEmote fx="thief" mood={mood} y={-44} />
    </svg>
  );
}

/** Moon Thief Luna climbing to the moon, her two long ears blown back and hanging down her sides, her masked face looking up,
 *  her cape swept straight down into two long wings by the
 *  speed of the climb, little feet kicking, and the
 *  loot sack at her side with a hole in it, gems, coins and sparkles spilling out and scattering below her. */
function ThiefRise({ s, size = 120, style, className = '' }: { s: MothSkin; size?: number; style?: CSSProperties; className?: string }) {
  const id = useId().replace(/:/g, '');
  const cape = `c${id}`, lining = `l${id}`, aura = `a${id}`, sack = `s${id}`, shirt = `t${id}`;
  const wing = (d: -1 | 1) => (
    <g key={d} transform={`translate(${d * 10} 0) scale(${d} 1)`}>
      <g>
        {/* swept straight down by the speed of the climb, only trembling */}
        <animateTransform attributeName="transform" type="rotate" values="-2;2.5;-2" dur="0.16s" begin={d < 0 ? '0s' : '-0.08s'} repeatCount="indefinite" />
        <path d="M0 0 C7 4 13 20 17 52 C13 48 10 47 8 41 C4 28 1 13 0 0 Z" fill={`url(#${cape})`} stroke={s.edge} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M1.4 4 C6 9 10 22 13 42 C10 38 8 32 6 26 C4 18 2.4 10 1.4 4 Z" fill={`url(#${lining})`} opacity="0.85" />
      </g>
    </g>
  );
  const loot = [
    { x: -14, c: '#ff8ab4', k: 'gem', d: 0 }, { x: 6, c: '#ffd24a', k: 'coin', d: 0.18 }, { x: -4, c: '#ff8ab4', k: 'bar', d: 0.36 },
    { x: 18, c: '#ffb3d0', k: 'dot', d: 0.5 }, { x: -22, c: '#ffb3d0', k: 'dot', d: 0.64 }, { x: 14, c: '#ff8ab4', k: 'bar', d: 0.78 },
    { x: -10, c: s.spot, k: 'gem', d: 0.9 }, { x: 24, c: '#ffd24a', k: 'coin', d: 1.02 }
  ];
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={cape} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a2f48" /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={lining} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5a2a8a" /><stop offset="1" stopColor="#9a4ac8" stopOpacity="0.4" /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.45" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={sack} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c9a26a" /><stop offset="1" stopColor="#7a5a2a" /></linearGradient>
        <clipPath id={shirt}><ellipse cx="0" cy="14" rx="14" ry="15" /></clipPath>
      </defs>
      <circle r="74" fill={`url(#${aura})`} />
      <PassAscent fx="thief" s={s} />
      {/* the loot spilling out of the sack and scattering below her */}
      {loot.map((l, k) => (
        <g key={k} opacity="0">
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.7;1" dur="1.2s" begin={`${-l.d}s`} repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values={`18 30;${18 + l.x} 84`} dur="1.2s" begin={`${-l.d}s`} repeatCount="indefinite" />
          <g>
            <animateTransform attributeName="transform" type="rotate" values={`0;${k % 2 ? 240 : -240}`} dur="1.2s" begin={`${-l.d}s`} repeatCount="indefinite" />
            {l.k === 'gem' && <path d="M0 -4 L3 -0.6 L0 4 L-3 -0.6 Z" fill={l.c} stroke="#ffffff" strokeWidth="0.5" />}
            {l.k === 'coin' && <><circle r="3" fill={l.c} stroke="#a8781a" strokeWidth="0.6" /><circle r="1.4" fill="none" stroke="#a8781a" strokeWidth="0.4" /></>}
            {l.k === 'bar' && <path d="M-3 -2 L3 -3 L3.6 2 L-2.4 3 Z" fill="none" stroke={l.c} strokeWidth="1.1" strokeLinejoin="round" />}
            {l.k === 'dot' && <circle r="1.3" fill={l.c} />}
          </g>
        </g>
      ))}
      <g>
        {/* a little bob as she beats upward */}
        <animateTransform attributeName="transform" type="translate" values="0 2;0 -2;0 2" dur="0.68s" repeatCount="indefinite" />
        {wing(-1)}{wing(1)}
        {/* her long ears, blown back by the climb and hanging down along both sides */}
        {[-1, 1].map((d) => (
          <g key={`ear${d}`} transform={`scale(${d} 1)`}>
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-3 5 -22;4 5 -22;-3 5 -22" dur="0.3s" begin={d < 0 ? '0s' : '-0.12s'} repeatCount="indefinite" />
              <path d="M3 -23 C9 -32 18 -27 19 -14 C20 -3 19 6 16 14 C13 7 11 -4 9 -12 C8 -17 6 -20 3 -23 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
              <path d="M8 -22 C13 -22 16 -14 16 -6 C16 0 15.4 5 15 8" stroke={s.edge} strokeWidth="0.5" opacity="0.4" fill="none" />
            </g>
          </g>
        ))}
        {/* feet, kicking */}
        {[-1, 1].map((d) => (
          <ellipse key={d} cx={d * 6} cy="30" rx="4.4" ry="2.8" fill={s.body} stroke={s.edge} strokeWidth="0.8">
            <animate attributeName="cy" values={d < 0 ? '30;32.4;30' : '32.4;30;32.4'} dur="0.5s" repeatCount="indefinite" />
          </ellipse>
        ))}
        {/* her back, in the striped shirt */}
        <ellipse cx="0" cy="14" rx="14" ry="15" fill="#ffffff" stroke={s.edge} strokeWidth="1" />
        <g clipPath={`url(#${shirt})`}>{[2, 8, 14, 20, 26].map((y) => <rect key={y} x="-15" y={y} width="30" height="3" fill="#1a1d2e" />)}</g>
        <ellipse cx="0" cy="14" rx="14" ry="15" fill="none" stroke={s.edge} strokeWidth="1" />
        {/* the sack at her side, with a hole the loot falls out of */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-5 12 8;5 12 8;-5 12 8" dur="0.68s" repeatCount="indefinite" />
          <path d="M12 8 C24 6 30 14 29 24 C28 32 18 34 13 28 C9 22 8 14 12 8 Z" fill={`url(#${sack})`} stroke="#4a3414" strokeWidth="1" />
          <path d="M17 29 l2 1.4 l2 -1 l-1 1.8 Z" fill="#2a1a08" />
          <ellipse cx="11" cy="10" rx="3.4" ry="2.8" fill={s.body} stroke={s.edge} strokeWidth="0.8" />
        </g>
        {/* her head, facing us as she climbs: the mask, her eyes looking up, the little nose and a grin */}
        <circle cx="0" cy="-12" r="14" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <path d="M-14 -15 C-9 -20 -4 -18 0 -16 C4 -18 9 -20 14 -15 C13 -9 8 -7 4.6 -9 C2.8 -10 1 -11 0 -11 C-1 -11 -2.8 -10 -4.6 -9 C-8 -7 -13 -9 -14 -15 Z" fill="#14161f" />
        {[-6.6, 6.6].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="-13.6" rx="2.8" ry="2.5" fill="#ffffff" />
            <circle cx={x + 0.4} cy="-14.6" r="1.5" fill={s.eye} />
            <circle cx={x + 1} cy="-15.3" r="0.5" fill="#ffffff" />
          </g>
        ))}
        <path d="M-1.3 -6.6 L1.3 -6.6 L0 -5.3 Z" fill="#ff8aa8" />
        <path d="M-3 -3.6 Q0 -1.2 3.2 -4" stroke={s.edge} strokeWidth="0.9" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Nine-Tail Luna: a white moon fox floating in front of a turning moon halo, on nine fluffy tails that curl and
 *  uncurl, a foxfire burning at the tip of each, and four foxfire wisps circling her. She wears a shimenawa rope with
 *  a little gold bell and the stolen Moon's Crown tilted on one ear; her ears twitch and she blinks.
 *  Her show: the tails fan out wide, the foxfires flare one by one, the halo flashes and grows, her eyes open and
 *  glow, a burst of moon sparks flies off, then everything settles. */
function Kitsune({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying, mood, rising }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const face = mood && mood !== 'hurry' ? mood : undefined;
  const tail = `t${id}`, tailB = `u${id}`, aura = `a${id}`, fire = `f${id}`, gold = `g${id}`, moon = `m${id}`, fur = `r${id}`;
  const showing = idle > 0;
  const D = '4.6s';
  const angles = Array.from({ length: 9 }, (_, k) => -172 + k * 20.5);
  const sway = Math.max(1.8, beat * 4.4);
  const tailA = 'M0 -5 C12 -14 30 -18 46 -12 C55 -9 61 -4 63 0 C61 4 55 8 46 9 C32 12 14 10 0 5 Z';
  const tailC = 'M0 -5 C12 -17 28 -25 44 -23 C55 -21 61 -13 61 -6 C59 0 53 4 46 4 C32 8 14 10 0 5 Z';
  const tipA = 'M44 -11 C54 -9 61 -4 63 0 C61 4 54 8 46 9 C49 4 49 -6 44 -11 Z';
  const tipC = 'M43 -22 C54 -21 61 -13 61 -6 C59 0 53 4 46 4 C49 -2 49 -14 43 -22 Z';
  const orbit = 'M-56 12 A56 16 0 1 0 56 12 A56 16 0 1 0 -56 12';
  return (
    <svg key={`${idle}${mood ?? ''}`} viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={tail} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={s.body} /><stop offset="0.4" stopColor={s.w1} /><stop offset="0.75" stopColor={s.w2} /><stop offset="1" stopColor={s.w2} stopOpacity="0.6" /></linearGradient>
        {rising && <linearGradient id={`${tail}v`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.body} /><stop offset="0.4" stopColor={s.w1} /><stop offset="0.75" stopColor={s.w2} /><stop offset="1" stopColor={s.w2} stopOpacity="0.6" /></linearGradient>}
        {rising && <linearGradient id={`${tailB}v`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="0.5" stopColor={s.w2} /><stop offset="1" stopColor="#3a4ab0" stopOpacity="0.7" /></linearGradient>}
        <linearGradient id={tailB} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={s.w1} /><stop offset="0.5" stopColor={s.w2} /><stop offset="1" stopColor="#3a4ab0" stopOpacity="0.7" /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.6" /><stop offset="0.6" stopColor="#7aa2ff" stopOpacity="0.16" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id={fire} cx="50%" cy="70%" r="60%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor="#bfe6ff" /><stop offset="1" stopColor="#5a7aff" stopOpacity="0" /></radialGradient>
        <radialGradient id={moon} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fffdf2" stopOpacity="0.9" /><stop offset="0.7" stopColor={s.glow} stopOpacity="0.35" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id={fur} cx="50%" cy="30%" r="80%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor={s.body} /></radialGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbea" /><stop offset="0.5" stopColor="#e8c27a" /><stop offset="1" stopColor="#7a4a10" /></linearGradient>
      </defs>
      <circle r={flying ? 78 : 66} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {flying && <PassAscent fx="kitsune" s={s} />}
      {/* the moon behind her, and its halo of runes turning slowly */}
      <circle cx="0" cy="-8" r="34" fill={`url(#${moon})`}>
        {showing && <animate attributeName="r" values="34;34;46;40;34" keyTimes="0;0.45;0.55;0.8;1" dur={D} fill="freeze" />}
      </circle>
      <g transform="translate(0 -8)">
        <g>
          <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="40s" repeatCount="indefinite" />
          {showing && <animateTransform attributeName="transform" type="scale" values="1;1;1.35;1.2;1" keyTimes="0;0.45;0.55;0.8;1" dur={D} fill="freeze" />}
          <circle r="47" fill="none" stroke={s.edge} strokeWidth="0.7" strokeOpacity="0.7" strokeDasharray="1 3.2" />
          <circle r="43" fill="none" stroke={s.glow} strokeWidth="0.5" strokeOpacity="0.55" />
          {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return k % 2
            ? <path key={k} d="M0 -2.6 A2.6 2.6 0 1 0 0 2.6 A2 2 0 1 1 0 -2.6 Z" transform={`translate(${Math.cos(a) * 45} ${Math.sin(a) * 45}) rotate(${(k / 8) * 360})`} fill={s.edge} opacity="0.85" />
            : <path key={k} d={R4} transform={`translate(${Math.cos(a) * 45} ${Math.sin(a) * 45})`} fill="#ffffff" opacity="0.9" />; })}
        </g>
        {showing && <circle r="47" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0"><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.47;0.5;0.7" dur={D} fill="freeze" /><animate attributeName="r" values="47;47;70" keyTimes="0;0.47;0.75" dur={D} fill="freeze" /></circle>}
      </g>
      {rising ? <KitsuneRise s={s} ids={{ tail: `${tail}v`, tailB: `${tailB}v`, fur, fire, gold }} /> : (
      <g>
        {/* she floats: a slow rise and fall, a touch higher in her show */}
        <animateTransform attributeName="transform" type="translate" values="0 -2;0 3;0 -2" dur="3.6s" repeatCount="indefinite" />
        {/* the nine tails, fanning up behind her, each curling on its own */}
        <g transform="translate(0 20)">
          <g>
            {showing && <animateTransform attributeName="transform" type="scale" values="1;1;1.22;1.22;1" keyTimes="0;0.08;0.24;0.78;1" dur={D} fill="freeze" />}
            {angles.map((a, k) => {
              const back = k % 2 === 0;
              const spread = (k - 4) * 9;
              return (
                <g key={k}>
                  {showing && <animateTransform attributeName="transform" type="rotate" values={`0;0;${spread};${spread};0`} keyTimes="0;0.08;0.24;0.78;1" dur={D} fill="freeze" />}
                  <g>
                    <animateTransform attributeName="transform" type="rotate" values={`${a - 5};${a + 5};${a - 5}`} dur={`${sway + (k % 3) * 0.35}s`} begin={`${-k * 0.27}s`} repeatCount="indefinite" />
                    <path d={tailA} fill={`url(#${back ? tailB : tail})`} stroke={s.edge} strokeWidth="0.6" strokeOpacity="0.6">
                      <animate attributeName="d" values={`${tailA};${tailC};${tailA}`} dur={`${2.6 + (k % 4) * 0.4}s`} begin={`${-k * 0.4}s`} repeatCount="indefinite" />
                    </path>
                    <path d={tipA} fill="#ffffff" opacity={back ? 0.55 : 0.85}>
                      <animate attributeName="d" values={`${tipA};${tipC};${tipA}`} dur={`${2.6 + (k % 4) * 0.4}s`} begin={`${-k * 0.4}s`} repeatCount="indefinite" />
                    </path>
                    <path d="M8 -1 C20 -6 32 -8 42 -5 M10 3 C20 4 30 4 38 2" fill="none" stroke="#ffffff" strokeWidth="0.7" opacity="0.55" />
                    {/* foxfire at the tip */}
                    <g transform="translate(62 -3) rotate(90)">
                      <circle r="6" fill="#9fc8ff" opacity="0.25" />
                      <path d="M0 -8 C3.4 -3.4 4.4 1 0 4.4 C-4.4 1 -3.4 -3.4 0 -8 Z" fill={`url(#${fire})`}>
                        <animateTransform attributeName="transform" type="scale" values={showing ? '0.6;0.6;1.8;1.2' : '0.8;1.2;0.8'} keyTimes={showing ? `0;${(0.2 + k * 0.035).toFixed(3)};${(0.26 + k * 0.035).toFixed(3)};1` : undefined} dur={showing ? D : `${0.9 + (k % 4) * 0.2}s`} fill={showing ? 'freeze' : undefined} repeatCount={showing ? undefined : 'indefinite'} />
                      </path>
                    </g>
                  </g>
                </g>
              );
            })}
          </g>
        </g>
        {/* the body, sitting, with a fluffy chest ruff */}
        <path d="M-14 34 C-19 18 -15 4 0 2 C15 4 19 18 14 34 Z" fill={`url(#${fur})`} stroke={s.edge} strokeWidth="1" />
        <path d="M-11 4 C-14 10 -10 12 -8 16 C-6 12 -4 18 0 22 C4 18 6 12 8 16 C10 12 14 10 11 4 C6 9 -6 9 -11 4 Z" fill="#ffffff" />
        {[-6, 6].map((x) => <path key={x} d={`M${x - 3} 34 L${x - 2.4} 22 M${x + 3} 34 L${x + 2.4} 22`} stroke={s.edge} strokeWidth="0.7" opacity="0.6" />)}
        {[-6, 6].map((x) => <ellipse key={`p${x}`} cx={x} cy="34" rx="4" ry="2.4" fill={s.body} stroke={s.edge} strokeWidth="0.8" />)}
        {/* the shimenawa: a twisted rope with paper zigzags and a gold bell that swings */}
        <path d="M-12 3 Q0 9 12 3" fill="none" stroke="#c9302c" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-12 3 Q0 9 12 3" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeDasharray="1.6 1.6" strokeLinecap="round" opacity="0.9" />
        {[-8, 8].map((x) => <path key={`sd${x}`} d={`M${x} 6 l2 2 l-2 2 l2 2 l-2 2`} fill="none" stroke="#ffffff" strokeWidth="1.3" strokeLinejoin="round" />)}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-14 0 7;14 0 7;-14 0 7" dur="1.6s" repeatCount="indefinite" />
          <line x1="0" y1="7" x2="0" y2="9" stroke="#c9302c" strokeWidth="0.8" />
          <circle cx="0" cy="11.6" r="3" fill={`url(#${gold})`} stroke="#7a4a10" strokeWidth="0.4" />
          <path d="M-2.4 12 L2.4 12" stroke="#7a4a10" strokeWidth="0.5" /><circle cx="0" cy="13.4" r="0.7" fill="#7a4a10" />
          <circle cx="-1" cy="10.6" r="0.7" fill="#fff" opacity="0.9" />
        </g>
        {/* the head: long ears that twitch, a narrow muzzle, red marks and a crescent on the brow */}
        <g transform="translate(0 -14)">
          {[-1, 1].map((d) => (
            <g key={`ear${d}`} transform={`scale(${d} 1)`}>
              <g>
                <animateTransform attributeName="transform" type="rotate" values="0 -9 -9;0 -9 -9;-12 -9 -9;0 -9 -9;0 -9 -9" keyTimes="0;0.8;0.84;0.9;1" dur={`${d > 0 ? 4.2 : 5.6}s`} repeatCount="indefinite" />
                <path d="M-12 -6 L-16 -31 L-3 -13 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
                <path d="M-12 -9 L-14.4 -26 L-6 -13 Z" fill="#ffc69a" opacity="0.9" />
                <path d="M-15.4 -29 L-16 -31 L-13.6 -28" fill="none" stroke={s.w2} strokeWidth="1.4" strokeLinecap="round" />
              </g>
            </g>
          ))}
          <path d="M-15 -2 C-15 -12 -8 -16 0 -16 C8 -16 15 -12 15 -2 C15 4 8 10 0 16 C-8 10 -15 4 -15 -2 Z" fill={`url(#${fur})`} stroke={s.edge} strokeWidth="1" />
          <path d="M-15 0 C-11 2 -6 6 -3 10 L-6 4 Z M15 0 C11 2 6 6 3 10 L6 4 Z" fill="#ffffff" />
          <path d="M-11.4 -1 L-6 2 M11.4 -1 L6 2" stroke="#e0457a" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M-1.6 -12 A2.6 2.6 0 1 0 1.6 -8.6 A2 2 0 1 1 -1.6 -12 Z" fill="#3a5aa8">
            <animate attributeName="fill" values={showing ? '#3a5aa8;#3a5aa8;#bfe6ff;#3a5aa8' : '#3a5aa8;#6a8aff;#3a5aa8'} keyTimes={showing ? '0;0.45;0.55;1' : undefined} dur={showing ? D : '3s'} fill={showing ? 'freeze' : undefined} repeatCount={showing ? undefined : 'indefinite'} />
          </path>
          {/* eyes: gold, with a slit pupil and a glint; she blinks, and opens them wide in her show */}
          {face && [-6, 6].map((x, k) => <MoodEye key={x} x={x} y={-4} r={2.8} side={k ? 1 : -1} mood={face} ink={s.eye} />)}
          {!face && [-6, 6].map((x) => (
            <g key={x}>
              <g transform="translate(0 -4)"><g>
                {!showing && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.1;1 1;1 1" keyTimes="0;0.92;0.95;0.98;1" dur="5s" repeatCount="indefinite" />}
                <g transform="translate(0 4)">
                  <ellipse cx={x} cy="-4" rx="3" ry="2.5" fill="#ffd27a">
                    {showing && <animate attributeName="fill" values="#ffd27a;#ffd27a;#9ff0ff;#9ff0ff;#ffd27a" keyTimes="0;0.46;0.5;0.84;0.92" dur={D} fill="freeze" />}
                  </ellipse>
                  <ellipse cx={x} cy="-4" rx="1" ry="2.2" fill={s.eye} />
                  <circle cx={x + 1} cy="-5" r="0.7" fill="#fff" />
                </g>
              </g></g>
              <path d={`M${x - 3.4} -4.6 Q${x} -6.2 ${x + 3.4} -4.6 L${x + 3.4} -7 L${x - 3.4} -7 Z`} fill={s.body}>
                {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -2.6;0 -2.6;0 0" keyTimes="0;0.45;0.5;0.86;0.92" dur={D} fill="freeze" />}
              </path>
              <path d={`M${x - 3.4} -4.8 Q${x} -6.4 ${x + 3.4} -4.8`} stroke={s.eye} strokeWidth="0.9" fill="none">
                {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -2.6;0 -2.6;0 0" keyTimes="0;0.45;0.5;0.86;0.92" dur={D} fill="freeze" />}
              </path>
            </g>
          ))}
          <ellipse cx="0" cy="13.4" rx="2" ry="1.4" fill={s.eye} />
          {face ? <MoodMouth y={15.8} w={2.4} mood={face} ink={s.eye} /> : <path d="M-2 15.2 Q0 16.6 2 15.2" stroke={s.eye} strokeWidth="0.7" fill="none" strokeLinecap="round" />}
          {/* the stolen crown, tilted on her right ear */}
          <g transform="translate(9 -16) rotate(20)">
            <path d="M-6 2 L-6.6 -5 L-3 -2 L0 -7 L3 -2 L6.6 -5 L6 2 Z" fill={`url(#${gold})`} stroke="#6a4410" strokeWidth="0.4" />
            <rect x="-6.2" y="0.6" width="12.4" height="2" rx="0.6" fill={`url(#${gold})`} />
            <circle cy="-3.4" r="1.2" fill="#1c2a55" /><circle cx="0.4" cy="-3.6" r="0.7" fill="#eaf4ff" />
            <path d={R4} transform="translate(5 -6) scale(0.8)" fill="#ffffff">
              <animate attributeName="opacity" values={showing ? '0;0;1;0;1;0' : '0;1;0'} keyTimes={showing ? '0;0.55;0.6;0.66;0.72;0.8' : undefined} dur={showing ? D : '2.4s'} fill={showing ? 'freeze' : undefined} repeatCount={showing ? undefined : 'indefinite'} />
            </path>
          </g>
        </g>
        <MoodEmote fx="kitsune" mood={mood} y={-46} />
      </g>
      )}
      {/* four foxfire wisps circling her: bright as they pass in front, faint behind */}
      {[0, 1, 2, 3].map((k) => (
        <g key={`orb${k}`}>
          <animateMotion path={orbit} dur={flying ? '3.4s' : '6s'} begin={`${-k * (flying ? 0.85 : 1.5)}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;1;0.22;0.22;1" keyTimes="0;0.44;0.56;0.94;1" dur={flying ? '3.4s' : '6s'} begin={`${-k * (flying ? 0.85 : 1.5)}s`} repeatCount="indefinite" />
          <circle r="5" fill="#9fc8ff" opacity="0.22"><animate attributeName="opacity" values="0.1;0.35;0.1" dur="1.4s" begin={`${k * 0.3}s`} repeatCount="indefinite" /></circle>
          <path d="M0 -6 C2.6 -2.6 3.4 1 0 3.4 C-3.4 1 -2.6 -2.6 0 -6 Z" fill={`url(#${fire})`}>
            <animateTransform attributeName="transform" type="scale" values="0.8;1.2;0.8" dur={`${0.8 + k * 0.15}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
      {/* motes of moonlight drifting up off her tails */}
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle key={`mo${k}`} cx={(k - 2.5) * 16} cy="10" r={k % 2 ? 1 : 1.5} fill={k % 3 ? '#ffffff' : '#bfe6ff'} opacity="0">
          <animate attributeName="cy" values="14;-40" dur={`${3 + (k % 3) * 0.6}s`} begin={`${k * 0.55}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0" dur={`${3 + (k % 3) * 0.6}s`} begin={`${k * 0.55}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {/* the show: a burst of moon sparks */}
      {showing && Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; return (
        <path key={`b${k}`} d={R4} fill={k % 2 ? '#ffffff' : '#bfe6ff'} opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`0 -4;0 -4;${Math.cos(a) * 66} ${Math.sin(a) * 56 - 4}`} keyTimes="0;0.5;0.8" dur={D} fill="freeze" />
          <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.5;0.62;0.9" dur={D} fill="freeze" />
        </path>
      ); })}
    </svg>
  );
}

/** Nine-Tail Luna climbing to the moon, seen from below as she goes up: her head turned up to the moon, the back of
 *  her ears and the crown, an upright body with her two front paws reaching up at the shoulders, and the nine tails
 *  fanned out beneath her like a skirt, rippling in the rush of air, a foxfire flickering at every tip. */
function KitsuneRise({ s, ids }: { s: MothSkin; ids: { tail: string; tailB: string; fur: string; fire: string; gold: string } }) {
  // a tail hangs straight down from the hips; the nine fan from left to right
  const tailD = 'M0 0 C-8 9 -11 24 -6 38 C-3 46 3 46 6 38 C11 24 8 9 0 0 Z';
  const tipD = 'M-6 34 C-4 41 -1 45 0 46 C1 45 4 41 6 34 C3 38 -3 38 -6 34 Z';
  const fan = Array.from({ length: 9 }, (_, k) => (k - 4) * 15.5);
  return (
    <g>
      {/* a steady surge upward, a small bob as each tail stroke pushes her */}
      <animateTransform attributeName="transform" type="translate" values="0 2;0 -3;0 2" dur="0.9s" repeatCount="indefinite" />
      {/* rushing air: thin streaks falling past */}
      {[-30, -18, 18, 30].map((x, k) => (
        <line key={`air${x}`} x1={x} y1="-30" x2={x} y2="-14" stroke="#ffffff" strokeWidth="0.8" strokeLinecap="round" opacity="0">
          <animateTransform attributeName="transform" type="translate" values="0 -10;0 60" dur="0.7s" begin={`${-k * 0.17}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.7;0" dur="0.7s" begin={`${-k * 0.17}s`} repeatCount="indefinite" />
        </line>
      ))}
      {/* the nine tails, fanned down beneath her, back ones first */}
      <g transform="translate(0 12)">
        {[...fan.keys()].sort((a, b) => Math.abs(b - 4) - Math.abs(a - 4)).map((k) => {
          const back = Math.abs(k - 4) % 2 === 1;
          return (
            <g key={k} transform={`rotate(${fan[k]}) scale(1.14)`}>
              {/* each tail ripples on its own beat, a wave running out from the middle */}
              <g>
                <animateTransform attributeName="transform" type="rotate" values="-7;7;-7" dur={`${1.1 + (k % 3) * 0.18}s`} begin={`${-Math.abs(k - 4) * 0.14}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
                <g>
                  <animateTransform attributeName="transform" type="scale" values="1 0.94;1 1.08;1 0.94" dur={`${0.8 + (k % 4) * 0.12}s`} begin={`${-k * 0.1}s`} repeatCount="indefinite" />
                  <path d={tailD} fill={`url(#${back ? ids.tailB : ids.tail})`} stroke={s.edge} strokeWidth="0.6" strokeOpacity="0.6" />
                  <path d={tipD} fill="#ffffff" opacity={back ? 0.6 : 0.9} />
                  <path d="M0 4 C-3 14 -3 26 -1 34" fill="none" stroke="#ffffff" strokeWidth="0.7" opacity="0.5" />
                  {/* foxfire at the tip */}
                  <g transform="translate(0 48)">
                    <circle r="6" fill="#9fc8ff" opacity="0.28" />
                    <path d="M0 -8 C3.4 -3.4 4.4 1 0 4.4 C-4.4 1 -3.4 -3.4 0 -8 Z" transform="rotate(180)" fill={`url(#${ids.fire})`}>
                      <animateTransform attributeName="transform" type="scale" values="0.8;1.3;0.8" dur={`${0.5 + (k % 4) * 0.12}s`} begin={`${-k * 0.09}s`} repeatCount="indefinite" additive="sum" />
                    </path>
                  </g>
                </g>
              </g>
            </g>
          );
        })}
      </g>
      {/* the body, upright, seen from behind and below */}
      <ellipse cx="0" cy="-2" rx="11.5" ry="18" fill={`url(#${ids.fur})`} stroke={s.edge} strokeWidth="1" />
      <path d="M-5 -16 C-3 -8 -3 4 0 12 C3 4 3 -8 5 -16" fill="none" stroke={s.w2} strokeWidth="0.8" opacity="0.45" />
      {/* the shimenawa round her neck, from the back: the rope and its paper zigzags */}
      <path d="M-10 -15 Q0 -11 10 -15" fill="none" stroke="#c9302c" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-10 -15 Q0 -11 10 -15" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeDasharray="1.6 1.6" strokeLinecap="round" opacity="0.9" />
      <path d="M0 -12 l1.6 1.6 l-1.6 1.6 l1.6 1.6" fill="none" stroke="#ffffff" strokeWidth="1.1" strokeLinejoin="round" />
      {/* the two front paws, reaching up at the shoulders */}
      {[-1, 1].map((d) => (
        <g key={`paw${d}`} transform={`translate(${d * 10.5} -14) rotate(${d * 18})`}>
          <animateTransform attributeName="transform" type="translate" values={`${d * 10.5} -14;${d * 10.5} -16.5;${d * 10.5} -14`} dur="0.9s" repeatCount="indefinite" />
          <ellipse rx="3.6" ry="4.6" fill={s.body} stroke={s.edge} strokeWidth="0.8" />
          {[-1.4, 0, 1.4].map((x) => <circle key={x} cx={x} cy="-3.2" r="0.8" fill="#ffc69a" opacity="0.8" />)}
        </g>
      ))}
      {/* the head, turned up to the moon: the back of it, both ears up, the crown tilted on her right ear */}
      <g transform="translate(0 -29)">
        {[-1, 1].map((d) => (
          <g key={`ear${d}`} transform={`scale(${d} 1)`}>
            <path d="M-10 -3 L-12 -22 L-2 -9 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
            <path d="M-11.6 -19.6 L-12 -22 L-9.8 -19" fill="none" stroke={s.w2} strokeWidth="1.4" strokeLinecap="round" />
          </g>
        ))}
        <circle r="11.5" fill={`url(#${ids.fur})`} stroke={s.edge} strokeWidth="1" />
        {/* the back of her head: a tuft of fur and the crescent mark between the ears */}
        <path d="M-6 6 C-3 2 3 2 6 6 C3 4 -3 4 -6 6 Z" fill={s.w1} opacity="0.8" />
        <path d="M-1.6 -6 A2.6 2.6 0 1 0 1.6 -2.6 A2 2 0 1 1 -1.6 -6 Z" fill="#3a5aa8" />
        <g transform="translate(8 -12) rotate(20)">
          <path d="M-6 2 L-6.6 -5 L-3 -2 L0 -7 L3 -2 L6.6 -5 L6 2 Z" fill={`url(#${ids.gold})`} stroke="#6a4410" strokeWidth="0.4" />
          <rect x="-6.2" y="0.6" width="12.4" height="2" rx="0.6" fill={`url(#${ids.gold})`} />
          <circle cy="-3.4" r="1.2" fill="#1c2a55" />
        </g>
      </g>
    </g>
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
            <path d={`M${x + r * 0.7} ${y - (k % 2) * 8 - r * 0.6} A${r} ${r} 0 0 1 ${x + r * 0.5} ${y - (k % 2) * 8 + r * 0.85}`} stroke={k % 2 ? '#ffb8e8' : '#8af0ff'} strokeWidth="0.6" fill="none" opacity="0.9" />
          </g>
        );
      })}
    </>
  );
}

/** a soft cloud for the Werewolf to land on */
export function Puff({ x, y, s = 1, fill = '#e8e4f0' }: { x: number; y: number; s?: number; fill?: string }) {
  return <path d={`M${x - 16 * s} ${y + 4 * s} a6 6 0 0 1 3 -10 a8 8 0 0 1 13 -4 a7 7 0 0 1 12 4 a6 6 0 0 1 4 10 z`} transform={s !== 1 ? `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})` : undefined} fill={fill} />;
}

/** a Mythical's crown: a ring of little stars turning round */
export function StarRing({ c, dur = 14 }: { c: string; dur?: number }) {
  return (
    <g>
      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={`${dur}s`} repeatCount="indefinite" />
      {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; const x = Math.cos(a) * 54, y = Math.sin(a) * 46; const r = k % 2 ? 2 : 3.2; return <path key={k} d={`M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`} fill={k % 2 ? '#fff' : c}><animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" begin={`${k * 0.22}s`} repeatCount="indefinite" /></path>; })}
    </g>
  );
}

/* ---------------------------------------------------------------- the festival Lunas: lanterns with a soul */

/** a Luna face: two big shiny eyes that blink now and then, blush and a small smile */
export function LunaFace({ y = 0, eye, blush, w = 7, blink = 5.2, mouth = true }: { y?: number; eye: string; blush: string; w?: number; blink?: number; mouth?: boolean }) {
  return (
    <g>
      {[-w, w].map((x) => (
        <g key={x}>
          <g transform={`translate(0 ${y})`}><g>
            <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.1;1 1;1 1" keyTimes="0;0.9;0.94;0.98;1" dur={`${blink}s`} repeatCount="indefinite" />
            <g transform={`translate(0 ${-y})`}>
              <ellipse cx={x} cy={y} rx="3.3" ry="3.8" fill={eye} />
              <circle cx={x + 1.1} cy={y - 1.4} r="1.3" fill="#fff" />
              <circle cx={x - 1.1} cy={y + 1.3} r="0.6" fill="#fff" opacity="0.8" />
            </g>
          </g></g>
          <ellipse cx={x * 1.45} cy={y + 5} rx="3.2" ry="1.8" fill={blush} opacity="0.75" />
        </g>
      ))}
      {mouth && <path d={`M-2.6 ${y + 5} q1.3 1.6 2.6 0 q1.3 1.6 2.6 0`} stroke={eye} strokeWidth="1" fill="none" strokeLinecap="round" />}
    </g>
  );
}

/** a silk ribbon streaming out to one side and rippling (it takes the place of wings) */
function Ribbon({ c1, c2, d = 0, dur = 2.6, side = 1 }: { c1: string; c2: string; d?: number; dur?: number; side?: 1 | -1 }) {
  const a = 'M-18 -16 C-30 -30 -44 -10 -54 -20 C-60 -26 -66 -20 -62 -12';
  const b = 'M-18 -16 C-32 -22 -42 -26 -54 -14 C-60 -8 -66 -14 -64 -20';
  const c = 'M-18 -16 C-28 -34 -46 -18 -56 -26 C-62 -30 -66 -26 -63 -16';
  const vals = `${a};${b};${c};${a}`;
  return (
    <g transform={side < 0 ? 'scale(-1 1)' : undefined}>
      <path d={a} stroke={c1} strokeWidth="5.2" fill="none" strokeLinecap="round"><animate attributeName="d" values={vals} dur={`${dur}s`} begin={`${-d}s`} repeatCount="indefinite" /></path>
      <path d={a} stroke={c2} strokeWidth="1.1" fill="none" strokeLinecap="round" strokeDasharray="3 2.4" opacity="0.9"><animate attributeName="d" values={vals} dur={`${dur}s`} begin={`${-d}s`} repeatCount="indefinite" /></path>
    </g>
  );
}

/** Lantern Luna (Lantern Night) and Crescent Luna (Ramadan Nights): Luna has become a lantern with a face, floating on
 *  two silk ribbons in place of wings, her antennae curling from the top cap and a tassel swinging below; the light
 *  inside breathes and flickers. Lantern Luna is a round red paper lantern painted with gold clouds; her show: she
 *  spins round, flares bright and bursts into a ring of gold sparks. Crescent Luna is a brass fanous with coloured
 *  glass and a crescent on its dome; her show: the crescent turns, a star pops out and light shines through the glass. */
function LanternSpirit({ s, size = 120, style, className = '', idle = 0, flying, kind }: P & { s: MothSkin; kind: 'lny' | 'fanous' }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, glow = `g${id}`, gold = `o${id}`, glass = `l${id}`;
  const showing = idle > 0;
  const lny = kind === 'lny';
  const ribbon1 = lny ? '#d4142c' : '#1f6a56', ribbon2 = lny ? '#ffd25a' : '#ffd98a';
  const flick = (
    <animate attributeName="opacity" values="0.75;1;0.82;0.95;0.7;1;0.75" dur="2.4s" repeatCount="indefinite" />
  );
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.6" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        {lny
          ? <radialGradient id={glow} cx="50%" cy="55%" r="60%"><stop offset="0" stopColor="#fff2b0" /><stop offset="0.35" stopColor="#ffb03a" /><stop offset="0.75" stopColor="#e0261e" /><stop offset="1" stopColor="#7a0a14" /></radialGradient>
          : <radialGradient id={glow} cx="50%" cy="55%" r="60%"><stop offset="0" stopColor="#fffbe0" /><stop offset="0.4" stopColor="#ffd98a" /><stop offset="1" stopColor="#c8902a" stopOpacity="0.9" /></radialGradient>}
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6d0" /><stop offset="0.5" stopColor={lny ? '#ffc94a' : '#e8c27a'} /><stop offset="1" stopColor="#8a5a10" /></linearGradient>
        <linearGradient id={glass} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8af0c8" stopOpacity="0.9" /><stop offset="1" stopColor="#1f6a56" stopOpacity="0.95" /></linearGradient>
      </defs>
      <circle r={flying ? 76 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }}>
        <animate attributeName="opacity" values="0.75;1;0.75" dur="2.4s" repeatCount="indefinite" />
      </circle>
      <g key={idle}>
        {/* she floats: a slow bob with a little sway */}
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur="3.2s" repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-4;4;-4" dur="4.4s" repeatCount="indefinite" />
          <Ribbon c1={ribbon1} c2={ribbon2} dur={flying ? 1.4 : 2.6} />
          <Ribbon c1={ribbon1} c2={ribbon2} dur={flying ? 1.4 : 2.6} d={1.1} side={-1} />
          {/* the antennae, curling from the top */}
          {[-1, 1].map((d) => (
            <g key={d} transform={`scale(${d} 1)`}>
              <path d="M3 -24 C6 -34 12 -40 18 -40 C22 -40 22 -35 18 -35" stroke={s.edge} strokeWidth="1.4" fill="none" strokeLinecap="round">
                <animateTransform attributeName="transform" type="rotate" values="-5 3 -24;6 3 -24;-5 3 -24" dur="2.2s" begin={`${d * 0.3}s`} repeatCount="indefinite" />
              </path>
            </g>
          ))}
          {/* the tassel, swinging under her */}
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-12 0 28;12 0 28;-12 0 28" dur="1.9s" repeatCount="indefinite" />
            <line x1="0" y1="28" x2="0" y2="36" stroke={ribbon2} strokeWidth="0.9" />
            <g transform="translate(0 38) rotate(45)"><rect x="-2.6" y="-2.6" width="5.2" height="5.2" fill="none" stroke={ribbon1} strokeWidth="1.4" /><rect x="-1" y="-1" width="2" height="2" fill={ribbon2} /></g>
            <path d="M-2.6 42 L2.6 42 L3.8 54 L-3.8 54 Z" fill={`url(#${gold})`} />
            {[-2.4, -0.8, 0.8, 2.4].map((x) => <line key={x} x1={x} y1="44" x2={x * 1.4} y2="54" stroke="#8a5a10" strokeWidth="0.4" opacity="0.7" />)}
          </g>
          <g>
            {showing && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;0.15 1;-1 1;0.15 1;1 1;1 1" keyTimes="0;0.08;0.16;0.24;0.32;0.4;1" dur="4.6s" fill="freeze" />}
            {lny ? (
              <>
                {/* the paper lantern: a glowing ball with ribs, gold caps and gold clouds */}
                <rect x="-12" y="-25" width="24" height="6" rx="2" fill={`url(#${gold})`} stroke="#8a5a10" strokeWidth="0.5" />
                <ellipse cx="0" cy="4" rx="27" ry="23.5" fill={`url(#${glow})`} stroke="#7a0a14" strokeWidth="1">{flick}</ellipse>
                {[8, 16, 23].map((rx) => <ellipse key={rx} cx="0" cy="4" rx={rx} ry="23.5" fill="none" stroke="#7a0a14" strokeWidth="0.6" opacity="0.45" />)}
                <path d="M-22 -6 c-3 -4 -8 -2 -7 2 c-5 -1 -7 5 -2 6 M22 -6 c3 -4 8 -2 7 2 c5 -1 7 5 2 6 M-20 16 c-3 -2 -7 1 -5 4 c-4 0 -4 5 0 5 M20 16 c3 -2 7 1 5 4 c4 0 4 5 0 5" fill="none" stroke="#ffd25a" strokeWidth="1.1" strokeLinecap="round" opacity="0.9" />
                <path d="M-16 -12 C-10 -17 -2 -18 4 -17" stroke="#fff6d0" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.45" />
                <rect x="-12" y="25" width="24" height="5" rx="2" fill={`url(#${gold})`} stroke="#8a5a10" strokeWidth="0.5" />
                {[-9, -3, 3, 9].map((x) => <circle key={x} cx={x} cy="-22" r="0.9" fill="#d4142c" />)}
                <LunaFace y={2} eye={s.eye} blush="#ff7a6a" />
              </>
            ) : (
              <>
                {/* the brass fanous: a dome with a crescent, a ring of coloured glass, a pointed base */}
                <path d="M-14 -20 Q0 -36 14 -20 Z" fill={`url(#${gold})`} stroke="#6a4410" strokeWidth="0.6" />
                <g transform="translate(0 -34)">
                  <line x1="0" y1="2" x2="0" y2="6" stroke="#c8902a" strokeWidth="1" />
                  <g>
                    {showing ? <animateTransform attributeName="transform" type="rotate" values="0;0;360;360" keyTimes="0;0.4;0.6;1" dur="4.6s" fill="freeze" /> : <animateTransform attributeName="transform" type="rotate" values="-10;10;-10" dur="3s" repeatCount="indefinite" />}
                    <path d="M0 -5 A5 5 0 1 0 0 5 A3.8 4.2 0 1 1 0 -5 Z" fill="#ffd98a" stroke="#8a5a10" strokeWidth="0.4" transform="rotate(-25)" />
                  </g>
                </g>
                <rect x="-17" y="-21" width="34" height="4" rx="1" fill={`url(#${gold})`} stroke="#6a4410" strokeWidth="0.5" />
                <path d="M-20 -17 L20 -17 L23 22 L-23 22 Z" fill={`url(#${glow})`} stroke="#6a4410" strokeWidth="0.8">{flick}</path>
                {/* coloured glass side panes, with brass lattice */}
                <path d="M-20 -17 L-11 -17 L-12 22 L-23 22 Z M20 -17 L11 -17 L12 22 L23 22 Z" fill={`url(#${glass})`} opacity="0.9" />
                <path d="M-20 -17 L-11 -17 L-12 22 L-23 22 Z M20 -17 L11 -17 L12 22 L23 22 Z M-11 -17 L-12 22 M11 -17 L12 22" fill="none" stroke="#c8902a" strokeWidth="1.1" />
                {[-17.5, 17.5].map((x) => <path key={x} d={`M${x} -8 l-3 4 l3 4 l3 -4 Z M${x} 8 l-3 4 l3 4 l3 -4 Z`} fill="none" stroke="#ffd98a" strokeWidth="0.6" />)}
                <path d="M-23 22 L23 22 L16 28 L-16 28 Z" fill={`url(#${gold})`} stroke="#6a4410" strokeWidth="0.6" />
                <path d="M-6 -14 C-3 -16 2 -16 5 -15" stroke="#fffbe0" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.6" />
                <LunaFace y={2} w={5.4} eye={s.eye} blush="#ffb08a" />
              </>
            )}
          </g>
          {/* the show */}
          {showing && (
            <>
              <circle r="30" cy="4" fill="none" stroke={ribbon2} strokeWidth="2.4" opacity="0">
                <animate attributeName="r" values="26;26;60" keyTimes="0;0.42;0.62" dur="4.6s" fill="freeze" />
                <animate attributeName="opacity" values="0;0;0.9;0" keyTimes="0;0.42;0.45;0.62" dur="4.6s" fill="freeze" />
              </circle>
              <circle cy="4" r="40" fill={s.glow} opacity="0">
                <animate attributeName="opacity" values="0;0;0.5;0" keyTimes="0;0.4;0.45;0.7" dur="4.6s" fill="freeze" />
              </circle>
              {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; const x = Math.cos(a) * 56, y = Math.sin(a) * 48 + 4; return (
                <path key={k} d={lny ? R4 : 'M0 -3.2 L0.9 -1 L3.2 -1 L1.4 0.4 L2 2.8 L0 1.4 L-2 2.8 L-1.4 0.4 L-3.2 -1 L-0.9 -1 Z'} fill={k % 2 ? '#ffffff' : ribbon2} opacity="0">
                  <animateTransform attributeName="transform" type="translate" values={`0 4;0 4;${x} ${y}`} keyTimes="0;0.43;0.75" dur="4.6s" fill="freeze" />
                  <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.43;0.6;0.85" dur="4.6s" fill="freeze" />
                </path>
              ); })}
              {!lny && [0, 1, 2, 3, 4].map((k) => (
                <path key={`ray${k}`} d={`M0 4 L${-60 + k * 30} -50 L${-52 + k * 30} -50 Z`} fill="#fffbe0" opacity="0">
                  <animate attributeName="opacity" values="0;0;0.35;0" keyTimes="0;0.45;0.55;0.9" dur="4.6s" fill="freeze" />
                </path>
              ))}
            </>
          )}
        </g>
      </g>
      {/* sparks drifting down off her */}
      {[0, 1, 2, 3, 4, 5].map((k) => <circle key={`sp${k}`} className="luna-ember" cx={(k - 2.5) * 9} cy="34" r={k % 2 ? 1.1 : 1.7} fill={k % 3 ? ribbon2 : lny ? '#ff4a3a' : '#8af0b0'} style={{ animationDelay: `${k * 0.3}s` }} />)}
      {/* and little lights twinkling round her */}
      {[[-40, -30], [42, -26], [-46, 18], [46, 22], [0, -54]].map(([x, y], k) => <path key={`tw${k}`} d={R4} transform={`translate(${x} ${y})`} fill={ribbon2}><animate attributeName="opacity" values="0;1;0" dur={`${1.8 + k * 0.3}s`} begin={`${k * 0.4}s`} repeatCount="indefinite" /></path>)}
    </svg>
  );
}

/* ---------------------------------------------------------------- Crescent Luna: the hilal herself */

const STAR5 = 'M0 -3.2 L0.9 -1 L3.2 -1 L1.4 0.4 L2 2.8 L0 1.4 L-2 2.8 L-1.4 0.4 L-3.2 -1 L-0.9 -1 Z';
const HILAL = 'M15.12 -25.91 A30 30 0 1 0 15.12 25.91 A26 26 0 1 1 15.12 -25.91 Z';

/* ---------------------------------------------------------------- Moon's Battle Pass II: Arcade 1987
 * Token Luna (level 10): Luna is a living arcade token, a fat 8-bit gold coin with a crescent moon stamped in her,
 * a pixel face, little arms and boots. Everything moves a whole pixel at a time, like an old game: she hops, squashes
 * when she lands and kicks up pixel dust, and every other hop she flips edge-on and round again.
 * Her show: she leaps high and spins like a tossed coin, CREDIT +1 blinks over her, sparks fly out in eight
 * directions, a 1UP heart floats away and she lands with a wink. Flying, she spins on and on, shedding sparkles. */
/** a pixel crescent: a disc of n cells with a disc of m cells cut out of it, shifted dx cells to the right */
function pixCrescent(n: number, m: number, dx: number, px: number, fill: string) {
  const out: JSX.Element[] = [];
  for (let r = -n; r < n; r++) {
    const y = r + 0.5;
    const h = Math.floor(Math.sqrt(n * n - y * y) + 0.3);
    const hm = m * m - y * y > 0 ? Math.floor(Math.sqrt(m * m - y * y) + 0.3) : -1;
    for (let c = -h; c < h; c++) {
      const inCut = hm >= 0 && c >= dx - hm && c < dx + hm;
      if (!inCut) out.push(<rect key={`${r}.${c}`} x={c * px} y={r * px} width={px} height={px} fill={fill} />);
    }
  }
  return out;
}
/** a filled pixel disc, radius n cells */
function pixDisc(n: number, px: number, fill: string, key = 'd') {
  const out: JSX.Element[] = [];
  for (let r = -n; r < n; r++) {
    const y = r + 0.5;
    const half = Math.floor(Math.sqrt(n * n - y * y) + 0.3);
    out.push(<rect key={`${key}${r}`} x={-half * px} y={r * px} width={half * 2 * px} height={px} fill={fill} />);
  }
  return out;
}
const PIX_HEART = ['.oo.oo.', 'orrorro', 'orwrrro', 'orrrrro', '.orrro.', '..oro..', '...o...'];
function pixSpriteSmall(rows: string[], pal: Record<string, string>, px = 2.4) {
  const w = rows[0].length;
  return rows.flatMap((row, r) => row.split('').map((ch, c) => (ch === '.' || !pal[ch] ? null : <rect key={`${r}-${c}`} x={(c - w / 2) * px} y={(r - rows.length / 2) * px} width={px} height={px} fill={pal[ch]} />)));
}
const TOKEN_FLIP = '1 1;0.6 1;0.2 1;-0.6 1;-1 1;-0.6 1;0.2 1;0.6 1;1 1';

/** Token Luna's face for a mood, in pixels on the coin: X X and a zigzag for a miss, T T with falling tears and a
 *  frown for lost, - - and a round "oh" for time up. */
function TokenMoodFace({ mood, px, ink }: { mood: LunaMood; px: number; ink: string }) {
  const cell = (x: number, y: number, k: string, fill = ink) => <rect key={k} x={x * px} y={y * px} width={px} height={px} fill={fill} />;
  const eyes = [-3.5, 2.5];
  if (mood === 'miss') return (
    <g>
      {eyes.flatMap((c, e) => [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]].map(([dx, dy], i) => cell(c - 0.5 + dx * 0.9, dy * 0.9 - 0.5, `x${e}${i}`)))}
      {[[-2, 4], [-1, 3], [0, 4], [1, 3]].map(([x, y], i) => cell(x, y, `m${i}`))}
    </g>
  );
  if (mood === 'lost') return (
    <g>
      {eyes.map((c, e) => <rect key={`t${e}`} x={(c - 1.5) * px} y={-1 * px} width={3 * px} height={px} fill={ink} />)}
      {eyes.map((c, e) => (
        <rect key={`d${e}`} x={(c - 0.5) * px} y={0} width={px} height={px} fill="#7ad8ff">
          <animateTransform attributeName="transform" type="translate" values={`0 0;0 ${px};0 ${2 * px};0 ${3 * px}`} dur="0.8s" begin={e ? '0.4s' : '0s'} calcMode="discrete" repeatCount="indefinite" />
        </rect>
      ))}
      {[[-2, 4], [-1, 3], [0, 3], [1, 4]].map(([x, y], i) => cell(x, y, `m${i}`))}
    </g>
  );
  return (
    <g>
      {eyes.map((c, e) => <rect key={`l${e}`} x={(c - 1) * px} y={0} width={2 * px} height={px} fill={ink} />)}
      <rect x={-1 * px} y={3 * px} width={2 * px} height={2 * px} fill={ink} />
    </g>
  );
}

/** Robo Luna's screen for a mood: red X eyes and a flash for a miss, GAME OVER for lost, TIME UP for late. */
function RoboMoodScreen({ mood, s }: { mood: LunaMood; s: MothSkin }) {
  const MONO = 'ui-monospace, Menlo, monospace';
  if (mood === 'miss') return (
    <g>
      <rect x="-13" y="-31" width="26" height="20" fill="#ff2a4a" opacity="0"><animate attributeName="opacity" values="0.55;0;0.55;0" dur="0.5s" fill="freeze" /></rect>
      <path d="M-9 -25 L-4 -20 M-4 -25 L-9 -20 M4 -25 L9 -20 M9 -25 L4 -20" stroke="#ff3a4a" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M-4 -15 L-2 -16.4 L0 -15 L2 -16.4 L4 -15" stroke="#ff3a4a" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
    </g>
  );
  if (mood === 'lost') return (
    <g fontFamily={MONO} fontWeight="900" textAnchor="middle" fill="#ff3a6a">
      <text x="0" y="-22.5" fontSize="6.4">GAME</text>
      <text x="0" y="-15" fontSize="6.4">OVER<animate attributeName="opacity" values="1;0;1" dur="0.9s" repeatCount="indefinite" calcMode="discrete" /></text>
    </g>
  );
  return (
    <g fontFamily={MONO} fontWeight="900" textAnchor="middle">
      <text x="0" y="-22.5" fontSize="5.6" fill={s.w2}>TIME UP</text>
      <text x="0" y="-15" fontSize="6.4" fill="#ffe45e">00:00<animate attributeName="opacity" values="1;0;1" dur="0.6s" repeatCount="indefinite" calcMode="discrete" /></text>
    </g>
  );
}

function TokenLuna({ s, size = 120, style, className = '', idle = 0, flying, mood }: P & { s: MothSkin }) {
  const feel = mood && mood !== 'hurry' ? mood : undefined;
  const showing = idle > 0;
  const D = '4.6s';
  const px = 3;
  const rim = useMemo(() => pixDisc(11, px, s.edge, 'o'), [s]);
  const gold = useMemo(() => pixDisc(10, px, '#e8a820', 'g'), []);
  const face = useMemo(() => pixDisc(9, px, '#ffd84a', 'f'), []);
  const shine = useMemo(() => pixDisc(2, px, '#fff1a0', 's'), []);
  const moon = useMemo(() => pixCrescent(3, 3, 1, px, '#c98a10'), []);
  // the hop: a pixel at a time, with the squash on landing
  const hopY = flying ? '0 0;0 -3;0 0;0 3;0 0' : '0 0;0 0;0 -6;0 -12;0 -15;0 -12;0 -6;0 0;0 0;0 0';
  const hopT = flying ? '0;0.25;0.5;0.75;1' : '0;0.3;0.38;0.46;0.54;0.62;0.7;0.78;0.88;1';
  const squash = '1 1;1.12 0.86;1 1;1 1;1 1;1 1;1 1;1 1;1.14 0.84;1 1';
  const coinBody = (
    <>
      {rim}{gold}{face}
      <g transform={`translate(${-6 * px} ${-4 * px})`}>{shine}</g>
      <g transform={`translate(${-1 * px} ${-5 * px})`}>{moon}</g>
      {/* a lost coin goes dull */}
      {feel === 'lost' && <g opacity="0.5">{pixDisc(10, px, '#6a6a80', 'dull')}</g>}
      {feel && <TokenMoodFace mood={feel} px={px} ink={s.eye} />}
      {/* the face, sitting in the curve of the moon */}
      {!feel && <g>
        <g>
          <animate attributeName="opacity" values="1;1;0;1" keyTimes="0;0.9;0.94;1" dur="4.2s" repeatCount="indefinite" calcMode="discrete" />
          <rect x={-4 * px} y={-1 * px} width={px} height={2 * px} fill={s.eye} />
          <rect x={2 * px} y={-1 * px} width={px} height={2 * px} fill={s.eye} />
        </g>
        <g opacity="0">
          <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.9;0.94;1" dur="4.2s" repeatCount="indefinite" calcMode="discrete" />
          <rect x={-4 * px} y={0} width={px} height={px} fill={s.eye} /><rect x={2 * px} y={0} width={px} height={px} fill={s.eye} />
        </g>
        <rect x={-6 * px} y={2 * px} width={2 * px} height={px} fill="#ff7ab0" />
        <rect x={4 * px} y={2 * px} width={2 * px} height={px} fill="#ff7ab0" />
        <rect x={-2 * px} y={3 * px} width={px} height={px} fill={s.eye} /><rect x={-1 * px} y={4 * px} width={2 * px} height={px} fill={s.eye} /><rect x={1 * px} y={3 * px} width={px} height={px} fill={s.eye} />
      </g>}
      <rect x={-11 * px} y={-1 * px} width={px} height={2 * px} fill="#fff1a0" opacity="0.6" />
    </>
  );
  return (
    <svg key={`${idle}${mood ?? ''}`} viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} shapeRendering="crispEdges" style={{ overflow: 'visible', ...style }}>
      <circle r={flying ? 70 : 58} fill={s.glow} opacity="0.13" />
      {flying && <PassAscent fx="token" s={s} />}
      {/* pixel stars blinking */}
      {[[-56, -44], [52, -50], [-60, 20], [58, 14], [-34, -58], [36, 44], [-44, 46], [62, -18]].map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`} fill={k % 2 ? '#5ef2ff' : '#ffffff'}>
          <animate attributeName="opacity" values="1;0.15;1;0.6" dur={`${1.4 + (k % 4) * 0.5}s`} begin={`${-k * 0.37}s`} calcMode="discrete" repeatCount="indefinite" />
          <rect x="-1" y="-3" width="2" height="6" /><rect x="-3" y="-1" width="6" height="2" />
        </g>
      ))}
      {/* a pixel shadow on the floor that shrinks as she goes up */}
      {!flying && (
        <rect x="-18" y="48" width="36" height="3" fill="#000" opacity="0.25">
          <animate attributeName="width" values="36;36;30;24;20;24;30;36;40;36" keyTimes={hopT} dur="1.8s" calcMode="discrete" repeatCount="indefinite" />
          <animate attributeName="x" values="-18;-18;-15;-12;-10;-12;-15;-18;-20;-18" keyTimes={hopT} dur="1.8s" calcMode="discrete" repeatCount="indefinite" />
        </rect>
      )}
      {/* pixel dust kicked up when she lands */}
      {!flying && [-1, 1].map((d) => (
        <g key={`d${d}`} fill="#fff1c0" opacity="0">
          <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.78;0.8;0.94;0.96" dur="1.8s" calcMode="discrete" repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values={`${d * 24} 42;${d * 24} 42;${d * 30} 38;${d * 36} 34`} keyTimes="0;0.8;0.87;0.94" dur="1.8s" calcMode="discrete" repeatCount="indefinite" />
          <rect x="-3" y="-3" width="3" height="3" /><rect x="3" y="0" width="3" height="3" /><rect x="0" y="-6" width="2" height="2" />
        </g>
      ))}
      {/* sparkles trailing off her when she flies */}
      {flying && Array.from({ length: 5 }, (_, k) => (
        <rect key={`t${k}`} x="-2" y="-2" width="4" height="4" fill={k % 2 ? '#ffe45e' : '#5ef2ff'} opacity="0">
          <animate attributeName="opacity" values="1;0" dur="0.8s" begin={`${-k * 0.16}s`} repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.7" />
          <animateTransform attributeName="transform" type="translate" values={`${-6 + k * 3} 30;${-12 + k * 6} 56`} dur="0.8s" begin={`${-k * 0.16}s`} repeatCount="indefinite" calcMode="discrete" />
        </rect>
      ))}
      {/* Token Luna */}
      <g>
        {showing
          ? <animateTransform attributeName="transform" type="translate" values="0 0;0 -8;0 -20;0 -32;0 -38;0 -38;0 -32;0 -20;0 -8;0 0;0 0" keyTimes="0;0.06;0.12;0.18;0.24;0.6;0.66;0.72;0.78;0.84;1" dur={D} calcMode="discrete" fill="freeze" />
          : <animateTransform attributeName="transform" type="translate" values={hopY} keyTimes={hopT} dur={flying ? '0.8s' : '1.8s'} calcMode="discrete" repeatCount="indefinite" />}
        <g transform="translate(0 6)">
          <g>
            {!flying && !showing && <animateTransform attributeName="transform" type="scale" values={squash} keyTimes={hopT} dur="1.8s" calcMode="discrete" repeatCount="indefinite" />}
            {/* her boots, stepping */}
            {[-1, 1].map((d) => (
              <g key={`b${d}`}>
                <animateTransform attributeName="transform" type="translate" values={`0 0;0 ${d < 0 ? -3 : 0};0 0;0 ${d < 0 ? 0 : -3}`} dur="0.9s" calcMode="discrete" repeatCount="indefinite" />
                <rect x={d * 5 * px - 2 * px} y={10 * px} width={4 * px} height={2 * px} fill="#ff3a6a" />
                <rect x={d * 5 * px - 2 * px} y={12 * px - 1} width={4 * px} height={px} fill={s.edge} />
              </g>
            ))}
            {/* her arms: one waving, one on her hip */}
            <g>
              <animate attributeName="opacity" values="1;0" dur="0.7s" calcMode="discrete" repeatCount="indefinite" />
              <rect x={11 * px} y={-1 * px} width={2 * px} height={px} fill={s.edge} /><rect x={13 * px} y={-4 * px} width={px} height={3 * px} fill={s.edge} /><rect x={12.5 * px} y={-6 * px} width={2 * px} height={2 * px} fill="#ffffff" />
            </g>
            <g opacity="0">
              <animate attributeName="opacity" values="0;1" dur="0.7s" calcMode="discrete" repeatCount="indefinite" />
              <rect x={11 * px} y={-1 * px} width={2 * px} height={px} fill={s.edge} /><rect x={13 * px} y={-3 * px} width={px} height={2 * px} fill={s.edge} /><rect x={13.5 * px} y={-5 * px} width={2 * px} height={2 * px} fill="#ffffff" />
            </g>
            <rect x={-13 * px} y={0} width={2 * px} height={px} fill={s.edge} /><rect x={-13 * px} y={1 * px} width={px} height={2 * px} fill={s.edge} /><rect x={-14 * px} y={2 * px} width={2 * px} height={2 * px} fill="#ffffff" />
            {/* the coin, flipping edge-on and round again */}
            <g>
              {showing
                ? <animateTransform attributeName="transform" type="scale" values={`${TOKEN_FLIP};${TOKEN_FLIP.slice(4)};${TOKEN_FLIP.slice(4)}`} dur="1.6s" begin="0.4s" calcMode="discrete" fill="freeze" />
                : <animateTransform attributeName="transform" type="scale" values={`${TOKEN_FLIP};1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1;1 1`} dur={flying ? '0.9s' : '3.6s'} calcMode="discrete" repeatCount="indefinite" />}
              {coinBody}
            </g>
          </g>
        </g>
      </g>
      <MoodEmote fx="token" mood={mood} y={-36} />
      {showing && (
        <>
          <text x="0" y="-52" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="12" letterSpacing="1" fill="#ffe45e" stroke="#2a0a3a" strokeWidth="3" paintOrder="stroke" opacity="0">
            <animate attributeName="opacity" values="0;1;0;1;0;1;1;0" keyTimes="0;0.3;0.36;0.42;0.48;0.54;0.82;0.86" dur={D} calcMode="discrete" fill="freeze" />CREDIT +1
          </text>
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            const steps = [0, 1, 2, 3, 4, 5].map((i) => `${(Math.cos(a) * (16 + i * 10)).toFixed(0)} ${(Math.sin(a) * (16 + i * 10) - 32).toFixed(0)}`);
            return (
              <g key={`sp${k}`} opacity="0" fill={k % 2 ? '#5ef2ff' : '#ffe45e'}>
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.36;0.66;0.67" dur={D} calcMode="discrete" fill="freeze" />
                <animateTransform attributeName="transform" type="translate" values={`0 -32;${steps.join(';')}`} keyTimes="0;0.36;0.42;0.48;0.54;0.6;0.66" dur={D} calcMode="discrete" fill="freeze" />
                <rect x="-3" y="-3" width="6" height="6" />
              </g>
            );
          })}
          <g opacity="0">
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.5;0.86;0.9" dur={D} calcMode="discrete" fill="freeze" />
            <animateTransform attributeName="transform" type="translate" values="34 -20;34 -26;36 -32;34 -38;32 -44;34 -50" keyTimes="0;0.5;0.58;0.66;0.74;0.82" dur={D} calcMode="discrete" fill="freeze" />
            {pixSpriteSmall(PIX_HEART, { o: '#2a0a3a', r: '#ff3a6a', w: '#ffffff' })}
            <text x="0" y="-12" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="8" fill="#5ef2ff" stroke="#2a0a3a" strokeWidth="2" paintOrder="stroke">1UP</text>
          </g>
          {/* the wink when she lands */}
          <g opacity="0" transform="translate(0 6)">
            <animate attributeName="opacity" values="0;1;1" keyTimes="0;0.86;1" dur={D} calcMode="discrete" fill="freeze" />
            <rect x={2 * px - 1} y={-1 * px - 1} width={px + 2} height={2 * px + 2} fill="#ffd84a" />
            <rect x={1.5 * px} y={0} width={2 * px} height={px} fill={s.eye} />
          </g>
        </>
      )}
    </svg>
  );
}

/* Robo Luna (level 50): Luna as a 1987 toy robot hovering over a synthwave sunset. Her head is a little CRT television
 * with rabbit-ear antennae (a crescent moon on one tip), her face drawn on the glowing screen with scanlines and a
 * rolling bar; it changes as she feels things (eyes, a happy ^ ^, heart eyes). A cassette turns in her chest, three
 * lights blink, her springy arms wave, the dial on her head clicks round, and a jet under her flickers pink and cyan.
 * Her show: the screen fills with static, 1987 lights up on it, the sun swells, the tape reels race, she throws her
 * arms up, two lasers sweep the grid from her eyes, a ring of neon shards bursts out and she ends on heart eyes. */
const ROBO_ARM = 'M0 0 l4 -3 l4 3 l4 -3 l4 3 l4 -3';

function RoboLuna({ s, size = 120, style, className = '', idle = 0, flying, mood }: P & { s: MothSkin }) {
  const face = mood && mood !== 'hurry' ? mood : undefined;
  const id = useId().replace(/:/g, '');
  const sun = `s${id}`, cut = `c${id}`, chrome = `h${id}`, screen = `v${id}`, floor = `f${id}`, fade = `d${id}`, aura = `a${id}`, glass = `g${id}`, flame = `j${id}`, clip = `k${id}`;
  const showing = idle > 0;
  const D = '4.6s';
  // the faces on the screen take turns: eyes, then happy, then eyes, then hearts
  const faceKeys = '0;0.5;0.6;0.8;0.9;1';
  const faceOn = (k: number) => ['1;0;1;1;1;1', '0;1;0;0;0;0', '0;0;0;0;1;0'][k];
  const heart = (x: number) => `M${x} -16 c-1.6 -2.6 -5 -1 -3.6 1.6 L${x} -10.4 L${x + 3.6} -14.4 c1.4 -2.6 -2 -4.2 -3.6 -1.6 Z`;
  return (
    <svg key={`${idle}${mood ?? ''}`} viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.45" /><stop offset="0.6" stopColor="#8a2aff" stopOpacity="0.15" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={sun} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff27a" /><stop offset="0.45" stopColor="#ff7a5e" /><stop offset="0.75" stopColor="#ff3fa8" /><stop offset="1" stopColor="#8a2aff" /></linearGradient>
        <mask id={cut} maskUnits="userSpaceOnUse" x="-50" y="-60" width="100" height="90">
          <rect x="-50" y="-60" width="100" height="90" fill="#fff" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <rect key={k} x="-50" y={-10 + k * 6} width="100" height={1 + k * 0.7} fill="#000">
              <animateTransform attributeName="transform" type="translate" values="0 0;0 -6" dur="2.4s" repeatCount="indefinite" />
            </rect>
          ))}
        </mask>
        <linearGradient id={chrome} x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stopColor="#7a5ac0" /><stop offset="0.28" stopColor="#ffffff" /><stop offset="0.5" stopColor="#bff6ff" /><stop offset="0.72" stopColor="#ffb0e0" /><stop offset="1" stopColor="#5a3a9a" /></linearGradient>
        <radialGradient id={screen} cx="0.5" cy="0.45" r="0.7"><stop offset="0" stopColor="#3a1060" /><stop offset="1" stopColor="#0c0420" /></radialGradient>
        <linearGradient id={glass} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.35" /><stop offset="0.4" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
        <linearGradient id={flame} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor={s.w2} /><stop offset="0.7" stopColor={s.w1} /><stop offset="1" stopColor={s.w1} stopOpacity="0" /></linearGradient>
        <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.25" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0.2" /></linearGradient>
        <mask id={floor} maskUnits="userSpaceOnUse" x="-70" y="22" width="140" height="42"><rect x="-70" y="22" width="140" height="42" fill={`url(#${fade})`} /></mask>
        <clipPath id={clip}><rect x="-13" y="-31" width="26" height="20" rx="4" /></clipPath>
      </defs>
      <circle r={flying ? 78 : 66} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {flying && <PassAscent fx="robo" s={s} />}
      {/* the sunset sun behind her, its stripes drifting up */}
      <g mask={`url(#${cut})`}>
        <circle cx="0" cy="-6" r="36" fill={`url(#${sun})`} opacity="0.9">
          {showing && <animate attributeName="r" values="36;36;46;40;36" keyTimes="0;0.3;0.42;0.7;1" dur={D} fill="freeze" />}
        </circle>
      </g>
      {/* the grid floor rushing toward you */}
      <g mask={`url(#${floor})`} stroke="#ff3fd0" strokeWidth="0.8">
        <line x1="-70" y1="22" x2="70" y2="22" stroke={s.w2} strokeWidth="1.2" />
        {Array.from({ length: 13 }, (_, k) => <line key={k} x1={(k - 6) * 5} y1="22" x2={(k - 6) * 26} y2="64" />)}
        {[0, 1, 2, 3, 4].map((k) => (
          <line key={`h${k}`} x1="-70" x2="70" y1="22" y2="22">
            <animateTransform attributeName="transform" type="translate" values="0 0;0 42" dur={flying ? '1s' : '2.2s'} begin={`${-k * (flying ? 0.2 : 0.44)}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.55 0 1 1" />
          </line>
        ))}
      </g>
      {/* neon shards drifting up */}
      {Array.from({ length: 7 }, (_, k) => (
        <path key={k} d="M0 -2.4 L2 1.4 L-2 1.4 Z" fill="none" stroke={k % 2 ? s.w2 : s.w1} strokeWidth="0.8">
          <animateTransform attributeName="transform" type="translate" values={`${-58 + k * 19} 40;${-52 + k * 19} -58`} dur={`${5 + (k % 3)}s`} begin={`${-k * 0.9}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur={`${5 + (k % 3)}s`} begin={`${-k * 0.9}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* the lasers from her eyes */}
      {showing && [-1, 1].map((d) => (
        <path key={d} d={`M${d * 5} -20 L${d * 6} 62`} stroke={d < 0 ? s.w2 : s.w1} strokeWidth="1.8" opacity="0">
          <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.44;0.48;0.72;0.78" dur={D} fill="freeze" />
          <animate attributeName="d" values={`M${d * 5} -20 L${d * 6} 62;M${d * 5} -20 L${d * 6} 62;M${d * 5} -20 L${d * 66} 62;M${d * 5} -20 L${d * 6} 62`} keyTimes="0;0.46;0.6;0.76" dur={D} fill="freeze" />
        </path>
      ))}
      {/* Robo Luna, hovering */}
      <g transform={flying ? 'rotate(8)' : undefined}>
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="2.2s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
          {/* the jet under her */}
          <g>
            <path d="M-6 26 L6 26 L4 30 L-4 30 Z" fill="#3a1a6a" stroke="#1a0838" strokeWidth="0.8" />
            <path d={`M-4 30 Q0 ${flying ? 58 : 46} 4 30 Z`} fill={`url(#${flame})`}>
              <animate attributeName="d" values={`M-4 30 Q0 ${flying ? 58 : 46} 4 30 Z;M-4.6 30 Q0 ${flying ? 50 : 40} 4.6 30 Z;M-4 30 Q0 ${flying ? 60 : 48} 4 30 Z`} dur="0.24s" repeatCount="indefinite" />
            </path>
            <ellipse cx="0" cy="31" rx="3" ry="1.4" fill="#ffffff" />
          </g>
          {/* her springy arms, one waving */}
          <g transform="translate(12 6)"><g>
            {showing
              ? <animateTransform attributeName="transform" type="rotate" values="0;0;-120;-110;-120;-110;0" keyTimes="0;0.36;0.44;0.52;0.6;0.68;0.9" dur={D} fill="freeze" />
              : <animateTransform attributeName="transform" type="rotate" values="-20;-70;-40;-70;-20" dur="1.6s" repeatCount="indefinite" />}
            <path d={ROBO_ARM} stroke="#cfd8ff" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
            <circle cx="21" cy="-3" r="3.4" fill={`url(#${chrome})`} stroke="#1a0838" strokeWidth="0.8" />
            <path d="M23 -6 l3 -1.4 M24 -2 l3 0.6" stroke="#1a0838" strokeWidth="1" strokeLinecap="round" />
          </g></g>
          <g transform="translate(-12 6) scale(-1 1)"><g>
            {showing
              ? <animateTransform attributeName="transform" type="rotate" values="0;0;-120;-110;-120;-110;0" keyTimes="0;0.36;0.44;0.52;0.6;0.68;0.9" dur={D} fill="freeze" />
              : <animateTransform attributeName="transform" type="rotate" values="20;10;20" dur="2.2s" repeatCount="indefinite" />}
            <path d={ROBO_ARM} stroke="#cfd8ff" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
            <circle cx="21" cy="-3" r="3.4" fill={`url(#${chrome})`} stroke="#1a0838" strokeWidth="0.8" />
          </g></g>
          {/* her body: chrome, a cassette in her chest, three lights */}
          <rect x="-13" y="-2" width="26" height="28" rx="6" fill={`url(#${chrome})`} stroke="#1a0838" strokeWidth="1.2" />
          <rect x="-9" y="3" width="18" height="11" rx="2" fill="#1a0838" stroke={s.w2} strokeWidth="0.8" />
          <rect x="-7" y="5" width="14" height="7" rx="1.4" fill="#ffe45e" opacity="0.9" />
          <rect x="-4.6" y="6.6" width="9.2" height="3.8" rx="1.8" fill="#2a0a3a" />
          {[-2.6, 2.6].map((x) => (
            <g key={x} transform={`translate(${x} 8.5)`}>
              <circle r="1.5" fill="#ffffff" />
              <path d="M0 -1.5 L0 1.5 M-1.5 0 L1.5 0" stroke="#2a0a3a" strokeWidth="0.6">
                <animateTransform attributeName="transform" type="rotate" values="0;360" dur={showing ? '0.4s' : '2s'} repeatCount="indefinite" />
              </path>
            </g>
          ))}
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={-6 + k * 6} cy="19.5" r="1.8" fill={[s.w1, '#ffe45e', s.w2][k]}>
              <animate attributeName="opacity" values="1;0.25;1" dur={`${0.9 + k * 0.35}s`} repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.5;1" />
            </circle>
          ))}
          {/* her head: a little CRT television */}
          <g>
            {showing && <animateTransform attributeName="transform" type="rotate" values="0;0;-8;8;-6;0" keyTimes="0;0.1;0.16;0.22;0.28;0.34" dur={D} fill="freeze" />}
            {/* the rabbit-ear antennae, wobbling, a crescent moon on one tip */}
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-4 0 -36;5 0 -36;-4 0 -36" dur="2.6s" repeatCount="indefinite" />
              <path d="M-2 -36 L-14 -54 M2 -36 L14 -52" stroke="#cfd8ff" strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="14" cy="-52" r="2.4" fill={s.w1}><animate attributeName="r" values="2;3;2" dur="1.4s" repeatCount="indefinite" /></circle>
              <path d="M-14 -61 A6 6 0 1 0 -9 -51 A4.6 4.6 0 1 1 -14 -61 Z" fill="#ffe9a0" stroke="#c98a10" strokeWidth="0.6" />
              <rect x="-4" y="-39" width="8" height="3.4" rx="1.4" fill="#3a1a6a" />
            </g>
            <rect x="-19" y="-36" width="38" height="31" rx="7" fill={`url(#${chrome})`} stroke="#1a0838" strokeWidth="1.2" />
            <rect x="-15" y="-33" width="30" height="24" rx="5" fill="#1a0838" />
            <rect x="-13" y="-31" width="26" height="20" rx="4" fill={`url(#${screen})`} />
            <g clipPath={`url(#${clip})`}>
              {face && <RoboMoodScreen mood={face} s={s} />}
              {/* the faces */}
              {!face && <g fill={s.w2} stroke={s.w2}>
                <g>
                  <animate attributeName="opacity" values={faceOn(0)} keyTimes={faceKeys} dur="7s" repeatCount="indefinite" calcMode="discrete" />
                  <g transform="translate(0 -21.5)"><g>
                    <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.1;1 1" keyTimes="0;0.9;0.95;1" dur="3.4s" repeatCount="indefinite" />
                    <g transform="translate(0 21.5)">
                      <rect x="-8" y="-25" width="4" height="7" rx="1.6" stroke="none" />
                      <rect x="4" y="-25" width="4" height="7" rx="1.6" stroke="none" />
                    </g>
                  </g></g>
                </g>
                <g opacity="0" fill="none" strokeWidth="1.8" strokeLinecap="round">
                  <animate attributeName="opacity" values={faceOn(1)} keyTimes={faceKeys} dur="7s" repeatCount="indefinite" calcMode="discrete" />
                  <path d="M-9 -19 L-6 -23 L-3 -19 M3 -19 L6 -23 L9 -19" />
                </g>
                <g opacity="0" stroke="none" fill={s.w1}>
                  <animate attributeName="opacity" values={faceOn(2)} keyTimes={faceKeys} dur="7s" repeatCount="indefinite" calcMode="discrete" />
                  <path d={`${heart(-6)} ${heart(6)}`} />
                </g>
                <path d="M-3 -15 Q0 -12.4 3 -15" fill="none" strokeWidth="1.4" strokeLinecap="round" />
                <ellipse cx="-10" cy="-15.6" rx="2" ry="1" fill={s.w1} stroke="none" opacity="0.7" />
                <ellipse cx="10" cy="-15.6" rx="2" ry="1" fill={s.w1} stroke="none" opacity="0.7" />
              </g>}
              {showing && (
                <>
                  {/* static, then 1987, then heart eyes */}
                  <rect x="-13" y="-31" width="26" height="20" fill="#0c0420" opacity="0">
                    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.06;0.44;0.46" dur={D} fill="freeze" />
                  </rect>
                  <g opacity="0">
                    <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.06;0.2" dur={D} fill="freeze" calcMode="discrete" />
                    {Array.from({ length: 24 }, (_, k) => <rect key={k} x={-13 + ((k * 7) % 26)} y={-31 + ((k * 5) % 20)} width="3" height="1.6" fill="#ffffff" opacity={0.3 + (k % 3) * 0.25}><animate attributeName="x" values={`${-13 + ((k * 7) % 26)};${-13 + ((k * 11) % 26)};${-13 + ((k * 3) % 26)}`} dur="0.18s" repeatCount="indefinite" calcMode="discrete" /></rect>)}
                  </g>
                  <text x="0" y="-17" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="10" fill="#ffe45e" opacity="0">
                    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.44;0.46" dur={D} fill="freeze" calcMode="discrete" />1987
                  </text>
                  <g opacity="0" fill={s.w1}>
                    <animate attributeName="opacity" values="0;1;1" keyTimes="0;0.46;1" dur={D} fill="freeze" calcMode="discrete" />
                    <rect x="-13" y="-31" width="26" height="20" fill="#14062a" />
                    <path d={`${heart(-6)} ${heart(6)}`} />
                    <path d="M-3 -15 Q0 -12.4 3 -15" fill="none" stroke={s.w2} strokeWidth="1.4" strokeLinecap="round" />
                  </g>
                </>
              )}
              {/* scanlines and the rolling bar */}
              {Array.from({ length: 10 }, (_, k) => <rect key={`sl${k}`} x="-13" y={-31 + k * 2} width="26" height="0.6" fill="#000" opacity="0.35" />)}
              <rect x="-13" y="-35" width="26" height="4" fill="#ffffff" opacity="0.08">
                <animateTransform attributeName="transform" type="translate" values="0 0;0 24" dur="2.8s" repeatCount="indefinite" />
              </rect>
            </g>
            <rect x="-13" y="-31" width="26" height="20" rx="4" fill={`url(#${glass})`} />
            {/* the dial on the side, clicking round */}
            <g transform="translate(16.4 -27)">
              <circle r="2.6" fill="#3a1a6a" stroke="#1a0838" strokeWidth="0.6" />
              <path d="M0 0 L0 -2.2" stroke="#ffe45e" strokeWidth="1">
                <animateTransform attributeName="transform" type="rotate" values="0;90;180;270" dur="4s" repeatCount="indefinite" calcMode="discrete" />
              </path>
            </g>
            <circle cx="16.4" cy="-20" r="1.4" fill={s.w1}><animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite" /></circle>
          </g>
        </g>
      </g>
      {/* her show: a ring of shards bursting out */}
      {showing && Array.from({ length: 12 }, (_, k) => (
        <g key={`b${k}`} transform={`translate(0 -6) rotate(${(k / 12) * 360})`} opacity="0">
          <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.56;0.6;0.92" dur={D} fill="freeze" />
          <path d="M0 -2.6 L2.2 1.6 L-2.2 1.6 Z" fill={k % 2 ? s.w1 : s.w2}>
            <animateTransform attributeName="transform" type="translate" values="0 -12;0 -12;0 -70" keyTimes="0;0.56;0.92" dur={D} fill="freeze" />
          </path>
        </g>
      ))}
      <MoodEmote fx="robo" mood={mood} y={-40} />
    </svg>
  );
}

/** Crescent Luna (Ramadan Nights): Luna is the new moon itself, a sleeping golden crescent that rocks like a cradle.
 *  A brass fanous hangs from her upper horn into the curve of the moon and a little woven ketupat swings from the
 *  lower one; an eight-point star of gold turns slowly behind her and small stars rise past her. Her show: she wakes,
 *  the moon turns a full circle, the ghost of the full moon fills in behind her, the fanous flares and throws its
 *  light, and a ring of stars bursts out. */
function Hilal({ s, size = 120, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, moon = `m${id}`, gold = `o${id}`, glass = `l${id}`, flame = `f${id}`;
  const showing = idle > 0;
  const D = '4.6s';
  const rock = flying ? '1.6s' : '5.2s';
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor="#ffe9a8" stopOpacity="0.5" /><stop offset="0.55" stopColor="#1f6a56" stopOpacity="0.35" /><stop offset="1" stopColor="#1f6a56" stopOpacity="0" /></radialGradient>
        <linearGradient id={moon} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffbe8" /><stop offset="0.45" stopColor="#ffe08a" /><stop offset="1" stopColor="#d99a2a" /></linearGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6d0" /><stop offset="0.5" stopColor="#e8c27a" /><stop offset="1" stopColor="#8a5a10" /></linearGradient>
        <linearGradient id={glass} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8af0c8" /><stop offset="1" stopColor="#1f6a56" /></linearGradient>
        <radialGradient id={flame}><stop offset="0" stopColor="#fffbe0" /><stop offset="0.5" stopColor="#ffd98a" /><stop offset="1" stopColor="#ff9a3a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying ? 78 : 64} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }}>
        <animate attributeName="opacity" values="0.7;1;0.7" dur="3.6s" repeatCount="indefinite" />
      </circle>
      {/* the eight-point star of gold turning slowly behind her */}
      <g opacity="0.4">
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="48s" repeatCount="indefinite" />
        <g>
          {showing && <animateTransform attributeName="transform" type="scale" values="1;1;1.28;1.12" keyTimes="0;0.4;0.55;1" dur={D} fill="freeze" />}
          <rect x="-40" y="-40" width="80" height="80" fill="none" stroke="#e8c27a" strokeWidth="0.9" />
          <rect x="-40" y="-40" width="80" height="80" fill="none" stroke="#e8c27a" strokeWidth="0.9" transform="rotate(45)" />
          <circle r="46" fill="none" stroke="#e8c27a" strokeWidth="0.6" strokeDasharray="1.2 3.4" />
          <circle r="34" fill="none" stroke="#8af0c8" strokeWidth="0.5" opacity="0.7" />
          {Array.from({ length: 8 }, (_, k) => <circle key={k} cx={Math.cos((k / 8) * Math.PI * 2 + Math.PI / 8) * 52} cy={Math.sin((k / 8) * Math.PI * 2 + Math.PI / 8) * 52} r="1.3" fill="#ffe9a8"><animate attributeName="opacity" values="0.2;1;0.2" dur="2.4s" begin={`${k * 0.3}s`} repeatCount="indefinite" /></circle>)}
        </g>
      </g>
      {/* the ghost of the full moon, filling in during the show */}
      {showing && (
        <circle r="30" fill="#fff6d0" opacity="0">
          <animate attributeName="opacity" values="0;0;0.45;0.12" keyTimes="0;0.38;0.5;1" dur={D} fill="freeze" />
        </circle>
      )}
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur="3.6s" repeatCount="indefinite" />
        <g>
          {/* she rocks like a cradle */}
          <animateTransform attributeName="transform" type="rotate" values="-9;7;-9" dur={rock} repeatCount="indefinite" />
          <g>
            {showing && <animateTransform attributeName="transform" type="rotate" values="0;0;360;360" keyTimes="0;0.12;0.36;1" dur={D} calcMode="spline" keySplines="0 0 1 1;0.5 0 0.3 1;0 0 1 1" fill="freeze" />}
            {/* the antennae, curling from the back of the moon */}
            {[0, 1].map((k) => (
              <path key={k} d={k ? 'M-20 -22 C-24 -32 -20 -40 -13 -41 C-9 -41 -9 -37 -12 -36' : 'M-25 -16 C-33 -22 -36 -31 -31 -36 C-28 -39 -25 -36 -27 -34'} stroke="#c8902a" strokeWidth="1.3" fill="none" strokeLinecap="round">
                <animateTransform attributeName="transform" type="rotate" values={k ? '-6 -20 -22;6 -20 -22;-6 -20 -22' : '-6 -25 -16;6 -25 -16;-6 -25 -16'} dur="2.4s" begin={`${k * 0.4}s`} repeatCount="indefinite" />
              </path>
            ))}
            {/* the crescent */}
            <path d={HILAL} fill={`url(#${moon})`} stroke="#a8701a" strokeWidth="0.8" />
            <path d="M-6 -27 A28 28 0 0 0 -27 -6" stroke="#fffdf2" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.7" />
            {[[-24, 13, 2.2], [-15, 21, 1.4], [-27, -9, 1.2]].map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill="#d99a2a" opacity="0.35" />)}
            {/* her face: asleep, and awake in the show */}
            <g transform="rotate(-8 -21 0)">
              <g opacity={showing ? undefined : 1}>
                {showing && <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.3;0.32;1" dur={D} fill="freeze" />}
                {[-25.2, -17.4].map((x) => <path key={x} d={`M${x - 2.4} -2.2 q2.4 2.6 4.8 0`} stroke="#3a2408" strokeWidth="1.2" fill="none" strokeLinecap="round" />)}
              </g>
              {showing && (
                <g opacity="0">
                  <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;0.3;0.32;1" dur={D} fill="freeze" />
                  {[-25.2, -17.4].map((x) => <g key={x}><ellipse cx={x} cy="-1.6" rx="2.5" ry="2.9" fill="#1a1206" /><circle cx={x + 0.9} cy="-2.7" r="1" fill="#fff" /><circle cx={x - 0.7} cy="-0.5" r="0.45" fill="#fff" /></g>)}
                </g>
              )}
              {[-27.2, -15.2].map((x) => <ellipse key={x} cx={x} cy="3" rx="2.2" ry="1.3" fill="#ff9a7a" opacity="0.6" />)}
              <path d="M-23 3.4 q1.7 1.6 3.4 0" stroke="#3a2408" strokeWidth="0.9" fill="none" strokeLinecap="round" />
            </g>
            {/* the fanous hanging from her upper horn */}
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-10 15 -26;10 15 -26;-10 15 -26" dur="2.8s" repeatCount="indefinite" />
              <path d="M15 -26 L15 -12" stroke="#c8902a" strokeWidth="0.8" strokeDasharray="1.4 1" />
              <circle cx="15" cy="-11.5" r="1.2" fill="none" stroke="#c8902a" strokeWidth="0.7" />
              <path d="M10 -6 Q15 -13 20 -6 Z" fill={`url(#${gold})`} stroke="#6a4410" strokeWidth="0.4" />
              <rect x="9" y="-6.5" width="12" height="1.8" rx="0.5" fill={`url(#${gold})`} />
              <path d="M9.6 -4.7 L20.4 -4.7 L21.4 8 L8.6 8 Z" fill={`url(#${glass})`} stroke="#6a4410" strokeWidth="0.5" />
              <ellipse cx="15" cy="1.6" rx="4.4" ry="5.2" fill={`url(#${flame})`}>
                <animate attributeName="opacity" values="0.75;1;0.82;0.95;0.7;1;0.75" dur="2.2s" repeatCount="indefinite" />
              </ellipse>
              <path d="M12.4 -4.7 L12 8 M17.6 -4.7 L18 8" stroke="#c8902a" strokeWidth="0.6" />
              <path d="M8.6 8 L21.4 8 L18 11 L12 11 Z" fill={`url(#${gold})`} />
              <path d="M15 11 L15 13.6" stroke="#c8902a" strokeWidth="0.8" />
              <circle cx="15" cy="14.4" r="0.9" fill="#ffd98a" />
              {showing && [0, 1, 2, 3, 4].map((k) => (
                <path key={k} d={`M15 2 L${-25 + k * 20} 60 L${-17 + k * 20} 60 Z`} fill="#fffbe0" opacity="0">
                  <animate attributeName="opacity" values="0;0;0.32;0" keyTimes="0;0.42;0.55;0.92" dur={D} fill="freeze" />
                </path>
              ))}
            </g>
            {/* the ketupat swinging from her lower horn */}
            <g>
              <animateTransform attributeName="transform" type="rotate" values="12 15 26;-12 15 26;12 15 26" dur="2.3s" repeatCount="indefinite" />
              <path d="M15 26 L15 31" stroke="#c8902a" strokeWidth="0.7" />
              <g transform="translate(15 37) rotate(45)">
                <rect x="-4.6" y="-4.6" width="9.2" height="9.2" rx="0.8" fill="#4fb07a" stroke="#1f6a56" strokeWidth="0.6" />
                <path d="M-4.6 -1.5 L4.6 -1.5 M-4.6 1.5 L4.6 1.5 M-1.5 -4.6 L-1.5 4.6 M1.5 -4.6 L1.5 4.6" stroke="#d8f0a0" strokeWidth="0.8" />
              </g>
              <path d="M15 43.5 C12 47 10 49 8 52 M15 43.5 C18 47 20 49 22 52" stroke="#4fb07a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>
      {/* the show: a ring of stars bursts out */}
      {showing && (
        <>
          <circle r="30" fill="none" stroke="#ffe9a8" strokeWidth="2.4" opacity="0">
            <animate attributeName="r" values="28;28;62" keyTimes="0;0.4;0.62" dur={D} fill="freeze" />
            <animate attributeName="opacity" values="0;0;0.9;0" keyTimes="0;0.4;0.44;0.62" dur={D} fill="freeze" />
          </circle>
          {Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; const x = Math.cos(a) * 58, y = Math.sin(a) * 50; return (
            <path key={k} d={k % 2 ? R4 : STAR5} fill={k % 2 ? '#ffffff' : '#ffd98a'} opacity="0">
              <animateTransform attributeName="transform" type="translate" values={`0 0;0 0;${x} ${y}`} keyTimes="0;0.42;0.76" dur={D} fill="freeze" />
              <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.42;0.6;0.88" dur={D} fill="freeze" />
            </path>
          ); })}
        </>
      )}
      {/* small stars rising past her */}
      {[[-44, 3.6], [-30, 5.2], [34, 4.4], [48, 6], [-8, 4.8], [20, 5.6]].map(([x, d], k) => (
        <path key={`r${k}`} d={STAR5} fill={k % 2 ? '#ffe9a8' : '#8af0c8'} opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${x} 46;${x + (k % 2 ? 4 : -4)} -56`} dur={`${d}s`} begin={`${k * 0.7}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.2;0.7;1" dur={`${d}s`} begin={`${k * 0.7}s`} repeatCount="indefinite" />
        </path>
      ))}
    </svg>
  );
}

/* ---------------------------------------------------------------- Ocean Friends: no wings, they float */

/** soft light falling through water: three slanted rays that come and go */
function SeaLight({ c }: { c: string }) {
  return (
    <g opacity="0.9">
      {[[-26, 10, 0], [4, 14, 1.3], [30, 9, 2.4]].map(([x, w, d], k) => (
        <path key={k} d={`M${x} -66 L${x + w} -66 L${x + w * 0.4 - 14} 44 L${x - w * 1.4 - 14} 44 Z`} fill={c} opacity="0">
          <animate attributeName="opacity" values="0;0.16;0" dur="4.2s" begin={`${d}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  );
}

/** a slow figure-of-eight drift, the way things float in water */
export const DRIFT = '0 0;4 -3;0 -6;-4 -3;0 0';

/** Ocean Friends Epics (Tide pool, Sea foam, Lagoon, Sandbar): Luna with her wings folded away, curled up inside a big
 *  wobbling soap-bright bubble that drifts along; light ripples down through the water, a glint slides round the
 *  bubble, little bubbles rise inside and out, and her feet kick. Each one carries a keepsake from the sea. */
function SeaBubble({ s, size = 120, style, className = '', flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const aura = `a${id}`, skin = `s${id}`, rim = `r${id}`, fur = `f${id}`;
  const acc = s.acc;
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id={skin} cx="42%" cy="38%" r="62%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.02" /><stop offset="0.72" stopColor={s.w1} stopOpacity="0.14" /><stop offset="0.92" stopColor={s.w2} stopOpacity="0.38" /><stop offset="1" stopColor="#ffffff" stopOpacity="0.7" /></radialGradient>
        <linearGradient id={rim} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb8e8" /><stop offset="0.35" stopColor="#ffffff" /><stop offset="0.6" stopColor="#8af0ff" /><stop offset="1" stopColor="#fff2a8" /></linearGradient>
        <radialGradient id={fur} cx="50%" cy="30%" r="80%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor={s.body} /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <SeaLight c={s.w1} />
      <g>
        <animateTransform attributeName="transform" type="translate" values={DRIFT} dur={flying ? '2.8s' : '5.2s'} repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-4;4;-4" dur="4s" repeatCount="indefinite" />
          {/* Luna, curled up inside */}
          <g transform="translate(0 4)">
            {/* her little feet, kicking */}
            {[-1, 1].map((d) => (
              <ellipse key={`ft${d}`} cx={d * 5} cy="20" rx="2.6" ry="4" fill={s.body} stroke={s.edge} strokeWidth="0.8">
                <animateTransform attributeName="transform" type="rotate" values={`${d * 10} ${d * 4} 16;${-d * 14} ${d * 4} 16;${d * 10} ${d * 4} 16`} dur="1.1s" begin={`${d * 0.25}s`} repeatCount="indefinite" />
              </ellipse>
            ))}
            <ellipse cx="0" cy="10" rx="8" ry="11" fill={`url(#${fur})`} stroke={s.edge} strokeWidth="0.9" />
            {[6, 11, 16].map((y) => <path key={y} d={`M-6.5 ${y} Q0 ${y + 2} 6.5 ${y}`} stroke={s.edge} strokeWidth="0.6" fill="none" opacity="0.45" />)}
            {/* the fluffy ruff where her wings would be */}
            <path d="M-11 -1 C-13 3 -9 5 -7 4 C-6 7 -2 7 0 5 C2 7 6 7 7 4 C9 5 13 3 11 -1 C6 2 -6 2 -11 -1 Z" fill={s.w1} stroke={s.edge} strokeWidth="0.6" />
            <circle cx="0" cy="-9" r="10.5" fill={`url(#${fur})`} stroke={s.edge} strokeWidth="0.9" />
            {[-1, 1].map((d) => (
              <g key={d} transform={`scale(${d} 1)`}>
                <path d="M3 -18 C6 -26 11 -30 16 -30 C19 -30 19 -26 16 -26" stroke={s.edge} strokeWidth="1.2" fill="none" strokeLinecap="round">
                  <animateTransform attributeName="transform" type="rotate" values="-6 3 -18;6 3 -18;-6 3 -18" dur="2.4s" begin={`${d * 0.4}s`} repeatCount="indefinite" />
                </path>
              </g>
            ))}
            <LunaFace y={-9} w={4.4} eye={s.eye} blush={s.spot === '#ffffff' ? '#ffb3c8' : s.spot} blink={4.6} />
            {/* her arms, holding on */}
            <path d="M-7 6 Q-3 10 -1 8 M7 6 Q3 10 1 8" stroke={s.edge} strokeWidth="1.6" fill="none" strokeLinecap="round" />
            {acc === 'pearl' && (
              <g transform="translate(0 9)">
                <path d="M-6 1 Q0 6 6 1 L4 3.6 Q0 6 -4 3.6 Z" fill="#c8b8e8" stroke={s.edge} strokeWidth="0.5" />
                <circle r="3.4" fill="#ffffff" stroke="#b8c8e8" strokeWidth="0.5" /><circle cx="-1.1" cy="-1.1" r="1" fill="#fff" />
                <circle r="5" fill="#ffffff" opacity="0.25"><animate attributeName="opacity" values="0.1;0.45;0.1" dur="2s" repeatCount="indefinite" /></circle>
              </g>
            )}
            {acc === 'star' && (
              <g transform="translate(7 -19) rotate(15)">
                <animateTransform attributeName="transform" type="rotate" values="10 7 -19;22 7 -19;10 7 -19" dur="2.6s" repeatCount="indefinite" />
                <path d="M0 -6 L1.8 -1.8 L6 -1.4 L2.8 1.4 L3.8 5.6 L0 3.4 L-3.8 5.6 L-2.8 1.4 L-6 -1.4 L-1.8 -1.8 Z" fill="#ff9a7a" stroke="#c8483a" strokeWidth="0.6" strokeLinejoin="round" />
                {[[0, -3], [2.4, 0], [-2.4, 0], [1.4, 2.6], [-1.4, 2.6]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.6" fill="#fff4e8" />)}
              </g>
            )}
            {acc === 'shell' && (
              <g transform="translate(-8 -18) rotate(-20)">
                <path d="M0 4 L-6 -3 Q0 -8 6 -3 Z" fill="#ffe0c8" stroke="#c8906a" strokeWidth="0.6" strokeLinejoin="round" />
                {[-3.6, -1.2, 1.2, 3.6].map((x) => <line key={x} x1="0" y1="4" x2={x} y2="-4.6" stroke="#c8906a" strokeWidth="0.45" />)}
                <rect x="-1.6" y="3" width="3.2" height="1.8" rx="0.6" fill="#5ad0e0" />
              </g>
            )}
            {acc === 'foam' && [[-8, -18], [-4, -21], [0, -22], [4, -21], [8, -18]].map(([x, y], k) => (
              <circle key={`fm${k}`} cx={x} cy={y} r={k % 2 ? 2 : 2.6} fill="#ffffff" fillOpacity="0.5" stroke="#ffffff" strokeWidth="0.6">
                <animate attributeName="r" values={k % 2 ? '1.8;2.4;1.8' : '2.4;3;2.4'} dur={`${1.6 + k * 0.2}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </g>
          {/* tiny bubbles inside, rising off her */}
          {[0, 1, 2].map((k) => (
            <circle key={`ib${k}`} cx={(k - 1) * 9} cy="14" r={0.9 + (k % 2) * 0.5} fill="none" stroke="#ffffff" strokeWidth="0.5" opacity="0">
              <animate attributeName="cy" values="18;-26" dur={`${2.4 + k * 0.5}s`} begin={`${k * 0.7}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0.9;0" dur={`${2.4 + k * 0.5}s`} begin={`${k * 0.7}s`} repeatCount="indefinite" />
            </circle>
          ))}
          {/* the bubble round her: wobbling, bright at the rim, with a glint sliding round */}
          <ellipse cx="0" cy="2" rx="36" ry="36" fill={`url(#${skin})`} stroke={`url(#${rim})`} strokeWidth="1.4">
            <animate attributeName="rx" values="36;38;35;36" dur="2.8s" repeatCount="indefinite" />
            <animate attributeName="ry" values="36;34.5;37.5;36" dur="2.8s" repeatCount="indefinite" />
          </ellipse>
          <path d="M-26 -14 A30 30 0 0 1 -8 -30" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
          <circle cx="-4" cy="-31" r="1.6" fill="#ffffff" opacity="0.85" />
          <path d="M22 26 A30 30 0 0 1 10 34" stroke="#ffffff" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.45" />
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0 0 2" to="360 0 2" dur="7s" repeatCount="indefinite" />
            <path d={R4} transform="translate(36 2) scale(1.3)" fill="#ffffff" />
          </g>
        </g>
      </g>
      <Bubbles n={6} spread={40} y={34} color="#ffffff" />
    </svg>
  );
}

/** Little Whale (Mythical, Ocean Friends): a round blue whale paddling with its flippers, its tail flicking
 *  above its head, a little spout puffing now and then and bubbles rising round it. Its show: it dips, then
 *  blows a great fountain of water that rains down in drops, with a rainbow over it. */
function Whale({ s, size = 120, beat = 0.55, style, className = '', idle = 0, flying }: P & { s: MothSkin }) {
  const id = useId().replace(/:/g, '');
  const fin = `f${id}`, aura = `a${id}`, belly = `b${id}`, hide = `h${id}`;
  const showing = idle > 0;
  const paddle = `${Math.max(1.6, beat * 4)}s`;
  const flipper = <path d="M-22 10 C-30 8 -39 13 -40 21 C-34 25 -26 22 -21 16 Z" fill={`url(#${fin})`} stroke={s.edge} strokeWidth="1.1" strokeLinejoin="round" />;
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={fin} x1="0" y1="0" x2="-1" y2="0.4"><stop offset="0" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={belly} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor="#ffffff" /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id={hide} cx="38%" cy="28%" r="75%"><stop offset="0" stopColor={s.w1} /><stop offset="0.45" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <SeaLight c={s.w1} />
      {/* water rings spreading under it */}
      {[0, 1].map((k) => (
        <ellipse key={`wr${k}`} cx="0" cy="40" rx="16" ry="4" fill="none" stroke={s.w1} strokeWidth="1" opacity="0">
          <animate attributeName="rx" values="16;52" dur="3s" begin={`${k * 1.5}s`} repeatCount="indefinite" />
          <animate attributeName="ry" values="4;12" dur="3s" begin={`${k * 1.5}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0" dur="3s" begin={`${k * 1.5}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
      <StarRing c={s.spot} />
      <g>
      <animateTransform attributeName="transform" type="translate" values={DRIFT} dur={flying ? '2.8s' : '5.6s'} repeatCount="indefinite" />
      <g key={idle}>
        {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 6;0 6;0 -6;0 0;0 0" keyTimes="0;0.15;0.25;0.35;0.5;1" dur="4.6s" fill="freeze" />}
        {/* the tail, flicking above the head */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-10 0 -14;10 0 -14;-10 0 -14" dur="1.8s" repeatCount="indefinite" />
          <path d="M0 -14 C-2 -24 -1 -30 0 -34 C 1 -30 2 -24 0 -14 Z" fill={s.body} stroke={s.edge} strokeWidth="1" />
          <path d="M0 -34 C-6 -42 -18 -44 -24 -38 C-16 -38 -8 -34 0 -30 C 8 -34 16 -38 24 -38 C 18 -44 6 -42 0 -34 Z" fill={s.body} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
        </g>
        {/* little flippers, paddling slowly (no wings: it floats) */}
        {[-1, 1].map((d) => (
          <g key={`fl${d}`} transform={d > 0 ? 'scale(-1 1)' : undefined}>
            <g><animateTransform attributeName="transform" type="rotate" values="-10 -21 13;14 -21 13;-10 -21 13" dur={paddle} begin={`${d * 0.2}s`} repeatCount="indefinite" />{flipper}</g>
          </g>
        ))}
        {/* the body: one round shape with a pale grooved belly */}
        <ellipse cx="0" cy="8" rx="28" ry="26" fill={`url(#${hide})`} stroke={s.edge} strokeWidth="1.1" />
        <path d="M-18 -8 C-12 -16 -2 -18 6 -17" stroke="#ffffff" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.5" />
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
      </g>
      {/* a stream of bubbles from the blowhole */}
      {!showing && [0, 1, 2, 3].map((k) => (
        <circle key={`bs${k}`} cx={(k % 2 ? 2 : -2)} cy="-16" r={1.2 + (k % 2) * 0.8} fill="none" stroke="#ffffff" strokeWidth="0.6" opacity="0">
          <animate attributeName="cy" values="-16;-58" dur="3s" begin={`${k * 0.75}s`} repeatCount="indefinite" />
          <animate attributeName="cx" values={`${k % 2 ? 2 : -2};${k % 2 ? 8 : -8};${k % 2 ? 3 : -3}`} dur="3s" begin={`${k * 0.75}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0" dur="3s" begin={`${k * 0.75}s`} repeatCount="indefinite" />
        </circle>
      ))}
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
  const flutter = `${Math.max(0.22, beat * 0.4)}s`;
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={fin} x1="0" y1="0" x2="-1" y2="0"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={body} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <SeaLight c={s.w1} />
      <StarRing c={s.spot} />
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur="2.4s" repeatCount="indefinite" />
        <g>
          {showing && <animateTransform attributeName="transform" type="rotate" values="0;0;360;360" keyTimes="0;0.1;0.35;1" dur="4.6s" fill="freeze" />}
          <animateTransform attributeName="transform" type="rotate" values="-5;5;-5" dur="3.4s" repeatCount="indefinite" />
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
          {/* a little fin behind the head, fluttering fast (it swims with fins, not wings) */}
          <path d="M-6 -10 C-14 -12 -16 -4 -10 -2 Z" fill={`url(#${fin})`} stroke={s.edge} strokeWidth="0.6" opacity="0.95">
            <animateTransform attributeName="transform" type="skewX" values="-14;14;-14" dur={flutter} repeatCount="indefinite" />
          </path>
          <path d="M-4 -26 C-1 -28 3 -28 6 -26" stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.55" />
          <path d="M-8 -6 C-10 2 -8 10 -4 16" stroke="#ffffff" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.4" />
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
  const kick = `${Math.max(0.7, beat * 1.6)}s`;
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={shell} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="0.5" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
      </defs>
      <circle r={flying ? 72 : 58} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      <SeaLight c={s.w1} />
      <g>
        <animateTransform attributeName="transform" type="translate" values={DRIFT} dur={flying ? '2.6s' : '4.8s'} repeatCount="indefinite" />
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
          {/* little swimmerets under the shell, rippling front to back as it paddles */}
          {[[-6, -6], [-3, 4], [-4, 14], [-9, 21]].map(([x, y], k) => (
            <path key={`sw${k}`} d={`M${x} ${y} q-7 2 -9 7`} stroke={s.w2} strokeWidth="1.6" fill="none" strokeLinecap="round">
              <animateTransform attributeName="transform" type="rotate" values={`-18 ${x} ${y};16 ${x} ${y};-18 ${x} ${y}`} dur={kick} begin={`${-k * 0.12}s`} repeatCount="indefinite" />
            </path>
          ))}
          {[[4, -8], [8, 4], [6, 15], [0, 23]].map(([x, y], k) => <path key={`l${k}`} d={`M${x - 8} ${y} q${8} -3 ${16} 0`} stroke={s.edge} strokeWidth="0.6" fill="none" opacity="0.6" />)}
          <path d="M-8 28 C-16 26 -22 32 -18 38 C-14 36 -12 34 -8 32 C-10 38 -6 42 -2 40 C-2 36 -4 32 -6 30 Z" fill={s.w2} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
          {/* the head */}
          <ellipse cx="-2" cy="-20" rx="10" ry="8" fill={s.body} stroke={s.edge} strokeWidth="0.9" />
          <path d="M6 -24 L16 -30 L10 -22 Z" fill={s.w2} stroke={s.edge} strokeWidth="0.7" />
          <circle cx="-6" cy="-22" r="2.4" fill={s.eye} /><circle cx="2" cy="-22" r="2.4" fill={s.eye} />
          <circle cx="-5.4" cy="-23" r="0.9" fill="#fff" /><circle cx="2.6" cy="-23" r="0.9" fill="#fff" />
          <ellipse cx="-9" cy="-17" rx="2.4" ry="1.4" fill={s.spot} opacity="0.8" /><ellipse cx="5" cy="-17" rx="2.4" ry="1.4" fill={s.spot} opacity="0.8" />
          <path d="M-4 -16 q2 2 4 0" stroke={s.eye} strokeWidth="0.9" fill="none" strokeLinecap="round" />
          <path d="M8 -18 C14 -12 16 -2 14 6" stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.5" />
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
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur="2.6s" repeatCount="indefinite" />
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
            <animateTransform attributeName="transform" type="rotate" values="-16;16;-16" dur="1.8s" repeatCount="indefinite" />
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
