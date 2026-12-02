import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { ClientView, MapId, PublicPlayer, VoteResult } from '../../engine';
import { ROLES } from '../../engine';
import { Avatar } from './Avatar';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

function Person({ x, y, s = 1, fill = '#d8d0c4' }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-25} r={4.2} fill={fill} />
      <path d="M-5 -20 Q0 -22 5 -20 L7 -6 L4 -6 L4 0 L1.2 0 L0 -8 L-1.2 0 L-4 0 L-4 -6 L-7 -6 Z" fill={fill} />
    </g>
  );
}

/** A torch-lit crowd along the bottom of the frame. */
function Crowd({ y = 90, torches = true }: { y?: number; torches?: boolean }) {
  return (
    <g>
      {Array.from({ length: 11 }, (_, i) => (
        <g key={i} transform={`translate(${6 + i * 15} ${y + (i % 2) * 2})`}>
          <circle cx={0} cy={-9} r={3.2} fill="#050405" />
          <path d="M-5 0 Q-5 -6 0 -6 Q5 -6 5 0 Z" fill="#050405" />
          {torches && i % 3 === 1 && (
            <g>
              <line x1={4} y1={-4} x2={6} y2={-16} stroke="#3a2a1a" strokeWidth={0.8} />
              <motion.ellipse cx={6} cy={-18} rx={1.6} ry={2.6} fill="#ffb347" animate={{ ry: [2.6, 3.2, 2.4, 2.9], opacity: [0.9, 1, 0.8, 1] }} transition={{ repeat: Infinity, duration: 0.5 }} style={{ filter: 'drop-shadow(0 0 3px #ff9a3c)' }} />
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

function Gallows({ step }: { step: number }) {
  const drop = step >= 2;
  return (
    <g>
      <rect width={160} height={90} fill="#0c0807" />
      <circle cx={130} cy={16} r={8} fill="#e6e1d3" opacity={0.7} />
      <motion.rect width={160} height={90} fill="#ff9a3c" animate={{ opacity: [0.05, 0.09, 0.05] }} transition={{ repeat: Infinity, duration: 0.7 }} />
      {/* frame */}
      <rect x={52} y={58} width={56} height={4} fill="#2a1d14" />
      <rect x={56} y={62} width={3} height={22} fill="#2a1d14" />
      <rect x={101} y={62} width={3} height={22} fill="#2a1d14" />
      <rect x={58} y={12} width={3} height={46} fill="#2a1d14" />
      <rect x={58} y={12} width={30} height={3} fill="#2a1d14" />
      <line x1={60} y1={22} x2={68} y2={14} stroke="#2a1d14" strokeWidth={2} />
      {/* trapdoor */}
      <motion.rect x={74} y={58} width={16} height={4} fill="#3a2a1d" animate={{ rotate: drop ? 80 : 0 }} transition={{ duration: 0.25 }} style={{ originX: '74px', originY: '60px' }} />
      {/* rope + victim */}
      <motion.g animate={drop ? { y: 10, rotate: [0, 6, -4, 3, 0] } : { y: 0 }} transition={drop ? { y: { duration: 0.25 }, rotate: { delay: 0.3, duration: 2.4 } } : {}} style={{ originX: '82px', originY: '15px' }}>
        <line x1={82} y1={15} x2={82} y2={30} stroke="#9a8a6a" strokeWidth={0.6} />
        <Person x={82} y={58} s={1.1} />
      </motion.g>
      <Crowd />
    </g>
  );
}

function Banished({ step }: { step: number }) {
  const out = step >= 2;
  return (
    <g>
      <rect width={160} height={90} fill="#0b0d12" />
      {/* storm outside the door */}
      <rect x={100} y={24} width={26} height={48} fill="#1a2030" />
      {Array.from({ length: 14 }, (_, i) => (
        <motion.line key={i} x1={100 + (i * 7) % 26} x2={98 + (i * 7) % 26} stroke="#6a7a9a" strokeWidth={0.4} initial={{ y1: 20, y2: 26 }} animate={{ y1: [20, 70], y2: [26, 76] }} transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.05, ease: 'linear' }} />
      ))}
      <motion.rect width={160} height={90} fill="#cfe0ff" animate={step >= 1 ? { opacity: [0, 0, 0.7, 0, 0.4, 0] } : { opacity: 0 }} transition={{ duration: 1.2 }} />
      <rect x={0} y={72} width={160} height={18} fill="#08090c" />
      {/* door */}
      <motion.rect x={100} y={24} width={26} height={48} fill="#2a2024" stroke="#4a4446" strokeWidth={0.6} animate={{ scaleX: step === 1 || step === 2 ? 0.15 : 1 }} transition={{ duration: step >= 3 ? 0.15 : 0.6 }} style={{ originX: '126px' }} />
      {/* victim pushed out */}
      <motion.g animate={out ? { x: 50, opacity: 0, scale: 0.6 } : { x: 0 }} transition={{ duration: 1.1, ease: 'easeIn' }}>
        <Person x={84} y={72} s={1.2} />
      </motion.g>
      <Crowd y={90} torches={false} />
    </g>
  );
}

function Injection({ step }: { step: number }) {
  const flat = step >= 2;
  return (
    <g>
      <rect width={160} height={90} fill="#0a0f10" />
      <rect x={30} y={56} width={70} height={6} fill="#2a3436" />
      <rect x={34} y={62} width={2} height={14} fill="#2a3436" />
      <rect x={94} y={62} width={2} height={14} fill="#2a3436" />
      <g transform="translate(64 56) rotate(-90)"><Person x={0} y={0} s={1.1} /></g>
      {/* IV stand */}
      <line x1={110} y1={20} x2={110} y2={76} stroke="#5a6a6c" strokeWidth={0.8} />
      <rect x={106} y={20} width={8} height={11} rx={1} fill="#9fd6ee" opacity={0.5} />
      <motion.rect x={106} width={8} rx={1} fill="#9fd6ee" initial={{ y: 21, height: 10 }} animate={step >= 1 ? { y: 30, height: 1 } : {}} transition={{ duration: 2 }} />
      <path d="M110 31 Q100 44 86 52" stroke="#9fd6ee" strokeWidth={0.4} fill="none" opacity={0.6} />
      {/* heart monitor */}
      <rect x={118} y={14} width={36} height={22} fill="#030706" stroke="#2a3436" strokeWidth={0.6} />
      <motion.path
        d={flat ? 'M120 26 L152 26' : 'M120 26 L128 26 L130 20 L133 31 L136 26 L152 26'}
        stroke={flat ? '#ff3446' : '#78ec96'}
        strokeWidth={0.7}
        fill="none"
        animate={{ pathLength: [0, 1] }}
        transition={{ repeat: flat ? 0 : Infinity, duration: 0.9 }}
      />
      <motion.rect width={160} height={90} fill="#ff3446" animate={{ opacity: flat ? [0.25, 0] : 0 }} transition={{ duration: 0.8 }} />
    </g>
  );
}

function Cliff({ step }: { step: number }) {
  const fall = step >= 2;
  return (
    <g>
      <rect width={160} height={90} fill="#05070c" />
      <circle cx={124} cy={18} r={7} fill="#e6e1d3" opacity={0.7} />
      <rect y={64} width={160} height={26} fill="#0a1a26" />
      <motion.path d="M0 64 Q20 61 40 64 T80 64 T120 64 T160 64" stroke="#3a6a8a" strokeWidth={0.6} fill="none" animate={{ d: ['M0 64 Q20 61 40 64 T80 64 T120 64 T160 64', 'M0 64 Q20 67 40 64 T80 64 T120 64 T160 64'] }} transition={{ repeat: Infinity, repeatType: 'mirror', duration: 1.6 }} />
      <path d="M0 40 L70 40 L76 46 L72 90 L0 90 Z" fill="#141218" />
      <Crowd y={40} torches />
      <motion.g animate={fall ? { x: [0, 14, 30], y: [0, 4, 30], rotate: [0, 60, 200], opacity: [1, 1, 0] } : {}} transition={{ duration: 1.4, ease: 'easeIn' }} style={{ originX: '68px', originY: '28px' }}>
        <Person x={68} y={40} s={0.9} />
      </motion.g>
      {fall && [0, 0.4].map((d) => <motion.ellipse key={d} cx={100} cy={64} fill="none" stroke="#9fd6ee" strokeWidth={0.5} initial={{ rx: 1, ry: 0.4, opacity: 0 }} animate={{ rx: 20, ry: 3, opacity: [0, 1, 0] }} transition={{ delay: 1.3 + d, duration: 1.4 }} />)}
    </g>
  );
}

const SCENE: Record<MapId, (p: { step: number }) => JSX.Element> = { village: Gallows, house: Banished, hospital: Injection, villa: Cliff };
const CAPTION: Record<MapId, string> = {
  village: 'The town led them to the gallows.',
  house: 'They were thrown out into the storm.',
  hospital: 'The sentence was carried out quietly.',
  villa: 'They were pushed over the cliff edge.'
};

/** Plays when the town votes someone out: the sentence, then the twist (Jester, Bomb, lovers). */
export function ExecutionCinematic({ view, result, victim, onDone }: { view: ClientView; result: VoteResult; victim: PublicPlayer; onDone: () => void }) {
  const map = view.map;
  const Scene = SCENE[map] ?? Gallows;
  const [step, setStep] = useState(0);
  const jester = result.jesterWin;
  const bomb = result.extraDeaths.some((d) => d.cause === 'bomb');
  const lovers = result.extraDeaths.some((d) => d.cause === 'heartbreak');
  useEffect(() => {
    sfx.gavel();
    const timers = [
      setTimeout(() => { setStep(1); map === 'hospital' ? sfx.scan() : map === 'house' ? sfx.whoosh() : sfx.tick(); }, 1300),
      setTimeout(() => { setStep(2); map === 'hospital' ? sfx.muffle() : sfx.stab(); }, 2600),
      setTimeout(() => {
        setStep(3);
        if (jester) sfx.stinger('neutral');
        else if (bomb) sfx.explosion();
        else if (lovers) sfx.heartbreak();
        else sfx.death();
      }, 4000),
      setTimeout(onDone, 7600)
    ];
    return () => timers.forEach(clearTimeout);
  }, []);
  const role = victim.role ? ROLES[victim.role] : null;
  return (
    <motion.div className="fixed inset-0 z-[55] flex flex-col items-center justify-center bg-black px-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.3em] text-danger">{t('The sentence')}</div>
      <div className="relative w-full max-w-xl overflow-hidden border border-line bg-black">
        <svg viewBox="0 0 160 90" className="block w-full">
          <Scene step={step} />
          {bomb && step >= 3 && (
            <g>
              <motion.circle cx={82} cy={50} fill="#ffb347" initial={{ r: 2, opacity: 1 }} animate={{ r: 110, opacity: 0 }} transition={{ duration: 0.9 }} />
              <motion.rect width={160} height={90} fill="#fff1d0" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />
            </g>
          )}
          {jester && step >= 3 && (
            <g>
              <motion.rect width={160} height={90} fill="#c49cff" initial={{ opacity: 0.4 }} animate={{ opacity: [0.4, 0.1, 0.3, 0.1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
              {['HA', 'HA', 'HA'].map((h, i) => (
                <motion.text key={i} x={36 + i * 34} y={40 + (i % 2) * 12} fontSize={14} fontWeight="bold" fill="#f0d8ff" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.3, 1], opacity: 1, rotate: [0, (i % 2 ? 8 : -8), 0] }} transition={{ delay: i * 0.2, duration: 0.5 }} style={{ fontFamily: 'Anton, Impact, sans-serif' }}>
                  {h}
                </motion.text>
              ))}
            </g>
          )}
          {lovers && step >= 3 && (
            <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring' }} style={{ originX: '80px', originY: '40px' }}>
              <path d="M80 52 C60 38 66 24 80 32 C94 24 100 38 80 52 Z" fill="#ff8fb8" />
              <motion.path d="M80 30 L77 38 L83 42 L79 50" stroke="#000" strokeWidth={1.2} fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.4, duration: 0.4 }} />
            </motion.g>
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }} />
        <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 60px rgba(0,0,0,0.9)' }} />
      </div>
      {step >= 3 && (
        <motion.div className="mt-4 flex w-full max-w-xl items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Avatar index={victim.avatar} photo={victim.photo} frame={victim.frame} size={52} dead />
          <div className="min-w-0 flex-1">
            <div className="title text-3xl text-danger">{victim.name}</div>
            <div className="text-[12px] text-fg/80">
              {jester ? t('It was the Jester all along. They wanted this!') : bomb ? t('They were a Bomb, and took someone with them.') : lovers ? t('Somewhere, a lover’s heart breaks.') : t(CAPTION[map] ?? CAPTION.village)}
            </div>
          </div>
          {role && (
            <motion.div initial={{ scale: 2.2, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} transition={{ delay: 0.4, type: 'spring', stiffness: 300, damping: 14 }} className="shrink-0 border-2 px-2 py-0.5 font-display text-xl uppercase tracking-widest" style={{ borderColor: role.color, color: role.color }}>
              {t(role.name)}
            </motion.div>
          )}
        </motion.div>
      )}
      <button type="button" onClick={() => { sfx.click(); onDone(); }} className="absolute bottom-6 right-4 border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-muted hover:text-fg" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {t('Skip')} ▸▸
      </button>
    </motion.div>
  );
}
