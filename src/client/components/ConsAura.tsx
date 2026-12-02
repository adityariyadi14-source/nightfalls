/**
 * What a constellation adds to a skin, level by level (each level keeps the ones before):
 *  C1  one star orbiting the skin
 *  C2  stardust twinkling round it
 *  C3  a second star, and a dashed ring turning
 *  C4  the skin's six-star pattern glowing behind it, slowly turning
 *  C5  a breathing aura of light
 *  C6  a crown of six orbiting stars and a sheen sweeping across
 */
const STAR = 'M50 0 C53.5 36 64 46.5 100 50 C64 53.5 53.5 64 50 100 C46.5 64 36 53.5 0 50 C36 46.5 46.5 36 50 0 Z';

function Spark({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden style={{ overflow: 'visible', filter: `drop-shadow(0 0 ${size * 0.35}px ${color})` }}>
      <path d={STAR} fill="#fff" />
    </svg>
  );
}

/** `subtle`: for tight spaces such as the Undercover board, where neighbours sit close by. */
export function ConsAura({ level, color, size, round = true, subtle }: { level: number; color: string; size: number; round?: boolean; subtle?: boolean }) {
  if (!level) return null;
  const g = subtle ? 0.45 : 1; // glow strength
  const pad = subtle ? Math.max(5, size * 0.1) : Math.max(8, size * 0.24);
  const star = subtle ? Math.max(8, Math.min(16, size * 0.15)) : Math.max(10, Math.min(28, size * 0.22));
  const orbits = level >= 6 ? 6 : level >= 3 ? 2 : 1;
  const radius = round ? '50%' : `${Math.max(4, size * 0.06)}px`;
  const dot = Math.max(2.5, size * 0.035);
  return (
    <span aria-hidden className="pointer-events-none absolute z-[8]" style={{ inset: -pad }}>
      {/* C1+: a glow hugging the skin */}
      <span className="cons-breathe absolute" style={{ inset: pad * 0.85, borderRadius: radius, boxShadow: `0 0 ${size * 0.12 * g}px ${color}, 0 0 ${size * 0.28 * g}px ${color}99`, animationDuration: '2.4s' }} />
      {/* C5: a strong double aura */}
      {level >= 5 && <span className="cons-breathe absolute" style={{ inset: pad * (subtle ? 0.8 : 0.4), borderRadius: radius, boxShadow: `0 0 ${size * 0.3 * g}px ${color}, 0 0 ${size * 0.6 * g}px ${color}aa, inset 0 0 ${size * 0.2 * g}px ${color}88` }} />}
      {/* C3: a glowing dashed ring */}
      {level >= 3 && <span className="cons-ring absolute rounded-full" style={{ inset: 0, border: `${Math.max(1.5, size * 0.015)}px dashed ${color}`, boxShadow: `0 0 ${size * 0.08}px ${color}, inset 0 0 ${size * 0.08}px ${color}` }} />}
      {/* C4: the six-star pattern, bright */}
      {level >= 4 && (
        <svg className="cons-pattern absolute inset-0 h-full w-full" viewBox="0 0 100 100" style={{ overflow: 'visible' }}>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
            const b = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2;
            return (
              <g key={i}>
                <line x1={50 + Math.cos(a) * 49} y1={50 + Math.sin(a) * 49} x2={50 + Math.cos(b) * 49} y2={50 + Math.sin(b) * 49} stroke={color} strokeWidth="1.4" opacity="0.95" style={{ filter: `drop-shadow(0 0 2px ${color})` }} />
                <circle cx={50 + Math.cos(a) * 49} cy={50 + Math.sin(a) * 49} r="3.2" fill="#fff" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
              </g>
            );
          })}
        </svg>
      )}
      {/* C2: stardust twinkling round it and motes rising past it */}
      {level >= 2 && Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2 + 0.4;
        return <span key={k} className="cons-dust absolute rounded-full" style={{ left: `${50 + Math.cos(a) * 50}%`, top: `${50 + Math.sin(a) * 50}%`, width: dot, height: dot, background: '#fff', boxShadow: `0 0 ${dot * 3}px ${color}, 0 0 ${dot}px #fff`, animationDelay: `${k * 0.27}s` }} />;
      })}
      {level >= 2 && !subtle && (
        <span className="absolute inset-0 overflow-hidden" style={{ borderRadius: '50%' }}>
          {Array.from({ length: 8 }, (_, k) => <span key={k} className="cons-float absolute rounded-full" style={{ ['--rise' as string]: `-${Math.round(size * 0.95)}px`, left: `${12 + ((k * 37) % 76)}%`, width: dot, height: dot, background: k % 2 ? '#fff' : color, boxShadow: `0 0 ${dot * 3}px ${color}`, animationDelay: `${-k * 0.55}s`, animationDuration: `${2.6 + (k % 3) * 0.6}s` }} />)}
        </span>
      )}
      {/* C3: sparkles flaring at the four corners */}
      {level >= 3 && [[8, 8], [92, 8], [8, 92], [92, 92]].map(([x, y], i) => (
        <span key={`c${i}`} className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}><span className="cons-pop block" style={{ animationDelay: `${i * 0.4}s` }}><Spark size={star * 0.8} color={color} /></span></span>
      ))}
      {/* C1+: stars in orbit */}
      {Array.from({ length: orbits }, (_, k) => (
        <span key={k} className="cons-orbit absolute inset-0" style={{ animationDuration: `${level >= 6 ? 8 : 4.5 + k * 1.5}s`, animationDelay: `${-(k / orbits) * (level >= 6 ? 8 : 4.5 + k * 1.5)}s` }}>
          <span className="absolute left-1/2 top-0" style={{ transform: 'translate(-50%, -50%)' }}><Spark size={star} color={color} /></span>
        </span>
      ))}
      {/* C6: waves of light rolling out, and a sheen across the skin */}
      {level >= 6 && !subtle && [0, 1].map((k) => <span key={`w${k}`} className="cons-wave absolute rounded-full" style={{ inset: pad * 0.6, border: `2px solid ${color}`, boxShadow: `0 0 ${size * 0.1}px ${color}`, animationDelay: `${k * 1.3}s` }} />)}
      {level >= 6 && <span className="cons-sheen absolute overflow-hidden" style={{ inset: pad, borderRadius: radius }} />}
    </span>
  );
}
