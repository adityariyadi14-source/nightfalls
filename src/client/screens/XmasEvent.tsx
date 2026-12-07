import { exchangeOn } from '../lib/newyear';
import { ReminderCard } from '../components/AppInstall';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { setPrefs, usePrefs } from '../lib/prefs';
import { ADVENT, PRESENTS_PER_DAY, presentsLeft, XMAS_SHOP, adventToday, boughtCount, buyXmas, claimAdvent, useXmas, xmasOn, type ShopItem, type XmasReward } from '../lib/xmas';
import { BANNERS, XMAS_ENDS, bannerOpen, itemById, openWishOn, wallet } from '../lib/cosmetics';
import { MiniCard, MiniPolaroid } from '../components/Skins';
import { MiniDoc } from '../components/DocSkins';
import { MiniMoth } from '../components/Luna';
import { Avatar } from '../components/Avatar';
import { Snowfall, XmasLights } from '../components/XmasFx';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ Christmas in Nightfalls
 * The advent calendar (a door a day, better every day, Santa's frame on the 25th), the present
 * hunt and the Christmas shop where candy canes buy event-only frames. */

const RED = '#d0142c', GREEN = '#1f7a3a', GOLD = '#ffd98a';
/** the Legendary half of the Silent Night set, one per game */
const SN_SET: [string, string][] = [['card-xmas', 'Mafia card'], ['pol-xmas', 'Undercover photo'], ['cc-xmas', 'Cold Case folder'], ['sk-xmas', 'Sketch Artist paper'], ['cf-xmas', 'Case of the Day notebook'], ['moth-xmas', 'Luna']];
const RARITY_COL: Record<string, string> = { epic: '#c77dff', legendary: '#ffc94a', mythical: '#ff8a9a', rare: '#5ab0ff', common: '#cccccc' };

function rewardBits(r: XmasReward) {
  const bits: string[] = [];
  if (r.coins) bits.push(`🌟 ${r.coins.toLocaleString('id-ID')}`);
  if (r.candy) bits.push(`🍬 ${r.candy}`);
  if (r.enh) bits.push(`✦ ${r.enh}`);
  if (r.item) bits.push(`🖼️ ${t(itemById(r.item)?.name ?? r.item)}`);
  return bits;
}

export function XmasEvent() {
  const prefs = usePrefs();
  const x = useXmas();
  const today = adventToday();
  const [opened, setOpened] = useState<{ day: number; r: XmasReward } | null>(null);
  const daysToXmas = Math.max(0, 25 - (today || 25));
  const open = (day: number) => {
    if (day !== today || x.advent.includes(day)) return;
    const r = claimAdvent();
    if (!r) return;
    sfx.success();
    setOpened({ day, r });
  };
  const owned = wallet().owned;
  const buy = (it: ShopItem) => { const e = buyXmas(it); if (e) { sfx.error(); toast(t(e), 'warn'); } else { sfx.coin(); toast(t('Bought: {item}', { item: t(it.name) }), 'success'); } };
  return (
    <div className="relative min-h-full overflow-hidden pb-16 text-white" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(208,20,44,0.35), transparent 70%), radial-gradient(70% 50% at 50% 100%, rgba(31,122,58,0.35), transparent 70%), linear-gradient(180deg, #0c1410, #070a08)' }}>
      <XmasLights />
      {prefs.xmasFx === false && <Snowfall n={24} z={1} />}
      <div className="relative z-10 mx-auto max-w-3xl px-4 pt-12">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => { sfx.click(); navigate('/'); }} className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[13px]">← {t('Back')}</button>
          <span className="rounded-full border border-[#ffd98a]/50 bg-black/40 px-3 py-1.5 text-[15px] font-bold tabular-nums" data-candy>🍬 {x.candy}</span>
        </div>
        <motion.div className="mt-6 text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <motion.div className="text-[54px]" animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 3, repeat: Infinity }}>🎄</motion.div>
          <h1 className="title text-[clamp(2.2rem,8vw,3.4rem)] leading-none" style={{ color: GOLD, textShadow: `0 0 24px ${RED}` }}>{t('Christmas in Nightfalls')}</h1>
          <p className="mt-2 text-[14px] text-white/75">{!xmasOn() ? t('The Christmas event is over. See you next year!') : daysToXmas ? t('{n} days until Christmas. Open a door every day!', { n: daysToXmas }) : today === 25 ? t('Merry Christmas! The last door is open.') : t('Christmas is here. The shop stays open until New Year’s Eve.')}</p>
        </motion.div>

        {exchangeOn() && (
          <button type="button" data-ny-link onClick={() => { sfx.click(); navigate('/newyear'); }} className="mt-5 flex w-full items-center gap-3 rounded-[14px] border border-[#b48cff]/50 p-3 text-left" style={{ background: 'linear-gradient(90deg, rgba(58,42,122,0.6), rgba(255,138,58,0.25))' }}>
            <span className="text-[28px]">🎆</span>
            <span className="min-w-0 flex-1"><span className="block text-[14px] font-bold">{t('Year-end exchange')}</span><span className="block text-[12px] text-white/70">{t('Leftover candy canes turn into Stardust and Fates until 7 January.')}</span></span>
            <span className="text-[18px]">›</span>
          </button>
        )}
        {/* the advent calendar */}
        <section className="mt-7 rounded-[18px] border-2 p-4" style={{ borderColor: `${GOLD}55`, background: 'linear-gradient(160deg, rgba(208,20,44,0.25), rgba(31,122,58,0.2))' }}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="title text-[1.6rem]" style={{ color: GOLD }}>{t('Advent calendar')}</h2>
            <span className="text-[12px] text-white/70">{t('{n} of 25 opened', { n: x.advent.length })}</span>
          </div>
          <div className="mb-4 flex items-center gap-4 overflow-hidden rounded-[14px] border p-3" style={{ borderColor: '#ff8a9a66', background: 'radial-gradient(80% 90% at 20% 50%, rgba(255,216,107,0.22), rgba(0,0,0,0.4))' }} data-santa-showcase>
            <span className="relative mx-6 my-6 flex h-[72px] w-[72px] shrink-0 items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame="evt-santa" size={72} ring={false} /></span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: '#ff8a9a' }}>{t('Mythical · door 25')}</div>
              <div className="title text-[1.5rem] leading-tight" style={{ color: GOLD }}>{t('Santa’s night')}</div>
              <div className="mt-1 text-[12px] leading-snug text-white/70">{t('Open every door you can to reach Christmas Day. Santa’s own frame waits behind the last one.')}</div>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {ADVENT.map((r, i) => {
              const day = i + 1;
              const done = x.advent.includes(day);
              const now = day === today && !done;
              const missed = !done && today > 0 && day < today;
              const big = !!r.item || day % 5 === 0 || day === 24;
              return (
                <motion.button key={day} type="button" data-door={day} disabled={!now} onClick={() => open(day)} whileTap={now ? { scale: 0.92 } : undefined}
                  className={`relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-[10px] border-2 text-center ${now ? '' : 'cursor-default'}`}
                  style={{ borderColor: now ? GOLD : done ? `${GOLD}66` : 'rgba(255,255,255,0.12)', background: done ? 'rgba(0,0,0,0.45)' : day === 25 ? `linear-gradient(160deg, ${RED}, #7a0a18)` : i % 2 ? `linear-gradient(160deg, ${GREEN}, #0f3d1d)` : `linear-gradient(160deg, #a8122a, #5a0812)`, opacity: missed ? 0.4 : 1, boxShadow: now ? `0 0 20px ${GOLD}` : undefined }}
                  animate={now ? { scale: [1, 1.06, 1] } : {}} transition={{ duration: 1.4, repeat: Infinity }}>
                  {done ? <span className="text-[20px]">{r.item ? '🖼️' : r.enh ? '✦' : '🌟'}</span> : <span className="title text-[clamp(1.1rem,5vw,1.7rem)] leading-none" style={{ color: GOLD }}>{day}</span>}
                  {!done && big && <span className="absolute right-1 top-0.5 text-[11px]">{day === 25 ? '⭐' : '🎁'}</span>}
                  {now && <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-white">{t('Open!')}</span>}
                  {done && <span className="text-[9px] text-white/60">{day}</span>}
                </motion.button>
              );
            })}
          </div>
          <p className="mt-3 text-[12px] leading-snug text-white/65">{t('One door a day, from the 1st to the 25th, each better than the last. A missed day stays shut. On the 25th: Santa’s frame and five Fates.')}</p>
        </section>

        {/* the Silent Night WISH banner, part of Christmas */}
        {bannerOpen(BANNERS.find((b) => b.id === 'xmas')!) && (
          <section data-silent-night className="relative mt-5 overflow-hidden rounded-[18px] border-2 p-4" style={{ borderColor: `${GOLD}66`, background: 'radial-gradient(60% 60% at 80% 20%, rgba(255,224,138,0.3), transparent 60%), radial-gradient(70% 70% at 10% 90%, rgba(224,27,56,0.35), transparent 65%), linear-gradient(160deg, #0f3d24, #0a1f14 60%, #040a06)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#d0142c] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">✦ {t('Limited WISH')}</span>
              <span className="text-[11px] text-white/70">{t('Ends in {n} days', { n: Math.max(1, Math.ceil((XMAS_ENDS - Date.now()) / 86400000)) })}</span>
            </div>
            <h2 className="title mt-2 text-[clamp(1.8rem,7vw,2.4rem)] leading-none" style={{ color: GOLD, textShadow: '0 0 18px rgba(255,224,138,0.5)' }}>Silent Night</h2>
            <p className="mt-1 text-[13px] text-white/75">{t('The Christmas WISH banner: a Mythical wreath frame and a Legendary Christmas skin for every game.')}</p>
            <div className="mt-3 flex flex-wrap items-end justify-center gap-x-4 gap-y-3">
              <div className="flex flex-col items-center">
                <span className="relative mx-5 mb-9 mt-6 flex h-[64px] w-[64px] items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame="xmas-wreath" size={64} ring={false} /></span>
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#ff8a9a' }}>{t('Mythical')}</span>
              </div>
              {SN_SET.map(([id, label]) => { const def = itemById(id); return def ? (
                <div key={id} className="flex w-[84px] flex-col items-center gap-1.5">
                  <span className="flex h-[84px] w-[84px] items-center justify-center">{def.card ? <MiniCard def={def} size={84} /> : def.pol ? <MiniPolaroid def={def} size={72} /> : def.doc ? <MiniDoc def={def} size={80} /> : def.moth ? <MiniMoth def={def} size={84} /> : null}</span>
                  <span className="text-center text-[10px] font-bold uppercase leading-tight tracking-wider" style={{ color: '#ffc94a' }}>{t(label)}</span>
                </div>
              ) : null; })}
            </div>
            <motion.button type="button" data-wish-xmas whileTap={{ scale: 0.96 }} onClick={() => { sfx.click(); openWishOn('xmas'); navigate('/wish'); }} className="mt-4 w-full rounded-[12px] py-3 text-[15px] font-bold text-[#2a1a04]" style={{ background: `linear-gradient(90deg, ${GOLD}, #ffe9b8, ${GOLD})`, boxShadow: '0 0 20px rgba(255,224,138,0.45)' }}>✨ {t('Wish on Silent Night')}</motion.button>
          </section>
        )}

        <ReminderCard />

        {/* the present hunt */}
        <section className="mt-5 rounded-[18px] border border-white/15 bg-black/35 p-4">
          <h2 className="title text-[1.4rem]" style={{ color: GOLD }}>🎁 {t('Present hunt')}</h2>
          <p className="mt-1 text-[13px] text-white/75">{t('Presents hide on the screens you visit. Tap one to open it. Every finished game also pays 5 candy canes.')}</p>
          <div className="mt-3 flex gap-1.5">{Array.from({ length: PRESENTS_PER_DAY }, (_, i) => <span key={i} className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-white/15 text-[18px]" style={{ opacity: i < PRESENTS_PER_DAY - presentsLeft() ? 1 : 0.25 }}>🎁</span>)}</div>
        </section>

        {/* the Christmas shop */}
        <section className="mt-5 rounded-[18px] border border-white/15 bg-black/35 p-4">
          <h2 className="title text-[1.4rem]" style={{ color: GOLD }}>🍬 {t('Christmas shop')}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {XMAS_SHOP.filter((it) => it.item).map((it) => {
              const has = owned.includes(it.item!);
              const def = itemById(it.item);
              return (
                <div key={it.id} data-shop={it.id} className="flex flex-col items-center overflow-hidden rounded-[14px] border p-3 text-center" style={{ borderColor: `${RARITY_COL[def?.rarity ?? 'epic']}66`, background: `radial-gradient(90% 60% at 50% 30%, ${RARITY_COL[def?.rarity ?? 'epic']}22, rgba(0,0,0,0.45))` }}>
                  <span className="relative my-7 flex h-[64px] w-[64px] items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={it.item} size={64} ring={false} /></span>
                  <div className="mt-1 text-[14px] font-bold leading-tight">{t(it.name)}</div>
                  <div className="mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: RARITY_COL[def?.rarity ?? 'epic'] }}>{t(def?.rarity === 'legendary' ? 'Legendary · event only' : 'Epic · event only')}</div>
                  <button type="button" disabled={has} onClick={() => buy(it)} className="mt-auto w-full rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-50" style={{ background: has ? 'rgba(255,255,255,0.1)' : RED }}>{has ? t('Owned') : `🍬 ${it.price}`}</button>
                </div>
              );
            })}
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {XMAS_SHOP.filter((it) => !it.item).map((it) => {
              const left = it.limit ? it.limit - boughtCount(it.id) : null;
              return (
                <div key={it.id} data-shop={it.id} className="flex items-center gap-3 rounded-[12px] border border-white/10 bg-black/40 p-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center text-[24px]">{it.reward?.enh ? '✦' : '🌟'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-bold">{t(it.name)}</div>
                    <div className="text-[11px] text-white/60">{left !== null ? t('{n} left', { n: left }) : ''}</div>
                  </div>
                  <button type="button" disabled={left === 0} onClick={() => buy(it)} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-40" style={{ background: RED }}>🍬 {it.price}</button>
                </div>
              );
            })}
          </div>
        </section>

        <button type="button" onClick={() => setPrefs({ xmasFx: prefs.xmasFx === false })} className="mx-auto mt-5 block rounded-full border border-white/15 px-4 py-2 text-[12px] text-white/70">{prefs.xmasFx === false ? t('Turn the snow on') : t('Turn the snow off')}</button>
      </div>

      {/* a door swings open */}
      <AnimatePresence>
        {opened && (
          <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpened(null)}>
            <div className="relative w-full max-w-xs text-center" style={{ perspective: 900 }} onClick={(e) => e.stopPropagation()}>
              <div className="relative mx-auto aspect-square w-48 rounded-[16px] border-2" style={{ borderColor: GOLD, background: 'radial-gradient(circle, rgba(255,217,138,0.4), rgba(0,0,0,0.6))' }}>
                <motion.div className="absolute inset-0 flex items-center justify-center text-[64px]" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: 'spring' }}>{opened.r.item ? '🎅' : opened.r.enh ? '✦' : '🎁'}</motion.div>
                <motion.div className="absolute inset-0 flex items-center justify-center rounded-[14px] border-2" style={{ borderColor: GOLD, background: opened.day % 2 ? `linear-gradient(160deg, ${GREEN}, #0f3d1d)` : `linear-gradient(160deg, #a8122a, #5a0812)`, transformOrigin: '0% 50%', backfaceVisibility: 'hidden' }} initial={{ rotateY: 0 }} animate={{ rotateY: -110 }} transition={{ delay: 0.2, duration: 0.8, ease: [0.3, 0, 0.2, 1] }}>
                  <span className="title text-[56px]" style={{ color: GOLD }}>{opened.day}</span>
                </motion.div>
              </div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
                <div className="title mt-5 text-[1.8rem]" style={{ color: GOLD }}>{t('Door {n}', { n: opened.day })}</div>
                <div className="mt-2 flex flex-wrap justify-center gap-2">{rewardBits(opened.r).map((b) => <span key={b} className="rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">{b}</span>)}</div>
                <button type="button" onClick={() => setOpened(null)} className="mt-5 w-full rounded-[12px] py-3 text-[15px] font-bold" style={{ background: RED }}>{t('Thank you, Santa!')}</button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
