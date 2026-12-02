import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { clueText, rngOf, seedOf } from '../../cases/engine';
import type { Clue, Lang, Puzzle } from '../../cases/engine';
import { dealEvidence } from '../../cases/evidence';
import type { EvidenceKind } from '../../cases/evidence';

/* ============================================================== evidence
 * Every clue is hidden in a piece of evidence the player has to work: scrub CCTV, unlock a phone,
 * dust for prints, rub off redactions, piece a torn note together. Opening it files the clue. */

export type { EvidenceKind };
export interface Evidence { k: number; kind: EvidenceKind; title: string; clue: Clue }

const PAPER = '#efe6d2';
const avatarFor = (name: string) => seedOf(name) % 24;

const WITNESSES = [
  { en: 'Mrs. Rina, the cleaner', id: 'Bu Rina, petugas kebersihan' },
  { en: 'Darto, the night guard', id: 'Pak Darto, satpam malam' },
  { en: 'Sinta, the barista', id: 'Mbak Sinta, barista' },
  { en: 'Old Tom, the fisherman', id: 'Pak Tom, nelayan tua' },
  { en: 'Wulan, the paper girl', id: 'Wulan, pengantar koran' }
];
export const witnessOf = (p: Puzzle, k: number) => WITNESSES[seedOf(`w:${p.suspects.join()}:${k}`) % WITNESSES.length];

export function evidenceList(p: Puzzle, L: Lang): Evidence[] {
  const kinds = dealEvidence(p);
  return p.clues.map((c, k) => {
    const kind = kinds[k];
    const P = (i: number) => p.places[i][L];
    const I = (i: number) => p.items[i][L];
    const cp = 'p' in c ? P(c.p) : null;
    const title =
      kind === 'cctv' ? `CCTV · ${cp ?? '?'}`
      : kind === 'phone' ? t("{name}'s phone", { name: p.suspects[(c as { s: number }).s] })
      : kind === 'prints' ? t('Prints on the {item}', { item: I((c as { i: number }).i) })
      : kind === 'note' ? t('Torn note')
      : kind === 'receipt' ? (cp ? t('Receipt · {place}', { place: cp }) : t('Receipt'))
      : kind === 'tape' ? t('Voicemail tape')
      : kind === 'photo' ? t('Undeveloped photo')
      : kind === 'ink' ? t('A strange letter')
      : kind === 'witness' ? witnessOf(p, k)[L]
      : kind === 'shoe' ? t('Footprint · {place}', { place: cp ?? '?' })
      : t('Forensic report #{n}', { n: k + 1 });
    return { k, kind, title, clue: c };
  });
}

export const EVIDENCE_ICON: Record<EvidenceKind, string> = { cctv: '📹', phone: '📱', prints: '🔎', file: '🗂️', note: '🧩', receipt: '🧾', tape: '📼', photo: '📷', ink: '✉️', witness: '🗣️', shoe: '👣' };

// ------------------------------------------------------------------ a scratch layer (dust, redaction)
/** A layer you rub away with your finger; reports how much is gone. */
function Scratch({ w, h, cover, brush = 26, onProgress, className = '' }: { w: number; h: number; cover: (ctx: CanvasRenderingContext2D) => void; brush?: number; onProgress: (f: number) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const down = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const moves = useRef(0);
  useEffect(() => { const ctx = ref.current!.getContext('2d')!; ctx.globalCompositeOperation = 'source-over'; cover(ctx); }, []);
  const at = (e: React.PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h]; };
  const rub = (p: [number, number]) => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineWidth = brush;
    ctx.beginPath();
    const a = last.current ?? p;
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(p[0], p[1]);
    ctx.stroke();
    last.current = p;
    if (++moves.current % 6 === 0) {
      const d = ctx.getImageData(0, 0, w, h).data;
      let clear = 0, n = 0;
      for (let i = 3; i < d.length; i += 4 * 16) { n++; if (d[i] < 40) clear++; }
      onProgress(clear / n);
    }
  };
  return <canvas ref={ref} width={w} height={h} className={`absolute inset-0 h-full w-full ${className}`} style={{ touchAction: 'none' }} onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); down.current = true; last.current = null; rub(at(e)); }} onPointerMove={(e) => { if (down.current) rub(at(e)); }} onPointerUp={() => { down.current = false; last.current = null; }} />;
}

// ------------------------------------------------------------------ shell
function Shell({ kind, title, icon, children, onClose, solved, clue }: { kind: EvidenceKind; title: string; icon: string; children: ReactNode; onClose: () => void; solved: boolean; clue: string }) {
  return (
    <motion.div data-ev={kind} className="fixed inset-0 z-50 overflow-y-auto bg-black/85 px-3 py-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="mx-auto max-w-md" initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
        <div className="mb-3 flex items-center justify-between text-[#efe6d2]">
          <div className="font-['Anton'] text-[20px] uppercase tracking-wide">{icon} {title}</div>
          <button type="button" onClick={onClose} className="rounded-full bg-white/10 px-3 py-1 text-[13px]">{t('Close')}</button>
        </div>
        {children}
        <AnimatePresence>
          {solved && (
            <motion.div initial={{ y: 20, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.2 }} className="relative mt-4 overflow-hidden rounded-[6px] p-4 text-[#2a1d0c]" style={{ background: 'linear-gradient(180deg, #f6eed9, #e6d6b0)', boxShadow: '0 14px 26px -10px rgba(0,0,0,0.9)' }}>
              <motion.div className="absolute right-3 top-3 rotate-12 border-[3px] border-[#1f6a42] px-2 font-['Anton'] text-[15px] uppercase text-[#1f6a42]" initial={{ scale: 2.5, opacity: 0 }} animate={{ scale: 1, opacity: 0.9 }} transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 12 }}>{t('Filed')}</motion.div>
              <div className="text-[11px] uppercase tracking-[0.25em] opacity-60">{t('New clue')}</div>
              <div className="mt-1 pr-14 text-[16px] font-bold leading-snug">{clue}</div>
              <button type="button" onClick={onClose} className="mt-3 w-full rounded-[6px] bg-[#2a1d0c] py-2 font-['Anton'] uppercase tracking-wide text-[#e8c66a]">{t('Add to notebook')} ✓</button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ CCTV
function Silhouette({ x, name, blur = 0, color = '#0a0f0c' }: { x: number; name?: string; blur?: number; color?: string }) {
  return (
    <g transform={`translate(${x} 0)`} style={{ filter: blur ? `blur(${blur}px)` : undefined }}>
      <circle cx="0" cy="92" r="11" fill={color} />
      <path d="M-15 160 L-13 112 Q0 102 13 112 L15 160 Z" fill={color} />
      {name && <text x="0" y="74" textAnchor="middle" fontSize="9" fill="#d9ffd9" opacity="0.8">?</text>}
    </g>
  );
}

function Cctv({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const c = ev.clue as Extract<Clue, { k: 'sp' } | { k: 'orPS' }>;
  const [tPos, setT] = useState(0);
  const [maxT, setMaxT] = useState(0);
  const [zoom, setZoom] = useState(false);
  const r = useMemo(() => rngOf(seedOf(`cctv:${ev.k}:${p.suspects.join()}`)), [ev.k]);
  const win = useMemo(() => { const a = 25 + Math.floor(r() * 35); return [a, a + 22]; }, []);
  const shows = c.k === 'orPS' || c.yes; // a figure walks in
  const inWin = tPos >= win[0] && tPos <= win[1];
  const figX = 60 + ((tPos - win[0]) / (win[1] - win[0])) * 200;
  const hh = 22 + Math.floor((tPos / 100) * 3);
  const mm = Math.floor(((tPos / 100) * 180) % 60);
  const time = `${String(hh % 24).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(Math.floor((tPos * 37) % 60)).padStart(2, '0')}`;
  const place = p.places[c.p][L];
  useEffect(() => { if (tPos > maxT) setMaxT(tPos); }, [tPos]);
  useEffect(() => { if (!shows && maxT >= 97) { sfx.notify(); onSolved(); } }, [maxT]);
  const people = (c.k === 'orPS' ? [c.s1, c.s2] : [c.s]).map((i) => p.suspects[i]);
  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[6px] border-4 border-[#20252a] bg-black" style={{ aspectRatio: '16 / 10' }}>
        <svg viewBox="0 0 320 200" className="absolute inset-0 h-full w-full" style={{ filter: 'sepia(0.4) hue-rotate(60deg) saturate(1.4) contrast(1.1)' }}>
          <rect width="320" height="200" fill="#1c2a22" />
          <path d="M0 160 L320 160 L320 200 L0 200 Z" fill="#16211b" />
          <path d="M0 160 L60 120 L260 120 L320 160" fill="none" stroke="#2d4033" strokeWidth="2" />
          <rect x="34" y="62" width="34" height="98" fill="#0f1712" stroke="#2d4033" />
          <circle cx="64" cy="112" r="2" fill="#3d5a45" />
          <rect x="200" y="70" width="70" height="40" fill="#22332a" stroke="#2d4033" />
          <line x1="235" y1="0" x2="235" y2="40" stroke="#2d4033" />
          <circle cx="235" cy="44" r="6" fill="#4a6b55" />
          {shows && inWin && !zoom && people.map((s, k) => <Silhouette key={s} x={figX + k * 34} blur={c.k === 'orPS' ? 2 : 0} />)}
        </svg>
        <div className="pointer-events-none absolute inset-0 opacity-30 mix-blend-screen" style={{ background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 3px)' }} />
        <motion.div className="pointer-events-none absolute inset-0 opacity-20" animate={{ backgroundPosition: ['0 0', '0 40px'] }} transition={{ repeat: Infinity, duration: 0.4, ease: 'linear' }} style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.25) 1px, transparent 1px)', backgroundSize: '4px 5px' }} />
        <div className="absolute left-2 top-1.5 font-mono text-[12px] text-[#c8ffc8]">● REC · CAM {String(ev.k + 1).padStart(2, '0')} · {place.toUpperCase()}</div>
        <div className="absolute bottom-1.5 right-2 font-mono text-[13px] text-[#c8ffc8]">{time}</div>
        <AnimatePresence>
          {zoom && (
            <motion.div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/70" initial={{ opacity: 0, scale: 1.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              {people.map((s, k) => (
                <motion.div key={s} className="text-center" initial={{ filter: 'blur(12px)' }} animate={{ filter: c.k === 'orPS' ? 'blur(3px)' : 'blur(0px)' }} transition={{ duration: 1.2, delay: k * 0.2 }}>
                  <div className="border-2 border-[#c8ffc8]/60 p-1" style={{ filter: 'grayscale(1) contrast(1.3)' }}><Avatar index={avatarFor(s)} size={c.k === 'orPS' ? 64 : 84} ring={false} /></div>
                  <motion.div className="mt-1 font-mono text-[13px] text-[#c8ffc8]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>{c.k === 'orPS' ? `${s}?` : `MATCH: ${s.toUpperCase()}`}</motion.div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="space-y-1 rounded-[8px] bg-black/50 p-3 text-[#efe6d2]">
        <div className="flex justify-between text-[11px] uppercase tracking-[0.2em] opacity-70"><span>22:00</span><span>{t('Drag through the night')}</span><span>01:00</span></div>
        <input type="range" min={0} max={100} step={0.5} value={tPos} onChange={(e) => { setT(Number(e.target.value)); setZoom(false); }} className="w-full accent-[#7fd39b]" />
        {shows ? (
          <button type="button" disabled={!inWin || zoom} onClick={() => { sfx.scan(); setTimeout(sfx.match, 900); setZoom(true); setTimeout(onSolved, 1300); }} className="w-full rounded-[6px] py-2 font-['Anton'] uppercase tracking-wide disabled:opacity-35" style={{ background: inWin ? '#2f8a5a' : 'rgba(255,255,255,0.08)', color: '#fff' }}>🔍 {inWin ? t('Enhance!') : t('Find someone on camera…')}</button>
        ) : (
          <div className="text-center text-[13px] opacity-80">{maxT >= 97 ? t('Not one frame of {name} all night.', { name: p.suspects[(c as { s: number }).s] }) : t('Watch the whole night: is {name} ever on camera?', { name: p.suspects[(c as { s: number }).s] })}</div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ phone
function Phone({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const c = ev.clue as Extract<Clue, { k: 'orSP' }>;
  const name = p.suspects[c.s];
  const pin = useMemo(() => String(1000 + (seedOf(`pin:${name}:${ev.k}`) % 9000)), []);
  const [flip, setFlip] = useState(false);
  const [code, setCode] = useState('');
  const [shake, setShake] = useState(0);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(0);
  const msgs = [
    { me: false, text: L === 'id' ? `Kamu di mana sih semalam?` : `Where were you last night?` },
    { me: true, text: L === 'id' ? `Aku di ${p.places[c.p1][L]} atau ${p.places[c.p2][L]}... lupa, ngantuk banget 😴` : `I was at the ${p.places[c.p1][L]} or the ${p.places[c.p2][L]}... can't remember, so tired 😴` },
    { me: false, text: L === 'id' ? `Hapus chat ini.` : `Delete this chat.` },
  ];
  useEffect(() => {
    if (!open) return;
    const ts = msgs.map((_, k) => setTimeout(() => { setShown(k + 1); sfx.pop(); if (k === msgs.length - 1) setTimeout(onSolved, 700); }, 500 + k * 900));
    return () => ts.forEach(clearTimeout);
  }, [open]);
  const press = (d: string) => {
    if (open) return;
    sfx.type();
    const next = (code + d).slice(0, 4);
    setCode(next);
    if (next.length === 4) {
      if (next === pin) { sfx.unlock(); setTimeout(() => setOpen(true), 250); }
      else { sfx.nomatch(); setShake((x) => x + 1); setTimeout(() => setCode(''), 400); }
    }
  };
  return (
    <div className="flex flex-col items-center">
      <div style={{ perspective: 900 }}>
        <motion.div className="relative h-[430px] w-[220px]" style={{ transformStyle: 'preserve-3d' }} animate={{ rotateY: flip ? 180 : 0, x: shake % 2 ? [0, -10, 10, -6, 0] : [0, 10, -10, 6, 0] }} transition={{ rotateY: { duration: 0.6 }, x: { duration: shake ? 0.35 : 0 } }}>
          {/* front */}
          <div className="absolute inset-0 overflow-hidden rounded-[28px] border-[6px] border-[#111] bg-[#0b0b10]" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
            {!open ? (
              <div className="flex h-full flex-col items-center px-4 pt-8 text-white" style={{ background: 'radial-gradient(80% 50% at 50% 20%, #3a2a5a, #0b0b10)' }}>
                <div className="text-[44px] font-light leading-none">23:58</div>
                <div className="text-[12px] opacity-70">{name}</div>
                <div className="mt-5 flex gap-2">{[0, 1, 2, 3].map((k) => <span key={k} className="h-3 w-3 rounded-full border border-white" style={{ background: k < code.length ? '#fff' : 'transparent' }} />)}</div>
                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''].map((d, k) => d ? <button key={k} type="button" onClick={() => press(d)} className="h-12 w-12 rounded-full bg-white/12 text-[20px]" style={{ background: 'rgba(255,255,255,0.12)' }}>{d}</button> : <span key={k} />)}
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col bg-[#ece5dd]">
                <div className="flex items-center gap-2 bg-[#075e54] px-3 py-2 text-white"><Avatar index={avatarFor('G.')} size={26} ring={false} /><span className="text-[13px]">G.</span></div>
                <div className="flex-1 space-y-2 p-3">
                  {msgs.slice(0, shown).map((m, k) => (
                    <motion.div key={k} initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`max-w-[85%] rounded-[8px] px-2.5 py-1.5 text-[13px] text-[#111] ${m.me ? 'ml-auto bg-[#dcf8c6]' : 'bg-white'}`}>{m.text}</motion.div>
                  ))}
                  {shown < msgs.length && <div className="flex gap-1 pl-1">{[0, 1, 2].map((k) => <motion.span key={k} className="h-2 w-2 rounded-full bg-[#999]" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: k * 0.15 }} />)}</div>}
                </div>
              </div>
            )}
          </div>
          {/* back: the sticker */}
          <div className="absolute inset-0 rounded-[28px] border-[6px] border-[#111] bg-gradient-to-b from-[#2a2a35] to-[#15151c]" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <div className="absolute left-4 top-4 h-14 w-14 rounded-[14px] bg-black/60" />
            <div className="absolute bottom-16 left-1/2 w-32 -translate-x-1/2 -rotate-6 bg-[#fff27a] p-2 text-center font-['Permanent_Marker'] text-[#333] shadow-[0_4px_8px_rgba(0,0,0,0.5)]">
              <div className="text-[11px]">{L === 'id' ? 'jangan lupa!!' : "don't forget!!"}</div>
              <div className="text-[26px] tracking-[0.2em]">{pin}</div>
            </div>
          </div>
        </motion.div>
      </div>
      {!open && <button type="button" onClick={() => { sfx.whoosh?.(); setFlip(!flip); }} className="mt-3 rounded-full bg-white/10 px-4 py-2 text-[13px] text-[#efe6d2]">↻ {flip ? t('Turn it back') : t('Turn the phone over')}</button>}
      {!open && <p className="mt-2 text-center text-[12px] text-[#a39a86]">{t('Locked. Maybe the owner wrote the code down somewhere…')}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ fingerprints
function Prints({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const c = ev.clue as Extract<Clue, { k: 'si' } | { k: 'nor' }>;
  const [dust, setDust] = useState(0);
  const [scan, setScan] = useState(false);
  const [done, setDone] = useState(false);
  const item = p.items[c.i][L];
  const people = (c.k === 'nor' ? [c.s1, c.s2] : [c.s]).map((i) => p.suspects[i]);
  const match = c.k === 'si' && c.yes;
  const ready = dust > 0.45;
  return (
    <div className="space-y-3">
      <div className="relative mx-auto overflow-hidden rounded-[8px]" style={{ width: 300, height: 240, background: 'radial-gradient(60% 50% at 50% 50%, #2a2a2a, #121212)' }}>
        {/* the item in its evidence bag, prints underneath the dust */}
        <div className="absolute inset-6 rounded-[6px] border-2 border-dashed border-white/20" />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="rounded-[4px] bg-[#c9302c] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">{t('Evidence')}</div>
          <div className="mt-2 font-['Anton'] text-[28px] uppercase text-white/90">{item}</div>
          <div className="mt-2 flex gap-5">
            {[0, 1, 2].map((k) => (
              <svg key={k} viewBox="0 0 40 50" className="h-14 w-11" style={{ opacity: Math.min(1, dust * 1.6) }}>
                {Array.from({ length: 7 }, (_, j) => <ellipse key={j} cx="20" cy="26" rx={4 + j * 2.6} ry={5 + j * 3} fill="none" stroke="#e8e3d6" strokeWidth="1.2" strokeDasharray={j % 2 ? '3 2' : '6 1.5'} transform={`rotate(${k * 12 - 10} 20 26)`} />)}
              </svg>
            ))}
          </div>
        </div>
        {!scan && <Scratch w={300} h={240} brush={34} onProgress={setDust} cover={(ctx) => { ctx.fillStyle = '#2b2b2b'; ctx.fillRect(0, 0, 300, 240); ctx.fillStyle = '#3a3a3a'; for (let i = 0; i < 400; i++) ctx.fillRect(Math.random() * 300, Math.random() * 240, 2, 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '14px monospace'; ctx.textAlign = 'center'; ctx.fillText('~ brush ~', 150, 125); }} />}
        {scan && !done && <motion.div className="absolute inset-x-0 h-1 bg-[#7fd39b]" style={{ boxShadow: '0 0 20px 6px rgba(127,211,155,0.7)' }} initial={{ top: 0 }} animate={{ top: [0, 236, 0, 236] }} transition={{ duration: 2, ease: 'linear' }} onAnimationComplete={() => { setDone(true); (match ? sfx.match : sfx.nomatch)(); setTimeout(onSolved, 900); }} />}
      </div>
      {!scan ? (
        <button type="button" disabled={!ready} onClick={() => { sfx.scan(); setScan(true); }} className="w-full rounded-[6px] py-2.5 font-['Anton'] uppercase tracking-wide text-white disabled:opacity-35" style={{ background: ready ? '#2f8a5a' : 'rgba(255,255,255,0.08)' }}>{ready ? `🧬 ${t('Scan the prints')}` : `🖌 ${t('Brush the powder over the bag')} (${Math.round(Math.min(1, dust / 0.45) * 100)}%)`}</button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {people.map((s, k) => (
            <motion.div key={s} initial={{ opacity: 0, y: 10 }} animate={done ? { opacity: 1, y: 0 } : {}} transition={{ delay: k * 0.3 }} className="flex items-center gap-2 rounded-[8px] bg-black/50 p-2 text-[#efe6d2]" style={{ boxShadow: `inset 0 0 0 2px ${match ? '#4fb37a' : '#d6453c'}` }}>
              <Avatar index={avatarFor(s)} size={36} ring={false} />
              <div><div className="text-[13px]">{s}</div><div className="font-['Anton'] text-[14px] uppercase" style={{ color: match ? '#7fd39b' : '#ff7a6a' }}>{match ? t('Match') : t('No match')}</div></div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ redacted report
function Report({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const [prog, setProg] = useState(0);
  const sent = useRef(false);
  const text = clueText(p, ev.clue, L);
  useEffect(() => { if (prog > 0.5 && !sent.current) { sent.current = true; sfx.paper(); setTimeout(onSolved, 500); } }, [prog]);
  return (
    <div className="space-y-3">
      <div className="rounded-[4px] p-5 text-[#2a1d0c]" style={{ background: 'linear-gradient(180deg, #f6f1e4, #e9e0c8)', boxShadow: '0 14px 26px -10px rgba(0,0,0,0.9)' }}>
        <div className="flex justify-between text-[11px] uppercase tracking-[0.2em] opacity-70"><span>{t('Forensic report')}</span><span>#{String(ev.k + 1).padStart(3, '0')}</span></div>
        <div className="mt-1 border-b border-[#2a1d0c]/30 pb-2 font-['Anton'] text-[18px] uppercase">Nightfall P.D. · {t('Confidential')}</div>
        <div className="mt-3 space-y-1.5 text-[13px] leading-snug">
          <div>{t('Examined by: Dr. A. Harun')}</div>
          <div>{t('Status: closed to the public')}</div>
          <div className="mt-2 font-bold">{t('Finding')}:</div>
          <div className="relative min-h-[3.5rem] rounded-[2px] p-1 text-[16px] font-bold">
            {text}
            <Scratch w={320} h={70} brush={22} onProgress={setProg} cover={(ctx) => { ctx.fillStyle = '#111'; for (let y = 4; y < 70; y += 22) ctx.fillRect(2, y, 316, 17); }} />
          </div>
          <div className="pt-1 text-[11px] opacity-60">{t('Signature')}: ______</div>
        </div>
      </div>
      {prog <= 0.5 && <p className="text-center text-[13px] text-[#a39a86]">🧽 {t('Rub away the black bars to read it')}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ torn note
function Note({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const text = clueText(p, ev.clue, L);
  const box = useRef<HTMLDivElement>(null);
  const W = 300, H = 170;
  const pieces = [{ x: 0, w: 100 }, { x: 100, w: 100 }, { x: 200, w: 100 }];
  const start = useMemo(() => [{ dx: 200, dy: 190, r: 9 }, { dx: 0, dy: 215, r: -7 }, { dx: -200, dy: 180, r: 6 }], []);
  const [placed, setPlaced] = useState([false, false, false]);
  const done = placed.every(Boolean);
  useEffect(() => { if (done) { sfx.paper(); setTimeout(onSolved, 600); } }, [done]);
  return (
    <div className="space-y-3">
      <div ref={box} className="relative mx-auto" style={{ width: W, height: H + 150 }}>
        <div className="absolute left-0 top-0 rounded-[3px] border-2 border-dashed border-white/25" style={{ width: W, height: H }} />
        {pieces.map((pc, k) => (
          <motion.div
            key={k}
            drag={!placed[k]}
            dragMomentum={false}
            initial={{ x: start[k].dx, y: start[k].dy, rotate: start[k].r }}
            animate={placed[k] ? { x: 0, y: 0, rotate: 0 } : undefined}
            data-placed={placed[k] ? 1 : 0}
            onDragEnd={(e) => {
              const el = box.current!.getBoundingClientRect();
              const me = (e.target as HTMLElement).closest('[data-placed]')!.getBoundingClientRect();
              const target = { x: el.left + pc.x + pc.w / 2, y: el.top + H / 2 };
              if (Math.hypot(me.left + me.width / 2 - target.x, me.top + me.height / 2 - target.y) < 60) { setPlaced((v) => v.map((x, i) => (i === k ? true : x))); sfx.stamp(); }
            }}
            className="absolute top-0 cursor-grab overflow-hidden active:cursor-grabbing"
            style={{ left: pc.x, width: pc.w, height: H, clipPath: k === 0 ? 'polygon(0 0,100% 0,94% 20%,100% 40%,92% 60%,100% 80%,95% 100%,0 100%)' : k === 1 ? 'polygon(0 0,100% 0,95% 25%,100% 50%,93% 75%,100% 100%,0 100%,6% 80%,0 60%,8% 40%,0 20%)' : 'polygon(0 0,100% 0,100% 100%,0 100%,5% 75%,0 50%,7% 25%)', touchAction: 'none', zIndex: placed[k] ? 1 : 5 }}
          >
            <div className="absolute top-0 flex items-center p-3 text-[15px] font-bold leading-snug text-[#2a1d0c]" style={{ left: -pc.x, width: W, height: H, background: 'repeating-linear-gradient(180deg, transparent 0 22px, rgba(60,110,170,0.25) 22px 23px), #f4efe2' }}>
              <span className="font-['Permanent_Marker'] text-[17px] font-normal">{text}</span>
            </div>
          </motion.div>
        ))}
      </div>
      {!done && <p className="text-center text-[13px] text-[#a39a86]">🧩 {t('Drag the scraps into the frame')} ({placed.filter(Boolean).length}/3)</p>}
    </div>
  );
}

// ------------------------------------------------------------------ receipt under UV
function Receipt({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const c = ev.clue;
  const text = clueText(p, c, L);
  const ref = useRef<HTMLDivElement>(null);
  const [light, setLight] = useState<[number, number] | null>(null);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const [done, setDone] = useState(false);
  const fired = useRef(false);
  const r = useMemo(() => rngOf(seedOf(`rc:${ev.k}:${p.suspects.join()}`)), []);
  const store = 'p' in c ? p.places[c.p][L] : 'Nightfall Mart';
  const lines = useMemo(() => {
    const things = L === 'id' ? ['Kopi hitam', 'Roti bakar', 'Rokok', 'Air mineral', 'Korek api', 'Permen'] : ['Black coffee', 'Toast', 'Cigarettes', 'Water', 'Matches', 'Mints'];
    return Array.from({ length: 3 }, () => [things[Math.floor(r() * things.length)], `${(5 + Math.floor(r() * 40)) * 1000}`]);
  }, []);
  const move = (e: React.PointerEvent) => {
    const b = ref.current!.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    if (!light) sfx.hum();
    setLight([x, y]);
    if (done) return;
    const cx = Math.floor((x / b.width) * 8), cy = Math.floor((y / b.height) * 3);
    if (cx < 0 || cx > 7 || cy < 0 || cy > 2) return;
    setSeen((s) => {
      if (s.has(cy * 8 + cx)) return s;
      const n = new Set(s); n.add(cy * 8 + cx);
      if (n.size >= 17 && !fired.current) { fired.current = true; setDone(true); sfx.reveal(); setTimeout(onSolved, 500); }
      return n;
    });
  };
  const mask = done ? undefined : light ? `radial-gradient(circle 70px at ${light[0]}px ${light[1]}px, #000 35%, transparent 100%)` : 'linear-gradient(transparent, transparent)';
  return (
    <div className="space-y-3">
      <div className="relative mx-auto w-[290px] rounded-b-[2px] px-5 pb-6 pt-5 font-mono text-[12px] text-[#3a3a3a]" style={{ background: done ? '#f4f1ea' : '#2a2438', clipPath: 'polygon(0 0,100% 0,100% 97%,95% 100%,90% 97%,85% 100%,80% 97%,75% 100%,70% 97%,65% 100%,60% 97%,55% 100%,50% 97%,45% 100%,40% 97%,35% 100%,30% 97%,25% 100%,20% 97%,15% 100%,10% 97%,5% 100%,0 97%)', transition: 'background 0.8s' }}>
        <div style={{ opacity: done ? 1 : 0.35, color: done ? '#3a3a3a' : '#9b90b8' }}>
          <div className="text-center font-bold uppercase">{store}</div>
          <div className="text-center text-[10px]">#{String(4000 + ev.k * 37).padStart(6, '0')} · 23:{String(10 + ev.k * 7).slice(0, 2)}</div>
          <div className="my-2 border-t border-dashed border-current" />
          {lines.map(([a, b2], k) => <div key={k} className="flex justify-between"><span>{a}</span><span>{b2}</span></div>)}
          <div className="my-2 border-t border-dashed border-current" />
        </div>
        <div ref={ref} data-uv className="relative h-[92px] touch-none" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setLight(null)}>
          <div className="absolute inset-0 flex items-center text-center text-[15px] font-bold leading-snug" style={{ color: done ? '#5b2a86' : '#d9b3ff', textShadow: done ? 'none' : '0 0 8px #b46cff, 0 0 2px #fff', WebkitMaskImage: mask, maskImage: mask }}>{text}</div>
          {!done && light && <div className="pointer-events-none absolute h-[140px] w-[140px] rounded-full" style={{ left: light[0] - 70, top: light[1] - 70, background: 'radial-gradient(circle, rgba(160,90,255,0.35), transparent 70%)' }} />}
        </div>
      </div>
      {!done && <p className="text-center text-[13px] text-[#a39a86]">🔦 {t('Sweep the UV light over the bottom of the receipt')} ({Math.min(100, Math.round((seen.size / 17) * 100))}%)</p>}
    </div>
  );
}

// ------------------------------------------------------------------ voicemail tape
function Tape({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const text = clueText(p, ev.clue, L);
  const target = useMemo(() => 15 + (seedOf(`tp:${ev.k}:${p.suspects.join()}`) % 70), []);
  const [play, setPlay] = useState(false);
  const [v, setV] = useState(50);
  const [done, setDone] = useState(false);
  const [ph, setPh] = useState(0);
  const off = Math.min(1, Math.abs(v - target) / 40);
  const tuned = Math.abs(v - target) <= 3;
  useEffect(() => { if (!play || done) return; const iv = setInterval(() => setPh((x) => x + 1), 80); return () => clearInterval(iv); }, [play, done]);
  useEffect(() => { if (!play || !tuned || done) return; const to = setTimeout(() => { setDone(true); sfx.reveal(); setTimeout(onSolved, 400); }, 700); return () => clearTimeout(to); }, [play, tuned, done]);
  const wave = Array.from({ length: 60 }, (_, i) => {
    const clean = Math.sin(i * 0.5 + ph * 0.6) * 12 * (play ? 1 : 0.1);
    const noise = play ? (Math.sin(i * 7.3 + ph * 3.1) * 0.5 + Math.sin(i * 13.1 - ph * 2.3) * 0.5) * 26 * (done ? 0 : off) : 0;
    return `${i * 5},${30 + clean + noise}`;
  }).join(' ');
  return (
    <div className="space-y-3">
      <div className="mx-auto w-[300px] rounded-[10px] p-3" style={{ background: 'linear-gradient(180deg, #3a3530, #23201c)', boxShadow: '0 14px 26px -10px rgba(0,0,0,0.9)' }}>
        <div className="relative mx-auto h-[110px] w-[250px] rounded-[6px] bg-[#d8cbb0] p-2">
          <div className="h-5 rounded-[2px] bg-white/70 px-2 font-['Permanent_Marker'] text-[12px] text-[#7a1410]">{L === 'id' ? 'pesan suara · jangan dihapus' : 'voicemail · do not erase'}</div>
          <div className="mx-auto mt-2 flex h-[60px] w-[180px] items-center justify-around rounded-[30px] bg-[#1c1a17]">
            {[0, 1].map((k) => (
              <motion.svg key={k} viewBox="0 0 40 40" className="h-11 w-11" animate={{ rotate: play && !done ? 360 : 0 }} transition={{ repeat: play && !done ? Infinity : 0, duration: 1.6, ease: 'linear' }}>
                <circle cx="20" cy="20" r="18" fill="#3b2a1a" /><circle cx="20" cy="20" r="8" fill="#eee" />
                {[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} x="19" y="12" width="2" height="5" fill="#333" transform={`rotate(${a} 20 20)`} />)}
              </motion.svg>
            ))}
          </div>
        </div>
        <svg viewBox="0 0 300 60" className="mt-3 h-[60px] w-full rounded-[4px] bg-black"><polyline points={wave} fill="none" stroke={done ? '#7fd39b' : tuned ? '#c8ffc8' : '#e8c66a'} strokeWidth="1.6" /></svg>
        <div className="mt-2 flex items-center gap-2 text-[#efe6d2]">
          <button type="button" onClick={() => { sfx.tape(); setPlay(!play); }} className="h-10 w-10 shrink-0 rounded-full bg-[#c9302c] text-[16px]">{play ? '❚❚' : '▶'}</button>
          <div className="flex-1">
            <div className="flex justify-between text-[10px] uppercase tracking-[0.2em] opacity-70"><span>{t('Frequency')}</span><span>{(88 + v / 5).toFixed(1)} MHz</span></div>
            <input type="range" min={0} max={100} value={v} data-target={target} onChange={(e) => setV(Number(e.target.value))} className="w-full accent-[#e8c66a]" />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[300px] min-h-[3rem] rounded-[6px] bg-black/50 p-3 text-center text-[15px] italic text-[#efe6d2]" style={{ filter: play ? `blur(${done ? 0 : off * 6}px)` : 'blur(6px)', opacity: play ? 1 - off * 0.5 : 0.3 }}>“{play ? text : '…'}”</div>
      {!done && <p className="text-center text-[13px] text-[#a39a86]">📻 {play ? t('Tune the frequency until the static clears') : t('Press play')}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ undeveloped photo (shake it)
function Photo({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const c = ev.clue as Extract<Clue, { k: 'sp' } | { k: 'si' } | { k: 'pi' }>;
  const text = clueText(p, c, L);
  const [dev, setDev] = useState(0);
  const [x, setX] = useState(0);
  const last = useRef<number | null>(null);
  const sent = useRef(false);
  const move = (e: React.PointerEvent) => {
    if (last.current === null) return;
    const dx = e.clientX - last.current;
    last.current = e.clientX;
    setX((v) => Math.max(-70, Math.min(70, v + dx)));
    setDev((d) => {
      const n = Math.min(1, d + Math.abs(dx) / 1800);
      if (n >= 1 && !sent.current) { sent.current = true; sfx.shutter(); setTimeout(onSolved, 600); }
      return n;
    });
  };
  const who = 's' in c ? p.suspects[c.s] : null;
  const place = 'p' in c ? p.places[c.p][L] : null;
  const item = 'i' in c ? p.items[c.i][L] : null;
  return (
    <div className="space-y-3">
      <div className="flex justify-center py-2">
        <motion.div data-shake animate={{ x: dev >= 1 ? 0 : x, rotate: dev >= 1 ? -2 : x / 12 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }} onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); last.current = e.clientX; }} onPointerMove={move} onPointerUp={() => { last.current = null; setX(0); }} className="w-[230px] cursor-grab touch-none bg-[#f6f3ec] p-3 pb-12 shadow-[0_16px_30px_-10px_rgba(0,0,0,0.9)]">
          <div className="relative h-[200px] overflow-hidden" style={{ background: 'linear-gradient(180deg, #6d7f8c, #3b4a52 60%, #2a2f2a)' }}>
            {place && <div className="absolute left-2 top-2 rounded-[2px] bg-[#e8c66a] px-1.5 text-[11px] font-bold uppercase text-[#2a1d0c]">{place}</div>}
            {who && <div className="absolute bottom-0 left-1/2 -translate-x-1/2"><Avatar index={avatarFor(who)} size={110} ring={false} /></div>}
            {item && <div className="absolute bottom-3 right-3 rotate-[-8deg] rounded-[3px] bg-[#c9302c] px-2 py-0.5 text-[12px] font-bold text-white">{item}</div>}
            <div className="absolute inset-0" style={{ background: '#1a1410', opacity: 1 - dev, transition: 'opacity 0.15s' }} />
            <div className="absolute inset-0 mix-blend-multiply" style={{ background: '#c79a5a', opacity: 0.35 * (1 - dev * 0.6) }} />
          </div>
          <div className="absolute" />
          <div className="mt-2 text-center font-['Permanent_Marker'] text-[13px] leading-tight text-[#333]" style={{ opacity: dev >= 1 ? 1 : 0, transition: 'opacity 0.6s' }}>{text}</div>
        </motion.div>
      </div>
      {dev < 1 && (
        <>
          <div className="mx-auto h-2 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#e8c66a]" style={{ width: `${dev * 100}%` }} /></div>
          <p className="text-center text-[13px] text-[#a39a86]">↔ {t('Shake the photo to develop it')}</p>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ invisible ink
function Ink({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const text = clueText(p, ev.clue, L);
  const [heat, setHeat] = useState(0);
  const [hold, setHold] = useState(false);
  const fired = useRef(false);
  const done = heat >= 1;
  useEffect(() => {
    if (done) return;
    const iv = setInterval(() => setHeat((h) => {
      const n = Math.max(0, Math.min(1, h + (hold ? 0.035 : -0.008)));
      if (n >= 1 && !fired.current) { fired.current = true; sfx.reveal(); setTimeout(onSolved, 500); }
      return n;
    }), 60);
    return () => clearInterval(iv);
  }, [hold, done]);
  return (
    <div className="space-y-3">
      <div className="relative mx-auto w-[300px] rounded-[2px] p-5 font-serif text-[#2a1d0c]" style={{ background: `linear-gradient(180deg, #f3ead2, #e6d7b0)`, boxShadow: '0 14px 26px -10px rgba(0,0,0,0.9)' }}>
        <div className="text-[13px] italic leading-relaxed opacity-80">
          {L === 'id' ? 'Sahabatku, cuaca di sini cerah. Kebunku penuh bunga dan kucingku makin gendut. Sampaikan salamku untuk semua.' : 'Dear friend, the weather here is lovely. My garden is full of flowers and the cat grows fatter by the day. Love to all.'}
        </div>
        <div className="mt-3 min-h-[3rem] text-[16px] font-bold leading-snug" style={{ color: `rgba(120,62,16,${heat})`, textShadow: heat > 0.6 ? '0 0 1px rgba(90,40,0,0.5)' : 'none' }}>{text}</div>
        <div className="mt-2 text-right text-[12px] italic opacity-70">— X</div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 rounded-b-[2px]" style={{ background: `radial-gradient(60% 80% at 50% 120%, rgba(255,150,40,${hold ? 0.35 : 0}), transparent)`, transition: 'background 0.3s' }} />
      </div>
      {!done && (
        <div className="flex flex-col items-center gap-2">
          <motion.div className="text-[30px]" animate={{ scale: hold ? [1, 1.15, 1] : 1 }} transition={{ repeat: hold ? Infinity : 0, duration: 0.4 }}>🕯️</motion.div>
          <button type="button" data-hold onPointerDown={() => { sfx.flame(); setHold(true); }} onPointerUp={() => setHold(false)} onPointerLeave={() => setHold(false)} className="w-full max-w-[300px] select-none rounded-[6px] py-3 font-['Anton'] uppercase tracking-wide text-[#2a1d0c]" style={{ background: `linear-gradient(90deg, #e8a13a ${heat * 100}%, #cfad70 ${heat * 100}%)`, touchAction: 'none' }}>🔥 {t('Hold it over the candle')}</button>
          <p className="text-center text-[12px] text-[#a39a86]">{t('Lemon juice turns brown when it gets warm…')}</p>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ witness interview
function Witness({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const c = ev.clue;
  const w = witnessOf(p, ev.k);
  const text = clueText(p, c, L);
  const topic: 'where' | 'what' | 'who' = 'p' in c || c.k === 'orSP' ? 'where' : 'i' in c ? 'what' : 'who';
  const qs = useMemo(() => {
    const q = [
      { k: 'who' as const, q: L === 'id' ? 'Kamu lihat siapa saja malam itu?' : 'Who did you see that night?' },
      { k: 'where' as const, q: L === 'id' ? 'Ada yang aneh soal tempat-tempat di sekitar sini?' : 'Anything odd about where people were?' },
      { k: 'what' as const, q: L === 'id' ? 'Ada yang bawa barang mencurigakan?' : 'Was anyone carrying something?' }
    ];
    const r = seedOf(`wq:${ev.k}`);
    return [q[r % 3], q[(r + 1) % 3], q[(r + 2) % 3]];
  }, []);
  const filler = L === 'id' ? ['Hmm… aku nggak terlalu merhatiin.', 'Wah, yang itu aku kurang tahu, Detektif.'] : ["Hmm… I wasn't really paying attention.", "Can't help you there, detective."];
  const [log, setLog] = useState<{ me: boolean; text: string }[]>([{ me: false, text: L === 'id' ? 'Aku nggak mau terlibat masalah… tapi silakan tanya.' : "I don't want any trouble… but go on, ask." }]);
  const [asked, setAsked] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [done, setDone] = useState(false);
  const ask = (q: { k: string; q: string }) => {
    if (typing || done) return;
    sfx.type();
    setAsked((a) => [...a, q.k]);
    setLog((l) => [...l, { me: true, text: q.q }]);
    setTyping(true);
    const hit = q.k === topic || asked.length >= 2;
    setTimeout(() => {
      setTyping(false);
      sfx.pop();
      setLog((l) => [...l, { me: false, text: hit ? (L === 'id' ? `Oh, itu! Aku yakin satu hal: ${text}` : `Oh, that! I'm sure of one thing: ${text}`) : filler[asked.length % 2] }]);
      if (hit) { setDone(true); setTimeout(onSolved, 700); }
    }, 1000);
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-[8px] bg-black/50 p-3 text-[#efe6d2]">
        <motion.div animate={{ y: typing ? [0, -3, 0] : 0 }} transition={{ repeat: typing ? Infinity : 0, duration: 0.5 }}><Avatar index={avatarFor(w.en)} size={52} ring={false} /></motion.div>
        <div><div className="text-[11px] uppercase tracking-[0.2em] opacity-60">{t('Witness')}</div><div className="text-[15px] font-bold">{w[L]}</div></div>
      </div>
      <div className="min-h-[9rem] space-y-2 rounded-[8px] p-3" style={{ background: 'linear-gradient(180deg, #f1e6cc, #e2d2ae)' }}>
        {log.map((m, k) => (
          <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`max-w-[85%] rounded-[8px] px-3 py-2 text-[14px] ${m.me ? 'ml-auto bg-[#2a1d0c] text-[#e8c66a]' : 'bg-white text-[#2a1d0c]'}`}>{m.text}</motion.div>
        ))}
        {typing && <div className="flex gap-1 pl-2">{[0, 1, 2].map((k) => <motion.span key={k} className="h-2 w-2 rounded-full bg-[#8a7a5a]" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: k * 0.15 }} />)}</div>}
      </div>
      {!done && (
        <div className="space-y-1.5">
          {qs.filter((q) => !asked.includes(q.k)).map((q) => (
            <button key={q.k} type="button" data-ask disabled={typing} onClick={() => ask(q)} className="block w-full rounded-[8px] bg-white/10 px-3 py-2.5 text-left text-[14px] text-[#efe6d2] disabled:opacity-40">💬 {q.q}</button>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ footprint
const TREADS = ['lines', 'dots', 'grid', 'chevron', 'waves'] as const;
function Sole({ tread, w = 70, color = '#d8cbb0', id }: { tread: number; w?: number; color?: string; id: string }) {
  const kind = TREADS[tread % TREADS.length];
  return (
    <svg viewBox="0 0 60 140" width={w} height={(w * 140) / 60}>
      <defs>
        <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
          {kind === 'lines' && <rect width="10" height="4" fill={color} />}
          {kind === 'dots' && <circle cx="5" cy="5" r="2.6" fill={color} />}
          {kind === 'grid' && <path d="M0 0H10V10H0Z" fill="none" stroke={color} strokeWidth="2.4" />}
          {kind === 'chevron' && <path d="M0 8 L5 2 L10 8" fill="none" stroke={color} strokeWidth="2.4" />}
          {kind === 'waves' && <path d="M0 5 Q2.5 0 5 5 T10 5" fill="none" stroke={color} strokeWidth="2.4" />}
        </pattern>
        <clipPath id={`${id}c`}><path d="M30 2 C50 2 56 25 54 50 C52 70 46 80 46 92 C46 110 52 138 30 138 C10 138 14 110 14 94 C14 80 6 70 6 48 C6 22 12 2 30 2 Z" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}><rect width="60" height="140" fill={`url(#${id})`} /><rect y="84" width="60" height="5" fill="rgba(0,0,0,0.7)" /></g>
    </svg>
  );
}
function Shoe({ p, ev, L, onSolved }: { p: Puzzle; ev: Evidence; L: Lang; onSolved: () => void }) {
  const c = ev.clue as Extract<Clue, { k: 'sp' }>;
  const off = seedOf(`sh:${p.suspects.join()}`) % 5;
  const treadOf = (s: number) => (s + off) % 5;
  const [tried, setTried] = useState<number[]>([]);
  const [hit, setHit] = useState<number | null>(null);
  const [shake, setShake] = useState(0);
  const pick = (s: number) => {
    if (hit !== null) return;
    if (s === c.s) { setHit(s); sfx.stamp(); setTimeout(sfx.match, 250); setTimeout(onSolved, 900); }
    else { sfx.nomatch(); setTried((t2) => [...t2, s]); setShake((x) => x + 1); }
  };
  return (
    <div className="space-y-3">
      <div className="relative mx-auto flex h-[230px] w-[300px] items-center justify-center overflow-hidden rounded-[8px]" style={{ background: 'radial-gradient(70% 60% at 50% 50%, #5a4632, #2c2118)' }}>
        <div className="absolute left-2 top-2 rounded-[2px] bg-[#e8c66a] px-1.5 text-[11px] font-bold uppercase text-[#2a1d0c]">{p.places[c.p][L]}</div>
        <div style={{ filter: 'blur(0.6px)', opacity: 0.85 }}><Sole tread={treadOf(c.s)} w={80} color="#1b140d" id={`print${ev.k}`} /></div>
        <AnimatePresence>
          {hit !== null && (
            <motion.div className="absolute" initial={{ y: -200, opacity: 0, rotate: 20 }} animate={{ y: 0, opacity: 0.8, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 15 }}>
              <Sole tread={treadOf(hit)} w={80} color="#7fd39b" id={`over${ev.k}`} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <motion.div className="grid grid-cols-3 gap-2 sm:grid-cols-5" animate={{ x: shake ? [0, -8, 8, -4, 0] : 0 }} key={shake}>
        {p.suspects.map((s, k) => {
          const bad = tried.includes(k);
          return (
            <button key={s} type="button" data-shoe={k} disabled={bad || hit !== null} onClick={() => pick(k)} className="flex flex-col items-center rounded-[8px] bg-black/50 p-2 text-[#efe6d2] disabled:opacity-40" style={{ boxShadow: hit === k ? 'inset 0 0 0 2px #4fb37a' : bad ? 'inset 0 0 0 2px #d6453c' : 'none' }}>
              <Sole tread={treadOf(k)} w={26} id={`s${ev.k}-${k}`} />
              <span className="mt-1 text-[12px]">{s}</span>
              {bad && <span className="text-[10px] uppercase text-[#ff7a6a]">{t("Doesn't fit")}</span>}
            </button>
          );
        })}
      </motion.div>
      {hit === null && <p className="text-center text-[13px] text-[#a39a86]">👟 {t("Compare the print with each suspect's shoes")}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ the dispatcher
export function EvidenceModal({ p, ev, L, found, onFound, onClose }: { p: Puzzle; ev: Evidence; L: Lang; found: boolean; onFound: () => void; onClose: () => void }) {
  const [solved, setSolved] = useState(found);
  const [already] = useState(found); // re-opening filed evidence shows just the clue
  const solve = () => { if (!solved) { setSolved(true); onFound(); setTimeout(sfx.success, 250); setTimeout(sfx.stamp, 700); } };
  const props = { p, ev, L, onSolved: solve };
  return (
    <Shell kind={ev.kind} title={ev.title} icon={EVIDENCE_ICON[ev.kind]} onClose={onClose} solved={solved} clue={clueText(p, ev.clue, L)}>
      {already ? null : ev.kind === 'cctv' ? <Cctv {...props} /> : ev.kind === 'phone' ? <Phone {...props} /> : ev.kind === 'prints' ? <Prints {...props} /> : ev.kind === 'file' ? <Report {...props} /> : ev.kind === 'note' ? <Note {...props} /> : ev.kind === 'receipt' ? <Receipt {...props} /> : ev.kind === 'tape' ? <Tape {...props} /> : ev.kind === 'photo' ? <Photo {...props} /> : ev.kind === 'ink' ? <Ink {...props} /> : ev.kind === 'witness' ? <Witness {...props} /> : <Shoe {...props} />}
    </Shell>
  );
}

/** The board of evidence cards: sealed until worked, then marked filed. */
export function EvidenceBoard({ list, found, onOpen }: { list: Evidence[]; found: number[]; onOpen: (k: number) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {list.map((e, i) => {
        const got = found.includes(e.k);
        return (
          <motion.button key={e.k} type="button" initial={{ y: 16, opacity: 0, rotate: (i % 3) - 1 }} animate={{ y: 0, opacity: 1, rotate: got ? 0 : (i % 3) - 1 }} transition={{ delay: i * 0.04 }} whileHover={{ y: -3 }} whileTap={{ scale: 0.95 }} onClick={() => { sfx.click(); onOpen(e.k); }} className="relative overflow-hidden rounded-[6px] p-3 text-left text-[#2a1d0c]" style={{ background: got ? 'linear-gradient(180deg, #e9e0c8, #d8c9a3)' : 'linear-gradient(180deg, #e2c48a, #cfad70)', boxShadow: got ? 'inset 0 0 0 2px #4fb37a' : '0 8px 16px -8px rgba(0,0,0,0.9)' }}>
            {!got && <motion.span className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-white/30" initial={{ x: '-150%' }} animate={{ x: '400%' }} transition={{ repeat: Infinity, duration: 2.2, repeatDelay: 7 + (i % 4) * 1.5, ease: [0.4, 0, 0.2, 1] }} />}
            <div className="text-[28px] leading-none">{EVIDENCE_ICON[e.kind]}</div>
            <div className="mt-1.5 line-clamp-2 text-[12px] font-bold leading-tight">{e.title}</div>
            <div className="mt-1 text-[10px] uppercase tracking-[0.15em]" style={{ color: got ? '#1f6a42' : '#7a1410' }}>{got ? `✓ ${t('Filed')}` : t('Sealed')}</div>
          </motion.button>
        );
      })}
    </div>
  );
}

export { PAPER };
