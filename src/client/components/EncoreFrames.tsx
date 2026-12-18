import { useMemo } from 'react';

/*
 * New frames for two banners that come back:
 *   "Ribbon & Lace Encore" (2-week frame banner, 25 February to 11 March 2027): the Mythical Teddy Picnic, and the
 *   Legendaries Cherry Bow, Polka Heart and Daisy Chain join the first run's frames.
 *   "Galaxy Rift Encore" (21-day frame banner, 11 March to 1 April 2027): the Mythical Supernova and the Legendaries
 *   Asteroid Belt and Wormhole join Galaxy and Total eclipse.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box; nothing is drawn over it.
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }
const heart = (s: number) => `M0 ${s * 0.9} C${-s * 1.25} ${-s * 0.05} ${-s * 0.62} ${-s * 1.05} 0 ${-s * 0.38} C${s * 0.62} ${-s * 1.05} ${s * 1.25} ${-s * 0.05} 0 ${s * 0.9} Z`;

/* ================================================================ Ribbon & Lace Encore */

/** a strawberry, drawn round 0,0 */
const Berry = () => (
  <g>
    <path d="M0 6 C-5 4 -5.4 -2 -3.6 -3.4 C-2 -4.4 2 -4.4 3.6 -3.4 C5.4 -2 5 4 0 6 Z" fill="#ff4a6a" />
    {[[-2, -1], [1.6, -1.6], [0, 1.6], [-1.6, 3], [2, 2]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="0.4" ry="0.6" fill="#ffe8a8" />)}
    <path d="M-3.4 -3.6 L-1.4 -2.6 L0 -4.6 L1.4 -2.6 L3.4 -3.6 L1.6 -5.2 L0 -6.4 L-1.6 -5.2 Z" fill="#5ab86a" />
  </g>
);

/* ---------------------------------------------------------------- Mythical: Teddy Picnic */
/** A honey-brown teddy bear hugs the photo: round ears with a gingham bow peek over the top, soft paws hold the
 *  bottom, and a teacup, strawberries and little hearts float round on the breeze of a picnic afternoon. */
export function TeddyPicnic({ id, small }: { id: string; small: boolean }) {
  const ear = (a: number, bow: boolean) => {
    const [x, y] = P(a, 56);
    return (
      <g transform={`translate(${x} ${y})`}>
        <g>
          <animateTransform attributeName="transform" type="rotate" values={`${bow ? -5 : 5};${bow ? 5 : -5};${bow ? -5 : 5}`} dur="3s" repeatCount="indefinite" />
          <circle r="13" fill={`url(#${id}-fur)`} stroke="#8a5a2a" strokeWidth="1.4" />
          <circle r="7.4" fill="#ffd8b8" />
          {bow && (
            <g transform="translate(9 -9) rotate(20)">
              <path d="M0 0 L-8 -5 L-8 5 Z M0 0 L8 -5 L8 5 Z" fill="#ff7a98" stroke="#d84a6a" strokeWidth="0.6" />
              <path d="M-7 -3 L-1 -1 M-7 3 L-1 1 M7 -3 L1 -1 M7 3 L1 1 M-5 -4 L-5 4 M5 -4 L5 4" stroke="#ffffff" strokeWidth="0.6" opacity="0.8" />
              <circle r="2" fill="#ff5a80" />
            </g>
          )}
        </g>
      </g>
    );
  };
  const paw = (a: number, delay: string) => {
    const [x, y] = P(a, 56);
    return (
      <g transform={`translate(${x} ${y}) rotate(${a - 90})`}>
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -2.4;0 0" dur="2.2s" begin={delay} repeatCount="indefinite" />
          <ellipse cx="0" cy="0" rx="11" ry="9" fill={`url(#${id}-fur)`} stroke="#8a5a2a" strokeWidth="1.4" />
          <ellipse cx="0" cy="1.6" rx="5" ry="4" fill="#ffd8b8" />
          {[-5, 0, 5].map((dx) => <circle key={dx} cx={dx} cy="-4.4" r="1.8" fill="#ffd8b8" />)}
        </g>
      </g>
    );
  };
  const floaters = useMemo(() => {
    const r = seeded(13);
    return Array.from({ length: small ? 4 : 9 }, (_, k) => ({ a: -160 + k * (140 / Math.max(1, (small ? 4 : 9) - 1)) + (k % 2 ? 180 : 0), kind: k % 3, d: 3 + r() * 2, b: r() * 4 }));
  }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-fur`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#f0c08a" /><stop offset="0.7" stopColor="#c88a4a" /><stop offset="1" stopColor="#a86a34" /></radialGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="62%" stopColor="#ffd0dc" stopOpacity="0" /><stop offset="76%" stopColor="#ffc0d0" stopOpacity="0.7" /><stop offset="100%" stopColor="#ffc0d0" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="80" fill={`url(#${id}-halo)`}><animate attributeName="opacity" values="0.55;1;0.55" dur="2.6s" repeatCount="indefinite" /></circle>
      {/* a gingham picnic ring round the photo */}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ff9ab4" strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="6" strokeDasharray="3 3" opacity="0.65" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#d86a8a" strokeWidth="1" />
      {/* picnic things floating round */}
      {floaters.map((f, k) => {
        const [x, y] = P(f.a, 74);
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <g>
              <animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur={`${f.d}s`} begin={`${-f.b}s`} repeatCount="indefinite" />
              {f.kind === 0 ? <Berry /> : f.kind === 1 ? <path d={heart(3.6)} fill="#ff7a98" /> : (
                <g>
                  <path d="M-5 -3 L5 -3 L4 3 Q0 5 -4 3 Z" fill="#ffffff" stroke="#ff9ab4" strokeWidth="0.8" />
                  <path d="M5 -1.6 Q8 -1 5 1.6" fill="none" stroke="#ff9ab4" strokeWidth="0.8" />
                  <path d="M-4 -3 Q0 -2 4 -3" stroke="#c88a4a" strokeWidth="1" />
                  {[-2, 1].map((sx) => <path key={sx} d={`M${sx} -5 q1 -2 0 -4`} fill="none" stroke="#ffffff" strokeWidth="0.7"><animate attributeName="opacity" values="0;0.9;0" dur="1.6s" repeatCount="indefinite" /></path>)}
                </g>
              )}
            </g>
          </g>
        );
      })}
      {ear(-128, false)}
      {ear(-52, true)}
      {paw(112, '0s')}
      {paw(68, '-1.1s')}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Cherry Bow */
/** A pink satin ring tied with a bow at the top, pairs of cherries swinging from it. */
export function CherryBow({ id, small }: { id: string; small: boolean }) {
  const pair = (a: number, k: number) => {
    const [x, y] = P(a, 56);
    return (
      <g key={k} transform={`translate(${x} ${y})`}>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-10;10;-10" dur={`${2 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
          <path d="M0 0 Q-3 6 -4 10 M0 0 Q3 6 4 10" fill="none" stroke="#4a8a3a" strokeWidth="0.8" />
          <ellipse cx="1.4" cy="0" rx="2.6" ry="1.2" fill="#5ab86a" />
          <circle cx="-4" cy="12" r="3.2" fill={`url(#${id}-c)`} /><circle cx="4" cy="12" r="3.2" fill={`url(#${id}-c)`} />
        </g>
      </g>
    );
  };
  return (
    <>
      <defs>
        <radialGradient id={`${id}-c`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ff9aa8" /><stop offset="0.5" stopColor="#e8102e" /><stop offset="1" stopColor="#7a0414" /></radialGradient>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe0ea" /><stop offset="0.5" stopColor="#ff9ab4" /><stop offset="1" stopColor="#e86a8a" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-s)`} strokeWidth="4.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="0.9" />
      {(small ? [180, 0] : [160, 200, 20, -20]).map((a, k) => pair(a, k))}
      <g transform="translate(50 -10)">
        <path d="M0 0 L-14 -8 Q-16 0 -14 8 Z M0 0 L14 -8 Q16 0 14 8 Z" fill={`url(#${id}-s)`} stroke="#d84a6a" strokeWidth="0.8" />
        <path d="M-2 2 L-12 8 L-8 9 L-9 11 Z M2 2 L12 8 L8 9 L9 11 Z" fill="#ff9ab4" stroke="#d84a6a" strokeWidth="0.6" />
        <circle r="3" fill="#ff7a98" stroke="#d84a6a" strokeWidth="0.6" />
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Polka Heart */
/** A cream ring with pink polka dots; little hearts bubble up from it and float away. */
export function PolkaHeart({ small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#fff4f0" strokeWidth="6.4" />
      {around(small ? 14 : 24, 54).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.6" fill={k % 2 ? '#ff9ab4' : '#ffc0d0'} />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#f0a8bc" strokeWidth="1" />
      {(small ? [-60, -120] : [-30, -70, -110, -150, 200, -20]).map((a, k) => {
        const [x, y] = P(a, 60);
        const [x2, y2] = P(a, 84);
        return (
          <path key={k} d={heart(3)} fill={k % 2 ? '#ff7a98' : '#ffb3c8'}>
            <animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x2} ${y2}`} dur="2.6s" begin={`${-k * 0.45}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.6s" begin={`${-k * 0.45}s`} repeatCount="indefinite" />
          </path>
        );
      })}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Daisy Chain */
/** A chain of daisies turns slowly round the photo, and a bee buzzes along it. */
export function DaisyChain({ small }: { id: string; small: boolean }) {
  const n = small ? 10 : 16;
  return (
    <>
      <circle cx="50" cy="50" r="56" fill="none" stroke="#8ac878" strokeWidth="1.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#f4fff0" strokeWidth="0.9" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="60s" repeatCount="indefinite" />
        {around(n, 56).map(([x, y], k) => (
          <g key={k} transform={`translate(${x} ${y}) rotate(${k * 22})`}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <ellipse key={a} cx="0" cy="-3.2" rx="1.4" ry="2.6" fill="#ffffff" stroke="#e8e0d0" strokeWidth="0.3" transform={`rotate(${a})`} />)}
            <circle r="1.8" fill="#ffd24a" />
          </g>
        ))}
      </g>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="360 50 50;0 50 50" dur="9s" repeatCount="indefinite" />
        <g transform={`translate(${P(-90, 66)[0]} ${P(-90, 66)[1]})`}>
          <g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="0.5s" repeatCount="indefinite" />
            <ellipse cx="0" cy="0" rx="3.4" ry="2.4" fill="#ffd24a" stroke="#3a2a10" strokeWidth="0.4" />
            <path d="M-1 -2.2 L-1 2.2 M1 -2.2 L1 2.2" stroke="#3a2a10" strokeWidth="0.8" />
            <ellipse cx="-0.6" cy="-3" rx="1.6" ry="1" fill="#e8f4ff" opacity="0.85"><animate attributeName="ry" values="1;0.3;1" dur="0.15s" repeatCount="indefinite" /></ellipse>
            <ellipse cx="1" cy="-3" rx="1.6" ry="1" fill="#e8f4ff" opacity="0.85"><animate attributeName="ry" values="0.3;1;0.3" dur="0.15s" repeatCount="indefinite" /></ellipse>
          </g>
        </g>
      </g>
    </>
  );
}

/* ================================================================ Galaxy Rift Encore */

/* ---------------------------------------------------------------- Mythical: Supernova */
/** A star dies behind the photo. A nebula of cyan, magenta and gold glows round it and slowly turns; a corona of
 *  flickering spikes always burns at the rim; a blazing star sits at the top with a lens flare. Every few seconds it
 *  goes supernova: the rim flashes white, long rays shoot out, two shells of gas and a shock wave ring outward,
 *  and debris streaks off into the dark. */
export function Supernova({ id, small }: { id: string; small: boolean }) {
  const debris = useMemo(() => { const r = seeded(97); return Array.from({ length: small ? 12 : 30 }, () => ({ a: r() * 360, l: 70 + r() * 30, d: 2.4 + r() * 1.6, b: r() * 4, c: r() > 0.5 ? '#9af4ff' : '#ff9ae6' })); }, [small]);
  const spikes = useMemo(() => { const r = seeded(31); return Array.from({ length: small ? 18 : 40 }, (_, k) => ({ a: (k * 360) / (small ? 18 : 40) + r() * 4, l: 60 + r() * 16, w: 0.8 + r() * 1.4, d: 0.8 + r() * 1.4, b: r() * 2, c: ['#ffffff', '#ffd6f4', '#b8f6ff', '#ffe9a8'][k % 4] })); }, [small]);
  const stars = useMemo(() => { const r = seeded(53); return Array.from({ length: small ? 8 : 22 }, () => ({ a: r() * 360, rr: 66 + r() * 28, s: 0.4 + r() * 0.8, d: 1.2 + r() * 2.4, b: r() * 3 })); }, [small]);
  const rays = small ? 12 : 24;
  const cloud = (cx: number, cy: number, rx: number, ry: number, fill: string, k: number) => (
    <ellipse key={k} cx={cx} cy={cy} rx={rx} ry={ry} fill={fill}>
      <animate attributeName="opacity" values="0.55;0.95;0.55" dur={`${4 + k}s`} repeatCount="indefinite" />
    </ellipse>
  );
  return (
    <>
      <defs>
        <radialGradient id={`${id}-neb1`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ff4ad8" stopOpacity="0.75" /><stop offset="1" stopColor="#ff4ad8" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-neb2`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#3fe6ff" stopOpacity="0.7" /><stop offset="1" stopColor="#3fe6ff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-neb3`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#8a4aff" stopOpacity="0.8" /><stop offset="1" stopColor="#8a4aff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-neb4`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffc46a" stopOpacity="0.6" /><stop offset="1" stopColor="#ffc46a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-core`} cx="50%" cy="50%" r="50%"><stop offset="52%" stopColor="#ffffff" stopOpacity="1" /><stop offset="60%" stopColor="#fff4c4" stopOpacity="0.85" /><stop offset="74%" stopColor="#ff9ae6" stopOpacity="0.45" /><stop offset="100%" stopColor="#5a1aaa" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-shell`} cx="50%" cy="50%" r="50%"><stop offset="70%" stopColor="#3fe6ff" stopOpacity="0" /><stop offset="88%" stopColor="#3fe6ff" stopOpacity="0.7" /><stop offset="100%" stopColor="#3fe6ff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-shell2`} cx="50%" cy="50%" r="50%"><stop offset="70%" stopColor="#ff4ad8" stopOpacity="0" /><stop offset="88%" stopColor="#ff4ad8" stopOpacity="0.65" /><stop offset="100%" stopColor="#ff4ad8" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-flare`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor="#fff4c4" stopOpacity="0.9" /><stop offset="1" stopColor="#ff9ae6" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-ray`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity="1" /><stop offset="1" stopColor="#9af4ff" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor="#ffb8f0" /><stop offset="0.65" stopColor="#c8a8ff" /><stop offset="1" stopColor="#7af0ff" /></linearGradient>
        <mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="-45" y="-45" width="190" height="190"><rect x="-45" y="-45" width="190" height="190" fill="#fff" /><circle cx="50" cy="50" r="51" fill="#000" /></mask>
      </defs>
      <g mask={`url(#${id}-hole)`}>
        {/* the nebula, slowly turning */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="60s" repeatCount="indefinite" />
          {cloud(4, 18, 46, 30, `url(#${id}-neb1)`, 0)}
          {cloud(100, 84, 48, 32, `url(#${id}-neb2)`, 1)}
          {cloud(96, 6, 40, 34, `url(#${id}-neb3)`, 2)}
          {cloud(2, 92, 42, 30, `url(#${id}-neb3)`, 3)}
          {!small && cloud(50, -18, 36, 20, `url(#${id}-neb4)`, 4)}
          {!small && cloud(50, 120, 36, 20, `url(#${id}-neb2)`, 5)}
        </g>
        {/* the dying star's glow, building and bursting */}
        <circle cx="50" cy="50" r="80" fill={`url(#${id}-core)`}>
          <animate attributeName="r" values="80;86;108;86;80" keyTimes="0;0.4;0.5;0.75;1" dur="5s" repeatCount="indefinite" />
        </circle>
        {/* the corona: spikes that always flicker at the rim */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 50 50;-360 50 50" dur="90s" repeatCount="indefinite" />
          {spikes.map((s, k) => (
            <g key={k} transform={`rotate(${s.a} 50 50)`}>
              <path d={`M${50 - s.w} 0 L50 ${50 - s.l} L${50 + s.w} 0 Z`} fill={s.c} opacity="0.7">
                <animate attributeName="opacity" values="0.35;0.95;0.35" dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
              </path>
            </g>
          ))}
        </g>
        {/* long rays at the burst */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 50 50;30 50 50" dur="5s" repeatCount="indefinite" />
          {Array.from({ length: rays }, (_, k) => (
            <g key={k} transform={`rotate(${(k * 360) / rays} 50 50)`}>
              <path d={`M48.4 0 L50 ${k % 2 ? -44 : -32} L51.6 0 Z`} fill={`url(#${id}-ray)`}>
                <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.45;0.52;0.8;1" dur="5s" repeatCount="indefinite" />
              </path>
            </g>
          ))}
        </g>
        {/* two shells of gas, blooming outward */}
        {[[`url(#${id}-shell)`, 0], [`url(#${id}-shell2)`, -0.4]].map(([fill, b], k) => (
          <circle key={k} cx="50" cy="50" r="60" fill={fill as string}>
            <animate attributeName="r" values="52;52;98" keyTimes="0;0.5;1" dur="5s" begin={`${b}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.5;0.6;1" dur="5s" begin={`${b}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {/* the shock wave */}
        <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.4">
          <animate attributeName="r" values="52;52;100" keyTimes="0;0.5;1" dur="5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.5;0.55;1" dur="5s" repeatCount="indefinite" />
          <animate attributeName="stroke-width" values="4;4;0.3" keyTimes="0;0.5;1" dur="5s" repeatCount="indefinite" />
        </circle>
      </g>
      {/* twinkling stars in the dark */}
      {stars.map((s, k) => {
        const [x, y] = P(s.a, s.rr);
        return (
          <circle key={k} cx={x} cy={y} r={s.s} fill="#ffffff">
            <animate attributeName="opacity" values="0.2;1;0.2" dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
      {/* debris streaking away */}
      {debris.map((d, k) => {
        const [x1, y1] = P(d.a, 56); const [x2, y2] = P(d.a, d.l + 20);
        return (
          <circle key={k} r="1" fill={d.c}>
            <animate attributeName="cx" values={`${x1};${x2}`} dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
            <animate attributeName="cy" values={`${y1};${y2}`} dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0" dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
      {/* the rim: a bright ring that flashes white at each burst, with a fine dotted orbit outside */}
      <circle cx="50" cy="50" r="58" fill="none" stroke="#c8a8ff" strokeWidth="0.7" strokeDasharray="0.6 3" strokeLinecap="round" opacity="0.8">
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="30s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="53" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="3.2" />
      <circle cx="50" cy="50" r="53" fill="none" stroke="#ffffff" strokeWidth="3.4" opacity="0">
        <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.46;0.5;0.62;1" dur="5s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#1a0a3a" strokeWidth="0.9" />
      {/* the blazing star at the top, with its lens flare (cut where it would cross the photo) */}
      <g mask={`url(#${id}-hole)`}>
      <g transform="translate(78 -2)">
        <circle r="12" fill={`url(#${id}-flare)`}>
          <animate attributeName="r" values="10;14;24;13;10" keyTimes="0;0.4;0.5;0.75;1" dur="5s" repeatCount="indefinite" />
        </circle>
        <g>
          <animateTransform attributeName="transform" type="scale" values="1;1.15;1.9;1.1;1" keyTimes="0;0.4;0.5;0.75;1" dur="5s" repeatCount="indefinite" />
          <path d="M0 -16 L1.4 -1.4 L16 0 L1.4 1.4 L0 16 L-1.4 1.4 L-16 0 L-1.4 -1.4 Z" fill="#ffffff" />
          <path d="M0 -7 L0.8 -0.8 L7 0 L0.8 0.8 L0 7 L-0.8 0.8 L-7 0 L-0.8 -0.8 Z" fill="#fff4c4" transform="rotate(45)" />
          <circle r="2.6" fill="#ffffff" />
        </g>
        {!small && <line x1="-30" y1="0" x2="30" y2="0" stroke="#b8f6ff" strokeWidth="0.5" opacity="0.6"><animate attributeName="opacity" values="0.3;0.8;0.3" dur="2s" repeatCount="indefinite" /></line>}
      </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Asteroid Belt */
/** A tilted belt of tumbling rocks circles the photo, catching the starlight. */
export function AsteroidBelt({ id, small }: { id: string; small: boolean }) {
  const rocks = useMemo(() => { const r = seeded(61); return Array.from({ length: small ? 12 : 26 }, () => ({ a: r() * 360, rr: 60 + r() * 10, s: 1.2 + r() * 2.6, spin: 2 + r() * 4, pts: Array.from({ length: 6 }, () => 0.7 + r() * 0.5) })); }, [small]);
  return (
    <>
      <defs><radialGradient id={`${id}-rock`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#e8d8c8" /><stop offset="0.6" stopColor="#8a7a6a" /><stop offset="1" stopColor="#3a2e28" /></radialGradient></defs>
      <circle cx="50" cy="50" r="53" fill="none" stroke="#8a6aff" strokeWidth="2.4" opacity="0.7" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e8e0ff" strokeWidth="0.8" />
      <g transform="translate(50 50) scale(1 0.92) translate(-50 -50)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="40s" repeatCount="indefinite" />
          {rocks.map((k, i) => {
            const [x, y] = P(k.a, k.rr);
            const d = k.pts.map((m, j) => { const a = (j * Math.PI) / 3; return `${(Math.cos(a) * k.s * m).toFixed(2)} ${(Math.sin(a) * k.s * m).toFixed(2)}`; }).join(' L');
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <path d={`M${d} Z`} fill={`url(#${id}-rock)`}>
                  <animateTransform attributeName="transform" type="rotate" values="0;360" dur={`${k.spin}s`} repeatCount="indefinite" />
                </path>
              </g>
            );
          })}
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Wormhole */
/** A violet spiral turns round the photo like a tunnel through space, pulling specks of starlight into it. */
export function Wormhole({ id, small }: { id: string; small: boolean }) {
  const arms = small ? 3 : 5;
  return (
    <>
      <defs><radialGradient id={`${id}-w`} cx="50%" cy="50%" r="50%"><stop offset="61%" stopColor="#1a0a3a" stopOpacity="0" /><stop offset="68%" stopColor="#6a3aff" stopOpacity="0.55" /><stop offset="100%" stopColor="#0a0420" stopOpacity="0" /></radialGradient></defs>
      <circle cx="50" cy="50" r="84" fill={`url(#${id}-w)`} />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;-360 50 50" dur="8s" repeatCount="indefinite" />
        {Array.from({ length: arms }, (_, k) => {
          const a0 = (k * 360) / arms;
          const pts = Array.from({ length: 12 }, (_, i) => P(a0 + i * 12, 54 + i * 2.6));
          return <path key={k} d={`M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`} fill="none" stroke={k % 2 ? '#c8a8ff' : '#7ae8ff'} strokeWidth={1.4} strokeLinecap="round" opacity="0.8" />;
        })}
      </g>
      {Array.from({ length: small ? 4 : 10 }, (_, k) => {
        const a = (k * 360) / (small ? 4 : 10);
        const [x1, y1] = P(a, 88); const [x2, y2] = P(a + 60, 54);
        return (
          <circle key={k} r="0.9" fill="#ffffff">
            <animate attributeName="cx" values={`${x1};${x2}`} dur="2.2s" begin={`${-k * 0.22}s`} repeatCount="indefinite" />
            <animate attributeName="cy" values={`${y1};${y2}`} dur="2.2s" begin={`${-k * 0.22}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="2.2s" begin={`${-k * 0.22}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
      <circle cx="50" cy="50" r="52.4" fill="none" stroke="#c8a8ff" strokeWidth="2" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#0a0420" strokeWidth="0.9" />
    </>
  );
}
