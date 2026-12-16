import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { setPrefs, usePrefs } from '../lib/prefs';
import { EXCHANGE, EVE_FRAME, MIDNIGHT, NY_GIFT, NY_GIFT_FRAME, NY_YEAR, claimEve, eveOn, eveReady, ownsFrame, claimGift, exBought, exchange, exchangeOn, giftReady, nyOn, nyState, nyStruck, useNy, yearRecap, type YearRecap } from '../lib/newyear';
import { useXmas } from '../lib/xmas';
import { itemById, RARITY, RARITY_GRADIENT, SPECIAL_GRADIENT, myFrame } from '../lib/cosmetics';
import { Avatar } from '../components/Avatar';
import { Fireworks } from '../components/Fireworks';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ New Year 2027
 * The countdown on New Year's Eve (fireworks when it strikes), the New Year gift, the year-end candy exchange,
 * and "Your 2026 in Nightfalls" told as a story. */

const GOLD = '#ffd98a';
const two = (n: number) => String(Math.max(0, n)).padStart(2, '0');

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
  const h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000), s = Math.floor((left % 60000) / 1000);
  return (
    <div className="relative min-h-full overflow-hidden pb-16 text-white" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(120,90,255,0.35), transparent 70%), radial-gradient(70% 50% at 50% 100%, rgba(255,140,60,0.18), transparent 70%), linear-gradient(180deg, #0a0820, #05040e)' }}>
      <Fireworks key={burst} rate={struck ? 1.4 : left < 60000 ? 1.2 : 0.35} burst={struck ? 8 : 0} z={1} className="fixed inset-0" />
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
                {[two(h), two(m), two(s)].map((v, i) => (
                  <span key={i} className="flex items-end gap-2">
                    {i > 0 && <span className="pb-2 text-[0.5em] opacity-60">:</span>}
                    <motion.span key={v} initial={{ y: -12, opacity: 0.3 }} animate={{ y: 0, opacity: 1 }} className="inline-block min-w-[1.3em] rounded-[14px] bg-white/10 px-2 py-1" style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.15)' }}>{h > 99 && i === 0 ? '99+' : v}</motion.span>
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[13px] text-white/70">{t('Keep this screen open at midnight for the fireworks.')}</p>
            </>
          )}
        </div>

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
        <section className="mt-5 overflow-hidden rounded-[18px] border border-white/15 p-5" style={{ background: 'radial-gradient(70% 90% at 100% 0%, rgba(180,140,255,0.3), transparent 70%), rgba(0,0,0,0.35)' }}>
          <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/60">{t('Your year')}</div>
          <div className="title mt-1 text-[2rem] leading-none">{t('Your {y} in Nightfalls', { y: NY_YEAR - 1 })}</div>
          <p className="mt-2 text-[13px] text-white/70">{t('Every game, every wish, every flight to the moon. A look back, with a picture to share.')}</p>
          <button type="button" data-ny-story onClick={() => { sfx.click(); setStory(true); }} className="mt-4 w-full rounded-[12px] py-3 text-[15px] font-bold text-[#1a0f2a]" style={{ background: 'linear-gradient(90deg, #ffd98a, #ffb0d8, #b48cff)' }}>▶ {t('Watch my year')}</button>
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

/* ------------------------------------------------------------ the story of the year */
interface Slide { bg: string; render: (r: YearRecap) => React.ReactNode }
const Big = ({ n, label, c = '#fff' }: { n: number | string; label: string; c?: string }) => (
  <div className="text-center">
    <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 140, damping: 12, delay: 0.2 }} className="title text-[clamp(4rem,22vw,7rem)] leading-none tabular-nums" style={{ color: c, textShadow: `0 0 30px ${c}66` }}>{typeof n === 'number' ? n.toLocaleString('id-ID') : n}</motion.div>
    <div className="mt-1 text-[15px] text-white/80">{label}</div>
  </div>
);
const Line = ({ children, d = 0.6 }: { children: React.ReactNode; d?: number }) => (
  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d }} className="mt-3 text-center text-[16px] text-white/85">{children}</motion.div>
);

function YearStory({ onClose, name, avatar, photo, frame }: { onClose: () => void; name: string; avatar: number; photo?: string; frame?: string }) {
  const r = yearRecap();
  const rarest = r.rarest ? itemById(r.rarest.id) : undefined;
  const slides: Slide[] = [
    { bg: 'radial-gradient(80% 60% at 50% 30%, #3a2a7a, #0a0820)', render: () => (
      <div className="text-center">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto mb-5 w-fit"><Avatar index={avatar} photo={photo} frame={frame} size={96} /></motion.div>
        <div className="text-[13px] uppercase tracking-[0.4em] text-white/60">{name || t('Detective')}</div>
        <div className="title mt-2 text-[clamp(2.4rem,11vw,3.6rem)] leading-none">{t('Your {y} in Nightfalls', { y: NY_YEAR - 1 })}</div>
        <Line d={0.8}>{t('Let’s look back.')}</Line>
      </div>) },
    { bg: 'radial-gradient(80% 60% at 50% 30%, #6a0a1a, #120206)', render: (y) => (
      <div>
        <Big n={y.games} label={t('games played')} c="#ff8a96" />
        <Line>{t('{w} wins · {o} online', { w: y.wins, o: y.online })}</Line>
        <Line d={0.9}>🔪 {t('Mafia')} ×{y.mafia} · 🕵️ {t('Undercover')} ×{y.uc}</Line>
        {y.roles > 0 && <Line d={1.2}>{t('{n} different Mafia roles tried', { n: y.roles })}</Line>}
      </div>) },
    { bg: 'radial-gradient(80% 60% at 50% 30%, #2a4a9a, #050a1a)', render: (y) => (
      <div className="text-center">
        <Big n={y.pulls} label={t('wishes made')} c="#9fd8ff" />
        <Line>{t('{n} skins collected', { n: y.owned })}</Line>
        {y.rarest && (
          <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1 }} className="mt-6">
            {rarest && !rarest.slot && <div className="mx-auto mb-8 mt-8 w-fit"><Avatar index={avatar} photo={photo} frame={rarest.id} size={80} ring={false} /></div>}
            <div className="text-[12px] uppercase tracking-[0.3em]" style={{ color: y.rarest.rarity === 'mythical' ? '#ff8a9a' : RARITY[y.rarest.rarity as 'legendary'].color }}>{t('Rarest find')} · {t(RARITY[y.rarest.rarity as 'legendary'].name)}</div>
            <div className="title mt-1 text-[1.8rem]">{t(y.rarest.name)}</div>
          </motion.div>
        )}
      </div>) },
    { bg: 'radial-gradient(80% 60% at 50% 20%, #2a3a6a, #06081a)', render: (y) => (
      <div>
        <Big n={`${y.deepBest.toLocaleString('id-ID')} m`} label={t('Luna’s highest flight')} c="#cfe3ff" />
        <Line>{t('{n} days flown', { n: y.deepDays })}</Line>
        <Line d={0.9}>🔍 {t('{n} cases solved', { n: y.cases })}</Line>
      </div>) },
    { bg: 'radial-gradient(80% 60% at 50% 30%, #1f7a3a, #06140c)', render: (y) => (
      <div>
        <Big n={`${y.advent}/25`} label={t('advent doors opened')} c="#ffd98a" />
        <Line>🍪 {t('{n} gingerbread left', { n: y.candy })}</Line>
      </div>) },
    { bg: 'radial-gradient(80% 60% at 50% 30%, #7a4a0a, #140a02)', render: (y) => (
      <div className="text-center">
        <div className="text-[13px] uppercase tracking-[0.4em] text-white/60">{t('Your title for {y}', { y: NY_YEAR - 1 })}</div>
        <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 10, delay: 0.3 }} className="title mt-3 text-[clamp(2.4rem,11vw,3.6rem)] leading-none" style={{ color: GOLD, textShadow: '0 0 30px rgba(255,210,74,0.5)' }}>{t(y.title)}</motion.div>
        <Line d={1}>{t('See you in {y}!', { y: NY_YEAR })}</Line>
        <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }} type="button" data-ny-share onClick={(e) => { e.stopPropagation(); void shareYear(y, name); }} className="mt-6 rounded-full px-6 py-3 text-[15px] font-bold text-[#2a1a04]" style={{ background: GOLD }}>📤 {t('Share my year')}</motion.button>
      </div>) }
  ];
  const [i, setI] = useState(0);
  const next = () => (i < slides.length - 1 ? setI(i + 1) : onClose());
  useEffect(() => { if (i === slides.length - 1) return; const id = setTimeout(next, 5200); return () => clearTimeout(id); }, [i]);
  return (
    <motion.div className="fixed inset-0 z-[90] flex flex-col text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ background: slides[i].bg, transition: 'background 0.6s' }} onClick={next} data-story-slide={i}>
      <div className="flex gap-1 px-3 pt-3">
        {slides.map((_, k) => <div key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25"><motion.div key={`${k}-${i}`} className="h-full bg-white" initial={{ width: k < i ? '100%' : '0%' }} animate={{ width: k < i ? '100%' : k === i ? '100%' : '0%' }} transition={{ duration: k === i && i < slides.length - 1 ? 5.2 : 0, ease: 'linear' }} /></div>)}
      </div>
      <button type="button" onClick={(e) => { e.stopPropagation(); onClose(); }} className="absolute right-3 top-6 rounded-full bg-black/30 px-3 py-1 text-[13px]">✕</button>
      <div className="flex flex-1 items-center justify-center px-6">
        <AnimatePresence mode="wait"><motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className="w-full max-w-md">{slides[i].render(r)}</motion.div></AnimatePresence>
      </div>
      {i === slides.length - 1 && <Fireworks rate={0.6} burst={3} z={0} className="absolute inset-0 opacity-50" />}
      <div className="pb-6 text-center text-[11px] uppercase tracking-[0.3em] text-white/45">{t('Tap to continue')}</div>
    </motion.div>
  );
}
/** The year as a story-sized picture to share. */
async function shareYear(y: YearRecap, name: string) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); if (!g) return;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a1a5a'); bg.addColorStop(0.6, '#0a0820'); bg.addColorStop(1, '#140a02');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // fireworks dots
  const cols = ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff', '#ff8af0'];
  for (let b = 0; b < 4; b++) { const cx = 180 + b * 240, cy = 200 + (b % 2) * 120; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, rr = 60 + (i % 3) * 25; g.fillStyle = cols[(b + i) % 5]; g.globalAlpha = 0.7; g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 4, 0, Math.PI * 2); g.fill(); } }
  g.globalAlpha = 1; g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '600 34px system-ui, sans-serif'; g.fillText(`${name || ''} · NIGHTFALLS`, W / 2, 470);
  g.fillStyle = '#ffd98a'; g.font = '900 120px system-ui, sans-serif'; g.fillText(t('Your {y}', { y: NY_YEAR - 1 }).toUpperCase(), W / 2, 610);
  const rows: [string, string][] = [
    [y.games.toLocaleString('id-ID'), t('games played')], [y.wins.toLocaleString('id-ID'), t('wins')], [y.pulls.toLocaleString('id-ID'), t('wishes made')],
    [y.owned.toLocaleString('id-ID'), t('skins collected')], [`${y.deepBest.toLocaleString('id-ID')} m`, t('Luna’s highest flight')], [`${y.advent}/25`, t('advent doors opened')]
  ];
  rows.forEach(([n, l], i) => {
    const x = i % 2 ? W * 0.72 : W * 0.28, yy = 800 + Math.floor(i / 2) * 230;
    g.fillStyle = '#fff'; g.font = '900 96px system-ui, sans-serif'; g.fillText(n, x, yy);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '500 32px system-ui, sans-serif'; g.fillText(l, x, yy + 50);
  });
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = '600 32px system-ui, sans-serif'; g.fillText(t('Your title for {y}', { y: NY_YEAR - 1 }).toUpperCase(), W / 2, 1560);
  g.fillStyle = '#ffd98a'; g.font = '900 78px system-ui, sans-serif'; g.fillText(t(y.title), W / 2, 1650);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = '500 30px system-ui, sans-serif'; g.fillText('nightfalls.my.id', W / 2, H - 60);
  const blob: Blob | null = await new Promise((res) => c.toBlob(res, 'image/png'));
  if (!blob) return;
  const file = new File([blob], `nightfalls-${NY_YEAR - 1}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  try { if (nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], title: 'Nightfalls', text: 'nightfalls.my.id' }); return; } } catch { return; }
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
  useEffect(() => { if (!show) return; sfx.wishFanfare?.(4); const id = setTimeout(() => setShow(false), 9000); return () => clearTimeout(id); }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div data-ny-layer className="fixed inset-0 z-[150] flex items-center justify-center bg-black/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} onClick={() => setShow(false)}>
          <Fireworks rate={2.2} burst={10} z={0} className="absolute inset-0" />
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
