import { PuddlePolaroid, RainGlassPolaroid, UmbrellaPolaroid, WarmCupPolaroid } from './RainPolaroids';
import { ConsAura } from './ConsAura';
import { consOf, consTheme } from '../lib/cosmetics';
import { Charm } from './ConsAura';
import { useId } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import type { CardSkin, FrameDef, PolSkin } from '../lib/cosmetics';
import { usePrefs } from '../lib/prefs';
import { t } from '../lib/i18n';

/* Skins for the two games: the sealed back of the Mafia role card, and the Undercover polaroid. */

/** Moving light / stars / embers drawn over a skin. */
export function SkinFx({ fx, color = '#fff' }: { fx?: string; color?: string }) {
  if (!fx || fx === 'absolute') return null;
  if (fx === 'snow') return (
    <span className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 18 }, (_, k) => <span key={k} className="skin-snow" style={{ left: `${(k * 53 + 5) % 100}%`, width: 2 + (k % 3), height: 2 + (k % 3), animationDelay: `${-((k * 0.61) % 5)}s`, animationDuration: `${4 + (k % 5) * 0.8}s` }} />)}
    </span>
  );
  if (fx === 'waves') return (
    <span className="pointer-events-none absolute inset-x-0 bottom-0 top-[60%] overflow-hidden">
      {Array.from({ length: 7 }, (_, k) => <span key={k} className="skin-wave" style={{ top: `${10 + k * 13}%`, left: `${(k * 29) % 70}%`, width: `${18 + (k % 3) * 10}%`, animationDelay: `${k * 0.45}s` }} />)}
    </span>
  );
  if (fx === 'sheen') return <span className="skin-sheen pointer-events-none absolute inset-0" />;
  if (fx === 'pulse') return <span className="skin-pulse pointer-events-none absolute inset-0" style={{ boxShadow: `inset 0 0 18px ${color}` }} />;
  const n = fx === 'stars' ? 22 : 14;
  return (
    <span className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: n }, (_, k) => (
        <span
          key={k}
          className={fx === 'stars' ? 'skin-star' : 'skin-ember'}
          style={{ left: `${(k * 41 + 7) % 100}%`, top: fx === 'stars' ? `${(k * 67 + 11) % 100}%` : undefined, animationDelay: `${(k * 0.37) % 3}s`, animationDuration: fx === 'stars' ? `${2 + (k % 4) * 0.6}s` : `${2.4 + (k % 5) * 0.5}s`, background: fx === 'stars' ? color : undefined }}
        />
      ))}
    </span>
  );
}

/** The curved four-point sparkle (same shape as the wish star). */
export function Sparkle({ size, color, ghost = true }: { size: number; color: string; ghost?: boolean }) {
  const d = 'M50 0 C53.5 36 64 46.5 100 50 C64 53.5 53.5 64 50 100 C46.5 64 36 53.5 0 50 C36 46.5 46.5 36 50 0 Z';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden style={{ overflow: 'visible', filter: `drop-shadow(0 0 ${size * 0.08}px ${color})` }}>
      {ghost && <path d={d} transform="rotate(45 50 50) translate(50 50) scale(0.6) translate(-50 -50)" fill="#ffd6de" opacity="0.8" />}
      <path d={d} fill={color} />
    </svg>
  );
}

/** The sealed back of a role card, dressed in a skin. Fills its parent. */
export function CardBack({ skin, footer, pulse, compact, cons = 0 }: { skin: CardSkin; footer?: ReactNode; pulse?: boolean; compact?: boolean; cons?: number }) {
  return (
    <>
      <CardFace skin={skin} footer={footer} pulse={pulse} compact={compact} />
      {cons > 0 && <CardCons level={cons} color={skin.fx === 'xmas' ? '#ffd24a' : skin.edge} compact={compact} xmas={skin.fx === 'xmas'} />}
    </>
  );
}

/**
 * Constellation effects on a role card, stronger than on frames because the card is big and alone on screen:
 *  C1 a bright star orbits the emblem, the emblem glows
 *  C2 stardust rises up the whole card, the edge starts to glow
 *  C3 sparkles pulse in the four corners, a second star and a turning ring join the orbit
 *  C4 a light runs round the border, the six-star pattern turns behind the emblem
 *  C5 the whole card breathes with light from inside
 *  C6 six stars crown the emblem, a sheen sweeps the card and gold motes drift across it
 */
function CardCons({ level, color, compact, xmas }: { level: number; color: string; compact?: boolean; xmas?: boolean }) {
  // the Silent Night card: little trees instead of sparkles, and fairy lights round the border from C4
  const Spark = ({ size }: { size: number }) => (xmas ? <Charm kind="tree" color={color} size={size} /> : <Sparkle size={size} color={color} />);
  const k = compact ? 0.42 : 1;
  const orbits = level >= 6 ? 6 : level >= 3 ? 2 : 1;
  const ring = compact ? 40 : 150; // orbit diameter round the emblem
  return (
    <span className="card-face pointer-events-none absolute inset-0 overflow-hidden">
      {/* a dark pool behind the emblem so the light reads on any pattern */}
      <span className="absolute left-1/2 top-[45%] rounded-full" style={{ width: ring * 1.7, height: ring * 1.7, transform: 'translate(-50%, -50%)', background: 'radial-gradient(circle, rgba(0,0,0,0.55), rgba(0,0,0,0.25) 45%, transparent 70%)' }} />
      {/* emblem halo */}
      <span className="cons-breathe absolute left-1/2 top-[45%] rounded-full" style={{ width: ring * 1.15, height: ring * 1.15, transform: 'translate(-50%, -50%)', background: `radial-gradient(circle, ${color}cc, ${color}44 40%, transparent 70%)`, animationDuration: '2.2s' }} />
      {level >= 5 && <span className="cons-breathe absolute inset-0" style={{ boxShadow: `inset 0 0 ${50 * k}px ${color}, inset 0 0 ${110 * k}px ${color}88` }} />}
      {level >= 2 && <span className="cons-breathe absolute inset-0" style={{ boxShadow: `inset 0 0 0 ${Math.max(1.5, 3 * k)}px ${color}, inset 0 0 ${26 * k}px ${color}`, animationDuration: '3.2s' }} />}
      {level >= 4 && !xmas && <span className="cons-border absolute inset-0" style={{ ['--cc' as string]: color, padding: Math.max(2, 4 * k) }} />}
      {level >= 4 && xmas && Array.from({ length: compact ? 12 : 24 }, (_, i) => { const f = i / (compact ? 12 : 24); const e = f * 4, q = Math.floor(e), r = e - q; const [x, y] = q === 0 ? [r * 100, 2] : q === 1 ? [98, r * 100] : q === 2 ? [100 - r * 100, 98] : [2, 100 - r * 100]; const c = ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff'][i % 4]; return <span key={`l${i}`} className="cons-pop absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: 6 * k + 2, height: 8 * k + 2, transform: 'translate(-50%, -50%)', background: c, boxShadow: `0 0 ${12 * k + 3}px ${c}`, animationDelay: `${f * 2}s`, animationDuration: '2s' }} />; })}
      {level >= 2 && Array.from({ length: compact ? 9 : 22 }, (_, i) => (
        <span key={i} className="cons-rise absolute rounded-full" style={{ left: `${(i * 41 + 9) % 94 + 3}%`, width: (3 + (i % 3) * 1.5) * k + 1, height: (3 + (i % 3) * 1.5) * k + 1, background: i % 3 ? '#fff' : color, boxShadow: `0 0 ${10 * k}px ${color}, 0 0 ${3 * k}px #fff`, animationDelay: `${-((i * 0.47) % 4)}s`, animationDuration: `${3 + (i % 4) * 0.6}s` }} />
      ))}
      {level >= 3 && [[11, 9], [89, 9], [11, 91], [89, 91]].map(([x, y], i) => (
        <span key={i} className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}><span className="cons-pop block" style={{ animationDelay: `${i * 0.4}s` }}><Spark size={compact ? 11 : 30} /></span></span>
      ))}
      {level >= 3 && <span className="cons-ring absolute left-1/2 top-[45%] rounded-full" style={{ width: ring * 1.3, height: ring * 1.3, marginLeft: -ring * 0.65, marginTop: -ring * 0.65, border: `${compact ? 1 : 2}px dashed ${color}`, boxShadow: `0 0 ${10 * k}px ${color}` }} />}
      {level >= 4 && (
        <svg className="cons-pattern absolute left-1/2 top-[45%]" width={ring * 1.6} height={ring * 1.6} viewBox="0 0 100 100" style={{ marginLeft: -ring * 0.8, marginTop: -ring * 0.8, overflow: 'visible' }}>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
            const b = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2;
            return (
              <g key={i}>
                <line x1={50 + Math.cos(a) * 48} y1={50 + Math.sin(a) * 48} x2={50 + Math.cos(b) * 48} y2={50 + Math.sin(b) * 48} stroke={color} strokeWidth="1.2" opacity="0.9" style={{ filter: `drop-shadow(0 0 2px ${color})` }} />
                <circle cx={50 + Math.cos(a) * 48} cy={50 + Math.sin(a) * 48} r="3" fill="#fff" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
              </g>
            );
          })}
        </svg>
      )}
      {/* stars in orbit round the emblem */}
      {Array.from({ length: orbits }, (_, i) => {
        const dur = level >= 6 ? 8 : 4.5 + i * 1.5;
        return (
          <span key={`o${i}`} className="cons-orbit absolute left-1/2 top-[45%]" style={{ width: ring, height: ring, marginLeft: -ring / 2, marginTop: -ring / 2, animationDuration: `${dur}s`, animationDelay: `${-(i / orbits) * dur}s` }}>
            <span className="absolute left-1/2 top-0" style={{ transform: 'translate(-50%, -50%)' }}><Spark size={compact ? 12 : 30} /></span>
          </span>
        );
      })}
      {level >= 6 && (
        <>
          <span className="cons-sheen absolute inset-0" />
          {xmas && Array.from({ length: compact ? 8 : 20 }, (_, i) => <span key={`sn${i}`} className="skin-snow" style={{ left: `${(i * 37 + 4) % 97}%`, width: 3 + (i % 3) * k * 2, height: 3 + (i % 3) * k * 2, animationDelay: `${-((i * 0.6) % 5)}s`, animationDuration: `${4 + (i % 4) * 0.7}s` }} />)}
          {Array.from({ length: compact ? 6 : 14 }, (_, i) => <span key={`g${i}`} className="cons-drift absolute rounded-full" style={{ top: `${(i * 29 + 7) % 92}%`, width: 4 * k + 1, height: 4 * k + 1, background: '#ffe08a', boxShadow: '0 0 10px #ffe08a', animationDelay: `${-i * 0.9}s` }} />)}
        </>
      )}
    </span>
  );
}

function CardFace({ skin, footer, pulse, compact }: { skin: CardSkin; footer?: ReactNode; pulse?: boolean; compact?: boolean }) {
  const box = compact ? 26 : 96;
  if (skin.fx === 'absolute') return <AbsoluteBack skin={skin} footer={footer} compact={compact} />;
  if (skin.fx === 'xmas') return <SceneBack skin={skin} footer={footer} compact={compact} title="Silent Night" tag="Legendary" font="Georgia, 'Times New Roman', serif"><SilentNightScene /></SceneBack>;
  if (skin.fx === 'contract') return <SceneBack skin={skin} footer={footer} compact={compact} title="Bloody Contract" font="Georgia, 'Times New Roman', serif"><ContractScene /></SceneBack>;
  if (skin.fx === 'revolver') return <SceneBack skin={skin} footer={footer} compact={compact} title="Velvet Revolver" tag="Legendary" font="Georgia, 'Times New Roman', serif"><RevolverScene /></SceneBack>;
  const scene = SCENES[skin.fx ?? ''];
  if (scene) return <SceneBack skin={skin} footer={footer} compact={compact} title={scene.title} tag={scene.tag} font={scene.cute ? "'Fredoka', 'Nunito', ui-rounded, system-ui, sans-serif" : "Georgia, 'Times New Roman', serif"}>{scene.el}</SceneBack>;
  if (skin.fx === 'math' || skin.fx === 'time') return (
    <SceneBack skin={skin} footer={footer} compact={compact} title={skin.fx === 'math' ? 'Math Professor' : 'Sign of Time'} font={skin.fx === 'math' ? "'Permanent Marker', cursive" : "Georgia, 'Times New Roman', serif"}>
      {skin.fx === 'math' ? <ChalkScene /> : <ClockScene />}
    </SceneBack>
  );
  return (
    <div className="card-face absolute inset-0 flex flex-col overflow-hidden" style={{ background: skin.back, border: `${compact ? 1 : 2}px solid ${skin.edge}`, boxShadow: '0 20px 40px -18px rgb(0 0 0 / 0.9)', color: skin.ink }}>
      {!compact && (
        <div className="relative z-[1] flex items-center justify-between px-3 py-2 text-[10px] font-bold tracking-[0.2em]" style={{ borderBottom: `1px solid ${skin.edge}66` }}>
          <span>{t('SUBJECT FILE')}</span>
          <span>{t('EYES ONLY')}</span>
        </div>
      )}
      <div className="relative flex flex-1 flex-col items-center justify-center">
        <SkinFx fx={skin.fx} color={skin.ink} />
        <div className={`relative flex items-center justify-center ${pulse ? 'pulse-ring' : ''}`} style={{ width: box, height: box, border: `1px solid ${skin.edge}`, background: 'rgba(0,0,0,0.25)', color: skin.ink }}>
          {skin.emblem === 'star4' ? <Sparkle size={compact ? 16 : 62} color={skin.ink} /> : skin.emblem === 'sun' ? <Icon name="sun" size={compact ? 14 : 50} strokeWidth={1.5} /> : <Icon name={skin.emblem} size={compact ? 14 : 50} strokeWidth={1.3} />}
        </div>
        {!compact && <div className="absolute left-1/2 top-[64%] -translate-x-1/2 -rotate-12 border-2 px-3 py-1 font-display text-2xl uppercase tracking-widest opacity-90" style={{ borderColor: skin.stamp, color: skin.stamp }}>{t('Classified')}</div>}
      </div>
      {footer && <div className="relative z-[1] px-3 py-3 text-center text-[11px] font-bold uppercase tracking-[0.25em]" style={{ borderTop: `1px solid ${skin.edge}66` }}>{footer}</div>}
    </div>
  );
}

/**
 * The Mythical card "The Absolute": a red curved star turning on an eased curve, a counter-turning
 * ghost, a breathing halo, a slow dashed ring, three sparks in orbit and a twinkling sky.
 */
function AbsoluteBack({ skin, footer, compact }: { skin: CardSkin; footer?: ReactNode; compact?: boolean }) {
  const star = compact ? 34 : 120;
  return (
    <div className="card-face absolute inset-0 flex flex-col overflow-hidden" style={{ background: skin.back, border: `${compact ? 1 : 2}px solid ${skin.edge}`, boxShadow: `0 20px 40px -18px #000, inset 0 0 ${compact ? 10 : 30}px rgba(240,90,110,0.35)`, color: skin.ink }}>
      <span className="skin-drift pointer-events-none absolute inset-0 opacity-60" style={{ background: 'radial-gradient(40% 30% at 20% 20%, rgba(240,90,110,0.35), transparent 70%), radial-gradient(35% 25% at 80% 75%, rgba(255,160,180,0.25), transparent 70%)', backgroundSize: '200% 200%' }} />
      <SkinFx fx="stars" color="#ffd0d8" />
      {!compact && (
        <div className="relative z-[1] flex items-center justify-between px-3 py-2 font-serif text-[11px] italic tracking-[0.15em]" style={{ borderBottom: `1px solid ${skin.edge}55` }}>
          <span>{t('Subject file')}</span>
          <span>✦ {t('Mythical')}</span>
        </div>
      )}
      <div className="relative flex flex-1 flex-col items-center justify-center">
        <span className="skin-breathe pointer-events-none absolute rounded-full" style={{ width: star * 1.7, height: star * 1.7, background: 'radial-gradient(circle, rgba(240,90,110,0.55), rgba(240,90,110,0.12) 45%, transparent 70%)' }} />
        <span className="skin-orbit pointer-events-none absolute rounded-full" style={{ width: star * 1.45, height: star * 1.45, border: `1px dashed ${skin.edge}99` }} />
        <span className="skin-orbit-fast pointer-events-none absolute" style={{ width: star * 1.45, height: star * 1.45 }}>
          {[0, 120, 240].map((a) => (
            <span key={a} className="absolute left-1/2 top-1/2" style={{ transform: `rotate(${a}deg) translateY(-${star * 0.72}px) translate(-50%, -50%)` }}><Sparkle size={compact ? 6 : 16} color="#ffd0d8" ghost={false} /></span>
          ))}
        </span>
        <span className="skin-curve-rev pointer-events-none absolute opacity-70"><Sparkle size={star * 0.8} color="#ffb3c0" ghost={false} /></span>
        <span className="skin-curve relative"><Sparkle size={star} color="#f05a6e" /></span>
        {!compact && <div className="absolute bottom-6 font-serif text-[22px] italic tracking-wide" style={{ color: '#ffd0d8', textShadow: '0 0 14px rgba(240,90,110,0.9)' }}>{t('The Absolute')}</div>}
      </div>
      {footer && <div className="relative z-[1] px-3 py-3 text-center text-[11px] font-bold uppercase tracking-[0.25em]" style={{ borderTop: `1px solid ${skin.edge}55` }}>{footer}</div>}
    </div>
  );
}

/** A Mythical card whose whole face is an animated SVG scene, framed like the other cards. */
function SceneBack({ skin, footer, compact, title, font, tag = 'Mythical', children }: { skin: CardSkin; footer?: ReactNode; compact?: boolean; title: string; font: string; tag?: string; children: ReactNode }) {
  return (
    <div className="card-face absolute inset-0 flex flex-col overflow-hidden" style={{ background: skin.back, border: `${compact ? 1 : 2}px solid ${skin.edge}`, boxShadow: `0 20px 40px -18px #000, inset 0 0 ${compact ? 8 : 26}px rgba(0,0,0,0.6)`, color: skin.ink }}>
      {!compact && (
        <div className="relative z-[1] flex items-center justify-between px-3 py-2 text-[11px] tracking-[0.12em]" style={{ borderBottom: `1px solid ${skin.edge}55`, fontFamily: font }}>
          <span>{t('Subject file')}</span>
          <span>✦ {t(tag)}</span>
        </div>
      )}
      <div className="relative min-h-0 flex-1">
        <svg viewBox="0 0 140 170" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" aria-hidden>{children}</svg>
        {!compact && <div className="absolute inset-x-0 bottom-2 text-center text-[20px]" style={{ fontFamily: font, color: skin.ink, textShadow: `0 0 12px ${skin.edge}` }}>{t(title)}</div>}
      </div>
      {footer && <div className="relative z-[1] px-3 py-3 text-center text-[11px] font-bold uppercase tracking-[0.25em]" style={{ borderTop: `1px solid ${skin.edge}55` }}>{footer}</div>}
    </div>
  );
}

/** Chalkboard: equations written out line by line, a compass drawing a circle, a golden spiral, a glowing π. */
function ChalkScene() {
  const lines = ['e^(iπ) + 1 = 0', 'a² + b² = c²', 'Σ 1/n² = π²/6', 'φ = (1 + √5) / 2', '∫ e^(-x²) dx = √π'];
  const chalk = '#f1efe4';
  const dur = 10;
  return (
    <g fontFamily="'Permanent Marker', cursive" fill={chalk}>
      <defs>
        {lines.map((_, i) => (
          <clipPath key={i} id={`chalk-${i}`}>
            <rect x="6" y={10 + i * 13} height="13" width="0">
              <animate attributeName="width" values="0;0;130;130;0" keyTimes={`0;${(i * 0.12).toFixed(2)};${(i * 0.12 + 0.14).toFixed(2)};0.92;1`} dur={`${dur}s`} repeatCount="indefinite" />
            </rect>
          </clipPath>
        ))}
        <filter id="chalk-glow"><feGaussianBlur stdDeviation="1.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {lines.map((l, i) => <text key={i} x={i % 2 ? 14 : 8} y={20 + i * 13} fontSize="8.5" opacity="0.85" clipPath={`url(#chalk-${i})`}>{l}</text>)}
      {/* compass drawing a circle */}
      <g transform="translate(98 112)" opacity="0.8">
        <circle r="20" fill="none" stroke={chalk} strokeWidth="0.9" strokeDasharray="126" strokeDashoffset="126">
          <animate attributeName="stroke-dashoffset" values="126;0;0;126" keyTimes="0;0.6;0.9;1" dur="5s" repeatCount="indefinite" />
        </circle>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-90;270;270;-90" keyTimes="0;0.6;0.9;1" dur="5s" repeatCount="indefinite" />
          <line x1="0" y1="0" x2="20" y2="0" stroke="#c9a46a" strokeWidth="1.6" strokeLinecap="round" />
          <circle r="2" fill="#c9a46a" />
        </g>
      </g>
      {/* golden spiral */}
      <path d="M38 118 a3 3 0 0 1 3 3 a5 5 0 0 1 -5 5 a8 8 0 0 1 -8 -8 a13 13 0 0 1 13 -13 a21 21 0 0 1 21 21" fill="none" stroke="#c9a46a" strokeWidth="1" strokeDasharray="110" strokeDashoffset="110" opacity="0.85">
        <animate attributeName="stroke-dashoffset" values="110;0;0;110" keyTimes="0;0.5;0.85;1" dur="7s" repeatCount="indefinite" />
      </path>
      {/* triangle with the right angle marked */}
      <path d="M12 150 L40 150 L12 128 Z M12 145 L17 145 L17 150" fill="none" stroke={chalk} strokeWidth="0.8" opacity="0.6" />
      <text x="70" y="98" fontSize="34" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" filter="url(#chalk-glow)">π
        <animate attributeName="opacity" values="0.6;1;0.6" dur="3s" repeatCount="indefinite" />
      </text>
      {Array.from({ length: 10 }, (_, k) => (
        <circle key={k} cx={10 + ((k * 37) % 120)} cy={150} r="0.7" opacity="0.7">
          <animate attributeName="cy" values="160;20" dur={`${5 + (k % 4)}s`} begin={`-${k * 0.7}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.7;0" dur={`${5 + (k % 4)}s`} begin={`-${k * 0.7}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

/** Silent Night: a snowy village under the aurora, a tree whose lights chase round it, a sleigh crossing the moon,
 *  windows glowing, chimney smoke, presents under the tree and snow falling over it all. */
function SilentNightScene() {
  const garland = [[62, 74], [76, 80], [58, 92], [82, 98], [54, 112], [86, 118]];
  const bulbs = Array.from({ length: 16 }, (_, i) => {
    const row = Math.floor(i / 4);
    const y = 76 + row * 14 + (i % 4) * 2.2;
    const half = 8 + row * 7.5;
    return { x: 70 - half + ((i % 4) / 3) * half * 2, y, c: ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff'][i % 4] };
  });
  return (
    <g>
      <defs>
        <linearGradient id="sn-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060a24" /><stop offset="0.6" stopColor="#0f2148" /><stop offset="1" stopColor="#1c3a6a" /></linearGradient>
        <linearGradient id="sn-aur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3cf0c0" stopOpacity="0" /><stop offset="0.35" stopColor="#3cf0c0" stopOpacity="0.55" /><stop offset="0.7" stopColor="#8a6aff" stopOpacity="0.45" /><stop offset="1" stopColor="#8a6aff" stopOpacity="0" /></linearGradient>
        <radialGradient id="sn-moon" cx="40%" cy="40%" r="60%"><stop offset="0" stopColor="#fffbe6" /><stop offset="1" stopColor="#f2dc9a" /></radialGradient>
        <radialGradient id="sn-glow"><stop offset="0" stopColor="#ffe9a8" stopOpacity="0.55" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <linearGradient id="sn-tree" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2fae5e" /><stop offset="1" stopColor="#0d5a2c" /></linearGradient>
        <filter id="sn-blur"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#sn-sky)" />
      {/* the aurora */}
      <path d="M-10 40 C20 20 50 46 80 28 C105 14 125 30 150 20 L150 34 C125 44 105 28 80 42 C50 60 20 34 -10 54 Z" fill="url(#sn-aur)" filter="url(#sn-blur)">
        <animate attributeName="d" dur="9s" repeatCount="indefinite" values="M-10 40 C20 20 50 46 80 28 C105 14 125 30 150 20 L150 34 C125 44 105 28 80 42 C50 60 20 34 -10 54 Z;M-10 34 C20 36 50 22 80 36 C105 46 125 18 150 28 L150 42 C125 32 105 60 80 50 C50 36 20 50 -10 48 Z;M-10 40 C20 20 50 46 80 28 C105 14 125 30 150 20 L150 34 C125 44 105 28 80 42 C50 60 20 34 -10 54 Z" />
      </path>
      {/* stars */}
      {Array.from({ length: 22 }, (_, k) => <circle key={k} cx={(k * 37 + 5) % 140} cy={(k * 23 + 4) % 70} r={k % 5 ? 0.6 : 1.1} fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur={`${1.6 + (k % 4) * 0.7}s`} begin={`${k * 0.21}s`} repeatCount="indefinite" /></circle>)}
      {/* the moon, and the sleigh crossing it */}
      <circle cx="104" cy="30" r="26" fill="url(#sn-glow)" />
      <circle cx="104" cy="30" r="14" fill="url(#sn-moon)" />
      <circle cx="99" cy="26" r="2.4" fill="#e6cf86" opacity="0.6" /><circle cx="108" cy="34" r="1.6" fill="#e6cf86" opacity="0.6" />
      <g fill="#0a1030">
        <animateTransform attributeName="transform" type="translate" values="-60 18;40 -2;160 10;160 10" keyTimes="0;0.45;0.8;1" dur="9s" repeatCount="indefinite" />
        <path d="M0 0 L12 0 Q16 0 16 -4 L16 -7 L5 -7 Q1 -7 0 -3 Z M-2 3 L16 3 Q19 3 19 0" stroke="#0a1030" strokeWidth="0.8" />
        <circle cx="6" cy="-9.4" r="2.2" />
        {[0, 1, 2].map((k) => <g key={k} transform={`translate(${24 + k * 10} -3)`}><ellipse rx="3.6" ry="1.8" /><path d="M2.6 -0.6 L4.6 -3.6 L5.6 -3.2 L4.2 -0.2 Z M4.6 -3.6 L4 -6 M5 -4 L6.6 -5.6" stroke="#0a1030" strokeWidth="0.6" /><path d="M-2.4 1 L-3.6 3.4 M2 1 L3 3.4" stroke="#0a1030" strokeWidth="0.7" /></g>)}
        <path d="M18 -2 L52 -3" stroke="#0a1030" strokeWidth="0.4" />
      </g>
      {/* far hills, houses with glowing windows and chimney smoke */}
      <path d="M-10 112 C20 98 40 104 70 100 C100 96 120 104 150 98 L150 180 L-10 180 Z" fill="#c9dcf2" />
      {[[16, 104, 1], [118, 102, 0.9]].map(([x, y, sc], k) => (
        <g key={k} transform={`translate(${x} ${y}) scale(${sc})`}>
          <rect x="-11" y="-12" width="22" height="14" fill="#3a2a40" />
          <path d="M-14 -11 L0 -22 L14 -11 Z" fill="#f4fbff" />
          <rect x="5" y="-22" width="4" height="7" fill="#3a2a40" />
          <rect x="-7" y="-8" width="5" height="5" fill="#ffd27a"><animate attributeName="opacity" values="1;0.65;1;0.9;1" dur={`${3 + k}s`} repeatCount="indefinite" /></rect>
          <rect x="2" y="-8" width="5" height="5" fill="#ffb84a"><animate attributeName="opacity" values="0.8;1;0.7;1" dur={`${2.4 + k}s`} repeatCount="indefinite" /></rect>
          {[0, 1].map((j) => <circle key={j} cx="7" cy="-24" r="2" fill="#dfe8f2" opacity="0"><animate attributeName="cy" values="-24;-44" dur="3.4s" begin={`${j * 1.7}s`} repeatCount="indefinite" /><animate attributeName="r" values="1.6;4" dur="3.4s" begin={`${j * 1.7}s`} repeatCount="indefinite" /><animate attributeName="opacity" values="0;0.7;0" dur="3.4s" begin={`${j * 1.7}s`} repeatCount="indefinite" /></circle>)}
        </g>
      ))}
      <path d="M-10 128 C30 116 50 124 70 122 C95 120 115 128 150 120 L150 180 L-10 180 Z" fill="#f4fbff" />
      {/* the tree, its glow breathing */}
      <circle cx="70" cy="100" r="40" fill="url(#sn-glow)"><animate attributeName="opacity" values="0.5;1;0.5" dur="3s" repeatCount="indefinite" /></circle>
      <rect x="66.5" y="128" width="7" height="8" fill="#5a3214" />
      <path d="M70 60 L84 84 L78 84 L92 104 L84 104 L98 128 L42 128 L56 104 L48 104 L62 84 L56 84 Z" fill="url(#sn-tree)" stroke="#0a3f1f" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M56 84 L84 84 M48 104 L92 104" stroke="#f4fbff" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      <polyline points={garland.map((p) => p.join(' ')).join(' ')} fill="none" stroke="#e0b23a" strokeWidth="1" strokeDasharray="2 1.4">
        <animate attributeName="stroke-dashoffset" values="0;-6.8" dur="1s" repeatCount="indefinite" />
      </polyline>
      {bulbs.map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={b.y} r="3" fill={b.c} opacity="0.3"><animate attributeName="opacity" values="0.05;0.6;0.05" dur="2s" begin={`${(i / bulbs.length) * 2}s`} repeatCount="indefinite" /></circle>
          <circle cx={b.x} cy={b.y} r="1.4" fill={b.c}><animate attributeName="opacity" values="0.4;1;0.4" dur="2s" begin={`${(i / bulbs.length) * 2}s`} repeatCount="indefinite" /></circle>
        </g>
      ))}
      {/* the star on top */}
      <g transform="translate(70 58)">
        <g opacity="0.8"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="12s" repeatCount="indefinite" />{Array.from({ length: 8 }, (_, k) => <path key={k} d="M-1 0 L0 -16 L1 0 Z" fill="#fff3b8" transform={`rotate(${k * 45})`} opacity={k % 2 ? 0.45 : 0.9} />)}</g>
        <path d="M0 -7 L2 -2 L7 -2 L3 1.2 L4.5 6.4 L0 3.3 L-4.5 6.4 L-3 1.2 L-7 -2 L-2 -2 Z" fill="#ffd24a" stroke="#a87512" strokeWidth="0.5"><animate attributeName="opacity" values="0.8;1;0.8" dur="1.4s" repeatCount="indefinite" /></path>
      </g>
      {/* presents under the tree */}
      {[[50, 132, '#d0142c', '#ffd24a'], [88, 133, '#2a6fd6', '#fff'], [62, 136, '#ffd24a', '#1f7a3a'], [79, 137, '#8a4dff', '#ffd24a']].map(([x, y, c, r], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <rect x="-5" y="-6" width="10" height="8" rx="0.8" fill={c as string} stroke="rgba(0,0,0,0.3)" strokeWidth="0.4" />
          <rect x="-0.8" y="-6" width="1.6" height="8" fill={r as string} />
          <path d="M0 -6 C-3 -10 -6 -7 -0.6 -6 Z M0 -6 C3 -10 6 -7 0.6 -6 Z" fill={r as string} />
        </g>
      ))}
      {/* snow falling */}
      {Array.from({ length: 18 }, (_, k) => (
        <circle key={k} cx={(k * 31 + 3) % 140} cy="-5" r={0.7 + (k % 3) * 0.35} fill="#fff">
          <animate attributeName="cy" values="-5;175" dur={`${5 + (k % 5)}s`} begin={`-${k * 0.6}s`} repeatCount="indefinite" />
          <animate attributeName="cx" values={`${(k * 31 + 3) % 140};${((k * 31 + 3) % 140) + 6};${((k * 31 + 3) % 140) - 3}`} dur={`${5 + (k % 5)}s`} begin={`-${k * 0.6}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

function gearPath(teeth: number, r: number, depth: number) {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : r - depth;
    pts.push(`${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

/** An astronomical clock: gears turning behind, Roman numerals, a ticking second hand, planets on an outer ring. */
/** Bloody Contract (Mythical, limited): an old contract on yellowed paper. A signature writes itself in blood,
 *  a drop runs off its last stroke, and the red wax seal beats like a heart, cracking now and then. */
function ContractScene() {
  const ink = '#2a1408';
  const blood = '#b3001b';
  return (
    <g>
      {/* paper grain and a burnt corner */}
      <rect x="6" y="6" width="128" height="158" fill="none" stroke="#7a4a1a" strokeWidth="0.6" strokeDasharray="2 2" opacity="0.5" />
      <path d="M134 6 L134 30 Q120 22 110 6 Z" fill="#3a1a08" opacity="0.55" />
      <text x="70" y="24" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" fontStyle="italic" fill={ink} letterSpacing="1.5">Omertà</text>
      <line x1="40" y1="29" x2="100" y2="29" stroke={ink} strokeWidth="0.5" />
      <text x="70" y="38" textAnchor="middle" fontFamily="Georgia, serif" fontSize="4.6" fill={ink} letterSpacing="1.2" opacity="0.8">CONTRACT OF SILENCE</text>
      {/* the clauses: lines of faded handwriting */}
      {Array.from({ length: 8 }, (_, i) => <line key={i} x1="18" y1={50 + i * 8} x2={i % 3 === 2 ? 92 : 122} y2={50 + i * 8} stroke={ink} strokeWidth="1.1" strokeDasharray={`${3 + (i % 3)} 1.6 ${6 - (i % 2)} 1.4`} opacity="0.35" />)}
      <text x="18" y="124" fontFamily="Georgia, serif" fontSize="4.4" fill={ink} opacity="0.75">Signed, sealed and sworn:</text>
      <line x1="18" y1="142" x2="92" y2="142" stroke={ink} strokeWidth="0.5" />
      {/* the signature, written in blood again and again */}
      <path d="M20 139 C 26 126, 30 146, 36 134 S 44 128, 46 138 C 48 144, 54 128, 60 136 S 70 142, 74 132 C 78 126, 82 140, 88 134" fill="none" stroke={blood} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="160" strokeDashoffset="160">
        <animate attributeName="stroke-dashoffset" values="160;0;0;160" keyTimes="0;0.35;0.85;1" dur="7s" repeatCount="indefinite" />
      </path>
      {/* a drop runs off the last stroke */}
      <circle cx="88" cy="136" r="1.3" fill={blood} opacity="0">
        <animate attributeName="cy" values="136;136;152" keyTimes="0;0.4;0.75" dur="7s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.38;0.42;0.75;0.8" dur="7s" repeatCount="indefinite" />
      </circle>
      {/* the wax seal: it beats, and a crack opens across it */}
      <g transform="translate(112 136)">
        <circle r="15" fill={blood} opacity="0.25">
          <animate attributeName="r" values="15;19;15" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.3;0;0.3" dur="1.6s" repeatCount="indefinite" />
        </circle>
        <path d="M0 -14 C 6 -15, 12 -10, 13 -4 C 16 2, 12 10, 6 13 C 0 16, -8 14, -12 8 C -16 2, -13 -8, -7 -12 C -5 -14, -2 -14, 0 -14 Z" fill="#9a0016" stroke="#5a000c" strokeWidth="0.8">
          <animateTransform attributeName="transform" type="scale" values="1;1.06;1;1.04;1" dur="1.6s" repeatCount="indefinite" />
        </path>
        <circle r="9" fill="none" stroke="#ff6a7a" strokeWidth="0.6" opacity="0.6" />
        <path d="M-6 4 h12 M-5 4 l2 -8 q1 -2 3 -1 l1 1 1 -1 q2 -1 3 1 l2 8" fill="none" stroke="#ffb3bd" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-3 -13 L-1 -6 L-4 0 L1 6 L-1 13" fill="none" stroke="#ffd0d8" strokeWidth="0.6" opacity="0">
          <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.7;0.75;1" dur="5s" repeatCount="indefinite" />
        </path>
      </g>
    </g>
  );
}

/** Velvet Revolver (Legendary, limited): black tufted velvet, an engraved gold revolver whose cylinder turns,
 *  and a gleam that runs along the barrel. */
function RevolverScene() {
  const gold = '#e9c46a';
  return (
    <g>
      <defs>
        <pattern id="velvet-tuft" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45 70 85)">
          <rect width="20" height="20" fill="none" />
          <path d="M0 0 L20 0 M0 0 L0 20" stroke="#000" strokeWidth="1.2" opacity="0.55" />
          <circle cx="0" cy="0" r="1.4" fill={gold} opacity="0.55" />
        </pattern>
        <linearGradient id="rv-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1c4" /><stop offset="0.45" stopColor={gold} /><stop offset="1" stopColor="#8a6220" /></linearGradient>
        <linearGradient id="rv-gleam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id="rv-clip"><path d="M22 72 H118 V84 H74 L70 90 H52 L48 112 Q47 120 38 120 H30 Q24 120 26 112 L32 88 Q26 86 22 80 Z" /></clipPath>
      </defs>
      <rect width="140" height="170" fill="url(#velvet-tuft)" />
      <g transform="translate(0 -6)">
        {/* barrel, frame and grip */}
        <path d="M22 72 H118 V84 H74 L70 90 H52 L48 112 Q47 120 38 120 H30 Q24 120 26 112 L32 88 Q26 86 22 80 Z" fill="url(#rv-gold)" stroke="#5a3c10" strokeWidth="0.8" />
        <path d="M60 90 Q62 100 56 102" fill="none" stroke="#5a3c10" strokeWidth="1.2" />
        {/* engraving */}
        <path d="M80 76 q4 -3 8 0 t8 0 t8 0 t8 0" fill="none" stroke="#7a5418" strokeWidth="0.6" />
        <path d="M33 100 q3 4 0 8 M37 98 q3 5 0 10" fill="none" stroke="#7a5418" strokeWidth="0.6" />
        {/* the cylinder turns */}
        <g transform="translate(60 80)">
          <circle r="10" fill="#c99a3e" stroke="#5a3c10" strokeWidth="0.8" />
          <g><animateTransform attributeName="transform" type="rotate" values="0;0;60;60" keyTimes="0;0.7;0.8;1" dur="2.4s" repeatCount="indefinite" />
            {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 5.6} cy={Math.sin(a) * 5.6} r="1.9" fill="#3a2508" />; })}
          </g>
        </g>
        {/* a gleam runs along the gun */}
        <g clipPath="url(#rv-clip)">
          <rect x="-40" y="60" width="30" height="70" fill="url(#rv-gleam)" transform="skewX(-20)">
            <animate attributeName="x" values="-40;-40;150" keyTimes="0;0.6;1" dur="3.6s" repeatCount="indefinite" />
          </rect>
        </g>
      </g>
      {/* a single rose petal on the velvet */}
      <path d="M100 128 q8 -6 12 2 q-4 8 -12 -2z" fill="#a0001a" opacity="0.85" />
    </g>
  );
}

/* ---------------------------------------------------------------- Blood Oath, more */

/** Cigar Lounge (Legendary): a leather armchair glow, a cigar whose ember breathes, smoke curling up, a whiskey glass. */
function CigarScene() {
  return (
    <g>
      <rect width="140" height="170" fill="url(#cg-wood)" opacity="0.0" />
      <defs><radialGradient id="cg-lamp" cx="0.5" cy="0.3" r="0.7"><stop offset="0" stopColor="#ffb86a" stopOpacity="0.35" /><stop offset="1" stopColor="#ffb86a" stopOpacity="0" /></radialGradient></defs>
      <rect width="140" height="170" fill="url(#cg-lamp)" />
      {/* smoke */}
      {[0, 1, 2].map((k) => (
        <path key={k} d="M74 92 C 66 80, 82 70, 74 58 C 68 48, 80 38, 72 26" fill="none" stroke="#e8ddd0" strokeWidth="2.2" strokeLinecap="round" opacity="0">
          <animate attributeName="opacity" values="0;0.45;0" dur="4s" begin={`${k * 1.3}s`} repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values="0 6;0 -10" dur="4s" begin={`${k * 1.3}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* cigar on an ashtray */}
      <ellipse cx="62" cy="112" rx="30" ry="7" fill="#2a1a12" stroke="#c9a36a" strokeWidth="0.8" />
      <rect x="36" y="98" width="40" height="7" rx="3.5" fill="#6a3a1a" transform="rotate(-12 56 101)" />
      <rect x="62" y="94" width="5" height="7" fill="#c9a36a" transform="rotate(-12 56 101)" />
      <circle cx="76" cy="93" r="3.4" fill="#ff5a1a"><animate attributeName="fill" values="#ff5a1a;#ffd27a;#ff5a1a" dur="2.4s" repeatCount="indefinite" /><animate attributeName="r" values="3;3.8;3" dur="2.4s" repeatCount="indefinite" /></circle>
      {/* whiskey glass */}
      <path d="M96 90 h22 l-3 30 h-16 z" fill="rgba(255,255,255,0.08)" stroke="#e9c46a" strokeWidth="0.8" />
      <path d="M97.6 104 h18.8 l-1.6 15 h-15.6 z" fill="#c8761a" opacity="0.8" />
      <rect x="101" y="99" width="7" height="7" fill="#dff4ff" opacity="0.5" transform="rotate(12 104 102)" />
    </g>
  );
}

/** Bullet holes (Epic): cream paper shot through three times, the cracks still spreading. */
function BulletScene() {
  const holes = [[46, 50], [92, 78], [60, 112]];
  return (
    <g>
      {holes.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2 + k; return <path key={i} d={`M0 0 L${Math.cos(a) * 10} ${Math.sin(a) * 10} L${Math.cos(a + 0.2) * 16} ${Math.sin(a + 0.2) * 16}`} stroke="#3a2a1a" strokeWidth="0.6" fill="none" opacity="0.7" />; })}
          <circle r="4.2" fill="#1a1008" /><circle r="5.4" fill="none" stroke="#5a3a1a" strokeWidth="1" opacity="0.6" />
        </g>
      ))}
      <text x="70" y="146" textAnchor="middle" fontFamily="Georgia, serif" fontSize="6" fill="#3a2a1a" letterSpacing="2" opacity="0.7">NO WITNESSES</text>
    </g>
  );
}

/** Fedora shadow (Epic): a man in a hat, a long shadow under the only streetlight. */
function FedoraScene() {
  return (
    <g>
      <polygon points="70,26 40,140 100,140" fill="#ffe4a8" opacity="0.18" />
      <circle cx="70" cy="26" r="4" fill="#ffe4a8"><animate attributeName="opacity" values="1;1;0.3;1;1" keyTimes="0;0.8;0.83;0.86;1" dur="5s" repeatCount="indefinite" /></circle>
      <path d="M70 26 V20 M62 20 H78" stroke="#1a1214" strokeWidth="2" />
      <path d="M62 140 l1.6 -22 l-3 -1 l2 -18 q1 -4 5 -5 v-3 q-3 -1 -2.6 -4.5 h-3 q0 -2 3.4 -2.6 q0.8 -4 5 -4 q4.4 0 5 4 q3.4 0.6 3.4 2.6 h-3 q0.4 3.5 -2.6 4.5 v3 q4 1 5 5 l2 18 l-3 1 l1.6 22 h-3.6 l-2 -16 h-2 l-2 16 z" fill="#0a0608" />
      <ellipse cx="70" cy="141" rx="30" ry="3" fill="#000" opacity="0.5" />
    </g>
  );
}

/* ---------------------------------------------------------------- Sweet Heist (cute) */

const CUTE_INK = '#4a2a3a';

/** Cat Burglar (Mythical): a kitten in a robber's mask on a rooftop under the moon, a loot sack of stars;
 *  the tail swishes, it blinks, and a star pops out of the sack now and then. */
function CatBurglarScene() {
  // Everything here keeps moving, like The Absolute: a searchlight sweeps the sky, the kitten tiptoes back
  // and forth along the roof (bobbing on each step, tail swishing), the loot sack bounces and spills
  // stars, the moon breathes and a shooting star crosses now and then.
  return (
    <g>
      {/* the moon, breathing */}
      <circle cx="104" cy="34" r="22" fill="#fff4d6" opacity="0.18"><animate attributeName="r" values="18;26;18" dur="3s" repeatCount="indefinite" /></circle>
      <circle cx="104" cy="34" r="14" fill="#fff4d6" />
      <circle cx="99" cy="30" r="2.6" fill="#e8dcb8" /><circle cx="108" cy="38" r="3.4" fill="#e8dcb8" />
      {[[20, 22], [40, 44], [122, 74], [28, 70], [60, 18], [84, 60]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.3" fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur={`${1.2 + k * 0.3}s`} repeatCount="indefinite" /></circle>)}
      {/* a shooting star */}
      <path d="M10 20 l26 10" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0">
        <animateTransform attributeName="transform" type="translate" values="0 0;90 34" dur="4s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.1;0.3;1" dur="4s" repeatCount="indefinite" />
      </path>
      {/* the police searchlight sweeping the sky */}
      <g opacity="0.22">
        <animateTransform attributeName="transform" type="rotate" values="-35 20 170;35 20 170;-35 20 170" dur="5s" repeatCount="indefinite" />
        <polygon points="20,170 4,10 40,10" fill="#fffbe0" />
      </g>
      {/* rooftop with a chimney */}
      <path d="M0 132 L70 112 L140 132 V170 H0 Z" fill="#5a4a7a" /><path d="M0 132 L70 112 L140 132" stroke="#3a2a5a" strokeWidth="2" fill="none" />
      <rect x="112" y="108" width="12" height="20" fill="#4a3a6a" /><rect x="110" y="105" width="16" height="4" fill="#3a2a5a" />
      {[0, 1].map((k) => <circle key={k} cx="118" cy="100" r="3" fill="#fff" opacity="0"><animate attributeName="cy" values="100;76" dur="2.6s" begin={`${k * 1.3}s`} repeatCount="indefinite" /><animate attributeName="opacity" values="0;0.5;0" dur="2.6s" begin={`${k * 1.3}s`} repeatCount="indefinite" /><animate attributeName="r" values="2;6" dur="2.6s" begin={`${k * 1.3}s`} repeatCount="indefinite" /></circle>)}
      {/* the kitten and its loot, tiptoeing along the roof */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="-14 4;16 -4;-14 4" dur="5s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0;0 -3;0 0" dur="1s" repeatCount="indefinite" />
          {/* the sack, bouncing and spilling stars */}
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-8 96 114;8 96 114;-8 96 114" dur="1s" repeatCount="indefinite" />
            <path d="M84 114 q-8 -22 10 -24 q18 2 10 24 z" fill="#c9a36a" stroke="#7a5a2a" strokeWidth="1" />
            <path d="M88 92 q6 -4 12 0" stroke="#7a5a2a" strokeWidth="1.6" fill="none" />
            <text x="94" y="108" textAnchor="middle" fontSize="9" fill="#7a5a2a" fontWeight="bold">★</text>
          </g>
          {[0, 1, 2].map((k) => (
            <path key={k} d="M94 88 l1.4 3 3.2 0.4 -2.4 2.2 0.6 3.2 -2.8 -1.6 -2.8 1.6 0.6 -3.2 -2.4 -2.2 3.2 -0.4 z" fill={['#ffd24a', '#ff9ec7', '#9fd8ff'][k]} opacity="0">
              <animate attributeName="opacity" values="0;1;0" dur="2.4s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="translate" values={`0 6;${(k - 1) * 14} -26`} dur="2.4s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
            </path>
          ))}
          {/* tail */}
          <path d="M44 118 C 24 118, 20 96, 32 90" fill="none" stroke="#2a2430" strokeWidth="5" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" values="-6 44 118;22 44 118;-6 44 118" dur="1.2s" repeatCount="indefinite" />
          </path>
          {/* body in a striped shirt, legs stepping */}
          {[48, 62].map((x, k) => <rect key={x} x={x} y="118" width="5" height="10" rx="2.5" fill="#2a2430"><animateTransform attributeName="transform" type="translate" values={k ? '0 0;0 -3;0 0' : '0 -3;0 0;0 -3'} dur="1s" repeatCount="indefinite" /></rect>)}
          <ellipse cx="56" cy="108" rx="17" ry="15" fill="#f4f0ff" />
          {[100, 106, 112, 118].map((y) => <path key={y} d={`M40 ${y} H72`} stroke="#2a2430" strokeWidth="2.4" opacity="0.85" />)}
          {/* head, looking round */}
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-8 56 90;8 56 90;-8 56 90" dur="2.5s" repeatCount="indefinite" />
            <path d="M40 74 L44 60 L52 70 Z M72 74 L68 60 L60 70 Z" fill="#2a2430" />
            <circle cx="56" cy="80" r="16" fill="#2a2430" />
            <rect x="40" y="74" width="32" height="8" rx="4" fill="#111" />
            {[49, 63].map((x) => (
              <g key={x}><ellipse cx={x} cy="78" rx="3.4" ry="3" fill="#fffbe0" /><circle cx={x + 0.6} cy="78" r="1.6" fill="#2a2430">
                <animate attributeName="cx" values={`${x - 1};${x + 1.4};${x - 1}`} dur="2.5s" repeatCount="indefinite" />
                <animate attributeName="r" values="1.6;1.6;0.2;1.6" keyTimes="0;0.9;0.95;1" dur="3.4s" repeatCount="indefinite" /></circle></g>
            ))}
            <path d="M54 86 l2 2 l2 -2" stroke="#ffb3c8" strokeWidth="1.2" fill="none" />
            {[-1, 1].map((d) => <path key={d} d={`M${56 + d * 6} 86 l${d * 10} -1 M${56 + d * 6} 88 l${d * 10} 1`} stroke="#fff" strokeWidth="0.5" opacity="0.6" />)}
          </g>
        </g>
      </g>
    </g>
  );
}

/** Donut Detective (Mythical): a pink donut in a deerstalker that bounces and wobbles while its magnifying
 *  glass circles round it, glinting; sprinkles rain down the card all the time. */
function DonutScene() {
  return (
    <g>
      {/* sprinkle rain */}
      {Array.from({ length: 18 }, (_, k) => {
        const x = 8 + ((k * 37) % 124);
        return (
          <rect key={k} x={x} y="-6" width="5" height="1.6" rx="0.8" fill={['#ff8ab8', '#8ad8ff', '#ffe066', '#b8ffb0'][k % 4]} transform={`rotate(${k * 41} ${x} 0)`}>
            <animateTransform attributeName="transform" type="translate" values={`0 ${-10 - (k % 5) * 6};${(k % 3) * 4 - 4} 180`} dur={`${3 + (k % 4) * 0.6}s`} begin={`${-(k * 0.37)}s`} repeatCount="indefinite" additive="sum" />
          </rect>
        );
      })}
      {/* the donut, bouncing and wobbling */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -10;0 0;0 -4;0 0" keyTimes="0;0.3;0.55;0.75;1" dur="1.8s" repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-8 64 86;8 64 86;-8 64 86" dur="3.6s" repeatCount="indefinite" />
          <g transform="translate(64 86)">
            <ellipse cy="36" rx="26" ry="4" fill="#000" opacity="0.15" />
            <circle r="34" fill="#e8b878" />
            <path d="M-32 -6 C-30 -30 30 -30 32 -6 C28 2 22 -4 16 4 C10 -4 4 6 -2 0 C-8 6 -14 -2 -20 4 C-26 -2 -30 4 -32 -6 Z" fill="#ff9ec7" />
            <circle r="10" fill="#2a1a2a" />
            {[[-20, -16], [-6, -24], [10, -20], [22, -12], [-14, -6]].map(([x, y], k) => <rect key={k} x={x} y={y} width="5" height="1.6" rx="0.8" fill={['#fff', '#8ad8ff', '#ffe066'][k % 3]} transform={`rotate(${k * 50} ${x} ${y})`} />)}
            <path d="M-18 -28 Q0 -46 18 -28 Z" fill="#a8845a" stroke="#6a4a2a" strokeWidth="1" />
            <path d="M-18 -28 h36" stroke="#6a4a2a" strokeWidth="2" />
            {[[-4, -40], [4, -40]].map(([x, y], k) => <path key={k} d={`M${x} ${y} l${k ? 6 : -6} -4`} stroke="#6a4a2a" strokeWidth="1.4" />)}
            {[-10, 10].map((x) => <ellipse key={x} cx={x} cy="12" rx="2.6" ry="2.6" fill="#2a1a2a"><animate attributeName="ry" values="2.6;2.6;0.3;2.6" keyTimes="0;0.88;0.93;1" dur="3s" repeatCount="indefinite" /></ellipse>)}
            <path d="M-4 18 q4 4 8 0" stroke="#2a1a2a" strokeWidth="1.4" fill="none" />
            {[-16, 16].map((x) => <ellipse key={x} cx={x} cy="18" rx="3.6" ry="2" fill="#ff8ab8" opacity="0.6" />)}
          </g>
        </g>
      </g>
      {/* the magnifying glass circling round, with a glint */}
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0 64 86" to="360 64 86" dur="6s" repeatCount="indefinite" />
        <g transform="translate(64 86)">
          <g transform="translate(40 -18)"><g>
            <animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="6s" repeatCount="indefinite" />
            <circle r="11" fill="rgba(220,245,255,0.35)" stroke="#6a4a2a" strokeWidth="2.4" />
            <path d="M8 8 L16 16" stroke="#6a4a2a" strokeWidth="4" strokeLinecap="round" />
            <path d="M-5 -5 q4 -3 8 -1" stroke="#fff" strokeWidth="1.6" fill="none"><animate attributeName="opacity" values="0.3;1;0.3" dur="1.2s" repeatCount="indefinite" /></path>
          </g></g>
        </g>
      </g>
    </g>
  );
}

/** Bunny Boss (Legendary): a bunny in a fedora, chewing a carrot like a cigar. */
function BunnyBossScene() {
  return (
    <g transform="translate(70 92)">
      {[-1, 1].map((d) => <ellipse key={d} cx={d * 9} cy="-44" rx="6" ry="18" transform={`rotate(${d * 10} ${d * 9} -44)`} fill="#fff" stroke="#e0c8d8" strokeWidth="1" />)}
      {[-1, 1].map((d) => <ellipse key={`i${d}`} cx={d * 9} cy="-44" rx="3" ry="13" transform={`rotate(${d * 10} ${d * 9} -44)`} fill="#ffc4dc" />)}
      <path d="M-24 -26 Q0 -36 24 -26 L20 -18 H-20 Z" fill="#3a2a3a" />
      <path d="M-30 -18 H30" stroke="#3a2a3a" strokeWidth="5" strokeLinecap="round" />
      <path d="M-20 -22 H20" stroke="#ff8ab8" strokeWidth="2.4" />
      <circle r="22" fill="#fff" stroke="#e0c8d8" strokeWidth="1" />
      {[-8, 8].map((x) => <path key={x} d={`M${x - 3} -2 h6`} stroke={CUTE_INK} strokeWidth="2" strokeLinecap="round" />)}
      {[-13, 13].map((x) => <ellipse key={x} cx={x} cy="6" rx="4" ry="2.4" fill="#ffb3cf" opacity="0.7" />)}
      <path d="M-2 4 l2 2 l2 -2" stroke={CUTE_INK} strokeWidth="1.2" fill="none" />
      <g><animateTransform attributeName="transform" type="rotate" values="0 4 10;-8 4 10;0 4 10" dur="1.6s" repeatCount="indefinite" />
        <path d="M4 10 L26 18 L24 22 L3 13 Z" fill="#ff8a2a" /><path d="M25 18 l5 -4 M26 20 l6 0" stroke="#4ab84a" strokeWidth="1.6" strokeLinecap="round" /></g>
      <path d="M-22 22 Q0 40 22 22 V44 H-22 Z" fill="#3a2a3a" /><path d="M-4 24 L0 34 L4 24" fill="#ff8ab8" />
    </g>
  );
}

/** Duckie Don (Legendary): a rubber duck in a fedora, bobbing on bubbles. */
function DuckieScene() {
  return (
    <g>
      {[[30, 130, 6], [104, 124, 8], [52, 146, 5], [118, 142, 4], [80, 150, 6]].map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill="rgba(200,235,255,0.35)" stroke="#fff" strokeWidth="0.6"><animate attributeName="cy" values={`${y};${y - 30}`} dur={`${3 + k * 0.5}s`} repeatCount="indefinite" /><animate attributeName="opacity" values="1;0" dur={`${3 + k * 0.5}s`} repeatCount="indefinite" /></circle>)}
      <g><animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="2s" repeatCount="indefinite" />
        <path d="M36 112 C 36 90, 70 88, 98 100 C 108 96, 112 106, 104 112 C 100 126, 44 128, 36 112 Z" fill="#ffd84a" stroke="#c9a020" strokeWidth="1" />
        <circle cx="62" cy="80" r="18" fill="#ffd84a" stroke="#c9a020" strokeWidth="1" />
        <path d="M78 82 q10 -2 14 2 q-4 6 -14 4 z" fill="#ff8a2a" />
        <circle cx="68" cy="76" r="2.6" fill={CUTE_INK} /><circle cx="68.8" cy="75.2" r="0.9" fill="#fff" />
        <ellipse cx="62" cy="86" rx="4" ry="2.2" fill="#ffb3a0" opacity="0.6" />
        <path d="M42 66 Q62 54 82 66 L78 72 H46 Z" fill="#2a2a3a" /><path d="M38 72 H86" stroke="#2a2a3a" strokeWidth="4" strokeLinecap="round" /><path d="M46 69 H78" stroke="#ff5a5a" strokeWidth="2" />
      </g>
    </g>
  );
}

/** Hamster Heist (Legendary): a round hamster in a little mask, hugging a sunflower seed; coins twinkle. */
function HamsterScene() {
  return (
    <g transform="translate(70 92)">
      {[[-40, -40], [38, -34], [-34, 30], [40, 28]].map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}><circle r="6" fill="#ffd24a" stroke="#c99a10" strokeWidth="1" /><text y="2.6" textAnchor="middle" fontSize="7" fill="#a87a10" fontWeight="bold">$</text><animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x} ${y - 4};${x} ${y}`} dur={`${1.6 + k * 0.3}s`} repeatCount="indefinite" /></g>)}
      {[-1, 1].map((d) => <circle key={d} cx={d * 16} cy="-22" r="7" fill="#e8a868" />)}
      {[-1, 1].map((d) => <circle key={`i${d}`} cx={d * 16} cy="-22" r="3.6" fill="#ffc4c4" />)}
      <ellipse cx="0" cy="4" rx="28" ry="26" fill="#e8a868" />
      <ellipse cx="0" cy="10" rx="18" ry="16" fill="#fff4e4" />
      <rect x="-20" y="-12" width="40" height="8" rx="4" fill="#2a2430" />
      {[-9, 9].map((x) => <circle key={x} cx={x} cy="-8" r="2.4" fill="#fff" />)}
      {[-16, 16].map((x) => <ellipse key={x} cx={x} cy="2" rx="4" ry="2.4" fill="#ffb3b3" opacity="0.7" />)}
      <path d="M-2 0 l2 2 l2 -2" stroke={CUTE_INK} strokeWidth="1.2" fill="none" />
      <g><animateTransform attributeName="transform" type="rotate" values="-6 0 14;6 0 14;-6 0 14" dur="1.4s" repeatCount="indefinite" />
        <path d="M0 4 C 10 8, 10 24, 0 28 C -10 24, -10 8, 0 4 Z" fill="#3a3a3a" /><path d="M0 8 V24" stroke="#fff" strokeWidth="1.4" opacity="0.7" /></g>
      {[-10, 10].map((x) => <ellipse key={x} cx={x} cy="14" rx="4" ry="3" fill="#e8a868" />)}
    </g>
  );
}

/** The five cute Epics: patterned backs, each with a small mark in the middle. */
function CutePattern({ kind }: { kind: 'paws' | 'berry' | 'heartlock' | 'cloud' | 'candy' }) {
  const items = Array.from({ length: 12 }, (_, k) => ({ x: 18 + (k % 3) * 52 + (Math.floor(k / 3) % 2) * 26, y: 18 + Math.floor(k / 3) * 38 }));
  const mark = (x: number, y: number, k: number) =>
    kind === 'paws' ? <g key={k} transform={`translate(${x} ${y}) rotate(${(k * 23) % 40 - 20})`} fill="#ff8ab8" opacity="0.5"><ellipse cy="3" rx="5" ry="4" /><circle cx="-5" cy="-3" r="2" /><circle cx="-1.6" cy="-6" r="2" /><circle cx="2" cy="-6" r="2" /><circle cx="5.4" cy="-3" r="2" /></g>
    : kind === 'berry' ? <g key={k} transform={`translate(${x} ${y})`} opacity="0.6"><path d="M0 -6 C 7 -6, 8 4, 0 8 C -8 4, -7 -6, 0 -6 Z" fill="#ff4a6a" /><path d="M-4 -6 l4 -3 l4 3" stroke="#4ab84a" strokeWidth="1.6" fill="none" /></g>
    : kind === 'heartlock' ? <path key={k} d="M0 2 C -6 -4, -6 -9, 0 -6 C 6 -9, 6 -4, 0 2 Z" transform={`translate(${x} ${y}) scale(1.2)`} fill="#ff6a8a" opacity="0.45" />
    : kind === 'cloud' ? <path key={k} d="M-8 2 a4 4 0 0 1 2 -7 a5 5 0 0 1 9 -1 a4 4 0 0 1 4 8 z" transform={`translate(${x} ${y})`} fill="#fff" opacity="0.7" />
    : <rect key={k} x={x - 7} y={y - 3} width="14" height="6" rx="3" fill={['#ff8ab8', '#8ad8ff', '#ffe066'][k % 3]} opacity="0.7" transform={`rotate(-30 ${x} ${y})`} />;
  return (
    <g>
      {items.map((p, k) => mark(p.x, p.y, k))}
      <g transform="translate(70 76)">
        <circle r="24" fill="rgba(255,255,255,0.7)" stroke="#ffb3cf" strokeWidth="1.4" />
        <g>
          <animateTransform attributeName="transform" type="scale" values="1;1.08;1" dur="1.8s" repeatCount="indefinite" />
          {kind === 'paws' && <g fill="#ff6a9a"><ellipse cy="5" rx="9" ry="7" /><circle cx="-9" cy="-5" r="3.4" /><circle cx="-3" cy="-10" r="3.4" /><circle cx="3" cy="-10" r="3.4" /><circle cx="9" cy="-5" r="3.4" /></g>}
          {kind === 'berry' && <g><path d="M0 -12 C 14 -12, 16 8, 0 16 C -16 8, -14 -12, 0 -12 Z" fill="#ff3a5a" />{[[-5, -4], [5, -4], [0, 4], [-6, 6], [6, 6]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="1" ry="1.6" fill="#fff6c4" />)}<path d="M-8 -12 l8 -6 l8 6" stroke="#3a9a3a" strokeWidth="3" fill="none" strokeLinecap="round" /></g>}
          {kind === 'heartlock' && <g><path d="M-7 -6 v-5 a7 7 0 0 1 14 0 v5" stroke="#c9a020" strokeWidth="3" fill="none" /><path d="M0 14 C -16 2, -16 -10, 0 -4 C 16 -10, 16 2, 0 14 Z" fill="#ff4a7a" /><circle cy="2" r="2.4" fill="#5a1a2a" /></g>}
          {kind === 'cloud' && <g><path d="M-16 6 a7 7 0 0 1 3 -13 a10 10 0 0 1 18 -2 a8 8 0 0 1 9 15 z" fill="#fff" stroke="#b8c8ff" strokeWidth="1.4" />{[-5, 5].map((x) => <path key={x} d={`M${x - 2} 0 q2 2 4 0`} stroke={CUTE_INK} strokeWidth="1.2" fill="none" />)}</g>}
          {kind === 'candy' && <g><circle r="11" fill="#fff" stroke="#ff6a9a" strokeWidth="1.4" /><path d="M-11 0 a11 11 0 0 1 22 0 M-6 -9 a11 11 0 0 1 12 18" stroke="#ff6a9a" strokeWidth="3" fill="none" /><path d="M-11 0 l-8 -6 v12 z M11 0 l8 -6 v12 z" fill="#ffb3cf" /></g>}
        </g>
      </g>
    </g>
  );
}

/* ---------------------------------------------------------------- what makes a cute card Mythical
 * Behind the scene: a halo that breathes and soft bokeh. In front: an ornate gold frame with filigree
 * corners and a heart medallion, sparkles that twinkle in turn, and a holographic sheen that sweeps
 * across now and then. One calm palette per card (a, b), so nothing fights. */
function LuxBack({ a, b }: { a: string; b: string }) {
  return (
    <g>
      <defs>
        <radialGradient id={`lx-halo-${a.slice(1)}`}><stop offset="0" stopColor="#fff" stopOpacity="0.85" /><stop offset="0.35" stopColor={a} stopOpacity="0.55" /><stop offset="1" stopColor={b} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="70" cy="84" r="58" fill={`url(#lx-halo-${a.slice(1)})`}>
        <animate attributeName="r" values="52;60;52" dur="3.2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.7;1;0.7" dur="3.2s" repeatCount="indefinite" />
      </circle>
      {Array.from({ length: 9 }, (_, k) => (
        <circle key={k} cx={14 + ((k * 47) % 112)} cy={150 - ((k * 31) % 60)} r={1.4 + (k % 3)} fill={k % 2 ? a : '#fff'} opacity="0">
          <animate attributeName="cy" values={`${150 - ((k * 31) % 60)};${70 - ((k * 31) % 60)}`} dur={`${5 + (k % 4)}s`} begin={`${k * 0.6}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.8;0" dur={`${5 + (k % 4)}s`} begin={`${k * 0.6}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

function LuxFront({ a, b }: { a: string; b: string }) {
  const id = a.slice(1);
  const corner = (x: number, y: number, sx: number, sy: number) => (
    <g transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
      <path d="M0 14 C0 6, 6 0, 14 0 M3 14 C3 8, 8 3, 14 3" stroke={`url(#lx-gold-${id})`} strokeWidth="1.4" fill="none" />
      <path d="M6 6 C 10 2, 16 4, 18 8 C 14 7, 10 9, 6 6 Z M6 6 C 2 10, 4 16, 8 18 C 7 14, 9 10, 6 6 Z" fill={`url(#lx-gold-${id})`} />
      <path d="M2 2 l2.6 -2.6 2.6 2.6 -2.6 2.6 z" fill="#fff" transform="translate(1 1)" />
    </g>
  );
  return (
    <g>
      <defs>
        <linearGradient id={`lx-gold-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6c8" /><stop offset="0.35" stopColor="#f2c94a" /><stop offset="0.6" stopColor="#fff3b0" /><stop offset="1" stopColor="#c99a20" /></linearGradient>
        <linearGradient id={`lx-holo-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.3" stopColor="#ffb3e6" stopOpacity="0.35" /><stop offset="0.45" stopColor="#b3e6ff" stopOpacity="0.45" /><stop offset="0.6" stopColor="#fff6b3" stopOpacity="0.35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`lx-clip-${id}`}><rect x="0" y="0" width="140" height="170" /></clipPath>
      </defs>
      {/* the holographic sweep */}
      <g clipPath={`url(#lx-clip-${id})`}>
        <rect x="-80" y="-20" width="60" height="220" fill={`url(#lx-holo-${id})`} transform="skewX(-18)">
          <animate attributeName="x" values="-80;-80;220" keyTimes="0;0.55;1" dur="4.5s" repeatCount="indefinite" />
        </rect>
      </g>
      {/* the gold frame */}
      <rect x="5" y="5" width="130" height="160" rx="7" fill="none" stroke={`url(#lx-gold-${id})`} strokeWidth="1.6" />
      <rect x="9" y="9" width="122" height="152" rx="5" fill="none" stroke={a} strokeWidth="0.6" opacity="0.8" />
      {corner(7, 7, 1, 1)}{corner(133, 7, -1, 1)}{corner(7, 163, 1, -1)}{corner(133, 163, -1, -1)}
      {/* the medallion at the top */}
      <g transform="translate(70 9)">
        <circle r="6.5" fill={b} stroke={`url(#lx-gold-${id})`} strokeWidth="1.4" />
        <path d="M0 3.2 C -5 -0.6, -4 -5, 0 -2.4 C 4 -5, 5 -0.6, 0 3.2 Z" fill="#fff">
          <animateTransform attributeName="transform" type="scale" values="1;1.18;1" dur="1.2s" repeatCount="indefinite" />
        </path>
      </g>
      {/* sparkles, twinkling in turn */}
      {[[22, 30, 5], [118, 44, 4], [26, 120, 4], [114, 112, 6], [70, 40, 3], [40, 70, 3], [104, 78, 3]].map(([x, y, s], k) => (
        <path key={k} d={`M${x} ${y - s} L${x + s * 0.25} ${y - s * 0.25} L${x + s} ${y} L${x + s * 0.25} ${y + s * 0.25} L${x} ${y + s} L${x - s * 0.25} ${y + s * 0.25} L${x - s} ${y} L${x - s * 0.25} ${y - s * 0.25} Z`} fill="#fff" opacity="0">
          <animate attributeName="opacity" values="0;1;0" dur="2.2s" begin={`${k * 0.31}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  );
}

/** Rooftop Date (Valentine's Night): a plum night over the city, a big pink moon, fairy lights swagging across
 *  the top. On the rooftop a small table for two: a candle flickering, a rose in a bud vase, and two glasses that
 *  lean in and clink now and then (a little heart pops up), while rose petals drift down past the skyline. */
function ValentineScene() {
  const bulbs = [6, 22, 38, 54, 70, 86, 102, 118, 134];
  return (
    <g>
      <defs>
        <linearGradient id="vd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14061e" /><stop offset="0.6" stopColor="#4a1038" /><stop offset="1" stopColor="#a8285a" /></linearGradient>
        <radialGradient id="vd-moon" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fff0f4" /><stop offset="1" stopColor="#ff9ab4" /></radialGradient>
        <radialGradient id="vd-glow"><stop offset="0" stopColor="#ffb3c6" stopOpacity="0.55" /><stop offset="1" stopColor="#ffb3c6" stopOpacity="0" /></radialGradient>
        <radialGradient id="vd-candle"><stop offset="0" stopColor="#fff2c4" stopOpacity="0.9" /><stop offset="1" stopColor="#ffb03a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#vd-sky)" />
      {Array.from({ length: 16 }, (_, k) => <circle key={k} cx={(k * 41 + 7) % 140} cy={(k * 19 + 6) % 64} r={k % 4 ? 0.5 : 0.9} fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur={`${2 + (k % 4) * 0.5}s`} begin={`${k * 0.25}s`} repeatCount="indefinite" /></circle>)}
      {/* the moon */}
      <circle cx="98" cy="46" r="34" fill="url(#vd-glow)"><animate attributeName="opacity" values="0.75;1;0.75" dur="5s" repeatCount="indefinite" /></circle>
      <circle cx="98" cy="46" r="19" fill="url(#vd-moon)" />
      <circle cx="92" cy="42" r="3" fill="#e06a8a" opacity="0.25" /><circle cx="104" cy="52" r="2.2" fill="#e06a8a" opacity="0.25" />
      {/* fairy lights across the top */}
      <path d="M-10 6 Q20 26 70 18 T150 10" fill="none" stroke="#2a0a1a" strokeWidth="0.7" />
      {bulbs.map((x, k) => { const y = x < 70 ? 6 + Math.sin(((x + 10) / 80) * Math.PI) * 15 : 18 - Math.sin(((x - 70) / 80) * Math.PI) * 6; return (
        <g key={k} transform={`translate(${x} ${y})`}>
          <rect x="-0.9" y="0" width="1.8" height="1.6" fill="#3a2a1a" />
          <circle cy="3.6" r="4" fill={k % 2 ? '#ffd27a' : '#ff9ab4'} opacity="0.25"><animate attributeName="opacity" values="0.15;0.45;0.15" dur={`${1.6 + (k % 3) * 0.4}s`} begin={`${k * 0.2}s`} repeatCount="indefinite" /></circle>
          <ellipse cy="3.6" rx="1.6" ry="2.2" fill={k % 2 ? '#ffe9a8' : '#ffc0d0'} />
        </g>
      ); })}
      {/* the skyline */}
      <path fill="#1a0614" d="M-10 180 L-10 118 L6 118 L6 106 L18 106 L18 96 L26 96 L26 112 L40 112 L40 90 L46 84 L52 90 L52 116 L64 116 L64 100 L78 100 L78 120 L90 120 L90 94 L100 94 L100 108 L112 108 L112 88 L124 88 L124 114 L150 114 L150 180 Z" />
      {[[10, 110], [20, 100], [30, 116], [44, 96], [48, 106], [68, 104], [72, 112], [94, 100], [104, 112], [116, 94], [118, 102], [130, 118]].map(([x, y], k) => (
        <rect key={k} x={x} y={y} width="2" height="2.6" fill={k % 3 ? '#ffd27a' : '#ff9ab4'}><animate attributeName="opacity" values="0.3;1;0.3" dur={`${2.6 + (k % 4) * 0.6}s`} begin={`${k * 0.4}s`} repeatCount="indefinite" /></rect>
      ))}
      {/* the rooftop ledge and the table for two */}
      <rect x="-10" y="138" width="160" height="42" fill="#2a0a1e" />
      <path d="M-10 138 H150" stroke="#5a1a3a" strokeWidth="1.4" />
      <circle cx="70" cy="128" r="26" fill="url(#vd-candle)"><animate attributeName="opacity" values="0.75;1;0.8;0.95;0.75" dur="2.2s" repeatCount="indefinite" /></circle>
      <path d="M46 138 Q70 132 94 138 L98 156 Q70 162 42 156 Z" fill="#fff0f4" />
      <path d="M46 138 Q70 132 94 138" stroke="#ff9ab4" strokeWidth="0.8" fill="none" />
      {[48, 56, 64, 72, 80, 88].map((x) => <path key={x} d={`M${x} 148 q2 6 0 10`} stroke="#f0c8d4" strokeWidth="0.6" fill="none" />)}
      {/* the candle */}
      <rect x="67.6" y="124" width="4.8" height="11" rx="1" fill="#fffaf0" />
      <path d="M70 124 q-2.4 -4 0 -8 q2.4 4 0 8 Z" fill="#ffd27a"><animate attributeName="d" values="M70 124 q-2.4 -4 0 -8 q2.4 4 0 8 Z;M70 124 q-1.6 -4.6 0.6 -9 q1.8 4.6 -0.6 9 Z;M70 124 q-2.4 -4 0 -8 q2.4 4 0 8 Z" dur="0.9s" repeatCount="indefinite" /></path>
      <path d="M70 123.4 q-1 -2 0 -4 q1 2 0 4 Z" fill="#fff" />
      {/* the rose in its bud vase */}
      <path d="M86 135 Q84 128 86 122 L90 122 Q92 128 90 135 Z" fill="rgba(255,255,255,0.35)" stroke="#fff" strokeWidth="0.5" />
      <path d="M88 122 Q87 112 89 104" stroke="#3a7a2a" strokeWidth="1" fill="none" />
      <path d="M88 114 q4 -2 5 -5 q-4 0 -5 5" fill="#5aa83a" />
      <g transform="translate(89 102)">
        <g><animateTransform attributeName="transform" type="rotate" values="-5;5;-5" dur="3.6s" repeatCount="indefinite" />
          <path d="M-4 1 Q-5 -5 0 -6 Q5 -5 4 1 Q0 4 -4 1 Z" fill="#d6164a" stroke="#7a0824" strokeWidth="0.5" />
          <path d="M-2 -1 Q0 -5 2 -1" stroke="#7a0824" strokeWidth="0.6" fill="none" />
        </g>
      </g>
      {/* two glasses leaning in to clink */}
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${70 + s * 12} 136)`}>
          <g>
            <animateTransform attributeName="transform" type="rotate" values={`0;0;${-s * 16};${-s * 16};0;0`} keyTimes="0;0.6;0.68;0.76;0.84;1" dur="6s" repeatCount="indefinite" />
            <path d="M-3.6 -18 Q-4 -11 0 -9 Q4 -11 3.6 -18 Z" fill="rgba(255,255,255,0.3)" stroke="#fff" strokeWidth="0.5" />
            <path d="M-3.4 -15 Q-3.6 -11 0 -9.6 Q3.6 -11 3.4 -15 Z" fill="#a8103a" opacity="0.85" />
            <path d="M0 -9 V-1 M-3 0 H3" stroke="#fff" strokeWidth="0.7" />
          </g>
        </g>
      ))}
      <path d="M0 4 C-5 -1 -2.5 -5.5 0 -2.2 C2.5 -5.5 5 -1 0 4 Z" fill="#ff6a8a" opacity="0">
        <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.68;0.72;0.9;1" dur="6s" repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="translate" values="70 112;70 112;70 108;70 94;70 94" keyTimes="0;0.68;0.72;0.9;1" dur="6s" repeatCount="indefinite" />
      </path>
      {/* petals drifting down past the city */}
      {Array.from({ length: 9 }, (_, k) => (
        <path key={k} d="M0 -2 C2 -2 2.2 1.4 0 2 C-2.2 1.4 -2 -2 0 -2 Z" fill={k % 2 ? '#ff9ab4' : '#d6164a'} opacity="0.9">
          <animateTransform attributeName="transform" type="translate" values={`${(k * 29) % 140} -6;${((k * 29) % 140) - 20} 180`} dur={`${6 + (k % 4)}s`} begin={`${-k * 0.9}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  );
}

/** Photo Booth on a polaroid: a garland of paper hearts strung across the top, a lipstick kiss pressed on the
 *  corner, a strip of photo-booth frames tucked behind the side, and little hearts floating up now and then. */
function ValentinePolaroid() {
  const hearts = [8, 22, 36, 50, 64, 78, 92];
  return (
    <>
      <span className="skin-breathe pointer-events-none absolute inset-0 z-[5]" style={{ boxShadow: 'inset 0 0 14px rgba(255,120,160,0.35), 0 0 16px rgba(255,110,150,0.3)' }} />
      {/* the photo-booth strip tucked behind the right side */}
      <svg viewBox="0 0 20 70" className="pointer-events-none absolute -right-[13%] top-[8%] z-[4] w-[22%] overflow-visible" aria-hidden style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.35))', transform: 'rotate(8deg)' }}>
        <rect x="0" y="0" width="20" height="70" rx="1" fill="#fffaf8" />
        {[0, 1, 2, 3].map((k) => (
          <g key={k} transform={`translate(2 ${2 + k * 17})`}>
            <rect width="16" height="15" fill={['#ffc0d0', '#d6164a', '#ff9ab4', '#8a1034'][k]} />
            <circle cx="6" cy="7" r="2.4" fill="#fff" opacity="0.6" /><circle cx="10.6" cy="7.4" r="2.4" fill="#fff" opacity="0.6" />
            <path d="M8.3 12 c-1.6 -1.6 -0.6 -3 0 -2 c0.6 -1 1.6 0.4 0 2 Z" fill="#fff">
              <animate attributeName="opacity" values="0;1;0" dur="3.2s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
            </path>
          </g>
        ))}
      </svg>
      {/* the garland of paper hearts across the top */}
      <svg viewBox="0 0 100 22" className="pointer-events-none absolute -top-[5%] left-0 z-[7] w-full overflow-visible" aria-hidden>
        <path d="M0 3 Q50 12 100 3" fill="none" stroke="#8a1034" strokeWidth="0.5" />
        {hearts.map((x, k) => { const y = 3 + Math.sin((x / 100) * Math.PI) * 8.6; return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-10;10;-10" dur={`${1.9 + (k % 3) * 0.35}s`} repeatCount="indefinite" />
              <path d="M0 1 L0 3" stroke="#8a1034" strokeWidth="0.4" />
              <path d="M0 11 C-6.4 6.6 -3.6 1.6 0 4.6 C3.6 1.6 6.4 6.6 0 11 Z" fill={k % 3 === 0 ? '#d6164a' : k % 3 === 1 ? '#ff9ab4' : '#ffffff'} stroke="#8a1034" strokeWidth="0.35" />
            </g>
          </g>
        ); })}
      </svg>
      {/* the lipstick kiss on the bottom left corner */}
      <svg viewBox="0 0 30 20" className="pointer-events-none absolute -bottom-[2%] -left-[8%] z-[8] w-[34%] overflow-visible" aria-hidden style={{ transform: 'rotate(-16deg)' }}>
        <path d="M2 10 C6 3 12 4 15 7 C18 4 24 3 28 10 C24 12 20 11 15 10.4 C10 11 6 12 2 10 Z" fill="#d6164a" opacity="0.9" />
        <path d="M2 10.6 C7 18 23 18 28 10.6 C22 13 8 13 2 10.6 Z" fill="#b80c3a" opacity="0.9" />
        {[6, 10, 14, 18, 22].map((x) => <path key={x} d={`M${x} 6.4 l0.6 3`} stroke="#ff6a8a" strokeWidth="0.5" opacity="0.7" />)}
      </svg>
      {/* little hearts floating up */}
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[6] h-full w-full" aria-hidden>
        {[18, 46, 74, 88].map((x, k) => (
          <path key={k} d="M0 3 C-4 0 -2 -3.4 0 -1.4 C2 -3.4 4 0 0 3 Z" fill={k % 2 ? '#ff9ab4' : '#ffffff'} opacity="0">
            <animate attributeName="opacity" values="0;0.9;0" dur="4s" begin={`${k * 1.1}s`} repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="translate" values={`${x} 96;${x + 6} 20`} dur="4s" begin={`${k * 1.1}s`} repeatCount="indefinite" />
          </path>
        ))}
      </svg>
    </>
  );
}

/** Ngabuburit (Ramadan Nights): the sky turns from night blue to maghrib orange over a skyline of domes and
 *  minarets, a gold crescent swings at the top with a star on a thread, a string of ketupat hangs across, the
 *  minaret windows light up and gold dust drifts. */
function RamadanScene() {
  return (
    <g>
      <defs>
        <linearGradient id="rmd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0e1a3a" /><stop offset="0.45" stopColor="#3a2a5a" /><stop offset="0.75" stopColor="#c8604a" /><stop offset="1" stopColor="#ffb45a" /></linearGradient>
        <radialGradient id="rmd-moon" cx="35%" cy="40%" r="70%"><stop offset="0" stopColor="#fffbe8" /><stop offset="1" stopColor="#e8b04a" /></radialGradient>
        <radialGradient id="rmd-glow"><stop offset="0" stopColor="#ffe9a8" stopOpacity="0.6" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <radialGradient id="rmd-sun"><stop offset="0" stopColor="#fff2c4" stopOpacity="0.9" /><stop offset="1" stopColor="#ff8a3a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#rmd-sky)" />
      {Array.from({ length: 18 }, (_, k) => <circle key={k} cx={(k * 37 + 5) % 140} cy={(k * 23 + 4) % 70} r={k % 5 ? 0.5 : 1} fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur={`${1.8 + (k % 4) * 0.6}s`} begin={`${k * 0.2}s`} repeatCount="indefinite" /></circle>)}
      {/* the sun has just set behind the town */}
      <circle cx="70" cy="150" r="46" fill="url(#rmd-sun)"><animate attributeName="opacity" values="0.75;1;0.75" dur="5s" repeatCount="indefinite" /></circle>
      {/* the crescent swinging at the top right, a star on a thread */}
      <g transform="translate(106 22)">
        <g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="4.6s" repeatCount="indefinite" />
          <circle r="26" fill="url(#rmd-glow)" />
          <path d="M0 -15 A15 15 0 1 0 0 15 A11 14 0 1 1 0 -15 Z" fill="url(#rmd-moon)" transform="rotate(-20)" />
          <g transform="translate(4 14)"><g><animateTransform attributeName="transform" type="rotate" values="-14;14;-14" dur="2.2s" repeatCount="indefinite" />
            <line x1="0" y1="0" x2="0" y2="14" stroke="#ffd98a" strokeWidth="0.5" />
            <path d="M0 13 L1.2 16.4 L4.8 16.6 L2 18.8 L3 22.2 L0 20.2 L-3 22.2 L-2 18.8 L-4.8 16.6 L-1.2 16.4 Z" fill="#ffd98a" />
          </g></g>
        </g>
      </g>
      {/* a string of ketupat across the sky */}
      <path d="M-10 52 Q70 74 150 48" fill="none" stroke="#3a2a1a" strokeWidth="0.7" />
      {[8, 28, 48, 70, 92, 114, 134].map((x, k) => { const y = 52 + Math.sin(((x + 10) / 160) * Math.PI) * 20 - (x > 70 ? 3 : 0); return (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g><animateTransform attributeName="transform" type="rotate" values="-9;9;-9" dur={`${2 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
            <line x1="0" y1="0" x2="0" y2="2" stroke="#6a8a2a" strokeWidth="0.5" />
            <path d="M0 2 L5 7 L0 12 L-5 7 Z" fill="#8ac84a" stroke="#3a6a1a" strokeWidth="0.4" />
            <path d="M-2.5 4.5 L2.5 9.5 M2.5 4.5 L-2.5 9.5" stroke="#d8f08a" strokeWidth="0.8" opacity="0.8" />
            <path d="M-0.6 11.6 C-1.6 14 -1 16 -2 18 M0.6 11.6 C1.6 14 1 16 2 17.4" fill="none" stroke="#8ac84a" strokeWidth="0.8" />
          </g>
        </g>
      ); })}
      {/* the skyline at the bottom */}
      <path fill="#140a22" d="M-10 180 L-10 140 L4 140 L4 132 L8 132 L8 140 L16 140 Q18 124 30 121 Q42 124 44 140 L50 140 L50 110 L51 105 L52 100 L53 105 L54 110 L54 140 L58 140 Q61 112 74 108 Q87 112 90 140 L94 140 L94 112 L95 107 L96 102 L97 107 L98 112 L98 140 L104 140 Q106 128 116 126 Q126 128 128 140 L150 140 L150 180 Z" />
      <circle cx="30" cy="118" r="1.4" fill="#140a22" /><circle cx="74" cy="104" r="1.8" fill="#140a22" /><circle cx="116" cy="123" r="1.3" fill="#140a22" />
      <path d="M30 121 L30 119 M74 108 L74 106 M116 126 L116 124" stroke="#140a22" strokeWidth="0.8" />
      {[[52, 116], [96, 118], [70, 128], [78, 128], [26, 134], [112, 134]].map(([x, y], k) => (
        <rect key={k} x={x - 0.9} y={y} width="1.8" height="3" fill="#ffd46a">
          <animate attributeName="opacity" values="0.2;1;0.2" dur={`${2.4 + (k % 3) * 0.7}s`} begin={`${k * 0.5}s`} repeatCount="indefinite" />
        </rect>
      ))}
      {/* gold dust drifting up */}
      {Array.from({ length: 12 }, (_, k) => (
        <circle key={k} cx={8 + ((k * 31) % 124)} cy={150} r="0.8" fill="#ffd98a">
          <animate attributeName="cy" values="160;30" dur={`${5 + (k % 4)}s`} begin={`-${k * 0.6}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur={`${5 + (k % 4)}s`} begin={`-${k * 0.6}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

/** Takjil table on a polaroid: a string of ketupat swaying along the top, a bowl of dates tucked in the
 *  corner, a little gold crescent hanging at the side, a warm glow and gold sparkles. */
function RamadanPolaroid() {
  const uid = useId().replace(/:/g, '');
  const syrup = `ts${uid}`, wood = `tw${uid}`;
  const flags = [6, 19, 32, 45, 58, 71, 84, 97];
  return (
    <>
      <span className="skin-breathe pointer-events-none absolute inset-0 z-[5]" style={{ boxShadow: 'inset 0 0 16px rgba(255,170,90,0.5), 0 0 18px rgba(255,150,80,0.3)' }} />
      {/* bunting of crescent flags strung across the top */}
      <svg viewBox="0 0 104 24" className="pointer-events-none absolute -top-[5%] left-[-2%] z-[7] w-[104%] overflow-visible" aria-hidden>
        <path d="M0 3 Q52 11 104 3" fill="none" stroke="#3a2a1a" strokeWidth="0.6" />
        {flags.map((x, k) => { const y = 3 + Math.sin((x / 104) * Math.PI) * 7.4; return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-7;7;-7" dur={`${1.8 + (k % 3) * 0.35}s`} repeatCount="indefinite" />
              <path d="M-4.4 0 L4.4 0 L0 10 Z" fill={k % 2 ? '#2a8a6a' : '#ffd98a'} stroke={k % 2 ? '#0f3d30' : '#a8701a'} strokeWidth="0.35" />
              <path d="M0.4 2 A2.2 2.2 0 1 0 0.4 6.4 A1.7 2 0 1 1 0.4 2 Z" fill={k % 2 ? '#ffd98a' : '#1f6a56'} />
            </g>
          </g>
        ); })}
      </svg>
      {/* the takjil table along the bottom: es buah, a bowl of kolak steaming, a plate of dates */}
      <svg viewBox="0 0 120 40" className="pointer-events-none absolute -bottom-[16%] left-[-10%] z-[8] w-[120%] overflow-visible" aria-hidden style={{ filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.45))' }}>
        <defs>
          <linearGradient id={syrup} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8aa0" stopOpacity="0.55" /><stop offset="1" stopColor="#e0244a" stopOpacity="0.9" /></linearGradient>
          <linearGradient id={wood} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a8642a" /><stop offset="1" stopColor="#5a2e10" /></linearGradient>
        </defs>
        {/* the table, with a batik runner */}
        <path d="M2 30 L118 30 L114 38 L6 38 Z" fill={`url(#${wood})`} />
        <rect x="24" y="27" width="72" height="5" rx="0.6" fill="#1f6a56" />
        {Array.from({ length: 12 }, (_, k) => <g key={k} transform={`translate(${27 + k * 6} 29.5)`}><path d="M0 -1.6 L1.6 0 L0 1.6 L-1.6 0 Z" fill="#ffd98a" /><circle r="0.45" fill="#0f3d30" /></g>)}
        {/* es buah: a tall glass of red syrup, fruit, ice and a striped straw */}
        <g transform="translate(22 30)">
          <path d="M-7 -24 L7 -24 L5.6 0 L-5.6 0 Z" fill="rgba(255,255,255,0.25)" stroke="#ffffff" strokeWidth="0.6" />
          <path d="M-6.6 -17 L6.6 -17 L5.6 0 L-5.6 0 Z" fill={`url(#${syrup})`} />
          {[[-3, -12, '#ffd24a'], [2.4, -9, '#8ac84a'], [-1, -5, '#ff7a3a'], [3, -3, '#ffffff'], [-3.4, -2.4, '#c8f0ff']].map(([x, y, c], k) => <rect key={k} x={Number(x) - 1.3} y={Number(y) - 1.3} width="2.6" height="2.6" rx="0.5" fill={String(c)} opacity="0.95" transform={`rotate(${k * 23} ${x} ${y})`} />)}
          <path d="M2 -16 L8 -32" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M2 -16 L8 -32" stroke="#e0244a" strokeWidth="1.8" strokeDasharray="1.6 1.6" strokeLinecap="round" />
          <path d="M-5.4 -22 L-4.6 -4" stroke="#ffffff" strokeWidth="0.7" opacity="0.6" />
          <circle cx="-4.6" cy="-9" r="0.5" fill="#fff"><animate attributeName="opacity" values="0;1;0" dur="2.2s" repeatCount="indefinite" /></circle>
        </g>
        {/* kolak: a bowl of banana and palm sugar, steaming */}
        <g transform="translate(60 30)">
          {[-4, 0, 4].map((x, k) => (
            <path key={k} d={`M${x} -12 c-2 -3 2 -5 0 -8 c-2 -3 2 -5 0 -8`} fill="none" stroke="#ffffff" strokeWidth="0.9" strokeLinecap="round" opacity="0">
              <animate attributeName="opacity" values="0;0.7;0" dur="2.6s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="translate" values="0 2;0 -4" dur="2.6s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
            </path>
          ))}
          <ellipse cx="0" cy="-11" rx="12" ry="2.6" fill="#b8642a" />
          <ellipse cx="-4" cy="-11.4" rx="3" ry="1.1" fill="#ffe08a" /><ellipse cx="3" cy="-11" rx="2.6" ry="1" fill="#ffe08a" /><circle cx="0" cy="-10.6" r="1" fill="#f6efe0" />
          <path d="M-12 -11 Q-12 0 0 0 Q12 0 12 -11 Z" fill="#f6efe0" stroke="#2a8a6a" strokeWidth="0.6" />
          <path d="M-10.4 -7 Q0 -3 10.4 -7" fill="none" stroke="#2a8a6a" strokeWidth="1" />
          <path d="M-3 0 L3 0 L4 2 L-4 2 Z" fill="#e8dcc4" />
        </g>
        {/* a plate of dates */}
        <g transform="translate(96 30)">
          <ellipse cx="0" cy="-1.4" rx="12" ry="3.2" fill="#ffd98a" stroke="#a8701a" strokeWidth="0.6" />
          {[[-6, -4, -20], [-2, -5, 10], [2, -4.6, -8], [6, -4, 22], [0, -7, 30]].map(([x, y, r], k) => (
            <g key={k} transform={`translate(${x} ${y}) rotate(${r})`}><ellipse rx="1.9" ry="3" fill="#7a3a12" stroke="#3a1808" strokeWidth="0.35" /><ellipse cx="-0.6" cy="-0.9" rx="0.5" ry="1.2" fill="#c8823a" opacity="0.7" /></g>
          ))}
        </g>
      </svg>
      <span className="pointer-events-none absolute inset-0 z-[5]"><SkinFx fx="stars" color="#ffd98a" /></span>
    </>
  );
}

/** Lantern Night: red lanterns strung across a night street, a big one in the middle swaying and glowing,
 *  sky lanterns rising past a gold full moon, a plum branch and gold sparks drifting up. */
function LanternScene() {
  const sky = Array.from({ length: 7 }, (_, k) => ({ x: 10 + ((k * 41) % 120), d: 7 + (k % 3) * 2, b: k * 1.3, s: 0.6 + (k % 3) * 0.2 }));
  return (
    <g>
      <defs>
        <linearGradient id="ln-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#140418" /><stop offset="0.6" stopColor="#3a0a1c" /><stop offset="1" stopColor="#6a1018" /></linearGradient>
        <radialGradient id="ln-moon" cx="40%" cy="40%" r="60%"><stop offset="0" stopColor="#fff8dc" /><stop offset="1" stopColor="#ffcf6a" /></radialGradient>
        <radialGradient id="ln-glow"><stop offset="0" stopColor="#ffb03a" stopOpacity="0.6" /><stop offset="1" stopColor="#ffb03a" stopOpacity="0" /></radialGradient>
        <linearGradient id="ln-red" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a0a18" /><stop offset="0.5" stopColor="#ff3a3a" /><stop offset="1" stopColor="#8a0a18" /></linearGradient>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#ln-sky)" />
      {Array.from({ length: 16 }, (_, k) => <circle key={k} cx={(k * 37 + 5) % 140} cy={(k * 23 + 4) % 60} r={k % 5 ? 0.5 : 1} fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur={`${1.8 + (k % 4) * 0.6}s`} begin={`${k * 0.2}s`} repeatCount="indefinite" /></circle>)}
      <circle cx="104" cy="32" r="28" fill="url(#ln-glow)" />
      <circle cx="104" cy="32" r="14" fill="url(#ln-moon)" />
      {/* sky lanterns rising */}
      {sky.map((l, k) => (
        <g key={k}>
          <animateTransform attributeName="transform" type="translate" values={`${l.x} 150;${l.x + 6} 70;${l.x - 4} -10`} dur={`${l.d}s`} begin={`${-l.b}s`} repeatCount="indefinite" />
          <g transform={`scale(${l.s})`}>
            <ellipse cx="0" cy="-6" rx="7" ry="9" fill="#ffb03a" opacity="0.3" />
            <path d="M-4 0 L-5 -11 Q0 -13 5 -11 L4 0 Z" fill="#ffcf6a" stroke="#d88a1a" strokeWidth="0.4" />
          </g>
        </g>
      ))}
      {/* roofs at the bottom */}
      <path d="M-10 140 L20 128 L50 140 L50 180 L-10 180 Z M90 140 L120 126 L150 140 L150 180 L90 180 Z" fill="#1a0408" />
      <path d="M-14 140 Q20 124 54 140 M86 140 Q120 122 154 140" fill="none" stroke="#3a0a10" strokeWidth="2.4" />
      <rect x="10" y="146" width="7" height="9" fill="#ffcf6a" opacity="0.8"><animate attributeName="opacity" values="0.6;1;0.6" dur="3s" repeatCount="indefinite" /></rect>
      <rect x="118" y="146" width="7" height="9" fill="#ffb84a" opacity="0.8"><animate attributeName="opacity" values="1;0.7;1" dur="2.6s" repeatCount="indefinite" /></rect>
      {/* a string of small lanterns across the street */}
      <path d="M-10 62 Q70 84 150 58" fill="none" stroke="#2a0a0a" strokeWidth="0.8" />
      {[10, 30, 50, 90, 110, 130].map((x, k) => { const y = 62 + Math.sin((x / 140) * Math.PI) * 20 - (x > 70 ? 3 : 0); return (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g><animateTransform attributeName="transform" type="rotate" values="-8;8;-8" dur={`${2 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
            <circle cy="7" r="7" fill="#ffb03a" opacity="0.25"><animate attributeName="opacity" values="0.1;0.4;0.1" dur="2.4s" begin={`${k * 0.3}s`} repeatCount="indefinite" /></circle>
            <ellipse cy="7" rx="4.4" ry="3.8" fill="url(#ln-red)" stroke="#6a0a14" strokeWidth="0.4" />
            <rect x="-2" y="2.6" width="4" height="1" fill="#ffd25a" /><rect x="-2" y="10.4" width="4" height="1" fill="#ffd25a" />
            <line x1="0" y1="11.4" x2="0" y2="15" stroke="#ffd25a" strokeWidth="0.6" />
          </g>
        </g>
      ); })}
      {/* the big lantern in the middle */}
      <g transform="translate(70 70)">
        <g><animateTransform attributeName="transform" type="rotate" values="-5;5;-5" dur="3.2s" repeatCount="indefinite" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="#ffd25a" strokeWidth="0.8" />
          <circle cy="30" r="30" fill="url(#ln-glow)"><animate attributeName="opacity" values="0.6;1;0.6" dur="2.6s" repeatCount="indefinite" /></circle>
          <rect x="-9" y="7" width="18" height="4" rx="1" fill="#ffd25a" />
          <ellipse cy="28" rx="20" ry="17" fill="url(#ln-red)" stroke="#6a0a14" strokeWidth="0.8" />
          {[-12, -5, 5, 12].map((x) => <path key={x} d={`M${x} 12 Q${x * 1.5} 28 ${x} 44`} fill="none" stroke="#6a0a14" strokeWidth="0.6" opacity="0.7" />)}
          <path d="M0 18 L8 28 L0 38 L-8 28 Z" fill="#ffd25a" opacity="0.9" />
          <circle cy="28" r="2.6" fill="#d4142c" />
          <rect x="-9" y="44" width="18" height="4" rx="1" fill="#ffd25a" />
          <path d="M0 48 L0 52 M-3 52 L3 52 L4 66 L-4 66 Z" stroke="#ffd25a" strokeWidth="0.8" fill="#d4142c" />
        </g>
      </g>
      {/* a plum branch in the corner */}
      <path d="M150 100 C130 96 118 86 110 74 M126 92 C124 84 126 78 130 74" fill="none" stroke="#2a1410" strokeWidth="1.6" strokeLinecap="round" />
      {[[112, 76], [122, 88], [130, 75], [138, 96]].map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((d) => <ellipse key={d} cy="-1.8" rx="1.4" ry="1.9" transform={`rotate(${d})`} fill="#ffc2d4" />)}<circle r="0.8" fill="#ffd25a" /></g>)}
      {/* gold sparks rising */}
      {Array.from({ length: 12 }, (_, k) => (
        <circle key={k} cx={8 + ((k * 31) % 124)} cy={150} r="0.8" fill="#ffd25a">
          <animate attributeName="cy" values="160;30" dur={`${4 + (k % 4)}s`} begin={`-${k * 0.6}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur={`${4 + (k % 4)}s`} begin={`-${k * 0.6}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

/** Lantern Night on a polaroid: a string of red lanterns along the top, swaying, a red envelope tucked in the
 *  corner, a gold tassel hanging at the side, a warm glow and gold sparks. */
/** Moon Heist snapshot (the battle pass's free Undercover polaroid): a night photo from the job. A crescent moon
 *  peeks over the corner, a searchlight sweeps the paper, two laser lines pulse across the bottom, a silver paper
 *  clip holds a little crew ticket, a brass evidence tag swings on its string, and a silver fingerprint is left behind. */
/** Arcade 1987 polaroid: a photo booth strip. A neon edge with pixel lights chasing round it, a ribbon of prize tickets
 *  curling off the bottom corner, a pixel 1UP heart sticker and a joystick token, and PRESS START blinking over the caption. */
function ArcadePolaroid() {
  const u = useId().replace(/:/g, '');
  const dots: [number, number][] = [];
  for (let k = 0; k < 10; k++) dots.push([5 + k * 10, 2.5]);
  for (let k = 0; k < 12; k++) dots.push([97.5, 5 + k * 10]);
  for (let k = 9; k >= 0; k--) dots.push([5 + k * 10, 117.5]);
  for (let k = 11; k >= 0; k--) dots.push([2.5, 5 + k * 10]);
  return (
    <>
      <span className="pointer-events-none absolute inset-0 z-[5]" style={{ boxShadow: 'inset 0 0 0 1.5px #ff5ea8, inset 0 0 0 3px #12052a, inset 0 0 0 4px #5ef2ff, 0 0 18px rgba(255,94,168,0.4)' }} />
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[6] h-full w-full" shapeRendering="crispEdges" aria-hidden>
        <defs><clipPath id={`ac${u}`}><rect width="100" height="120" /></clipPath></defs>
        <g clipPath={`url(#ac${u})`}>
          {dots.map(([x, y], k) => (
            <rect key={k} x={x - 1.2} y={y - 1.2} width="2.4" height="2.4" fill={k % 2 ? '#5ef2ff' : '#ff5ea8'} opacity="0.25">
              <animate attributeName="opacity" values="0.25;1;0.25" dur="2.2s" begin={`${-(k * 2.2) / dots.length}s`} repeatCount="indefinite" />
            </rect>
          ))}
          {/* scanlines over the whole print */}
          {Array.from({ length: 30 }, (_, k) => <rect key={`s${k}`} x="0" y={k * 4} width="100" height="0.6" fill="#12052a" opacity="0.07" />)}
          <text x="50" y="112" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="5.5" fill="#ff5ea8" stroke="#12052a" strokeWidth="0.3" letterSpacing="0.6">
            <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.2s" repeatCount="indefinite" calcMode="discrete" />PRESS START
          </text>
        </g>
      </svg>
      {/* the pixel 1UP heart sticker, top right */}
      <svg viewBox="0 0 9 10" className="pointer-events-none absolute -right-[6%] -top-[5%] z-[8] w-[22%] overflow-visible" shapeRendering="crispEdges" aria-hidden style={{ filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.5))' }}>
        <g transform="rotate(10 4.5 5)">
          <rect x="-0.6" y="-0.6" width="10.2" height="10.6" fill="#ffffff" />
          <g>
            <animateTransform attributeName="transform" type="scale" values="1;1.08;1" additive="sum" dur="1s" repeatCount="indefinite" />
            {['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'].flatMap((row, y) => [...row].map((c, x) => (c === 'x' ? <rect key={`${x}-${y}`} x={1 + x} y={1 + y} width="1" height="1" fill="#ff3a6a" /> : null)))}
            <rect x="1.6" y="2" width="1" height="1" fill="#ffd0dc" />
          </g>
          <text x="4.5" y="9.6" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontWeight="900" fontSize="2.2" fill="#12052a">1UP</text>
        </g>
      </svg>
      {/* a gold joystick token, top left */}
      <svg viewBox="0 0 30 30" className="pointer-events-none absolute -left-[7%] -top-[6%] z-[8] w-[24%] overflow-visible" aria-hidden style={{ filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.5))' }}>
        <circle cx="15" cy="15" r="12" fill="#ffd84a" stroke="#9a6a10" strokeWidth="1.2" />
        <circle cx="15" cy="15" r="9" fill="none" stroke="#9a6a10" strokeWidth="0.5" strokeDasharray="1.2 1" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-14 15 20;14 15 20;-14 15 20" dur="2.4s" repeatCount="indefinite" />
          <rect x="14" y="10" width="2" height="9" fill="#5a3a08" />
          <circle cx="15" cy="9.5" r="3.2" fill="#ff3a6a" stroke="#5a3a08" strokeWidth="0.6" />
          <circle cx="14" cy="8.6" r="0.9" fill="#ffd0dc" />
        </g>
        <rect x="9" y="19" width="12" height="3" rx="1" fill="#5a3a08" />
      </svg>
      {/* prize tickets curling off the bottom left corner */}
      <svg viewBox="0 0 40 30" className="pointer-events-none absolute -bottom-[9%] -left-[9%] z-[8] w-[34%] overflow-visible" aria-hidden style={{ filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.45))' }}>
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-3 30 4;3 30 4;-3 30 4" dur="3s" repeatCount="indefinite" />
          {[0, 1, 2, 3].map((k) => (
            <g key={k} transform={`translate(${26 - k * 7.4} ${4 + k * 5.2}) rotate(${-22 - k * 6})`}>
              <rect x="-3.6" y="-2.6" width="7.2" height="5.2" fill={k % 2 ? '#ff5ea8' : '#ff8ac0'} />
              <circle cx="-3.6" cy="0" r="1" fill="#fff0f6" /><circle cx="3.6" cy="0" r="1" fill="#fff0f6" />
              <path d="M0 -1.6 L0.5 -0.4 L1.7 -0.4 L0.7 0.3 L1.1 1.5 L0 0.8 L-1.1 1.5 L-0.7 0.3 L-1.7 -0.4 L-0.5 -0.4 Z" fill="#ffe45e" />
            </g>
          ))}
        </g>
      </svg>
    </>
  );
}
function HeistPolaroid() {
  const u = useId().replace(/:/g, '');
  return (
    <>
      <span className="pointer-events-none absolute inset-0 z-[5]" style={{ boxShadow: 'inset 0 0 0 1px rgba(207,227,255,0.35), inset 0 0 18px rgba(120,170,255,0.35), 0 0 18px rgba(159,216,255,0.28)' }} />
      {/* the searchlight, swinging across the paper */}
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={`hb${u}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#eaf4ff" stopOpacity="0.32" /><stop offset="1" stopColor="#eaf4ff" stopOpacity="0" /></linearGradient>
          <clipPath id={`hc${u}`}><rect width="100" height="120" /></clipPath>
        </defs>
        <g clipPath={`url(#hc${u})`}>
          <path d="M8 124 L-6 -20 L22 -20 Z" fill={`url(#hb${u})`}>
            <animateTransform attributeName="transform" type="rotate" values="-24 8 124;34 8 124;-24 8 124" dur="7s" repeatCount="indefinite" />
          </path>
          {/* two laser lines over the caption strip */}
          {[[98, 104, 0], [110, 101, 1.1]].map(([y1, y2, d], k) => (
            <g key={k}>
              <line x1="-2" y1={y1} x2="102" y2={y2} stroke="#ff2a4a" strokeWidth="1.6" opacity="0.18"><animate attributeName="opacity" values="0.05;0.28;0.05" dur="2.2s" begin={`${d}s`} repeatCount="indefinite" /></line>
              <line x1="-2" y1={y1} x2="102" y2={y2} stroke="#ff8a9c" strokeWidth="0.35"><animate attributeName="opacity" values="0.2;0.9;0.2" dur="2.2s" begin={`${d}s`} repeatCount="indefinite" /></line>
            </g>
          ))}
        </g>
      </svg>
      {/* the crescent moon peeking over the top right corner */}
      <svg viewBox="0 0 40 40" className="pointer-events-none absolute -right-[12%] -top-[10%] z-[7] w-[34%] overflow-visible" aria-hidden>
        <circle cx="20" cy="20" r="18" fill="#cfe3ff" opacity="0.18"><animate attributeName="opacity" values="0.1;0.3;0.1" dur="4s" repeatCount="indefinite" /></circle>
        <path d="M24 6 A14 14 0 1 0 24 34 A11 11 0 1 1 24 6 Z" fill="#f4f8ff" stroke="#9fb8e0" strokeWidth="0.6" />
        <circle cx="14" cy="16" r="1.6" fill="#d2deef" /><circle cx="12" cy="25" r="1.1" fill="#d2deef" />
        <path d="M30 9 L31 12 L34 13 L31 14 L30 17 L29 14 L26 13 L29 12 Z" fill="#ffffff"><animate attributeName="opacity" values="0;1;0" dur="2.6s" repeatCount="indefinite" /></path>
      </svg>
      {/* a silver paper clip holding a crew ticket */}
      <svg viewBox="0 0 34 30" className="pointer-events-none absolute -left-[7%] -top-[5%] z-[8] w-[30%] overflow-visible" aria-hidden style={{ filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.45))' }}>
        <g transform="rotate(-12 17 15)">
          <rect x="6" y="9" width="24" height="12" rx="1.2" fill="#1c2a55" stroke="#9fb8e0" strokeWidth="0.6" />
          <path d="M10 9 L10 21" stroke="#9fb8e0" strokeWidth="0.4" strokeDasharray="1 1" />
          <path d="M8.6 13.4 A2.2 2.2 0 1 0 8.6 16.6 A1.7 1.7 0 1 1 8.6 13.4 Z" fill="#f4f8ff" />
          <rect x="12.5" y="12" width="14" height="1.6" rx="0.6" fill="#dfe9f7" />
          <rect x="12.5" y="15.2" width="10" height="1.2" rx="0.5" fill="#9fd8ff" opacity="0.8" />
          <rect x="12.5" y="17.6" width="12" height="1" rx="0.5" fill="#dfe9f7" opacity="0.5" />
          <path d="M14 3 L14 19 A3 3 0 0 0 20 19 L20 6 A2.2 2.2 0 0 0 15.6 6 L15.6 17" fill="none" stroke="#eef3fa" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M14 3 L14 19 A3 3 0 0 0 20 19 L20 6" fill="none" stroke="#8d9ab0" strokeWidth="0.35" strokeLinecap="round" />
        </g>
      </svg>
      {/* a brass evidence tag swinging on its string */}
      <svg viewBox="0 0 20 44" className="pointer-events-none absolute -left-[9%] bottom-[6%] z-[8] w-[15%] overflow-visible" aria-hidden>
        <g><animateTransform attributeName="transform" type="rotate" values="-12 10 0;12 10 0;-12 10 0" dur="2.8s" repeatCount="indefinite" />
          <path d="M10 0 C9 6 11 10 10 16" stroke="#dfe9f7" strokeWidth="0.7" fill="none" />
          <path d="M4 18 L10 14 L16 18 L16 38 Q16 40 14 40 L6 40 Q4 40 4 38 Z" fill="#e8c27a" stroke="#7a4a10" strokeWidth="0.6" />
          <circle cx="10" cy="18.4" r="1.3" fill="#1c2a55" stroke="#7a4a10" strokeWidth="0.3" />
          <path d="M11.6 24 A4 4 0 1 0 11.6 32 A3.1 3.1 0 1 1 11.6 24 Z" fill="#1c2a55" />
          <path d="M6.5 35.5 L13.5 35.5" stroke="#7a4a10" strokeWidth="0.6" />
          <rect x="4.4" y="18" width="1.6" height="22" fill="#fff6dc" opacity="0.35"><animate attributeName="x" values="4.4;14;4.4" dur="3.6s" repeatCount="indefinite" /></rect>
        </g>
      </svg>
      {/* the silver fingerprint left on the corner */}
      <svg viewBox="0 0 20 24" className="pointer-events-none absolute bottom-[3%] right-[4%] z-[6] w-[15%]" aria-hidden style={{ opacity: 0.5 }}>
        {[3, 5, 7, 9].map((r, k) => <path key={k} d={`M${10 - r} 13 A${r} ${r * 1.15} 0 0 1 ${10 + r} 13 ${k % 2 ? `L${10 + r} 16 A${r} ${r} 0 0 1 ${10 - r * 0.4} ${13 + r}` : ''}`} fill="none" stroke="#cfe3ff" strokeWidth="0.7" strokeLinecap="round" strokeDasharray={k === 2 ? '6 1.5' : undefined} />)}
      </svg>
      <span className="pointer-events-none absolute inset-0 z-[5]"><SkinFx fx="stars" color="#cfe3ff" /></span>
    </>
  );
}

function LanternPolaroid() {
  const lan = [8, 30, 52, 74, 96];
  return (
    <>
      <span className="skin-breathe pointer-events-none absolute inset-0 z-[5]" style={{ boxShadow: 'inset 0 0 14px rgba(255,160,60,0.5), 0 0 16px rgba(255,90,60,0.35)' }} />
      <svg viewBox="0 0 104 26" className="pointer-events-none absolute -top-[6%] left-[-2%] z-[7] w-[104%] overflow-visible" aria-hidden>
        <path d="M0 3 Q52 12 104 3" fill="none" stroke="#5a0a10" strokeWidth="0.8" />
        {lan.map((x, k) => { const y = 3 + Math.sin((x / 104) * Math.PI) * 8; return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-9;9;-9" dur={`${2 + (k % 3) * 0.4}s`} repeatCount="indefinite" />
              <circle cy="7" r="7" fill="#ffb03a" opacity="0.25"><animate attributeName="opacity" values="0.1;0.45;0.1" dur="2.2s" begin={`${k * 0.3}s`} repeatCount="indefinite" /></circle>
              <rect x="-2.4" y="1.4" width="4.8" height="1.2" fill="#ffd25a" />
              <ellipse cy="7" rx="5" ry="4.4" fill="#d4142c" stroke="#7a0a14" strokeWidth="0.4" />
              <ellipse cy="7" rx="2" ry="4.4" fill="none" stroke="#7a0a14" strokeWidth="0.35" />
              <rect x="-2.4" y="11.2" width="4.8" height="1.2" fill="#ffd25a" />
              <line x1="0" y1="12.4" x2="0" y2="17" stroke="#ffd25a" strokeWidth="0.7" />
            </g>
          </g>
        ); })}
      </svg>
      {/* a red envelope tucked into the bottom right corner */}
      <svg viewBox="0 0 30 40" className="pointer-events-none absolute -bottom-[8%] -right-[10%] z-[8] w-[26%] overflow-visible" aria-hidden style={{ transform: 'rotate(18deg)', filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.4))' }}>
        <rect x="2" y="2" width="26" height="36" rx="2" fill="#d4142c" stroke="#7a0a14" strokeWidth="0.8" />
        <path d="M2 4 L15 14 L28 4" fill="#b00a20" stroke="#7a0a14" strokeWidth="0.6" />
        <circle cx="15" cy="15" r="4" fill="#ffd25a" stroke="#b8862a" strokeWidth="0.5" />
        <rect x="13.6" y="13.6" width="2.8" height="2.8" fill="#d4142c" />
        <path d="M7 28 L23 28 M7 32 L23 32" stroke="#ffd25a" strokeWidth="0.7" opacity="0.7" />
      </svg>
      {/* a gold tassel swinging at the left */}
      <svg viewBox="0 0 20 50" className="pointer-events-none absolute -left-[10%] top-[30%] z-[8] w-[14%] overflow-visible" aria-hidden>
        <g><animateTransform attributeName="transform" type="rotate" values="-10 10 0;10 10 0;-10 10 0" dur="2.6s" repeatCount="indefinite" />
          <path d="M10 0 L10 12" stroke="#d4142c" strokeWidth="1.4" />
          <g transform="translate(10 16) rotate(45)"><rect x="-4" y="-4" width="8" height="8" fill="none" stroke="#d4142c" strokeWidth="1.8" /><rect x="-1.6" y="-1.6" width="3.2" height="3.2" fill="#ffd25a" /></g>
          <path d="M7 22 L13 22 L14 42 L6 42 Z" fill="#ffd25a" stroke="#b8862a" strokeWidth="0.5" />
        </g>
      </svg>
      <span className="pointer-events-none absolute inset-0 z-[5]"><SkinFx fx="stars" color="#ffd25a" /></span>
    </>
  );
}

/* ---------------------------------------------------------------- Sunkiss (Mafia cards, 1–22 January) */

/** a four-point twinkle at (x, y) */
function Twinkle({ x, y, s, c = '#fff', d = 0, dur = 2 }: { x: number; y: number; s: number; c?: string; d?: number; dur?: number }) {
  return (
    <path d={`M${x} ${y - s} L${x + s * 0.25} ${y - s * 0.25} L${x + s} ${y} L${x + s * 0.25} ${y + s * 0.25} L${x} ${y + s} L${x - s * 0.25} ${y + s * 0.25} L${x - s} ${y} L${x - s * 0.25} ${y - s * 0.25} Z`} fill={c} opacity="0">
      <animate attributeName="opacity" values="0;1;0" dur={`${dur}s`} begin={`${d}s`} repeatCount="indefinite" />
    </path>
  );
}

/** Sunkissed Riviera (Mythical): the sun sinks into a glittering sea and climbs back, its light running
 *  down the water; a yacht drifts across, gulls wheel, a palm sways in the evening wind. */
function SunkissScene() {
  return (
    <g>
      <defs>
        <linearGradient id="sk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1a4a" /><stop offset="0.45" stopColor="#c8406a" /><stop offset="0.85" stopColor="#ff9a4a" /><stop offset="1" stopColor="#ffd27a" /></linearGradient>
        <linearGradient id="sk-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8a6a" /><stop offset="0.35" stopColor="#7a4a8a" /><stop offset="1" stopColor="#0e2a5a" /></linearGradient>
        <linearGradient id="sk-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6c4" /><stop offset="0.6" stopColor="#ffc04a" /><stop offset="1" stopColor="#ff6a4a" /></linearGradient>
        <radialGradient id="sk-glow"><stop offset="0" stopColor="#ffe08a" stopOpacity="0.8" /><stop offset="1" stopColor="#ff8a4a" stopOpacity="0" /></radialGradient>
        <clipPath id="sk-above"><rect x="-10" y="-10" width="160" height="112" /></clipPath>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#sk-sky)" />
      {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={(k * 41 + 9) % 140} cy={(k * 17 + 6) % 40} r={k % 3 ? 0.5 : 0.9} fill="#fff"><animate attributeName="opacity" values="0.15;0.9;0.15" dur={`${2 + (k % 3) * 0.7}s`} begin={`${k * 0.3}s`} repeatCount="indefinite" /></circle>)}
      {/* the sun, sinking and rising again, with retro bands across its lower half */}
      <circle cx="70" cy="92" r="44" fill="url(#sk-glow)"><animate attributeName="r" values="40;48;40" dur="4s" repeatCount="indefinite" /></circle>
      <g clipPath="url(#sk-above)">
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 -6;0 10;0 -6" dur="12s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
          <circle cx="70" cy="90" r="22" fill="url(#sk-sun)" />
          {[94, 99, 104, 108].map((y, k) => <rect key={y} x="46" y={y} width="48" height={1.2 + k * 0.5} fill="#ff7a5a" opacity="0.85" />)}
        </g>
      </g>
      {/* a thin cloud passing in front of it */}
      <g opacity="0.55">
        <animateTransform attributeName="transform" type="translate" values="-60 0;160 0" dur="22s" repeatCount="indefinite" />
        <path d="M0 74 h30 q6 0 4 -4 q-2 -4 -8 -2 q-4 -6 -12 -2 q-8 -2 -10 4 q-6 0 -4 4 z" fill="#ffd0b0" />
      </g>
      {/* the sea */}
      <rect x="-10" y="102" width="160" height="80" fill="url(#sk-sea)" />
      <line x1="-10" y1="102" x2="150" y2="102" stroke="#ffe0a0" strokeWidth="0.8" opacity="0.9" />
      {/* the sun's road on the water, shimmering */}
      {Array.from({ length: 11 }, (_, k) => { const y = 106 + k * 5.6; const w = 30 - k * 1.6; return (
        <rect key={k} x={70 - w / 2} y={y} width={w} height="1.6" rx="0.8" fill="#ffe08a" opacity="0.8">
          <animate attributeName="opacity" values="0.25;0.95;0.25" dur={`${1.4 + (k % 3) * 0.4}s`} begin={`${k * 0.17}s`} repeatCount="indefinite" />
          <animate attributeName="x" values={`${70 - w / 2 - 3};${70 - w / 2 + 3};${70 - w / 2 - 3}`} dur={`${2.2 + (k % 2)}s`} repeatCount="indefinite" />
        </rect>
      ); })}
      {/* little waves rolling */}
      {Array.from({ length: 8 }, (_, k) => (
        <path key={`w${k}`} d={`M${(k * 37) % 130} ${118 + (k % 4) * 12} q4 -2.4 8 0 q4 2.4 8 0`} stroke="#ffc8a8" strokeWidth="0.7" fill="none" opacity="0.5">
          <animateTransform attributeName="transform" type="translate" values="0 0;10 0;0 0" dur={`${3 + (k % 3)}s`} repeatCount="indefinite" />
        </path>
      ))}
      {[[30, 112], [104, 120], [52, 140], [118, 150], [22, 156]].map(([x, y], k) => <Twinkle key={`t${k}`} x={x} y={y} s={2.6} c="#fff6d0" d={k * 0.5} dur={1.8} />)}
      {/* the yacht drifting across the horizon */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="-40 0;160 0" dur="26s" repeatCount="indefinite" />
        <g><animateTransform attributeName="transform" type="rotate" values="-2 20 100;2 20 100;-2 20 100" dur="2.6s" repeatCount="indefinite" />
          <path d="M6 99 h28 l-4 4 h-21 z" fill="#2a1430" />
          <path d="M18 98 V80 L30 97 Z" fill="#fff2e4" opacity="0.92" />
          <path d="M17 98 V84 L9 97 Z" fill="#ffd8c4" opacity="0.85" />
          <line x1="18" y1="79" x2="18" y2="99" stroke="#2a1430" strokeWidth="0.8" />
        </g>
      </g>
      {/* gulls */}
      {[0, 1, 2].map((k) => (
        <g key={`g${k}`}>
          <animateTransform attributeName="transform" type="translate" values={`${-20 - k * 14} ${40 + k * 9};${150} ${30 + k * 6}`} dur={`${14 + k * 3}s`} begin={`${-k * 4}s`} repeatCount="indefinite" />
          <path d="M-5 0 q2.5 -3 5 0 q2.5 -3 5 0" stroke="#2a1430" strokeWidth="1.1" fill="none" strokeLinecap="round">
            <animateTransform attributeName="transform" type="scale" values="1 1;1 0.3;1 1" dur="0.8s" begin={`${k * 0.2}s`} repeatCount="indefinite" />
          </path>
        </g>
      ))}
      {/* a palm leaning in from the left, its fronds swaying */}
      <path d="M-4 170 C 6 140, 10 110, 22 72" stroke="#1e0a1e" strokeWidth="4.4" fill="none" strokeLinecap="round" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-5 22 72;6 22 72;-5 22 72" dur="3.6s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
        {[[-40, 22], [-10, 26], [20, 24], [48, 20], [80, 16], [140, 18]].map(([a, l], k) => {
          const r = (a * Math.PI) / 180; const x2 = 22 + Math.cos(r) * l, y2 = 72 - Math.sin(r) * l * 0.6 + l * 0.35;
          return <path key={k} d={`M22 72 Q ${22 + Math.cos(r) * l * 0.5} ${72 - l * 0.45} ${x2} ${y2}`} stroke="#1e0a1e" strokeWidth="3.6" fill="none" strokeLinecap="round" />;
        })}
        <circle cx="22" cy="74" r="2.4" fill="#1e0a1e" /><circle cx="25" cy="76" r="2.2" fill="#1e0a1e" />
      </g>
      {/* a gold frame with a sun at the top */}
      <rect x="5" y="5" width="130" height="160" rx="6" fill="none" stroke="#ffe0a0" strokeWidth="1.2" opacity="0.85" />
      <g transform="translate(70 7)">
        <circle r="5.4" fill="#ffc04a" stroke="#fff2c4" strokeWidth="1" />
        <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="10s" repeatCount="indefinite" />
          {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return <line key={k} x1={Math.cos(a) * 7} y1={Math.sin(a) * 7} x2={Math.cos(a) * 9.6} y2={Math.sin(a) * 9.6} stroke="#ffe08a" strokeWidth="1.2" strokeLinecap="round" />; })}
        </g>
      </g>
    </g>
  );
}

/** Poolside Don (Legendary): a sunny pool, light dancing on the water, a flamingo float bobbing round and a
 *  cocktail with a paper umbrella on the edge. */
function PoolsideScene() {
  return (
    <g>
      <defs>
        <linearGradient id="ps-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8ae8ff" /><stop offset="1" stopColor="#1a8ac8" /></linearGradient>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#ps-water)" />
      {/* the light on the water: a net of wobbling lines */}
      {Array.from({ length: 7 }, (_, k) => (
        <path key={k} d={`M-10 ${20 + k * 22} q 12 -6 24 0 t 24 0 t 24 0 t 24 0 t 24 0 t 24 0 t 24 0`} stroke="#ffffff" strokeWidth="1.3" fill="none" opacity="0.4">
          <animateTransform attributeName="transform" type="translate" values={`0 0;${k % 2 ? 12 : -12} 3;0 0`} dur={`${3 + (k % 3) * 0.7}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* the pool edge: white tiles along the top */}
      <rect x="-10" y="-10" width="160" height="22" fill="#f4fbff" />
      {Array.from({ length: 10 }, (_, k) => <line key={`tl${k}`} x1={k * 15} y1="-10" x2={k * 15} y2="12" stroke="#bfe0f0" strokeWidth="0.8" />)}
      <line x1="-10" y1="12" x2="150" y2="12" stroke="#5ab8e0" strokeWidth="1.4" />
      {/* the cocktail on the edge */}
      <g transform="translate(112 -2)">
        <path d="M-6 0 h12 l-6 7 z" fill="#ff8a4a" stroke="#fff" strokeWidth="0.5" />
        <line x1="0" y1="7" x2="0" y2="12" stroke="#fff" strokeWidth="0.8" />
        <line x1="-3" y1="12" x2="3" y2="12" stroke="#fff" strokeWidth="0.8" />
        <path d="M2 -1 l4 -8" stroke="#8a5a2a" strokeWidth="0.6" />
        <path d="M0 -9 q6 -5 12 0 z" fill="#ff5a8a" />
        <circle cx="-4" cy="-1" r="1.6" fill="#ffd24a" />
      </g>
      {/* ripples */}
      {[0, 1, 2].map((k) => (
        <ellipse key={`r${k}`} cx="70" cy="104" rx="20" ry="7" fill="none" stroke="#fff" strokeWidth="1" opacity="0">
          <animate attributeName="rx" values="20;56" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
          <animate attributeName="ry" values="7;20" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0" dur="3s" begin={`${k}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
      {/* the flamingo float, drifting and bobbing */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="-10 0;10 -4;-10 0" dur="6s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
        <g><animateTransform attributeName="transform" type="rotate" values="-4 70 100;4 70 100;-4 70 100" dur="2.4s" repeatCount="indefinite" />
          <ellipse cx="70" cy="104" rx="26" ry="10" fill="#e8508a" />
          <ellipse cx="70" cy="101" rx="26" ry="9" fill="#ff8ab8" />
          <ellipse cx="70" cy="101" rx="13" ry="4.4" fill="url(#ps-water)" />
          <path d="M88 98 C 98 92, 96 76, 88 70 C 82 66, 78 72, 82 76" stroke="#ff8ab8" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M80 74 l-6 3 l5 1 z" fill="#2a1a2a" />
          <circle cx="85" cy="72" r="1" fill="#2a1a2a" />
          {/* the Don's shades */}
          <rect x="82" y="70" width="7" height="2.6" rx="1.2" fill="#2a1a2a" />
        </g>
      </g>
      {[[24, 40], [120, 60], [30, 140], [110, 140]].map(([x, y], k) => <Twinkle key={`t${k}`} x={x} y={y} s={3} d={k * 0.6} />)}
    </g>
  );
}

/** Gold Aviators (Legendary): a pair of gold aviator shades, the sunset and a palm caught in the lenses,
 *  a gleam sliding across now and then. */
function AviatorScene() {
  const lens = 'M0 0 C 0 -8, 10 -10, 22 -10 C 32 -10, 34 -4, 32 4 C 30 14, 22 18, 14 18 C 4 18, 0 10, 0 0 Z';
  return (
    <g>
      <defs>
        <linearGradient id="av-lens" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a1a3a" /><stop offset="0.5" stopColor="#ff5a6a" /><stop offset="0.75" stopColor="#ffb04a" /><stop offset="1" stopColor="#2a1a3a" /></linearGradient>
        <linearGradient id="av-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2b0" /><stop offset="0.5" stopColor="#e8b03a" /><stop offset="1" stopColor="#8a5a14" /></linearGradient>
        <linearGradient id="av-gleam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id="av-clip"><path d={lens} transform="translate(32 78)" /><path d={lens} transform="translate(108 78) scale(-1 1)" /></clipPath>
      </defs>
      <circle cx="70" cy="86" r="62" fill="#ffb04a" opacity="0.18"><animate attributeName="r" values="56;66;56" dur="3.4s" repeatCount="indefinite" /></circle>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="3s" repeatCount="indefinite" />
        {/* lenses with the sunset in them */}
        <g clipPath="url(#av-clip)">
          <rect x="20" y="60" width="100" height="40" fill="url(#av-lens)" />
          <circle cx="50" cy="86" r="6" fill="#ffe08a" /><circle cx="90" cy="86" r="6" fill="#ffe08a" />
          {[42, 82].map((x) => <path key={x} d={`M${x} 98 C ${x + 1} 92, ${x + 2} 86, ${x + 5} 80 M${x + 5} 80 q-6 -1 -9 3 M${x + 5} 80 q6 -2 9 2 M${x + 5} 80 q-2 -5 -7 -6`} stroke="#1e0a1e" strokeWidth="1.2" fill="none" />)}
          <rect x="-40" y="56" width="26" height="50" fill="url(#av-gleam)" transform="skewX(-22)">
            <animate attributeName="x" values="-40;-40;150" keyTimes="0;0.55;1" dur="3.8s" repeatCount="indefinite" />
          </rect>
        </g>
        <path d={lens} transform="translate(32 78)" fill="none" stroke="url(#av-gold)" strokeWidth="2.2" />
        <path d={lens} transform="translate(108 78) scale(-1 1)" fill="none" stroke="url(#av-gold)" strokeWidth="2.2" />
        {/* bridge and arms */}
        <path d="M54 70 Q 70 62 86 70" stroke="url(#av-gold)" strokeWidth="2" fill="none" />
        <path d="M58 75 Q 70 70 82 75" stroke="url(#av-gold)" strokeWidth="1.2" fill="none" />
        <path d="M32 74 L 14 70 M108 74 L 126 70" stroke="url(#av-gold)" strokeWidth="2" strokeLinecap="round" />
      </g>
      {[[20, 36], [118, 40], [70, 130], [28, 128]].map(([x, y], k) => <Twinkle key={k} x={x} y={y} s={3.4} c="#ffe8a8" d={k * 0.5} />)}
    </g>
  );
}

/** The summer Epics: a pattern and a small mark in the middle. */
function SummerPattern({ kind }: { kind: 'palms' | 'orangeslice' }) {
  const items = Array.from({ length: 12 }, (_, k) => ({ x: 18 + (k % 3) * 52 + (Math.floor(k / 3) % 2) * 26, y: 18 + Math.floor(k / 3) * 38 }));
  const leaf = (x: number, y: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) rotate(${(k * 37) % 90 - 45})`} opacity="0.55">
      <path d="M0 10 C 0 2, 0 -6, 0 -12" stroke="#2a7a4a" strokeWidth="1" fill="none" />
      {[-8, -3, 2, 7].map((yy, i) => <path key={i} d={`M0 ${yy} q-7 -2 -10 2 M0 ${yy} q7 -2 10 2`} stroke="#2a7a4a" strokeWidth="2" fill="none" strokeLinecap="round" />)}
    </g>
  );
  const slice = (x: number, y: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) rotate(${k * 29})`} opacity="0.6">
      <circle r="8" fill="#ffb03a" /><circle r="6.6" fill="#ffe08a" />
      {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <line key={i} x1="0" y1="0" x2={Math.cos(a) * 6.6} y2={Math.sin(a) * 6.6} stroke="#ffb03a" strokeWidth="0.8" />; })}
    </g>
  );
  return (
    <g>
      {kind === 'palms' && Array.from({ length: 6 }, (_, k) => <circle key={`sp${k}`} cx={(k * 47 + 20) % 130} cy={(k * 31 + 30) % 150} r={8 + (k % 3) * 4} fill="#fff6c4" opacity="0.4"><animate attributeName="opacity" values="0.15;0.5;0.15" dur={`${2.4 + (k % 3) * 0.6}s`} begin={`${k * 0.4}s`} repeatCount="indefinite" /></circle>)}
      {items.map((p, k) => (kind === 'palms' ? leaf(p.x, p.y, k) : slice(p.x, p.y, k)))}
      <g transform="translate(70 76)">
        <circle r="24" fill="rgba(255,255,255,0.7)" stroke={kind === 'palms' ? '#2a7a4a' : '#ff8a1a'} strokeWidth="1.4" />
        <g>
          <animateTransform attributeName="transform" type="scale" values="1;1.08;1" dur="1.8s" repeatCount="indefinite" />
          {kind === 'palms' ? (
            <g><circle cy="-4" r="9" fill="#ffb04a" /><path d="M-2 16 C 0 8, 2 2, 4 -4" stroke="#6a3a1a" strokeWidth="2.4" fill="none" /><path d="M4 -4 q-10 -4 -14 2 M4 -4 q10 -4 14 2 M4 -4 q-4 -8 -10 -8 M4 -4 q6 -8 11 -6" stroke="#2a7a4a" strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
          ) : (
            <g><circle r="13" fill="#ff8a1a" /><circle r="11" fill="#ffd24a" />{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <line key={i} x1="0" y1="0" x2={Math.cos(a) * 11} y2={Math.sin(a) * 11} stroke="#ff8a1a" strokeWidth="1.1" />; })}<circle r="2" fill="#fff6d0" /></g>
          )}
        </g>
      </g>
    </g>
  );
}

/* ---------------------------------------------------------------- Aether and The Wind (Mafia cards, 22 January – 12 February) */

/** Aether (Mythical): above the clouds the wind writes itself in gold, a sigil turns in the middle, its star
 *  breathing, feathers ride the currents and the clouds drift past on both sides. */
function AetherScene() {
  return (
    <g>
      <defs>
        <linearGradient id="ae-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a7ad8" /><stop offset="0.55" stopColor="#a8d0ff" /><stop offset="1" stopColor="#f0f8ff" /></linearGradient>
        <radialGradient id="ae-core"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#fff2c4" stopOpacity="0.8" /><stop offset="1" stopColor="#f2d58a" stopOpacity="0" /></radialGradient>
        <linearGradient id="ae-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6c8" /><stop offset="0.5" stopColor="#f2c94a" /><stop offset="1" stopColor="#c99a20" /></linearGradient>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#ae-sky)" />
      {/* clouds drifting both ways */}
      {[[18, 1, 30, 0.9], [44, -1, 24, 0.7], [128, 1, 26, 0.9], [150, -1, 34, 1]].map(([y, dir, dur, s], k) => (
        <g key={k} opacity="0.85">
          <animateTransform attributeName="transform" type="translate" values={dir > 0 ? '-70 0;170 0' : '170 0;-70 0'} dur={`${dur}s`} begin={`${-k * 7}s`} repeatCount="indefinite" />
          <path d={`M0 ${y} h${40 * s} q${8 * s} 0 ${6 * s} -${6 * s} q-${3 * s} -${6 * s} -${11 * s} -${3 * s} q-${5 * s} -${9 * s} -${16 * s} -${3 * s} q-${11 * s} -${3 * s} -${14 * s} ${6 * s} q-${8 * s} 0 -${5 * s} ${6 * s} z`} fill="#ffffff" />
        </g>
      ))}
      {/* the wind, writing itself across the card */}
      {[
        'M-6 60 C 20 40, 40 80, 64 58 S 110 40, 146 62',
        'M-6 104 C 24 88, 46 122, 74 100 S 116 86, 146 108',
        'M10 136 C 30 124, 50 146, 70 132 S 104 120, 134 138',
        'M14 30 C 34 22, 50 40, 70 30 S 100 18, 126 32'
      ].map((d, k) => (
        <path key={`w${k}`} d={d} fill="none" stroke={k % 2 ? '#ffffff' : 'url(#ae-gold)'} strokeWidth={k === 3 ? 0.8 : 1.3} strokeLinecap="round" strokeDasharray="190" strokeDashoffset="190" opacity="0.9">
          <animate attributeName="stroke-dashoffset" values="190;0;-190" dur={`${4 + k * 0.7}s`} begin={`${k * 0.9}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* the sigil */}
      <g transform="translate(70 82)">
        <circle r="34" fill="url(#ae-core)"><animate attributeName="r" values="30;38;30" dur="3s" repeatCount="indefinite" /></circle>
        <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="24s" repeatCount="indefinite" />
          <circle r="26" fill="none" stroke="url(#ae-gold)" strokeWidth="1.2" />
          <circle r="22" fill="none" stroke="#fff" strokeWidth="0.5" strokeDasharray="1.4 2.4" />
          {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <path key={i} d={`M${Math.cos(a) * 24} ${Math.sin(a) * 24} l${Math.cos(a + 1.6) * 2} ${Math.sin(a + 1.6) * 2} l${Math.cos(a) * 3} ${Math.sin(a) * 3}`} stroke="#c99a20" strokeWidth="0.9" fill="none" />; })}
        </g>
        <g><animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="14s" repeatCount="indefinite" />
          {[0, 1, 2].map((i) => <path key={i} d="M0 -16 C 8 -14, 12 -6, 8 0" transform={`rotate(${i * 120})`} stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />)}
        </g>
        <path d="M0 -13 C 1.4 -3, 3 -1.4, 13 0 C 3 1.4, 1.4 3, 0 13 C -1.4 3, -3 1.4, -13 0 C -3 -1.4, -1.4 -3, 0 -13 Z" fill="url(#ae-gold)" stroke="#fff6d0" strokeWidth="0.6">
          <animateTransform attributeName="transform" type="scale" values="0.9;1.1;0.9" dur="3s" repeatCount="indefinite" />
        </path>
      </g>
      {/* feathers riding the wind */}
      {[0, 1, 2, 3].map((k) => (
        <g key={`f${k}`}>
          <animateTransform attributeName="transform" type="translate" values={`${-20} ${30 + k * 30};${70} ${10 + k * 34};${160} ${36 + k * 28}`} dur={`${7 + k * 1.4}s`} begin={`${-k * 2}s`} repeatCount="indefinite" />
          <g><animateTransform attributeName="transform" type="rotate" values="-30;40;-30" dur={`${2.4 + k * 0.4}s`} repeatCount="indefinite" />
            <path d="M0 -7 C 4 -3, 4 3, 0 7 C -4 3, -4 -3, 0 -7 Z M0 -7 V 9" fill="#ffffff" stroke="#c9a36a" strokeWidth="0.5" />
          </g>
        </g>
      ))}
      {[[24, 70], [116, 96], [40, 150], [104, 20]].map(([x, y], k) => <Twinkle key={`t${k}`} x={x} y={y} s={3} c="#fff6d0" d={k * 0.45} />)}
      <rect x="5" y="5" width="130" height="160" rx="6" fill="none" stroke="url(#ae-gold)" strokeWidth="1.4" />
      <rect x="9" y="9" width="122" height="152" rx="4" fill="none" stroke="#fff" strokeWidth="0.5" opacity="0.8" />
    </g>
  );
}

/** Wind Chimes (Legendary): a night porch, five silver chimes swinging in the breeze, rings of sound
 *  spreading from them and a paper tag fluttering below. */
function ChimesScene() {
  const tubes = [[-20, 46], [-10, 58], [0, 68], [10, 56], [20, 44]];
  return (
    <g>
      {Array.from({ length: 14 }, (_, k) => <circle key={k} cx={(k * 37 + 8) % 140} cy={(k * 29 + 6) % 150} r={k % 4 ? 0.6 : 1.1} fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur={`${1.8 + (k % 3) * 0.6}s`} begin={`${k * 0.25}s`} repeatCount="indefinite" /></circle>)}
      <circle cx="112" cy="26" r="10" fill="#f4f8ff" opacity="0.9" /><circle cx="116" cy="23" r="9" fill="#2a4278" />
      <line x1="70" y1="-10" x2="70" y2="22" stroke="#d8e8ff" strokeWidth="0.8" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-6 70 22;6 70 22;-6 70 22" dur="3.2s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
        <ellipse cx="70" cy="24" rx="26" ry="4" fill="#8a6a4a" stroke="#d8c0a0" strokeWidth="0.8" />
        {tubes.map(([dx, len], k) => (
          <g key={k}>
            <animateTransform attributeName="transform" type="rotate" values={`${-8 + k * 2} ${70 + dx} 26;${10 - k * 2} ${70 + dx} 26;${-8 + k * 2} ${70 + dx} 26`} dur={`${1.6 + k * 0.23}s`} repeatCount="indefinite" />
            <line x1={70 + dx} y1="26" x2={70 + dx} y2="32" stroke="#d8e8ff" strokeWidth="0.5" />
            <rect x={70 + dx - 2.6} y="32" width="5.2" height={len} rx="2.6" fill="url(#ch-silver)" stroke="#a8b8d8" strokeWidth="0.5" />
          </g>
        ))}
        <line x1="70" y1="26" x2="70" y2="116" stroke="#d8e8ff" strokeWidth="0.5" />
        <circle cx="70" cy="104" r="5" fill="#d8e8ff" />
        <g><animateTransform attributeName="transform" type="rotate" values="-20 70 116;24 70 116;-20 70 116" dur="1.4s" repeatCount="indefinite" />
          <rect x="64" y="116" width="12" height="22" rx="1.6" fill="#fff6e8" stroke="#d8c0a0" strokeWidth="0.5" />
          <path d="M67 122 h6 M67 126 h6 M67 130 h4" stroke="#5a6a9a" strokeWidth="0.7" />
        </g>
      </g>
      <defs><linearGradient id="ch-silver" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a9ab8" /><stop offset="0.45" stopColor="#ffffff" /><stop offset="1" stopColor="#8a9ab8" /></linearGradient></defs>
      {[0, 1, 2].map((k) => (
        <circle key={`r${k}`} cx="70" cy="70" r="20" fill="none" stroke="#d8e8ff" strokeWidth="1" opacity="0">
          <animate attributeName="r" values="20;66" dur="2.6s" begin={`${k * 0.86}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0" dur="2.6s" begin={`${k * 0.86}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

/** Skyward Feather (Legendary): one great white-and-gold feather drifting on the wind, sparkles trailing it. */
function FeatherScene() {
  return (
    <g>
      <defs><linearGradient id="fe-vane" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" /><stop offset="0.7" stopColor="#f4ecdc" /><stop offset="1" stopColor="#e2c88a" /></linearGradient></defs>
      {[30, 60, 120, 146].map((y, k) => (
        <path key={k} d={`M-10 ${y} q 30 -8 60 0 t 60 0 t 60 0`} stroke="#a8c4e8" strokeWidth="1" fill="none" strokeDasharray="20 14" opacity="0.7">
          <animate attributeName="stroke-dashoffset" values="0;-68" dur={`${2 + k * 0.4}s`} repeatCount="indefinite" />
        </path>
      ))}
      <g>
        <animateTransform attributeName="transform" type="translate" values="-6 -4;8 6;-6 -4" dur="5s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
        <g><animateTransform attributeName="transform" type="rotate" values="-14 70 84;6 70 84;-14 70 84" dur="5s" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
          <path d="M70 26 C 92 44, 96 86, 74 134 L 70 140 L 66 134 C 46 90, 48 48, 70 26 Z" fill="url(#fe-vane)" stroke="#c9a36a" strokeWidth="0.8" />
          <path d="M70 26 C 71 60, 71 100, 70 148" stroke="#c9a36a" strokeWidth="1.4" fill="none" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M70 ${40 + i * 10} q ${i % 2 ? 12 : -12} 4 ${i % 2 ? 18 : -18} 12`} stroke="#d8c8a8" strokeWidth="0.6" fill="none" />)}
          <path d="M66 120 l-8 6 M74 116 l9 5" stroke="#fff" strokeWidth="1" />
        </g>
      </g>
      {Array.from({ length: 6 }, (_, k) => <Twinkle key={k} x={40 + ((k * 23) % 60)} y={150 - k * 8} s={2.6} c="#f2d58a" d={k * 0.35} dur={1.6} />)}
    </g>
  );
}

/** The sky Epics: a pattern of gusts or silver-lined clouds and a small mark in the middle. */
function SkyPattern({ kind }: { kind: 'gust' | 'lining' }) {
  const items = Array.from({ length: 12 }, (_, k) => ({ x: 18 + (k % 3) * 52 + (Math.floor(k / 3) % 2) * 26, y: 18 + Math.floor(k / 3) * 38 }));
  const ink = kind === 'gust' ? '#5a8ac8' : '#ffffff';
  return (
    <g>
      {items.map((p, k) => kind === 'gust'
        ? <path key={k} d="M-10 0 h12 a4 4 0 1 0 -4 -4 M-12 5 h18 a4 4 0 1 1 -4 4" transform={`translate(${p.x} ${p.y})`} stroke={ink} strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.5" />
        : <path key={k} d="M-9 3 a4 4 0 0 1 2 -7 a5 5 0 0 1 9 -1 a4 4 0 0 1 4 8 z" transform={`translate(${p.x} ${p.y})`} fill="rgba(255,255,255,0.25)" stroke={ink} strokeWidth="0.9" opacity="0.85" />)}
      <g transform="translate(70 76)">
        <circle r="24" fill="rgba(255,255,255,0.75)" stroke={kind === 'gust' ? '#5a8ac8' : '#c8d4e8'} strokeWidth="1.4" />
        <g>
          <animateTransform attributeName="transform" type="scale" values="1;1.08;1" dur="1.8s" repeatCount="indefinite" />
          {kind === 'gust'
            ? <path d="M-14 -4 h18 a6 6 0 1 0 -6 -6 M-16 4 h26 a6 6 0 1 1 -6 6" stroke="#3a6ab8" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            : <g><path d="M-16 6 a7 7 0 0 1 3 -13 a10 10 0 0 1 18 -2 a8 8 0 0 1 9 15 z" fill="#8a9ab8" stroke="#ffffff" strokeWidth="2" /><path d="M-14 8 a7 7 0 0 1 2 -12" stroke="#fff" strokeWidth="1.2" fill="none" /></g>}
        </g>
      </g>
    </g>
  );
}

/** Card backs drawn as a scene, by their fx: the title at the bottom and the rarity in the corner. */

/* ------------------------------------------------ Sovereign: the paid track of Moon's Battle Pass I (Moon Heist) */
const HX = '#05070f';
/** A thin gold border with a small moon in each corner, for the heist cards. */
function HeistCorners() {
  const c = (x: number, y: number, sx: number, sy: number) => (
    <g transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
      <path d="M0 16 L0 0 L16 0" fill="none" stroke="#e8c27a" strokeWidth="1" />
      <circle cx="4" cy="4" r="1.6" fill="#fff6dc" />
    </g>
  );
  return <>{c(5, 5, 1, 1)}{c(135, 5, -1, 1)}{c(5, 165, 1, -1)}{c(135, 165, -1, -1)}</>;
}
/** A falling gold coin that tumbles. */
function HeistCoin({ x, y, dx, dy, d, b }: { x: number; y: number; dx: number; dy: number; d: number; b: number }) {
  return (
    <g>
      <animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x + dx * 0.6} ${y + dy * 0.35};${x + dx} ${y + dy}`} keyTimes="0;0.35;1" dur={`${d}s`} begin={`${-b}s`} repeatCount="indefinite" />
      <ellipse rx="2.4" ry="2.4" fill="#f1c95a" stroke="#8a5a14" strokeWidth="0.5"><animate attributeName="rx" values="2.4;0.4;2.4" dur={`${0.45 + (b % 0.3)}s`} repeatCount="indefinite" /></ellipse>
    </g>
  );
}

/** Moonlight Drop: night in the museum. A glass cutter draws a circle in the skylight, the disc lifts out and moonlight
 *  falls through. The Don comes down on a rope, flat like a plank, his flashlight sweeping, over the lasers and the guard
 *  asleep on his stool. He plucks the Moon's Crown off its cushion and is pulled back up into the night. */
function MoonlitScene() {
  const D = 12;
  const don = { values: '0 -34;0 -34;0 92;0 92;0 98;0 98;0 -34;0 -34', keyTimes: '0;0.24;0.46;0.6;0.64;0.68;0.88;1' };
  return (
    <g>
      <defs>
        <linearGradient id="hd-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a0e22" /><stop offset="1" stopColor="#1c2244" /></linearGradient>
        <linearGradient id="hd-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141a36" /><stop offset="1" stopColor="#05070f" /></linearGradient>
        <linearGradient id="hd-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24386e" /><stop offset="1" stopColor="#0e1634" /></linearGradient>
        <linearGradient id="hd-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eaf4ff" stopOpacity="0.5" /><stop offset="1" stopColor="#9fd8ff" stopOpacity="0.04" /></linearGradient>
        <linearGradient id="hd-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbea" /><stop offset="0.5" stopColor="#e8c27a" /><stop offset="1" stopColor="#7a4a10" /></linearGradient>
        <linearGradient id="hd-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6dc" stopOpacity="0.55" /><stop offset="1" stopColor="#fff6dc" stopOpacity="0" /></linearGradient>
        <clipPath id="hd-dome"><path d="M18 40 Q18 0 70 0 Q122 0 122 40 Z" /></clipPath>
        <clipPath id="hd-in"><rect x="-10" y="22" width="160" height="160" /></clipPath>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#hd-wall)" />

      {/* the skylight: a glass dome, the moon beyond it */}
      <path d="M18 40 Q18 0 70 0 Q122 0 122 40 Z" fill="url(#hd-glass)" />
      <g clipPath="url(#hd-dome)">
        <circle cx="100" cy="14" r="10" fill="#eaf4ff" />
        <circle cx="97" cy="11" r="2" fill="#c8d8f0" /><circle cx="103" cy="17" r="2.6" fill="#c8d8f0" />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => { const a = Math.PI + (k / 6) * Math.PI; return <line key={k} x1="70" y1="40" x2={70 + Math.cos(a) * 60} y2={40 + Math.sin(a) * 50} stroke="#4a5a8a" strokeWidth="1" />; })}
        {[14, 26].map((r) => <path key={r} d={`M${70 - r * 1.7} 40 Q${70 - r * 1.7} ${40 - r * 1.3} 70 ${40 - r * 1.3} Q${70 + r * 1.7} ${40 - r * 1.3} ${70 + r * 1.7} 40`} fill="none" stroke="#4a5a8a" strokeWidth="0.8" />)}
      </g>
      <path d="M18 40 Q18 0 70 0 Q122 0 122 40" fill="none" stroke="#8a96b8" strokeWidth="1.4" />
      <rect x="10" y="39" width="120" height="4" fill="#2a3152" />

      {/* the glass cutter drawing a circle, and the disc lifting out */}
      <circle cx="70" cy="24" r="6" fill="none" stroke="#ffffff" strokeWidth="0.7" strokeDasharray="38" strokeDashoffset="38">
        <animate attributeName="stroke-dashoffset" values="38;38;0;0;38" keyTimes="0;0.02;0.15;0.95;1" dur={`${D}s`} repeatCount="indefinite" />
      </circle>
      <g>
        <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.02;0.15;0.16;1" dur={`${D}s`} repeatCount="indefinite" />
        <g transform="translate(70 24)">
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0;360" dur={`${D * 0.13}s`} repeatCount="indefinite" />
            <circle cx="6" cy="0" r="1.2" fill="#ffffff" /><circle cx="6" cy="0" r="2.6" fill="#9fd8ff" opacity="0.4" />
          </g>
        </g>
      </g>
      <g>
        <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.16;0.22;0.97;1" dur={`${D}s`} repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -12;0 -12;0 0" keyTimes="0;0.16;0.22;0.97;1" dur={`${D}s`} repeatCount="indefinite" />
        <circle cx="70" cy="24" r="6" fill="#3a5490" stroke="#cfe0ff" strokeWidth="0.6" />
      </g>
      <circle cx="70" cy="24" r="6" fill="#05070f">
        <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.16;0.18;0.95;1" dur={`${D}s`} repeatCount="indefinite" />
      </circle>

      {/* columns and paintings */}
      {[4, 124].map((x) => (
        <g key={x}>
          <rect x={x} y="46" width="12" height="82" fill="#232a4e" />
          {[0, 4, 8].map((d) => <line key={d} x1={x + 2 + d} y1="48" x2={x + 2 + d} y2="126" stroke="#161b36" strokeWidth="1" />)}
          <rect x={x - 2} y="43" width="16" height="4" fill="#2e3660" />
          <rect x={x - 2} y="126" width="16" height="4" fill="#2e3660" />
        </g>
      ))}
      <g transform="translate(22 58)">
        <rect width="24" height="18" fill="#3a2a14" stroke="#e8c27a" strokeWidth="1.2" />
        <rect x="2" y="2" width="20" height="14" fill="#1a2a4a" /><path d="M2 16 L9 8 L13 12 L17 6 L22 16 Z" fill="#2a4a3a" /><circle cx="17" cy="5" r="1.6" fill="#ffe08a" />
      </g>
      <g transform="translate(94 58)">
        <rect width="24" height="18" fill="#3a2a14" stroke="#e8c27a" strokeWidth="1.2" />
        <rect x="2" y="2" width="20" height="14" fill="#4a1a2a" /><circle cx="12" cy="9" r="4" fill="#e8b48a" /><path d="M6 16 Q12 10 18 16 Z" fill="#1a1020" />
      </g>

      {/* moonlight falling through the hole */}
      <path d="M65 28 L75 28 L96 136 L44 136 Z" fill="url(#hd-shaft)">
        <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.18;0.24;0.9;0.96;1" dur={`${D}s`} repeatCount="indefinite" />
      </path>

      {/* the floor and its lasers */}
      <rect x="-10" y="128" width="160" height="50" fill="url(#hd-floor)" />
      {[-60, -30, 0, 30, 60].map((d) => <line key={d} x1={70 + d * 0.4} y1="128" x2={70 + d * 1.6} y2="176" stroke="#232a4e" strokeWidth="0.6" />)}
      {[136, 146].map((y) => <line key={y} x1="-10" y1={y} x2="150" y2={y} stroke="#232a4e" strokeWidth="0.6" />)}
      {[0, 1, 2].map((k) => (
        <line key={k} x1="16" y1={98 + k * 9} x2="124" y2={104 + k * 9} stroke="#ff2a4a" strokeWidth="0.6" opacity="0.85">
          <animate attributeName="y2" values={`${104 + k * 9};${92 + k * 9};${104 + k * 9}`} dur={`${3 + k * 0.7}s`} repeatCount="indefinite" />
        </line>
      ))}

      {/* the pedestal and its velvet cushion */}
      <path d="M58 116 L82 116 L80 146 L60 146 Z" fill="#d8dfeb" />
      <rect x="55" y="113" width="30" height="4" rx="1" fill="#eef3fa" />
      <rect x="57" y="144" width="26" height="4" rx="1" fill="#b8c2d4" />
      <path d="M60 113 Q70 108 80 113 Z" fill="#a8183a" />

      {/* the guard, asleep on his stool */}
      <g transform="translate(26 144)">
        <rect x="-5" y="-2" width="10" height="2" fill="#3a3f52" /><line x1="-4" y1="0" x2="-5" y2="10" stroke="#3a3f52" strokeWidth="1.2" /><line x1="4" y1="0" x2="5" y2="10" stroke="#3a3f52" strokeWidth="1.2" />
        <path d="M-5 -2 L-4 -18 Q0 -21 4 -18 L5 -2 Z" fill="#26305a" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 0 -18;14 0 -18;0 0 -18" dur="3s" repeatCount="indefinite" />
          <circle cy="-22" r="4" fill="#e8b48a" />
          <path d="M-4.6 -23.6 L4.6 -23.6 L3.6 -27 L-3.6 -27 Z" fill="#1a2040" /><rect x="-1" y="-26.6" width="2" height="1.6" fill="#e8c27a" />
        </g>
        {[0, 1, 2].map((k) => (
          <text key={k} x="6" y="-26" fontSize={3 + k} fontFamily="Georgia, serif" fill="#cfe0ff">Z
            <animate attributeName="y" values="-24;-40" dur="3s" begin={`${-k}s`} repeatCount="indefinite" />
            <animate attributeName="x" values="6;12" dur="3s" begin={`${-k}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="3s" begin={`${-k}s`} repeatCount="indefinite" />
          </text>
        ))}
      </g>

      {/* the crown: taken in the Don's hands, then back on its cushion for the next night */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 0;0 -132;0 -132;0 0" keyTimes="0;0.64;0.68;0.88;0.97;1" dur={`${D}s`} repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.86;0.88;0.97;1" dur={`${D}s`} repeatCount="indefinite" />
        <g transform="translate(70 110)">
          <path d="M-8 0 L-9 -8 L-4.6 -4 L-2.2 -10 L0 -4.6 L2.2 -10 L4.6 -4 L9 -8 L8 0 Z" fill="url(#hd-gold)" stroke="#6a4410" strokeWidth="0.4" />
          <rect x="-8.4" y="-2" width="16.8" height="2.4" rx="0.6" fill="url(#hd-gold)" />
          <circle cy="-6" r="1.6" fill="#1c2a55" stroke="#e8c27a" strokeWidth="0.3" /><circle cx="0.5" cy="-6.3" r="1" fill="#eaf4ff" />
          <circle cx="-5" cy="-0.8" r="0.7" fill="#e0457a" /><circle cx="5" cy="-0.8" r="0.7" fill="#e0457a" />
        </g>
      </g>

      {/* the Don on his rope, flat as a plank, flashlight sweeping */}
      <g clipPath="url(#hd-in)">
        <g>
          <animateTransform attributeName="transform" type="translate" values={don.values} keyTimes={don.keyTimes} dur={`${D}s`} repeatCount="indefinite" />
          <line x1="70" y1="0" x2="70" y2="-140" stroke="#cfd6e2" strokeWidth="0.6" />
          <g transform="translate(70 0)">
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur="2.4s" repeatCount="indefinite" />
              {/* flashlight beam */}
              <g transform="translate(9 9)">
                <g>
                  <animateTransform attributeName="transform" type="rotate" values="-35;30;-35" dur="3.2s" repeatCount="indefinite" />
                  <path d="M0 0 L-9 30 L9 30 Z" fill="url(#hd-beam)" />
                </g>
              </g>
              {/* body, lying flat: legs left, head right, harness at the rope */}
              <path d="M-18 1 L-6 0 L-6 4 L-18 4.6 Z" fill={HX} />
              <path d="M-19 0 L-17 -2 L-16 1 Z" fill={HX} />
              <path d="M-7 -1 Q2 -3 9 -1 L9 5 Q2 6.6 -7 5 Z" fill={HX} />
              <path d="M-3 -1.4 L-3 5.6 M3 -1.6 L3 5.8" stroke="#e8c27a" strokeWidth="0.6" />
              <circle cx="13" cy="2" r="3.4" fill={HX} />
              <path d="M10 -1.6 L17 -2.6 L18.6 0.4 L16 1 L15.4 -1 Z" fill={HX} />
              <path d="M16.6 -2.6 L19.2 -0.4" stroke="#e8c27a" strokeWidth="0.5" />
              {/* arms reaching down: one with the flashlight */}
              <path d="M6 4 L9 9" stroke={HX} strokeWidth="2" strokeLinecap="round" />
              <rect x="8" y="8" width="2.4" height="3.6" rx="0.6" fill="#8a93a6" transform="rotate(-20 9 9)" />
              <g>
                <animateTransform attributeName="transform" type="rotate" values="0 2 4;0 2 4;20 2 4;20 2 4;0 2 4" keyTimes="0;0.6;0.64;0.88;1" dur={`${D}s`} repeatCount="indefinite" />
                <path d="M2 4 L2 12" stroke={HX} strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>
          </g>
        </g>
      </g>
      <HeistCorners />
    </g>
  );
}

/** Full Moon Job: the full moon is a giant vault. The Don, up a ladder from the rooftops, turns its dial left, right and
 *  left as its three lamps go green. The bolts slide back, the moon swings open on its hinge and gold spills over the
 *  city, while a searchlight sweeps the sky looking for him. Then the moon shuts and he starts again. */
function FullMoonScene() {
  const D = 12, cx = 80, cy = 58, R = 38;
  const coins = Array.from({ length: 14 }, (_, k) => ({ x: 68 + ((k * 7) % 22), y: 72, dx: ((k * 23) % 90) - 50, dy: 110, d: 1.6 + (k % 4) * 0.3, b: k * 0.27 }));
  const studs = Array.from({ length: 12 }, (_, k) => k * 30);
  return (
    <g>
      <defs>
        <linearGradient id="fj-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060918" /><stop offset="0.7" stopColor="#1c2a55" /><stop offset="1" stopColor="#3a2a4a" /></linearGradient>
        <radialGradient id="fj-moon" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#dfe6f2" /><stop offset="1" stopColor="#9aa7bc" /></radialGradient>
        <radialGradient id="fj-in" cx="50%" cy="60%" r="60%"><stop offset="0" stopColor="#ffe9a8" /><stop offset="0.5" stopColor="#c9902a" /><stop offset="1" stopColor="#2a1a06" /></radialGradient>
        <linearGradient id="fj-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbea" /><stop offset="0.5" stopColor="#e8c27a" /><stop offset="1" stopColor="#7a4a10" /></linearGradient>
        <linearGradient id="fj-search" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#fff6dc" stopOpacity="0.35" /><stop offset="1" stopColor="#fff6dc" stopOpacity="0" /></linearGradient>
        <clipPath id="fj-c"><circle cx={cx} cy={cy} r={R - 3} /></clipPath>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="url(#fj-sky)" />
      {Array.from({ length: 14 }, (_, k) => <circle key={k} cx={(k * 37 + 6) % 140} cy={(k * 19 + 5) % 70} r={k % 3 ? 0.4 : 0.7} fill="#cfe0ff" opacity="0.7" />)}

      {/* the searchlight sweeping the sky */}
      <g transform="translate(122 150)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-50;-10;-50" dur="7s" repeatCount="indefinite" />
          <path d="M0 0 L-12 -150 L12 -150 Z" fill="url(#fj-search)" />
        </g>
      </g>

      {/* inside the vault: heaps of gold */}
      <circle cx={cx} cy={cy} r={R - 3} fill="url(#fj-in)" />
      <g clipPath="url(#fj-c)">
        <path d={`M${cx - 40} ${cy + 40} L${cx - 40} ${cy + 18} Q${cx - 26} ${cy + 6} ${cx - 14} ${cy + 14} Q${cx - 2} ${cy + 2} ${cx + 10} ${cy + 12} Q${cx + 24} ${cy + 4} ${cx + 40} ${cy + 16} L${cx + 40} ${cy + 40} Z`} fill="url(#fj-gold)" />
        {Array.from({ length: 16 }, (_, k) => <ellipse key={k} cx={cx - 30 + ((k * 13) % 60)} cy={cy + 16 + ((k * 7) % 14)} rx="2.6" ry="1.4" fill="#fff2c4" stroke="#8a5a14" strokeWidth="0.3" />)}
        {[[-20, 8], [-12, 4], [14, 6]].map(([x, y], k) => <path key={k} d={`M${cx + x} ${cy + y} l8 0 l2 -3 l-8 0 Z M${cx + x} ${cy + y} l0 3 l8 0 l0 -3`} fill="#e8c27a" stroke="#7a4a10" strokeWidth="0.4" />)}
        <path d={`M${cx + 2} ${cy - 2} l3 -4 l3 4 l-3 5 Z`} fill="#9fd8ff" stroke="#ffffff" strokeWidth="0.3" />
        {[0, 1, 2, 3].map((k) => <path key={k} d="M0 -2.4 L0.6 -0.6 L2.4 0 L0.6 0.6 L0 2.4 L-0.6 0.6 L-2.4 0 L-0.6 -0.6 Z" transform={`translate(${cx - 16 + k * 11} ${cy + 6 + (k % 2) * 6})`} fill="#ffffff"><animate attributeName="opacity" values="0;1;0" dur="1.2s" begin={`${-k * 0.3}s`} repeatCount="indefinite" /></path>)}
      </g>

      {/* the moon itself is the vault door, hinged at the right */}
      <g transform={`translate(${cx + R} ${cy})`}>
        <g>
          <animateTransform attributeName="transform" type="scale" values="1 1;1 1;0.14 1;0.14 1;1 1;1 1" keyTimes="0;0.54;0.62;0.86;0.93;1" dur={`${D}s`} repeatCount="indefinite" />
          <g transform={`translate(${-R} 0)`}>
            <circle r={R} fill="url(#fj-moon)" stroke="#6c7a90" strokeWidth="1" />
            <circle r={R - 5} fill="none" stroke="#9aa7bc" strokeWidth="0.8" />
            <circle r={R - 14} fill="none" stroke="#b8c2d4" strokeWidth="0.6" />
            <circle cx="-14" cy="-16" r="5" fill="#c8d0de" /><circle cx="14" cy="10" r="7" fill="#c8d0de" /><circle cx="12" cy="-18" r="3" fill="#c8d0de" /><circle cx="-6" cy="22" r="3.6" fill="#c8d0de" />
            {/* bolts round the rim: they slide back before it opens */}
            {studs.map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <rect x={R - 7} y="-1.6" width="6" height="3.2" rx="1" fill="#eef3fa" stroke="#6c7a90" strokeWidth="0.4">
                  <animate attributeName="x" values={`${R - 7};${R - 7};${R - 12};${R - 12};${R - 7};${R - 7}`} keyTimes="0;0.46;0.52;0.9;0.95;1" dur={`${D}s`} repeatCount="indefinite" />
                </rect>
              </g>
            ))}
            {/* three lamps across the top */}
            {[-8, 0, 8].map((x, k) => (
              <g key={x}>
                <circle cx={x} cy={-R + 11} r="2.4" fill="#2a2f3c" />
                <circle cx={x} cy={-R + 11} r="1.6" fill="#ff2a4a"><animate attributeName="fill" values="#ff2a4a;#46f08a;#ff2a4a" keyTimes={`0;${[0.14, 0.28, 0.42][k]};0.95`} calcMode="discrete" dur={`${D}s`} repeatCount="indefinite" /></circle>
              </g>
            ))}
            {/* the dial, low on the left, where the Don can reach it */}
            <g transform="translate(-20 18)">
              <circle r="9" fill="#2a3152" stroke="#eef3fa" strokeWidth="1.2" />
              <path d="M0 -11.6 L1.6 -9.4 L-1.6 -9.4 Z" fill="#ff2a4a" />
              <g>
                <animateTransform attributeName="transform" type="rotate" values="0;-150;-150;110;110;-50;-50;0;0" keyTimes="0;0.12;0.16;0.26;0.3;0.4;0.9;0.97;1" dur={`${D}s`} repeatCount="indefinite" />
                {Array.from({ length: 8 }, (_, k) => <circle key={k} cx={Math.cos((k * Math.PI) / 4) * 5.6} cy={Math.sin((k * Math.PI) / 4) * 5.6} r="1.2" fill={k % 2 ? '#eaf4ff' : '#9fd8ff'} />)}
                <circle r="2.4" fill="#eef3fa" /><rect x="-0.4" y="-2.2" width="0.8" height="2" fill="#2a3152" />
              </g>
            </g>
          </g>
        </g>
      </g>
      {/* the hinges */}
      {[-18, 18].map((y) => <rect key={y} x={cx + R - 2} y={cy + y - 5} width="6" height="10" rx="1.6" fill="#8d9ab0" stroke="#3a4558" strokeWidth="0.5" />)}

      {/* gold spilling over the city */}
      <g>
        <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.58;0.6;0.84;0.88;1" dur={`${D}s`} repeatCount="indefinite" />
        {coins.map((c, k) => <HeistCoin key={k} {...c} />)}
      </g>

      {/* the city below */}
      <path d="M-10 132 L4 132 L4 118 L16 118 L16 126 L30 126 L30 110 L38 104 L46 110 L46 130 L60 130 L60 120 L74 120 L74 134 L88 134 L88 114 L100 114 L100 124 L112 124 L112 106 L126 106 L126 128 L150 128 L150 180 L-10 180 Z" fill="#0a0d1c" />
      {Array.from({ length: 18 }, (_, k) => {
        const xs = [7, 10, 19, 23, 33, 36, 40, 50, 54, 64, 68, 79, 91, 95, 103, 115, 119, 130];
        const ys = [122, 128, 130, 134, 114, 120, 126, 134, 140, 124, 130, 138, 118, 126, 128, 110, 116, 132];
        return <rect key={k} x={xs[k]} y={ys[k]} width="2" height="2.4" fill="#ffd27a"><animate attributeName="opacity" values="1;0.2;1" dur={`${3 + (k % 5)}s`} begin={`${-k * 0.7}s`} repeatCount="indefinite" /></rect>;
      })}

      {/* the ladder from the roof, and the Don at the top */}
      <g stroke="#3a2a14" strokeWidth="1.4" strokeLinecap="round">
        <line x1="20" y1="130" x2="44" y2="84" /><line x1="28" y1="132" x2="52" y2="86" />
        {[0, 1, 2, 3, 4, 5].map((k) => <line key={k} x1={22 + k * 4} y1={126 - k * 8} x2={30 + k * 4} y2={128 - k * 8} strokeWidth="1" />)}
      </g>
      <g transform="translate(46 92)">
        {/* body and hat */}
        <path d="M-5 0 L-4 -16 Q0 -19 4 -16 L5 0 Z" fill={HX} />
        <path d="M-4 0 L-3 8 M3 0 L4 8" stroke={HX} strokeWidth="2" />
        <circle cy="-21" r="3.8" fill={HX} />
        <path d="M-7 -23 L7 -23 L4.6 -24.4 L4 -28 L-4 -28 L-4.6 -24.4 Z" fill={HX} />
        <path d="M-4 -24.6 L4 -24.6" stroke="#e8c27a" strokeWidth="0.6" />
        {/* the arm on the dial, turning with it; both arms up when it opens */}
        <g>
          <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.56;0.58;0.88;0.9" dur={`${D}s`} repeatCount="indefinite" />
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0 3 -14;-8 3 -14;0 3 -14;8 3 -14;0 3 -14" dur="0.9s" repeatCount="indefinite" />
            <path d="M3 -14 L12 -14" stroke={HX} strokeWidth="2" strokeLinecap="round" />
          </g>
          <path d="M-3 -14 L-4 -4" stroke={HX} strokeWidth="2" strokeLinecap="round" />
        </g>
        <g opacity="0">
          <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.56;0.58;0.88;0.9" dur={`${D}s`} repeatCount="indefinite" />
          <path d="M3 -14 L8 -24 M-3 -14 L-8 -24" stroke={HX} strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>
      <HeistCorners />
    </g>
  );
}

/* ---------------------------------------------------------------- Moon's Battle Pass II: Arcade 1987 cards */
const ARC_MONO = 'ui-monospace, Menlo, Consolas, monospace';
function arcSprite(rows: string[], pal: Record<string, string>, px: number) {
  const w = rows[0].length, h = rows.length;
  const out: JSX.Element[] = [];
  rows.forEach((row, r) => {
    let c = 0;
    while (c < w) {
      const ch = row[c]; let e = c + 1;
      while (e < w && row[e] === ch) e++;
      if (pal[ch]) out.push(<rect key={`${r}-${c}`} x={(c - w / 2) * px} y={(r - h) * px} width={(e - c) * px} height={px} fill={pal[ch]} />);
      c = e;
    }
  });
  return out;
}
/** two frames that swap (the run cycle of a sprite) */
const ArcFrames = ({ a, b, dur = '0.36s' }: { a: JSX.Element[]; b: JSX.Element[]; dur?: string }) => (
  <>
    <g><animate attributeName="opacity" values="1;0" dur={dur} calcMode="discrete" repeatCount="indefinite" />{a}</g>
    <g opacity="0"><animate attributeName="opacity" values="0;1" dur={dur} calcMode="discrete" repeatCount="indefinite" />{b}</g>
  </>
);

/** Pixel Chase: a little 8-bit game on the card. A masked thief with a sack of loot runs the rooftops of a pixel
 *  city, a detective in a fedora right behind; both leap the gaps; the score climbs; the detective catches up,
 *  CAUGHT! flashes, and the chase starts over. */
const THIEF_A = ['.kkk.', 'kwkwk', '.kkk.', 'ppppp', 'kpppk', '.p.p.', '.k.k.'];
const THIEF_B = ['.kkk.', 'kwkwk', '.kkk.', 'ppppp', 'kpppk', 'p...p', 'k...k'];
const COP_A = ['.hhh.', 'hhhhh', '.fef.', 'ccccc', 'fcccf', '.c.c.', '.h.h.'];
const COP_B = ['.hhh.', 'hhhhh', '.fef.', 'ccccc', 'fcccf', 'c...c', 'h...h'];
function PixelChaseScene() {
  const D = 8;
  const roof = (x: number) => (x < 43 ? 98 : x < 89 ? 90 : 102);
  const path = (x0: number, x1: number) => {
    const n = 24, xs: string[] = [], kt: string[] = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      let y = roof(x);
      if (x > 34 && x < 50) y = 90 - 9 * Math.sin((Math.PI * (x - 34)) / 16);
      if (x > 80 && x < 96) y = 90 - 9 * Math.sin((Math.PI * (x - 80)) / 16);
      xs.push(`${x.toFixed(1)} ${y.toFixed(1)}`); kt.push(((i / n) * 0.72).toFixed(3));
    }
    return { values: [...xs, xs[xs.length - 1]].join(';'), keyTimes: [...kt, '1'].join(';') };
  };
  const th = path(-10, 122), cop = path(-50, 108);
  const P = { k: '#1a0838', w: '#ffffff', p: '#ff5ea8' };
  const C = { h: '#2a3a6a', f: '#ffd2b0', e: '#1a0838', c: '#5ef2ff' };
  return (
    <g shapeRendering="crispEdges">
      <rect x="-10" y="-10" width="160" height="190" fill="#12052a" />
      {/* the screen: night sky, moon, stars */}
      <rect x="6" y="22" width="128" height="1" fill="#5ef2ff" opacity="0.5" />
      {[[16, 34], [40, 46], [70, 30], [100, 42], [124, 32], [56, 56], [112, 60]].map(([x, y], k) => (
        <rect key={k} x={x} y={y} width="2" height="2" fill="#ffffff"><animate attributeName="opacity" values="1;0.2;1" dur={`${1 + (k % 3) * 0.6}s`} repeatCount="indefinite" calcMode="discrete" /></rect>
      ))}
      <g transform="translate(108 46)">{[[-6, -8, 12], [-8, -6, 16], [-8, -2, 16], [-8, 2, 16], [-6, 6, 12]].map(([x, y, w], k) => <rect key={k} x={x} y={y} width={w} height="4" fill="#fff2b0" />)}<rect x="-2" y="-4" width="4" height="4" fill="#e8c46a" /></g>
      {/* the rooftops */}
      {[[0, 98, 43, '#2a0a4a'], [49, 90, 40, '#3a0a5a'], [95, 102, 50, '#2a0a4a']].map(([x, y, w, c], k) => (
        <g key={k}>
          <rect x={x as number} y={y as number} width={w as number} height={140 - (y as number)} fill={c as string} />
          <rect x={x as number} y={y as number} width={w as number} height="2" fill="#ff3fd0" />
          {Array.from({ length: 12 }, (_, j) => (
            <rect key={j} x={(x as number) + 4 + (j % 4) * 9} y={(y as number) + 8 + Math.floor(j / 4) * 10} width="4" height="5" fill="#ffe45e" opacity={((j * 7 + k) % 3) ? 0.8 : 0.15}>
              {(j + k) % 5 === 0 && <animate attributeName="opacity" values="0.8;0.15" dur={`${2 + j * 0.3}s`} repeatCount="indefinite" calcMode="discrete" />}
            </rect>
          ))}
        </g>
      ))}
      {/* the HUD */}
      <g fontFamily={ARC_MONO} fontWeight="900" fontSize="8" fill="#ffffff">
        <text x="8" y="16">1P</text>
        {['004200', '004350', '004500', '005000'].map((n, k) => (
          <text key={n} x="22" y="16" fill="#ffe45e" opacity={k ? 0 : 1}>
            <animate attributeName="opacity" values={[0, 1, 2, 3].map((j) => (j === k ? 1 : 0)).join(';')} keyTimes="0;0.25;0.5;0.75" dur="8s" repeatCount="indefinite" calcMode="discrete" />{n}
          </text>
        ))}
        <text x="94" y="16">TIME</text>
        <text x="122" y="16" fill="#5ef2ff">87</text>
      </g>
      {/* the thief, then the detective */}
      <g>
        <animateTransform attributeName="transform" type="translate" values={th.values} keyTimes={th.keyTimes} dur={`${D}s`} repeatCount="indefinite" />
        <g transform="scale(2.2)">
          <ArcFrames a={arcSprite(THIEF_A, P, 1.6)} b={arcSprite(THIEF_B, P, 1.6)} />
          <g transform="translate(-6 -9)"><rect x="-2" y="-3" width="5" height="5" fill="#c9a26a" /><rect x="-1" y="-4" width="3" height="1" fill="#8a6a3a" /><rect x="-0.5" y="-1.5" width="2" height="2" fill="#ffe45e" /></g>
        </g>
      </g>
      <g>
        <animateTransform attributeName="transform" type="translate" values={cop.values} keyTimes={cop.keyTimes} dur={`${D}s`} repeatCount="indefinite" />
        <g transform="scale(2.2)"><ArcFrames a={arcSprite(COP_A, C, 1.6)} b={arcSprite(COP_B, C, 1.6)} /></g>
      </g>
      {/* CAUGHT! */}
      <g opacity="0">
        <animate attributeName="opacity" values="0;0;1;0;1;0;1;0" keyTimes="0;0.72;0.76;0.8;0.84;0.88;0.92;0.98" dur={`${D}s`} repeatCount="indefinite" calcMode="discrete" />
        <rect x="26" y="58" width="88" height="20" fill="#1a0838" stroke="#ffe45e" strokeWidth="2" />
        <text x="70" y="73" textAnchor="middle" fontFamily={ARC_MONO} fontWeight="900" fontSize="13" letterSpacing="1.5" fill="#ffe45e">CAUGHT!</text>
      </g>
      {Array.from({ length: 22 }, (_, k) => <rect key={`l${k}`} x="0" y={k * 6.4} width="140" height="1.2" fill="#000" opacity="0.2" />)}
    </g>
  );
}

/** Claw Crane: a claw machine full of plushes. The claw slides over to the moon plush, drops, grips it, lifts it,
 *  carries it to the chute and lets go; the moon falls through, WIN! flashes and the lights go wild. */
function ClawScene() {
  const D = '9s';
  const kt = '0;0.15;0.3;0.36;0.5;0.65;0.7;0.9;1';
  const cx = [30, 88, 88, 88, 88, 30, 30, 30, 30];
  const cy = [32, 32, 90, 90, 40, 40, 40, 40, 32];
  const prong = [26, 26, 26, 6, 6, 6, 26, 26, 26];
  return (
    <g>
      <defs>
        <linearGradient id="cw-case" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a2a6a" /><stop offset="1" stopColor="#2a0a4a" /></linearGradient>
        <linearGradient id="cw-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.16" /><stop offset="0.4" stopColor="#ffffff" stopOpacity="0" /><stop offset="0.6" stopColor="#ffffff" stopOpacity="0.08" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
        <linearGradient id="cw-chrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a8aa0" /><stop offset="0.5" stopColor="#ffffff" /><stop offset="1" stopColor="#6a6a80" /></linearGradient>
      </defs>
      <rect x="-10" y="-10" width="160" height="190" fill="#0a0620" />
      {/* the cabinet, its sign and its bulbs */}
      <rect x="8" y="4" width="124" height="134" rx="5" fill="#ff3fd0" />
      <rect x="12" y="8" width="116" height="16" rx="3" fill="#1a0838" />
      <text x="70" y="20" textAnchor="middle" fontFamily={ARC_MONO} fontWeight="900" fontSize="11" letterSpacing="2.4" fill="#ffe45e">
        PRIZES<animate attributeName="fill" values="#ffe45e;#ffe45e;#ffffff;#5ef2ff;#ffe45e" keyTimes="0;0.7;0.76;0.84;1" dur={D} repeatCount="indefinite" calcMode="discrete" />
      </text>
      {Array.from({ length: 14 }, (_, k) => (
        <circle key={k} cx={14 + k * 8.6} cy="27" r="1.5" fill="#fff6c0">
          <animate attributeName="opacity" values="1;0.3;0.3" keyTimes="0;0.33;1" dur="0.9s" begin={`${(k % 3) * 0.3}s`} repeatCount="indefinite" calcMode="discrete" />
        </circle>
      ))}
      <rect x="14" y="30" width="112" height="100" fill="url(#cw-case)" />
      {/* the plushes in the pit: a star, a little moth, a heart, a die; the moon sits on top */}
      <g>
        <path d="M14 130 Q30 112 48 118 Q70 108 90 116 Q110 108 126 118 V130 Z" fill="#3a1a6a" />
        <g transform="translate(66 114) rotate(-14)"><path d="M0 -9 L2.6 -3 L9 -2.6 L4 1.8 L5.6 8.4 L0 5 L-5.6 8.4 L-4 1.8 L-9 -2.6 L-2.6 -3 Z" fill="#5ef2ff" stroke="#1a6a8a" strokeWidth="0.8" /><circle cx="-2" cy="-1" r="0.9" fill="#1a0838" /><circle cx="2" cy="-1" r="0.9" fill="#1a0838" /></g>
        <g transform="translate(112 114) rotate(10)"><path d="M0 4 C-10 -2 -6 -10 0 -5 C6 -10 10 -2 0 4 Z" fill="#ff5ea8" stroke="#9a1a5a" strokeWidth="0.8" transform="scale(1.3)" /></g>
        <g transform="translate(52 121) rotate(-20)"><rect x="-7" y="-7" width="14" height="14" rx="3" fill="#ffffff" stroke="#9a9ab0" strokeWidth="0.8" />{[[-3.4, -3.4], [3.4, 3.4], [0, 0]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.4" fill="#ff3a6a" />)}</g>
        <g transform="translate(84 123)"><ellipse rx="10" ry="6" fill="#b8a0ff" /><path d="M-10 -2 C-18 -8 -16 4 -8 3 M10 -2 C18 -8 16 4 8 3" fill="#e0d0ff" stroke="#6a4ab0" strokeWidth="0.6" /><circle cx="-3" cy="-1" r="1" fill="#1a0838" /><circle cx="3" cy="-1" r="1" fill="#1a0838" /></g>
      </g>
      {/* the chute */}
      <rect x="16" y="112" width="26" height="18" fill="#05030a" stroke="#5ef2ff" strokeWidth="1" />
      {/* the moon plush, carried off */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -52;-58 -52;-58 -52;-58 30;0 0;0 0" keyTimes="0;0.36;0.5;0.65;0.7;0.78;0.79;1" dur={D} repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0;0;1" keyTimes="0;0.77;0.95;1" dur={D} repeatCount="indefinite" calcMode="discrete" />
        <g transform="translate(88 104)">
          <path d="M-2 -12 A12 12 0 1 0 10 6 A9 9 0 1 1 -2 -12 Z" fill="#ffe45e" stroke="#b07f10" strokeWidth="1" />
          <circle cx="-4" cy="0" r="1.2" fill="#1a0838" /><path d="M-6 4 Q-4 6 -2 4" fill="none" stroke="#1a0838" strokeWidth="0.8" /><circle cx="-7" cy="2" r="1.4" fill="#ff8ab8" opacity="0.7" />
        </g>
      </g>
      {/* the claw: carriage on its rail, the cable, the three prongs */}
      <rect x="14" y="30" width="112" height="3" fill="url(#cw-chrome)" />
      <g>
        <animateTransform attributeName="transform" type="translate" values={cx.map((x) => `${x} 0`).join(';')} keyTimes={kt} dur={D} repeatCount="indefinite" />
        <rect x="-6" y="31" width="12" height="5" rx="1" fill="url(#cw-chrome)" />
        <line x1="0" y1="36" x2="0" y2="32" stroke="#c8c8d8" strokeWidth="1">
          <animate attributeName="y2" values={cy.map((y) => `${y}`).join(';')} keyTimes={kt} dur={D} repeatCount="indefinite" />
        </line>
        <g>
          <animateTransform attributeName="transform" type="translate" values={cy.map((y) => `0 ${y}`).join(';')} keyTimes={kt} dur={D} repeatCount="indefinite" />
          <rect x="-5" y="0" width="10" height="5" rx="1.5" fill="url(#cw-chrome)" />
          {[-1, 1].map((d) => (
            <g key={d} transform={`translate(${d * 4} 5)`}>
              <g>
                <animateTransform attributeName="transform" type="rotate" values={prong.map((a) => `${d * a}`).join(';')} keyTimes={kt} dur={D} repeatCount="indefinite" />
                <path d={`M0 0 L${d * 2} 9 L${d * -2} 14`} fill="none" stroke="#e0e0f0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>
          ))}
        </g>
      </g>
      <rect x="14" y="30" width="112" height="100" fill="url(#cw-glass)" />
      {/* WIN! */}
      <g opacity="0">
        <animate attributeName="opacity" values="0;0;1;0;1;0;1;0" keyTimes="0;0.74;0.77;0.8;0.83;0.86;0.89;0.95" dur={D} repeatCount="indefinite" calcMode="discrete" />
        <text x="70" y="70" textAnchor="middle" fontFamily={ARC_MONO} fontWeight="900" fontSize="22" letterSpacing="2" fill="#ffe45e" stroke="#1a0838" strokeWidth="3" paintOrder="stroke">WIN!</text>
      </g>
    </g>
  );
}

const SCENES: Record<string, { title: string; tag: string; cute?: boolean; el: JSX.Element }> = {
  moonlit: { title: 'Moonlight Drop', tag: 'Sovereign', el: <MoonlitScene /> },
  fullmoon: { title: 'Full Moon Job', tag: 'Sovereign', el: <FullMoonScene /> },
  pixelchase: { title: 'Pixel Chase', tag: 'Sovereign', el: <PixelChaseScene /> },
  claw: { title: 'Claw Crane', tag: 'Sovereign', el: <ClawScene /> },
  cigar: { title: 'Cigar Lounge', tag: 'Legendary', el: <CigarScene /> },
  lantern: { title: 'Lantern Night', tag: 'Legendary', el: <LanternScene /> },
  ramadan: { title: 'Ngabuburit', tag: 'Legendary', el: <RamadanScene /> },
  valentine: { title: 'Rooftop Date', tag: 'Legendary', el: <ValentineScene /> },
  bullets: { title: 'Bullet holes', tag: 'Epic', el: <BulletScene /> },
  fedora: { title: 'Fedora shadow', tag: 'Epic', el: <FedoraScene /> },
  catburglar: { title: 'Cat Burglar', tag: 'Mythical', cute: true, el: <><LuxBack a="#b8a0ff" b="#3a2a6a" /><CatBurglarScene /><LuxFront a="#d0b8ff" b="#5a3a9a" /></> },
  donut: { title: 'Donut Detective', tag: 'Mythical', cute: true, el: <><LuxBack a="#ff9ec7" b="#ffd6e6" /><DonutScene /><LuxFront a="#ff8ab8" b="#ff5a9a" /></> },
  bunnyboss: { title: 'Bunny Boss', tag: 'Legendary', cute: true, el: <BunnyBossScene /> },
  duckie: { title: 'Duckie Don', tag: 'Legendary', cute: true, el: <DuckieScene /> },
  hamster: { title: 'Hamster Heist', tag: 'Legendary', cute: true, el: <HamsterScene /> },
  paws: { title: 'Paw prints', tag: 'Epic', cute: true, el: <CutePattern kind="paws" /> },
  berry: { title: 'Strawberry crime', tag: 'Epic', cute: true, el: <CutePattern kind="berry" /> },
  heartlock: { title: 'Heart lock', tag: 'Epic', cute: true, el: <CutePattern kind="heartlock" /> },
  cloud: { title: 'Cotton cloud', tag: 'Epic', cute: true, el: <CutePattern kind="cloud" /> },
  candy: { title: 'Candy file', tag: 'Epic', cute: true, el: <CutePattern kind="candy" /> },
  sunkiss: { title: 'Sunkissed Riviera', tag: 'Mythical', el: <SunkissScene /> },
  poolside: { title: 'Poolside Don', tag: 'Legendary', el: <PoolsideScene /> },
  aviator: { title: 'Gold Aviators', tag: 'Legendary', el: <AviatorScene /> },
  palms: { title: 'Palm shade', tag: 'Epic', el: <SummerPattern kind="palms" /> },
  orangeslice: { title: 'Orange slice', tag: 'Epic', el: <SummerPattern kind="orangeslice" /> },
  aether: { title: 'Aether', tag: 'Mythical', el: <AetherScene /> },
  chimes: { title: 'Wind Chimes', tag: 'Legendary', el: <ChimesScene /> },
  feather: { title: 'Skyward Feather', tag: 'Legendary', el: <FeatherScene /> },
  gust: { title: 'Gust', tag: 'Epic', el: <SkyPattern kind="gust" /> },
  lining: { title: 'Silver lining', tag: 'Epic', el: <SkyPattern kind="lining" /> }
};

function ClockScene() {
  const gold = '#f2d58a';
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const planets = ['☉', '☽', '☿', '♀', '♂', '♃', '♄'];
  return (
    <g>
      <g transform="translate(34 128)" opacity="0.35"><path d={gearPath(12, 22, 4)} fill="#b07a2a" /><circle r="6" fill="#0a0d1c" />
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="14s" additive="sum" repeatCount="indefinite" /></g>
      <g transform="translate(108 40)" opacity="0.35"><path d={gearPath(9, 16, 4)} fill="#b07a2a" /><circle r="4" fill="#0a0d1c" />
        <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="10s" additive="sum" repeatCount="indefinite" /></g>
      <g transform="translate(70 80)">
        <circle r="50" fill="none" stroke={gold} strokeWidth="0.5" strokeDasharray="1 3" opacity="0.7" />
        <g>
          <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="40s" repeatCount="indefinite" />
          {planets.map((p, i) => { const a = (i / planets.length) * Math.PI * 2; return <text key={i} x={Math.cos(a) * 50} y={Math.sin(a) * 50 + 3} fontSize="8" fill={gold} textAnchor="middle">{p}</text>; })}
        </g>
        <circle r="40" fill="rgba(10,13,28,0.85)" stroke={gold} strokeWidth="1.6" />
        <circle r="36" fill="none" stroke={gold} strokeWidth="0.4" />
        {Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2; const r1 = i % 5 === 0 ? 31 : 33.5; return <line key={i} x1={Math.cos(a) * r1} y1={Math.sin(a) * r1} x2={Math.cos(a) * 35.5} y2={Math.sin(a) * 35.5} stroke={gold} strokeWidth={i % 5 === 0 ? 0.9 : 0.4} />; })}
        {numerals.map((n, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; return <text key={n} x={Math.cos(a) * 25} y={Math.sin(a) * 25 + 2.4} fontSize="6.5" fill={gold} textAnchor="middle" fontFamily="Georgia, serif">{n}</text>; })}
        <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="96s" repeatCount="indefinite" /><line x1="0" y1="3" x2="0" y2="-15" stroke={gold} strokeWidth="2.4" strokeLinecap="round" /></g>
        <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="8s" repeatCount="indefinite" /><line x1="0" y1="4" x2="0" y2="-24" stroke={gold} strokeWidth="1.5" strokeLinecap="round" /></g>
        <g className="skin-tick"><line x1="0" y1="6" x2="0" y2="-30" stroke="#ff6a5a" strokeWidth="0.7" /><circle cy="-30" r="1.2" fill="#ff6a5a" /></g>
        <circle r="2.4" fill={gold} />
      </g>
      {/* an hourglass trickling below */}
      <g transform="translate(70 140)" opacity="0.9">
        <path d="M-7 -9 L7 -9 L1 0 L7 9 L-7 9 L-1 0 Z" fill="none" stroke={gold} strokeWidth="0.8" />
        <path d="M-4 6 L4 6 L6 8.4 L-6 8.4 Z" fill={gold} opacity="0.8"><animate attributeName="opacity" values="0.3;0.9" dur="4s" repeatCount="indefinite" /></path>
        <line x1="0" y1="0" x2="0" y2="6" stroke={gold} strokeWidth="0.5" strokeDasharray="1 1"><animate attributeName="stroke-dashoffset" values="0;-2" dur="0.4s" repeatCount="indefinite" /></line>
      </g>
    </g>
  );
}

/** Small card preview for the closet and the wish screen. */
export function MiniCard({ def, size, cons }: { def: FrameDef; size: number; cons?: number }) {
  return (
    <div data-skin={size} className="relative overflow-hidden rounded-[4px]" style={{ width: size * 0.7, height: size }}>
      {def.card && <CardBack skin={def.card} compact={size < 180} cons={cons ?? consOf(def.id)} />}
    </div>
  );
}

/** Style for the polaroid paper of a skin (merged into the `.polaroid` element). */
export function polaroidStyle(pol?: PolSkin): CSSProperties | undefined {
  if (!pol) return undefined;
  return { ['--pol-paper' as string]: pol.paper, backgroundImage: `var(--grain), ${pol.paper}`, ...(pol.extra === 'uv' ? { boxShadow: '0 0 0 1px #b44dff, 0 0 22px rgba(180,77,255,0.65), 0 10px 18px -6px rgba(0,0,0,0.75)' } : {}) };
}

/** Decorations on top of a skinned polaroid (tape, coffee ring, film holes, shine). */
export function PolaroidExtras({ pol }: { pol?: PolSkin }) {
  if (!pol) return null;
  return (
    <>
      {pol.extra === 'tape' && <span className="pointer-events-none absolute -right-3 top-2 z-10 h-4 w-12 rotate-[38deg] opacity-90" style={{ background: 'repeating-linear-gradient(45deg, #f2c40f 0 6px, #111 6px 12px)', boxShadow: '0 2px 3px rgba(0,0,0,0.4)' }} />}
      {pol.extra === 'stain' && <span className="pointer-events-none absolute -bottom-2 -left-2 z-10 h-10 w-10 rounded-full" style={{ border: '3px solid rgba(110,62,20,0.35)', boxShadow: 'inset 0 0 6px rgba(110,62,20,0.25)' }} />}
      {pol.extra === 'film' && (
        <>
          <span className="pointer-events-none absolute inset-y-1 left-[1px] z-10 w-[4px]" style={{ background: 'repeating-linear-gradient(180deg, #f3ece0 0 3px, transparent 3px 8px)', opacity: 0.55 }} />
          <span className="pointer-events-none absolute inset-y-1 right-[1px] z-10 w-[4px]" style={{ background: 'repeating-linear-gradient(180deg, #f3ece0 0 3px, transparent 3px 8px)', opacity: 0.55 }} />
        </>
      )}
      {pol.extra === 'xmas' && <XmasPolaroid />}
      {pol.extra === 'lantern' && <LanternPolaroid />}
      {pol.extra === 'heist' && <HeistPolaroid />}
      {pol.extra === 'arcade' && <ArcadePolaroid />}
      {pol.extra === 'rainglass' && <RainGlassPolaroid />}
      {pol.extra === 'umbrella' && <UmbrellaPolaroid />}
      {pol.extra === 'puddle' && <PuddlePolaroid />}
      {pol.extra === 'warmcup' && <WarmCupPolaroid />}
      {pol.extra === 'ramadan' && <RamadanPolaroid />}
      {pol.extra === 'valentine' && <ValentinePolaroid />}
      {pol.extra === 'summer' && (
        <>
          <span className="pointer-events-none absolute -bottom-2 -left-2 z-[6] text-[0px]"><Starfish /></span>
          <span className="skin-breathe pointer-events-none absolute -right-2 -top-2 z-[6] h-6 w-6 rounded-full" style={{ background: 'radial-gradient(circle, #fff7c2, #ffcf4a 45%, rgba(255,160,60,0) 70%)' }} />
        </>
      )}
      {pol.extra === 'blackhole' && (
        <>
          <span className="skin-glow-violet pointer-events-none absolute inset-0 z-[5]" />
          <span className="pointer-events-none absolute -bottom-[26%] -left-[36%] z-[6] block aspect-square w-[78%]"><BlackHole /></span>
          <span className="pointer-events-none absolute inset-0 z-[5]"><SkinFx fx="stars" color="#ffd2a8" /></span>
        </>
      )}
      {pol.extra === 'angel' && (
        <>
          <span className="skin-rays pointer-events-none absolute inset-0 z-[5] mix-blend-screen" />
          <span className="skin-halo pointer-events-none absolute -top-[16%] left-1/2 z-[6] block h-[12%] w-[46%] rounded-[50%]" />
          <span className="skin-wing-l pointer-events-none absolute -left-[42%] top-[6%] z-[4] block w-[52%]"><Wing /></span>
          <span className="skin-wing-r pointer-events-none absolute -right-[42%] top-[6%] z-[4] block w-[52%]"><Wing flip /></span>
          <span className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
            {Array.from({ length: 6 }, (_, k) => <span key={k} className="skin-feather" style={{ left: `${10 + k * 15}%`, animationDelay: `${-k * 1.1}s`, animationDuration: `${5 + (k % 3)}s` }} />)}
          </span>
        </>
      )}
      {pol.extra === 'nova' && (
        <>
          {/* drifting red light, a twinkling sky, a breathing outline, and stars turning on a curve */}
          <span className="skin-drift pointer-events-none absolute inset-0 z-[5] mix-blend-screen" style={{ background: 'radial-gradient(45% 35% at 25% 20%, rgba(240,90,110,0.45), transparent 70%), radial-gradient(40% 30% at 80% 85%, rgba(255,160,180,0.35), transparent 70%)', backgroundSize: '200% 200%' }} />
          <span className="pointer-events-none absolute inset-0 z-[5]"><SkinFx fx="stars" color="#ffd0d8" /></span>
          <span className="skin-glow pointer-events-none absolute inset-0 z-[5]" />
          <span className="skin-curve pointer-events-none absolute -left-3 -top-3 z-[6]"><Sparkle size={26} color="#f05a6e" /></span>
          <span className="skin-curve-rev pointer-events-none absolute -bottom-2 -right-2 z-[6]"><Sparkle size={15} color="#ffb3c0" ghost={false} /></span>
        </>
      )}
      {(pol.extra === 'kitty' || pol.extra === 'bakery') && (
        <>
          <span className={`${pol.extra === 'kitty' ? 'skin-glow-pink' : 'skin-glow-cream'} pointer-events-none absolute inset-0 z-[5]`} />
          <span className="skin-holo pointer-events-none absolute inset-0 z-[5] overflow-hidden" />
          <span className="skin-curve pointer-events-none absolute -left-4 -top-4 z-[7]"><Sparkle size={24} color={pol.extra === 'kitty' ? '#ff8ab8' : '#ffb84a'} /></span>
          <span className="skin-curve-rev pointer-events-none absolute -bottom-3 -right-3 z-[7]"><Sparkle size={16} color="#fff" ghost={false} /></span>
          <span className="pointer-events-none absolute inset-x-0 -top-[30%] bottom-0 z-[7] overflow-hidden">{Array.from({ length: 5 }, (_, k) => <span key={k} className="skin-heart" style={{ left: `${10 + k * 20}%`, color: pol.extra === 'kitty' ? '#ff6aa8' : '#ff5a7a', animationDelay: `${-k * 1.2}s`, animationDuration: `${4.5 + (k % 3)}s` }}>♥</span>)}</span>
        </>
      )}
      {pol.extra === 'kitty' && (
        <>
          {/* Kitty Cam (Mythical): cat ears that twitch on top, whiskers on the sides, a tail curling round
              the corner, and paw-print stickers */}
          <span className="pointer-events-none absolute -top-[13%] left-0 z-[6] block w-full"><svg viewBox="0 0 100 20" className="w-full overflow-visible" aria-hidden>
            {[18, 82].map((x, k) => (
              <g key={x}><path d={`M${x - 12} 20 L${x} 0 L${x + 12} 20 Z`} fill={pol.pin ?? '#ff8ab8'} /><path d={`M${x - 6} 20 L${x} 8 L${x + 6} 20 Z`} fill="#ffd0e0" />
                <animateTransform attributeName="transform" type="rotate" values={`0 ${x} 20;${k ? 8 : -8} ${x} 20;0 ${x} 20;0 ${x} 20`} keyTimes="0;0.15;0.3;1" dur="1.6s" begin={`${k * 0.5}s`} repeatCount="indefinite" /></g>
            ))}
          </svg></span>
          <span className="pointer-events-none absolute -bottom-[14%] -right-[18%] z-[6] block w-[42%]"><svg viewBox="0 0 40 40" className="w-full overflow-visible" aria-hidden><path d="M4 4 C 30 4, 36 20, 26 30 C 20 36, 12 32, 16 26" fill="none" stroke={pol.pin ?? '#ff8ab8'} strokeWidth="5" strokeLinecap="round"><animateTransform attributeName="transform" type="rotate" values="-10 4 4;24 4 4;-10 4 4" dur="1.3s" repeatCount="indefinite" /></path></svg></span>
          {/* two paws pawing at the bottom edge, and a ball of yarn rolling to and fro */}
          <span className="pointer-events-none absolute -bottom-[12%] left-[22%] z-[7] block w-[56%]"><svg viewBox="0 0 56 16" className="w-full overflow-visible" aria-hidden>
            {[14, 42].map((x, k) => (
              <g key={x}><animateTransform attributeName="transform" type="translate" values="0 6;0 -2;0 6" dur="0.9s" begin={`${k * 0.45}s`} repeatCount="indefinite" />
                <ellipse cx={x} cy="8" rx="7" ry="6" fill="#fff" stroke={pol.pin ?? '#ff8ab8'} strokeWidth="1.2" />
                {[-3.4, 0, 3.4].map((d) => <circle key={d} cx={x + d} cy="5" r="1.3" fill="#ffb3cf" />)}
              </g>
            ))}
          </svg></span>
          <span className="pointer-events-none absolute -bottom-[16%] left-0 z-[7] block w-[22%]"><svg viewBox="-10 -10 20 20" className="w-full overflow-visible" aria-hidden><g>
            <animateTransform attributeName="transform" type="translate" values="0 0;30 0;0 0" dur="3s" repeatCount="indefinite" />
            <g><animateTransform attributeName="transform" type="rotate" values="0;360;0" dur="3s" repeatCount="indefinite" /><circle r="7" fill="#b8a0ff" /><path d="M-6 -3 Q0 0 6 -3 M-6 2 Q0 5 6 2 M-3 -6 Q0 0 -3 6" stroke="#fff" strokeWidth="1" fill="none" opacity="0.8" /></g>
          </g></svg></span>
          {[[-10, 30], [104, 52], [-6, 70]].map(([l, t], k) => <span key={k} className="pointer-events-none absolute z-[6] block w-[16%]" style={{ left: `${l}%`, top: `${t}%`, transform: `rotate(${k * 25 - 20}deg)` }}><svg viewBox="-8 -8 16 16" aria-hidden><g fill="#ff8ab8"><ellipse cy="2.4" rx="4" ry="3.2" /><circle cx="-4" cy="-2.4" r="1.6" /><circle cx="-1.3" cy="-4.8" r="1.6" /><circle cx="1.6" cy="-4.8" r="1.6" /><circle cx="4.3" cy="-2.4" r="1.6" /></g></svg></span>)}
        </>
      )}
      {pol.extra === 'bakery' && (
        <>
          {/* Sweet Bakery (Mythical): pink frosting dripping over the top edge, a strawberry shortcake sticker
              and sprinkles drifting down */}
          <span className="pointer-events-none absolute -top-[3%] left-0 z-[6] block w-full"><svg viewBox="0 0 100 16" className="w-full overflow-visible" aria-hidden preserveAspectRatio="none">
            <path d="M0 0 H100 V5 C96 5 96 12 92 12 C88 12 89 6 84 6 C79 6 80 15 74 15 C68 15 70 6 64 6 C59 6 60 10 55 10 C50 10 51 5 46 5 C41 5 42 13 36 13 C30 13 32 6 26 6 C21 6 22 11 16 11 C11 11 12 5 6 5 C3 5 2 8 0 8 Z" fill="#ffb3cf" />
            {[[74, 15, 0], [36, 13, 0.9], [16, 11, 1.7]].map(([x, y, d]) => <path key={x} d={`M${x} ${y} v0`} stroke="#ffb3cf" strokeWidth="3.4" strokeLinecap="round"><animate attributeName="d" values={`M${x} ${y} v0;M${x} ${y} v9;M${x} ${y} v0`} dur="2.4s" begin={`${d}s`} repeatCount="indefinite" /></path>)}
          </svg></span>
          <span className="pointer-events-none absolute -bottom-[12%] -right-[16%] z-[7] block w-[44%]"><svg viewBox="0 -8 40 44" className="overflow-visible" aria-hidden><g>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0;0 -2;0 0" keyTimes="0;0.3;0.55;0.75;1" dur="1.4s" repeatCount="indefinite" />
            <rect x="4" y="16" width="32" height="16" rx="3" fill="#fff6e6" stroke="#e8c8a8" /><rect x="4" y="20" width="32" height="4" fill="#ff8ab8" /><path d="M4 16 q16 -8 32 0 z" fill="#fff" />
            <path d="M24 6 C 28 6, 29 12, 24 14 C 19 12, 20 6, 24 6 Z" fill="#ff3a5a" /><path d="M21 6 l3 -2 l3 2" stroke="#3a9a3a" strokeWidth="1.6" fill="none" />
            <rect x="12" y="4" width="3" height="10" rx="1" fill="#8ad8ff" />
            <path d="M13.5 -4 C 16 0, 15.5 2.4, 13.5 3 C 11.5 2.4, 11 0, 13.5 -4 Z" fill="#ffcf4a"><animateTransform attributeName="transform" type="scale" values="1 1;0.85 1.15;1.1 0.9;1 1" dur="0.5s" repeatCount="indefinite" additive="sum" /><animate attributeName="fill" values="#ffcf4a;#ff8a3a;#ffcf4a" dur="0.5s" repeatCount="indefinite" /></path>
          </g></svg></span>
          {[[-14, 26, '#8ad8ff'], [96, 62, '#b8ffb0']].map(([l, t, c], k) => (
            <span key={k} className="pointer-events-none absolute z-[7] block w-[18%]" style={{ left: `${l}%`, top: `${t}%` }}><svg viewBox="-10 -8 20 16" aria-hidden><g>
              <animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur={`${1.6 + k * 0.4}s`} repeatCount="indefinite" />
              <ellipse cy="-3" rx="8" ry="3.4" fill={c as string} /><rect x="-7" y="-1.6" width="14" height="2.4" fill="#fff6e6" /><ellipse cy="2.6" rx="8" ry="3.4" fill={c as string} />
            </g></svg></span>
          ))}
          <span className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">{Array.from({ length: 7 }, (_, k) => <span key={k} className="skin-feather" style={{ left: `${8 + k * 13}%`, background: ['#ff8ab8', '#8ad8ff', '#ffe066', '#b8ffb0'][k % 4], width: 5, height: 2, borderRadius: 2, animationDelay: `${-k * 0.9}s`, animationDuration: `${4 + (k % 3)}s` }} />)}</span>
        </>
      )}
      {pol.extra === 'stickers' && (
        <>
          {/* Sticker bomb (Legendary): a star, a heart and a smiley stuck on at odd angles, one peeling */}
          <span className="pointer-events-none absolute -left-[10%] -top-[8%] z-[6] block w-[30%] -rotate-12"><svg viewBox="-10 -10 20 20" aria-hidden><path d="M0 -9 l2.6 5.6 6.2 0.8 -4.6 4.2 1.2 6.2 -5.4 -3 -5.4 3 1.2 -6.2 -4.6 -4.2 6.2 -0.8 z" fill="#ffd24a" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg></span>
          <span className="skin-breathe pointer-events-none absolute -right-[10%] top-[30%] z-[6] block w-[26%] rotate-12"><svg viewBox="-10 -10 20 20" aria-hidden><path d="M0 7 C -10 0, -8 -8, 0 -4 C 8 -8, 10 0, 0 7 Z" fill="#ff5a8a" stroke="#fff" strokeWidth="1.6" /></svg></span>
          <span className="pointer-events-none absolute -bottom-[8%] -left-[6%] z-[6] block w-[26%] rotate-[18deg]"><svg viewBox="-10 -10 20 20" aria-hidden><circle r="8.4" fill="#8ad8ff" stroke="#fff" strokeWidth="1.6" /><circle cx="-3" cy="-2" r="1.2" fill="#2a2440" /><circle cx="3" cy="-2" r="1.2" fill="#2a2440" /><path d="M-4 2 q4 4 8 0" stroke="#2a2440" strokeWidth="1.2" fill="none" /></svg></span>
        </>
      )}
      {pol.extra === 'rainbow' && (
        <>
          {/* Rainbow (Legendary): an arc over the photo from cloud to cloud */}
          <span className="pointer-events-none absolute -top-[24%] left-[-10%] z-[4] block w-[120%]"><svg viewBox="0 0 120 40" className="w-full" aria-hidden>{['#ff6a7a', '#ffb04a', '#ffe066', '#7ad87a', '#6ab8ff', '#b88aff'].map((c, k) => <path key={k} d={`M${10 + k * 4} 40 A${50 - k * 4} ${34 - k * 4} 0 0 1 ${110 - k * 4} 40`} fill="none" stroke={c} strokeWidth="4" opacity="0.85" />)}</svg></span>
          {[-12, 82].map((l, k) => <span key={k} className="skin-breathe pointer-events-none absolute top-[-6%] z-[6] block w-[30%]" style={{ left: `${l}%`, animationDelay: `${k * 0.6}s` }}><svg viewBox="0 0 30 16" aria-hidden><path d="M4 14 a5 5 0 0 1 2 -9 a7 7 0 0 1 13 -1 a6 6 0 0 1 7 10 z" fill="#fff" stroke="#dfe8ff" /></svg></span>)}
        </>
      )}
      {pol.extra === 'bubbles' && (
        <span className="pointer-events-none absolute inset-[-10%] z-[6] overflow-visible">
          {/* Soap bubbles (Legendary): rainbow-skinned bubbles drifting up past the photo */}
          {Array.from({ length: 6 }, (_, k) => <span key={k} className="skin-bubble absolute bottom-0 block rounded-full" style={{ left: `${(k * 19) % 100}%`, width: 10 + (k % 3) * 6, height: 10 + (k % 3) * 6, background: 'radial-gradient(circle at 30% 30%, #fff 0 15%, rgba(255,255,255,0.15) 35%, rgba(180,220,255,0.35) 60%, rgba(255,180,230,0.5) 80%, transparent 82%)', animationDelay: `${-k * 1.1}s`, animationDuration: `${5 + (k % 3)}s` }} />)}
        </span>
      )}
      {pol.extra === 'washi' && <span className="pointer-events-none absolute -top-[5%] left-1/2 z-[6] block h-[9%] w-[46%] -translate-x-1/2 -rotate-3 opacity-90" style={{ background: `repeating-linear-gradient(45deg, ${pol.pin ?? '#ffb3cf'} 0 5px, rgba(255,255,255,0.65) 5px 10px)`, boxShadow: '0 1px 2px rgba(0,0,0,0.25)' }} />}
      <SkinFx fx={pol.fx} color={pol.pin ?? pol.ink} />
    </>
  );
}

/** An accretion disk whirling round the event horizon, light bent into a ring, matter spiralling in. */
function BlackHole() {
  return (
    <svg viewBox="-50 -50 100 100" className="h-full w-full" style={{ overflow: 'visible' }} aria-hidden>
      <defs>
        <radialGradient id="bh-glow"><stop offset="0.3" stopColor="#ff9a3c" stopOpacity="0.7" /><stop offset="1" stopColor="#ff9a3c" stopOpacity="0" /></radialGradient>
        <linearGradient id="bh-disk" x1="0" x2="1"><stop offset="0" stopColor="#ffe2a8" /><stop offset="0.4" stopColor="#ff8a3c" /><stop offset="0.7" stopColor="#b3361a" /><stop offset="1" stopColor="#ffe2a8" /></linearGradient>
      </defs>
      <circle r="46" fill="url(#bh-glow)"><animate attributeName="r" values="40;48;40" dur="3s" repeatCount="indefinite" /></circle>
      <g transform="scale(1 0.34)">
        <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2.6s" repeatCount="indefinite" />
          <circle r="38" fill="none" stroke="url(#bh-disk)" strokeWidth="10" opacity="0.95" />
          <circle r="27" fill="none" stroke="#ffd27a" strokeWidth="3" strokeDasharray="6 4" opacity="0.8" />
        </g>
      </g>
      {/* the far side of the disk, bent over the top by the hole's gravity */}
      <path d="M-30 -2 C-30 -30 30 -30 30 -2" fill="none" stroke="#ffb35c" strokeWidth="3.5" opacity="0.75"><animate attributeName="opacity" values="0.5;0.9;0.5" dur="2s" repeatCount="indefinite" /></path>
      <circle r="16" fill="#000" />
      <circle r="17.5" fill="none" stroke="#fff1d6" strokeWidth="1.1" opacity="0.9" />
      {Array.from({ length: 6 }, (_, k) => (
        <circle key={k} r="1.3" fill="#ffd2a8">
          <animateMotion dur={`${2.2 + k * 0.35}s`} begin={`-${k * 0.5}s`} repeatCount="indefinite" path={`M${44 - k * 3} ${-20 + k * 6} C 30 30, -30 20, -18 0 C -10 -12, 8 -10, 0 0`} />
          <animate attributeName="opacity" values="0;1;0" dur={`${2.2 + k * 0.35}s`} begin={`-${k * 0.5}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </svg>
  );
}

/** A feathered wing (drawn as the left one; mirrored inside the SVG for the right, so no CSS transform can undo it). */
function Wing({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 60 70" className="block h-auto w-full" aria-hidden style={{ filter: 'drop-shadow(0 0 6px rgba(255,236,170,0.9))' }}>
      <g transform={flip ? 'translate(60 0) scale(-1 1)' : undefined}>
      {[0, 1, 2, 3, 4].map((k) => (
        <path key={k} d={`M58 ${10 + k * 4} C ${40 - k * 6} ${4 + k * 6}, ${12 - k * 2} ${18 + k * 9}, ${4 + k * 3} ${34 + k * 7} C ${22 - k} ${30 + k * 6}, ${40} ${24 + k * 5}, 58 ${18 + k * 4} Z`} fill={k % 2 ? '#fffaf0' : '#ffffff'} stroke="#e8cf8a" strokeWidth="0.6" />
      ))}
      </g>
    </svg>
  );
}

/** Silent Night polaroid: a string of lights chasing along the top, Santa's hat on the corner, a swinging gift tag,
 *  snow piled on the bottom edge, holly, a warm glow and twinkles. */
function XmasPolaroid() {
  const bulbs = Array.from({ length: 9 }, (_, i) => { const x = 5 + i * 11.2; const y = 5 + Math.sin((x / 100) * Math.PI * 2) * 3 + 3; return { x, y, c: ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff'][i % 4] }; });
  return (
    <>
      <span className="skin-breathe pointer-events-none absolute inset-0 z-[5]" style={{ boxShadow: 'inset 0 0 14px rgba(255,214,120,0.55), 0 0 16px rgba(255,214,120,0.35)' }} />
      {/* lights along the top */}
      <svg viewBox="0 0 100 16" className="pointer-events-none absolute -top-[5%] left-[-4%] z-[7] w-[108%] overflow-visible" aria-hidden>
        <path d="M0 4 Q25 14 50 6 T100 6" fill="none" stroke="#1d3a24" strokeWidth="0.9" />
        {bulbs.map((b, i) => (
          <g key={i} transform={`translate(${b.x} ${b.y})`}>
            <rect x="-1.1" y="-1.6" width="2.2" height="1.8" fill="#3a3a3a" />
            <circle cy="2" r="4.2" fill={b.c} opacity="0.3"><animate attributeName="opacity" values="0.05;0.55;0.05" dur="1.8s" begin={`${i * 0.2}s`} repeatCount="indefinite" /></circle>
            <ellipse cy="2" rx="1.8" ry="2.4" fill={b.c}><animate attributeName="opacity" values="0.45;1;0.45" dur="1.8s" begin={`${i * 0.2}s`} repeatCount="indefinite" /></ellipse>
          </g>
        ))}
      </svg>
      {/* Santa's hat hooked on the corner */}
      <svg viewBox="0 0 60 50" className="pointer-events-none absolute -left-[17%] -top-[17%] z-[8] w-[46%] overflow-visible" aria-hidden style={{ transform: 'rotate(-26deg)', filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.4))' }}>
        <path d="M6 38 C10 16 26 4 44 8 C50 10 54 16 52 24 C46 20 40 22 38 30 C36 34 40 38 46 38 Z" fill="#d0142c" stroke="#7a0a18" strokeWidth="1" />
        <path d="M16 22 C22 14 30 10 40 10" fill="none" stroke="#ff8a96" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="2" y="34" width="48" height="10" rx="5" fill="#fff" stroke="#dfe6ea" strokeWidth="0.8" />
        {[8, 16, 24, 32, 40].map((x) => <circle key={x} cx={x} cy={39} r="3.6" fill="#fff" />)}
        <g><animateTransform attributeName="transform" type="rotate" values="-12 50 24;12 50 24;-12 50 24" dur="2.2s" repeatCount="indefinite" /><circle cx="50" cy="34" r="6" fill="#fff" stroke="#dfe6ea" strokeWidth="0.8" /><circle cx="48" cy="32" r="2.2" fill="#fff" /></g>
      </svg>
      {/* a gift tag swinging on the right */}
      <svg viewBox="0 0 30 50" className="pointer-events-none absolute -right-[15%] top-[18%] z-[8] w-[24%] overflow-visible" aria-hidden>
        <g><animateTransform attributeName="transform" type="rotate" values="-10 15 0;10 15 0;-10 15 0" dur="2.8s" repeatCount="indefinite" />
          <path d="M15 0 L15 14" stroke="#e0b23a" strokeWidth="1.2" />
          <path d="M6 18 L15 12 L24 18 L24 44 L6 44 Z" fill="#fff6e0" stroke="#b07a2a" strokeWidth="1" style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.35))' }} />
          <circle cx="15" cy="18" r="1.8" fill="none" stroke="#b07a2a" strokeWidth="0.8" />
          <text x="15" y="31" textAnchor="middle" fontSize="6.5" fontFamily="Georgia, serif" fontStyle="italic" fill="#b3161b">Noel</text>
          <path d="M9 37 L21 37" stroke="#1f7a3a" strokeWidth="1" strokeDasharray="1.4 1.2" />
        </g>
      </svg>
      {/* snow piled on the bottom edge */}
      <svg viewBox="0 0 100 12" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[3%] left-[-3%] z-[6] h-[9%] w-[106%]" aria-hidden>
        <path d="M0 12 L0 7 Q6 1 13 6 Q19 2 27 6 Q35 0 44 5 Q52 1 60 6 Q68 0 77 5 Q85 2 92 6 Q97 3 100 6 L100 12 Z" fill="#ffffff" />
        <path d="M0 9 Q30 7 60 9 T100 9" fill="none" stroke="#cfe6f7" strokeWidth="1" />
      </svg>
      <span className="pointer-events-none absolute -bottom-[7%] -left-[6%] z-[7]"><Holly /></span>
      <span className="pointer-events-none absolute inset-0 z-[5]"><SkinFx fx="stars" color="#ffe9a8" /></span>
    </>
  );
}

function Holly() {
  return (
    <svg width="26" height="22" viewBox="0 0 26 22" aria-hidden>
      <path d="M13 12 C8 4 2 6 1 9 C4 9 4 12 2 14 C6 15 10 14 13 12 Z" fill="#1f7a3a" stroke="#0d4a21" strokeWidth="0.8" />
      <path d="M13 12 C18 4 24 6 25 9 C22 9 22 12 24 14 C20 15 16 14 13 12 Z" fill="#26914a" stroke="#0d4a21" strokeWidth="0.8" />
      <circle cx="11" cy="14" r="2.6" fill="#d0142c" /><circle cx="15" cy="14.5" r="2.4" fill="#e8323c" /><circle cx="13" cy="11" r="2.2" fill="#b3102a" />
    </svg>
  );
}

function Starfish() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden style={{ transform: 'rotate(-15deg)', filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.35))' }}>
      <path d="M12 1 C13 7 14 8 23 9 C16 12 15 13 18 22 C13 17 11 17 6 22 C9 13 8 12 1 9 C10 8 11 7 12 1 Z" fill="#ff8a3c" stroke="#b34d12" strokeWidth="0.8" />
      <circle cx="12" cy="11" r="1" fill="#ffd2a8" /><circle cx="9" cy="10" r="0.7" fill="#ffd2a8" /><circle cx="15" cy="10" r="0.7" fill="#ffd2a8" />
    </svg>
  );
}

export const pinStyle = (pol?: PolSkin): CSSProperties | undefined => (pol?.pin ? { background: `radial-gradient(circle at 35% 30%, #fff8 0 18%, ${pol.pin} 45%, #000a 100%)` } : undefined);

/** Small polaroid preview with the player's own face. */
export function MiniPolaroid({ def, size, cons }: { def: FrameDef; size: number; cons?: number }) {
  const prefs = usePrefs();
  const pol = def.pol;
  const inner = Math.round(size * 0.72);
  const pad = Math.max(3, Math.round(size * 0.07));
  return (
    <div data-skin={size} className="relative" style={{ width: inner + pad * 2, padding: `${pad}px ${pad}px ${Math.round(pad * 3)}px`, backgroundImage: pol?.paper, boxShadow: polaroidStyle(pol)?.boxShadow ?? '0 6px 10px -4px rgba(0,0,0,0.7)', transform: 'rotate(-3deg)' }}>
      <span aria-hidden className="absolute -top-[4px] left-1/2 z-10 -ml-[4px] h-[8px] w-[8px] rounded-full" style={pinStyle(pol) ?? { background: 'radial-gradient(circle at 35% 30%, #ff8a80 0 18%, #e0241b 40%, #8e0f0b 100%)' }} />
      <div className="overflow-hidden bg-[#2a2624]" style={{ width: inner, height: inner }}><Avatar index={prefs.avatar} photo={prefs.photo} size={inner} ring={false} /></div>
      <div className="absolute inset-x-0 bottom-0 h-[3px]" />
      <span className="absolute inset-x-1 truncate text-center font-['Permanent_Marker'] leading-none" style={{ color: pol?.ink, bottom: Math.round(pad * 0.6), fontSize: Math.max(7, Math.round(size * 0.12)) }}>{prefs.name}</span>
      <PolaroidExtras pol={pol} />
      <ConsAura level={cons ?? consOf(def.id)} size={inner + pad * 2} round={false} color={consTheme(def).color} charm={consTheme(def).charm} />
    </div>
  );
}
