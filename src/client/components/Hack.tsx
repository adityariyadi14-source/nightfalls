import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

const CODES = ['1C', 'BD', '55', 'E9', '7A', 'FF', '3F', 'A0'];

function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0), (h >>> 8) / 16777216);
}

/** Breach puzzle: tap the target sequence in order. Three mistakes reshuffle the grid. */
export function HackPuzzle({ seed, onSolved }: { seed: string; onSolved: () => void }) {
  const [round, setRound] = useState(0);
  const { grid, target } = useMemo(() => {
    const r = seeded(seed + ':' + round);
    const target = Array.from({ length: 4 }, () => CODES[Math.floor(r() * CODES.length)]);
    const grid = Array.from({ length: 20 }, () => CODES[Math.floor(r() * CODES.length)]);
    // make sure the sequence can be found
    target.forEach((c, i) => (grid[Math.floor(r() * 5) + i * 5] = c));
    return { grid, target };
  }, [seed, round]);
  const [progress, setProgress] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [shake, setShake] = useState(0);
  const tap = (i: number) => {
    if (used.includes(i)) return;
    if (grid[i] === target[progress]) {
      sfx.select();
      const next = progress + 1;
      setProgress(next);
      setUsed([...used, i]);
      if (next === target.length) {
        sfx.hack();
        setTimeout(onSolved, 700);
      }
    } else {
      sfx.error();
      setShake((s) => s + 1);
      setProgress(0);
      setUsed([]);
      if (mistakes + 1 >= 3) {
        setMistakes(0);
        setRound((r) => r + 1);
      } else setMistakes(mistakes + 1);
    }
  };
  const done = progress === target.length;
  return (
    <div className="border border-[#4dff9a]/50 bg-black p-3 font-mono text-[#4dff9a]">
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.25em]">
        <span>{t('Breach protocol')}</span>
        <span className="text-[#4dff9a]/60">{t('errors {n}/3', { n: mistakes })}</span>
      </div>
      <div className="mb-3 flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-[0.2em] text-[#4dff9a]/60">{t('sequence')}</span>
        {target.map((c, i) => (
          <span key={i} className={`border px-1.5 py-0.5 text-[13px] font-bold ${i < progress ? 'border-[#4dff9a] bg-[#4dff9a] text-black' : i === progress ? 'border-[#4dff9a] text-[#4dff9a]' : 'border-[#4dff9a]/30 text-[#4dff9a]/50'}`}>{c}</span>
        ))}
      </div>
      <motion.div key={shake} className="grid grid-cols-5 gap-1.5" animate={shake ? { x: [0, -6, 6, -3, 0] } : {}} transition={{ duration: 0.3 }}>
        {grid.map((c, i) => (
          <button
            key={`${round}-${i}`}
            type="button"
            disabled={done}
            onClick={() => tap(i)}
            className={`h-10 border text-[14px] font-bold transition ${used.includes(i) ? 'border-[#4dff9a] bg-[#4dff9a]/25 text-[#4dff9a]' : 'border-[#4dff9a]/25 text-[#4dff9a]/80 hover:border-[#4dff9a] hover:bg-[#4dff9a]/10'}`}
          >
            {c}
          </button>
        ))}
      </motion.div>
      <AnimatePresence>
        {done && (
          <motion.div className="mt-3 text-center text-[13px] font-bold uppercase tracking-[0.3em]" initial={{ opacity: 0, scale: 1.4 }} animate={{ opacity: [0, 1, 0.4, 1], scale: 1 }}>
            {t('Access granted')}
          </motion.div>
        )}
      </AnimatePresence>
      <p className="mt-2 text-[11px] text-[#4dff9a]/60">{t('Tap the codes in the order shown. Three mistakes and the grid reshuffles.')}</p>
    </div>
  );
}

/** Choose the payload once inside. */
export function HackChoice({ realistic, current, onPick }: { realistic: boolean; current: string | null; onPick: (mode: 'buff' | 'nerf' | null) => void }) {
  const opts = [
    {
      id: 'buff' as const,
      title: 'BUFF',
      color: '#ff2b3d',
      lines: realistic
        ? ['Better odds for extra rooms to raid tomorrow night.', 'With a big town: a chance to raid 2-4 rooms.']
        : ['15-30% chance to take a second victim tomorrow night.', 'The Detective gets overwhelmed: results may be lost.']
    },
    {
      id: 'nerf' as const,
      title: 'NERF',
      color: '#4dff9a',
      lines: realistic
        ? ['Most of the town cannot pick where to hide: they end up anywhere.', 'Town powers jam and glitch far more often.']
        : ['Town powers jam and glitch 15-30% of the time.', 'Results come back corrupted.']
    }
  ];
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        {opts.map((o) => {
          const on = current === o.id;
          return (
            <motion.button
              key={o.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onPick(o.id)}
              className="relative overflow-hidden border-2 bg-black p-3 text-left font-mono"
              style={{ borderColor: on ? o.color : o.color + '55', boxShadow: on ? `0 0 24px ${o.color}55, inset 0 0 20px ${o.color}22` : undefined }}
            >
              <div className="text-2xl font-bold tracking-[0.3em]" style={{ color: o.color, textShadow: `0 0 12px ${o.color}` }}>{o.title}</div>
              <ul className="mt-1 space-y-1 text-[12px] text-fg/85">
                {o.lines.map((l) => <li key={l}>› {t(l)}</li>)}
              </ul>
              {on && <div className="absolute right-2 top-2 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: o.color }}>{t('uploaded')}</div>}
            </motion.button>
          );
        })}
      </div>
      <p className="text-[11px] text-muted">{t('Works 3 times out of 4. The hack runs tomorrow night; tomorrow you recharge.')}</p>
      <button type="button" onClick={() => onPick(null)} className="text-[11px] uppercase tracking-[0.2em] text-muted underline-offset-4 hover:underline">{t('Skip tonight')}</button>
    </div>
  );
}

/** A town player whose map was scrambled by a NERF hack. */
export function HackedNotice({ text }: { text: string }) {
  useEffect(() => {
    sfx.hack();
  }, []);
  return (
    <motion.div className="relative overflow-hidden border border-[#4dff9a]/60 bg-black p-4 font-mono text-[#4dff9a]" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden text-[10px] leading-tight opacity-25">
        {Array.from({ length: 14 }, (_, i) => (
          <motion.div key={i} className="absolute whitespace-pre" style={{ left: `${(i * 37) % 100}%` }} initial={{ y: -60 }} animate={{ y: 220 }} transition={{ repeat: Infinity, duration: 2 + (i % 4) * 0.5, ease: 'linear', delay: i * 0.15 }}>
            {'10110\n01001\n11100\n00101'}
          </motion.div>
        ))}
      </div>
      <div className="relative">
        <motion.div className="text-[15px] font-bold uppercase tracking-[0.25em]" animate={{ opacity: [1, 0.4, 1], x: [0, 2, -2, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>
          ▓ {t('System breached')}
        </motion.div>
        <div className="mt-1 text-[12px] text-fg/85">{t(text)}</div>
        <div className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[#4dff9a]/60">root@nightfall:~$ ./scramble --map --target=you</div>
      </div>
    </motion.div>
  );
}

/** Mafia-only banner: a hack is running tonight, or one is waiting. */
export function HackStatus({ active, pending }: { active: 'buff' | 'nerf' | null; pending: 'buff' | 'nerf' | null }) {
  if (!active && !pending) return null;
  const mode = active ?? pending!;
  const color = mode === 'buff' ? '#ff2b3d' : '#4dff9a';
  return (
    <motion.div className="mb-4 flex items-center gap-3 border bg-black px-3 py-2 font-mono" style={{ borderColor: color + '88' }} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
      <motion.span className="h-2 w-2" style={{ background: color }} animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
      <span className="text-[12px] font-bold uppercase tracking-[0.2em]" style={{ color }}>
        {active ? t('Hack live tonight: {mode}', { mode: mode.toUpperCase() }) : t('Hack queued for tomorrow night: {mode}', { mode: mode.toUpperCase() })}
      </span>
    </motion.div>
  );
}
