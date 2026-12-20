import { useEffect, useRef, useState } from 'react';
import { XmasGameFx } from '../components/XmasFx';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { LangSwitch } from '../components/LangSwitch';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { usePrefs } from '../lib/prefs';
import { ONLINE_AVAILABLE, P2P_MODE } from '../lib/env';
import { connect, send, useOnline } from '../online/socket';
import { docSkin, rewardGame } from '../lib/cosmetics';
import { DocFx } from '../components/DocSkins';
import type { SkAction } from '../../shared/protocol';
import {
  buildSkView, createSkGame, decodePoints, defaultSkSettings, drawerOf, encodePoints, sanitizeSkSettings, skChoose, skClear, skGuess, skNext, skStroke, skTick, skUndo,
  SK_COLORS, SK_ERASER, SK_MAX_PLAYERS, SK_MIN_PLAYERS, SK_FADE_MS, SK_INK, SK_MODES, inkFactor, type SkMode
} from '../../sketch/engine';
import type { SkSettings, SkState, SkStroke, SkView } from '../../sketch/engine';

/* ============================================================== the studio
 * A police sketch artist's corner: a cream sheet clipped to a dark easel, charcoal and coloured pencils. */

const PAPER = '#fbf8f1';
const CHAR = '#1c1816';
const INK = '#f3ede1';
const DIM = '#a99f8f';
const ACCENT = '#ff8a3c';
const W = 1024;
const H = 768;

export function SkScene({ children }: { children: ReactNode }) {
  return (
    <div className="sk relative min-h-full overflow-hidden pb-14" style={{ color: INK, fontFamily: "'Special Elite', 'Courier New', monospace" }}>
      <XmasGameFx game="sk" />
      <div className="pointer-events-none fixed inset-0" style={{ background: 'radial-gradient(70% 50% at 50% 20%, rgba(255,170,90,0.12), transparent 70%), repeating-linear-gradient(90deg, rgba(255,255,255,0.018) 0 2px, transparent 2px 60px), linear-gradient(180deg, #2a2420, #17120f)' }} />
      {/* pinned sketches on the wall */}
      {[{ l: '4%', t: '10%', r: -8 }, { l: '78%', t: '6%', r: 6 }, { l: '86%', t: '42%', r: -4 }, { l: '-2%', t: '55%', r: 5 }].map((p, k) => (
        <div key={k} className="pointer-events-none fixed hidden h-28 w-24 bg-[#efe8da] opacity-[0.18] shadow-lg sm:block" style={{ left: p.l, top: p.t, transform: `rotate(${p.r}deg)` }}>
          <svg viewBox="0 0 100 120" className="h-full w-full"><path d={['M30 40 C30 15 70 15 70 40 C70 70 30 70 30 40 M40 38 l3 0 M57 38 l3 0 M45 55 C50 58 55 55 55 55', 'M20 90 L50 30 L80 90 Z M35 70 L65 70', 'M25 60 C25 30 75 30 75 60 L75 95 L25 95 Z M40 55 a4 4 0 1 0 0.1 0 M60 55 a4 4 0 1 0 0.1 0', 'M15 100 Q50 10 85 100 M30 80 L70 80'][k]} fill="none" stroke="#1c1816" strokeWidth="2" /></svg>
        </div>
      ))}
      <div className="relative">{children}</div>
    </div>
  );
}

function Btn({ children, onClick, disabled, tone = 'orange', className = '', submit }: { children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: 'orange' | 'ghost' | 'paper'; className?: string; submit?: boolean }) {
  const look = tone === 'orange' ? { background: 'linear-gradient(180deg, #ffb070, #e2642a)', color: '#2a1205', boxShadow: '0 5px 0 #7a2e0c' } : tone === 'paper' ? { background: PAPER, color: CHAR, boxShadow: '0 5px 0 #9a9080' } : { background: 'rgba(255,255,255,0.07)', color: INK, boxShadow: 'inset 0 0 0 1px rgba(243,237,225,0.25)' };
  return <motion.button type={submit ? 'submit' : 'button'} whileTap={disabled ? undefined : { scale: 0.96, y: 2 }} disabled={disabled} onClick={() => { sfx.click(); onClick?.(); }} className={`rounded-[10px] px-4 py-3 font-['Anton'] text-[18px] uppercase tracking-wide disabled:opacity-40 ${className}`} style={look}>{children}</motion.button>;
}
const field = 'w-full rounded-[8px] border border-[#f3ede1]/25 bg-black/35 px-3 py-3 text-[16px] text-[#f3ede1] outline-none placeholder:text-[#a99f8f] focus:border-[#ff8a3c]';

function Timer({ endsAt, offset = 0, total }: { endsAt: number | null; offset?: number; total?: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!endsAt) return; const iv = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(iv); }, [endsAt]);
  if (!endsAt) return null;
  const ms = Math.max(0, endsAt - (now + offset));
  const left = Math.ceil(ms / 1000);
  const frac = total ? ms / (total * 1000) : 1;
  return (
    <span className="relative inline-flex h-12 w-12 items-center justify-center">
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15" fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.12)" strokeWidth="3" /><circle cx="18" cy="18" r="15" fill="none" stroke={left <= 10 ? '#ff5a4a' : ACCENT} strokeWidth="3" strokeDasharray={`${94.2 * frac} 94.2`} strokeLinecap="round" /></svg>
      <span className={`relative font-['Anton'] text-[16px] ${left <= 10 ? 'animate-pulse text-[#ff8a7a]' : ''}`}>{left}</span>
    </span>
  );
}

// ------------------------------------------------------------------ canvas
function paint(ctx: CanvasRenderingContext2D, strokes: SkStroke[], extra?: { c: number; w: number; pts: [number, number][] }, alphaOf?: (s: SkStroke) => number) {
  // the canvas is transparent: the paper (or the worn paper skin) sits behind it, and the eraser cuts through
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, W, H);
  const line = (c: number, w: number, pts: [number, number][]) => {
    if (!pts.length) return;
    ctx.globalCompositeOperation = c === SK_ERASER ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ctx.fillStyle = c === SK_ERASER ? '#000' : SK_COLORS[c] ?? CHAR;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (pts.length === 1) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], w / 2, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.stroke();
  };
  for (const s of strokes) { const a = alphaOf ? alphaOf(s) : 1; if (a <= 0.01) continue; ctx.globalAlpha = a; line(s.c, s.w, decodePoints(s.p)); }
  ctx.globalAlpha = 1;
  if (extra) line(extra.c, extra.w, extra.pts);
}

/** The sheet. The witness draws on it; segments are sent every ~150 ms so everyone watches it appear. */
function SketchCanvas({ strokes, canDraw, color, size, onSegment, fade = 'none', inkLeft }: { strokes: SkStroke[]; canDraw: boolean; color: number; size: number; onSegment?: (s: SkStroke) => void; fade?: 'none' | 'guess' | 'artist'; inkLeft?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cur = useRef<{ g: number; pts: [number, number][]; sent: number; spent: number; budget: number } | null>(null);
  // Fading ink: each line is timed from the moment this screen first saw it (no clock to agree on)
  const seen = useRef(new Map<string, number>());
  const alphaOf = fade === 'none' ? undefined : (st: SkStroke) => {
    const key = `${st.g}:${st.p.slice(0, 12)}`;
    let at = seen.current.get(key);
    if (at === undefined) { at = Date.now(); seen.current.set(key, at); }
    const age = Date.now() - at, hold = SK_FADE_MS * 0.6;
    const floor = fade === 'artist' ? 0.18 : 0;
    return age < hold ? 1 : Math.max(floor, 1 - (age - hold) / (SK_FADE_MS - hold));
  };
  const flushT = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastScratch = useRef(0);
  // the pointer that is drawing right now; the stroke itself stays shown a moment after it is lifted
  const activePointer = useRef<number | null>(null);
  usePrefs();
  const skin = docSkin('sketchbook');
  const redraw = () => { const ctx = ref.current?.getContext('2d'); if (ctx) paint(ctx, strokes, cur.current ? { c: color, w: size, pts: cur.current.pts } : undefined, alphaOf); };
  useEffect(redraw, [strokes, fade]);
  useEffect(() => { if (fade === 'none') return; const iv = setInterval(() => { if (!cur.current) redraw(); }, 120); return () => clearInterval(iv); });
  const flush = () => {
    const c = cur.current;
    if (!c || !onSegment) return;
    const from = Math.max(0, c.sent - 1); // overlap one point so the line stays joined
    if (c.pts.length - from < (c.sent === 0 ? 1 : 2)) return;
    onSegment({ c: color, w: size, p: encodePoints(c.pts.slice(from)), g: c.g });
    c.sent = c.pts.length;
  };
  const toLocal = (e: React.PointerEvent): [number, number] => {
    const r = ref.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  const down = (e: React.PointerEvent) => {
    if (!canDraw || activePointer.current !== null) return; // a second finger does not start a new line
    activePointer.current = e.pointerId;
    (e.target as Element).setPointerCapture(e.pointerId);
    if (inkLeft !== undefined && inkLeft <= 0) return;
    cur.current = { g: Math.floor(Math.random() * 1e9), pts: [toLocal(e)], sent: 0, spent: 4 * inkFactor(size), budget: inkLeft ?? Infinity };
    flushT.current = setInterval(flush, 150);
    redraw();
  };
  const move = (e: React.PointerEvent) => {
    const c = cur.current;
    if (!c || activePointer.current !== e.pointerId) return;
    // nothing is pressed any more (a lost "up", a hovering pen, a button let go outside the page): end the line
    if (e.buttons === 0 || (e.pointerType === 'pen' && e.pressure === 0)) { up(e); return; }
    const p = toLocal(e);
    const last = c.pts[c.pts.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 3) return;
    // Limited ink: the pencil runs dry mid-line
    const cost = Math.hypot(p[0] - last[0], p[1] - last[1]) * inkFactor(size);
    if (c.spent + cost > c.budget) { up(e); return; }
    c.spent += cost;
    c.pts.push(p);
    // the pencil scratches as it moves (not on every point)
    if (Date.now() - lastScratch.current > 170) { lastScratch.current = Date.now(); sfx.pencil(); }
    const ctx = ref.current?.getContext('2d');
    if (ctx) { // draw just the new bit, fast
      ctx.globalCompositeOperation = color === SK_ERASER ? 'destination-out' : 'source-over';
      ctx.strokeStyle = color === SK_ERASER ? '#000' : SK_COLORS[color];
      ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
    }
  };
  const up = (e?: React.PointerEvent) => {
    if (e && activePointer.current !== e.pointerId) return;
    activePointer.current = null;
    if (!cur.current) return;
    if (flushT.current) { clearInterval(flushT.current); flushT.current = null; }
    flush();
    const g = cur.current.g;
    setTimeout(() => { if (cur.current?.g === g) { cur.current = null; } }, 800);
  };
  useEffect(() => () => { if (flushT.current) clearInterval(flushT.current); }, []);
  // a safety net: whatever happens to the pointer (lifted elsewhere, a scroll, a notification, the tab
  // hidden), the line ends; the page never keeps drawing on its own
  useEffect(() => {
    const end = () => { if (activePointer.current !== null) up(); };
    const onUp = (e: PointerEvent) => { if (activePointer.current === e.pointerId) up(); };
    const hide = () => { if (document.hidden) end(); };
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    window.addEventListener('blur', end);
    document.addEventListener('visibilitychange', hide);
    return () => { window.removeEventListener('pointerup', onUp, true); window.removeEventListener('pointercancel', onUp, true); window.removeEventListener('blur', end); document.removeEventListener('visibilitychange', hide); };
  });
  // the turn ends while drawing: stop
  useEffect(() => { if (!canDraw && activePointer.current !== null) up(); }, [canDraw]);
  return (
    <div className="relative mx-auto w-full max-w-[640px]">
      {/* the clip */}
      <div className="absolute -top-3 left-1/2 z-10 h-6 w-24 -translate-x-1/2 rounded-[4px] bg-gradient-to-b from-[#c9cdd2] to-[#7d838a] shadow-[0_3px_6px_rgba(0,0,0,0.5)]" />
      <div className="relative overflow-hidden rounded-[4px]" style={{ background: skin?.bg ?? PAPER, boxShadow: `0 20px 40px -16px rgba(0,0,0,0.9), 0 0 0 6px ${skin?.edge ?? '#3a2f27'}` }}>
        {skin && <DocFx fx={skin.fx} accent={skin.accent} art={skin.art} />}
        <canvas ref={ref} width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} className="block w-full rounded-[4px]" style={{ aspectRatio: `${W} / ${H}`, touchAction: canDraw ? 'none' : 'auto', cursor: canDraw ? 'crosshair' : 'default', position: 'relative' }} />
      </div>
    </div>
  );
}

function Tools({ color, size, setColor, setSize, onUndo, onClear, mode = 'classic' }: { color: number; size: number; setColor: (c: number) => void; setSize: (n: number) => void; onUndo: () => void; onClear: () => void; mode?: SkMode }) {
  const [sure, setSure] = useState(false);
  return (
    <div className="mx-auto max-w-[640px] space-y-2">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {SK_COLORS.map((c, i) => <button key={c} type="button" aria-label={`colour ${i + 1}`} onClick={() => { sfx.select(); setColor(i); }} className="h-8 w-8 rounded-full" style={{ background: c, boxShadow: color === i ? `0 0 0 3px ${ACCENT}` : 'inset 0 0 0 1px rgba(0,0,0,0.4)' }} />)}
        {(mode === 'classic' || mode === 'relay') && <button type="button" onClick={() => { sfx.select(); setColor(SK_ERASER); }} className="flex h-8 items-center rounded-full px-3 text-[13px]" style={{ background: color === SK_ERASER ? ACCENT : 'rgba(255,255,255,0.1)', color: color === SK_ERASER ? '#2a1205' : INK }}>🧽 {t('Eraser')}</button>}
      </div>
      <div className="flex items-center justify-center gap-2">
        {[6, 14, 30].map((n) => <button key={n} type="button" onClick={() => { sfx.pop(); setSize(n); }} className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: size === n ? ACCENT : 'rgba(255,255,255,0.1)' }}><span className="rounded-full bg-current" style={{ width: n / 2.2 + 3, height: n / 2.2 + 3, color: size === n ? '#2a1205' : INK }} /></button>)}
        {mode !== 'ink' && <button type="button" onClick={() => { sfx.paper(); onUndo(); }} className="h-9 rounded-full bg-white/10 px-3 text-[13px]">↶ {t('Undo')}</button>}
        {mode === 'classic' && (sure ? <button type="button" onClick={() => { sfx.paper(); sfx.whoosh(); onClear(); setSure(false); }} className="h-9 rounded-full bg-[#d0342c] px-3 text-[13px]">{t('Clear all?')}</button> : <button type="button" onClick={() => setSure(true)} className="h-9 rounded-full bg-white/10 px-3 text-[13px]">🗑 {t('Clear')}</button>)}
      </div>
    </div>
  );
}

function Lineup({ v }: { v: SkView }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {v.order.map((id) => {
        const p = v.players.find((x) => x.id === id)!;
        const drawing = (v.phase === 'draw' ? v.artist : v.drawer) === id;
        const got = !!v.guessed[id];
        return (
          <div key={id} className="relative flex min-w-[62px] flex-col items-center rounded-[10px] px-1.5 py-1.5" style={{ background: drawing ? `${ACCENT}26` : got ? 'rgba(63,174,90,0.2)' : 'rgba(0,0,0,0.3)', boxShadow: drawing ? `inset 0 0 0 1.5px ${ACCENT}` : got ? 'inset 0 0 0 1.5px #3fae5a' : undefined, opacity: p.connected === false ? 0.4 : 1 }}>
            <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={32} ring={false} />
            <div className="mt-0.5 max-w-[62px] truncate text-[11px]">{id === v.me ? t('You') : p.name}</div>
            <div className="text-[11px] font-bold" style={{ color: ACCENT }}>{v.scores[id] ?? 0}</div>
            {drawing && <span className="absolute -right-1 -top-1 text-[14px]">✏️</span>}
            {got && <span className="absolute -right-1 -top-1 text-[14px]">✅</span>}
          </div>
        );
      })}
    </div>
  );
}

function Feed({ v }: { v: SkView }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
    const f = v.feed[v.feed.length - 1];
    if (f?.kind === 'close') sfx.maybe();
    else if (f?.kind === 'guess' && f.from !== v.me) sfx.type();
  }, [v.feed.length]);
  const nameOf = (id: string) => (id === v.me ? t('You') : v.players.find((p) => p.id === id)?.name ?? '?');
  return (
    <div className="scrollbar-thin h-36 space-y-1 overflow-y-auto rounded-[8px] bg-black/35 p-2 text-[13px]">
      {v.feed.map((f) => (
        <div key={f.id}>
          {f.kind === 'correct' && <span className="font-bold text-[#7fe08f]">✓ {t('{name} guessed it!', { name: nameOf(f.from) })}</span>}
          {f.kind === 'close' && <span className="text-[#ffd27a]">“{f.text}” {t('is close!')}</span>}
          {f.kind === 'guess' && <span><span style={{ color: DIM }}>{nameOf(f.from)}:</span> {f.text}</span>}
          {f.kind === 'system' && <span className="italic" style={{ color: DIM }}>✏️ {f.from === v.me ? t('You are drawing') : t('{name} is drawing', { name: nameOf(f.from) })}</span>}
        </div>
      ))}
      <div ref={end} />
    </div>
  );
}

function WordLine({ v }: { v: SkView }) {
  if (v.phase !== 'draw') return null;
  const shown = v.word ?? v.mask;
  return (
    <div className="text-center">
      <div className="text-[11px] uppercase tracking-[0.25em]" style={{ color: DIM }}>{v.word ? ((v.artists ?? [v.drawer]).includes(v.me) && v.phase === 'draw' ? t('Draw this') : v.drawer === v.me ? t('Draw this') : t('You got it')) : t('Guess the word')}</div>
      <div className="font-['Anton'] text-[clamp(1.6rem,7vw,2.4rem)] uppercase leading-tight" style={{ letterSpacing: v.word ? '0.06em' : '0.3em', color: v.word ? ACCENT : INK }}>{shown}</div>
      {!v.word && <div className="text-[11px]" style={{ color: DIM }}>{t('{n} letters', { n: [...v.mask].filter((c) => c === '_' || /[a-z0-9]/i.test(c)).length })}</div>}
    </div>
  );
}

function Reveal({ v, onNext }: { v: SkView; onNext?: () => void }) {
  const name = (id: string) => (id === v.me ? t('You') : v.players.find((p) => p.id === id)?.name ?? '?');
  useEffect(() => { sfx.reveal(); }, []);
  const got = Object.keys(v.guessed).length;
  return (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-3 text-center">
      <div className="text-[12px] uppercase tracking-[0.25em]" style={{ color: DIM }}>{t('The word was')}</div>
      <div className="font-['Anton'] text-[clamp(2.2rem,10vw,3.4rem)] uppercase leading-none" style={{ color: ACCENT }}>{v.word}</div>
      <div className="text-[14px]">{got ? t('{n} guessed it', { n: got }) : t('Nobody guessed it!')}</div>
      <div className="flex flex-wrap justify-center gap-2">{Object.entries(v.roundPoints).map(([id, n]) => <span key={id} className="rounded-[4px] bg-black/40 px-2 py-0.5 text-[13px]" style={{ color: ACCENT }}>{name(id)} +{n}</span>)}</div>
      {onNext && <Btn className="w-full" onClick={onNext}>{t('Next')} →</Btn>}
    </motion.div>
  );
}

function Final({ v, children }: { v: SkView; children: ReactNode }) {
  const rows = [...v.players].sort((a, b) => (v.scores[b.id] ?? 0) - (v.scores[a.id] ?? 0));
  return (
    <div className="space-y-4">
      <motion.h2 initial={{ letterSpacing: '0.5em', opacity: 0 }} animate={{ letterSpacing: '0.04em', opacity: 1 }} className="text-center font-['Anton'] text-[clamp(2.4rem,11vw,3.6rem)] uppercase leading-none">{t('Sketches filed')}</motion.h2>
      <div className="space-y-2">
        {rows.map((p, k) => (
          <motion.div key={p.id} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: k * 0.08 }} className="flex items-center gap-3 rounded-[10px] px-3 py-2" style={{ background: k === 0 ? `${ACCENT}26` : 'rgba(0,0,0,0.3)', boxShadow: k === 0 ? `inset 0 0 0 1.5px ${ACCENT}` : undefined }}>
            <span className="w-6 font-['Anton'] text-[20px]" style={{ color: k === 0 ? ACCENT : DIM }}>{k + 1}</span>
            <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={34} ring={false} />
            <span className="flex-1 truncate">{p.id === v.me ? t('You') : p.name}{k === 0 && ' 🏆'}</span>
            <span className="font-['Anton'] text-[22px]" style={{ color: ACCENT }}>{v.scores[p.id] ?? 0}</span>
          </motion.div>
        ))}
      </div>
      {children}
    </div>
  );
}

function ChooseCards({ choices, onPick }: { choices: string[]; onPick: (i: number) => void }) {
  return (
    <div className="space-y-3">
      <div className="text-center font-['Anton'] text-[22px] uppercase">{t('Pick a word to draw')}</div>
      <div className="grid gap-3 sm:grid-cols-3">
        {choices.map((w, i) => (
          <motion.button key={w} type="button" initial={{ y: 30, opacity: 0, rotate: (i - 1) * 4 }} animate={{ y: 0, opacity: 1, rotate: (i - 1) * 2 }} transition={{ delay: i * 0.08, type: 'spring', stiffness: 200, damping: 16 }} whileHover={{ y: -4, rotate: 0 }} whileTap={{ scale: 0.95 }} onClick={() => { sfx.stamp(); onPick(i); }} className="rounded-[6px] px-4 py-5 font-['Anton'] text-[24px] uppercase tracking-wide" style={{ background: PAPER, color: CHAR, boxShadow: '0 8px 16px -6px rgba(0,0,0,0.7)' }}>{w}</motion.button>
        ))}
      </div>
    </div>
  );
}

// ================================================================ online
export interface SkActions {
  act: (a: SkAction) => void;
  leave: () => void;
  playAgain: () => void;
  isHost: boolean;
  clockOffset?: number;
}

/** Relay: who holds the pencil, who is next and how long the turn has left */
function RelayLine({ v, offset = 0, name }: { v: SkView; offset?: number; name: (id: string) => string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(iv); }, []);
  const list = v.artists ?? [v.drawer];
  const i = list.indexOf(v.artist);
  const next = list[(i + 1) % list.length];
  const left = v.turnEndsAt ? Math.max(0, Math.ceil((v.turnEndsAt - (now + offset)) / 1000)) : 0;
  return (
    <div className="mx-auto flex max-w-[640px] items-center justify-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-[13px]">
      {list.map((id) => <span key={id} className="rounded-full px-2 py-0.5" style={id === v.artist ? { background: ACCENT, color: '#2a1205', fontWeight: 700 } : { color: DIM }}>✏️ {name(id)}</span>)}
      {list.length > 1 && <span className="font-['Anton'] tabular-nums" style={{ color: left <= 5 ? '#ff8a7a' : INK }}>{t('{name} next in {n}s', { name: name(next), n: left })}</span>}
    </div>
  );
}

/** Limited ink: what is left in the pencil */
function InkBar({ left }: { left: number }) {
  return (
    <div className="mx-auto flex max-w-[640px] items-center gap-2 text-[12px]" style={{ color: DIM }}>
      <span>🖋 {t('Ink')}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/40"><motion.div className="h-full rounded-full" animate={{ width: `${Math.round(left * 100)}%` }} style={{ background: left < 0.2 ? '#ff5a4a' : ACCENT }} /></div>
      <span className="w-9 text-right font-['Anton']">{Math.round(left * 100)}%</span>
    </div>
  );
}

export const SK_MODE_NAME: Record<SkMode, string> = { classic: 'Classic', fade: 'Fading Ink', relay: 'Relay', ink: 'Limited Ink' };
const SK_MODE_BLURB: Record<SkMode, string> = {
  classic: 'One artist draws, everyone else guesses.',
  fade: 'Lines fade about 4 seconds after they are drawn. The reveal shows the whole picture.',
  relay: 'Two or three artists take turns on the same word, 20 seconds each, without talking. They all score.',
  ink: 'One bar of ink, no eraser, undo or clear. Ink left when the word is first guessed is a bonus.'
};

export function SketchGame({ view: v, actions, roomCode }: { view: SkView; actions: SkActions; roomCode?: string }) {
  const me = v.me;
  const drawing = v.drawer === me;
  const mode: SkMode = v.mode ?? 'classic';
  const artists = v.artists ?? [v.drawer];
  const myPencil = v.phase === 'draw' && (v.artist ?? v.drawer) === me;
  const isArtist = v.phase === 'draw' ? artists.includes(me) : drawing;
  const turnRef = useRef(v.artist);
  useEffect(() => { if (mode === 'relay' && v.phase === 'draw' && v.artist !== turnRef.current && v.artist === me) { sfx.wishStep(1); toast(t('Your turn to draw!'), 'success'); } turnRef.current = v.artist; }, [v.artist, v.phase]);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState(14);
  const [guess, setGuess] = useState('');
  const name = (id: string) => (id === me ? t('You') : v.players.find((p) => p.id === id)?.name ?? '?');
  const paid = useRef(false);
  useEffect(() => {
    if (v.phase !== 'gameOver' || paid.current) return;
    paid.current = true;
    const best = Math.max(...Object.values(v.scores));
    const n = rewardGame(`sk-${v.id}`, (v.scores[me] ?? 0) === best && best > 0, { game: 'sk', online: true });
    if (n) setTimeout(() => toast(t('+{n} Stardust', { n }), 'success'), 1500);
  }, [v.phase]);
  const gotCount = Object.keys(v.guessed).length;
  useEffect(() => { if (gotCount) { sfx.success(); setTimeout(sfx.coin, 250); } }, [gotCount]);
  return (
    <SkScene>
      <div className="mx-auto max-w-2xl px-3 pt-3">
        <div className="flex items-center justify-between gap-2">
          <button type="button" data-edge="left" onClick={actions.leave} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40" aria-label={t('Leave')}><Icon name="back" size={18} /></button>
          <div className="text-center">
            <div className="font-['Permanent_Marker'] text-[22px] leading-none">Sketch Artist</div>
            <div className="text-[11px] tracking-[0.2em]" style={{ color: DIM }}>{t('Round {n}/{m}', { n: Math.min(v.round + 1, v.totalRounds), m: v.totalRounds })}{mode !== 'classic' ? ` · ${t(SK_MODE_NAME[mode])}` : ''}{roomCode ? ` · ${roomCode}` : ''}</div>
          </div>
          {v.phase === 'draw' || v.phase === 'choose' ? <Timer endsAt={v.phaseEndsAt} offset={actions.clockOffset} total={v.phase === 'draw' ? v.settings.seconds : 15} /> : <span className="w-12" />}
        </div>
        <div className="mt-3"><Lineup v={v} /></div>
        <div className="mt-3 space-y-3">
          {v.phase === 'choose' && (drawing ? <ChooseCards choices={v.choices} onPick={(index) => actions.act({ a: 'choose', index })} /> : (
            <div className="rounded-[12px] bg-black/40 p-6 text-center"><motion.div className="text-[40px]" animate={{ rotate: [-10, 10, -10] }} transition={{ repeat: Infinity, duration: 1 }}>✏️</motion.div><div className="font-['Anton'] text-[20px] uppercase">{t('{name} is choosing a word…', { name: name(v.drawer) })}</div></div>
          ))}
          {(v.phase === 'draw' || v.phase === 'reveal') && (
            <>
              <WordLine v={v} />
              {mode === 'relay' && v.phase === 'draw' && <RelayLine v={v} offset={actions.clockOffset} name={name} />}
              <SketchCanvas strokes={v.strokes} canDraw={myPencil} color={mode === 'fade' || mode === 'ink' ? (color === SK_ERASER ? 0 : color) : color} size={size} onSegment={(stroke) => actions.act({ a: 'stroke', stroke })}
                fade={mode === 'fade' && v.phase === 'draw' ? (isArtist ? 'artist' : 'guess') : 'none'} inkLeft={mode === 'ink' ? (v.ink ?? 1) * SK_INK : undefined} />
              {mode === 'ink' && v.phase === 'draw' && <InkBar left={v.ink ?? 1} />}
              {myPencil && <Tools mode={mode} color={color} size={size} setColor={setColor} setSize={setSize} onUndo={() => actions.act({ a: 'undo' })} onClear={() => actions.act({ a: 'clear' })} />}
            </>
          )}
          {v.phase === 'reveal' && <Reveal v={v} />}
          {v.phase !== 'gameOver' && (
            <div className="space-y-2">
              <Feed v={v} />
              {!isArtist && (
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!guess.trim()) return; actions.act({ a: 'guess', text: guess }); setGuess(''); }}>
                  <input className={field} maxLength={60} placeholder={v.guessed[me] ? t('Chat (you got it!)') : t('Type your guess…')} value={guess} onChange={(e) => setGuess(e.target.value)} autoComplete="off" />
                  <Btn submit className="shrink-0 !px-4">{t('Send')}</Btn>
                </form>
              )}
            </div>
          )}
          {v.phase === 'gameOver' && (
            <Final v={v}>
              <div className="flex gap-2">
                {actions.isHost && <Btn className="flex-1" onClick={actions.playAgain}>{t('Back to the lobby')}</Btn>}
                <Btn tone="ghost" className="flex-1" onClick={actions.leave}>{t('Leave')}</Btn>
              </div>
            </Final>
          )}
        </div>
      </div>
    </SkScene>
  );
}

// ================================================================ settings
export function SkSettingsForm({ settings: s, readOnly, onChange }: { settings: SkSettings; readOnly?: boolean; onChange: (p: Partial<SkSettings>) => void }) {
  const pill = (on: boolean) => (on ? { background: ACCENT, color: '#2a1205' } : { background: 'rgba(255,255,255,0.08)', color: INK });
  const mode: SkMode = s.mode ?? 'classic';
  return (
    <div className="space-y-4" style={{ fontFamily: "'Special Elite', 'Courier New', monospace" }}>
      <div><div className="mb-1 text-[12px] uppercase tracking-[0.15em]" style={{ color: DIM }}>{t('Mode')}</div><div className="flex flex-wrap gap-1.5">{SK_MODES.map((m) => <button key={m} id={`sk-mode-${m}`} type="button" disabled={readOnly} onClick={() => onChange({ mode: m })} className="rounded-[6px] px-3 py-1.5" style={pill(mode === m)}>{t(SK_MODE_NAME[m])}</button>)}</div><p className="mt-1.5 text-[12px] leading-snug" style={{ color: DIM }}>{t(SK_MODE_BLURB[mode])}</p></div>
      <div><div className="mb-1 text-[12px] uppercase tracking-[0.15em]" style={{ color: DIM }}>{t('Rounds (everyone draws once per round)')}</div><div className="flex gap-1.5">{[1, 2, 3].map((n) => <button key={n} type="button" disabled={readOnly} onClick={() => onChange({ laps: n })} className="rounded-[6px] px-3 py-1.5" style={pill(s.laps === n)}>{n}×</button>)}</div></div>
      <div><div className="mb-1 text-[12px] uppercase tracking-[0.15em]" style={{ color: DIM }}>{t('Seconds to draw')}</div><div className="flex flex-wrap gap-1.5">{[45, 60, 80, 100, 120].map((n) => <button key={n} type="button" disabled={readOnly} onClick={() => onChange({ seconds: n })} className="rounded-[6px] px-3 py-1.5" style={pill(s.seconds === n)}>{n}s</button>)}</div></div>
      <div><div className="mb-1 text-[12px] uppercase tracking-[0.15em]" style={{ color: DIM }}>{t('Words in')}</div><div className="flex gap-1.5">{(['id', 'en'] as const).map((l) => <button key={l} type="button" disabled={readOnly} onClick={() => onChange({ lang: l })} className="rounded-[6px] px-3 py-1.5" style={pill(s.lang === l)}>{l === 'id' ? 'Indonesia' : 'English'}</button>)}</div></div>
      <div><div className="mb-1 text-[12px] uppercase tracking-[0.15em]" style={{ color: DIM }}>{t('Letter hints')}</div><div className="flex gap-1.5">{[true, false].map((b) => <button key={String(b)} type="button" disabled={readOnly} onClick={() => onChange({ hints: b })} className="rounded-[6px] px-3 py-1.5" style={pill(s.hints === b)}>{t(b ? 'On' : 'Off')}</button>)}</div></div>
    </div>
  );
}

// ================================================================ hub
function HowTo({ onClose }: { onClose: () => void }) {
  const steps = [
    ['✏️', 'Each round one player is the witness: they pick one of three words and draw it.'],
    ['👀', 'Everyone else watches the sketch appear and types guesses. Wrong guesses show in the feed; a nearly-right one says "close!" (only to you).'],
    ['⚡', 'The faster you guess, the more points. The witness scores for every correct guess.'],
    ['🔤', 'As time runs out, letters of the word appear as hints.'],
    ['🚫', 'No writing letters or numbers on the drawing!']
  ];
  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="w-full max-w-sm space-y-3 rounded-[10px] p-5 text-[#1c1816]" style={{ background: PAPER, fontFamily: "'Special Elite', monospace" }} initial={{ scale: 0.9, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} onClick={(e) => e.stopPropagation()}>
        <div className="font-['Permanent_Marker'] text-[28px]">{t('How to play')}</div>
        {steps.map(([i, s]) => <div key={s} className="flex gap-3 text-[14px] leading-snug"><span className="text-[20px]">{i}</span><span>{t(s)}</span></div>)}
        <button type="button" onClick={onClose} className="mt-2 w-full rounded-[8px] bg-[#1c1816] py-2.5 font-['Anton'] uppercase text-[#ff8a3c]">{t('Got it')}</button>
      </motion.div>
    </motion.div>
  );
}

export function SketchHub() {
  const online = useOnline();
  const prefs = usePrefs();
  const [creating, setCreating] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => { if (ONLINE_AVAILABLE) connect(); }, []);
  useEffect(() => {
    if (!creating || !online.room) return;
    if (online.room.gameType !== 'sketch') send({ t: 'setGameType', gameType: 'sketch' });
    navigate('/room');
  }, [creating, online.room?.code]);
  const ready = !!prefs.onboarded && !!prefs.name.trim();
  const canCreate = ready && !creating && (P2P_MODE ? online.status !== 'connecting' : online.status === 'online');
  return (
    <SkScene>
      <div className="hub-scale mx-auto max-w-md px-4 pt-4">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => navigate('/')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40" aria-label={t('Home')}><Icon name="back" size={18} /></button>
          <span className="rounded-full bg-black/40 p-1"><LangSwitch /></span>
          <button type="button" data-edge="right" onClick={() => setHelp(true)} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 font-['Anton'] text-[18px]">?</button>
        </div>
        <motion.div className="mt-10 text-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mx-auto w-fit rotate-[-3deg] rounded-[4px] p-3 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.8)]" style={{ background: PAPER }}>
            <svg viewBox="0 0 160 120" className="h-28 w-40"><motion.path d="M50 60 C50 25 110 25 110 60 C110 95 50 95 50 60 M65 55 l6 0 M89 55 l6 0 M70 75 C78 82 86 82 92 75 M80 58 L77 68 L83 68 M45 40 C60 15 100 15 115 40" fill="none" stroke="#1c1816" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, ease: 'easeInOut' }} /></svg>
          </div>
          <div className="mt-4 text-[12px] uppercase tracking-[0.4em]" style={{ color: ACCENT }}>{t('Game 4')}</div>
          <h1 className="font-['Permanent_Marker'] text-[clamp(2.8rem,14vw,4.2rem)] leading-[0.95]">Sketch Artist</h1>
          <p className="mt-2 text-[14px]" style={{ color: DIM }}>{t('Draw the suspect. Everyone else races to name it.')}</p>
        </motion.div>
        <div className="mt-8 space-y-3">
          {ONLINE_AVAILABLE && (
            <>
              <Btn className="w-full !py-4 !text-[22px]" disabled={!canCreate} onClick={() => { setCreating(true); send({ t: 'createRoom', isPublic: false }); }}>{creating ? t('Creating room…') : t('Create a room')}</Btn>
              <Btn tone="ghost" className="w-full !py-4 !text-[22px]" disabled={!ready} onClick={() => navigate('/join')}>{t('Join a room')}</Btn>
            </>
          )}
          <Btn tone="ghost" className="w-full !py-4 !text-[22px]" onClick={() => navigate('/sketch/local')}>{t('One phone, pass it around')}</Btn>
          {!ready && <p className="text-center text-[13px]" style={{ color: DIM }}>{t('Set your name in your Profile to play online.')}</p>}
        </div>
      </div>
      <AnimatePresence>{help && <HowTo onClose={() => setHelp(false)} />}</AnimatePresence>
    </SkScene>
  );
}

// ================================================================ one phone
/** One phone: the witness draws, everyone shouts guesses, and the witness taps who got it. */
export function SketchLocal() {
  const prefs = usePrefs();
  const [stage, setStage] = useState<'setup' | 'pass' | 'play'>('setup');
  const [names, setNames] = useState<string[]>([prefs.name || 'Player 1', 'Player 2', 'Player 3']);
  const [settings, setSettings] = useState<SkSettings>(() => defaultSkSettings(prefs.lang === 'en' ? 'en' : 'id'));
  const g = useRef<SkState | null>(null);
  const [, force] = useState(0);
  const rerender = () => force((k) => k + 1);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState(14);
  const [peek, setPeek] = useState(false);
  const paid = useRef(false);
  const lastRound = useRef(-1);
  useEffect(() => {
    const iv = setInterval(() => { const s = g.current; if (s && s.phase !== 'reveal' && skTick(s, Date.now())) rerender(); }, 300);
    return () => clearInterval(iv);
  }, []);
  const s = g.current;
  useEffect(() => {
    if (s?.phase !== 'gameOver' || paid.current) return;
    paid.current = true;
    const best = Math.max(...Object.values(s.scores));
    const n = rewardGame(`skl-${s.id}`, (s.scores.p0 ?? 0) === best && best > 0, { game: 'sk', online: false });
    if (n) setTimeout(() => toast(t('+{n} Stardust', { n }), 'success'), 1500);
  }, [s?.phase]);
  if (s && s.round !== lastRound.current && s.phase === 'choose') { lastRound.current = s.round; if (stage === 'play') setTimeout(() => setStage('pass'), 0); }

  const start = () => {
    const players = names.map((n, i) => ({ id: `p${i}`, name: n.trim() || `Player ${i + 1}`, avatar: (prefs.avatar + i * 5) % 24, photo: i === 0 ? prefs.photo : undefined }));
    g.current = createSkGame(players, settings, Date.now());
    g.current.phaseEndsAt = null; // no rush to choose on one phone
    paid.current = false;
    lastRound.current = 0;
    setStage('pass');
  };

  if (stage === 'setup' || !s) {
    return (
      <SkScene>
        <div className="mx-auto max-w-md px-4 pt-4">
          <button type="button" data-edge="left" onClick={() => navigate('/sketch')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40"><Icon name="back" size={18} /></button>
          <div className="mt-8 space-y-4 rounded-[12px] bg-black/45 p-4">
            <div className="font-['Permanent_Marker'] text-[26px]">{t('Who is at the table?')}</div>
            {names.map((n, i) => (
              <div key={i} className="flex gap-2">
                <input className={field} value={n} maxLength={18} onChange={(e) => setNames(names.map((x, k) => (k === i ? e.target.value : x)))} />
                {names.length > SK_MIN_PLAYERS && <button type="button" onClick={() => setNames(names.filter((_, k) => k !== i))} className="px-2 text-[18px]" style={{ color: DIM }}>✕</button>}
              </div>
            ))}
            {names.length < SK_MAX_PLAYERS && <button type="button" onClick={() => setNames([...names, `Player ${names.length + 1}`])} className="w-full rounded-[8px] border border-dashed border-[#f3ede1]/30 py-2 text-[14px]">＋ {t('Add a player')}</button>}
            <SkSettingsForm settings={settings} onChange={(p) => setSettings(sanitizeSkSettings(settings, p))} />
            <Btn className="w-full !py-4 !text-[22px]" onClick={start}>{t('Start drawing')}</Btn>
          </div>
        </div>
      </SkScene>
    );
  }
  const v = buildSkView(s, s.phase === 'draw' && !peek ? '__table__' : drawerOf(s));
  const d = drawerOf(s);
  const nameOf = (id: string) => s.players.find((p) => p.id === id)?.name ?? '?';
  return (
    <SkScene>
      <div className="mx-auto max-w-2xl px-3 pt-3">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => navigate('/sketch')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40"><Icon name="back" size={18} /></button>
          <div className="font-['Permanent_Marker'] text-[22px]">Sketch Artist</div>
          {s.phase === 'draw' ? <Timer endsAt={s.phaseEndsAt} total={s.settings.seconds} /> : <span className="w-12" />}
        </div>
        <div className="mt-3"><Lineup v={{ ...v, me: '__table__' }} /></div>
        <div className="mt-3 space-y-3">
          {s.phase === 'choose' && stage === 'pass' && (
            <div className="space-y-3 rounded-[12px] bg-black/45 p-5 text-center">
              <div className="text-[40px]">📱➡️</div>
              <div className="font-['Anton'] text-[24px] uppercase">{t('Pass the phone to {name}', { name: nameOf(d) })}</div>
              <p className="text-[14px]" style={{ color: ACCENT }}>{t('Everyone else: no peeking at the word!')}</p>
              <Btn className="w-full" onClick={() => setStage('play')}>{t("I'm {name}", { name: nameOf(d) })}</Btn>
            </div>
          )}
          {s.phase === 'choose' && stage === 'play' && <ChooseCards choices={s.choices} onPick={(i) => { skChoose(s, d, i, Date.now()); rerender(); }} />}
          {(s.phase === 'draw' || s.phase === 'reveal') && (
            <>
              {s.phase === 'draw' && (
                <button type="button" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} className="mx-auto block select-none rounded-[8px] bg-black/40 px-4 py-2 text-[13px]">
                  {peek ? <span className="font-['Anton'] text-[20px] uppercase" style={{ color: ACCENT }}>{s.word}</span> : <>👁 {t('{name}: hold to see your word', { name: nameOf(d) })}</>}
                </button>
              )}
              {s.phase === 'draw' && <WordLine v={{ ...v, word: null }} />}
              <SketchCanvas strokes={s.strokes} canDraw={s.phase === 'draw'} color={color} size={size} onSegment={(stroke) => { skStroke(s, d, stroke); rerender(); }} />
              {s.phase === 'draw' && <Tools color={color} size={size} setColor={setColor} setSize={setSize} onUndo={() => { skUndo(s, d); rerender(); }} onClear={() => { skClear(s, d); rerender(); }} />}
              {s.phase === 'draw' && (
                <div className="space-y-2 rounded-[12px] bg-black/40 p-3">
                  <div className="font-['Anton'] text-[16px] uppercase tracking-wide">{t('Who shouted the right answer?')}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {s.order.filter((id) => id !== d).map((id) => <button key={id} type="button" disabled={!!s.guessed[id]} onClick={() => { skGuess(s, id, s.word, Date.now()); sfx.coin(); rerender(); }} className="rounded-[6px] px-3 py-1.5 text-[14px] disabled:opacity-60" style={s.guessed[id] ? { background: '#3fae5a', color: '#fff' } : { background: 'rgba(255,255,255,0.1)' }}>{s.guessed[id] ? '✓ ' : ''}{nameOf(id)}</button>)}
                  </div>
                  <button type="button" onClick={() => { s.phaseEndsAt = Date.now(); skTick(s, Date.now()); rerender(); }} className="text-[12px] underline underline-offset-4" style={{ color: DIM }}>{t('End this drawing')} →</button>
                </div>
              )}
              {s.phase === 'reveal' && <Reveal v={buildSkView(s, d)} onNext={() => { skNext(s, Date.now()); if (g.current) g.current.phaseEndsAt = g.current.phase === 'choose' ? null : g.current.phaseEndsAt; setStage('pass'); rerender(); }} />}
            </>
          )}
          {s.phase === 'gameOver' && (
            <Final v={{ ...buildSkView(s, '__table__'), me: '__table__' }}>
              <div className="flex gap-2">
                <Btn className="flex-1" onClick={start}>{t('Play again')}</Btn>
                <Btn tone="ghost" className="flex-1" onClick={() => { g.current = null; setStage('setup'); }}>{t('New table')}</Btn>
              </div>
            </Final>
          )}
        </div>
      </div>
    </SkScene>
  );
}

