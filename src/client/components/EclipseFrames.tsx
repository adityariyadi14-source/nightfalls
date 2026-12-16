import { useMemo } from 'react';

/*
 * "Eclipse Masquerade" (21-day frame banner, 5–26 February 2027): a masked ball under a blood-red eclipse.
 * Mythicals (pick one): Crimson Eclipse, Masquerade Mask. Legendaries: Opera Curtain, Silver Mask, Ruby Veil.
 * Epics: Black Feather, Gold Filigree, Velvet Ribbon.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

/** stars twinkling in the dark round the frame */
function Stars({ n, seed, c = '#ffe9d6' }: { n: number; seed: number; c?: string }) {
  const ss = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => { const [x, y] = P(r() * 360, 66 + r() * 28); return { x, y, s: 0.4 + r() * 0.9, d: 1.8 + r() * 2.6, b: r() * 4 }; }); }, [n, seed]);
  return (
    <>
      {ss.map((p, k) => (
        <circle key={k} cx={p.x} cy={p.y} r={p.s} fill={c}>
          <animate attributeName="opacity" values="0.15;1;0.15" dur={`${p.d}s`} begin={`${-p.b}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </>
  );
}

/** a feather: a quill with a soft vane, drawn pointing up from 0,0 */
function Feather({ len, w, fill, edge }: { len: number; w: number; fill: string; edge: string }) {
  return (
    <g>
      <path d={`M0 0 C${-w} ${-len * 0.3} ${-w * 0.9} ${-len * 0.75} 0 ${-len} C${w * 0.9} ${-len * 0.75} ${w} ${-len * 0.3} 0 0 Z`} fill={fill} stroke={edge} strokeWidth="0.4" />
      <path d={`M0 2 L0 ${-len * 0.96}`} stroke={edge} strokeWidth="0.6" />
      {[0.25, 0.4, 0.55, 0.7].map((f, k) => <path key={k} d={`M0 ${-len * f} l${(k % 2 ? 1 : -1) * w * 0.7} ${-len * 0.06}`} stroke={edge} strokeWidth="0.35" opacity="0.6" />)}
    </g>
  );
}

/* ---------------------------------------------------------------- Mythical: Crimson Eclipse */
/** The photo is the moon in front of a blood-red sun: a corona of crimson and gold flares turns slowly round it,
 *  red prominences lick up from the rim, and a diamond-ring flash travels round the edge and blazes. */
export function CrimsonEclipse({ id, small }: { id: string; small: boolean }) {
  const rays = useMemo(() => { const r = seeded(41); return Array.from({ length: small ? 18 : 36 }, (_, k) => ({ a: (k * 360) / (small ? 18 : 36) + r() * 6, l: 70 + r() * (small ? 12 : 26), w: 3 + r() * 4 })); }, [small]);
  const flares = [-120, -40, 30, 110, 200];
  return (
    <>
      <defs>
        <radialGradient id={`${id}-sky`} cx="50%" cy="50%" r="50%"><stop offset="48%" stopColor="#3a0010" stopOpacity="0" /><stop offset="62%" stopColor="#c8102e" stopOpacity="0.55" /><stop offset="82%" stopColor="#5a0014" stopOpacity="0.35" /><stop offset="100%" stopColor="#12000a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-ray`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffd27a" stopOpacity="0.95" /><stop offset="0.45" stopColor="#ff3a4a" stopOpacity="0.7" /><stop offset="1" stopColor="#8a0018" stopOpacity="0" /></linearGradient>
        <radialGradient id={`${id}-bead`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor="#fff2c8" /><stop offset="1" stopColor="#ff6a3a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe0a0" /><stop offset="0.5" stopColor="#ff4a3a" /><stop offset="1" stopColor="#7a0018" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="95" fill={`url(#${id}-sky)`}><animate attributeName="opacity" values="0.7;1;0.7" dur="4.6s" repeatCount="indefinite" /></circle>
      {!small && <Stars n={16} seed={43} />}
      {/* the corona, turning slowly, breathing */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="60s" repeatCount="indefinite" />
        {rays.map((r, k) => (
          <g key={k} transform={`rotate(${r.a} 50 50)`}>
            <path d={`M${50 - r.w / 2} 0 Q50 ${50 - r.l + 8} 50 ${50 - r.l} Q50 ${50 - r.l + 8} ${50 + r.w / 2} 0 Z`} fill={`url(#${id}-ray)`} opacity={k % 2 ? 0.55 : 0.85}>
              <animate attributeName="opacity" values={k % 2 ? '0.35;0.7;0.35' : '0.6;1;0.6'} dur={`${2.4 + (k % 5) * 0.5}s`} begin={`${-k * 0.2}s`} repeatCount="indefinite" />
            </path>
          </g>
        ))}
      </g>
      {/* prominences: red flame loops licking up from the rim */}
      {flares.slice(0, small ? 3 : 5).map((a, k) => (
        <g key={k} transform={`rotate(${a + 90} 50 50)`}>
          <path d="M44 -2 C42 -14 58 -16 56 -2" fill="none" stroke="#ff5a3a" strokeWidth="2.2" strokeLinecap="round">
            <animate attributeName="d" values="M44 -2 C42 -14 58 -16 56 -2;M44 -2 C40 -20 60 -22 56 -2;M44 -2 C42 -14 58 -16 56 -2" dur={`${2.2 + k * 0.4}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.5;1;0.5" dur={`${2.2 + k * 0.4}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
      {/* the rim of fire round the moon */}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ff2a3a" strokeWidth="8" opacity="0.35" />
      <circle cx="50" cy="50" r="53" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="3.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#1a0006" strokeWidth="1.6" />
      {/* the diamond ring: a bead of light that travels round and blazes */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="9s" repeatCount="indefinite" />
        <g transform="translate(50 -3)">
          <circle r="9" fill={`url(#${id}-bead)`}>
            <animate attributeName="r" values="5;12;5" dur="3s" repeatCount="indefinite" />
          </circle>
          <path d="M-14 0 L14 0 M0 -14 L0 14" stroke="#ffffff" strokeWidth="0.8" strokeLinecap="round" opacity="0.85">
            <animate attributeName="opacity" values="0.2;1;0.2" dur="3s" repeatCount="indefinite" />
          </path>
          <circle r="2.2" fill="#ffffff" />
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Masquerade Mask */
/** A grand Venetian mask crowns the photo: black lacquer and gold, a plume of feathers fanning from one side and
 *  swaying, ribbons streaming down both sides, gems glinting in turn, gold dust falling like confetti at a ball. */
export function MasqueradeMask({ id, small }: { id: string; small: boolean }) {
  const dust = useMemo(() => { const r = seeded(53); return Array.from({ length: small ? 6 : 18 }, () => ({ x: -34 + r() * 168, s: 0.5 + r() * 1.1, d: 5 + r() * 5, b: r() * 10, c: r() > 0.5 ? '#ffd27a' : '#ff4a6a' })); }, [small]);
  const plumes = [
    { a: -78, l: 40, c: '#1a0a14' }, { a: -60, l: 46, c: '#7a0018' }, { a: -42, l: 42, c: '#1a0a14' }, { a: -24, l: 36, c: '#c9953e' }
  ];
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="30%" r="60%"><stop offset="40%" stopColor="#ffd27a" stopOpacity="0" /><stop offset="65%" stopColor="#c8102e" stopOpacity="0.4" /><stop offset="100%" stopColor="#1a0010" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2c4" /><stop offset="0.45" stopColor="#e2b04a" /><stop offset="1" stopColor="#8a5a14" /></linearGradient>
        <linearGradient id={`${id}-lac`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2a3a" /><stop offset="0.5" stopColor="#0c060c" /><stop offset="1" stopColor="#1e0c16" /></linearGradient>
        <linearGradient id={`${id}-silk`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a0018" /><stop offset="0.5" stopColor="#e0203a" /><stop offset="1" stopColor="#7a0018" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="3.8s" repeatCount="indefinite" /></circle>
      {/* gold dust and red confetti falling */}
      {dust.map((d, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`0 -50;4 50;-3 150`} dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
          <rect x={d.x} y="0" width={d.s * 1.6} height={d.s} rx="0.3" fill={d.c} opacity="0.85" transform={`rotate(${k * 37} ${d.x} 0)`} />
        </g>
      ))}
      {/* ribbons streaming down both sides */}
      {!small && ([['M6 6 C-10 30 4 60 -12 92 C-18 104 -10 118 -20 130', 'M6 6 C-14 32 8 62 -8 94 C-14 106 -16 120 -24 132'], ['M94 6 C110 30 96 60 112 92 C118 104 110 118 120 130', 'M94 6 C114 32 92 62 108 94 C114 106 116 120 124 132']] as const).map(([a, b], k) => (
        <path key={k} d={a} fill="none" stroke={`url(#${id}-silk)`} strokeWidth="4" strokeLinecap="round" opacity="0.9">
          <animate attributeName="d" values={`${a};${b};${a}`} dur={`${4.6 + k * 0.6}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* the gold ring round the photo, a gleam sliding round it */}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#0c060c" strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="8 330" opacity="0.85">
        <animate attributeName="stroke-dashoffset" values="0;-339" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffe9b8" strokeWidth="0.9" />
      {/* the plume, fanning from the mask's left side and swaying */}
      <g transform="translate(24 -16)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-4;5;-4" dur="3.6s" repeatCount="indefinite" />
          {plumes.slice(0, small ? 3 : 4).map((p, k) => <g key={k} transform={`rotate(${p.a + 50})`}><Feather len={p.l} w={7} fill={p.c} edge={k === 3 ? '#fff2c4' : '#c9953e'} /></g>)}
        </g>
      </g>
      {/* the mask, floating a little on its ribbons */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="3.2s" repeatCount="indefinite" />
        <g transform="translate(50 -12)">
          <path d="M-40 -4 C-34 -20 -14 -20 -4 -10 Q0 -6 4 -10 C14 -20 34 -20 40 -4 C42 6 34 16 22 14 C12 12 6 6 0 8 C-6 6 -12 12 -22 14 C-34 16 -42 6 -40 -4 Z" fill={`url(#${id}-lac)`} stroke={`url(#${id}-gold)`} strokeWidth="1.8" />
          {/* eye holes with a gold rim */}
          <path d="M-30 -2 C-26 -10 -14 -10 -10 -2 C-14 4 -26 4 -30 -2 Z" fill="#2a0010" stroke="#e2b04a" strokeWidth="1" />
          <path d="M30 -2 C26 -10 14 -10 10 -2 C14 4 26 4 30 -2 Z" fill="#2a0010" stroke="#e2b04a" strokeWidth="1" />
          {/* filigree scrolls */}
          <path d="M-36 6 C-30 12 -22 8 -24 2 M36 6 C30 12 22 8 24 2 M-8 -14 C-4 -20 4 -20 8 -14" fill="none" stroke="#e2b04a" strokeWidth="0.8" />
          <path d="M-20 -14 q-4 -6 -10 -2 M20 -14 q4 -6 10 -2" fill="none" stroke="#e2b04a" strokeWidth="0.7" />
          {/* gems glinting in turn: a ruby between the eyes, pearls along the brow */}
          <path d="M0 -8 L3 -4 L0 0 L-3 -4 Z" fill="#e0203a" stroke="#fff2c4" strokeWidth="0.5">
            <animate attributeName="fill" values="#a0001a;#ff4a5a;#a0001a" dur="2s" repeatCount="indefinite" />
          </path>
          {[-32, -22, 22, 32].map((x, k) => (
            <circle key={k} cx={x} cy={k === 0 || k === 3 ? -9 : -14} r="1.4" fill="#fff6e8">
              <animate attributeName="opacity" values="0.4;1;0.4" dur="1.8s" begin={`${-k * 0.45}s`} repeatCount="indefinite" />
            </circle>
          ))}
          <path d="M-34 -10 C-28 -16 -20 -16 -14 -13" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Opera Curtain */
/** Red velvet curtains drawn back at both sides of the photo, a swagged valance on top with gold fringe,
 *  tasselled tie-backs, the folds swaying, footlights glowing below. */
export function OperaCurtain({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-vel`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#4a0010" /><stop offset="0.3" stopColor="#b0102a" /><stop offset="0.55" stopColor="#6a0016" /><stop offset="0.8" stopColor="#c8203a" /><stop offset="1" stopColor="#4a0010" /></linearGradient>
        <linearGradient id={`${id}-au`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2c4" /><stop offset="1" stopColor="#b8862a" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#2a0008" strokeWidth="6" />
      {/* the curtains, swaying a little */}
      {([[-1, 'M2 -14 C-14 20 -6 60 6 72 C-2 90 -12 110 -16 126 L-30 126 L-30 -14 Z', 'M2 -14 C-12 22 -8 60 8 72 C0 90 -10 110 -12 126 L-30 126 L-30 -14 Z'], [1, 'M98 -14 C114 20 106 60 94 72 C102 90 112 110 116 126 L130 126 L130 -14 Z', 'M98 -14 C112 22 108 60 92 72 C100 90 110 110 112 126 L130 126 L130 -14 Z']] as const).map(([s, a, b], k) => (
        <g key={k}>
          <path d={a} fill={`url(#${id}-vel)`} stroke="#2a0008" strokeWidth="0.6">
            <animate attributeName="d" values={`${a};${b};${a}`} dur={`${5 + k * 0.7}s`} repeatCount="indefinite" />
          </path>
          {/* the tie-back and its tassel */}
          <g transform={`translate(${s < 0 ? 4 : 96} 72)`}>
            <path d={`M${-6 * s} -2 Q0 3 ${6 * s} -2`} fill="none" stroke={`url(#${id}-au)`} strokeWidth="2" />
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="2.8s" repeatCount="indefinite" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#e2b04a" strokeWidth="0.8" />
              <path d="M-2.4 6 L2.4 6 L3.4 15 L-3.4 15 Z" fill={`url(#${id}-au)`} />
              <circle cy="6" r="2" fill="#fff2c4" />
            </g>
          </g>
        </g>
      ))}
      {/* the valance: three swags with gold fringe */}
      <path d="M-26 -22 L126 -22 L126 -8 Q101 10 76 -8 Q50 12 24 -8 Q-1 10 -26 -8 Z" fill={`url(#${id}-vel)`} stroke="#2a0008" strokeWidth="0.6" />
      <path d="M-26 -8 Q-1 10 24 -8 Q50 12 76 -8 Q101 10 126 -8" fill="none" stroke={`url(#${id}-au)`} strokeWidth="1.8" strokeDasharray="1 1.4" />
      <path d="M-26 -22 L126 -22" stroke={`url(#${id}-au)`} strokeWidth="2.4" />
      {/* footlights */}
      {!small && [14, 32, 50, 68, 86].map((x, k) => (
        <g key={k}>
          <ellipse cx={x} cy="114" rx="7" ry="4" fill="#ffd27a" opacity="0.35"><animate attributeName="opacity" values="0.2;0.5;0.2" dur="2.4s" begin={`${-k * 0.4}s`} repeatCount="indefinite" /></ellipse>
          <circle cx={x} cy="114" r="1.4" fill="#fff2c4" />
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#e2b04a" strokeWidth="1.2" />
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Silver Mask */
/** A silver ring engraved with fine lines, a shimmer travelling round it, and a small silver half-mask
 *  tilted on its top left edge with a single feather. */
export function SilverMask({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-ag`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor="#b8c0cc" /><stop offset="0.7" stopColor="#6a7280" /><stop offset="1" stopColor="#dfe4ea" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#1a1c22" strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-ag)`} strokeWidth="3.2" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#2a2e36" strokeWidth="3.2" strokeDasharray="0.6 2.4" opacity="0.6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeDasharray="14 325" opacity="0.9">
        <animate attributeName="stroke-dashoffset" values="0;-339" dur="3.4s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#f2f4f8" strokeWidth="0.9" />
      {!small && (
        <g transform="translate(12 6) rotate(-32)">
          <g transform="translate(-14 -6) rotate(-20)">
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-5;5;-5" dur="3s" repeatCount="indefinite" />
              <Feather len={24} w={4.5} fill="#e8ecf2" edge="#8a929e" />
            </g>
          </g>
          <path d="M-18 -2 C-14 -12 -4 -12 0 -5 C4 -12 14 -12 18 -2 C18 6 10 9 4 6 C2 4 -2 4 -4 6 C-10 9 -18 6 -18 -2 Z" fill={`url(#${id}-ag)`} stroke="#4a505a" strokeWidth="0.6" />
          <path d="M-13 -1 C-11 -6 -5 -6 -3 -1 C-5 2 -11 2 -13 -1 Z M13 -1 C11 -6 5 -6 3 -1 C5 2 11 2 13 -1 Z" fill="#1a1c22" />
          <circle cx="0" cy="-7" r="1.2" fill="#ffffff"><animate attributeName="opacity" values="0.3;1;0.3" dur="1.6s" repeatCount="indefinite" /></circle>
        </g>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Ruby Veil */
/** A veil of dark red lace round the photo, scalloped at the edge, with rubies set in it that catch the
 *  light one after another. */
export function RubyVeil({ id, small }: { id: string; small: boolean }) {
  const n = small ? 8 : 12;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-ruby`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ffd0d8" /><stop offset="0.35" stopColor="#ff2a4a" /><stop offset="1" stopColor="#5a0012" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="60" fill="none" stroke="#7a0018" strokeWidth="16" opacity="0.28" />
      <circle cx="50" cy="50" r="60" fill="none" stroke="#c8203a" strokeWidth="14" strokeDasharray="0.8 2.6" opacity="0.45" />
      {/* scalloped lace edge */}
      {around(small ? 20 : 32, 68).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.6" fill="none" stroke="#e0405a" strokeWidth="0.7" opacity="0.7" />)}
      <circle cx="50" cy="50" r="53" fill="none" stroke="#2a0008" strokeWidth="2.4" />
      {around(n, 58).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <path d="M0 -3.4 L3 0 L0 3.4 L-3 0 Z" fill={`url(#${id}-ruby)`} stroke="#ffd0d8" strokeWidth="0.4" />
          <circle r="4" fill="#ff6a7a" opacity="0">
            <animate attributeName="opacity" values="0;0.55;0" dur="2.4s" begin={`${-(k / n) * 2.4}s`} repeatCount="indefinite" />
          </circle>
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffd0d8" strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
export function BlackFeather({ small }: { id: string; small: boolean }) {
  const n = small ? 12 : 20;
  return (
    <>
      {around(n, 56).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${(k * 360) / n + 70})`}>
          <Feather len={14} w={3.4} fill={k % 4 === 0 ? '#3a1a3a' : '#0c080e'} edge="#6a5a7a" />
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#b8a8c8" strokeWidth="0.9" />
    </>
  );
}

export function GoldFiligree({ id, small }: { id: string; small: boolean }) {
  const n = small ? 8 : 12;
  return (
    <>
      <defs><linearGradient id={`${id}-fg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2c4" /><stop offset="0.5" stopColor="#d8a23a" /><stop offset="1" stopColor="#8a5a14" /></linearGradient></defs>
      <circle cx="50" cy="50" r="53" fill="none" stroke={`url(#${id}-fg)`} strokeWidth="1.6" />
      <circle cx="50" cy="50" r="58" fill="none" stroke={`url(#${id}-fg)`} strokeWidth="0.8" />
      {around(n, 55.5).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${(k * 360) / n})`}>
          <path d="M-6 0 C-6 -4 -1 -4 -1 -1 C-1 1 -4 1 -4 -1 M6 0 C6 4 1 4 1 1 C1 -1 4 -1 4 1" fill="none" stroke={`url(#${id}-fg)`} strokeWidth="0.9" strokeLinecap="round" />
          <circle r="0.9" fill="#fff2c4" />
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff2c4" strokeWidth="0.9" />
    </>
  );
}

export function VelvetRibbon({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-rb`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e0203a" /><stop offset="0.5" stopColor="#6a0016" /><stop offset="1" stopColor="#b0102a" /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-rb)`} strokeWidth="5.5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="0.6" strokeDasharray="1 3" opacity="0.25" />
      {/* the bow at the bottom */}
      <g transform="translate(50 105)">
        <path d="M0 0 C-6 -8 -16 -8 -16 0 C-16 8 -6 8 0 0 Z M0 0 C6 -8 16 -8 16 0 C16 8 6 8 0 0 Z" fill={`url(#${id}-rb)`} stroke="#3a0008" strokeWidth="0.5" />
        <path d="M-2 2 L-8 14 L-4 12 L-2 15 Z M2 2 L8 14 L4 12 L2 15 Z" fill="#8a0018" />
        <circle r="2.6" fill="#b0102a" stroke="#3a0008" strokeWidth="0.5" />
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffd0d8" strokeWidth="0.9" />
    </>
  );
}
