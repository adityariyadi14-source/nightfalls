import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { usePrefs } from '../lib/prefs';
import {
  DEED_BONUS, GAME_DATES, LAMPS, LAMP_COUNT, LEBARAN, NIGHTS, RAMADAN_CONS_MAX, RAMADAN_DAY1, RAMADAN_SHOP, RIDDLE_RIGHT, RIDDLE_WRONG, SAHUR_DATES,
  answerRiddle, buyRamadan, buyRamadanCons, claimDeed, claimSahur, daysToLebaran, daysToRamadan, deedDone, deedList, deedsTicked, isSyawal, lightLamp,
  openTakjil, ramadanBought, ramadanConsPrice, ramadanOn, ramadanToday, riddleAnswer, riddleToday, sahurReady, sahurTime, takjilIn, takjilOpened, useRamadan,
  type LampReward, type RamadanShopItem
} from '../lib/ramadan';
import { BANNERS, CELESTIAL_GRADIENT, bannerOpen, consOf, itemById, openWishOn, wallet } from '../lib/cosmetics';
import { MiniCard, MiniPolaroid } from '../components/Skins';
import { MiniDoc } from '../components/DocSkins';
import { MiniMoth } from '../components/Luna';
import { Avatar } from '../components/Avatar';
import { Still } from '../components/Still';
import { StardustIcon } from '../components/Stardust';
import { MoonstoneIcon } from '../components/Moonstone';
import { Crescent, Ketupat, Pelita, Star5 } from '../components/RamadanFrames';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ Ramadan in Nightfalls
 * Thirty lamps from 1 Ramadan to the morning of Lebaran (one a night, the Celestial Hari Raya frame on the
 * last), a takjil box that opens at maghrib, a small sahur gift before dawn, a ngabuburit riddle, the daily
 * good deeds, and the Ramadan shop, where dates buy event-only frames and then light their constellations.
 * Skin previews are drawn still, as on the Lantern page. */

const GREEN = '#2a8a6a', DEEP = '#0c2a24', GOLD = '#ffd98a', NAVY = '#0c1430';
const DAY = 86400000;
const RMD_SET: [string, string][] = [['card-rmd', 'Mafia card'], ['pol-rmd', 'Undercover photo'], ['cc-rmd', 'Cold Case folder'], ['sk-rmd', 'Sketch Artist paper'], ['cf-rmd', 'Case of the Day notebook'], ['moth-rmd', 'Luna']];
const RARITY_COL: Record<string, string> = { special: '#8af0b0', eternal: '#ffd98a', celestial: '#b8c8ff' };

const lampDate = (n: number) => new Date(RAMADAN_DAY1 + (n - 1) * DAY + 12 * 3600000).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' });
const hm = (min: number) => `${Math.floor(min / 60)}h ${min % 60}m`;

/** a date (kurma), the event's currency */
export function DateIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden className="inline-block shrink-0">
      <ellipse cx="10" cy="11" rx="5.6" ry="7.6" fill="#8a3a12" stroke="#4a1a06" strokeWidth="0.8" transform="rotate(-18 10 11)" />
      <ellipse cx="8" cy="8.4" rx="1.4" ry="3.2" fill="#d08a42" opacity="0.65" transform="rotate(-18 8 8.4)" />
      <path d="M11.6 3.4 C12.6 2.2 14.4 2 15.6 2.6" fill="none" stroke="#6a8a2a" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

function RewardBits({ r }: { r: LampReward }) {
  return (
    <>
      {!!r.coins && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><StardustIcon size={15} />{r.coins.toLocaleString('id-ID')}</span>}
      {!!r.dates && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><DateIcon size={16} />{r.dates}</span>}
      {!!r.ms && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><MoonstoneIcon size={15} />{r.ms}</span>}
      {!!r.enh && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">✦ {r.enh}</span>}
      {!!r.item && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">🖼️ {t(itemById(r.item)?.name ?? r.item)}</span>}
    </>
  );
}

/** One lamp of the calendar: dark until lit, glowing on its night, a mark on the special ones. */
function LampCell({ n, r, lit, now, missed, onTap }: { n: number; r: LampReward; lit: boolean; now: boolean; missed: boolean; onTap: () => void }) {
  const special = !!r.item || n % 5 === 0 || n === NIGHTS;
  const on = lit || now;
  return (
    <motion.button type="button" data-lamp={n} onClick={onTap} whileTap={{ scale: 0.92 }} className={`relative flex flex-col items-center justify-end rounded-[12px] pb-1.5 pt-2 ${now ? 'nf-bob' : ''}`}
      style={{ background: now ? 'radial-gradient(80% 70% at 50% 45%, rgba(255,200,110,0.38), rgba(0,0,0,0.3))' : 'rgba(0,0,0,0.3)', boxShadow: now ? `0 0 0 2px ${GOLD}, 0 0 22px ${GOLD}99` : `inset 0 0 0 1px ${GOLD}22`, opacity: missed ? 0.45 : 1 }}>
      <svg viewBox="-12 -16 24 20" className="w-[70%] max-w-[54px] overflow-visible" aria-hidden style={{ filter: on ? 'none' : 'grayscale(0.85) brightness(0.5)' }}>
        {n === LAMP_COUNT ? <g transform="translate(0 -6)"><Crescent r={8} /></g> : <Pelita s={1} d={n * 0.3} />}
      </svg>
      <span className="title mt-0.5 text-[clamp(0.85rem,3.4vw,1.15rem)] leading-none" style={{ color: lit ? `${GOLD}aa` : GOLD }}>{n}{lit ? ' ✓' : ''}</span>
      {!lit && special && <span className="pointer-events-none absolute right-1 top-1 text-[10px]">{n === LAMP_COUNT ? '🌙' : r.item ? '🖼️' : '✦'}</span>}
      {now && <span className="mt-0.5 rounded-full bg-white px-1.5 text-[9px] font-bold uppercase tracking-wider" style={{ color: DEEP }}>{t('Light it!')}</span>}
      {missed && <span className="text-[10px]">🔒</span>}
    </motion.button>
  );
}

/** A shop frame: buy it, then light its constellations with dates. */
function ShopFrame({ it, avatar, photo, dates }: { it: RamadanShopItem; avatar: number; photo?: string; dates: number }) {
  usePrefs();
  const def = itemById(it.item);
  const has = wallet().owned.includes(it.item!);
  const lit = has ? consOf(it.item) : 0;
  const col = RARITY_COL[def?.rarity ?? 'special'] ?? '#8af0b0';
  const next = lit + 1;
  const price = has ? ramadanConsPrice(it, next) : it.price;
  const done = has && lit >= RAMADAN_CONS_MAX;
  const act = () => {
    const e = has ? buyRamadanCons(it) : buyRamadan(it);
    if (e) { sfx.error(); toast(t(e), 'warn'); return; }
    sfx.coin();
    toast(has ? t('{item}: constellation C{n} lit', { item: t(it.name), n: next }) : t('Bought: {item}', { item: t(it.name) }), 'success');
  };
  return (
    <div data-rshop={it.id} className="flex flex-col items-center overflow-hidden rounded-[16px] border p-3 text-center" style={{ borderColor: `${col}66`, background: `radial-gradient(90% 60% at 50% 30%, ${col}22, rgba(0,0,0,0.5))` }}>
      <span className="relative my-8 flex h-[70px] w-[70px] items-center justify-center"><Still><Avatar index={avatar} photo={photo} frame={`${it.item}${lit ? `#${lit}` : ''}`} size={70} ring={false} /></Still></span>
      <div className="text-[15px] font-bold leading-tight">{t(it.name)}</div>
      <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: col }}>{t(def?.rarity === 'eternal' ? 'Eternal · event only' : 'Special · event only')}</div>
      {has && <div className="mt-2 flex gap-1">{Array.from({ length: RAMADAN_CONS_MAX }, (_, k) => <span key={k} className="rounded-full px-1 text-[9px] font-bold" style={{ background: k < lit ? GOLD : 'rgba(255,255,255,0.1)', color: k < lit ? '#3a2400' : 'rgba(255,255,255,0.45)' }}>C{k + 1}</span>)}</div>}
      <button type="button" data-rshop-buy={it.id} disabled={done} onClick={act} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold disabled:opacity-50" style={{ background: has ? (done ? 'rgba(255,255,255,0.1)' : `linear-gradient(90deg, #b8860b, ${GOLD})`) : GREEN, color: has && !done ? '#2a1a04' : '#fff', opacity: dates < price && !done ? 0.7 : 1 }}>
        {has ? (done ? t('All six stars lit') : <>✦ C{next} · <DateIcon size={15} />{price}</>) : <><DateIcon size={15} />{price}</>}
      </button>
    </div>
  );
}

/** A lamp lights up: what it gave. */
function LampOpen({ n, r, onClose }: { n: number; r: LampReward; onClose: () => void }) {
  const prefs = usePrefs();
  return (
    <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div data-lamp-open className="w-full max-w-sm rounded-[22px] border-2 p-5 text-center text-white" style={{ borderColor: `${GOLD}88`, background: 'radial-gradient(80% 60% at 50% 20%, rgba(255,200,110,0.3), transparent 70%), linear-gradient(170deg, #143a32, #060e1c)' }} initial={{ scale: 0.8, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', damping: 16 }} onClick={(e) => e.stopPropagation()}>
        {r.item ? (
          <span className="relative mx-auto my-8 flex h-[96px] w-[96px] items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={r.item} size={96} ring={false} /></span>
        ) : (
          <svg viewBox="-12 -16 24 20" className="mx-auto w-24 overflow-visible" aria-hidden><Pelita s={1} /></svg>
        )}
        <div className="title text-[2rem] leading-none" style={{ color: GOLD }}>{n === LAMP_COUNT ? t('Hari Raya') : t('Lamp {n}', { n })}</div>
        <p className="mt-1 text-[13px] text-white/75">{n === LAMP_COUNT ? t('Selamat Hari Raya Idul Fitri! Mohon maaf lahir dan batin.') : t('Lit. Come back tomorrow night for the next lamp.')}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2"><RewardBits r={r} /></div>
        <button type="button" onClick={onClose} className="mt-4 w-full rounded-[12px] py-2.5 text-[15px] font-bold text-[#2a1a04]" style={{ background: `linear-gradient(90deg, ${GOLD}, #fff2c4, ${GOLD})` }}>{t('Nice!')}</button>
      </motion.div>
    </motion.div>
  );
}

export function RamadanEvent() {
  const prefs = usePrefs();
  const x = useRamadan();
  const today = ramadanToday();
  const toRamadan = daysToRamadan();
  const toLebaran = daysToLebaran();
  const syawal = isSyawal();
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick((v) => v + 1), 30000); return () => window.clearInterval(id); }, []);
  const [opened, setOpened] = useState<{ n: number; r: LampReward } | null>(null);
  const ticked = deedsTicked(x);
  const riddle = riddleToday();
  const answered = riddleAnswer(x);
  const banner = BANNERS.find((b) => b.id === 'ramadan');
  const waitTakjil = takjilIn();
  const opened_today = takjilOpened(x);
  const tap = (n: number) => {
    if (x.lit.includes(n)) return;
    if (n !== today) {
      const r = LAMPS[n - 1];
      sfx.select();
      toast((today && n < today) ? t('Lamp {n} was missed.', { n }) : t('Lamp {n} lights on {d}.', { n, d: lampDate(n) }) + (r.item ? ` 🖼️ ${t(itemById(r.item)?.name ?? '')}` : ''), 'info');
      return;
    }
    const r = lightLamp();
    if (!r) return;
    sfx.coin();
    setOpened({ n, r });
  };
  const buy = (it: RamadanShopItem) => { const e = buyRamadan(it); if (e) { sfx.error(); toast(t(e), 'warn'); } else { sfx.coin(); toast(t('Bought: {item}', { item: t(it.name) }), 'success'); } };
  const sub = !ramadanOn() ? (Date.now() < LEBARAN ? t('Ramadan in Nightfalls starts on 8 February.') : t('The Ramadan event is over. See you next year!'))
    : toRamadan ? t('Marhaban ya Ramadan! The first lamp lights on 9 February.')
    : today === LAMP_COUNT ? t('Selamat Hari Raya Idul Fitri! The last lamp is yours today.')
    : syawal ? t('Happy Syawal! The shop stays open until the end of 17 March.')
    : t('Ramadan night {n} of {m} · Lebaran in {d} days', { n: today, m: NIGHTS, d: toLebaran });
  return (
    <div className="relative min-h-full overflow-hidden pb-16 text-white" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(255,217,138,0.18), transparent 70%), radial-gradient(70% 45% at 50% 100%, rgba(255,140,80,0.28), transparent 70%), linear-gradient(180deg, #0a1430, #101a3a 45%, #1e1030)' }}>
      {/* a string of ketupat and stars across the top */}
      <svg viewBox="0 0 400 50" preserveAspectRatio="xMidYMin slice" className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-20 w-full" aria-hidden>
        <path d="M0 4 Q100 22 200 6 T400 6" fill="none" stroke="#8a6a2a" strokeWidth="0.8" />
        {[30, 90, 150, 200, 250, 310, 370].map((cx, k) => (
          <g key={k} transform={`translate(${cx} ${k === 3 ? 6 : k === 2 || k === 4 ? 10 : 12})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur={`${2.4 + (k % 3) * 0.5}s`} repeatCount="indefinite" />
              {k === 3 ? <g><line x1="0" y1="0" x2="0" y2="8" stroke="#c8902a" strokeWidth="0.8" /><g transform="translate(0 20)"><Crescent r={11} stroke="#c8902a" /></g></g>
                : k % 2 ? <g><line x1="0" y1="0" x2="0" y2="7" stroke="#c8902a" strokeWidth="0.6" /><g transform="translate(0 12)"><Star5 r={5} /></g></g>
                : <Ketupat s={0.8} />}
            </g>
          </g>
        ))}
      </svg>
      <div className="relative z-10 mx-auto max-w-4xl px-4 pt-12 sm:px-6">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate('/'); }} className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[13px]">← {t('Back')}</button>
          <span data-edge="right" data-dates className="flex items-center gap-1.5 rounded-full border border-[#ffd98a]/50 bg-black/40 px-3 py-1.5 text-[15px] font-bold tabular-nums"><DateIcon size={18} />{x.dates}</span>
        </div>
        <motion.div className="mt-10 text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <svg viewBox="-20 -20 40 40" className="nf-sway mx-auto w-16 overflow-visible" aria-hidden><circle r="18" fill="#ffe9a8" opacity="0.18" /><Crescent r={14} stroke="#c8902a" /><g transform="translate(6 -2)"><Star5 r={3.4} /></g></svg>
          <h1 className="title mt-1 text-[clamp(2.2rem,8vw,3.4rem)] leading-none" style={{ color: GOLD, textShadow: '0 0 24px rgba(255,180,90,0.55)' }}>{t('Ramadan Nights')}</h1>
          <p className="mt-2 text-[14px] text-white/75">{sub}</p>
        </motion.div>

        {/* the thirty lamps */}
        <section data-lamp-calendar className="mt-7 rounded-[22px] p-4 sm:p-5" style={{ background: `linear-gradient(160deg, #143a32, ${DEEP} 55%, ${NAVY})`, boxShadow: `inset 0 0 0 2px ${GOLD}44, inset 0 0 40px rgba(0,0,0,0.5), 0 20px 40px -20px #000` }}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="title text-[1.7rem] leading-none" style={{ color: GOLD }}>{t('Thirty lamps')}</h2>
              <p className="mt-1 text-[12px] text-white/65">{t('One lamp a night from 1 Ramadan to the morning of Lebaran. A missed night stays dark.')}</p>
            </div>
            <div className="w-40">
              <div className="text-[11px] text-white/70">{t('{n} of {m} lit', { n: x.lit.length, m: LAMP_COUNT })}</div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full" style={{ width: `${(x.lit.length / LAMP_COUNT) * 100}%`, background: `linear-gradient(90deg, ${GREEN}, ${GOLD})` }} /></div>
            </div>
          </div>
          <div className="sm:grid sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-4">
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {LAMPS.map((r, i) => {
                const n = i + 1;
                const lit = x.lit.includes(n);
                return <LampCell key={n} n={n} r={r} lit={lit} now={n === today && !lit} missed={!lit && today > 0 && n < today} onTap={() => tap(n)} />;
              })}
            </div>
            <div data-fitri-showcase className="mt-4 flex items-center gap-4 rounded-[16px] p-3 sm:mt-0 sm:flex-col sm:justify-center sm:text-center" style={{ background: 'radial-gradient(80% 90% at 50% 40%, rgba(255,214,140,0.2), rgba(0,0,0,0.35))', boxShadow: 'inset 0 0 0 1px rgba(198,168,255,0.4)' }}>
              <span className="relative mx-6 my-6 flex h-[72px] w-[72px] shrink-0 items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame="rmd-fitri" size={72} ring={false} /></span>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ background: CELESTIAL_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent' }}>{t('Celestial · lamp 30')}</div>
                <div className="title text-[1.4rem] leading-tight" style={{ color: GOLD }}>{t('Hari Raya')}</div>
                <div className="mt-1 text-[12px] leading-snug text-white/70">{t('Light every lamp you can through Ramadan. The Hari Raya frame waits behind the last one, on the morning of Lebaran.')}</div>
              </div>
            </div>
          </div>
        </section>

        {/* the Ramadan Nights WISH banner */}
        {banner && bannerOpen(banner) && (
          <section data-ramadan-wish className="relative mt-5 overflow-hidden rounded-[20px] border-2 p-4" style={{ borderColor: `${GOLD}66`, background: 'radial-gradient(60% 60% at 80% 15%, rgba(255,233,168,0.28), transparent 60%), radial-gradient(70% 70% at 10% 95%, rgba(255,130,90,0.35), transparent 65%), linear-gradient(160deg, #18244e, #2a1a4a 60%, #0a0818)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ background: GREEN }}>✦ {t('Limited WISH')}</span>
              <span className="text-[11px] text-white/70">{t('Ends in {n} days', { n: Math.max(1, Math.ceil(((banner.endsAt ?? 0) - Date.now()) / DAY)) })}</span>
            </div>
            <h2 className="title mt-2 text-[clamp(1.8rem,7vw,2.4rem)] leading-none" style={{ color: GOLD, textShadow: '0 0 18px rgba(255,217,138,0.5)' }}>{t('Ramadan Nights')}</h2>
            <p className="mt-1 text-[13px] text-white/75">{t('The Ramadan WISH banner: two Mythical frames and a Legendary skin for every game. Pick the Mythical you want.')}</p>
            <Still>
              <div className="mt-3 flex flex-wrap items-end justify-center gap-x-4 gap-y-3">
                {['rmd-hilal', 'rmd-maghrib'].map((f) => (
                  <div key={f} className="flex flex-col items-center">
                    <span className="relative mx-5 mb-9 mt-6 flex h-[64px] w-[64px] items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={f} size={64} ring={false} /></span>
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#8af0b0' }}>{t(itemById(f)?.name ?? '')}</span>
                  </div>
                ))}
                {RMD_SET.map(([id, label]) => { const def = itemById(id); return def ? (
                  <div key={id} className="flex w-[84px] flex-col items-center gap-1.5">
                    <span className="flex h-[84px] w-[84px] items-center justify-center">{def.card ? <MiniCard def={def} size={84} /> : def.pol ? <MiniPolaroid def={def} size={72} /> : def.doc ? <MiniDoc def={def} size={80} /> : def.moth ? <MiniMoth def={def} size={84} /> : null}</span>
                    <span className="text-center text-[10px] font-bold uppercase leading-tight tracking-wider" style={{ color: GOLD }}>{t(label)}</span>
                  </div>
                ) : null; })}
              </div>
            </Still>
            <p className="mt-2 text-center text-[11px] text-white/60">{t('Wear a Ramadan Nights skin or frame: +50% dates for games finished in it.')}</p>
            <motion.button type="button" data-wish-ramadan whileTap={{ scale: 0.96 }} onClick={() => { sfx.click(); openWishOn('ramadan'); navigate('/wish'); }} className="mt-3 w-full rounded-[12px] py-3 text-[15px] font-bold text-[#2a1a04]" style={{ background: `linear-gradient(90deg, ${GOLD}, #fff2c4, ${GOLD})`, boxShadow: '0 0 20px rgba(255,217,138,0.45)' }}>✨ {t('Wish on Ramadan Nights')}</motion.button>
          </section>
        )}

        {ramadanOn() && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {/* the takjil box */}
            <section data-takjil className="relative overflow-hidden rounded-[20px] border-2 p-4" style={{ borderColor: `${GOLD}55`, background: 'radial-gradient(50% 50% at 85% 15%, rgba(255,180,90,0.3), transparent 70%), linear-gradient(180deg, #c8603a, #5a1a2a)' }}>
              <div className="flex items-center justify-between"><span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">{t('Daily')}</span>{!opened_today && waitTakjil > 0 && <span className="text-[11px] font-semibold text-white/85">{t('Opens in {t}', { t: hm(waitTakjil) })}</span>}</div>
              <div className="mt-2 flex items-center gap-3">
                <span className={`inline-block text-[44px] ${!opened_today && waitTakjil === 0 ? 'nf-bob' : ''}`}>{syawal ? '✉️' : '🍲'}</span>
                <div className="min-w-0">
                  <h2 className="title text-[1.6rem] leading-none" style={{ color: GOLD }}>{syawal ? t('Lebaran envelope') : t('Takjil box')}</h2>
                  <p className="mt-1 text-[12px] leading-snug text-white/85">{syawal ? t('A Lebaran envelope every day of Syawal, with 15 to 25 dates inside.') : t('Opens at maghrib (17:30 WIB) every day, with 8 to 18 dates inside. On the first day it holds 28.')}</p>
                </div>
              </div>
              <motion.button type="button" data-open-takjil whileTap={{ scale: 0.96 }} disabled={opened_today || waitTakjil > 0} onClick={() => { const n = openTakjil(); if (n) { sfx.coin(); toast(t('+{n} dates from the takjil box', { n }), 'success'); } }} className="mt-3 w-full rounded-[12px] py-2.5 text-[15px] font-bold disabled:opacity-60" style={{ background: !opened_today && waitTakjil === 0 ? `linear-gradient(90deg, ${GOLD}, #fff2c4)` : 'rgba(255,255,255,0.12)', color: !opened_today && waitTakjil === 0 ? '#2a1a04' : '#fff' }}>
                {opened_today ? t('Opened · come back tomorrow') : waitTakjil > 0 ? t('Wait for maghrib') : t('Open it')}
              </motion.button>
            </section>
            {/* the ngabuburit riddle */}
            <section data-rriddle className="rounded-[20px] p-4" style={{ background: 'linear-gradient(170deg, #fbf4e0, #eadbb0)', color: '#0c2a24', boxShadow: `inset 0 0 0 2px ${GOLD}, 0 20px 40px -24px #000` }}>
              <div className="flex items-end justify-between">
                <h2 className="title text-[1.6rem] leading-none" style={{ color: '#145a46' }}>🌙 {t('Ngabuburit riddle')}</h2>
                <span className="text-[11px] font-semibold opacity-70">{t('New every day')}</span>
              </div>
              <p className="mt-2 text-[14px] font-semibold leading-snug">{t(riddle.q)}</p>
              <div className="mt-2.5 flex flex-col gap-1.5">
                {riddle.a.map((a, k) => {
                  const picked = answered?.pick === k, right = k === riddle.ok;
                  return (
                    <button key={k} type="button" data-rriddle-pick={k} disabled={!!answered} onClick={() => { const n = answerRiddle(k); if (n) { if (n === RIDDLE_RIGHT) { sfx.coin(); toast(t('Right! +{n} dates', { n }), 'success'); } else { sfx.error(); toast(t('Not quite. +{n} dates for trying', { n }), 'info'); } } }}
                      className="rounded-[10px] border-2 px-3 py-1.5 text-left text-[13px] font-semibold disabled:cursor-default"
                      style={{ borderColor: answered ? (right ? '#1f7a3a' : picked ? '#c8402a' : 'rgba(12,42,36,0.15)') : 'rgba(20,90,70,0.35)', background: answered && right ? 'rgba(31,122,58,0.15)' : answered && picked ? 'rgba(200,64,42,0.12)' : 'rgba(255,255,255,0.5)' }}>
                      {t(a)}{answered && right ? ' ✓' : ''}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 text-[11px] font-semibold" style={{ color: '#145a46' }}>{answered ? (answered.ok ? t('You got it. A new riddle tomorrow.') : t('A new riddle tomorrow.')) : t('Right answer: +{n} dates. Wrong: +{m}.', { n: RIDDLE_RIGHT, m: RIDDLE_WRONG })}</div>
            </section>
          </div>
        )}

        {ramadanOn() && today >= 1 && today <= NIGHTS && (
          /* the sahur gift, only before dawn */
          <section data-sahur className="mt-5 flex items-center gap-3 rounded-[20px] border border-white/15 p-4" style={{ background: 'radial-gradient(60% 80% at 90% 50%, rgba(138,240,176,0.15), transparent 70%), linear-gradient(160deg, #0a1430, #04060e)' }}>
            <span className={`text-[40px] ${sahurReady() ? 'nf-bob' : ''}`}>🍚</span>
            <div className="min-w-0 flex-1">
              <h2 className="title text-[1.4rem] leading-none" style={{ color: GOLD }}>{t('Sahur gift')}</h2>
              <p className="mt-1 text-[12px] leading-snug text-white/70">{t('Up for sahur? Between 02:30 and 04:45 WIB there are {n} extra dates waiting.', { n: SAHUR_DATES })}</p>
            </div>
            <button type="button" data-claim-sahur disabled={!sahurReady()} onClick={() => { const n = claimSahur(); if (n) { sfx.coin(); toast(t('+{n} dates. Selamat sahur!', { n }), 'success'); } }} className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-40" style={{ background: GREEN }}>
              {sahurReady() ? <><DateIcon size={14} />{SAHUR_DATES}</> : sahurTime() ? t('Claimed') : t('At sahur')}
            </button>
          </section>
        )}

        {ramadanOn() && (
          <section data-deeds className="mt-5 rounded-[20px] border border-white/15 bg-black/35 p-4">
            <div className="flex items-end justify-between">
              <h2 className="title text-[1.6rem] leading-none" style={{ color: GOLD }}>{t('Daily good deeds')}</h2>
              <span className="text-[11px] text-white/60">{t('New every day')}</span>
            </div>
            <div className="mt-2.5 flex flex-col gap-1.5">
              {deedList().map((j) => {
                const ok = deedDone(j.id, x);
                const got = ticked.includes(j.id);
                return (
                  <div key={j.id} data-deed={j.id} className="flex items-center gap-2.5 border-b border-dashed border-white/15 pb-1.5 last:border-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-2 text-[13px] font-bold" style={{ borderColor: `${GOLD}99`, color: GOLD }}>{got ? '✓' : ''}</span>
                    <span className={`min-w-0 flex-1 text-[13px] ${got ? 'line-through opacity-50' : ''}`}>{t(j.name)}</span>
                    {got ? <span className="text-[11px] font-bold opacity-50">{t('Done')}</span> : (
                      <button type="button" data-claim-deed={j.id} disabled={!ok} onClick={() => { const n = claimDeed(j.id); if (n) { sfx.coin(); toast(`+${n} ${t('dates')}`, 'success'); } }} className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold text-white disabled:opacity-35" style={{ background: ok ? GREEN : '#2a3a3a' }}><DateIcon size={13} />{j.pay}</button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 text-[11px] font-semibold" style={{ color: GOLD }}>{ticked.length === deedList().length ? t('All done! Every good deed is ticked today.') : t('Tick them all for +{n} more', { n: DEED_BONUS })}</div>
            <p className="mt-1 text-[11px] text-white/55">{t('Every finished game also pays {n} dates.', { n: GAME_DATES })}</p>
          </section>
        )}

        {/* the Ramadan shop */}
        <section data-ramadan-shop className="mt-5 rounded-[20px] border border-white/15 bg-black/35 p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="title text-[1.6rem] leading-none" style={{ color: GOLD }}>{t('Ramadan shop')}</h2>
            <span className="flex items-center gap-1.5 text-[13px] text-white/70">{t('You have')} <DateIcon size={16} /><b className="tabular-nums text-white">{x.dates}</b></span>
          </div>
          <p className="mt-1 text-[12px] text-white/60">{t('Event-only frames. Once a frame is yours, light its six constellation stars with dates too.')}</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {RAMADAN_SHOP.filter((it) => it.item).map((it) => <ShopFrame key={it.id} it={it} avatar={prefs.avatar} photo={prefs.photo} dates={x.dates} />)}
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {RAMADAN_SHOP.filter((it) => !it.item).map((it) => {
              const left = it.limit ? it.limit - ramadanBought(it.id) : null;
              return (
                <div key={it.id} data-rshop={it.id} className="flex items-center gap-3 rounded-[12px] border border-white/10 bg-black/40 p-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center text-[24px]">{it.reward?.enh ? '✦' : it.reward?.ms ? <MoonstoneIcon size={26} /> : <StardustIcon size={26} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-bold">{t(it.name)}</div>
                    <div className="text-[11px] text-white/60">{left !== null ? t('{n} left', { n: left }) : ''}</div>
                  </div>
                  <button type="button" disabled={left === 0} onClick={() => buy(it)} className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-40" style={{ background: GREEN }}><DateIcon size={15} />{it.price}</button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <AnimatePresence>{opened && <LampOpen key={opened.n} n={opened.n} r={opened.r} onClose={() => setOpened(null)} />}</AnimatePresence>
    </div>
  );
}
