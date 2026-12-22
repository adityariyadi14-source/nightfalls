import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { SIZE, buildTrie, wordScore, type Trie, type Try } from '../../wordgrid/engine';
import { itemById, type BoardSkin } from '../lib/cosmetics';
import { usePrefs } from '../lib/prefs';
import { PARTS, SetSplash } from './BoardSets';
import { toast } from '../lib/toast';
import { candyForGame, snBonus, snCoins } from '../lib/xmas';
import { orangesForGame } from '../lib/lantern';
import { datesForGame } from '../lib/ramadan';
import { chocsForGame } from '../lib/valentine';

/** The events pay Night Cipher like every other game: a few of their sweets for a finished round, half as many again
 * in that event's own board set (Silent Night's also adds 10% to the Stardust). Each does nothing outside its event. */
export function eventPay() {
  candyForGame('nc');
  orangesForGame('nc');
  datesForGame('nc');
  chocsForGame('nc');
  if (snBonus('nc')) setTimeout(() => toast(t('Silent Night: +10% Stardust, +50% gingerbread'), 'success'), 2600);
}
export const eventCoins = (n: number) => snCoins('nc', n);

/** the board set this player wears, or none (the standard blood wall) */
export function useBoardSkin(): BoardSkin | undefined { const p = usePrefs(); return p.boardSkin ? itemById(p.boardSkin)?.board : undefined; }

/* ============================================================ Night Cipher's look
 * A message written in blood on the wall of an empty house, lit by one bare bulb that sways and stutters. The keys
 * are stones with letters cut into them; a traced word is smeared across them in blood. Shared by the solo game and
 * the room. Every loop here is CSS and stops under Reduce motion and the Battery saver (html.calm). */

export const BLOOD = '#7d0912', FRESH = '#c8141f', GLOW = '#ff3b30', BONE = '#eadfc8', ASH = '#9c8f84', NIGHT = '#070304';
export const DISPLAY = '"Anton", Impact, "Arial Narrow", sans-serif';
export const MONO = '"JetBrains Mono", ui-monospace, monospace';
export const num = (n: number) => n.toLocaleString('id-ID');

/* the word list is big, so it loads only when the game opens, and only once */
let dict: { set: Set<string>; trie: Trie } | null = null;
export const codebookNow = () => dict;
export async function codebook() {
  if (dict) return dict;
  const { WORDS } = await import('../../wordgrid/words');
  const list = WORDS.split('\n');
  dict = { set: new Set(list), trie: buildTrie(list) };
  return dict;
}

/** a small fixed random sequence, so a drawing looks the same every time */
const seeded = (seed: number) => { let a = seed >>> 0; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; };

/* ---------------------------------------------------------------- the room around the board */

/** The wall, the bulb, the blood running down from the top, and a red pulse in the last seconds (`low`). */
export function Backdrop({ low, skin }: { low?: boolean; skin?: BoardSkin }) {
  if (skin) return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1, background: skin.wall }}>
      {PARTS[skin.art].wall?.(skin)}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(75% 65% at 50% 45%, transparent 55%, rgba(0,0,0,0.78))' }} />
      {low && <div className="nc-pulse absolute inset-0" style={{ background: 'radial-gradient(80% 70% at 50% 50%, transparent 40%, rgba(200,20,31,0.32))' }} />}
    </div>
  );
  return <BloodWall low={low} />;
}

/** the standard wall: the bulb, the blood running from the top, the cracks */
function BloodWall({ low }: { low?: boolean }) {
  const drops = useMemo(() => { const r = seeded(91); return Array.from({ length: 5 }, (_, i) => ({ x: 8 + i * 21 + r() * 8, d: 7 + r() * 6, w: r() * 8, fall: 35 + r() * 45 })); }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1, background: `radial-gradient(120% 70% at 50% 120%, rgba(125,9,18,0.38), transparent 60%), linear-gradient(180deg, #140709, ${NIGHT})` }}>
      {/* plaster: faint cracks and scratches */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.16]" preserveAspectRatio="xMidYMid slice" viewBox="0 0 400 800">
        <g fill="none" stroke="#d9c7b0" strokeWidth="0.8" strokeLinecap="round">
          <path d="M20 140 l18 22 -6 18 14 26 M38 162 l20 -4" />
          <path d="M360 420 l-14 30 8 22 -12 40 M346 450 l-22 6" />
          <path d="M70 650 l30 -12 22 10 M300 90 l12 24 -10 30" />
        </g>
        {/* someone counted the nights */}
        <g stroke="#d9c7b0" strokeWidth="1.6" strokeLinecap="round" opacity="0.9">
          {[0, 1, 2, 3].map((k) => <path key={k} d={`M${326 + k * 8} 600 l-2 32`} />)}<path d="M320 606 l40 18" />
          {[0, 1, 2].map((k) => <path key={k} d={`M${36 + k * 8} 470 l-2 30`} />)}
        </g>
      </svg>
      {/* the bulb: it sways on its cord and its light stutters */}
      <div className="nc-sway absolute inset-x-0 top-0 h-[78vh]">
        <div className="absolute left-1/2 top-0 h-[58px] w-px -translate-x-1/2 bg-black/70" />
        <div className="absolute left-1/2 top-[56px] h-4 w-4 -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 40% 35%, #fff6dc, #e8b45a 60%, #6b4a1a)', boxShadow: '0 0 18px 6px rgba(255,214,150,0.55)' }} />
        <div className="nc-flicker absolute inset-x-0 top-[60px] bottom-0" style={{ background: 'radial-gradient(42% 70% at 50% 0%, rgba(255,214,160,0.2), rgba(255,214,160,0.05) 55%, transparent 75%)' }} />
      </div>
      {/* blood along the top edge, running */}
      <svg className="absolute inset-x-0 top-0 h-[90px] w-full" preserveAspectRatio="none" viewBox="0 0 400 90">
        <defs>
          <linearGradient id="nc-wet" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4a0309" /><stop offset="1" stopColor={BLOOD} /></linearGradient>
        </defs>
        <path fill="url(#nc-wet)" d="M0 0 H400 V14 C388 16 384 30 380 16 C372 12 360 22 352 15 C344 10 338 46 332 16 C326 10 312 20 300 14 C290 10 284 26 276 15 C266 9 254 18 246 13 C238 9 232 58 226 15 C220 10 206 19 196 13 C186 9 178 24 170 14 C160 8 150 18 140 12 C132 9 126 40 120 14 C114 9 102 18 92 13 C82 9 74 30 66 15 C58 9 46 18 36 13 C26 9 20 34 14 15 C8 10 4 16 0 14 Z" />
      </svg>
      {drops.map((d, i) => (
        <div key={i} className="nc-drip absolute top-[18px]" style={{ left: `${d.x}%`, ['--d' as string]: `${d.d}s`, ['--w' as string]: `${d.w}s`, ['--fall' as string]: `${d.fall}vh` }}>
          <div className="h-[11px] w-[7px]" style={{ background: FRESH, borderRadius: '50% 50% 50% 50% / 62% 62% 38% 38%', boxShadow: 'inset -1px -2px 0 rgba(0,0,0,0.35)' }} />
        </div>
      ))}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(75% 65% at 50% 45%, transparent 55%, rgba(0,0,0,0.78))' }} />
      {low && <div className="nc-pulse absolute inset-0" style={{ background: 'radial-gradient(80% 70% at 50% 50%, transparent 40%, rgba(200,20,31,0.32))' }} />}
    </div>
  );
}

/** a full-screen page for the game: the backdrop and a scrolling column on top of it */
export function Wall({ children, low, wide, skin }: { children: ReactNode; low?: boolean; wide?: boolean; skin?: BoardSkin }) {
  return (
    <div className="fixed inset-0 z-[5] overflow-y-auto overflow-x-hidden" style={{ color: BONE, background: NIGHT, isolation: 'isolate' }}>
      <Backdrop low={low} skin={skin} />
      {/* the page sits on a layer of its own, above the wall, so nothing on the wall can ever be drawn over it */}
      <div className={`relative z-10 mx-auto px-4 pb-24 ${wide ? 'max-w-5xl' : 'max-w-xl'}`} style={{ paddingTop: 'calc(env(safe-area-inset-top) + 18px)', isolation: 'isolate', transform: 'translateZ(0)' }}>{children}</div>
    </div>
  );
}

/** words painted on the wall: red, with blood running from the letters */
export function BloodTitle({ text, size = 'clamp(2.8rem, 13vw, 4.4rem)', seed = 7 }: { text: string; size?: string; seed?: number }) {
  const drips = useMemo(() => { const r = seeded(seed); return Array.from({ length: 7 }, () => ({ x: 4 + r() * 92, len: 18 + r() * 60, w: 1.6 + r() * 2.4, d: 4 + r() * 5, wt: r() * 3 })); }, [seed]);
  return (
    <span className="relative inline-block" style={{ fontFamily: DISPLAY, fontSize: size, lineHeight: 0.95, color: FRESH, letterSpacing: '0.03em', textTransform: 'uppercase', textShadow: `0 2px 0 ${BLOOD}, 0 0 24px rgba(200,20,31,0.35)` }}>
      {text}
      <svg aria-hidden className="pointer-events-none absolute left-0 top-[86%] h-[0.9em] w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
        {drips.map((d, i) => (
          <g key={i} className="nc-grow" style={{ ['--d' as string]: `${d.d}s`, ['--w' as string]: `${d.wt}s` }}>
            <rect x={d.x} y={0} width={d.w} height={d.len} rx={d.w / 2} fill={FRESH} />
            <ellipse cx={d.x + d.w / 2} cy={d.len} rx={d.w * 0.85} ry={d.w * 1.1} fill={FRESH} />
          </g>
        ))}
      </svg>
    </span>
  );
}

/** the game's mark: a stone with an S cut into it, cracked, and bleeding from the crack */
export function Mark({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 80 100" aria-hidden>
      <defs>
        <linearGradient id="nc-stone" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#3a3033" /><stop offset="1" stopColor="#141012" /></linearGradient>
      </defs>
      <rect x="8" y="6" width="64" height="64" rx="10" fill="url(#nc-stone)" stroke="#000" strokeWidth="1.5" />
      <rect x="11" y="9" width="58" height="58" rx="8" fill="none" stroke="rgba(255,255,255,0.07)" />
      <text x="40" y="56" textAnchor="middle" fontFamily={DISPLAY} fontSize="46" fill={FRESH} stroke="#2a0205" strokeWidth="1.2">S</text>
      <path d="M52 6 L47 22 L54 30 L46 44" fill="none" stroke="#050304" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M46 44 C45 56 49 64 48 74 C47 84 50 88 49 92" fill="none" stroke={FRESH} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="49" cy="94" rx="3" ry="4" fill={FRESH} className="nc-pulse" />
      <path d="M22 70 c0 8 3 10 2 16" fill="none" stroke={BLOOD} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** a red slab button; `ghost` is the dark one beside it */
/** the spring every press and move uses: quick, with a little give, like iOS */
export const SPRING = { type: 'spring', stiffness: 520, damping: 30, mass: 0.8 } as const;
export const SOFT = { type: 'spring', stiffness: 260, damping: 26 } as const;
/** press feedback for any button: it sinks under the finger and springs back */
export const press = { whileTap: { scale: 0.94 }, transition: SPRING };
/** an entrance for parts of a page that come in one after another (see `stagger`) */
export const rise = { hide: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: SOFT } };
export const stagger = (gap = 0.07, delay = 0) => ({ hide: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } });

/** a number that counts up to its value instead of jumping */
export function useCount(target: number, ms = 600, start = target) {
  const [v, setV] = useState(start);
  const from = useRef(start);
  useEffect(() => {
    const start = performance.now(), a = from.current, b = target;
    if (a === b) return;
    let id = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const x = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3)));
      from.current = x;
      setV(x);
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target, ms]);
  return v;
}

export function Slab({ children, onClick, disabled, ghost, id, className = '', type = 'button' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; ghost?: boolean; id?: string; className?: string; type?: 'button' | 'submit' }) {
  return (
    <motion.button id={id} type={type} disabled={disabled} onClick={onClick} whileTap={disabled ? undefined : { scale: 0.95, y: 2 }} whileHover={disabled ? undefined : { scale: 1.015 }} transition={SPRING}
      className={`relative overflow-hidden rounded-[6px] px-4 py-3 text-center disabled:opacity-45 ${className}`}
      style={ghost
        ? { background: 'rgba(10,5,6,0.7)', color: BONE, boxShadow: `inset 0 0 0 1px rgba(234,223,200,0.18), 0 3px 0 #000` }
        : { background: `linear-gradient(180deg, ${FRESH}, ${BLOOD})`, color: '#fff3ef', boxShadow: `inset 0 1px 0 rgba(255,255,255,0.18), 0 4px 0 #2a0205, 0 10px 24px -8px rgba(200,20,31,0.6)` }}>
      {!ghost && !disabled && <span aria-hidden className="nc-sheen pointer-events-none absolute inset-0" />}
      <span className="relative">{children}</span>
    </motion.button>
  );
}

/* ---------------------------------------------------------------- the clock: a candle burning down */

export function Candle({ ends, secs, offset = 0, onOut, onLow }: { ends: number; secs: number; offset?: number; onOut?: () => void; onLow?: (low: boolean) => void }) {
  const [now, setNow] = useState(() => Date.now() + offset);
  const cbs = useRef({ onOut, onLow });
  cbs.current = { onOut, onLow };
  const lowRef = useRef(false);
  useEffect(() => {
    let done = false;
    const id = setInterval(() => {
      const n = Date.now() + offset;
      setNow(n);
      const low = ends - n <= 10_000;
      if (low !== lowRef.current) { lowRef.current = low; cbs.current.onLow?.(low); }
      if (n >= ends && !done) { done = true; clearInterval(id); cbs.current.onOut?.(); }
    }, 250);
    return () => clearInterval(id);
  }, [ends, offset]);
  const left = Math.max(0, Math.ceil((ends - now) / 1000));
  const frac = Math.max(0, Math.min(1, left / secs));
  const low = left <= 10;
  const wax = 8 + 34 * frac;
  return (
    <div className="flex items-center gap-2" data-cipher-clock={left}>
      <svg width="26" height="60" viewBox="0 0 26 60" aria-hidden>
        <ellipse cx="13" cy="57" rx="11" ry="2.6" fill="#000" opacity="0.6" />
        <rect x="6" y={56 - wax} width="14" height={wax} rx="2" fill="#e6dcc8" />
        <path d={`M6 ${58 - wax} q3 6 0 ${Math.min(14, wax - 2)}`} fill="none" stroke={FRESH} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="13" x2="13" y1={56 - wax} y2={52 - wax} stroke="#2a2020" strokeWidth="1.4" />
        {left > 0 && (
          <g className="nc-flame" style={{ transformOrigin: `13px ${52 - wax}px` }}>
            <path d={`M13 ${38 - wax} C17 ${44 - wax} 17 ${50 - wax} 13 ${52 - wax} C9 ${50 - wax} 9 ${44 - wax} 13 ${38 - wax} Z`} fill={low ? GLOW : '#ffb347'} />
            <path d={`M13 ${44 - wax} C15 ${47 - wax} 15 ${50 - wax} 13 ${51 - wax} C11 ${50 - wax} 11 ${47 - wax} 13 ${44 - wax} Z`} fill="#fff3c4" />
          </g>
        )}
      </svg>
      <span className={`w-[64px] text-right text-[26px] leading-none tabular-nums ${low ? 'nc-pulse' : ''}`} style={{ fontFamily: DISPLAY, color: low ? GLOW : BONE }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
    </div>
  );
}

/* ---------------------------------------------------------------- the board */

type Tone = 'ok' | 'found' | 'bad';
type Flash = { kind: Tone; text: string; at: number } | null;

/** Blood thrown across a key when a word lands */
function Splat({ seed }: { seed: number }) {
  const r = seeded(seed * 97 + 13);
  const blobs = Array.from({ length: 7 }, () => ({ a: r() * Math.PI * 2, d: 22 + r() * 26, rr: 2 + r() * 5 }));
  return (
    <svg className="nc-splat pointer-events-none absolute -inset-[30%] z-20" viewBox="-50 -50 100 100" aria-hidden>
      <circle r="17" fill={FRESH} opacity="0.85" />
      {blobs.map((b, i) => <circle key={i} cx={Math.cos(b.a) * b.d} cy={Math.sin(b.a) * b.d} r={b.rr} fill={FRESH} />)}
    </svg>
  );
}

/**
 * The 5×5 board of stones. Two ways to spell a word: drag a finger across the keys, or tap them one by one (a key
 * that was touched and let go without moving starts tapping); tapping the last key again, or Send, submits.
 * `onTry` judges a finished path and says how it went. `faceDown`: the stones are turned over (a room's countdown).
 */
export function Board({ board, onTry, faceDown, disabled, skin }: { board: string[]; onTry: (path: number[]) => Try; faceDown?: boolean; disabled?: boolean; skin?: BoardSkin }) {
  const part = skin ? PARTS[skin.art] : undefined;
  const [path, setPath] = useState<number[]>([]);
  // the stones flip over, one diagonal after another, whenever a board turns face up
  const [flip, setFlip] = useState(() => (faceDown ? 0 : 1));
  const wasDown = useRef(faceDown);
  useEffect(() => { if (wasDown.current && !faceDown) setFlip((f) => f + 1); wasDown.current = faceDown; }, [faceDown]);
  const [flash, setFlash] = useState<Flash>(null);
  const [flashPath, setFlashPath] = useState<{ cells: number[]; kind: Tone; at: number; points?: number } | null>(null);
  /* a miss shakes the board. The shake is restarted on the same element: giving the board a new key would build
   * a new element, and the touch and mouse listeners below (attached once) would be left on the old one, so the
   * board would stop answering after the first miss */
  const shakeRef = useRef<HTMLDivElement>(null);
  const setShake = (_: number) => {
    const el = shakeRef.current;
    if (!el) return;
    el.classList.remove('nc-shake');
    void el.offsetWidth; // let the browser forget the last shake so the next one plays
    el.classList.add('nc-shake');
  };
  const boardRef = useRef<HTMLDivElement>(null);
  const down = useRef(false);
  const pathRef = useRef<number[]>([]);
  const setP = (p: number[]) => { pathRef.current = p; setPath(p); };
  const moved = useRef(false);
  const [tapping, setTapping] = useState(false);
  const tapRef = useRef(false);
  const setTap = (v: boolean) => { tapRef.current = v; setTapping(v); };
  const off = useRef(false);
  off.current = !!(disabled || faceDown);
  useEffect(() => { if (off.current) { down.current = false; setTap(false); setP([]); } }, [disabled, faceDown]);

  /** the key under a point; while dragging only near its middle, so diagonals are easy to draw */
  const cellAt = (x: number, y: number, loose = false): number | null => {
    const el = boardRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cw = r.width / SIZE, ch = r.height / SIZE;
    const c = Math.floor((x - r.left) / cw), row = Math.floor((y - r.top) / ch);
    if (c < 0 || c >= SIZE || row < 0 || row >= SIZE) return null;
    const dx = x - (r.left + (c + 0.5) * cw), dy = y - (r.top + (row + 0.5) * ch);
    return loose || Math.hypot(dx, dy) <= cw * 0.42 ? row * SIZE + c : null;
  };
  const near = (a: number, b: number) => Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) <= 1 && Math.abs((a % SIZE) - (b % SIZE)) <= 1;
  /** the path with key `i` added (or the last key taken back when `i` is the one before it) */
  const grow = (p: number[], i: number): number[] => {
    if (!p.length) return [i];
    const last = p[p.length - 1];
    if (i === last) return p;
    if (p.length >= 2 && i === p[p.length - 2]) return p.slice(0, -1);
    if (p.includes(i) || !near(last, i)) return p;
    sfx.type();
    return [...p, i];
  };
  const submit = (p = pathRef.current) => {
    down.current = false;
    setTap(false);
    setP([]);
    if (p.length < 1 || off.current) return;
    const r = onTry(p);
    const at = Date.now();
    if (r.ok) {
      setFlash({ kind: 'ok', text: `${r.word.toUpperCase()} +${num(r.points)}`, at });
      setFlashPath({ cells: p, kind: 'ok', at, points: r.points });
      r.word.length >= 6 ? sfx.jackpot() : sfx.match();
    } else if (p.length >= 2) {
      const kind: Tone = r.why === 'found' ? 'found' : 'bad';
      setFlash({ kind, text: r.why === 'found' ? t('{w}: already found', { w: r.word.toUpperCase() }) : r.why === 'short' ? t('At least 3 letters') : t('{w}: not in the codebook', { w: r.word.toUpperCase() }), at });
      setFlashPath({ cells: p, kind, at });
      if (kind === 'bad') setShake(at);
      sfx.nomatch();
    }
  };
  const press = (x: number, y: number) => {
    if (off.current) return;
    const i = cellAt(x, y, true);
    if (i === null) return;
    moved.current = false;
    const p = pathRef.current;
    if (tapRef.current && p.length) {
      if (i === p[p.length - 1]) { if (p.length >= 3) submit(p); else { setTap(false); setP([]); } return; }
      const q = grow(p, i);
      if (q !== p) { setP(q); return; }
    }
    setTap(false);
    down.current = true;
    sfx.type();
    setP([i]);
  };
  const drag = (x: number, y: number) => {
    if (!down.current) return;
    const i = cellAt(x, y);
    if (i === null) return;
    const p = pathRef.current;
    if (i !== p[p.length - 1]) moved.current = true;
    const q = grow(p, i);
    if (q !== p) setP(q);
  };
  const lift = () => {
    if (!down.current) return;
    down.current = false;
    if (!moved.current && pathRef.current.length === 1) { setTap(true); return; } // a tap: wait for the next key
    submit();
  };
  const handlers = useRef({ press, drag, lift });
  handlers.current = { press, drag, lift };
  /* Native listeners, not React's: on iPhone and iPad a touch has to be claimed (preventDefault, passive: false)
   * or the page takes it for a scroll and the keys never see the drag. */
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const h = () => handlers.current;
    const ts = (e: TouchEvent) => { e.preventDefault(); const p = e.changedTouches[0]; if (p) h().press(p.clientX, p.clientY); };
    const tm = (e: TouchEvent) => { e.preventDefault(); const p = e.touches[0]; if (p) h().drag(p.clientX, p.clientY); };
    const te = (e: TouchEvent) => { e.preventDefault(); h().lift(); };
    const md = (e: MouseEvent) => { if (e.button === 0) { e.preventDefault(); h().press(e.clientX, e.clientY); } };
    const mm = (e: MouseEvent) => h().drag(e.clientX, e.clientY);
    const mu = () => h().lift();
    el.addEventListener('touchstart', ts, { passive: false });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', te, { passive: false });
    el.addEventListener('touchcancel', te, { passive: false });
    el.addEventListener('mousedown', md);
    window.addEventListener('mousemove', mm);
    window.addEventListener('mouseup', mu);
    return () => {
      el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('touchcancel', te);
      el.removeEventListener('mousedown', md); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu);
    };
  }, []);
  useEffect(() => { if (!flashPath) return; const id = setTimeout(() => setFlashPath((f) => (f?.at === flashPath.at ? null : f)), 900); return () => clearTimeout(id); }, [flashPath]);
  useEffect(() => { if (!flash) return; const id = setTimeout(() => setFlash((f) => (f?.at === flash.at ? null : f)), 1400); return () => clearTimeout(id); }, [flash]);

  const shown = path.length ? path : flashPath?.cells ?? [];
  const tone: 'live' | Tone | undefined = path.length ? 'live' : flashPath?.kind;
  const word = path.map((i) => board[i]).join('').toUpperCase();
  const outer = skin ? skin.trail[0] : BLOOD, inner = skin ? skin.trail[1] : FRESH;
  const smear = tone === 'bad' ? '#5a5250' : tone === 'found' ? '#8c7a62' : inner;
  const centre = (i: number) => [((i % SIZE) + 0.5) * (100 / SIZE), (Math.floor(i / SIZE) + 0.5) * (100 / SIZE)];
  const pts = shown.map((i) => centre(i).join(',')).join(' ');
  const lastCell = flashPath?.kind === 'ok' ? flashPath.cells[flashPath.cells.length - 1] : undefined;
  return (
    <div data-cipher-boardwrap>
      {/* the word being traced, or how the last one went */}
      <div className="flex h-12 items-center justify-center">
        {word ? <span className="text-[30px] leading-none tracking-[0.14em]" style={{ fontFamily: DISPLAY, color: FRESH, textShadow: `0 2px 0 ${BLOOD}, 0 0 18px rgba(200,20,31,0.45)` }}>{word}</span>
          : flash && <span key={flash.at} className="pane-pop rounded-[4px] px-3 py-1 text-[14px] font-bold uppercase tracking-[0.06em]" style={{ fontFamily: MONO, background: flash.kind === 'ok' ? 'rgba(200,20,31,0.22)' : 'rgba(0,0,0,0.55)', color: flash.kind === 'ok' ? '#ff8a80' : flash.kind === 'found' ? '#d9c49a' : ASH, boxShadow: `inset 0 0 0 1px ${flash.kind === 'ok' ? 'rgba(255,59,48,0.45)' : 'rgba(234,223,200,0.15)'}` }}>{flash.text}</span>}
      </div>
      {/* the board: stones set into the wall */}
      <div ref={shakeRef} onAnimationEnd={(e) => { if (e.target === e.currentTarget) e.currentTarget.classList.remove('nc-shake'); }} className="mx-auto mt-1 w-full max-w-[430px] rounded-[14px] p-2.5" style={skin ? { background: 'rgba(0,0,0,0.38)', boxShadow: `0 24px 50px -20px rgba(0,0,0,0.95), inset 0 0 0 1px ${skin.rim}44, inset 0 0 40px ${skin.glow}22` } : { background: 'linear-gradient(160deg, #1c1416, #0a0607)', boxShadow: '0 24px 50px -20px rgba(0,0,0,0.95), inset 0 0 0 1px rgba(234,223,200,0.06), inset 0 0 40px rgba(125,9,18,0.25)' }}>
        <div ref={boardRef} data-cipher-board className="relative grid aspect-square select-none grid-cols-5" style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none', touchAction: 'none' }}>
          <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible" viewBox="0 0 100 100" aria-hidden>
            {shown.length > 1 && (
              <g opacity={tone === 'live' || tone === 'ok' ? 0.95 : 0.8}>
                {part?.trail === 'glow' && tone !== 'bad' && <polyline points={pts} fill="none" stroke={skin!.glow} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" opacity="0.18" />}
                <polyline points={pts} fill="none" stroke={tone === 'bad' ? '#2a2526' : outer} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points={pts} fill="none" stroke={smear} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={tone === 'bad' ? '2 3' : part?.trail === 'dash' ? '6 6' : undefined} className={part?.trail === 'dash' && tone !== 'bad' ? 'nb-trail-dash' : undefined} />
                {part?.trail === 'beads' && tone !== 'bad' && shown.map((c) => { const [x, y] = centre(c); return <circle key={c} cx={x} cy={y} r="2.6" fill={skin!.rim} stroke={outer} strokeWidth="1" />; })}
              </g>
            )}
            {/* a drop hanging from the newest key while tracing */}
            {tone === 'live' && shown.length > 0 && (() => { const [x, y] = centre(shown[shown.length - 1]); return <g><rect x={x - 0.9} y={y} width="1.8" height="6" rx="0.9" fill={inner} /><circle cx={x} cy={y + 6.2} r="1.5" fill={inner} /></g>; })()}
          </svg>
          {board.map((l, i) => {
            const on = shown.includes(i);
            const hot = on && (tone === 'live' || tone === 'ok');
            return (
              <div key={`${i}-${flip}`} data-cell={i} className={`relative flex items-center justify-center p-[6%] ${flip && !faceDown ? 'nc-flip' : ''}`} style={flip && !faceDown ? { animationDelay: `${(Math.floor(i / SIZE) + (i % SIZE)) * 45}ms` } : undefined}>
                <div className="relative flex aspect-square w-full items-center justify-center rounded-[16%]"
                  style={{
                    background: skin ? (hot ? skin.hot : faceDown ? 'rgba(0,0,0,0.5)' : skin.stone) : hot ? 'linear-gradient(160deg, #4a0710, #1c0204)' : faceDown ? 'linear-gradient(160deg, #191214, #0c0809)' : 'linear-gradient(160deg, #3b3134, #17110f)',
                    ...part?.shape,
                    boxShadow: skin ? (hot ? `0 0 18px ${skin.glow}77, inset 0 0 0 1.5px ${skin.rim}` : 'inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -3px 0 rgba(0,0,0,0.4), 0 3px 0 rgba(0,0,0,0.6)') : hot ? `0 0 18px rgba(255,59,48,0.45), inset 0 0 0 1.5px ${FRESH}` : 'inset 0 1px 0 rgba(255,255,255,0.07), inset 0 -3px 0 rgba(0,0,0,0.45), 0 3px 0 #040203',
                    transform: hot ? 'translateY(1px) scale(0.97)' : undefined, transition: 'transform 0.08s, background 0.12s'
                  }}>
                  {/* the set's own drawing cut into the stone */}
                  {skin && !faceDown && part?.deco && <span className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: 'inherit' }}>{part.deco({ i, hot, s: skin })}</span>}
                  {faceDown ? <span className="text-[clamp(1rem,5vw,1.5rem)]" style={{ fontFamily: DISPLAY, color: skin ? `${skin.rim}66` : 'rgba(200,20,31,0.35)' }}>✕</span>
                    : <span className="relative text-[clamp(1.5rem,8vw,2.4rem)] uppercase leading-none" style={{ fontFamily: DISPLAY, color: skin ? (hot ? skin.inkHot : skin.ink) : hot ? '#ffe1da' : BONE, textShadow: skin ? (hot ? `0 0 12px ${skin.glow}` : '0 1px 0 rgba(0,0,0,0.35)') : hot ? '0 0 12px rgba(255,59,48,0.9)' : '0 -1px 0 rgba(0,0,0,0.85), 0 1px 0 rgba(255,255,255,0.06)' }}>{l}</span>}
                  {/* old stains on a few stones, always the same ones */}
                  {!skin && !faceDown && (i * 7) % 11 === 3 && <span aria-hidden className="pointer-events-none absolute bottom-[8%] right-[10%] h-[18%] w-[18%] rounded-full" style={{ background: 'rgba(125,9,18,0.55)' }} />}
                  {flashPath?.kind === 'ok' && flashPath.cells.includes(i) && (skin ? <SetSplash key={flashPath.at} s={skin} seed={i + flashPath.at} /> : <Splat key={flashPath.at} seed={i + flashPath.at} />)}
                  {lastCell === i && flashPath?.points && <span key={`p${flashPath.at}`} className="nc-rise pointer-events-none absolute -top-2 z-30 whitespace-nowrap text-[18px]" style={{ fontFamily: DISPLAY, color: '#fff', textShadow: `0 2px 0 ${BLOOD}, 0 0 10px ${GLOW}` }}>+{num(flashPath.points)}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* tapping, one key at a time: send or clear */}
      <div className="mt-2 flex h-10 items-center justify-center gap-2">
        {tapping && path.length > 0 ? (
          <>
            <Slab className="!py-1.5 text-[15px] font-black uppercase tracking-[0.1em]" disabled={path.length < 3} onClick={() => submit()}><span data-cipher-send>{t('Send')}</span></Slab>
            <Slab ghost className="!py-1.5 text-[14px] font-bold" onClick={() => { setTap(false); setP([]); }}>{t('Clear')}</Slab>
          </>
        ) : <span className="text-center text-[11px]" style={{ color: 'rgba(234,223,200,0.5)' }}>{t('Drag across the keys, or tap them one by one and tap the last one again to send.')}</span>}
      </div>
    </div>
  );
}

/** a found word, scratched into the wall with its points */
export function Scratch({ w, dim, delay }: { w: string; dim?: boolean; delay?: number }) {
  return (
    <span className="pane-pop inline-flex items-baseline gap-1 rounded-[3px] px-2 py-1 text-[12px] font-bold uppercase" style={{ fontFamily: MONO, background: dim ? 'transparent' : 'rgba(0,0,0,0.5)', color: dim ? ASH : BONE, boxShadow: `inset 0 0 0 1px ${dim ? 'rgba(234,223,200,0.15)' : 'rgba(200,20,31,0.35)'}`, animationDelay: delay ? `${delay}ms` : undefined, animationFillMode: delay ? 'both' : undefined }}>
      {w}<span style={{ color: dim ? 'rgba(156,143,132,0.7)' : '#ff6b60' }}>{wordScore(w.length)}</span>
    </span>
  );
}

/** a small label in the house style: spaced capitals in bone */
export const Label = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`text-[11px] font-bold uppercase tracking-[0.32em] ${className}`} style={{ color: 'rgba(234,223,200,0.6)', fontFamily: MONO }}>{children}</div>
);

/* ---------------------------------------------------------------- the title screen's board */

/* a fixed board with three words hidden in it, traced in blood one after another */
const DEMO = 'SANDIKMALAUALRHTRAMAEDARH'.split('');
const DEMO_WORDS = [[0, 1, 2, 3, 4], [18, 17, 12, 7, 6], [3, 9, 13, 19, 14]];

/** The board on the title screen: words trace themselves across the stones, splash and fade, over and over. Still
 *  under Reduce motion and the Battery saver (the first word stays drawn). */
export function DemoBoard({ calm, skin }: { calm?: boolean; skin?: BoardSkin }) {
  const part = skin ? PARTS[skin.art] : undefined;
  const outer = skin?.trail[0] ?? BLOOD, inner = skin?.trail[1] ?? FRESH;
  const [w, setW] = useState(0);
  const [n, setN] = useState(calm ? 5 : 0);
  const [hit, setHit] = useState(0);
  useEffect(() => {
    if (calm) { setW(0); setN(5); return; }
    let k = 0, word = 0, id = 0;
    const step = () => {
      k++;
      if (k <= 5) { setN(k); id = window.setTimeout(step, k === 5 ? 120 : 240); }
      else if (k === 6) { setHit(Date.now()); id = window.setTimeout(step, 1500); }
      else { word = (word + 1) % DEMO_WORDS.length; k = 0; setW(word); setN(0); setHit(0); id = window.setTimeout(step, 450); }
    };
    id = window.setTimeout(step, 600);
    return () => clearTimeout(id);
  }, [calm]);
  const path = DEMO_WORDS[w].slice(0, n);
  const centre = (i: number) => [((i % SIZE) + 0.5) * 20, (Math.floor(i / SIZE) + 0.5) * 20];
  const pts = path.map((i) => centre(i).join(',')).join(' ');
  const word = path.map((i) => DEMO[i]).join('');
  const last = path[path.length - 1];
  return (
    <div className="relative" aria-hidden data-cipher-demo>
      <div className="mb-2 flex h-10 items-center justify-center">
        <span className="text-[34px] leading-none tracking-[0.2em]" style={{ fontFamily: DISPLAY, color: inner, textShadow: `0 2px 0 ${outer}, 0 0 22px ${skin ? skin.glow + '88' : 'rgba(200,20,31,0.5)'}` }}>{word || '\u00a0'}</span>
      </div>
      <div className="rounded-[16px] p-2.5" style={skin ? { background: 'rgba(0,0,0,0.38)', boxShadow: `0 40px 70px -30px rgba(0,0,0,1), 0 0 80px -20px ${skin.glow}55, inset 0 0 0 1px ${skin.rim}44` } : { background: 'linear-gradient(160deg, #1c1416, #0a0607)', boxShadow: '0 40px 70px -30px rgba(0,0,0,1), 0 0 80px -20px rgba(200,20,31,0.35), inset 0 0 0 1px rgba(234,223,200,0.06), inset 0 0 40px rgba(125,9,18,0.3)' }}>
        <div className="relative grid aspect-square grid-cols-5">
          <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible" viewBox="0 0 100 100">
            {path.length > 1 && <>{part?.trail === 'glow' && <polyline points={pts} fill="none" stroke={skin!.glow} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" opacity="0.18" />}<polyline points={pts} fill="none" stroke={outer} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" /><polyline points={pts} fill="none" stroke={inner} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={part?.trail === 'dash' ? '6 6' : undefined} className={part?.trail === 'dash' ? 'nb-trail-dash' : undefined} />{part?.trail === 'beads' && path.map((c) => { const [x, y] = centre(c); return <circle key={c} cx={x} cy={y} r="2.6" fill={skin!.rim} stroke={outer} strokeWidth="1" />; })}</>}
            {path.length > 0 && !hit && (() => { const [x, y] = centre(last); return <g><rect x={x - 0.9} y={y} width="1.8" height="6" rx="0.9" fill={inner} /><circle cx={x} cy={y + 6.2} r="1.5" fill={inner} /></g>; })()}
          </svg>
          {DEMO.map((l, i) => {
            const on = path.includes(i);
            return (
              <div key={i} className="relative flex items-center justify-center p-[6%]">
                <div className="relative flex aspect-square w-full items-center justify-center rounded-[16%]" style={skin
                  ? { background: on ? skin.hot : skin.stone, ...part?.shape, boxShadow: on ? `0 0 18px ${skin.glow}77, inset 0 0 0 1.5px ${skin.rim}` : 'inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -3px 0 rgba(0,0,0,0.4), 0 3px 0 rgba(0,0,0,0.6)', transition: 'background 0.15s, box-shadow 0.15s' }
                  : { background: on ? 'linear-gradient(160deg, #4a0710, #1c0204)' : 'linear-gradient(160deg, #3b3134, #17110f)', boxShadow: on ? `0 0 18px rgba(255,59,48,0.45), inset 0 0 0 1.5px ${FRESH}` : 'inset 0 1px 0 rgba(255,255,255,0.07), inset 0 -3px 0 rgba(0,0,0,0.45), 0 3px 0 #040203', transition: 'background 0.15s, box-shadow 0.15s' }}>
                  {skin && part?.deco && <span className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: 'inherit' }}>{part.deco({ i, hot: on, s: skin })}</span>}
                  <span className="relative text-[clamp(1.3rem,6.5vw,2.3rem)] leading-none" style={{ fontFamily: DISPLAY, color: skin ? (on ? skin.inkHot : skin.ink) : on ? '#ffe1da' : BONE, textShadow: skin ? (on ? `0 0 12px ${skin.glow}` : 'none') : on ? '0 0 12px rgba(255,59,48,0.9)' : '0 -1px 0 rgba(0,0,0,0.85)' }}>{l}</span>
                  {!!hit && on && (skin ? <SetSplash key={hit} s={skin} seed={i + hit} /> : <Splat key={hit} seed={i + hit} />)}
                  {!!hit && i === last && <span key={`p${hit}`} className="nc-rise pointer-events-none absolute -top-2 z-30 text-[18px]" style={{ fontFamily: DISPLAY, color: '#fff', textShadow: `0 2px 0 ${BLOOD}, 0 0 10px ${GLOW}` }}>+400</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** A sheet over the page, iOS style: it springs up from the bottom, and a pull down, a tap outside or the close
 *  button sends it away. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="sheet" className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" role="dialog" aria-modal aria-label={title} onClick={onClose}
          initial={{ backgroundColor: 'rgba(0,0,0,0)' }} animate={{ backgroundColor: 'rgba(0,0,0,0.72)' }} exit={{ backgroundColor: 'rgba(0,0,0,0)' }} transition={{ duration: 0.25 }}>
          <motion.div className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[18px] px-5 pb-8 pt-3 sm:rounded-[18px]" onClick={(e) => e.stopPropagation()}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose(); }}
            style={{ background: 'linear-gradient(170deg, #241b1d, #0c0708)', color: BONE, boxShadow: '0 -10px 50px rgba(0,0,0,0.8), inset 0 0 0 1px rgba(200,20,31,0.3)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 28px)' }}>
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full" style={{ background: 'rgba(234,223,200,0.25)' }} />
            <div className="flex items-center justify-between">
              <span className="text-[26px] uppercase leading-none" style={{ fontFamily: DISPLAY, color: FRESH, letterSpacing: '0.04em' }}>{title}</span>
              <motion.button type="button" {...press} onClick={onClose} aria-label={t('Close')} className="flex h-9 w-9 items-center justify-center rounded-full text-[18px]" style={{ background: 'rgba(255,255,255,0.06)', color: BONE }}>✕</motion.button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The big 3, 2, 1 before the stones turn over, with a tick on each number. */
export function Countdown({ until, offset = 0 }: { until: number; offset?: number }) {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => { const id = setInterval(() => setNow(Date.now() + offset), 100); return () => clearInterval(id); }, [offset]);
  const left = Math.ceil((until - now) / 1000);
  useEffect(() => { if (left > 0 && left <= 3) sfx.tick(); }, [left]);
  if (left <= 0) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
      <span key={left} className="nc-count text-[130px] leading-none" style={{ fontFamily: DISPLAY, color: FRESH, textShadow: `0 5px 0 ${BLOOD}, 0 0 50px rgba(200,20,31,0.7)` }}>{Math.min(3, left)}</span>
    </div>
  );
}
