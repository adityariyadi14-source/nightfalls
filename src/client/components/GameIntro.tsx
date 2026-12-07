import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GLYPHS } from '../screens/Home';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { isCalm } from '../lib/motion';

/* ============================================================ a title card for every game
 * Walking into a game (once per visit to the site): the screen goes dark, the game's mark lights up, its
 * name comes in letter by letter over a line of its colour, a short line sets the mood, and the card
 * slides away. Tap to skip. Automated test browsers skip it unless a test asks for it. */

export type IntroGame = 'mafia' | 'undercover' | 'coldcase' | 'sketch' | 'cases' | 'deepcover' | 'casino' | 'alibi';
const LOOK: Record<IntroGame, { name: string; line: string; color: string; bg: string; sound: () => void }> = {
  mafia: { name: 'MAFIA', line: 'Trust no one after dark.', color: '#ff453a', bg: 'radial-gradient(60% 60% at 50% 45%, #3a0a10, #050203 75%)', sound: () => sfx.stab() },
  undercover: { name: 'UNDERCOVER', line: 'One of you has a different word.', color: '#ffb13d', bg: 'radial-gradient(60% 60% at 50% 45%, #3a2410, #060402 75%)', sound: () => sfx.stamp() },
  coldcase: { name: 'COLD CASE', line: 'Old files. New eyes.', color: '#64d2ff', bg: 'radial-gradient(60% 60% at 50% 45%, #0b2a36, #020507 75%)', sound: () => sfx.paper() },
  sketch: { name: 'SKETCH ARTIST', line: 'Draw what the witness saw.', color: '#ff9f5a', bg: 'radial-gradient(60% 60% at 50% 45%, #3a1e0e, #060302 75%)', sound: () => sfx.pencil() },
  cases: { name: 'CASE OF THE DAY', line: 'One case. Every day.', color: '#30d158', bg: 'radial-gradient(60% 60% at 50% 45%, #0b2a16, #020603 75%)', sound: () => sfx.paper() },
  deepcover: { name: 'DEEP COVER', line: 'Fly Luna to the red moon.', color: '#8fb8ff', bg: 'radial-gradient(60% 60% at 50% 45%, #121c44, #02030a 75%)', sound: () => sfx.oracle() },
  casino: { name: 'CASINO HEIST', line: 'The house is always watching.', color: '#ff375f', bg: 'radial-gradient(60% 60% at 50% 45%, #3a0a1a, #050203 75%)', sound: () => sfx.chip() },
  alibi: { name: 'ALIBI', line: 'Everyone remembers. One of you lies.', color: '#f5c26b', bg: 'radial-gradient(60% 60% at 50% 45%, #3a2a10, #060402 75%)', sound: () => sfx.flame() }
};

const seen = (g: IntroGame) => { try { return sessionStorage.getItem(`nightfall.gintro.${g}`) === '1'; } catch { return false; } };
const mark = (g: IntroGame) => { try { sessionStorage.setItem(`nightfall.gintro.${g}`, '1'); } catch { /* private mode */ } };
const allowed = () => typeof navigator === 'undefined' || !navigator.webdriver || (() => { try { return !!localStorage.getItem('nightfall.gintro.test'); } catch { return false; } })();

export function GameIntro({ game }: { game: IntroGame }) {
  const [open, setOpen] = useState(() => !seen(game) && allowed());
  const look = LOOK[game];
  const calm = isCalm();
  useEffect(() => {
    if (!open) return;
    mark(game);
    const a = setTimeout(() => look.sound(), 350);
    const b = setTimeout(() => setOpen(false), calm ? 1200 : 2600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [open]);
  const letters = t(look.name).split('');
  return (
    <AnimatePresence>
      {open && (
        <motion.div data-game-intro={game} className="fixed inset-0 z-[95] flex flex-col items-center justify-center overflow-hidden px-6 text-center" style={{ background: look.bg }}
          initial={{ opacity: 1 }} exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.6, ease: [0.7, 0, 0.3, 1] }} onClick={() => setOpen(false)}>
          {/* the game's mark lights up */}
          <motion.div className="relative" style={{ width: 'clamp(64px, 14vw, 110px)', height: 'clamp(64px, 14vw, 110px)', color: look.color }} initial={{ scale: 0.4, opacity: 0, filter: 'blur(8px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.6, ease: [0.2, 0.9, 0.3, 1.2] }}>
            <div className="absolute -inset-[80%] rounded-full" style={{ background: `radial-gradient(circle, ${look.color}55, transparent 65%)` }} />
            <div className="relative h-full w-full">{GLYPHS[game]}</div>
          </motion.div>
          {/* the name, letter by letter */}
          <div className="title mt-6 flex flex-wrap justify-center leading-none text-white" style={{ fontSize: 'clamp(2.4rem, 9vw, 5.5rem)', letterSpacing: '0.06em', textShadow: `0 0 28px ${look.color}88` }}>
            {letters.map((c, i) => <motion.span key={i} style={{ whiteSpace: 'pre' }} initial={{ opacity: 0, y: '35%', filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: (calm ? 0 : 0.35) + i * (calm ? 0 : 0.045), duration: 0.4 }}>{c}</motion.span>)}
          </div>
          <motion.div className="mt-3 h-[3px] origin-center rounded-full" style={{ width: 'min(60vw, 320px)', background: look.color }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: calm ? 0 : 0.8, duration: 0.6 }} />
          <motion.p className="mt-4 text-[15px] tracking-wide text-white/75" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: calm ? 0 : 1.15, duration: 0.5 }}>{t(look.line)}</motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
