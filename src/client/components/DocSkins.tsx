import { motion } from 'framer-motion';
import { useContext } from 'react';
import type { CSSProperties } from 'react';
import { StillCtx } from './Still';
import { SkinFx } from './Skins';
import { ConsAura } from './ConsAura';
import { consOf, consTheme, slotOf } from '../lib/cosmetics';
import { useCalm } from '../lib/motion';
import { t } from '../lib/i18n';
import type { DocArt as DocArtKind, DocFx as DocFxKind, DocSkin, FrameDef } from '../lib/cosmetics';

/* Paper skins for the newer games: the Cold Case folder, the Sketch Artist sheet, the Case of the Day notebook.
 * Every skin is a surface plus, for the rarer ones, a moving effect drawn over it. */

const CIPHER = '0123456789ABCDEF§¶†‡$£€¥#'.split('');

/** The moving layer of a paper skin. Sits inside a `relative overflow-hidden` box, never takes clicks. */
export function DocFx({ fx, accent, dense = 1, art }: { fx?: DocFxKind; accent: string; dense?: number; art?: DocArtKind }) {
  const calm = useCalm();
  return <>{!calm && <DocFxLayer fx={fx} accent={accent} dense={dense} />}<DocArt art={art} still={calm} /></>;
}
/** Arcade 1987 sprite sheet: a little pixel moth, listed in the order it is drawn, row by row. */
const SPRITE_ROWS = ['pp.....pp', 'ppp.c.ppp', 'pppcycppp', '.ppwcwpp.', '..pcccp..', '.pp.c.pp.', 'pp..c..pp'];
const SPRITE_PAL: Record<string, string> = { p: '#ff5ea8', c: '#5ef2ff', y: '#ffe45e', w: '#ffffff' };
const SPRITE_CELLS: [number, number, string][] = SPRITE_ROWS.flatMap((row, y) => [...row].flatMap((ch, x) => (SPRITE_PAL[ch] ? [[x, y, SPRITE_PAL[ch]] as [number, number, string]] : [])));
const SPRITE_CURSOR_TIMES = SPRITE_CELLS.map((_, k) => (k === 0 ? '0' : ((k + 1) / (SPRITE_CELLS.length + 6)).toFixed(3))).join(';');
/** The prize-ticket counter climbing on the Arcade 1987 case file, a step every few seconds. */
function TicketCount() {
  return (
    <svg viewBox="0 0 30 10" className="inline-block h-[10px] w-[30px] align-[-1px]" aria-hidden>
      {['00120', '00250', '00375', '00500', '01000'].map((v, k) => (
        <text key={v} x="0" y="8.5" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="9" fill="#ffe45e" opacity={k === 0 ? 1 : 0}>
          <animate attributeName="opacity" values={[0, 1, 2, 3, 4].map((j) => (j === k ? 1 : 0)).join(';')} dur="8s" repeatCount="indefinite" calcMode="discrete" />{v}
        </text>
      ))}
    </svg>
  );
}
function DocFxLayer({ fx, accent, dense = 1 }: { fx?: DocFxKind; accent: string; dense?: number }) {
  const still = useContext(StillCtx);
  if (!fx) return null;
  if (fx === 'sheen' || fx === 'snow' || fx === 'pulse' || fx === 'stars') return <SkinFx fx={fx} color={accent} />;
  // in a grid of thumbnails these scripted loops would keep repainting every card: leave them to the big preview
  if (still) return null;
  const box = 'ds-box pointer-events-none absolute inset-0 overflow-hidden';
  if (fx === 'radar') return (
    <span className={box}>
      {/* a radar sweep turning across the folder, with blips lighting up as it passes */}
      <motion.span className="absolute left-1/2 top-1/2 h-[260%] w-[260%]" style={{ x: '-50%', y: '-50%', background: `conic-gradient(from 0deg, transparent 0 300deg, ${accent}10 320deg, ${accent}55 359deg, transparent 360deg)` }} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 9, ease: 'linear' }} />
      {[0, 1, 2].map((k) => <span key={k} className="absolute left-1/2 top-1/2 rounded-full border" style={{ width: `${40 + k * 45}%`, aspectRatio: '1', transform: 'translate(-50%,-50%)', borderColor: `${accent}30` }} />)}
      {[[22, 30, 0.6], [70, 62, 2.1], [40, 78, 3.2], [82, 25, 1.4]].map(([x, y, d], k) => (
        <motion.span key={k} className="absolute h-1.5 w-1.5 rounded-full" style={{ left: `${x}%`, top: `${y}%`, background: accent, boxShadow: `0 0 8px 2px ${accent}` }} animate={{ opacity: [0, 0.9, 0] }} transition={{ repeat: Infinity, duration: 9, delay: d * 2.2, times: [0, 0.08, 0.7] }} />
      ))}
      {/* a saucer crossing now and then */}
      <motion.span className="absolute text-[14px]" style={{ top: '12%', filter: `drop-shadow(0 0 6px ${accent})` }} initial={{ left: '-10%' }} animate={{ left: ['-10%', '110%'] }} transition={{ repeat: Infinity, duration: 9, repeatDelay: 12, ease: 'easeInOut' }}>🛸</motion.span>
    </span>
  );
  if (fx === 'cipher') return (
    <span className={box} style={{ fontFamily: 'JetBrains Mono, monospace' }}>
      {Array.from({ length: Math.round(9 * dense) }, (_, k) => (
        <span key={k} className="ds-slide absolute top-0 flex flex-col text-[10px] leading-[12px]" style={{ left: `${(k * 37 + 4) % 96}%`, color: accent, opacity: 0.22, textShadow: `0 0 4px ${accent}` , animationDuration: `${11 + (k % 4) * 2}s`, animationDelay: `${-(k * 1.7)}s` }}>
          {Array.from({ length: 10 }, (_, j) => <span key={j}>{CIPHER[(k * 7 + j * 3) % CIPHER.length]}</span>)}
        </span>
      ))}
      <motion.span className="absolute inset-0" style={{ background: `linear-gradient(105deg, transparent 35%, ${accent}33 50%, transparent 65%)` }} initial={{ x: '-100%' }} animate={{ x: ['-100%', '100%'] }} transition={{ repeat: Infinity, duration: 3, repeatDelay: 6, ease: [0.4, 0, 0.2, 1] }} />
    </span>
  );
  if (fx === 'swirl') return (
    <span className={box}>
      {/* slow brush swirls, like a famous night sky, plus twinkling stars */}
      {[[18, 22, 70, 0], [78, 30, 90, 1], [55, 80, 60, 2]].map(([x, y, s, k]) => (
        <motion.svg key={k} viewBox="0 0 100 100" className="absolute" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, x: '-50%', y: '-50%', opacity: 0.4 }} animate={{ rotate: k % 2 ? -360 : 360 }} transition={{ repeat: Infinity, duration: 14 + k * 4, ease: 'linear' }}>
          <path d="M50 50 m0 -6 a6 6 0 1 1 -6 6 a12 12 0 1 1 12 12 a20 20 0 1 1 -20 -20 a30 30 0 1 1 30 30" fill="none" stroke="#3a5bd0" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 5" />
        </motion.svg>
      ))}
      {Array.from({ length: 10 }, (_, k) => (
        <motion.span key={k} className="absolute text-[10px]" style={{ left: `${(k * 29 + 7) % 95}%`, top: `${(k * 41 + 9) % 90}%`, color: '#f2c94a' }} animate={{ opacity: [0.35, 0.9, 0.35] }} transition={{ repeat: Infinity, duration: 4 + (k % 3), delay: k * 0.5 }}>✦</motion.span>
      ))}
    </span>
  );
  if (fx === 'gold') return (
    <span className={box}>
      {Array.from({ length: Math.round(14 * dense) }, (_, k) => (
        <span key={k} className="ds-fall ds-spin absolute top-0 h-[6px] w-[4px]" style={{ left: `${(k * 23 + 3) % 98}%`, background: 'linear-gradient(135deg, #fff1b8, #d9a21b 60%, #8a5a10)', borderRadius: 1 , animationDuration: `${9 + (k % 5)}s`, animationDelay: `${-(k * 1.1)}s` }} />
      ))}
      <motion.span className="absolute inset-0" style={{ boxShadow: 'inset 0 0 0 3px rgba(217,162,27,0.7), inset 0 0 22px rgba(217,162,27,0.45)' }} animate={{ opacity: [0.6, 0.9, 0.6] }} transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }} />
    </span>
  );
  if (fx === 'web') return (
    <span className={box}>
      {/* the red string between pins, pulsing as the case connects */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {[[12, 15, 50, 45], [50, 45, 88, 18], [50, 45, 30, 85], [50, 45, 82, 78], [12, 15, 30, 85], [88, 18, 82, 78]].map(([a, b, c, d], k) => (
          <motion.line key={k} x1={a} y1={b} x2={c} y2={d} stroke={accent} strokeWidth="0.7" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 1.6 }} strokeDasharray="4 3" animate={{ strokeDashoffset: [0, -14] }} transition={{ repeat: Infinity, duration: 4 + (k % 3), ease: 'linear' }} opacity={0.7} />
        ))}
      </svg>
      {[[12, 15], [50, 45], [88, 18], [30, 85], [82, 78]].map(([x, y], k) => (
        <motion.span key={k} className="absolute h-2.5 w-2.5 rounded-full" style={{ left: `${x}%`, top: `${y}%`, x: '-50%', y: '-50%', background: 'radial-gradient(circle at 35% 30%, #ff8a80, #d0142c 50%, #6a0008)', boxShadow: '0 2px 3px rgba(0,0,0,0.5)' }} animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 4, delay: k * 0.6, ease: 'easeInOut' }} />
      ))}
    </span>
  );
  if (fx === 'xmas') return (
    <span className={box}>
      {/* a warm glow, a sheen now and then, falling snow crystals, lights along the top, holly and a drift of snow */}
      <span className="ds-glow absolute inset-0" style={{ boxShadow: `inset 0 0 0 2px ${accent}aa, inset 0 0 26px ${accent}55` }} />
      <span className="ds-sheen absolute inset-0" style={{ background: 'linear-gradient(105deg, transparent 38%, rgba(255,240,200,0.35) 50%, transparent 62%)' }} />
      {Array.from({ length: Math.round(12 * dense) + 4 }, (_, k) => (
        <span key={k} className="ds-fall absolute top-0 leading-none text-white" style={{ left: `${(k * 29 + 5) % 96}%`, fontSize: 7 + (k % 3) * 3, opacity: 0.85, textShadow: '0 0 4px rgba(200,230,255,0.9)', animationDuration: `${6 + (k % 5)}s`, animationDelay: `${-(k * 0.9)}s` }}>❄</span>
      ))}
      <svg viewBox="0 0 100 14" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[12%] max-h-6 w-full">
        <path d="M0 2 Q12.5 10 25 4 T50 4 T75 4 T100 4" fill="none" stroke="#1d3a24" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: 8 }, (_, k) => (
        <span key={`b${k}`} className="ds-blink absolute h-[6px] w-[5px] rounded-b-full" style={{ left: `${6 + k * 12.4}%`, top: `${k % 2 ? 6 : 3}%`, maxHeight: 8, background: ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff'][k % 4], boxShadow: `0 0 8px 2px ${['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff'][k % 4]}` , animationDelay: `${k * 0.22}s` }} />
      ))}
      <svg viewBox="0 0 26 22" className="absolute right-[3%] top-[9%] w-[22%] max-w-[46px]" aria-hidden>
        <path d="M13 12 C8 4 2 6 1 9 C4 9 4 12 2 14 C6 15 10 14 13 12 Z" fill="#1f7a3a" stroke="#0d4a21" strokeWidth="0.8" />
        <path d="M13 12 C18 4 24 6 25 9 C22 9 22 12 24 14 C20 15 16 14 13 12 Z" fill="#26914a" stroke="#0d4a21" strokeWidth="0.8" />
        <circle cx="11" cy="14" r="2.6" fill="#d0142c" /><circle cx="15" cy="14.5" r="2.4" fill="#e8323c" /><circle cx="13" cy="11" r="2.2" fill="#b3102a" />
      </svg>
      <svg viewBox="0 0 100 12" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[9%] max-h-5 w-full">
        <path d="M0 12 L0 7 Q6 1 13 6 Q19 2 27 6 Q35 0 44 5 Q52 1 60 6 Q68 0 77 5 Q85 2 92 6 Q97 3 100 6 L100 12 Z" fill="#ffffff" opacity="0.95" />
      </svg>
      {[[18, 30], [72, 58], [40, 76], [86, 34]].map(([x, y], k) => (
        <span key={`s${k}`} className="ds-twinkle absolute text-[11px] leading-none" style={{ left: `${x}%`, top: `${y}%`, color: '#ffe9a8', textShadow: '0 0 6px #ffd24a', animationDelay: `${k * 0.6}s` }}>✦</span>
      ))}
    </span>
  );
  if (fx === 'blueprint') return (
    <span className={box}>
      {/* Moon Heist: the plan of the museum. A dotted route runs from the side door to the vault, the thief's dot
       *  creeps along it, a guard walks the hall with his torch, lasers sweep the vault and the X there pulses. */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <g fill="none" stroke="#eaf4ff" strokeWidth="0.45" opacity="0.4">
          <rect x="6" y="6" width="88" height="88" strokeWidth="0.9" />
          <path d="M38 6 L38 34 M38 44 L38 94 M38 52 L94 52 M38 40 L52 40 M62 40 L94 40" />
          <path d="M60 6 L60 40" strokeWidth="0.9" /><path d="M61.4 6 L61.4 40" />
          <path d="M38 34 A10 10 0 0 1 48 44" strokeDasharray="1 1" /><path d="M6 72 A8 8 0 0 1 14 80" strokeDasharray="1 1" />
          {[18, 26, 70, 82].map((x) => <rect key={x} x={x - 3} y={x < 50 ? 18 : 70} width="6" height="6" />)}
          <circle cx="24" cy="66" r="5" />
        </g>
        {/* lasers in the vault */}
        {[0, 1].map((k) => (
          <line key={k} x1="61.4" y1={10 + k * 14} x2="94" y2="20" stroke="#ff2a4a" strokeWidth="0.4" opacity="0.8">
            <animate attributeName="y2" values={k ? '36;10;36' : '10;36;10'} dur={`${3 + k}s`} repeatCount="indefinite" />
          </line>
        ))}
        {/* the route and the thief creeping along it */}
        <path d="M2 80 L24 80 L24 46 L52 46 L72 24 L78 22" fill="none" stroke="#ff5a6a" strokeWidth="0.8" strokeDasharray="1.6 1.4" opacity="0.85" />
        <circle r="1.6" fill="#ff2a4a" stroke="#ffffff" strokeWidth="0.4">
          <animateMotion dur="9s" repeatCount="indefinite" path="M2 80 L24 80 L24 46 L52 46 L72 24 L78 22" keyPoints="0;1;1" keyTimes="0;0.8;1" calcMode="linear" />
        </circle>
        <g transform="translate(78 22)">
          <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#ff2a4a" strokeWidth="1.1" strokeLinecap="round" />
          <circle r="5" fill="none" stroke="#ff2a4a" strokeWidth="0.5"><animate attributeName="r" values="3;7;3" dur="1.8s" repeatCount="indefinite" /><animate attributeName="opacity" values="1;0;1" dur="1.8s" repeatCount="indefinite" /></circle>
        </g>
        {/* the guard pacing the hall, torch ahead of him */}
        <g>
          <animateTransform attributeName="transform" type="translate" values="44 47;88 47;88 47;44 47;44 47" keyTimes="0;0.42;0.5;0.92;1" dur="10s" repeatCount="indefinite" />
          <g>
            <animateTransform attributeName="transform" type="scale" values="1 1;1 1;-1 1;-1 1;1 1" keyTimes="0;0.45;0.46;0.96;0.97" calcMode="discrete" dur="10s" repeatCount="indefinite" />
            <path d="M1 0 L12 -4 L12 4 Z" fill="#ffe08a" opacity="0.3" />
            <circle r="1.6" fill="#ffe08a" stroke="#1c2a55" strokeWidth="0.3" />
          </g>
        </g>
        {/* a compass rose */}
        <g transform="translate(86 86)" stroke="#eaf4ff" strokeWidth="0.4" fill="none" opacity="0.55">
          <circle r="4" /><path d="M0 -6 L1 0 L0 6 L-1 0 Z M-6 0 L0 -1 L6 0 L0 1 Z" fill="#eaf4ff" fillOpacity="0.4" />
        </g>
      </svg>
    </span>
  );
  if (fx === 'loot') return (
    <span className={box}>
      {/* Moon Heist: the crew's ledger of what they took. Down the margin, the crown, a gem, a gold bar and a sack of
       *  coins are ticked off one by one; a coffee ring, a thumbprint, and the crew's moon seal in wax. */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <circle cx="16" cy="14" r="8" fill="none" stroke="#8a5a2a" strokeWidth="1.2" opacity="0.18" />
        <circle cx="16.6" cy="14.4" r="7" fill="none" stroke="#8a5a2a" strokeWidth="0.4" opacity="0.15" />
        <g opacity="0.14" fill="none" stroke="#3a2a1a" strokeWidth="0.35">
          {[1, 2, 3, 4, 5].map((r) => <ellipse key={r} cx="30" cy="88" rx={r * 0.9} ry={r * 1.2} />)}
        </g>
        {[
          <g key="c"><path d="M-4 2 L-4.6 -3 L-2 -1 L0 -4.6 L2 -1 L4.6 -3 L4 2 Z" fill="#e8c27a" stroke="#6a4410" strokeWidth="0.4" /></g>,
          <g key="g"><path d="M0 -4 L3.2 -0.6 L0 4 L-3.2 -0.6 Z" fill="#9fd8ff" stroke="#2a4a8a" strokeWidth="0.4" /></g>,
          <g key="b"><path d="M-4 2 L-2.6 -2 L2.6 -2 L4 2 Z" fill="#e8c27a" stroke="#6a4410" strokeWidth="0.4" /></g>,
          <g key="s"><path d="M-3.4 3.6 C-5 0 -3 -2.4 -1 -3 L1 -3 C3 -2.4 5 0 3.4 3.6 Z" fill="#c9a26a" stroke="#4a3414" strokeWidth="0.4" /><circle cy="0.6" r="1.2" fill="#e8c27a" /></g>
        ].map((icon, k) => (
          <g key={k} transform={`translate(84 ${18 + k * 18})`}>
            <g transform="scale(1.2)">{icon}</g>
            <rect x="7" y="-3" width="6" height="6" rx="0.6" fill="none" stroke={accent} strokeWidth="0.5" opacity="0.8" />
            <path d="M8 0 L9.6 1.8 L12.6 -2.4" fill="none" stroke="#c81e2e" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8" strokeDashoffset="8">
              <animate attributeName="stroke-dashoffset" values="8;8;0;0;8" keyTimes={`0;${(0.1 + k * 0.18).toFixed(2)};${(0.16 + k * 0.18).toFixed(2)};0.92;1`} dur="9s" repeatCount="indefinite" />
            </path>
          </g>
        ))}
        {/* the wax seal */}
        <g transform="translate(14 84)">
          <path d="M0 -7 C3 -7 4 -5 6 -4 C7 -2 6 0 7 2 C6 5 4 5 2 7 C0 7 -2 6 -4 6 C-6 5 -6 2 -7 0 C-7 -3 -5 -5 -3 -6 C-2 -7 -1 -7 0 -7 Z" fill="#a8182c" />
          <circle r="4.6" fill="none" stroke="#ff8a9a" strokeWidth="0.4" opacity="0.6" />
          <path d="M-1 -3 A3 3 0 1 0 2 2.4 A2.4 2.4 0 1 1 -1 -3 Z" fill="#ffd0d6" opacity="0.8" />
        </g>
      </svg>
    </span>
  );
  if (fx === 'wanted') return (
    <span className={box}>
      {/* Moon Heist: the police poster for the crew. Nails in the corners, WANTED across the top, the reward at the
       *  foot, a torn corner lifting in the wind, a police searchlight sweeping across the paper now and then. */}
      <span className="absolute inset-x-0 top-[3%] text-center font-['Anton'] uppercase leading-none" style={{ color: accent, opacity: 0.55, fontSize: 'clamp(14px, 11cqh, 64px)', letterSpacing: '0.12em' }}>{t('Wanted')}</span>
      <span className="absolute inset-x-0 bottom-[4%] text-center font-['Anton'] uppercase leading-none" style={{ color: accent, opacity: 0.45, fontSize: 'clamp(8px, 5cqh, 30px)', letterSpacing: '0.2em' }}>{t('Reward')} · 1,000,000 🌙</span>
      <span className="ds-sheen absolute inset-0" style={{ background: 'linear-gradient(100deg, transparent 38%, rgba(255,246,200,0.35) 50%, transparent 62%)', animationDuration: '9s' }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {[[4, 4], [96, 4], [4, 96]].map(([x, y], k) => <g key={k}><circle cx={x} cy={y} r="1.6" fill="#6a6f78" /><circle cx={x - 0.4} cy={y - 0.4} r="0.6" fill="#d8dde4" /></g>)}
        {/* the torn corner, lifting */}
        <path d="M100 86 L86 100 L100 100 Z" fill="#2a1a08" opacity="0.5" />
        <path d="M100 86 L86 100 L96 96 Z" fill="#e6cf9c" stroke="#8a6a3a" strokeWidth="0.3">
          <animate attributeName="d" values="M100 86 L86 100 L96 96 Z;M100 86 L86 100 L92 90 Z;M100 86 L86 100 L96 96 Z" dur="3.4s" repeatCount="indefinite" />
        </path>
      </svg>
      {[[10, 30], [88, 46], [20, 76], [70, 18]].map(([x, y], k) => (
        <span key={k} className="ds-fall absolute top-0 h-[3px] w-[3px] rounded-full" style={{ left: `${x}%`, background: '#8a6a3a', opacity: 0.35, animationDuration: `${12 + k * 3}s`, animationDelay: `${-(y / 10)}s` }} />
      ))}
    </span>
  );
  if (fx === 'cartridge') return (
    <span className={box}>
      {/* Arcade 1987: the dossier is a game cartridge. Grip ridges across the top, gold contacts along the foot, an
       *  arrow saying which way it goes in, and a save slot in the corner: the bar fills, SAVING blinks, SAVED. */}
      <span className="ds-sheen absolute inset-0" style={{ background: 'linear-gradient(105deg, transparent 38%, rgba(255,255,255,0.18) 50%, transparent 62%)', animationDuration: '7s' }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x="18" y={2 + k * 1.6} width="64" height="0.7" fill="#000" opacity="0.35" />)}
        <path d="M0 0 H100 V3 L96 6 H4 L0 3 Z" fill="#000" opacity="0.18" />
        {Array.from({ length: 14 }, (_, k) => <rect key={`p${k}`} x={9 + k * 6} y="95" width="3.6" height="5" fill="#e8c46a" stroke="#8a6a1a" strokeWidth="0.2" />)}
      </svg>
      <svg viewBox="0 0 60 26" className="absolute bottom-[8%] left-[4%] w-[38%] max-w-[180px]" aria-hidden>
        <rect x="0.5" y="0.5" width="59" height="25" rx="2" fill="#12052a" stroke={accent} strokeWidth="1" />
        <text x="4" y="8" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="5.4" fill="#5ef2ff">SAVE 01</text>
        <rect x="4" y="11" width="52" height="5" fill="#2a0a4a" />
        <rect x="4" y="11" width="0" height="5" fill={accent}>
          <animate attributeName="width" values="0;52;52;0" keyTimes="0;0.6;0.95;1" dur="5s" repeatCount="indefinite" />
        </rect>
        <text x="4" y="23" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="4.6" fill="#ffe45e">
          <animate attributeName="opacity" values="1;0;1;0;1;1" keyTimes="0;0.15;0.3;0.45;0.6;1" dur="5s" repeatCount="indefinite" calcMode="discrete" />SAVING...
        </text>
        <text x="4" y="23" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="4.6" fill="#46f08a" opacity="0">
          <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.62;0.95" dur="5s" repeatCount="indefinite" calcMode="discrete" />SAVED ✓
        </text>
      </svg>
      <svg viewBox="0 0 14 30" className="absolute right-[3%] top-[34%] w-[7%] max-w-[30px]" aria-hidden>
        <path d="M7 0 L13 8 H9 V20 H5 V8 H1 Z" fill={accent}>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="1.4s" repeatCount="indefinite" />
        </path>
        <path d="M2 24 h2v2h-2z M5 24 h4v2h-4z M10 24 h2v2h-2z M3 27 h8v2h-8z" fill="#5ef2ff" />
      </svg>
    </span>
  );
  if (fx === 'tickets') return (
    <span className={box}>
      {/* Arcade 1987: the case file of a prize counter. A ribbon of tickets feeds out down the right side, the count
       *  climbs in the corner, a stack of tokens sits at the top and one hops now and then. */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs><clipPath id="tk-strip"><rect x="84" y="0" width="14" height="100" /></clipPath></defs>
        <g clipPath="url(#tk-strip)">
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 -12;0 0" dur="1.6s" repeatCount="indefinite" />
            {Array.from({ length: 10 }, (_, k) => (
              <g key={k} transform={`translate(0 ${k * 12})`}>
                <rect x="86" y="0" width="10" height="11.4" fill={accent} />
                <circle cx="86" cy="5.7" r="1.4" fill="#fff0f6" /><circle cx="96" cy="5.7" r="1.4" fill="#fff0f6" />
                <path d="M91 3 L91.7 5 L93.6 5 L92 6.2 L92.6 8.2 L91 7 L89.4 8.2 L90 6.2 L88.4 5 L90.3 5 Z" fill="#ffe45e" />
                <line x1="86" y1="11.7" x2="96" y2="11.7" stroke="#fff0f6" strokeWidth="0.5" strokeDasharray="0.8 0.8" />
              </g>
            ))}
          </g>
        </g>
        <rect x="83" y="0" width="16" height="3" fill="#3a0a2a" />
      </svg>
      <svg viewBox="0 0 40 30" className="absolute left-[4%] top-[4%] w-[16%] max-w-[70px]" aria-hidden>
        {[0, 1, 2].map((k) => <ellipse key={k} cx="16" cy={24 - k * 4} rx="10" ry="3.4" fill="#ffd84a" stroke="#9a6a10" strokeWidth="0.8" />)}
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -8;0 0" keyTimes="0;0.7;0.82;1" dur="3s" repeatCount="indefinite" />
          <ellipse cx="16" cy="12" rx="10" ry="3.4" fill="#ffe98a" stroke="#9a6a10" strokeWidth="0.8" />
          <text x="16" y="13.6" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="4" fill="#9a6a10">1987</text>
        </g>
      </svg>
      <span className="absolute right-[18%] top-[3%] rounded px-1.5 py-0.5 font-mono text-[10px] font-black leading-none" style={{ background: '#3a0a2a', color: '#ffe45e' }}>
        🎟 <TicketCount />
      </span>
    </span>
  );
  if (fx === 'sprite') return (
    <span className={box}>
      {/* Arcade 1987: a sprite sheet on graph paper. In the corner a little pixel moth is drawn cell by cell, row by
       *  row, the cursor moving along; the palette at the foot picks its colours in turn. */}
      <svg viewBox="0 0 40 34" className="absolute right-[4%] top-[4%] w-[30%] max-w-[150px]" shapeRendering="crispEdges" aria-hidden>
        <rect x="0.5" y="0.5" width="39" height="33" fill="none" stroke={accent} strokeWidth="0.6" strokeDasharray="1.4 1" />
        {SPRITE_CELLS.map(([x, y, c], k) => (
          <rect key={k} x={3.8 + x * 3.6} y={4.4 + y * 3.6} width="3.6" height="3.6" fill={c} opacity="0">
            <animate attributeName="opacity" values="0;1;1;0" keyTimes={`0;${((k + 1) / (SPRITE_CELLS.length + 6)).toFixed(3)};0.94;1`} dur="9s" repeatCount="indefinite" calcMode="discrete" />
          </rect>
        ))}
        <path d="M0 0 L0 6 L1.6 4.4 L3 7 L4 6.4 L2.8 4 L5 4 Z" fill="#ffffff" stroke="#1a1a3a" strokeWidth="0.5">
          <animateTransform attributeName="transform" type="translate" values={SPRITE_CELLS.map(([x, y]) => `${5.6 + x * 3.6} ${6.2 + y * 3.6}`).join(';')} keyTimes={SPRITE_CURSOR_TIMES} dur="9s" repeatCount="indefinite" calcMode="discrete" />
        </path>
      </svg>
      <svg viewBox="0 0 54 12" className="absolute bottom-[4%] left-[4%] w-[30%] max-w-[150px]" shapeRendering="crispEdges" aria-hidden>
        {['#ff5ea8', '#5ef2ff', '#ffe45e', '#5a1a8a', '#ffffff'].map((c, k) => <rect key={k} x={1 + k * 10.4} y="2" width="8" height="8" fill={c} stroke="#1a1a3a" strokeWidth="0.5" />)}
        <rect x="0" y="1" width="10" height="10" fill="none" stroke={accent} strokeWidth="1">
          <animate attributeName="x" values="0;10.4;20.8;31.2;41.6" dur="5s" repeatCount="indefinite" calcMode="discrete" />
        </rect>
      </svg>
    </span>
  );
  if (fx === 'lantern') return (
    <span className={box}>
      {/* a warm glow, a sheen now and then, red lanterns hanging along the top and swaying, gold sparks rising */}
      <span className="ds-glow absolute inset-0" style={{ boxShadow: `inset 0 0 0 2px ${accent}aa, inset 0 0 26px rgba(255,140,60,0.45)` }} />
      <span className="ds-sheen absolute inset-0" style={{ background: 'linear-gradient(105deg, transparent 38%, rgba(255,220,150,0.32) 50%, transparent 62%)' }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        {Array.from({ length: Math.round(10 * dense) + 4 }, (_, k) => (
          <circle key={k} cx={(k * 29 + 5) % 96} cy="100" r={k % 3 ? 0.7 : 1.1} fill="#ffd25a">
            <animate attributeName="cy" values="105;-5" dur={`${5 + (k % 4)}s`} begin={`${-(k * 0.8)}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur={`${5 + (k % 4)}s`} begin={`${-(k * 0.8)}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </svg>
      <svg viewBox="0 0 100 30" preserveAspectRatio="xMidYMin meet" className="absolute inset-x-0 top-0 w-full max-h-[22%]" aria-hidden>
        <path d="M0 2 Q50 10 100 2" fill="none" stroke="#5a0a10" strokeWidth="0.6" />
        {[12, 32, 50, 68, 88].map((x, k) => (
          <g key={k} transform={`translate(${x} ${2 + Math.sin((x / 100) * Math.PI) * 6})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-8;8;-8" dur={`${2.2 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
              <circle cy="8" r="7" fill="#ffb03a" opacity="0.25" />
              <rect x="-2.2" y="1.6" width="4.4" height="1.1" fill="#ffd25a" />
              <ellipse cy="8" rx="4.6" ry="4" fill="#d4142c" stroke="#7a0a14" strokeWidth="0.35" />
              <rect x="-2.2" y="12" width="4.4" height="1.1" fill="#ffd25a" />
              <line x1="0" y1="13" x2="0" y2="17" stroke="#ffd25a" strokeWidth="0.6" />
            </g>
          </g>
        ))}
      </svg>
      {[[16, 40], [80, 62], [36, 80], [88, 30]].map(([x, y], k) => (
        <span key={`s${k}`} className="ds-twinkle absolute text-[11px] leading-none" style={{ left: `${x}%`, top: `${y}%`, color: '#ffd25a', textShadow: '0 0 6px #ff9a3a', animationDelay: `${k * 0.6}s` }}>✦</span>
      ))}
    </span>
  );
  if (fx === 'ramadan') return (
    <span className={box}>
      {/* a warm glow, a sheen now and then, a crescent and stars hanging along the top and swaying, gold dust rising */}
      <span className="ds-glow absolute inset-0" style={{ boxShadow: `inset 0 0 0 2px ${accent}aa, inset 0 0 26px rgba(255,200,110,0.35)` }} />
      <span className="ds-sheen absolute inset-0" style={{ background: 'linear-gradient(105deg, transparent 38%, rgba(255,233,168,0.3) 50%, transparent 62%)' }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        {Array.from({ length: Math.round(10 * dense) + 4 }, (_, k) => (
          <circle key={k} cx={(k * 29 + 5) % 96} cy="100" r={k % 3 ? 0.7 : 1.1} fill="#ffd98a">
            <animate attributeName="cy" values="105;-5" dur={`${6 + (k % 4)}s`} begin={`${-(k * 0.8)}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur={`${6 + (k % 4)}s`} begin={`${-(k * 0.8)}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </svg>
      <svg viewBox="0 0 100 30" preserveAspectRatio="xMidYMin meet" className="absolute inset-x-0 top-0 w-full max-h-[24%]" aria-hidden>
        <path d="M0 2 Q50 10 100 2" fill="none" stroke="#3a2a1a" strokeWidth="0.5" />
        {[12, 31, 50, 69, 88].map((x, k) => (
          <g key={k} transform={`translate(${x} ${2 + Math.sin((x / 100) * Math.PI) * 6})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-9;9;-9" dur={`${2.2 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
              <line x1="0" y1="0" x2="0" y2={k === 2 ? 4 : 6} stroke="#c8902a" strokeWidth="0.4" />
              {k === 2
                ? <path d="M0 4 A7 7 0 1 0 0 18 A5.2 6.4 0 1 1 0 4 Z" fill="#ffd98a" stroke="#c8902a" strokeWidth="0.4" transform="rotate(-20 0 11)" />
                : k % 2
                  ? <path d="M0 6 L1 9 L4 9.2 L1.6 11 L2.4 14 L0 12.2 L-2.4 14 L-1.6 11 L-4 9.2 L-1 9 Z" fill="#ffd98a" />
                  : <g><path d="M0 6 L4.4 10.4 L0 14.8 L-4.4 10.4 Z" fill="#8ac84a" stroke="#3a6a1a" strokeWidth="0.35" /><path d="M-2.2 8.2 L2.2 12.6 M2.2 8.2 L-2.2 12.6" stroke="#d8f08a" strokeWidth="0.7" opacity="0.8" /></g>}
            </g>
          </g>
        ))}
      </svg>
      {[[16, 42], [82, 60], [34, 82], [88, 32]].map(([x, y], k) => (
        <span key={`s${k}`} className="ds-twinkle absolute text-[11px] leading-none" style={{ left: `${x}%`, top: `${y}%`, color: '#ffd98a', textShadow: '0 0 6px #ffb45a', animationDelay: `${k * 0.6}s` }}>✦</span>
      ))}
    </span>
  );
  if (fx === 'valentine') return (
    <span className={box}>
      {/* a soft pink glow, a sheen now and then, a string of little hearts swaying along the top, hearts rising */}
      <span className="ds-glow absolute inset-0" style={{ boxShadow: `inset 0 0 0 2px ${accent}99, inset 0 0 24px rgba(255,140,170,0.3)` }} />
      <span className="ds-sheen absolute inset-0" style={{ background: 'linear-gradient(105deg, transparent 38%, rgba(255,220,230,0.3) 50%, transparent 62%)' }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        {Array.from({ length: Math.round(8 * dense) + 4 }, (_, k) => (
          <path key={k} d="M0 2.4 C-3.2 0 -1.6 -2.8 0 -1.1 C1.6 -2.8 3.2 0 0 2.4 Z" fill={k % 3 ? '#ff9ab4' : '#ffffff'} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`${(k * 29 + 5) % 96} 106;${((k * 29 + 5) % 96) + (k % 2 ? 6 : -6)} -6`} dur={`${7 + (k % 4)}s`} begin={`${-(k * 0.9)}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.85;0" dur={`${7 + (k % 4)}s`} begin={`${-(k * 0.9)}s`} repeatCount="indefinite" />
          </path>
        ))}
      </svg>
      <svg viewBox="0 0 100 24" preserveAspectRatio="xMidYMin meet" className="absolute inset-x-0 top-0 w-full max-h-[20%]" aria-hidden>
        <path d="M0 2 Q50 10 100 2" fill="none" stroke="#8a1034" strokeWidth="0.45" />
        {[10, 26, 42, 58, 74, 90].map((x, k) => (
          <g key={k} transform={`translate(${x} ${2 + Math.sin((x / 100) * Math.PI) * 6})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-10;10;-10" dur={`${2 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
              <line x1="0" y1="0" x2="0" y2="3" stroke="#8a1034" strokeWidth="0.4" />
              <path d="M0 10 C-5.6 6 -3.2 1.4 0 4 C3.2 1.4 5.6 6 0 10 Z" fill={k % 2 ? '#ff9ab4' : '#d6164a'} stroke="#7a0824" strokeWidth="0.3" />
            </g>
          </g>
        ))}
      </svg>
    </span>
  );
  if (fx === 'rain') return (
    <span className={box}>
      {Array.from({ length: Math.round(22 * dense) }, (_, k) => (
        <span key={k} className="ds-rain absolute top-0 w-px" style={{ left: `${(k * 17 + 3) % 99}%`, height: 14 + (k % 4) * 6, background: 'linear-gradient(180deg, transparent, rgba(200,220,255,0.55))', animationDuration: `${0.9 + (k % 5) * 0.15}s`, animationDelay: `${-(k * 0.13)}s` }} />
      ))}
      {/* the street lamp outside flickers */}
      <motion.span className="absolute right-[-10%] top-[-20%] h-[60%] w-[60%] rounded-full" style={{ background: `radial-gradient(circle, ${accent}55, transparent 70%)` }} animate={{ opacity: [0.85, 0.65, 0.85] }} transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut' }} />
    </span>
  );
  return null;
}

/** A Ramadan paper skin's own drawing, laid over its corners so the page stays readable.
 *  sahur (Sahur watch): a crescent and stars at the top, an alarm clock at 3:30 ringing in the corner.
 *  arabesque (Arabesque ink): a gold double border with an eight-point rosette turning in every corner.
 *  journal (Ramadan journal): ketupat washi tape, a green ribbon bookmark with a crescent charm, a mosque sticker. */
export function DocArt({ art, still }: { art?: DocArtKind; still?: boolean }) {
  if (!art) return null;
  const pos = 'pointer-events-none absolute overflow-visible';
  if (art === 'admirer') return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {/* Secret Admirer: an anonymous letter clipped to the folder, its red wax seal pulsing, a rose laid across the
          corner and a heart-shaped fingerprint, the only clue, glowing under a UV light that sweeps past */}
      <svg viewBox="0 0 40 30" className={`${pos} right-[5%] top-[6%] w-[34%] max-w-[96px]`} style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.4))', transform: 'rotate(6deg)' }}>
        <rect x="2" y="4" width="36" height="24" rx="1" fill="#fff6f2" stroke="#d6a0ac" strokeWidth="0.5" />
        <path d="M2 4 L20 17 L38 4" fill="none" stroke="#d6a0ac" strokeWidth="0.7" />
        <path d="M27 0 L27 9 Q27 11 25 11 L25 3" fill="none" stroke="#9aa0a8" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="20" cy="17" r="4.4" fill="#b80c3a" stroke="#7a0824" strokeWidth="0.5">{!still && <animate attributeName="r" values="4.4;4.9;4.4" dur="2.4s" repeatCount="indefinite" />}</circle>
        <path d="M20 19.4 C17.6 17.6 18.8 15.4 20 16.6 C21.2 15.4 22.4 17.6 20 19.4 Z" fill="#ff8aa8" />
        <text x="7" y="25.4" fontFamily="'Permanent Marker', cursive" fontSize="3.4" fill="#8a1034">from ???</text>
      </svg>
      <svg viewBox="0 0 40 40" className={`${pos} bottom-[5%] left-[5%] w-[26%] max-w-[72px]`}>
        {[3, 5.4, 7.8, 10.2].map((r, k) => <path key={k} d={`M20 ${22 + r * 0.9} C${20 - r * 1.4} ${22 - r * 0.1} ${20 - r * 0.7} ${22 - r * 1.2} 20 ${22 - r * 0.45} C${20 + r * 0.7} ${22 - r * 1.2} ${20 + r * 1.4} ${22 - r * 0.1} 20 ${22 + r * 0.9} Z`} fill="none" stroke="#ff8aa8" strokeWidth="0.9" strokeDasharray={k % 2 ? '2 1' : '3 1.2'} opacity="0.7">{!still && <animate attributeName="opacity" values="0.25;0.95;0.25" dur="3.6s" begin={`${k * 0.15}s`} repeatCount="indefinite" />}</path>)}
      </svg>
      <svg viewBox="0 0 60 20" className={`${pos} bottom-[6%] right-[2%] w-[40%] max-w-[110px]`} style={{ transform: 'rotate(-18deg)', filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.4))' }}>
        <path d="M4 12 Q24 8 50 10" stroke="#3a7a2a" strokeWidth="1.3" fill="none" />
        <path d="M22 9.6 q3 -5 7 -4 q-2 4 -7 4 M34 10 q3 4 7 3 q-3 -4 -7 -3" fill="#5aa83a" />
        <g transform="translate(52 10)"><path d="M-5 1 Q-6 -5 0 -6 Q6 -5 5 1 Q0 4 -5 1 Z" fill="#d6164a" stroke="#7a0824" strokeWidth="0.5" /><path d="M-2.4 -1 Q0 -5 2.4 -1" stroke="#7a0824" strokeWidth="0.6" fill="none" /></g>
      </svg>
      {!still && <span className="ds-sheen absolute inset-0" style={{ background: 'linear-gradient(100deg, transparent 40%, rgba(170,120,255,0.18) 50%, transparent 60%)', animationDuration: '6s' }} />}
    </span>
  );
  if (art === 'rosesketch') return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {/* Rose Sketch: a rose drawn in graphite on the top corner with one petal coloured in red, a pencil drawing a
          heart line along the bottom that fills itself in and fades, and smudges of pink chalk */}
      <svg viewBox="0 0 40 40" className={`${pos} right-[4%] top-[4%] w-[30%] max-w-[84px]`}>
        <g fill="none" stroke="#4a3a3a" strokeWidth="0.7" strokeLinecap="round">
          <path d="M20 12 C14 12 12 18 16 21 C12 24 16 30 21 28 C26 30 29 24 25 21 C29 18 26 12 20 12 Z" />
          <path d="M18 16 C16 19 19 22 21 20 C24 18 22 14 19 15" />
          <path d="M20 28 Q19 34 21 39 M21 33 q4 -3 7 -2 q-3 3 -7 2" />
        </g>
        <path d="M20 12 C14 12 12 18 16 21 C18 18 19 15 20 12 Z" fill="#d6164a" opacity="0.6">{!still && <animate attributeName="opacity" values="0.35;0.75;0.35" dur="3.4s" repeatCount="indefinite" />}</path>
        {[[8, 30], [12, 34], [6, 22]].map(([x, y], k) => <path key={k} d={`M${x} ${y} l6 -4`} stroke="#8a7a7a" strokeWidth="0.4" opacity="0.6" />)}
      </svg>
      <svg viewBox="0 0 100 24" className={`${pos} bottom-[4%] left-[6%] w-[88%]`}>
        <path d="M6 14 Q18 4 28 14 T50 14 C50 8 44 6 42 10 C40 6 34 8 34 14 C34 20 42 22 42 22 C42 22 50 20 50 14 T72 14 Q84 4 94 14" fill="none" stroke="#3a2a2a" strokeWidth="0.9" strokeLinecap="round" strokeDasharray="190" strokeDashoffset={still ? 0 : 190}>
          {!still && <animate attributeName="stroke-dashoffset" values="190;0;0;190" keyTimes="0;0.45;0.85;1" dur="7s" repeatCount="indefinite" />}
        </path>
        <path d="M42 22 C34 20 34 14 34 14 C34 8 40 6 42 10 C44 6 50 8 50 14 C50 20 42 22 42 22 Z" fill="#d6164a" opacity={still ? 0.45 : 0}>{!still && <animate attributeName="opacity" values="0;0;0.55;0.55;0" keyTimes="0;0.45;0.55;0.85;1" dur="7s" repeatCount="indefinite" />}</path>
        {!still && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="6 14;28 14;50 14;72 14;94 14;94 14" keyTimes="0;0.11;0.23;0.34;0.45;1" dur="7s" repeatCount="indefinite" />
            <g transform="rotate(-35)"><rect x="-1.4" y="-16" width="2.8" height="13" fill="#ffcf3a" stroke="#8a6a10" strokeWidth="0.3" /><path d="M-1.4 -3 L0 0 L1.4 -3 Z" fill="#e8c8a0" /><path d="M-0.4 -1 L0 0 L0.4 -1 Z" fill="#3a2a2a" /><rect x="-1.4" y="-18" width="2.8" height="2" fill="#ff9ab4" /></g>
          </g>
        )}
      </svg>
      <span className="absolute left-[6%] top-[10%] h-[10%] w-[22%] rounded-full opacity-40" style={{ background: 'radial-gradient(circle, #ff9ab4, transparent 70%)' }} />
    </span>
  );
  if (art === 'lovenotes') return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {/* Love Notes: heart washi tape across the corner, a pink ribbon bookmark with a heart lock charm swinging, a
          pressed rose and a folded note with a doodled heart that beats */}
      <span className="absolute -left-[4%] top-[4%] h-[9%] min-h-[8px] w-[34%] -rotate-[14deg] opacity-90" style={{ background: 'radial-gradient(circle at 6px 50%, #d6164a 2.4px, transparent 3px) 0 0 / 12px 100%, #ffc0d0', boxShadow: '0 1px 2px rgba(0,0,0,0.25)' }} />
      <svg viewBox="0 0 20 60" className={`${pos} -top-[2%] right-[10%] w-[12%] max-w-[30px]`}>
        <path d="M5 0 L15 0 L15 40 L10 35 L5 40 Z" fill="#ff8aa8" stroke="#b83a62" strokeWidth="0.6" />
        <path d="M7 0 L7 37 M13 0 L13 37" stroke="#ffe6ee" strokeWidth="0.5" opacity="0.9" />
        <g>
          {!still && <animateTransform attributeName="transform" type="rotate" values="-14 10 36;14 10 36;-14 10 36" dur="2.6s" repeatCount="indefinite" />}
          <line x1="10" y1="36" x2="10" y2="43" stroke="#c8902a" strokeWidth="0.7" />
          <path d="M7.6 45 V43 A2.4 2.4 0 0 1 12.4 43 V45" fill="none" stroke="#c8902a" strokeWidth="0.8" />
          <path d="M10 56 C4 51 6.4 45.4 10 48 C13.6 45.4 16 51 10 56 Z" fill="#ffd27a" stroke="#a8701a" strokeWidth="0.5" />
        </g>
      </svg>
      <svg viewBox="0 0 40 34" className={`${pos} bottom-[5%] left-[22%] w-[30%] max-w-[84px] rotate-[-6deg]`} style={{ filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.3))' }}>
        <path d="M2 6 L30 2 L34 26 L6 30 Z" fill="#fffaf2" stroke="#e8c8c8" strokeWidth="0.5" />
        <path d="M8 10 L26 7.6 M8.6 14 L24 12 M9.2 18 L20 16.6" stroke="#d6a0ac" strokeWidth="0.6" />
        <g transform="translate(24 21)">
          <g>{!still && <animateTransform attributeName="transform" type="scale" values="1;1.25;1;1.18;1;1" keyTimes="0;0.1;0.2;0.3;0.4;1" dur="1.8s" repeatCount="indefinite" />}
            <path d="M0 3.4 C-4.6 0 -2.4 -4 0 -1.6 C2.4 -4 4.6 0 0 3.4 Z" fill="none" stroke="#d6164a" strokeWidth="0.9" />
          </g>
        </g>
        <g transform="translate(36 8) rotate(30)"><path d="M0 0 Q-1 8 1 14" stroke="#6a8a4a" strokeWidth="0.8" fill="none" /><ellipse cx="0" cy="-2" rx="3.4" ry="3" fill="#c8506a" opacity="0.8" /><ellipse cx="0.6" cy="-2.4" rx="1.6" ry="1.4" fill="#a8304a" opacity="0.8" /></g>
      </svg>
    </span>
  );
  if (art === 'sahur') return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      <svg viewBox="0 0 40 24" className={`${pos} right-[4%] top-[5%] w-[30%]`}>
        <path d="M30 2 A9 9 0 1 0 30 20 A7 8 0 1 1 30 2 Z" fill="#ffd98a" transform="rotate(-20 30 11)" />
        {[[8, 6, 1.6], [16, 14, 1.1], [4, 18, 0.9], [20, 4, 0.8]].map(([x, y, r], k) => (
          <circle key={k} cx={x} cy={y} r={r} fill="#fff4dc">{!still && <animate attributeName="opacity" values="0.3;1;0.3" dur={`${1.8 + k * 0.5}s`} repeatCount="indefinite" />}</circle>
        ))}
      </svg>
      <svg viewBox="0 0 40 40" className={`${pos} bottom-[4%] right-[4%] w-[26%]`} style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.45))' }}>
        <g>
          {!still && <animateTransform attributeName="transform" type="rotate" values="0 20 22;0 20 22;-7 20 22;7 20 22;-7 20 22;7 20 22;0 20 22;0 20 22" keyTimes="0;0.6;0.65;0.7;0.75;0.8;0.85;1" dur="3.6s" repeatCount="indefinite" />}
          <circle cx="11" cy="9" r="5" fill="#ffd98a" stroke="#8a5a10" strokeWidth="0.8" />
          <circle cx="29" cy="9" r="5" fill="#ffd98a" stroke="#8a5a10" strokeWidth="0.8" />
          <path d="M14 7 L20 4 L26 7" fill="none" stroke="#8a5a10" strokeWidth="1.2" />
          <path d="M12 35 L9 39 M28 35 L31 39" stroke="#8a5a10" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="20" cy="22" r="13" fill="#2a8a6a" stroke="#ffd98a" strokeWidth="1.4" />
          <circle cx="20" cy="22" r="10.4" fill="#fff4dc" />
          {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return <circle key={k} cx={20 + Math.sin(a) * 8.6} cy={22 - Math.cos(a) * 8.6} r={k % 3 ? 0.5 : 0.9} fill="#0f3d30" />; })}
          <path d="M20 22 L25.2 23.4" stroke="#0f3d30" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M20 22 L20 29.4" stroke="#0f3d30" strokeWidth="0.9" strokeLinecap="round" />
          <circle cx="20" cy="22" r="1.1" fill="#c8902a" />
        </g>
        {!still && [0, 1].map((k) => (
          <path key={k} d={k ? 'M35 6 q3 2 2 6 M37 3 q5 3 3 10' : 'M5 6 q-3 2 -2 6 M3 3 q-5 3 -3 10'} fill="none" stroke="#ffd98a" strokeWidth="0.9" strokeLinecap="round" opacity="0">
            <animate attributeName="opacity" values="0;0;1;0;1;0;0" keyTimes="0;0.6;0.66;0.72;0.78;0.86;1" dur="3.6s" repeatCount="indefinite" />
          </path>
        ))}
      </svg>
    </span>
  );
  if (art === 'arabesque') return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      <span className="absolute inset-[3%] rounded-[2px]" style={{ border: '1.5px solid rgba(184,134,42,0.75)', boxShadow: 'inset 0 0 0 3px transparent, inset 0 0 0 4px rgba(42,138,106,0.45)' }} />
      {[['left-0 top-0', 0], ['right-0 top-0', 90], ['right-0 bottom-0', 180], ['left-0 bottom-0', 270]].map(([p, r], k) => (
        <svg key={k} viewBox="-20 -20 40 40" className={`${pos} ${p} w-[24%] max-w-[64px]`} style={{ transform: `rotate(${r}deg)` }}>
          <g>
            {!still && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="40s" repeatCount="indefinite" />}
            {Array.from({ length: 8 }, (_, j) => <ellipse key={j} cx="0" cy="-10" rx="3" ry="7" fill={j % 2 ? '#2a8a6a' : '#e8c27a'} opacity="0.85" transform={`rotate(${j * 45})`} />)}
            <rect x="-6" y="-6" width="12" height="12" fill="#fffaf0" stroke="#b8862a" strokeWidth="0.9" />
            <rect x="-6" y="-6" width="12" height="12" fill="#fffaf0" stroke="#b8862a" strokeWidth="0.9" transform="rotate(45)" />
            <circle r="3.4" fill="#2a8a6a" stroke="#b8862a" strokeWidth="0.6" />
            <circle r="1.2" fill="#ffd98a" />
          </g>
        </svg>
      ))}
    </span>
  );
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {/* ketupat washi tape */}
      <span className="absolute -left-[4%] top-[4%] h-[9%] min-h-[8px] w-[34%] -rotate-[14deg] opacity-90" style={{ background: 'repeating-linear-gradient(45deg, rgba(138,200,74,0.9) 0 4px, rgba(216,240,138,0.9) 4px 6px), #8ac84a', boxShadow: '0 1px 2px rgba(0,0,0,0.3)' }} />
      {/* the ribbon bookmark and its crescent charm */}
      <svg viewBox="0 0 20 60" className={`${pos} -top-[2%] right-[10%] w-[12%] max-w-[30px]`}>
        <path d="M5 0 L15 0 L15 40 L10 35 L5 40 Z" fill="#1f6a56" stroke="#0f3d30" strokeWidth="0.6" />
        <path d="M7 0 L7 37 M13 0 L13 37" stroke="#ffd98a" strokeWidth="0.5" opacity="0.8" />
        <g>
          {!still && <animateTransform attributeName="transform" type="rotate" values="-14 10 36;14 10 36;-14 10 36" dur="2.6s" repeatCount="indefinite" />}
          <line x1="10" y1="36" x2="10" y2="44" stroke="#c8902a" strokeWidth="0.7" />
          <path d="M10 44 A5.4 5.4 0 1 0 10 55 A4 4.8 0 1 1 10 44 Z" fill="#ffd98a" stroke="#a8701a" strokeWidth="0.5" transform="rotate(-20 10 49.5)" />
        </g>
      </svg>
      {/* a mosque sticker */}
      <svg viewBox="0 0 40 34" className={`${pos} bottom-[5%] left-[22%] w-[30%] max-w-[84px] rotate-[-6deg]`} style={{ filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.35))' }}>
        <path d="M3 32 L3 18 L8 18 L8 32 Z M32 32 L32 18 L37 18 L37 32 Z M9 32 L9 20 C9 10 31 10 31 20 L31 32 Z" fill="#fff" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
        <path d="M3 32 L3 18 L8 18 L8 32 Z M32 32 L32 18 L37 18 L37 32 Z" fill="#2a8a6a" />
        <path d="M2.4 18 L5.5 12 L8.6 18 Z M31.4 18 L34.5 12 L37.6 18 Z" fill="#ffd98a" />
        <path d="M9 32 L9 20 C9 10 31 10 31 20 L31 32 Z" fill="#1f6a56" />
        <path d="M14 32 L14 25 A6 6 0 0 1 26 25 L26 32 Z" fill="#ffd98a">{!still && <animate attributeName="opacity" values="0.6;1;0.6" dur="2.4s" repeatCount="indefinite" />}</path>
        <path d="M20 5 A2.6 2.6 0 1 0 20 10.2 A2 2.2 0 1 1 20 5 Z" fill="#ffd98a" />
      </svg>
    </span>
  );
}

/** Style for a surface wearing a paper skin. */
export const docStyle = (d?: DocSkin, fallback?: CSSProperties): CSSProperties => (d ? { background: d.bg, color: d.ink } : fallback ?? {});

/** A small picture of a paper skin: a folder, a sketch pad, or a notebook. */
export function MiniDoc({ def, size, cons }: { def: FrameDef; size: number; cons?: number }) {
  const d = def.doc!;
  const slot = slotOf(def);
  const w = Math.round(size * 0.78);
  const h = Math.round(size * 0.92);
  const th = consTheme(def);
  if (slot === 'dossier') return (
    <div data-skin={size} className="relative" style={{ width: w, height: h, transform: 'rotate(-3deg)' }}>
      <div className="absolute left-[10%] top-0 h-[12%] w-[40%] rounded-t-[4px]" style={{ background: d.edge ?? d.accent }} />
      <div className="absolute inset-x-0 bottom-0 top-[9%] overflow-hidden rounded-[3px_6px_6px_6px] shadow-[0_6px_10px_-4px_rgba(0,0,0,0.8)]" style={{ background: d.bg }}>
        <DocFx fx={d.fx} accent={d.accent} dense={0.5} art={d.art} />
        <div className="absolute left-1/2 top-[42%] whitespace-nowrap border-2 px-1 font-['Anton'] uppercase leading-tight" style={{ transform: 'translate(-50%,-50%) rotate(-8deg)', borderColor: d.accent, color: d.accent, fontSize: Math.max(7, size * 0.11) }}>{d.art === 'sahur' ? 'Sahur' : d.art === 'admirer' ? 'Be mine' : 'Top secret'}</div>
        <div className="absolute inset-x-[14%] bottom-[18%] space-y-[3px]">{[0, 1].map((k) => <div key={k} className="h-[2px] rounded-full" style={{ background: d.ink, opacity: 0.35, width: k ? '60%' : '100%' }} />)}</div>
      </div>
      <ConsAura level={cons ?? consOf(def.id)} size={w} round={false} color={th.color} charm={th.charm} />
    </div>
  );
  if (slot === 'sketchbook') return (
    <div data-skin={size} className="relative" style={{ width: w, height: h, transform: 'rotate(2deg)' }}>
      <div className="absolute inset-0 overflow-hidden rounded-[3px] shadow-[0_6px_10px_-4px_rgba(0,0,0,0.8)]" style={{ background: d.bg, boxShadow: `0 0 0 3px ${d.edge ?? '#3a2f27'}, 0 6px 10px -4px rgba(0,0,0,0.8)` }}>
        <DocFx fx={d.fx} accent={d.accent} dense={0.5} art={d.art} />
        {d.art !== 'arabesque' && d.art !== 'rosesketch' && <svg viewBox="0 0 60 60" className="absolute inset-[18%]"><path d="M8 40 C 16 18, 26 52, 34 26 S 50 30, 54 14" fill="none" stroke={d.ink} strokeWidth="3" strokeLinecap="round" /><circle cx="44" cy="42" r="6" fill="none" stroke={d.accent} strokeWidth="2.5" /></svg>}
      </div>
      <div className="absolute -top-[5px] left-1/2 h-[9px] w-[36%] -translate-x-1/2 rounded-[2px] bg-gradient-to-b from-[#c9cdd2] to-[#7d838a]" />
      <ConsAura level={cons ?? consOf(def.id)} size={w} round={false} color={th.color} charm={th.charm} />
    </div>
  );
  return (
    <div data-skin={size} className="relative" style={{ width: w, height: h, transform: 'rotate(-2deg)' }}>
      <div className="absolute inset-0 overflow-hidden rounded-[2px_6px_6px_2px] shadow-[0_6px_10px_-4px_rgba(0,0,0,0.8)]" style={{ background: d.bg }}>
        <div className="absolute inset-0" style={{ backgroundImage: `repeating-linear-gradient(180deg, transparent 0 ${Math.max(5, size / 9)}px, ${d.line ?? 'rgba(60,110,170,0.25)'} ${Math.max(5, size / 9)}px ${Math.max(5, size / 9) + 1}px)` }} />
        <div className="absolute inset-y-0 left-[18%] w-px" style={{ background: d.accent, opacity: 0.6 }} />
        <DocFx fx={d.fx} accent={d.accent} dense={0.5} art={d.art} />
        <div className="absolute left-[26%] right-[10%] top-[22%] space-y-[5px]">{[0, 1, 2].map((k) => <div key={k} className="h-[2px] rounded-full" style={{ background: d.ink, opacity: 0.55, width: `${90 - k * 22}%` }} />)}</div>
      </div>
      <div className="absolute inset-y-[6%] -left-[3px] flex flex-col justify-between">{Array.from({ length: 5 }, (_, k) => <span key={k} className="h-[4px] w-[7px] rounded-full bg-gradient-to-r from-[#8a8f96] to-[#e3e6ea]" />)}</div>
      <ConsAura level={cons ?? consOf(def.id)} size={w} round={false} color={th.color} charm={th.charm} />
    </div>
  );
}
