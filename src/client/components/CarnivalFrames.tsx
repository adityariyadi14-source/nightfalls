/*
 * "Neon Carnival" (2-week frame banner, 29 January – 12 February 2027): a night fair in neon.
 * Mythicals (one at random on a won 50/50): Midnight Carnival, Stained Glass, Thunder Crown.
 * Legendaries: Neon Noir, Obsidian Shard, Ferris Wheel. Epics: Pixel Border, Candy Stripe, Copper Wire.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));

/* ---------------------------------------------------------------- Mythical: Midnight Carnival */
/** The photo is the heart of a carousel: a striped canopy with a flag on top, a ring of bulbs chasing round in
 *  gold and red, two carousel horses rising and falling on their poles at the sides. */
function Horse({ c }: { c: string }) {
  return (
    <g>
      <path d="M-8 2 C-8 -4 -2 -6 4 -5 L7 -11 L10 -10 L9 -4 C11 -2 10 2 7 2 L6 8 L4 8 L4 3 L-4 3 L-4 8 L-6 8 L-6 3 C-8 3 -8 2 -8 2 Z" fill={c} stroke="#7a4a12" strokeWidth="0.5" />
      <path d="M5 -10 C3 -12 1 -11 0 -8" fill="none" stroke="#ff6fb5" strokeWidth="1.2" />
      <path d="M-8 0 C-12 -1 -13 3 -11 6" fill="none" stroke="#ff6fb5" strokeWidth="1.2" />
    </g>
  );
}
export function MidnightCarnival({ id, small }: { id: string; small: boolean }) {
  const bulbs = small ? 16 : 28;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="45%" r="55%"><stop offset="52%" stopColor="#ffb347" stopOpacity="0" /><stop offset="72%" stopColor="#ff6f6f" stopOpacity="0.4" /><stop offset="100%" stopColor="#6a1a8a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.5" stopColor="#e8b544" /><stop offset="1" stopColor="#9a6a1c" /></linearGradient>
        <radialGradient id={`${id}-bulb`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor="#ffe08a" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="92" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="2.4s" repeatCount="indefinite" /></circle>
      {/* horses on their poles, rising and falling out of step */}
      {!small && ([[-14, 0], [114, 1.2]] as const).map(([x, b], k) => (
        <g key={k}>
          <line x1={x} y1="10" x2={x} y2="112" stroke={`url(#${id}-gold)`} strokeWidth="1.4" />
          <g>
            <animateTransform attributeName="transform" type="translate" values={`${x} 48;${x} 70;${x} 48`} dur="2.6s" begin={`${-b}s`} repeatCount="indefinite" />
            <g transform={k ? 'scale(-1 1)' : undefined}><Horse c={k ? '#ffffff' : '#ffe9c8'} /></g>
          </g>
        </g>
      ))}
      {/* the ring of bulbs, the light chasing round */}
      <circle cx="50" cy="50" r="55" fill="none" stroke="#5a1a2a" strokeWidth="9" />
      <circle cx="50" cy="50" r="55" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.4" />
      {around(bulbs, 55).map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r="3.6" fill={`url(#${id}-bulb)`}>
            <animate attributeName="opacity" values="0.25;1;0.25" dur="1.2s" begin={`${-(k % 4) * 0.3}s`} repeatCount="indefinite" />
          </circle>
          <circle cx={x} cy={y} r="1.3" fill={k % 2 ? '#ffffff' : '#ff6f6f'} />
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff3c4" strokeWidth="0.9" />
      {/* the striped canopy on top, turning gently */}
      <g transform="translate(50 -4)">
        <g>
          <animateTransform attributeName="transform" type="skewX" values="-4;4;-4" dur="3.2s" repeatCount="indefinite" />
          <path d="M-34 6 L0 -24 L34 6 Z" fill="#c8142e" stroke={`url(#${id}-gold)`} strokeWidth="1.2" />
          {[-24, -12, 0, 12, 24].map((x, k) => <path key={k} d={`M0 -24 L${x - 2.5} 6 L${x + 2.5} 6 Z`} fill="#ffffff" opacity="0.92" />)}
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-34 + i * 7.55} 6 Q${-30.2 + i * 7.55} 12 ${-26.45 + i * 7.55} 6`} fill={i % 2 ? '#ffffff' : '#c8142e'} stroke="#e8b544" strokeWidth="0.5" />)}
          <line x1="0" y1="-24" x2="0" y2="-34" stroke={`url(#${id}-gold)`} strokeWidth="1.2" />
          <path d="M0 -34 L9 -31 L0 -28 Z" fill="#ff6fb5">
            <animate attributeName="d" values="M0 -34 L9 -31 L0 -28 Z;M0 -34 L8 -33 L0 -28 Z;M0 -34 L9 -31 L0 -28 Z" dur="0.8s" repeatCount="indefinite" />
          </path>
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Stained Glass */
/** A cathedral rose window round the photo: petals of coloured glass in lead, light swelling through them in turn,
 *  rays falling from behind. */
const GLASS = ['#d0142c', '#2a5aff', '#f2b134', '#1aa86a', '#8a3aff', '#ff7a1a'];
export function StainedGlass({ id, small }: { id: string; small: boolean }) {
  const n = small ? 12 : 16;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-light`} cx="50%" cy="50%" r="50%"><stop offset="50%" stopColor="#fff6d8" stopOpacity="0" /><stop offset="70%" stopColor="#fff6d8" stopOpacity="0.5" /><stop offset="100%" stopColor="#ffd36b" stopOpacity="0" /></radialGradient>
      </defs>
      {/* rays behind, turning slowly */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="40s" repeatCount="indefinite" />
        {Array.from({ length: 12 }, (_, k) => <path key={k} d="M50 50 L46 -40 L54 -40 Z" fill="#fff6d8" opacity="0.12" transform={`rotate(${k * 30} 50 50)`} />)}
      </g>
      <circle cx="50" cy="50" r="88" fill={`url(#${id}-light)`}><animate attributeName="opacity" values="0.5;1;0.5" dur="4s" repeatCount="indefinite" /></circle>
      {/* the outer petals of glass */}
      {Array.from({ length: n }, (_, k) => {
        const a0 = -90 + (k * 360) / n, a1 = a0 + 360 / n, am = (a0 + a1) / 2;
        const [x0, y0] = P(a0, 54), [x1, y1] = P(a1, 54), [xm, ym] = P(am, 80), [xa, ya] = P(a0 + 2, 72), [xb, yb] = P(a1 - 2, 72);
        return (
          <path key={k} d={`M${x0} ${y0} L${xa} ${ya} Q${xm} ${ym} ${xb} ${yb} L${x1} ${y1} Z`} fill={GLASS[k % GLASS.length]} stroke="#1a1410" strokeWidth="1.6" strokeLinejoin="round">
            <animate attributeName="opacity" values="0.55;1;0.55" dur="3.2s" begin={`${-(k / n) * 3.2}s`} repeatCount="indefinite" />
          </path>
        );
      })}
      {/* tracery: little roundels between the petals */}
      {around(n, 63, -90).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.4" fill="#fff6d8" stroke="#1a1410" strokeWidth="1" opacity="0.9" />)}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#1a1410" strokeWidth="3.2" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#c9953e" strokeWidth="1.2" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff6d8" strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Thunder Crown */
/** A crown of electric spikes over the photo, bolts of lightning snapping round the ring in turn, the whole frame
 *  flashing white when one strikes. */
const BOLTS = [
  'M-8 40 L4 46 L-4 52 L8 60', 'M108 36 L96 44 L104 50 L92 60', 'M18 108 L26 98 L30 106 L40 96',
  'M82 108 L74 98 L70 106 L60 96', 'M-6 76 L6 74 L0 82 L10 84', 'M106 76 L94 74 L100 82 L90 84'
];
export function ThunderCrown({ id, small }: { id: string; small: boolean }) {
  const spikes = [-150, -130, -110, -90, -70, -50, -30];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-volt`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#8adfff" /><stop offset="1" stopColor="#3a6aff" /></linearGradient>
        <radialGradient id={`${id}-storm`} cx="50%" cy="40%" r="55%"><stop offset="52%" stopColor="#2a3aff" stopOpacity="0" /><stop offset="72%" stopColor="#3a6aff" stopOpacity="0.5" /><stop offset="100%" stopColor="#0a0a40" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="92" fill={`url(#${id}-storm)`}>
        <animate attributeName="opacity" values="0.5;0.5;1;0.5;0.5;0.95;0.5" keyTimes="0;0.3;0.32;0.4;0.7;0.72;1" dur="3.4s" repeatCount="indefinite" />
      </circle>
      {/* the crown */}
      {spikes.map((a, k) => {
        const [x, y] = P(a, 56);
        const h = k === 3 ? 30 : k === 2 || k === 4 ? 23 : k === 1 || k === 5 ? 17 : 12;
        return (
          <g key={k} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
            <path d={`M-4 0 L-1 ${-h * 0.55} L-3 ${-h * 0.5} L0 ${-h} L3 ${-h * 0.45} L1 ${-h * 0.5} L4 0 Z`} fill={`url(#${id}-volt)`} stroke="#ffffff" strokeWidth="0.5" />
            <circle cy={-h} r="1.6" fill="#ffffff"><animate attributeName="r" values="1;2.4;1" dur={`${0.7 + k * 0.13}s`} repeatCount="indefinite" /></circle>
          </g>
        );
      })}
      {/* bolts snapping in turn round the ring */}
      {BOLTS.slice(0, small ? 3 : 6).map((d, k) => (
        <g key={k} opacity="0">
          <animate attributeName="opacity" values="0;0;1;0.2;1;0;0" keyTimes="0;0.5;0.52;0.56;0.6;0.66;1" dur="3.4s" begin={`${-k * 0.57}s`} repeatCount="indefinite" />
          <path d={d} fill="none" stroke="#8adfff" strokeWidth="3.4" strokeLinejoin="round" opacity="0.5" />
          <path d={d} fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinejoin="round" />
        </g>
      ))}
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-volt)`} strokeWidth="4.5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeDasharray="4 9 1 6" opacity="0.9">
        <animate attributeName="stroke-dashoffset" values="0;-40" dur="0.9s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#dff4ff" strokeWidth="1" />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Neon Noir */
export function NeonNoir({ small }: { id: string; small: boolean }) {
  const flicker = <animate attributeName="opacity" values="1;1;0.3;1;0.5;1;1" keyTimes="0;0.6;0.62;0.64;0.66;0.7;1" dur="4s" repeatCount="indefinite" />;
  return (
    <>
      <g>
        {flicker}
        <circle cx="50" cy="50" r="55" fill="none" stroke="#ff3a9a" strokeWidth="7" opacity="0.3" />
        <circle cx="50" cy="50" r="55" fill="none" stroke="#ff6fc0" strokeWidth="2.6" />
        <circle cx="50" cy="50" r="55" fill="none" stroke="#ffe0f2" strokeWidth="0.9" />
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#2a0a1a" strokeWidth="1.4" />
      {!small && (
        <g transform="translate(96 4)">
          <path d="M0 4 C-6 -3 -10 2 0 10 C10 2 6 -3 0 4 Z" fill="none" stroke="#3ae6ff" strokeWidth="3" opacity="0.35" />
          <path d="M0 4 C-6 -3 -10 2 0 10 C10 2 6 -3 0 4 Z" fill="none" stroke="#8af4ff" strokeWidth="1.4">
            <animate attributeName="opacity" values="1;0.2;1;1" keyTimes="0;0.1;0.2;1" dur="2.6s" repeatCount="indefinite" />
          </path>
        </g>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Obsidian Shard */
export function ObsidianShard({ id, small }: { id: string; small: boolean }) {
  const n = small ? 8 : 14;
  return (
    <>
      <defs><linearGradient id={`${id}-ob`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a3a6a" /><stop offset="0.5" stopColor="#0a0812" /><stop offset="1" stopColor="#2a1a3a" /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#0a0812" strokeWidth="6" />
      {around(n, 58).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${(k * 360) / n})`}>
          <path d={`M0 ${k % 2 ? -12 : -8} L4 -1 L1 5 L-4 0 Z`} fill={`url(#${id}-ob)`} stroke="#b48cff" strokeWidth="0.5" />
          <path d={`M0 ${k % 2 ? -12 : -8} L4 -1`} stroke="#e6d8ff" strokeWidth="0.8" opacity="0">
            <animate attributeName="opacity" values="0;0.9;0" dur="3s" begin={`${-k * 0.4}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#b48cff" strokeWidth="1" />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Ferris Wheel */
export function FerrisWheel({ id, small }: { id: string; small: boolean }) {
  const n = small ? 8 : 12;
  return (
    <>
      <defs><linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#9fb6d8" /></linearGradient></defs>
      <path d="M50 50 L14 140 M50 50 L86 140" stroke="#9fb6d8" strokeWidth="2" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="24s" repeatCount="indefinite" />
        <circle cx="50" cy="50" r="70" fill="none" stroke={`url(#${id}-steel)`} strokeWidth="1.6" />
        {around(n, 70).map(([x, y], k) => <line key={k} x1="50" y1="50" x2={x} y2={y} stroke="#9fb6d8" strokeWidth="0.6" opacity="0.7" />)}
        {around(n, 70).map(([x, y], k) => (
          <g key={k} transform={`translate(${x} ${y})`}>
            {/* each gondola turns back the other way so it always hangs down */}
            <g>
              <animateTransform attributeName="transform" type="rotate" values="0;-360" dur="24s" repeatCount="indefinite" />
              <line x1="0" y1="0" x2="0" y2="3" stroke="#9fb6d8" strokeWidth="0.6" />
              <rect x="-3.6" y="3" width="7.2" height="5.4" rx="1.6" fill={['#ff6fb5', '#ffd36b', '#3ae6ff', '#7aff9a'][k % 4]} />
            </g>
          </g>
        ))}
      </g>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#2a3a5a" strokeWidth="5" />
      {around(small ? 12 : 20, 54).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.2" fill="#ffe08a"><animate attributeName="opacity" values="0.3;1;0.3" dur="1.4s" begin={`${-(k % 3) * 0.45}s`} repeatCount="indefinite" /></circle>)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#dfe8ff" strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
export function PixelBorder({ small }: { id: string; small: boolean }) {
  const n = small ? 20 : 32;
  const cols = ['#ff3a6a', '#ffd36b', '#3ae6ff', '#7aff9a', '#b48cff'];
  return (
    <>
      {around(n, 55).map(([x, y], k) => <rect key={k} x={x - 3} y={y - 3} width="6" height="6" fill={cols[k % cols.length]} stroke="#0a0a14" strokeWidth="0.8" />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="0.9" />
    </>
  );
}

export function CandyStripe(_: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#e8203a" strokeWidth="6" strokeDasharray="7 7">
        <animate attributeName="stroke-dashoffset" values="0;-28" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe0e6" strokeWidth="0.9" />
    </>
  );
}

export function CopperWire({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-cu`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd0a8" /><stop offset="0.5" stopColor="#c8743a" /><stop offset="1" stopColor="#7a3a14" /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-cu)`} strokeWidth="5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#5a2a0a" strokeWidth="5" strokeDasharray="0.8 2.2" opacity="0.7" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe0c8" strokeWidth="0.9" />
    </>
  );
}
