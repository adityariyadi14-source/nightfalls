import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { IosButton } from '../components/ios';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { itemById, type ClueSkin } from '../lib/cosmetics';
import { usePrefs } from '../lib/prefs';
import { ClueEmblem } from './ClueSkins';

/* Profiler constellations. A clue card skin gets no stars or orbits: only the even ones change the table.
 *   C2: the Accuse and Next clue buttons are dressed in the skin.
 *   C4: the wooden table becomes the skin's own desk, with its emblem pressed faintly into it.
 *   C6: a solved case is stamped CASE CLOSED in the skin's style.
 * Sovereign skins (the battle pass ones) have all three from the start and no constellation. */
export const PF_CONS = { buttons: 2, desk: 4, stamp: 6 } as const;

/** the clue skin the player wears and how many of its stars are lit */
export function useClueCons(): { sk?: ClueSkin; c: number } {
  const prefs = usePrefs();
  const id = prefs.clueSkin;
  const def = id ? itemById(id) : undefined;
  const sk = def?.clue;
  return { sk, c: !sk || !id ? 0 : def!.rarity === 'sovereign' ? 6 : prefs.cons?.[id] ?? 0 };
}

const deskOf = (sk: ClueSkin) => [
  `radial-gradient(55% 45% at 50% 42%, color-mix(in srgb, ${sk.accent} 34%, transparent), transparent 72%)`,
  'radial-gradient(130% 100% at 50% 45%, transparent 42%, rgba(4,2,8,0.82))',
  'repeating-linear-gradient(45deg, rgba(255,255,255,0.035) 0 2px, transparent 2px 14px)',
  'repeating-linear-gradient(-45deg, rgba(0,0,0,0.14) 0 2px, transparent 2px 14px)',
  sk.back
].join(', ');

/** C4: laid over the wooden table, behind everything on it (the screen root makes the stacking context) */
export function DeskLayer() {
  const { sk, c } = useClueCons();
  if (!sk || c < PF_CONS.desk) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1, background: deskOf(sk) }}>
      <div className="absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2" style={{ opacity: 0.1, transform: 'translate(-50%, -50%) rotate(-8deg)' }}>
        <ClueEmblem s={sk} size={Math.round(Math.min(typeof window !== 'undefined' ? window.innerWidth : 600, 640) * 0.8)} still />
      </div>
    </div>
  );
}

/** C2: Accuse and Next clue, dressed in the skin (below C2 they are the plain buttons) */
export function CaseButton({ id, kind, submit, disabled, onClick, tint, ink, children }: { id: string; kind: 'accuse' | 'next'; submit?: boolean; disabled?: boolean; onClick?: () => void; tint: string; ink?: string; children: ReactNode }) {
  const { sk, c } = useClueCons();
  if (!sk || c < PF_CONS.buttons) return <IosButton id={id} submit={submit} tint={tint} ink={ink} className="!w-auto px-5" disabled={disabled} onClick={onClick}>{children}</IosButton>;
  const acc = kind === 'accuse';
  return (
    <motion.button id={id} type={submit ? 'submit' : 'button'} disabled={disabled} whileTap={disabled ? undefined : { scale: 0.96 }} onClick={() => { if (disabled) return; sfx.click(); onClick?.(); }}
      className="relative inline-flex h-[50px] shrink-0 items-center gap-1 overflow-hidden rounded-[14px] pl-1 pr-4 text-[17px] font-semibold disabled:opacity-45"
      style={{ background: acc ? sk.back : sk.paper, color: acc ? '#fff6e6' : sk.ink, boxShadow: `0 0 0 1.5px ${sk.accent} inset, 0 0 0 3.5px rgba(0,0,0,0.22) inset, 0 6px 14px -6px rgba(0,0,0,0.7)` }}>
      <span aria-hidden className="pointer-events-none absolute inset-x-3 top-[4px] h-[1.5px] rounded-full" style={{ background: sk.accent, opacity: 0.85 }} />
      <span aria-hidden className="pointer-events-none absolute inset-x-3 bottom-[4px] h-[1.5px] rounded-full" style={{ background: sk.accent, opacity: 0.5 }} />
      <ClueEmblem s={sk} size={40} />
      <span className="relative" style={acc ? { textShadow: '0 1px 2px rgba(0,0,0,0.6)' } : undefined}>{children}</span>
    </motion.button>
  );
}

/** C6: the CASE CLOSED stamp in the skin's style; null below C6 so the plain tag shows */
export function ClosedStamp() {
  const { sk, c } = useClueCons();
  if (!sk || c < PF_CONS.stamp) return null;
  return (
    <div className="relative mx-auto mt-3 flex justify-center">
      <motion.div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ boxShadow: `0 0 0 3px ${sk.accent}` }}
        initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: [0.3, 2.6], opacity: [0, 0.9, 0] }} transition={{ delay: 0.32, duration: 0.7, ease: 'easeOut' }} />
      <motion.div initial={{ scale: 3, opacity: 0, rotate: -28 }} animate={{ scale: 1, opacity: 1, rotate: -5 }} transition={{ delay: 0.15, type: 'spring', stiffness: 520, damping: 15 }}
        className="relative inline-flex items-center gap-2 rounded-[8px] py-1.5 pl-1.5 pr-4"
        style={{ background: sk.back, boxShadow: `0 0 0 2px ${sk.accent}, 0 0 0 5px rgba(0,0,0,0.4), 0 0 0 6.5px ${sk.accent}, 0 14px 28px -10px rgba(0,0,0,0.85)` }}>
        <ClueEmblem s={sk} size={54} />
        <span className="font-['Anton'] text-[28px] uppercase leading-none tracking-[0.08em]" style={{ color: '#fff6e6', textShadow: `0 0 14px ${sk.accent}, 0 2px 2px rgba(0,0,0,0.5)` }}>{t('Case closed')}</span>
      </motion.div>
    </div>
  );
}
