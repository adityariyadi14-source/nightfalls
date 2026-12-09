import { useCover } from '../lib/cover';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IOS, IosButton, SPRING } from './ios';
import { StardustIcon } from './Stardust';
import { GingerbreadIcon } from './Gingerbread';
import { t } from '../lib/i18n';
import { sfx } from '../lib/audio';
import { claimStreak, streakState, STREAK } from '../lib/progress';
import { getPrefs, setPrefs } from '../lib/prefs';
import { wallet } from '../lib/cosmetics';
import { addGingerbread, xmasOn } from '../lib/xmas';

/* ============================================================ the daily bonus
 * First the week at a glance: seven days, what each pays, where you are. Then eight seconds of play:
 * fireflies over the rooftops (or, in December, presents falling over a snowy town). Every one you tap
 * adds Stardust on top of the day's bonus, and at Christmas a piece of gingerbread too. */

const SECONDS = 8;
const EACH = 3;
interface Thing { id: number; x: number; y: number; dx: number; dy: number; d: number }

function Week({ next, claimed, xmas }: { next: number; claimed: boolean; xmas: boolean }) {
  return (
    <div className="mx-auto grid w-full max-w-[30rem] grid-cols-7 gap-1.5" data-week>
      {STREAK.map((r, i) => {
        const day = i + 1;
        const done = day < next || (claimed && day === next);
        const now = day === next && !claimed;
        return (
          <div key={day} className="flex flex-col items-center gap-1 rounded-[12px] px-0.5 py-2 text-center" style={{ background: now ? (xmas ? 'rgba(224,48,63,0.28)' : 'rgba(255,214,10,0.18)') : 'rgba(255,255,255,0.05)', boxShadow: now ? `inset 0 0 0 1.5px ${xmas ? '#ff8a9a' : '#ffd60a'}` : undefined, opacity: done ? 0.55 : 1 }}>
            <span className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: IOS.label2 }}>{t('Day')} {day}</span>
            {done ? <span className="text-[18px] leading-[22px]">✓</span> : r.std ? <span className="text-[18px] leading-[22px]">✧</span> : <StardustIcon size={20} />}
            <span className="text-[11px] font-bold tabular-nums">{r.coins}</span>
          </div>
        );
      })}
    </div>
  );
}

export function DailyCatch({ onClose }: { onClose: () => void }) {
  const coverRef = useRef<HTMLDivElement>(null);
  useCover(coverRef);
  const st = streakState();
  const base = STREAK[st.next - 1];
  const xmas = xmasOn();
  const [stage, setStage] = useState<'ready' | 'play' | 'done'>('ready');
  const [left, setLeft] = useState(SECONDS);
  const [caught, setCaught] = useState<number[]>([]);
  const [pops, setPops] = useState<{ id: number; x: number; y: number }[]>([]);
  const things = useMemo<Thing[]>(() => Array.from({ length: 12 }, (_, k) => ({ id: k, x: 8 + ((k * 37) % 84), y: 12 + ((k * 53) % 58), dx: ((k * 29) % 30) - 15, dy: ((k * 17) % 24) - 12, d: 2.2 + (k % 5) * 0.5 })), []);
  const paid = useRef(false);
  useEffect(() => {
    if (stage !== 'play') return;
    const id = setInterval(() => setLeft((x) => { if (x <= 1) { clearInterval(id); setStage('done'); return 0; } return x - 1; }), 1000);
    return () => clearInterval(id);
  }, [stage]);
  const extra = Math.min(caught.length, 12) * EACH;
  const ginger = xmas ? 5 + caught.length : 0;
  useEffect(() => {
    if (stage !== 'done' || paid.current) return;
    paid.current = true;
    claimStreak();
    if (extra) setPrefs({ coins: wallet().coins + extra });
    if (ginger) addGingerbread(ginger);
    sfx.wishFanfare(caught.length >= 8 ? 3 : 1);
  }, [stage]);
  const catchOne = (f: Thing, e: React.MouseEvent) => {
    if (stage !== 'play' || caught.includes(f.id)) return;
    sfx.coin();
    setCaught((c) => [...c, f.id]);
    const r = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    setPops((p) => [...p, { id: f.id, x: e.clientX - r.left, y: e.clientY - r.top }]);
  };
  const accent = xmas ? '#ff8a9a' : '#ffd60a';
  const bg = xmas
    ? 'radial-gradient(70% 50% at 50% 25%, rgba(208,20,44,0.35), transparent 70%), radial-gradient(80% 50% at 50% 100%, rgba(31,122,58,0.35), transparent 70%), linear-gradient(180deg, #0b0f1e, #02040a)'
    : 'radial-gradient(70% 50% at 50% 30%, rgba(60,80,150,0.4), transparent 70%), linear-gradient(180deg, #070a1c, #000)';
  return (
    <motion.div ref={coverRef} data-daily-catch className="ios fixed inset-0 z-[90] flex flex-col overflow-hidden" style={{ fontFamily: IOS.font, color: IOS.label, background: bg }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {xmas && Array.from({ length: 26 }, (_, k) => <span key={k} className="xmas-flake pointer-events-none absolute rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, top: '-2%', width: 3 + (k % 3), height: 3 + (k % 3), opacity: 0.5, animationDuration: `${7 + (k % 5)}s`, animationDelay: `${-(k * 0.7) % 7}s` }} />)}
      <div className="mx-auto flex w-full max-w-[640px] items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <span className="text-[13px] font-semibold uppercase tracking-[0.06em]" style={{ color: accent }}>{xmas ? `🎄 ${t('Christmas bonus')}` : t('Daily bonus')} · {t('day {n}', { n: st.next })}</span>
        {stage === 'play' ? <span className="text-[17px] font-semibold tabular-nums">{left}s</span> : <button type="button" onClick={onClose} className="h-11 px-1 text-[17px]" style={{ color: IOS.blue }}>{stage === 'done' ? t('Done') : t('Later')}</button>}
      </div>
      <div className="relative mx-auto w-full max-w-[640px] flex-1">
        {/* the town: dark roofs, with snow on them in December */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end">{Array.from({ length: 12 }, (_, k) => <div key={k} className="flex-1" style={{ height: 50 + ((k * 41) % 80), background: '#05060c', boxShadow: xmas ? 'inset 0 5px 0 rgba(240,246,255,0.85)' : 'inset 0 1px 0 rgba(207,227,255,0.12)' }}>{k % 3 === 1 && <div className="mx-auto mt-4 h-3 w-2.5" style={{ background: xmas ? '#ffcf6b' : '#ffe9a8', opacity: 0.7, boxShadow: '0 0 8px rgba(255,220,140,0.6)' }} />}</div>)}</div>
        {stage === 'play' && things.filter((f) => !caught.includes(f.id)).map((f) => (
          <motion.button key={f.id} type="button" data-fly aria-label={xmas ? t('Present') : t('Firefly')} onClick={(e) => catchOne(f, e)} className="absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `${f.x}%`, top: `${f.y}%` }}
            animate={{ x: [0, f.dx * 3, -f.dx * 2, f.dx, 0], y: [0, f.dy * 3, f.dy * -2, f.dy * 2, 0] }} transition={{ repeat: Infinity, duration: f.d * 2, ease: 'easeInOut' }}>
            {xmas
              ? <motion.span className="text-[30px]" style={{ filter: 'drop-shadow(0 0 8px rgba(255,200,120,0.7))' }} animate={{ rotate: [-8, 8, -8] }} transition={{ repeat: Infinity, duration: 1.2 + (f.id % 3) * 0.3 }}>{f.id % 3 === 0 ? '🎁' : f.id % 3 === 1 ? '⭐' : '🔔'}</motion.span>
              : <motion.span className="block h-3.5 w-3.5 rounded-full" style={{ background: '#fff7b0', boxShadow: '0 0 14px 6px rgba(255,236,120,0.75)' }} animate={{ opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 0.9 + (f.id % 3) * 0.3 }} />}
          </motion.button>
        ))}
        <AnimatePresence>{pops.map((p) => <motion.span key={p.id} className="pointer-events-none absolute flex items-center gap-1 text-[17px] font-bold" style={{ left: p.x, top: p.y, color: accent }} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -40 }} transition={{ duration: 0.8 }}>+{EACH}<StardustIcon size={14} />{xmas && <>+1<GingerbreadIcon size={14} /></>}</motion.span>)}</AnimatePresence>
        {stage !== 'play' && (
          <motion.div className="absolute inset-x-4 top-[8%] text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
            {stage === 'ready' ? (
              <>
                <div className="text-[46px]">{xmas ? '🎅' : '✨'}</div>
                <h2 className="mt-1 text-[28px] font-bold tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{xmas ? t('Catch the presents') : t('Catch the fireflies')}</h2>
                <p className="mx-auto mt-1 max-w-[24rem] text-[15px] leading-[20px]" style={{ color: IOS.label2 }}>{t('Come every day: the bonus grows until day 7, then starts again.')}</p>
                <div className="mt-4"><Week next={st.next} claimed={st.claimedToday} xmas={xmas} /></div>
                {/* how today pays, plainly */}
                <div className="mx-auto mt-4 max-w-[24rem] space-y-1.5 rounded-[14px] p-3 text-left text-[15px]" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div className="flex items-center justify-between"><span>{t('Today’s bonus')}</span><span className="flex items-center gap-1 font-bold tabular-nums"><StardustIcon size={15} />{base.coins ?? 0}{base.std ? ' + ✧1' : ''}</span></div>
                  <div className="flex items-center justify-between"><span>{xmas ? t('Each present you tap') : t('Each firefly you tap')}</span><span className="flex items-center gap-1 font-bold tabular-nums">+{EACH}<StardustIcon size={15} />{xmas && <> +1<GingerbreadIcon size={15} /></>}</span></div>
                  {xmas && <div className="flex items-center justify-between"><span>{t('Christmas gift')}</span><span className="flex items-center gap-1 font-bold tabular-nums">+5<GingerbreadIcon size={15} /></span></div>}
                  <div className="text-[12px]" style={{ color: IOS.label3 }}>{t('You have {s} seconds.', { s: SECONDS })}</div>
                </div>
                <IosButton id="catch-start" className="mt-5 w-full max-w-[18rem]" tint={xmas ? '#e0303f' : '#ffd60a'} ink={xmas ? '#fff' : '#1a1400'} onClick={() => setStage('play')}>{t('Start')}</IosButton>
              </>
            ) : (
              <>
                <div className="text-[52px]">{xmas ? '🎄' : '🌟'}</div>
                <h2 className="mt-1 flex items-center justify-center gap-2 text-[34px] font-bold tabular-nums tracking-[-0.02em]" style={{ fontFamily: IOS.display }}><StardustIcon size={30} />+{(base.coins ?? 0) + extra}</h2>
                {xmas && <div className="mt-1 flex items-center justify-center gap-1.5 text-[22px] font-bold tabular-nums"><GingerbreadIcon size={22} />+{ginger}</div>}
                <div className="mx-auto mt-3 max-w-[20rem] space-y-1 text-[14px]" style={{ color: IOS.label2 }}>
                  <div className="flex justify-between"><span>{t('Today’s bonus')}</span><span className="tabular-nums">{base.coins ?? 0}{base.std ? ` + ${t('Fate')}` : ''}</span></div>
                  <div className="flex justify-between"><span>{t('{n} caught', { n: caught.length })}</span><span className="tabular-nums">+{extra}</span></div>
                </div>
                <p className="mt-2 text-[13px]" style={{ color: IOS.label3 }}>{t('Come back tomorrow to keep your streak.')}</p>
                <IosButton id="catch-done" className="mt-5 w-full max-w-[18rem]" tint={xmas ? '#e0303f' : '#ffd60a'} ink={xmas ? '#fff' : '#1a1400'} onClick={onClose}>{t('Collect')}</IosButton>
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
