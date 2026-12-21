import type { ReactNode } from 'react';
import type { ClueSkin, FrameDef } from '../lib/cosmetics';
import { useCalm } from '../lib/motion';
import { CARD, ClueFrameLayer, PAD, crescent, fanous, redLantern } from './ClueFrames';

/* Profiler clue card skins. Each skin has its own emblem, drawn in a 100×100 box and animated: on the clue card it sits
 * small in the bottom-left corner, clear of the text; on the sealed back and in the closet it is the centrepiece.
 * The paper, ink and back come from the skin itself. */

const A = ({ on, type, ...p }: { on: boolean; attributeName: string; values: string; dur: string; begin?: string; type?: 'rotate' | 'translate' | 'scale' }) => (on ? (type ? <animateTransform repeatCount="indefinite" type={type} values={p.values} dur={p.dur} begin={p.begin} attributeName="transform" /> : <animate repeatCount="indefinite" {...p} />) : null);

type E = (s: ClueSkin, on: boolean) => ReactNode;
const EMBLEM: Record<string, E> = {
  // ---------------------------------------------------------------- common
  clip: (s, on) => <g><path d="M38 18 V70 a12 12 0 0 0 24 0 V28 a8 8 0 0 0 -16 0 V66" fill="none" stroke="#8a929c" strokeWidth="5" strokeLinecap="round"><A on={on} attributeName="transform" type="rotate" values="-6 50 50;6 50 50;-6 50 50" dur="3s" /></path></g>,
  pencil: (s, on) => <g><g><A on={on} attributeName="transform" type="translate" values="0 0;10 -6;0 0" dur="2.4s" /><rect x="22" y="44" width="52" height="12" rx="2" fill="#f2c14e" transform="rotate(-30 50 50)" /><path d="M70 30 L84 22 L78 36 Z" fill="#e9c9a0" /><path d="M82 23 L84 22 L83 25 Z" fill="#333" /></g><path d="M16 80 q10 -8 20 0 t20 0" fill="none" stroke={s.accent} strokeWidth="2.5" strokeLinecap="round" strokeDasharray="60" strokeDashoffset="0"><A on={on} attributeName="stroke-dashoffset" values="60;0;0" dur="2.4s" /></path></g>,
  holes: (s, on) => <g>{[22, 50, 78].map((y, i) => <circle key={y} cx="20" cy={y} r="7" fill="#d9cdb0" stroke="#a99b7c"><A on={on} attributeName="r" values="7;8;7" dur="2.2s" begin={`${i * 0.3}s`} /></circle>)}<path d="M36 30 H88 M36 50 H80 M36 70 H86" stroke="#7aa8d8" strokeWidth="2.5" /></g>,
  carbon: (s, on) => <g><rect x="18" y="20" width="60" height="64" rx="3" fill="#1f3a8a" opacity="0.85" transform="rotate(-8 48 52)" /><rect x="24" y="16" width="60" height="64" rx="3" fill="#f6f4ee"><A on={on} attributeName="transform" type="translate" values="0 0;4 -3;0 0" dur="2.8s" /></rect><path d="M32 34 H72 M32 46 H66 M32 58 H70" stroke="#2a4ab0" strokeWidth="2.5" opacity="0.7" /></g>,
  news: (s, on) => <g><rect x="14" y="18" width="72" height="66" fill="#efe9dc" stroke="#9a9082" /><rect x="20" y="24" width="60" height="10" fill="#222" /><path d="M20 42 H48 M20 50 H48 M20 58 H48 M20 66 H48 M54 42 H80 M54 50 H80" stroke="#666" strokeWidth="2.5" /><rect x="54" y="56" width="26" height="22" fill="#bbb"><A on={on} attributeName="opacity" values="1;0.5;1" dur="2s" /></rect></g>,
  twine: (s, on) => <g><rect x="14" y="26" width="72" height="54" rx="3" fill="#b88a55" /><path d="M14 52 H86 M50 26 V80" stroke="#f2e6c8" strokeWidth="3" /><g><A on={on} attributeName="transform" type="rotate" values="-8 50 52;8 50 52;-8 50 52" dur="2.6s" /><path d="M50 52 q-14 -14 -18 -2 q4 10 18 2 q14 -14 18 -2 q-4 10 -18 2" fill="none" stroke="#f2e6c8" strokeWidth="3" /></g></g>,
  ribbon: (s, on) => <g><rect x="12" y="38" width="76" height="30" rx="4" fill="#2a2a2a" /><circle cx="26" cy="53" r="9" fill="#555"><A on={on} attributeName="transform" type="rotate" values="0 26 53;360 26 53" dur="2s" /></circle><circle cx="74" cy="53" r="9" fill="#555"><A on={on} attributeName="transform" type="rotate" values="0 74 53;360 74 53" dur="2s" /></circle><path d="M26 44 H74" stroke="#b3161b" strokeWidth="4" /><text x="50" y="30" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="900" fontSize="14" fill={s.accent}>A_<A on={on} attributeName="opacity" values="1;0;1" dur="1s" /></text></g>,
  // ---------------------------------------------------------------- rare
  coffee: (s, on) => <g><circle cx="50" cy="60" r="26" fill="none" stroke="#8a5a2a" strokeWidth="5" opacity="0.55" /><circle cx="50" cy="60" r="20" fill="#6a3e18" opacity="0.35" />{[40, 52, 62].map((x, i) => <path key={x} d={`M${x} 34 q-6 -8 0 -16 q6 -8 0 -16`} fill="none" stroke="#c8b49a" strokeWidth="2.5" strokeLinecap="round"><A on={on} attributeName="opacity" values="0;0.9;0" dur="2.4s" begin={`${i * 0.6}s`} /><A on={on} attributeName="transform" type="translate" values="0 6;0 -6" dur="2.4s" begin={`${i * 0.6}s`} /></path>)}</g>,
  tape: (s, on) => <g><rect x="22" y="22" width="56" height="60" fill="#fff" stroke="#ccc" /><rect x="28" y="28" width="44" height="36" fill={s.accent} opacity="0.4" /><rect x="34" y="12" width="32" height="16" fill="rgba(255,230,150,0.75)" transform="rotate(-6 50 20)"><A on={on} attributeName="opacity" values="0.75;0.95;0.75" dur="2s" /></rect><rect x="34" y="76" width="32" height="14" fill="rgba(255,230,150,0.75)" transform="rotate(5 50 83)" /></g>,
  print: (s, on) => <g>{[30, 24, 18, 12, 6].map((r, i) => <ellipse key={r} cx="50" cy="52" rx={r + 4} ry={r * 1.3 + 4} fill="none" stroke={s.accent} strokeWidth="2.2" strokeDasharray={i % 2 ? '10 5' : '30 6'} />)}<rect x="14" y="20" width="72" height="4" fill="#5fd3ff" opacity="0.8"><A on={on} attributeName="y" values="16;88;16" dur="2.6s" /></rect></g>,
  string: (s, on) => <g>{[[20, 24], [80, 30], [30, 78], [76, 80]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#d0142c" stroke="#5a0a10" />)}<path d="M20 24 Q50 40 80 30 Q56 58 30 78 Q54 70 76 80" fill="none" stroke="#c0392b" strokeWidth="2.5"><A on={on} attributeName="d" values="M20 24 Q50 40 80 30 Q56 58 30 78 Q54 70 76 80;M20 24 Q50 46 80 30 Q50 54 30 78 Q54 86 76 80;M20 24 Q50 40 80 30 Q56 58 30 78 Q54 70 76 80" dur="3s" /></path></g>,
  height: (s, on) => <g>{[20, 34, 48, 62, 76].map((y) => <path key={y} d={`M12 ${y} H88`} stroke="#555" strokeWidth={y % 28 === 20 ? 2.5 : 1.2} />)}<g><A on={on} attributeName="transform" type="translate" values="0 2;0 -2;0 2" dur="2s" /><circle cx="50" cy="40" r="11" fill="#2a2a2a" /><path d="M32 88 q0 -26 18 -26 q18 0 18 26 Z" fill="#2a2a2a" /></g></g>,
  secret: (s, on) => <g><rect x="10" y="34" width="80" height="34" rx="4" fill="none" stroke="#c0392b" strokeWidth="4" transform="rotate(-12 50 51)"><A on={on} attributeName="opacity" values="1;0.55;1" dur="1.8s" /></rect><text x="50" y="57" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="900" fontSize="15" fill="#c0392b" transform="rotate(-12 50 51)" letterSpacing="1">SECRET</text></g>,
  ticket: (s, on) => <g><path d="M12 30 H88 V44 a8 8 0 0 0 0 16 V74 H12 V60 a8 8 0 0 0 0 -16 Z" fill="#f2d7a0" stroke="#a8783a" /><path d="M36 30 V74" stroke="#a8783a" strokeDasharray="4 4" /><circle cx="62" cy="52" r="6" fill="#3a2a10"><A on={on} attributeName="r" values="0;6;6;0" dur="2.8s" /></circle><text x="24" y="56" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="900" fontSize="10" fill="#7a4a12" transform="rotate(-90 24 52)">No.7</text></g>,
  // ---------------------------------------------------------------- epic
  rain: (s, on) => <g><path d="M30 30 h40 l-6 -14 h-28 Z" fill="#3a3f4c" stroke="#7a8194" strokeWidth="2" /><path d="M20 32 H80" stroke="#7a8194" strokeWidth="3" strokeLinecap="round" /><path d="M36 42 q14 10 28 0" fill="none" stroke="#e8b45a" strokeWidth="2" opacity="0.6" />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${14 + i * 10} 10 l-6 18`} stroke="#9ec6ff" strokeWidth="1.6" opacity="0.7"><A on={on} attributeName="transform" type="translate" values={`0 ${-20 - i * 4};-8 90`} dur={`${0.9 + (i % 3) * 0.2}s`} /></path>)}</g>,
  uv: (s, on) => <g><circle cx="50" cy="50" r="34" fill="#7a3aff" opacity="0.25"><A on={on} attributeName="opacity" values="0.15;0.45;0.15" dur="2.2s" /></circle><text x="50" y="58" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="900" fontSize="22" fill="#d6b8ff">?!<A on={on} attributeName="opacity" values="0.2;1;0.2" dur="2.2s" /></text><path d="M22 84 L40 66" stroke="#b78aff" strokeWidth="6" strokeLinecap="round" /></g>,
  cipher: (s, on) => <g><circle cx="50" cy="50" r="38" fill="none" stroke={s.accent} strokeWidth="3" /><g><A on={on} attributeName="transform" type="rotate" values="0 50 50;360 50 50" dur="12s" />{'ABCDEFGHIJKL'.split('').map((c, i) => <text key={c} x="50" y="20" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="800" fontSize="9" fill={s.ink} transform={`rotate(${i * 30} 50 50)`}>{c}</text>)}</g><circle cx="50" cy="50" r="22" fill="none" stroke={s.accent} strokeWidth="2" /><g><A on={on} attributeName="transform" type="rotate" values="360 50 50;0 50 50" dur="9s" />{'MNOPQRST'.split('').map((c, i) => <text key={c} x="50" y="36" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="800" fontSize="8" fill={s.accent} transform={`rotate(${i * 45} 50 50)`}>{c}</text>)}</g></g>,
  morse: (s, on) => <g><rect x="22" y="60" width="56" height="18" rx="4" fill="#5a3a1a" /><g><A on={on} attributeName="transform" type="rotate" values="0 30 58;-10 30 58;0 30 58;0 30 58" dur="1.2s" /><rect x="28" y="50" width="44" height="8" rx="3" fill="#c8a060" /><circle cx="70" cy="48" r="6" fill="#222" /></g>{[[18, 0], [30, 1], [42, 2], [56, 3], [68, 4]].map(([x, i]) => <rect key={x} x={x} y="26" width={i % 2 ? 6 : 14} height="6" rx="3" fill={s.accent}><A on={on} attributeName="opacity" values="0;1;0" dur="2s" begin={`${i * 0.3}s`} /></rect>)}</g>,
  // ---------------------------------------------------------------- legendary
  moon: (s, on) => <g><circle cx="50" cy="50" r="40" fill="#cfe3ff" opacity="0.2"><A on={on} attributeName="r" values="36;42;36" dur="3s" /></circle><g><A on={on} attributeName="transform" type="translate" values="0 6;0 -4;0 6" dur="4s" /><path d="M62 20 A30 30 0 1 0 62 80 A24 24 0 1 1 62 20 Z" fill="#fff4d6" /></g><path d="M12 86 H32 V70 H40 V86 H58 V64 H70 V86 H88" fill="#1a1a2a" />{[[22, 16], [80, 30], [86, 62]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r="2" fill="#fff"><A on={on} attributeName="opacity" values="1;0.2;1" dur="1.6s" begin={`${i * 0.5}s`} /></circle>)}</g>,
  lens: (s, on) => <g><circle cx="44" cy="44" r="26" fill="rgba(207,227,255,0.35)" stroke="#5a3a1a" strokeWidth="6" /><path d="M63 63 L86 86" stroke="#5a3a1a" strokeWidth="10" strokeLinecap="round" /><path d="M24 34 L40 22" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.9"><A on={on} attributeName="transform" type="translate" values="-10 10;26 14;-10 10" dur="2.6s" /><A on={on} attributeName="opacity" values="0;0.9;0" dur="2.6s" /></path></g>,
  safe: (s, on) => <g><rect x="14" y="14" width="72" height="72" rx="8" fill="#3a3f48" stroke="#1a1d22" strokeWidth="3" /><circle cx="50" cy="50" r="22" fill="#9aa3ad" stroke="#4a5058" strokeWidth="3" /><g><A on={on} attributeName="transform" type="rotate" values="0 50 50;120 50 50;60 50 50;200 50 50;0 50 50" dur="4s" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M50 30 V34" stroke="#2a2d33" strokeWidth="2" transform={`rotate(${i * 30} 50 50)`} />)}<path d="M50 34 V44" stroke="#c0392b" strokeWidth="3" /></g><circle cx="50" cy="50" r="5" fill="#2a2d33" /></g>,
  lantern: (s, on) => <g><g><A on={on} attributeName="transform" type="rotate" values="-10 50 10;10 50 10;-10 50 10" dur="2.8s" /><path d="M50 4 V18" stroke="#3a2a1a" strokeWidth="2" /><circle cx="50" cy="58" r="30" fill="#ffd27a" opacity="0.25"><A on={on} attributeName="opacity" values="0.15;0.35;0.15" dur="1.4s" /></circle><path d="M38 22 H62 L66 30 V78 L62 84 H38 L34 78 V30 Z" fill="#2a1e14" /><rect x="40" y="32" width="20" height="44" rx="3" fill="#ffcf6a"><A on={on} attributeName="opacity" values="0.8;1;0.85;1" dur="0.9s" /></rect><path d="M50 62 q-4 -8 0 -14 q4 6 0 14" fill="#fff4c4" /></g></g>,
  // ---------------------------------------------------------------- sovereign (battle pass)
  moonbp: (s, on) => <g><circle cx="50" cy="46" r="40" fill="#fff6dc" opacity="0.18"><A on={on} attributeName="r" values="36;44;36" dur="4s" /></circle><circle cx="50" cy="46" r="30" fill="#f6ebc8" /><circle cx="40" cy="38" r="6" fill="#d6c08a" opacity="0.6" /><circle cx="60" cy="54" r="8" fill="#d6c08a" opacity="0.6" /><path d="M30 18 L32 6 L38 13 L44 2 L50 13 L56 6 L58 18 Z" fill={s.accent} stroke="#8a6420" strokeWidth="1.2" transform="translate(6 0)" /><path d="M8 86 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#9fd8ff" strokeWidth="3"><A on={on} attributeName="transform" type="translate" values="0 0;-16 0" dur="1.6s" /></path><g><A on={on} attributeName="transform" type="translate" values="10 60;80 30;10 60" dur="5s" /><path d="M0 0 C-6 -8 -12 -5 -11 1 C-9 6 -3 5 0 2 Z M0 0 C6 -8 12 -5 11 1 C9 6 3 5 0 2 Z" fill="#cff5dc" stroke="#7ac8a0" strokeWidth="0.8"><A on={on} attributeName="transform" type="scale" values="1 1;1 0.35;1 1" dur="0.35s" /></path></g></g>,
  arcade: (s, on) => <g><rect x="16" y="8" width="68" height="84" rx="6" fill="#1a0a3a" stroke="#ff5ea8" strokeWidth="2.5" /><rect x="22" y="14" width="56" height="14" rx="2" fill="#2a0a4a" stroke="#ffd84a" strokeWidth="1.2" /><text x="50" y="25" textAnchor="middle" fontFamily="ui-monospace,monospace" fontWeight="900" fontSize="8" fill="#ffe9fb">CASE</text><rect x="24" y="32" width="52" height="36" rx="3" fill="#07041a" stroke="#5ef2ff" strokeWidth="2"><A on={on} attributeName="stroke-opacity" values="0.5;1;0.5" dur="1.4s" /></rect><g fill="#5ef2ff"><A on={on} attributeName="transform" type="translate" values="0 0;22 0;0 0" dur="3s" />{[[0,1],[0,2],[0,3],[1,0],[1,4],[2,0],[2,4],[3,0],[3,4],[4,1],[4,2],[4,3],[5,5],[6,6]].map(([r, c], i) => <rect key={i} x={30 + c * 3} y={38 + r * 3} width="3" height="3" />)}</g><circle cx="34" cy="80" r="4" fill="#ff3a5a" /><circle cx="56" cy="80" r="3.5" fill="#ffd84a"><A on={on} attributeName="opacity" values="1;0.3;1" dur="1s" /></circle><circle cx="66" cy="80" r="3.5" fill="#5ef2ff" /></g>,
  // ---------------------------------------------------------------- mythical
  board: (s, on) => {
    const pts = [[18, 22], [52, 14], [84, 28], [30, 56], [70, 58], [50, 86], [16, 84]];
    const ln = [[0, 1], [1, 2], [0, 3], [3, 4], [2, 4], [4, 5], [3, 6], [6, 5]];
    return <g>{ln.map(([a, b], i) => <path key={i} d={`M${pts[a][0]} ${pts[a][1]} L${pts[b][0]} ${pts[b][1]}`} stroke="#ff5a5a" strokeWidth="1.8" strokeDasharray="60" strokeDashoffset="0"><A on={on} attributeName="stroke-dashoffset" values="60;0;0;60" dur="5s" begin={`${i * 0.4}s`} /></path>)}{pts.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="6" fill="#fff6c4" opacity="0.3"><A on={on} attributeName="r" values="4;9;4" dur="2s" begin={`${i * 0.25}s`} /></circle><path d={`M${x} ${y - 5} L${x + 1.4} ${y - 1.4} L${x + 5} ${y} L${x + 1.4} ${y + 1.4} L${x} ${y + 5} L${x - 1.4} ${y + 1.4} L${x - 5} ${y} L${x - 1.4} ${y - 1.4} Z`} fill="#fff6c4" /></g>)}</g>;
  },
  phantom: (s, on) => <g><g><A on={on} attributeName="transform" type="rotate" values="-6 50 50;6 50 50;-6 50 50" dur="3.2s" /><rect x="22" y="18" width="56" height="70" rx="4" fill="#0f0f16" stroke="#d4af37" strokeWidth="2.5" /><path d="M34 44 q16 -14 32 0 q-6 8 -16 8 q-10 0 -16 -8 Z" fill="#f2f2f2" /><circle cx="42" cy="44" r="2.5" fill="#0f0f16" /><circle cx="58" cy="44" r="2.5" fill="#0f0f16" /><path d="M36 70 H64" stroke="#d4af37" strokeWidth="2" /></g><path d="M74 12 q8 6 4 14 q-8 2 -8 -6 Z" fill="#c0143c"><A on={on} attributeName="transform" type="rotate" values="0 76 18;20 76 18;0 76 18" dur="2s" /></path>{[0, 1, 2].map((i) => <path key={i} d="M0 0 q4 -4 8 0 q-4 4 -8 0" fill="#e0204a"><A on={on} attributeName="transform" type="translate" values={`${70 - i * 8} 18;${30 - i * 10} 96`} dur={`${2.6 + i * 0.4}s`} begin={`${i * 0.8}s`} /><A on={on} attributeName="opacity" values="1;0" dur={`${2.6 + i * 0.4}s`} begin={`${i * 0.8}s`} /></path>)}</g>,
  // ---------------------------------------------------------------- Silent Night
  ginger: (s, on) => <g>{/* the gingerbread house: icing roof, glowing candy windows, a chimney that smokes, snow on top */}
    <path d="M18 50 L50 22 L82 50 Z" fill="#7a4520" /><path d="M16 52 L50 20 L84 52" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" /><path d="M22 52 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0" fill="none" stroke="#fff" strokeWidth="2.5" />
    <rect x="64" y="22" width="10" height="18" fill="#9a5a2a" /><rect x="62" y="20" width="14" height="5" rx="2" fill="#fff" />
    {[0, 1, 2].map((i) => <circle key={i} cx="69" cy="14" r="4" fill="#e8e8f0" opacity="0"><A on={on} attributeName="opacity" values="0;0.8;0" dur="2.4s" begin={`${i * 0.8}s`} /><A on={on} attributeName="transform" type="translate" values="0 4;6 -14" dur="2.4s" begin={`${i * 0.8}s`} /></circle>)}
    <rect x="24" y="52" width="52" height="36" fill="#a0602c" /><rect x="44" y="66" width="12" height="22" rx="6" fill="#5a2a10" /><circle cx="53" cy="78" r="1.5" fill="#ffd27a" />
    {[[30, 60], [62, 60]].map(([x, y], i) => <g key={x}><rect x={x} y={y} width="10" height="10" fill="#ffcf6a"><A on={on} attributeName="opacity" values="0.75;1;0.8;1" dur={`${1 + i * 0.3}s`} /></rect><path d={`M${x + 5} ${y} V${y + 10} M${x} ${y + 5} H${x + 10}`} stroke="#d0142c" strokeWidth="1.5" /></g>)}
    {[[28, 84, '#d0142c'], [40, 84, '#1f9a4a'], [60, 84, '#f2c14e'], [72, 84, '#d0142c']].map(([x, y, c]) => <circle key={String(x)} cx={x as number} cy={y as number} r="3" fill={c as string} />)}
    <path d="M24 88 H76" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
  </g>,
  // ---------------------------------------------------------------- Valentine's Night: a love letter with wings
  post: (s, on) => <g>{/* a pink envelope sealed with a red heart, its little wings beating, hearts rising out of it */}
    {[-1, 1].map((d) => <path key={d} d={`M${50 + d * 22} 52 C${50 + d * 36} 32 ${50 + d * 46} 40 ${50 + d * 44} 52 C${50 + d * 38} 56 ${50 + d * 30} 56 ${50 + d * 22} 58 Z`} fill="#ffffff" stroke="#c8a0a8" strokeWidth="1.2"><A on={on} attributeName="transform" type="rotate" values={`0 ${50 + d * 22} 55;${-d * 22} ${50 + d * 22} 55;0 ${50 + d * 22} 55`} dur="0.6s" /></path>)}
    <rect x="24" y="40" width="52" height="36" rx="3" fill="#ffd0dc" stroke="#8a3a4a" strokeWidth="1.5" />
    <path d="M24 40 L50 62 L76 40" fill="none" stroke="#8a3a4a" strokeWidth="1.5" />
    <path d="M50 70 C40 63 44 55 50 60 C56 55 60 63 50 70 Z" fill="#b80c3a" />
    {[[40, 0], [60, 1.2], [50, 2.4]].map(([x, b], i) => <path key={i} d={`M${x} 36 c-4 -3 -2 -6.4 0 -4.4 c2 -2 4 1.4 0 4.4 Z`} fill={s.accent} opacity={on ? 0 : 0.8}><A on={on} attributeName="opacity" values="0;1;0" dur="3s" begin={`${b}s`} /><A on={on} attributeName="transform" type="translate" values="0 0;0 -28" dur="3s" begin={`${b}s`} /></path>)}
  </g>,
  // ---------------------------------------------------------------- Sleeper Train
  sleeper: (s, on) => <g>{/* the compartment window at night: hills sliding past under the moon, a pole flicking by, a curtain at the side */}
    <rect x="14" y="16" width="72" height="56" rx="10" fill="#0a1030" />
    <circle cx="66" cy="30" r="7" fill="#fff2c4" />
    <g><A on={on} attributeName="transform" type="translate" values="0 0;-60 0" dur="5s" />{[0, 60].map((o) => <path key={o} d={`M${10 + o} 72 L${10 + o} 54 Q${30 + o} 42 ${50 + o} 52 Q${66 + o} 44 ${80 + o} 54 L${80 + o} 72 Z`} fill="#1a1a40" />)}</g>
    <g><A on={on} attributeName="transform" type="translate" values="80 0;-10 0" dur="1.2s" /><path d="M0 40 V72" stroke="#05051a" strokeWidth="3" /></g>
    <rect x="14" y="16" width="72" height="56" rx="10" fill="none" stroke="#b8862a" strokeWidth="4" />
    <path d="M10 12 Q26 14 24 40 Q22 60 12 76 Z" fill="#a01428" />
    <path d="M10 82 H90" stroke="#7a4a24" strokeWidth="6" strokeLinecap="round" />
  </g>,
  diningcar: (s, on) => <g>{/* tea in the dining car: the cup rattling on its saucer as the rails click, steam curling, lights passing */}
    {[0, 1, 2].map((i) => <rect key={i} x="-20" y={20 + i * 3} width="18" height="2" fill="#ffd98a" opacity="0.5"><A on={on} attributeName="transform" type="translate" values="0 0;130 0" dur="1.8s" begin={`${i * 0.6}s`} /></rect>)}
    <ellipse cx="50" cy="78" rx="34" ry="8" fill="#f6f2ea" stroke="#c9a24a" strokeWidth="2" />
    <g><A on={on} attributeName="transform" type="translate" values="0 0;0.8 -1;0 0;-0.8 -0.6;0 0" dur="0.5s" />
      <path d="M28 46 H72 L66 74 Q50 80 34 74 Z" fill="#ffffff" stroke="#c9a24a" strokeWidth="2" />
      <path d="M72 52 q12 0 10 10 q-2 8 -12 6" fill="none" stroke="#ffffff" strokeWidth="5" /><path d="M72 52 q12 0 10 10 q-2 8 -12 6" fill="none" stroke="#c9a24a" strokeWidth="1.5" />
      <ellipse cx="50" cy="47" rx="21" ry="4" fill="#a0601a"><A on={on} attributeName="rx" values="21;19.5;21" dur="0.5s" /></ellipse>
      <path d="M32 60 H68" stroke="#1f5a8a" strokeWidth="2" />
    </g>
    {[42, 52, 60].map((x, i) => <path key={x} d={`M${x} 40 q-5 -7 0 -14 q5 -7 0 -14`} fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.6" strokeLinecap="round"><A on={on} attributeName="opacity" values="0;0.7;0" dur="2.4s" begin={`${i * 0.7}s`} /></path>)}
  </g>,
  ticketbooth: (s, on) => <g>{/* the departures board: split flaps flipping over to the next train */}
    <rect x="10" y="22" width="80" height="50" rx="4" fill="#1a1a1a" stroke="#c9a24a" strokeWidth="2.5" />
    <text x="50" y="18" textAnchor="middle" fontFamily="'Anton', sans-serif" fontSize="9" fill={s.accent}>DEPARTURES</text>
    {[0, 1, 2, 3].map((i) => (
      <g key={i} transform={`translate(${16 + i * 18} 30)`}>
        <rect width="15" height="34" rx="1.5" fill="#2a2a2a" />
        <path d="M0 17 H15" stroke="#000" strokeWidth="1.2" />
        <text x="7.5" y="25" textAnchor="middle" fontFamily="'Anton', sans-serif" fontSize="18" fill="#ffe08a">{['2', '1', ':', '4'][i]}</text>
        <rect width="15" height="17" rx="1.5" fill="#333" opacity="0"><A on={on} attributeName="opacity" values="0;0;0.95;0;0" dur="3s" begin={`${i * 0.25}s`} /><A on={on} attributeName="transform" type="scale" values="1 1;1 1;1 0.1;1 1;1 1" dur="3s" begin={`${i * 0.25}s`} /></rect>
      </g>
    ))}
    <rect x="34" y="76" width="32" height="12" rx="2" fill={s.accent} />
  </g>,
  stationclock: (s, on) => <g>{/* the platform clock on its bracket, the second hand ticking round */}
    <path d="M50 4 V18" stroke="#3a3a3a" strokeWidth="5" />
    <circle cx="50" cy="54" r="36" fill="#f6f2ea" stroke="#2a2a2a" strokeWidth="5" />
    {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <path key={i} d={`M${50 + Math.sin(a) * 28} ${54 - Math.cos(a) * 28} L${50 + Math.sin(a) * 32} ${54 - Math.cos(a) * 32}`} stroke="#2a2a2a" strokeWidth={i % 3 ? 2 : 4} />; })}
    <path d="M50 54 L50 32" stroke="#2a2a2a" strokeWidth="4" strokeLinecap="round" /><path d="M50 54 L66 60" stroke="#2a2a2a" strokeWidth="3" strokeLinecap="round" />
    <g><A on={on} attributeName="transform" type="rotate" values="0 50 54;360 50 54" dur="12s" /><path d="M50 62 L50 24" stroke={s.accent} strokeWidth="1.6" /><circle cx="50" cy="26" r="3" fill={s.accent} /></g>
    <circle cx="50" cy="54" r="2.4" fill="#2a2a2a" />
  </g>,
  luggagetag: (s, on) => <g>{/* a brown luggage tag swinging on its string */}
    <path d="M50 6 Q46 14 50 22" stroke="#8a6a3a" strokeWidth="2" fill="none" />
    <g><A on={on} attributeName="transform" type="rotate" values="-10 50 22;10 50 22;-10 50 22" dur="2.2s" />
      <path d="M36 30 L50 22 L64 30 V88 H36 Z" fill="#c8a070" stroke="#6a4a24" strokeWidth="2" />
      <circle cx="50" cy="32" r="3.4" fill="none" stroke="#6a4a24" strokeWidth="2" />
      <path d="M41 46 H59 M41 54 H59 M41 62 H54" stroke="#4a2e14" strokeWidth="2" />
      <rect x="40" y="70" width="20" height="12" fill={s.accent} />
    </g>
  </g>,
  signallamp: (s, on) => <g>{/* a railway signal lamp switching from red to green as the train is cleared */}
    <rect x="34" y="10" width="32" height="64" rx="10" fill="#1a1a1a" stroke="#3a3a3a" strokeWidth="2" />
    <circle cx="50" cy="28" r="9" fill="#5a0a0a" /><circle cx="50" cy="28" r="9" fill="#ff3a2a"><A on={on} attributeName="opacity" values="1;1;0;0;1" dur="4s" /></circle>
    <circle cx="50" cy="56" r="9" fill="#0a3a1a" /><circle cx="50" cy="56" r="9" fill="#3aff7a" opacity="0"><A on={on} attributeName="opacity" values="0;0;1;1;0" dur="4s" /></circle>
    <path d="M38 20 Q50 14 62 20 M38 48 Q50 42 62 48" stroke="#2a2a2a" strokeWidth="3" fill="none" />
    <path d="M50 74 V94 M38 94 H62" stroke="#3a3a3a" strokeWidth="5" />
  </g>,
  // ---------------------------------------------------------------- Old Library
  archive: (s, on) => <g>{/* an open book by candlelight, a page turning over */}
    <circle cx="76" cy="24" r="16" fill="#ffd98a" opacity="0.25"><A on={on} attributeName="r" values="14;17;15;16;14" dur="1.6s" /></circle>
    <rect x="72" y="26" width="8" height="20" rx="1.5" fill="#f6ecd6" />
    <path d="M76 25 q-3 -5 0 -11 q3 6 0 11 Z" fill="#ffb84a"><A on={on} attributeName="opacity" values="0.8;1;0.85;1" dur="0.7s" /></path>
    <path d="M10 76 Q30 66 50 74 Q70 66 90 76 V84 Q70 74 50 82 Q30 74 10 84 Z" fill="#6a1a14" />
    <path d="M14 72 Q30 60 50 70 V80 Q30 70 14 80 Z" fill="#f6ecd6" stroke="#c8b898" />
    <path d="M86 72 Q70 60 50 70 V80 Q70 70 86 80 Z" fill="#f6ecd6" stroke="#c8b898" />
    {[0, 1, 2].map((i) => <path key={i} d={`M${20} ${68 + i * 3} Q32 ${62 + i * 3} 44 ${70 + i * 3}`} stroke="#a89878" strokeWidth="1" fill="none" />)}
    <g transform="translate(50 0)"><path d="M0 70 Q16 58 34 68 V76 Q16 68 0 78 Z" fill="#fffaf0" stroke="#c8b898"><A on={on} attributeName="transform" type="scale" values="1 1;1 1;-1 1;-1 1" dur="3.6s" /></path></g>
  </g>,
  waxseal: (s, on) => <g>{/* a letter on the desk and a brass seal coming down to press red wax */}
    <rect x="16" y="46" width="68" height="40" rx="2" fill="#f6ecd6" stroke="#a89878" strokeWidth="1.5" />
    <path d="M16 46 L50 70 L84 46" fill="none" stroke="#a89878" strokeWidth="1.5" />
    <circle cx="50" cy="70" r="10" fill="#9a1a24"><A on={on} attributeName="r" values="7;7;11;10" dur="2.6s" /></circle>
    <g><A on={on} attributeName="transform" type="translate" values="0 -26;0 0;0 0;0 -26" dur="2.6s" />
      <rect x="44" y="20" width="12" height="28" rx="3" fill="#6a3a1a" /><circle cx="50" cy="18" r="7" fill="#c9a24a" /><rect x="42" y="46" width="16" height="10" rx="2" fill="#c9a24a" />
    </g>
  </g>,
  readinglamp: (s, on) => <g>{/* a swing-arm reading lamp nodding over an open page, its pool of light breathing */}
    <ellipse cx="54" cy="82" rx="30" ry="7" fill="#ffd98a" opacity="0.3"><A on={on} attributeName="opacity" values="0.25;0.4;0.25" dur="3s" /></ellipse>
    <path d="M36 80 Q54 74 72 80 V86 Q54 80 36 86 Z" fill="#f6ecd6" stroke="#a89878" />
    <rect x="10" y="84" width="20" height="6" rx="2" fill="#3a3a3a" />
    <path d="M20 84 L30 48" stroke="#c9a24a" strokeWidth="4" strokeLinecap="round" />
    <g><A on={on} attributeName="transform" type="rotate" values="-4 30 48;4 30 48;-4 30 48" dur="3.4s" />
      <path d="M30 48 L58 30" stroke="#c9a24a" strokeWidth="4" strokeLinecap="round" />
      <path d="M52 26 L74 34 L66 50 Z" fill={s.accent} stroke="#3a2a0a" strokeWidth="1.5" />
      <path d="M66 50 L60 82 L82 80 Z" fill="#ffd98a" opacity="0.18" />
    </g>
    <circle cx="30" cy="48" r="3" fill="#8a6a2a" />
  </g>,
  bookmark: (s, on) => <g>{/* a closed book with its ribbon bookmark and tassel swinging below */}
    <rect x="22" y="12" width="56" height="68" rx="3" fill="#2a2a4a" stroke="#140a1a" strokeWidth="2" />
    <rect x="28" y="20" width="44" height="12" fill="none" stroke="#c9a24a" strokeWidth="1.5" />
    <path d="M28 70 H72" stroke="#c9a24a" strokeWidth="1.5" />
    <g><A on={on} attributeName="transform" type="rotate" values="-12 56 80;12 56 80;-12 56 80" dur="2s" /><path d="M56 80 V92 L60 88 L64 92 V80" fill={s.accent} /><circle cx="60" cy="96" r="3" fill="#c9a24a" /></g>
  </g>,
  inkwell: (s, on) => <g>{/* a quill dipping into the inkwell and lifting a drop */}
    <path d="M28 70 Q26 90 50 90 Q74 90 72 70 Z" fill="#1a1a2a" stroke="#c9a24a" strokeWidth="2" />
    <ellipse cx="50" cy="70" rx="22" ry="5" fill="#0a0a14" />
    <g><A on={on} attributeName="transform" type="translate" values="0 -14;0 0;0 0;0 -14" dur="2.8s" />
      <path d="M52 68 L74 10" stroke="#3a2a1a" strokeWidth="2" />
      <path d="M74 10 Q92 24 80 46 Q72 34 64 36 Q74 22 74 10 Z" fill="#f6f0e0" stroke="#a89878" />
    </g>
    <circle cx="52" cy="76" r="2.4" fill={s.accent} opacity="0"><A on={on} attributeName="opacity" values="0;0;1;0" dur="2.8s" /><A on={on} attributeName="cy" values="68;68;82;90" dur="2.8s" /></circle>
  </g>,
  pressedflower: (s, on) => <g>{/* a violet pressed between the pages, one petal lifting away on a draught */}
    <path d="M10 74 Q30 64 50 72 Q70 64 90 74 V82 Q70 72 50 80 Q30 72 10 82 Z" fill="#4a1a3a" />
    <path d="M14 70 Q30 56 50 66 V78 Q30 68 14 78 Z" fill="#f6ecd6" stroke="#c8b898" />
    <path d="M86 70 Q70 56 50 66 V78 Q70 68 86 78 Z" fill="#f6ecd6" stroke="#c8b898" />
    <path d="M66 70 Q64 60 70 50" stroke="#6a8a4a" strokeWidth="1.5" fill="none" />
    {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="70" cy="44" rx="3" ry="6" fill={s.accent} opacity="0.8" transform={`rotate(${r} 70 50)`} />)}
    <ellipse cx="0" cy="0" rx="3" ry="6" fill={s.accent} opacity="0"><A on={on} attributeName="opacity" values="0;0.9;0" dur="4s" /><A on={on} attributeName="transform" type="translate" values="70 44;40 14" dur="4s" /></ellipse>
  </g>,
  // ---------------------------------------------------------------- Rainy Season: the office window at night
  office: (s, on) => <g>{/* a rain-streaked window with the city's lights behind it, and the green desk lamp glowing below */}
    <rect x="16" y="6" width="68" height="56" rx="3" fill="#3a2414" /><rect x="20" y="10" width="60" height="48" rx="2" fill="#0f1a2a" />
    {[[30, 30, '#ffcf6a'], [62, 22, '#7fd0ff'], [70, 44, '#ff8ad0'], [40, 48, '#ffcf6a']].map(([x, y, c], i) => <circle key={i} cx={x as number} cy={y as number} r="4" fill={c as string} opacity="0.4"><A on={on} attributeName="opacity" values="0.25;0.55;0.25" dur={`${2.6 + i * 0.4}s`} /></circle>)}
    {[24, 34, 44, 56, 66, 76].map((x, i) => <path key={x} d={`M${x} 10 l-1.5 9`} stroke="#bcd6ee" strokeWidth="1.2" strokeLinecap="round" opacity="0.6"><A on={on} attributeName="transform" type="translate" values="0 0;-4 38" dur={`${0.9 + (i % 3) * 0.2}s`} begin={`${-i * 0.25}s`} /></path>)}
    <rect x="48" y="10" width="4" height="48" fill="#4a2e18" /><rect x="20" y="32" width="60" height="3" fill="#4a2e18" />
    <path d="M24 66 H76" stroke="#6a4424" strokeWidth="4" strokeLinecap="round" />
    <path d="M56 92 V78" stroke="#c9a46a" strokeWidth="3" /><rect x="46" y="90" width="20" height="5" rx="2" fill="#c9a46a" />
    <path d="M38 80 Q38 68 56 68 Q74 68 74 80 Z" fill="#1f6a3a" stroke="#0e3a1e" strokeWidth="1.5" />
    <ellipse cx="56" cy="82" rx="16" ry="3" fill="#fff2c4"><A on={on} attributeName="opacity" values="0.7;1;0.8;1;0.7" dur="3.2s" /></ellipse>
    <path d="M40 84 L30 100 H82 L72 84 Z" fill="#ffd98a" opacity="0.18" />
  </g>,
  // ---------------------------------------------------------------- Lantern Night: a red lantern with sky lanterns rising behind it
  pavilion: (s, on) => <g>
    {[[18, 0, 0.9], [84, 1.6, 0.7], [30, 3, 0.6]].map(([x, b, k], i) => <g key={i} transform={`translate(${x} 78) scale(${k})`}><g opacity={on ? 0 : 0.7}><A on={on} attributeName="opacity" values="0;1;1;0" dur="4.5s" begin={`${b}s`} /><A on={on} attributeName="transform" type="translate" values="0 0;6 -80" dur="4.5s" begin={`${b}s`} /><circle r="11" fill="#ffb84a" opacity="0.25" /><path d="M-6 -8 H6 L8 8 H-8 Z" fill="#ffb84a" /><path d="M-8 8 H8" stroke="#a8601a" strokeWidth="1.4" /></g></g>)}
    {redLantern(on, 50, 0, 8, 1.15, '2.8s')}
  </g>,
  // ---------------------------------------------------------------- Ramadan Nights: a fanous under the crescent
  arch: (s, on) => <g>
    <g><A on={on} attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="4s" /><circle cx="26" cy="24" r="18" fill="#ffe9a8" opacity="0.2" />{crescent(26, 24, 13, '#e8c86a')}</g>
    {[[12, 58], [88, 20], [86, 70], [44, 8]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 4} l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2 Z`} fill={s.accent}><A on={on} attributeName="opacity" values="1;0.25;1" dur={`${1.4 + i * 0.3}s`} /></path>)}
    {fanous(on, 62, 0, 6, 1.12, '3s')}
  </g>
};

/** the emblem, on the card face (small, bottom left) or as the centrepiece (back, closet) */
export function ClueEmblem({ s, size, still }: { s: ClueSkin; size: number; still?: boolean }) {
  const calm = useCalm();
  const draw = EMBLEM[s.art];
  if (!draw) return null;
  return <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden style={{ overflow: 'visible' }}>{draw(s, !calm && !still)}</svg>;
}

/** a small clue card for the closet and the wish screen: the paper with its header and the emblem */
export function MiniClue({ def, size }: { def: FrameDef; size: number }) {
  const s = def.clue!;
  if (s.frame) {
    // the whole framed card, shrunk to fit the tile
    const p = PAD[s.frame], k = Math.min(size * 0.98 / (CARD.h + p.t + p.b), size * 0.98 / (CARD.w + 2 * p.p));
    const w = CARD.w * k, h = CARD.h * k;
    return (
      <div data-skin={size} className="relative" style={{ width: (CARD.w + 2 * p.p) * k, height: (CARD.h + p.t + p.b) * k }}>
        <div className="absolute" style={{ left: p.p * k, top: p.t * k, width: w, height: h }}>
          <ClueFrameLayer kind={s.frame} layer="back" scale={k} />
          <div className="relative z-[1] flex h-full w-full items-center justify-center rounded-[3px]" style={{ background: s.paper }}>
            <div className="absolute inset-x-[10%] top-[7%] h-[2px] rounded-full" style={{ background: s.accent, opacity: 0.85 }} />
            <ClueEmblem s={s} size={Math.round(w * 0.7)} />
          </div>
          <ClueFrameLayer kind={s.frame} layer="front" scale={k} />
        </div>
      </div>
    );
  }
  const w = Math.round(size * 0.78), h = Math.round(size * 0.92);
  return (
    <div data-skin={size} className="relative flex flex-col items-center justify-center overflow-hidden rounded-[4px]" style={{ width: w, height: h, background: s.paper, color: s.ink, transform: 'rotate(-3deg)', boxShadow: '0 6px 14px -6px rgba(0,0,0,0.7)' }}>
      <div className="absolute inset-x-[10%] top-[7%] h-[3px] rounded-full" style={{ background: s.accent, opacity: 0.85 }} />
      <ClueEmblem s={s} size={Math.round(w * 0.74)} />
    </div>
  );
}
