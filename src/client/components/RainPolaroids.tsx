import { useId } from 'react';

/* Rainy Season Undercover photos. Each one is its own drawing laid over the polaroid (the box is the whole
 * polaroid, 100 wide by 120 tall in the drawings below; the photo sits in the top part, the caption strip
 * at the bottom). SVG animations only, so a still thumbnail and the battery saver can pause them. */

const uid = (id: string) => id.replace(/:/g, '');

/** Mythical: misted glass. The photo sits behind fogged-up glass; when it appears a finger wipes a clear streak
 *  across it that slowly mists over again, while drops run down leaving clearer trails. */
export function RainGlassPolaroid() {
  const u = uid(useId());
  const drops: [number, number, number][] = [[18, 0, 4.2], [46, 1.4, 5.4], [72, 2.6, 4.8], [88, 0.8, 6]];
  return (
    <>
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`rg-fog${u}`} cx="50%" cy="40%" r="70%">
            <stop offset="0" stopColor="#eef5fb" stopOpacity="0.5" />
            <stop offset="1" stopColor="#dbe7f1" stopOpacity="0.72" />
          </radialGradient>
          <mask id={`rg-m${u}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="120">
            <rect width="100" height="120" fill="#fff" />
            {/* the finger wipe: a clear curve drawn across once, then misting over again */}
            <path d="M14 30 C34 22 54 46 86 34" fill="none" stroke="#000" strokeWidth="11" strokeLinecap="round" strokeDasharray="90" strokeDashoffset="90">
              <animate attributeName="stroke-dashoffset" values="90;0" dur="0.7s" begin="0.25s" fill="freeze" />
              <animate attributeName="stroke-opacity" values="1;1;0.15" keyTimes="0;0.35;1" dur="6s" begin="0.25s" fill="freeze" />
            </path>
            {/* the trails the drops leave behind them stay a little clearer */}
            {drops.map(([x, b, d], i) => (
              <path key={i} d={`M${x} 6 V6`} stroke="#000" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round">
                <animate attributeName="d" values={`M${x} 6 V6;M${x} 6 V${82 - i * 4};M${x} 6 V${82 - i * 4}`} keyTimes="0;0.8;1" dur={`${d}s`} begin={`${b}s`} repeatCount="indefinite" />
              </path>
            ))}
          </mask>
        </defs>
        {/* the fog, only over the photo */}
        <rect x="7" y="6" width="86" height="86" rx="1" fill={`url(#rg-fog${u})`} mask={`url(#rg-m${u})`} />
        {/* tiny beads of condensation */}
        {[[12, 14], [24, 60], [36, 78], [58, 12], [66, 66], [82, 50], [90, 18], [30, 40], [76, 84]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.9" fill="#ffffff" opacity="0.75" />)}
        {/* the drops themselves, each with a bright highlight */}
        {drops.map(([x, b, d], i) => (
          <g key={i}>
            <animateTransform attributeName="transform" type="translate" values={`0 0;0 ${76 - i * 4};0 ${76 - i * 4}`} keyTimes="0;0.8;1" dur={`${d}s`} begin={`${b}s`} repeatCount="indefinite" />
            <path d={`M${x} 5 q-2.4 3.6 0 5 q2.4 -1.4 0 -5 Z`} fill="#f4faff" stroke="#9fc3e0" strokeWidth="0.4" />
            <circle cx={x - 0.6} cy="7.4" r="0.55" fill="#fff" />
          </g>
        ))}
      </svg>
      {/* a cold blue edge to the glass */}
      <span className="pointer-events-none absolute inset-0 z-[5]" style={{ boxShadow: 'inset 0 0 0 1px rgba(160,200,230,0.45), inset 0 0 14px rgba(140,190,230,0.35), 0 0 14px rgba(140,190,230,0.25)' }} />
    </>
  );
}

/** Legendary: a yellow umbrella hooked over the top-right corner, rain falling past it and drops running off its rim. */
export function UmbrellaPolaroid() {
  return (
    <>
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d={`M${4 + i * 10} -6 l-2.5 10`} stroke="#9fb6cc" strokeWidth="0.7" strokeLinecap="round" opacity="0.55">
            <animateTransform attributeName="transform" type="translate" values="0 0;-8 128" dur={`${0.9 + (i % 4) * 0.18}s`} begin={`${-(i % 5) * 0.3}s`} repeatCount="indefinite" />
          </path>
        ))}
      </svg>
      <svg viewBox="0 0 60 60" className="pointer-events-none absolute -right-[20%] -top-[22%] z-[7] w-[62%] overflow-visible" aria-hidden style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.35))' }}>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-4 30 30;3 30 30;-4 30 30" dur="4s" repeatCount="indefinite" />
          {/* the canopy: eight panels with a darker fold between each, scalloped rim */}
          <path d="M4 30 Q4 6 30 4 Q56 6 56 30 Q52 26 47.5 30 Q43 26 38.5 30 Q34 26 30 30 Q26 26 21.5 30 Q17 26 12.5 30 Q8 26 4 30 Z" fill="#ffcc2a" stroke="#c99400" strokeWidth="0.8" />
          {[12.5, 21.5, 38.5, 47.5].map((x) => <path key={x} d={`M30 4 Q${x - (x < 30 ? 4 : -4)} 14 ${x} 30`} fill="none" stroke="#e0a800" strokeWidth="0.8" />)}
          <path d="M30 4 V30" stroke="#e0a800" strokeWidth="0.8" />
          <path d="M10 18 Q18 8 30 7" fill="none" stroke="#fff6c4" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          <circle cx="30" cy="3.2" r="1.6" fill="#8a6400" />
          {/* the handle hooked over the corner */}
          <path d="M30 30 V50 q0 6 -6 6 q-5 0 -5 -5" fill="none" stroke="#5a3a1e" strokeWidth="2.2" strokeLinecap="round" />
          {/* drops gathering on the rim and falling */}
          {[[4, 0], [21.5, 0.8], [47.5, 1.6]].map(([x, b], i) => (
            <path key={i} d={`M${x} 31 q-1.5 2.4 0 3.2 q1.5 -0.8 0 -3.2 Z`} fill="#dceefe" opacity="0">
              <animate attributeName="opacity" values="0;1;1;0" dur="2.2s" begin={`${b}s`} repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 26;0 26" dur="2.2s" begin={`${b}s`} repeatCount="indefinite" />
            </path>
          ))}
        </g>
      </svg>
    </>
  );
}

/** Legendary: a neon puddle. The caption strip is a street puddle reflecting a pink and cyan sign; rain lands in
 *  it in rings, and the sign over the photo flickers. */
export function PuddlePolaroid() {
  const u = uid(useId());
  const rings: [number, number][] = [[24, 0], [62, 0.7], [44, 1.4], [80, 2.1]];
  return (
    <>
      <span className="pointer-events-none absolute inset-0 z-[5]" style={{ boxShadow: 'inset 0 0 0 1px rgba(255,122,217,0.5), 0 0 16px rgba(255,90,200,0.35), 0 0 22px rgba(62,240,255,0.2)' }} />
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={`pd-r${u}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ff5ad0" /><stop offset="0.5" stopColor="#7a5aff" /><stop offset="1" stopColor="#3ef0ff" /></linearGradient>
        </defs>
        {/* the puddle across the caption strip, its reflection wobbling */}
        <ellipse cx="50" cy="108" rx="46" ry="9" fill="#120f24" opacity="0.85" />
        <ellipse cx="50" cy="108" rx="40" ry="5" fill={`url(#pd-r${u})`} opacity="0.35">
          <animate attributeName="rx" values="40;43;38;40" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.3;0.5;0.25;0.35" dur="1.7s" repeatCount="indefinite" />
        </ellipse>
        {/* rain landing in rings */}
        {rings.map(([x, b], i) => (
          <ellipse key={i} cx={x} cy={108} rx="1" ry="0.4" fill="none" stroke={i % 2 ? '#3ef0ff' : '#ff7ad9'} strokeWidth="0.6" opacity="0">
            <animate attributeName="rx" values="1;9" dur="1.6s" begin={`${b}s`} repeatCount="indefinite" />
            <animate attributeName="ry" values="0.4;3" dur="1.6s" begin={`${b}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.95;0" dur="1.6s" begin={`${b}s`} repeatCount="indefinite" />
          </ellipse>
        ))}
        {/* thin rain over everything */}
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M${8 + i * 12} -6 l-1.5 9`} stroke="#c9b8ff" strokeWidth="0.5" strokeLinecap="round" opacity="0.45">
            <animateTransform attributeName="transform" type="translate" values="0 0;-6 118" dur={`${0.8 + (i % 3) * 0.2}s`} begin={`${-(i % 4) * 0.27}s`} repeatCount="indefinite" />
          </path>
        ))}
      </svg>
      {/* the neon sign hung over the top-left corner, buzzing */}
      <svg viewBox="0 0 44 20" className="pointer-events-none absolute -left-[12%] -top-[7%] z-[7] w-[46%] overflow-visible" aria-hidden>
        <rect x="1" y="1" width="42" height="18" rx="4" fill="#140c22" stroke="#ff5ad0" strokeWidth="1.2" />
        <text x="22" y="14" textAnchor="middle" fontFamily="'Permanent Marker', cursive" fontSize="10" fill="#3ef0ff" style={{ filter: 'drop-shadow(0 0 2px #3ef0ff)' }}>
          OPEN
          <animate attributeName="opacity" values="1;1;0.2;1;0.4;1;1" keyTimes="0;0.6;0.62;0.66;0.68;0.72;1" dur="4s" repeatCount="indefinite" />
        </text>
      </svg>
    </>
  );
}

/** Legendary: warm coffee. A cup on its saucer at the bottom-right corner, steam curling up from it, and rain
 *  softly streaking the photo like a window beside a café table. */
export function WarmCupPolaroid() {
  return (
    <>
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden>
        {[14, 34, 56, 78].map((x, i) => (
          <path key={x} d={`M${x} 8 V8`} stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round">
            <animate attributeName="d" values={`M${x} 8 V8;M${x} 8 V${60 + i * 6};M${x} 8 V${60 + i * 6}`} keyTimes="0;0.85;1" dur={`${5 + i}s`} begin={`${i * 0.9}s`} repeatCount="indefinite" />
          </path>
        ))}
        {/* a warm glow from the corner, like a lamp in a café */}
        <circle cx="88" cy="96" r="26" fill="#ffb84a" opacity="0.14"><animate attributeName="opacity" values="0.1;0.18;0.1" dur="3.6s" repeatCount="indefinite" /></circle>
      </svg>
      <svg viewBox="0 0 50 50" className="pointer-events-none absolute -bottom-[8%] -right-[14%] z-[7] w-[46%] overflow-visible" aria-hidden style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.35))' }}>
        {/* steam, three wisps rising and fading */}
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${18 + i * 6} 22 q-4 -5 0 -10 q4 -5 0 -10`} fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0">
            <animate attributeName="opacity" values="0;0.75;0" dur="2.8s" begin={`${i * 0.9}s`} repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="translate" values="0 2;0 -6" dur="2.8s" begin={`${i * 0.9}s`} repeatCount="indefinite" />
          </path>
        ))}
        {/* the saucer, the cup and its handle, the coffee inside */}
        <ellipse cx="24" cy="44" rx="20" ry="4.5" fill="#f4eee4" stroke="#c9b8a0" strokeWidth="0.8" />
        <path d="M10 26 H38 L35 42 Q24 46 13 42 Z" fill="#fffaf2" stroke="#c9b8a0" strokeWidth="0.8" />
        <path d="M38 29 q8 0 7 6 q-1 5 -9 4" fill="none" stroke="#f4eee4" strokeWidth="2.4" />
        <ellipse cx="24" cy="26" rx="14" ry="3" fill="#6a3e18" />
        <path d="M18 25.6 q6 -1.6 10 0" stroke="#c98a4a" strokeWidth="0.8" fill="none" />
        <path d="M14 32 H35" stroke="#b86a2a" strokeWidth="1.4" opacity="0.6" />
        {/* a biscuit leaning on the saucer */}
        <rect x="38" y="38" width="9" height="6" rx="1.5" fill="#d8a45a" transform="rotate(-20 42 41)" />
      </svg>
    </>
  );
}
