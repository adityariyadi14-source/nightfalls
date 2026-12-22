import { GameSpotlight } from './Home';
import { rememberGame } from '../lib/recentGames';
import { CityScape } from '../components/CityScape';
import { wallet } from '../lib/cosmetics';
import { StardustIcon } from '../components/Stardust';
import { NY_YEAR, giftReady, nightsOn, nyEventOn, nyOn, rocketsReady } from '../lib/newyear';
import { XmasLights } from '../components/XmasFx';
import { adventClaimable, xmasOn } from '../lib/xmas';
import { envelopeReady, lanternClaimable, lanternOn } from '../lib/lantern';
import { boxReady, letterClaimable, vdayOn } from '../lib/valentine';
import { deedWaiting, lampClaimable, ramadanOn, sahurReady, takjilReady } from '../lib/ramadan';
import { motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { ROLES } from '../../engine';
import { t } from '../lib/i18n';
import { getPrefs } from '../lib/prefs';
import { LangSwitch } from '../components/LangSwitch';
import { RoleIcon } from '../components/Icon';
import { sfx } from '../lib/audio';
import { GAME_VERSION, VERSION_LABEL } from '../../shared/protocol';
import { SpyMark } from '../undercover/kit';
import { AccountChip } from './AccountScreen';
import { RewardsButton } from '../components/RewardsButton';
import { useState } from 'react';
import { AppMenu, MenuButton } from '../components/AppMenu';
import { claimable } from '../lib/progress';
import { setLook } from '../lib/look';
import { useIntroDone } from '../lib/introBus';

/** The front door: two games under one roof. Pick one and step into its own world. */
export function Landing() {
  const mafia = () => { sfx.click(); navigate('/menu'); };
  const undercover = () => { sfx.click(); navigate('/undercover'); };
  const [menu, setMenu] = useState(false);
  // while the intro plays, the title waits: the intro's own title lands exactly here
  const revealed = useIntroDone();
  return (
    <div className="relative min-h-full w-full overflow-hidden">
      <XmasLights />
      <div className="absolute left-3 right-3 top-4 z-10 flex items-center justify-between gap-1 [&>button]:min-w-0 max-sm:[&>button>span:nth-child(3)]:hidden">
        <AccountChip />
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <RewardsButton compact />
          <button type="button" onClick={() => { sfx.click(); navigate('/wish'); }} aria-label={t('WISH')} className="rounded-full border border-[#d9a21b]/60 bg-black/50 px-3 py-1.5 text-[12px] font-bold uppercase tracking-wider text-[#ffe08a]">✨ <span className="hidden sm:inline">{t('WISH')}</span></button>
          <button type="button" onClick={() => { sfx.click(); navigate('/shop'); }} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-[12px] font-bold tabular-nums text-[#ffe08a]" aria-label={t('Shop')}><StardustIcon size={14} />{wallet().coins.toLocaleString('id-ID')}</button>
          <span className="hidden sm:block"><LangSwitch /></span>
          <MenuButton onClick={() => setMenu(true)} badge={claimable()} />
        </div>
      </div>
      <AppMenu open={menu} onClose={() => setMenu(false)} />
      <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center px-4 pb-14 pt-20 sm:px-8">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 text-center">
          <h1 data-home-title style={{ opacity: revealed ? 1 : 0 }} className="title text-glow text-[clamp(2.6rem,10vw,5rem)] leading-[0.85]">Nightfalls</h1>
          <p className="mt-2 text-[12px] uppercase tracking-[0.3em] text-muted">{t('Choose your game')}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-2">
          {xmasOn() && (
            <motion.button type="button" data-xmas-entry onClick={() => { sfx.click(); navigate('/christmas'); }} className="relative mx-auto mt-2 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-bold uppercase tracking-wide sm:text-[12px]" style={{ borderColor: '#ffd98a', color: '#ffd98a', background: 'linear-gradient(90deg, rgba(208,20,44,0.5), rgba(31,122,58,0.5))' }} >
              <span aria-hidden className="nf-pulse pointer-events-none absolute inset-0" style={{ boxShadow: '0 0 18px #ffd98a' }} />
              🎄 {t('Christmas event')}{adventClaimable() && <span className="ml-1 h-2 w-2 rounded-full bg-[#ff3b4e]" />}
            </motion.button>
          )}
          {lanternOn() && (
            <motion.button type="button" data-lantern-entry onClick={() => { sfx.click(); navigate('/lantern'); }} className="relative mx-auto mt-2 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-bold uppercase tracking-wide sm:text-[12px]" style={{ borderColor: '#ffd25a', color: '#ffd25a', background: 'linear-gradient(90deg, rgba(212,20,44,0.6), rgba(122,10,20,0.6))' }} >
              <span aria-hidden className="nf-pulse pointer-events-none absolute inset-0" style={{ boxShadow: '0 0 18px #ffb03a' }} />
              🏮 {t('Lantern Festival')}{(lanternClaimable() || envelopeReady()) && <span className="ml-1 h-2 w-2 rounded-full bg-[#ff3b4e]" />}
            </motion.button>
          )}
          {ramadanOn() && (
            <motion.button type="button" data-ramadan-entry onClick={() => { sfx.click(); navigate('/ramadan'); }} className="relative mx-auto mt-2 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-bold uppercase tracking-wide sm:text-[12px]" style={{ borderColor: '#ffd98a', color: '#ffd98a', background: 'linear-gradient(90deg, rgba(42,138,106,0.6), rgba(24,36,78,0.7))' }} >
              <span aria-hidden className="nf-pulse pointer-events-none absolute inset-0" style={{ boxShadow: '0 0 18px #ffd98a' }} />
              🌙 {t('Ramadan Nights')}{(lampClaimable() || takjilReady() || sahurReady() || deedWaiting()) && <span className="ml-1 h-2 w-2 rounded-full bg-[#ff3b4e]" />}
            </motion.button>
          )}
          {vdayOn() && (
            <motion.button type="button" data-valentine-entry onClick={() => { sfx.click(); navigate('/valentine'); }} className="relative mx-auto mt-2 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-bold uppercase tracking-wide sm:text-[12px]" style={{ borderColor: '#ff9ab4', color: '#ffe0e8', background: 'linear-gradient(90deg, rgba(214,22,74,0.6), rgba(58,10,36,0.75))' }} >
              <span aria-hidden className="nf-pulse pointer-events-none absolute inset-0" style={{ boxShadow: '0 0 18px #ff9ab4' }} />
              💌 {t('Valentine’s Week')}{(letterClaimable() || boxReady()) && <span className="ml-1 h-2 w-2 rounded-full bg-[#ff3b4e]" />}
            </motion.button>
          )}
          {nyEventOn() && (
            <motion.button type="button" data-ny-entry onClick={() => { sfx.click(); navigate('/newyear'); }} className="relative mx-auto mt-2 inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-bold uppercase tracking-wide sm:text-[12px]" style={{ borderColor: '#b48cff', color: '#ffe6a8', background: 'linear-gradient(90deg, rgba(58,42,122,0.7), rgba(255,138,58,0.4))' }} >
              <span aria-hidden className="nf-pulse pointer-events-none absolute inset-0" style={{ boxShadow: '0 0 18px #b48cff' }} />
              🎆 {nyOn() ? t('New Year {y}', { y: NY_YEAR }) : nightsOn() ? t('Nine Nights to {y}', { y: NY_YEAR }) : t('Year-end exchange')}{(giftReady() || rocketsReady() > 0) && <span className="ml-1 h-2 w-2 rounded-full bg-[#ff3b4e]" />}
            </motion.button>
          )}
          </div>
          <button type="button" className="mr-3 mt-3 rounded-full border border-white/20 bg-black/40 px-4 py-1 text-[12px] text-[#ffdc98]" onClick={() => navigate('/closet')}>{t('Closet')} ↗</button>
          <button id="look-modern" type="button" onClick={() => setLook('modern')} className="mt-3 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] uppercase tracking-wide text-[#c9bfae] hover:text-white">✦ {t('Try the modern look')}</button>
        </motion.div>
        {revealed && <GameSpotlight />}
        <div className="grid gap-4 md:grid-cols-2" onClickCapture={e => {
          const id = (e.target as Element).closest<HTMLElement>('[data-game]')?.dataset.game;
          if (id) rememberGame(id);
        }}>
          {/* Mafia: the terminal, blood red, hard edges */}
          <motion.button
            type="button"
            data-game="mafia"
            onClick={mafia}
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 200, damping: 22 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="group relative min-w-0 overflow-hidden border-2 border-[#de1c30]/70 bg-[#0b0607] p-6 text-left font-mono text-[#e8e2d8] shadow-[0_20px_60px_-25px_rgba(222,28,48,0.8)]"
          >
            <div className="pointer-events-none absolute inset-0 opacity-30" style={{ background: 'repeating-linear-gradient(0deg, transparent 0 3px, rgba(222,28,48,0.12) 3px 4px)' }} />
            <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#de1c30]/25 blur-3xl transition group-hover:bg-[#de1c30]/40" />
            <div className="relative">
              <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#de1c30]">{t('Game 1')}</div>
              <div className="mt-1 font-display text-[clamp(3rem,10vw,4.6rem)] uppercase leading-none tracking-wide" style={{ textShadow: '-2px 0 rgba(222,28,48,0.8), 2px 0 rgba(120,236,150,0.3)' }}>Mafia</div>
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-[#e8e2d8]/80">{t('Secret roles. Every night someone dies, every day the town votes. Lie well and survive until morning.')}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(['mafia', 'detective', 'doctor', 'sheriff', 'jester'] as const).map((r) => (
                  <span key={r} className="inline-flex items-center gap-1 border border-[#40302f] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: ROLES[r].color }}>
                    <RoleIcon role={r} size={12} /> {t(ROLES[r].name)}
                  </span>
                ))}
              </div>
              <div className="mt-5 inline-flex items-center gap-2 bg-[#de1c30] px-4 py-2 text-[12px] font-bold uppercase tracking-[0.2em] text-[#060607]">{t('Play Mafia')} ▸</div>
            </div>
          </motion.button>

          {/* Undercover: the crime board */}
          <motion.button
            type="button"
            data-game="undercover"
            onClick={undercover}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 22 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="group relative min-w-0 overflow-hidden rounded-[6px] p-6 pt-12 text-left text-[#efe9df] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]"
            style={{ backgroundColor: '#1a1817', backgroundImage: 'radial-gradient(70% 60% at 50% 30%, rgba(255,236,210,0.08), transparent 70%), repeating-linear-gradient(115deg, rgba(255,255,255,0.02) 0 1px, transparent 1px 7px)', fontFamily: "'Special Elite', 'Courier New', monospace" }}
          >
            <div className="uc-tape pointer-events-none absolute -left-6 -right-6 top-3 py-0.5 text-[14px]" style={{ transform: 'rotate(-3deg)' }} aria-hidden><span className="uc-tape-run">{'CAUTION · DO NOT CROSS · UNDERCOVER · '.repeat(8)}</span></div>
            <div className="pointer-events-none absolute bottom-6 right-6 hidden sm:block"><SpyMark size={110} /></div>
            <div className="relative">
              <div className="text-[12px] uppercase tracking-[0.25em] text-[#ff6b5e]">{t('Game 2')}</div>
              <div className="mt-1 font-['Anton'] text-[clamp(2.8rem,9vw,4rem)] uppercase leading-none tracking-wide">Undercover</div>
              <p className="mt-3 max-w-[19rem] text-[13px] leading-relaxed text-[#efe9df]/80">{t('Everyone gets a secret word. One of you got a different one. Give clues, spot the odd one out, vote them away.')}</p>
              <div className="mt-4 flex flex-wrap gap-2 text-[12px] uppercase tracking-wider">
                <span className="bg-[#efe9df] px-2 py-0.5 text-[#2f7fd0] shadow-[0_2px_0_rgba(0,0,0,0.4)]">{t('Civilian')}</span>
                <span className="bg-[#efe9df] px-2 py-0.5 text-[#d01f1f] shadow-[0_2px_0_rgba(0,0,0,0.4)]">Undercover</span>
                <span className="bg-[#efe9df] px-2 py-0.5 text-[#1c1816] shadow-[0_2px_0_rgba(0,0,0,0.4)]">Mr. White</span>
              </div>
              <div className="uc-tag-btn mt-5 text-[17px]">{t('Play Undercover')} →</div>
            </div>
          </motion.button>

          {/* Cold Case: the interrogation room */}
          <motion.button
            type="button"
            data-game="coldcase"
            onClick={() => { sfx.click(); navigate('/coldcase'); }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 22 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="group relative min-w-0 overflow-hidden rounded-[6px] p-6 text-left text-[#e9e4d6] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
            style={{ background: 'radial-gradient(50% 70% at 72% 0%, rgba(255,217,138,0.28), transparent 70%), linear-gradient(180deg, #1d2833, #0f151c)', fontFamily: "'Special Elite', 'Courier New', monospace" }}
          >
            <div className="pointer-events-none absolute right-[22%] top-0 h-6 w-px bg-black/70" />
            <div className="pointer-events-none absolute right-[22%] top-6 h-4 w-12 translate-x-1/2 rounded-t-[20px] bg-gradient-to-b from-[#3a4652] to-[#1b222a]" />
            <div className="pointer-events-none absolute right-[22%] top-[38px] h-[220px] w-[260px] translate-x-1/2 transition group-hover:opacity-100" style={{ background: 'conic-gradient(from 160deg at 50% 0%, transparent 0deg, rgba(255,217,138,0.16) 14deg, rgba(255,217,138,0.22) 20deg, rgba(255,217,138,0.16) 26deg, transparent 40deg)', opacity: 0.8 }} />
            <div className="relative md:flex md:items-end md:justify-between md:gap-6">
              <div>
                <div className="text-[12px] uppercase tracking-[0.25em] text-[#ffd98a]">{t('Game 3')} · {t('New')}</div>
                <div className="mt-1 font-['Anton'] text-[clamp(2.8rem,9vw,4rem)] uppercase leading-none tracking-wide">Cold Case</div>
                <p className="mt-3 max-w-md text-[13px] leading-relaxed text-[#e9e4d6]/80">{t('Someone writes you a secret word or number. Ask anything you like; they can only answer yes, no, maybe or don’t know. Crack it in as few questions as you can.')}</p>
                <div className="mt-4 flex flex-wrap gap-2 font-['Anton'] text-[13px] uppercase tracking-wider">
                  {([['Yes', '#3fae5a'], ['No', '#d0342c'], ['Maybe', '#e0a128'], ["Don't know", '#7d8794']] as const).map(([l, c]) => <span key={l} className="rounded-[4px] border-2 px-2 py-0.5" style={{ borderColor: c, color: c, transform: 'rotate(-2deg)' }}>{t(l)}</span>)}
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-2 rounded-[8px] px-4 py-2 font-['Anton'] text-[16px] uppercase tracking-[0.15em] text-[#2a1a05]" style={{ background: 'linear-gradient(180deg, #ffe3a3, #d9a64a)' }}>{t('Play Cold Case')} →</div>
            </div>
          </motion.button>

          {/* Sketch Artist: the studio */}
          <motion.button
            type="button"
            data-game="sketch"
            onClick={() => { sfx.click(); navigate('/sketch'); }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, type: 'spring', stiffness: 200, damping: 22 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="group relative min-w-0 overflow-hidden rounded-[6px] p-6 text-left text-[#f3ede1] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
            style={{ background: 'radial-gradient(60% 80% at 85% 20%, rgba(255,138,60,0.22), transparent 70%), linear-gradient(180deg, #2a2420, #17120f)', fontFamily: "'Special Elite', 'Courier New', monospace" }}
          >
            <div className="pointer-events-none absolute right-5 top-5 hidden rotate-[4deg] rounded-[3px] bg-[#fbf8f1] p-2 shadow-[0_10px_20px_-6px_rgba(0,0,0,0.8)] sm:block">
              <svg viewBox="0 0 160 120" className="h-24 w-32"><path d="M50 60 C50 25 110 25 110 60 C110 95 50 95 50 60 M65 55 l6 0 M89 55 l6 0 M70 75 C78 82 86 82 92 75 M80 58 L77 68 L83 68 M45 40 C60 15 100 15 115 40" fill="none" stroke="#1c1816" strokeWidth="3" strokeLinecap="round" /></svg>
            </div>
            <div className="relative max-w-md">
              <div className="text-[12px] uppercase tracking-[0.25em] text-[#ff8a3c]">{t('Game 4')} · {t('New')}</div>
              <div className="mt-1 font-['Permanent_Marker'] text-[clamp(2.6rem,9vw,3.6rem)] leading-none">Sketch Artist</div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#f3ede1]/80">{t('One player draws the word, live. Everyone else races to name it. Faster guesses, more points.')}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-[8px] px-4 py-2 font-['Anton'] text-[16px] uppercase tracking-[0.15em] text-[#2a1205]" style={{ background: 'linear-gradient(180deg, #ffb070, #e2642a)' }}>{t('Play Sketch Artist')} →</div>
            </div>
          </motion.button>

          {/* Case of the Day: the detective's desk */}
          <motion.button
            type="button"
            data-game="cases"
            onClick={() => { sfx.click(); navigate('/cases'); }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, type: 'spring', stiffness: 200, damping: 22 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="group relative min-w-0 overflow-hidden rounded-[6px] p-6 text-left text-[#efe6d2] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
            style={{ background: 'radial-gradient(50% 70% at 12% 0%, rgba(120,220,150,0.22), transparent 70%), repeating-linear-gradient(92deg, rgba(0,0,0,0.12) 0 3px, transparent 3px 28px), linear-gradient(180deg, #2b1d14, #150d08)', fontFamily: "'Special Elite', 'Courier New', monospace" }}
          >
            <div className="pointer-events-none absolute right-5 top-5 hidden rotate-[5deg] grid-cols-3 gap-0.5 rounded-[3px] bg-[#e2c48a] p-2 shadow-[0_10px_20px_-6px_rgba(0,0,0,0.8)] sm:grid">
              {['✓', '✗', '✗', '✗', '', '✓', '✗', '✓', ''].map((m, k) => <span key={k} className="flex h-6 w-6 items-center justify-center rounded-[3px] bg-[#2a1d0c]/10 font-['Anton'] text-[14px]" style={{ color: m === '✓' ? '#1f6a42' : '#8e1a14' }}>{m}</span>)}
            </div>
            <div className="relative max-w-md">
              <div className="text-[12px] uppercase tracking-[0.25em] text-[#e8c66a]">{t('Game 5')} · {t('Solo')} · {t('New')}</div>
              <div className="mt-1 font-serif text-[clamp(2.4rem,8vw,3.4rem)] italic leading-none">Case of the Day</div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#efe6d2]/80">{t('A detective story in six cases, then a new logic case every day: Normal, Hard or Nightmare. Read the clues, fill the grid, name the culprit.')}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-[8px] px-4 py-2 font-['Anton'] text-[16px] uppercase tracking-[0.15em] text-[#2a1a05]" style={{ background: 'linear-gradient(180deg, #f6dc8e, #c9952c)' }}>{t('Open the case files')} →</div>
            </div>
          </motion.button>

          {/* Deep Cover: the daily dive */}
          <motion.button
            type="button"
            data-game="deepcover"
            onClick={() => { sfx.click(); navigate('/deepcover'); }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, type: 'spring', stiffness: 200, damping: 22 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="group relative min-w-0 overflow-hidden rounded-[6px] p-6 text-left text-[#e9f1f7] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
            style={{ background: 'radial-gradient(60% 60% at 80% 0%, rgba(95,224,200,0.28), transparent 70%), linear-gradient(180deg, #1c3a52 0%, #121a33 55%, #050409 100%)' }}
          >
            <div className="pointer-events-none absolute right-6 top-5 hidden flex-col items-center gap-1 sm:flex">
              {['🧍', '🗣️', '🕴️', '🕵️', '👻'].map((e, k) => <span key={e} className="text-[22px]" style={{ opacity: 0.35 + k * 0.16 }}>{e}</span>)}
            </div>
            <div className="relative max-w-md">
              <div className="text-[12px] uppercase tracking-[0.25em] text-[#5fe0c8]">{t('Game 6')} · {t('Solo')} · {t('Daily')} · {t('New')}</div>
              <div className="mt-1 font-['Anton'] text-[clamp(2.4rem,8vw,3.4rem)] uppercase leading-none">Deep Cover</div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#e9f1f7]/80">{t('Help Luna the moth fly to the red moon. One answer per case: obvious ones barely lift her, rare ones send her soaring.')}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-[8px] px-4 py-2 font-['Anton'] text-[16px] uppercase tracking-[0.15em] text-[#04201b]" style={{ background: 'linear-gradient(180deg, #7ff0dc, #2aa892)' }}>{t('Go undercover')} ↑</div>
            </div>
          </motion.button>
        </div>
        <p className="mt-6 text-center text-[11px] uppercase tracking-[0.25em] text-muted">v{VERSION_LABEL} · {t('online or one phone')}</p>
      </div>
      <CityScape tint="#ff7a5a" />
    </div>
  );
}
