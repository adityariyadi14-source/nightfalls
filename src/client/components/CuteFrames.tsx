/*
 * The "Ribbon & Lace" frames: soft, sticker-like rings drawn round a round photo (the photo is the circle
 * at 50,50 with radius 50 inside MythicArt's -45..145 view box). Two Mythicals (Sunny kitten, Black lace)
 * and four Legendaries (Bunny lace, Gingham bloom, Lucky clover, Berry ribbon). All SVG + SMIL.
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));

/** The photo's circle as a sub-path, to cut a hole in a filled shape (with fillRule evenodd). */
const HOLE = ' M100 50 A50 50 0 1 0 0 50 A50 50 0 1 0 100 50 Z';

/** A wavy, flower-like outline with `n` lobes between radius r1 and r2. */
function lobes(n: number, r1: number, r2: number) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i * 360) / n - 90;
    const a1 = a0 + 360 / n;
    const [x0, y0] = P(a0, r1);
    const [cx, cy] = P((a0 + a1) / 2, r2 * 1.08);
    const [x1, y1] = P(a1, r1);
    d += `${i ? '' : `M${x0} ${y0} `}Q${cx} ${cy} ${x1} ${y1} `;
  }
  return d + 'Z';
}

const swing = (deg: number, cx: number, cy: number, dur: number) => (
  <animateTransform attributeName="transform" type="rotate" values={`${-deg} ${cx} ${cy};${deg} ${cx} ${cy};${-deg} ${cx} ${cy}`} dur={`${dur}s`} repeatCount="indefinite" />
);

function Bow({ x, y, s = 1, fill, dark, knot, rot = 0 }: { x: number; y: number; s?: number; fill: string; dark: string; knot?: string; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M-2 2 L-9 20 L-4 18 L-1 23 L1 4 Z" fill={dark} />
      <path d="M2 2 L9 20 L4 18 L1 23 L-1 4 Z" fill={dark} />
      <path d="M0 0 C-6 -10 -20 -12 -20 -2 C-20 8 -6 6 0 0 Z" fill={fill} stroke={dark} strokeWidth="1" />
      <path d="M0 0 C6 -10 20 -12 20 -2 C20 8 6 6 0 0 Z" fill={fill} stroke={dark} strokeWidth="1" />
      <path d="M-4 -3 C-9 -7 -15 -6 -16 -2" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
      <circle r="4" fill={knot ?? fill} stroke={dark} strokeWidth="1" />
    </g>
  );
}

function Heart({ x, y, s, fill, stroke }: { x: number; y: number; s: number; fill: string; stroke?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 3 C-6 -3 -10 2 -6 6 L0 11 L6 6 C10 2 6 -3 0 3 Z" fill={fill} stroke={stroke} strokeWidth={stroke ? 0.8 : 0} />;
}

function Clover({ x, y, s, rot = 0, light, dark }: { x: number; y: number; s: number; rot?: number; light: string; dark: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M0 0 Q3 10 -1 18" fill="none" stroke={dark} strokeWidth="2" strokeLinecap="round" />
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a + 45})`}>
          <path d="M0 0 C-9 -6 -9 -16 -3 -16 C-1 -16 0 -14 0 -12 C0 -14 1 -16 3 -16 C9 -16 9 -6 0 0 Z" fill={light} stroke={dark} strokeWidth="1" />
          <path d="M0 -2 L0 -11" stroke={dark} strokeOpacity="0.35" strokeWidth="0.8" />
        </g>
      ))}
    </g>
  );
}

const Sparkle = ({ x, y, s, c, dur, begin }: { x: number; y: number; s: number; c: string; dur: number; begin: number }) => (
  <path d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`} fill={c}>
    <animate attributeName="opacity" values="0;1;0" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
  </path>
);

/* ---------------------------------------------------------------- Mythical: Sunny kitten */
/** A glowing honey-orange ring with cat ears, whiskers and two paws holding the photo; sparkles twinkle and heart bubbles drift up. */
export function Kitten({ id, small }: { id: string; small: boolean }) {
  const ear = (a: number, flip: boolean) => {
    const [x, y] = P(a, 54);
    return (
      <g transform={`translate(${x} ${y}) rotate(${a + 90})`}>
        <g>
          {swing(flip ? -6 : 6, 0, 4, 3.2)}
          <path d="M-14 6 L-2 -22 Q0 -25 3 -22 L14 6 Z" fill={`url(#${id}-fur)`} stroke="#e07a1f" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M-7 4 L-1 -13 L7 4 Z" fill="#ff9fb0" opacity="0.9" />
        </g>
      </g>
    );
  };
  const paw = (a: number, delay: string) => {
    const [x, y] = P(a, 57);
    return (
      <g transform={`translate(${x} ${y}) rotate(${a - 90})`}>
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -2.5;0 0" dur="2.4s" begin={delay} repeatCount="indefinite" />
          <path d="M-10 9 L-10 0 Q-10 -9 0 -9 Q10 -9 10 0 L10 9 Z" fill="#fff3e2" stroke="#e07a1f" strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="0" cy="0" rx="4.4" ry="3.6" fill="#ff8fa3" />
          {[-6, -2, 2, 6].map((dx, k) => <circle key={k} cx={dx} cy={k === 0 || k === 3 ? -4.6 : -6.6} r="1.8" fill="#ff8fa3" />)}
        </g>
      </g>
    );
  };
  const whiskers = (side: 1 | -1) => (
    <g stroke="#e07a1f" strokeWidth="1.8" strokeLinecap="round">
      {[-6, 0, 6].map((dy, k) => <line key={k} x1={50 + side * 58} y1={62 + dy} x2={50 + side * 78} y2={60 + dy * 1.8} />)}
    </g>
  );
  const sparkles = around(small ? 6 : 10, 74, -70);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-fur`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd56b" /><stop offset="1" stopColor="#ffa43a" /></linearGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="70%" stopColor="#ffb347" stopOpacity="0" /><stop offset="80%" stopColor="#ffcf6b" stopOpacity="0.75" /><stop offset="100%" stopColor="#ffcf6b" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-bub`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.95" /><stop offset="1" stopColor="#ffd6e0" stopOpacity="0.25" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="74" fill={`url(#${id}-halo)`}><animate attributeName="opacity" values="0.55;1;0.55" dur="2.6s" repeatCount="indefinite" /></circle>
      {ear(-128, false)}
      {ear(-52, true)}
      <circle cx="50" cy="50" r="55" fill="none" stroke={`url(#${id}-fur)`} strokeWidth="9" />
      <circle cx="50" cy="50" r="55" fill="none" stroke="#e07a1f" strokeWidth="0.8" strokeDasharray="3 4" opacity="0.7" />
      <circle cx="50" cy="50" r="50.5" fill="none" stroke="#fff6dc" strokeWidth="1.4" />
      {whiskers(-1)}
      {whiskers(1)}
      {paw(118, '0s')}
      {paw(62, '1.2s')}
      {sparkles.map(([x, y], k) => <Sparkle key={k} x={x} y={y} s={k % 2 ? 3 : 4.5} c={k % 3 ? '#fff3a8' : '#ffffff'} dur={1.8 + (k % 3) * 0.5} begin={k * 0.37} />)}
      {/* heart bubbles drifting up past the ears */}
      {(small ? [0, 1] : [0, 1, 2, 3]).map((k) => {
        const x = [-14, 112, 2, 98][k];
        return (
          <g key={k} opacity="0">
            <animate attributeName="opacity" values="0;1;1;0" dur="5s" begin={`${k * 1.25}s`} repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="translate" values={`0 40;${k % 2 ? -6 : 6} -40`} dur="5s" begin={`${k * 1.25}s`} repeatCount="indefinite" />
            <circle cx={x} cy="50" r="8" fill={`url(#${id}-bub)`} stroke="#ffe2ea" strokeWidth="0.8" />
            <Heart x={x} y={46} s={0.6} fill="#ff8fb1" />
          </g>
        );
      })}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Black lace */
/** Black lace scallops, a string of pearls catching the light, a black bow with a silver heart, a stitched heart patch and a swinging key. */
export function Lace({ id, small }: { id: string; small: boolean }) {
  const n = small ? 20 : 28;
  const scallops = around(n, 63);
  const holes = around(n, 63);
  const pearls = around(small ? 22 : 30, 54);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-pearl`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#dcdcd4" /><stop offset="1" stopColor="#8d8d86" /></radialGradient>
        <linearGradient id={`${id}-silver`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#bfc4cc" /><stop offset="1" stopColor="#6c717a" /></linearGradient>
      </defs>
      {/* lace edge */}
      {scallops.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={small ? 9 : 7.2} fill="#141414" />)}
      <circle cx="50" cy="50" r="59" fill="none" stroke="#141414" strokeWidth="10" />
      {holes.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.6" fill="#4a4a4a" />)}
      <circle cx="50" cy="50" r="61" fill="none" stroke="#3a3a3a" strokeWidth="0.8" strokeDasharray="2 2" />
      {/* pearls, a light running round them */}
      {pearls.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r="3.6" fill={`url(#${id}-pearl)`}>
          <animate attributeName="opacity" values="0.75;1;0.75" dur="3s" begin={`${(k / pearls.length) * 3}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {/* the swinging key, right side */}
      <g>
        {swing(10, 112, 46, 3.6)}
        <line x1="112" y1="46" x2="112" y2="56" stroke="#141414" strokeWidth="1.4" />
        <g transform="translate(112 56)" fill="#141414">
          <path d="M0 0 C-7 -6 -12 1 -6 6 L0 11 L6 6 C12 1 7 -6 0 0 Z" />
          <rect x="-1.6" y="10" width="3.2" height="18" />
          <rect x="1.6" y="22" width="5" height="2.6" />
          <rect x="1.6" y="26" width="3.6" height="2.4" />
          <path d="M0 3 C-3 0 -5 3 -3 5 L0 7.5 L3 5 C5 3 3 0 0 3 Z" fill="#9a9a9a" />
        </g>
      </g>
      {/* stitched heart patch with a cross, lower left */}
      <g transform="translate(-6 98) rotate(-14)">
        <path d="M0 -4 C-16 -20 -30 -2 -14 12 L0 24 L14 12 C30 -2 16 -20 0 -4 Z" fill="#141414" />
        <path d="M0 0 C-12 -13 -23 -1 -11 10 L0 19 L11 10 C23 -1 12 -13 0 0 Z" fill="#f6f4ee" stroke="#141414" strokeWidth="1" strokeDasharray="2 1.5" />
        <rect x="-1.8" y="0" width="3.6" height="15" fill="#141414" />
        <rect x="-5.5" y="4" width="11" height="3.4" fill="#141414" />
      </g>
      {/* bow and silver heart, top */}
      <Bow x={50} y={-12} s={small ? 1.2 : 1.35} fill="#1b1b1b" dark="#000000" />
      <path d="M44 -6 Q50 6 56 -6" fill="none" stroke="#141414" strokeWidth="1.2" />
      <path d="M41 -6 Q50 12 59 -6" fill="none" stroke="#141414" strokeWidth="1" opacity="0.8" />
      <g transform="translate(50 -12)">
        <path d="M0 -2 C-6 -9 -12 -2 -6 4 L0 9 L6 4 C12 -2 6 -9 0 -2 Z" fill={`url(#${id}-silver)`} stroke="#ffffff" strokeWidth="0.6" />
        <path d="M-4 -3 L-1 -1" stroke="#fff" strokeWidth="1.2" strokeLinecap="round">
          <animate attributeName="opacity" values="0;1;0" dur="2.2s" repeatCount="indefinite" />
        </path>
      </g>
      <Sparkle x={58} y={-20} s={4} c="#ffffff" dur={2.2} begin={0.4} />
      <Sparkle x={-10} y={86} s={3} c="#e8e8e8" dur={2.6} begin={1.1} />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Bunny lace */
/** A white cloud-lace edge with a dashed stitch, two floppy bunny ears tied with pink bows. */
export function BunnyLace({ small }: { id: string; small: boolean }) {
  const n = small ? 16 : 24;
  const ear = (side: 1 | -1) => (
    <g>
      {swing(4, 50 + side * 30, 2, 3.4)}
      <path d={`M${50 + side * 24} 0 C${50 + side * 42} -22 ${50 + side * 70} -6 ${50 + side * 72} 18 C${50 + side * 60} 12 ${50 + side * 44} 8 ${50 + side * 34} 8 Z`} fill="#ffffff" stroke="#b9a7ad" strokeWidth="1.4" strokeLinejoin="round" />
      <path d={`M${50 + side * 30} 2 C${50 + side * 44} -12 ${50 + side * 62} -2 ${50 + side * 66} 12 C${50 + side * 56} 9 ${50 + side * 44} 6 ${50 + side * 36} 6 Z`} fill="#ffd6e0" />
      <Bow x={50 + side * 30} y={0} s={0.85} fill="#ff9ec0" dark="#d8628f" rot={side * 20} />
    </g>
  );
  return (
    <>
      {around(n, 62).map(([x, y], k) => <circle key={k} cx={x} cy={y} r={small ? 10 : 8.4} fill="#ffffff" stroke="#b9a7ad" strokeWidth="1.2" />)}
      <circle cx="50" cy="50" r="56" fill="none" stroke="#ffffff" strokeWidth="12" />
      <circle cx="50" cy="50" r="55.5" fill="none" stroke="#8d7f85" strokeWidth="1.8" strokeDasharray="4 4" strokeLinecap="round" />
      <circle cx="50" cy="50" r="51" fill="none" stroke="#efe6e9" strokeWidth="2" />
      {ear(-1)}
      {ear(1)}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Gingham bloom */
/** A sky-blue gingham flower ring, scalloped like a cookie cutter, with a soft white rim; it turns slowly. */
export function Gingham({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <pattern id={`${id}-gh`} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#d8ecfb" />
          <rect width="4" height="8" fill="#a9d1f2" opacity="0.7" />
          <rect width="8" height="4" fill="#a9d1f2" opacity="0.7" />
        </pattern>
      </defs>
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="60s" repeatCount="indefinite" />
        <path d={lobes(small ? 8 : 10, 64, 72) + HOLE} fillRule="evenodd" fill="#ffffff" stroke="#c3d6ef" strokeWidth="1.5" />
        <path d={lobes(small ? 8 : 10, 59, 66) + HOLE} fillRule="evenodd" fill={`url(#${id}-gh)`} stroke="#8fbbe6" strokeWidth="1.4" />
      </g>
      <circle cx="50" cy="50" r="51.5" fill="none" stroke="#ffffff" strokeWidth="3" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#8fbbe6" strokeWidth="0.8" strokeDasharray="2 2.5" />
      <Heart x={-6} y={-6} s={0.9} fill="#ffffff" stroke="#8fbbe6" />
      <Heart x={106} y={98} s={0.7} fill="#ffffff" stroke="#8fbbe6" />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Lucky clover */
/** A pale mint glass ring with a fine inner line, a big four-leaf clover and a little one that sway in the breeze. */
export function LuckyClover({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-mint`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c8f5c4" /><stop offset="0.5" stopColor="#9fe3a6" /><stop offset="1" stopColor="#d9f7e3" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="57" fill="none" stroke={`url(#${id}-mint)`} strokeWidth="8" />
      <circle cx="50" cy="50" r="61.5" fill="none" stroke="#7fcf8c" strokeWidth="1" />
      <circle cx="50" cy="50" r="52.5" fill="none" stroke="#ffffff" strokeWidth="1.5" />
      <path d="M8 22 A50 50 0 0 1 40 -4" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.8">
        <animate attributeName="opacity" values="0.3;0.9;0.3" dur="3s" repeatCount="indefinite" />
      </path>
      <g>
        {swing(6, 8, 96, 3)}
        <Clover x={8} y={96} s={1.25} rot={-20} light="#8ddc7e" dark="#3f9a4a" />
      </g>
      <g>
        {swing(8, 96, 10, 2.6)}
        <Clover x={96} y={10} s={0.75} rot={25} light="#b6ecaa" dark="#4fa85a" />
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Berry ribbon */
/** A ring of dark berries with green tips round a pink polka-dot band, tied with a big pink ribbon. */
export function BerryRibbon({ id, small }: { id: string; small: boolean }) {
  const n = small ? 16 : 22;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-berry`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#c43a3a" /><stop offset="1" stopColor="#6e1016" /></radialGradient>
      </defs>
      {around(n, 64).map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={small ? 10 : 8} fill={`url(#${id}-berry)`} />
          <circle cx={x + 2} cy={y - 2} r="1.2" fill="#ffd2d2" opacity="0.7" />
        </g>
      ))}
      {around(n, 58, -90 + 180 / n).map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="3" ry="2" fill="#7fc97a" stroke="#3f8a3f" strokeWidth="0.6" />)}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#f08a98" strokeWidth="7" />
      {around(small ? 16 : 24, 54).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.5" fill="#ffffff" />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffd6dc" strokeWidth="1.2" />
      <g>
        {swing(4, 98, 92, 3)}
        <Bow x={98} y={92} s={1.6} fill="#ffb3c2" dark="#e0667f" rot={-30} />
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Bakery bow */
/** A warm brown ring with a checked bow, a cookie, a little loaf and a glass of milk, plus a speech bubble saying hi. */
export function Bakery({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <pattern id={`${id}-chk`} width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="#e9d6bf" /><rect width="2.5" height="5" fill="#8a5a3a" opacity="0.55" /><rect width="5" height="2.5" fill="#8a5a3a" opacity="0.55" />
        </pattern>
        <linearGradient id={`${id}-crust`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e7a85a" /><stop offset="1" stopColor="#a8652a" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="56" fill="none" stroke="#6b4226" strokeWidth="10" />
      <circle cx="50" cy="50" r="51" fill="none" stroke="#a7784f" strokeWidth="1" />
      {/* cookie, top */}
      <g transform="translate(70 -6)">
        <circle r="7" fill="#d9a35f" stroke="#8a5a2a" strokeWidth="1" />
        {[[-3, -2], [2, -3], [3, 2], [-2, 3], [0, 0]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.1" fill="#4a2a14" />)}
      </g>
      {/* milk glass, right */}
      <g transform="translate(110 38)">
        <path d="M-7 -12 L7 -12 L5.5 14 L-5.5 14 Z" fill="#ffffff" stroke="#c9c9c9" strokeWidth="1" />
        <path d="M-6.5 -4 L6.5 -4 L5.5 14 L-5.5 14 Z" fill="#f4f1ea" />
        <path d="M-4 -9 L-4 10" stroke="#ffffff" strokeWidth="1.6" opacity="0.9" />
      </g>
      {/* a loaf and a pretzel at the bottom */}
      <g transform="translate(70 108) rotate(-20)">
        <ellipse rx="15" ry="7" fill={`url(#${id}-crust)`} stroke="#7a4a1e" strokeWidth="1" />
        {[-7, 0, 7].map((x) => <path key={x} d={`M${x - 2} -4 Q${x} 0 ${x - 2} 4`} fill="none" stroke="#fff0d8" strokeWidth="1.3" strokeLinecap="round" />)}
      </g>
      <g transform="translate(40 112)">
        <path d="M0 4 C-12 -8 -10 -12 -2 -6 C2 -3 6 -12 10 -8 C14 -4 8 2 0 4 Z" fill="none" stroke="#b06a2a" strokeWidth="3" strokeLinejoin="round" />
      </g>
      {/* the bow, top left */}
      <g>
        {swing(4, 6, 6, 3.2)}
        <Bow x={6} y={6} s={1.25} fill={`url(#${id}-chk)`} dark="#6b4226" rot={-35} />
      </g>
      {/* a speech bubble, top right */}
      {!small && (
        <g transform="translate(118 -14)">
          <animateTransform attributeName="transform" type="translate" values="118 -14;118 -18;118 -14" dur="2.6s" repeatCount="indefinite" />
          <path d="M-16 -12 Q-16 -18 -10 -18 L10 -18 Q16 -18 16 -12 L16 2 Q16 8 10 8 L-4 8 L-12 15 L-9 8 L-10 8 Q-16 8 -16 2 Z" fill="#fff6e0" stroke="#6b4226" strokeWidth="1.2" />
          <text x="0" y="-1" textAnchor="middle" fontSize="9" fontWeight="700" fill="#6b4226" fontFamily="ui-rounded, system-ui, sans-serif">hi!</text>
        </g>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Citrus pop */
/** Orange slices and whole oranges ringed round the photo, with gold stars twinkling between them. */
export function Citrus({ small }: { id: string; small: boolean }) {
  const slice = (x: number, y: number, r: number, rot: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <circle r={r} fill="#ff9a1f" />
      <circle r={r * 0.84} fill="#ffd27a" />
      {Array.from({ length: 8 }, (_, k) => {
        const a = (k * Math.PI) / 4;
        return <path key={k} d={`M0 0 L${Math.cos(a - 0.3) * r * 0.75} ${Math.sin(a - 0.3) * r * 0.75} L${Math.cos(a + 0.3) * r * 0.75} ${Math.sin(a + 0.3) * r * 0.75} Z`} fill="#ffb53d" />;
      })}
      <circle r={r * 0.12} fill="#fff3d0" />
    </g>
  );
  const orange = (x: number, y: number, r: number) => (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#ff8a1a" stroke="#d96a0a" strokeWidth="0.8" />
      <circle cx={-r * 0.35} cy={-r * 0.35} r={r * 0.25} fill="#ffc06a" opacity="0.8" />
      <path d={`M0 ${-r} q4 -6 9 -4 q-4 5 -9 4`} fill="#4caf50" />
    </g>
  );
  const items = around(small ? 10 : 14, 60);
  return (
    <>
      <circle cx="50" cy="50" r="56" fill="none" stroke="#ff9a1f" strokeWidth="6" />
      {items.map(([x, y], k) => (k % 2 ? orange(x, y, 8) : slice(x, y, 9, k * 20)))}
      <circle cx="50" cy="50" r="51" fill="none" stroke="#fff3d0" strokeWidth="1.5" />
      {around(5, 80, -60).map(([x, y], k) => <Sparkle key={k} x={x} y={y} s={4} c="#ffd83a" dur={2 + (k % 2)} begin={k * 0.5} />)}
    </>
  );
}

/* ---------------------------------------------------------------- Epic: Pearl blossom */
/** Pink petals round a band of pearls, with four little hearts. */
export function PearlBlossom({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-pp`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#e8c9d2" /></radialGradient>
      </defs>
      {around(small ? 14 : 22, 62).map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="8" ry="5" transform={`rotate(${-90 + (k * 360) / (small ? 14 : 22) + 90} ${x} ${y})`} fill={k % 2 ? '#f6a8bf' : '#f9c3d3'} stroke="#e083a0" strokeWidth="0.6" />)}
      <circle cx="50" cy="50" r="56" fill="none" stroke="#e8a4b8" strokeWidth="5" />
      {around(small ? 20 : 30, 56).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.6" fill={`url(#${id}-pp)`} />)}
      {around(4, 64, -60).map(([x, y], k) => <Heart key={k} x={x} y={y - 5} s={0.8} fill="#ffffff" stroke="#e083a0" />)}
    </>
  );
}

/* ---------------------------------------------------------------- Epic: Kitty cloud */
/** A pink ring on a cloud-lace backing, with cat ears, a curled tail round the bottom and paw prints. */
export function KittyCloud({ small }: { id: string; small: boolean }) {
  return (
    <>
      {around(small ? 10 : 14, 64).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="12" fill="#ffffff" stroke="#bdb3b7" strokeWidth="1" />)}
      <circle cx="50" cy="50" r="60" fill="none" stroke="#ffffff" strokeWidth="10" />
      {[-125, -55].map((a) => {
        const [x, y] = P(a, 55);
        return (
          <g key={a} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
            <path d="M-13 6 L-3 -20 Q0 -23 3 -20 L13 6 Z" fill="#f7a8c4" stroke="#d9789e" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M-6 4 L0 -11 L6 4 Z" fill="#ffffff" opacity="0.85" />
          </g>
        );
      })}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#f7a8c4" strokeWidth="6" />
      <path d="M20 96 C35 112 70 112 92 92 C100 84 106 92 98 98" fill="none" stroke="#f7a8c4" strokeWidth="6" strokeLinecap="round">
        <animate attributeName="d" values="M20 96 C35 112 70 112 92 92 C100 84 106 92 98 98;M20 96 C35 112 70 112 92 92 C102 86 110 90 104 98;M20 96 C35 112 70 112 92 92 C100 84 106 92 98 98" dur="2.8s" repeatCount="indefinite" />
      </path>
      {[[-12, 60], [-8, 76], [-2, 90]].map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(-30)`} fill="#5a4a50">
          <ellipse rx="3.2" ry="2.6" /><circle cx="-3.2" cy="-3.4" r="1.2" /><circle cx="0" cy="-4.4" r="1.2" /><circle cx="3.2" cy="-3.4" r="1.2" />
        </g>
      ))}
      <Bow x={96} y={14} s={0.75} fill="#ffffff" dark="#e0b84a" knot="#ffd65a" rot={20} />
    </>
  );
}

/* ---------------------------------------------------------------- Rare: Cream scallop */
/** A soft beige scalloped ring with a few pink patches. */
export function CreamScallop({ small }: { id: string; small: boolean }) {
  return (
    <>
      <path d={lobes(small ? 12 : 16, 58, 64) + HOLE} fillRule="evenodd" fill="#e4d6c8" stroke="#bfae9c" strokeWidth="1" />
      <circle cx="50" cy="50" r="51.5" fill="none" stroke="#f7efe6" strokeWidth="3" />
      {[30, 160, 250].map((a, k) => { const [x, y] = P(a, 58); return <ellipse key={k} cx={x} cy={y} rx="6" ry="4" transform={`rotate(${a + 90} ${x} ${y})`} fill="#f5a3bd" />; })}
      {(() => { const [x, y] = P(-100, 59); return <circle cx={x} cy={y} r="3" fill="#5a4a40" />; })()}
    </>
  );
}

/* ---------------------------------------------------------------- Rare: Sprinkle heart */
/** A sugar-pink ring dusted with sprinkles. */
export function Sprinkles({ small }: { id: string; small: boolean }) {
  const cols = ['#ff7aa8', '#7ad3ff', '#ffe36b', '#9be28a', '#c89bff'];
  return (
    <>
      <circle cx="50" cy="50" r="56" fill="none" stroke="#ffd3e2" strokeWidth="10" />
      <circle cx="50" cy="50" r="61" fill="none" stroke="#f3a9c3" strokeWidth="1.2" />
      {around(small ? 18 : 30, 56, -83).map(([x, y], k) => <rect key={k} x={x - 2.4} y={y - 0.9} width="4.8" height="1.8" rx="0.9" fill={cols[k % cols.length]} transform={`rotate(${k * 47} ${x} ${y})`} />)}
      <Heart x={50} y={-14} s={1.2} fill="#ff7aa8" stroke="#ffffff" />
    </>
  );
}
