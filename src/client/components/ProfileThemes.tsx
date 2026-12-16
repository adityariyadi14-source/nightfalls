import type { CSSProperties, ReactNode } from 'react';

/* ============================================================ profile themes
 * The Mythical frames of the three-week banners (Aurora, Abyss, Eclipse Masquerade) and Galaxy Rift dress the
 * profile card of whoever wears them, and everyone who opens that profile sees it. The frame's constellation
 * decides how far it goes:
 *   C0  the card takes the frame's colour, with a few ornaments
 *   C1  richer colours
 *   C2  the ornaments start to move
 *   C3  a shine sweeps across, the edge glows
 *   C4  the frame's own pattern, more ornaments
 *   C5  a turning edge of light and particles inside the card
 *   C6  the theme spills over the whole profile, not just the card
 * Each frame has its own colours, ornament, pattern and particles. */

type Fx = 'snow' | 'stars' | 'bubbles' | 'plankton' | 'embers' | 'confetti' | 'cosmos';
interface Theme {
  id: string;
  /** main and second colour, and the dark of the card */
  a: string; b: string; deep: string;
  glyph: (c: string) => ReactNode;
  pattern: (a: string, b: string) => string;
  fx: Fx;
  /** a big, faint ornament for the whole profile at C6 */
  hero: (a: string, b: string) => ReactNode;
}

/* ---------------------------------------------------------------- ornaments, drawn in a -10..10 box */
const Snowflake = (c: string) => (
  <g stroke={c} strokeWidth="1.3" strokeLinecap="round" fill="none">
    {[0, 60, 120].map((r) => <g key={r} transform={`rotate(${r})`}><path d="M0 -9 V9" /><path d="M-2.6 -6.4 L0 -4 L2.6 -6.4 M-2.6 6.4 L0 4 L2.6 6.4" /></g>)}
  </g>
);
const Star4 = (c: string) => <path d="M0 -9.5 L2 -2 L9.5 0 L2 2 L0 9.5 L-2 2 L-9.5 0 L-2 -2Z" fill={c} />;
const Jelly = (c: string) => (
  <g>
    <path d="M-7 0 C-7 -9 7 -9 7 0 Z" fill={c} opacity="0.9" />
    <path d="M-7 0 Q0 2 7 0" fill="none" stroke={c} strokeWidth="1" />
    {[-5, -2, 1, 4].map((x, i) => <path key={i} d={`M${x} 1 q1.5 3 -0.5 5 q-1.5 2 0.5 4`} fill="none" stroke={c} strokeWidth="0.9" opacity="0.8" />)}
  </g>
);
const Lure = (c: string) => (
  <g>
    <path d="M-7 9 Q-6 -4 3 -5" fill="none" stroke={c} strokeWidth="1.1" opacity="0.7" />
    <circle cx="4.5" cy="-5.5" r="5" fill={c} opacity="0.25" />
    <circle cx="4.5" cy="-5.5" r="2.6" fill={c} />
    <circle cx="3.6" cy="-6.4" r="0.9" fill="#fff" />
  </g>
);
const EclipseDisc = (c: string) => (
  <g>
    <circle r="9" fill={c} opacity="0.3" />
    <circle r="7" fill={c} />
    <circle cx="1.6" cy="-0.8" r="6.4" fill="#120206" />
  </g>
);
const Mask = (c: string) => (
  <g>
    <path d="M-9.5 -2 C-8 -6 -3 -6 0 -3 C3 -6 8 -6 9.5 -2 C9 3 5 5 2 3 L0 1.5 L-2 3 C-5 5 -9 3 -9.5 -2 Z" fill={c} />
    <ellipse cx="-4.4" cy="-1.4" rx="2.4" ry="1.4" fill="#140a1e" />
    <ellipse cx="4.4" cy="-1.4" rx="2.4" ry="1.4" fill="#140a1e" />
    <path d="M7 -5 Q11 -11 6 -10" fill="none" stroke={c} strokeWidth="1" />
  </g>
);
const Planet = (c: string) => (
  <g>
    <circle r="5.5" fill={c} />
    <ellipse rx="9.5" ry="2.8" fill="none" stroke={c} strokeWidth="1.2" transform="rotate(-20)" opacity="0.85" />
    <circle cx="-1.8" cy="-1.8" r="1.6" fill="#fff" opacity="0.5" />
  </g>
);

/* ---------------------------------------------------------------- the big ornaments for C6 */
const AuroraCurtains = (a: string, b: string) => (
  <>
    <div className="pt-drift absolute -left-[10%] top-[4%] h-[42%] w-[120%] rounded-[50%] opacity-50 blur-[40px]" style={{ background: `linear-gradient(100deg, transparent, ${a}aa 30%, ${b}88 60%, transparent)` }} />
    <div className="pt-drift-rev absolute -left-[10%] top-[16%] h-[30%] w-[120%] rounded-[50%] opacity-40 blur-[50px]" style={{ background: `linear-gradient(80deg, transparent, ${b}99 35%, ${a}77 70%, transparent)` }} />
  </>
);
const HeroGlyph = (glyph: (c: string) => ReactNode, size: number, pos: CSSProperties, c: string, cls = 'pt-float-slow') => (
  <svg viewBox="-10 -10 20 20" width={size} height={size} className={`absolute ${cls}`} style={{ ...pos, opacity: 0.18, filter: `drop-shadow(0 0 18px ${c})` }} aria-hidden>{glyph(c)}</svg>
);

export const THEMES: Record<string, Theme> = {
  'aurora-veil': {
    id: 'aurora-veil', a: '#7affd4', b: '#b48cff', deep: '#061826', glyph: Snowflake, fx: 'snow',
    pattern: (a, b) => `repeating-linear-gradient(168deg, ${a}26 0 6px, transparent 6px 20px), radial-gradient(80% 40% at 50% 0%, ${b}33, transparent 70%)`,
    hero: (a, b) => AuroraCurtains(a, b)
  },
  'aurora-star': {
    id: 'aurora-star', a: '#bfeaff', b: '#7cc4ff', deep: '#06102a', glyph: Star4, fx: 'stars',
    pattern: (a) => `radial-gradient(circle, ${a}aa 0.8px, transparent 1.4px) 0 0 / 16px 16px, linear-gradient(135deg, transparent 48%, ${a}22 49%, ${a}22 51%, transparent 52%) 0 0 / 60px 60px`,
    hero: (a) => <>{HeroGlyph(Star4, 260, { right: '-40px', top: '-30px' }, a, 'pt-spin-slow')}{HeroGlyph(Star4, 120, { left: '6%', bottom: '10%' }, a, 'pt-twinkle')}</>
  },
  'abyss-jelly': {
    id: 'abyss-jelly', a: '#ff8ae0', b: '#8a7aff', deep: '#0a0624', glyph: Jelly, fx: 'bubbles',
    pattern: (a) => `radial-gradient(circle at 50% 50%, transparent 3px, ${a}55 3.5px, transparent 4.6px) 0 0 / 26px 30px, radial-gradient(circle at 50% 50%, transparent 1.6px, ${a}44 2px, transparent 3px) 13px 15px / 26px 30px`,
    hero: (a, b) => <>{HeroGlyph(Jelly, 220, { right: '-20px', top: '6%' }, a)}{HeroGlyph(Jelly, 140, { left: '4%', bottom: '14%' }, b, 'pt-float')}</>
  },
  'abyss-angler': {
    id: 'abyss-angler', a: '#5affd0', b: '#ffd24a', deep: '#020d12', glyph: Lure, fx: 'plankton',
    pattern: (a, b) => `radial-gradient(circle, ${a}99 1px, transparent 1.8px) 0 0 / 14px 22px, radial-gradient(circle, ${b}66 1px, transparent 1.8px) 7px 11px / 28px 30px`,
    hero: (a, b) => <>
      <div className="pt-pulse absolute right-[8%] top-[10%] h-[180px] w-[180px] rounded-full blur-[30px]" style={{ background: `radial-gradient(circle, ${b}88, transparent 70%)` }} />
      {HeroGlyph(Lure, 240, { right: '2%', top: '4%' }, b)}
      <div className="absolute inset-x-0 bottom-0 h-[40%]" style={{ background: `linear-gradient(0deg, ${a}1a, transparent)` }} />
    </>
  },
  'masq-eclipse': {
    id: 'masq-eclipse', a: '#ff3a4a', b: '#ff9a3a', deep: '#160206', glyph: EclipseDisc, fx: 'embers',
    pattern: (a) => `repeating-conic-gradient(from 0deg at 88% 18%, ${a}26 0 3deg, transparent 3deg 11deg)`,
    hero: (a, b) => <>
      <div className="pt-pulse absolute -right-[60px] -top-[60px] h-[300px] w-[300px] rounded-full" style={{ background: `radial-gradient(circle, transparent 42%, ${a}cc 46%, ${b}55 54%, transparent 70%)`, filter: 'blur(2px)' }} />
      <div className="absolute -right-[20px] -top-[20px] h-[220px] w-[220px] rounded-full" style={{ background: '#0c0104', boxShadow: `0 0 60px ${a}` }} />
    </>
  },
  'masq-mask': {
    id: 'masq-mask', a: '#ffd98a', b: '#b04aff', deep: '#140a1e', glyph: Mask, fx: 'confetti',
    pattern: (a) => `repeating-linear-gradient(45deg, ${a}22 0 1px, transparent 1px 14px), repeating-linear-gradient(-45deg, ${a}22 0 1px, transparent 1px 14px)`,
    hero: (a, b) => <>{HeroGlyph(Mask, 260, { right: '-30px', top: '2%' }, a)}<div className="absolute inset-x-0 top-0 h-[30%]" style={{ background: `linear-gradient(180deg, ${b}33, transparent)` }} /></>
  },
  galaxy: {
    id: 'galaxy', a: '#b48cff', b: '#ff8ac8', deep: '#0a0620', glyph: Planet, fx: 'cosmos',
    pattern: (a, b) => `conic-gradient(from 30deg at 82% 28%, ${a}33, ${b}26, transparent 40%, ${a}26 70%, ${a}33), radial-gradient(circle, #ffffff88 0.7px, transparent 1.3px) 0 0 / 20px 20px`,
    hero: (a, b) => <>
      <div className="pt-spin-slow absolute -right-[120px] -top-[120px] h-[420px] w-[420px] rounded-full opacity-50 blur-[6px]" style={{ background: `conic-gradient(from 0deg, ${a}88, transparent 25%, ${b}88 50%, transparent 75%, ${a}88)`, maskImage: 'radial-gradient(circle, black 20%, transparent 68%)', WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 68%)' }} />
      {HeroGlyph(Planet, 120, { left: '6%', bottom: '12%' }, b)}
    </>
  }
};

/** the frame's id and constellation from a worn-frame tag like "galaxy@3#4" */
export function parseFrame(tag?: string): { id: string; cons: number } | null {
  if (!tag) return null;
  const id = tag.split(/[@#~]/)[0];
  const cons = Math.max(0, Math.min(6, Number(tag.match(/#(\d)/)?.[1] ?? 0)));
  return { id, cons };
}
export function themeOf(tag?: string): { theme: Theme; cons: number } | null {
  const p = parseFrame(tag);
  if (!p || !THEMES[p.id]) return null;
  return { theme: THEMES[p.id], cons: p.cons };
}

/* ---------------------------------------------------------------- particles */
const SPOTS = Array.from({ length: 22 }, (_, i) => ({ x: (i * 41.3 + 7) % 100, y: (i * 67.1 + 13) % 100, d: 4 + ((i * 7) % 6), dl: -((i * 13) % 9), s: 0.7 + ((i * 3) % 5) / 6 }));
const CONFETTI = ['#ffd98a', '#ff8ac8', '#b48cff', '#7cc4ff', '#fff4d6'];
function Particles({ fx, a, b, n, h }: { fx: Fx; a: string; b: string; n: number; h: number }) {
  const rise = fx === 'bubbles' || fx === 'embers' || fx === 'plankton';
  const fall = fx === 'snow' || fx === 'confetti';
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {SPOTS.slice(0, n).map((s, i) => {
        const size = (fx === 'confetti' ? 6 : fx === 'bubbles' ? 7 : fx === 'snow' ? 4 : 3) * s.s;
        const st: CSSProperties = {
          left: `${s.x}%`, width: size, height: fx === 'confetti' ? size * 0.5 : size,
          ['--h' as string]: `${h}px`, animationDuration: `${s.d + (rise || fall ? 3 : 0)}s`, animationDelay: `${s.dl}s`
        };
        if (rise) Object.assign(st, { bottom: -10 });
        else if (fall) Object.assign(st, { top: -10 });
        else Object.assign(st, { top: `${s.y}%` });
        const col = fx === 'confetti' ? CONFETTI[i % 5] : i % 3 ? a : b;
        const look: CSSProperties = fx === 'bubbles'
          ? { border: `1px solid ${col}`, background: `radial-gradient(circle at 30% 30%, #ffffffaa, transparent 45%)`, borderRadius: '50%' }
          : fx === 'confetti' ? { background: col, borderRadius: 1 }
          : { background: col, borderRadius: '50%', boxShadow: `0 0 ${fx === 'snow' ? 3 : 8}px ${col}` };
        return <span key={i} className={`absolute ${rise ? 'pt-rise' : fall ? (fx === 'confetti' ? 'pt-fall-spin' : 'pt-fall') : 'pt-twinkle'}`} style={{ ...st, ...look }} />;
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- the card */
const ORN = [
  { x: '88%', y: '14%', s: 26, r: 12 }, { x: '6%', y: '82%', s: 20, r: -18 }, { x: '96%', y: '78%', s: 16, r: 24 },
  { x: '50%', y: '6%', s: 12, r: 0 }, { x: '72%', y: '90%', s: 14, r: -8 }, { x: '28%', y: '10%', s: 12, r: 16 }
];

/** A box dressed by the worn frame. With no themed frame it is a plain box with `plain` as its look. */
export function ThemedCard({ frame, className = '', plain, children, data }: { frame?: string; className?: string; plain?: CSSProperties; children: ReactNode; data?: string }) {
  const th = themeOf(frame);
  if (!th) return <div data-themed-card={data} className={`relative overflow-hidden ${className}`} style={plain}>{children}</div>;
  const { theme: T, cons: c } = th;
  const bg = c >= 1
    ? `radial-gradient(70% 140% at 0% 50%, ${T.a}40, transparent 62%), radial-gradient(70% 100% at 100% 100%, ${T.b}38, transparent 70%), linear-gradient(135deg, ${T.deep}, #05040c)`
    : `radial-gradient(70% 140% at 0% 50%, ${T.a}22, transparent 60%), linear-gradient(135deg, rgba(30,24,48,0.94), rgba(10,8,18,0.94))`;
  const orn = ORN.slice(0, c >= 4 ? 6 : 3);
  return (
    <div data-themed-card={data} data-theme={T.id} data-cons={c} className={`relative isolate overflow-hidden ${className}`}
      style={{ border: c >= 5 ? 'none' : `1px solid ${T.a}${c >= 3 ? 'cc' : '88'}`, background: bg, boxShadow: c >= 3 ? `0 0 24px ${T.a}44, inset 0 0 30px ${T.a}1a` : undefined }}>
      {/* C5: a turning edge of light */}
      {c >= 5 && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
          <div className="pt-spin absolute left-1/2 top-1/2 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2" style={{ background: `conic-gradient(from 0deg, ${T.a}, transparent 20%, ${T.b} 50%, transparent 70%, ${T.a})` }} />
          <div className="absolute inset-[1.5px] rounded-[inherit]" style={{ background: bg }} />
        </div>
      )}
      {/* C4: the frame's own pattern */}
      {c >= 4 && <div aria-hidden className="pointer-events-none absolute inset-0 -z-[5] opacity-60" style={{ background: T.pattern(T.a, T.b) }} />}
      {/* the ornaments; from C2 they move */}
      {orn.map((o, i) => (
        <svg key={i} aria-hidden viewBox="-10 -10 20 20" width={o.s} height={o.s} className={`pointer-events-none absolute -z-[1] ${c >= 2 ? (i % 2 ? 'pt-float' : 'pt-twinkle') : ''}`}
          style={{ left: o.x, top: o.y, transform: `translate(-50%,-50%) rotate(${o.r}deg)`, opacity: c >= 1 ? 0.9 : 0.6, filter: c >= 3 ? `drop-shadow(0 0 4px ${T.a})` : undefined, animationDelay: `${-i * 0.7}s` }}>
          {T.glyph(i % 3 === 2 ? T.b : T.a)}
        </svg>
      ))}
      {/* C5: particles in the card */}
      {c >= 5 && <div className="-z-[1]"><Particles fx={T.fx} a={T.a} b={T.b} n={12} h={220} /></div>}
      {/* C3: a shine sweeps across */}
      {c >= 3 && <div aria-hidden className="pt-sheen pointer-events-none absolute inset-0 z-[1]" />}
      {children}
    </div>
  );
}

/** At C6 the theme spills over the whole profile. Put it behind the profile's content. */
export function ThemeAura({ frame, fixed }: { frame?: string; fixed?: boolean }) {
  const th = themeOf(frame);
  if (!th || th.cons < 6) return null;
  const T = th.theme;
  return (
    <div aria-hidden data-theme-aura={T.id} className={`pointer-events-none ${fixed ? 'fixed' : 'absolute'} inset-0 z-0 overflow-hidden`}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(60% 50% at 80% 10%, ${T.a}30, transparent 70%), radial-gradient(60% 50% at 10% 90%, ${T.b}2a, transparent 70%)` }} />
      {T.hero(T.a, T.b)}
      <Particles fx={T.fx} a={T.a} b={T.b} n={22} h={typeof window !== 'undefined' ? window.innerHeight + 40 : 900} />
    </div>
  );
}

/** a short line for a themed frame's card effect, for the Closet and the wish result */
export const hasProfileTheme = (id?: string) => !!id && !!THEMES[id];
