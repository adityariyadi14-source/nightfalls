import { useCover } from '../lib/cover';
import { useEffect, useMemo, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Avatar } from './Avatar';
import { GingerbreadIcon } from './Gingerbread';
import { StardustIcon } from './Stardust';
import { itemById } from '../lib/cosmetics';
import { usePrefs } from '../lib/prefs';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import type { XmasReward } from '../lib/xmas';

/* ============================================================ an advent door opens
 * The door flies up, trembles with light leaking round its edges, then both halves swing open. Snow
 * and little stars puff out, a wrapped present inside loses its lid and the day's gifts climb out one
 * by one, their numbers counting up. On a skin day the frame rises out of the box last.
 * The light stays warm and soft (no flash). A tap skips to the end. */

const GOLD = '#ffd98a', RED = '#d0142c';
// when each step starts (ms after the door appears)
const T = { shake: 450, swing: 1250, box: 1700, lid: 2250, gifts: 2550 };

function CountUp({ to, ms = 700, run }: { to: number; ms?: number; run: boolean }) {
  const [n, setN] = useState(run ? 0 : to);
  useEffect(() => {
    if (!run) { setN(to); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, run]);
  return <>{n.toLocaleString('id-ID')}</>;
}

/** One half of the door: the face with snow on top, a ribbon at the seam and half a wreath. */
function Half({ side, day, open, skip }: { side: 'l' | 'r'; day: number; open: boolean; skip: boolean }) {
  const face = day === 25 ? 'linear-gradient(160deg, #e0303f, #7a0a18)' : day % 2 ? 'linear-gradient(160deg, #2a9a54, #0f3d1d)' : 'linear-gradient(160deg, #c41c36, #5a0812)';
  const l = side === 'l';
  return (
    <motion.div className="absolute inset-y-0 overflow-hidden" style={{ [l ? 'left' : 'right']: 0, width: '50%', transformOrigin: l ? '0% 50%' : '100% 50%', background: face, borderRadius: l ? '16px 4px 4px 16px' : '4px 16px 16px 4px', boxShadow: `inset 0 0 0 2px ${GOLD}aa, inset 0 -6px 0 rgba(0,0,0,0.3)`, backfaceVisibility: 'hidden' } as React.CSSProperties}
      initial={false} animate={{ rotateY: open ? (l ? -118 : 118) : 0 }} transition={skip ? { duration: 0 } : { duration: 0.95, ease: [0.25, 0.1, 0.15, 1] }}>
      {/* snow on the top */}
      <span className="absolute inset-x-0 top-0 h-[14%]" style={{ background: 'linear-gradient(180deg, #fff, #dde8f4)', borderRadius: l ? '14px 0 10px 0' : '0 14px 0 10px' }} />
      {/* the ribbon at the seam */}
      <span className="absolute inset-y-0 w-[9%]" style={{ [l ? 'right' : 'left']: 0, background: `linear-gradient(90deg, #c9a24a, ${GOLD}, #c9a24a)` }} />
      {/* the number, split across both halves */}
      <span className="title absolute top-1/2 -translate-y-1/2 text-[92px] leading-none" style={{ [l ? 'right' : 'left']: 0, transform: `translate(${l ? '50%' : '-50%'}, -50%)`, color: '#fff4d6', WebkitTextStroke: '6px #5a0812', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.35)' } as React.CSSProperties}>{day}</span>
      {/* a small knob */}
      <span className="absolute top-[58%] h-3 w-3 rounded-full" style={{ [l ? 'right' : 'left']: '22%', background: `radial-gradient(circle at 35% 35%, #fff6d8, ${GOLD} 45%, #8a6418)` }} />
    </motion.div>
  );
}

/** A wrapped present: the box and a lid that pops off. */
function Present({ lidOff, skip, big }: { lidOff: boolean; skip: boolean; big: boolean }) {
  const w = big ? 104 : 92;
  return (
    <div className="relative" style={{ width: w, height: w * 0.8 }}>
      <div className="absolute inset-x-[6%] bottom-0 top-[22%] rounded-[6px]" style={{ background: `linear-gradient(160deg, ${RED}, #7a0a18)`, boxShadow: 'inset 0 -8px 0 rgba(0,0,0,0.25), 0 10px 18px -8px #000' }}>
        <span className="absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2" style={{ background: GOLD }} />
      </div>
      <motion.div className="absolute inset-x-0 top-[10%] h-[18%] rounded-[5px]" style={{ background: `linear-gradient(180deg, #e8334a, #a8122a)`, boxShadow: '0 3px 0 rgba(0,0,0,0.25)' }}
        initial={false} animate={lidOff ? { y: -120, x: 60, rotate: 38, opacity: 0 } : { y: 0, x: 0, rotate: 0, opacity: 1 }} transition={skip ? { duration: 0 } : { duration: 0.75, ease: [0.2, 0.7, 0.3, 1] }}>
        <span className="absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2" style={{ background: GOLD }} />
        {/* the bow */}
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 text-[26px] leading-none">🎀</span>
      </motion.div>
    </div>
  );
}

export function AdventOpen({ day, r, onClose }: { day: number; r: XmasReward; onClose: () => void }) {
  const coverRef = useRef<HTMLDivElement>(null);
  useCover(coverRef);
  const prefs = usePrefs();
  const [ms, setMs] = useState(0);
  const [skip, setSkip] = useState(false);
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = () => { const e = performance.now() - t0; setMs(e); if (e < 6000) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    const timers = [
      setTimeout(() => sfx.tick(), T.shake),
      setTimeout(() => sfx.tick(), T.shake + 260),
      setTimeout(() => sfx.tick(), T.shake + 520),
      setTimeout(() => { sfx.whoosh(); sfx.oracle(); }, T.swing),
      setTimeout(() => sfx.pop(), T.lid),
      setTimeout(() => sfx.coin(), T.gifts + 60),
      setTimeout(() => sfx.coin(), T.gifts + 320),
      setTimeout(() => sfx.success(), T.gifts + 700)
    ];
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); };
  }, []);
  const at = (k: number) => skip || ms >= k;
  const gifts = useMemo(() => {
    const g: { key: string; icon: React.ReactNode; n: number; label: string }[] = [];
    if (r.coins) g.push({ key: 'c', icon: <StardustIcon size={30} />, n: r.coins, label: t('Stardust') });
    if (r.candy) g.push({ key: 'g', icon: <GingerbreadIcon size={32} />, n: r.candy, label: t('Gingerbread') });
    if (r.enh) g.push({ key: 'e', icon: <span className="text-[28px] leading-none" style={{ color: '#c9a7ff' }}>✦</span>, n: r.enh, label: t('Enhanced Fate') });
    return g;
  }, [r]);
  const item = r.item ? itemById(r.item) : undefined;
  const done = at(T.gifts + gifts.length * 260 + (item ? 900 : 300));
  // snow and little stars puffing out when the door opens
  const puff = useMemo(() => Array.from({ length: 26 }, (_, k) => { const a = (k / 26) * Math.PI * 2 + (k % 3) * 0.2; const d = 110 + (k * 37) % 90; return { k, x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8 - 30, star: k % 3 === 0, s: 4 + (k % 4) * 2 }; }), []);
  const finish = () => { if (!done) { setSkip(true); return; } sfx.click(); onClose(); };
  return (
    <motion.div ref={coverRef} data-live data-advent-open className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden p-6" style={{ background: 'radial-gradient(60% 45% at 50% 42%, rgba(90,40,10,0.55), rgba(0,0,0,0.92) 75%)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={finish}>
      {/* slow snow behind it all */}
      {Array.from({ length: 22 }, (_, k) => <span key={k} className="xmas-flake pointer-events-none absolute rounded-full bg-white" style={{ left: `${(k * 41) % 100}%`, top: '-2%', width: 2 + (k % 3), height: 2 + (k % 3), opacity: 0.45, animationDuration: `${8 + (k % 5)}s`, animationDelay: `${-(k * 0.9) % 8}s` }} />)}
      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <motion.div className="text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: '#ff8a9a' }} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>{t('Advent calendar')}</motion.div>
        {/* the stage: a warm glow, the box inside, the two door halves in front */}
        <motion.div className="relative mt-3 h-60 w-60" style={{ perspective: 900 }} initial={{ scale: 0.4, y: 60, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 16 }}>
          {/* the frame round the opening */}
          <div className="absolute inset-0 rounded-[18px]" style={{ background: 'radial-gradient(circle at 50% 55%, #3a2410, #140a04)', boxShadow: `0 0 0 4px #5a3a18, 0 0 0 6px ${GOLD}66, 0 24px 50px -16px #000` }} />
          {/* warm light inside, soft */}
          <motion.div className="pointer-events-none absolute inset-0 rounded-[18px]" style={{ background: `radial-gradient(circle at 50% 60%, rgba(255,217,138,0.75), rgba(255,170,80,0.25) 45%, transparent 75%)` }} initial={false} animate={{ opacity: at(T.swing) ? 1 : 0 }} transition={{ duration: 1 }} />
          {/* the present, bobbing up once the door is open */}
          <motion.div className="absolute inset-x-0 bottom-6 flex justify-center" initial={false} animate={at(T.box) ? { y: [12, -6, 0], opacity: 1 } : { y: 12, opacity: 0 }} transition={skip ? { duration: 0 } : { duration: 0.6 }}>
            <Present lidOff={at(T.lid)} skip={skip} big={day === 25} />
          </motion.div>
          {/* light leaking round the shut door */}
          {!at(T.swing) && <motion.div className="pointer-events-none absolute -inset-1 rounded-[20px]" style={{ boxShadow: `0 0 18px 3px ${GOLD}` }} initial={{ opacity: 0 }} animate={{ opacity: ms > T.shake ? [0.2, 0.8, 0.4, 0.9] : 0 }} transition={{ duration: 0.8 }} />}
          {/* the doors themselves, trembling before they swing */}
          <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }} animate={ms > T.shake && !at(T.swing) ? { x: [0, -3, 3, -2, 2, 0], rotate: [0, -1, 1, -0.6, 0.6, 0] } : { x: 0, rotate: 0 }} transition={{ duration: 0.4, repeat: ms > T.shake && !at(T.swing) ? 2 : 0 }}>
            <Half side="l" day={day} open={at(T.swing)} skip={skip} />
            <Half side="r" day={day} open={at(T.swing)} skip={skip} />
          </motion.div>
          {/* the puff of snow and stars */}
          {at(T.swing) && !skip && puff.map((p) => (
            <motion.span key={p.k} className="pointer-events-none absolute left-1/2 top-1/2" initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }} animate={{ x: p.x, y: [0, p.y, p.y + 60], opacity: [0, 1, 0], scale: 1 }} transition={{ duration: 1.8, ease: 'easeOut', delay: (p.k % 5) * 0.03 }}>
              {p.star ? <span className="block text-[12px] leading-none" style={{ color: GOLD }}>✦</span> : <span className="block rounded-full bg-white" style={{ width: p.s, height: p.s }} />}
            </motion.span>
          ))}
        </motion.div>

        <motion.div className="title mt-5 text-[2rem] leading-none" style={{ color: GOLD, textShadow: `0 0 18px ${RED}` }} initial={{ opacity: 0, y: 10 }} animate={at(T.lid) ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}>{t('Door {n}', { n: day })}</motion.div>
        {/* the gifts climbing out, one by one */}
        <div className="mt-4 flex flex-wrap justify-center gap-2.5" data-advent-gifts>
          {gifts.map((g, i) => (
            <motion.div key={g.key} className="flex min-w-[84px] flex-col items-center gap-1 rounded-[14px] px-3 py-2.5" style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0.05))', boxShadow: `inset 0 0 0 1px ${GOLD}55` }}
              initial={{ opacity: 0, y: 40, scale: 0.6 }} animate={at(T.gifts + i * 260) ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 40, scale: 0.6 }} transition={skip ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 18 }}>
              {g.icon}
              <span className="text-[18px] font-bold tabular-nums">+<CountUp to={g.n} run={!skip && at(T.gifts + i * 260)} /></span>
              <span className="text-[10px] uppercase tracking-wider text-white/60">{g.label}</span>
            </motion.div>
          ))}
        </div>
        {/* a skin day: the frame rises last */}
        {item && (
          <motion.div className="mt-3 flex items-center gap-3 rounded-[16px] px-4 py-2" style={{ background: 'radial-gradient(90% 120% at 30% 50%, rgba(255,138,154,0.25), rgba(0,0,0,0.3))', boxShadow: 'inset 0 0 0 1px rgba(255,138,154,0.5)' }}
            initial={{ opacity: 0, y: 30 }} animate={at(T.gifts + gifts.length * 260 + 200) ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }} transition={skip ? { duration: 0 } : { type: 'spring', stiffness: 180, damping: 16 }}>
            <span className="relative mx-3 my-3 flex h-[56px] w-[56px] items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={r.item} size={56} ring={false} /></span>
            <span className="text-left">
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: '#ff8a9a' }}>{t('New frame')}</span>
              <span className="title block text-[1.3rem] leading-tight" style={{ color: GOLD }}>{t(item.name)}</span>
            </span>
          </motion.div>
        )}
        <motion.button type="button" data-advent-thanks onClick={(e) => { e.stopPropagation(); finish(); }} className="mt-6 w-full rounded-[12px] py-3 text-[15px] font-bold" style={{ background: RED, boxShadow: `0 8px 20px -8px ${RED}` }}
          initial={{ opacity: 0 }} animate={{ opacity: done ? 1 : 0 }} transition={{ duration: 0.4 }}>{t('Thank you, Santa!')}</motion.button>
        {!done && <div className="mt-2 text-[11px] text-white/40">{t('Tap to skip')}</div>}
      </div>
    </motion.div>
  );
}
