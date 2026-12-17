import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { SkinFx } from './Skins';
import { ConsAura } from './ConsAura';
import { consOf, consTheme, slotOf } from '../lib/cosmetics';
import { useCalm } from '../lib/motion';
import type { DocFx as DocFxKind, DocSkin, FrameDef } from '../lib/cosmetics';

/* Paper skins for the newer games: the Cold Case folder, the Sketch Artist sheet, the Case of the Day notebook.
 * Every skin is a surface plus, for the rarer ones, a moving effect drawn over it. */

const CIPHER = '0123456789ABCDEF§¶†‡$£€¥#'.split('');

/** The moving layer of a paper skin. Sits inside a `relative overflow-hidden` box, never takes clicks. */
export function DocFx({ fx, accent, dense = 1 }: { fx?: DocFxKind; accent: string; dense?: number }) {
  const calm = useCalm();
  if (!fx || calm) return null;
  if (fx === 'sheen' || fx === 'snow' || fx === 'pulse' || fx === 'stars') return <SkinFx fx={fx} color={accent} />;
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
  if (fx === 'regal') return (
    <span className={box}>
      {/* Sovereign: a moon glowing at the top, a gilt border with light running round it, gold and moonlight rising */}
      <span className="ds-glow absolute inset-0" style={{ background: 'radial-gradient(60% 34% at 50% 0%, rgba(255,242,196,0.45), transparent 70%)', boxShadow: 'inset 0 0 0 2px rgba(232,194,122,0.9), inset 0 0 0 4px rgba(10,16,48,0.6), inset 0 0 0 5px rgba(159,216,255,0.55), inset 0 0 30px rgba(232,194,122,0.45)' }} />
      <span className="ds-sheen absolute inset-0" style={{ background: 'linear-gradient(105deg, transparent 36%, rgba(255,246,220,0.45) 48%, rgba(159,216,255,0.3) 54%, transparent 64%)' }} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        {Array.from({ length: Math.round(12 * dense) + 4 }, (_, k) => (
          <circle key={k} cx={(k * 31 + 5) % 96} cy="100" r={k % 3 ? 0.6 : 1.1} fill={k % 3 ? '#fff2c4' : '#9fd8ff'}>
            <animate attributeName="cy" values="105;-5" dur={`${5 + (k % 4)}s`} begin={`${-(k * 0.8)}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur={`${5 + (k % 4)}s`} begin={`${-(k * 0.8)}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {[[4, 4, 1, 1], [96, 4, -1, 1], [4, 96, 1, -1], [96, 96, -1, -1]].map(([x, y, sx, sy], k) => (
          <path key={`c${k}`} d="M0 10 L0 0 L10 0 M2.5 7 L2.5 2.5 L7 2.5" transform={`translate(${x} ${y}) scale(${sx} ${sy})`} fill="none" stroke="#e8c27a" strokeWidth="0.7" />
        ))}
      </svg>
      {[[14, 22], [82, 40], [30, 70], [70, 86], [90, 16]].map(([x, y], k) => (
        <span key={`s${k}`} className="ds-twinkle absolute text-[11px] leading-none" style={{ left: `${x}%`, top: `${y}%`, color: k % 2 ? '#9fd8ff' : '#fff2c4', textShadow: '0 0 8px #e8c27a', animationDelay: `${k * 0.5}s` }}>✦</span>
      ))}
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
        <DocFx fx={d.fx} accent={d.accent} dense={0.5} />
        <div className="absolute left-1/2 top-[42%] whitespace-nowrap border-2 px-1 font-['Anton'] uppercase leading-tight" style={{ transform: 'translate(-50%,-50%) rotate(-8deg)', borderColor: d.accent, color: d.accent, fontSize: Math.max(7, size * 0.11) }}>Top secret</div>
        <div className="absolute inset-x-[14%] bottom-[18%] space-y-[3px]">{[0, 1].map((k) => <div key={k} className="h-[2px] rounded-full" style={{ background: d.ink, opacity: 0.35, width: k ? '60%' : '100%' }} />)}</div>
      </div>
      <ConsAura level={cons ?? consOf(def.id)} size={w} round={false} color={th.color} charm={th.charm} />
    </div>
  );
  if (slot === 'sketchbook') return (
    <div data-skin={size} className="relative" style={{ width: w, height: h, transform: 'rotate(2deg)' }}>
      <div className="absolute inset-0 overflow-hidden rounded-[3px] shadow-[0_6px_10px_-4px_rgba(0,0,0,0.8)]" style={{ background: d.bg, boxShadow: `0 0 0 3px ${d.edge ?? '#3a2f27'}, 0 6px 10px -4px rgba(0,0,0,0.8)` }}>
        <DocFx fx={d.fx} accent={d.accent} dense={0.5} />
        <svg viewBox="0 0 60 60" className="absolute inset-[18%]"><path d="M8 40 C 16 18, 26 52, 34 26 S 50 30, 54 14" fill="none" stroke={d.ink} strokeWidth="3" strokeLinecap="round" /><circle cx="44" cy="42" r="6" fill="none" stroke={d.accent} strokeWidth="2.5" /></svg>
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
        <DocFx fx={d.fx} accent={d.accent} dense={0.5} />
        <div className="absolute left-[26%] right-[10%] top-[22%] space-y-[5px]">{[0, 1, 2].map((k) => <div key={k} className="h-[2px] rounded-full" style={{ background: d.ink, opacity: 0.55, width: `${90 - k * 22}%` }} />)}</div>
      </div>
      <div className="absolute inset-y-[6%] -left-[3px] flex flex-col justify-between">{Array.from({ length: 5 }, (_, k) => <span key={k} className="h-[4px] w-[7px] rounded-full bg-gradient-to-r from-[#8a8f96] to-[#e3e6ea]" />)}</div>
      <ConsAura level={cons ?? consOf(def.id)} size={w} round={false} color={th.color} charm={th.charm} />
    </div>
  );
}
