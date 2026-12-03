/*
 * The Christmas event frames: illustrated, animated rings round a round photo (the photo is the circle
 * at 50,50 with radius 50 inside MythicArt's -45..145 view box). All SVG + SMIL, like the other art frames.
 *   Peppermint twist (epic) · Rudolph’s harness (epic) · Snow globe (legendary) ·
 *   Gingerbread house (legendary) · Santa’s night (mythical, door 25)
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
/** A filled ring between radius r and the photo (fill-rule evenodd). */
const disc = (r: number) => `M${50 + r} 50 A${r} ${r} 0 1 0 ${50 - r} 50 A${r} ${r} 0 1 0 ${50 + r} 50 Z`;
const HOLE = ' M100 50 A50 50 0 1 0 0 50 A50 50 0 1 0 100 50 Z';

const spin = (dur: number, reverse = false, cx = 50, cy = 50) => (
  <animateTransform attributeName="transform" type="rotate" from={`${reverse ? 360 : 0} ${cx} ${cy}`} to={`${reverse ? 0 : 360} ${cx} ${cy}`} dur={`${dur}s`} repeatCount="indefinite" />
);
const swing = (deg: number, cx: number, cy: number, dur: number, begin = 0) => (
  <animateTransform attributeName="transform" type="rotate" values={`${-deg} ${cx} ${cy};${deg} ${cx} ${cy};${-deg} ${cx} ${cy}`} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
);
const bob = (dy: number, dur: number, begin = 0) => (
  <animateTransform attributeName="transform" type="translate" values={`0 0;0 ${-dy};0 0`} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
);

const Sparkle = ({ x, y, s, c, dur, begin }: { x: number; y: number; s: number; c: string; dur: number; begin: number }) => (
  <path d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`} fill={c} opacity="0">
    <animate attributeName="opacity" values="0;1;0" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
  </path>
);

function Flake({ x, y, s, c = '#ffffff' }: { x: number; y: number; s: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={c} strokeWidth="1.1" strokeLinecap="round">
      {[0, 60, 120].map((a) => <line key={a} x1="0" y1="-5" x2="0" y2="5" transform={`rotate(${a})`} />)}
      {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M-1.6 -4.6 L0 -3 L1.6 -4.6" fill="none" transform={`rotate(${a})`} />)}
    </g>
  );
}

function Peppermint({ r = 7 }: { r?: number }) {
  return (
    <g>
      <circle r={r} fill="#fff" stroke="#c8102e" strokeWidth="0.8" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 60})`} d={`M0 0 Q${r * 0.7} ${-r * 0.2} ${r * 0.92} ${-r * 0.38} A${r * 0.95} ${r * 0.95} 0 0 1 ${r * 0.62} ${r * 0.72} Q${r * 0.4} ${r * 0.2} 0 0 Z`} fill="#e8323c" />
      ))}
      <circle r={r * 0.22} fill="#fff" />
      <ellipse cx={-r * 0.35} cy={-r * 0.45} rx={r * 0.3} ry={r * 0.14} fill="#fff" opacity="0.7" transform="rotate(-30)" />
    </g>
  );
}

function Cane({ x, y, rot, s = 1 }: { x: number; y: number; rot: number; s?: number }) {
  const d = 'M0 30 L0 -8 A9 9 0 0 1 18 -8 L18 -3';
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} fill="none" strokeLinecap="round">
      <path d={d} stroke="#9a0f20" strokeWidth="7.6" />
      <path d={d} stroke="#fff" strokeWidth="6" />
      <path d={d} stroke="#e8323c" strokeWidth="6" strokeDasharray="3.4 3.4" strokeLinecap="butt" />
      <path d="M-1.6 26 L-1.6 -8 A10 10 0 0 1 3 -16" stroke="#fff" strokeOpacity="0.6" strokeWidth="1" />
    </g>
  );
}

/* ---------------------------------------------------------------- Epic: Peppermint twist */
/** A red and white ring whose stripes keep rolling round, two candy canes, peppermints orbiting and spinning. */
export function CandyCane({ id, small }: { id: string; small: boolean }) {
  const mints = small ? 3 : 4;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="68%" stopColor="#ff6b7d" stopOpacity="0" /><stop offset="80%" stopColor="#ff9aa8" stopOpacity="0.6" /><stop offset="100%" stopColor="#ff9aa8" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="80" fill={`url(#${id}-halo)`}><animate attributeName="opacity" values="0.5;1;0.5" dur="2.4s" repeatCount="indefinite" /></circle>
      {/* the twisted ring: stripes roll round it */}
      <circle cx="50" cy="50" r="56" fill="none" stroke="#9a0f20" strokeWidth="11.5" />
      <circle cx="50" cy="50" r="56" fill="none" stroke="#fff" strokeWidth="10" />
      <circle cx="50" cy="50" r="56" fill="none" stroke="#e8323c" strokeWidth="10" strokeDasharray="5.5 5.5">
        <animate attributeName="stroke-dashoffset" values="0;-22" dur="1.6s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="56" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="2" transform="translate(-1 -1.5)" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#2f8f4e" strokeWidth="1.6" />
      {/* two crossed canes at the bottom, one hooked over the top */}
      <g transform="translate(50 113) rotate(-50) scale(-1 1)"><Cane x={0} y={0} rot={0} /></g>
      <g transform="translate(100 0) scale(-1 1)"><g transform="translate(50 113) rotate(-50) scale(-1 1)"><Cane x={0} y={0} rot={0} /></g></g>
      <g>{swing(7, 92, -14, 2.6)}<Cane x={92} y={-14} rot={30} s={0.75} /></g>
      {/* a little holly bow where the canes cross */}
      <g transform="translate(50 116)">
        <ellipse cx="-8" cy="0" rx="9" ry="4.2" transform="rotate(-20 -8 0)" fill="#2f8f4e" stroke="#1d5a30" strokeWidth="0.8" />
        <ellipse cx="8" cy="0" rx="9" ry="4.2" transform="rotate(20 8 0)" fill="#2f8f4e" stroke="#1d5a30" strokeWidth="0.8" />
        <circle cx="-2.6" cy="-2" r="2.8" fill="#d0142c" /><circle cx="2.6" cy="-2" r="2.8" fill="#e8323c" /><circle cx="0" cy="1.6" r="2.6" fill="#b3102a" />
      </g>
      {/* peppermints orbiting, each one spinning */}
      <g>
        {spin(22)}
        {around(mints, 74, -45).map(([x, y], k) => (
          <g key={k} transform={`translate(${x} ${y})`}><g>{spin(3 + k, k % 2 === 1, 0, 0)}<Peppermint r={small ? 6 : 7} /></g></g>
        ))}
      </g>
      {around(small ? 6 : 10, 70, -70).map(([x, y], k) => <Sparkle key={k} x={x} y={y} s={k % 2 ? 2.6 : 4} c={k % 3 ? '#fff' : '#ffd6dc'} dur={1.6 + (k % 3) * 0.5} begin={k * 0.33} />)}
    </>
  );
}

/* ---------------------------------------------------------------- Epic: Rudolph's harness */
/** Fur ring, antlers that sway, a red leather harness ringing with jingle bells, and Rudolph’s glowing nose. */
export function Reindeer({ id, small }: { id: string; small: boolean }) {
  const antler = 'M0 0 C-2 -10 -6 -20 -14 -32 M-4 -12 C-10 -14 -14 -12 -19 -16 M-8 -21 C-8 -26 -6 -30 -4 -36 M-12 -28 C-17 -30 -22 -29 -26 -33';
  const bells = small ? [110, 70] : [140, 115, 90, 65, 40];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-fur`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b07a44" /><stop offset="1" stopColor="#6e4522" /></linearGradient>
        <linearGradient id={`${id}-horn`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#8a5a2b" /><stop offset="1" stopColor="#f3d9a8" /></linearGradient>
        <radialGradient id={`${id}-nose`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ff5a4a" stopOpacity="0.95" /><stop offset="1" stopColor="#ff2a2a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-gold`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff4c0" /><stop offset="0.55" stopColor="#f2c14a" /><stop offset="1" stopColor="#8a5a10" /></radialGradient>
      </defs>
      {/* antlers and ears behind the ring */}
      {([[-1, -122], [1, -58]] as const).map(([side, a], k) => {
        const [x, y] = P(a, 52);
        return (
          <g key={k} transform={`translate(${x} ${y}) scale(${side === -1 ? 1 : -1} 1)`}>
            <g>{swing(4, 0, 0, 3.4, k * 0.4)}<path d={antler} fill="none" stroke="#5a3814" strokeWidth="6" strokeLinecap="round" /><path d={antler} fill="none" stroke={`url(#${id}-horn)`} strokeWidth="4" strokeLinecap="round" /></g>
            <g transform="translate(-14 10) rotate(-40)"><g>{swing(10, 0, 0, 2.2, 1 + k)}<ellipse cx="-8" cy="0" rx="9" ry="4.5" fill="#8a5a2b" stroke="#5a3814" strokeWidth="1" /><ellipse cx="-8" cy="0" rx="5.5" ry="2.2" fill="#e8b08a" /></g></g>
          </g>
        );
      })}
      <circle cx="50" cy="50" r="55" fill="none" stroke={`url(#${id}-fur)`} strokeWidth="9" />
      <circle cx="50" cy="50" r="55" fill="none" stroke="#e9cfa4" strokeWidth="1" strokeDasharray="1.5 3" opacity="0.6" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#f3e2c2" strokeWidth="1.3" />
      {/* the harness: red leather with gold studs */}
      <path d={`M${P(165, 62)[0]} ${P(165, 62)[1]} A62 62 0 0 0 ${P(15, 62)[0]} ${P(15, 62)[1]}`} fill="none" stroke="#7a0a18" strokeWidth="7.5" strokeLinecap="round" />
      <path d={`M${P(165, 62)[0]} ${P(165, 62)[1]} A62 62 0 0 0 ${P(15, 62)[0]} ${P(15, 62)[1]}`} fill="none" stroke="#c8102e" strokeWidth="5.5" strokeLinecap="round" />
      {Array.from({ length: 11 }, (_, i) => { const [x, y] = P(165 - i * 15, 62); return <circle key={i} cx={x} cy={y} r="0.9" fill="#ffe08a" />; })}
      {/* jingle bells hanging off the harness */}
      {bells.map((a, k) => {
        const [x, y] = P(a, 63);
        return (
          <g key={a} transform={`translate(${x} ${y})`}>
            <g>{swing(14, 0, -2, 0.9 + (k % 3) * 0.2, k * 0.17)}
              <line x1="0" y1="-2" x2="0" y2="3" stroke="#7a5a10" strokeWidth="1" />
              <circle cx="0" cy="8" r="5.5" fill={`url(#${id}-gold)`} stroke="#8a5a10" strokeWidth="0.7" />
              <path d="M-4 8.5 L4 8.5 M0 8.5 L0 12.5" stroke="#5a3a08" strokeWidth="0.9" />
              <circle cx="0" cy="12.5" r="0.9" fill="#5a3a08" />
            </g>
          </g>
        );
      })}
      {/* Rudolph's nose, glowing at the top of the ring between the antlers */}
      <circle cx="50" cy="-7" r="16" fill={`url(#${id}-nose)`}><animate attributeName="r" values="11;18;11" dur="1.4s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.5;1;0.5" dur="1.4s" repeatCount="indefinite" /></circle>
      <circle cx="50" cy="-7" r="7" fill="#e01b24" stroke="#8a0a10" strokeWidth="0.8" />
      <ellipse cx="47.6" cy="-9.4" rx="2.4" ry="1.4" fill="#fff" opacity="0.8" />
      {/* sparks of light off the bells */}
      {around(small ? 5 : 9, 76, 10).map(([x, y], k) => <Sparkle key={k} x={x} y={y} s={k % 2 ? 2.4 : 3.6} c={k % 2 ? '#ffe9a8' : '#fff'} dur={1.4 + (k % 3) * 0.4} begin={k * 0.29} />)}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Snow globe */
/** The photo sealed in a glass globe on a gold base: snow swirling round inside, a light sweeping the glass, little trees. */
export function SnowGlobe({ id, small }: { id: string; small: boolean }) {
  const flakes = Array.from({ length: small ? 14 : 30 }, (_, i) => ({ a: (i * 137.5) % 360, r: 53 + ((i * 7) % 12), s: 0.7 + ((i * 3) % 5) * 0.25 }));
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glass`} cx="40%" cy="35%" r="65%"><stop offset="0.6" stopColor="#dff4ff" stopOpacity="0.08" /><stop offset="0.9" stopColor="#a8dcff" stopOpacity="0.35" /><stop offset="1" stopColor="#ffffff" stopOpacity="0.55" /></radialGradient>
        <linearGradient id={`${id}-base`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe7a0" /><stop offset="0.45" stopColor="#d9a53a" /><stop offset="1" stopColor="#7a5210" /></linearGradient>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a1020" /><stop offset="1" stopColor="#3a0610" /></linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}-in`}><path d={disc(66) + HOLE} clipRule="evenodd" /></clipPath>
      </defs>
      <circle cx="50" cy="50" r="84" fill="#9fd8ff" opacity="0.16"><animate attributeName="r" values="78;88;78" dur="4s" repeatCount="indefinite" /></circle>
      {/* the base */}
      <path d="M2 104 L98 104 L108 132 Q50 142 -8 132 Z" fill={`url(#${id}-wood)`} stroke="#2a0408" strokeWidth="0.8" />
      <path d="M-2 102 Q50 116 102 102 L100 110 Q50 124 0 110 Z" fill={`url(#${id}-base)`} />
      <path d="M-8 130 Q50 142 108 130 L110 136 Q50 150 -10 136 Z" fill={`url(#${id}-base)`} />
      <rect x="32" y="116" width="36" height="11" rx="2.5" fill={`url(#${id}-base)`} stroke="#7a5210" strokeWidth="0.6" />
      <text x="50" y="124.4" textAnchor="middle" fontSize="7.4" fontWeight="800" fill="#5a3a08" letterSpacing="1.4" fontFamily="Georgia, serif">NOEL</text>
      {/* the glass, with snow inside */}
      <path d={disc(66) + HOLE} fillRule="evenodd" fill={`url(#${id}-glass)`} />
      <g clipPath={`url(#${id}-in)`}>
        {/* snow piled at the bottom, two little trees */}
        <path d="M-20 104 Q20 90 50 100 Q80 90 120 104 L120 130 L-20 130 Z" fill="#f4fbff" />
        {[[14, 96, 1], [86, 96, 0.85]].map(([x, y, s], k) => (
          <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M0 -16 L7 -4 L4 -4 L9 4 L-9 4 L-4 -4 L-7 -4 Z" fill="#1f7a3a" stroke="#0f4d22" strokeWidth="0.6" />
            <rect x="-1.4" y="4" width="2.8" height="3" fill="#6e4522" />
            <circle cx="0" cy="-17" r="1.6" fill="#ffd24a"><animate attributeName="opacity" values="0.4;1;0.4" dur="1.2s" begin={`${k * 0.5}s`} repeatCount="indefinite" /></circle>
          </g>
        ))}
        {/* swirling snow: two layers turning at different speeds, shaken now and then */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 50 50;0 50 50;-14 50 50;10 50 50;0 50 50" keyTimes="0;0.7;0.78;0.88;1" dur="6s" repeatCount="indefinite" />
          <g>{spin(14)}{flakes.filter((_, i) => i % 2 === 0).map((f, i) => { const [x, y] = P(f.a, f.r); return <circle key={i} cx={x} cy={y} r={f.s} fill="#fff" />; })}</g>
          <g>{spin(9, true)}{flakes.filter((_, i) => i % 2 === 1).map((f, i) => { const [x, y] = P(f.a, f.r); return <circle key={i} cx={x} cy={y} r={f.s * 0.9} fill="#eaf7ff" />; })}</g>
          {!small && [20, 160, 250].map((a, k) => { const [x, y] = P(a, 59); return <g key={k}>{spin(18 + k * 4, k === 1)}<Flake x={x} y={y} s={0.7} /></g>; })}
        </g>
      </g>
      {/* the glass rim and a light sweeping across it */}
      <circle cx="50" cy="50" r="66" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.6" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#dff4ff" strokeWidth="1.2" />
      <path d={`M${P(-160, 61)[0]} ${P(-160, 61)[1]} A61 61 0 0 1 ${P(-110, 61)[0]} ${P(-110, 61)[1]}`} fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="3" strokeLinecap="round" />
      <g>
        {spin(5)}
        <path d={`M${P(-30, 66)[0]} ${P(-30, 66)[1]} A66 66 0 0 1 ${P(0, 66)[0]} ${P(0, 66)[1]}`} fill="none" stroke={`url(#${id}-shine)`} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      {around(small ? 4 : 7, 76, -80).map(([x, y], k) => <Sparkle key={k} x={x} y={y} s={k % 2 ? 2.6 : 3.8} c="#e6f6ff" dur={2 + (k % 3) * 0.5} begin={k * 0.4} />)}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Gingerbread house */
/** A cookie ring piped with icing under a gingerbread roof: a smoking chimney, gumdrops, and a gingerbread man waving. */
export function Gingerbread({ id, small }: { id: string; small: boolean }) {
  const drops = ['#e8323c', '#30c060', '#ffd24a', '#64b4ff', '#ff7ac0', '#ff9a1f'];
  const scallop = (() => {
    let d = '';
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const [x, y] = P(-90 + (i * 360) / n, 61.5);
      if (!i) { d += `M${x} ${y} `; continue; }
      const [cx, cy] = P(-90 + ((i - 0.5) * 360) / n, 65.5);
      d += `Q${cx} ${cy} ${x} ${y} `;
    }
    return d;
  })();
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cookie`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d58a48" /><stop offset="1" stopColor="#9a5a26" /></linearGradient>
        <radialGradient id={`${id}-warm`} cx="50%" cy="50%" r="50%"><stop offset="65%" stopColor="#ffb86b" stopOpacity="0" /><stop offset="80%" stopColor="#ffd08a" stopOpacity="0.55" /><stop offset="100%" stopColor="#ffd08a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="82" fill={`url(#${id}-warm)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="3s" repeatCount="indefinite" /></circle>
      {/* chimney with smoke puffs */}
      <rect x="74" y="-34" width="13" height="22" fill={`url(#${id}-cookie)`} stroke="#6e3a12" strokeWidth="1" />
      <rect x="72" y="-37" width="17" height="5" rx="1.5" fill="#fff" />
      {(small ? [0, 1] : [0, 1, 2]).map((k) => (
        <circle key={k} cx="80" cy="-40" r="4" fill="#f2f2f2" opacity="0">
          <animate attributeName="cy" values="-40;-70" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
          <animate attributeName="cx" values="80;86;78" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
          <animate attributeName="r" values="3;7" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.85;0" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {/* the roof */}
      <path d="M-14 26 L50 -30 L114 26" fill="none" stroke="#6e3a12" strokeWidth="15" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-14 26 L50 -30 L114 26" fill="none" stroke={`url(#${id}-cookie)`} strokeWidth="12" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-14 26 L50 -30 L114 26" fill="none" stroke="#fff" strokeWidth="2.2" strokeDasharray="0.1 5.2" strokeLinecap="round" transform="translate(0 4.5)" />
      <path d="M-20 22 Q-17 18 -10 18 Q50 -42 110 18 Q117 18 120 22 Q113 16 108 22 Q50 -32 -8 22 Q-13 16 -20 22 Z" fill="#fff" />
      {/* icing drips that slowly stretch */}
      {[[8, 12], [30, -6], [70, -6], [92, 12]].map(([x, y], k) => (
        <path key={k} d={`M${x - 3} ${y} Q${x} ${y + 8} ${x + 3} ${y} Z`} fill="#fff">
          <animateTransform attributeName="transform" type="scale" values="1 1;1 1.35;1 1" dur="3s" begin={`${k * 0.6}s`} additive="sum" repeatCount="indefinite" />
        </path>
      ))}
      <circle cx="50" cy="-30" r="4" fill="#e8323c" stroke="#fff" strokeWidth="1.2" />
      {/* the cookie ring, piped with icing */}
      <circle cx="50" cy="50" r="56" fill="none" stroke="#6e3a12" strokeWidth="13.5" />
      <circle cx="50" cy="50" r="56" fill="none" stroke={`url(#${id}-cookie)`} strokeWidth="12" />
      <path d={scallop} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <circle cx="50" cy="50" r="51.4" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="0.1 4" strokeLinecap="round" />
      {/* gumdrops studding the ring */}
      {around(small ? 6 : 10, 56, -60).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <path d="M-4.2 2.6 Q-4.2 -4.4 0 -4.4 Q4.2 -4.4 4.2 2.6 Z" fill={drops[k % drops.length]} stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />
          <circle cx="-1.4" cy="-1.8" r="0.9" fill="#fff" opacity="0.8"><animate attributeName="opacity" values="0.3;1;0.3" dur="2s" begin={`${k * 0.2}s`} repeatCount="indefinite" /></circle>
        </g>
      ))}
      {/* a gingerbread man waving from the bottom right */}
      <g transform="translate(116 104) rotate(-12)">
        <g>{bob(2.2, 1.8)}
          <path d="M-6 -6 Q-15 -7 -16 -2 Q-16 1 -11 1 L-7 1 L-9 13 Q-10 17 -6 17 L-2 11 L2 11 L6 17 Q10 17 9 13 L7 1 L7 -6 Z" fill="#c07a3a" stroke="#6e3a12" strokeWidth="1" strokeLinejoin="round" />
          <g>{swing(22, 6, -4, 0.8)}<path d="M5 -7 L14 -14 Q18 -16 18.5 -12 Q19 -10 15 -7.5 L7 -1 Z" fill="#c07a3a" stroke="#6e3a12" strokeWidth="1" strokeLinejoin="round" /><path d="M13 -13 L16.6 -10" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" /></g>
          <circle cx="0" cy="-12" r="7.5" fill="#c07a3a" stroke="#6e3a12" strokeWidth="1" />
          <circle cx="-2.6" cy="-13.4" r="1.1" fill="#fff" /><circle cx="2.6" cy="-13.4" r="1.1" fill="#fff" />
          <path d="M-3 -9.6 Q0 -7 3 -9.6" fill="none" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
          <circle cx="0" cy="-1" r="1.3" fill="#e8323c" /><circle cx="0" cy="3.4" r="1.3" fill="#30c060" /><circle cx="0" cy="7.8" r="1.3" fill="#e8323c" />
          <path d="M-14.6 -3 L-11.6 -0.4 M-8 14 L-5 15.4 M8 14 L5 15.4" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      </g>
      {/* a peppermint and a candy heart on the other side */}
      <g transform="translate(-14 104)"><g>{spin(5, false, 0, 0)}<Peppermint r={7.5} /></g></g>
      {around(small ? 4 : 7, 78, 200).map(([x, y], k) => <Sparkle key={k} x={x} y={y} s={k % 2 ? 2.4 : 3.6} c="#fff1c8" dur={1.8 + (k % 3) * 0.5} begin={k * 0.35} />)}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Santa's night */
/** Santa’s hat on the photo, a red velvet ring with a fur trim and gold buckle, presents hopping, and Santa’s sleigh
 *  flying across a golden glow with a trail of stardust. */
export function Santa({ id, small }: { id: string; small: boolean }) {
  const fluff = around(small ? 14 : 22, 63, -168).filter((_, i, a) => i < a.length * 0.42 || i > a.length * 0.95);
  const box = (x: number, y: number, c: string, r: string, s: number, begin: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g>{bob(4, 1.6, begin)}
        <rect x="-9" y="-8" width="18" height="15" rx="1.5" fill={c} stroke="rgba(0,0,0,0.35)" strokeWidth="0.7" />
        <rect x="-10" y="-10.5" width="20" height="4.5" rx="1.2" fill={c} stroke="rgba(0,0,0,0.35)" strokeWidth="0.7" />
        <rect x="-1.6" y="-10.5" width="3.2" height="17.5" fill={r} />
        <path d="M0 -10.5 C-6 -18 -11 -12 -1 -10.5 Z M0 -10.5 C6 -18 11 -12 1 -10.5 Z" fill={r} stroke="rgba(0,0,0,0.3)" strokeWidth="0.5" />
      </g>
    </g>
  );
  return (
    <>
      <defs>
        <radialGradient id={`${id}-aura`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#ffd86b" stopOpacity="0" /><stop offset="72%" stopColor="#ffd86b" stopOpacity="0.55" /><stop offset="86%" stopColor="#ff5a6a" stopOpacity="0.3" /><stop offset="100%" stopColor="#ff5a6a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-velvet`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff3b4e" /><stop offset="0.5" stopColor="#c8102e" /><stop offset="1" stopColor="#7a0a18" /></linearGradient>
        <linearGradient id={`${id}-hat`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#a50d22" /><stop offset="0.6" stopColor="#e0182f" /><stop offset="1" stopColor="#ff4a5c" /></linearGradient>
        <radialGradient id={`${id}-gold`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff4c0" /><stop offset="0.55" stopColor="#f2c14a" /><stop offset="1" stopColor="#8a5a10" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="96" fill={`url(#${id}-aura)`}><animate attributeName="r" values="88;100;88" dur="3.4s" repeatCount="indefinite" /></circle>
      {/* golden rays turning slowly behind everything */}
      {!small && (
        <g opacity="0.35">
          {spin(36)}
          {Array.from({ length: 12 }, (_, i) => { const a = i * 30; const [x1, y1] = P(a - 4, 70); const [x2, y2] = P(a, 96); const [x3, y3] = P(a + 4, 70); return <path key={i} d={`M${x1} ${y1} L${x2} ${y2} L${x3} ${y3} Z`} fill="#ffe08a" />; })}
        </g>
      )}
      {/* Santa's sleigh flying across the sky, with a stardust trail */}
      <g opacity="0">
        <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.08;0.5;0.6;1" dur="7s" repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="translate" values="-70 -10;40 -44;160 -30;160 -30" keyTimes="0;0.3;0.6;1" dur="7s" repeatCount="indefinite" />
        <g fill="#ffd86b">
          {[0, 1].map((k) => (
            <g key={k} transform={`translate(${30 + k * 15} -4)`}>
              <ellipse cx="0" cy="0" rx="5.5" ry="2.6" />
              <path d="M4 -1 L7 -5 L8.6 -4.4 L6.6 -0.4 Z" />
              <path d="M7 -5 L6 -9 M7.6 -6.4 L10 -8.6" stroke="#ffd86b" strokeWidth="0.9" strokeLinecap="round" />
              <path d="M-3.6 1.6 L-5.6 5 M3 1.6 L4.6 5" stroke="#ffd86b" strokeWidth="1" strokeLinecap="round"><animateTransform attributeName="transform" type="rotate" values="-14 0 1;14 0 1;-14 0 1" dur="0.5s" repeatCount="indefinite" /></path>
            </g>
          ))}
          {!small && <circle cx="66" cy="-5" r="1.6" fill="#ff3b3b"><animate attributeName="opacity" values="0.4;1;0.4" dur="0.6s" repeatCount="indefinite" /></circle>}
          <path d="M24 -2 L36 -2 M38 -3 L50 -3" stroke="#ffd86b" strokeWidth="0.5" />
          <path d="M0 0 L16 0 Q22 0 22 -6 L22 -10 L8 -10 Q2 -10 0 -5 Z" />
          <path d="M-3 4 L21 4 Q26 4 26 0" fill="none" stroke="#ffd86b" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="8" cy="-13" r="3" />
          <path d="M5 -14 L11 -14 L13 -19 Z" fill="#ff3b4e" />
        </g>
        {Array.from({ length: small ? 3 : 6 }, (_, k) => (
          <circle key={k} cx={-6 - k * 7} cy={2 + (k % 2) * 3} r={1.6 - k * 0.2} fill="#fff6c8"><animate attributeName="opacity" values="1;0.2;1" dur="0.7s" begin={`${k * 0.12}s`} repeatCount="indefinite" /></circle>
        ))}
      </g>
      {/* the velvet ring */}
      <circle cx="50" cy="50" r="56" fill="none" stroke="#5a0610" strokeWidth="11.5" />
      <circle cx="50" cy="50" r="56" fill="none" stroke={`url(#${id}-velvet)`} strokeWidth="10" />
      <circle cx="50" cy="50" r="56" fill="none" stroke="#ffd86b" strokeWidth="0.8" strokeDasharray="1 4">
        <animate attributeName="stroke-dashoffset" values="0;-30" dur="3s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe7a0" strokeWidth="1.4" />
      {/* the black belt and gold buckle */}
      <path d={`M${P(140, 56)[0]} ${P(140, 56)[1]} A56 56 0 0 0 ${P(40, 56)[0]} ${P(40, 56)[1]}`} fill="none" stroke="#1a1012" strokeWidth="8" />
      <g transform="translate(50 106)">
        <rect x="-11" y="-8" width="22" height="16" rx="2.5" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="3.6" />
        <rect x="-1.2" y="-6" width="2.4" height="12" fill={`url(#${id}-gold)`} />
        <path d="M-9 -6 L-4 -6" stroke="#fff" strokeOpacity="0.8" strokeWidth="1" strokeLinecap="round"><animate attributeName="stroke-opacity" values="0;1;0" dur="2.2s" repeatCount="indefinite" /></path>
      </g>
      {/* presents hopping at the bottom */}
      {box(-12, 112, '#1f7a3a', '#ffd24a', small ? 0.9 : 1, 0)}
      {box(112, 112, '#2a6fd6', '#ff4a8a', small ? 0.9 : 1, 0.8)}
      {!small && box(-26, 92, '#ffd24a', '#c8102e', 0.75, 0.4)}
      {/* Santa's hat on the photo: fur band, cone flopping over, pompom swinging */}
      <path d="M-4 22 C 8 -38, 64 -58, 116 -40 C 100 -28, 96 -8, 104 22 Q50 -34 -4 22 Z" fill={`url(#${id}-hat)`} stroke="#6a0612" strokeWidth="1" />
      <path d="M20 -10 C 40 -32, 74 -42, 104 -38" fill="none" stroke="#ff8a96" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
      <path d={`M${P(-168, 62)[0]} ${P(-168, 62)[1]} A62 62 0 0 1 ${P(-12, 62)[0]} ${P(-12, 62)[1]}`} fill="none" stroke="#e9eef2" strokeWidth="12" strokeLinecap="round" />
      <path d={`M${P(-168, 62)[0]} ${P(-168, 62)[1]} A62 62 0 0 1 ${P(-12, 62)[0]} ${P(-12, 62)[1]}`} fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      {fluff.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k % 2 ? 4 : 4.8} fill="#fff" />)}
      <g>
        {swing(10, 112, -40, 2.4)}
        <circle cx="120" cy="-38" r="9" fill="#fff" stroke="#e1e6ea" strokeWidth="1" />
        <circle cx="117" cy="-41" r="3.4" fill="#fff" />
        <circle cx="123" cy="-35" r="2.6" fill="#eef2f5" />
      </g>
      {/* snow and twinkles */}
      {Array.from({ length: small ? 4 : 10 }, (_, k) => {
        const x = -30 + ((k * 37) % 160);
        const d = 5 + (k % 4);
        return (
          <circle key={k} cx={x} cy="-45" r={0.9 + (k % 3) * 0.4} fill="#fff" opacity="0.9">
            <animate attributeName="cy" values="-45;145" dur={`${d}s`} begin={`${-k * 0.7}s`} repeatCount="indefinite" />
            <animate attributeName="cx" values={`${x};${x + 6};${x - 4};${x}`} dur={`${d}s`} begin={`${-k * 0.7}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
      {around(small ? 5 : 10, 80, -60).map(([x, y], k) => <Sparkle key={k} x={x} y={y} s={k % 2 ? 3 : 4.6} c={k % 3 ? '#fff3a8' : '#ffffff'} dur={1.6 + (k % 3) * 0.5} begin={k * 0.31} />)}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Frostlight wreath (Silent Night) */
/** A full evergreen wreath with frosted tips, a gold ribbon wound round it, baubles swinging, pine cones, a chase of
 *  fairy lights, a turning frost-crystal halo behind, a star crowned with light, a velvet bow with flowing tails,
 *  a little cardinal hopping on the branch and a comet of gold circling the whole thing. */
export function FrostlightWreath({ id, small }: { id: string; small: boolean }) {
  // the needles: three layers (dark under, mid, frosted tips on top)
  const r = (() => { let h = 29 >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); })();
  const n = small ? 80 : 210;
  const needles = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + r() * 0.05;
    const rad = 58 + r() * 22;
    const tilt = a + (r() - 0.5) * 1.8;
    const len = 6 + r() * 7;
    const x = 50 + Math.cos(a) * rad, y = 50 + Math.sin(a) * rad;
    return { x, y, x2: x + Math.cos(tilt) * len, y2: y + Math.sin(tilt) * len, c: ['#0b4a24', '#13663a', '#0a3f1f', '#1d8048', '#16733f'][i % 5], frost: i % 4 === 0 };
  });
  const lights = Array.from({ length: small ? 14 : 26 }, (_, i) => {
    const a = (i / (small ? 14 : 26)) * Math.PI * 2 - Math.PI / 2;
    const wob = i % 2 ? 4 : -4;
    return { x: 50 + Math.cos(a) * (69 + wob), y: 50 + Math.sin(a) * (69 + wob), c: ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff', '#ff8af0'][i % 5] };
  });
  const lightsDur = 2.6;
  const baubles = [
    { a: 200, c1: '#ff6a78', c2: '#9a0f20' }, { a: 245, c1: '#ffe6a0', c2: '#a87512' }, { a: 315, c1: '#9fd8ff', c2: '#1e5a9a' },
    { a: 20, c1: '#ff6a78', c2: '#9a0f20' }, { a: 160, c1: '#d6b0ff', c2: '#5a2a9a' }, { a: 340, c1: '#ffe6a0', c2: '#a87512' }
  ].slice(0, small ? 4 : 6);
  const cones = small ? [130, 50] : [130, 50, 280, 175];
  const frost = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="50%" stopColor="#cfefff" stopOpacity="0" /><stop offset="66%" stopColor="#dff6ff" stopOpacity="0.45" /><stop offset="82%" stopColor="#ffe9a8" stopOpacity="0.28" /><stop offset="100%" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-ribbon`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2b8" /><stop offset="0.5" stopColor="#e0b23a" /><stop offset="1" stopColor="#8a5a10" /></linearGradient>
        <linearGradient id={`${id}-velvet`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff4a5c" /><stop offset="0.6" stopColor="#c8102e" /><stop offset="1" stopColor="#6a0612" /></linearGradient>
        <linearGradient id={`${id}-ice`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#9fd8ff" stopOpacity="0" /><stop offset="1" stopColor="#ffffff" stopOpacity="0.9" /></linearGradient>
        <linearGradient id={`${id}-comet`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffe08a" stopOpacity="0" /><stop offset="1" stopColor="#fff6d0" stopOpacity="1" /></linearGradient>
        {baubles.map((b, k) => <radialGradient key={k} id={`${id}-b${k}`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" /><stop offset="0.25" stopColor={b.c1} /><stop offset="1" stopColor={b.c2} /></radialGradient>)}
      </defs>
      {/* frost halo and crystal shards turning slowly behind */}
      <circle cx="50" cy="50" r="100" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.65;1;0.65" dur="3.4s" repeatCount="indefinite" /></circle>
      {!small && (
        <g opacity="0.8">
          {spin(60)}
          {frost.map((a, k) => { const [x, y] = P(a, 86); const len = k % 2 ? 12 : 19; return <path key={a} d={`M0 0 L-2.6 -${len * 0.35} L0 -${len} L2.6 -${len * 0.35} Z`} fill={`url(#${id}-ice)`} transform={`translate(${x} ${y}) rotate(${a + 90})`} />; })}
        </g>
      )}
      {/* a comet of gold circling the wreath */}
      <g>
        {spin(5.5)}
        <path d={`M${P(-150, 92)[0]} ${P(-150, 92)[1]} A92 92 0 0 1 ${P(-92, 92)[0]} ${P(-92, 92)[1]}`} fill="none" stroke={`url(#${id}-comet)`} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx={P(-92, 92)[0]} cy={P(-92, 92)[1]} r="2.6" fill="#fff6d0" />
      </g>
      {/* the evergreen */}
      <circle cx="50" cy="50" r="69" fill="none" stroke="#062e16" strokeWidth="22" />
      {/* one path per shade of green (a few elements, not hundreds), frosted tips as one more */}
      {Array.from(new Set(needles.map((l) => l.c))).map((c) => <path key={c} d={needles.filter((l) => l.c === c).map((l) => `M${l.x.toFixed(1)} ${l.y.toFixed(1)}L${l.x2.toFixed(1)} ${l.y2.toFixed(1)}`).join('')} stroke={c} strokeWidth="2.4" strokeLinecap="round" fill="none" />)}
      <path d={needles.filter((l) => l.frost).map((l) => `M${l.x2.toFixed(1)} ${l.y2.toFixed(1)}m-1.1 0a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0`).join('')} fill="#f4fbff" opacity="0.9" />
      {/* a gold ribbon wound round it, its shine sliding along */}
      <circle cx="50" cy="50" r="69" fill="none" stroke={`url(#${id}-ribbon)`} strokeWidth="4.2" strokeDasharray="10 12" />
      <circle cx="50" cy="50" r="69" fill="none" stroke="#fff8d8" strokeWidth="1" strokeDasharray="3 19" opacity="0.9">
        <animate attributeName="stroke-dashoffset" values="0;-44" dur="2.2s" repeatCount="indefinite" />
      </circle>
      {/* inner gold rim against the photo */}
      <circle cx="50" cy="50" r="52.2" fill="none" stroke={`url(#${id}-ribbon)`} strokeWidth="3.4" />
      <circle cx="50" cy="50" r="50.4" fill="none" stroke="#fff6d0" strokeWidth="0.8" />
      {/* pine cones */}
      {cones.map((a) => { const [x, y] = P(a, 75); return (
        <g key={a} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
          <ellipse rx="4.6" ry="7" fill="#7a4a22" stroke="#3a200a" strokeWidth="0.7" />
          {[-3.5, 0, 3.5].map((dy) => <path key={dy} d={`M-4 ${dy} Q0 ${dy + 2.6} 4 ${dy}`} fill="none" stroke="#c08a4a" strokeWidth="0.8" />)}
          <circle cx="1" cy="-5.6" r="0.9" fill="#fff" opacity="0.9" />
        </g>
      ); })}
      {/* fairy lights: a chase running round */}
      <circle cx="50" cy="50" r="69" fill="none" stroke="#1a1a1a" strokeWidth="0.5" strokeDasharray="1.6 1.6" opacity="0.8" />
      {lights.map((l, i) => (
        <g key={i}>
          <circle cx={l.x} cy={l.y} r="4.6" fill={l.c} opacity="0.35"><animate attributeName="opacity" values="0.08;0.55;0.08" dur={`${lightsDur}s`} begin={`${(i / lights.length) * lightsDur}s`} repeatCount="indefinite" /></circle>
          <circle cx={l.x} cy={l.y} r="2.2" fill={l.c}><animate attributeName="opacity" values="0.45;1;0.45" dur={`${lightsDur}s`} begin={`${(i / lights.length) * lightsDur}s`} repeatCount="indefinite" /></circle>
        </g>
      ))}
      {/* baubles, each swinging on its hook */}
      {baubles.map((b, k) => { const [x, y] = P(b.a, 68); return (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g>{swing(9, 0, -6, 2.2 + k * 0.3, k * 0.3)}
            <line x1="0" y1="-6" x2="0" y2="-1" stroke="#e0b23a" strokeWidth="0.8" />
            <rect x="-1.8" y="-1.6" width="3.6" height="2.2" rx="0.6" fill="#e0b23a" />
            <circle cx="0" cy="4.6" r="5.4" fill={`url(#${id}-b${k})`} stroke="rgba(0,0,0,0.35)" strokeWidth="0.5" />
            <path d="M-4.6 4.6 Q0 6.6 4.6 4.6" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.7" />
            <circle cx="-1.8" cy="2.6" r="1" fill="#fff"><animate attributeName="opacity" values="0.4;1;0.4" dur="1.8s" begin={`${k * 0.25}s`} repeatCount="indefinite" /></circle>
          </g>
        </g>
      ); })}
      {/* holly clusters */}
      {[100, 70, 290].slice(0, small ? 1 : 3).map((a) => { const [x, y] = P(a, 76); return (
        <g key={a} transform={`translate(${x} ${y}) rotate(${a})`}>
          <path d="M0 0 C-5 -6 -11 -5 -12 -2 C-9 -2 -9 1 -11 3 C-7 4 -3 3 0 0 Z" fill="#1f8a48" stroke="#0b4422" strokeWidth="0.6" />
          <path d="M0 0 C5 -6 11 -5 12 -2 C9 -2 9 1 11 3 C7 4 3 3 0 0 Z" fill="#26a056" stroke="#0b4422" strokeWidth="0.6" />
          <circle cx="-1.8" cy="1.4" r="2.2" fill="#d0142c" /><circle cx="1.8" cy="1.8" r="2" fill="#e8323c" /><circle cx="0" cy="-1" r="1.9" fill="#b3102a" />
        </g>
      ); })}
      {/* a cardinal on the branch, hopping and bobbing its head */}
      {!small && (
        <g transform="translate(-14 82) rotate(-14)">
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -5;0 0;0 0" keyTimes="0;0.6;0.68;0.76;1" dur="4s" repeatCount="indefinite" />
            <path d="M-9 2 L-15 6 L-13 0 Z" fill="#9a0f20" />
            <ellipse cx="0" cy="0" rx="8.5" ry="6" fill="#d0142c" stroke="#7a0a18" strokeWidth="0.6" />
            <path d="M-3 -1 Q2 3 6 -1" fill="#b3102a" />
            <g>
              <animateTransform attributeName="transform" type="rotate" values="0 6 -5;-14 6 -5;0 6 -5;0 6 -5" keyTimes="0;0.15;0.3;1" dur="2.6s" repeatCount="indefinite" />
              <circle cx="6.5" cy="-5" r="4.6" fill="#d0142c" stroke="#7a0a18" strokeWidth="0.6" />
              <path d="M4 -9 L6.4 -13.4 L8.4 -8.6 Z" fill="#d0142c" />
              <path d="M5.4 -6.6 L10 -5.4 L6.8 -2.6 Z" fill="#1a0a0a" />
              <path d="M10 -5.6 L13.6 -4.4 L10 -3.4 Z" fill="#ff9a2a" />
              <circle cx="7.6" cy="-6.2" r="0.9" fill="#fff" />
            </g>
          </g>
        </g>
      )}
      {/* the velvet bow at the bottom, tails swaying */}
      <g transform="translate(50 112) scale(0.88)">
        <g>{swing(6, 0, 0, 3.2)}
          <path d="M-3 2 C-8 12 -14 20 -18 30 L-11 27 L-8 33 C-5 22 -1 12 1 3 Z" fill={`url(#${id}-velvet)`} stroke="#5a0610" strokeWidth="0.6" />
          <path d="M3 2 C8 12 14 20 18 30 L11 27 L8 33 C5 22 1 12 -1 3 Z" fill={`url(#${id}-velvet)`} stroke="#5a0610" strokeWidth="0.6" />
        </g>
        <path d="M0 0 C-8 -14 -28 -14 -27 -2 C-26 9 -9 7 0 0 Z" fill={`url(#${id}-velvet)`} stroke="#5a0610" strokeWidth="0.8" />
        <path d="M0 0 C8 -14 28 -14 27 -2 C26 9 9 7 0 0 Z" fill={`url(#${id}-velvet)`} stroke="#5a0610" strokeWidth="0.8" />
        <path d="M-6 -4 C-12 -9 -20 -9 -22 -4 M6 -4 C12 -9 20 -9 22 -4" fill="none" stroke="#ffb0b8" strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M-27 -2 C-26 9 -9 7 0 0 C9 7 26 9 27 -2" fill="none" stroke="#e0b23a" strokeWidth="0.8" strokeDasharray="1.2 1.6" />
        <circle r="5" fill={`url(#${id}-velvet)`} stroke="#e0b23a" strokeWidth="1.2" />
      </g>
      {/* the star on top, crowned with turning light */}
      <g transform="translate(50 -26)">
        <g opacity="0.75">{spin(10, false, 0, 0)}{Array.from({ length: 8 }, (_, k) => <path key={k} d="M-1.6 0 L0 -26 L1.6 0 Z" fill="#fff3b8" transform={`rotate(${k * 45})`} opacity={k % 2 ? 0.5 : 0.9} />)}</g>
        <circle r="15" fill="#ffe08a" opacity="0.4"><animate attributeName="r" values="11;19;11" dur="2.2s" repeatCount="indefinite" /></circle>
        <path d="M0 -15 L4 -4.5 L15 -4.5 L6 2.5 L9.5 13.5 L0 7 L-9.5 13.5 L-6 2.5 L-15 -4.5 L-4 -4.5 Z" fill="#ffd24a" stroke="#a87512" strokeWidth="1" />
        <path d="M0 -15 L4 -4.5 L0 0 Z M15 -4.5 L6 2.5 L0 0 Z M9.5 13.5 L0 7 L0 0 Z" fill="#fff3b8" opacity="0.7" />
      </g>
      {/* snow crystals drifting down */}
      {Array.from({ length: small ? 5 : 12 }, (_, k) => {
        const x = -36 + ((k * 41) % 172);
        const d = 5 + (k % 4) * 1.2;
        return (
          <g key={k} opacity="0.95">
            <animateTransform attributeName="transform" type="translate" values={`0 0;${k % 2 ? 8 : -8} 190`} dur={`${d}s`} begin={`${-k * 0.9}s`} repeatCount="indefinite" />
            <Flake x={x} y={-46} s={0.45 + (k % 3) * 0.2} />
          </g>
        );
      })}
      {Array.from({ length: small ? 5 : 10 }, (_, k) => { const [x, y] = P(k * 36 - 72, 88); return <Sparkle key={`s${k}`} x={x} y={y} s={k % 2 ? 2.6 : 4} c={k % 3 ? '#ffffff' : '#ffe9a8'} dur={1.6 + (k % 3) * 0.5} begin={k * 0.3} />; })}
    </>
  );
}
