import type { ConsCharm } from '../lib/cosmetics';

/**
 * What a constellation adds to a skin. It stays calm: one thing more per level, in the skin's own colour,
 * with a little charm that suits the skin (paws for a kitten, snowflakes for the wreath, pearls for lace...).
 *  C1  a soft glow round the skin
 *  C2  one charm drifting round it
 *  C3  a fine ring of light
 *  C4  a second charm, opposite the first
 *  C5  four charms resting at the corners, twinkling in turn
 *  C6  a third charm, a brighter glow and a slow sheen
 */
const STAR = 'M50 0 C53.5 36 64 46.5 100 50 C64 53.5 53.5 64 50 100 C46.5 64 36 53.5 0 50 C36 46.5 46.5 36 50 0 Z';
const HEART = 'M50 90 C12 64 2 36 22 20 C36 9 48 20 50 30 C52 20 64 9 78 20 C98 36 88 64 50 90 Z';

/** A small charm in a 100x100 box. */
export function Charm({ kind, color, size }: { kind: ConsCharm; color: string; size: number }) {
  const glow = { filter: `drop-shadow(0 0 ${Math.max(2, size * 0.25)}px ${color})` };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden style={{ overflow: 'visible', ...glow }}>
      {kind === 'star' && <path d={STAR} fill="#fff" />}
      {kind === 'heart' && <><path d={HEART} fill={color} stroke="#fff" strokeWidth="6" /><ellipse cx="32" cy="32" rx="8" ry="5" fill="#fff" opacity="0.7" /></>}
      {kind === 'snow' && <g stroke="#fff" strokeWidth="9" strokeLinecap="round">{[0, 60, 120].map((a) => <line key={a} x1="50" y1="8" x2="50" y2="92" transform={`rotate(${a} 50 50)`} />)}</g>}
      {kind === 'paw' && <g fill={color} stroke="#fff" strokeWidth="5"><ellipse cx="50" cy="66" rx="24" ry="19" />{[[20, 38], [40, 22], [60, 22], [80, 38]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="11" />)}</g>}
      {kind === 'pearl' && <><circle cx="50" cy="50" r="36" fill={color} stroke="#fff" strokeWidth="5" /><circle cx="38" cy="36" r="11" fill="#fff" opacity="0.9" /></>}
      {kind === 'clover' && <g fill={color} stroke="#fff" strokeWidth="5">{[[50, 26], [74, 50], [50, 74], [26, 50]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="20" />)}<circle cx="50" cy="50" r="8" fill="#fff" stroke="none" /></g>}
      {kind === 'flower' && <g fill={color} stroke="#fff" strokeWidth="5">{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="50" cy="24" r="17" transform={`rotate(${a} 50 50)`} />)}<circle cx="50" cy="50" r="14" fill="#fff6c8" /></g>}
      {kind === 'sun' && <g><g stroke={color} strokeWidth="9" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="50" y1="4" x2="50" y2="18" transform={`rotate(${a} 50 50)`} />)}</g><circle cx="50" cy="50" r="26" fill="#fff6c8" stroke={color} strokeWidth="6" /></g>}
      {kind === 'moon' && <path d="M66 8 A44 44 0 1 0 92 66 A34 34 0 1 1 66 8 Z" fill="#fff" stroke={color} strokeWidth="4" />}
      {kind === 'planet' && <g><circle cx="50" cy="50" r="24" fill={color} stroke="#fff" strokeWidth="5" /><ellipse cx="50" cy="50" rx="46" ry="13" fill="none" stroke="#fff" strokeWidth="6" transform="rotate(-20 50 50)" /></g>}
      {kind === 'bow' && <g fill={color} stroke="#fff" strokeWidth="5" strokeLinejoin="round"><path d="M50 50 L10 26 L10 74 Z" /><path d="M50 50 L90 26 L90 74 Z" /><circle cx="50" cy="50" r="11" /></g>}
      {kind === 'berry' && <g><circle cx="50" cy="58" r="32" fill={color} stroke="#fff" strokeWidth="5" /><path d="M34 24 L50 34 L66 24 L58 18 L50 26 L42 18 Z" fill="#7fc97a" /><circle cx="38" cy="48" r="6" fill="#fff" opacity="0.8" /></g>}
      {kind === 'flame' && <path d="M50 4 C60 30 84 42 80 66 C77 86 62 96 50 96 C38 96 23 86 20 66 C17 46 36 40 38 22 C44 34 50 34 50 4 Z" fill={color} stroke="#fff" strokeWidth="5" />}
    </svg>
  );
}

/** `subtle`: for tight spaces such as the Undercover board, where neighbours sit close by. */
export function ConsAura({ level, color, size, round = true, subtle, charm = 'star' }: { level: number; color: string; size: number; round?: boolean; subtle?: boolean; charm?: ConsCharm }) {
  if (!level) return null;
  const g = subtle ? 0.45 : 1; // glow strength
  const pad = subtle ? Math.max(5, size * 0.1) : Math.max(8, size * 0.24);
  const c = subtle ? Math.max(8, Math.min(14, size * 0.13)) : Math.max(10, Math.min(22, size * 0.18));
  const orbits = level >= 6 ? 3 : level >= 4 ? 2 : level >= 2 ? 1 : 0;
  const radius = round ? '50%' : `${Math.max(4, size * 0.06)}px`;
  const bright = level >= 6 ? 1.5 : 1;
  return (
    <span aria-hidden className="pointer-events-none absolute z-[8]" style={{ inset: -pad }}>
      {/* C1: a soft glow hugging the skin */}
      <span className="cons-breathe absolute" style={{ inset: pad * 0.85, borderRadius: radius, boxShadow: `0 0 ${size * 0.12 * g * bright}px ${color}, 0 0 ${size * 0.26 * g * bright}px ${color}88`, animationDuration: '3.2s' }} />
      {/* C3: a fine ring of light */}
      {level >= 3 && <span className="absolute" style={{ inset: pad * 0.35, borderRadius: radius, border: `1px solid ${color}aa`, boxShadow: `0 0 ${size * 0.05}px ${color}66` }} />}
      {/* C5: charms resting at the corners, twinkling one after another */}
      {level >= 5 && [[10, 10], [90, 10], [10, 90], [90, 90]].map(([x, y], i) => (
        <span key={`c${i}`} className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}><span className="cons-pop block" style={{ animationDelay: `${i * 0.6}s`, animationDuration: '2.4s' }}><Charm kind={charm} color={color} size={c * 0.7} /></span></span>
      ))}
      {/* C2, C4, C6: charms drifting round */}
      {Array.from({ length: orbits }, (_, k) => (
        <span key={k} className="cons-orbit absolute" style={{ inset: pad * 0.35, animationDuration: '14s', animationDelay: `${-(k / orbits) * 14}s` }}>
          <span className="absolute left-1/2 top-0" style={{ transform: 'translate(-50%, -50%)' }}><Charm kind={charm} color={color} size={c} /></span>
        </span>
      ))}
      {/* C6: a slow sheen across the skin */}
      {level >= 6 && !subtle && <span className="cons-sheen absolute overflow-hidden" style={{ inset: pad, borderRadius: radius }} />}
    </span>
  );
}
