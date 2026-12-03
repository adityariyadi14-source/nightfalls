import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { PublicPlayer } from '../../engine';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

export type FxKind =
  | 'doctor' | 'bodyguard' | 'mafia' | 'sheriff' | 'detective' | 'silencer' | 'cupid' | 'baker' | 'hacker'
  | 'locksmith' | 'lightkeeper' | 'oracle' | 'gambler' | 'shapeshifter' | 'retributionist' | 'survivor'
  | 'serialkiller' | 'framer' | 'grinch' | 'coroner' | 'tracker' | 'journalist' | 'veteran' | 'janitor';

interface FxDef {
  color: string;
  icon: string;
  caption: string;
  sound: () => void;
}

const FX: Record<FxKind, FxDef> = {
  doctor: { color: '#fff3c4', icon: 'doctor', caption: '{name} is under your protection tonight.', sound: () => sfx.angel() },
  bodyguard: { color: '#e6cc80', icon: 'bodyguard', caption: 'Your shield stands before {name}.', sound: () => sfx.shield() },
  mafia: { color: '#ff2b3d', icon: 'mafia', caption: '{name} is marked for death.', sound: () => sfx.knife() },
  sheriff: { color: '#ec9f68', icon: 'target', caption: '{name} is in your sights.', sound: () => sfx.gunCock() },
  detective: { color: '#8cc8ec', icon: 'detective', caption: 'You tail {name} through the dark. The file arrives at dawn.', sound: () => sfx.scan() },
  silencer: { color: '#e0457a', icon: 'mute', caption: '{name} will wake with a taped mouth.', sound: () => sfx.muffle() },
  cupid: { color: '#ff8fb8', icon: 'cupid', caption: 'Your arrow binds two hearts.', sound: () => sfx.arrow() },
  baker: { color: '#e9c28a', icon: 'baker', caption: 'Fresh bread for {name} at dawn.', sound: () => sfx.bread() },
  hacker: { color: '#4dff9a', icon: 'hacker', caption: 'Payload uploaded. It runs tomorrow night.', sound: () => sfx.hack() },
  locksmith: { color: '#c9a36b', icon: 'locksmith', caption: '{name}’s door is locked until morning.', sound: () => sfx.lock() },
  lightkeeper: { color: '#ffe9a8', icon: 'lightkeeper', caption: 'Your light falls on {name}.', sound: () => sfx.oracle() },
  oracle: { color: '#b18cff', icon: 'oracle', caption: 'Your vision turns to {name}.', sound: () => sfx.oracle() },
  gambler: { color: '#ffcf4d', icon: 'gambler', caption: 'The dice are rolling on {name}.', sound: () => sfx.dice() },
  shapeshifter: { color: '#ff7ad9', icon: 'shapeshifter', caption: 'Tonight you wear {name}’s face.', sound: () => sfx.morph() },
  retributionist: { color: '#8fb0ff', icon: 'retributionist', caption: '{name}’s power flows into you.', sound: () => sfx.absorb() },
  survivor: { color: '#b4dc66', icon: 'survivor', caption: 'You strap on a vest.', sound: () => sfx.shield() },
  serialkiller: { color: '#e6e6e6', icon: 'serialkiller', caption: 'Tonight, {name} is yours.', sound: () => sfx.knife() },
  framer: { color: '#b5546e', icon: 'framer', caption: 'The evidence now points at {name}.', sound: () => sfx.stamp() },
  grinch: { color: '#4caf50', icon: 'grinch', caption: 'You sneak off with {name}’s presents.', sound: () => sfx.stamp() },
  coroner: { color: '#a3d2c4', icon: 'coroner', caption: 'You pull back the sheet on {name}.', sound: () => sfx.scan() },
  tracker: { color: '#c9b37a', icon: 'tracker', caption: 'You follow {name} into the dark.', sound: () => sfx.scan() },
  journalist: { color: '#e8e2c9', icon: 'journalist', caption: 'Tomorrow’s headline: {name}.', sound: () => sfx.stamp() },
  veteran: { color: '#a4c26f', icon: 'veteran', caption: 'You sit by the door, rifle loaded.', sound: () => sfx.gunCock() },
  janitor: { color: '#9aa7b0', icon: 'janitor', caption: 'Bucket, bleach, gloves. Ready.', sound: () => sfx.muffle() }
};

/** White-gold wings and a halo, for the Doctor. */
function Wings({ color }: { color: string }) {
  const wing = 'M0 40 C10 10 40 0 70 6 C55 14 48 20 44 28 C60 24 72 26 84 32 C66 36 56 42 50 50 C62 50 70 54 78 60 C58 62 44 64 30 60 C18 56 6 50 0 40z';
  return (
    <svg viewBox="-100 -20 200 120" className="absolute left-1/2 top-1/2 h-[320px] w-[440px] -translate-x-1/2 -translate-y-[58%]" aria-hidden>
      <defs>
        <radialGradient id="halo-g">
          <stop offset="0%" stopColor={color} stopOpacity="0.9" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.g initial={{ scaleX: 0.2, opacity: 0 }} animate={{ scaleX: 1, opacity: 0.95 }} transition={{ duration: 0.7, ease: 'easeOut' }} style={{ originX: '0px' }}>
        <path d={wing} transform="translate(8 0)" fill={color} opacity="0.85" />
        <path d={wing} transform="translate(-8 0) scale(-1 1)" fill={color} opacity="0.85" />
      </motion.g>
      <motion.ellipse cx="0" cy="-4" rx="26" ry="7" fill="none" stroke={color} strokeWidth="3" initial={{ opacity: 0, cy: -20 }} animate={{ opacity: 1, cy: -4 }} transition={{ delay: 0.3, duration: 0.5 }} />
      <circle cx="0" cy="20" r="60" fill="url(#halo-g)" opacity="0.35" />
    </svg>
  );
}

export function ActionFx({ fx, onDone }: { fx: { kind: FxKind; target?: PublicPlayer; key: number } | null; onDone: () => void }) {
  useEffect(() => {
    if (!fx) return;
    FX[fx.kind].sound();
    const tm = setTimeout(onDone, 1900);
    return () => clearTimeout(tm);
  }, [fx?.key]);
  const def = fx ? FX[fx.kind] : null;
  return (
    <AnimatePresence>
      {fx && def && (
        <motion.div key={fx.key} className="pointer-events-none fixed inset-0 z-[45] flex items-center justify-center overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
          <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 45%, ${def.color}33, rgb(0 0 0 / 0.85) 65%)` }} />
          {fx.kind === 'mafia' && (
            <motion.div className="absolute left-[-10%] top-1/2 h-2 w-[120%] -rotate-[24deg]" style={{ background: `linear-gradient(90deg, transparent, ${def.color}, transparent)`, boxShadow: `0 0 30px ${def.color}` }} initial={{ scaleX: 0, originX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.25, ease: 'easeIn' }} />
          )}
          {fx.kind === 'hacker' && (
            <div className="absolute inset-0 font-mono text-[11px] leading-tight opacity-60" style={{ color: def.color }}>
              {Array.from({ length: 30 }, (_, i) => (
                <motion.div key={i} className="absolute" style={{ left: `${(i * 37) % 100}%` }} initial={{ y: -40 }} animate={{ y: '110vh' }} transition={{ duration: 1.4 + (i % 5) * 0.2, ease: 'linear' }}>
                  {'01001101'.split('').join('\n')}
                </motion.div>
              ))}
            </div>
          )}
          {fx.kind === 'lightkeeper' && (
            <motion.div className="absolute left-1/2 top-0 h-[140vh] w-40 origin-top" style={{ background: `linear-gradient(${def.color}66, transparent 70%)`, filter: 'blur(8px)' }} initial={{ rotate: -50 }} animate={{ rotate: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} />
          )}
          <div className="relative flex flex-col items-center px-6 text-center">
            <div className="relative flex h-40 w-40 items-center justify-center">
              {fx.kind === 'doctor' && <Wings color={def.color} />}
              {fx.target && (
                <motion.div className="relative" initial={{ scale: 0.6, opacity: 0 }} animate={fx.kind === 'gambler' ? { scale: 1, opacity: 1, rotate: [0, 360, 720] } : fx.kind === 'shapeshifter' ? { scale: [1, 0.8, 1.1, 1], opacity: 1, filter: ['blur(0px)', 'blur(6px)', 'blur(0px)'] } : { scale: 1, opacity: 1 }} transition={{ duration: fx.kind === 'gambler' ? 1.1 : 0.6 }}>
                  <Avatar index={fx.target.avatar} photo={fx.target.photo} frame={fx.target.frame} size={104} />
                </motion.div>
              )}
              {/* role-specific stamp over the target */}
              <motion.div
                className="absolute"
                style={{ color: def.color, filter: `drop-shadow(0 0 16px ${def.color})` }}
                initial={fx.kind === 'bodyguard' || fx.kind === 'locksmith' ? { scale: 2.4, opacity: 0 } : fx.kind === 'sheriff' ? { scale: 3, opacity: 0, rotate: 90 } : { scale: 0.4, opacity: 0, y: 30 }}
                animate={{ scale: 1, opacity: 1, rotate: 0, y: fx.target ? 62 : 0 }}
                transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 16 }}
              >
                <Icon name={def.icon} size={fx.target ? 56 : 96} strokeWidth={1.6} />
              </motion.div>
              {fx.kind === 'retributionist' && (
                <motion.div className="absolute h-3 w-3 rounded-full" style={{ background: def.color, boxShadow: `0 0 24px 8px ${def.color}` }} initial={{ y: -70, opacity: 0 }} animate={{ y: [-70, 0, 120], opacity: [0, 1, 0] }} transition={{ duration: 1.3 }} />
              )}
              <motion.div className="absolute inset-0 rounded-full border-2" style={{ borderColor: def.color }} initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 1.2, ease: 'easeOut' }} />
            </div>
            <motion.p className="title mt-16 max-w-sm text-3xl" style={{ color: def.color, textShadow: `0 0 18px ${def.color}88` }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
              {t(def.caption, { name: fx.target?.name ?? '' })}
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
