import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IOS, IosButton, SPRING } from './ios';
import { t } from '../lib/i18n';
import { sfx } from '../lib/audio';
import { claimStreak, streakState, STREAK } from '../lib/progress';
import { getPrefs, setPrefs } from '../lib/prefs';
import { wallet } from '../lib/cosmetics';

/* ============================================================ the daily bonus, played
 * Instead of a button: eight seconds of fireflies drifting over the rooftops. Every one you tap adds
 * coins on top of the login-streak bonus (up to +36). The streak is claimed either way. */

const SECONDS = 8;
const EACH = 3;
interface Fly { id: number; x: number; y: number; dx: number; dy: number; d: number }

export function DailyCatch({ onClose }: { onClose: () => void }) {
  const st = streakState();
  const base = STREAK[st.next - 1];
  const [stage, setStage] = useState<'ready' | 'play' | 'done'>('ready');
  const [left, setLeft] = useState(SECONDS);
  const [caught, setCaught] = useState<number[]>([]);
  const [pops, setPops] = useState<{ id: number; x: number; y: number }[]>([]);
  const flies = useMemo<Fly[]>(() => Array.from({ length: 12 }, (_, k) => ({ id: k, x: 8 + ((k * 37) % 84), y: 12 + ((k * 53) % 58), dx: ((k * 29) % 30) - 15, dy: ((k * 17) % 24) - 12, d: 2.2 + (k % 5) * 0.5 })), []);
  const paid = useRef(false);
  useEffect(() => {
    if (stage !== 'play') return;
    const id = setInterval(() => setLeft((x) => { if (x <= 1) { clearInterval(id); setStage('done'); return 0; } return x - 1; }), 1000);
    return () => clearInterval(id);
  }, [stage]);
  const extra = Math.min(caught.length, 12) * EACH;
  useEffect(() => {
    if (stage !== 'done' || paid.current) return;
    paid.current = true;
    claimStreak();
    if (extra) setPrefs({ coins: wallet().coins + extra });
    sfx.wishFanfare(caught.length >= 8 ? 3 : 1);
  }, [stage]);
  const catchOne = (f: Fly, e: React.MouseEvent) => {
    if (stage !== 'play' || caught.includes(f.id)) return;
    sfx.coin();
    setCaught((c) => [...c, f.id]);
    const r = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    setPops((p) => [...p, { id: f.id, x: e.clientX - r.left, y: e.clientY - r.top }]);
  };
  return (
    <motion.div data-daily-catch className="ios fixed inset-0 z-[90] flex flex-col overflow-hidden" style={{ fontFamily: IOS.font, color: IOS.label, background: 'radial-gradient(70% 50% at 50% 30%, rgba(60,80,150,0.4), transparent 70%), linear-gradient(180deg, #070a1c, #000)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="mx-auto flex w-full max-w-[560px] items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <span className="text-[13px] font-semibold uppercase tracking-[0.06em]" style={{ color: '#ffd60a' }}>{t('Daily bonus')} · {t('day {n}', { n: st.next })}</span>
        {stage === 'play' ? <span className="text-[17px] font-semibold tabular-nums">{left}s</span> : <button type="button" onClick={onClose} className="h-11 px-1 text-[17px]" style={{ color: IOS.blue }}>{stage === 'done' ? t('Done') : t('Later')}</button>}
      </div>
      <div className="relative mx-auto w-full max-w-[560px] flex-1">
        {/* the roofs */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end">{Array.from({ length: 12 }, (_, k) => <div key={k} className="flex-1" style={{ height: 50 + ((k * 41) % 80), background: '#05060c', boxShadow: 'inset 0 1px 0 rgba(207,227,255,0.12)' }} />)}</div>
        {stage === 'play' && flies.filter((f) => !caught.includes(f.id)).map((f) => (
          <motion.button key={f.id} type="button" data-fly aria-label={t('Firefly')} onClick={(e) => catchOne(f, e)} className="absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `${f.x}%`, top: `${f.y}%` }}
            animate={{ x: [0, f.dx * 3, -f.dx * 2, f.dx, 0], y: [0, f.dy * 3, f.dy * -2, f.dy * 2, 0] }} transition={{ repeat: Infinity, duration: f.d * 2, ease: 'easeInOut' }}>
            <motion.span className="block h-3.5 w-3.5 rounded-full" style={{ background: '#fff7b0', boxShadow: '0 0 14px 6px rgba(255,236,120,0.75)' }} animate={{ opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 0.9 + (f.id % 3) * 0.3 }} />
          </motion.button>
        ))}
        <AnimatePresence>{pops.map((p) => <motion.span key={p.id} className="pointer-events-none absolute text-[17px] font-bold" style={{ left: p.x, top: p.y, color: '#ffd60a' }} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -40 }} transition={{ duration: 0.8 }}>+{EACH}</motion.span>)}</AnimatePresence>
        {stage !== 'play' && (
          <motion.div className="absolute inset-x-4 top-[18%] text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
            {stage === 'ready' ? (
              <>
                <div className="text-[56px]">✨</div>
                <h2 className="mt-2 text-[28px] font-bold tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{t('Catch the fireflies')}</h2>
                <p className="mx-auto mt-2 max-w-[22rem] text-[17px] leading-[22px]" style={{ color: IOS.label2 }}>{t('Today’s bonus is {n} Stardust. Every firefly you tap in {s} seconds adds {e} more.', { n: base.coins ?? 0, s: SECONDS, e: EACH })}</p>
                <IosButton id="catch-start" className="mt-6 w-full max-w-[18rem]" tint="#ffd60a" ink="#1a1400" onClick={() => setStage('play')}>{t('Start')}</IosButton>
              </>
            ) : (
              <>
                <div className="text-[56px]">🌟</div>
                <h2 className="mt-2 text-[34px] font-bold tabular-nums tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>+{(base.coins ?? 0) + extra}</h2>
                <p className="mt-1 text-[17px]" style={{ color: IOS.label2 }}>{t('{n} fireflies caught', { n: caught.length })}{base.std ? ` · +1 ${t('Fate')}` : ''}</p>
                <p className="mt-1 text-[13px]" style={{ color: IOS.label3 }}>{t('Come back tomorrow to keep your streak.')}</p>
                <IosButton id="catch-done" className="mt-6 w-full max-w-[18rem]" tint="#ffd60a" ink="#1a1400" onClick={onClose}>{t('Collect')}</IosButton>
              </>
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

/** Is today's bonus still waiting? */
export const dailyWaiting = () => !streakState().claimedToday && !!getPrefs().onboarded;
