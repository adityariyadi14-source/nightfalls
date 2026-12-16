import { useMemo } from 'react';

/*
 * The Lantern Festival (29 January – 21 February 2027).
 * WISH banner Mythicals: Golden Dragon, Sky Lanterns.
 * Event shop (event tiers, never in a WISH): Gold Coin, Lucky Knot, Red Silk (Special); Paper Lantern, Firecracker,
 * Plum Blossom (Eternal). The last lantern of the calendar: Lantern Moon (Celestial).
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

const RED = '#d4142c', DEEP = '#7a0a14', GOLD = '#ffd25a', PALE = '#fff2c4';

/** A round red paper lantern hanging from 0,0: cap, ribs, glow, tassel. `s` scales it. */
export function PaperLantern({ s = 1, glow = true, body = RED }: { s?: number; glow?: boolean; body?: string }) {
  return (
    <g transform={`scale(${s})`}>
      <line x1="0" y1="0" x2="0" y2="4" stroke="#b8862a" strokeWidth="0.8" />
      {glow && <ellipse cx="0" cy="12" rx="13" ry="11" fill="#ffb03a" opacity="0.28"><animate attributeName="opacity" values="0.15;0.4;0.15" dur="2.6s" repeatCount="indefinite" /></ellipse>}
      <rect x="-4" y="3.4" width="8" height="2" rx="0.6" fill={GOLD} />
      <ellipse cx="0" cy="12" rx="8.4" ry="7" fill={body} stroke={DEEP} strokeWidth="0.5" />
      <ellipse cx="0" cy="12" rx="5" ry="7" fill="none" stroke={DEEP} strokeWidth="0.45" opacity="0.7" />
      <ellipse cx="0" cy="12" rx="1.8" ry="7" fill="none" stroke={DEEP} strokeWidth="0.45" opacity="0.6" />
      <ellipse cx="-3" cy="9.6" rx="2.4" ry="3" fill="#ffd27a" opacity="0.45" />
      <rect x="-4" y="18.6" width="8" height="2" rx="0.6" fill={GOLD} />
      <path d="M0 20.6 L0 23 M-1.6 23 L1.6 23 L2 29 L-2 29 Z" stroke={GOLD} strokeWidth="0.6" fill={RED} />
    </g>
  );
}

/** A sky lantern: a tall paper box glowing from inside, drawn from its base at 0,0. */
function SkyLantern({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      <ellipse cx="0" cy="-8" rx="9" ry="11" fill="#ffb03a" opacity="0.25" />
      <path d="M-5 0 L-6.4 -14 Q0 -17 6.4 -14 L5 0 Z" fill="#ffcf6a" stroke="#d88a1a" strokeWidth="0.4" />
      <path d="M-5 0 L-6.4 -14 Q0 -17 6.4 -14 L5 0 Z" fill="#ff8a2a" opacity="0.35" />
      <ellipse cx="0" cy="-1.5" rx="2.6" ry="1.6" fill="#fff6d0" />
    </g>
  );
}

/** a cloud scroll, Chinese style: curls along a line */
function Cloud({ w = 22, c = PALE }: { w?: number; c?: string }) {
  return <path d={`M0 0 c0 -4 5 -6 7 -2 c1 -5 9 -5 9 1 c3 -3 7 0 5 3 c${-w * 0.2} 2 ${-w} 2 -21 -2 Z`} fill={c} opacity="0.85" />;
}

/* ---------------------------------------------------------------- Mythical: Golden Dragon */
/** A golden dragon coils right round the photo, chasing the flaming pearl: scales glinting in a wave down
 *  its body, whiskers streaming, clouds drifting behind and sparks of gold flying off it. */
export function GoldenDragon({ id, small }: { id: string; small: boolean }) {
  const segs = small ? 18 : 30;
  const body = useMemo(() => Array.from({ length: segs }, (_, k) => { const f = k / segs; return { a: -60 - f * 300, r: 58 + Math.sin(f * Math.PI * 4) * 4, w: 9 - f * 6 }; }), [segs]);
  const sparks = useMemo(() => { const r = seeded(61); return Array.from({ length: small ? 6 : 16 }, () => { const [x, y] = P(r() * 360, 60 + r() * 26); return { x, y, d: 1.6 + r() * 2, b: r() * 3 }; }); }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-sky`} cx="50%" cy="50%" r="50%"><stop offset="52%" stopColor={RED} stopOpacity="0" /><stop offset="70%" stopColor={RED} stopOpacity="0.45" /><stop offset="100%" stopColor="#3a0008" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6c8" /><stop offset="0.45" stopColor="#f0b830" /><stop offset="1" stopColor="#9a5a10" /></linearGradient>
        <radialGradient id={`${id}-pearl`} cx="40%" cy="35%" r="65%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#ffe6a0" /><stop offset="1" stopColor="#ff7a2a" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-sky)`}><animate attributeName="opacity" values="0.7;1;0.7" dur="4s" repeatCount="indefinite" /></circle>
      {/* clouds drifting behind */}
      {!small && [[-22, 118, 0], [96, -8, 1], [112, 104, 2]].map(([x, y, k]) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g><animateTransform attributeName="transform" type="translate" values="-4 0;4 0;-4 0" dur={`${6 + k}s`} repeatCount="indefinite" /><Cloud /></g>
        </g>
      ))}
      <circle cx="50" cy="50" r="53.5" fill="none" stroke="#3a0008" strokeWidth="4" />
      <circle cx="50" cy="50" r="53" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="1.6" />
      {/* the whole dragon turns slowly round the photo */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="40s" repeatCount="indefinite" />
        {/* body from tail to neck: overlapping scales, a shine running down them */}
        {body.slice().reverse().map((b, i) => {
          const k = segs - 1 - i;
          const [x, y] = P(b.a, b.r);
          return (
            <g key={k} transform={`translate(${x} ${y}) rotate(${b.a})`}>
              <ellipse rx={b.w * 0.8} ry={b.w} fill={`url(#${id}-gold)`} stroke="#8a4a08" strokeWidth="0.5" />
              <path d={`M${-b.w * 0.5} ${-b.w * 0.4} Q0 ${-b.w * 0.9} ${b.w * 0.5} ${-b.w * 0.4}`} fill="none" stroke="#8a4a08" strokeWidth="0.4" opacity="0.7" />
              <ellipse rx={b.w * 0.5} ry={b.w * 0.6} fill="#ffffff" opacity="0">
                <animate attributeName="opacity" values="0;0.6;0" dur="2.2s" begin={`${-(k / segs) * 2.2}s`} repeatCount="indefinite" />
              </ellipse>
              {k % 3 === 0 && <path d={`M${b.w * 0.7} 0 l${b.w * 0.7} -2 l-${b.w * 0.3} 2 l${b.w * 0.3} 2 Z`} fill={RED} />}
            </g>
          );
        })}
        {/* the head at the top, facing the pearl */}
        {(() => { const [x, y] = P(-58, 59); return (
          <g transform={`translate(${x} ${y}) rotate(30)`}>
            {/* mane */}
            <path d="M-6 -2 C-14 -12 -10 -18 -4 -14 C-6 -20 2 -22 2 -14 C4 -20 10 -18 8 -10 Z" fill={RED} stroke={DEEP} strokeWidth="0.5" />
            <path d="M-8 -4 C-2 -10 10 -10 16 -4 C20 0 18 6 12 7 C6 8 -4 8 -8 4 Z" fill={`url(#${id}-gold)`} stroke="#8a4a08" strokeWidth="0.7" />
            {/* jaw, open a little */}
            <path d="M8 5 C12 9 18 9 20 6 L14 4 Z" fill={`url(#${id}-gold)`} stroke="#8a4a08" strokeWidth="0.5">
              <animateTransform attributeName="transform" type="rotate" values="0 8 5;10 8 5;0 8 5" dur="2.4s" repeatCount="indefinite" />
            </path>
            {/* horns */}
            <path d="M0 -8 L-4 -18 L2 -10 M6 -8 L6 -19 L9 -9" stroke="#fff2c4" strokeWidth="1.3" strokeLinecap="round" fill="none" />
            {/* eye */}
            <circle cx="8" cy="-2" r="1.9" fill="#fff6d0" /><circle cx="8.4" cy="-2" r="1" fill={DEEP} />
            {/* whiskers streaming */}
            {!small && [[14, 2, 'M14 2 C22 -4 26 4 34 -2', 'M14 2 C22 2 28 -4 34 2'], [12, 4, 'M12 5 C18 12 26 8 30 14', 'M12 5 C20 8 24 14 30 10']].map(([, , a, b], k) => (
              <path key={k} d={a as string} fill="none" stroke="#fff2c4" strokeWidth="0.8" strokeLinecap="round">
                <animate attributeName="d" values={`${a};${b};${a}`} dur={`${2 + k * 0.4}s`} repeatCount="indefinite" />
              </path>
            ))}
          </g>
        ); })()}
        {/* the flaming pearl just ahead of the head */}
        {(() => { const [x, y] = P(-38, 72); return (
          <g transform={`translate(${x} ${y})`}>
            <circle r="9" fill="#ff7a2a" opacity="0.35"><animate attributeName="r" values="7;11;7" dur="1.6s" repeatCount="indefinite" /></circle>
            <path d="M0 -10 C3 -6 6 -6 5 -1 C4 4 -4 4 -5 -1 C-6 -6 -3 -6 0 -10 Z" fill="#ff5a2a" opacity="0.7">
              <animate attributeName="d" values="M0 -10 C3 -6 6 -6 5 -1 C4 4 -4 4 -5 -1 C-6 -6 -3 -6 0 -10 Z;M0 -12 C4 -7 7 -5 5 -1 C4 4 -4 4 -5 -1 C-7 -5 -4 -7 0 -12 Z;M0 -10 C3 -6 6 -6 5 -1 C4 4 -4 4 -5 -1 C-6 -6 -3 -6 0 -10 Z" dur="0.9s" repeatCount="indefinite" />
            </path>
            <circle r="4.4" fill={`url(#${id}-pearl)`} />
          </g>
        ); })()}
      </g>
      {/* gold sparks */}
      {sparks.map((s, k) => (
        <path key={k} d={`M${s.x} ${s.y - 2} L${s.x + 0.6} ${s.y - 0.6} L${s.x + 2} ${s.y} L${s.x + 0.6} ${s.y + 0.6} L${s.x} ${s.y + 2} L${s.x - 0.6} ${s.y + 0.6} L${s.x - 2} ${s.y} L${s.x - 0.6} ${s.y - 0.6} Z`} fill={GOLD}>
          <animate attributeName="opacity" values="0;1;0" dur={`${s.d}s`} begin={`${-s.b}s`} repeatCount="indefinite" />
        </path>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Sky Lanterns */
/** Hundreds of sky lanterns rise into the night around the photo, each flickering, drifting and fading as it
 *  climbs; a warm ring of light round the photo, and gold dust rising with them. */
export function SkyLanterns({ id, small }: { id: string; small: boolean }) {
  const lan = useMemo(() => { const r = seeded(71); return Array.from({ length: small ? 8 : 22 }, () => ({ x: -36 + r() * 172, s: 0.45 + r() * 0.7, d: 7 + r() * 7, b: r() * 14, sway: 3 + r() * 6 })); }, [small]);
  const dust = useMemo(() => { const r = seeded(73); return Array.from({ length: small ? 6 : 18 }, () => ({ x: -30 + r() * 160, d: 4 + r() * 4, b: r() * 8 })); }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-night`} cx="50%" cy="60%" r="55%"><stop offset="45%" stopColor="#ff9a3a" stopOpacity="0" /><stop offset="62%" stopColor="#ff8a2a" stopOpacity="0.4" /><stop offset="85%" stopColor="#2a0a3a" stopOpacity="0.4" /><stop offset="100%" stopColor="#0a0414" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2c4" /><stop offset="1" stopColor="#ff8a2a" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="95" fill={`url(#${id}-night)`}><animate attributeName="opacity" values="0.75;1;0.75" dur="3.6s" repeatCount="indefinite" /></circle>
      {dust.map((d, k) => (
        <circle key={`d${k}`} cx={d.x} cy="0" r="0.8" fill={GOLD}>
          <animate attributeName="cy" values="150;-50" dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur={`${d.d}s`} begin={`${-d.b}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {/* the rising lanterns, behind and around the photo */}
      {lan.map((l, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`${l.x} 155;${l.x + l.sway} 60;${l.x - l.sway} -50`} dur={`${l.d}s`} begin={`${-l.b}s`} repeatCount="indefinite" />
          <g opacity="0.95">
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.75;1" dur={`${l.d}s`} begin={`${-l.b}s`} repeatCount="indefinite" />
            <SkyLantern s={l.s} />
          </g>
        </g>
      ))}
      {/* the warm ring of light */}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ff8a2a" strokeWidth="9" opacity="0.25" />
      <circle cx="50" cy="50" r="53" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="2.6" />
      <circle cx="50" cy="50" r="53" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="10 323" opacity="0.8">
        <animate attributeName="stroke-dashoffset" values="0;-333" dur="5s" repeatCount="indefinite" />
      </circle>
      {/* three lanterns just leaving the rim at the bottom */}
      {[[-20, 0], [0, 1.2], [20, 2.4]].map(([dx, b], k) => (
        <g key={`l${k}`} transform={`translate(${50 + dx} ${104 - Math.abs(dx) * 0.3})`}>
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="3s" begin={`${-b}s`} repeatCount="indefinite" />
            <SkyLantern s={0.9} />
          </g>
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Celestial: Lantern Moon (the 15th lantern) */
/** Cap Go Meh: the first full moon of the year rises behind the photo, a ring of red lanterns circles it
 *  slowly, each lighting in turn, plum petals and gold dust drift by, and the moon's halo breathes. */
export function LanternMoon({ id, small }: { id: string; small: boolean }) {
  const n = small ? 8 : 12;
  const petals = useMemo(() => { const r = seeded(83); return Array.from({ length: small ? 5 : 14 }, () => ({ x: -30 + r() * 160, d: 6 + r() * 5, b: r() * 10, rot: r() * 360 })); }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-moon`} cx="50%" cy="50%" r="50%"><stop offset="50%" stopColor="#fff6d8" stopOpacity="0" /><stop offset="56%" stopColor="#fff6d8" stopOpacity="0.95" /><stop offset="70%" stopColor="#ffd27a" stopOpacity="0.55" /><stop offset="100%" stopColor="#ff8a3a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-sky`} cx="50%" cy="50%" r="50%"><stop offset="60%" stopColor="#1a0a3a" stopOpacity="0" /><stop offset="80%" stopColor="#3a0a4a" stopOpacity="0.45" /><stop offset="100%" stopColor="#0a0418" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-cel`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor="#9fd8ff" /><stop offset="0.62" stopColor="#c6a8ff" /><stop offset="1" stopColor="#ffd1f0" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="96" fill={`url(#${id}-sky)`} />
      {/* the full moon behind the photo, its halo breathing */}
      <circle cx="50" cy="50" r="88" fill={`url(#${id}-moon)`}>
        <animate attributeName="r" values="84;92;84" dur="5s" repeatCount="indefinite" />
      </circle>
      {/* the ring of lanterns, circling, each lighting in turn */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="50s" repeatCount="indefinite" />
        <circle cx="50" cy="50" r="72" fill="none" stroke="#b8862a" strokeWidth="0.6" strokeDasharray="2 3" opacity="0.7" />
        {around(n, 72).map(([x, y], k) => (
          <g key={k} transform={`translate(${x} ${y - 4})`}>
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-8;8;-8" dur={`${2.4 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
              <PaperLantern s={0.62} glow={false} />
              <ellipse cx="0" cy="7.4" rx="9" ry="8" fill="#ffcf6a" opacity="0">
                <animate attributeName="opacity" values="0;0.55;0" dur="3.6s" begin={`${-(k / n) * 3.6}s`} repeatCount="indefinite" />
              </ellipse>
            </g>
          </g>
        ))}
      </g>
      {/* plum petals and gold dust drifting across */}
      {petals.map((p, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`${p.x} -40;${p.x + 18} 60;${p.x - 6} 150`} dur={`${p.d}s`} begin={`${-p.b}s`} repeatCount="indefinite" />
          <ellipse rx="2" ry="1.3" fill={k % 3 ? '#ffc2d4' : GOLD} transform={`rotate(${p.rot})`} opacity="0.9" />
        </g>
      ))}
      {/* the celestial rim */}
      <circle cx="50" cy="50" r="54" fill="none" stroke="#0a0418" strokeWidth="5" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-cel)`} strokeWidth="2.4" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="6 333" opacity="0.9">
        <animate attributeName="stroke-dashoffset" values="0;-339" dur="3.2s" repeatCount="indefinite" />
      </circle>
      {/* a moon rabbit sitting on the top of the rim */}
      {!small && (
        <g transform="translate(50 -6)">
          <path d="M-6 0 C-7 -6 -2 -8 1 -6 L0 -14 C0 -16 2 -16 2.6 -14 L3 -7 L4 -14 C4.6 -16 6.4 -15.6 6 -13.6 L5 -6 C8 -5 9 -1 7 2 C4 4 -4 4 -6 0 Z" fill="#fff6e8" stroke="#c6a8ff" strokeWidth="0.6" />
          <circle cx="4" cy="-3.6" r="0.8" fill={DEEP} />
          <circle cx="-6" cy="0.6" r="1.6" fill="#fff6e8" />
        </g>
      )}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Paper Lantern */
/** A red cord round the photo, two big red lanterns hanging at its top corners swaying and glowing, and a
 *  smaller one at the bottom. */
export function PaperLanternFrame({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-cord`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff4a5a" /><stop offset="1" stopColor={DEEP} /></linearGradient></defs>
      <circle cx="50" cy="50" r="58" fill="#ff8a2a" opacity="0.12" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-cord)`} strokeWidth="3.6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={GOLD} strokeWidth="0.8" strokeDasharray="3 2" />
      {([[12, 8, 1], [88, 8, 1], ...(small ? [] : [[50, 104, 0.7]])] as const).map(([x, y, s], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-7;7;-7" dur={`${2.6 + k * 0.5}s`} repeatCount="indefinite" />
            <PaperLantern s={s * 1.25} />
          </g>
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Firecracker */
/** A string of red firecrackers hangs down the right side of the photo; one by one they pop in a flash of gold. */
export function Firecracker({ id, small }: { id: string; small: boolean }) {
  const n = small ? 6 : 10;
  return (
    <>
      <defs><linearGradient id={`${id}-fc`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={DEEP} /><stop offset="0.5" stopColor="#ff3a4a" /><stop offset="1" stopColor={DEEP} /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={DEEP} strokeWidth="4" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={GOLD} strokeWidth="1.2" />
      <g transform="translate(100 -6)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-4;4;-4" dur="2.4s" repeatCount="indefinite" />
          <path d={`M0 0 L0 ${n * 10 + 4}`} stroke="#b8862a" strokeWidth="1" />
          {Array.from({ length: n }, (_, k) => (
            <g key={k} transform={`translate(0 ${6 + k * 10}) rotate(${k % 2 ? 30 : -30})`}>
              <rect x="-2.2" y="-6" width="4.4" height="10" rx="1" fill={`url(#${id}-fc)`} stroke={DEEP} strokeWidth="0.4" />
              <rect x="-2.2" y="-3" width="4.4" height="1.2" fill={GOLD} />
              {/* the pop */}
              <g transform="translate(0 -6)">
                <circle r="0" fill="#fff2c4">
                  <animate attributeName="r" values="0;0;7;0" keyTimes={`0;${(k / n).toFixed(2)};${Math.min(0.99, k / n + 0.05).toFixed(2)};1`} dur="4s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="1;1;0;0" keyTimes={`0;${(k / n).toFixed(2)};${Math.min(0.99, k / n + 0.06).toFixed(2)};1`} dur="4s" repeatCount="indefinite" />
                </circle>
              </g>
            </g>
          ))}
        </g>
      </g>
      {!small && [[0, 18], [10, 96], [-6, 60]].map(([x, y], k) => (
        <path key={k} d={`M${x} ${y - 4} L${x + 1} ${y - 1} L${x + 4} ${y} L${x + 1} ${y + 1} L${x} ${y + 4} L${x - 1} ${y + 1} L${x - 4} ${y} L${x - 1} ${y - 1} Z`} fill={GOLD}>
          <animate attributeName="opacity" values="0;1;0" dur="1.8s" begin={`${-k * 0.6}s`} repeatCount="indefinite" />
        </path>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Plum Blossom */
/** A dark plum branch curls round the photo, pink and white blossoms opening along it, petals falling. */
export function PlumBlossom({ small }: { id: string; small: boolean }) {
  const flowers = useMemo(() => [[-150, 57], [-120, 60], [-95, 56], [-60, 59], [150, 58], [120, 61], [95, 57], [60, 60], [30, 58], [176, 60]].slice(0, small ? 6 : 10), [small]);
  const petals = useMemo(() => { const r = seeded(91); return Array.from({ length: small ? 4 : 10 }, () => ({ x: -20 + r() * 140, d: 5 + r() * 4, b: r() * 8 })); }, [small]);
  return (
    <>
      <path d="M-4 118 C-20 80 -12 20 20 -2 C40 -14 66 -12 82 -4" fill="none" stroke="#3a2018" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M104 118 C120 84 116 40 100 18 M108 70 C116 66 122 58 124 50 M2 44 C-8 40 -14 32 -16 24" fill="none" stroke="#3a2018" strokeWidth="2.2" strokeLinecap="round" />
      {flowers.map(([a, r], k) => { const [x, y] = P(a, r); return (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g>
            <animateTransform attributeName="transform" type="scale" values="0.85;1.08;0.85" dur={`${3 + (k % 3) * 0.6}s`} repeatCount="indefinite" />
            {[0, 72, 144, 216, 288].map((d) => <ellipse key={d} cx="0" cy="-3" rx="2.6" ry="3.2" transform={`rotate(${d})`} fill={k % 3 ? '#ffb8cc' : '#fff4f6'} stroke="#e07a98" strokeWidth="0.3" />)}
            <circle r="1.4" fill={GOLD} />
          </g>
        </g>
      ); })}
      {petals.map((p, k) => (
        <ellipse key={`p${k}`} cx={p.x} cy="0" rx="1.6" ry="1" fill="#ffc2d4">
          <animate attributeName="cy" values="-30;140" dur={`${p.d}s`} begin={`${-p.b}s`} repeatCount="indefinite" />
          <animate attributeName="cx" values={`${p.x};${p.x + 10};${p.x}`} dur={`${p.d}s`} begin={`${-p.b}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffd0dc" strokeWidth="1" />
    </>
  );
}

/* ---------------------------------------------------------------- Special: Gold Coin */
export function GoldCoinFrame({ id, small }: { id: string; small: boolean }) {
  const n = small ? 10 : 16;
  return (
    <>
      <defs><radialGradient id={`${id}-c`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff6c8" /><stop offset="0.5" stopColor="#f0b830" /><stop offset="1" stopColor="#9a5a10" /></radialGradient></defs>
      <circle cx="50" cy="50" r="56" fill="none" stroke={DEEP} strokeWidth="3" />
      {around(n, 56).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <circle r="5" fill={`url(#${id}-c)`} stroke="#8a4a08" strokeWidth="0.5" />
          <rect x="-1.4" y="-1.4" width="2.8" height="2.8" fill={DEEP} />
          <circle r="5" fill="#ffffff" opacity="0"><animate attributeName="opacity" values="0;0.6;0" dur="2.4s" begin={`${-(k / n) * 2.4}s`} repeatCount="indefinite" /></circle>
        </g>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Special: Lucky Knot */
export function LuckyKnot({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-k`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff4a5a" /><stop offset="1" stopColor={DEEP} /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-k)`} strokeWidth="2.6" />
      <circle cx="50" cy="50" r="57" fill="none" stroke={RED} strokeWidth="1" opacity="0.6" />
      <g transform="translate(50 104)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="2.8s" repeatCount="indefinite" />
          {/* the knot: a diamond of loops */}
          <g transform="rotate(45)">
            <rect x="-6" y="-6" width="12" height="12" rx="2" fill="none" stroke={`url(#${id}-k)`} strokeWidth="2.4" />
            {[[-7, -7], [7, -7], [-7, 7], [7, 7]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.6" fill="none" stroke={`url(#${id}-k)`} strokeWidth="2" />)}
            <rect x="-2.4" y="-2.4" width="4.8" height="4.8" fill={GOLD} />
          </g>
          <path d="M0 10 L0 14 M-2.6 14 L2.6 14 L3.2 26 L-3.2 26 Z" stroke={GOLD} strokeWidth="0.8" fill={RED} />
        </g>
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}

/* ---------------------------------------------------------------- Special: Red Silk */
export function RedSilk({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={DEEP} /><stop offset="0.5" stopColor="#ff3a4a" /><stop offset="1" stopColor={DEEP} /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-s)`} strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke={GOLD} strokeWidth="0.6" strokeDasharray="1 4" />
      {([['M8 92 C-4 104 2 118 -8 128', 'M8 92 C-8 106 6 116 -4 130'], ['M92 92 C104 104 98 118 108 128', 'M92 92 C108 106 94 116 104 130']] as const).map(([a, b], k) => (
        <path key={k} d={a} fill="none" stroke={`url(#${id}-s)`} strokeWidth="4" strokeLinecap="round">
          <animate attributeName="d" values={`${a};${b};${a}`} dur={`${3.6 + k * 0.5}s`} repeatCount="indefinite" />
        </path>
      ))}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={PALE} strokeWidth="0.9" />
    </>
  );
}
