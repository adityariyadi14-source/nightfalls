import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Group, IOS, IosButton, IosPage, NavBar, Segmented, SPRING } from '../components/ios';
import { navigate } from '../lib/router';
import { t } from '../lib/i18n';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { todayKey } from '../../cases/engine';
import { MISS_MOON, MOLE_MOON, TIER_SQUARE } from '../../deepcover/engine';
import type { Tier } from '../../deepcover/engine';
import { boardId, fetchBoard, submitDaily } from './remote';
import type { Board } from './remote';
import { skyFor, Stars, fmt } from './DeepCover';

/* ============================================================ Deep Cover · boards
 * Everyone plays the same seven cases a day, so the Daily has a board: today's, and the week added up.
 * Scores are worked out by the Worker from the answers, so a place on the board is earned. */

const TINT = '#9db8ff';
const moons = (tiers: string) => tiers.split('').map((c) => { const n = Number(c); return n === 0 ? MISS_MOON : n === 6 ? MOLE_MOON : TIER_SQUARE[n as Tier]; }).join('');
const MEDAL = ['🥇', '🥈', '🥉'];

/** A day's entry that never reached the board (offline at the time) is sent again quietly. */
export function useResubmit(): number {
  const [sent, setSent] = useState(0);
  useEffect(() => {
    const p = getPrefs();
    const d = todayKey();
    const day = p.deepcover?.daily?.[d];
    if (!day || day.placed || !day.typed) return;
    submitDaily(d, boardId(p), p.name, day.typed).then((r) => {
      if (!r) return;
      const now = getPrefs();
      const dc = now.deepcover;
      const cur = dc?.daily?.[d];
      if (dc && cur) setPrefs({ deepcover: { ...dc, daily: { ...dc.daily, [d]: { ...cur, placed: { rank: r.rank, total: r.total } } } } });
      setSent((x) => x + 1);
    });
  }, []);
  return sent;
}

export function useBoard(week: boolean, refresh = 0) {
  const [b, setB] = useState<Board | null | 'loading'>('loading');
  useEffect(() => {
    let live = true;
    setB('loading');
    fetchBoard(todayKey(), boardId(getPrefs()), week).then((r) => { if (live) setB(r); });
    return () => { live = false; };
  }, [week, refresh]);
  return b;
}

function BoardRows({ b, week, limit }: { b: Board; week: boolean; limit?: number }) {
  const rows = limit ? b.top.slice(0, limit) : b.top;
  const meShown = rows.some((r) => r.me);
  return (
    <>
      {rows.map((r, k) => (
        <div key={`${r.rank}-${r.name}`} data-board-row className="ios-row flex min-h-[52px] items-center gap-3 px-4 py-2" style={{ boxShadow: k ? `inset 0 0.5px 0 ${IOS.sep}` : undefined, background: r.me ? 'rgba(157,184,255,0.12)' : undefined }}>
          <span className="w-7 text-center text-[17px] font-semibold tabular-nums" style={{ color: r.rank <= 3 ? undefined : IOS.label2 }}>{r.rank <= 3 ? MEDAL[r.rank - 1] : r.rank}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[17px] leading-[22px]" style={{ color: r.me ? TINT : IOS.label }}>{r.name}{r.me ? ` · ${t('you')}` : ''}</span>
            <span className="block text-[13px] tracking-[0.1em]" style={{ color: IOS.label2 }}>{week ? t('{n} days', { n: Number(r.tiers) || 0 }) : moons(r.tiers)}</span>
          </span>
          <span className="text-[17px] font-semibold tabular-nums">{fmt(r.depth)} m</span>
        </div>
      ))}
      {!meShown && b.me && (
        <div data-board-me className="ios-row flex min-h-[52px] items-center gap-3 px-4 py-2" style={{ boxShadow: `inset 0 0.5px 0 ${IOS.sep}`, background: 'rgba(157,184,255,0.12)' }}>
          <span className="w-7 text-center text-[15px] font-semibold tabular-nums" style={{ color: IOS.label2 }}>{b.me.rank}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[17px]" style={{ color: TINT }}>{b.me.name} · {t('you')}</span><span className="block text-[13px] tracking-[0.1em]" style={{ color: IOS.label2 }}>{week ? t('{n} days', { n: Number(b.me.tiers) || 0 }) : moons(b.me.tiers)}</span></span>
          <span className="text-[17px] font-semibold tabular-nums">{fmt(b.me.depth)} m</span>
        </div>
      )}
    </>
  );
}

/** The short version on the Deep Cover home: top five and your place. */
export function BoardCard() {
  const [week, setWeek] = useState(false);
  const sent = useResubmit();
  const b = useBoard(week, sent);
  return (
    <motion.section className="rounded-[22px] p-5" style={{ background: 'rgba(16,18,40,0.62)', backdropFilter: 'saturate(180%) blur(24px)', WebkitBackdropFilter: 'saturate(180%) blur(24px)', boxShadow: '0 0 0 0.5px rgba(255,255,255,0.08) inset' }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.12 }}>
      <div className="flex items-center justify-between gap-3">
        <div className="text-[13px] font-semibold uppercase leading-[18px] tracking-[0.04em]" style={{ color: TINT }}>🏆 {t('Leaderboard')}</div>
        <div className="w-[170px]"><Segmented id="board-card" value={week ? 'w' : 'd'} onChange={(v) => setWeek(v === 'w')} options={[{ value: 'd', label: t('Today') }, { value: 'w', label: t('This week') }]} /></div>
      </div>
      <div className="-mx-5 mt-3">
        {b === 'loading' ? <div className="px-5 py-6 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('Loading…')}</div>
          : !b ? <div className="px-5 py-6 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('The board is offline right now.')}</div>
          : !b.total ? <div className="px-5 py-6 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('Nobody yet. Fly the Daily and be first!')}</div>
          : <BoardRows b={b} week={week} limit={5} />}
      </div>
      <IosButton id="board-all" className="mt-3 w-full" size="medium" kind="gray" tint={TINT} onClick={() => navigate('/deepcover-board')}>{t('See the whole board')}{b && b !== 'loading' && b.total ? ` · ${b.total}` : ''}</IosButton>
    </motion.section>
  );
}

/** The full board. */
export function DeepCoverBoard() {
  usePrefs();
  const [week, setWeek] = useState(false);
  const [n, setN] = useState(0);
  const sent = useResubmit();
  const b = useBoard(week, n + sent);
  return (
    <div className="relative min-h-full overflow-hidden" style={{ background: skyFor(0, 0) }}>
      <Stars n={30} />
      <IosPage>
        <NavBar back="/deepcover" backLabel="Deep Cover" title={t('Leaderboard')} tint={TINT} right={<button type="button" onClick={() => setN((x) => x + 1)} className="h-11 px-1 text-[17px]" style={{ color: TINT }}>{t('Refresh')}</button>} />
        <div className="mt-2"><Segmented id="board-page" value={week ? 'w' : 'd'} onChange={(v) => setWeek(v === 'w')} options={[{ value: 'd', label: t('Today') }, { value: 'w', label: t('This week') }]} /></div>
        <Group header={week ? t('Last seven days, added up') : t('Today’s Daily')} footer={t('Heights are worked out from the answers themselves, so every place is earned. Your first Daily of the day is the one that counts.')}>
          {b === 'loading' ? <div className="px-4 py-8 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('Loading…')}</div>
            : !b ? <div className="px-4 py-8 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('The board is offline right now.')}</div>
            : !b.total ? <div className="px-4 py-8 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('Nobody yet. Fly the Daily and be first!')}</div>
            : <BoardRows b={b} week={week} />}
        </Group>
        {b && b !== 'loading' && !b.me && !getPrefs().deepcover?.daily?.[todayKey()] && <IosButton className="mt-6 w-full" tint={TINT} ink="#06081a" onClick={() => navigate('/deepcover-daily')}>{t('Fly today’s Daily')}</IosButton>}
      </IosPage>
    </div>
  );
}
