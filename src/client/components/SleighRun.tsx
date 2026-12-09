import { useCover } from '../lib/cover';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { GingerbreadIcon } from './Gingerbread';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { finishRun, RUN_CAP, RUN_SECONDS, runsLeft, xmasState } from '../lib/xmas';

/* ============================================================ Sleigh Run
 * The daily Christmas minigame. Santa's sleigh sweeps back and forth over a snowy town dropping
 * presents; slide the sack (finger, mouse or arrow keys) to catch them. A present is worth 1, a golden
 * one 3; a lump of coal takes 2 away. Kept easy: the sack is wide and things fall slowly. */

type Kind = 'gift' | 'gold' | 'coal';
interface Drop { id: number; x: number; y: number; vy: number; kind: Kind; rot: number; hue: number }
interface Pop { id: number; x: number; y: number; text: string; good: boolean }
/** The sack's width as a share of the play area: about a quarter on a phone, never wider than 240 px. */
let SACK_W = 0.24;
/** Size of things on wide screens (laptop, iPad): 1 on a phone, up to 1.7. */
const sizeFor = (w: number, h: number) => Math.max(1, Math.min(1.7, Math.min(w, h) / 560));
const GIFT_COLS = ['#d0142c', '#1f7a3a', '#2a6fdb', '#b14fd8', '#e07a1f'];

function GiftArt({ kind, hue }: { kind: Kind; hue: number }) {
  if (kind === 'coal') return (
    <svg viewBox="0 0 40 40" width="100%" height="100%"><ellipse cx="20" cy="22" rx="15" ry="12" fill="#1b1b1f" /><ellipse cx="14" cy="17" rx="4" ry="2.5" fill="#4a4a55" /><circle cx="25" cy="26" r="1.6" fill="#3a3a44" /></svg>
  );
  const box = kind === 'gold' ? '#f3c34a' : GIFT_COLS[hue % GIFT_COLS.length];
  const rib = kind === 'gold' ? '#fff3c4' : '#ffd98a';
  return (
    <svg viewBox="0 0 40 40" width="100%" height="100%" style={kind === 'gold' ? { filter: 'drop-shadow(0 0 6px rgba(255,217,138,0.9))' } : undefined}>
      <rect x="6" y="15" width="28" height="21" rx="3" fill={box} />
      <rect x="4" y="11" width="32" height="7" rx="2.5" fill={box} stroke="rgba(0,0,0,0.15)" />
      <rect x="17.5" y="11" width="5" height="25" fill={rib} />
      <path d="M20 11 C14 3 8 7 12 11 Z M20 11 C26 3 32 7 28 11 Z" fill={rib} />
      <rect x="6" y="30" width="28" height="6" rx="3" fill="rgba(0,0,0,0.18)" />
    </svg>
  );
}

function Sack() {
  return (
    <svg viewBox="0 0 120 70" width="100%" height="100%">
      <path d="M14 22 C8 50 20 68 60 68 C100 68 112 50 106 22 Z" fill="#b8162f" />
      <path d="M14 22 C30 30 90 30 106 22" fill="none" stroke="#7a0a18" strokeWidth="3" />
      <ellipse cx="60" cy="20" rx="48" ry="9" fill="#5a0812" />
      <ellipse cx="60" cy="18" rx="50" ry="7" fill="none" stroke="#fff" strokeWidth="6" />
      <path d="M30 46 C40 56 80 56 90 46" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
    </svg>
  );
}

/** the town at the bottom: rooftops with snow and a few lit windows */
function Town() {
  // the same street repeated, so wide screens get more houses instead of stretched ones
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[22%] max-h-[220px] justify-center overflow-hidden">
      {[0, 1, 2, 3].map((k) => (
      <svg key={k} className="h-full shrink-0" style={{ aspectRatio: '400 / 90' }} viewBox="0 0 400 90" preserveAspectRatio="none">
      <path d="M0 50 L30 30 L60 50 L60 90 L0 90 Z M70 60 L100 36 L130 60 L130 90 L70 90 Z M140 45 L175 20 L210 45 L210 90 L140 90 Z M220 58 L250 38 L280 58 L280 90 L220 90 Z M290 48 L325 26 L360 48 L360 90 L290 90 Z M365 60 L385 46 L400 56 L400 90 L365 90 Z" fill="#0d1424" />
      <path d="M0 50 L30 30 L60 50 M70 60 L100 36 L130 60 M140 45 L175 20 L210 45 M220 58 L250 38 L280 58 M290 48 L325 26 L360 48" fill="none" stroke="#e8f0fa" strokeWidth="4" strokeLinejoin="round" />
      {[[20, 62], [100, 70], [160, 58], [185, 70], [245, 70], [310, 62], [335, 70]].map(([x, y], i) => <rect key={i} x={x} y={y} width="8" height="9" rx="1" fill="#ffd98a" opacity="0.85" />)}
      <rect x="0" y="84" width="400" height="6" fill="#e8f0fa" />
    </svg>
      ))}
    </div>
  );
}

export function SleighRun({ onClose }: { onClose: () => void }) {
  const coverRef = useRef<HTMLDivElement>(null);
  useCover(coverRef);
  const area = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<'ready' | 'play' | 'done'>('ready');
  const [, setFrame] = useState(0);
  const st = useRef({ drops: [] as Drop[], pops: [] as Pop[], sack: 0.5, sleigh: 0.1, dir: 1, score: 0, caught: 0, left: RUN_SECONDS, next: 0, id: 0, shake: 0, keys: { l: false, r: false } });
  const [paid, setPaid] = useState<number | null>(null);
  const runs = runsLeft();
  const [u, setU] = useState(1);
  useEffect(() => {
    const fit = () => { const el = area.current; if (!el) return; const w = el.clientWidth, h = el.clientHeight; SACK_W = Math.min(240, Math.max(110, w * 0.24)) / w; setU(sizeFor(w, h)); };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    if (stage !== 'play') return;
    const s = st.current;
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = area.current;
      const h = el?.clientHeight ?? 600;
      s.left -= dt;
      const prog = 1 - Math.max(0, s.left) / RUN_SECONDS; // 0..1, things speed up a little
      // the sleigh sweeps back and forth
      s.sleigh += s.dir * dt * (0.22 + prog * 0.12);
      if (s.sleigh > 0.9) { s.sleigh = 0.9; s.dir = -1; }
      if (s.sleigh < 0.1) { s.sleigh = 0.1; s.dir = 1; }
      if (s.keys.l) s.sack = Math.max(SACK_W / 2, s.sack - dt * 0.9);
      if (s.keys.r) s.sack = Math.min(1 - SACK_W / 2, s.sack + dt * 0.9);
      // drop something now and then
      s.next -= dt;
      if (s.left > 0.6 && s.next <= 0) {
        const r = Math.random();
        const kind: Kind = prog > 0.15 && r < 0.17 ? 'coal' : r > 0.9 ? 'gold' : 'gift';
        s.drops.push({ id: ++s.id, x: s.sleigh + (Math.random() - 0.5) * 0.06, y: h * 0.14, vy: h * (0.2 + Math.random() * 0.08 + prog * 0.12), kind, rot: (Math.random() - 0.5) * 60, hue: Math.floor(Math.random() * 5) });
        s.next = 0.62 - prog * 0.22;
      }
      // fall, and catch what lands in the sack
      const sackTop = h * 0.74;
      s.drops = s.drops.filter((d) => {
        d.y += d.vy * dt;
        d.rot += dt * 40;
        if (d.y > sackTop - 10 && d.y < sackTop + 24 * u && Math.abs(d.x - s.sack) < SACK_W / 2) {
          const v = d.kind === 'gold' ? 3 : d.kind === 'coal' ? -2 : 1;
          s.score = Math.max(0, s.score + v);
          if (v > 0) { s.caught++; sfx.coin(); } else { s.shake = 0.35; sfx.no(); }
          s.pops.push({ id: d.id, x: d.x, y: sackTop - 20, text: v > 0 ? `+${v}` : `${v}`, good: v > 0 });
          setTimeout(() => { s.pops = s.pops.filter((p) => p.id !== d.id); }, 700);
          return false;
        }
        return d.y < h + 40;
      });
      s.shake = Math.max(0, s.shake - dt);
      setFrame((f) => f + 1);
      if (s.left <= 0 && !s.drops.length) { setStage('done'); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') s.keys.l = down;
      if (e.key === 'ArrowRight' || e.key === 'd') s.keys.r = down;
    };
    const kd = key(true), ku = key(false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [stage]);

  useEffect(() => {
    if (stage !== 'done' || paid !== null) return;
    const n = finishRun(st.current.score);
    setPaid(n);
    sfx.wishFanfare(st.current.score >= 20 ? 3 : 1);
  }, [stage]);

  const move = (e: React.PointerEvent) => {
    const el = area.current;
    if (!el || stage !== 'play') return;
    const r = el.getBoundingClientRect();
    st.current.sack = Math.min(1 - SACK_W / 2, Math.max(SACK_W / 2, (e.clientX - r.left) / r.width));
  };
  const start = () => {
    sfx.click();
    Object.assign(st.current, { drops: [], pops: [], sack: 0.5, sleigh: 0.1, dir: 1, score: 0, caught: 0, left: RUN_SECONDS, next: 0.8, shake: 0 });
    setPaid(null);
    setStage('play');
  };
  const s = st.current;
  const best = xmasState().best ?? 0;
  return (
    <motion.div ref={coverRef} data-sleigh-run className="fixed inset-0 z-[85] flex flex-col overflow-hidden text-white" style={{ background: 'radial-gradient(40% 30% at 80% 12%, rgba(255,240,200,0.18), transparent 70%), linear-gradient(180deg, #0a1030, #142048 60%, #1c2a58)', touchAction: 'none' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* the moon and the snow */}
      <span className="pointer-events-none absolute right-[12%] top-[7%] h-16 w-16 rounded-full" style={{ background: 'radial-gradient(circle at 40% 40%, #fffbe8, #f1e2b0 60%, #d8c48a)', boxShadow: '0 0 40px rgba(255,240,200,0.35)' }} />
      {Array.from({ length: 30 }, (_, k) => <span key={k} className="xmas-flake pointer-events-none absolute rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, top: '-2%', width: 2 + (k % 3), height: 2 + (k % 3), opacity: 0.5, animationDuration: `${7 + (k % 5)}s`, animationDelay: `${-(k * 0.7) % 7}s` }} />)}

      {/* the top bar */}
      <div className="relative z-10 flex w-full items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))] sm:px-6">
        <button type="button" data-edge="left" onClick={() => { sfx.click(); onClose(); }} className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[13px]">✕ {t('Close')}</button>
        <span data-edge="right" className="flex items-center gap-1.5 rounded-full border border-[#ffd98a]/50 bg-black/40 px-3 py-1.5 text-[16px] font-bold tabular-nums" data-run-score><GingerbreadIcon size={18} />{s.score}</span>
      </div>
      {stage === 'play' && (
        <div className="relative z-10 mx-auto mt-2 h-1.5 w-[min(92%,600px)] overflow-hidden rounded-full bg-black/40">
          <div className="h-full rounded-full" style={{ width: `${(Math.max(0, s.left) / RUN_SECONDS) * 100}%`, background: 'linear-gradient(90deg, #d0142c, #ffd98a)' }} />
        </div>
      )}

      {/* the play area */}
      <div ref={area} className="relative w-full flex-1" onPointerMove={move} onPointerDown={move} style={{ transform: s.shake > 0 ? `translateX(${Math.sin(s.shake * 60) * 5}px)` : undefined }}>
        <Town />
        {/* Santa's sleigh */}
        <div className="pointer-events-none absolute top-[6%] -translate-x-1/2 whitespace-nowrap leading-none" style={{ fontSize: 30 * u, left: `${s.sleigh * 100}%`, transform: `translateX(-50%) scaleX(${s.dir > 0 ? -1 : 1})` }}>🦌🛷</div>
        {s.drops.map((d) => (
          <div key={d.id} data-drop className="pointer-events-none absolute" style={{ width: 40 * u, height: 40 * u, left: `${d.x * 100}%`, top: d.y, transform: `translate(-50%, -50%) rotate(${d.rot}deg)` }}><GiftArt kind={d.kind} hue={d.hue} /></div>
        ))}
        {s.pops.map((p) => (
          <motion.div key={p.id} className="pointer-events-none absolute text-[20px] font-bold" style={{ left: `${p.x * 100}%`, top: p.y, color: p.good ? '#ffd98a' : '#ff6b6b', textShadow: '0 2px 4px #000' }} initial={{ y: 0, opacity: 1 }} animate={{ y: -40, opacity: 0 }} transition={{ duration: 0.7 }}>{p.text}</motion.div>
        ))}
        {/* the sack */}
        <div className="pointer-events-none absolute top-[74%] -translate-x-1/2" style={{ left: `${s.sack * 100}%`, width: `${SACK_W * 100}%`, height: 64 * u }}><Sack /></div>

        {stage === 'ready' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
            <div className="text-[54px]">🛷</div>
            <h2 className="title text-[clamp(2.4rem,6vw,3.6rem)] leading-none" style={{ color: '#ffd98a', textShadow: '0 0 18px #d0142c' }}>{t('Sleigh Run')}</h2>
            <p className="mt-2 max-w-sm text-[14px] text-white/80 sm:text-[16px]">{t('Slide the sack to catch Santa’s presents. Golden ones pay 3, coal takes 2 away.')}</p>
            <p className="mt-2 text-[12px] text-white/60">{t('Up to {n} gingerbread a round · {r} rounds left today', { n: RUN_CAP, r: runs })}</p>
            {best > 0 && <p className="mt-1 text-[12px] text-white/50">{t('Best: {n}', { n: best })}</p>}
            <button type="button" data-run-start disabled={!runs} onClick={start} className="mt-5 rounded-full px-8 py-3 text-[16px] font-bold disabled:opacity-40" style={{ background: '#d0142c', boxShadow: '0 8px 20px -8px #d0142c' }}>{runs ? t('Start') : t('Come back tomorrow')}</button>
          </div>
        )}
        {stage === 'done' && (
          <motion.div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/55 px-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="text-[12px] font-bold uppercase tracking-[0.3em] text-white/60">{t('{n} presents caught', { n: s.caught })}</div>
            <motion.div className="mt-2 flex items-center gap-2 text-[46px] font-bold tabular-nums" style={{ color: '#ffd98a' }} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }} data-run-paid><GingerbreadIcon size={44} />+{paid ?? 0}</motion.div>
            {s.score > RUN_CAP && <div className="mt-1 text-[12px] text-white/60">{t('Up to {n} gingerbread a round', { n: RUN_CAP })}</div>}
            <div className="mt-6 flex gap-2">
              {runsLeft() > 0 && <button type="button" data-run-again onClick={start} className="rounded-full border border-white/25 px-5 py-2.5 text-[14px] font-bold">{t('Again ({n} left)', { n: runsLeft() })}</button>}
              <button type="button" data-run-close onClick={() => { sfx.click(); onClose(); }} className="rounded-full px-6 py-2.5 text-[14px] font-bold" style={{ background: '#d0142c' }}>{t('Done')}</button>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
