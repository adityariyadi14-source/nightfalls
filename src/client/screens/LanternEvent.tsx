import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { usePrefs } from '../lib/prefs';
import {
  CAP_GO_MEH, LANTERNS, LANTERN_CONS_MAX, LANTERN_COUNT, LANTERN_SHOP, RIDDLE_RIGHT, RIDDLE_WRONG, WISH_BONUS, answerRiddle, buyLantern, buyLanternCons, claimWish,
  daysToImlek, envelopeReady, lanternBought, lanternConsPrice, lanternOn, lanternToday, lightLantern, openEnvelope, riddleAnswer, riddleToday, useLantern,
  wishDone, wishList, wishesTicked, type LanternReward, type LanternShopItem
} from '../lib/lantern';
import { BANNERS, CELESTIAL_GRADIENT, bannerOpen, consOf, itemById, openWishOn, wallet } from '../lib/cosmetics';
import { MiniCard, MiniPolaroid } from '../components/Skins';
import { MiniDoc } from '../components/DocSkins';
import { MiniMoth } from '../components/Luna';
import { Avatar } from '../components/Avatar';
import { Still } from '../components/Still';
import { StardustIcon } from '../components/Stardust';
import { MoonstoneIcon } from '../components/Moonstone';
import { PaperLantern } from '../components/LanternFrames';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ the Lantern Festival in Nightfalls
 * Fifteen lanterns from Imlek to Cap Go Meh (one a day, the Celestial Lantern Moon on the last), a red envelope
 * and a lantern riddle every day, the daily wishes, and the Lantern shop, where mandarin oranges buy event-only
 * frames and then light their constellations. Skin previews are drawn still, as on the Christmas page. */

const RED = '#d4142c', DEEP = '#7a0a14', GOLD = '#ffd25a';
const LN_SET: [string, string][] = [['card-lny', 'Mafia card'], ['pol-lny', 'Undercover photo'], ['cc-lny', 'Cold Case folder'], ['sk-lny', 'Sketch Artist paper'], ['cf-lny', 'Case of the Day notebook'], ['moth-lny', 'Luna']];
const RARITY_COL: Record<string, string> = { special: '#ff5f8a', eternal: '#ffd98a', celestial: '#b8c8ff' };

/** a mandarin orange with a leaf */
export function OrangeIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden className="inline-block shrink-0">
      <circle cx="10" cy="11.4" r="7.6" fill="#ff9a1a" stroke="#c8640a" strokeWidth="0.8" />
      <circle cx="7.4" cy="8.8" r="2.2" fill="#ffc46a" opacity="0.7" />
      <path d="M10 4.2 C11 1.6 14 1.2 16 2.4 C14.6 4.6 12.2 5 10 4.2 Z" fill="#3aa84a" stroke="#1f6a2a" strokeWidth="0.5" />
      <circle cx="10" cy="4.4" r="0.9" fill="#1f6a2a" />
    </svg>
  );
}

function RewardBits({ r }: { r: LanternReward }) {
  return (
    <>
      {!!r.coins && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><StardustIcon size={15} />{r.coins.toLocaleString('id-ID')}</span>}
      {!!r.oranges && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><OrangeIcon size={16} />{r.oranges}</span>}
      {!!r.ms && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><MoonstoneIcon size={15} />{r.ms}</span>}
      {!!r.enh && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">✦ {r.enh}</span>}
      {!!r.item && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">🖼️ {t(itemById(r.item)?.name ?? r.item)}</span>}
    </>
  );
}

/** One lantern of the calendar: dark until lit, glowing on its day, a ribbon on the special ones. */
function LanternCell({ n, r, lit, now, missed, onTap }: { n: number; r: LanternReward; lit: boolean; now: boolean; missed: boolean; onTap: () => void }) {
  const special = !!r.item || n % 5 === 0 || n === 14;
  return (
    <motion.button type="button" data-lantern={n} onClick={onTap} whileTap={{ scale: 0.92 }} className={`relative flex flex-col items-center justify-start rounded-[12px] pb-1.5 pt-1 ${now ? 'nf-bob' : ''}`}
      style={{ background: now ? 'radial-gradient(80% 70% at 50% 45%, rgba(255,176,58,0.4), rgba(0,0,0,0.3))' : 'rgba(0,0,0,0.3)', boxShadow: now ? `0 0 0 2px ${GOLD}, 0 0 22px ${GOLD}99` : `inset 0 0 0 1px ${GOLD}22`, opacity: missed ? 0.45 : 1 }}>
      <svg viewBox="-16 -2 32 34" className="w-[78%] max-w-[64px] overflow-visible" aria-hidden style={{ filter: lit || now ? 'none' : 'grayscale(0.75) brightness(0.55)' }}>
        <PaperLantern s={1} glow={lit || now} body={lit ? RED : now ? '#e8202e' : '#7a2a30'} />
      </svg>
      <span className="title mt-0.5 text-[clamp(0.9rem,3.6vw,1.2rem)] leading-none" style={{ color: lit ? `${GOLD}aa` : GOLD }}>{n}{lit ? ' ✓' : ''}</span>
      {!lit && special && <span className="pointer-events-none absolute right-1 top-1 text-[11px]">{n === LANTERN_COUNT ? '🌕' : r.item ? '🖼️' : '✦'}</span>}
      {now && <span className="mt-0.5 rounded-full bg-white px-1.5 text-[9px] font-bold uppercase tracking-wider" style={{ color: DEEP }}>{t('Light it!')}</span>}
      {missed && <span className="text-[10px]">🔒</span>}
    </motion.button>
  );
}

/** A shop frame: buy it, then light its constellations with oranges. */
function ShopFrame({ it, avatar, photo, oranges }: { it: LanternShopItem; avatar: number; photo?: string; oranges: number }) {
  usePrefs();
  const def = itemById(it.item);
  const has = wallet().owned.includes(it.item!);
  const lit = has ? consOf(it.item) : 0;
  const col = RARITY_COL[def?.rarity ?? 'special'] ?? '#ff5f8a';
  const next = lit + 1;
  const price = has ? lanternConsPrice(it, next) : it.price;
  const done = has && lit >= LANTERN_CONS_MAX;
  const act = () => {
    const e = has ? buyLanternCons(it) : buyLantern(it);
    if (e) { sfx.error(); toast(t(e), 'warn'); return; }
    sfx.coin();
    toast(has ? t('{item}: constellation C{n} lit', { item: t(it.name), n: next }) : t('Bought: {item}', { item: t(it.name) }), 'success');
  };
  return (
    <div data-lshop={it.id} className="flex flex-col items-center overflow-hidden rounded-[16px] border p-3 text-center" style={{ borderColor: `${col}66`, background: `radial-gradient(90% 60% at 50% 30%, ${col}26, rgba(0,0,0,0.5))` }}>
      <span className="relative my-8 flex h-[70px] w-[70px] items-center justify-center"><Still><Avatar index={avatar} photo={photo} frame={`${it.item}${lit ? `#${lit}` : ''}`} size={70} ring={false} /></Still></span>
      <div className="text-[15px] font-bold leading-tight">{t(it.name)}</div>
      <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: col }}>{t(def?.rarity === 'eternal' ? 'Eternal · event only' : 'Special · event only')}</div>
      {has && <div className="mt-2 flex gap-1">{Array.from({ length: LANTERN_CONS_MAX }, (_, k) => <span key={k} className="rounded-full px-1 text-[9px] font-bold" style={{ background: k < lit ? GOLD : 'rgba(255,255,255,0.1)', color: k < lit ? '#3a2400' : 'rgba(255,255,255,0.45)' }}>C{k + 1}</span>)}</div>}
      <button type="button" data-lshop-buy={it.id} disabled={done} onClick={act} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold disabled:opacity-50" style={{ background: has ? (done ? 'rgba(255,255,255,0.1)' : `linear-gradient(90deg, #b8860b, ${GOLD})`) : RED, color: has && !done ? '#2a1a04' : '#fff', opacity: oranges < price && !done ? 0.7 : 1 }}>
        {has ? (done ? t('All six stars lit') : <>✦ C{next} · <OrangeIcon size={15} />{price}</>) : <><OrangeIcon size={15} />{price}</>}
      </button>
    </div>
  );
}

/** A lantern lights up: what it gave. */
function LanternOpen({ n, r, onClose }: { n: number; r: LanternReward; onClose: () => void }) {
  const prefs = usePrefs();
  return (
    <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div data-lantern-open className="w-full max-w-sm rounded-[22px] border-2 p-5 text-center text-white" style={{ borderColor: `${GOLD}88`, background: 'radial-gradient(80% 60% at 50% 20%, rgba(255,176,58,0.35), transparent 70%), linear-gradient(170deg, #5a0812, #1a0204)' }} initial={{ scale: 0.8, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', damping: 16 }} onClick={(e) => e.stopPropagation()}>
        {r.item ? (
          <span className="relative mx-auto my-8 flex h-[96px] w-[96px] items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={r.item} size={96} ring={false} /></span>
        ) : (
          <svg viewBox="-16 -2 32 34" className="mx-auto w-24 overflow-visible" aria-hidden><PaperLantern s={1} /></svg>
        )}
        <div className="title text-[2rem] leading-none" style={{ color: GOLD }}>{t('Lantern {n}', { n })}</div>
        <p className="mt-1 text-[13px] text-white/75">{n === LANTERN_COUNT ? t('Happy Cap Go Meh! The full moon is yours.') : t('Lit. Come back tomorrow for the next one.')}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2"><RewardBits r={r} /></div>
        <button type="button" onClick={onClose} className="mt-4 w-full rounded-[12px] py-2.5 text-[15px] font-bold text-[#2a1a04]" style={{ background: `linear-gradient(90deg, ${GOLD}, #fff2c4, ${GOLD})` }}>{t('Nice!')}</button>
      </motion.div>
    </motion.div>
  );
}

export function LanternEvent() {
  const prefs = usePrefs();
  const x = useLantern();
  const today = lanternToday();
  const toImlek = daysToImlek();
  const [opened, setOpened] = useState<{ n: number; r: LanternReward } | null>(null);
  const ticked = wishesTicked(x);
  const riddle = riddleToday();
  const answered = riddleAnswer(x);
  const banner = BANNERS.find((b) => b.id === 'lantern');
  const daysToCgm = Math.max(0, Math.ceil((CAP_GO_MEH - Date.now()) / 86400000));
  const tap = (n: number) => {
    if (x.lit.includes(n)) return;
    if (n !== today) {
      const r = LANTERNS[n - 1];
      sfx.select();
      toast((today && n < today) ? t('Lantern {n} was missed.', { n }) : t('Lantern {n} lights on {d} February.', { n, d: 5 + n }) + (r.item ? ` 🖼️ ${t(itemById(r.item)?.name ?? '')}` : ''), 'info');
      return;
    }
    const r = lightLantern();
    if (!r) return;
    sfx.coin();
    setOpened({ n, r });
  };
  const buy = (it: LanternShopItem) => { const e = buyLantern(it); if (e) { sfx.error(); toast(t(e), 'warn'); } else { sfx.coin(); toast(t('Bought: {item}', { item: t(it.name) }), 'success'); } };
  const sub = !lanternOn() ? t('The Lantern Festival is over. See you next year!')
    : toImlek ? t('{n} days until Imlek. The lanterns light from 6 February.', { n: toImlek })
    : today === LANTERN_COUNT ? t('Happy Cap Go Meh! The last lantern is lit tonight.')
    : today ? t('Happy Imlek! Lantern {n} of 15 · Cap Go Meh in {m} days', { n: today, m: daysToCgm })
    : t('Cap Go Meh has passed. The shop stays open until the end of 21 February.');
  return (
    <div className="relative min-h-full overflow-hidden pb-16 text-white" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(255,176,58,0.3), transparent 70%), radial-gradient(70% 50% at 50% 100%, rgba(212,20,44,0.4), transparent 70%), linear-gradient(180deg, #2a0408, #120204)' }}>
      {/* lanterns strung across the top */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="xMidYMin slice" className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-16 w-full" aria-hidden>
        <path d="M0 4 Q100 22 200 6 T400 6" fill="none" stroke="#5a0a10" strokeWidth="1" />
        {[30, 90, 150, 250, 310, 370].map((cx, k) => (
          <g key={k} transform={`translate(${cx} ${k === 2 || k === 3 ? 10 : 12})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur={`${2.4 + (k % 3) * 0.5}s`} repeatCount="indefinite" /><PaperLantern s={0.8} /></g>
          </g>
        ))}
      </svg>
      <div className="relative z-10 mx-auto max-w-4xl px-4 pt-12 sm:px-6">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate('/'); }} className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[13px]">← {t('Back')}</button>
          <span data-edge="right" data-oranges className="flex items-center gap-1.5 rounded-full border border-[#ffd25a]/50 bg-black/40 px-3 py-1.5 text-[15px] font-bold tabular-nums"><OrangeIcon size={18} />{x.oranges}</span>
        </div>
        <motion.div className="mt-8 text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="nf-sway text-[54px]">🏮</div>
          <h1 className="title text-[clamp(2.2rem,8vw,3.4rem)] leading-none" style={{ color: GOLD, textShadow: `0 0 24px ${RED}` }}>{t('Lantern Festival')}</h1>
          <p className="mt-2 text-[14px] text-white/75">{sub}</p>
        </motion.div>

        {/* the fifteen lanterns */}
        <section data-lantern-calendar className="mt-7 rounded-[22px] p-4 sm:p-5" style={{ background: 'linear-gradient(160deg, #4a0810, #240206)', boxShadow: `inset 0 0 0 2px ${GOLD}44, inset 0 0 40px rgba(0,0,0,0.5), 0 20px 40px -20px #000` }}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="title text-[1.7rem] leading-none" style={{ color: GOLD }}>{t('Fifteen lanterns')}</h2>
              <p className="mt-1 text-[12px] text-white/65">{t('One lantern a day from Imlek to Cap Go Meh. A missed day stays dark.')}</p>
            </div>
            <div className="w-40">
              <div className="text-[11px] text-white/70">{t('{n} of 15 lit', { n: x.lit.length })}</div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full" style={{ width: `${(x.lit.length / LANTERN_COUNT) * 100}%`, background: `linear-gradient(90deg, ${RED}, ${GOLD})` }} /></div>
            </div>
          </div>
          <div className="sm:grid sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-4">
            <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
              {LANTERNS.map((r, i) => {
                const n = i + 1;
                const lit = x.lit.includes(n);
                return <LanternCell key={n} n={n} r={r} lit={lit} now={n === today && !lit} missed={!lit && today > 0 && n < today} onTap={() => tap(n)} />;
              })}
            </div>
            <div data-moon-showcase className="mt-4 flex items-center gap-4 rounded-[16px] p-3 sm:mt-0 sm:flex-col sm:justify-center sm:text-center" style={{ background: 'radial-gradient(80% 90% at 50% 40%, rgba(255,214,140,0.22), rgba(0,0,0,0.35))', boxShadow: 'inset 0 0 0 1px rgba(198,168,255,0.4)' }}>
              <span className="relative mx-6 my-6 flex h-[72px] w-[72px] shrink-0 items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame="lny-moon" size={72} ring={false} /></span>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ background: CELESTIAL_GRADIENT, WebkitBackgroundClip: 'text', color: 'transparent' }}>{t('Celestial · lantern 15')}</div>
                <div className="title text-[1.4rem] leading-tight" style={{ color: GOLD }}>{t('Lantern Moon')}</div>
                <div className="mt-1 text-[12px] leading-snug text-white/70">{t('Light every lantern you can to reach Cap Go Meh. The full moon frame waits behind the last one.')}</div>
              </div>
            </div>
          </div>
        </section>

        {/* the Lantern Night WISH banner */}
        {banner && bannerOpen(banner) && (
          <section data-lantern-wish className="relative mt-5 overflow-hidden rounded-[20px] border-2 p-4" style={{ borderColor: `${GOLD}66`, background: 'radial-gradient(60% 60% at 80% 20%, rgba(255,210,90,0.3), transparent 60%), radial-gradient(70% 70% at 10% 90%, rgba(212,20,44,0.4), transparent 65%), linear-gradient(160deg, #5a0812, #2a0408 60%, #0c0204)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ background: RED }}>✦ {t('Limited WISH')}</span>
              <span className="text-[11px] text-white/70">{t('Ends in {n} days', { n: Math.max(1, Math.ceil(((banner.endsAt ?? 0) - Date.now()) / 86400000)) })}</span>
            </div>
            <h2 className="title mt-2 text-[clamp(1.8rem,7vw,2.4rem)] leading-none" style={{ color: GOLD, textShadow: '0 0 18px rgba(255,210,90,0.5)' }}>{t('Lantern Night')}</h2>
            <p className="mt-1 text-[13px] text-white/75">{t('The Lantern Festival WISH banner: two Mythical frames and a Legendary skin for every game. Pick the Mythical you want.')}</p>
            <Still>
              <div className="mt-3 flex flex-wrap items-end justify-center gap-x-4 gap-y-3">
                {['lny-dragon', 'lny-sky'].map((f) => (
                  <div key={f} className="flex flex-col items-center">
                    <span className="relative mx-5 mb-9 mt-6 flex h-[64px] w-[64px] items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={f} size={64} ring={false} /></span>
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#ff8a9a' }}>{t(itemById(f)?.name ?? '')}</span>
                  </div>
                ))}
                {LN_SET.map(([id, label]) => { const def = itemById(id); return def ? (
                  <div key={id} className="flex w-[84px] flex-col items-center gap-1.5">
                    <span className="flex h-[84px] w-[84px] items-center justify-center">{def.card ? <MiniCard def={def} size={84} /> : def.pol ? <MiniPolaroid def={def} size={72} /> : def.doc ? <MiniDoc def={def} size={80} /> : def.moth ? <MiniMoth def={def} size={84} /> : null}</span>
                    <span className="text-center text-[10px] font-bold uppercase leading-tight tracking-wider" style={{ color: '#ffc94a' }}>{t(label)}</span>
                  </div>
                ) : null; })}
              </div>
            </Still>
            <p className="mt-2 text-center text-[11px] text-white/60">{t('Wear a Lantern Night skin or frame: +50% oranges for games finished in it.')}</p>
            <motion.button type="button" data-wish-lantern whileTap={{ scale: 0.96 }} onClick={() => { sfx.click(); openWishOn('lantern'); navigate('/wish'); }} className="mt-3 w-full rounded-[12px] py-3 text-[15px] font-bold text-[#2a1a04]" style={{ background: `linear-gradient(90deg, ${GOLD}, #fff2c4, ${GOLD})`, boxShadow: '0 0 20px rgba(255,210,90,0.45)' }}>✨ {t('Wish on Lantern Night')}</motion.button>
          </section>
        )}

        {lanternOn() && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {/* the red envelope */}
            <section data-envelope className="relative overflow-hidden rounded-[20px] border-2 p-4" style={{ borderColor: `${GOLD}55`, background: 'radial-gradient(50% 50% at 85% 15%, rgba(255,210,90,0.25), transparent 70%), linear-gradient(180deg, #b00a20, #5a0410)' }}>
              <div className="flex items-center justify-between"><span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">{t('Daily')}</span></div>
              <div className="mt-2 flex items-center gap-3">
                <span className={`inline-block text-[44px] ${envelopeReady() ? 'nf-bob' : ''}`}>🧧</span>
                <div className="min-w-0">
                  <h2 className="title text-[1.6rem] leading-none" style={{ color: GOLD }}>{t('Red envelope')}</h2>
                  <p className="mt-1 text-[12px] leading-snug text-white/80">{t('A red envelope every day, with 8 to 18 oranges inside. On Imlek it holds 28.')}</p>
                </div>
              </div>
              <motion.button type="button" data-open-envelope whileTap={{ scale: 0.96 }} disabled={!envelopeReady()} onClick={() => { const n = openEnvelope(); if (n) { sfx.coin(); toast(t('+{n} oranges from the red envelope', { n }), 'success'); } }} className="mt-3 w-full rounded-[12px] py-2.5 text-[15px] font-bold disabled:opacity-60" style={{ background: envelopeReady() ? `linear-gradient(90deg, ${GOLD}, #fff2c4)` : 'rgba(255,255,255,0.12)', color: envelopeReady() ? '#2a1a04' : '#fff' }}>{envelopeReady() ? t('Open it') : t('Opened · come back tomorrow')}</motion.button>
            </section>
            {/* the lantern riddle */}
            <section data-riddle className="rounded-[20px] p-4" style={{ background: 'linear-gradient(170deg, #fff4dc, #f6deb0)', color: '#3a0a0a', boxShadow: `inset 0 0 0 2px ${GOLD}, 0 20px 40px -24px #000` }}>
              <div className="flex items-end justify-between">
                <h2 className="title text-[1.6rem] leading-none" style={{ color: DEEP }}>🏮 {t('Lantern riddle')}</h2>
                <span className="text-[11px] font-semibold opacity-70">{t('New every day')}</span>
              </div>
              <p className="mt-2 text-[14px] font-semibold leading-snug">{t(riddle.q)}</p>
              <div className="mt-2.5 flex flex-col gap-1.5">
                {riddle.a.map((a, k) => {
                  const picked = answered?.pick === k, right = k === riddle.ok;
                  return (
                    <button key={k} type="button" data-riddle-pick={k} disabled={!!answered} onClick={() => { const n = answerRiddle(k); if (n) { if (n === RIDDLE_RIGHT) { sfx.coin(); toast(t('Right! +{n} oranges', { n }), 'success'); } else { sfx.error(); toast(t('Not quite. +{n} oranges for trying', { n }), 'info'); } } }}
                      className="rounded-[10px] border-2 px-3 py-1.5 text-left text-[13px] font-semibold disabled:cursor-default"
                      style={{ borderColor: answered ? (right ? '#1f7a3a' : picked ? RED : 'rgba(58,10,10,0.15)') : 'rgba(122,10,20,0.35)', background: answered && right ? 'rgba(31,122,58,0.15)' : answered && picked ? 'rgba(212,20,44,0.12)' : 'rgba(255,255,255,0.5)' }}>
                      {t(a)}{answered && right ? ' ✓' : ''}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 text-[11px] font-semibold" style={{ color: DEEP }}>{answered ? (answered.ok ? t('You got it. A new riddle tomorrow.') : t('A new riddle tomorrow.')) : t('Right answer: +{n} oranges. Wrong: +{m}.', { n: RIDDLE_RIGHT, m: RIDDLE_WRONG })}</div>
            </section>
          </div>
        )}

        {lanternOn() && (
          <section data-wishes className="mt-5 rounded-[20px] border border-white/15 bg-black/35 p-4">
            <div className="flex items-end justify-between">
              <h2 className="title text-[1.6rem] leading-none" style={{ color: GOLD }}>{t('Daily wishes')}</h2>
              <span className="text-[11px] text-white/60">{t('New every day')}</span>
            </div>
            <div className="mt-2.5 flex flex-col gap-1.5">
              {wishList().map((j) => {
                const ok = wishDone(j.id, x);
                const got = ticked.includes(j.id);
                return (
                  <div key={j.id} data-wish={j.id} className="flex items-center gap-2.5 border-b border-dashed border-white/15 pb-1.5 last:border-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-2 text-[13px] font-bold" style={{ borderColor: `${GOLD}99`, color: GOLD }}>{got ? '✓' : ''}</span>
                    <span className={`min-w-0 flex-1 text-[13px] ${got ? 'line-through opacity-50' : ''}`}>{t(j.name)}</span>
                    {got ? <span className="text-[11px] font-bold opacity-50">{t('Done')}</span> : (
                      <button type="button" data-claim-wish={j.id} disabled={!ok} onClick={() => { const n = claimWish(j.id); if (n) { sfx.coin(); toast(`+${n} ${t('oranges')}`, 'success'); } }} className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold text-white disabled:opacity-35" style={{ background: ok ? RED : '#5a3a30' }}><OrangeIcon size={13} />{j.pay}</button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 text-[11px] font-semibold" style={{ color: GOLD }}>{ticked.length === wishList().length ? t('All done! Every wish came true today.') : t('Tick them all for +{n} more', { n: WISH_BONUS })}</div>
            <p className="mt-1 text-[11px] text-white/55">{t('Every finished game also pays 5 oranges.')}</p>
          </section>
        )}

        {/* the Lantern shop */}
        <section data-lantern-shop className="mt-5 rounded-[20px] border border-white/15 bg-black/35 p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="title text-[1.6rem] leading-none" style={{ color: GOLD }}>{t('Lantern shop')}</h2>
            <span className="flex items-center gap-1.5 text-[13px] text-white/70">{t('You have')} <OrangeIcon size={16} /><b className="tabular-nums text-white">{x.oranges}</b></span>
          </div>
          <p className="mt-1 text-[12px] text-white/60">{t('Event-only frames. Once a frame is yours, light its six constellation stars with oranges too.')}</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {LANTERN_SHOP.filter((it) => it.item).map((it) => <ShopFrame key={it.id} it={it} avatar={prefs.avatar} photo={prefs.photo} oranges={x.oranges} />)}
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {LANTERN_SHOP.filter((it) => !it.item).map((it) => {
              const left = it.limit ? it.limit - lanternBought(it.id) : null;
              return (
                <div key={it.id} data-lshop={it.id} className="flex items-center gap-3 rounded-[12px] border border-white/10 bg-black/40 p-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center text-[24px]">{it.reward?.enh ? '✦' : it.reward?.ms ? <MoonstoneIcon size={26} /> : <StardustIcon size={26} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-bold">{t(it.name)}</div>
                    <div className="text-[11px] text-white/60">{left !== null ? t('{n} left', { n: left }) : ''}</div>
                  </div>
                  <button type="button" disabled={left === 0} onClick={() => buy(it)} className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-40" style={{ background: RED }}><OrangeIcon size={15} />{it.price}</button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <AnimatePresence>{opened && <LanternOpen key={opened.n} n={opened.n} r={opened.r} onClose={() => setOpened(null)} />}</AnimatePresence>
    </div>
  );
}
