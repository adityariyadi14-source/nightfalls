import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ClientView, Death, PublicPlayer } from '../../engine';
import { ROLES } from '../../engine';
import { Avatar } from './Avatar';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ------------------------------------------------------------------ what kind of scene */

type Stage = 'elevator' | 'water' | 'stairs' | 'outdoor' | 'steam' | 'indoor';
type Prop = 'bed' | 'table' | 'shelves' | 'screen' | 'car' | 'none';
type Weapon = 'gun' | 'blade' | 'quiet' | 'blast';

const STAGE: Record<string, Stage> = {
  'the elevator': 'elevator',
  'the swimming pool': 'water', 'the old well': 'water', 'the riverbank': 'water', 'the bathroom': 'water',
  'the staircase': 'stairs', 'the church bell tower': 'stairs',
  'the town square': 'outdoor', 'the cemetery': 'outdoor', 'the windmill': 'outdoor', 'the barn': 'outdoor', 'the terrace': 'outdoor', 'the rooftop': 'outdoor', 'the garden shed': 'outdoor', 'the greenhouse': 'outdoor',
  'the sauna': 'steam'
};
const PROP: Record<string, Prop> = {
  'the guest suite': 'bed', 'the attic': 'bed', 'the emergency room': 'bed', 'the nurse station': 'table',
  'the kitchen': 'table', 'the operating theatre': 'table', 'the morgue': 'table', 'the living room': 'table',
  'the library': 'shelves', 'the wine cellar': 'shelves', 'the basement': 'shelves', 'the tavern cellar': 'shelves', 'the pharmacy': 'shelves',
  'the private cinema': 'screen', 'the X-ray room': 'screen', 'the garage': 'car'
};

function weaponOf(d: Death): Weapon {
  const m = (d.scene?.method ?? '').toLowerCase();
  if (d.cause === 'bomb') return 'blast';
  if (d.cause === 'sheriff' || d.cause === 'veteran' || /shot|pistol|gun/.test(m)) return 'gun';
  if (/stab|knife|cut|scalpel|struck|shovel|statue|pan|broken|hit /.test(m)) return 'blade';
  return 'quiet';
}

/* ------------------------------------------------------------------ silhouettes */

function Person({ x, y, s = 1, fill = '#0c0c0e', eyes }: { x: number; y: number; s?: number; fill?: string; eyes?: boolean }) {
  const rim = eyes ? { stroke: '#ff2b3d', strokeWidth: 0.45, strokeOpacity: 0.85 } : {};
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} style={eyes ? { filter: 'drop-shadow(0 0 1.5px rgba(255,43,61,0.7))' } : undefined}>
      <circle cx={0} cy={-25} r={4.2} fill={fill} {...rim} />
      <path d="M-5 -20 Q0 -22 5 -20 L7 -6 L4 -6 L4 0 L1.2 0 L0 -8 L-1.2 0 L-4 0 L-4 -6 L-7 -6 Z" fill={fill} {...rim} />
      {eyes && (
        <g>
          <circle cx={-1.4} cy={-25.5} r={0.55} fill="#ff2b3d" />
          <circle cx={1.4} cy={-25.5} r={0.55} fill="#ff2b3d" />
        </g>
      )}
    </g>
  );
}

/** The victim lying down, with a blood pool that spreads. */
function Body({ x, y, delay = 0, pool = true }: { x: number; y: number; delay?: number; pool?: boolean }) {
  return (
    <g>
      {pool && (
        <motion.ellipse cx={x} cy={y + 0.5} fill="#7a0010" initial={{ rx: 0, ry: 0, opacity: 0 }} animate={{ rx: 14, ry: 2.6, opacity: 0.9 }} transition={{ delay: delay + 0.2, duration: 1.6, ease: 'easeOut' }} />
      )}
      <g transform={`translate(${x} ${y}) rotate(-90)`}>
        <Person x={0} y={0} fill="#d8d0c4" s={0.9} />
      </g>
    </g>
  );
}

/** Killer that dissolves into glitch and static. */
/** The Sheriff (or a Veteran): stays, gun raised, badge glinting. */
function Shooter({ x, y, s = 1, fired }: { x: number; y: number; s?: number; fired: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-7 -29 L7 -29 L5 -31 L3 -34 L-3 -34 L-5 -31 Z" fill="#2a2017" stroke="#e6cc80" strokeWidth={0.35} />
      <circle cx={0} cy={-25} r={4.2} fill="#120e0a" stroke="#e6cc80" strokeWidth={0.35} />
      <path d="M-5 -20 Q0 -22 5 -20 L7 -6 L4 -6 L4 0 L1.2 0 L0 -8 L-1.2 0 L-4 0 L-4 -6 L-7 -6 Z" fill="#120e0a" stroke="#e6cc80" strokeWidth={0.35} />
      <motion.path d="M4 -18 L14 -19 L14 -17 L5 -15 Z" fill="#120e0a" stroke="#e6cc80" strokeWidth={0.3} initial={{ rotate: 30 }} animate={{ rotate: fired ? [0, -18, 0] : 0 }} transition={{ duration: 0.35 }} style={{ originX: '4px', originY: '-17px' }} />
      <motion.polygon points="-1.5,-16 0,-18 1.5,-16 0,-14" fill="#e6cc80" animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} />
      {fired && <motion.circle cx={16} cy={-18} fill="#fff6c4" initial={{ r: 0.5, opacity: 1 }} animate={{ r: 6, opacity: 0 }} transition={{ duration: 0.3 }} />}
      {fired && [0, 1, 2].map((i) => <motion.circle key={i} cx={16} cy={-19} r={1.5 + i} fill="#9a9a9a" initial={{ opacity: 0.5, x: 0, y: 0 }} animate={{ opacity: 0, x: 6 + i * 3, y: -6 - i * 3 }} transition={{ delay: 0.1 * i, duration: 1.4 }} />)}
    </g>
  );
}

function VanishingKiller({ x, y, at, s = 1 }: { x: number; y: number; at: boolean; s?: number }) {
  return (
    <motion.g
      initial={{ opacity: 0 }}
      animate={at ? { opacity: [1, 0.2, 0.9, 0.1, 0.6, 0], x: [0, -2, 3, -4, 6, 0], skewX: [0, 12, -10, 20, 0, 0] } : { opacity: 1 }}
      transition={at ? { duration: 1.1, times: [0, 0.2, 0.35, 0.55, 0.75, 1] } : { duration: 0.5 }}
    >
      <Person x={x} y={y} s={s} fill="#000" eyes />
      {at && (
        <motion.g initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.6, duration: 0.8 }}>
          {Array.from({ length: 7 }, (_, i) => (
            <motion.rect key={i} x={x - 6 + ((i * 37) % 12)} y={y - 30 + i * 4} width={6 + (i % 3) * 3} height={1} fill={i % 2 ? '#ff2b3d' : '#9ef0c6'} initial={{ x: 0 }} animate={{ x: (i % 2 ? 1 : -1) * 14 }} transition={{ duration: 0.9 }} />
          ))}
        </motion.g>
      )}
    </motion.g>
  );
}

/* ------------------------------------------------------------------ the strike */

function Strike({ weapon, on }: { weapon: Weapon; on: boolean }) {
  if (!on) return null;
  if (weapon === 'gun') return <motion.rect x={0} y={0} width={160} height={90} fill="#fff" initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.35 }} />;
  if (weapon === 'blast')
    return (
      <g>
        <motion.circle cx={80} cy={55} fill="#ffb347" initial={{ r: 2, opacity: 1 }} animate={{ r: 90, opacity: 0 }} transition={{ duration: 0.8 }} />
        <motion.rect x={0} y={0} width={160} height={90} fill="#fff1d0" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
      </g>
    );
  if (weapon === 'blade')
    return (
      <g>
        <motion.line x1={30} y1={20} x2={130} y2={72} stroke="#ff2b3d" strokeWidth={2.2} strokeLinecap="round" initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: [1, 1, 0] }} transition={{ duration: 0.5 }} style={{ filter: 'drop-shadow(0 0 3px #ff2b3d)' }} />
        <motion.rect x={0} y={0} width={160} height={90} fill="#ff2b3d" initial={{ opacity: 0.35 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />
      </g>
    );
  return <motion.rect x={0} y={0} width={160} height={90} fill="#000" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.95, 0.95, 0] }} transition={{ duration: 1.3, times: [0, 0.2, 0.7, 1] }} />;
}

/* ------------------------------------------------------------------ the rooms */

function PropShape({ prop }: { prop: Prop }) {
  switch (prop) {
    case 'bed': return <g fill="#1a1618" stroke="#3a3034" strokeWidth={0.4}><rect x={22} y={60} width={34} height={10} /><rect x={22} y={54} width={5} height={16} /><rect x={27} y={57} width={9} height={4} fill="#2b2528" /></g>;
    case 'table': return <g fill="#1a1618" stroke="#3a3034" strokeWidth={0.4}><rect x={20} y={58} width={36} height={3} /><rect x={22} y={61} width={2} height={9} /><rect x={52} y={61} width={2} height={9} /></g>;
    case 'shelves': return <g fill="none" stroke="#3a3034" strokeWidth={0.7}><rect x={14} y={30} width={26} height={40} />{[40, 50, 60].map((y) => <line key={y} x1={14} y1={y} x2={40} y2={y} />)}{[16, 20, 25, 29, 33].map((x, i) => <rect key={x} x={x} y={33 + (i % 3) * 10} width={2.5} height={6} fill="#2b2528" />)}</g>;
    case 'screen': return <g><motion.rect x={18} y={22} width={46} height={24} fill="#cfe6ff" animate={{ opacity: [0.15, 0.4, 0.1, 0.35, 0.15] }} transition={{ repeat: Infinity, duration: 1.4 }} /><rect x={18} y={22} width={46} height={24} fill="none" stroke="#3a3034" strokeWidth={0.6} /></g>;
    case 'car': return <g fill="#141214" stroke="#3a3034" strokeWidth={0.5}><path d="M16 66 L20 58 L36 56 L44 60 L56 61 L58 66 Z" /><circle cx={24} cy={67} r={3} /><circle cx={50} cy={67} r={3} /></g>;
    default: return null;
  }
}

function Duel({ step }: { step: number }) {
  const struck = step >= 2;
  return (
    <g>
      <rect x={0} y={0} width={160} height={90} fill="#0d0a08" />
      <circle cx={80} cy={22} r={12} fill="#e6cc80" opacity={0.12} />
      <rect x={0} y={70} width={160} height={20} fill="#17110c" />
      <motion.rect x={-40} y={60} width={240} height={12} fill="#c9a36b" opacity={0.06} animate={{ x: [-40, 0, -40] }} transition={{ repeat: Infinity, duration: 8 }} style={{ filter: 'blur(3px)' }} />
      <motion.g initial={{ x: -14, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.9 }}>
        <Shooter x={36} y={70} s={1.25} fired={step === 2} />
      </motion.g>
      {!struck && (
        <motion.g animate={step >= 1 ? { x: [0, 1.5, 0] } : {}} transition={{ repeat: Infinity, duration: 0.25 }}>
          <Person x={118} y={70} s={1.25} fill="#d8d0c4" />
        </motion.g>
      )}
      {struck && (
        <motion.g initial={{ rotate: 0 }} animate={{ rotate: 0 }}>
          <Body x={118} y={69} />
        </motion.g>
      )}
      {step === 2 && <motion.line x1={58} y1={47} x2={116} y2={48} stroke="#fff6c4" strokeWidth={0.6} initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: 0 }} transition={{ duration: 0.25 }} />}
    </g>
  );
}

function Scene({ stage, prop, step, weapon, duel }: { stage: Stage; prop: Prop; step: number; weapon: Weapon; duel?: boolean }) {
  if (duel) return <Duel step={step} />;
  const struck = step >= 2;
  const gone = step >= 3;
  if (stage === 'elevator') {
    const open = step >= 1;
    const floor = step === 0 ? ['4', '3', '2', '1'] : ['B'];
    return (
      <g>
        <rect x={0} y={0} width={160} height={90} fill="#0d0c0d" />
        <rect x={45} y={8} width={70} height={74} fill="#1a1819" stroke="#4a4446" strokeWidth={0.8} />
        <rect x={68} y={2} width={24} height={6} fill="#060606" stroke="#4a4446" strokeWidth={0.5} />
        <motion.text x={80} y={6.8} textAnchor="middle" fontSize={5} fill="#ff6a3d" fontWeight="bold" key={floor.join()} animate={{ opacity: [1, 1] }}>
          {floor.length > 1 ? <motion.tspan animate={{ opacity: [1, 0, 1, 0, 1, 0, 1] }} transition={{ duration: 1.4 }}>▼</motion.tspan> : 'B'}
        </motion.text>
        {/* inside the car */}
        <rect x={48} y={11} width={64} height={70} fill="#2a2023" />
        <motion.rect x={48} y={11} width={64} height={70} fill="#ff2b3d" initial={{ opacity: 0 }} animate={{ opacity: open ? [0, 0.25, 0.05, 0.2] : 0 }} transition={{ duration: 1.2, repeat: open ? Infinity : 0, repeatType: 'mirror' }} />
        {open && <Body x={80} y={76} delay={0.4} />}
        {open && <VanishingKiller x={92} y={76} at={gone} s={1.6} />}
        {/* doors */}
        <motion.rect x={48} y={11} width={32} height={70} fill="#5a5558" stroke="#2a2526" strokeWidth={0.4} initial={{ x: 0 }} animate={{ x: open ? -32 : 0 }} transition={{ duration: 0.9, ease: [0.6, 0, 0.3, 1] }} />
        <motion.rect x={80} y={11} width={32} height={70} fill="#5a5558" stroke="#2a2526" strokeWidth={0.4} initial={{ x: 0 }} animate={{ x: open ? 32 : 0 }} transition={{ duration: 0.9, ease: [0.6, 0, 0.3, 1] }} />
        <rect x={0} y={0} width={45} height={90} fill="#0d0c0d" />
        <rect x={115} y={0} width={45} height={90} fill="#0d0c0d" />
        <rect x={118} y={40} width={4} height={8} rx={1} fill="#222" stroke="#4a4446" strokeWidth={0.3} />
        <motion.circle cx={120} cy={44} r={1} fill="#ff6a3d" animate={{ opacity: open ? 0.2 : [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} />
      </g>
    );
  }
  if (stage === 'water') {
    return (
      <g>
        <rect x={0} y={0} width={160} height={90} fill="#05080b" />
        <circle cx={130} cy={14} r={6} fill="#cfd8dc" opacity={0.5} />
        <rect x={0} y={40} width={160} height={50} fill="#0a2230" />
        <motion.path d="M0 40 Q20 37 40 40 T80 40 T120 40 T160 40" stroke="#5fa8c8" strokeWidth={0.8} fill="none" animate={{ d: ['M0 40 Q20 37 40 40 T80 40 T120 40 T160 40', 'M0 40 Q20 43 40 40 T80 40 T120 40 T160 40'] }} transition={{ repeat: Infinity, repeatType: 'mirror', duration: 1.4 }} />
        {!gone && <VanishingKiller x={30} y={40} at={step >= 3} s={1.2} />}
        {gone && <VanishingKiller x={30} y={40} at s={1.2} />}
        {/* victim sinking */}
        <motion.g initial={{ y: 0, opacity: 1 }} animate={struck ? { y: 30, opacity: 0.35, rotate: 30 } : { y: [0, -1.5, 0] }} transition={struck ? { duration: 2.4, ease: 'easeIn' } : { repeat: Infinity, duration: 1 }} style={{ originX: '90px', originY: '40px' }}>
          <Person x={90} y={44} s={1.1} fill="#d8d0c4" />
        </motion.g>
        <rect x={0} y={42} width={160} height={48} fill="#0a2230" opacity={0.75} />
        {struck && Array.from({ length: 10 }, (_, i) => (
          <motion.circle key={i} cx={84 + (i * 7) % 14} r={0.6 + (i % 3) * 0.4} fill="none" stroke="#9fd6ee" strokeWidth={0.3} initial={{ cy: 70, opacity: 0 }} animate={{ cy: 40, opacity: [0, 1, 0] }} transition={{ delay: 0.3 + i * 0.18, duration: 1.3 }} />
        ))}
        {struck && [0, 0.5, 1].map((d) => (
          <motion.ellipse key={d} cx={90} cy={40} fill="none" stroke="#5fa8c8" strokeWidth={0.4} initial={{ rx: 1, ry: 0.4, opacity: 0.9 }} animate={{ rx: 30, ry: 4, opacity: 0 }} transition={{ delay: d, duration: 1.8 }} />
        ))}
        {struck && <motion.rect x={60} y={40} width={60} height={50} fill="#7a0010" initial={{ opacity: 0 }} animate={{ opacity: 0.35 }} transition={{ delay: 0.8, duration: 2 }} />}
      </g>
    );
  }
  if (stage === 'stairs') {
    const steps = Array.from({ length: 6 }, (_, i) => `L${30 + i * 18} ${36 + i * 8} L${48 + i * 18} ${36 + i * 8}`).join(' ');
    return (
      <g>
        <rect x={0} y={0} width={160} height={90} fill="#0c0b0c" />
        <path d={`M0 90 L0 36 L30 36 ${steps} L160 84 L160 90 Z`} fill="#1c191a" stroke="#4a4446" strokeWidth={0.5} />
        {step >= 1 && <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}><VanishingKiller x={14} y={36} at={gone} s={1.1} /></motion.g>}
        <motion.g
          initial={{ x: 0, y: 0, rotate: 0 }}
          animate={struck ? { x: [0, 25, 55, 85, 108], y: [0, 10, 22, 36, 48], rotate: [0, 120, 260, 400, 450] } : {}}
          transition={{ duration: 1.6, ease: 'easeIn' }}
          style={{ originX: '32px', originY: '24px' }}
        >
          <Person x={32} y={36} s={1.1} fill="#d8d0c4" />
        </motion.g>
        {struck && <motion.ellipse cx={140} cy={85} fill="#7a0010" initial={{ rx: 0, ry: 0 }} animate={{ rx: 12, ry: 2 }} transition={{ delay: 1.6, duration: 1.2 }} />}
        <motion.g animate={{ rotate: [-6, 6, -6] }} transition={{ repeat: Infinity, duration: 3 }} style={{ originX: '110px', originY: '0px' }}>
          <line x1={110} y1={0} x2={110} y2={12} stroke="#4a4446" strokeWidth={0.4} />
          <circle cx={110} cy={13} r={1.6} fill="#ffd27a" />
        </motion.g>
      </g>
    );
  }
  if (stage === 'outdoor') {
    return (
      <g>
        <rect x={0} y={0} width={160} height={90} fill="#07070a" />
        <circle cx={124} cy={18} r={9} fill="#e6e1d3" opacity={0.85} />
        <circle cx={128} cy={16} r={9} fill="#07070a" opacity={0.6} />
        {[18, 40, 140, 150].map((x, i) => <path key={x} d={`M${x} 70 L${x} ${44 - i * 3} M${x - 5} ${52 - i * 2} L${x} ${48 - i * 3} L${x + 5} ${50 - i * 2}`} stroke="#1d1c22" strokeWidth={1.6} fill="none" />)}
        <rect x={0} y={70} width={160} height={20} fill="#101014" />
        <motion.rect x={-40} y={58} width={240} height={14} fill="#8a8aa0" opacity={0.07} animate={{ x: [-40, 0, -40] }} transition={{ repeat: Infinity, duration: 9 }} style={{ filter: 'blur(3px)' }} />
        {!struck && (
          <motion.g initial={{ x: -30 }} animate={{ x: 0 }} transition={{ duration: 1.4, ease: 'linear' }}>
            <Person x={84} y={70} s={1.15} fill="#d8d0c4" />
          </motion.g>
        )}
        {struck && <Body x={84} y={69} />}
        {step >= 1 && <motion.g initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}><VanishingKiller x={70} y={70} at={gone} s={1.25} /></motion.g>}
      </g>
    );
  }
  // indoor & steam
  const dark = step === 1 || (step === 2 && weapon !== 'gun');
  return (
    <g>
      <rect x={0} y={0} width={160} height={90} fill="#141113" />
      <rect x={0} y={70} width={160} height={20} fill="#0c0a0b" />
      <PropShape prop={prop} />
      {/* door */}
      <rect x={118} y={30} width={20} height={40} fill="#0a090a" stroke="#4a4446" strokeWidth={0.6} />
      {step >= 1 && <motion.polygon points="118,30 138,30 160,90 96,90" fill="#ffe6b0" initial={{ opacity: 0 }} animate={{ opacity: step >= 3 ? 0.12 : 0.25 }} transition={{ duration: 0.6 }} />}
      <motion.rect x={118} y={30} width={20} height={40} fill="#2a2426" stroke="#4a4446" strokeWidth={0.6} animate={{ scaleX: step >= 1 ? 0.25 : 1 }} transition={{ duration: 0.7 }} style={{ originX: '138px' }} />
      {/* lamp */}
      <motion.g animate={{ rotate: [-8, 8, -8] }} transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }} style={{ originX: '76px', originY: '0px' }}>
        <line x1={76} y1={0} x2={76} y2={14} stroke="#4a4446" strokeWidth={0.4} />
        <path d="M70 14 L82 14 L79 10 L73 10 Z" fill="#3a3436" />
        <motion.circle cx={76} cy={15} r={1.5} fill="#ffd27a" animate={{ opacity: dark ? 0 : 1 }} />
        <motion.polygon points="72,15 80,15 100,70 52,70" fill="#ffd27a" animate={{ opacity: dark ? 0 : [0.12, 0.08, 0.12] }} transition={{ repeat: dark ? 0 : Infinity, duration: 0.6 }} />
      </motion.g>
      {!struck && <Person x={72} y={70} s={1.15} fill="#d8d0c4" />}
      {struck && <Body x={72} y={69} />}
      {step >= 1 && <motion.g initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.8 }}><VanishingKiller x={92} y={70} at={gone} s={1.25} /></motion.g>}
      {stage === 'steam' && Array.from({ length: 8 }, (_, i) => (
        <motion.circle key={i} cx={20 + i * 17} r={8} fill="#ffffff" initial={{ cy: 80, opacity: 0 }} animate={{ cy: [80, 20], opacity: [0, 0.12, 0] }} transition={{ repeat: Infinity, delay: i * 0.4, duration: 3.5 }} style={{ filter: 'blur(4px)' }} />
      ))}
      <motion.rect x={0} y={0} width={160} height={90} fill="#000" animate={{ opacity: dark ? 0.85 : 0 }} transition={{ duration: 0.25 }} />
    </g>
  );
}

/* ------------------------------------------------------------------ player */

const STEP_MS = [1500, 1100, 1300, 1500]; // approach, strike, vanish, linger

function OneKill({ death, victim, onDone }: { death: Death; victim: PublicPlayer; onDone: () => void }) {
  const room = death.scene?.room ?? '';
  const stage = STAGE[room] ?? 'indoor';
  const prop = PROP[room] ?? 'none';
  const weapon = weaponOf(death);
  const duel = death.cause === 'sheriff' || death.cause === 'veteran';
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (stage === 'elevator') sfx.tick();
    else sfx.whoosh();
    let acc = 0;
    const timers = STEP_MS.map((ms, i) => {
      acc += ms;
      return setTimeout(() => {
        const next = i + 1;
        setStep(next);
        if (next === 1) duel ? sfx.gunCock() : stage === 'elevator' ? sfx.notify() : sfx.glitch();
        if (next === 2) weapon === 'gun' ? sfx.gunshot() : weapon === 'blast' ? sfx.explosion() : weapon === 'blade' ? sfx.stab() : sfx.muffle();
        if (next === 3 && !duel) sfx.glitch();
      }, acc);
    });
    const end = setTimeout(onDone, acc + 2600);
    return () => { timers.forEach(clearTimeout); clearTimeout(end); };
  }, []);
  return (
    <div className="flex w-full max-w-xl flex-col items-center px-4">
      <div className="mb-2 flex w-full items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
        <span>{t(room || 'Unknown')}</span>
        <span>{death.scene?.time ?? '--:--'}</span>
      </div>
      <motion.div className="relative w-full overflow-hidden border border-line bg-black" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4 }}>
        <svg viewBox="0 0 160 90" className="block w-full">
          <Scene stage={stage} prop={prop} step={step} weapon={weapon} duel={duel} />
          <Strike weapon={weapon} on={step === 2} />
        </svg>
        <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }} />
        <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 60px rgba(0,0,0,0.9)' }} />
      </motion.div>
      <AnimatePresence>
        {step >= 3 && (
          <motion.div className="mt-4 flex items-center gap-3 text-left" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Avatar index={victim.avatar} photo={victim.photo} frame={victim.frame} size={52} dead />
            <div className="min-w-0">
              <div className="title text-3xl text-danger">{victim.name}</div>
              <div className="text-[12px] text-fg/80">{death.scene ? t(death.scene.method) : ''}</div>
              <div className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-muted">{t(death.cause === 'sheriff' ? 'The Sheriff fired. One shot was enough.' : death.cause === 'veteran' ? 'They knocked on the wrong door.' : 'The killer vanished without a trace.')}</div>
              {victim.role && (
                <motion.div initial={{ scale: 2, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} transition={{ delay: 0.5, type: 'spring', stiffness: 300, damping: 14 }} className="mt-2 inline-block border-2 px-2 py-0.5 font-display text-xl uppercase tracking-widest" style={{ borderColor: ROLES[victim.role].color, color: ROLES[victim.role].color }}>
                  {t(ROLES[victim.role].name)}
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Plays one short scene per night kill, then gets out of the way. */
export function KillCinematic({ view, onDone }: { view: ClientView; onDone: () => void }) {
  const kills = useMemo(() => (view.lastNight?.deaths ?? []).filter((d) => d.scene && d.cause !== 'heartbreak' && d.cause !== 'guilt'), [view.lastNight?.night]);
  const [i, setI] = useState(0);
  useEffect(() => { if (!kills.length) onDone(); }, [kills.length]);
  const d = kills[i];
  const victim = d ? view.players.find((p) => p.id === d.playerId) : undefined;
  const next = () => (i + 1 < kills.length ? setI(i + 1) : onDone());
  if (!d || !victim) return null;
  return (
    <motion.div className="fixed inset-0 z-[55] flex flex-col items-center justify-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.3em] text-danger">
        {t('Last night')} {kills.length > 1 ? `· ${i + 1}/${kills.length}` : ''}
      </div>
      <OneKill key={d.playerId} death={d} victim={victim} onDone={next} />
      <button type="button" onClick={() => { sfx.click(); onDone(); }} className="absolute bottom-6 right-4 border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-muted hover:text-fg" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {t('Skip')} ▸▸
      </button>
    </motion.div>
  );
}
