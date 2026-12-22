import { useEffect, useState } from 'react';
import type { Reward } from '../lib/progress';
import { starText } from '../profiler/store';
import { AnimatePresence, motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { setPrefs, usePrefs } from '../lib/prefs';
import { EXCHANGE, EVE_FRAME, MIDNIGHT, NIGHTS, NIGHTS_FRAME, NIGHT_REWARDS, NY_GIFT, NY_GIFT_FRAME, NY_YEAR, daysToNewYear, launch, launched, nightsOn, nightsOpen, claimEve, eveOn, eveReady, ownsFrame, claimGift, exBought, exchange, exchangeOn, giftReady, nyOn, nyState, nyStruck, useNy, yearRecap, type YearRecap } from '../lib/newyear';
import { useXmas } from '../lib/xmas';
import { itemById, RARITY, RARITY_GRADIENT, SPECIAL_GRADIENT, myFrame } from '../lib/cosmetics';
import { Avatar } from '../components/Avatar';
import { Fireworks } from '../components/Fireworks';
import { sfx } from '../lib/audio';
import { useCalm } from '../lib/motion';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ New Year 2027
 * The countdown on New Year's Eve (fireworks when it strikes), the New Year gift, the year-end candy exchange,
 * and "Your 2026 in Nightfalls" told as a story. */

const GOLD = '#ffd98a';
const two = (n: number) => String(Math.max(0, n)).padStart(2, '0');

const giftText = (r: Reward) => [r.coins && `🌟 ${r.coins}`, r.std && `✧ ${r.std}`, r.enh && `✦ ${r.enh}`].filter(Boolean).join(' · ');

/** A small rocket: waiting (dim, with its night's number), ready (its fuse sparking), or launched (a burst of light). */
function Rocket({ state, n }: { state: 'locked' | 'ready' | 'done'; n: number }) {
  if (state === 'done') return (
    <svg width="44" height="52" viewBox="0 0 44 52" aria-hidden>
      {Array.from({ length: 10 }, (_, k) => { const a = (k * 36 * Math.PI) / 180; return <line key={k} x1={22 + Math.cos(a) * 5} y1={22 + Math.sin(a) * 5} x2={22 + Math.cos(a) * (k % 2 ? 13 : 17)} y2={22 + Math.sin(a) * (k % 2 ? 13 : 17)} stroke={k % 3 ? '#ffd98a' : '#ff8ac8'} strokeWidth="2" strokeLinecap="round" />; })}
      <circle cx="22" cy="22" r="4" fill="#fff7d6" />
      <text x="22" y="49" textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffd98a">✓</text>
    </svg>
  );
  const on = state === 'ready';
  return (
    <svg width="44" height="52" viewBox="0 0 44 52" aria-hidden className={on ? 'float' : ''} style={{ opacity: on ? 1 : 0.4 }}>
      <path d="M22 4 C29 11 30 22 28 33 L16 33 C14 22 15 11 22 4 Z" fill={on ? '#e9e2ff' : '#8f88b0'} stroke={on ? '#b48cff' : '#5a5478'} strokeWidth="1.2" />
      <path d="M22 4 C25.5 7.5 27 10.5 27.6 13 L16.4 13 C17 10.5 18.5 7.5 22 4 Z" fill={on ? '#ff6f9f' : '#6a6488'} />
      <circle cx="22" cy="21" r="3.6" fill={on ? '#6fe3ff' : '#4a4466'} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.8" />
      <path d="M16 26 L10 35 L16 33 Z M28 26 L34 35 L28 33 Z" fill={on ? '#ffd36b' : '#6a6488'} />
      <text x="22" y="31" textAnchor="middle" fontSize="6.5" fontWeight="800" fill={on ? '#3a2a7a' : '#2a2540'}>{n}</text>
      {on && <path d="M19 34 Q22 46 25 34 Z" fill="#ffb347"><animate attributeName="d" values="M19 34 Q22 44 25 34 Z;M19 34 Q22 49 25 34 Z;M19 34 Q22 44 25 34 Z" dur="0.4s" repeatCount="indefinite" /></path>}
    </svg>
  );
}

/** Nine Nights to the new year: a rocket opens each night; launching it gives its gift, and the ninth the Eternal frame. */
function NineNights({ now, onLaunch }: { now: number; onLaunch: () => void }) {
  const prefs = usePrefs();
  useNy();
  const open = nightsOpen(now);
  return (
    <section data-ny-nights className="mt-8 rounded-[22px] border p-4" style={{ borderColor: '#b48cff66', background: 'radial-gradient(80% 90% at 100% 0%, rgba(255,138,200,0.18), transparent 70%), linear-gradient(160deg, rgba(58,42,122,0.6), rgba(10,8,32,0.65))' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-[0.35em]" style={{ color: GOLD }}>{t('Nine Nights to {y}', { y: NY_YEAR })}</div>
          <p className="mt-1 text-[12px] text-white/70">{t('A rocket opens every night until the 30th. Launch it for a gift; a missed night waits until midnight on the 31st.')}</p>
        </div>
        <span className="shrink-0 rounded-full border border-[#ffd98a]/50 bg-black/40 px-3 py-1 text-[12px] font-bold" data-ny-days>{t('{n} days to go', { n: daysToNewYear(now) })}</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-9">
        {Array.from({ length: NIGHTS }, (_, i) => {
          const n = i + 1, done = launched(n), ready = n <= open && !done;
          const r = NIGHT_REWARDS[i];
          return (
            <button key={n} type="button" data-rocket={n} disabled={!ready} onClick={() => {
              const got = launch(n);
              if (!got) return;
              sfx.success();
              onLaunch();
              toast(n === NIGHTS ? t('Eternal frame received: {item}', { item: t(itemById(NIGHTS_FRAME)!.name) }) : t('Night {n}: {gift}', { n, gift: giftText(got) }), 'success');
            }} className="flex flex-col items-center rounded-[14px] border px-1 pb-2 pt-1 text-center transition-transform active:scale-95" style={{ borderColor: ready ? '#ffd98a99' : 'rgba(255,255,255,0.1)', background: ready ? 'rgba(255,217,138,0.12)' : 'rgba(0,0,0,0.3)' }}>
              <Rocket state={done ? 'done' : ready ? 'ready' : 'locked'} n={n} />
              <span className="text-[11px] font-bold">{t('Night {n}', { n })}</span>
              <span className="text-[10px] leading-tight text-white/60">{n === NIGHTS ? `${giftText(r)} · ${t('frame')}` : giftText(r)}</span>
              {ready && <span className="mt-1 rounded-full px-2 py-[1px] text-[10px] font-black text-[#1a0f2a]" style={{ background: GOLD }}>{t('Launch')}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-[16px] bg-black/30 p-2 pr-3">
        <span className="relative mx-6 my-6 flex h-[56px] w-[56px] shrink-0 items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={NIGHTS_FRAME} size={56} ring={false} /></span>
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.25em]" style={{ background: RARITY_GRADIENT.eternal, WebkitBackgroundClip: 'text', color: 'transparent' }}>{t(RARITY.eternal.name)} · {t('night 9')}</div>
          <div className="title text-[1.25rem] leading-tight">{t(itemById(NIGHTS_FRAME)!.name)}</div>
          <div className="text-[12px] text-white/70">{ownsFrame(NIGHTS_FRAME) ? t('Owned') : t('Nine sparklers light one by one, then flare together for 2027. Only in this run-up.')}</div>
        </div>
      </div>
    </section>
  );
}

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return now;
}

export function NewYear() {
  const prefs = usePrefs();
  useNy();
  const x = useXmas();
  const now = useNow();
  const struck = nyStruck(now);
  const left = MIDNIGHT() - now;
  const [story, setStory] = useState(false);
  const [burst, setBurst] = useState(0);
  // the moment it strikes midnight with the screen open
  useEffect(() => { if (struck && left > -2000) { setBurst((b) => b + 1); sfx.wishFanfare?.(4); } }, [struck]);
  const days = Math.floor(left / 86400000), h = Math.floor((left % 86400000) / 3600000), m = Math.floor((left % 3600000) / 60000), s = Math.floor((left % 60000) / 1000);
  return (
    <div className="relative min-h-full overflow-hidden pb-16 text-white" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(120,90,255,0.35), transparent 70%), radial-gradient(70% 50% at 50% 100%, rgba(255,140,60,0.18), transparent 70%), linear-gradient(180deg, #0a0820, #05040e)' }}>
      <Fireworks key={burst} rate={struck ? 0.8 : left < 60000 ? 0.6 : 0.25} burst={struck ? 4 : burst > 0 ? 3 : 0} z={1} className="fixed inset-0" />
      <div className="relative z-10 mx-auto max-w-3xl px-4 pt-12">
        <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate('/'); }} className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[13px]">← {t('Back')}</button>
        <div className="mt-8 text-center" data-ny-head>
          {struck ? (
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12 }}>
              <div className="text-[12px] font-bold uppercase tracking-[0.5em]" style={{ color: GOLD }}>✦ {t('Happy New Year')} ✦</div>
              <div className="title mt-2 text-[clamp(5rem,26vw,9rem)] leading-none" style={{ background: 'linear-gradient(180deg, #fff7d6, #ffd24a 50%, #ff8a3a)', WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 0 30px rgba(255,190,90,0.5))' }}>{NY_YEAR}</div>
            </motion.div>
          ) : (
            <>
              <div className="text-[12px] font-bold uppercase tracking-[0.5em]" style={{ color: GOLD }}>{t('Countdown to {y}', { y: NY_YEAR })}</div>
              <div className="title mt-3 flex items-end justify-center gap-2 text-[clamp(3rem,15vw,6rem)] leading-none tabular-nums" data-countdown>
                {days > 0 && (
                  <span className="flex items-end gap-1" data-countdown-days>
                    <span className="inline-block min-w-[1.3em] rounded-[14px] bg-white/10 px-2 py-1" style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.15)' }}>{days}</span>
                    <span className="pb-2 text-[0.3em] font-bold uppercase tracking-[0.2em] opacity-70">{t('days')}</span>
                  </span>
                )}
                {[two(h), two(m), two(s)].map((v, i) => (
                  <span key={i} className="flex items-end gap-2">
                    {i > 0 && <span className="pb-2 text-[0.5em] opacity-60">:</span>}
                    <motion.span key={v} initial={{ y: -12, opacity: 0.3 }} animate={{ y: 0, opacity: 1 }} className="inline-block min-w-[1.3em] rounded-[14px] bg-white/10 px-2 py-1" style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.15)' }}>{v}</motion.span>
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[13px] text-white/70">{t('Keep this screen open at midnight for the fireworks.')}</p>
            </>
          )}
        </div>

        {/* the run-up: a rocket for each of the nine nights before New Year's Eve */}
        {nightsOn(now) && <NineNights now={now} onLaunch={() => setBurst((b) => b + 1)} />}

        {/* New Year's Eve: a Special frame for whoever is here on the last night of the year */}
        {eveOn(now) && (
          <section data-ny-eve className="mt-8 flex items-center gap-2 rounded-[18px] border p-3 pr-4" style={{ borderColor: '#ff5f8a88', background: 'linear-gradient(120deg, rgba(255,95,138,0.18), rgba(255,211,107,0.12))' }}>
            <span className="relative mx-7 my-7 flex h-[64px] w-[64px] shrink-0 items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={EVE_FRAME} size={64} ring={false} /></span>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-[0.25em]" style={{ background: SPECIAL_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent' }}>{t('Special · tonight only')}</div>
              <div className="title text-[1.3rem] leading-tight">{t(itemById(EVE_FRAME)!.name)}</div>
              <div className="text-[12px] text-white/70">{t('For everyone here on the last night of {y}. It will never come back.', { y: NY_YEAR - 1 })}</div>
              <button type="button" data-ny-eve-claim disabled={!eveReady(now)} onClick={() => { if (claimEve()) { sfx.success(); setBurst((b) => b + 1); toast(t('Special frame received: {item}', { item: t(itemById(EVE_FRAME)!.name) }), 'success'); } }} className="mt-2 rounded-full px-4 py-1.5 text-[13px] font-bold text-[#2a0a14] disabled:opacity-45" style={{ background: SPECIAL_GRADIENT }}>{eveReady(now) ? t('Claim') : t('Claimed')}</button>
            </div>
          </section>
        )}

        {/* the New Year gift */}
        {struck && (
          <section className="mt-8 flex items-center gap-2 rounded-[18px] border p-3 pr-4" style={{ borderColor: `${GOLD}66`, background: 'linear-gradient(120deg, rgba(255,210,74,0.18), rgba(255,138,58,0.1))' }}>
            <span className="relative mx-5 my-5 flex h-[56px] w-[56px] shrink-0 items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={NY_GIFT_FRAME} size={56} ring={false} /></span>
            <div className="min-w-0 flex-1">
              <div className="title text-[1.4rem]" style={{ color: GOLD }}>🎁 {t('New Year gift')}</div>
              <div className="text-[13px] text-white/75">🌟 {NY_GIFT.coins?.toLocaleString('id-ID')} · ✦ {NY_GIFT.enh} {t('Enhanced Night’s Fate')}</div>
              <div className="text-[12px]"><span style={{ background: SPECIAL_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent', fontWeight: 700 }}>{t('Special')}</span> <span className="text-white/75">· {t(itemById(NY_GIFT_FRAME)!.name)} · {t('only this week, never again')}</span></div>
              <button type="button" data-ny-gift disabled={!giftReady()} onClick={() => { if (claimGift()) { sfx.success(); setBurst((b) => b + 1); toast(t('Happy New Year! Gift received.'), 'success'); } }} className="mt-2 rounded-full px-4 py-1.5 text-[14px] font-bold text-[#2a1a04] disabled:opacity-45" style={{ background: GOLD }}>{giftReady() ? t('Open') : t('Opened')}</button>
            </div>

          </section>
        )}

        {/* Your 2026 */}
        <section data-wrap-entry className="relative mt-5 overflow-hidden rounded-[22px] p-[1.5px]" style={{ background: 'linear-gradient(120deg, #ffd98a, #ff8ac8, #b48cff, #7cc4ff)' }}>
          <div className="relative overflow-hidden rounded-[21px] p-5" style={{ background: 'radial-gradient(70% 90% at 100% 0%, rgba(255,138,200,0.35), transparent 70%), radial-gradient(60% 80% at 0% 100%, rgba(124,196,255,0.25), transparent 70%), #0d0a22' }}>
            <div className="text-[11px] font-black uppercase tracking-[0.35em] text-white/70">{t('Your year')} · {NY_YEAR - 1}</div>
            <div className="title mt-1 text-[2.6rem] leading-[0.95]">Nightfalls <span style={{ background: 'linear-gradient(90deg, #ffd98a, #ff8ac8 45%, #b48cff 75%, #7cc4ff)', WebkitBackgroundClip: 'text', color: 'transparent' }}>Wrapped</span></div>
            <p className="mt-2 text-[13px] text-white/75">{t('Every game, every wish, every flight to the moon. A look back, with a picture to share.')}</p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[12px] font-bold">
              {['🔪', '🌙', '✦', '🎁', '🏆'].map((e, k) => <motion.span key={k} className="rounded-full bg-white/10 px-2.5 py-1" animate={{ y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: k * 0.25 }}>{e}</motion.span>)}
            </div>
            <button type="button" data-ny-story onClick={() => { sfx.click(); setStory(true); }} className="mt-4 w-full rounded-[14px] py-3.5 text-[16px] font-black text-[#1a0f2a]" style={{ background: 'linear-gradient(90deg, #ffd98a, #ff8ac8 45%, #b48cff 75%, #7cc4ff)', boxShadow: '0 0 30px rgba(255,138,200,0.35)' }}>▶ {t('Watch my Wrapped')}</button>
          </div>
        </section>

        {/* the year-end exchange */}
        {exchangeOn(now) && (
          <section className="mt-5 rounded-[18px] border border-white/15 bg-black/35 p-4">
            <div className="flex items-center justify-between">
              <h2 className="title text-[1.4rem]" style={{ color: GOLD }}>{t('Year-end exchange')}</h2>
              <span className="rounded-full border border-[#ffd98a]/50 bg-black/40 px-3 py-1 text-[14px] font-bold tabular-nums" data-candy>🍪 {x.candy}</span>
            </div>
            <p className="mt-1 text-[12px] text-white/65">{t('Leftover gingerbread turn into Stardust, Fates and the Midnight Fireworks frame until 7 January.')}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {EXCHANGE.map((it) => {
                const left2 = it.limit ? it.limit - exBought(it.id) : null;
                return (
                  <div key={it.id} data-ex={it.id} className="flex items-center gap-3 rounded-[12px] border border-white/10 bg-black/40 p-2.5 sm:flex-col sm:text-center">
                    {it.item
                      ? <span className="relative mx-4 my-4 flex h-[40px] w-[40px] shrink-0 items-center justify-center sm:mx-auto sm:my-6"><Avatar index={prefs.avatar} photo={prefs.photo} frame={it.item} size={40} ring={false} /></span>
                      : <span className="text-[26px]">{it.reward.enh ? '✦' : it.reward.std ? '✧' : '🌟'}</span>}
                    <div className="min-w-0 flex-1">
                      {it.item && <div className="text-[10px] font-bold uppercase tracking-wider" style={{ background: RARITY_GRADIENT[itemById(it.item)!.rarity], WebkitBackgroundClip: 'text', color: 'transparent' }}>{t(RARITY[itemById(it.item)!.rarity].name)}</div>}
                      <div className="text-[14px] font-bold">{t(it.name)}</div>
                      <div className="text-[11px] text-white/55">{it.item ? (ownsFrame(it.item) ? t('Owned') : t('Only in this exchange')) : left2 !== null ? t('{n} left', { n: left2 }) : t('No limit')}</div>
                    </div>
                    <button type="button" disabled={left2 === 0 || (!!it.item && ownsFrame(it.item))} onClick={() => { const e = exchange(it); if (e) { sfx.error(); toast(t(e), 'warn'); } else { sfx.coin(); toast(t('Bought: {item}', { item: t(it.name) }), 'success'); } }} className="shrink-0 rounded-full bg-[#d0142c] px-3 py-1.5 text-[13px] font-bold disabled:opacity-40 sm:w-full">🍪 {it.price}</button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
      <AnimatePresence>{story && <YearStory onClose={() => setStory(false)} name={prefs.name} avatar={prefs.avatar} photo={prefs.photo} frame={myFrame()} />}</AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------ Nightfalls Wrapped: the story of the year
 * Told like a story: each slide sets up a line, then the number counts up. Hold to pause, tap the left side to go
 * back, the right side to go on. It ends on a card with everything at once and a picture to share. */
const WRAP_GRAD = 'linear-gradient(90deg, #ffd98a, #ff8ac8 45%, #b48cff 75%, #7cc4ff)';
interface Slide { key: string; a: string; b: string; base: string; render: (r: YearRecap) => React.ReactNode }

/** a number that counts up once its slide shows */
function CountUp({ to, delay = 0.35, dur = 1.5, suffix = '' }: { to: number; delay?: number; dur?: number; suffix?: string }) {
  const calm = useCalm();
  const [v, setV] = useState(calm ? to : 0);
  useEffect(() => {
    if (calm || to <= 0) { setV(to); return; }
    let raf = 0;
    const start = performance.now() + delay * 1000;
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / (dur * 1000)));
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, calm]);
  return <>{v.toLocaleString('id-ID')}{suffix}</>;
}

/** the slide's sky: two slow glowing blobs and a few stars */
const STARS = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37.7) % 100, y: (i * 61.3) % 100, s: 1 + (i % 3), d: (i % 5) * 0.7 }));
function Sky({ a, b, base }: { a: string; b: string; base: string }) {
  const calm = useCalm();
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: base, transition: 'background 0.7s' }}>
      <motion.div className="absolute -left-[20%] -top-[15%] h-[70vmax] w-[70vmax] rounded-full opacity-60 blur-[80px]" style={{ background: a }} animate={calm ? undefined : { x: ['0%', '18%', '0%'], y: ['0%', '12%', '0%'] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div className="absolute -bottom-[20%] -right-[20%] h-[65vmax] w-[65vmax] rounded-full opacity-50 blur-[90px]" style={{ background: b }} animate={calm ? undefined : { x: ['0%', '-15%', '0%'], y: ['0%', '-10%', '0%'] }} transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }} />
      {STARS.map((s, i) => (
        <motion.span key={i} className="absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s }} animate={calm ? { opacity: 0.5 } : { opacity: [0.15, 0.9, 0.15] }} transition={{ duration: 3 + s.d, repeat: Infinity, delay: s.d }} />
      ))}
    </div>
  );
}

/** a small line that sets up what comes next */
const Hook = ({ children, d = 0.1 }: { children: React.ReactNode; d?: number }) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d, duration: 0.5 }} className="text-center text-[13px] font-bold uppercase tracking-[0.35em] text-white/70">{children}</motion.div>
);
const Big = ({ children, c = '#fff', d = 0.3 }: { children: React.ReactNode; c?: string; d?: number }) => (
  <motion.div initial={{ scale: 0.4, opacity: 0, filter: 'blur(12px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ type: 'spring', stiffness: 130, damping: 13, delay: d }} className="title mt-3 text-center text-[clamp(4.2rem,24vw,8rem)] leading-none tabular-nums" style={{ color: c, textShadow: `0 0 40px ${c}88` }}>{children}</motion.div>
);
const Line = ({ children, d = 0.9 }: { children: React.ReactNode; d?: number }) => (
  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d }} className="mt-3 text-center text-[16px] text-white/85">{children}</motion.div>
);
/** a bar that fills to a share */
const Bar = ({ k, c, d = 1.1 }: { k: number; c: string; d?: number }) => (
  <div className="mx-auto mt-2 h-3 w-full max-w-[280px] overflow-hidden rounded-full bg-white/15">
    <motion.div className="h-full rounded-full" style={{ background: c, boxShadow: `0 0 14px ${c}` }} initial={{ width: '0%' }} animate={{ width: `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%` }} transition={{ delay: d, duration: 1.2, ease: 'easeOut' }} />
  </div>
);
const Chip = ({ children, d = 1.2 }: { children: React.ReactNode; d?: number }) => (
  <motion.span initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: d, type: 'spring', stiffness: 200, damping: 14 }} className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[13px] font-bold backdrop-blur">{children}</motion.span>
);
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

function YearStory({ onClose, name, avatar, photo, frame }: { onClose: () => void; name: string; avatar: number; photo?: string; frame?: string }) {
  const r = yearRecap();
  const year = NY_YEAR - 1;
  const rarest = r.rarest ? itemById(r.rarest.id) : undefined;
  const rareColor = r.rarest ? (r.rarest.rarity === 'mythical' ? '#ff8a9a' : RARITY[r.rarest.rarity as 'legendary']?.color ?? '#fff') : '#fff';
  const topMafia = r.mafia >= r.uc;
  const slides: Slide[] = [
    { key: 'intro', a: '#6a3cff', b: '#ff5fa8', base: '#0a0820', render: () => (
      <div className="text-center">
        <motion.div initial={{ scale: 0.4, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 110, damping: 12 }} className="relative mx-auto mb-6 w-fit">
          <motion.span aria-hidden className="absolute -inset-3 rounded-full" style={{ background: 'conic-gradient(from 0deg, #ffd98a, #ff8ac8, #b48cff, #7cc4ff, #ffd98a)', filter: 'blur(6px)', opacity: 0.85 }} animate={{ rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }} />
          <span className="relative block"><Avatar index={avatar} photo={photo} frame={frame} size={104} /></span>
        </motion.div>
        <Hook d={0.4}>{name || t('Detective')}</Hook>
        <motion.div initial={{ opacity: 0, letterSpacing: '0.6em' }} animate={{ opacity: 1, letterSpacing: '0.18em' }} transition={{ delay: 0.6, duration: 1 }} className="mt-4 text-[15px] font-black uppercase text-white/90">Nightfalls</motion.div>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, type: 'spring', stiffness: 120, damping: 14 }} className="title text-[clamp(3.4rem,17vw,5.6rem)] leading-[0.9]" style={{ background: WRAP_GRAD, backgroundSize: '200% 100%', WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 0 24px rgba(255,138,200,0.45))' }}>Wrapped</motion.div>
        <motion.div initial={{ opacity: 0, scale: 1.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.3, duration: 0.6 }} className="title text-[clamp(2.6rem,12vw,4rem)] leading-none text-white">{year}</motion.div>
        <Line d={1.9}>{t('Ready to see your year?')}</Line>
      </div>) },
    { key: 'games', a: '#ff3a5a', b: '#ff9a3a', base: '#140208', render: (y) => (
      <div>
        <Hook>{t('This year you played')}</Hook>
        <Big c="#ff8a96"><CountUp to={y.games} /></Big>
        <Line d={1.4}>{t('games of Nightfalls')}</Line>
        {y.games > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }} className="mt-6 text-center">
            <div className="text-[13px] text-white/70">{t('You won {p}% of them', { p: pct(y.wins, y.games) })}</div>
            <Bar k={y.wins / Math.max(1, y.games)} c="#ffd24a" d={2} />
            {y.online > 0 && <div className="mt-3 text-[13px] text-white/70">🌐 {t('{n} played online with friends', { n: y.online })}</div>}
          </motion.div>
        )}
      </div>) },
    { key: 'mode', a: '#a0143a', b: '#3a4aff', base: '#0c0414', render: (y) => (
      <div className="text-center">
        <Hook>{t('Your favourite game')}</Hook>
        <motion.div initial={{ scale: 0.3, opacity: 0, rotate: topMafia ? -25 : 25 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 140, damping: 10, delay: 0.4 }} className="mt-4 text-[5rem] leading-none">{topMafia ? '🔪' : '🕵️'}</motion.div>
        <Big c={topMafia ? '#ff6b78' : '#7cc4ff'} d={0.7}>{topMafia ? t('Mafia') : t('Undercover')}</Big>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }} className="mx-auto mt-6 max-w-[300px]">
          <div className="flex justify-between text-[12px] font-bold text-white/75"><span>🔪 {t('Mafia')} ×{y.mafia}</span><span>🕵️ {t('Undercover')} ×{y.uc}</span></div>
          <div className="mt-1.5 flex h-3 overflow-hidden rounded-full bg-white/15">
            <motion.div style={{ background: '#ff6b78' }} initial={{ width: '0%' }} animate={{ width: `${pct(y.mafia, y.mafia + y.uc)}%` }} transition={{ delay: 1.6, duration: 1.1 }} />
            <motion.div style={{ background: '#7cc4ff' }} initial={{ width: '0%' }} animate={{ width: `${y.mafia + y.uc ? 100 - pct(y.mafia, y.mafia + y.uc) : 0}%` }} transition={{ delay: 1.6, duration: 1.1 }} />
          </div>
        </motion.div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {y.roles > 0 && <Chip d={2.1}>🎭 {t('{n} roles tried', { n: y.roles })}</Chip>}
          {y.bestStreak > 1 && <Chip d={2.3}>🔥 {t('{n} wins in a row', { n: y.bestStreak })}</Chip>}
        </div>
      </div>) },
    { key: 'wishes', a: '#2a6aff', b: '#b48cff', base: '#04081a', render: (y) => (
      <div className="text-center">
        <Hook>{t('You made a wish')}</Hook>
        <Big c="#9fd8ff"><CountUp to={y.pulls} /></Big>
        <Line d={1.4}>{t('times under the stars')}</Line>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Chip d={1.8}>🖼️ {t('{n} skins collected', { n: y.owned })}</Chip>
          {y.mythicals > 0 && <Chip d={2}>✦ {t('{n} Mythical', { n: y.mythicals })}</Chip>}
        </div>
      </div>) },
    ...(r.rarest ? [{ key: 'rarest', a: rareColor, b: '#ffd98a', base: '#0e0612', render: (y: YearRecap) => (
      <div className="text-center">
        <Hook>{t('And your rarest find was…')}</Hook>
        <motion.div initial={{ scale: 0, rotate: -180, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ delay: 1, type: 'spring', stiffness: 90, damping: 11 }} className="relative mx-auto mt-10 w-fit">
          <motion.span aria-hidden className="absolute left-1/2 top-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(circle, ${rareColor}aa, transparent 65%)` }} animate={{ scale: [0.9, 1.15, 0.9] }} transition={{ duration: 2.4, repeat: Infinity }} />
          <motion.span aria-hidden className="absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2" style={{ background: `repeating-conic-gradient(from 0deg, ${rareColor}55 0deg 6deg, transparent 6deg 20deg)`, maskImage: 'radial-gradient(circle, black 30%, transparent 70%)', WebkitMaskImage: 'radial-gradient(circle, black 30%, transparent 70%)' }} animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: 'linear' }} />
          <span className="relative block p-6">
            {rarest && !rarest.slot ? <Avatar index={avatar} photo={photo} frame={rarest.id} size={96} ring={false} /> : <span className="block text-[4rem]">✦</span>}
          </span>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8 }} className="mt-8">
          <div className="text-[12px] font-black uppercase tracking-[0.35em]" style={{ background: RARITY_GRADIENT[y.rarest!.rarity as 'legendary'] ?? rareColor, WebkitBackgroundClip: 'text', color: 'transparent' }}>{t(RARITY[y.rarest!.rarity as 'legendary']?.name ?? '')}</div>
          <div className="title mt-1 text-[clamp(2rem,9vw,2.8rem)] leading-tight">{t(y.rarest!.name)}</div>
        </motion.div>
      </div>) }] : []),
    { key: 'luna', a: '#3a5aaa', b: '#cfe3ff', base: '#050818', render: (y) => (
      <div className="text-center">
        <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1.6, ease: 'easeOut' }} className="mx-auto mb-2 h-16 w-16 rounded-full" style={{ background: 'radial-gradient(circle at 35% 35%, #fffbe8, #e8dcae 55%, #b8a878)', boxShadow: '0 0 60px rgba(255,245,200,0.6)' }} />
        <Hook d={0.5}>{t('Luna flew as high as')}</Hook>
        <Big c="#e6f0ff" d={0.7}><CountUp to={y.deepBest} delay={0.8} suffix=" m" /></Big>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Chip d={1.8}>🌙 {t('{n} days flown', { n: y.deepDays })}</Chip>
          <Chip d={2}>🔍 {t('{n} cases solved', { n: y.cases })}</Chip>
          {y.heists > 0 && <Chip d={2.2}>💰 {t('{n} heists', { n: y.heists })}</Chip>}
        </div>
      </div>) },
    ...(r.pfDays > 0 ? [{ key: 'profiler', a: '#8a5a2a', b: '#f2c46b', base: '#120a04', render: (y: YearRecap) => (
      <div className="text-center">
        <Hook>{t('Your best Profiler case earned')}</Hook>
        <Big c="#f2c46b" d={0.7}>{starText(y.pfBest)}<span className="text-[0.45em]"> ★</span></Big>
        <div className="mx-auto mt-4 flex w-fit gap-1.5">
          {Array.from({ length: 5 }, (_, i) => (
            <motion.span key={i} className="text-[2rem] leading-none" style={{ color: i < Math.floor(y.pfBest) ? '#f2c46b' : i < y.pfBest ? '#c9a24e' : 'rgba(255,255,255,0.15)', textShadow: i < y.pfBest ? '0 0 14px rgba(242,196,107,0.7)' : undefined }} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 1.1 + i * 0.15, type: 'spring', stiffness: 200, damping: 12 }}>{i < y.pfBest ? '★' : '☆'}</motion.span>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Chip d={2}>🕵️ {t('{n} daily cases', { n: y.pfDays })}</Chip>
          <Chip d={2.2}>★ {t('{n} stars in all', { n: starText(y.pfStars) })}</Chip>
          {y.pfPerfect > 0 && <Chip d={2.4}>🏆 {t('{n} perfect reads', { n: y.pfPerfect })}</Chip>}
        </div>
      </div>) }] : []),
    { key: 'advent', a: '#1f8a3a', b: '#d0142c', base: '#04100a', render: (y) => (
      <div className="text-center">
        <Hook>{t('This December you opened')}</Hook>
        <Big c="#ffd98a">{y.advent}<span className="text-[0.4em] text-white/60">/25</span></Big>
        <Line d={1.1}>{t('advent doors')}</Line>
        <div className="mx-auto mt-5 grid w-fit grid-cols-5 gap-1.5">
          {Array.from({ length: 25 }, (_, i) => (
            <motion.span key={i} className="h-5 w-5 rounded-[5px]" style={{ background: i < y.advent ? '#ffd98a' : 'rgba(255,255,255,0.12)', boxShadow: i < y.advent ? '0 0 8px #ffd98a' : undefined }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.3 + i * 0.04 }} />
          ))}
        </div>
        {y.candy > 0 && <Line d={2.6}>🍪 {t('{n} gingerbread left', { n: y.candy })}</Line>}
      </div>) },
    { key: 'title', a: '#ff9a3a', b: '#ffd24a', base: '#140a02', render: (y) => (
      <div className="text-center">
        <Hook>{t('So your title for {y} is', { y: year })}</Hook>
        <motion.div initial={{ scale: 0.2, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 110, damping: 9, delay: 1.1 }} className="title mt-6 text-[clamp(2.6rem,12vw,4rem)] leading-[1.02]" style={{ color: GOLD, textShadow: '0 0 40px rgba(255,210,74,0.6)' }}>{t(y.title)}</motion.div>
        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.7, duration: 0.7 }} className="mx-auto mt-5 h-[2px] w-40" style={{ background: WRAP_GRAD }} />
      </div>) },
    { key: 'card', a: '#6a3cff', b: '#ff8ac8', base: '#08061a', render: (y) => (
      <div className="text-center">
        <motion.div initial={{ y: 40, opacity: 0, rotateX: 30 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} transition={{ type: 'spring', stiffness: 100, damping: 14 }} className="relative overflow-hidden rounded-[24px] border border-white/20 p-5 text-left" style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))', backdropFilter: 'blur(10px)', boxShadow: '0 20px 60px rgba(0,0,0,0.45)' }} data-wrap-card>
          <div aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: WRAP_GRAD }} />
          <div className="flex items-center gap-3">
            <Avatar index={avatar} photo={photo} frame={frame} size={52} />
            <div className="min-w-0">
              <div className="truncate text-[15px] font-bold">{name || t('Detective')}</div>
              <div className="text-[11px] font-black uppercase tracking-[0.25em]" style={{ background: WRAP_GRAD, WebkitBackgroundClip: 'text', color: 'transparent' }}>Nightfalls Wrapped {year}</div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {([[y.games, t('games played')], [y.wins, t('wins')], [y.pulls, t('wishes made')], [y.owned, t('skins collected')], [`${y.deepBest.toLocaleString('id-ID')} m`, t('Luna’s highest flight')], [`${y.advent}/25`, t('advent doors opened')], [`${starText(y.pfBest)} ★`, t('best Profiler case')], [y.pfDays, t('Profiler daily cases')]] as [number | string, string][]).map(([n, l], i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.08 }} className="rounded-[14px] bg-black/25 px-3 py-2">
                <div className="title text-[1.6rem] leading-none tabular-nums">{typeof n === 'number' ? n.toLocaleString('id-ID') : n}</div>
                <div className="mt-0.5 text-[11px] text-white/65">{l}</div>
              </motion.div>
            ))}
          </div>
          <div className="mt-4 text-[10px] font-bold uppercase tracking-[0.3em] text-white/55">{t('Your title for {y}', { y: year })}</div>
          <div className="title text-[1.5rem] leading-tight" style={{ color: GOLD }}>{t(y.title)}</div>
        </motion.div>
        <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1 }} type="button" data-ny-share onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); void shareYear(y, name); }} className="mt-5 rounded-full px-7 py-3 text-[15px] font-bold text-[#1a0f2a]" style={{ background: WRAP_GRAD, boxShadow: '0 0 30px rgba(255,138,200,0.45)' }}>📤 {t('Share my year')}</motion.button>
        <Line d={1.3}>{t('See you in {y}!', { y: NY_YEAR })}</Line>
      </div>) }
  ];
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  const lastI = slides.length - 1;
  const go = (n: number) => {
    if (n > lastI) { onClose(); return; }
    const k = Math.max(0, n);
    if (k !== i) { sfx.whoosh?.(); if (slides[k].key === 'title' || slides[k].key === 'rarest') setTimeout(() => sfx.reveal?.(), 900); }
    setI(k);
  };
  const ms = slides[i].key === 'intro' ? 4200 : slides[i].key === 'rarest' || slides[i].key === 'title' ? 5600 : 6000;
  // how far this slide has run; holding stops the clock
  const [run, setRun] = useState(0);
  useEffect(() => { setRun(0); }, [i]);
  useEffect(() => {
    if (i === lastI || held) return;
    const id = setInterval(() => setRun((v) => v + 100), 100);
    return () => clearInterval(id);
  }, [i, held]);
  useEffect(() => { if (i < lastI && run >= ms) go(i + 1); }, [run]);
  const s = slides[i];
  return (
    <motion.div className="fixed inset-0 z-[90] flex select-none flex-col text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-story-slide={i}
      onPointerDown={() => setHeld(true)} onPointerUp={(e) => { setHeld(false); const w = (e.currentTarget as HTMLElement).clientWidth; go(e.clientX < w * 0.3 ? i - 1 : i + 1); }} onPointerLeave={() => setHeld(false)} onPointerCancel={() => setHeld(false)}>
      <Sky a={s.a} b={s.b} base={s.base} />
      {(s.key === 'title' || s.key === 'card') && <Fireworks key={s.key} rate={0.35} burst={2} z={0} className="absolute inset-0 opacity-60" />}
      <div className="relative z-10 flex gap-1 px-3 pt-3">
        {slides.map((sl, k) => (
          <div key={sl.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
            <div className="h-full bg-white" style={{ width: `${k < i || (k === i && i === lastI) ? 100 : k === i ? Math.min(100, (run / ms) * 100) : 0}%`, transition: k === i && run > 0 ? 'width 0.1s linear' : 'none' }} />
          </div>
        ))}
      </div>
      <div className="relative z-10 flex items-center justify-between px-4 pt-3">
        <span className="text-[11px] font-black uppercase tracking-[0.3em]" style={{ background: WRAP_GRAD, WebkitBackgroundClip: 'text', color: 'transparent' }}>Nightfalls Wrapped</span>
        <button type="button" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onClose(); }} className="rounded-full bg-black/30 px-3 py-1 text-[13px]">✕</button>
      </div>
      <div className="relative z-10 flex flex-1 items-center justify-center px-6" style={{ perspective: 900 }}>
        <AnimatePresence mode="wait"><motion.div key={s.key} initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -30, scale: 1.03 }} transition={{ duration: 0.45 }} className="w-full max-w-md">{s.render(r)}</motion.div></AnimatePresence>
      </div>
      <div className="relative z-10 pb-6 text-center text-[11px] uppercase tracking-[0.3em] text-white/45">{held ? t('Paused') : i === lastI ? t('Tap to close') : t('Tap to continue · hold to pause')}</div>
    </motion.div>
  );
}

/** The year as a story-sized picture to share. */
async function shareYear(y: YearRecap, name: string) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); if (!g) return;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a1260'); bg.addColorStop(0.55, '#0a0820'); bg.addColorStop(1, '#2a0a24');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // two glows
  const glow = (x: number, yy: number, r: number, col: string) => { const rg = g.createRadialGradient(x, yy, 0, x, yy, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); };
  glow(180, 260, 620, 'rgba(255,95,168,0.35)'); glow(940, 1500, 700, 'rgba(124,196,255,0.28)');
  // stars
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + (i % 5) * 0.15})`; g.beginPath(); g.arc((i * 377) % W, (i * 613) % H, 1 + (i % 3), 0, Math.PI * 2); g.fill(); }
  // a firework over the title
  const cols = ['#ffd98a', '#ff8ac8', '#b48cff', '#7cc4ff'];
  for (let b = 0; b < 3; b++) { const cx = 220 + b * 320, cy = 190 + (b % 2) * 70; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, rr = 50 + (i % 4) * 22; g.fillStyle = cols[(b + i) % 4]; g.globalAlpha = 0.75; g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 4, 0, Math.PI * 2); g.fill(); } }
  g.globalAlpha = 1; g.textAlign = 'center';
  const grad = g.createLinearGradient(140, 0, W - 140, 0); grad.addColorStop(0, '#ffd98a'); grad.addColorStop(0.45, '#ff8ac8'); grad.addColorStop(0.75, '#b48cff'); grad.addColorStop(1, '#7cc4ff');
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = '700 36px system-ui, sans-serif'; g.fillText(`${(name || '').toUpperCase()}${name ? '  ·  ' : ''}NIGHTFALLS`, W / 2, 430);
  g.fillStyle = grad; g.font = '900 170px system-ui, sans-serif'; g.fillText('WRAPPED', W / 2, 590);
  g.fillStyle = '#fff'; g.font = '900 110px system-ui, sans-serif'; g.fillText(String(NY_YEAR - 1), W / 2, 710);
  const rows: [string, string][] = [
    [y.games.toLocaleString('id-ID'), t('games played')], [y.wins.toLocaleString('id-ID'), t('wins')], [y.pulls.toLocaleString('id-ID'), t('wishes made')],
    [y.owned.toLocaleString('id-ID'), t('skins collected')], [`${y.deepBest.toLocaleString('id-ID')} m`, t('Luna’s highest flight')], [`${y.advent}/25`, t('advent doors opened')],
    [`${starText(y.pfBest)} ★`, t('best Profiler case')], [y.pfDays.toLocaleString('id-ID'), t('Profiler daily cases')]
  ];
  const round = (x: number, yy: number, w: number, h: number, rad: number) => { g.beginPath(); g.moveTo(x + rad, yy); g.arcTo(x + w, yy, x + w, yy + h, rad); g.arcTo(x + w, yy + h, x, yy + h, rad); g.arcTo(x, yy + h, x, yy, rad); g.arcTo(x, yy, x + w, yy, rad); g.closePath(); };
  rows.forEach(([n, l], i) => {
    // four rows of two: they end above the title at 1560
    const cx = i % 2 ? W * 0.735 : W * 0.265, top = 760 + Math.floor(i / 2) * 185;
    g.fillStyle = 'rgba(255,255,255,0.09)'; round(cx - 220, top, 440, 165, 32); g.fill();
    g.fillStyle = '#fff'; g.font = '900 76px system-ui, sans-serif'; g.fillText(n, cx, top + 92);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '500 28px system-ui, sans-serif'; g.fillText(l, cx, top + 136);
  });
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = '700 32px system-ui, sans-serif'; g.fillText(t('Your title for {y}', { y: NY_YEAR - 1 }).toUpperCase(), W / 2, 1560);
  g.fillStyle = '#ffd98a'; g.font = '900 80px system-ui, sans-serif'; g.fillText(t(y.title), W / 2, 1655);
  g.fillStyle = grad; g.fillRect(W / 2 - 120, 1700, 240, 5);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = '500 30px system-ui, sans-serif'; g.fillText('nightfalls.my.id', W / 2, H - 60);
  const blob: Blob | null = await new Promise((res) => c.toBlob(res, 'image/png'));
  if (!blob) return;
  const file = new File([blob], `nightfalls-wrapped-${NY_YEAR - 1}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  try { if (nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], title: 'Nightfalls Wrapped', text: 'nightfalls.my.id' }); return; } } catch { return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(t('Picture saved'), 'success');
}

/** Over the whole app: fireworks and a "Happy New Year" the first time the app opens in the new year,
 *  and at the stroke of midnight if it is open then. */
export function NewYearLayer({ inGame }: { inGame: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (inGame) return;
    if (nyOn() && nyStruck() && !nyState().seenFireworks) { setShow(true); setPrefs({ ny: { ...nyState(), seenFireworks: true } }); return; }
    const left = MIDNIGHT() - Date.now();
    if (left > 0 && left < 24 * 3600000) {
      const id = setTimeout(() => { setShow(true); setPrefs({ ny: { ...nyState(), seenFireworks: true } }); }, left);
      return () => clearTimeout(id);
    }
  }, [inGame]);
  useEffect(() => { if (!show) return; sfx.wishFanfare?.(4); const id = setTimeout(() => setShow(false), 11000); return () => clearTimeout(id); }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div data-ny-layer className="fixed inset-0 z-[150] flex items-center justify-center bg-black/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} onClick={() => setShow(false)}>
          <Fireworks rate={0.9} burst={4} z={0} className="absolute inset-0" />
          <motion.div className="relative text-center text-white" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 11, delay: 0.4 }}>
            <div className="text-[13px] font-bold uppercase tracking-[0.5em]" style={{ color: GOLD }}>✦ {t('Happy New Year')} ✦</div>
            <div className="title text-[clamp(5rem,28vw,10rem)] leading-none" style={{ background: 'linear-gradient(180deg, #fff7d6, #ffd24a 50%, #ff8a3a)', WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 0 30px rgba(255,190,90,0.6))' }}>{NY_YEAR}</div>
            <button type="button" onClick={(e) => { e.stopPropagation(); setShow(false); navigate('/newyear'); }} className="mt-4 rounded-full px-5 py-2.5 text-[14px] font-bold text-[#2a1a04]" style={{ background: GOLD }}>🎁 {t('Open your New Year gift')}</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
