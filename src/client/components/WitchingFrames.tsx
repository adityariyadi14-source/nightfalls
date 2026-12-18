import { useMemo } from 'react';

/*
 * "Witching Hour" (2-week frame banner, 11 to 25 February 2027): a witch's study at midnight, potions bubbling and spells in the air.
 * Mythicals (one at random): Bubbling Cauldron, Crystal Ball, Philosopher's Stone. Legendaries: Black Cat, Broomstick, Spell Book.
 * Epics: Potion Bottles, Rune Circle, Toadstools.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box; nothing is drawn over it.
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }
/** runes: little angular marks, drawn in a 6×8 box from 0,0 */
const RUNES = ['M0 8 L0 0 L5 3 L0 6', 'M0 0 L5 8 M5 0 L0 8', 'M2.5 0 L2.5 8 M0 2 L5 5', 'M0 8 L2.5 0 L5 8 M1 5 L4 5', 'M0 0 L0 8 L5 8 M0 4 L4 4', 'M0 0 L5 4 L0 8 M5 0 L5 8', 'M2.5 0 L5 4 L2.5 8 L0 4 Z', 'M0 0 L5 0 L0 8 L5 8'];
function RuneRing({ r, n, c, dur, small }: { r: number; n: number; c: string; dur: number; small: boolean }) {
  return (
    <g>
      <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur={`${dur}s`} repeatCount="indefinite" />
      {around(small ? Math.ceil(n / 2) : n, r).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${-90 + (k * 360) / (small ? Math.ceil(n / 2) : n) + 90}) translate(-2.5 -4)`}>
          <path d={RUNES[k % RUNES.length]} fill="none" stroke={c} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round">
            <animate attributeName="opacity" values="0.35;1;0.35" dur="2.4s" begin={`${-k * 0.3}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
    </g>
  );
}

/* ---------------------------------------------------------------- Mythical: Bubbling Cauldron */
/** A black cauldron sits under the photo, boiling over with green brew: bubbles climb the sides and pop,
 *  glowing vapour curls up round the rim, and runes turn slowly in the steam. */
export function BubblingCauldron({ id, small }: { id: string; small: boolean }) {
  const bubbles = useMemo(() => { const r = seeded(31); return Array.from({ length: small ? 6 : 14 }, (_, k) => ({ x: k % 2 ? 102 + r() * 12 : -14 + r() * 12, d: 2.6 + r() * 2, b: r() * 4, s: 1.2 + r() * 2.4 })); }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="57%" stopColor="#7aff6a" stopOpacity="0" /><stop offset="70%" stopColor="#3aff8a" stopOpacity="0.35" /><stop offset="100%" stopColor="#2a0a4a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-brew`} cx="50%" cy="40%" r="60%"><stop offset="0" stopColor="#e0ffb0" /><stop offset="0.5" stopColor="#6aff4a" /><stop offset="1" stopColor="#1a8a2a" /></radialGradient>
        <linearGradient id={`${id}-pot`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0a0a10" /><stop offset="0.35" stopColor="#3a3a4a" /><stop offset="1" stopColor="#0a0a10" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="2.2s" repeatCount="indefinite" /></circle>
      <RuneRing r={64} n={16} c="#9aff8a" dur={40} small={small} />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#3aff8a" strokeWidth="5" opacity="0.25" />
      <circle cx="50" cy="50" r="53" fill="none" stroke="#2a1a3a" strokeWidth="2.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#9aff8a" strokeWidth="1" />
      {/* vapour curling up the sides */}
      {!small && [-1, 1].map((s) => (
        <path key={s} d={`M${50 + s * 40} 104 C${50 + s * 64} 70 ${50 + s * 52} 40 ${50 + s * 70} 0 C${50 + s * 76} -16 ${50 + s * 66} -26 ${50 + s * 72} -36`} fill="none" stroke="#9aff8a" strokeWidth="3" strokeLinecap="round" opacity="0.35" strokeDasharray="10 14">
          <animate attributeName="stroke-dashoffset" values="0;-48" dur="2.4s" repeatCount="indefinite" />
        </path>
      ))}
      {/* bubbles climbing and popping */}
      {bubbles.map((b, k) => (
        <circle key={k} cx={b.x} r={b.s} fill="none" stroke="#b8ff9a" strokeWidth="0.7">
          <animate attributeName="cy" values="112;10" dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.85;1" dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
          <animate attributeName="r" values={`${b.s};${b.s};${b.s * 2}`} keyTimes="0;0.85;1" dur={`${b.d}s`} begin={`${-b.b}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {/* the cauldron */}
      <g transform="translate(50 118)">
        <path d="M-26 -10 C-30 6 -18 18 0 18 C18 18 30 6 26 -10 Z" fill={`url(#${id}-pot)`} stroke="#5a5a6a" strokeWidth="0.8" />
        <path d="M-14 16 L-18 24 M14 16 L18 24" stroke="#1a1a22" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="0" cy="-10" rx="28" ry="5" fill="#1a1a22" stroke="#5a5a6a" strokeWidth="1" />
        <ellipse cx="0" cy="-10" rx="24" ry="3.6" fill={`url(#${id}-brew)`}>
          <animate attributeName="ry" values="3.6;4.4;3.6" dur="0.9s" repeatCount="indefinite" />
        </ellipse>
        {[-14, -4, 8, 16].map((x, k) => (
          <circle key={k} cx={x} cy="-11" r="2.4" fill="#b8ff9a" stroke="#3a9a2a" strokeWidth="0.4">
            <animate attributeName="r" values="0;2.8;0" dur="1.1s" begin={`${-k * 0.27}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {/* the brew spilling over the lip */}
        <path d="M-18 -8 q1 6 -1 9 q2 1 3 -1 q0 -4 1 -8 Z" fill="#6aff4a"><animate attributeName="d" values="M-18 -8 q1 6 -1 9 q2 1 3 -1 q0 -4 1 -8 Z;M-18 -8 q1 9 -1 12 q2 1 3 -1 q0 -6 1 -11 Z;M-18 -8 q1 6 -1 9 q2 1 3 -1 q0 -4 1 -8 Z" dur="2.6s" repeatCount="indefinite" /></path>
        <ellipse cx="-10" cy="2" rx="5" ry="2" fill="#ffffff" opacity="0.12" />
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Crystal Ball */
/** The photo is inside a crystal ball on a clawed brass stand: purple mist swirls round the glass,
 *  a crescent moon and stars circle it, and a glint slides over the dome. */
export function CrystalBall({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-aura`} cx="50%" cy="50%" r="50%"><stop offset="50%" stopColor="#c48aff" stopOpacity="0" /><stop offset="66%" stopColor="#a86aff" stopOpacity="0.5" /><stop offset="100%" stopColor="#1a0a3a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c0" /><stop offset="0.5" stopColor="#d8a84a" /><stop offset="1" stopColor="#6a4410" /></linearGradient>
        <linearGradient id={`${id}-mist`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e8c8ff" stopOpacity="0" /><stop offset="0.5" stopColor="#e8c8ff" stopOpacity="0.85" /><stop offset="1" stopColor="#8a5aff" stopOpacity="0" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-aura)`}><animate attributeName="opacity" values="0.5;1;0.5" dur="3s" repeatCount="indefinite" /></circle>
      {/* mist bands swirling round the glass */}
      {[0, 1, small ? -1 : 2].filter((k) => k >= 0).map((k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="rotate" values={`${k * 120} 50 50;${k * 120 + (k % 2 ? -360 : 360)} 50 50`} dur={`${10 + k * 4}s`} repeatCount="indefinite" />
          <path d={`M${P(-90, 58 + k * 4)[0]} ${P(-90, 58 + k * 4)[1]} A${58 + k * 4} ${58 + k * 4} 0 0 1 ${P(40, 58 + k * 4)[0]} ${P(40, 58 + k * 4)[1]}`} fill="none" stroke={`url(#${id}-mist)`} strokeWidth={5 - k} strokeLinecap="round" />
        </g>
      ))}
      {/* the glass */}
      <circle cx="50" cy="50" r="53.4" fill="none" stroke="#e8d8ff" strokeWidth="4" opacity="0.4" />
      <circle cx="50" cy="50" r="51.6" fill="none" stroke="#ffffff" strokeWidth="1.6" opacity="0.9" />
      <path d="M18 18 A44 44 0 0 1 50 4" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0">
        <animate attributeName="opacity" values="0;0.8;0" dur="3.6s" repeatCount="indefinite" />
      </path>
      {/* the stand, with three claws holding the ball */}
      <g transform="translate(50 103)">
        <path d="M-22 6 C-18 -2 -10 -2 -6 4 L6 4 C10 -2 18 -2 22 6 L26 18 L-26 18 Z" fill={`url(#${id}-gold)`} stroke="#6a4410" strokeWidth="0.8" />
        <rect x="-30" y="18" width="60" height="6" rx="2" fill="#3a2410" stroke={`url(#${id}-gold)`} strokeWidth="1" />
        {[-20, 0, 20].map((x) => <path key={x} d={`M${x} 4 q${x / 6} -6 ${x / 3} -7`} fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.4" strokeLinecap="round" />)}
        <circle cx="0" cy="12" r="2.6" fill="#c48aff"><animate attributeName="opacity" values="0.5;1;0.5" dur="1.6s" repeatCount="indefinite" /></circle>
      </g>
      {/* the moon and stars, circling */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="16s" repeatCount="indefinite" />
        <g transform={`translate(${P(-130, 72)[0]} ${P(-130, 72)[1]})`}>
          <path d="M0 -7 A7 7 0 1 0 6 3 A5.4 5.4 0 1 1 0 -7 Z" fill="#fff4c4" />
        </g>
        {(small ? [-30, 90] : [-50, -10, 30, 70, 110, 160]).map((a, k) => {
          const [x, y] = P(a, 68 + (k % 2) * 6);
          return <path key={k} d="M0 -3.4 L0.9 -0.9 L3.4 0 L0.9 0.9 L0 3.4 L-0.9 0.9 L-3.4 0 L-0.9 -0.9 Z" transform={`translate(${x} ${y})`} fill="#ffe8ff"><animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" begin={`${-k * 0.3}s`} repeatCount="indefinite" /></path>;
        })}
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Philosopher's Stone */
/** A blood-red stone burns above the photo inside a turning circle of alchemy: the triangle and square of the
 *  great work, the signs of the elements round the ring, and gold sparks drawn up into the stone. */
const SIGNS = ['M-3 2 L0 -3 L3 2 Z', 'M-3 -2 L0 3 L3 -2 Z', 'M-3 2 L0 -3 L3 2 Z M-3 0 L3 0', 'M-3 -2 L0 3 L3 -2 Z M-3 0 L3 0', 'M0 -3 A3 3 0 1 0 0.1 -3 M0 0 L0 0.1', 'M-2 -3 A3 3 0 1 1 -2 3'];
export function PhilosophersStone({ id, small }: { id: string; small: boolean }) {
  const sparks = useMemo(() => { const r = seeded(59); return Array.from({ length: small ? 5 : 12 }, () => ({ a: r() * 360, d: 1.6 + r() * 1.6, b: r() * 3 })); }, [small]);
  const tri = [0, 1, 2].map((k) => P(-90 + k * 120, 72));
  const sq = [0, 1, 2, 3].map((k) => P(-45 + k * 90, 72));
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="57%" stopColor="#ff3a3a" stopOpacity="0" /><stop offset="68%" stopColor="#ff2a3a" stopOpacity="0.35" /><stop offset="100%" stopColor="#1a0408" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c0" /><stop offset="0.5" stopColor="#e8b04a" /><stop offset="1" stopColor="#8a5a14" /></linearGradient>
        <radialGradient id={`${id}-stone`} cx="38%" cy="32%" r="70%"><stop offset="0" stopColor="#ffd0d0" /><stop offset="0.3" stopColor="#ff3a4a" /><stop offset="0.75" stopColor="#a8061e" /><stop offset="1" stopColor="#40020a" /></radialGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ff8a7a" stopOpacity="0.9" /><stop offset="1" stopColor="#ff2a3a" stopOpacity="0" /></radialGradient>
        <mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="-45" y="-45" width="190" height="190"><rect x="-45" y="-45" width="190" height="190" fill="#fff" /><circle cx="50" cy="50" r="53" fill="#000" /></mask>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-glow)`} />
      {/* the circle of the great work, turning */}
      <g mask={`url(#${id}-hole)`}>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="48s" repeatCount="indefinite" />
          <circle cx="50" cy="50" r="72" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="1.6" />
          <circle cx="50" cy="50" r="78" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="0.8" />
          <path d={`M${tri.map(([x, y]) => `${x} ${y}`).join(' L')} Z`} fill="none" stroke="#ffd27a" strokeWidth="1.2" />
          {!small && <path d={`M${sq.map(([x, y]) => `${x} ${y}`).join(' L')} Z`} fill="none" stroke="#ff8a6a" strokeWidth="1" />}
          {around(6, 75).map(([x, y], k) => <path key={k} d={SIGNS[k]} transform={`translate(${x} ${y})`} fill="none" stroke="#fff0c0" strokeWidth="0.9" />)}
        </g>
      </g>
      <circle cx="50" cy="50" r="56" fill="none" stroke="#ff2a3a" strokeWidth="5" opacity="0.3" />
      <circle cx="50" cy="50" r="53.4" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#2a0408" strokeWidth="1" />
      {/* gold sparks drawn up into the stone, round the photo */}
      <g mask={`url(#${id}-hole)`}>
      {sparks.map((s, k) => {
        const [x, y] = P(s.a, 70);
        return (
          <circle key={k} r="1" fill="#ffe8a8">
            <animate attributeName="cx" values={`${x};50`} dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
            <animate attributeName="cy" values={`${y};-16`} dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
      </g>
      {/* the stone */}
      <g transform="translate(50 -16)">
        <circle r="16" fill={`url(#${id}-halo)`}><animate attributeName="r" values="12;19;12" dur="2.2s" repeatCount="indefinite" /></circle>
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -2.4;0 0" dur="3s" repeatCount="indefinite" />
          <path d="M0 -10 L7 -4 L6 6 L0 10 L-6 6 L-7 -4 Z" fill={`url(#${id}-stone)`} stroke="#ffd27a" strokeWidth="0.8" />
          <path d="M0 -10 L2 -2 L7 -4 M2 -2 L6 6 M2 -2 L-2 3 L-6 6 M-2 3 L0 10 M-2 3 L-7 -4" fill="none" stroke="#ff9a9a" strokeWidth="0.4" opacity="0.7" />
          <path d="M-3 -6 L-1 -7 L-2 -3 Z" fill="#ffffff" opacity="0.8" />
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Black Cat */
/** A black cat sits on top of the frame: its tail sways, its green eyes blink and its ear twitches. */
export function BlackCat({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b48cff" /><stop offset="1" stopColor="#3a1a6a" /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="3.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e8d8ff" strokeWidth="0.8" />
      <g transform="translate(62 -2)">
        {/* tail, hanging down over the rim and swaying */}
        <path d="M12 2 C24 0 32 6 36 18" fill="none" stroke="#0e0a14" strokeWidth="3.4" strokeLinecap="round">
          <animate attributeName="d" values="M12 2 C24 0 32 6 36 18;M12 2 C26 -2 38 2 42 12;M12 2 C24 0 32 6 36 18" dur="2.6s" repeatCount="indefinite" />
        </path>
        <ellipse cx="4" cy="-2" rx="11" ry="7.4" fill="#0e0a14" />
        <circle cx="-6" cy="-10" r="7" fill="#0e0a14" />
        <path d="M-12 -14 L-12 -22 L-7 -16 Z" fill="#0e0a14" />
        <path d="M-1 -15 L-1 -23 L-5 -17 Z" fill="#0e0a14"><animateTransform attributeName="transform" type="rotate" values="0 -2 -16;0 -2 -16;-18 -2 -16;0 -2 -16" keyTimes="0;0.8;0.85;1" dur="4s" repeatCount="indefinite" /></path>
        {[-9, -3].map((x) => (
          <ellipse key={x} cx={x} cy="-10" rx="1.6" ry="1.8" fill="#7aff6a">
            <animate attributeName="ry" values="1.8;1.8;0.2;1.8" keyTimes="0;0.9;0.95;1" dur="3.4s" repeatCount="indefinite" />
          </ellipse>
        ))}
        {!small && <path d="M-6 -7 l-1 1 M-6 -7 l1 1" stroke="#ff8ab0" strokeWidth="0.6" />}
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Broomstick */
/** A broomstick flies round the photo leaving a trail of sparkles. */
export function Broomstick({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb84a" /><stop offset="1" stopColor="#6a2a8a" /></linearGradient></defs>
      <circle cx="50" cy="50" r="53.6" fill="none" stroke={`url(#${id}-r)`} strokeWidth="2.6" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff0d8" strokeWidth="0.8" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="5s" repeatCount="indefinite" />
        {Array.from({ length: small ? 4 : 9 }, (_, k) => {
          const [x, y] = P(-100 - k * 8, 64);
          return <circle key={k} cx={x} cy={y} r={1.6 - k * 0.12} fill={k % 2 ? '#ffd86a' : '#e8c8ff'} opacity={1 - k * 0.1} />;
        })}
        <g transform={`translate(${P(-90, 64)[0]} ${P(-90, 64)[1]})`}>
          <g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="0.8s" repeatCount="indefinite" />
            <line x1="-12" y1="0" x2="10" y2="0" stroke="#8a5a2a" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M-12 -1 L-22 -5 L-24 0 L-22 5 L-12 1 Z" fill="#e8b04a" stroke="#8a5a14" strokeWidth="0.5" />
            <path d="M-14 0 L-23 -2 M-14 0 L-23 2" stroke="#8a5a14" strokeWidth="0.4" />
            <rect x="-13" y="-2" width="2" height="4" fill="#6a2a8a" />
          </g>
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Spell Book */
/** An open spell book under the photo: its pages turn, and glowing letters float up off them. */
export function SpellBook({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e8c8ff" /><stop offset="1" stopColor="#5a2a9a" /></linearGradient>
        <radialGradient id={`${id}-g`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#d8b8ff" stopOpacity="0.7" /><stop offset="1" stopColor="#d8b8ff" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="3" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#f0e8ff" strokeWidth="0.8" />
      <g transform="translate(50 118)">
        <ellipse cx="0" cy="-2" rx="26" ry="12" fill={`url(#${id}-g)`} />
        <path d="M-26 -4 L0 0 L26 -4 L26 6 L0 10 L-26 6 Z" fill="#4a1a2a" />
        <path d="M-24 -6 Q-12 -10 0 -4 L0 6 Q-12 0 -24 4 Z" fill="#fbf0dc" stroke="#c8a878" strokeWidth="0.5" />
        <path d="M24 -6 Q12 -10 0 -4 L0 6 Q12 0 24 4 Z" fill="#fbf0dc" stroke="#c8a878" strokeWidth="0.5" />
        {[-1, 1].map((s) => [0, 1, 2].map((i) => <line key={`${s}${i}`} x1={s * 4} y1={-3 + i * 2.6} x2={s * 20} y2={-6 + i * 2.6} stroke="#a89068" strokeWidth="0.4" />))}
        {/* a page turning over */}
        <path fill="#fff8ea" stroke="#c8a878" strokeWidth="0.5">
          <animate attributeName="d" values="M0 -4 Q12 -10 24 -6 L24 4 Q12 0 0 6 Z;M0 -4 Q2 -18 2 -20 L2 -10 Q2 -4 0 6 Z;M0 -4 Q-12 -10 -24 -6 L-24 4 Q-12 0 0 6 Z" dur="2.4s" repeatCount="indefinite" />
        </path>
      </g>
      {Array.from({ length: small ? 3 : 7 }, (_, k) => (
        <text key={k} x={k % 2 ? 108 + (k % 3) * 3 : -8 - (k % 3) * 3} y="110" textAnchor="middle" fontSize="5" fill="#e8c8ff" fontFamily="Georgia, serif">
          {['ᚠ', 'ᚱ', 'ᛟ', 'ᚨ', 'ᛉ', 'ᛞ', 'ᚷ'][k]}
          <animate attributeName="y" values="112;30" dur={`${2.6 + (k % 3) * 0.5}s`} begin={`${-k * 0.5}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur={`${2.6 + (k % 3) * 0.5}s`} begin={`${-k * 0.5}s`} repeatCount="indefinite" />
        </text>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
/** Three little potion bottles stand along the bottom of a violet ring. */
export function PotionBottles(_: { id: string; small: boolean }) {
  const bottle = (x: number, c: string, tall: number) => (
    <g key={x} transform={`translate(${x} 118)`}>
      <rect x="-1.6" y={-tall - 4} width="3.2" height="3" fill="#c89a6a" />
      <path d={`M-1.8 ${-tall - 1} L-1.8 ${-tall + 2} C-6 ${-tall + 4} -6 0 0 0 C6 0 6 ${-tall + 4} 1.8 ${-tall + 2} L1.8 ${-tall - 1} Z`} fill={c} stroke="#ffffff" strokeWidth="0.6" opacity="0.92" />
      <ellipse cx="-1.6" cy="-4" rx="0.9" ry="1.8" fill="#ffffff" opacity="0.5" />
    </g>
  );
  return (
    <>
      <circle cx="50" cy="50" r="53.4" fill="none" stroke="#8a5aff" strokeWidth="2.6" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e8d8ff" strokeWidth="0.8" />
      {bottle(38, '#ff5a8a', 9)}{bottle(50, '#6aff8a', 12)}{bottle(62, '#5ac8ff', 8)}
    </>
  );
}
/** A dark ring carved with glowing runes. */
export function RuneCircle({ small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="55" fill="none" stroke="#1a1028" strokeWidth="8" />
      <RuneRing r={55} n={18} c="#c8a8ff" dur={90} small={small} />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#c8a8ff" strokeWidth="0.8" />
    </>
  );
}
/** Red-capped toadstools growing at the foot of a mossy ring. */
export function Toadstools(_: { id: string; small: boolean }) {
  const shroom = (x: number, s: number) => (
    <g key={x} transform={`translate(${x} ${106 + Math.abs(x - 50) * -0.2}) scale(${s})`}>
      <rect x="-1.4" y="-6" width="2.8" height="6" rx="1" fill="#fff4e0" />
      <path d="M-6 -5 C-6 -11 6 -11 6 -5 Z" fill="#e8303a" />
      <circle cx="-2.4" cy="-7.6" r="0.9" fill="#ffffff" /><circle cx="2" cy="-8.4" r="0.7" fill="#ffffff" /><circle cx="3.6" cy="-6.2" r="0.6" fill="#ffffff" />
    </g>
  );
  return (
    <>
      <circle cx="50" cy="50" r="53.4" fill="none" stroke="#4a8a4a" strokeWidth="3" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#c8f0b8" strokeWidth="0.8" />
      {shroom(28, 1)}{shroom(38, 1.3)}{shroom(70, 1.1)}
    </>
  );
}
