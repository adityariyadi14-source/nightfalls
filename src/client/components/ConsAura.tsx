import type { ConsCharm } from '../lib/cosmetics';
import { XMAS_CHARMS } from '../lib/cosmetics';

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
      {kind === 'bauble' && <g><rect x="40" y="6" width="20" height="14" rx="3" fill="#f2c94a" stroke="#fff" strokeWidth="4" /><circle cx="50" cy="58" r="36" fill={color} stroke="#fff" strokeWidth="5" /><path d="M16 58 Q50 72 84 58" fill="none" stroke="#fff" strokeWidth="5" opacity="0.8" /><circle cx="36" cy="44" r="9" fill="#fff" opacity="0.85" /></g>}
      {kind === 'tree' && <g stroke="#fff" strokeWidth="5" strokeLinejoin="round"><path d="M50 10 L78 46 L66 46 L88 78 L12 78 L34 46 L22 46 Z" fill="#2fae5e" /><rect x="42" y="78" width="16" height="14" fill="#8a5a2b" /><circle cx="50" cy="10" r="9" fill={color} /><circle cx="40" cy="58" r="5" fill="#ff4d5a" stroke="none" /><circle cx="60" cy="66" r="5" fill="#5ab4ff" stroke="none" /><circle cx="54" cy="40" r="4" fill="#ffd24a" stroke="none" /></g>}
      {kind === 'cane' && <g fill="none" strokeLinecap="round"><path d="M38 94 L38 34 A16 16 0 0 1 70 34 L70 42" stroke="#fff" strokeWidth="18" /><path d="M38 94 L38 34 A16 16 0 0 1 70 34 L70 42" stroke={color} strokeWidth="18" strokeDasharray="10 10" strokeLinecap="butt" /></g>}
      {kind === 'gift' && <g stroke="#fff" strokeWidth="5" strokeLinejoin="round"><rect x="14" y="40" width="72" height="52" rx="6" fill={color} /><rect x="8" y="28" width="84" height="18" rx="5" fill={color} /><rect x="44" y="28" width="12" height="64" fill="#fff" stroke="none" /><path d="M50 28 C36 4 16 18 46 28 Z M50 28 C64 4 84 18 54 28 Z" fill="#fff" /></g>}
      {kind === 'bell' && <g stroke="#fff" strokeWidth="5" strokeLinejoin="round"><path d="M50 12 C28 12 24 34 24 52 C24 66 14 72 12 78 L88 78 C86 72 76 66 76 52 C76 34 72 12 50 12 Z" fill={color} /><circle cx="50" cy="86" r="9" fill="#ffd24a" /><path d="M40 22 L60 22" /><path d="M34 40 C36 30 42 26 46 26" fill="none" opacity="0.8" /></g>}
      {kind === 'stocking' && <g stroke="#fff" strokeWidth="5" strokeLinejoin="round"><path d="M34 26 L64 26 L64 62 L80 74 C88 82 80 96 68 92 L36 80 C28 77 34 70 34 62 Z" fill={color} /><rect x="28" y="10" width="42" height="18" rx="5" fill="#fff" /></g>}
      {kind === 'skull' && <g><path d="M50 8 C74 8 90 26 88 48 C87 60 80 66 76 70 L76 86 L24 86 L24 70 C20 66 13 60 12 48 C10 26 26 8 50 8 Z" fill="#f2e6c8" stroke={color} strokeWidth="5" /><ellipse cx="34" cy="50" rx="10" ry="12" fill={color} /><ellipse cx="66" cy="50" rx="10" ry="12" fill={color} /><path d="M44 86 L44 74 M56 86 L56 74" stroke="#5a4a30" strokeWidth="4" /></g>}
      {kind === 'feather' && <g><path d="M78 6 C40 14 18 44 22 92 C50 76 76 50 78 6 Z" fill="#eef3ff" stroke={color} strokeWidth="5" strokeLinejoin="round" /><path d="M22 92 C40 60 58 34 76 10" fill="none" stroke={color} strokeWidth="4" />{[0, 1, 2, 3].map((k) => <path key={k} d={`M${36 + k * 9} ${66 - k * 13} L${52 + k * 8} ${62 - k * 14}`} stroke={color} strokeWidth="3" opacity="0.7" />)}</g>}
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
  const xmas = XMAS_CHARMS.includes(charm);
  return (
    <span aria-hidden className="pointer-events-none absolute z-[8]" style={{ inset: -pad }}>
      {/* C1: a soft glow hugging the skin */}
      <span className="cons-breathe absolute" style={{ inset: pad * 0.85, borderRadius: radius, boxShadow: `0 0 ${size * 0.12 * g * bright}px ${color}, 0 0 ${size * 0.26 * g * bright}px ${color}88`, animationDuration: '3.2s' }} />
      {/* C3: a fine ring of light */}
      {level >= 3 && !xmas && <span className="absolute" style={{ inset: pad * 0.35, borderRadius: radius, border: `1px solid ${color}aa`, boxShadow: `0 0 ${size * 0.05}px ${color}66` }} />}
      {/* Christmas charms: C3 strings fairy lights round the skin instead, chasing one after another */}
      {level >= 3 && xmas && <XmasLights round={round} pad={pad} size={size} subtle={subtle} />}
      {/* ... and C6 brings snow drifting down over it */}
      {level >= 6 && xmas && <span className="absolute overflow-hidden" style={{ inset: pad * 0.2, borderRadius: radius }}>{Array.from({ length: subtle ? 5 : 10 }, (_, k) => <span key={k} className="skin-snow" style={{ left: `${(k * 37 + 6) % 96}%`, width: 2 + (k % 3), height: 2 + (k % 3), animationDelay: `${-((k * 0.7) % 4)}s`, animationDuration: `${3.5 + (k % 4) * 0.6}s` }} />)}</span>}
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

const BULBS = ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff'];
/** A ring of fairy lights round a skin (round or square), lit in a chase. */
function XmasLights({ round, pad, size, subtle }: { round: boolean; pad: number; size: number; subtle?: boolean }) {
  const n = subtle ? 10 : Math.max(12, Math.min(22, Math.round(size / 7)));
  const pts = Array.from({ length: n }, (_, i) => {
    const f = i / n;
    if (round) { const a = f * Math.PI * 2 - Math.PI / 2; return [50 + Math.cos(a) * 50, 50 + Math.sin(a) * 50]; }
    // round the square's edge
    const e = f * 4, k = Math.floor(e), r = e - k;
    return k === 0 ? [r * 100, 0] : k === 1 ? [100, r * 100] : k === 2 ? [100 - r * 100, 100] : [0, 100 - r * 100];
  });
  const b = Math.max(3, Math.min(6, size * 0.05));
  return (
    <span className="absolute" style={{ inset: pad * 0.35 }}>
      <span className="absolute inset-0" style={{ borderRadius: round ? '50%' : 6, border: '1px dashed rgba(40,60,40,0.7)' }} />
      {pts.map(([x, y], i) => (
        <span key={i} className="cons-pop absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: b, height: b * 1.3, marginLeft: -b / 2, marginTop: -b * 0.65, background: BULBS[i % 4], boxShadow: `0 0 ${b * 1.6}px ${BULBS[i % 4]}`, animationDelay: `${(i / n) * 2}s`, animationDuration: '2s' }} />
      ))}
    </span>
  );
}
