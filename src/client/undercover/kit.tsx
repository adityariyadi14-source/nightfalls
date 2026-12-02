import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar, BloodSplatter, FrameRing } from '../components/Avatar';
import { parseFrame, parsePolaroid, polaroidCons, RARITY } from '../lib/cosmetics';
import { ConsAura } from '../components/ConsAura';
import { PolaroidExtras, pinStyle, polaroidStyle } from '../components/Skins';

/** The Undercover badge: a spy in a fedora and turned-up collar, eyes in the shadow of the brim. */
export function SpyMark({ size = 80, ring = '#efe9df', ink = '#0d0b0b' }: { size?: number; ring?: string; ink?: string }) {
  const clip = `spy-${useId().replace(/[^a-z0-9]/gi, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="52" r="40" fill={ring} />
      <clipPath id={clip}><circle cx="50" cy="52" r="40" /></clipPath>
      <g clipPath={`url(#${clip})`} fill={ink}>
        {/* coat and turned-up collar */}
        <path d="M14 100 L22 66 L34 74 L50 64 L66 74 L78 66 L86 100 Z" />
        <path d="M22 66 L30 50 L38 70 Z M78 66 L70 50 L62 70 Z" />
        {/* face in shadow */}
        <path d="M33 46 L67 46 L64 70 L50 76 L36 70 Z" />
      </g>
      {/* fedora */}
      <path fill={ink} d="M33 20 L42 27 L50 22 L58 27 L67 20 L70 44 L30 44 Z" />
      <path fill={ink} d="M8 46 Q50 36 92 46 Q50 52 8 46 Z" />
      {/* eyes */}
      <path fill={ring} d="M37 55 Q42 52 47 55 Q42 57 37 55 Z M53 55 Q58 52 63 55 Q58 57 53 55 Z" />
      <circle cx="44" cy="55" r="1" fill={ink} />
      <circle cx="60" cy="55" r="1" fill={ink} />
    </svg>
  );
}

/** A strip of police tape across the board. */
export function Tape({ text = 'CAUTION · DO NOT CROSS · UNDERCOVER ·', rotate = -4, className = '', size = 18, reverse }: { text?: string; rotate?: number; className?: string; size?: number; reverse?: boolean }) {
  const run = Array.from({ length: 8 }, () => text).join(' ');
  return (
    <div className={`uc-tape pointer-events-none py-1 ${className}`} style={{ transform: `rotate(${rotate}deg)`, fontSize: size }} aria-hidden>
      <span className={`uc-tape-run ${reverse ? 'rev' : ''}`}>{run} {run}</span>
    </div>
  );
}

/** Odds and ends pinned around the edges of the board: clippings, a map, sticky notes. */
function BoardDecor() {
  const pin = (x: string) => <span className={`absolute -top-[6px] ${x} h-3 w-3 rounded-full`} style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a80 0 18%, #e0241b 40%, #8e0f0b 100%)', boxShadow: '0 2px 3px rgba(0,0,0,0.6)' }} />;
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
      {/* newspaper clipping */}
      <div className="absolute -left-6 top-[18%] w-40 rotate-[-8deg] bg-[#e9e3d4] p-2 opacity-90 shadow-[0_10px_16px_-6px_rgba(0,0,0,0.6)] landscape:left-4 landscape:w-52">
        {pin('left-1/2')}
        <div className="border-b-2 border-[#1c1816] font-['Anton'] text-[15px] uppercase leading-none tracking-wide text-[#1c1816]">{t('Breaking news')}</div>
        <div className="mt-1 h-10 bg-[#3a3532]" style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 5px)' }} />
        {Array.from({ length: 5 }, (_, i) => <div key={i} className="mt-1 h-[3px] bg-[#1c1816]/25" style={{ width: `${90 - i * 9}%` }} />)}
      </div>
      {/* map scrap */}
      <div className="absolute -right-8 top-[46%] h-32 w-40 rotate-[6deg] opacity-85 shadow-[0_10px_16px_-6px_rgba(0,0,0,0.6)] landscape:right-6 landscape:top-[38%] landscape:h-40 landscape:w-52" style={{ background: '#e4d9bd', clipPath: 'polygon(0 4%, 12% 0, 30% 3%, 52% 0, 75% 4%, 100% 1%, 98% 30%, 100% 62%, 97% 100%, 70% 97%, 40% 100%, 14% 96%, 0 100%, 3% 60%)' }}>
        <svg viewBox="0 0 100 80" className="h-full w-full opacity-60">
          <path d="M0 30 Q30 20 50 35 T100 28 M10 0 Q20 40 15 80 M60 0 Q55 40 70 80 M0 60 L100 55" stroke="#7a6a4a" strokeWidth="1" fill="none" />
          <circle cx="52" cy="36" r="6" stroke="#d01f1f" strokeWidth="1.5" fill="none" />
          <path d="M20 60 l4 4 m0 -4 l-4 4" stroke="#d01f1f" strokeWidth="1.5" />
        </svg>
      </div>
      {/* sticky notes */}
      <div className="uc-sticky marker absolute right-3 top-[12%] w-20 rotate-[7deg] bg-[#f6e36b] p-2 text-center text-[16px] leading-tight text-[#2a1a0e] opacity-95 landscape:right-10">{t('Who?')}</div>
      <div className="uc-sticky marker absolute -left-2 bottom-[14%] w-24 rotate-[-6deg] bg-[#a8e0a0] p-2 text-center text-[15px] leading-tight text-[#2a1a0e] opacity-90 landscape:left-10">{t('Liar?')}</div>
      <div className="uc-sticky marker absolute bottom-[30%] right-[4%] hidden w-24 rotate-[4deg] bg-[#f4a9b8] p-2 text-center text-[15px] leading-tight text-[#2a1a0e] landscape:block">{t('Motive?')}</div>
      {/* fingerprint card */}
      <div className="absolute left-[3%] top-[62%] w-28 rotate-[5deg] bg-[#e2d8c4] p-2 shadow-[0_8px_12px_-6px_rgba(0,0,0,0.6)] landscape:left-[6%] landscape:top-[58%]">
        {pin('left-1/2')}
        <div className="text-[9px] uppercase tracking-[0.15em] text-[#2a1a0e]/70">{t('Prints')}</div>
        <div className="mt-1 grid grid-cols-3 gap-1">
          {[0, 1, 2].map((k) => (
            <svg key={k} viewBox="0 0 30 36" className="h-9 w-full">
              {Array.from({ length: 6 }, (_, j) => <ellipse key={j} cx={15 + (k - 1)} cy={18} rx={3 + j * 2.1} ry={4 + j * 2.5} fill="none" stroke="#2a1a0e" strokeOpacity={0.55} strokeWidth={0.9} strokeDasharray={j % 2 ? '3 1.5' : '6 1'} />)}
            </svg>
          ))}
        </div>
      </div>
      {/* coffee ring */}
      <div className="absolute right-[8%] top-[70%] h-20 w-20 rounded-full opacity-60" style={{ boxShadow: 'inset 0 0 0 3px rgba(60,30,10,0.55), inset 0 0 0 7px rgba(60,30,10,0.15)', transform: 'scaleY(0.92)' }} />
      <div className="absolute left-[20%] top-[5%] h-14 w-14 rounded-full opacity-40" style={{ boxShadow: 'inset 0 0 0 2px rgba(60,30,10,0.6)' }} />
      {/* evidence bag */}
      <div className="absolute -right-4 top-[2%] w-32 rotate-[10deg] rounded-[4px] p-2 shadow-[0_10px_16px_-8px_rgba(0,0,0,0.6)] landscape:right-[18%] landscape:top-[4%]" style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.28), rgba(255,255,255,0.08))', border: '1px solid rgba(255,255,255,0.35)' }}>
        <div className="bg-[#d01f1f] px-1 py-0.5 text-center font-['Anton'] text-[11px] uppercase tracking-widest text-white">{t('Evidence')}</div>
        <div className="mt-1 text-[9px] text-white/80">№ 0451 · {t('Item')}: ???</div>
        <svg viewBox="0 0 60 26" className="mt-1 h-7 w-full"><path d="M6 18 L30 10 L52 14 L56 8" stroke="#c9c1b2" strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="54" cy="9" r="3" fill="#8b8478" /></svg>
      </div>
      {/* receipt */}
      <div className="absolute bottom-[4%] left-[26%] hidden w-24 rotate-[-4deg] bg-[#f3efe6] px-2 pb-4 pt-2 font-mono text-[8px] leading-[11px] text-[#2a1a0e]/75 shadow-[0_8px_12px_-6px_rgba(0,0,0,0.55)] landscape:block" style={{ clipPath: 'polygon(0 0,100% 0,100% 94%,92% 100%,84% 94%,76% 100%,68% 94%,60% 100%,52% 94%,44% 100%,36% 94%,28% 100%,20% 94%,12% 100%,4% 94%,0 100%)' }}>
        <div className="text-center font-bold">WARUNG 24 JAM</div>
        <div>23:47 KOPI ×2</div><div>23:52 ROKOK ×1</div><div className="mt-1 border-t border-dashed border-[#2a1a0e]/40 pt-1">TOTAL 38.000</div>
      </div>
      {/* magnifying glass */}
      <svg viewBox="0 0 120 120" className="absolute bottom-[10%] right-[14%] hidden h-28 w-28 rotate-[-20deg] opacity-90 drop-shadow-[0_10px_10px_rgba(0,0,0,0.6)] landscape:block" aria-hidden>
        <circle cx="48" cy="48" r="34" fill="rgba(200,230,255,0.12)" stroke="#2b2420" strokeWidth="8" />
        <circle cx="48" cy="48" r="34" fill="none" stroke="#6b5a48" strokeWidth="2" />
        <path d="M34 30 Q44 22 58 26" stroke="rgba(255,255,255,0.5)" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="74" y="72" width="14" height="44" rx="5" transform="rotate(-45 81 94)" fill="#3b2a1c" />
      </svg>
      {/* a photo of a building */}
      <div className="polaroid absolute left-[2%] top-[38%] hidden rotate-[-7deg] landscape:block" style={{ padding: '5px 5px 16px' }}>
        <div className="h-16 w-20" style={{ background: 'linear-gradient(180deg, #4b4f55 0%, #2c2e33 55%, #1b1c1f 100%)' }}>
          <svg viewBox="0 0 80 64" className="h-full w-full opacity-70"><rect x="12" y="20" width="22" height="44" fill="#17181b" /><rect x="40" y="10" width="26" height="54" fill="#141518" />{Array.from({ length: 12 }, (_, k) => <rect key={k} x={44 + (k % 3) * 7} y={14 + Math.floor(k / 3) * 11} width="3" height="5" fill={k % 4 ? '#3a3d44' : '#e8c86a'} />)}</svg>
        </div>
      </div>
      {/* tape holding things down */}
      <div className="absolute left-[30%] top-[16%] h-4 w-14 rotate-[-14deg] bg-[#f3e7a8]/50 shadow-sm" />
      <div className="absolute right-[24%] top-[60%] h-4 w-12 rotate-[22deg] bg-[#f3e7a8]/45 shadow-sm" />
      {/* loose pins and a stray bit of string */}
      {[[12, 30], [84, 24], [46, 92], [92, 52], [6, 86], [60, 4]].map(([x, y], k) => (
        <span key={k} className="absolute h-3 w-3 rounded-full" style={{ left: `${x}%`, top: `${y}%`, background: `radial-gradient(circle at 35% 30%, ${['#ff8a80', '#8ab4ff', '#ffe08a'][k % 3]} 0 18%, ${['#e0241b', '#2462d1', '#d9a21b'][k % 3]} 40%, #3a1a10 100%)`, boxShadow: '0 2px 3px rgba(0,0,0,0.6)' }} />
      ))}
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
        <path d="M12 30 Q30 40 6 86" stroke="#b3161b" strokeWidth="0.5" fill="none" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2 }} opacity="0.8" />
        <path d="M84 24 Q90 40 92 52" stroke="#b3161b" fill="none" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2 }} opacity="0.8" />
      </svg>
      {/* more sticky notes */}
      <div className="uc-sticky marker absolute left-[40%] bottom-[2%] w-20 rotate-[-3deg] bg-[#9fd0f0] p-2 text-center text-[14px] leading-tight text-[#2a1a0e]">{t('Alibi?')}</div>
      <div className="uc-sticky marker absolute right-[2%] top-[34%] hidden w-20 rotate-[-8deg] bg-[#f6e36b] p-2 text-center text-[14px] leading-tight text-[#2a1a0e] landscape:block">23:00 ??</div>
      {/* torn note */}
      <div className="absolute left-[38%] top-2 hidden w-36 rotate-[2deg] bg-[#f1ebdd] p-2 text-[11px] leading-snug text-[#2a1a0e]/70 shadow-[0_8px_12px_-6px_rgba(0,0,0,0.55)] landscape:block" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 86%, 90% 100%, 76% 90%, 60% 100%, 44% 91%, 28% 100%, 12% 90%, 0 98%)' }}>
        {pin('left-1/2')}
        {t('Case file: someone at this table is lying.')}
      </div>
    </div>
  );
}

/** The framed cork board every Undercover screen is pinned to. */
export function CorkBoard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`uc-board ${className}`}>
      <BoardDecor />
      {/* the lamp over the board */}
      <div className="uc-toplamp pointer-events-none absolute left-1/2 top-0 z-[16] -translate-x-1/2" aria-hidden>
        <svg width="96" height="34" viewBox="0 0 120 44">
          <path d="M18 2 L102 2 L112 34 L8 34 Z" fill="#1d2a24" stroke="#0e1512" strokeWidth="2" />
          <ellipse cx="60" cy="34" rx="52" ry="6" fill="#0e1512" />
          <ellipse className="uc-flicker" cx="60" cy="35" rx="20" ry="5" fill="#fff1c8" />
        </svg>
      </div>
      <div className="relative pt-7">{children}</div>
    </div>
  );
}

/** A red pushpin. */
export function Pin({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`absolute h-[18px] w-[18px] rounded-full ${className}`} style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a80 0 18%, #e0241b 40%, #8e0f0b 100%)', boxShadow: '0 3px 5px rgba(0,0,0,0.6)' }} />;
}

/** A rubber stamp, slightly crooked. */
export function Stamp({ children, color = '#d01f1f', rotate = -12, className = '' }: { children: ReactNode; color?: string; rotate?: number; className?: string }) {
  return (
    <motion.span initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 0.9 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} className={`inline-block rounded-[4px] border-[3px] px-2 py-0.5 font-['Anton'] text-[15px] uppercase tracking-[0.12em] ${className}`} style={{ color, borderColor: color, transform: `rotate(${rotate}deg)`, mixBlendMode: 'multiply' }}>
      {children}
    </motion.span>
  );
}

const tiltOf = (s: string) => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 9) - 4) * 1.1;
};

/** A suspect on the board: a pinned polaroid with their photo, an order number and a note under it. */
/** A detective's marker: a rough red ring round a guilty face, or a big X through an innocent one. */
export function MarkerMark({ kind, delay = 0 }: { kind: 'circle' | 'x'; delay?: number }) {
  const common = { fill: 'none', stroke: '#d4141c', strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, style: { filter: 'drop-shadow(0 1px 0 rgba(0,0,0,0.35))' } };
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[16%] z-20 h-[132%] w-[132%] overflow-visible" aria-hidden>
      {kind === 'circle' ? (
        <motion.path {...common} d="M52 6 C80 5 96 26 94 52 C92 80 70 96 46 94 C20 92 5 72 7 48 C9 25 26 9 54 10 C66 11 74 14 80 19" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, delay, ease: [0.45, 0, 0.2, 1] }} />
      ) : (
        <>
          <motion.path {...common} d="M14 12 C34 36 58 62 88 90" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay, ease: 'easeOut' }} />
          <motion.path {...common} d="M86 10 C62 36 40 62 12 92" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: delay + 0.35, ease: 'easeOut' }} />
        </>
      )}
    </svg>
  );
}

export function Suspect({ p, n, active, out, note, onClick, badge, dim, big, i = 0, mark }: {
  mark?: 'circle' | 'x';
  p: { id?: string; name: string; avatar: number; photo?: string; frame?: string };
  n?: number;
  active?: boolean;
  out?: ReactNode;
  note?: ReactNode;
  onClick?: () => void;
  badge?: ReactNode;
  dim?: boolean;
  big?: boolean;
  i?: number;
}) {
  const tilt = tiltOf(p.id ?? p.name);
  const size = big ? 120 : 76;
  const pol = parsePolaroid(p.frame)?.pol;
  return (
    <motion.button
      type="button"
      data-suspect={p.id}
      disabled={!onClick}
      onClick={onClick}
      initial={{ y: -30, opacity: 0, rotate: tilt * 3 }}
      animate={{ y: active ? -6 : 0, opacity: dim ? 0.45 : 1, rotate: active ? 0 : tilt, scale: active ? 1.06 : 1 }}
      whileHover={onClick ? { rotate: 0, y: -4 } : undefined}
      whileTap={onClick ? { scale: 0.95 } : undefined}
      transition={{ type: 'spring', stiffness: 260, damping: 18, delay: i * 0.06 }}
      className="relative flex flex-col items-center"
      style={{ transformOrigin: '50% 0%' }}
    >
      <div className="polaroid relative" style={{ ...polaroidStyle(pol), ...(active ? { boxShadow: '0 0 0 3px #d01f1f, 0 0 34px rgba(208,31,31,0.75), 0 10px 18px -6px rgba(0,0,0,0.75)' } : {}) }}>
        <span aria-hidden className="absolute -top-[7px] left-1/2 z-10 -ml-[7px] h-[14px] w-[14px] rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a80 0 18%, #e0241b 40%, #8e0f0b 100%)', boxShadow: '0 3px 4px rgba(0,0,0,0.6)', ...pinStyle(pol) }} />
        <PolaroidExtras pol={pol} />
        {polaroidCons(p.frame) > 0 && <ConsAura subtle level={polaroidCons(p.frame)} size={size + 12} round={false} color={parsePolaroid(p.frame)!.rarity === 'mythical' ? '#ff8a9a' : RARITY[parsePolaroid(p.frame)!.rarity].color} />}
        <div className="relative overflow-hidden bg-[#2a2624]" style={{ width: size, height: size }}>
          <div className={out ? 'grayscale brightness-75' : ''}><Avatar index={p.avatar} photo={p.photo} size={size} ring={false} /></div>
          <span className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.18), transparent 40%, rgba(0,0,0,0.15))' }} />
          {out && (
            <>
              <span className="absolute inset-0 bg-black/20" />
              <BloodSplatter seed={(p.id ?? p.name).length * 7 + p.avatar} />
              <BloodSplatter seed={(p.id ?? p.name).length * 13 + 5} drips={false} className="scale-75 opacity-80" />
            </>
          )}
        </div>
        {/* a big illustrated frame (Mythical / theme art) sits behind the polaroid like a backdrop, so it never covers the photo, the name or a photo skin */}
        {parseFrame(p.frame) && <span className="pointer-events-none absolute" style={{ left: 6, top: 6, width: size, height: size, zIndex: parseFrame(p.frame)!.def.art ? -1 : undefined }}><FrameRing def={parseFrame(p.frame)!.def} level={parseFrame(p.frame)!.level} cons={parseFrame(p.frame)!.cons} subtle size={size} /></span>}
        {mark && <MarkerMark kind={mark} delay={0.2} />}
        <div className="marker absolute inset-x-1 bottom-0.5 z-[7] truncate text-center text-[13px] leading-[18px] text-[#1c1816]" style={pol ? { color: pol.ink } : undefined}>{p.name}</div>
        {n !== undefined && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -right-3 -top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[#fbfaf6] bg-[#d01f1f] font-['Anton'] text-[15px] text-white shadow-[0_3px_6px_rgba(0,0,0,0.5)]">{n}</motion.span>
        )}
        {badge}
      </div>
      {note !== undefined && (
        <span className="mt-2 min-h-[1.6rem] max-w-[7rem]">
          {note ? (
            <motion.span key={String(note)} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="marker inline-block max-w-[7rem] truncate bg-[#fff3a8] px-2 py-0.5 text-[15px] leading-tight text-[#b3161b] shadow-[0_3px_6px_rgba(0,0,0,0.45)]" style={{ transform: `rotate(${-tilt}deg)` }}>{note}</motion.span>
          ) : null}
        </span>
      )}
    </motion.button>
  );
}

/** Red string criss-crossing the board between pins, like a detective's web of suspicion. */
export function BoardStrings({ container, ids, deps }: { container: React.RefObject<HTMLDivElement>; ids: string[]; deps: unknown[] }) {
  const [pts, setPts] = useState<Record<string, { x: number; y: number }>>({});
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    // the board's ref is attached after this child's layout effect, so look it up when measuring
    const measure = () => {
      const el = container.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setBox({ w: r.width, h: r.height });
      const next: Record<string, { x: number; y: number }> = {};
      for (const id of ids) {
        const s = el.querySelector(`[data-suspect="${CSS.escape(id)}"] .polaroid`);
        if (!s) continue;
        const b = s.getBoundingClientRect();
        next[id] = { x: b.left - r.left + b.width / 2, y: b.top - r.top + 1 };
      }
      setPts(next);
    };
    const tm = setTimeout(measure, 500);
    const tm2 = setTimeout(measure, 1300);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(tm); clearTimeout(tm2); window.removeEventListener('resize', measure); };
  }, [ids.join(','), ...deps]);
  // a random web, the same for everyone this round: each suspect is tied to one or two others
  const edges = useMemo(() => {
    let h = 7;
    for (const ch of ids.join('') + String(deps[0] ?? '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
    const out: [string, string][] = [];
    const has = (a: string, b: string) => out.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    ids.forEach((a, i) => {
      const links = 1 + (rnd() < 0.45 ? 1 : 0);
      for (let k = 0; k < links; k++) {
        let j = Math.floor(rnd() * ids.length);
        if (j === i) j = (j + 1 + Math.floor(rnd() * (ids.length - 1))) % ids.length;
        const b = ids[j];
        if (b !== a && !has(a, b)) out.push([a, b]);
      }
    });
    return out;
  }, [ids.join(','), ...deps]);
  const lines = edges.map(([a, b]) => [pts[a], pts[b]] as const).filter(([p, q]) => p && q);
  if (!lines.length) return null;
  return (
    <svg className="pointer-events-none absolute inset-0 z-20" width={box.w} height={box.h} aria-hidden style={{ overflow: 'visible' }}>
      {lines.map(([p, q], i) => {
        const sag = Math.min(46, Math.hypot(p!.x - q!.x, p!.y - q!.y) * 0.16);
        const d = `M${p!.x},${p!.y} Q${(p!.x + q!.x) / 2},${(p!.y + q!.y) / 2 + sag} ${q!.x},${q!.y}`;
        return <motion.path key={`${i}-${d.length}`} d={d} fill="none" stroke="#d4141c" strokeWidth={2.6} strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.92 }} transition={{ duration: 0.9, delay: 0.15 * i, ease: 'easeInOut' }} style={{ filter: 'drop-shadow(0 3px 2px rgba(0,0,0,0.55))' }} />;
      })}
    </svg>
  );
}

/**
 * Pins the suspects where they would land on a real board: a loose grid, every photo nudged and turned
 * a little at random (the same for everyone), and as wide as the board allows.
 */
export function Scatter({ items, seed }: { items: { id: string; node: ReactNode }[]; seed: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(360);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const n = items.length;
  const wide = w > 700;
  const cols = Math.max(1, Math.min(n, wide ? Math.max(3, Math.ceil(n / 2)) : 3));
  const rows = Math.ceil(n / cols);
  const cellW = w / cols;
  const cellH = wide ? 210 : 190;
  const card = 112;
  const spots = useMemo(() => {
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => ((h = (Math.imul(h, 1103515245) + 12345) >>> 0) / 4294967296);
    // shuffle which cell each suspect lands in, so the numbers are not in reading order
    const cells = Array.from({ length: rows * cols }, (_, k) => k);
    for (let k = cells.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [cells[k], cells[j]] = [cells[j], cells[k]]; }
    return items.map((_, i) => {
      const c = cells[i] % cols;
      const r = Math.floor(cells[i] / cols);
      const slackX = Math.max(0, cellW - card);
      const x = c * cellW + slackX * (0.15 + rnd() * 0.7);
      const y = r * cellH + (wide ? 10 + rnd() * 50 : rnd() * 26) + (c % 2 ? (wide ? 22 : 10) : 0);
      return { x, y };
    });
  }, [seed, n, cols, rows, Math.round(cellW)]);
  return (
    <div ref={ref} className="relative w-full" style={{ height: rows * cellH + (wide ? 60 : 30) }}>
      {items.map((it, i) => (
        <motion.div key={it.id} className="absolute" style={{ width: card }} initial={false} animate={{ left: spots[i]?.x ?? 0, top: spots[i]?.y ?? 0 }} transition={{ type: 'spring', stiffness: 120, damping: 18 }}>
          {it.node}
        </motion.div>
      ))}
    </div>
  );
}

/** A lamp dropping on a long cord into the middle of the room, swaying and flickering over the table talk. */
export function HangingLamp({ out }: { out?: boolean }) {
  useEffect(() => {
    document.body.classList.add('uc-has-hanging');
    return () => document.body.classList.remove('uc-has-hanging');
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center" aria-hidden>
      <motion.div className="flex flex-col items-center" style={{ transformOrigin: '50% 0%' }} initial={{ y: '-45vh', opacity: 0 }} animate={{ y: 0, opacity: 1, rotate: [-4, 4, -4] }} exit={{ y: '-55vh', opacity: 0, rotate: 0, transition: { duration: 1.1, ease: [0.5, 0, 0.75, 0] } }} transition={{ y: { type: 'spring', stiffness: 60, damping: 11 }, opacity: { duration: 0.6 }, rotate: { repeat: Infinity, duration: 5.5, ease: 'easeInOut' } }}>
        <div className="w-[2px] bg-gradient-to-b from-[#111] to-[#3a3634]" style={{ height: '30vh' }} />
        <svg width="90" height="52" viewBox="0 0 90 52">
          <rect x="40" y="0" width="10" height="8" fill="#2a2725" />
          <path d="M14 46 L30 8 L60 8 L76 46 Z" fill="#2f4a3f" stroke="#18261f" strokeWidth="2" />
          <path d="M30 8 L60 8 L56 14 L34 14 Z" fill="#3e5d50" />
          <ellipse cx="45" cy="46" rx="31" ry="5" fill="#1a2a23" />
          <ellipse className={out ? '' : 'uc-flicker'} cx="45" cy="47" rx="12" ry="6" fill={out ? '#3b3a37' : '#fff4cf'} />
        </svg>
        {/* the light cone */}
        <div className={out ? 'opacity-0 transition-opacity duration-100' : 'uc-flicker'} style={{ width: '120vw', maxWidth: 900, height: '75vh', marginTop: -8, background: 'radial-gradient(60% 70% at 50% 0%, rgba(255,232,170,0.36), rgba(255,226,160,0.12) 45%, transparent 75%)', clipPath: 'polygon(44% 0, 56% 0, 100% 100%, 0 100%)', mixBlendMode: 'screen' }} />
      </motion.div>
    </div>
  );
}

/** A pane somewhere just shattered: cracks flash across the screen. */
export function GlassCrack({ k, x = 50, y = 40 }: { k: number; x?: number; y?: number }) {
  const rays = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + ((k * 7 + i * 13) % 10) / 20;
    const len = 18 + ((k * 3 + i * 17) % 30);
    const mid = len * 0.5;
    return `M${x},${y} L${x + Math.cos(a + 0.12) * mid},${y + Math.sin(a + 0.12) * mid} L${x + Math.cos(a) * len},${y + Math.sin(a) * len}`;
  });
  return (
    <motion.svg key={k} className="pointer-events-none fixed inset-0 z-40 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.9, duration: 0.8 }} aria-hidden>
      {rays.map((d, i) => <motion.path key={i} d={d} stroke="rgba(255,255,255,0.75)" strokeWidth={0.25} fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.18, delay: i * 0.01 }} />)}
      <circle cx={x} cy={y} r={2.5} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={0.3} />
    </motion.svg>
  );
}

/** During discussion: every now and then glass breaks somewhere and the lamp cuts out for a moment. */
export function useTension(active: boolean) {
  const [crack, setCrack] = useState<{ k: number; x: number; y: number } | null>(null);
  const [lampOut, setLampOut] = useState(false);
  useEffect(() => {
    if (!active) return;
    let tm: ReturnType<typeof setTimeout>;
    const flick = setInterval(() => { if (Math.random() < 0.35) { sfx.buzz(); setLampOut(true); setTimeout(() => setLampOut(false), 140 + Math.random() * 200); } }, 3800);
    const schedule = (first: boolean) => {
      tm = setTimeout(() => {
        sfx.glass();
        setCrack({ k: Date.now(), x: 15 + Math.random() * 70, y: 15 + Math.random() * 60 });
        setLampOut(true);
        setTimeout(() => setLampOut(false), 450);
        schedule(false);
      }, (first ? 6000 : 15000) + Math.random() * 15000);
    };
    schedule(true);
    return () => { clearTimeout(tm); clearInterval(flick); };
  }, [active]);
  return { crack, lampOut };
}

/**
 * The camera: our point of view glides in towards one photo on the board (and back out again),
 * on a slow-in, slow-out curve, the way a detective leans in to look closer.
 */
export function CameraRig({ focus, children }: { focus: string | null; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [cam, setCam] = useState({ x: 0, y: 0, scale: 1, ox: 0, oy: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!focus) {
      setCam((c) => ({ ...c, x: 0, y: 0, scale: 1 }));
      return;
    }
    const target = el.querySelector(`[data-suspect="${CSS.escape(focus)}"] .polaroid`);
    if (!target) return;
    const w = el.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const scale = Math.max(1.6, Math.min(2.8, (window.innerHeight * 0.42) / r.height, (window.innerWidth * 0.72) / r.width));
    setCam({ ox: cx - w.left, oy: cy - w.top, x: window.innerWidth / 2 - cx, y: window.innerHeight * 0.38 - cy, scale });
  }, [focus]);
  return (
    <motion.div ref={ref} style={{ transformOrigin: `${cam.ox}px ${cam.oy}px` }} animate={{ x: cam.x, y: cam.y, scale: cam.scale }} transition={{ duration: 1.05, ease: [0.65, 0, 0.35, 1] }}>
      {children}
    </motion.div>
  );
}

/** While the camera is in close: the rest of the board falls out of focus, and the choice sits underneath. */
export function UcConfirm({ open, title, yes, no, onYes, onNo }: { open: boolean; title: string; who?: unknown; yes: string; no: string; onYes: () => void; onNo: () => void }) {
  const hole = 'radial-gradient(ellipse min(46vw, 230px) min(30vh, 240px) at 50% 38%, transparent 55%, black 100%)';
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: 0.25, ease: [0.65, 0, 0.35, 1] }} onClick={onNo}>
          {/* depth of field: blur and darken everything but the photo in the middle */}
          <div className="absolute inset-0" style={{ backdropFilter: 'blur(9px)', WebkitBackdropFilter: 'blur(9px)', maskImage: hole, WebkitMaskImage: hole, background: 'rgba(0,0,0,0.45)' }} />
          <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 60% 45% at 50% 38%, transparent 40%, rgba(0,0,0,0.6) 100%)' }} />
          {/* viewfinder corners */}
          <svg className="pointer-events-none absolute left-1/2 top-[38%] h-[min(62vh,480px)] w-[min(86vw,440px)] -translate-x-1/2 -translate-y-1/2" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {['M2 14 V2 H14', 'M86 2 H98 V14', 'M98 86 V98 H86', 'M14 98 H2 V86'].map((d) => <path key={d} d={d} stroke="rgba(255,255,255,0.75)" strokeWidth="0.6" fill="none" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2 }} />)}
          </svg>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} transition={{ delay: 0.75, duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-x-0 bottom-[8%] mx-auto w-full max-w-xs px-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="title-strip font-['Anton'] text-[26px] uppercase leading-tight">{title}</div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={onNo} className="btn btn-ghost py-3">{no}</button>
              <button type="button" onClick={onYes} className="btn btn-primary py-3">{yes}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Headline that types itself out. */
export function TypeTitle({ text, className = '', style }: { text: string; className?: string; style?: React.CSSProperties }) {
  return (
    <h1 className={`title ${className}`} style={style} aria-label={text}>
      {[...text].map((ch, i) => (
        <motion.span key={`${text}-${i}`} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.035, duration: 0.15 }} aria-hidden>{ch === ' ' ? ' ' : ch}</motion.span>
      ))}
    </h1>
  );
}

/** Between phases: two strips of police tape whip across the screen with the new phase on them. */
export function TapeSweep({ text, k }: { text: string; k: string }) {
  return (
    <AnimatePresence>
      <motion.div key={k} className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 overflow-hidden" initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0] }} transition={{ duration: 1.5, times: [0, 0.75, 1] }}>
        <motion.div className="uc-tape w-[160vw] py-2 text-[30px]" initial={{ x: '-110%', rotate: -6 }} animate={{ x: ['-110%', '0%', '0%'] }} transition={{ duration: 1.2, times: [0, 0.3, 1], ease: 'easeOut' }}>
          <span className="uc-tape-run" style={{ animationDuration: '22s' }}>{`${text} · `.repeat(16)}</span>
        </motion.div>
        <motion.div className="uc-tape w-[160vw] py-1 text-[18px] !bg-[#f2b134]" initial={{ x: '110%', rotate: 4 }} animate={{ x: ['110%', '0%', '0%'] }} transition={{ duration: 1.2, times: [0, 0.35, 1], ease: 'easeOut' }}>
          <span className="uc-tape-run rev" style={{ animationDuration: '22s' }}>{'CAUTION · DO NOT CROSS · '.repeat(20)}</span>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/** A number that rolls up from zero. */
export function CountUp({ to, delay = 0 }: { to: number; delay?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now() + delay * 1000;
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 900));
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return <>{n}</>;
}
