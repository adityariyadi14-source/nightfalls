import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* Small skill checks that stand between a player and their special ability. Each calls onDone once. */

function Frame({ title, color, hint, children }: { title: string; color: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="border bg-black p-3 font-mono" style={{ borderColor: color + '88', color }}>
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.25em]">{t(title)}</div>
      {children}
      <p className="mt-2 text-[11px] opacity-70">{t(hint)}</p>
    </div>
  );
}

/** Godfather: press and hold, release when the wax is in the gold zone. */
export function WaxSeal({ onDone }: { onDone: () => void }) {
  const [hold, setHold] = useState(false);
  const [v, setV] = useState(0);
  const [done, setDone] = useState(false);
  const raf = useRef(0);
  useEffect(() => {
    if (!hold || done) return;
    const start = performance.now();
    const tick = (now: number) => {
      setV(((now - start) / 1900) % 1);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [hold, done]);
  const release = () => {
    setHold(false);
    if (v > 0.55 && v < 0.85) {
      setDone(true);
      sfx.stamp();
      setTimeout(onDone, 600);
    } else {
      sfx.error();
      setV(0);
    }
  };
  return (
    <Frame title="Seal the contract" color="#e6cc80" hint="Hold the button and let go while the wax is in the gold band.">
      <div className="relative h-4 w-full overflow-hidden border border-[#e6cc80]/40">
        <div className="absolute inset-y-0 bg-[#e6cc80]/30" style={{ left: '55%', width: '30%' }} />
        <div className="absolute inset-y-0 left-0 bg-[#a3000f]" style={{ width: `${v * 100}%` }} />
      </div>
      <div className="mt-3 flex justify-center">
        <motion.button
          type="button"
          disabled={done}
          onPointerDown={() => setHold(true)}
          onPointerUp={release}
          onPointerLeave={() => hold && release()}
          animate={done ? { scale: [1.3, 1], rotate: -8 } : { scale: hold ? 0.94 : 1 }}
          className="flex h-20 w-20 select-none items-center justify-center rounded-full border-4 text-[11px] font-bold uppercase"
          style={{ borderColor: '#a3000f', background: done ? '#a3000f' : '#3a0006', color: '#e6cc80', touchAction: 'none' }}
        >
          {done ? '✦' : t('Hold')}
        </motion.button>
      </div>
    </Frame>
  );
}

/** Janitor: rub every stain away. */
export function Scrub({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(() => new Set(Array.from({ length: 10 }, (_, i) => i)));
  const [down, setDown] = useState(false);
  const spots = useMemo(() => Array.from({ length: 10 }, (_, i) => ({ x: 8 + ((i * 37) % 84), y: 10 + ((i * 53) % 70), r: 14 + (i % 3) * 5 })), []);
  const wipe = (i: number) => {
    if (!left.has(i)) return;
    const next = new Set(left);
    next.delete(i);
    setLeft(next);
    sfx.hover();
    if (!next.size) {
      sfx.select();
      setTimeout(onDone, 400);
    }
  };
  return (
    <Frame title="Scrub the scene" color="#9aa7b0" hint="Drag your finger over every stain until the floor is clean.">
      <div className="relative h-40 w-full touch-none select-none overflow-hidden border border-[#9aa7b0]/40 bg-[#14110f]" onPointerDown={() => setDown(true)} onPointerUp={() => setDown(false)} onPointerLeave={() => setDown(false)}>
        {spots.map((s, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.r * 2, height: s.r * 2, marginLeft: -s.r, marginTop: -s.r, background: 'radial-gradient(circle, #7a0010, #3a0006 70%, transparent 72%)' }}
            animate={{ opacity: left.has(i) ? 1 : 0, scale: left.has(i) ? 1 : 0.4 }}
            onPointerEnter={() => down && wipe(i)}
            onPointerDown={() => wipe(i)}
          />
        ))}
        <div className="absolute bottom-1 right-2 text-[10px]">{t('{n} left', { n: left.size })}</div>
      </div>
    </Frame>
  );
}

/** Doctor: shock when the line spikes, twice. */
export function Defib({ onDone }: { onDone: () => void }) {
  const [x, setX] = useState(0);
  const [hits, setHits] = useState(0);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (hits >= 2) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setX(((now - start) / 1600) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hits]);
  const spike = (p: number) => (p > 0.4 && p < 0.63);
  const shock = () => {
    setFlash(true);
    setTimeout(() => setFlash(false), 150);
    if (spike(x)) {
      sfx.gunCock();
      const h = hits + 1;
      setHits(h);
      if (h >= 2) setTimeout(onDone, 500);
    } else {
      sfx.error(); // a miss costs nothing: try again
    }
  };
  return (
    <Frame title="Defibrillator" color="#78ec96" hint="Press SHOCK when the dot is inside the green band. Do it twice.">
      <div className="relative h-20 w-full overflow-hidden border border-[#78ec96]/40 bg-[#020806]">
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path d="M0 22 L44 22 L47 22 L49 6 L52 36 L55 22 L100 22" stroke="#78ec96" strokeWidth={0.8} fill="none" />
          <rect x={40} y={0} width={23} height={40} fill="#78ec96" opacity={0.14} />
          <circle cx={x * 100} cy={22} r={1.6} fill="#fff" />
        </svg>
        {flash && <div className="absolute inset-0 bg-white/60" />}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[11px]">{t('{n} of 2', { n: hits })}</span>
        <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={shock} disabled={hits >= 2} className="border-2 border-[#78ec96] px-5 py-2 text-[13px] font-bold uppercase tracking-[0.2em]">{t('Shock')}</motion.button>
      </div>
    </Frame>
  );
}

/** Detective: turn the focus until the picture is sharp, and hold it there. */
export function Focus({ onDone, seed }: { onDone: () => void; seed: string }) {
  const target = useMemo(() => {
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return 15 + (h % 70);
  }, [seed]);
  const [v, setV] = useState(50);
  const [held, setHeld] = useState(0);
  const [done, setDone] = useState(false);
  const blur = Math.min(10, Math.abs(v - target) / 3);
  const sharp = Math.abs(v - target) <= 8;
  useEffect(() => {
    if (!sharp || done) return setHeld(0);
    const iv = setInterval(() => setHeld((h) => {
      if (h + 1 >= 6) {
        clearInterval(iv);
        setDone(true);
        sfx.scan();
        setTimeout(onDone, 400);
      }
      return h + 1;
    }), 100);
    return () => clearInterval(iv);
  }, [sharp, done]);
  return (
    <Frame title="Binoculars" color="#8cc8ec" hint="Slide until the window is sharp, then let go for a moment.">
      <div className="relative mx-auto h-28 w-full overflow-hidden rounded-[50%/40%] border-2 border-[#8cc8ec]/50 bg-[#05080c]">
        <div className="absolute inset-0 flex items-center justify-center" style={{ filter: `blur(${blur}px)` }}>
          <div className="relative h-16 w-24 border-2 border-[#ffd27a] bg-[#2a2016]">
            <div className="absolute inset-x-0 top-1/2 h-px bg-[#ffd27a]" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-[#ffd27a]" />
            <div className="absolute bottom-1 left-3 h-7 w-3 rounded-t-full bg-black" />
          </div>
        </div>
        <div className="absolute bottom-0 left-0 h-1 bg-[#8cc8ec]" style={{ width: `${(held / 6) * 100}%` }} />
      </div>
      <input type="range" min={0} max={100} value={v} disabled={done} onChange={(e) => setV(Number(e.target.value))} className="mt-3 w-full accent-[#8cc8ec]" aria-label={t('Focus')} />
    </Frame>
  );
}

/** Security Guard: join each wire to the plug of the same colour. */
export function Wires({ onDone, seed }: { onDone: () => void; seed: string }) {
  const colors = ['#ff2b3d', '#ffd27a', '#4dff9a', '#8cc8ec'];
  const right = useMemo(() => {
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const a = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }, [seed]);
  const [pick, setPick] = useState<number | null>(null);
  const [joined, setJoined] = useState<number[]>([]);
  const plug = (slot: number) => {
    if (pick === null) return;
    if (right[slot] === pick) {
      sfx.select();
      const next = [...joined, pick];
      setJoined(next);
      if (next.length === 4) setTimeout(onDone, 400);
    } else sfx.error();
    setPick(null);
  };
  return (
    <Frame title="Patch the network" color="#9ef0c6" hint="Tap a wire on the left, then the plug with the same colour on the right.">
      <div className="relative flex h-40 justify-between">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {joined.map((c) => <line key={c} x1={8} y1={12 + c * 25} x2={92} y2={12 + right.indexOf(c) * 25} stroke={colors[c]} strokeWidth={1.6} />)}
        </svg>
        <div className="flex flex-col justify-between">
          {colors.map((c, i) => (
            <button key={i} type="button" disabled={joined.includes(i)} onClick={() => setPick(i)} className="h-7 w-10 border-2" style={{ background: c, borderColor: pick === i ? '#fff' : c, opacity: joined.includes(i) ? 0.4 : 1 }} aria-label={t('wire')} />
          ))}
        </div>
        <div className="flex flex-col justify-between">
          {right.map((c, slot) => (
            <button key={slot} type="button" disabled={joined.includes(c)} onClick={() => plug(slot)} className="h-7 w-10 border-2 bg-black" style={{ borderColor: colors[c], opacity: joined.includes(c) ? 0.4 : 1 }} aria-label={t('plug')} />
          ))}
        </div>
      </div>
    </Frame>
  );
}

/** Oracle: four stars light up in turn with their number; tap them 1, 2, 3, 4. A wrong tap only shakes. */
const STAR_SPOTS = [{ x: 14, y: 22 }, { x: 40, y: 14 }, { x: 70, y: 20 }, { x: 88, y: 50 }, { x: 64, y: 78 }, { x: 34, y: 74 }, { x: 12, y: 60 }];
export function Constellation({ onDone, seed }: { onDone: () => void; seed: string }) {
  const order = useMemo(() => {
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const idx = STAR_SPOTS.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx.slice(0, 4);
  }, [seed]);
  const [show, setShow] = useState(-1);
  const [step, setStep] = useState(0);
  const [demo, setDemo] = useState(0);
  const [shake, setShake] = useState(0);
  useEffect(() => {
    let i = 0;
    const iv = setInterval(() => {
      setShow(i < order.length ? i : -1);
      if (i++ >= order.length) clearInterval(iv);
    }, 750);
    return () => clearInterval(iv);
  }, [demo]);
  const watching = show !== -1;
  const tap = (spot: number) => {
    if (watching || step >= order.length) return;
    if (order[step] === spot) {
      sfx.select();
      if (step + 1 === order.length) { sfx.oracle(); setStep(order.length); setTimeout(onDone, 500); } else setStep(step + 1);
    } else { sfx.error(); setShake((x) => x + 1); }
  };
  const lit = order.slice(0, step);
  return (
    <Frame title="Read the stars" color="#b18cff" hint="Tap the numbered stars in order: 1, 2, 3, 4. Missed the show? Tap “Show again”.">
      <motion.div key={shake} animate={shake ? { x: [0, -6, 6, -3, 0] } : {}} transition={{ duration: 0.3 }} className="relative h-48 w-full overflow-hidden border border-[#b18cff]/40 bg-[#07031a]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          {lit.slice(1).map((sp, k) => <line key={k} x1={STAR_SPOTS[lit[k]].x} y1={STAR_SPOTS[lit[k]].y} x2={STAR_SPOTS[sp].x} y2={STAR_SPOTS[sp].y} stroke="#b18cff" strokeWidth={0.8} />)}
        </svg>
        {STAR_SPOTS.map((sp, i) => {
          const n = order.indexOf(i);
          const on = (watching && order[show] === i) || lit.includes(i);
          const next = !watching && order[step] === i;
          return (
            <motion.button key={i} type="button" onClick={() => tap(i)} className="absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `${sp.x}%`, top: `${sp.y}%` }} aria-label={t('star')}>
              <motion.span className="block h-4 w-4 rounded-full bg-[#e8dcff]" animate={{ scale: on ? 1.9 : next ? [1, 1.25, 1] : 1, boxShadow: on ? '0 0 18px #b18cff' : '0 0 5px #b18cff' }} transition={next ? { repeat: Infinity, duration: 1 } : { duration: 0.2 }} />
              {/* the number shows during the show, and stays faintly on the stars still to tap */}
              {n >= 0 && <span className="absolute -right-0.5 -top-0.5 rounded-full px-1 text-[11px] font-bold" style={{ background: '#b18cff', color: '#07031a', opacity: watching ? (order[show] === i || n < show ? 1 : 0) : lit.includes(i) ? 0.35 : 0.85 }}>{n + 1}</span>}
            </motion.button>
          );
        })}
        <div className="absolute bottom-1 right-2 text-[10px]">{watching ? t('watch…') : t('{a}/{b}', { a: step, b: order.length })}</div>
      </motion.div>
      {!watching && step < order.length && <button type="button" onClick={() => { sfx.click(); setStep(0); setDemo((d) => d + 1); }} className="mt-2 text-[11px] underline underline-offset-4">{t('Show again')}</button>}
    </Frame>
  );
}

/** Lightkeeper: turn the lens until the beam points at the target, then fire. */
export function Lens({ onDone, seed }: { onDone: () => void; seed: string }) {
  const target = useMemo(() => {
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return -60 + (h % 120);
  }, [seed]);
  const [angle, setAngle] = useState(0);
  const [done, setDone] = useState(false);
  const close = Math.abs(angle - target) <= 12;
  const fire = () => {
    if (close) {
      setDone(true);
      sfx.oracle();
      setTimeout(onDone, 600);
    } else sfx.error();
  };
  const rad = (a: number) => ((a - 90) * Math.PI) / 180;
  return (
    <Frame title="Aim the lighthouse" color="#ffe9a8" hint="Turn the lens until the beam hits the marker, then light it.">
      <div className="relative h-40 w-full overflow-hidden border border-[#ffe9a8]/40 bg-[#05070c]">
        <svg viewBox="0 0 100 60" className="absolute inset-0 h-full w-full">
          <circle cx={50 + Math.cos(rad(target)) * 45} cy={56 + Math.sin(rad(target)) * 45} r={3} fill="none" stroke="#ff2b3d" strokeWidth={0.8} />
          <motion.path d={`M50 56 L${50 + Math.cos(rad(angle - 6)) * 60} ${56 + Math.sin(rad(angle - 6)) * 60} L${50 + Math.cos(rad(angle + 6)) * 60} ${56 + Math.sin(rad(angle + 6)) * 60} Z`} fill="#ffe9a8" opacity={done ? 0.8 : close ? 0.45 : 0.2} />
          <rect x={46} y={50} width={8} height={10} fill="#3a3436" />
          <circle cx={50} cy={51} r={2.5} fill="#ffe9a8" />
        </svg>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input type="range" min={-70} max={70} value={angle} disabled={done} onChange={(e) => setAngle(Number(e.target.value))} className="flex-1 accent-[#ffe9a8]" aria-label={t('Lens')} />
        <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={fire} disabled={done} className="border-2 border-[#ffe9a8] px-3 py-1.5 text-[12px] font-bold uppercase tracking-[0.2em]">{t('Light')}</motion.button>
      </div>
    </Frame>
  );
}

/** Locksmith: four pins bob up and down; tap SET when the current pin crosses the line. */
export function Lockpick({ onDone }: { onDone: () => void }) {
  const [pin, setPin] = useState(0);
  const [y, setY] = useState(0);
  useEffect(() => {
    if (pin >= 4) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setY((Math.sin(((now - start) / (1300 - pin * 100)) * Math.PI) + 1) / 2);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pin]);
  const set = () => {
    if (y > 0.3 && y < 0.7) {
      sfx.lock();
      const next = pin + 1;
      setPin(next);
      if (next >= 4) setTimeout(onDone, 400);
    } else {
      sfx.error(); // a miss only fails this try: the set pins stay
    }
  };
  return (
    <Frame title="Pick the lock" color="#c9a36b" hint="Tap SET when the moving pin is near the line. Four pins.">
      <div className="relative flex h-32 items-end justify-center gap-4 border border-[#c9a36b]/40 bg-[#0f0b07] px-4 pb-3">
        <div className="absolute inset-x-0 top-1/2 h-px bg-[#c9a36b]" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="relative h-full w-6">
            <div className="absolute inset-x-0 rounded-t-sm" style={{ bottom: 0, height: i < pin ? '50%' : i === pin ? `${20 + y * 60}%` : '20%', background: i < pin ? '#c9a36b' : '#6a5536' }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[11px]">{t('{n} of 4 pins', { n: pin })}</span>
        <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={set} disabled={pin >= 4} className="border-2 border-[#c9a36b] px-5 py-2 text-[13px] font-bold uppercase tracking-[0.2em]">{t('Set')}</motion.button>
      </div>
    </Frame>
  );
}

/** Mafia: cut letters out of newspapers and spell the threat in order. */
export function RansomNote({ onDone, seed }: { onDone: () => void; seed: string }) {
  const word = t('QUIET').toUpperCase();
  const tiles = useMemo(() => {
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const letters = [...word, ...'XKRZ'].map((c, i) => ({ c, i, rot: ((h >> i) % 21) - 10, bg: ['#e8e2c9', '#f4d7d7', '#d7e6f4', '#f4efc9'][(h + i) % 4] }));
    for (let i = letters.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [letters[i], letters[j]] = [letters[j], letters[i]]; }
    return letters;
  }, [seed, word]);
  const [used, setUsed] = useState<number[]>([]);
  const progress = used.length;
  const tap = (k: number) => {
    const tile = tiles[k];
    if (used.includes(k)) return;
    if (tile.c === word[progress]) {
      sfx.select();
      const next = [...used, k];
      setUsed(next);
      if (next.length === word.length) {
        sfx.stamp();
        setTimeout(onDone, 500);
      }
    } else {
      sfx.error(); // wrong letter: nothing lost, pick another
    }
  };
  return (
    <Frame title="Write the threat" color="#e8e2c9" hint="Tap the letters to spell the word shown, in order.">
      <div className="mb-2 flex min-h-[2.5rem] items-center gap-1 border border-[#e8e2c9]/30 bg-[#1a1712] px-2">
        {used.map((k) => <span key={k} className="px-1.5 py-0.5 font-serif text-xl font-black text-black" style={{ background: tiles[k].bg, transform: `rotate(${tiles[k].rot}deg)` }}>{tiles[k].c}</span>)}
        <span className="ml-auto font-sans text-[15px] font-bold tracking-[0.25em]"><span className="opacity-40">{word.slice(0, progress)}</span>{word.slice(progress)}</span>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {tiles.map((tile, k) => (
          <motion.button key={k} type="button" whileTap={{ scale: 0.9 }} onClick={() => tap(k)} disabled={used.includes(k)} className="h-11 w-10 font-serif text-2xl font-black text-black disabled:opacity-20" style={{ background: tile.bg, transform: `rotate(${tile.rot}deg)` }}>
            {tile.c}
          </motion.button>
        ))}
      </div>
    </Frame>
  );
}

/** Sheriff: keep the lamp on the suspect's face. Tap the face five times as it squirms. */
export function Spotlight({ onDone }: { onDone: () => void }) {
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [hits, setHits] = useState(0);
  useEffect(() => {
    if (hits >= 5) return;
    const iv = setInterval(() => setPos({ x: 20 + Math.random() * 60, y: 25 + Math.random() * 50 }), 1300 - hits * 60);
    return () => clearInterval(iv);
  }, [hits]);
  const hit = () => {
    sfx.click();
    const n = hits + 1;
    setHits(n);
    if (n >= 5) {
      sfx.gunCock();
      setTimeout(onDone, 400);
    }
  };
  return (
    <Frame title="Under the lamp" color="#ec9f68" hint="Tap the suspect’s face five times. They will not keep still.">
      <div className="relative h-40 w-full overflow-hidden border border-[#ec9f68]/40 bg-black">
        <motion.div className="pointer-events-none absolute h-28 w-28 rounded-full" animate={{ left: `${pos.x}%`, top: `${pos.y}%` }} transition={{ type: 'spring', stiffness: 120, damping: 14 }} style={{ x: '-50%', y: '-50%', background: 'radial-gradient(circle, rgba(255,230,170,0.35), transparent 70%)' }} />
        <motion.button type="button" onClick={hit} disabled={hits >= 5} className="absolute flex h-16 w-16 items-center justify-center text-4xl" animate={{ left: `${pos.x}%`, top: `${pos.y}%` }} transition={{ type: 'spring', stiffness: 160, damping: 12 }} style={{ x: '-50%', y: '-50%' }} aria-label={t('suspect')}>
          😰
        </motion.button>
        <div className="absolute bottom-1 right-2 text-[10px]">{t('{n} of 5', { n: hits })}</div>
      </div>
    </Frame>
  );
}

/** Security Guard: flip the alarm breakers in the order on the panel. A wrong switch resets them all. */
export function Breakers({ onDone, seed }: { onDone: () => void; seed: string }) {
  const order = useMemo(() => {
    let h = 7;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const o = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [o[i], o[j]] = [o[j], o[i]]; }
    return o;
  }, [seed]);
  const [on, setOn] = useState<number[]>([]);
  const [shake, setShake] = useState(0);
  const flip = (i: number) => {
    if (on.includes(i) || on.length === 4) return;
    if (order[on.length] === i) {
      sfx.lock();
      const next = [...on, i];
      setOn(next);
      if (next.length === 4) {
        sfx.scan();
        setTimeout(onDone, 600);
      }
    } else {
      sfx.error(); // a wrong switch just shakes: the ones already up stay up
      setShake((s) => s + 1);
    }
  };
  const armed = on.length === 4;
  return (
    <Frame title="Arm the alarm" color="#ff4d5e" hint="Flip the breakers in the order shown on the panel.">
      <div className="mb-3 flex items-center justify-center gap-2 font-mono text-[12px] uppercase tracking-[0.2em]">
        <span className="opacity-60">{t('sequence')}</span>
        {order.map((n, i) => <span key={i} className={`border px-2 py-0.5 font-bold ${i < on.length ? 'border-[#ff4d5e] bg-[#ff4d5e] text-black' : 'border-[#ff4d5e]/50'}`}>{n + 1}</span>)}
      </div>
      <motion.div key={shake} className="flex justify-center gap-3" animate={shake ? { x: [0, -6, 6, -3, 0] } : {}} transition={{ duration: 0.3 }}>
        {[0, 1, 2, 3].map((i) => {
          const up = on.includes(i);
          return (
            <button key={i} type="button" onClick={() => flip(i)} className="flex flex-col items-center gap-1" aria-label={t('breaker {n}', { n: i + 1 })}>
              <div className="relative h-20 w-11 border-2 border-[#555] bg-[#111]">
                <motion.div className="absolute left-1 right-1 h-8" animate={{ top: up ? 4 : 40, background: up ? '#ff4d5e' : '#3a3a42' }} transition={{ type: 'spring', stiffness: 500, damping: 24 }} style={{ boxShadow: up ? '0 0 12px #ff4d5e' : undefined }} />
              </div>
              <span className="font-mono text-[11px] font-bold">{i + 1}</span>
            </button>
          );
        })}
      </motion.div>
      <motion.div className="mt-3 text-center font-mono text-[12px] font-bold uppercase tracking-[0.3em]" animate={armed ? { opacity: [1, 0.3, 1] } : { opacity: 0.4 }} transition={armed ? { repeat: Infinity, duration: 0.6 } : {}} style={{ color: armed ? '#ff4d5e' : undefined }}>
        {armed ? t('Armed') : t('Disarmed')}
      </motion.div>
    </Frame>
  );
}

/** Gambler: the wheel spins; tap STOP while the ball sits in the gold pocket. */
export function Roulette({ onDone }: { onDone: () => void }) {
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(true);
  const [result, setResult] = useState<'win' | 'miss' | null>(null);
  const raf = useRef(0);
  useEffect(() => {
    if (!spinning) return;
    let last = performance.now();
    const tick = (now: number) => {
      setAngle((a) => (a + (now - last) * 0.22) % 360);
      last = now;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [spinning]);
  // the gold pocket sits at the top (330..30 degrees from the pointer)
  const stop = () => {
    if (!spinning) return;
    setSpinning(false);
    const a = angle % 360;
    const win = a < 46 || a > 314;
    setResult(win ? 'win' : 'miss');
    if (win) {
      sfx.dice();
      setTimeout(onDone, 700);
    } else {
      sfx.error();
      setTimeout(() => { setResult(null); setSpinning(true); }, 800);
    }
  };
  const pockets = Array.from({ length: 12 }, (_, i) => i);
  return (
    <Frame title="Double or nothing" color="#f2c14e" hint="Stop the wheel when the gold pocket is under the arrow.">
      <div className="flex flex-col items-center gap-3">
        <div className="relative h-40 w-40">
          <div className="absolute left-1/2 top-[-6px] z-10 -translate-x-1/2 text-xl text-[#f2c14e]">▼</div>
          <div className="h-full w-full rounded-full border-4 border-[#6b4f12]" style={{ transform: `rotate(${-angle}deg)`, background: `conic-gradient(from -15deg, ${pockets.map((i) => `${i === 0 || i === 1 || i === 11 ? '#f2c14e' : i % 2 ? '#b3202e' : '#151515'} ${i * 30}deg ${i * 30 + 30}deg`).join(', ')})` }}>
            <div className="absolute inset-[30%] rounded-full border-2 border-[#6b4f12] bg-[#2a1d08]" />
          </div>
        </div>
        <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={stop} disabled={!spinning} className="border-2 border-[#f2c14e] bg-[#f2c14e]/15 px-6 py-2 font-mono text-sm font-bold uppercase tracking-[0.25em] text-[#f2c14e] disabled:opacity-70">{result === 'win' ? t('Jackpot!') : result === 'miss' ? t('Missed!') : t('Stop')}</motion.button>
      </div>
    </Frame>
  );
}

/** Spy: turn the dial until the static clears into a voice. */
export function Tuner({ seed, onDone }: { seed: string; onDone: () => void }) {
  const target = useMemo(() => {
    let h = 11;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return 88 + (h % 200) / 10; // 88.0 - 107.9 MHz
  }, [seed]);
  const [f, setF] = useState(98);
  const [held, setHeld] = useState(0);
  const off = Math.abs(f - target);
  const signal = Math.max(0, 1 - off / 6);
  useEffect(() => {
    if (signal < 0.85) { setHeld(0); return; }
    const tm = setTimeout(() => {
      if (held + 1 >= 2) { sfx.scan(); onDone(); } else setHeld(held + 1);
    }, 350);
    return () => clearTimeout(tm);
  }, [signal, held]);
  return (
    <Frame title="Tune the bug" color="#7fd3ff" hint="Slide the dial until the signal is full and hold it there.">
      <div className="mb-2 flex items-end justify-center gap-1" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <motion.div key={i} className="w-2" animate={{ height: 6 + (i < signal * 10 ? 4 + i * 3 : 2) + Math.random() * (1 - signal) * 8 }} transition={{ duration: 0.15 }} style={{ background: i < signal * 10 ? '#7fd3ff' : '#2a3a44' }} />
        ))}
      </div>
      <div className="mb-2 text-center font-mono text-2xl font-bold text-[#7fd3ff]">{f.toFixed(1)} <span className="text-[11px]">MHz</span></div>
      <input type="range" min={88} max={108} step={0.1} value={f} onChange={(e) => setF(Number(e.target.value))} className="w-full accent-[#7fd3ff]" aria-label={t('frequency')} />
      <div className="mt-1 text-center font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">{signal > 0.85 ? t('Voice coming through…') : signal > 0.5 ? t('Almost…') : t('Static')}</div>
    </Frame>
  );
}
