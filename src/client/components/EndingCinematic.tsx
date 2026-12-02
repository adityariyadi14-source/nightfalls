import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ClientView, WinInfo } from '../../engine';
import { Avatar } from './Avatar';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

type Team = WinInfo['team'];

const LOOK: Record<Team, { color: string; bg: string; title: string; line: string }> = {
  mafia: { color: '#ff2b3d', bg: 'radial-gradient(ellipse at 50% 40%, #3a0006 0%, #0a0000 60%, #000 100%)', title: 'The Mafia Wins', line: 'The town belongs to them now.' },
  town: { color: '#ffe2a8', bg: 'linear-gradient(#0b0e1a 0%, #3b2a3a 45%, #c76b3a 80%, #f4b860 100%)', title: 'The Town Wins', line: 'The sun rises on a safe town.' },
  neutral: { color: '#c49cff', bg: 'radial-gradient(ellipse at 50% 45%, #1c0a33 0%, #060210 70%)', title: 'A Stranger Wins', line: 'Nobody saw it coming.' },
  draw: { color: '#b8b8b8', bg: 'radial-gradient(ellipse at 50% 45%, #1a1a1a 0%, #050505 70%)', title: 'Nobody Wins', line: 'The town is empty.' }
};

/** Blood drips for the Mafia ending. */
function Blood() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0">
      {Array.from({ length: 22 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block rounded-b-full"
          style={{ left: `${(i * 4.7) % 100}%`, width: 4 + (i % 4) * 3, background: 'linear-gradient(#5a0008, #c40a1e)' }}
          initial={{ height: 0 }}
          animate={{ height: `${18 + ((i * 37) % 55)}vh` }}
          transition={{ delay: 2.9 + (i % 7) * 0.12, duration: 2.6, ease: [0.4, 0, 0.6, 1] }}
        />
      ))}
    </div>
  );
}

/** Sunrise rays for the Town ending. */
function Sunrise() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div className="absolute h-[60vmin] w-[60vmin] rounded-full" style={{ left: 'calc(50% - 30vmin)', background: 'radial-gradient(circle, #fff3c4 0%, #ffcf6a 40%, transparent 70%)' }} initial={{ top: '95%' }} animate={{ top: '45%' }} transition={{ duration: 2.4, ease: 'easeOut' }} />
      <motion.div className="absolute h-[220vmax] w-[220vmax]" style={{ left: 'calc(50% - 110vmax)', top: 'calc(60% - 110vmax)', background: 'repeating-conic-gradient(from 0deg, rgba(255,230,170,0.16) 0deg 6deg, transparent 6deg 18deg)' }} initial={{ opacity: 0, rotate: 0 }} animate={{ opacity: 1, rotate: 30 }} transition={{ opacity: { delay: 1.6, duration: 1.2 }, rotate: { duration: 30, ease: 'linear' } }} />
      {Array.from({ length: 16 }, (_, i) => (
        <motion.span key={i} className="absolute block h-1.5 w-1.5 rounded-full bg-[#fff3c4]" style={{ left: `${(i * 61) % 100}%`, bottom: 0, boxShadow: '0 0 10px #ffe2a8' }} initial={{ y: 0, opacity: 0 }} animate={{ y: '-90vh', opacity: [0, 1, 0] }} transition={{ delay: 2 + (i % 8) * 0.2, duration: 4 }} />
      ))}
    </div>
  );
}

/** Static and glitch bars for neutral / draw endings. */
function Static({ color }: { color: string }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      {Array.from({ length: 10 }, (_, i) => (
        <motion.div key={i} className="absolute inset-x-0 h-[3vh]" style={{ top: `${(i * 23) % 100}%`, background: color, mixBlendMode: 'screen' }} animate={{ opacity: [0, 0.25, 0], x: ['-5%', '5%', '0%'] }} transition={{ repeat: Infinity, duration: 0.6 + (i % 3) * 0.3, delay: i * 0.13 }} />
      ))}
    </div>
  );
}

/** Full-screen ending: team reveal, then your personal result, then the results page. */
export function EndingCinematic({ view, onDone }: { view: ClientView; onDone: () => void }) {
  const win = view.winner!;
  const look = LOOK[win.team];
  const me = view.me;
  const iWon = me ? win.winners.includes(me.id) : null;
  const winners = view.players.filter((p) => win.winners.includes(p.id));
  const mafia = win.team === 'mafia';
  // the Mafia stinger hits at ~2.9s, the Town fanfare peaks at ~2.1s
  const hit = mafia ? 2.9 : win.team === 'town' ? 1.9 : 0.6;
  const [stage, setStage] = useState(0); // 0 build-up, 1 title, 2 personal
  useEffect(() => {
    sfx.stinger(win.team);
    const a = setTimeout(() => setStage(1), hit * 1000);
    const b = setTimeout(() => { setStage(2); iWon === null ? null : iWon ? sfx.reveal() : sfx.death(); }, hit * 1000 + 2600);
    const c = setTimeout(onDone, hit * 1000 + 6200);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, []);
  return (
    <motion.div className="fixed inset-0 z-[60] flex cursor-pointer flex-col items-center justify-center overflow-hidden" style={{ background: look.bg }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.8 } }} onClick={onDone}>
      {mafia && stage === 0 && <motion.div className="absolute inset-0 bg-[#7a0010]" animate={{ opacity: [0, 0.35, 0, 0.3, 0, 0.22, 0] }} transition={{ duration: 2.6, times: [0, 0.08, 0.3, 0.38, 0.6, 0.68, 1] }} />}
      {mafia && <Blood />}
      {win.team === 'town' && <Sunrise />}
      {(win.team === 'neutral' || win.team === 'draw') && <Static color={look.color} />}
      {mafia && stage >= 1 && <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />}

      <div className="relative flex flex-col items-center px-6 text-center">
        <AnimatePresence mode="wait">
          {stage === 0 && (
            <motion.p key="pre" className="font-mono text-[12px] uppercase tracking-[0.5em]" style={{ color: look.color }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.6, 1] }} exit={{ opacity: 0 }} transition={{ duration: 1.6 }}>
              {mafia ? t('The last light goes out…') : win.team === 'town' ? t('The night is over…') : t('Something is wrong…')}
            </motion.p>
          )}
          {stage >= 1 && (
            <motion.div key="title" className="flex flex-col items-center">
              <motion.h1
                className="title glitch text-[clamp(3.2rem,13vw,8rem)] leading-[0.9]"
                style={{ color: look.color, textShadow: `0 0 30px ${look.color}88` }}
                initial={mafia ? { scale: 3, opacity: 0 } : { y: 40, opacity: 0 }}
                animate={mafia ? { scale: 1, opacity: 1 } : { y: 0, opacity: 1 }}
                transition={mafia ? { type: 'spring', stiffness: 380, damping: 18 } : { duration: 1, ease: 'easeOut' }}
              >
                {t(look.title)}
              </motion.h1>
              <motion.p className="mt-3 text-[13px] uppercase tracking-[0.3em] text-fg/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>{t(look.line)}</motion.p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {winners.slice(0, 8).map((p, i) => (
                  <motion.div key={p.id} className="flex flex-col items-center gap-1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 + i * 0.12 }}>
                    <div style={mafia ? { filter: 'drop-shadow(0 0 10px #ff2b3d)' } : { filter: `drop-shadow(0 0 10px ${look.color})` }}><Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={54} dead={!p.alive} /></div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-fg">{p.name}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {stage >= 2 && iWon !== null && (
          <motion.div
            className={`mt-8 border-4 px-6 py-2 font-display text-5xl uppercase tracking-widest ${iWon ? '' : 'death-shake'}`}
            style={{ color: iWon ? '#78ec96' : '#ff3446', borderColor: iWon ? '#78ec96' : '#ff3446', textShadow: `0 0 24px ${iWon ? '#78ec96' : '#ff3446'}` }}
            initial={{ scale: 2.6, opacity: 0, rotate: -14 }}
            animate={{ scale: 1, opacity: 1, rotate: -6 }}
            transition={{ type: 'spring', stiffness: 320, damping: 15 }}
          >
            {iWon ? t('You win') : t('You lose')}
          </motion.div>
        )}
      </div>
      {stage >= 2 && iWon === false && <motion.div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 160px rgba(160,0,12,0.9)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} />}
      <div className="absolute bottom-6 font-mono text-[10px] uppercase tracking-[0.3em] text-fg/50" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>{t('Tap to continue')}</div>
    </motion.div>
  );
}
