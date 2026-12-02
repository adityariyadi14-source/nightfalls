import { consOf, consTheme, itemById } from '../lib/cosmetics';
import { useCalm } from '../lib/motion';
import { Charm, ConsAura } from './ConsAura';

/*
 * Constellations on Luna. The standard Legendaries and Mythicals wear the usual calm aura with their own charm
 * (a star for Gilded, a skull for Death's-head, a flame for Phoenix...). The two limited skins get a show of their own:
 *
 *  Night owl (Mythical)                               Lantern firefly (Legendary)
 *  C1 moonlight breathing round her                   C1 a warm summer-night glow
 *  C2 a feather circling                              C2 a firefly circling, blinking as it goes
 *  C3 a crescent moon rising behind, a moonlit ring   C3 a ring of paper lanterns, swaying
 *  C4 a second feather                                C4 three fireflies wandering about her
 *  C5 an owl drawn in stars behind her                C5 a swarm, blinking out of step
 *  C6 a third feather, feathers drifting down,        C6 sky lanterns floating up past her,
 *     and the star-owl's eyes opening now and then       and a golden shimmer
 * All SVG + SMIL, centred on Luna; the box is the size she is drawn at.
 */
export function LunaCons({ id, size }: { id?: string | null; size: number }) {
  const def = itemById(id);
  const calm = useCalm();
  if (!def?.moth) return null;
  const lv = consOf(def.id);
  if (!lv) return null;
  if (def.id === 'moth-owl' && !calm) return <OwlCons lv={lv} size={size} />;
  if (def.id === 'moth-firefly' && !calm) return <FireflyCons lv={lv} size={size} />;
  const th = consTheme(def);
  return <span className="pointer-events-none absolute inset-[16%]"><ConsAura level={lv} size={size * 0.68} color={th.color} charm={th.charm} /></span>;
}

const box = (size: number) => ({ left: -size * 0.25, top: -size * 0.25, width: size * 1.5, height: size * 1.5 });
const orbit = (dur: number, begin: number, reverse = false) => (
  <animateTransform attributeName="transform" type="rotate" from={reverse ? '360' : '0'} to={reverse ? '0' : '360'} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
);

/** The star-owl: ear tufts, head, eyes, wings and tail joined up like a constellation. */
const OWL_STARS: [number, number][] = [[-26, -44], [-16, -30], [0, -34], [16, -30], [26, -44], [-30, -8], [30, -8], [-22, 22], [22, 22], [0, 40], [-12, -16], [12, -16]];
const OWL_LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [3, 6], [5, 7], [6, 8], [7, 9], [8, 9]];

function OwlCons({ lv, size }: { lv: number; size: number }) {
  const C = '#9fc2ff';
  const feathers = lv >= 6 ? 3 : lv >= 4 ? 2 : lv >= 2 ? 1 : 0;
  return (
    <svg aria-hidden viewBox="-75 -75 150 150" className="pointer-events-none absolute overflow-visible" style={box(size)}>
      <defs>
        <radialGradient id="owlc-glow"><stop offset="0.3" stopColor={C} stopOpacity="0.5" /><stop offset="1" stopColor={C} stopOpacity="0" /></radialGradient>
        <radialGradient id="owlc-moon" cx="40%" cy="40%" r="60%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c9d8ff" /></radialGradient>
      </defs>
      {/* C1: moonlight breathing */}
      <circle r="58" fill="url(#owlc-glow)"><animate attributeName="r" values="50;62;50" dur="4s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.6;1;0.6" dur="4s" repeatCount="indefinite" /></circle>
      {/* C5: an owl drawn in stars behind her, lines tracing themselves */}
      {lv >= 5 && (
        <g opacity="0.85">
          {OWL_LINES.map(([a, b], k) => (
            <line key={k} x1={OWL_STARS[a][0] * 1.5} y1={OWL_STARS[a][1] * 1.5} x2={OWL_STARS[b][0] * 1.5} y2={OWL_STARS[b][1] * 1.5} stroke={C} strokeWidth="1.3" strokeDasharray="60" strokeDashoffset="60" opacity="0.95" style={{ filter: `drop-shadow(0 0 2px ${C})` }}>
              <animate attributeName="stroke-dashoffset" values="60;0;0;60" keyTimes="0;0.25;0.85;1" dur="8s" begin={`${k * 0.15}s`} repeatCount="indefinite" />
            </line>
          ))}
          {OWL_STARS.slice(0, 10).map(([x, y], k) => (
            <circle key={k} cx={x * 1.5} cy={y * 1.5} r="2.4" fill="#fff" style={{ filter: `drop-shadow(0 0 4px ${C})` }}><animate attributeName="opacity" values="0.4;1;0.4" dur={`${1.6 + (k % 3) * 0.5}s`} begin={`${k * 0.2}s`} repeatCount="indefinite" /></circle>
          ))}
          {/* C6: the star-owl opens its eyes now and then */}
          {lv >= 6 && OWL_STARS.slice(10).map(([x, y], k) => (
            <circle key={`e${k}`} cx={x * 1.5} cy={y * 1.5} r="3.4" fill="#ffd27a" style={{ filter: 'drop-shadow(0 0 6px #ffb23a)' }} opacity="0">
              <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6;0.66;0.8;0.86;1" dur="6s" repeatCount="indefinite" />
            </circle>
          ))}
        </g>
      )}
      {/* C3: a crescent moon rising behind her, a moonlit ring */}
      {lv >= 3 && (
        <>
          <circle r="52" fill="none" stroke={C} strokeWidth="0.7" strokeDasharray="1 4" opacity="0.8"><animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="60s" repeatCount="indefinite" /></circle>
          <g transform="translate(34 -40)">
            <animateTransform attributeName="transform" type="translate" values="34 -34;34 -42;34 -34" dur="6s" repeatCount="indefinite" />
            <path d="M6 -12 A13 13 0 1 0 12 8 A10 10 0 1 1 6 -12 Z" fill="url(#owlc-moon)" style={{ filter: `drop-shadow(0 0 6px ${C})` }} />
          </g>
        </>
      )}
      {/* C2, C4, C6: feathers circling */}
      {Array.from({ length: feathers }, (_, k) => (
        <g key={k}>
          {orbit(12, -(k / feathers) * 12)}
          <g transform="translate(-8 -64)"><Charm kind="feather" color={C} size={16} /></g>
        </g>
      ))}
      {/* C6: feathers drifting down past her */}
      {lv >= 6 && [-40, 10, 44].map((x, k) => (
        <g key={`d${k}`} opacity="0">
          <animate attributeName="opacity" values="0;0.9;0.9;0" dur="6s" begin={`${k * 2}s`} repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values={`${x} -70;${x + 14} 0;${x - 8} 70`} dur="6s" begin={`${k * 2}s`} repeatCount="indefinite" />
          <path d="M0 -7 C5 -3 5 4 0 8 C-5 4 -5 -3 0 -7 Z M0 -6 L0 8" fill="#eef3ff" stroke={C} strokeWidth="0.6">
            <animateTransform attributeName="transform" type="rotate" values="-30;30;-30" dur="2s" repeatCount="indefinite" />
          </path>
        </g>
      ))}
    </svg>
  );
}

function FireflyCons({ lv, size }: { lv: number; size: number }) {
  const C = '#e6ff7a';
  const wander = ['M-40 10 C-20 -30 20 -40 40 -10 C55 20 10 40 -10 30 C-30 20 -50 30 -40 10 Z', 'M30 30 C50 0 30 -40 0 -45 C-30 -40 -45 0 -20 20 C0 35 15 45 30 30 Z', 'M0 -50 C30 -40 50 -10 35 20 C20 45 -20 45 -35 20 C-50 -10 -30 -40 0 -50 Z'];
  const swarm = Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2; const r = 38 + (k % 3) * 12; return [Math.cos(a) * r, Math.sin(a) * r * 0.9]; });
  const Fly = ({ r = 2.4, d = 1.6, b = 0 }: { r?: number; d?: number; b?: number }) => (
    <g>
      <circle r={r * 3} fill={C} opacity="0.25"><animate attributeName="opacity" values="0;0.45;0" dur={`${d}s`} begin={`${b}s`} repeatCount="indefinite" /></circle>
      <circle r={r} fill="#f8ffc8" style={{ filter: `drop-shadow(0 0 4px ${C})` }}><animate attributeName="opacity" values="0.2;1;0.2" dur={`${d}s`} begin={`${b}s`} repeatCount="indefinite" /></circle>
    </g>
  );
  return (
    <svg aria-hidden viewBox="-75 -75 150 150" className="pointer-events-none absolute overflow-visible" style={box(size)}>
      <defs>
        <radialGradient id="ffc-glow"><stop offset="0.2" stopColor="#ffd27a" stopOpacity="0.45" /><stop offset="0.6" stopColor={C} stopOpacity="0.15" /><stop offset="1" stopColor={C} stopOpacity="0" /></radialGradient>
        <linearGradient id="ffc-lan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd27a" /><stop offset="1" stopColor="#ff7a2a" /></linearGradient>
      </defs>
      {/* C1: a warm summer-night glow */}
      <circle r="60" fill="url(#ffc-glow)"><animate attributeName="opacity" values="0.55;1;0.55" dur="3s" repeatCount="indefinite" /></circle>
      {/* C3: a ring of paper lanterns, swaying */}
      {lv >= 3 && Array.from({ length: 8 }, (_, k) => {
        const a = (k / 8) * 360;
        return (
          <g key={`l${k}`} transform={`rotate(${a}) translate(0 -58) rotate(${-a})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-8;8;-8" dur={`${2.4 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
              <line x1="0" y1="-6" x2="0" y2="-3" stroke="#7a5a2a" strokeWidth="0.6" />
              <rect x="-3.4" y="-3" width="6.8" height="8" rx="3" fill="url(#ffc-lan)" opacity="0.95" style={{ filter: 'drop-shadow(0 0 4px #ffb23a)' }} />
              <path d="M-3 0 L3 0 M-3 2.5 L3 2.5" stroke="#b3561a" strokeWidth="0.4" />
            </g>
          </g>
        );
      })}
      {/* C2: one firefly circling */}
      {lv >= 2 && <g>{orbit(7, 0)}<g transform="translate(0 -46)"><Fly r={2.8} /></g></g>}
      {/* C4: three fireflies wandering */}
      {lv >= 4 && wander.map((path, k) => (
        <g key={`w${k}`}><animateMotion dur={`${7 + k * 2}s`} repeatCount="indefinite" path={path} /><Fly r={2} d={1.2 + k * 0.4} b={k * 0.5} /></g>
      ))}
      {/* C5: a swarm, blinking out of step */}
      {lv >= 5 && <g>{orbit(40, 0, true)}{swarm.map(([x, y], k) => <g key={`s${k}`} transform={`translate(${x} ${y})`}><Fly r={1.4} d={1 + (k % 4) * 0.5} b={k * 0.37} /></g>)}</g>}
      {/* C6: sky lanterns floating up, a golden shimmer */}
      {lv >= 6 && (
        <>
          {[-30, 22, -4].map((x, k) => (
            <g key={`sky${k}`} opacity="0">
              <animate attributeName="opacity" values="0;1;1;0" dur="7s" begin={`${k * 2.3}s`} repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="translate" values={`${x} 70;${x + 6} 0;${x - 4} -80`} dur="7s" begin={`${k * 2.3}s`} repeatCount="indefinite" />
              <path d="M-6 -8 L6 -8 L5 6 L-5 6 Z" fill="url(#ffc-lan)" style={{ filter: 'drop-shadow(0 0 6px #ff9a3a)' }} />
              <ellipse cx="0" cy="4" rx="3" ry="1.4" fill="#fff3b0" />
            </g>
          ))}
          <circle r="64" fill="none" stroke="#ffe08a" strokeWidth="1.2" strokeDasharray="6 10" opacity="0.6"><animate attributeName="stroke-dashoffset" values="0;-64" dur="3s" repeatCount="indefinite" /></circle>
        </>
      )}
    </svg>
  );
}
