import { exchangeOn } from '../lib/newyear';
import { ReminderCard } from '../components/AppInstall';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { setPrefs, usePrefs } from '../lib/prefs';
import { AdventOpen } from '../components/AdventOpen';
import { SleighRun } from '../components/SleighRun';
import { ADVENT, LIST_BONUS, RUNS_PER_DAY, RUN_CAP, santaList, claimJob, jobDone, listTicked, runsLeft, PRESENTS_PER_DAY, presentsLeft, XMAS_SHOP, XMAS_CONS_MAX, adventToday, boughtCount, buyXmas, buyXmasCons, claimAdvent, useXmas, xmasConsPrice, xmasOn, type ShopItem, type XmasReward } from '../lib/xmas';
import { BANNERS, CELESTIAL_GRADIENT, XMAS_ENDS, bannerOpen, consOf, itemById, openWishOn, wallet } from '../lib/cosmetics';
import { MiniCard, MiniPolaroid } from '../components/Skins';
import { MiniDoc } from '../components/DocSkins';
import { MiniMoth } from '../components/Luna';
import { Avatar } from '../components/Avatar';
import { Still } from '../components/Still';
import { GingerbreadIcon } from '../components/Gingerbread';
import { StardustIcon } from '../components/Stardust';
import { MoonstoneIcon } from '../components/Moonstone';
import { Snowfall, XmasLights } from '../components/XmasFx';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ Christmas in Nightfalls
 * The advent calendar (a door a day, better every day, Santa's frame on the 25th), the present hunt and
 * the Christmas shop, where gingerbread buys event-only frames and then lights their constellations.
 * Skin previews here are drawn still: a page full of animated skins was what made it stutter. */

const RED = '#d0142c', GREEN = '#1f7a3a', GOLD = '#ffd98a';
/** the Legendary half of the Silent Night set, one per game */
const SN_SET: [string, string][] = [['card-xmas', 'Mafia card'], ['pol-xmas', 'Undercover photo'], ['cc-xmas', 'Cold Case folder'], ['sk-xmas', 'Sketch Artist paper'], ['cf-xmas', 'Case of the Day notebook'], ['moth-xmas', 'Luna']];
const RARITY_COL: Record<string, string> = { special: '#ff5f8a', eternal: '#ffd98a', celestial: '#b8c8ff', epic: '#c77dff', legendary: '#ffc94a', mythical: '#ff8a9a', rare: '#5ab0ff', common: '#cccccc' };

function RewardBits({ r }: { r: XmasReward }) {
  return (
    <>
      {!!r.coins && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><StardustIcon size={15} />{r.coins.toLocaleString('id-ID')}</span>}
      {!!r.candy && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><GingerbreadIcon size={16} />{r.candy}</span>}
      {!!r.ms && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><MoonstoneIcon size={15} />{r.ms}</span>}
      {!!r.enh && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">✦ {r.enh}</span>}
      {!!r.item && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">🖼️ {t(itemById(r.item)?.name ?? r.item)}</span>}
    </>
  );
}

/** One advent door: snow on top, a bow on the special days, a glow on today's. */
function Door({ day, r, done, now, missed, onOpen }: { day: number; r: XmasReward; done: boolean; now: boolean; missed: boolean; onOpen: () => void }) {
  const special = !!r.item || day % 5 === 0 || day === 24;
  const face = day === 25 ? `linear-gradient(160deg, #e0303f, #7a0a18)` : day % 2 ? `linear-gradient(160deg, #24894a, #0f3d1d)` : `linear-gradient(160deg, #b8162f, #5a0812)`;
  return (
    <motion.button type="button" data-door={day} onClick={onOpen} whileTap={{ scale: 0.92 }}
      className={`relative flex aspect-square flex-col items-center justify-center rounded-[12px] text-center ${now ? 'nf-bob' : ''}`}
      style={{ background: done ? 'linear-gradient(160deg, rgba(0,0,0,0.55), rgba(0,0,0,0.35))' : face, boxShadow: now ? `0 0 0 2px ${GOLD}, 0 0 22px ${GOLD}aa` : done ? `inset 0 0 0 1.5px ${GOLD}44` : 'inset 0 -3px 0 rgba(0,0,0,0.35), 0 4px 10px rgba(0,0,0,0.35)', opacity: missed ? 0.45 : 1 }}
>
      {/* snow on the top edge */}
      {!done && <span className="pointer-events-none absolute inset-x-1 top-0 h-[16%] rounded-b-[8px] rounded-t-[10px]" style={{ background: 'linear-gradient(180deg, #fff, #dfe9f5)', boxShadow: '0 2px 0 rgba(255,255,255,0.25)' }} />}
      {/* a ribbon on the special days */}
      {!done && special && <><span className="pointer-events-none absolute inset-y-0 left-1/2 w-[12%] -translate-x-1/2" style={{ background: `${GOLD}cc` }} /><span className="pointer-events-none absolute right-1 top-[18%] text-[clamp(10px,2.4vw,14px)]">{day === 25 ? '⭐' : '🎀'}</span></>}
      {done ? (
        <>
          <span className="text-[clamp(16px,4.5vw,24px)]">{r.item ? '🖼️' : r.enh ? '✦' : '🎁'}</span>
          <span className="text-[10px] font-semibold text-white/55">{day} ✓</span>
        </>
      ) : (
        <>
          <span className="title relative mt-[12%] text-[clamp(1.1rem,5vw,1.9rem)] leading-none" style={{ color: GOLD, textShadow: '0 2px 0 rgba(0,0,0,0.4)' }}>{day}</span>
          {now && <span className="relative mt-0.5 rounded-full bg-white px-1.5 text-[9px] font-bold uppercase tracking-wider text-[#7a0a18]">{t('Open!')}</span>}
          {missed && <span className="relative text-[10px]">🔒</span>}
        </>
      )}
    </motion.button>
  );
}

/** A shop frame: buy it, then light its constellations with gingerbread. */
function ShopFrame({ it, avatar, photo, candy }: { it: ShopItem; avatar: number; photo?: string; candy: number }) {
  usePrefs();
  const def = itemById(it.item);
  const has = wallet().owned.includes(it.item!);
  const lit = has ? consOf(it.item) : 0;
  const col = RARITY_COL[def?.rarity ?? 'epic'];
  const next = lit + 1;
  const price = has ? xmasConsPrice(it, next) : it.price;
  const act = () => {
    const e = has ? buyXmasCons(it) : buyXmas(it);
    if (e) { sfx.error(); toast(t(e), 'warn'); return; }
    sfx.coin();
    toast(has ? t('{item}: constellation C{n} lit', { item: t(it.name), n: next }) : t('Bought: {item}', { item: t(it.name) }), 'success');
  };
  return (
    <div data-shop={it.id} className="flex flex-col items-center overflow-hidden rounded-[16px] border p-3 text-center" style={{ borderColor: `${col}66`, background: `radial-gradient(90% 60% at 50% 30%, ${col}26, rgba(0,0,0,0.5))` }}>
      <span className="relative my-8 flex h-[70px] w-[70px] items-center justify-center"><Still><Avatar index={avatar} photo={photo} frame={`${it.item}${lit ? `#${lit}` : ''}`} size={70} ring={false} /></Still></span>
      <div className="text-[15px] font-bold leading-tight">{t(it.name)}</div>
      <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: col }}>{t(def?.rarity === 'eternal' ? 'Eternal · event only' : def?.rarity === 'celestial' ? 'Celestial · event only' : 'Special · event only')}</div>
      {/* the constellation: six stars, lit ones in gold */}
      {has && <div className="mt-2 flex gap-1">{Array.from({ length: XMAS_CONS_MAX }, (_, k) => <span key={k} className="rounded-full px-1 text-[9px] font-bold" style={{ background: k < lit ? GOLD : 'rgba(255,255,255,0.1)', color: k < lit ? '#3a2400' : 'rgba(255,255,255,0.45)' }}>C{k + 1}</span>)}</div>}
      <button type="button" data-shop-buy={it.id} disabled={has && lit >= XMAS_CONS_MAX} onClick={act} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold disabled:opacity-50" style={{ background: has ? (lit >= XMAS_CONS_MAX ? 'rgba(255,255,255,0.1)' : `linear-gradient(90deg, #b8860b, ${GOLD})`) : RED, color: has && lit < XMAS_CONS_MAX ? '#2a1a04' : '#fff', opacity: candy < price && !(has && lit >= XMAS_CONS_MAX) ? 0.7 : 1 }}>
        {has ? (lit >= XMAS_CONS_MAX ? t('All six stars lit') : <>✦ C{next} · <GingerbreadIcon size={15} />{price}</>) : <><GingerbreadIcon size={15} />{price}</>}
      </button>
    </div>
  );
}

export function XmasEvent() {
  const prefs = usePrefs();
  const x = useXmas();
  const today = adventToday();
  const [opened, setOpened] = useState<{ day: number; r: XmasReward } | null>(null);
  const [run, setRun] = useState(false);
  const ticked = listTicked(x);
  const daysToXmas = Math.max(0, 25 - (today || 25));
  const open = (day: number) => {
    if (x.advent.includes(day)) return;
    if (day !== today) {
      // a closed door: say what is behind it, or that the day was missed
      const r = ADVENT[day - 1];
      sfx.select();
      toast(day < today ? t('Door {n} was missed.', { n: day }) : t('Door {n} opens on {n} December.', { n: day }) + (r.item ? ` 🖼️ ${t(itemById(r.item)?.name ?? '')}` : ''), 'info');
      return;
    }
    const r = claimAdvent();
    if (!r) return;
    setOpened({ day, r });
  };
  const buy = (it: ShopItem) => { const e = buyXmas(it); if (e) { sfx.error(); toast(t(e), 'warn'); } else { sfx.coin(); toast(t('Bought: {item}', { item: t(it.name) }), 'success'); } };
  return (
    <div className="relative min-h-full overflow-hidden pb-16 text-white" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(208,20,44,0.35), transparent 70%), radial-gradient(70% 50% at 50% 100%, rgba(31,122,58,0.35), transparent 70%), linear-gradient(180deg, #0c1410, #070a08)' }}>
      <XmasLights />
      {prefs.xmasFx === false && <Snowfall n={24} z={1} />}
      <div className="relative z-10 mx-auto max-w-4xl px-4 pt-12 sm:px-6">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate('/'); }} className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[13px]">← {t('Back')}</button>
          <span data-edge="right" className="flex items-center gap-1.5 rounded-full border border-[#ffd98a]/50 bg-black/40 px-3 py-1.5 text-[15px] font-bold tabular-nums" data-candy><GingerbreadIcon size={18} />{x.candy}</span>
        </div>
        <motion.div className="mt-6 text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="nf-sway text-[54px]">🎄</div>
          <h1 className="title text-[clamp(2.2rem,8vw,3.4rem)] leading-none" style={{ color: GOLD, textShadow: `0 0 24px ${RED}` }}>{t('Christmas in Nightfalls')}</h1>
          <p className="mt-2 text-[14px] text-white/75">{!xmasOn() ? t('The Christmas event is over. See you next year!') : daysToXmas ? t('{n} days until Christmas. Open a door every day!', { n: daysToXmas }) : today === 25 ? t('Merry Christmas! The last door is open.') : t('Christmas is here. The shop stays open until New Year’s Eve.')}</p>
        </motion.div>

        {exchangeOn() && (
          <button type="button" data-ny-link onClick={() => { sfx.click(); navigate('/newyear'); }} className="mt-5 flex w-full items-center gap-3 rounded-[14px] border border-[#b48cff]/50 p-3 text-left" style={{ background: 'linear-gradient(90deg, rgba(58,42,122,0.6), rgba(255,138,58,0.25))' }}>
            <span className="text-[28px]">🎆</span>
            <span className="min-w-0 flex-1"><span className="block text-[14px] font-bold">{t('Year-end exchange')}</span><span className="block text-[12px] text-white/70">{t('Leftover gingerbread turn into Stardust and Fates until 7 January.')}</span></span>
            <span className="text-[18px]">›</span>
          </button>
        )}

        {/* the advent calendar */}
        <section className="mt-7 rounded-[22px] p-4 sm:p-5" style={{ background: 'linear-gradient(160deg, #3a2410, #24160a)', boxShadow: `inset 0 0 0 2px ${GOLD}44, inset 0 0 40px rgba(0,0,0,0.5), 0 20px 40px -20px #000` }}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="title text-[1.7rem] leading-none" style={{ color: GOLD }}>{t('Advent calendar')}</h2>
              <p className="mt-1 text-[12px] text-white/65">{t('One door a day until the 25th. A missed day stays shut.')}</p>
            </div>
            <div className="w-40">
              <div className="flex justify-between text-[11px] text-white/70"><span>{t('{n} of 25 opened', { n: x.advent.length })}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full" style={{ width: `${(x.advent.length / 25) * 100}%`, background: `linear-gradient(90deg, ${RED}, ${GOLD})` }} /></div>
            </div>
          </div>
          <div className="sm:grid sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-4">
            <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
              {ADVENT.map((r, i) => {
                const day = i + 1;
                const done = x.advent.includes(day);
                return <Door key={day} day={day} r={r} done={done} now={day === today && !done} missed={!done && today > 0 && day < today} onOpen={() => open(day)} />;
              })}
            </div>
            {/* the prize behind the last door */}
            <div className="mt-4 flex items-center gap-4 rounded-[16px] p-3 sm:mt-0 sm:flex-col sm:justify-center sm:text-center" style={{ background: 'radial-gradient(80% 90% at 50% 40%, rgba(255,216,107,0.22), rgba(0,0,0,0.35))', boxShadow: 'inset 0 0 0 1px rgba(255,138,154,0.4)' }} data-santa-showcase>
              <span className="relative mx-6 my-6 flex h-[72px] w-[72px] shrink-0 items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame="evt-santa" size={72} ring={false} /></span>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ background: CELESTIAL_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent' }}>{t('Celestial · door 25')}</div>
                <div className="title text-[1.4rem] leading-tight" style={{ color: GOLD }}>{t('Santa’s night')}</div>
                <div className="mt-1 text-[12px] leading-snug text-white/70">{t('Open every door you can to reach Christmas Day. Santa’s own frame waits behind the last one.')}</div>
              </div>
            </div>
          </div>
        </section>

        {/* the Silent Night WISH banner, part of Christmas (drawn still: it used to stutter) */}
        {bannerOpen(BANNERS.find((b) => b.id === 'xmas')!) && (
          <section data-silent-night className="relative mt-5 overflow-hidden rounded-[20px] border-2 p-4" style={{ borderColor: `${GOLD}66`, background: 'radial-gradient(60% 60% at 80% 20%, rgba(255,224,138,0.3), transparent 60%), radial-gradient(70% 70% at 10% 90%, rgba(224,27,56,0.35), transparent 65%), linear-gradient(160deg, #0f3d24, #0a1f14 60%, #040a06)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#d0142c] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">✦ {t('Limited WISH')}</span>
              <span className="text-[11px] text-white/70">{t('Ends in {n} days', { n: Math.max(1, Math.ceil((XMAS_ENDS - Date.now()) / 86400000)) })}</span>
            </div>
            <h2 className="title mt-2 text-[clamp(1.8rem,7vw,2.4rem)] leading-none" style={{ color: GOLD, textShadow: '0 0 18px rgba(255,224,138,0.5)' }}>Silent Night</h2>
            <p className="mt-1 text-[13px] text-white/75">{t('The Christmas WISH banner: a Mythical wreath frame and a Legendary Christmas skin for every game.')}</p>
            <Still>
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
            </Still>
            <motion.button type="button" data-wish-xmas whileTap={{ scale: 0.96 }} onClick={() => { sfx.click(); openWishOn('xmas'); navigate('/wish'); }} className="mt-4 w-full rounded-[12px] py-3 text-[15px] font-bold text-[#2a1a04]" style={{ background: `linear-gradient(90deg, ${GOLD}, #ffe9b8, ${GOLD})`, boxShadow: '0 0 20px rgba(255,224,138,0.45)' }}>✨ {t('Wish on Silent Night')}</motion.button>
          </section>
        )}

        {/* every day: Sleigh Run and Santa's list */}
        {xmasOn() && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2" data-xmas-daily>
            <section className="relative overflow-hidden rounded-[20px] border-2 p-4" style={{ borderColor: `${GOLD}55`, background: 'radial-gradient(50% 50% at 85% 15%, rgba(255,240,200,0.2), transparent 70%), linear-gradient(180deg, #0f1840, #1c2a58)' }}>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">{t('Daily')}</span>
                <span className="text-[11px] text-white/70">{t('{n} of {m} rounds left', { n: runsLeft(), m: RUNS_PER_DAY })}</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <span className="nf-bob inline-block text-[44px]">🛷</span>
                <div className="min-w-0">
                  <h2 className="title text-[1.6rem] leading-none" style={{ color: GOLD }}>{t('Sleigh Run')}</h2>
                  <p className="mt-1 text-[12px] leading-snug text-white/75">{t('Catch the presents Santa drops. Up to {n} gingerbread a round, three rounds a day.', { n: RUN_CAP })}</p>
                </div>
              </div>
              <motion.button type="button" data-open-run whileTap={{ scale: 0.96 }} onClick={() => { sfx.click(); setRun(true); }} className="mt-3 w-full rounded-[12px] py-2.5 text-[15px] font-bold" style={{ background: runsLeft() ? RED : 'rgba(255,255,255,0.12)' }}>{runsLeft() ? `🎁 ${t('Play')}` : t('Come back tomorrow')}</motion.button>
            </section>
            <section className="rounded-[20px] p-4" style={{ background: 'linear-gradient(170deg, #f6ecd6, #e8d7b4)', color: '#3a2410', boxShadow: `inset 0 0 0 2px ${GOLD}, 0 20px 40px -24px #000` }} data-santa-list>
              <div className="flex items-end justify-between">
                <h2 className="title text-[1.6rem] leading-none" style={{ color: '#7a0a18' }}>📜 {t('Santa’s list')}</h2>
                <span className="text-[11px] font-semibold opacity-70">{t('New every day')}</span>
              </div>
              <div className="mt-2.5 flex flex-col gap-1.5">
                {santaList().map((j) => {
                  const ok = jobDone(j.id, x);
                  const got = ticked.includes(j.id);
                  return (
                    <div key={j.id} data-job={j.id} className="flex items-center gap-2.5 border-b border-dashed border-[#3a2410]/20 pb-1.5 last:border-0">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-2 border-[#7a0a18]/60 text-[13px] font-bold text-[#1f7a3a]">{got ? '✓' : ''}</span>
                      <span className={`min-w-0 flex-1 text-[13px] ${got ? 'line-through opacity-50' : ''}`}>{t(j.name)}</span>
                      {got ? <span className="text-[11px] font-bold opacity-50">{t('Done')}</span> : (
                        <button type="button" data-claim-job={j.id} disabled={!ok} onClick={() => { const n = claimJob(j.id); if (n) { sfx.coin(); toast(`+${n} ${t('Gingerbread')}`, 'success'); } }} className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold text-white disabled:opacity-35" style={{ background: ok ? RED : '#7a6a50' }}><GingerbreadIcon size={13} />{j.pay}</button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 text-[11px] font-semibold" style={{ color: '#7a0a18' }}>{ticked.length === santaList().length ? t('All done! Santa is proud of you.') : t('Tick them all for +{n} more', { n: LIST_BONUS })}</div>
            </section>
          </div>
        )}

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {/* the present hunt */}
          <section className="rounded-[18px] border border-white/15 bg-black/35 p-4">
            <h2 className="title text-[1.4rem]" style={{ color: GOLD }}>🎁 {t('Present hunt')}</h2>
            <p className="mt-1 text-[13px] text-white/75">{t('Presents hide on the screens you visit. Tap one to open it. Every finished game also pays 5 gingerbread.')}</p>
            <div className="mt-3 flex gap-1.5">{Array.from({ length: PRESENTS_PER_DAY }, (_, i) => <span key={i} className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-white/15 text-[18px]" style={{ opacity: i < PRESENTS_PER_DAY - presentsLeft() ? 1 : 0.25 }}>🎁</span>)}</div>
          </section>
          <ReminderCard />
        </div>

        {/* the Christmas shop */}
        <section className="mt-5 rounded-[20px] border border-white/15 bg-black/35 p-4 sm:p-5" data-xmas-shop>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="title text-[1.6rem] leading-none" style={{ color: GOLD }}>{t('Christmas shop')}</h2>
            <span className="flex items-center gap-1.5 text-[13px] text-white/70">{t('You have')} <GingerbreadIcon size={16} /><b className="tabular-nums text-white">{x.candy}</b></span>
          </div>
          <p className="mt-1 text-[12px] text-white/60">{t('Event-only frames. Once a frame is yours, light its six constellation stars with gingerbread too.')}</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {XMAS_SHOP.filter((it) => it.item).map((it) => <ShopFrame key={it.id} it={it} avatar={prefs.avatar} photo={prefs.photo} candy={x.candy} />)}
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {XMAS_SHOP.filter((it) => !it.item).map((it) => {
              const left = it.limit ? it.limit - boughtCount(it.id) : null;
              return (
                <div key={it.id} data-shop={it.id} className="flex items-center gap-3 rounded-[12px] border border-white/10 bg-black/40 p-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center text-[24px]">{it.reward?.enh ? '✦' : it.reward?.ms ? <MoonstoneIcon size={26} /> : <StardustIcon size={26} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-bold">{t(it.name)}</div>
                    <div className="text-[11px] text-white/60">{left !== null ? t('{n} left', { n: left }) : ''}</div>
                  </div>
                  <button type="button" disabled={left === 0} onClick={() => buy(it)} className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-40" style={{ background: RED }}><GingerbreadIcon size={15} />{it.price}</button>
                </div>
              );
            })}
          </div>
        </section>

        <button type="button" onClick={() => setPrefs({ xmasFx: prefs.xmasFx === false })} className="mx-auto mt-5 block rounded-full border border-white/15 px-4 py-2 text-[12px] text-white/70">{prefs.xmasFx === false ? t('Turn the snow on') : t('Turn the snow off')}</button>
      </div>

      {/* a door swings open */}
      <AnimatePresence>{opened && <AdventOpen key={opened.day} day={opened.day} r={opened.r} onClose={() => setOpened(null)} />}</AnimatePresence>
      <AnimatePresence>{run && <SleighRun onClose={() => setRun(false)} />}</AnimatePresence>
    </div>
  );
}
