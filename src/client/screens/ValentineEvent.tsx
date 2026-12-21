import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { usePrefs } from '../lib/prefs';
import {
  GAME_CHOCS, LETTERS, LETTER_COUNT, VDAY, VDAY_CONS_MAX, VDAY_ENDS, VDAY_LETTER1, VDAY_SHOP, boxOpened, buyVday, buyVdayCons, daysToVday, openBox, openLetter,
  useVday, vdayBought, vdayConsPrice, vdayOn, vdayToday, type LetterReward, type VdayShopItem
} from '../lib/valentine';
import { BANNERS, bannerOpen, consOf, itemById, openWishOn, wallet } from '../lib/cosmetics';
import { MiniCard, MiniPolaroid } from '../components/Skins';
import { MiniDoc } from '../components/DocSkins';
import { MiniMoth } from '../components/Luna';
import { MiniClue } from '../profiler/ClueSkins';
import { Avatar } from '../components/Avatar';
import { Still } from '../components/Still';
import { StardustIcon } from '../components/Stardust';
import { MoonstoneIcon } from '../components/Moonstone';
import { Heart, Rose } from '../components/ValentineFrames';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ Valentine's Week in Nightfalls
 * Seven love letters from 8 to 14 February (one a day, the Eternal Rose Moon frame in the last), a chocolate box
 * once a day, the Valentine's Night WISH banner, and the Valentine shop, where chocolates buy event-only frames and
 * then light their constellations. Entrances are CSS (start-only), so the page shows even if no animation runs. */

const ROSE = '#d6164a', DEEP = '#3a0618', PINK = '#ff9ab4', BLUSH = '#ffe0e8';
const DAY = 86400000;
const VDAY_SET: [string, string][] = [['moth-vday', 'Deep Cover Luna'], ['clue-vday', 'Profiler clue card'], ['card-vday', 'Mafia card'], ['pol-vday', 'Undercover photo'], ['cc-vday', 'Cold Case folder'], ['sk-vday', 'Sketch Artist paper'], ['cf-vday', 'Case of the Day notebook']];
const RARITY_COL: Record<string, string> = { special: '#8af0b0', eternal: '#ffd98a', celestial: '#b8c8ff' };
/** what each letter says when it is opened */
const NOTES = [
  'Someone in Nightfalls thinks you are the best detective in town.',
  'You crack cases and hearts. Mostly cases.',
  'Every clue leads back to you.',
  'Wrapped with a bow, just for you.',
  'Even the Mafia would vote to keep you.',
  'One more sleep until Valentine’s Day.',
  'Happy Valentine’s Day! The Rose Moon is yours.'
];

const letterDate = (n: number) => new Date(VDAY_LETTER1 + (n - 1) * DAY + 12 * 3600000).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' });

/** a chocolate, the event's currency */
export function ChocoIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="-10 -10 20 20" width={size} height={size} aria-hidden className="inline-block shrink-0">
      <path d="M0 8 C-11 1 -6.4 -8 0 -3 C6.4 -8 11 1 0 8 Z" fill="#6a3418" stroke="#2a1208" strokeWidth="0.9" />
      <path d="M-4.6 -3.4 Q-2.6 -5.4 0 -3.4" stroke="#c88a5a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M-3 1 L-1 3 L1 0.6 L3 2.6" stroke="#ff8aac" strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** an envelope, sealed or opened: soft paper with its folds, a stamp in the corner and a red wax heart; once opened
 *  the flap stands up behind and the letter sits half out of the pocket with its heart showing */
function Envelope({ open, n, size = 52 }: { open: boolean; n: number; size?: number }) {
  const u = `env${n}${open ? 'o' : 's'}`;
  const big = n === LETTER_COUNT;
  const paper = big ? ['#ffe0e8', '#ffb3c6'] : n % 2 ? ['#fffaf6', '#f6dede'] : ['#ffe8ee', '#f8c8d4'];
  const ink = '#9a4a5a';
  return (
    <svg viewBox="-22 -24 44 40" width={size} height={size * (40 / 44)} aria-hidden className="block overflow-visible">
      <defs>
        <linearGradient id={`${u}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={paper[0]} /><stop offset="1" stopColor={paper[1]} /></linearGradient>
        <linearGradient id={`${u}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={paper[1]} /><stop offset="1" stopColor={paper[0]} /></linearGradient>
      </defs>
      <ellipse cx="0" cy="14.6" rx="17" ry="1.6" fill="#000" opacity="0.3" />
      {open && (
        <>
          {/* the flap, standing up behind */}
          <path d="M-18 -4 L0 -18 L18 -4 Z" fill={`url(#${u}f)`} stroke={ink} strokeWidth="0.7" strokeLinejoin="round" />
          {/* the letter, half out of the pocket */}
          <g transform="translate(0 -3)">
            <rect x="-13" y="-14" width="26" height="20" rx="1.4" fill="#fffdf8" stroke="#e8c8c8" strokeWidth="0.5" />
            <path d="M-9 -9.6 H5 M-9 -6.6 H9 M-9 -3.6 H7" stroke="#e0b0bc" strokeWidth="0.8" strokeLinecap="round" />
            <path d="M8.4 -8.6 c-2.6 -1.8 -1.4 -4 0 -2.6 c1.4 -1.4 2.6 0.8 0 2.6 Z" fill="#d6164a" />
          </g>
        </>
      )}
      {/* the back of the envelope */}
      <rect x="-18" y="-4" width="36" height="18" rx="2" fill={`url(#${u}p)`} stroke={ink} strokeWidth="0.7" />
      {/* the front pocket's folds */}
      <path d="M-18 14 L-2 4 Q0 2.8 2 4 L18 14" fill={paper[0]} stroke={ink} strokeWidth="0.6" strokeLinejoin="round" opacity={open ? 1 : 0.9} />
      <path d="M-18 -3 L-4 6 M18 -3 L4 6" stroke={ink} strokeWidth="0.5" opacity="0.45" />
      {!open && (
        <>
          {/* the closed flap, with a soft shadow under its point */}
          <path d="M-18 -4 L0 7 L18 -4 Z" fill={`url(#${u}f)`} stroke={ink} strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M-14 -3 L0 5.6" stroke="#ffffff" strokeWidth="0.8" opacity="0.6" strokeLinecap="round" />
          {/* the wax heart seal */}
          <g transform="translate(0 6.4)">
            <circle r="4.6" fill={big ? '#c8902a' : '#b80c3a'} stroke={big ? '#7a5208' : '#7a0824'} strokeWidth="0.6" />
            {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return <circle key={k} cx={Math.cos(a) * 4.3} cy={Math.sin(a) * 4.3} r="1" fill={big ? '#c8902a' : '#b80c3a'} />; })}
            <path d="M0 2.2 C-3.2 0.2 -1.8 -2.2 0 -0.8 C1.8 -2.2 3.2 0.2 0 2.2 Z" fill={big ? '#fff2c4' : '#ff8aac'} />
            <path d="M-2.6 -2.6 Q-1.2 -3.6 0.4 -3.2" stroke="#ffffff" strokeWidth="0.6" fill="none" opacity="0.6" strokeLinecap="round" />
          </g>
        </>
      )}
      {/* a stamp in the corner */}
      <g transform="translate(12.4 2) rotate(6)">
        <rect x="-3.6" y="-4.4" width="7.2" height="8.8" fill="#fffaf2" stroke="#d6a0ac" strokeWidth="0.4" strokeDasharray="0.8 0.6" />
        <rect x="-2.6" y="-3.4" width="5.2" height="6.8" fill={big ? '#ff6a8a' : '#ffc0d0'} />
        <path d="M0 2 c-2 -1.4 -1 -3 0 -2 c1 -1 2 0.6 0 2 Z" fill={big ? '#fff2c4' : '#d6164a'} />
      </g>
      {big && !open && <g transform="translate(-13 9)"><circle r="2.2" fill="#d6164a" /><circle r="1" fill="#7a0824" /><path d="M1.6 1.2 q3 1 4 3" stroke="#3a7a2a" strokeWidth="0.6" fill="none" /></g>}
    </svg>
  );
}

function RewardBits({ r }: { r: LetterReward }) {
  return (
    <>
      {!!r.coins && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><StardustIcon size={15} />{r.coins.toLocaleString('id-ID')}</span>}
      {!!r.chocs && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold"><ChocoIcon size={16} />{r.chocs}</span>}
      {!!r.enh && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">✦ {r.enh}</span>}
      {!!r.item && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[14px] font-bold">🖼️ {t(itemById(r.item)?.name ?? r.item)}</span>}
    </>
  );
}

/** One letter of the week: sealed until its day, glowing on its day, opened once read. */
function LetterCell({ n, r, opened, now, missed, onTap }: { n: number; r: LetterReward; opened: boolean; now: boolean; missed: boolean; onTap: () => void }) {
  const special = !!r.item || !!r.enh;
  return (
    <motion.button type="button" data-letter={n} onClick={onTap} whileTap={{ scale: 0.94 }} className="relative flex min-w-0 flex-col items-center gap-1 rounded-[14px] px-1 pb-2 pt-3"
      style={{ background: now ? 'radial-gradient(90% 70% at 50% 40%, rgba(255,154,180,0.38), rgba(0,0,0,0.28))' : 'rgba(0,0,0,0.28)', boxShadow: now ? `0 0 0 2px ${PINK}, 0 0 20px ${PINK}88` : `inset 0 0 0 1px ${PINK}26`, opacity: missed ? 0.5 : 1 }}>
      <span className={`relative flex h-[46px] items-end justify-center ${now ? 'nf-bob' : ''}`} style={{ filter: opened || now ? 'none' : 'saturate(0.55) brightness(0.72)' }}>
        <Envelope open={opened} n={n} size={50} />
      </span>
      <span className="flex items-center gap-1 text-[13px] font-bold leading-none" style={{ color: opened ? `${PINK}99` : PINK }}>
        {n}{opened && <span className="flex h-[14px] w-[14px] items-center justify-center rounded-full text-[9px] text-white" style={{ background: ROSE }}>✓</span>}
      </span>
      <span className="text-[9px] leading-none text-white/55">{letterDate(n)}</span>
      {!opened && special && <span className="pointer-events-none absolute right-1.5 top-1.5 text-[10px] leading-none">{n === LETTER_COUNT ? '🌹' : r.item ? '🖼️' : '✦'}</span>}
      {now && <span className="rounded-full bg-white px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-wider" style={{ color: DEEP }}>{t('Open it!')}</span>}
      {missed && <span className="pointer-events-none absolute left-1.5 top-1.5 text-[10px] leading-none">🔒</span>}
    </motion.button>
  );
}

/** A shop frame: buy it, then light its constellations with chocolates. */
function ShopFrame({ it, avatar, photo, chocs }: { it: VdayShopItem; avatar: number; photo?: string; chocs: number }) {
  usePrefs();
  const def = itemById(it.item);
  const has = wallet().owned.includes(it.item!);
  const lit = has ? consOf(it.item) : 0;
  const col = RARITY_COL[def?.rarity ?? 'special'] ?? '#8af0b0';
  const next = lit + 1;
  const price = has ? vdayConsPrice(it, next) : it.price;
  const done = has && lit >= VDAY_CONS_MAX;
  const act = () => {
    const e = has ? buyVdayCons(it) : buyVday(it);
    if (e) { sfx.error(); toast(t(e), 'warn'); return; }
    sfx.coin();
    toast(has ? t('{item}: constellation C{n} lit', { item: t(it.name), n: next }) : t('Bought: {item}', { item: t(it.name) }), 'success');
  };
  return (
    <div data-vshop={it.id} className="flex flex-col items-center overflow-hidden rounded-[16px] border p-3 text-center" style={{ borderColor: `${col}66`, background: `radial-gradient(90% 60% at 50% 30%, ${col}22, rgba(0,0,0,0.5))` }}>
      <span className="relative my-8 flex h-[70px] w-[70px] items-center justify-center"><Still><Avatar index={avatar} photo={photo} frame={`${it.item}${lit ? `#${lit}` : ''}`} size={70} ring={false} /></Still></span>
      <div className="text-[15px] font-bold leading-tight">{t(it.name)}</div>
      <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: col }}>{t(def?.rarity === 'eternal' ? 'Eternal · event only' : 'Special · event only')}</div>
      {has && <div className="mt-2 flex gap-1">{Array.from({ length: VDAY_CONS_MAX }, (_, k) => <span key={k} className="rounded-full px-1 text-[9px] font-bold" style={{ background: k < lit ? PINK : 'rgba(255,255,255,0.1)', color: k < lit ? '#3a0618' : 'rgba(255,255,255,0.45)' }}>C{k + 1}</span>)}</div>}
      <button type="button" data-vshop-buy={it.id} disabled={done} onClick={act} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold disabled:opacity-50" style={{ background: has ? (done ? 'rgba(255,255,255,0.1)' : `linear-gradient(90deg, ${ROSE}, ${PINK})`) : ROSE, color: '#fff', opacity: chocs < price && !done ? 0.7 : 1 }}>
        {has ? (done ? t('All six stars lit') : <>✦ C{next} · <ChocoIcon size={15} />{price}</>) : <><ChocoIcon size={15} />{price}</>}
      </button>
    </div>
  );
}

/** A letter is opened: its note and what it gave. */
function LetterOpen({ n, r, onClose }: { n: number; r: LetterReward; onClose: () => void }) {
  const prefs = usePrefs();
  return (
    <div className="pane-fade fixed inset-0 z-[80] flex items-center justify-center bg-black/75 px-6" onClick={onClose}>
      <div data-letter-open className="pane-pop w-full max-w-sm rounded-[22px] border-2 p-5 text-center text-white" style={{ borderColor: `${PINK}88`, background: 'radial-gradient(80% 60% at 50% 20%, rgba(255,154,180,0.3), transparent 70%), linear-gradient(170deg, #5a1030, #1a0410)' }} onClick={(e) => e.stopPropagation()}>
        {r.item ? (
          <span className="relative mx-auto my-8 flex h-[96px] w-[96px] items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame={r.item} size={96} ring={false} /></span>
        ) : (
          <span className="mx-auto flex justify-center"><Envelope open n={n} size={96} /></span>
        )}
        <div className="title text-[2rem] leading-none" style={{ color: PINK }}>{n === LETTER_COUNT ? t('Rose Moon') : t('Letter {n}', { n })}</div>
        <p className="mx-auto mt-2 max-w-[18rem] rounded-[10px] bg-[#fff6f2] px-3 py-2 font-['Permanent_Marker'] text-[14px] leading-snug text-[#7a0824]" style={{ transform: 'rotate(-1.5deg)' }}>{t(NOTES[n - 1])}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2"><RewardBits r={r} /></div>
        <button type="button" onClick={onClose} className="mt-4 w-full rounded-[12px] py-2.5 text-[15px] font-bold text-white" style={{ background: `linear-gradient(90deg, ${ROSE}, ${PINK}, ${ROSE})` }}>{t('Nice!')}</button>
      </div>
    </div>
  );
}

function SetThumb({ id }: { id: string }) {
  const def = itemById(id);
  if (!def) return null;
  return <>{def.card ? <MiniCard def={def} size={84} /> : def.pol ? <MiniPolaroid def={def} size={72} /> : def.doc ? <MiniDoc def={def} size={80} /> : def.moth ? <MiniMoth def={def} size={84} /> : def.clue ? <MiniClue def={def} size={76} /> : null}</>;
}

export function ValentineEvent() {
  const prefs = usePrefs();
  const x = useVday();
  const today = vdayToday();
  const toVday = daysToVday();
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick((v) => v + 1), 30000); return () => window.clearInterval(id); }, []);
  const [opened, setOpened] = useState<{ n: number; r: LetterReward } | null>(null);
  const banner = BANNERS.find((b) => b.id === 'valentine');
  const boxDone = boxOpened(x);
  const tap = (n: number) => {
    if (x.opened.includes(n)) return;
    if (n !== today) {
      const r = LETTERS[n - 1];
      sfx.select();
      toast((today && n < today) ? t('Letter {n} was missed.', { n }) : t('Letter {n} opens on {d}.', { n, d: letterDate(n) }) + (r.item ? ` 🖼️ ${t(itemById(r.item)?.name ?? '')}` : ''), 'info');
      return;
    }
    const r = openLetter();
    if (!r) return;
    sfx.coin();
    setOpened({ n, r });
  };
  const buy = (it: VdayShopItem) => { const e = buyVday(it); if (e) { sfx.error(); toast(t(e), 'warn'); } else { sfx.coin(); toast(t('Bought: {item}', { item: t(it.name) }), 'success'); } };
  const sub = !vdayOn() ? (Date.now() < VDAY_ENDS ? t('Valentine’s Week in Nightfalls starts on 7 February.') : t('Valentine’s Week is over. See you next year!'))
    : !today && Date.now() < VDAY ? t('The first letter opens tomorrow, 8 February.')
    : today === LETTER_COUNT ? t('Happy Valentine’s Day! The last letter is yours today.')
    : !today ? t('The shop stays open until the end of 15 February.')
    : t('Letter {n} of {m} · Valentine’s Day in {d} days', { n: today, m: LETTER_COUNT, d: toVday });
  return (
    <div className="relative min-h-full overflow-hidden pb-16 text-white" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(255,154,180,0.2), transparent 70%), radial-gradient(70% 45% at 50% 100%, rgba(214,22,74,0.3), transparent 70%), linear-gradient(180deg, #1a0614, #2a0a20 45%, #14040e)' }}>
      {/* a garland of hearts across the top */}
      <svg viewBox="0 0 400 50" preserveAspectRatio="xMidYMin slice" className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-20 w-full" aria-hidden>
        <path d="M0 4 Q100 22 200 6 T400 6" fill="none" stroke="#8a3a4a" strokeWidth="0.8" />
        {[30, 90, 150, 200, 250, 310, 370].map((cx, k) => (
          <g key={k} transform={`translate(${cx} ${k === 3 ? 6 : k === 2 || k === 4 ? 10 : 12})`}>
            <g><animateTransform attributeName="transform" type="rotate" values="-7;7;-7" dur={`${2.4 + (k % 3) * 0.5}s`} repeatCount="indefinite" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#8a3a4a" strokeWidth="0.6" />
              <g transform="translate(0 14)">{k === 3 ? <Rose r={9} /> : <Heart r={k % 2 ? 6 : 7.4} fill={k % 2 ? PINK : ROSE} stroke="#7a0824" />}</g>
            </g>
          </g>
        ))}
      </svg>
      <div className="relative z-10 mx-auto max-w-4xl px-4 pt-12 sm:px-6">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate('/'); }} className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[13px]">← {t('Back')}</button>
          <span data-edge="right" data-chocs className="flex items-center gap-1.5 rounded-full border border-[#ff9ab4]/50 bg-black/40 px-3 py-1.5 text-[15px] font-bold tabular-nums"><ChocoIcon size={18} />{x.chocs}</span>
        </div>
        <div className="pane-row mt-10 text-center">
          <svg viewBox="-20 -20 40 40" className="nf-sway mx-auto w-16 overflow-visible" aria-hidden><circle r="18" fill="#ff9ab4" opacity="0.2" /><Heart r={14} stroke="#7a0824" /></svg>
          <h1 className="title mt-1 text-[clamp(2.2rem,8vw,3.4rem)] leading-none" style={{ color: PINK, textShadow: '0 0 24px rgba(255,90,140,0.55)' }}>{t('Valentine’s Week')}</h1>
          <p className="mt-2 text-[14px] text-white/75">{sub}</p>
        </div>

        {/* the seven letters */}
        <section data-letters className="pane-row mt-7 rounded-[22px] p-4 sm:p-5" style={{ background: `linear-gradient(160deg, #5a1030, ${DEEP} 55%, #14040e)`, boxShadow: `inset 0 0 0 2px ${PINK}44, inset 0 0 40px rgba(0,0,0,0.5), 0 20px 40px -20px #000` }}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="title text-[1.7rem] leading-none" style={{ color: PINK }}>{t('Seven love letters')}</h2>
              <p className="mt-1 text-[12px] text-white/65">{t('One letter a day from 8 to 14 February. A missed day stays sealed.')}</p>
            </div>
            <div className="w-40">
              <div className="text-[11px] text-white/70">{t('{n} of {m} opened', { n: x.opened.length, m: LETTER_COUNT })}</div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full" style={{ width: `${(x.opened.length / LETTER_COUNT) * 100}%`, background: `linear-gradient(90deg, ${ROSE}, ${PINK})` }} /></div>
            </div>
          </div>
          <div className="sm:grid sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-4">
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-2">
              {LETTERS.map((r, i) => {
                const n = i + 1;
                const done = x.opened.includes(n);
                return <LetterCell key={n} n={n} r={r} opened={done} now={n === today && !done} missed={!done && today > 0 && n < today} onTap={() => tap(n)} />;
              })}
            </div>
            <div data-rosemoon-showcase className="mt-4 flex items-center gap-4 rounded-[16px] p-3 sm:mt-0 sm:flex-col sm:justify-center sm:text-center" style={{ background: 'radial-gradient(80% 90% at 50% 40%, rgba(255,179,198,0.22), rgba(0,0,0,0.35))', boxShadow: 'inset 0 0 0 1px rgba(255,217,138,0.45)' }}>
              <span className="relative mx-6 my-6 flex h-[72px] w-[72px] shrink-0 items-center justify-center"><Avatar index={prefs.avatar} photo={prefs.photo} frame="vday-rosemoon" size={72} ring={false} /></span>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: '#ffd98a' }}>{t('Eternal · letter 7')}</div>
                <div className="title text-[1.4rem] leading-tight" style={{ color: PINK }}>{t('Rose Moon')}</div>
                <div className="mt-1 text-[12px] leading-snug text-white/70">{t('Open every letter you can. The Rose Moon frame waits in the last one, on Valentine’s Day.')}</div>
              </div>
            </div>
          </div>
        </section>

        {/* the Valentine's Night WISH banner */}
        {banner && bannerOpen(banner) && (
          <section data-vday-wish className="pane-row relative mt-5 overflow-hidden rounded-[20px] border-2 p-4" style={{ borderColor: `${PINK}66`, background: 'radial-gradient(60% 60% at 80% 15%, rgba(255,179,198,0.3), transparent 60%), radial-gradient(70% 70% at 10% 95%, rgba(214,22,74,0.35), transparent 65%), linear-gradient(160deg, #3a0a24, #1a0616 60%, #0a0208)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ background: ROSE }}>✦ {t('Limited WISH')}</span>
              <span className="text-[11px] text-white/70">{t('Ends in {n} days', { n: Math.max(1, Math.ceil(((banner.endsAt ?? 0) - Date.now()) / DAY)) })}</span>
            </div>
            <h2 className="title mt-2 text-[clamp(1.8rem,7vw,2.4rem)] leading-none" style={{ color: PINK, textShadow: '0 0 18px rgba(255,154,180,0.5)' }}>{t("Valentine's Night")}</h2>
            <p className="mt-1 text-[13px] text-white/75">{t('Two Mythicals, for Deep Cover and Profiler, and a Legendary skin for every other game. No frames in this one. Pick the Mythical you want.')}</p>
            <Still>
              <div className="mt-3 flex flex-wrap items-end justify-center gap-x-4 gap-y-3">
                {VDAY_SET.map(([id, label], k) => (
                  <div key={id} className="flex w-[84px] flex-col items-center gap-1.5">
                    <span className="flex h-[84px] w-[84px] items-center justify-center"><SetThumb id={id} /></span>
                    <span className="text-center text-[10px] font-bold uppercase leading-tight tracking-wider" style={{ color: k < 2 ? '#ff8ad8' : PINK }}>{t(label)}</span>
                    {k < 2 && <span className="text-[9px] font-bold uppercase tracking-wider text-white/55">{t('Mythical')}</span>}
                  </div>
                ))}
              </div>
            </Still>
            <p className="mt-2 text-center text-[11px] text-white/60">{t('Wear a Valentine’s Night skin: +50% chocolates for games finished in it.')}</p>
            <motion.button type="button" data-wish-vday whileTap={{ scale: 0.96 }} onClick={() => { sfx.click(); openWishOn('valentine'); navigate('/wish'); }} className="mt-3 w-full rounded-[12px] py-3 text-[15px] font-bold text-white" style={{ background: `linear-gradient(90deg, ${ROSE}, ${PINK}, ${ROSE})`, boxShadow: '0 0 20px rgba(255,154,180,0.45)' }}>✨ {t("Wish on Valentine's Night")}</motion.button>
          </section>
        )}

        {vdayOn() && (
          /* the chocolate box */
          <section data-chocbox className="pane-row relative mt-5 overflow-hidden rounded-[20px] border-2 p-4" style={{ borderColor: `${PINK}55`, background: 'radial-gradient(50% 50% at 85% 15%, rgba(255,154,180,0.3), transparent 70%), linear-gradient(180deg, #6a3418, #2a1208)' }}>
            <div className="flex items-center justify-between"><span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">{t('Daily')}</span></div>
            <div className="mt-2 flex items-center gap-3">
              <span className={`inline-block text-[44px] ${!boxDone ? 'nf-bob' : ''}`}>🍫</span>
              <div className="min-w-0">
                <h2 className="title text-[1.6rem] leading-none" style={{ color: BLUSH }}>{t('Chocolate box')}</h2>
                <p className="mt-1 text-[12px] leading-snug text-white/85">{t('Once a day, with 8 to 16 chocolates inside. On the first day it holds 24, and on Valentine’s Day 30.')}</p>
              </div>
            </div>
            <motion.button type="button" data-open-chocbox whileTap={{ scale: 0.96 }} disabled={boxDone} onClick={() => { const n = openBox(); if (n) { sfx.coin(); toast(t('+{n} chocolates from the box', { n }), 'success'); } }} className="mt-3 w-full rounded-[12px] py-2.5 text-[15px] font-bold disabled:opacity-60" style={{ background: !boxDone ? `linear-gradient(90deg, ${ROSE}, ${PINK})` : 'rgba(255,255,255,0.12)', color: '#fff' }}>
              {boxDone ? t('Opened · come back tomorrow') : t('Open it')}
            </motion.button>
            <p className="mt-2 text-[11px] text-white/60">{t('Every finished game also pays {n} chocolates.', { n: GAME_CHOCS })}</p>
          </section>
        )}

        {/* the Valentine shop */}
        <section data-vday-shop className="pane-row mt-5 rounded-[20px] border border-white/15 bg-black/35 p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="title text-[1.6rem] leading-none" style={{ color: PINK }}>{t('Valentine shop')}</h2>
            <span className="flex items-center gap-1.5 text-[13px] text-white/70">{t('You have')} <ChocoIcon size={16} /><b className="tabular-nums text-white">{x.chocs}</b></span>
          </div>
          <p className="mt-1 text-[12px] text-white/60">{t('Event-only frames. Once a frame is yours, light its six constellation stars with chocolates too.')}</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {VDAY_SHOP.filter((it) => it.item).map((it) => <ShopFrame key={it.id} it={it} avatar={prefs.avatar} photo={prefs.photo} chocs={x.chocs} />)}
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {VDAY_SHOP.filter((it) => !it.item).map((it) => {
              const left = it.limit ? it.limit - vdayBought(it.id) : null;
              return (
                <div key={it.id} data-vshop={it.id} className="flex items-center gap-3 rounded-[12px] border border-white/10 bg-black/40 p-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center text-[24px]">{it.reward?.enh ? '✦' : it.reward?.ms ? <MoonstoneIcon size={26} /> : <StardustIcon size={26} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-bold">{t(it.name)}</div>
                    <div className="text-[11px] text-white/60">{left !== null ? t('{n} left', { n: left }) : ''}</div>
                  </div>
                  <button type="button" disabled={left === 0} onClick={() => buy(it)} className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-40" style={{ background: ROSE }}><ChocoIcon size={15} />{it.price}</button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      {opened && <LetterOpen key={opened.n} n={opened.n} r={opened.r} onClose={() => setOpened(null)} />}
    </div>
  );
}
