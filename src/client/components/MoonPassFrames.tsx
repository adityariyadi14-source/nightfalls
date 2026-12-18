import { useMemo } from 'react';

/*
 * Moon's Battle Pass I: Moon Heist (17 December 2026 – 25 January 2027). The Mafia crew is out to steal
 * the Moon's Crown from the museum. Event tiers, never in a WISH: Silver Crescent (Special, free track),
 * Moon Vault and Moon's Crown (Sovereign, the paid track). Each premium piece acts out part of the heist.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));

const SILVER = '#dfe9f7', ICE = '#9fd8ff', NAVY = '#1c2a55', GOLD = '#e8c27a', PALE = '#f4f8ff';
/** a crescent opening to the right, radius 7, centred on 0,0 */
const CRESCENT = 'M0 -7 A7 7 0 1 0 0 7 A9 9 0 0 1 0 -7 Z';
const STAR4 = 'M0 -3 L0.7 -0.7 L3 0 L0.7 0.7 L0 3 L-0.7 0.7 L-3 0 L-0.7 -0.7 Z';

const spinAt = (dur: number, reverse = false) => (
  <animateTransform attributeName="transform" type="rotate" from={`${reverse ? 360 : 0} 50 50`} to={`${reverse ? 0 : 360} 50 50`} dur={`${dur}s`} repeatCount="indefinite" />
);

/* ---------------------------------------------------------------- Special: Silver Crescent (free, level 20) */
export function SilverCrescent({ id, small }: { id: string; small: boolean }) {
  const stars = around(small ? 5 : 8, 60, -60);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={PALE} /><stop offset="0.5" stopColor="#8fa6c8" /><stop offset="1" stopColor={SILVER} /></linearGradient>
        <radialGradient id={`${id}-g`}><stop offset="0" stopColor={ICE} stopOpacity="0.55" /><stop offset="1" stopColor={ICE} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="3" />
      {stars.map(([x, y], k) => (
        <path key={k} d={STAR4} transform={`translate(${x} ${y}) scale(${k % 2 ? 0.8 : 1.2})`} fill={PALE}>
          <animate attributeName="opacity" values="0.25;1;0.25" dur="2.8s" begin={`${-k * 0.45}s`} repeatCount="indefinite" />
        </path>
      ))}
      <g transform="translate(92 8)">
        <circle r="16" fill={`url(#${id}-g)`}><animate attributeName="opacity" values="0.5;1;0.5" dur="3.2s" repeatCount="indefinite" /></circle>
        <g transform="rotate(-30) scale(1.9)">
          <path d={CRESCENT} fill={`url(#${id}-r)`} stroke="#6a7fa6" strokeWidth="0.3" />
        </g>
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- shared heist pieces */
const STEEL_HI = '#eef3fa', STEEL = '#8d9ab0', STEEL_LO = '#3a4558', RED = '#ff2a4a', GREEN = '#46f08a';

/** The lit part of the moon, lit fraction f, radius r, lit on the right (mirror it for a waning moon). */
const phase = (f: number, r: number) => {
  if (f >= 1) return `M0 ${-r} A${r} ${r} 0 1 1 0 ${r} A${r} ${r} 0 1 1 0 ${-r} Z`;
  const rx = Math.abs(1 - 2 * f) * r;
  return `M0 ${-r} A${r} ${r} 0 0 1 0 ${r} A${rx} ${r} 0 0 ${f > 0.5 ? 1 : 0} 0 ${-r} Z`;
};
const GILT = ['#fff6dc', GOLD, '#9a6a20', '#fff2c4', '#c9a24e'];
const gilt = (id: string, g = GILT) => (
  <linearGradient id={`${id}-gilt`} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor={g[0]} /><stop offset="0.22" stopColor={g[1]} /><stop offset="0.45" stopColor={g[2]} />
    <stop offset="0.6" stopColor={g[3]} /><stop offset="0.8" stopColor={g[4]} /><stop offset="1" stopColor={g[1]} />
  </linearGradient>
);
/** One rotation that plays a list of angles on a timeline (calcMode linear). */
const turn = (values: number[], keyTimes: number[], dur: number) => (
  <animateTransform attributeName="transform" type="rotate" values={values.join(';')} keyTimes={keyTimes.join(';')} dur={`${dur}s`} repeatCount="indefinite" />
);
/** Opacity gate on the heist timeline: off, on between a and b, off again. */
const gate = (a: number, b: number, dur: number, fade = 0.02) => (
  <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes={`0;${a};${a + fade};${b};${b + fade};1`} dur={`${dur}s`} repeatCount="indefinite" />
);

/** A gold coin that tumbles as it falls: it narrows to its edge and widens again. */
function Coin({ x, drift, d, b, s = 1, gem }: { x: number; drift: number; d: number; b: number; s?: number; gem?: boolean }) {
  return (
    <g>
      <animateTransform attributeName="transform" type="translate" values={`${x} 98;${x + drift * 0.5} 118;${x + drift} 150`} keyTimes="0;0.4;1" dur={`${d}s`} begin={`${-b}s`} repeatCount="indefinite" />
      <g transform={`scale(${s})`}>
        {gem ? (
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0;360" dur={`${d * 0.8}s`} begin={`${-b}s`} repeatCount="indefinite" />
            <path d={CRESCENT} transform="scale(0.42)" fill={PALE} stroke="#6a7fa6" strokeWidth="0.8" />
          </g>
        ) : (
          <ellipse rx="3" ry="3" fill="#f1c95a" stroke="#8a5a14" strokeWidth="0.6">
            <animate attributeName="rx" values="3;0.5;3" dur={`${0.5 + (b % 0.4)}s`} repeatCount="indefinite" />
          </ellipse>
        )}
      </g>
    </g>
  );
}

/* ---------------------------------------------------------------- Sovereign: Moon Vault (premium, level 20) */
/** The photo is the inside of a moon vault. A combination dial with the moon's phases on it turns left, right and left,
 *  each right number lights a lamp, the wheel spins, the steel bolts slide back, the door swings open on its hinges
 *  and moonlight pours out with a spill of gold coins and moon gems. Then the door shuts and the safecracker starts again. */
export function MoonVault({ id, small }: { id: string; small: boolean }) {
  const D = 10;
  const dial = P(-42, 72), wheel = P(36, 72);
  const lamps = [P(-76, 70), P(-69, 70), P(-62, 70)];
  const lampAt = [0.12, 0.3, 0.46];
  const coins = useMemo(() => Array.from({ length: small ? 5 : 14 }, (_, k) => ({ x: 22 + ((k * 23) % 56), drift: ((k * 17) % 30) - 15, d: 1.3 + (k % 4) * 0.25, b: k * 0.31, s: 0.8 + (k % 3) * 0.25, gem: k % 4 === 3 })), [small]);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-st`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={STEEL_HI} /><stop offset="0.3" stopColor={STEEL} /><stop offset="0.55" stopColor="#d5dde9" /><stop offset="0.8" stopColor={STEEL_LO} /><stop offset="1" stopColor={STEEL} /></linearGradient>
        <radialGradient id={`${id}-face`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#f6f9fd" /><stop offset="0.6" stopColor="#a9b6ca" /><stop offset="1" stopColor="#4a566c" /></radialGradient>
        <linearGradient id={`${id}-bolt`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#9aa7bc" /><stop offset="1" stopColor="#4a566c" /></linearGradient>
        <radialGradient id={`${id}-night`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#3a4f8a" /><stop offset="1" stopColor="#0e1634" /></radialGradient>
        <radialGradient id={`${id}-pour`}><stop offset="0.5" stopColor="#fff6dc" stopOpacity="0" /><stop offset="0.56" stopColor="#fff6dc" stopOpacity="0.9" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></radialGradient>
      </defs>

      {/* moonlight pouring out of the open vault */}
      {!small && (
        <g>{gate(0.6, 0.86, D, 0.04)}
          <circle cx="50" cy="50" r="92" fill={`url(#${id}-pour)`} />
          {Array.from({ length: 16 }, (_, k) => {
            const [x1, y1] = P(k * 22.5 - 4, 60), [x2, y2] = P(k * 22.5 + 4, 60), [x3, y3] = P(k * 22.5 + 7, 94), [x4, y4] = P(k * 22.5 - 7, 94);
            return <path key={k} d={`M${x1} ${y1} L${x2} ${y2} L${x3} ${y3} L${x4} ${y4} Z`} fill={k % 2 ? '#fff6dc' : PALE} opacity="0.28" />;
          })}
        </g>
      )}

      {/* the door, swung open on its hinges at the left */}
      {!small && (
        <g transform="translate(-6 50)">
          <g>
            <animateTransform attributeName="transform" type="scale" values="0 1;0 1;1 1;1 1;0 1;0 1" keyTimes="0;0.56;0.64;0.86;0.93;1" dur={`${D}s`} repeatCount="indefinite" />
            <ellipse cx="-17" cy="0" rx="17" ry="47" fill={`url(#${id}-st)`} stroke={STEEL_LO} strokeWidth="1" />
            <ellipse cx="-17" cy="0" rx="12" ry="36" fill={`url(#${id}-face)`} stroke={STEEL_LO} strokeWidth="0.6" />
            <ellipse cx="-17" cy="0" rx="7" ry="22" fill="none" stroke={STEEL_LO} strokeWidth="0.6" />
            <ellipse cx="-17" cy="0" rx="2.6" ry="7" fill={STEEL_LO} />
            {[-30, -10, 10, 30].map((y) => <rect key={y} x="-2" y={y - 1.6} width="6" height="3.2" rx="1.2" fill={`url(#${id}-bolt)`} />)}
          </g>
        </g>
      )}

      {/* the steel rim with its rivets */}
      <circle cx="50" cy="50" r="56" fill="none" stroke={`url(#${id}-st)`} strokeWidth="11" />
      <circle cx="50" cy="50" r="61.6" fill="none" stroke={STEEL_LO} strokeWidth="0.8" />
      <circle cx="50" cy="50" r="50.8" fill="none" stroke="#1a2130" strokeWidth="1.4" />
      {around(small ? 16 : 28, 58.6).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.95" fill="#f6f9fd" stroke={STEEL_LO} strokeWidth="0.35" />)}
      <circle cx="50" cy="50" r="53.4" fill="none" stroke="#ffffff" strokeWidth="0.5" opacity="0.6" />

      {/* the locking bolts: they reach into the opening, then slide back */}
      {Array.from({ length: 8 }, (_, k) => (
        <g key={k} transform={`rotate(${k * 45 + 22.5} 50 50)`}>
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 0;9 0;9 0;0 0;0 0" keyTimes="0;0.5;0.56;0.92;0.97;1" dur={`${D}s`} repeatCount="indefinite" />
            <rect x="97" y="46.8" width="13" height="6.4" rx="1.6" fill={`url(#${id}-bolt)`} stroke={STEEL_LO} strokeWidth="0.5" />
            <rect x="97.4" y="48.2" width="2.2" height="3.6" rx="0.8" fill="#ffffff" opacity="0.85" />
          </g>
        </g>
      ))}

      {/* hinges on the left */}
      {[24, 76].map((y) => (
        <g key={y}>
          <rect x="-12" y={y - 7} width="9" height="14" rx="2.4" fill={`url(#${id}-st)`} stroke={STEEL_LO} strokeWidth="0.7" />
          <line x1="-7.5" y1={y - 7} x2="-7.5" y2={y + 7} stroke={STEEL_LO} strokeWidth="0.6" />
        </g>
      ))}

      {/* gold coins and moon gems spilling out */}
      <g>{gate(0.6, 0.88, D, 0.03)}
        {coins.map((c, k) => <Coin key={k} {...c} />)}
      </g>

      {/* three lamps: red until each number is right */}
      {lamps.map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r="3" fill="#1a2130" stroke={STEEL} strokeWidth="0.7" />
          <circle cx={x} cy={y} r="2" fill={RED}>
            <animate attributeName="fill" values={`${RED};${GREEN};${RED}`} keyTimes={`0;${lampAt[k]};0.96`} calcMode="discrete" dur={`${D}s`} repeatCount="indefinite" />
          </circle>
          <circle cx={x - 0.6} cy={y - 0.7} r="0.6" fill="#ffffff" opacity="0.8" />
        </g>
      ))}

      {/* the combination dial, its numbers the eight phases of the moon */}
      <g transform={`translate(${dial[0]} ${dial[1]})`}>
        <circle r="17" fill={`url(#${id}-st)`} stroke={STEEL_LO} strokeWidth="0.8" />
        <path d="M0 -19.5 L2.2 -16 L-2.2 -16 Z" fill={RED} stroke="#5a0a14" strokeWidth="0.4" />
        <g>
          {turn([0, -140, -140, 100, 100, -40, -40, 0, 0], [0, 0.12, 0.18, 0.3, 0.36, 0.46, 0.92, 0.98, 1], D)}
          <circle r="14" fill={`url(#${id}-night)`} stroke={STEEL_LO} strokeWidth="0.6" />
          {Array.from({ length: 32 }, (_, k) => { const a = (k * 360) / 32; return <line key={k} x1="0" y1="-14" x2="0" y2={k % 4 ? -12.8 : -11.6} transform={`rotate(${a})`} stroke={PALE} strokeWidth={k % 4 ? 0.3 : 0.55} opacity="0.8" />; })}
          {[0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25].map((lit, k) => {
            const a = (k * 45 - 90) * (Math.PI / 180), x = Math.cos(a) * 8.4, y = Math.sin(a) * 8.4;
            return (
              <g key={k} transform={`translate(${x} ${y})`}>
                <circle r="2.2" fill="#2c3d70" stroke="#5a6fa8" strokeWidth="0.25" />
                {lit > 0 && <path d={phase(lit, 2.2)} transform={k > 4 ? 'scale(-1 1)' : undefined} fill={PALE} />}
              </g>
            );
          })}
          <circle r="3.4" fill={`url(#${id}-st)`} stroke={STEEL_LO} strokeWidth="0.5" />
          <rect x="-0.6" y="-3.2" width="1.2" height="2.6" fill={STEEL_LO} />
        </g>
      </g>

      {/* the spoked wheel that throws the bolts */}
      <g transform={`translate(${wheel[0]} ${wheel[1]})`}>
        <g>
          {turn([0, 0, -270, -270, 0, 0], [0, 0.46, 0.55, 0.92, 0.97, 1], D)}
          {[0, 120, 240].map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <rect x="-1.1" y="-13" width="2.2" height="13" fill={`url(#${id}-st)`} stroke={STEEL_LO} strokeWidth="0.4" />
              <circle cy="-13.5" r="2.4" fill={`url(#${id}-bolt)`} stroke={STEEL_LO} strokeWidth="0.4" />
            </g>
          ))}
          <circle r="4.6" fill={`url(#${id}-st)`} stroke={STEEL_LO} strokeWidth="0.6" />
          <circle r="1.6" fill={STEEL_LO} />
        </g>
      </g>
      <circle cx="50" cy="50" r="50.4" fill="none" stroke={STEEL_HI} strokeWidth="0.6" />
    </>
  );
}

/* ---------------------------------------------------------------- Sovereign: Moon's Crown (premium, level 30) and its
 * recolour Eclipse Crown (premium, level 60): platinum instead of gold, midnight velvet, violet lasers and alarm. */
export interface CrownPal { gilt: string[]; gold: [string, string, string]; vel: [string, string]; marble: [string, string]; laser: string; laserHi: string; rope: string; gems: [string, string]; jewel: string }
const CROWN: CrownPal = { gilt: GILT, gold: ['#fffbea', GOLD, '#7a4a10'], vel: ['#c2183a', '#5a0616'], marble: ['#cfd6e2', '#a9b2c2'], laser: RED, laserHi: '#ff8a9c', rope: '#d01e44', gems: ['#9fd8ff', '#e0457a'], jewel: '#1c2a55' };
export const ECLIPSE: CrownPal = { gilt: ['#ffffff', '#c9d6ee', '#4a5878', '#f2f6ff', '#8e9cc0'], gold: ['#ffffff', '#c9d6ee', '#3a4668'], vel: ['#4a3ad8', '#120c4a'], marble: ['#2a2f44', '#12162a'], laser: '#b06aff', laserHi: '#e2c4ff', rope: '#6a4af0', gems: ['#ffd27a', '#b06aff'], jewel: '#0a0614' };
/** The crown on a velvet cushion under a glass bell jar, in a brass museum frame with a velvet rope.
 *  Lasers sweep the room and a camera turns to and fro. A gloved hand drops on a rope and lifts the jar:
 *  the alarm goes off, lights flash red, the hand shoots back up and the jar drops. The crown stays put. */
export function MoonsCrown({ id, small, pal = CROWN }: { id: string; small: boolean; pal?: CrownPal }) {
  const D = 11;
  // lasers: emitters at the left and right edges, each beam sweeping across the room
  const beams = [
    { x1: -40, y1: -24, x2: 140, ys: '18;132;18', d: 4.2 },
    { x1: -40, y1: 124, x2: 140, ys: '84;-32;84', d: 5.1 },
    { x1: 140, y1: -24, x2: -40, ys: '128;24;128', d: 4.7 },
    { x1: 140, y1: 124, x2: -40, ys: '-30;76;-30', d: 5.6 }
  ].slice(0, small ? 2 : 4);
  return (
    <>
      <defs>
        {gilt(id, pal.gilt)}
        <clipPath id={`${id}-m`}><path d="M-45 -45 H145 V145 H-45 Z M50 -10 A60 60 0 1 0 50.01 -10 Z" clipRule="evenodd" /></clipPath>
        <clipPath id={`${id}-c`}><rect x="-45" y="-45" width="190" height="190" /></clipPath>
        <clipPath id={`${id}-jar`}><path d="M31 -4 L31 -17 Q31 -27 50 -27 Q69 -27 69 -17 L69 -4 Z" /></clipPath>
        <linearGradient id={`${id}-vel`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.vel[0]} /><stop offset="1" stopColor={pal.vel[1]} /></linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.gold[0]} /><stop offset="0.45" stopColor={pal.gold[1]} /><stop offset="1" stopColor={pal.gold[2]} /></linearGradient>
        <linearGradient id={`${id}-marble`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={pal.marble[0]} /><stop offset="0.5" stopColor="#ffffff" /><stop offset="1" stopColor={pal.marble[1]} /></linearGradient>
        <radialGradient id={`${id}-alarm`}><stop offset="0.45" stopColor={pal.laser} stopOpacity="0" /><stop offset="0.6" stopColor={pal.laser} stopOpacity="0.45" /><stop offset="1" stopColor={pal.laser} stopOpacity="0" /></radialGradient>
      </defs>

      {/* the alarm washing the room red */}
      <g>{gate(0.5, 0.8, D)}
        <circle cx="50" cy="50" r="94" fill={`url(#${id}-alarm)`}>
          <animate attributeName="opacity" values="1;0.2;1" dur="0.5s" repeatCount="indefinite" />
        </circle>
      </g>

      {/* laser beams sweeping, never across the photo */}
      <g clipPath={`url(#${id}-m)`}>
        {beams.map((b, k) => (
          <g key={k}>
            <line x1={b.x1} y1={b.y1} x2={b.x2} y2="0" stroke={pal.laser} strokeWidth="2.4" opacity="0.22"><animate attributeName="y2" values={b.ys} dur={`${b.d}s`} repeatCount="indefinite" /></line>
            <line x1={b.x1} y1={b.y1} x2={b.x2} y2="0" stroke={pal.laserHi} strokeWidth="0.6"><animate attributeName="y2" values={b.ys} dur={`${b.d}s`} repeatCount="indefinite" /></line>
          </g>
        ))}
      </g>
      {beams.map((b, k) => (
        <g key={k} transform={`translate(${b.x1} ${b.y1})`}>
          <rect x="-3" y="-3" width="6" height="6" rx="1.2" fill="#1a1d26" stroke="#4a5062" strokeWidth="0.5" />
          <circle r="1.3" fill={pal.laser}><animate attributeName="opacity" values="0.5;1;0.5" dur="1s" repeatCount="indefinite" /></circle>
        </g>
      ))}

      {/* the security camera, turning to and fro */}
      {!small && (
        <g transform="translate(-30 -32)">
          <rect x="-8" y="-3" width="5" height="6" rx="1" fill="#2a2f3c" />
          <g>
            {turn([18, -14, 18], [0, 0.5, 1], 6)}
            <path d="M8 0 L44 -10 L44 22 Z" fill={pal.gold[0]} opacity="0.07" />
            <rect x="-4" y="-3.6" width="13" height="7.2" rx="1.6" fill="#e8ecf3" stroke="#4a5062" strokeWidth="0.5" />
            <rect x="9" y="-2.4" width="2.6" height="4.8" rx="0.6" fill="#2a2f3c" />
            <circle cx="-1" cy="-1.4" r="0.9" fill={pal.laser}><animate attributeName="opacity" values="1;0.1;1" dur="1.2s" repeatCount="indefinite" /></circle>
          </g>
        </g>
      )}

      {/* the brass museum frame with its velvet lining */}
      <circle cx="50" cy="50" r="56.4" fill="none" stroke={`url(#${id}-gilt)`} strokeWidth="6.4" />
      <circle cx="50" cy="50" r="59.8" fill="none" stroke={pal.gold[2]} strokeWidth="0.6" />
      <circle cx="50" cy="50" r="52.2" fill="none" stroke={`url(#${id}-vel)`} strokeWidth="2.6" />
      {around(small ? 8 : 16, 56.4).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.9" fill={pal.gold[0]} stroke={pal.gold[2]} strokeWidth="0.3" />)}
      <g>{gate(0.5, 0.8, D)}
        <circle cx="50" cy="50" r="56.4" fill="none" stroke={pal.laser} strokeWidth="6.4"><animate attributeName="opacity" values="0.8;0;0.8" dur="0.5s" repeatCount="indefinite" /></circle>
      </g>

      {/* the velvet rope on brass posts, and the little plaque */}
      {!small && (
        <>
          <path d="M-18 98 Q50 150 118 98" fill="none" stroke={pal.vel[1]} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M-18 98 Q50 150 118 98" fill="none" stroke={pal.rope} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M-18 98 Q50 150 118 98" fill="none" stroke={pal.laserHi} strokeWidth="0.6" strokeDasharray="1.4 2.4" opacity="0.7" />
          {[-18, 118].map((x) => (
            <g key={x}>
              <rect x={x - 1.8} y="96" width="3.6" height="40" rx="1.2" fill={`url(#${id}-gold)`} />
              <ellipse cx={x} cy="137" rx="6" ry="2" fill={`url(#${id}-gold)`} />
              <circle cx={x} cy="94" r="3.2" fill={`url(#${id}-gold)`} stroke={pal.gold[2]} strokeWidth="0.4" />
            </g>
          ))}
          <rect x="39" y="108" width="22" height="7" rx="1.2" fill={`url(#${id}-gold)`} stroke={pal.gold[2]} strokeWidth="0.5" />
          <line x1="42" y1="110.6" x2="58" y2="110.6" stroke={pal.gold[2]} strokeWidth="0.6" />
          <line x1="44" y1="112.8" x2="56" y2="112.8" stroke={pal.gold[2]} strokeWidth="0.4" />
        </>
      )}

      {/* alarm beacons on the posts (or on the frame when small) */}
      {[small ? -6 : -18, small ? 106 : 118].map((x, k) => (
        <g key={k} transform={`translate(${x} ${small ? 96 : 89})`}>
          <path d="M-3.4 2 L-3.4 -1 A3.4 3.4 0 0 1 3.4 -1 L3.4 2 Z" fill={pal.vel[1]} stroke="#0a0008" strokeWidth="0.4" />
          <g>{gate(0.5, 0.8, D)}
            <path d="M-3.4 2 L-3.4 -1 A3.4 3.4 0 0 1 3.4 -1 L3.4 2 Z" fill={pal.laser} />
            <g>
              {turn([0, 360], [0, 1], 0.8)}
              <path d="M0 -1 L22 -7 L22 5 Z" fill={pal.laser} opacity="0.35" />
            </g>
          </g>
        </g>
      ))}

      {/* the marble plinth, the velvet cushion and the crown */}
      <rect x="34" y="-6" width="32" height="5" rx="1" fill={`url(#${id}-marble)`} stroke="#8a93a6" strokeWidth="0.4" />
      <path d="M36 -6 Q50 -12 64 -6 Q50 -3 36 -6 Z" fill={`url(#${id}-vel)`} />
      <circle cx="36.4" cy="-5" r="1" fill={pal.gold[1]} /><circle cx="63.6" cy="-5" r="1" fill={pal.gold[1]} />
      <g transform="translate(50 -8) scale(0.88)">
        <path d="M-11 0 L-12 -11 L-6.5 -5.5 L-3.2 -14 L0 -6.5 L3.2 -14 L6.5 -5.5 L12 -11 L11 0 Z" fill={`url(#${id}-gold)`} stroke={pal.gold[2]} strokeWidth="0.5" />
        <rect x="-11.4" y="-2.8" width="22.8" height="3.2" rx="0.8" fill={`url(#${id}-gold)`} stroke={pal.gold[2]} strokeWidth="0.4" />
        {[-7, 0, 7].map((x, k) => <circle key={k} cx={x} cy="-1.2" r="1" fill={k === 1 ? pal.gems[0] : pal.gems[1]} />)}
        {[[-12, -11], [-3.2, -14], [3.2, -14], [12, -11]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.1" fill={pal.gold[0]} />)}
        {/* the moon jewel at its heart */}
        <g transform="translate(0 -9.4)">
          <circle r="2.8" fill={pal.jewel} stroke={pal.gold[1]} strokeWidth="0.5" />
          <path d={CRESCENT} transform="scale(0.32)" fill={PALE} />
        </g>
      </g>

      {/* the glass bell jar: lifted by the thief, dropped again */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -7;0 -7;0 0;0 0" keyTimes="0;0.4;0.48;0.53;0.56;1" dur={`${D}s`} repeatCount="indefinite" />
        <path d="M31 -4 L31 -17 Q31 -27 50 -27 Q69 -27 69 -17 L69 -4 Z" fill="#dff1ff" fillOpacity="0.1" stroke="#e8f6ff" strokeWidth="0.8" strokeOpacity="0.85" />
        <path d="M34.6 -7 L34.6 -16 Q34.6 -23 41 -24.6" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
        <g clipPath={`url(#${id}-jar)`}>
          <rect x="10" y="-40" width="6" height="44" fill="#ffffff" opacity="0.4" transform="skewX(-20)">
            <animate attributeName="x" values="10;10;90" keyTimes="0;0.7;1" dur="4s" repeatCount="indefinite" />
          </rect>
        </g>
        <rect x="29" y="-5" width="42" height="1.6" rx="0.6" fill="#e8f6ff" opacity="0.7" />
        <circle cx="50" cy="-28.6" r="1.8" fill="#e8f6ff" stroke="#8a93a6" strokeWidth="0.4" />
      </g>

      {/* the gloved hand on its rope */}
      {!small && (
        <g clipPath={`url(#${id}-c)`}>
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 -60;0 -60;0 0;0 0;0 -7;0 -7;0 -60;0 -60" keyTimes="0;0.15;0.32;0.4;0.48;0.53;0.6;1" dur={`${D}s`} repeatCount="indefinite" />
            <g transform="translate(0 6)">
            <line x1="50" y1="-44" x2="50" y2="-110" stroke="#1a1d26" strokeWidth="0.9" />
            <path d="M45 -48 L55 -48 L56 -41 L55 -36 L53.4 -36 L53 -39 L52 -35.4 L50.4 -35.4 L50 -39 L49 -35.4 L47.4 -35.4 L47 -39 L46 -36 L44.4 -36.4 L44 -41 Z" fill="#14161d" stroke="#3a3f4e" strokeWidth="0.4" />
            <rect x="44.4" y="-50" width="11.2" height="3" rx="1" fill="#2a2f3c" />
            </g>
          </g>
        </g>
      )}
    </>
  );
}
