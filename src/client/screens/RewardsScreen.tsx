import { useState } from 'react';
import { LayoutGroup } from 'framer-motion';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '../components/Icon';
import { usePrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { wallet } from '../lib/cosmetics';
import {
  ACHIEVEMENTS, ALL_MISSIONS_BONUS, STREAK, achState, allMissionsState, claimAchievement, claimAllMissionsBonus, claimMission, claimStreak, missionState, streakState, todaysMissions
} from '../lib/progress';
import type { Reward } from '../lib/progress';
import { FateIcon } from './GachaScreen';

function Coin({ size = 16 }: { size?: number }) {
  return <span className="inline-flex shrink-0 items-center justify-center rounded-full border-2 border-[#8a5a10] bg-gradient-to-b from-[#ffe08a] to-[#d9a21b] font-['Anton'] text-[#6b4208]" style={{ width: size, height: size, fontSize: size * 0.55 }}>N</span>;
}

/** What a reward is worth, as little icons. */
function RewardChips({ r, big }: { r: Reward; big?: boolean }) {
  const s = big ? 18 : 14;
  return (
    <span className={`inline-flex flex-wrap items-center gap-2 ${big ? 'text-[15px]' : 'text-[12px]'} font-bold text-[#ffe08a]`}>
      {r.coins ? <span className="inline-flex items-center gap-1"><Coin size={s} />{r.coins}</span> : null}
      {r.std ? <span className="inline-flex items-center gap-1 text-[#a8d4ff]"><FateIcon size={s + 2} kind="standard" />×{r.std}</span> : null}
      {r.enh ? <span className="inline-flex items-center gap-1 text-[#d9c6ff]"><FateIcon size={s + 2} />×{r.enh}</span> : null}
    </span>
  );
}

function Bar({ v, goal, color = '#f2b134' }: { v: number; goal: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
      <motion.div className="h-full rounded-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} initial={{ width: 0 }} animate={{ width: `${(v / goal) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}

function ClaimButton({ ready, claimed, onClaim }: { ready: boolean; claimed: boolean; onClaim: () => void }) {
  if (claimed) return <span className="shrink-0 rounded-full border border-[#7ddc8c]/40 px-3 py-1.5 text-[12px] text-[#7ddc8c]">✓ {t('Claimed')}</span>;
  return (
    <motion.button type="button" disabled={!ready} whileTap={{ scale: 0.92 }} onClick={onClaim} className={`relative shrink-0 overflow-hidden rounded-full px-4 py-1.5 font-['Anton'] text-[14px] uppercase tracking-wide ${ready ? 'bg-gradient-to-b from-[#ffe08a] to-[#d9a21b] text-[#3a2205] shadow-[0_4px_0_#7a4f08]' : 'bg-white/10 text-white/40'}`}>
      {ready && <motion.span className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-white/50" initial={{ x: '-150%' }} animate={{ x: '300%' }} transition={{ repeat: Infinity, duration: 1.8, repeatDelay: 0.8 }} />}
      <span className="relative">{t('Claim')}</span>
    </motion.button>
  );
}

/** A little burst of what you just got, floating up from the middle of the screen. */
function Popup({ r, id }: { r: Reward | null; id: number }) {
  return (
    <AnimatePresence>
      {r && (
        <motion.div key={id} className="pointer-events-none fixed inset-x-0 top-[40%] z-50 flex justify-center" initial={{ opacity: 0, y: 20, scale: 0.7 }} animate={{ opacity: [0, 1, 1, 0], y: [20, 0, -20, -60], scale: [0.7, 1.15, 1, 1] }} transition={{ duration: 1.8, times: [0, 0.2, 0.7, 1] }}>
          <div className="rounded-full border border-[#ffe08a]/60 bg-black/80 px-5 py-2 shadow-[0_0_30px_rgba(242,177,52,0.5)]"><RewardChips r={r} big /></div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function RewardsScreen() {
  usePrefs(); // re-render on any change
  const w = wallet();
  const [tab, setTab] = useState<'daily' | 'ach'>('daily');
  const [pop, setPop] = useState<{ r: Reward; id: number } | null>(null);
  const got = (r: Reward | null) => {
    if (!r) return;
    sfx.coin();
    if (r.std || r.enh) setTimeout(() => sfx.reveal(), 150);
    // one stable id per claim, cleared when the float-up ends, so re-renders (tab switches) never replay it
    const id = Date.now();
    setPop({ r, id });
    setTimeout(() => setPop((p) => (p?.id === id ? null : p)), 1900);
  };
  const st = streakState();
  const missions = todaysMissions();
  const all = allMissionsState();
  // Order is fixed when the tab opens: claiming one updates it in place instead of making the list jump.
  const sortAch = () => [...ACHIEVEMENTS].sort((a, b) => {
    const A = achState(a), B = achState(b);
    const rank = (s: typeof A) => (s.done && !s.claimed ? 0 : !s.done ? 1 : 2);
    return rank(A) - rank(B);
  }).map((a) => a.id);
  const [order, setOrder] = useState<string[]>(sortAch);
  const ach = order.map((id) => ACHIEVEMENTS.find((a) => a.id === id)!).filter(Boolean);
  const openTab = (k: 'daily' | 'ach') => { if (k === tab) return; sfx.click(); if (k === 'ach') setOrder(sortAch()); setTab(k); };
  const achDone = ACHIEVEMENTS.filter((a) => achState(a).claimed).length;

  return (
    <div className="ios ios-shell relative min-h-screen overflow-hidden pb-14" style={{ background: 'radial-gradient(70% 45% at 50% 0%, rgba(242,177,52,0.16), transparent 70%), radial-gradient(120% 90% at 50% 40%, #171024, #07050b 80%)' }}>
      {Array.from({ length: 36 }, (_, k) => <span key={k} className="pointer-events-none absolute h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, top: `${(k * 53) % 70}%`, opacity: 0.15 + ((k * 7) % 10) / 25 }} />)}
      <div className="relative mx-auto max-w-2xl px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => { sfx.click(); history.length > 1 ? history.back() : navigate('/'); }} className="flex h-11 items-center gap-1.5 pl-1 pr-2 text-[17px] active:opacity-50" style={{ color: '#0a84ff' }} aria-label={t('Back')}><svg width="13" height="21" viewBox="0 0 13 21" aria-hidden><path d="M11 2 2.5 10.5 11 19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>{t('Back')}</button>
          <div className="flex items-center gap-2 text-[14px] font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[#ffe08a]"><Coin />{w.coins.toLocaleString('id-ID')}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[#a8d4ff]"><FateIcon size={16} kind="standard" />{w.stdFates}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[#d9c6ff]"><FateIcon size={16} />{w.fates}</span>
          </div>
        </div>
        <h1 className="mt-5 font-['Anton'] text-[clamp(2.4rem,10vw,3.4rem)] uppercase leading-none tracking-wide text-white">{t('Rewards')}</h1>

        <LayoutGroup id="rw-tabs">
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-black/45 p-1">
            {(['daily', 'ach'] as const).map((k) => (
              <button key={k} type="button" onClick={() => openTab(k)} className={`relative rounded-full py-2 font-['Anton'] text-[15px] uppercase tracking-wide transition-colors duration-300 ${tab === k ? 'text-[#2a1805]' : 'text-[#d8cbb0]'}`}>
                {tab === k && <motion.span layoutId="rw-pill" className="absolute inset-0 rounded-full bg-gradient-to-b from-[#f2b134] to-[#b07410] shadow-[0_0_14px_rgba(242,177,52,0.5)]" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="relative">{t(k === 'daily' ? 'Daily' : 'Achievements')}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>

        <AnimatePresence mode="wait" initial={false}>
        {tab === 'daily' ? (
          <motion.div key="daily" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="mt-5 space-y-5">
            {/* login streak */}
            <section className="rounded-[16px] border border-[#f2b134]/30 bg-[#f2b134]/[0.06] p-4">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="font-['Anton'] text-[20px] uppercase tracking-wide text-[#ffe08a]">{t('Login streak')}</div>
                  <div className="text-[12px] text-[#d8cbb0]">{st.broken ? t('Your streak was broken. It starts again at day 1.') : t('Come back every day. Miss one and it starts again.')}</div>
                </div>
                <span className="shrink-0 font-['Anton'] text-[28px] leading-none text-white">{st.claimedToday ? st.day : st.next - 1}<span className="text-[14px] text-white/50">/7</span></span>
              </div>
              <div className="mt-4 grid grid-cols-7 gap-1.5">
                {STREAK.map((r, i) => {
                  const day = i + 1;
                  const done = st.claimedToday ? day <= st.day : day < st.next;
                  const now = !st.claimedToday && day === st.next;
                  const last = day === 7;
                  return (
                    <motion.div key={day} animate={now ? { y: [0, -4, 0] } : {}} transition={{ repeat: Infinity, duration: 1.6 }} className={`relative flex flex-col items-center rounded-[10px] border px-0.5 pb-1.5 pt-1 ${last ? 'col-span-1' : ''}`} style={{ borderColor: now ? '#ffe08a' : done ? 'rgba(125,220,140,0.5)' : 'rgba(255,255,255,0.1)', background: last ? 'linear-gradient(180deg, rgba(110,170,255,0.25), rgba(0,0,0,0.3))' : now ? 'rgba(242,177,52,0.15)' : 'rgba(0,0,0,0.3)', boxShadow: now ? '0 0 16px rgba(242,177,52,0.5)' : undefined }}>
                      <span className="text-[9px] uppercase tracking-wider text-white/55">{t('Day {n}', { n: day })}</span>
                      <span className="my-1">{r.std ? <FateIcon size={22} kind="standard" /> : <Coin size={20} />}</span>
                      <span className="text-[10px] font-bold text-[#ffe08a]">{r.std ? `+${r.coins}` : r.coins}</span>
                      {done && <span className="absolute inset-0 flex items-center justify-center rounded-[10px] bg-black/55 text-[18px] text-[#7ddc8c]">✓</span>}
                    </motion.div>
                  );
                })}
              </div>
              <motion.button type="button" disabled={st.claimedToday} whileTap={{ scale: 0.97 }} onClick={() => got(claimStreak())} className="mt-4 w-full rounded-[12px] bg-gradient-to-b from-[#ffe08a] to-[#d9a21b] py-3 font-['Anton'] text-[18px] uppercase text-[#3a2205] shadow-[0_5px_0_#7a4f08] disabled:bg-none disabled:bg-white/10 disabled:text-white/45 disabled:shadow-none">
                {st.claimedToday ? t('Come back tomorrow') : t('Claim day {n}', { n: st.next })}
              </motion.button>
            </section>

            {/* missions */}
            <section>
              <div className="mb-2 flex items-end justify-between">
                <div className="font-['Anton'] text-[20px] uppercase tracking-wide text-white">{t('Daily missions')}</div>
                <div className="text-[11px] text-white/50">{t('New missions every day')}</div>
              </div>
              <div className="space-y-2">
                {missions.map((m) => {
                  const s = missionState(m);
                  return (
                    <div key={m.id} className={`flex items-center gap-3 rounded-[12px] border p-3 ${s.claimed ? 'border-white/5 bg-white/[0.03] opacity-60' : 'border-white/10 bg-black/35'}`}>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14px] font-bold text-white">{t(m.text)}</div>
                        <div className="mt-1.5 flex items-center gap-2"><Bar v={s.n} goal={m.goal} /><span className="shrink-0 text-[11px] text-white/60">{s.n}/{m.goal}</span></div>
                        <div className="mt-1.5"><RewardChips r={m.reward} /></div>
                      </div>
                      <ClaimButton ready={s.done} claimed={s.claimed} onClaim={() => got(claimMission(m))} />
                    </div>
                  );
                })}
                <div className="flex items-center gap-3 rounded-[12px] border border-[#6ea8ff]/30 p-3" style={{ background: 'linear-gradient(90deg, rgba(70,130,220,0.18), rgba(0,0,0,0.3))' }}>
                  <motion.div animate={all.ready && !all.claimed ? { rotate: [-6, 6, -6] } : {}} transition={{ repeat: Infinity, duration: 0.6 }}><FateIcon size={34} kind="standard" /></motion.div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-bold text-white">{t('Finish all three')}</div>
                    <RewardChips r={ALL_MISSIONS_BONUS} />
                  </div>
                  <ClaimButton ready={all.ready} claimed={all.claimed} onClaim={() => got(claimAllMissionsBonus())} />
                </div>
              </div>
            </section>
          </motion.div>
        ) : (
          <motion.div key="ach" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="mt-5">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex-1"><Bar v={achDone} goal={ACHIEVEMENTS.length} color="#a45cff" /></div>
              <span className="text-[12px] text-white/70">{achDone}/{ACHIEVEMENTS.length}</span>
            </div>
            <div className="space-y-2">
              {ach.map((a, i) => {
                const s = achState(a);
                const ready = s.done && !s.claimed;
                return (
                  <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03, duration: 0.3 }} className={`flex items-center gap-3 rounded-[12px] border p-3 transition-colors duration-500 ${s.claimed ? 'border-white/5 bg-white/[0.03]' : ready ? 'border-[#f2b134]/60 bg-[#f2b134]/10' : 'border-white/10 bg-black/35'}`} style={ready ? { boxShadow: '0 0 18px -4px rgba(242,177,52,0.6)' } : undefined}>
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] ${s.claimed ? 'bg-[#7ddc8c]/15 text-[#7ddc8c]' : s.done ? 'bg-[#f2b134]/20 text-[#ffe08a]' : 'bg-white/5 text-white/40'}`}><Icon name={a.icon} size={22} /></div>
                    <div className="min-w-0 flex-1">
                      <div className={`font-['Anton'] text-[16px] uppercase tracking-wide ${s.claimed ? 'text-white/60' : 'text-white'}`}>{t(a.name)}</div>
                      <div className="text-[12px] text-white/60">{t(a.text)}</div>
                      {!s.claimed && <div className="mt-1.5 flex items-center gap-2"><Bar v={s.v} goal={a.goal} color={s.done ? '#f2b134' : '#a45cff'} /><span className="shrink-0 text-[11px] text-white/55">{s.v}/{a.goal}</span></div>}
                      <div className="mt-1"><RewardChips r={a.reward} /></div>
                    </div>
                    <ClaimButton ready={s.done} claimed={s.claimed} onClaim={() => got(claimAchievement(a))} />
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
      <Popup r={pop?.r ?? null} id={pop?.id ?? 0} />
    </div>
  );
}
