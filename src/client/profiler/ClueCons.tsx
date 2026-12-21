import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { IosButton } from '../components/ios';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { itemById, type ClueSkin } from '../lib/cosmetics';
import { usePrefs } from '../lib/prefs';
import { useCalm } from '../lib/motion';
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
  const calm = useCalm();
  if (!sk || c < PF_CONS.desk) return null;
  if (sk.cons === 'rain') return <RainDesk sk={sk} calm={calm} />;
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
  if (sk.cons === 'rain') return <RainButton id={id} acc={acc} submit={submit} disabled={disabled} onClick={onClick} sk={sk}>{children}</RainButton>;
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
  const calm = useCalm();
  if (!sk || c < PF_CONS.stamp) return null;
  if (sk.cons === 'rain') return <RainStamp sk={sk} calm={calm} />;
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

/* ---------------------------------------------------------------- Rainy Detective Office: its own table, buttons and stamp
 *   C2: the buttons are wet dark wood with brass trim, beaded with rain, a drop running down now and then.
 *   C4: the table is the office desk at night, the rainy window's shadow lying across it with the rain running down.
 *   C6: CASE CLOSED is stamped, then rain drips onto the stamp and splashes. */

const WOOD_DARK = 'repeating-linear-gradient(92deg, rgba(0,0,0,0.16) 0 2px, transparent 2px 11px), repeating-linear-gradient(88deg, rgba(255,220,160,0.05) 0 1px, transparent 1px 17px), linear-gradient(180deg, #5a3a20, #2e1d10)';
const WOOD_LIGHT = 'repeating-linear-gradient(92deg, rgba(60,30,10,0.14) 0 2px, transparent 2px 11px), linear-gradient(180deg, #b0844a, #7a5228)';

function RainDesk({ sk, calm }: { sk: ClueSkin; calm: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1, background: `radial-gradient(60% 45% at 30% 20%, rgba(255,214,140,0.16), transparent 70%), radial-gradient(130% 100% at 50% 45%, transparent 40%, rgba(4,2,8,0.85)), ${WOOD_DARK}` }}>
      {/* the window's shadow: four pale panes thrown across the desk, slightly skewed, rain running down inside them */}
      <div className="absolute" style={{ left: '8%', top: '6%', width: '62%', height: '58%', transform: 'skewX(-12deg) rotate(-4deg)', display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: '3.5%', opacity: 0.5 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={calm ? '' : 'pf-rainshadow'} style={{ background: 'repeating-linear-gradient(100deg, rgba(20,30,50,0.55) 0 1.5px, transparent 1.5px 13px), linear-gradient(180deg, rgba(170,200,230,0.22), rgba(170,200,230,0.10))', backgroundSize: '100% 100%, 100% 100%', animationDelay: `${-i * 0.35}s`, borderRadius: 3 }} />
        ))}
      </div>
      {/* the emblem pressed faintly into the wood */}
      <div className="absolute left-1/2 top-[62%]" style={{ opacity: 0.08, transform: 'translate(-50%, -50%) rotate(-8deg)' }}>
        <ClueEmblem s={sk} size={Math.round(Math.min(typeof window !== 'undefined' ? window.innerWidth : 600, 640) * 0.7)} still />
      </div>
    </div>
  );
}

function RainButton({ id, acc, submit, disabled, onClick, sk, children }: { id: string; acc: boolean; submit?: boolean; disabled?: boolean; onClick?: () => void; sk: ClueSkin; children: ReactNode }) {
  const calm = useCalm();
  return (
    <motion.button id={id} type={submit ? 'submit' : 'button'} disabled={disabled} whileTap={disabled ? undefined : { scale: 0.96 }} onClick={() => { if (disabled) return; sfx.click(); onClick?.(); }}
      className="relative inline-flex h-[50px] shrink-0 items-center gap-1 overflow-hidden rounded-[14px] pl-1 pr-4 text-[17px] font-semibold disabled:opacity-45"
      style={{ background: acc ? WOOD_DARK : WOOD_LIGHT, color: acc ? '#fff2dc' : '#2a1608', boxShadow: `0 0 0 1.5px ${sk.accent} inset, 0 0 0 3.5px rgba(0,0,0,0.25) inset, 0 6px 14px -6px rgba(0,0,0,0.7)` }}>
      {/* a wet sheen across the top and beads of rain on the wood */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/2" style={{ background: 'linear-gradient(180deg, rgba(220,236,255,0.18), transparent)' }} />
      {[[14, 22], [38, 70], [62, 30], [84, 64], [92, 24]].map(([x, y], i) => <span key={i} aria-hidden className="pointer-events-none absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: 4, height: 4, background: 'radial-gradient(circle at 35% 30%, #ffffff, rgba(200,225,250,0.55) 55%, rgba(120,160,200,0.2))', boxShadow: '0 1px 1px rgba(0,0,0,0.3)' }} />)}
      {!calm && <span aria-hidden className="pf-drip pointer-events-none absolute" style={{ left: '72%', top: -2, width: 3, height: 7, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'linear-gradient(180deg, rgba(230,244,255,0.95), rgba(160,200,235,0.7))' }} />}
      <ClueEmblem s={sk} size={40} />
      <span className="relative" style={acc ? { textShadow: '0 1px 2px rgba(0,0,0,0.6)' } : undefined}>{children}</span>
    </motion.button>
  );
}

function RainStamp({ sk, calm }: { sk: ClueSkin; calm: boolean }) {
  return (
    <div className="relative mx-auto mt-3 flex justify-center">
      <motion.div initial={{ scale: 3, opacity: 0, rotate: -28 }} animate={{ scale: 1, opacity: 1, rotate: -5 }} transition={{ delay: 0.15, type: 'spring', stiffness: 520, damping: 15 }}
        className="relative inline-flex items-center gap-2 overflow-visible rounded-[8px] py-1.5 pl-1.5 pr-4"
        style={{ background: WOOD_DARK, boxShadow: `0 0 0 2px ${sk.accent}, 0 0 0 5px rgba(0,0,0,0.4), 0 0 0 6.5px ${sk.accent}, 0 14px 28px -10px rgba(0,0,0,0.85)` }}>
        <ClueEmblem s={sk} size={54} />
        <span className="font-['Anton'] text-[28px] uppercase leading-none tracking-[0.08em]" style={{ color: '#fff2dc', textShadow: `0 0 14px ${sk.accent}, 0 2px 2px rgba(0,0,0,0.5)` }}>{t('Case closed')}</span>
        {/* rain finding the stamp: drops fall, splash and leave wet marks on it */}
        {!calm && [[22, 0.9], [58, 1.5], [80, 2.2], [40, 3.1]].map(([x, d], i) => (
          <span key={i} aria-hidden className="pointer-events-none absolute" style={{ left: `${x}%`, top: 0 }}>
            <span className="pf-raindrop absolute -ml-[2px] block" style={{ width: 4, height: 9, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'linear-gradient(180deg, rgba(230,244,255,0.95), rgba(160,200,235,0.75))', animationDelay: `${d}s` }} />
            <span className="pf-splash absolute -ml-[9px] block rounded-full" style={{ top: 18, width: 18, height: 6, border: '1.5px solid rgba(220,238,255,0.85)', animationDelay: `${d}s` }} />
            <span className="pf-wetmark absolute -ml-[5px] block rounded-full" style={{ top: 16, width: 10, height: 8, background: 'radial-gradient(circle, rgba(10,6,2,0.35), transparent 70%)', animationDelay: `${d}s` }} />
          </span>
        ))}
      </motion.div>
    </div>
  );
}
