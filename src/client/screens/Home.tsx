import { NightScene } from '../components/NightScene';
import { rememberGame } from '../lib/recentGames';
import { CityScape } from '../components/CityScape';
import { StardustIcon } from '../components/Stardust';
import { NY_YEAR, daysToNewYear, exchangeOn, nightsOn, nyEventOn, nyOn, nyStruck, rocketsReady } from '../lib/newyear';
import { XmasLights } from '../components/XmasFx';
import { LanternString, SkyLanterns } from '../components/LanternFx';
import { adventClaimable, adventToday, xmasOn } from '../lib/xmas';
import { daysToImlek, envelopeReady, lanternClaimable, lanternOn, lanternToday } from '../lib/lantern';
import { LETTER_COUNT, boxReady, daysToVday, letterClaimable, vdayOn, vdayToday } from '../lib/valentine';
import { LAMP_COUNT, daysToLebaran, daysToRamadan, isSyawal, lampClaimable, ramadanOn, ramadanToday, sahurReady, takjilReady } from '../lib/ramadan';
import { RamadanSky, RamadanString } from '../components/RamadanFx';
import { PASS_LEVELS, PASS_NAME, checkedIn, claimWaiting, doubleXpOn, passLevel, passOpen, openShopOn, tasksReady } from '../lib/pass';
import { motion, useScroll, useTransform } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { navigate } from '../lib/router';
import { t } from '../lib/i18n';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { sfx } from '../lib/audio';
import { GAME_VERSION, VERSION_LABEL } from '../../shared/protocol';
import { Avatar } from '../components/Avatar';
import { claimable } from '../lib/progress';
import { wallet, myFrame } from '../lib/cosmetics';
import { IOS, IosPage, SPRING } from '../components/ios';
import { AppMenu, MenuButton } from '../components/AppMenu';
import { DailyCatch, dailyWaiting } from '../components/DailyCatch';
import { AnimatePresence } from 'framer-motion';
import { BANNERS, bannerOpen, openWishOn } from '../lib/cosmetics';
import { streakState } from '../lib/progress';
import { useIntroDone } from '../lib/introBus';
import { useEffect, useState } from 'react';
import { todayKey } from '../../cases/engine';
import { profilerToday } from '../profiler/store';
import { DAILY_MS, msClaimedToday, weekPackDay, weekPackReady, WEEK_PACK_DAYS } from '../lib/shop';

/* ============================================================ Nightfalls · home
 * Every game gets the same card: an artwork band in the game's own colours, its app icon, a two-line
 * pitch and a Play capsule. Phones show one column; from tablet width up, two columns, and an odd
 * last card sits centred. Spacing follows the iOS grid (16/20 margins, 20 px gaps, 22 px card corners). */

interface GameCard { id: string; to: string; name: string; kicker: string; modes: string; pitch: string; from: string; to2: string; tint: string; glyph: ReactNode; art?: ReactNode; isNew?: boolean }

const stroke = { fill: 'none', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const G = {
  mafia: <svg viewBox="0 0 32 32" className="h-full w-full"><path {...stroke} d="M5 20c3 2 19 2 22 0M8 19.5 10 10c.3-1.5 2-2 3.3-1.2L16 10.5l2.7-1.7c1.3-.8 3-.3 3.3 1.2l2 9.5" /><path {...stroke} d="M9 15.5c4 1.4 10 1.4 14 0" /></svg>,
  undercover: <svg viewBox="0 0 32 32" className="h-full w-full"><path {...stroke} d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8S3 16 3 16Z" /><circle {...stroke} cx="16" cy="16" r="4" /><path {...stroke} d="M5 27 27 5" /></svg>,
  coldcase: <svg viewBox="0 0 32 32" className="h-full w-full"><rect {...stroke} x="5" y="6" width="22" height="16" rx="5" /><path {...stroke} d="M11 22v5l5-5" /><path {...stroke} d="M13.5 12a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M16 18.6v.1" /></svg>,
  sketch: <svg viewBox="0 0 32 32" className="h-full w-full"><path {...stroke} d="M21 5.5 26.5 11 12 25.5 5 27l1.5-7L21 5.5Z" /><path {...stroke} d="m18 8.5 5.5 5.5" /></svg>,
  cases: <svg viewBox="0 0 32 32" className="h-full w-full"><path {...stroke} d="M4 9.5C4 8 5 7 6.5 7H12l2.5 3h11c1.4 0 2.5 1.1 2.5 2.5v11c0 1.4-1.1 2.5-2.5 2.5h-19C5 26 4 25 4 23.5v-14Z" /><path {...stroke} d="m12 18 3 3 5.5-6" /></svg>,
  profiler: <svg viewBox="0 0 32 32" className="h-full w-full"><path {...stroke} d="M6 5h13l5 5v8" /><path {...stroke} d="M6 5v22h9" /><path {...stroke} d="M10 12h8M10 16h5" /><circle {...stroke} cx="21" cy="22" r="4.5" /><path {...stroke} d="m24.5 25.5 3.5 3.5" /></svg>,
  cipher: <svg viewBox="0 0 32 32" className="h-full w-full"><path {...stroke} d="M8.5 9.5 16 18l7.5-6" /><circle {...stroke} cx="8.5" cy="9.5" r="3.5" /><circle {...stroke} cx="16" cy="18" r="3.5" /><circle {...stroke} cx="23.5" cy="12" r="3.5" /><path {...stroke} d="M6 26h20" /></svg>,
  deepcover: <svg viewBox="0 0 32 32" className="h-full w-full"><path {...stroke} d="M22 4.5A11.5 11.5 0 1 0 27.5 22 9 9 0 0 1 22 4.5Z" /><path {...stroke} strokeWidth={1.8} d="M13 19c-2.5-2.5-5.5-2-6 0s3 3 6 0Zm0 0c2.5-2.5 5.5-2 6 0s-3 3-6 0Zm0 0v3" /></svg>,
};

/** which shelf each game sits on */
const SHELF: Record<string, 'party' | 'solo'> = { mafia: 'party', undercover: 'party', coldcase: 'party', sketch: 'party', deepcover: 'solo', cases: 'solo', profiler: 'solo', cipher: 'solo' };
/** the six icons, for the intro */
export const GAME_ICONS = [['#ff453a', 'mafia'], ['#ff9f0a', 'undercover'], ['#8fb8ff', 'deepcover'], ['#64d2ff', 'coldcase'], ['#ff9f5a', 'sketch'], ['#30d158', 'cases']] as const;
export const GLYPHS = G;

function games(): GameCard[] {
  return [
    { modes: t('Online · one phone · bots'), id: 'mafia', to: '/menu', name: 'Mafia', kicker: t('Party · 4–15 players'), pitch: t('Secret roles. Every night someone dies, every day the town votes. Lie well and survive until morning.'), from: '#3a0b12', to2: '#120507', tint: '#ff453a', glyph: G.mafia },
    { modes: t('Online · one phone'), id: 'undercover', to: '/undercover', name: 'Undercover', kicker: t('Party · 3+ players'), pitch: t('Everyone gets a secret word. One of you got a different one. Give clues, spot the odd one out, vote them away.'), from: '#3b2a12', to2: '#140f08', tint: '#ff9f0a', glyph: G.undercover },
    { modes: t('Daily · Ascent · Rooms'), id: 'deepcover', to: '/deepcover', name: 'Deep Cover', kicker: t('Daily · solo or up to 6'), pitch: t('Help Luna the moth fly to the red moon. Rare answers send her soaring. Now with rooms: fly together.'), from: '#1b2a55', to2: '#070a1a', tint: '#8fb8ff', glyph: G.deepcover },
    { modes: t('Daily · practice'), id: 'profiler', to: '/profiler', name: 'Profiler', kicker: t('Solo · words'), pitch: t('Five clues, one suspect. Every clue narrows the profile; name a word that fits them all.'), from: '#3a2810', to2: '#120c05', tint: '#e8b45a', glyph: G.profiler, isNew: true },
    { modes: t('Daily · practice'), id: 'cipher', to: '/cipher', name: 'Night Cipher', kicker: t('Solo or with friends · words'), pitch: t('A message written in blood and one candle. Trace words in any direction; the longer the word, the bigger the score.'), from: '#3a070c', to2: '#0a0304', tint: '#e0242f', glyph: G.cipher, isNew: true },
    { modes: t('Online · one phone'), id: 'coldcase', to: '/coldcase', name: 'Cold Case', kicker: t('Party · 2+ players'), pitch: t('Someone hides a word. Ask anything; they can only answer yes, no, maybe or don’t know.'), from: '#16324a', to2: '#081019', tint: '#64d2ff', glyph: G.coldcase },
    { modes: t('Online · one phone'), id: 'sketch', to: '/sketch', name: 'Sketch Artist', kicker: t('Party · 2+ players'), pitch: t('One player draws the word, live. Everyone else races to name it. Faster guesses, more points.'), from: '#44230f', to2: '#140a05', tint: '#ff9f5a', glyph: G.sketch },
    { modes: t('Story · daily case'), id: 'cases', to: '/cases', name: 'Case of the Day', kicker: t('Solo · logic'), pitch: t('A detective story in six cases, then a new logic case every day. Read the clues, fill the grid, name the culprit.'), from: '#173a26', to2: '#07120b', tint: '#30d158', glyph: G.cases },
  ];
}

/** iOS-style app icon: a 22.37% corner squircle with a soft top light. */
export function AppIcon({ g, size = 56 }: { g: GameCard; size?: number }) {
  return (
    <span className="relative flex shrink-0 items-center justify-center overflow-hidden" style={{ width: size, height: size, borderRadius: size * 0.2237, background: `linear-gradient(160deg, ${g.tint}, color-mix(in srgb, ${g.tint} 45%, #000))`, boxShadow: '0 1px 0 rgba(255,255,255,0.18) inset, 0 6px 16px -6px rgba(0,0,0,0.6)' }}>
      <span style={{ width: size * 0.56, height: size * 0.56 }}>{g.glyph}</span>
    </span>
  );
}

/** The home moon, with a secret: tap it and (three times in four, once every five minutes) it turns red,
 *  tap again and it splits apart with an error, tap once more and it heals. */
const EGG_KEY = 'nightfall.moon.egg';
function EggMoon({ size }: { size: number }) {
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const [nudge, setNudge] = useState(0);
  const tap = () => {
    if (stage === 1) { setStage(2); sfx.glitch(); sfx.glass(); return; }
    if (stage === 2) { setStage(0); sfx.reveal(); return; }
    let last = 0;
    try { last = Number(localStorage.getItem(EGG_KEY)) || 0; } catch { /* private mode */ }
    if (Date.now() - last < 5 * 60000 || Math.random() >= 0.75) { setNudge((n) => n + 1); return; }
    try { localStorage.setItem(EGG_KEY, String(Date.now())); } catch { /* private mode */ }
    setStage(1);
    sfx.stab();
  };
  const red = '255,96,88';
  return (
    <motion.button type="button" data-egg-moon={stage} onClick={tap} aria-label="Moon" className="pointer-events-auto relative block cursor-pointer" style={{ width: size, height: size }} animate={nudge ? { rotate: [0, -6, 5, 0] } : undefined} key={nudge} transition={{ duration: 0.4 }}>
      {stage < 2 ? (
        <motion.div key={stage} initial={{ scale: stage ? 1.15 : 0.9, opacity: 0.6 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
          <SoftMoon id="home" size={size} tint={stage ? red : undefined} />
        </motion.div>
      ) : (
        <div className="relative" style={{ width: size, height: size }}>
          {[-1, 1].map((d) => (
            <motion.div key={d} className="absolute inset-0" style={{ clipPath: d < 0 ? 'polygon(0 0, 55% 0, 42% 50%, 52% 100%, 0 100%)' : 'polygon(55% 0, 100% 0, 100% 100%, 52% 100%, 42% 50%)' }} initial={{ x: 0, rotate: 0 }} animate={{ x: d * size * 0.18, y: d * size * 0.05, rotate: d * 12 }} transition={{ type: 'spring', stiffness: 180, damping: 9 }}>
              <SoftMoon size={size} tint={red} />
            </motion.div>
          ))}
          {/* the glitch: colour-split ghosts flickering, and an error tag */}
          <motion.div className="pointer-events-none absolute inset-0 rounded-full mix-blend-screen" style={{ boxShadow: `${size * 0.06}px 0 0 rgba(0,255,255,0.55), ${-size * 0.06}px 0 0 rgba(255,0,80,0.55)` }} animate={{ opacity: [0, 1, 0, 0.7, 0], x: [0, 3, -4, 2, 0] }} transition={{ repeat: Infinity, duration: 0.9 }} />
          <motion.span className="pointer-events-none absolute left-1/2 top-[108%] -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-bold tracking-widest text-[#ff6058]" animate={{ opacity: [1, 0.2, 1, 0.6, 1], x: [0, -2, 2, 0] }} transition={{ repeat: Infinity, duration: 0.6 }}>ERR_MOON_404</motion.span>
        </div>
      )}
    </motion.button>
  );
}

/** A soft, round moon that breathes slowly (no harsh glow). */
export function SoftMoon({ size = 120, tint = '238,241,250', className = '', style, id }: { size?: number; tint?: string; className?: string; style?: CSSProperties; id?: string }) {
  return (
    <div data-home-moon={id} className={`pointer-events-none ${className.includes('absolute') ? '' : 'relative'} ${className}`} style={{ width: size, height: size, ...style }}>
      <div className="ios-breathe absolute -inset-[70%] rounded-full" style={{ background: `radial-gradient(circle, rgba(${tint},0.16), rgba(${tint},0.05) 40%, transparent 68%)` }} />
      <div className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle at 36% 32%, #fff, rgba(${tint},1) 42%, rgba(${tint},0.78) 80%)`, boxShadow: `0 0 ${size * 0.35}px rgba(${tint},0.25)` }}>
        {[[28, 38, 15], [58, 26, 9], [60, 60, 17], [34, 68, 8]].map(([x, y, s], k) => <span key={k} className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, height: `${s}%`, background: 'radial-gradient(circle at 40% 40%, rgba(80,90,120,0.16), rgba(80,90,120,0.05))' }} />)}
      </div>
    </div>
  );
}

function Card({ g, k, last }: { g: GameCard; k: number; last?: boolean }) {
  const go = () => { sfx.click(); rememberGame(g.id); navigate(g.to); };
  return (
    <motion.article
      data-game={g.id} role="button" tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }}
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -40px 0px' }}
      transition={{ ...SPRING, delay: 0.05 * (k % 2) }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={go}
      className="group relative w-full cursor-pointer overflow-hidden rounded-[22px] md:w-[calc(50%-10px)]"
      style={{ background: 'rgba(28,28,30,0.78)', boxShadow: '0 0 0 0.5px rgba(255,255,255,0.08) inset, 0 18px 40px -22px rgba(0,0,0,0.9)' }}
    >
      {/* artwork band */}
      <div className="relative h-[136px] overflow-hidden" style={{ background: `radial-gradient(120% 90% at 85% 0%, color-mix(in srgb, ${g.tint} 38%, transparent), transparent 60%), linear-gradient(160deg, ${g.from}, ${g.to2})` }}>
        <div className="absolute -bottom-10 -right-6 opacity-[0.16] transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[-4deg]" style={{ width: 190, height: 190 }}>{g.glyph}</div>
        {last && <span className="absolute right-4 top-4 rounded-full px-2.5 py-[3px] text-[11px] font-semibold uppercase tracking-[0.04em]" style={{ background: 'rgba(0,0,0,0.4)', color: '#fff', backdropFilter: 'blur(12px)' }}>↺ {t('Last played')}</span>}
        {g.id === 'deepcover' && <SoftMoon size={56} className="absolute" style={{ right: 150, top: 52 }} />}
        <div className="absolute left-4 top-4 flex items-center gap-2 text-[12px] font-semibold uppercase leading-4 tracking-[0.06em]" style={{ color: 'rgba(255,255,255,0.72)' }}>
          {g.kicker}
          {g.isNew && <span className="rounded-full px-2 py-[2px] text-[11px] tracking-[0.04em]" style={{ background: g.tint, color: '#04060d' }}>{t('New')}</span>}
        </div>
      </div>
      {/* body */}
      <div className="flex items-center gap-3 px-4 pt-4">
        <AppIcon g={g} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[20px] font-semibold leading-[25px] tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{g.name}</h2>
          <div className="truncate text-[13px] leading-[18px]" style={{ color: IOS.label2 }}>{g.modes}</div>
        </div>
        <span className="flex h-[30px] min-w-[72px] items-center justify-center rounded-full px-4 text-[15px] font-bold tracking-[-0.01em]" style={{ background: IOS.fill, color: g.tint }}>{t('Play game')}</span>
      </div>
      <div className="px-4 pb-4 pt-3"><p className="overflow-hidden text-[15px] leading-5" style={{ color: IOS.label2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{g.pitch}</p></div>
    </motion.article>
  );
}

/** Keep each game in the same place while the player browses. Reopen the last game first. */
export function GameSpotlight() {
  const prefs = usePrefs();
  const list = games();
  const [selection, choose] = useState(() => Math.max(0, list.findIndex(g => g.id === prefs.lastGame)));
  const game = list[selection];
  const scene = ['mafia', 'cipher'].includes(game.id) ? 'eclipse'
    : ['deepcover', 'coldcase', 'sketch'].includes(game.id) ? 'aurora' : 'skyline';
  const pick = (i: number) => { sfx.select(); choose((i + list.length) % list.length); };
  return (
    <section data-spotlight className="relative mb-6 overflow-hidden rounded-[24px] border border-white/15 bg-[#100d19] text-left font-sans text-white">
      <div className="absolute inset-y-0 right-0 w-full sm:w-[72%]">
        <NightScene wide scene={scene} tint={game.tint} />
        <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, #100d19, transparent 70%), linear-gradient(transparent 30%, ${game.to2} 99%)` }}/>
        <div aria-hidden className="absolute right-[10%] top-[16%] w-[27%] opacity-75 mix-blend-overlay sm:right-[15%] sm:w-[19%]">{game.glyph}</div>
      </div>
      <div className="relative bg-gradient-to-r from-[#0e0c1a]/90 via-[#0e0c1a]/65 to-[#0e0c1a]/30 px-4 pt-5 sm:bg-none sm:px-7 sm:pt-7">
        <div className="text-[11px] font-bold uppercase tracking-[.14em] text-white/80">{prefs.lastGame === game.id ? t('Last played') : game.kicker}</div>
        <h2 className="my-2 max-w-[78%] text-[clamp(28px,5vw,52px)] font-black leading-[1.04] tracking-tight drop-shadow-lg">{game.name}</h2>
        <p className="max-w-[29rem] text-[13px] [text-shadow:0_1px_4px_black] leading-relaxed text-white/90 sm:w-[60%] sm:text-[15px]">{game.pitch}</p>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" data-spotlight-play={game.id} onClick={() => { sfx.click(); rememberGame(game.id); navigate(game.to); }}
            className="mr-auto rounded-full bg-[#fff0d2] px-5 py-3 text-[14px] font-bold text-[#191429] hover:bg-white">{t('Play now')} →</button>
          {[-1, 1].map(n => <button type="button" key={n} aria-label={n < 0 ? t('Previous game') : t('Next game')} data-cycle={n}
            onClick={() => pick(selection + n)} className="h-11 w-11 rounded-full border border-white/25 bg-black/40 text-2xl hover:bg-white/15">{n < 0 ? '‹' : '›'}</button>)}
        </div>
      </div>
      <div className="relative mt-5 grid grid-cols-4 bg-black/40 sm:grid-cols-8">
        {list.map((g, i) => <button type="button" data-quick-game={g.id} key={g.id} onClick={() => pick(i)} aria-pressed={selection === i}
          className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 border-t-2 px-1 py-2 text-[11px] font-semibold leading-tight transition-colors hover:bg-white/10"
          style={{ background: selection === i ? g.tint + '26' : undefined, borderColor: selection === i ? g.tint : 'transparent', color: selection === i ? '#fff' : '#ccc5d6' }}>
          <span aria-hidden className="h-6 w-6">{g.glyph}</span><span>{g.name}</span>
        </button>)}
      </div>
    </section>
  );
}

export function Home() {
  const prefs = usePrefs();
  const all = games();
  const lastId = prefs.lastGame;
  const list = lastId && all.some((g) => g.id === lastId) ? [all.find((g) => g.id === lastId)!, ...all.filter((g) => g.id !== lastId)] : all;
  const [menu, setMenu] = useState(false);
  const [catching, setCatching] = useState(false);
  const revealed = useIntroDone();
  // the page scroll drives the parallax moon and the collapsing title
  const { scrollY } = useScroll();
  const moonY = useTransform(scrollY, (v) => -v * 0.45);
  const titleOpacity = useTransform(scrollY, [0, 70], [1, 0]);
  const titleScale = useTransform(scrollY, [0, 70], [1, 0.94]);
  const barOpacity = useTransform(scrollY, [50, 90], [0, 1]);
  const [scrolled, setScrolled] = useState(false);
  const [barOn, setBarOn] = useState(false);
  useEffect(() => scrollY.on('change', (v) => { setScrolled(v > 60); setBarOn(v > 50); }), [scrollY]);
  const wide = typeof window !== 'undefined' && window.innerWidth >= 640;
  const waiting = dailyWaiting();
  const events = BANNERS.filter((b) => b.endsAt && bannerOpen(b) && b.endsAt > Date.now());
  const gifts = claimable();
  const coins = wallet().coins;
  const dkey = todayKey();
  const dcDay = prefs.deepcover?.daily?.[dkey];
  const pfDay = profilerToday();
  type TodayItem = { id: string; kicker: string; title: string; sub: string; art: string; bg: string; go: () => void };
  // the Lantern Festival always comes first in the rail while it runs; Ramadan comes right after it
  const today_items: TodayItem[] = [
    ...(lanternOn() ? [{ id: 'lantern', kicker: t('Lantern Festival'), title: lanternClaimable() ? t('Lantern {n} is waiting', { n: lanternToday() }) : envelopeReady() ? t('A red envelope is waiting') : t('Lantern Festival in Nightfalls'), sub: daysToImlek() ? t('{n} days until Imlek', { n: daysToImlek() }) : t('Riddles, red envelopes and the Lantern shop'), art: '🏮', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(255,210,90,0.45), transparent 60%), linear-gradient(150deg, #b00a20, #3a0408)', go: () => navigate('/lantern') }] : []),
    ...(vdayOn() ? [{ id: 'valentine', kicker: t('Valentine’s Week'), title: letterClaimable() ? (vdayToday() === LETTER_COUNT ? t('The Valentine’s Day letter is waiting') : t('Love letter {n} is waiting', { n: vdayToday() })) : boxReady() ? t('The chocolate box is waiting') : t('Valentine’s Week in Nightfalls'), sub: daysToVday() ? t('{n} days until Valentine’s Day', { n: daysToVday() }) : t('Letters, a chocolate box and the Valentine shop'), art: '💌', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(255,179,198,0.45), transparent 60%), radial-gradient(70% 70% at 10% 100%, rgba(214,22,74,0.35), transparent 65%), linear-gradient(150deg, #8a1034, #2a0614)', go: () => navigate('/valentine') }] : []),
    ...(ramadanOn() ? [{ id: 'ramadan', kicker: t('Ramadan Nights'), title: lampClaimable() ? (ramadanToday() === LAMP_COUNT ? t('The Hari Raya lamp is waiting') : t('Lamp {n} is waiting', { n: ramadanToday() })) : takjilReady() ? (isSyawal() ? t('A Lebaran envelope is waiting') : t('The takjil box is open')) : sahurReady() ? t('The sahur gift is waiting') : t('Ramadan in Nightfalls'), sub: daysToRamadan() ? t('Marhaban ya Ramadan · the lamps light from 9 February') : daysToLebaran() ? t('{n} days until Lebaran', { n: daysToLebaran() }) : t('Selamat Hari Raya · the Ramadan shop is still open'), art: '🌙', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(255,217,138,0.45), transparent 60%), radial-gradient(70% 70% at 10% 100%, rgba(255,130,90,0.35), transparent 65%), linear-gradient(150deg, #145a46, #0c1430)', go: () => navigate('/ramadan') }] : []),
    ...(xmasOn() ? [{ id: 'xmas', kicker: t('Christmas event'), title: adventClaimable() ? t('Door {n} is waiting', { n: adventToday() }) : t('Christmas in Nightfalls'), sub: adventToday() ? t('Advent calendar · {n} days to Christmas', { n: 25 - adventToday() }) : t('Present hunt and the Christmas shop'), art: '🎄', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(255,217,138,0.45), transparent 60%), linear-gradient(150deg, #8a1020, #0f3d1d)', go: () => navigate('/christmas') }] : []),
    ...(nyEventOn() ? [{ id: 'ny', kicker: t('New Year'), title: nyStruck() ? t('Happy New Year {y}!', { y: NY_YEAR }) : rocketsReady() > 0 ? t('A rocket is ready to launch') : nyOn() ? t('Countdown to {y}', { y: NY_YEAR }) : nightsOn() ? t('Nine Nights to {y}', { y: NY_YEAR }) : t('Year-end exchange'), sub: nyStruck() ? t('Your gift and your year in Nightfalls') : nightsOn() ? t('{n} days to go', { n: daysToNewYear() }) + ' · ' + t('A rocket every night until the 30th') : t('Gingerbread into Stardust and Fates · Your year in Nightfalls'), art: '🎆', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(255,210,74,0.4), transparent 60%), linear-gradient(150deg, #3a2a7a, #0a0820)', go: () => navigate('/newyear') }] : []),
    ...(passOpen() ? [{ id: 'pass', kicker: PASS_NAME, title: claimWaiting() > 0 ? t('{n} to claim', { n: claimWaiting() }) : t('Level {n} of {m}', { n: passLevel().level, m: PASS_LEVELS }), sub: doubleXpOn() ? '🎄 ' + t('2× pass XP for Christmas') : !checkedIn() ? t('Daily check-in') + ' · ' + t('Tasks') : tasksReady() > 0 ? t('{n} tasks done, claim the XP', { n: tasksReady() }) : t('Moon Heist') + ' · ' + t('Daily, weekly and monthly tasks'), art: '🌙', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(159,216,255,0.45), transparent 60%), linear-gradient(150deg, #24386e, #0a1030)', go: () => { openShopOn('pass'); navigate('/shop'); } }] : []),
    ...(weekPackReady() ? [{ id: 'wp', kicker: t('Weekly Moon Pack'), title: t('Day {n} of {m}', { n: (weekPackDay() ?? 0) + 1, m: WEEK_PACK_DAYS }), sub: t('1 Enhanced Fate + 100 shards'), art: '🎁', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(207,227,255,0.42), transparent 60%), linear-gradient(150deg, #23305e, #080c20)', go: () => { openShopOn('moon'); navigate('/shop'); } }] : []),
    ...(!msClaimedToday() ? [{ id: 'ms', kicker: t('Daily Moonstone'), title: t('+{n} Moonstone', { n: DAILY_MS }), sub: t('Free every day · claim it in the Shop'), art: '🌙', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(207,227,255,0.42), transparent 60%), linear-gradient(150deg, #1e2a52, #070b1c)', go: () => { openShopOn('moon'); navigate('/shop'); } }] : []),
    ...(waiting ? [{ id: 'bonus', kicker: t('Daily bonus'), title: t('Catch the fireflies'), sub: t('Day {n} of 7 · extra Stardust', { n: streakState().next }), art: '✨', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(255,214,10,0.45), transparent 60%), linear-gradient(150deg, #3a2a06, #120c02)', go: () => setCatching(true) }] : []),
    { id: 'dc', kicker: 'Deep Cover · ' + t('Daily'), title: dcDay ? `${dcDay.depth.toLocaleString('id-ID')} m` : t('Seven new cases'), sub: dcDay ? (dcDay.placed?.rank ? t('#{rank} of {total} today', { rank: dcDay.placed.rank, total: dcDay.placed.total }) : t('See today’s board')) : t('Fly Luna to the red moon'), art: '🌙', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(143,184,255,0.45), transparent 60%), linear-gradient(150deg, #1b2a55, #070a1a)', go: () => navigate(dcDay ? '/deepcover-board' : '/deepcover-daily') },
    { id: 'pf', kicker: 'Profiler · ' + t('Daily'), title: pfDay?.done ? (pfDay.gaveUp ? t('Case unsolved') : t('{n} suspects', { n: pfDay.chain.length })) : t('Five clues, one suspect'), sub: pfDay?.done ? t('Come back tomorrow for a new case') : t('Name the word that fits every clue'), art: '🔎', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(232,180,90,0.42), transparent 60%), linear-gradient(150deg, #3a2810, #120c05)', go: () => navigate('/profiler') },
    { id: 'cases', kicker: 'Case of the Day', title: t('Today’s case'), sub: t('Read the clues, name the culprit'), art: '🗂️', bg: 'radial-gradient(90% 90% at 90% 0%, rgba(48,209,88,0.38), transparent 60%), linear-gradient(150deg, #173a26, #07120b)', go: () => navigate('/cases') },
    ...events.map((b) => { const ms = (b.endsAt ?? 0) - Date.now(); const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000); return { id: 'ev-' + b.id, kicker: t('Event'), title: t(b.name), sub: t('Limited banner · ends in {d}d {h}h', { d, h }), art: b.id === 'xmas' ? '🎄' : b.id === 'lantern' ? '🏮' : b.id === 'ramadan' ? '🌙' : '🌠', bg: b.id === 'ramadan' ? 'radial-gradient(90% 90% at 90% 0%, rgba(255,233,168,0.4), transparent 60%), linear-gradient(150deg, #24306a, #2a1440)' : b.id === 'lantern' ? 'radial-gradient(90% 90% at 90% 0%, rgba(255,210,90,0.4), transparent 60%), linear-gradient(150deg, #7a0a14, #1a0204)' : b.id === 'xmas' ? 'radial-gradient(90% 90% at 90% 0%, rgba(255,224,138,0.4), transparent 60%), radial-gradient(70% 70% at 10% 100%, rgba(224,27,56,0.4), transparent 65%), linear-gradient(150deg, #0f3d24, #06140c)' : 'radial-gradient(90% 90% at 90% 0%, rgba(191,90,242,0.45), transparent 60%), linear-gradient(150deg, #2a1240, #0c0614)', go: () => { openWishOn(b.id); navigate('/wish'); } }; })
  ];
  const today = new Date().toLocaleDateString(prefs.lang === 'id' ? 'id-ID' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div className="relative min-h-full overflow-hidden" style={{ background: 'radial-gradient(90% 50% at 80% -5%, rgba(80,100,170,0.28), transparent 60%), linear-gradient(180deg, #05060c 0%, #000 60%)' }}>
      <XmasLights />
      <LanternString />
      <SkyLanterns />
      <RamadanString />
      <RamadanSky />
      {/* the sky: stars, a shooting star now and then */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[70vh]">
        {Array.from({ length: 34 }, (_, k) => <span key={k} className="skin-star absolute rounded-full" style={{ left: `${(k * 37.3) % 100}%`, top: `${(k * 19.7) % 60}%`, width: k % 6 ? 1.5 : 2, height: k % 6 ? 1.5 : 2, background: '#fff', opacity: 0.18 + (k % 4) * 0.08, animationDuration: `${5 + (k % 5)}s` }} />)}
        <span className="home-shoot absolute h-px w-36" style={{ right: '18%', top: '9%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9))' }} />
      </div>
      {/* the moon: floats, breathes, slides away slower than the page (parallax), clouds drift across it */}
      <motion.div className="pointer-events-none absolute z-20" style={{ right: wide ? 'max(28px, calc(50% - 500px))' : 20, top: wide ? 88 : 104, y: moonY, visibility: revealed ? 'visible' : 'hidden' }}>
        <div className="home-float">
          <EggMoon size={wide ? 88 : 52} />
        </div>
        <div className="absolute -inset-x-[180%] top-[30%] h-[60%] overflow-hidden" aria-hidden style={{ WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent)', maskImage: 'linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent)' }}>
          <div className="home-cloud absolute h-full w-[70%] rounded-full" style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(170,180,215,0.22), rgba(170,180,215,0.08) 50%, transparent 72%)', animationDuration: '46s' }} />
          <div className="home-cloud absolute top-[35%] h-[70%] w-[50%] rounded-full" style={{ background: 'radial-gradient(ellipse at 50% 55%, rgba(170,180,215,0.16), transparent 70%)', animationDuration: '63s', animationDelay: '-30s' }} />
        </div>
      </motion.div>

      {/* the compact bar that takes over when the big title scrolls away, like iOS */}
      {/* not drawn at all until the page scrolls: Safari keeps blurring behind a see-through bar, which shows in the installed app */}
      <motion.div className="fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)]" style={{ opacity: barOpacity, visibility: barOn ? 'visible' : 'hidden', pointerEvents: scrolled ? 'auto' : 'none', background: 'rgba(10,10,14,0.72)', backdropFilter: barOn ? 'saturate(180%) blur(20px)' : 'none', WebkitBackdropFilter: barOn ? 'saturate(180%) blur(20px)' : 'none', boxShadow: '0 0.5px 0 rgba(255,255,255,0.1)' }}>
        <div className="mx-auto grid h-11 max-w-[1040px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-5">
          <span />
          <span className="text-[17px] font-semibold tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>Nightfalls</span>
          <span className="flex justify-end"><MenuButton badge={gifts} onClick={() => setMenu(true)} /></span>
        </div>
      </motion.div>

      <IosPage wide>
        {/* top bar: profile on the left, wallet and menu on the right */}
        <motion.div className="relative z-10 flex items-center justify-between pt-[env(safe-area-inset-top)]" style={{ height: 'calc(52px + env(safe-area-inset-top))' }} initial={false} animate={{ y: revealed ? 0 : -70 }} transition={SPRING}>
          <button type="button" onClick={() => { sfx.click(); navigate('/profile'); }} className="flex min-w-0 items-center gap-2 rounded-full py-1 pl-1 pr-3 active:opacity-60" style={{ background: IOS.fill2 }} aria-label={t('Profile')}>
            <Avatar index={prefs.avatar} photo={prefs.photo} frame={myFrame()} size={28} ring={false} />
            <span className="max-w-[8rem] truncate text-[15px] font-medium">{prefs.name}</span>
          </button>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button type="button" data-home-wish onClick={() => { sfx.click(); navigate('/gacha'); }} className="flex h-9 w-9 items-center justify-center rounded-full text-[16px] active:opacity-60" style={{ background: IOS.fill2 }} aria-label="WISH" title="WISH">✨</button>
            <button type="button" data-home-rewards onClick={() => { sfx.click(); navigate('/rewards'); }} className="relative flex h-9 w-9 items-center justify-center rounded-full text-[16px] active:opacity-60" style={{ background: IOS.fill2 }} aria-label={t('Rewards')} title={t('Rewards')}>🎁{!!gifts && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full" style={{ background: '#ff453a', boxShadow: '0 0 0 2px #000' }} />}</button>
            <button type="button" onClick={() => { sfx.click(); navigate('/shop'); }} className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold tabular-nums active:opacity-60" style={{ background: IOS.fill2 }} aria-label={t('Shop')}><StardustIcon size={15} />{coins.toLocaleString('id-ID')}</button>
            <MenuButton badge={gifts} onClick={() => setMenu(true)} />
          </div>
        </motion.div>

        <motion.header className="pb-6 pt-6" style={{ visibility: revealed ? 'visible' : 'hidden', opacity: titleOpacity, scale: titleScale, transformOrigin: '0 50%' }}>
          <div className="text-[13px] font-semibold uppercase leading-[18px] tracking-[0.04em]" style={{ color: IOS.label2 }}>{today}</div>
          <h1 data-home-title className="mt-1 text-[34px] font-bold leading-[41px] tracking-[-0.025em] sm:text-[40px] sm:leading-[48px]" style={{ fontFamily: IOS.display }}>Nightfalls</h1>
          <p className="mt-1 max-w-[calc(100%-72px)] text-[17px] leading-[22px] sm:max-w-[30rem]" style={{ color: IOS.label2 }}>{t('Eight games for one long night. Pick one.')}</p>
        </motion.header>

        {revealed && <GameSpotlight />}
        {/* today: a rail of things waiting for you */}
        {revealed && (
          <section className="-mx-4 sm:-mx-5">
            <div className="flex items-baseline justify-between px-4 sm:px-5"><h2 className="text-[22px] font-bold tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{t('Today')}</h2><span className="text-[13px]" style={{ color: IOS.label2 }}>{t('swipe')} →</span></div>
            <div className="home-rail mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:scroll-px-5 sm:px-5">
              {today_items.map((it, k) => (
                <motion.button key={it.id} id={it.id === 'bonus' ? 'daily-bonus' : undefined} data-today={it.id} type="button" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ ...SPRING, delay: 0.05 * k }} whileTap={{ scale: 0.97 }} onClick={() => { sfx.click(); it.go(); }}
                  className="relative flex h-[168px] w-[272px] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[22px] p-4 text-left" style={{ background: it.bg, boxShadow: '0 0 0 0.5px rgba(255,255,255,0.1) inset, 0 16px 34px -20px rgba(0,0,0,0.9)' }}>
                  <span className="pointer-events-none absolute -right-3 -top-4 text-[92px] opacity-90" style={{ filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.4))' }}>{it.art}</span>
                  <span className="text-[12px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'rgba(255,255,255,0.72)' }}>{it.kicker}</span>
                  <span className="mt-0.5 text-[20px] font-bold leading-6 tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{it.title}</span>
                  <span className="mt-0.5 text-[13px]" style={{ color: 'rgba(255,255,255,0.7)' }}>{it.sub}</span>
                </motion.button>
              ))}
            </div>
          </section>
        )}

        {/* the games, in two shelves; two up on wide screens, an odd last one in the middle */}
        {revealed && ([['party', t('Play together'), t('One phone or a room code')], ['solo', t('On your own'), t('Daily puzzles and stories')]] as const).map(([sec, title, sub]) => (
          <section key={sec} data-shelf={sec} className="mt-9">
            <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[22px] font-bold tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{title}</h2><span className="text-[13px]" style={{ color: IOS.label2 }}>{sub}</span></div>
            <div className="flex flex-wrap justify-center gap-5">
              {list.filter((g) => SHELF[g.id] === sec).map((g, k) => <Card key={g.id} g={g} k={k} last={g.id === lastId} />)}
            </div>
          </section>
        ))}
        {!revealed && <div className="min-h-[60vh]" />}

        <div className="mx-auto max-w-[680px]">
          <p className="mt-10 text-center text-[12px] leading-4" style={{ color: IOS.label3, visibility: revealed ? 'visible' : 'hidden' }}>Nightfalls · v{VERSION_LABEL} · {t('online or one phone')}</p>
        </div>
      </IosPage>
      {/* the town, waiting at the bottom of the page */}
      <div className="-mt-4" style={{ visibility: revealed ? 'visible' : 'hidden' }}><CityScape /></div>
      <AppMenu open={menu} onClose={() => setMenu(false)} />
      <AnimatePresence>{catching && <DailyCatch onClose={() => setCatching(false)} />}</AnimatePresence>
    </div>
  );
}
