import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { sfx, setUrgency } from '../lib/audio';
import { t } from '../lib/i18n';
import { Icon } from './Icon';

let lastTick = { sec: -1, at: 0 };

export function useNow(interval = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

export function Timer({ endsAt, startedAt, offset = 0, label, warnAt = 10, compact }: { endsAt: number | null; startedAt: number; offset?: number; label?: string; warnAt?: number; compact?: boolean }) {
  const now = useNow();
  const remainingMs = endsAt ? Math.max(0, endsAt - (now + offset)) : 0;
  const total = endsAt ? Math.max(1, endsAt - startedAt) : 1;
  const secs = Math.ceil(remainingMs / 1000);
  const pct = endsAt ? Math.max(0, Math.min(100, (remainingMs / total) * 100)) : 100;
  const warn = endsAt !== null && secs <= warnAt && secs > 0;
  useEffect(() => {
    // several timers can show the same clock: tick once per second between them
    if (warn && !(lastTick.sec === secs && Date.now() - lastTick.at < 900)) {
      lastTick = { sec: secs, at: Date.now() };
      sfx.tick();
    }
    setUrgency(warn ? 0.3 + 0.7 * (1 - secs / warnAt) : 0);
  }, [secs, warn]);
  useEffect(() => () => setUrgency(0), []);
  if (!endsAt) return null;
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  if (compact) {
    return (
      <span className={`chip tabular-nums ${warn ? '!border-danger !text-danger' : ''}`}><Icon name="clock" size={11} /> {mm}:{ss}</span>
    );
  }
  return (
    <div className="w-full">
      <div className="mb-1 flex items-baseline justify-between">
        {label && <span className="label">{t(label)}</span>}
        <motion.span key={warn ? secs : 'calm'} initial={warn ? { scale: 1.35, color: '#ff3446' } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} className={`inline-block font-mono text-2xl font-bold tabular-nums ${warn ? 'text-danger' : ''}`}>
          {mm}:{ss}
        </motion.span>
      </div>
      <div className="h-1 w-full overflow-hidden bg-line/60">
        <div className={`h-full transition-[width,background-color] duration-300 ease-linear ${warn ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${pct}%`, boxShadow: warn ? '0 0 10px rgb(var(--c-danger))' : undefined }} />
      </div>
    </div>
  );
}
