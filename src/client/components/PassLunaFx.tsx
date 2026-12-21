import { useId } from 'react';
import type { TargetAndTransition } from 'framer-motion';
import { itemById, type MothSkin } from '../lib/cosmetics';
import { getPrefs, usePrefs } from '../lib/prefs';
import { useCalm } from '../lib/motion';

/* The battle-pass Lunas in the game: how they look when a guess is wrong, when the clock is nearly out, when the
 * light is lost or time has run out, the way each one flies up, and the dress each one puts on the moon. */

/** What Luna is feeling in the game. `miss`: a guess was not in the files. `hurry`: the last seconds of the clock.
 *  `lost`: every try is used up. `late`: the clock ran out. */
export type LunaMood = 'miss' | 'hurry' | 'lost' | 'late';
/** the skins that have moods, a flight and a moon of their own */
export const PASS_FX = new Set(['thief', 'kitsune', 'token', 'robo']);
export const hasPassFx = (s?: MothSkin) => !!s?.fx && PASS_FX.has(s.fx);
/** every skin that pulls faces in the game and dresses the moon: the pass skins and the Sky Voyage and Dandelion Breeze
 *  Mythicals (those draw their own marks and their own flight) */
export const MOOD_FX = new Set([...PASS_FX, 'balloon', 'kite', 'dandelion', 'humming', 'drake']);
/** which moon dress and moods a skin has: its own shape for the Strawberry Drake (its fx stays 'xmas' for Silent Night) */
/** How a skin with its own flight lifts off, over `d` seconds, for framer-motion: the thief swings up on her
 *  line, the fox surges straight up, the coin bounces up a step at a time, the robot shudders at lift-off, the
 *  balloon sways up, the kite swoops, the dandelion drifts and the hummingbird darts. Null for every other skin.
 *  The game alone and the room with friends both use it, so a skin flies the same way in each. */
export function liftOff(s: MothSkin | undefined, d: number): TargetAndTransition | null {
  switch (s?.fx) {
    case 'thief': return { x: [0, -26, 22, -12, 0], rotate: [0, -20, 18, -8, 0], transition: { duration: d, ease: 'easeInOut' } };
    case 'kitsune': return { y: [0, 8, -16, -6, -12, 0], scale: [1, 0.94, 1.07, 1, 1.03, 1], transition: { duration: d, ease: 'easeOut', times: [0, 0.12, 0.35, 0.6, 0.8, 1] } };
    case 'token': return { y: [0, 10, -14, 4, -10, 2, 0], scale: [1, 1.1, 0.92, 1.06, 0.95, 1, 1], transition: { duration: d, ease: 'easeOut' } };
    case 'robo': return { x: [0, -2, 2, -2, 2, 0, 0], scale: [1, 0.94, 1.08, 1, 1, 1, 1], transition: { duration: d, times: [0, 0.05, 0.1, 0.15, 0.2, 0.3, 1] } };
    case 'balloon': return { y: [0, 4, -6, -10, -4, 0], rotate: [0, -3, 3, -2, 1, 0], transition: { duration: d, ease: 'easeInOut' } };
    case 'kite': return { x: [0, -20, 16, -8, 0], rotate: [0, -18, 14, -5, 0], transition: { duration: d, ease: 'easeInOut' } };
    case 'dandelion': return { x: [0, 10, -8, 6, 0], rotate: [0, 6, -5, 3, 0], transition: { duration: d, ease: 'easeInOut' } };
    case 'humming': return { y: [0, -10, -4, -14, -6, 0], x: [0, 4, -2, 3, 0, 0], transition: { duration: d, ease: 'easeOut' } };
    default: return null;
  }
}
export const moodKey = (s?: MothSkin) => (s?.shape === 'drake' ? 'drake' : s?.fx);
export const hasMoodFx = (s?: MothSkin) => { const k = moodKey(s); return !!k && MOOD_FX.has(k); };

const MONO = 'ui-monospace, Menlo, monospace';
const DROP = 'M0 -4 C2 -1 3 1 3 2.4 A3 3 0 0 1 -3 2.4 C-3 1 -2 -1 0 -4 Z';

/** a sweat drop sliding off and fading, over and over */
export function Sweat({ x, y, d = 0 }: { x: number; y: number; d?: number }) {
  return (
    <path d={DROP} fill="#bfe8ff" stroke="#3a7ab0" strokeWidth="0.6" opacity="0">
      <animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x + 1} ${y + 9}`} dur="0.9s" begin={`${d}s`} repeatCount="indefinite" additive="replace" />
      <animate attributeName="opacity" values="0;1;0" dur="0.9s" begin={`${d}s`} repeatCount="indefinite" />
    </path>
  );
}
/** a little grey cloud raining on her */
export function RainCloud({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <animateTransform attributeName="transform" type="translate" values={`${x} ${y - 10};${x} ${y};${x - 2} ${y};${x} ${y}`} keyTimes="0;0.15;0.6;1" dur="3s" fill="freeze" />
      {[[0, 0, 7], [-7, 2, 5], [7, 2, 5.4], [-3, -4, 5]].map(([cx, cy, r], k) => <circle key={k} cx={cx} cy={cy} r={r} fill="#8a90a8" stroke="#4a5068" strokeWidth="0.6" />)}
      <rect x="-12" y="2" width="24" height="5" rx="2.5" fill="#8a90a8" />
      {[-7, -2, 3, 8].map((dx, k) => (
        <line key={k} x1={dx} y1="9" x2={dx - 1} y2="14" stroke="#9fd0ff" strokeWidth="1.2" strokeLinecap="round">
          <animateTransform attributeName="transform" type="translate" values="0 0;-1 10" dur="0.6s" begin={`${-k * 0.15}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur="0.6s" begin={`${-k * 0.15}s`} repeatCount="indefinite" />
        </line>
      ))}
    </g>
  );
}
/** stars circling her head when she is dazed */
export function Dizzy({ x, y, c = '#ffe45e' }: { x: number; y: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 1, 2].map((k) => (
        <path key={k} d="M0 -3 L0.9 -0.9 L3 0 L0.9 0.9 L0 3 L-0.9 0.9 L-3 0 L-0.9 -0.9 Z" fill={c}>
          <animateMotion path="M-16 0 A16 5 0 1 0 16 0 A16 5 0 1 0 -16 0" dur="1.4s" begin={`${-k * 0.466}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  );
}
/** a word in chunky arcade letters, popping in and blinking */
function ArcadeWord({ x, y, text, fill = '#ffe45e', size = 9 }: { x: number; y: number; text: string; fill?: string; size?: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontFamily={MONO} fontWeight="900" fontSize={size} letterSpacing="0.6" fill={fill} stroke="#1a0838" strokeWidth="2.6" paintOrder="stroke">
      {text}
      <animate attributeName="opacity" values="1;1;0;1" keyTimes="0;0.6;0.62;1" dur="0.8s" repeatCount="indefinite" calcMode="discrete" />
      <animateTransform attributeName="transform" type="translate" values={`0 6;0 0`} dur="0.25s" fill="freeze" />
    </text>
  );
}

/** The marks over her head for a mood: drawn inside her own drawing, so they bob with her. `x`, `y` is the top of her head. */
export function MoodEmote({ fx, mood, x = 0, y }: { fx?: string; mood?: LunaMood; x?: number; y: number }) {
  if (!mood || !fx) return null;
  if (mood === 'hurry') return <g key="hurry"><Sweat x={x - 18} y={y + 12} /><Sweat x={x + 19} y={y + 8} d={0.45} /></g>;
  if (fx === 'thief') {
    if (mood === 'miss') return (
      <g key="miss" transform={`translate(${x + 18} ${y - 2})`}>
        <animateTransform attributeName="transform" type="scale" values="0.2;1.3;1" dur="0.3s" fill="freeze" additive="sum" />
        <path d="M0 -12 L3 -4 L11 -6 L5 0 L10 7 L2 4 L0 12 L-2 4 L-10 7 L-5 0 L-11 -6 L-3 -4 Z" fill="#ffe45e" stroke="#c0102c" strokeWidth="1" />
        <text y="4" textAnchor="middle" fontFamily={MONO} fontWeight="900" fontSize="11" fill="#c0102c">!</text>
      </g>
    );
    if (mood === 'lost') return <g key="lost"><RainCloud x={x} y={y - 12} /></g>;
    return (
      <g key="late">
        {/* caught: the police lights flash red and blue on both sides, and BUSTED */}
        {[-1, 1].map((d) => (
          <circle key={d} cx={x + d * 30} cy={y + 20} r="22" fill={d < 0 ? '#ff2a4a' : '#2a6aff'} opacity="0">
            <animate attributeName="opacity" values="0.45;0;0.45" dur="0.6s" begin={d < 0 ? '0s' : '0.3s'} repeatCount="indefinite" calcMode="discrete" />
          </circle>
        ))}
        <g transform={`rotate(-8 ${x} ${y - 12})`}><ArcadeWord x={x} y={y - 10} text="BUSTED!" fill="#ff5a6a" size={11} /></g>
      </g>
    );
  }
  if (fx === 'kitsune') {
    if (mood === 'miss') return (
      <g key="miss">
        {/* a foxfire going out in a puff of smoke */}
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={x + 20} cy={y + 6} r="3" fill="#b8c4dc" opacity="0">
            <animate attributeName="opacity" values="0;0.8;0" dur="1.2s" begin={`${k * 0.15}s`} fill="freeze" />
            <animate attributeName="r" values="2;6" dur="1.2s" begin={`${k * 0.15}s`} fill="freeze" />
            <animateTransform attributeName="transform" type="translate" values={`0 0;${k * 3 - 3} -14`} dur="1.2s" begin={`${k * 0.15}s`} fill="freeze" />
          </circle>
        ))}
        <path d={`M${x + 20} ${y + 8} c-3 -4 2 -6 0 -10 c4 3 4 7 0 10 Z`} fill="#7ab8ff">
          <animate attributeName="opacity" values="1;0" dur="0.5s" fill="freeze" />
        </path>
        <Sweat x={x - 17} y={y + 12} />
      </g>
    );
    if (mood === 'lost') return (
      <g key="lost">
        <RainCloud x={x} y={y - 16} />
        {/* blossom petals falling past her */}
        {[[-22, 0], [16, 0.7], [26, 1.4]].map(([dx, d], k) => (
          <path key={k} d="M0 -2.4 C2 -2.4 2.6 0 0 2.6 C-2.6 0 -2 -2.4 0 -2.4 Z" fill="#ffc8dc" opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`${x + dx} ${y};${x + dx - 6} ${y + 50}`} dur="2.2s" begin={`${d}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.2s" begin={`${d}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
    );
    return (
      <g key="late">
        <Dizzy x={x} y={y - 4} c="#9ff0ff" />
        {/* the hourglass, run dry */}
        <g transform={`translate(${x + 22} ${y - 6})`}>
          <animateTransform attributeName="transform" type="rotate" values="0;0;180" keyTimes="0;0.5;1" dur="1s" fill="freeze" additive="sum" />
          <path d="M-5 -8 H5 M-5 8 H5 M-4 -8 C-4 -2 0 -1 0 0 C0 1 -4 2 -4 8 M4 -8 C4 -2 0 -1 0 0 C0 1 4 2 4 8" stroke="#e8c27a" strokeWidth="1.2" fill="none" />
          <path d="M-3.4 7.4 Q0 3 3.4 7.4 Z" fill="#ffd27a" />
        </g>
      </g>
    );
  }
  if (fx === 'token') {
    if (mood === 'miss') return <g key="miss"><ArcadeWord x={x} y={y - 6} text="MISS" fill="#ff5ea8" /></g>;
    if (mood === 'lost') return <g key="lost"><ArcadeWord x={x} y={y - 8} text="GAME OVER" fill="#ff3a6a" size={10} /></g>;
    return (
      <g key="late">
        <ArcadeWord x={x} y={y - 8} text="TIME UP" fill="#5ef2ff" size={10} />
        <g transform={`translate(${x + 30} ${y + 4})`} shapeRendering="crispEdges">
          {['xxxxx', '.xyx.', '..x..', '.x.x.', 'xyyyx'].flatMap((row, r) => [...row].map((c, k) => (c === '.' ? null : <rect key={`${r}${k}`} x={(k - 2.5) * 2.4} y={(r - 2.5) * 2.4} width="2.4" height="2.4" fill={c === 'y' ? '#ffd84a' : '#ffffff'} />)))}
        </g>
      </g>
    );
  }
  if (fx === 'robo') {
    if (mood === 'miss') return (
      <g key="miss">
        {/* sparks off the antenna tips */}
        {[[-14, -60], [14, -52]].map(([sx, sy], k) => (
          <path key={k} d={`M${sx} ${sy} l3 -4 l-2 0 l3 -5 M${sx} ${sy} l-4 -2 l1 -1.6 l-4 -2`} stroke="#ffe45e" strokeWidth="1.2" fill="none" strokeLinecap="round">
            <animate attributeName="opacity" values="1;0;1;0" dur="0.5s" repeatCount="2" fill="freeze" />
          </path>
        ))}
      </g>
    );
    if (mood === 'lost') return (
      <g key="lost">
        {[0, 1, 2, 3].map((k) => (
          <circle key={k} cx={x + 12} cy={y + 2} r="3" fill="#5a5a6a" opacity="0">
            <animate attributeName="opacity" values="0;0.75;0" dur="1.8s" begin={`${k * 0.45}s`} repeatCount="indefinite" />
            <animate attributeName="r" values="2.4;7" dur="1.8s" begin={`${k * 0.45}s`} repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="translate" values="0 0;6 -22" dur="1.8s" begin={`${k * 0.45}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    );
    return (
      <g key="late" transform={`translate(${x + 26} ${y - 2})`}>
        {/* the battery, empty and blinking */}
        <rect x="-8" y="-4.5" width="15" height="9" rx="1.4" fill="#1a0838" stroke="#ffffff" strokeWidth="1" />
        <rect x="7" y="-2" width="2" height="4" fill="#ffffff" />
        <rect x="-6.6" y="-3" width="2.6" height="6" fill="#ff3a4a"><animate attributeName="opacity" values="1;0;1" dur="0.7s" repeatCount="indefinite" calcMode="discrete" /></rect>
      </g>
    );
  }
  return null;
}

/** The way each one flies up, drawn behind her while she climbs. */
export function PassAscent({ fx, s }: { fx?: string; s: MothSkin }) {
  const lines = (
    <g key="lines" stroke="#ffffff" strokeLinecap="round">
      {[-48, -30, -14, 18, 34, 50].map((lx, k) => (
        <line key={k} x1={lx} x2={lx} y1="-40" y2="-20" strokeWidth={k % 2 ? 1 : 1.6} opacity="0">
          <animateTransform attributeName="transform" type="translate" values="0 -30;0 90" dur={`${0.5 + (k % 3) * 0.12}s`} begin={`${-k * 0.13}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.55;0" dur={`${0.5 + (k % 3) * 0.12}s`} begin={`${-k * 0.13}s`} repeatCount="indefinite" />
        </line>
      ))}
    </g>
  );
  if (fx === 'thief') return (
    <g>
      {lines}
      {/* gems spilling out of the sack as she goes */}
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d="M0 -3 L2.6 0 L0 3 L-2.6 0 Z" fill={k % 2 ? '#9fd8ff' : '#ffe9a8'} stroke="#ffffff" strokeWidth="0.4" opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${10 + k * 4} 10;${4 + k * 8} 64`} dur="0.9s" begin={`${-k * 0.22}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur="0.9s" begin={`${-k * 0.22}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  );
  if (fx === 'kitsune') return (
    <g>
      {lines}
      {/* foxfires winding up round her in a spiral */}
      {Array.from({ length: 9 }, (_, k) => (
        <g key={k} opacity="0">
          <animate attributeName="opacity" values="0;1;0" dur="1.2s" begin={`${-k * 0.133}s`} repeatCount="indefinite" />
          <animateMotion path="M-34 60 C-34 30 34 30 34 0 C34 -30 -34 -30 -34 -60" dur="1.2s" begin={`${-k * 0.133}s`} repeatCount="indefinite" />
          <path d="M0 -6 C3 -2 4 1 0 4 C-4 1 -3 -2 0 -6 Z" fill={k % 2 ? s.w2 : '#bfe6ff'} />
          <circle r="1.4" cy="1" fill="#ffffff" />
        </g>
      ))}
    </g>
  );
  if (fx === 'token') return (
    <g shapeRendering="crispEdges">
      {lines}
      {/* a fountain of coins and score pops falling away under her */}
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k} opacity="0">
          <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.7;1" dur="0.9s" begin={`${-k * 0.18}s`} repeatCount="indefinite" calcMode="discrete" />
          <animateTransform attributeName="transform" type="translate" values={`${(k - 2) * 8} 30;${(k - 2) * 18} 70`} dur="0.9s" begin={`${-k * 0.18}s`} repeatCount="indefinite" />
          <rect x="-3" y="-4" width="6" height="8" fill="#c98a10" /><rect x="-4" y="-3" width="8" height="6" fill="#c98a10" /><rect x="-2" y="-3" width="4" height="6" fill="#ffd84a" />
        </g>
      ))}
      <text x="30" y="-30" textAnchor="middle" fontFamily={MONO} fontWeight="900" fontSize="9" fill="#ffe45e" stroke="#1a0838" strokeWidth="2.4" paintOrder="stroke">
        <animateTransform attributeName="transform" type="translate" values="0 10;0 -6" dur="0.8s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0" dur="0.8s" repeatCount="indefinite" />+100
      </text>
    </g>
  );
  if (fx === 'robo') return (
    <g>
      {lines}
      {/* afterburner rings dropping away from her jet */}
      {[0, 1, 2].map((k) => (
        <ellipse key={k} cx="0" cy="40" rx="6" ry="2" fill="none" stroke={k % 2 ? s.w1 : s.w2} strokeWidth="1.4" opacity="0">
          <animate attributeName="cy" values="40;72" dur="0.7s" begin={`${-k * 0.23}s`} repeatCount="indefinite" />
          <animate attributeName="rx" values="5;18" dur="0.7s" begin={`${-k * 0.23}s`} repeatCount="indefinite" />
          <animate attributeName="ry" values="1.6;5" dur="0.7s" begin={`${-k * 0.23}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur="0.7s" begin={`${-k * 0.23}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
    </g>
  );
  return null;
}

/** The moon she flies to, dressed for the skin she wears. */
export function PassMoonDress({ size }: { size: number }) {
  usePrefs();
  const calm = useCalm();
  const fx = moodKey(itemById(getPrefs().lunaSkin)?.moth);
  if (!fx || !MOOD_FX.has(fx)) return null;
  return <PassMoonArt fx={fx} size={size} calm={calm} />;
}
export function PassMoonArt({ fx, size, calm }: { fx: string; size: number; calm?: boolean }) {
  const disc = `pm${useId().replace(/:/g, '')}`;
  const spin = (dur: string) => (calm ? null : <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur={dur} repeatCount="indefinite" />);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0" data-moon-dress={fx}>
      <svg viewBox="-30 -30 160 160" className="absolute overflow-visible" style={{ left: -size * 0.3, top: -size * 0.3, width: size * 1.6, height: size * 1.6 }}>
        {fx === 'thief' && (
          <>
            {/* the moon is the vault: a dial turning on it, two searchlights sweeping past */}
            {[-1, 1].map((d) => (
              <path key={d} d={`M${50 + d * 70} 150 L${50 + d * 58} -20 L${50 + d * 78} -20 Z`} fill="#eaf4ff" opacity="0.12">
                {!calm && <animateTransform attributeName="transform" type="rotate" values={`${d * -10} ${50 + d * 70} 150;${d * 14} ${50 + d * 70} 150;${d * -10} ${50 + d * 70} 150`} dur={d < 0 ? '7s' : '9s'} repeatCount="indefinite" />}
              </path>
            ))}
            <g opacity="0.75">
              {spin('30s')}
              <circle cx="50" cy="50" r="30" fill="none" stroke="#1c2a55" strokeWidth="2.4" opacity="0.5" />
              {Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2; return <line key={k} x1={50 + Math.cos(a) * 26} y1={50 + Math.sin(a) * 26} x2={50 + Math.cos(a) * (k % 3 ? 29 : 31)} y2={50 + Math.sin(a) * (k % 3 ? 29 : 31)} stroke="#1c2a55" strokeWidth="1" opacity="0.6" />; })}
              {[0, 1, 2, 3].map((k) => <rect key={k} x="48" y="16" width="4" height="12" rx="1.6" fill="#c9a24e" transform={`rotate(${k * 90} 50 50)`} />)}
              <circle cx="50" cy="50" r="6" fill="#c9a24e" stroke="#7a5a20" strokeWidth="1" />
            </g>
            <circle cx="50" cy="50" r="53" fill="none" stroke="#ff2a4a" strokeWidth="0.6" strokeDasharray="3 5" opacity="0.6">{spin('18s')}</circle>
          </>
        )}
        {fx === 'kitsune' && (
          <>
            {/* a torii gate standing before the moon, foxfires circling it */}
            <g fill="#c8102e" stroke="#5a0010" strokeWidth="0.8">
              <path d="M4 34 Q50 26 96 34 L95 39 Q50 32 5 39 Z" fill="#1a1a1a" />
              <rect x="10" y="44" width="80" height="4" />
              <rect x="22" y="38" width="6" height="66" />
              <rect x="72" y="38" width="6" height="66" />
              <rect x="47" y="38" width="6" height="7" />
            </g>
            {Array.from({ length: 6 }, (_, k) => (
              <g key={k} transform={calm ? `translate(${(50 + Math.sin((k / 6) * Math.PI * 2) * 56).toFixed(1)} ${(50 - Math.cos((k / 6) * Math.PI * 2) * 56).toFixed(1)})` : undefined}>
                {!calm && <animateMotion path="M50 -6 A56 56 0 1 1 49.9 -6" dur="10s" begin={`${-k * 1.66}s`} repeatCount="indefinite" />}
                <path d="M0 -7 C4 -2 5 2 0 5 C-5 2 -4 -2 0 -7 Z" fill="#7ab8ff" opacity="0.9" />
                <circle r="1.6" cy="1" fill="#ffffff" />
              </g>
            ))}
          </>
        )}
        {fx === 'token' && (
          <g shapeRendering="crispEdges">
            {/* a pixel rim of chasing lights, and INSERT COIN under the moon */}
            {Array.from({ length: 28 }, (_, k) => {
              const a = (k / 28) * Math.PI * 2;
              return (
                <rect key={k} x={50 + Math.cos(a) * 56 - 2.5} y={50 + Math.sin(a) * 56 - 2.5} width="5" height="5" fill={k % 2 ? '#5ef2ff' : '#ff5ea8'} opacity="0.35">
                  {!calm && <animate attributeName="opacity" values="0.35;1;0.35" dur="1.6s" begin={`${-(k / 28) * 1.6}s`} repeatCount="indefinite" calcMode="discrete" />}
                </rect>
              );
            })}
            <text x="50" y="122" textAnchor="middle" fontFamily={MONO} fontWeight="900" fontSize="10" letterSpacing="1" fill="#ffe45e" stroke="#1a0838" strokeWidth="2.4" paintOrder="stroke">
              {!calm && <animate attributeName="opacity" values="1;0" dur="1.1s" repeatCount="indefinite" calcMode="discrete" />}INSERT COIN
            </text>
          </g>
        )}
        {(fx === 'balloon' || fx === 'kite') && (
          <>
            {/* clouds sailing across the face of the moon, and a little flock of birds going by */}
            {[[78, 0, 1.2], [96, 9, 0.9], [62, 17, 0.8]].map(([y, d, sc], k) => (
              <g key={k} opacity="0.85" transform={calm ? `translate(${28 + k * 26} 0)` : undefined}>
                {!calm && <animateTransform attributeName="transform" type="translate" values="-60 0;160 0" dur="26s" begin={`${-d}s`} repeatCount="indefinite" />}
                <path d={`M${-16 * sc} ${y} a${6 * sc} ${6 * sc} 0 0 1 ${3 * sc} ${-10 * sc} a${8 * sc} ${8 * sc} 0 0 1 ${13 * sc} ${-4 * sc} a${7 * sc} ${7 * sc} 0 0 1 ${12 * sc} ${4 * sc} a${6 * sc} ${6 * sc} 0 0 1 ${4 * sc} ${10 * sc} z`} fill="#ffffff" />
              </g>
            ))}
            <g stroke="#2a3a6a" strokeWidth="1.3" fill="none" strokeLinecap="round" transform={calm ? 'translate(86 6)' : undefined}>
              {!calm && <animateTransform attributeName="transform" type="translate" values="150 10;-50 -10" dur="16s" repeatCount="indefinite" />}
              {[[0, 0], [9, 5], [18, 1], [6, -6]].map(([x, y], k) => (
                <path key={k} d={`M${x - 4} ${y} q2 -3 4 0 q2 -3 4 0`}>
                  {!calm && <animate attributeName="d" values={`M${x - 4} ${y} q2 -3 4 0 q2 -3 4 0;M${x - 4} ${y} q2 2 4 0 q2 2 4 0;M${x - 4} ${y} q2 -3 4 0 q2 -3 4 0`} dur="0.6s" begin={`${k * 0.15}s`} repeatCount="indefinite" />}
                </path>
              ))}
            </g>
          </>
        )}
        {(fx === 'dandelion' || fx === 'humming') && (
          <>
            {/* a ring of little spring flowers round the moon, and dandelion seeds drifting past */}
            {Array.from({ length: 12 }, (_, k) => {
              const a = (k / 12) * Math.PI * 2;
              const x = 50 + Math.cos(a) * 54, y = 50 + Math.sin(a) * 54;
              const c = ['#ffb3c8', '#fff4b0', '#d8c0ff'][k % 3];
              return (
                <g key={k} transform={`translate(${x} ${y})`}>
                  {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-3" rx="2.2" ry="3.2" fill={c} transform={`rotate(${r})`} />)}
                  <circle r="1.6" fill="#ffd24a" />
                  <path d="M3 4 q5 2 6 -2 q-4 -2 -6 2 Z" fill="#7ac86a" transform={`rotate(${(a * 180) / Math.PI})`} />
                </g>
              );
            })}
            {[0, 1, 2].map((k) => (
              <g key={`sd${k}`} stroke="#ffffff" strokeWidth="0.6" opacity="0.8" transform={calm ? `translate(${8 + k * 42} ${92 - k * 34})` : undefined}>
                {!calm && <animateTransform attributeName="transform" type="translate" values={`-20 ${100 - k * 30};130 ${60 - k * 30}`} dur={`${12 + k * 3}s`} begin={`${-k * 4}s`} repeatCount="indefinite" />}
                {[-50, -25, 0, 25, 50].map((r) => <line key={r} x1="0" y1="0" x2="0" y2="-5" transform={`rotate(${r})`} />)}
                <line x1="0" y1="0" x2="0" y2="7" />
              </g>
            ))}
          </>
        )}
        {fx === 'drake' && (
          <>
            {/* a wreath round the moon: little strawberries between holly leaves, and snow falling past */}
            {Array.from({ length: 10 }, (_, k) => {
              const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
              const x = 50 + Math.cos(a) * 55, y = 50 + Math.sin(a) * 55;
              return k % 2 ? (
                <g key={k} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI + 90).toFixed(0)})`}>
                  <path d="M-7 0 l3 -3 l1 2 l3 -2 l0 3 l3 -1 l-1 3 l3 1 l-3 1 l1 3 l-3 -1 l0 3 l-3 -2 l-1 2 l-3 -3 Z" fill="#1f7a3a" stroke="#0f4a22" strokeWidth="0.6" />
                  <circle r="1.8" fill="#e0142c" />
                </g>
              ) : (
                <g key={k} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                  <path d="M0 -4 C5 -4 6 0 5 2 C4 5 1 7 0 8 C-1 7 -4 5 -5 2 C-6 0 -5 -4 0 -4 Z" fill="#e8243c" stroke="#7a0818" strokeWidth="0.6" />
                  {[[-2, 0], [2, 0], [0, 3], [-1.6, 4.6], [1.6, 4.6]].map(([sx, sy], j) => <circle key={j} cx={sx} cy={sy} r="0.6" fill="#fff2b0" />)}
                  <path d="M-4 -4 l2 -2 l2 1.4 l2 -1.4 l2 2 Z" fill="#2fa85a" />
                </g>
              );
            })}
            {[0, 1, 2, 3, 4].map((k) => (
              <circle key={`sn${k}`} cx={6 + k * 22} r={k % 2 ? 1.4 : 2} fill="#ffffff" opacity="0.8" cy={calm ? 20 + k * 15 : undefined}>
                {!calm && <animate attributeName="cy" values="-24;124" dur={`${7 + k}s`} begin={`${-k * 1.7}s`} repeatCount="indefinite" />}
              </circle>
            ))}
          </>
        )}
        {fx === 'robo' && (
          <>
            {/* the moon turns into a synthwave sun: dark stripes across its lower half, a neon grid under it */}
            <defs><clipPath id={disc}><circle cx="50" cy="50" r="50" /></clipPath></defs>
            <g clipPath={`url(#${disc})`}>{[0, 1, 2, 3, 4].map((k) => <rect key={k} x="0" y={58 + k * 8} width="100" height={1.6 + k * 1.2} fill="#120428" opacity="0.85" />)}</g>
            <g stroke="#ff3fd0" strokeWidth="0.8" opacity="0.8">
              <line x1="-30" y1="104" x2="130" y2="104" stroke="#4af0ff" strokeWidth="1.2" />
              {Array.from({ length: 9 }, (_, k) => <line key={k} x1={50 + (k - 4) * 6} y1="104" x2={50 + (k - 4) * 22} y2="130" />)}
              {[0, 1, 2].map((k) => (
                <line key={`h${k}`} x1="-30" x2="130" y1="104" y2="104">
                  {!calm && <animateTransform attributeName="transform" type="translate" values="0 0;0 26" dur="1.8s" begin={`${-k * 0.6}s`} repeatCount="indefinite" />}
                </line>
              ))}
            </g>
          </>
        )}
      </svg>
    </div>
  );
}

/** One eye drawn for a mood, in place of the usual eye: `>` or `<` squeezed shut for a miss, a closed sad curve with
 *  a tear for lost, a spinning spiral for late. `side` is -1 for her left eye (on the viewer's left). */
export function MoodEye({ x, y, r = 3, side, mood, ink }: { x: number; y: number; r?: number; side: -1 | 1; mood: LunaMood; ink: string }) {
  if (mood === 'miss') {
    const d = -side; // her left eye points right: >
    return <path d={`M${x - d * r} ${y - r * 0.8} L${x + d * r * 0.7} ${y} L${x - d * r} ${y + r * 0.8}`} stroke={ink} strokeWidth={r * 0.45} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  }
  if (mood === 'lost') return (
    <g>
      <path d={`M${x - r} ${y - r * 0.2} Q${x} ${y + r * 0.9} ${x + r} ${y - r * 0.2}`} stroke={ink} strokeWidth={r * 0.4} fill="none" strokeLinecap="round" />
      <path d="M0 -1.6 C1 -0.4 1.4 0.4 1.4 1 A1.4 1.4 0 0 1 -1.4 1 C-1.4 0.4 -1 -0.4 0 -1.6 Z" fill="#9fd8ff" stroke="#3a7ab0" strokeWidth="0.3" opacity="0">
        <animateTransform attributeName="transform" type="translate" values={`${x + side * r * 0.6} ${y + r};${x + side * r * 0.8} ${y + r * 4}`} dur="1.1s" begin={side < 0 ? '0s' : '0.55s'} repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.7;1" dur="1.1s" begin={side < 0 ? '0s' : '0.55s'} repeatCount="indefinite" />
      </path>
    </g>
  );
  if (mood === 'late') {
    const k = r / 3;
    return (
      <g transform={`translate(${x} ${y})`}>
        <g>
          <animateTransform attributeName="transform" type="rotate" from={side < 0 ? '0' : '360'} to={side < 0 ? '360' : '0'} dur="0.9s" repeatCount="indefinite" />
          <path d={`M0 0 A${0.8 * k} ${0.8 * k} 0 0 1 ${1.6 * k} 0 A${1.6 * k} ${1.6 * k} 0 0 1 ${-1.6 * k} 0 A${2.4 * k} ${2.4 * k} 0 0 1 ${3.2 * k} 0`} stroke={ink} strokeWidth={0.8 * k} fill="none" strokeLinecap="round" />
        </g>
      </g>
    );
  }
  return null;
}
/** Her mouth for a mood: a wobbly line for a miss, a frown for lost, a little round "oh" for late. */
export function MoodMouth({ x = 0, y, w = 3.2, mood, ink }: { x?: number; y: number; w?: number; mood: LunaMood; ink: string }) {
  if (mood === 'miss') return <path d={`M${x - w} ${y} Q${x - w / 2} ${y - 1.4} ${x} ${y} Q${x + w / 2} ${y + 1.4} ${x + w} ${y}`} stroke={ink} strokeWidth="0.9" fill="none" strokeLinecap="round" />;
  if (mood === 'lost') return <path d={`M${x - w} ${y + 1} Q${x} ${y - 1.6} ${x + w} ${y + 1}`} stroke={ink} strokeWidth="0.9" fill="none" strokeLinecap="round" />;
  if (mood === 'late') return <ellipse cx={x} cy={y} rx={w * 0.45} ry={w * 0.6} fill={ink} />;
  return null;
}
