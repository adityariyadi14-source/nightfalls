import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LINES, type LineId } from '../../shared/voice';
import { Avatar } from '../components/Avatar';
import { RoleIcon } from '../components/Icon';
import { ROLES, type RoleId } from '../../engine';
import { getPrefs } from '../lib/prefs';
import { playLine, preloadVoice, stopLine } from '../lib/voice';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ the Mafia tutorial video
 * Plays on the host's screen (often a TV) before the cards are dealt, while everyone else waits.
 * Ten short animated scenes, each with a narrator line (the recording when there is one) and the same
 * words as subtitles, so it works with the sound off too. Skip sits top right. */

const SCENES: LineId[] = ['tut_1', 'tut_2', 'tut_3', 'tut_4', 'tut_5', 'tut_6', 'tut_7', 'tut_8', 'tut_9', 'tut_10'];
const RED = '#e0303f', BLUE = '#5aa8ff', GOLD = '#f2c94a';

const caption = (id: LineId) => (getPrefs().lang === 'en' ? LINES[id].en : LINES[id].id);

export function TutorialVideo({ onDone }: { onDone: () => void }) {
  const [k, setK] = useState(-1); // -1: the title card
  const [ending, setEnding] = useState(false);
  const done = useRef(false);
  const finish = () => { if (done.current) return; done.current = true; stopLine(); setEnding(true); setTimeout(onDone, 1400); };
  useEffect(() => { preloadVoice(SCENES); const a = setTimeout(() => setK(0), 2600); return () => { clearTimeout(a); stopLine(); }; }, []);
  useEffect(() => {
    if (k < 0 || done.current) return;
    if (k >= SCENES.length) { finish(); return; }
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    const words = caption(SCENES[k]).length;
    void playLine(SCENES[k]).then((dur) => {
      if (!alive) return;
      // long enough to hear the line, and to read it when there is no sound
      const ms = Math.max(dur * 1000 + 900, words * 62 + 1800) - (Date.now() - started);
      timer = setTimeout(() => alive && setK((x) => x + 1), Math.max(600, ms));
    });
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [k]);
  const id = k >= 0 && k < SCENES.length ? SCENES[k] : null;
  return (
    <motion.div data-tutorial-video className="fixed inset-0 z-[90] flex items-center justify-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* the picture, 16:9, as big as the screen allows */}
      <div className="relative aspect-video w-[min(100vw,177.78vh)] overflow-hidden" style={{ background: 'radial-gradient(70% 60% at 50% 35%, #1a1030, #07060d 70%)' }}>
        <Grain />
        <AnimatePresence mode="wait">
          {k < 0 && <TitleCard key="title" />}
          {id && <motion.div key={id} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.6 }}><Scene id={id} /></motion.div>}
          {ending && <motion.div key="end" className="absolute inset-0 flex flex-col items-center justify-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="title text-[clamp(2rem,7vw,5rem)] tracking-[0.12em] text-white">{t('Dealing the cards…')}</div>
          </motion.div>}
        </AnimatePresence>
        {/* subtitles */}
        <AnimatePresence mode="wait">
          {id && !ending && (
            <motion.div key={id} className="absolute inset-x-[6%] bottom-[7%] text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
              <span className="inline rounded-md px-3 py-1 text-[clamp(13px,2.1vw,26px)] font-semibold leading-[1.6] text-white [box-decoration-break:clone]" style={{ background: 'rgba(0,0,0,0.62)' }}>{caption(id)}</span>
            </motion.div>
          )}
        </AnimatePresence>
        {/* progress */}
        <div className="absolute inset-x-0 bottom-0 flex gap-1 p-2">
          {SCENES.map((s, i) => <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"><motion.span className="block h-full rounded-full" style={{ background: RED }} initial={false} animate={{ width: i < k || ending ? '100%' : i === k ? ['0%', '100%'] : '0%' }} transition={i === k ? { duration: 7, ease: 'linear' } : { duration: 0.2 }} /></span>)}
        </div>
      </div>
      {/* skip, top right of the host's screen */}
      {!ending && (
        <button type="button" data-skip-tutorial onClick={() => { sfx.click(); finish(); }} className="fixed right-4 top-[max(16px,env(safe-area-inset-top))] z-[91] flex items-center gap-2 rounded-full border border-white/30 bg-black/60 px-4 py-2 text-[14px] font-bold uppercase tracking-wider text-white backdrop-blur hover:bg-white hover:text-black">
          {t('Skip')} <span aria-hidden>⏭</span>
        </button>
      )}
    </motion.div>
  );
}

/** What the other players see meanwhile. */
export function TutorialWait() {
  return (
    <div data-tutorial-wait className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black px-6 text-center" style={{ background: 'radial-gradient(60% 50% at 50% 40%, #2a0b12, #000 70%)' }}>
      <motion.div className="title text-glow text-[clamp(4.5rem,22vw,10rem)] leading-none tracking-[0.06em] text-white" animate={{ opacity: [0.85, 1, 0.85] }} transition={{ duration: 3, repeat: Infinity }}>MAFIA</motion.div>
      <p className="mt-4 max-w-sm text-[16px] leading-relaxed text-white/80">{t('Watch the tutorial on your host’s screen.')}</p>
      <div className="mt-6 flex gap-1.5">{[0, 1, 2].map((i) => <motion.span key={i} className="h-2 w-2 rounded-full" style={{ background: RED }} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />)}</div>
    </div>
  );
}

// ------------------------------------------------------------------ pieces
function Grain() {
  return <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }} />;
}

function TitleCard() {
  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="text-[clamp(10px,1.6vw,18px)] font-bold uppercase tracking-[0.5em] text-white/60" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>Nightfalls</motion.div>
      <motion.div className="title text-glow text-[clamp(3rem,14vw,11rem)] leading-none text-white" initial={{ scale: 1.3, opacity: 0, filter: 'blur(12px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}>MAFIA</motion.div>
      <motion.div className="mt-2 text-[clamp(11px,1.8vw,20px)] uppercase tracking-[0.3em]" style={{ color: RED }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>{t('How to play')}</motion.div>
    </motion.div>
  );
}

const Pct = ({ x, y, children, className = '' }: { x: number; y: number; children: React.ReactNode; className?: string }) => (
  <div className={`absolute -translate-x-1/2 -translate-y-1/2 ${className}`} style={{ left: `${x}%`, top: `${y}%` }}>{children}</div>
);
const face = (i: number, size = 'clamp(34px,6vw,72px)') => <div style={{ width: size, height: size }} className="overflow-hidden rounded-full"><AvatarFill i={i} /></div>;
function AvatarFill({ i }: { i: number }) { return <div className="h-full w-full [&>div]:!h-full [&>div]:!w-full"><Avatar index={i} size={72} ring={false} /></div>; }
function RoleChip({ role, delay = 0 }: { role: RoleId; delay?: number }) {
  const r = ROLES[role];
  return (
    <motion.div className="flex flex-col items-center gap-1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, type: 'spring', stiffness: 220, damping: 18 }}>
      <span className="flex items-center justify-center rounded-xl border-2" style={{ width: 'clamp(38px,6.5vw,78px)', height: 'clamp(38px,6.5vw,78px)', borderColor: r.color, background: `${r.color}22`, color: r.color }}><RoleIcon role={role} size={44} /></span>
      <span className="text-[clamp(9px,1.3vw,15px)] font-bold uppercase tracking-wider" style={{ color: r.color }}>{t(r.name)}</span>
    </motion.div>
  );
}

function Moon({ red }: { red?: boolean }) {
  return <motion.div className="absolute right-[10%] top-[10%] rounded-full" style={{ width: '9%', aspectRatio: '1', background: red ? 'radial-gradient(circle at 35% 35%, #ff8a8a, #a3121e)' : 'radial-gradient(circle at 35% 35%, #fffbe8, #c9c2a8)', boxShadow: `0 0 60px ${red ? '#e0303f' : '#fff6c8'}88` }} animate={{ y: [0, -6, 0] }} transition={{ duration: 6, repeat: Infinity }} />;
}
function Town({ lit = 0.8 }: { lit?: number }) {
  const houses = [[4, 22, 30], [16, 16, 40], [27, 20, 28], [40, 14, 46], [52, 22, 34], [66, 18, 42], [78, 20, 30], [88, 14, 38]];
  return (
    <div className="absolute inset-x-0 bottom-0 h-[42%]">
      {houses.map(([x, w, h], i) => (
        <div key={i} className="absolute bottom-0" style={{ left: `${x}%`, width: `${w}%`, height: `${h * 2}%`, background: '#0c0a14', borderTop: '2px solid #1c1830' }}>
          {[0, 1, 2].map((j) => <motion.span key={j} className="absolute h-[12%] w-[14%]" style={{ left: `${18 + j * 28}%`, top: '22%', background: GOLD }} animate={{ opacity: [lit, lit * 0.2, lit] }} transition={{ duration: 2 + ((i + j) % 3), repeat: Infinity, delay: (i * 0.7 + j) % 3 }} />)}
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ the scenes
function Scene({ id }: { id: LineId }) {
  switch (id) {
    case 'tut_1':
      return (
        <>
          <Moon />
          <Town />
          <motion.div className="absolute bottom-[30%] left-[46%] flex gap-[1.2vw]" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1] }} transition={{ delay: 2.4, duration: 1 }}>
            <motion.span className="h-[0.8vw] w-[0.8vw] rounded-full" style={{ background: RED, boxShadow: `0 0 12px ${RED}` }} animate={{ opacity: [1, 0.1, 1] }} transition={{ duration: 3, repeat: Infinity }} />
            <motion.span className="h-[0.8vw] w-[0.8vw] rounded-full" style={{ background: RED, boxShadow: `0 0 12px ${RED}` }} animate={{ opacity: [1, 0.1, 1] }} transition={{ duration: 3, repeat: Infinity }} />
          </motion.div>
        </>
      );
    case 'tut_2':
      return (
        <div className="absolute inset-0 grid grid-cols-2">
          <motion.div className="flex flex-col items-center justify-center gap-[3%]" style={{ background: `linear-gradient(90deg, ${BLUE}22, transparent)` }} initial={{ x: '-30%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.7 }}>
            <div className="title text-[clamp(1.6rem,5vw,4.5rem)]" style={{ color: BLUE }}>{t('Town')}</div>
            <div className="flex gap-[1.5vw]"><RoleChip role="citizen" delay={0.4} /><RoleChip role="doctor" delay={0.55} /><RoleChip role="detective" delay={0.7} /><RoleChip role="sheriff" delay={0.85} /></div>
          </motion.div>
          <motion.div className="flex flex-col items-center justify-center gap-[3%]" style={{ background: `linear-gradient(270deg, ${RED}26, transparent)` }} initial={{ x: '30%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.7, delay: 0.2 }}>
            <div className="title text-[clamp(1.6rem,5vw,4.5rem)]" style={{ color: RED }}>{t('Mafia')}</div>
            <div className="flex gap-[1.5vw]"><RoleChip role="mafia" delay={0.6} /><RoleChip role="godfather" delay={0.75} /></div>
            <motion.div className="mt-[3%] flex items-center gap-2 text-[clamp(9px,1.4vw,16px)] uppercase tracking-wider text-white/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.5 }}>+ {t('Neutral')}: <RoleChip role="jester" delay={3.6} /></motion.div>
          </motion.div>
          <motion.div className="absolute left-1/2 top-[10%] h-[80%] w-[2px] -translate-x-1/2 bg-white/20" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.8 }} />
        </div>
      );
    case 'tut_3':
      return (
        <>
          <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: 900 }}>
            <motion.div className="relative" style={{ width: '20%', aspectRatio: '0.68', transformStyle: 'preserve-3d' }} initial={{ y: '60%', rotateY: 0 }} animate={{ y: 0, rotateY: [0, 0, 180, 180] }} transition={{ duration: 4.5, times: [0, 0.3, 0.55, 1] }}>
              <div className="absolute inset-0 flex items-center justify-center rounded-xl border-2" style={{ backfaceVisibility: 'hidden', borderColor: '#3a2a40', background: 'repeating-linear-gradient(45deg, #1c1022 0 8px, #241428 8px 16px)' }}><span className="title text-[clamp(1rem,3vw,2.6rem)] text-white/40">?</span></div>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl border-2" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', borderColor: ROLES.doctor.color, background: '#0d1418' }}>
                <span style={{ color: ROLES.doctor.color }}><RoleIcon role="doctor" size={72} /></span>
                <span className="title text-[clamp(0.9rem,2.6vw,2.2rem)]" style={{ color: ROLES.doctor.color }}>{t(ROLES.doctor.name)}</span>
              </div>
            </motion.div>
          </div>
          <motion.div className="absolute left-[64%] top-[30%] text-[clamp(2rem,7vw,6rem)]" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 3.2, type: 'spring' }}>🤫</motion.div>
        </>
      );
    case 'tut_4':
      return (
        <>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #05040c, #120a1e)' }} />
          <Moon />
          {[0, 1, 2, 3, 4].map((i) => <Pct key={i} x={18 + i * 16} y={58}><motion.div animate={i === 2 ? { opacity: [1, 1, 0.35] } : {}} transition={{ delay: 2.2, duration: 1 }}>{face(i + 2)}</motion.div></Pct>)}
          {/* the Mafia's knife on one, the doctor's shield, the detective's lens on another */}
          <Pct x={50} y={34}><motion.span className="block text-[clamp(1.6rem,4.5vw,4rem)]" style={{ color: RED }} initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}><RoleIcon role="mafia" size={64} /></motion.span></Pct>
          <Pct x={50} y={58}><motion.span className="block rounded-full" style={{ width: 'clamp(46px,8vw,96px)', height: 'clamp(46px,8vw,96px)', border: `3px solid ${ROLES.doctor.color}`, boxShadow: `0 0 24px ${ROLES.doctor.color}` }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 3.4, type: 'spring' }} /></Pct>
          <Pct x={82} y={36}><motion.span className="block" style={{ color: ROLES.detective.color }} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 5 }}><RoleIcon role="detective" size={64} /></motion.span></Pct>
        </>
      );
    case 'tut_5':
      return (
        <div className="absolute inset-0 flex items-center justify-center gap-[6%]">
          <motion.div className="relative flex flex-col items-center justify-center rounded-[2vw] border-2 border-white/30 bg-[#0d0d16]" style={{ width: '18%', aspectRatio: '0.55' }} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <svg viewBox="0 0 100 100" className="w-[60%]"><circle cx="50" cy="50" r="40" fill="none" stroke="#2a2a3a" strokeWidth="10" /><motion.circle cx="50" cy="50" r="40" fill="none" stroke={GOLD} strokeWidth="10" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 2.4, delay: 0.6 }} transform="rotate(-90 50 50)" /></svg>
            <motion.span className="mt-2 text-[clamp(10px,1.5vw,18px)] font-bold uppercase tracking-wider" style={{ color: GOLD }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3 }}>✓ {t('Task done')}</motion.span>
          </motion.div>
          <motion.div className="relative flex flex-col items-center justify-center rounded-xl border-2 p-[1.5%]" style={{ width: '16%', aspectRatio: '0.68', borderColor: GOLD, background: 'linear-gradient(160deg, #2a1e08, #120c04)' }} initial={{ rotate: 12, y: 80, opacity: 0 }} animate={{ rotate: -4, y: 0, opacity: 1 }} transition={{ delay: 4, type: 'spring', stiffness: 120 }}>
            <span className="text-[clamp(1.4rem,4vw,3.4rem)]">🃏</span>
            <span className="mt-1 text-center text-[clamp(9px,1.4vw,16px)] font-bold uppercase tracking-wider" style={{ color: GOLD }}>{t('Secret move')}</span>
          </motion.div>
        </div>
      );
    case 'tut_6':
      return (
        <>
          <motion.div className="absolute inset-0" initial={{ background: 'linear-gradient(180deg, #05040c, #120a1e)' }} animate={{ background: 'linear-gradient(180deg, #ffb070, #6a3a5a)' }} transition={{ duration: 2.5 }} />
          <motion.div className="absolute left-1/2 rounded-full" style={{ width: '14%', aspectRatio: '1', x: '-50%', background: 'radial-gradient(circle, #fff3c4, #ffb347)', boxShadow: '0 0 80px #ffb347' }} initial={{ top: '80%' }} animate={{ top: '18%' }} transition={{ duration: 2.5 }} />
          <Town lit={0.2} />
          <motion.div className="absolute left-1/2 top-[40%] flex -translate-x-1/2 items-center gap-[2vw] rounded-xl border border-white/20 bg-black/70 px-[2.5vw] py-[1.5vw]" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.8 }}>
            <div className="grayscale">{face(4, 'clamp(30px,5vw,60px)')}</div>
            <div><div className="text-[clamp(10px,1.6vw,20px)] font-bold uppercase tracking-wider text-white">✝ {t('Found at dawn')}</div><div className="text-[clamp(9px,1.3vw,16px)]" style={{ color: ROLES.citizen.color }}>{t(ROLES.citizen.name)}</div></div>
          </motion.div>
        </>
      );
    case 'tut_7': {
      const bubbles = [[22, 30, '?', 0.6], [48, 22, '!', 1.6], [74, 30, '…', 2.6], [34, 26, '?!', 3.6]] as const;
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => <Pct key={i} x={14 + i * 18} y={64}>{face(i + 6)}</Pct>)}
          {bubbles.map(([x, y, s, d], i) => (
            <Pct key={i} x={x} y={y}><motion.div className="rounded-2xl bg-white px-[1.6vw] py-[0.8vw] text-[clamp(1rem,3vw,2.6rem)] font-black text-black" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: d, type: 'spring' }}>{s}</motion.div></Pct>
          ))}
          <Pct x={86} y={44}><motion.span className="block text-[clamp(0.9rem,2vw,1.8rem)] font-bold" style={{ color: RED }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.6, 1] }} transition={{ delay: 4.6, duration: 1.4 }}>{t('liar?')}</motion.span></Pct>
        </>
      );
    }
    case 'tut_8': {
      const votes = [0, 1, 3, 1, 0];
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <Pct key={i} x={14 + i * 18} y={52}>
              <motion.div animate={i === 2 ? { y: [0, 0, -14], opacity: [1, 1, 0.4] } : {}} transition={{ delay: 3.4, duration: 1.2 }}>{face(i + 10)}</motion.div>
              <motion.div className="mx-auto mt-2 w-fit rounded-full px-2 text-[clamp(10px,1.6vw,20px)] font-bold text-white" style={{ background: votes[i] >= 3 ? RED : '#333' }} initial={{ scale: 0 }} animate={{ scale: votes[i] ? 1 : 0 }} transition={{ delay: 0.8 + i * 0.3, type: 'spring' }}>{votes[i]}</motion.div>
            </Pct>
          ))}
          <Pct x={50} y={22}><motion.div className="flex items-center gap-2 rounded-lg border-2 px-[1.5vw] py-[0.6vw]" style={{ borderColor: RED, color: RED }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 4.4, type: 'spring' }}><RoleIcon role="mafia" size={36} /><span className="title text-[clamp(1rem,3vw,2.6rem)]">{t('Mafia')}!</span></motion.div></Pct>
        </>
      );
    }
    case 'tut_9':
      return (
        <div className="absolute inset-0 grid grid-cols-2">
          <motion.div className="flex flex-col items-center justify-center gap-[4%]" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="title text-[clamp(1.2rem,3.6vw,3.2rem)]" style={{ color: BLUE }}>{t('Town wins')}</div>
            <div className="flex gap-[1vw]">{[0, 1].map((i) => <motion.span key={i} className="relative" initial={{ opacity: 1 }} animate={{ opacity: 0.35 }} transition={{ delay: 1 + i * 0.5 }}><span style={{ color: RED }}><RoleIcon role="mafia" size={58} /></span><motion.span className="absolute inset-0 flex items-center justify-center text-[clamp(1.4rem,4vw,3.4rem)] font-black text-white" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1 + i * 0.5 }}>✕</motion.span></motion.span>)}</div>
          </motion.div>
          <motion.div className="flex flex-col items-center justify-center gap-[4%]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.4 }}>
            <div className="title text-[clamp(1.2rem,3.6vw,3.2rem)]" style={{ color: RED }}>{t('Mafia wins')}</div>
            <div className="flex items-end gap-[2vw] text-[clamp(1rem,3vw,2.6rem)] font-black">
              <span className="flex gap-1" style={{ color: RED }}><RoleIcon role="mafia" size={50} /><RoleIcon role="mafia" size={50} /></span>
              <span className="text-white">=</span>
              <span className="flex gap-1" style={{ color: BLUE }}><RoleIcon role="citizen" size={50} /><RoleIcon role="citizen" size={50} /></span>
            </div>
          </motion.div>
        </div>
      );
    case 'tut_10':
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3%]">
          <motion.div className="flex items-center gap-3 text-[clamp(12px,2vw,24px)] text-white/80" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}><span className="text-[1.6em]">🤐</span>{t('Out of the game? Stay quiet.')}</motion.div>
          <motion.div className="title text-glow mt-[3%] text-[clamp(2.4rem,9vw,8rem)] leading-none text-white" initial={{ opacity: 0, scale: 1.4, filter: 'blur(10px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ delay: 2.6, duration: 0.9 }}>{t('Trust no one.')}</motion.div>
        </div>
      );
    default:
      return null;
  }
}
