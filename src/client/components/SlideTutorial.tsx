import { useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IOS, IosButton, SPRING } from './ios';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { getPrefs, setPrefs } from '../lib/prefs';

/* ============================================================ slide tutorials
 * One short, swipeable lesson per game, in the same shape for all of them: a picture, a headline,
 * two lines of text, page dots, Back / Next, and Skip in the corner. Shown on a player's first
 * visit to a game, and any time from the menu. */

export type TutGame = 'mafia' | 'coldcase' | 'sketch' | 'cases' | 'deepcover' | 'casino' | 'alibi';
interface Slide { art: ReactNode; title: string; body: string }

/** a soft rounded stage for the pictures */
function Stage({ from, to, children }: { from: string; to: string; children: ReactNode }) {
  return (
    <div className="relative mx-auto flex h-[220px] w-full max-w-[340px] items-center justify-center overflow-hidden rounded-[28px]" style={{ background: `radial-gradient(90% 80% at 70% 10%, ${from}, transparent 70%), linear-gradient(160deg, ${to}, #050508)`, boxShadow: '0 0 0 0.5px rgba(255,255,255,0.08) inset, 0 24px 60px -30px rgba(0,0,0,0.9)' }}>
      {children}
    </div>
  );
}
const Float = ({ children, d = 0, y = 8, className = '' }: { children: ReactNode; d?: number; y?: number; className?: string }) => (
  <motion.div className={className} animate={{ y: [0, -y, 0] }} transition={{ repeat: Infinity, duration: 3 + d, ease: 'easeInOut', delay: d * 0.3 }}>{children}</motion.div>
);
const Bubble = ({ children, tone = 'rgba(255,255,255,0.12)', color = '#fff' }: { children: ReactNode; tone?: string; color?: string }) => (
  <span className="inline-block rounded-[18px] px-3.5 py-2 text-[15px] font-semibold" style={{ background: tone, color, fontFamily: IOS.font }}>{children}</span>
);

/** text inside a slide picture, translated when it is drawn */
const T = ({ k }: { k: string }) => <>{t(k)}</>;
export const TUTORIALS: Record<TutGame, { name: string; tint: string; slides: Slide[] }> = {
  mafia: {
    name: 'Mafia', tint: '#ff453a', slides: [
      { art: <Stage from="rgba(255,69,58,0.35)" to="#1a0606"><Float><div className="flex h-36 w-28 flex-col items-center justify-center gap-2 rounded-[10px] border-2 border-[#ff453a] bg-[#1f0708] shadow-xl"><div className="text-[40px]">🎩</div><div className="text-[12px] font-bold uppercase tracking-[0.15em] text-[#ff9a9e]">Mafia</div></div></Float></Stage>, title: 'Everyone gets a secret role', body: 'Tap your card to see it, and show no one. Most people are the town. A few are the Mafia.' },
      { art: <Stage from="rgba(120,140,255,0.3)" to="#05061a"><div className="flex items-end gap-3"><Float><div className="text-[44px]">🌙</div></Float><Float d={1}><Bubble tone="rgba(255,69,58,0.25)" color="#ffb3ae">🔪 Mafia</Bubble></Float><Float d={2}><Bubble tone="rgba(48,209,88,0.2)" color="#9ff0b4">🩺 <T k="Doctor" /></Bubble></Float></div></Stage>, title: 'At night, pick someone', body: 'The Mafia picks a victim, the Doctor picks who to save, the Detective picks who to check. Nothing to do? You will see it, so just wait.' },
      { art: <Stage from="rgba(255,200,120,0.35)" to="#1a1206"><Float><div className="text-center"><div className="text-[44px]">☀️</div><Bubble>“<T k="Kira was found dead…" />”</Bubble></div></Float></Stage>, title: 'In the morning, talk', body: 'See who died. Then talk: who is lying? Use what your role told you, but careful who you trust.' },
      { art: <Stage from="rgba(255,69,58,0.3)" to="#1a0606"><div className="flex gap-3">{['🙂', '😰', '🙂'].map((f, k) => <Float key={k} d={k}><div className="flex flex-col items-center gap-1"><span className="text-[36px]">{f}</span><span className="rounded-full px-2 text-[12px] font-bold" style={{ background: k === 1 ? '#ff453a' : 'rgba(255,255,255,0.12)' }}>{k === 1 ? '3' : '0'}</span></div></Float>)}</div></Stage>, title: 'Vote someone out', body: 'Tap the player you suspect. Most votes leaves the game. Town wins when the Mafia is gone; the Mafia wins when it is as big as the town.' },
      { art: <Stage from="rgba(217,162,27,0.35)" to="#1a1206"><Float><div className="flex h-36 w-28 flex-col items-center justify-center gap-2 rounded-[10px] border-2 border-[#d9a21b] bg-[#1f1712] p-2 text-center shadow-xl"><div className="text-[28px]">✦</div><div className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#ffe08a]"><T k="Move card" /></div></div></Float></Stage>, title: 'Task Mode: move cards', body: 'Special roles sometimes draw a move card at night. Keep it, or play it on any night. A short task locks it in; stuck after 20 seconds? Skip it.' },
      { art: <Stage from="rgba(120,200,255,0.3)" to="#05101a"><Float><div className="flex flex-col items-center gap-2"><div className="text-[48px]">📺</div><Bubble tone="rgba(120,200,255,0.2)" color="#cfe9ff"><T k="Game master" /></Bubble></div></Float></Stage>, title: 'Playing in one room?', body: 'The host can run the game without playing: they see everything on one screen, roles covered until tapped. Share it to a TV.' }
    ]
  },
  alibi: {
    name: 'Alibi', tint: '#f5c26b', slides: [
      { art: <Stage from="rgba(245,194,107,0.35)" to="#1a1206"><Float><div className="rotate-[-3deg] rounded-[4px] bg-[#f4ecdc] px-4 py-3 text-[13px] leading-5 text-[#2a2016] shadow-xl" style={{ fontFamily: "'Special Elite', monospace", maxWidth: 220 }}>Pukul sembilan malam, listrik villa padam. Tiga lilin di atas piano putih…</div></Float></Stage>, title: 'Everyone reads the night', body: 'A short story full of small details: times, colours, names. Read it carefully.' },
      { art: <Stage from="rgba(255,90,95,0.35)" to="#1a0606"><Float><div className="rounded-[16px] px-5 py-4 text-center" style={{ background: 'linear-gradient(160deg, #5a1418, #1f0708)' }}><div className="text-[40px]">🕵️</div><div className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[#ff9a9e]">Pelaku</div></div></Float></Stage>, title: 'Except the Culprit', body: 'One player secretly gets only the place. They were never there, and have to fake it.' },
      { art: <Stage from="rgba(245,194,107,0.3)" to="#1a1206"><div className="grid w-56 gap-2">{['Tiga', 'Lima', 'Dua', 'Tujuh'].map((o, k) => <motion.div key={o} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ ...SPRING, delay: 0.1 * k }} className="flex items-center gap-2 rounded-[12px] px-3 py-2 text-[15px]" style={{ background: k === 0 ? 'rgba(48,209,88,0.2)' : 'rgba(255,255,255,0.08)' }}><span className="font-bold">{'ABCD'[k]}</span>{o}{k === 0 && <span className="ml-auto">👥👥</span>}{k === 2 && <span className="ml-auto">👤</span>}</motion.div>)}</div></Stage>, title: 'Answer in secret, reveal together', body: 'Multiple-choice questions about the details. Everyone’s answer is shown at once. The odd one out stands out.' },
      { art: <Stage from="rgba(255,90,95,0.3)" to="#1a0606"><Float><div className="text-[60px]">☝️</div></Float></Stage>, title: 'Vote out the liar', body: 'Talk it over and vote. Catch the Culprit and the witnesses win. A tie lets them go.' }
    ]
  },
  coldcase: {
    name: 'Cold Case', tint: '#64d2ff', slides: [
      { art: <Stage from="rgba(100,210,255,0.35)" to="#0b2233"><Float><div className="text-[72px]">🗂️</div></Float><div className="absolute bottom-6 rounded-[10px] px-3 py-1 text-[13px] font-semibold" style={{ background: '#ffd98a', color: '#2a1a05' }}>RAHASIA</div></Stage>, title: 'One player hides a secret', body: 'They write a word or a number into the case folder. Nobody else sees it.' },
      { art: <Stage from="rgba(100,210,255,0.3)" to="#0b2233"><div className="flex flex-col items-start gap-2"><Float d={0}><Bubble>Apakah itu hewan?</Bubble></Float><Float d={1}><Bubble>Bisa dimakan?</Bubble></Float><Float d={2}><Bubble>Lebih besar dari mobil?</Bubble></Float></div></Stage>, title: 'Everyone else asks', body: 'Ask anything you like, one question at a time.' },
      { art: <Stage from="rgba(48,209,88,0.25)" to="#0b2233"><div className="grid grid-cols-2 gap-2">{[['Ya', '#30d158'], ['Tidak', '#ff453a'], ['Mungkin', '#ff9f0a'], ['Tidak tahu', '#8e8e93']].map(([l, c], k) => <motion.span key={l} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...SPRING, delay: 0.15 * k }} className="rounded-[12px] px-4 py-2 text-center text-[15px] font-bold" style={{ border: `2px solid ${c}`, color: c }}>{l}</motion.span>)}</div></Stage>, title: 'Four answers only', body: 'Yes, no, maybe or don’t know. Nothing more, so every question counts.' },
      { art: <Stage from="rgba(255,214,10,0.28)" to="#0b2233"><Float><div className="text-[64px]">🔓</div></Float></Stage>, title: 'Crack it fast', body: 'Guess the secret in as few questions as you can. Fewer questions, more points.' }
    ]
  },
  sketch: {
    name: 'Sketch Artist', tint: '#ff9f5a', slides: [
      { art: <Stage from="rgba(255,159,90,0.35)" to="#2a160a"><div className="rotate-[-3deg] rounded-[6px] bg-[#fbf8f1] p-3 shadow-xl"><svg viewBox="0 0 160 120" className="h-28 w-36"><motion.path d="M50 60 C50 25 110 25 110 60 C110 95 50 95 50 60 M65 55 l6 0 M89 55 l6 0 M70 75 C78 82 86 82 92 75" fill="none" stroke="#1c1816" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1 }} /></svg></div></Stage>, title: 'One player draws', body: 'The witness picks a word and draws it live. No letters, no numbers.' },
      { art: <Stage from="rgba(255,159,90,0.3)" to="#2a160a"><div className="flex flex-col items-end gap-2"><Float d={0}><Bubble>kucing?</Bubble></Float><Float d={1}><Bubble>singa?</Bubble></Float><Float d={2}><Bubble tone="#30d158" color="#04120a">matahari ✓</Bubble></Float></div></Stage>, title: 'Everyone races to guess', body: 'Type guesses as fast as you can. The first right guess scores the most.' },
      { art: <Stage from="rgba(255,214,10,0.28)" to="#2a160a"><Float><div className="text-[64px]">🏆</div></Float></Stage>, title: 'Take turns', body: 'Everyone gets to draw. Most points after the last round wins.' }
    ]
  },
  cases: {
    name: 'Case of the Day', tint: '#30d158', slides: [
      { art: <Stage from="rgba(48,209,88,0.3)" to="#0b1a10"><Float><div className="rounded-[8px] bg-[#f2e3c0] px-4 py-3 text-[13px] leading-5 text-[#2a1d0c] shadow-xl" style={{ fontFamily: "'Special Elite', monospace" }}>Pelakunya bukan<br />yang memakai topi.</div></Float></Stage>, title: 'Read the clues', body: 'Every case gives a handful of clues about who, where and with what.' },
      { art: <Stage from="rgba(48,209,88,0.3)" to="#0b1a10"><div className="grid grid-cols-3 gap-1 rounded-[8px] bg-[#e2c48a] p-2">{['✓', '✗', '✗', '✗', '', '✓', '✗', '✓', ''].map((m, k) => <motion.span key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 * k }} className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-black/10 text-[18px] font-bold" style={{ color: m === '✓' ? '#1f6a42' : '#8e1a14' }}>{m}</motion.span>)}</div></Stage>, title: 'Fill the grid', body: 'Tap to mark what can’t be true. When only one option is left, it must be the answer.' },
      { art: <Stage from="rgba(255,69,58,0.3)" to="#0b1a10"><Float><div className="text-[64px]">🕵️</div></Float></Stage>, title: 'Name the culprit', body: 'A story in six cases, then a new case every day: Normal, Hard or Nightmare.' }
    ]
  },
  deepcover: {
    name: 'Deep Cover', tint: '#9db8ff', slides: [
      { art: <Stage from="rgba(157,184,255,0.35)" to="#0a1030"><div className="h-20 w-20 rounded-full" style={{ background: 'radial-gradient(circle at 36% 32%, #fff, #eef1fa 42%, #c4cbe0 82%)', boxShadow: '0 0 40px rgba(238,241,250,0.35)' }} /><Float className="absolute bottom-6" y={12}><div className="text-[44px]">🦋</div></Float></Stage>, title: 'Fly Luna to the moon', body: 'Each case names a category. Give one answer and Luna flies up.' },
      { art: <Stage from="rgba(157,184,255,0.3)" to="#0a1030"><div className="flex items-end gap-3">{[['kucing', 10, '#8d99b3'], ['kukang', 150, '#c2b3ff'], ['binturong', 850, '#ffe7a8']].map(([w, m, c], k) => <motion.div key={w as string} className="flex flex-col items-center" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.2 * k }}><div className="w-14 rounded-t-[10px]" style={{ height: 24 + k * 44, background: `linear-gradient(180deg, ${c}, transparent)` }} /><div className="mt-1 text-[13px] font-semibold" style={{ color: c as string }}>{w}</div><div className="text-[11px] text-white/60">+{m} m</div></motion.div>)}</div></Stage>, title: 'Rare answers fly higher', body: 'An answer everyone would give is a hop. One few people think of sends her soaring.' },
      { art: <Stage from="rgba(255,231,168,0.35)" to="#0a1030"><Float><div className="text-[60px]">🌝</div></Float></Stage>, title: 'Find the eclipse answer', body: 'Every case hides one secret answer worth the most of all. Six tries, thirty seconds.' },
      { art: <Stage from="rgba(157,184,255,0.3)" to="#0a1030"><div className="flex gap-3">{[0, 1, 2].map((k) => <Float key={k} d={k} y={14}><div className="text-[40px]">🦋</div></Float>)}</div></Stage>, title: 'Daily, Ascent, or together', body: 'Seven cases a day, a long Ascent, or a room for up to six where every Luna flies at once.' }
    ]
  },
  casino: {
    name: 'Casino Heist', tint: '#ff375f', slides: [
      { art: <Stage from="rgba(255,55,95,0.35)" to="#2a0a14"><div className="flex gap-2 text-[52px]">{['🃏', '🎰', '🎲'].map((e, k) => <Float key={e} d={k}>{e}</Float>)}</div></Stage>, title: 'Four tables', body: 'Blackjack, roulette, slots and dice, played with casino chips (never your coins).' },
      { art: <Stage from="rgba(255,159,10,0.3)" to="#2a0a14"><div className="w-48"><div className="mb-1 flex justify-between text-[12px] font-semibold text-white/70"><span>Kecurigaan</span><span>73%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-white/15"><motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, #ff9f0a, #ff453a)' }} initial={{ width: '10%' }} animate={{ width: '73%' }} transition={{ duration: 1.6 }} /></div></div></Stage>, title: 'The house is watching', body: 'Win big and suspicion climbs. Too much, and you are shown the door.' },
      { art: <Stage from="rgba(255,214,10,0.3)" to="#2a0a14"><Float><div className="text-[64px]">🔐</div></Float></Stage>, title: 'Crack the vault', body: 'When you are ready, try the heist: beat the lock before the guard comes back.' }
    ]
  }
};

export const tutorialSeen = (g: TutGame) => !!getPrefs().tutSeen?.[g];
export const markTutorial = (g: TutGame) => setPrefs({ tutSeen: { ...(getPrefs().tutSeen ?? {}), [g]: true } });

export function SlideTutorial({ game, onClose }: { game: TutGame; onClose: () => void }) {
  const tut = TUTORIALS[game];
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const last = i === tut.slides.length - 1;
  const go = (n: number) => { if (n < 0 || n >= tut.slides.length) return; sfx.select(); setDir(n > i ? 1 : -1); setI(n); };
  const done = () => { markTutorial(game); sfx.click(); onClose(); };
  const s = tut.slides[i];
  return (
    <motion.div data-tutorial={game} className="ios fixed inset-0 z-[80] flex flex-col" style={{ fontFamily: IOS.font, color: IOS.label, background: 'rgba(0,0,0,0.86)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))]">
        <div className="flex h-11 items-center justify-between">
          <span className="text-[13px] font-semibold uppercase tracking-[0.06em]" style={{ color: tut.tint }}>{t('How to play')} · {tut.name}</span>
          <button type="button" onClick={done} className="h-11 px-1 text-[17px]" style={{ color: tut.tint }}>{t('Skip')}</button>
        </div>
        <div className="relative flex flex-1 items-center overflow-hidden">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div key={i} className="w-full" custom={dir} initial={{ opacity: 0, x: 60 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 * dir }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} onDragEnd={(_, info) => { if (info.offset.x < -60) go(i + 1); else if (info.offset.x > 60) go(i - 1); }}>
              {s.art}
              <h2 className="mt-8 text-center text-[28px] font-bold leading-[34px] tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{t(s.title)}</h2>
              <p className="mx-auto mt-2 max-w-[24rem] text-center text-[17px] leading-[22px]" style={{ color: IOS.label2 }}>{t(s.body)}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex justify-center gap-2 py-5" aria-hidden>
          {tut.slides.map((_, k) => <motion.span key={k} className="h-2 rounded-full" animate={{ width: k === i ? 20 : 8, background: k === i ? tut.tint : 'rgba(235,235,245,0.3)' }} transition={SPRING} />)}
        </div>
        <div className="grid grid-cols-[auto_1fr] gap-3">
          <IosButton kind="gray" tint={IOS.label} disabled={i === 0} onClick={() => go(i - 1)} className="w-[96px]">{t('Back')}</IosButton>
          <IosButton id="tut-next" tint={tut.tint} ink="#05060c" onClick={() => (last ? done() : go(i + 1))}>{last ? t('Start playing') : t('Next')}</IosButton>
        </div>
      </div>
    </motion.div>
  );
}

/** Shows a game's tutorial on the player's first visit. */
export function TutorialGate({ game }: { game: TutGame }) {
  // automated test browsers skip it unless a test asks for it
  const [open, setOpen] = useState(() => !tutorialSeen(game) && (typeof navigator === 'undefined' || !navigator.webdriver || (() => { try { return !!localStorage.getItem('nightfall.tut.test'); } catch { return false; } })()));
  return <AnimatePresence>{open && <SlideTutorial game={game} onClose={() => setOpen(false)} />}</AnimatePresence>;
}
