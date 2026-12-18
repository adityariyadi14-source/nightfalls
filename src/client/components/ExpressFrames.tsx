import { useMemo } from 'react';

/*
 * "Midnight Express" (2-week frame banner, 28 January to 11 February 2027): a night train through the stars, all brass and steam.
 * Mythicals (one at random): Steam Locomotive, Golden Ticket, Station Clock. Legendaries: Railway Lantern, Signal Lights, Starlit Rails.
 * Epics: Ticket Punch, Brass Rivets, Steam Puff.
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box; nothing is drawn over it.
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

function Stars({ n, seed, c = '#fff2cc', r0 = 64, r1 = 92 }: { n: number; seed: number; c?: string; r0?: number; r1?: number }) {
  const ss = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => { const [x, y] = P(r() * 360, r0 + r() * (r1 - r0)); return { x, y, s: 0.4 + r() * 0.9, d: 1.8 + r() * 2.6, b: r() * 4 }; }); }, [n, seed, r0, r1]);
  return <>{ss.map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={p.s} fill={c}><animate attributeName="opacity" values="0.15;1;0.15" dur={`${p.d}s`} begin={`${-p.b}s`} repeatCount="indefinite" /></circle>)}</>;
}
/** rails round the photo: two lines and the sleepers between */
function Rails({ r, n, c = '#c8a86a', tie = '#5a3a24' }: { r: number; n: number; c?: string; tie?: string }) {
  return (
    <>
      {around(n, r).map(([x, y], k) => <line key={k} x1={x} y1={y} x2={P(-90 + (k * 360) / n, r + 7)[0]} y2={P(-90 + (k * 360) / n, r + 7)[1]} stroke={tie} strokeWidth="2.2" />)}
      <circle cx="50" cy="50" r={r + 1.4} fill="none" stroke={c} strokeWidth="1.1" />
      <circle cx="50" cy="50" r={r + 5.6} fill="none" stroke={c} strokeWidth="1.1" />
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Steam Locomotive */
/** A little black engine pulls two lit carriages round the photo on its own track, puffing steam all the way. */
export function SteamLocomotive({ id, small }: { id: string; small: boolean }) {
  const R = 63.5;
  const car = (a: number, k: number) => {
    const [x, y] = P(a, R);
    return (
      <g key={k} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
        <rect x="-7.5" y="-5.4" width="15" height="8" rx="1.4" fill={k % 2 ? '#7a1a2a' : '#1a3a6a'} stroke={`url(#${id}-brass)`} strokeWidth="0.7" />
        <rect x="-8.4" y="-6.8" width="16.8" height="2" rx="1" fill="#2a1a14" />
        {[-4.4, 0, 4.4].map((wx) => <rect key={wx} x={wx - 1.5} y="-3.6" width="3" height="2.8" rx="0.4" fill="#ffd98a"><animate attributeName="opacity" values="0.7;1;0.7" dur="1.6s" begin={`${-wx * 0.1}s`} repeatCount="indefinite" /></rect>)}
        <circle cx="-4.4" cy="3" r="1.4" fill="#1a1010" /><circle cx="4.4" cy="3" r="1.4" fill="#1a1010" />
      </g>
    );
  };
  return (
    <>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c0" /><stop offset="0.5" stopColor="#d8a84a" /><stop offset="1" stopColor="#7a5418" /></linearGradient>
        <radialGradient id={`${id}-sky`} cx="50%" cy="50%" r="50%"><stop offset="52%" stopColor="#1a2a5a" stopOpacity="0" /><stop offset="70%" stopColor="#2a3a7a" stopOpacity="0.55" /><stop offset="100%" stopColor="#060a1e" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-lamp`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fffbe0" /><stop offset="0.4" stopColor="#ffd86a" stopOpacity="0.8" /><stop offset="1" stopColor="#ffb03a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-sky)`} />
      {!small && <Stars n={18} seed={5} r0={74} r1={94} />}
      <Rails r={58} n={small ? 24 : 40} />
      <circle cx="50" cy="50" r="51.6" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="2" />
      <circle cx="50" cy="50" r="50.4" fill="none" stroke="#0a0a18" strokeWidth="0.9" />
      {/* the train, going round */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="9s" repeatCount="indefinite" />
        {!small && car(-112, 1)}
        {car(-98, 0)}
        {/* the engine */}
        <g transform={`translate(${P(-80, R)[0]} ${P(-80, R)[1]}) rotate(10)`}>
          <rect x="-9" y="-5" width="13" height="8" rx="3.6" fill="#1a1a22" stroke={`url(#${id}-brass)`} strokeWidth="0.8" />
          <rect x="-11" y="-9" width="6" height="12" rx="1" fill="#2a2a34" stroke={`url(#${id}-brass)`} strokeWidth="0.6" />
          <rect x="-10" y="-7.6" width="4" height="3" fill="#ffd98a" />
          <rect x="1" y="-10" width="2.6" height="5.4" fill="#1a1a22" stroke={`url(#${id}-brass)`} strokeWidth="0.5" />
          <path d="M5 -3 L9.4 3 L4 3 Z" fill="#c8102e" />
          <circle cx="4.4" cy="-1" r="1.4" fill={`url(#${id}-lamp)`} />
          <circle cx="6" cy="-1" r="5" fill={`url(#${id}-lamp)`} opacity="0.6"><animate attributeName="opacity" values="0.35;0.75;0.35" dur="1.2s" repeatCount="indefinite" /></circle>
          {[-7, -2.4, 2].map((wx, k) => (
            <g key={k} transform={`translate(${wx} 3.6)`}>
              <circle r="2" fill="#1a1010" stroke="#c8102e" strokeWidth="0.6" />
              <line x1="-1.6" y1="0" x2="1.6" y2="0" stroke="#c8102e" strokeWidth="0.5"><animateTransform attributeName="transform" type="rotate" values="0;360" dur="0.6s" repeatCount="indefinite" /></line>
            </g>
          ))}
          {/* steam from the chimney, puff after puff */}
          {Array.from({ length: small ? 3 : 5 }, (_, k) => (
            <circle key={k} cx="2.3" cy="-12" r="2" fill="#eef2ff">
              <animate attributeName="cy" values="-12;-24" dur="1.6s" begin={`${-k * 0.32}s`} repeatCount="indefinite" />
              <animate attributeName="cx" values="2.3;-10" dur="1.6s" begin={`${-k * 0.32}s`} repeatCount="indefinite" />
              <animate attributeName="r" values="1.6;5.4" dur="1.6s" begin={`${-k * 0.32}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.95;0" dur="1.6s" begin={`${-k * 0.32}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </g>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Golden Ticket */
/** The photo is set into a golden ticket with a perforated edge and ADMIT ONE stamped on it:
 *  a shine sweeps across the foil, and gold stars pop out from the corners. */
export function GoldenTicket({ id, small }: { id: string; small: boolean }) {
  const perf = Array.from({ length: 13 }, (_, k) => 2 + k * 8);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-foil`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff4c4" /><stop offset="0.35" stopColor="#f0c050" /><stop offset="0.6" stopColor="#fff0b0" /><stop offset="1" stopColor="#a8701c" /></linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset="0.5" stopColor="#ffffff" stopOpacity="0.85" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
        <mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="-45" y="-45" width="190" height="190"><rect x="-45" y="-45" width="190" height="190" fill="#fff" /><circle cx="50" cy="50" r="51" fill="#000" />{perf.map((y) => <g key={y}><circle cx="-22" cy={y} r="1.8" fill="#000" /><circle cx="122" cy={y} r="1.8" fill="#000" /></g>)}<circle cx="-22" cy="-2" r="7" fill="#000" /><circle cx="122" cy="-2" r="7" fill="#000" /><circle cx="-22" cy="102" r="7" fill="#000" /><circle cx="122" cy="102" r="7" fill="#000" /></mask>
        <clipPath id={`${id}-clip`}><rect x="-22" y="-2" width="144" height="104" rx="6" /></clipPath>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="40%" stopColor="#ffd86a" stopOpacity="0.4" /><stop offset="100%" stopColor="#ffd86a" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="50" cy="50" rx="95" ry="76" fill={`url(#${id}-glow)`} mask={`url(#${id}-hole)`}><animate attributeName="opacity" values="0.5;1;0.5" dur="2.6s" repeatCount="indefinite" /></ellipse>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-4 50 50;4 50 50;-4 50 50" dur="6s" repeatCount="indefinite" />
        <g mask={`url(#${id}-hole)`}>
          <rect x="-22" y="-2" width="144" height="104" rx="6" fill={`url(#${id}-foil)`} stroke="#7a5418" strokeWidth="1.2" />
          <rect x="-17" y="3" width="134" height="94" rx="4" fill="none" stroke="#7a5418" strokeWidth="0.7" strokeDasharray="3 2" />
          {/* engraved lines and the stamp */}
          {!small && [8, 14, 86, 92].map((y) => <line key={y} x1="-12" y1={y} x2="2" y2={y} stroke="#a8701c" strokeWidth="0.6" />)}
          <text x="-6" y="56" transform="rotate(-90 -6 50)" textAnchor="middle" fontSize="7.2" fontWeight="900" letterSpacing="1.2" fill="#7a4a10" fontFamily="Georgia, serif">ADMIT ONE</text>
          <text x="106" y="56" transform="rotate(90 106 50)" textAnchor="middle" fontSize="7.2" fontWeight="900" letterSpacing="1.2" fill="#7a4a10" fontFamily="Georgia, serif">GOLDEN</text>
          <g clipPath={`url(#${id}-clip)`}>
            <rect x="-60" y="-10" width="30" height="130" fill={`url(#${id}-shine)`} transform="skewX(-18)">
              <animate attributeName="x" values="-80;170" dur="3s" repeatCount="indefinite" />
            </rect>
          </g>
        </g>
        <circle cx="50" cy="50" r="52" fill="none" stroke="#7a5418" strokeWidth="2.2" />
        <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff4c4" strokeWidth="1" />
      </g>
      {/* gold stars popping out of the corners */}
      {(small ? [[-30, -12]] : [[-30, -12], [130, -12], [-30, 112], [130, 112]]).map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill="#fff4c4">
            <animateTransform attributeName="transform" type="scale" values="0;1.3;0" dur="2s" begin={`${-k * 0.5}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Mythical: Station Clock */
/** The photo is the face of the grand station clock: brass bezel and Roman numerals, the hands' tips
 *  sweeping round outside the rim, a pendulum swinging below and the clock hanging from an iron bracket. */
const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
export function StationClock({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c0" /><stop offset="0.45" stopColor="#d8a84a" /><stop offset="1" stopColor="#6a4410" /></linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="50%" stopColor="#ffe8a8" stopOpacity="0" /><stop offset="70%" stopColor="#ffd06a" stopOpacity="0.4" /><stop offset="100%" stopColor="#1a2a5a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="94" fill={`url(#${id}-glow)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="2s" repeatCount="indefinite" /></circle>
      {!small && <Stars n={14} seed={11} r0={80} r1={96} />}
      {/* the iron bracket it hangs from */}
      <path d="M50 -10 L50 -26 M28 -26 L72 -26" stroke="#2a2a34" strokeWidth="3" strokeLinecap="round" />
      {!small && <path d="M30 -26 C30 -36 42 -36 42 -28 M70 -26 C70 -36 58 -36 58 -28" fill="none" stroke="#2a2a34" strokeWidth="2" />}
      <circle cx="50" cy="-28" r="2.6" fill={`url(#${id}-brass)`} />
      {/* the pendulum, swinging */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-18 50 108;18 50 108;-18 50 108" dur="2s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
        <line x1="50" y1="108" x2="50" y2="132" stroke={`url(#${id}-brass)`} strokeWidth="1.6" />
        <circle cx="50" cy="134" r="5.4" fill={`url(#${id}-brass)`} stroke="#6a4410" strokeWidth="0.6" />
        <circle cx="48.4" cy="132.4" r="1.4" fill="#ffffff" opacity="0.6" />
      </g>
      {/* the bezel and the dial ring with its numerals */}
      <circle cx="50" cy="50" r="67" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="3.4" />
      <circle cx="50" cy="50" r="61" fill="none" stroke="#fbf4e2" strokeWidth="11" />
      <circle cx="50" cy="50" r="55.4" fill="none" stroke="#2a2a34" strokeWidth="0.6" />
      {Array.from({ length: 60 }, (_, k) => { const [x1, y1] = P(-90 + k * 6, 65.4); const [x2, y2] = P(-90 + k * 6, k % 5 ? 64 : 62.6); return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2a2a34" strokeWidth={k % 5 ? 0.4 : 0.9} />; })}
      {!small && ROMAN.map((t, k) => { const [x, y] = P(-90 + k * 30, 59.4); return <text key={k} x={x} y={y + 1.6} textAnchor="middle" fontSize="4.2" fontWeight="700" fill="#1a1a22" fontFamily="Georgia, serif">{t}</text>; })}
      <circle cx="50" cy="50" r="52.4" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="2.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#1a1a22" strokeWidth="0.9" />
      {/* the hands' tips, sweeping round outside the photo */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="12s" repeatCount="indefinite" />
        <path d="M50 -14 L47.6 -4 L50 -1 L52.4 -4 Z" fill="#1a1a22" stroke={`url(#${id}-brass)`} strokeWidth="0.5" />
      </g>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="120 50 50;480 50 50" dur="144s" repeatCount="indefinite" />
        <path d="M50 -7 L46.6 -2.6 L50 -1 L53.4 -2.6 Z" fill="#c8102e" stroke={`url(#${id}-brass)`} strokeWidth="0.5" />
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Railway Lantern */
/** A brass railway lantern hangs at the side and sways, throwing a warm glow round the ring. */
export function RailwayLantern({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-l`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fffbe0" /><stop offset="0.4" stopColor="#ffc84a" stopOpacity="0.8" /><stop offset="1" stopColor="#ff8a1a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c0" /><stop offset="1" stopColor="#8a5a1a" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-r)`} strokeWidth="3.2" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#2a1a10" strokeWidth="1" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-10 104 -2;10 104 -2;-10 104 -2" dur="3s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
        <line x1="104" y1="-2" x2="104" y2="8" stroke="#2a2a34" strokeWidth="1.2" />
        <circle cx="104" cy="22" r={small ? 14 : 20} fill={`url(#${id}-l)`}><animate attributeName="opacity" values="0.6;1;0.6" dur="1.3s" repeatCount="indefinite" /></circle>
        <path d="M98 8 L110 8 L112 12 L96 12 Z" fill="#2a2a34" />
        <rect x="97" y="12" width="14" height="16" rx="1.6" fill="#ffd86a" stroke="#2a2a34" strokeWidth="1.4" />
        <line x1="104" y1="12" x2="104" y2="28" stroke="#2a2a34" strokeWidth="0.8" />
        <path d="M96 28 L112 28 L110 32 L98 32 Z" fill="#2a2a34" />
        <ellipse cx="104" cy="20" rx="2" ry="3.4" fill="#ffffff"><animate attributeName="ry" values="3.4;2.6;3.4" dur="0.7s" repeatCount="indefinite" /></ellipse>
      </g>
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Signal Lights */
/** A dark iron ring with three signal lamps that change from red to amber to green in turn. */
export function SignalLights({ small }: { id: string; small: boolean }) {
  const lamps = small ? [-90] : [-90, 150, 30];
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#1a1a22" strokeWidth="6" />
      <circle cx="50" cy="50" r="54" fill="none" stroke="#5a5a6a" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#c8c8d8" strokeWidth="0.8" />
      {lamps.map((a, k) => {
        const [x, y] = P(a, 62);
        return (
          <g key={k} transform={`translate(${x} ${y}) rotate(${a + 90})`}>
            <rect x="-5" y="-13" width="10" height="26" rx="3" fill="#14141c" stroke="#5a5a6a" strokeWidth="0.8" />
            {['#ff3a3a', '#ffb83a', '#3aff7a'].map((c, i) => (
              <circle key={i} cx="0" cy={-7.6 + i * 7.6} r="2.8" fill={c}>
                <animate attributeName="opacity" values={i === 0 ? '1;0.15;0.15;1' : i === 1 ? '0.15;1;0.15;0.15' : '0.15;0.15;1;0.15'} keyTimes="0;0.33;0.66;1" calcMode="discrete" dur="4.5s" begin={`${-k * 1.5}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </g>
        );
      })}
    </>
  );
}

/* ---------------------------------------------------------------- Legendary: Starlit Rails */
/** Railway tracks run round the photo under a sky full of twinkling stars, a shooting star every few seconds. */
export function StarlitRails({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-t`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#ffffff" /></linearGradient></defs>
      <circle cx="50" cy="50" r="78" fill="#0a1238" opacity="0.35" />
      <Stars n={small ? 8 : 22} seed={23} r0={66} r1={86} />
      <Rails r={53} n={small ? 22 : 36} c="#d8d8e8" tie="#4a3a5a" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff2cc" strokeWidth="0.8" />
      {!small && (
        <line x1="0" y1="0" x2="18" y2="0" stroke={`url(#${id}-t)`} strokeWidth="1.2">
          <animateTransform attributeName="transform" type="translate" values="-30 -20;130 30" dur="3.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.15;0.4;1" dur="3.2s" repeatCount="indefinite" />
        </line>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Epics */
/** A ticket's edge: a cream ring with punched holes. */
export function TicketPunch(_: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="54" fill="none" stroke="#f6ecd0" strokeWidth="6" />
      {around(28, 54).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.3" fill="#3a2a1a" />)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#c8a86a" strokeWidth="1" />
    </>
  );
}
/** A brass band with a rivet every few degrees. */
export function BrassRivets({ id }: { id: string; small: boolean }) {
  return (
    <>
      <defs><linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c0" /><stop offset="0.5" stopColor="#c8943a" /><stop offset="1" stopColor="#6a4410" /></linearGradient></defs>
      <circle cx="50" cy="50" r="54" fill="none" stroke={`url(#${id}-b)`} strokeWidth="6.4" />
      {around(16, 54).map(([x, y], k) => <g key={k}><circle cx={x} cy={y} r="1.6" fill="#8a5a1a" /><circle cx={x - 0.5} cy={y - 0.5} r="0.6" fill="#fff4cc" /></g>)}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#3a2410" strokeWidth="1" />
    </>
  );
}
/** Soft puffs of steam gathering along the bottom of a grey ring. */
export function SteamPuff({ small }: { id: string; small: boolean }) {
  return (
    <>
      <circle cx="50" cy="50" r="53.4" fill="none" stroke="#b8c0d0" strokeWidth="2.4" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#ffffff" strokeWidth="0.8" />
      {(small ? [[30, 104, 7], [70, 104, 7]] : [[18, 96, 7], [34, 106, 9], [52, 108, 9], [70, 106, 8], [86, 96, 6.4]]).map(([x, y, r], k) => (
        <circle key={k} cx={x} cy={y} r={r} fill="#eef2fa" opacity="0.92">
          <animate attributeName="r" values={`${r};${r + 1.4};${r}`} dur="3s" begin={`${-k * 0.6}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </>
  );
}
