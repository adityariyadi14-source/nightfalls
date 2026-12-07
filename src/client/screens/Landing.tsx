import { CityScape } from '../components/CityScape';
import { wallet } from '../lib/cosmetics';
import { StardustIcon } from '../components/Stardust';
import { NY_YEAR, exchangeOn, giftReady, nyOn } from '../lib/newyear';
import { XmasLights } from '../components/XmasFx';
import { adventClaimable, xmasOn } from '../lib/xmas';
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
      <div className="absolute left-4 right-4 top-4 z-10 flex items-center justify-between gap-2">
        <AccountChip />
        <div className="flex items-center gap-2">
          <RewardsButton />
          <button type="button" onClick={() => { sfx.click(); navigate('/wish'); }} className="rounded-full border border-[#d9a21b]/60 bg-black/50 px-3 py-1.5 text-[12px] font-bold uppercase tracking-wider text-[#ffe08a]">✨ {t('WISH')}</button>
          <button type="button" onClick={() => { sfx.click(); navigate('/shop'); }} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-[12px] font-bold tabular-nums text-[#ffe08a]" aria-label={t('Shop')}><StardustIcon size={14} />{wallet().coins.toLocaleString('id-ID')}</button>
          <span className="hidden sm:block"><LangSwitch /></span>
          <MenuButton onClick={() => setMenu(true)} badge={claimable()} />
        </div>
      </div>
      <AppMenu open={menu} onClose={() => setMenu(false)} />
      <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center px-4 pb-14 pt-20 sm:px-8">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 text-center">
          <h1 data-home-title style={{ opacity: revealed ? 1 : 0 }} className="title text-glow text-[clamp(3rem,12vw,6.5rem)] leading-[0.85]">Nightfalls</h1>
          <p className="mt-2 text-[12px] uppercase tracking-[0.3em] text-muted">{t('Choose your game')}</p>
          {xmasOn() && (
            <motion.button type="button" data-xmas-entry onClick={() => { sfx.click(); navigate('/christmas'); }} className="relative mx-auto mt-3 flex items-center gap-2 border-2 px-4 py-2 text-[13px] font-bold uppercase tracking-[0.2em]" style={{ borderColor: '#ffd98a', color: '#ffd98a', background: 'linear-gradient(90deg, rgba(208,20,44,0.5), rgba(31,122,58,0.5))' }} animate={{ boxShadow: ['0 0 0px #ffd98a', '0 0 18px #ffd98a', '0 0 0px #ffd98a'] }} transition={{ duration: 2, repeat: Infinity }}>
              🎄 {t('Christmas event')}{adventClaimable() && <span className="ml-1 h-2 w-2 rounded-full bg-[#ff3b4e]" />}
            </motion.button>
          )}
          {(nyOn() || exchangeOn()) && (
            <motion.button type="button" data-ny-entry onClick={() => { sfx.click(); navigate('/newyear'); }} className="relative mx-auto mt-3 flex items-center gap-2 border-2 px-4 py-2 text-[13px] font-bold uppercase tracking-[0.2em]" style={{ borderColor: '#b48cff', color: '#ffe6a8', background: 'linear-gradient(90deg, rgba(58,42,122,0.7), rgba(255,138,58,0.4))' }} animate={{ boxShadow: ['0 0 0px #b48cff', '0 0 18px #b48cff', '0 0 0px #b48cff'] }} transition={{ duration: 2.4, repeat: Infinity }}>
              🎆 {nyOn() ? t('New Year {y}', { y: NY_YEAR }) : t('Year-end exchange')}{giftReady() && <span className="ml-1 h-2 w-2 rounded-full bg-[#ff3b4e]" />}
            </motion.button>
          )}
          <button id="look-modern" type="button" onClick={() => setLook('modern')} className="mt-3 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-[#c9bfae] hover:text-white">✦ {t('Try the modern look')}</button>
        </motion.div>
        <div className="grid gap-4 md:grid-cols-2">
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
            className="group relative overflow-hidden border-2 border-[#de1c30]/70 bg-[#0b0607] p-6 text-left font-mono text-[#e8e2d8] shadow-[0_20px_60px_-25px_rgba(222,28,48,0.8)]"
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
            className="group relative overflow-hidden rounded-[6px] p-6 pt-12 text-left text-[#efe9df] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]"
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
            className="group relative overflow-hidden rounded-[6px] p-6 text-left text-[#e9e4d6] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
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
            className="group relative overflow-hidden rounded-[6px] p-6 text-left text-[#f3ede1] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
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
            className="group relative overflow-hidden rounded-[6px] p-6 text-left text-[#efe6d2] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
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
            className="group relative overflow-hidden rounded-[6px] p-6 text-left text-[#e9f1f7] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
            style={{ background: 'radial-gradient(60% 60% at 80% 0%, rgba(95,224,200,0.28), transparent 70%), linear-gradient(180deg, #1c3a52 0%, #121a33 55%, #050409 100%)' }}
          >
            <div className="pointer-events-none absolute right-6 top-5 hidden flex-col items-center gap-1 sm:flex">
              {['🧍', '🗣️', '🕴️', '🕵️', '👻'].map((e, k) => <span key={e} className="text-[22px]" style={{ opacity: 0.35 + k * 0.16 }}>{e}</span>)}
            </div>
            <div className="relative max-w-md">
              <div className="text-[12px] uppercase tracking-[0.25em] text-[#5fe0c8]">{t('Game 7')} · {t('Solo')} · {t('Daily')} · {t('New')}</div>
              <div className="mt-1 font-['Anton'] text-[clamp(2.4rem,8vw,3.4rem)] uppercase leading-none">Deep Cover</div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#e9f1f7]/80">{t('Help Luna the moth fly to the red moon. One answer per case: obvious ones barely lift her, rare ones send her soaring.')}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-[8px] px-4 py-2 font-['Anton'] text-[16px] uppercase tracking-[0.15em] text-[#04201b]" style={{ background: 'linear-gradient(180deg, #7ff0dc, #2aa892)' }}>{t('Go undercover')} ↑</div>
            </div>
          </motion.button>

          {/* Casino Heist: the Lucky Lamp */}
          <motion.button
            type="button"
            data-game="casino"
            onClick={() => { sfx.chip(); navigate('/casino'); }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, type: 'spring', stiffness: 200, damping: 22 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="group relative overflow-hidden rounded-[6px] p-6 text-left text-[#f3ece0] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
            style={{ background: 'radial-gradient(50% 70% at 85% 0%, rgba(255,90,120,0.3), transparent 70%), radial-gradient(60% 60% at 10% 100%, rgba(232,198,106,0.18), transparent 70%), linear-gradient(180deg, #2a0d14, #10040a)' }}
          >
            <div className="pointer-events-none absolute right-5 top-5 hidden gap-1 text-[40px] sm:flex">{['🃏', '🎰', '🎲'].map((e, k) => <span key={e} style={{ transform: `rotate(${(k - 1) * 10}deg)` }}>{e}</span>)}</div>
            <div className="relative max-w-md">
              <div className="text-[12px] uppercase tracking-[0.25em] text-[#ff9aa8]">{t('Game 6')} · {t('Solo')} · {t('New')}</div>
              <div className="mt-1 font-['Anton'] text-[clamp(2.4rem,8vw,3.4rem)] uppercase leading-none" style={{ color: '#ffd9a0', textShadow: '0 0 14px #ff8a3c, 0 0 30px #ff3a52' }}>Casino Heist</div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#f3ece0]/80">{t("The Mafia's casino: blackjack, roulette, slots and dice with casino chips. Win big and the house starts watching, then crack the vault before the guard comes back.")}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-[8px] px-4 py-2 font-['Anton'] text-[16px] uppercase tracking-[0.15em] text-[#2a1a05]" style={{ background: 'linear-gradient(180deg, #f6dc8e, #c9952c)' }}>{t('Enter the casino')} →</div>
            </div>
          </motion.button>

          {/* Alibi: one candle, one liar */}
          <motion.button
            type="button"
            data-game="alibi"
            onClick={() => { sfx.click(); navigate('/alibi'); }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, type: 'spring', stiffness: 200, damping: 22 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="group relative overflow-hidden rounded-[6px] p-6 text-left text-[#f3e6c8] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] md:col-span-2"
            style={{ background: 'radial-gradient(45% 80% at 82% 10%, rgba(245,194,107,0.35), transparent 70%), linear-gradient(180deg, #2a1d0c, #0d0804)', fontFamily: "'Special Elite', 'Courier New', monospace" }}
          >
            <div className="pointer-events-none absolute right-8 top-6 hidden flex-col items-center sm:flex">
              <motion.div className="h-6 w-3 rounded-[50%_50%_45%_45%]" style={{ background: 'radial-gradient(circle at 50% 70%, #fff6d0, #ffc24a 55%, #ff7a1a)', boxShadow: '0 0 30px 10px rgba(255,190,90,0.45)' }} animate={{ scaleY: [1, 1.15, 0.95, 1], rotate: [0, 3, -2, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} />
              <div className="h-16 w-5 rounded-[3px]" style={{ background: 'linear-gradient(90deg, #e9dcc0, #fff8e6 45%, #cbbd9f)' }} />
            </div>
            <div className="relative max-w-md">
              <div className="text-[12px] uppercase tracking-[0.25em] text-[#f5c26b]">{t('Game 8')} · {t('Party')} · {t('New')}</div>
              <div className="mt-1 font-['Anton'] text-[clamp(2.4rem,8vw,3.4rem)] uppercase leading-none tracking-wide" style={{ textShadow: '0 0 18px rgba(245,194,107,0.45)' }}>Alibi</div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#f3e6c8]/80">{t('Everyone read what happened that night, except one. Answer the details together and catch the liar.')}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-[8px] px-4 py-2 font-['Anton'] text-[16px] uppercase tracking-[0.15em] text-[#2a1a05]" style={{ background: 'linear-gradient(180deg, #ffe0a0, #d9a04a)' }}>{t('Play Alibi')} →</div>
            </div>
          </motion.button>
        </div>
        <p className="mt-6 text-center text-[11px] uppercase tracking-[0.25em] text-muted">v{VERSION_LABEL} · {t('online or one phone')}</p>
      </div>
      <CityScape tint="#ff7a5a" />
    </div>
  );
}
