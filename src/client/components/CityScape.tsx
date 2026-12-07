import { useMemo } from 'react';

/* ============================================================ the town at the bottom of the home page
 * Scroll all the way down and the night opens onto a skyline: three layers of buildings fading into the
 * haze, lit windows (a few of them flicker), a red light blinking on the radio mast, street lamps and a thin
 * mist. One SVG, drawn once; the only motion is a handful of CSS-animated windows and the mast light. */

function rng(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

interface Bld { x: number; w: number; h: number; roof: 'flat' | 'peak' | 'step' | 'dome'; wins: { x: number; y: number; on: boolean; blink: boolean }[] }

function layer(seed: number, base: number, minH: number, maxH: number, minW: number, maxW: number, lit: number): Bld[] {
  const r = rng(seed);
  const out: Bld[] = [];
  let x = -20;
  while (x < 1220) {
    const w = minW + r() * (maxW - minW);
    const h = minH + r() * (maxH - minH);
    const roof = (['flat', 'flat', 'peak', 'step', 'dome'] as const)[Math.floor(r() * 5)];
    const wins: Bld['wins'] = [];
    for (let wy = base - h + 14; wy < base - 10; wy += 13) for (let wx = x + 6; wx < x + w - 8; wx += 11) if (r() < 0.9) wins.push({ x: wx, y: wy, on: r() < lit, blink: r() < 0.06 });
    out.push({ x, w, h, roof, wins });
    x += w + r() * 6;
  }
  return out;
}

function roofPath(b: Bld, base: number) {
  const top = base - b.h;
  if (b.roof === 'peak') return `M${b.x},${base} V${top} L${b.x + b.w / 2},${top - b.w * 0.35} L${b.x + b.w},${top} V${base} Z`;
  if (b.roof === 'step') return `M${b.x},${base} V${top} H${b.x + b.w * 0.25} V${top - 12} H${b.x + b.w * 0.75} V${top} H${b.x + b.w} V${base} Z`;
  if (b.roof === 'dome') return `M${b.x},${base} V${top} A${b.w / 2},${b.w * 0.35} 0 0 1 ${b.x + b.w},${top} V${base} Z`;
  return `M${b.x},${base} V${top} H${b.x + b.w} V${base} Z`;
}

export function CityScape({ tint = '#8fa6ff' }: { tint?: string }) {
  const BASE = 260;
  const far = useMemo(() => layer(11, BASE - 30, 70, 150, 40, 90, 0.18), []);
  const mid = useMemo(() => layer(23, BASE - 14, 60, 130, 50, 110, 0.32), []);
  const near = useMemo(() => layer(37, BASE, 40, 100, 60, 130, 0.45), []);
  const mast = mid.reduce((a, b) => (b.h > a.h ? b : a), mid[0]);
  return (
    <div data-cityscape aria-hidden className="pointer-events-none relative w-full overflow-hidden" style={{ height: 'clamp(180px, 28vw, 300px)' }}>
      <svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="cs-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tint} stopOpacity="0" /><stop offset="1" stopColor={tint} stopOpacity="0.18" /></linearGradient>
          <linearGradient id="cs-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9d4ff" stopOpacity="0" /><stop offset="1" stopColor="#c9d4ff" stopOpacity="0.1" /></linearGradient>
        </defs>
        <rect x="0" y="80" width="1200" height="180" fill="url(#cs-haze)" />
        {/* far: pale and hazy */}
        {far.map((b, k) => <path key={`f${k}`} d={roofPath(b, BASE - 30)} fill="#1a2140" />)}
        {far.flatMap((b, k) => b.wins.filter((w) => w.on).map((w, j) => <rect key={`fw${k}-${j}`} x={w.x} y={w.y} width="4" height="5" fill="#ffe7a8" opacity="0.35" />))}
        <rect x="0" y="120" width="1200" height="140" fill="url(#cs-mist)" />
        {/* middle, with the radio mast */}
        {mid.map((b, k) => <path key={`m${k}`} d={roofPath(b, BASE - 14)} fill="#10142a" />)}
        <path d={`M${mast.x + mast.w / 2},${BASE - 14 - mast.h} v-46 M${mast.x + mast.w / 2 - 8},${BASE - 14 - mast.h} l8,-30 l8,30`} stroke="#10142a" strokeWidth="3" fill="none" />
        <circle className="city-beacon" cx={mast.x + mast.w / 2} cy={BASE - 14 - mast.h - 46} r="3.2" fill="#ff3b30" />
        {mid.flatMap((b, k) => b.wins.filter((w) => w.on).map((w, j) => <rect key={`mw${k}-${j}`} className={w.blink ? 'city-win' : undefined} style={w.blink ? { animationDelay: `${(k * 1.7 + j) % 9}s` } : undefined} x={w.x} y={w.y} width="5" height="6" fill="#ffd98a" opacity="0.6" />))}
        {/* near: dark rooftops, warm windows */}
        {near.map((b, k) => <path key={`n${k}`} d={roofPath(b, BASE)} fill="#05060d" />)}
        {near.flatMap((b, k) => b.wins.filter((w) => w.on).map((w, j) => <rect key={`nw${k}-${j}`} className={w.blink ? 'city-win' : undefined} style={w.blink ? { animationDelay: `${(k * 2.3 + j) % 11}s` } : undefined} x={w.x} y={w.y} width="6" height="7" rx="0.5" fill={j % 5 === 0 ? '#9fd4ff' : '#ffcf6b'} opacity="0.85" />))}
        {/* the street: lamps with a soft pool of light */}
        <rect x="0" y="252" width="1200" height="8" fill="#030409" />
        {[90, 330, 570, 810, 1050].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="254" rx="46" ry="6" fill="#ffd98a" opacity="0.12" />
            <path d={`M${x},252 V214 q0,-6 8,-6`} stroke="#0b0d18" strokeWidth="3" fill="none" />
            <circle cx={x + 9} cy="209" r="3" fill="#ffe7a8" />
            <circle cx={x + 9} cy="209" r="12" fill="#ffe7a8" opacity="0.12" />
          </g>
        ))}
      </svg>
    </div>
  );
}
