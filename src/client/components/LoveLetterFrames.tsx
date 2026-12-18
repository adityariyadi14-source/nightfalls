import { useMemo } from 'react';

/*
 * "Love Letter" (21-day frame banner, 28 January to 18 February 2027): Valentine's, written by hand and sealed in wax.
 * Mythicals (pick one): Cupid's Arrow, Sealed Letter. Legendaries: Petal Rain, Lovebirds, Candy Hearts.
 * Epics: Heart Stitch, Kiss Mark, Love Note.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box; nothing is drawn over it.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }
/** a heart with its point down, centred on 0,0 */
const heart = (s: number) => `M0 ${s * 0.9} C${-s * 1.25} ${-s * 0.05} ${-s * 0.62} ${-s * 1.05} 0 ${-s * 0.38} C${s * 0.62} ${-s * 1.05} ${s * 1.25} ${-s * 0.05} 0 ${s * 0.9} Z`;

/** a feathered wing, drawn from its root at 0,0 out to the left */
function Wing({ fill, edge }: { fill: string; edge: string }) {
  return (
    <g>
      {[0, 1, 2, 3, 4].map((k) => (
        <path key={k} d={`M0 0 C${-8 - k * 3} ${-10 + k * 4} ${-18 - k * 4} ${-6 + k * 6} ${-24 - k * 2} ${2 + k * 5} C${-14 - k * 2} ${4 + k * 3} ${-6} ${3 + k} 0 0 Z`} fill={fill} stroke={edge} strokeWidth="0.5" opacity={1 - k * 0.08} />
      ))}
      <path d="M0 0 C-6 -8 -14 -10 -20 -6 C-12 -4 -6 -1 0 0 Z" fill="#ffffff" stroke={edge} strokeWidth="0.5" />
    </g>
  );
}

/* ---------------------------------------------------------------- Mythical: Cupid's Arrow */
/** A pair of little wings beats at the top, a golden arrow circles the photo trailing hearts,
 *  and every lap it lands in the big heart below, which beats and bursts into sparks. */
export function CupidsArrow({ id, small }: { id: string; small: boolean }) {
  const trail = small ? 4 : 8;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="50%" stopColor="#ff6f9a" stopOpacity="0" /><stop offset="68%" stopColor="#ff4f86" stopOpacity="0.45" /><stop offset="100%" stopColor="#7a0a3a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff4cc" /><stop offset="0.5" stopColor="#f0c060" /><stop offset="1" stopColor="#a8701c" /></linearGradient>
        <radialGradient id={`${id}-heart`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#ffc0d4" /><stop offset="0.45" stopColor="#ff3a6e" /><stop offset="1" stopColor="#a8063a" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="1.6s" repeatCount="indefinite" /></circle>
      {/* the rim: rose and gold, a dotted line of tiny hearts round it */}
      <circle cx="50" cy="50" r="55" fill="none" stroke="#ff4f86" strokeWidth="7" opacity="0.25" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.6" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe3ec" strokeWidth="1" />
      {!small && around(18, 59).map(([x, y], k) => (
        <path key={k} d={heart(1.6)} transform={`translate(${x} ${y})`} fill="#ffb3c8">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" begin={`${-k * 0.11}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* the wings, beating */}
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${50 + s * 12} -6) scale(${-s} 1)`}>
          <g>
            <animateTransform attributeName="transform" type="rotate" values="8;-16;8" dur="0.9s" repeatCount="indefinite" />
            <Wing fill="#fff4f8" edge="#e88aa8" />
          </g>
        </g>
      ))}
      <path d={heart(5)} transform="translate(50 -6)" fill={`url(#${id}-heart)`} stroke="#fff4cc" strokeWidth="0.8" />
      {/* the arrow, flying round, hearts streaming behind it */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-90 50 50;270 50 50" dur="4.2s" repeatCount="indefinite" />
        {Array.from({ length: trail }, (_, k) => {
          const [x, y] = P(-12 - k * 9, 66);
          return <path key={k} d={heart(2.6 - k * 0.22)} transform={`translate(${x} ${y})`} fill="#ff6f9a" opacity={0.9 - k * (0.8 / trail)} />;
        })}
        <g transform={`translate(${P(0, 66)[0]} ${P(0, 66)[1]}) rotate(90)`}>
          <line x1="-14" y1="0" x2="10" y2="0" stroke={`url(#${id}-gold)`} strokeWidth="1.6" />
          <path d="M10 -3.6 L16 0 L10 3.6 Z" fill="#f0c060" stroke="#a8701c" strokeWidth="0.5" />
          <path d="M-14 0 L-18 -4 L-11 -4 L-8 0 L-11 4 L-18 4 Z" fill="#ff6f9a" stroke="#fff" strokeWidth="0.4" />
        </g>
      </g>
      {/* the big heart below, beating, a burst of sparks each beat */}
      <g transform="translate(50 116)">
        <g>
          <animateTransform attributeName="transform" type="scale" values="1;1.18;1;1.1;1" keyTimes="0;0.15;0.3;0.45;1" dur="1.4s" repeatCount="indefinite" />
          <path d={heart(small ? 9 : 12)} fill={`url(#${id}-heart)`} stroke="#fff4cc" strokeWidth="1.2" />
          <path d="M-5 -6 Q-7 -2 -4 0" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
        </g>
        {!small && [0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <circle cx="0" cy="-10" r="1.2" fill="#fff4cc">
              <animate attributeName="cy" values="-10;-22" dur="1.4s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0" dur="1.4s" repeatCount="indefinite" />
            </circle>
          </g>
        ))}
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Sealed Letter */
/** The photo is tucked into a pink envelope: the flap lifts open, little love notes float up out of it,
 *  and a red wax seal with a heart presses down and shines. */
export function SealedLetter({ id, small }: { id: string; small: boolean }) {
  const notes = useMemo(() => { const r = seeded(77); return Array.from({ length: small ? 3 : 6 }, (_, k) => ({ x: 22 + k * (56 / Math.max(1, (small ? 3 : 6) - 1)), d: 3.4 + r() * 1.6, b: r() * 4, t: -14 + r() * 28 })); }, [small]);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe6ee" /><stop offset="1" stopColor="#f4b8ca" /></linearGradient>
        <linearGradient id={`${id}-flap`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd0de" /><stop offset="1" stopColor="#f29ab4" /></linearGradient>
        <radialGradient id={`${id}-wax`} cx="38%" cy="34%" r="70%"><stop offset="0" stopColor="#ff7a7a" /><stop offset="0.5" stopColor="#c8102e" /><stop offset="1" stopColor="#6a0414" /></radialGradient>
        <mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="-45" y="-45" width="190" height="190"><rect x="-45" y="-45" width="190" height="190" fill="#fff" /><circle cx="50" cy="50" r="51" fill="#000" /></mask>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#ffb3c8" stopOpacity="0" /><stop offset="75%" stopColor="#ff8aac" stopOpacity="0.35" /><stop offset="100%" stopColor="#ff8aac" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="92" fill={`url(#${id}-glow)`} />
      {/* love notes rising out of the open envelope, from behind the photo */}
      <g mask={`url(#${id}-hole)`}>
      {notes.map((n, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`${n.x} 20;${n.x + n.t * 0.4} -6;${n.x + n.t} -40`} dur={`${n.d}s`} begin={`${-n.b}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.7;1" dur={`${n.d}s`} begin={`${-n.b}s`} repeatCount="indefinite" />
          <g transform={`rotate(${n.t})`}>
            <rect x="-6" y="-4.5" width="12" height="9" rx="1" fill="#fffaf2" stroke="#e8a0b4" strokeWidth="0.5" />
            <path d={heart(2)} fill="#ff3a6e" />
          </g>
        </g>
      ))}
      </g>
      {/* the envelope round the photo (cut away where the photo is): its corners show, with the folds */}
      <g mask={`url(#${id}-hole)`}>
      <rect x="-10" y="6" width="120" height="104" rx="5" fill={`url(#${id}-paper)`} stroke="#d87a98" strokeWidth="1" />
      <path d="M-10 110 L50 66 L110 110" fill="none" stroke="#d87a98" strokeWidth="1" />
      <path d="M-10 6 L-10 110 L34 76" fill="#f7c4d4" opacity="0.6" />
      <path d="M110 6 L110 110 L66 76" fill="#f7c4d4" opacity="0.6" />
      {/* the flap, lifting open and settling back */}
      <path fill={`url(#${id}-flap)`} stroke="#d87a98" strokeWidth="1">
        <animate attributeName="d" values="M-10 6 L50 48 L110 6 Z;M-10 6 L50 -30 L110 6 Z;M-10 6 L50 -30 L110 6 Z;M-10 6 L50 48 L110 6 Z" keyTimes="0;0.25;0.75;1" dur="5s" repeatCount="indefinite" />
      </path>
      </g>
      <circle cx="50" cy="50" r="52" fill="none" stroke="#ffffff" strokeWidth="2.2" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#d87a98" strokeWidth="1" />
      {/* the wax seal, pressing down with a shine */}
      <g transform="translate(50 108)">
        <g>
          <animateTransform attributeName="transform" type="scale" values="1.25;0.95;1;1;1.25" keyTimes="0;0.1;0.16;0.9;1" dur="5s" repeatCount="indefinite" />
          <path d="M0 -13 C5 -13 6 -10 9 -9 C12 -7 13 -4 13 0 C13 4 11 6 10 9 C7 12 4 13 0 13 C-4 13 -8 12 -10 9 C-12 6 -13 3 -13 0 C-13 -4 -11 -8 -8 -10 C-5 -12 -3 -13 0 -13 Z" fill={`url(#${id}-wax)`} />
          <circle r="8.4" fill="none" stroke="#7a0414" strokeWidth="0.9" opacity="0.7" />
          <path d={heart(4.2)} fill="#a80a24" stroke="#ff8a8a" strokeWidth="0.6" />
          <ellipse cx="-4.4" cy="-6" rx="3" ry="1.4" fill="#ffffff" opacity="0.45" transform="rotate(-30 -4.4 -6)">
            <animate attributeName="opacity" values="0.1;0.7;0.1" dur="2.4s" repeatCount="indefinite" />
          </ellipse>
        </g>
      </g>
      {/* a ribbon tail under the seal */}
      <path d="M44 118 L40 136 L45 132 L48 138 L50 120 Z M56 118 L60 136 L55 132 L52 138 L50 120 Z" fill="#c8102e" opacity="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Petal Rain */
/** Rose petals drift down past a ring of pink, turning as they fall. */
export function PetalRain({ id, small }: { id: string; small: boolean }) {
  const petals = useMemo(() => { const r = seeded(19); return Array.from({ length: small ? 7 : 16 }, () => ({ x: -30 + r() * 160, d: 4 + r() * 3, b: r() * 6, s: 0.7 + r() * 0.7, sw: (r() - 0.5) * 30, c: r() > 0.5 ? '#ff5a86' : '#ffa0bc' })); }, [small]);
  return (
    <>
      <defs><linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd0dc" /><stop offset="1" stopColor="#e83a6a" /></linearGradient><mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="-45" y="-45" width="190" height="190"><rect x="-45" y="-45" width="190" height="190" fill="#fff" /><circle cx="50" cy="50" r="51" fill="#000" /></mask></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff0f4" strokeWidth="1" />
      {/* petals fall past the photo, never over it */}
      <g mask={`url(#${id}-hole)`}>
      {petals.map((p, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`${p.x} -40;${p.x + p.sw} 50;${p.x} 140`} dur={`${p.d}s`} begin={`${-p.b}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur={`${p.d}s`} begin={`${-p.b}s`} repeatCount="indefinite" />
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0;360" dur={`${p.d * 0.6}s`} repeatCount="indefinite" />
            <path d={`M0 ${-4 * p.s} C${3 * p.s} ${-3 * p.s} ${3 * p.s} ${3 * p.s} 0 ${4 * p.s} C${-2 * p.s} ${2 * p.s} ${-2 * p.s} ${-2 * p.s} 0 ${-4 * p.s} Z`} fill={p.c} />
          </g>
        </g>
      ))}
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Lovebirds */
/** Two little birds sit on a branch at the top and lean in for a kiss; a heart floats up between them. */
export function Lovebirds({ id, small }: { id: string; small: boolean }) {
  const bird = (c: string, belly: string) => (
    <g>
      <ellipse cx="0" cy="0" rx="7" ry="5.6" fill={c} />
      <ellipse cx="1" cy="1.6" rx="4.2" ry="3.2" fill={belly} />
      <circle cx="4.6" cy="-3.6" r="3.8" fill={c} />
      <circle cx="5.6" cy="-4.2" r="0.9" fill="#1a0a10" />
      <path d="M8 -3.6 L10.6 -2.8 L8 -2 Z" fill="#ffb03a" />
      <path d="M-6 -1 L-11 2 L-6 2 Z" fill={c} />
      <path d="M-2 -2 Q-6 2 -1 3" fill="none" stroke="#ffffff" strokeWidth="0.6" opacity="0.6" />
    </g>
  );
  return (
    <>
      <defs><linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#bff0d8" /><stop offset="1" stopColor="#ff8aac" /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="3.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="0.9" />
      {/* the branch along the top, with leaves and blossoms */}
      <path d="M8 -1 Q50 -12 92 -1" fill="none" stroke="#7a4a2a" strokeWidth="2.2" strokeLinecap="round" />
      {[14, 26, 74, 86].map((x, k) => <ellipse key={k} cx={x} cy={k < 2 ? -3 - k : -4 + (k - 2)} rx="3.4" ry="1.6" fill="#6ac08a" transform={`rotate(${k % 2 ? 30 : -30} ${x} -3)`} />)}
      {!small && [20, 80].map((x) => <g key={x} transform={`translate(${x} -6)`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 1.8} cy={Math.sin((a * Math.PI) / 180) * 1.8} r="1.4" fill="#ffb3c8" />)}<circle r="0.9" fill="#ffd24a" /></g>)}
      {/* the two birds, leaning in together */}
      <g transform="translate(40 -13)">
        <g><animateTransform attributeName="transform" type="rotate" values="0 0 4;12 0 4;12 0 4;0 0 4" keyTimes="0;0.3;0.6;1" dur="3s" repeatCount="indefinite" />{bird('#5ac8a0', '#d8ffe8')}</g>
      </g>
      <g transform="translate(60 -13) scale(-1 1)">
        <g><animateTransform attributeName="transform" type="rotate" values="0 0 4;12 0 4;12 0 4;0 0 4" keyTimes="0;0.3;0.6;1" dur="3s" repeatCount="indefinite" />{bird('#ff8aac', '#ffe0ea')}</g>
      </g>
      <path d={heart(3)} fill="#ff3a6e">
        <animateTransform attributeName="transform" type="translate" values="50 -16;50 -16;50 -34" keyTimes="0;0.35;1" dur="3s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.35;0.5;1" dur="3s" repeatCount="indefinite" />
      </path>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Candy Hearts */
/** Pastel conversation hearts sit all round the photo and bob in turn, each with a tiny word on it. */
const CANDY = ['#ffb3c8', '#c8f0d0', '#fff0a8', '#d0c4ff', '#ffd0a8', '#bfe6ff'];
const WORDS = ['XOXO', 'BE MINE', 'CUTIE', 'HUG ME', 'SO SWEET', 'LOVE', 'MY BFF', 'U+ME'];
export function CandyHearts({ small }: { id: string; small: boolean }) {
  const n = small ? 6 : 8;
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffd0dc" strokeWidth="5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="2 3" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e88aa8" strokeWidth="1" />
      {around(n, 62, -90).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="1.8s" begin={`${-k * 0.22}s`} repeatCount="indefinite" />
            <g transform={`rotate(${(k % 2 ? 1 : -1) * 12})`}>
              <path d={heart(small ? 7 : 9)} fill={CANDY[k % CANDY.length]} stroke="#ffffff" strokeWidth="1.2" />
              {!small && <text x="0" y="1.4" textAnchor="middle" fontSize="2.6" fontWeight="800" fill="#e8507a" fontFamily="system-ui, sans-serif">{WORDS[k % WORDS.length]}</text>}
            </g>
          </g>
        </g>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
/** Red running stitches round the photo, with a stitched heart at the top. */
export function HeartStitch(_: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#fff0f2" strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#e8304a" strokeWidth="1.4" strokeDasharray="4 3" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#f4c4cc" strokeWidth="1" />
      <path d={heart(7)} transform="translate(50 -6)" fill="#fff0f2" stroke="#e8304a" strokeWidth="1.2" strokeDasharray="2 1.6" />
    </>
  );
}
/** A lipstick kiss on the corner of a pink ring. */
export function KissMark(_: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ff8aa8" strokeWidth="3" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe0e8" strokeWidth="1" />
      <g transform="translate(92 6) rotate(28)">
        <path d="M-10 0 C-7 -6 -2 -5 0 -2 C2 -5 7 -6 10 0 C6 1 2 1 0 0 C-2 1 -6 1 -10 0 Z" fill="#d8103a" />
        <path d="M-10 0 C-6 7 6 7 10 0 C6 2 -6 2 -10 0 Z" fill="#b80a30" />
        <path d="M-6 -2 Q-3 -3 -1 -1.4" fill="none" stroke="#ff8aa0" strokeWidth="0.6" />
      </g>
    </>
  );
}
/** A scalloped paper edge like a note card, with a tiny heart at the bottom. */
export function LoveNote(_: { id: string; small: boolean }) {
  return (
    <>
      {around(24, 54).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="4.2" fill="#fff6f0" stroke="#f0b8c4" strokeWidth="0.6" />)}
      <circle cx="50" cy="50" r="52.4" fill="none" stroke="#fff6f0" strokeWidth="3.6" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#f0b8c4" strokeWidth="1" />
      <path d={heart(3.4)} transform="translate(50 104)" fill="#ff5a86" />
    </>
  );
}
