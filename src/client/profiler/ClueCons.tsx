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
  if (sk.cons === 'post') return <PostDesk sk={sk} calm={calm} />;
  if (sk.cons === 'sleeper') return <TrainDesk sk={sk} calm={calm} />;
  if (sk.cons === 'archive') return <LibraryDesk sk={sk} calm={calm} />;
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
  if (sk.cons === 'post') return <PostButton id={id} acc={acc} submit={submit} disabled={disabled} onClick={onClick} sk={sk}>{children}</PostButton>;
  if (sk.cons === 'sleeper') return <TicketButton id={id} acc={acc} submit={submit} disabled={disabled} onClick={onClick} sk={sk}>{children}</TicketButton>;
  if (sk.cons === 'archive') return <SpineButton id={id} acc={acc} submit={submit} disabled={disabled} onClick={onClick} sk={sk}>{children}</SpineButton>;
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
  if (sk.cons === 'post') return <PostStamp sk={sk} calm={calm} />;
  if (sk.cons === 'sleeper') return <TrainStamp sk={sk} calm={calm} />;
  if (sk.cons === 'archive') return <ArchiveStamp sk={sk} calm={calm} />;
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

/* ---------------------------------------------------------------- Cupid's Post Office: its own table, buttons and stamp
 *   C2: the buttons are envelopes: airmail stripes along the edge, the flap's crease and a red wax heart seal.
 *   C4: the table is the sorting desk: pink felt scattered with letters, stamps and a few petals, a letter sliding now and then.
 *   C6: CASE CLOSED lands as a round postmark with wavy cancel lines, then a wax heart seal presses onto it. */

const AIRMAIL = 'repeating-linear-gradient(135deg, #d6164a 0 6px, #fff6f2 6px 9px, #ff8aac 9px 15px, #fff6f2 15px 18px)';
const FELT = 'radial-gradient(60% 45% at 50% 30%, rgba(255,190,210,0.16), transparent 70%), radial-gradient(130% 100% at 50% 45%, transparent 40%, rgba(20,2,8,0.85)), repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 6px), linear-gradient(180deg, #7a1838, #3a0818)';

function WaxHeart({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="-12 -12 24 24" width={size} height={size} aria-hidden className="shrink-0">
      <circle r="10" fill="#b80c3a" stroke="#7a0824" strokeWidth="1" />
      {Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 9.4} cy={Math.sin(a) * 9.4} r="2" fill="#b80c3a" />; })}
      <path d="M0 4.4 C-6.4 0.6 -3.6 -4.4 0 -1.6 C3.6 -4.4 6.4 0.6 0 4.4 Z" fill="#7a0824" />
      <path d="M-5 -5 Q-2.6 -7 0 -6.4" stroke="#ff8aac" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

function PostDesk({ sk, calm }: { sk: ClueSkin; calm: boolean }) {
  const letters: [number, number, number, string][] = [[6, 10, -14, '#ffd0dc'], [72, 8, 10, '#fff6f2'], [14, 70, 8, '#ff8aac'], [80, 66, -8, '#ffd0dc'], [44, 84, 4, '#fff6f2'], [88, 34, 18, '#ffe9a8']];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1, background: FELT }}>
      {letters.map(([x, y, r, c], i) => (
        <div key={i} className={!calm && i % 3 === 0 ? 'pf-letterslide' : ''} style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: 92, height: 60, transform: `rotate(${r}deg)`, background: c, borderRadius: 3, boxShadow: '0 4px 10px rgba(0,0,0,0.35)', animationDelay: `${-i * 1.4}s`, opacity: 0.55 }}>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(155deg, transparent 49%, rgba(138,58,74,0.45) 50%, transparent 51%), linear-gradient(25deg, transparent 49%, rgba(138,58,74,0.45) 50%, transparent 51%)' }} />
          <div style={{ position: 'absolute', right: 6, top: 6, width: 16, height: 20, background: '#ffd0dc', outline: '2px dotted #fff6f2', outlineOffset: -1 }} />
        </div>
      ))}
      {!calm && [[30, 0], [62, 2.4], [18, 4.6]].map(([x, d], i) => <span key={`p${i}`} className="pf-petal absolute block" style={{ left: `${x}%`, top: -20, width: 10, height: 12, borderRadius: '60% 60% 50% 50% / 70% 70% 30% 30%', background: i % 2 ? '#ff8aac' : '#d6164a', animationDelay: `${d}s` }} />)}
      <div className="absolute left-1/2 top-[58%]" style={{ opacity: 0.08, transform: 'translate(-50%, -50%) rotate(-8deg)' }}>
        <ClueEmblem s={sk} size={Math.round(Math.min(typeof window !== 'undefined' ? window.innerWidth : 600, 640) * 0.7)} still />
      </div>
    </div>
  );
}

function PostButton({ id, acc, submit, disabled, onClick, sk, children }: { id: string; acc: boolean; submit?: boolean; disabled?: boolean; onClick?: () => void; sk: ClueSkin; children: ReactNode }) {
  return (
    <motion.button id={id} type={submit ? 'submit' : 'button'} disabled={disabled} whileTap={disabled ? undefined : { scale: 0.96 }} onClick={() => { if (disabled) return; sfx.click(); onClick?.(); }}
      className="relative inline-flex h-[50px] shrink-0 items-center gap-1.5 overflow-hidden rounded-[10px] pl-2 pr-4 text-[17px] font-semibold disabled:opacity-45"
      style={{ background: acc ? '#b80c3a' : '#fff6f2', color: acc ? '#fff0f4' : sk.ink, boxShadow: `0 0 0 1.5px ${acc ? '#7a0824' : '#e8c0c8'} inset, 0 6px 14px -6px rgba(0,0,0,0.7)` }}>
      {/* airmail stripes along the top and bottom edge, and the flap's crease */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[4px]" style={{ background: AIRMAIL }} />
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[4px]" style={{ background: AIRMAIL }} />
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(170deg, transparent 49%, ${acc ? 'rgba(255,255,255,0.16)' : 'rgba(138,58,74,0.18)'} 50%, transparent 51%), linear-gradient(10deg, transparent 49%, ${acc ? 'rgba(255,255,255,0.16)' : 'rgba(138,58,74,0.18)'} 50%, transparent 51%)` }} />
      <WaxHeart size={30} />
      <span className="relative" style={acc ? { textShadow: '0 1px 2px rgba(0,0,0,0.5)' } : undefined}>{children}</span>
    </motion.button>
  );
}

function PostStamp({ sk, calm }: { sk: ClueSkin; calm: boolean }) {
  return (
    <div className="relative mx-auto mt-3 flex justify-center">
      <div className="pf-postmark relative flex h-[120px] w-[260px] items-center justify-center" style={{ transform: 'rotate(-6deg)' }}>
        {/* the round postmark and its wavy cancel lines */}
        <svg viewBox="0 0 260 120" className="absolute inset-0 h-full w-full" aria-hidden>
          <circle cx="70" cy="60" r="52" fill="rgba(255,246,242,0.92)" stroke={sk.accent} strokeWidth="4" />
          <circle cx="70" cy="60" r="42" fill="none" stroke={sk.accent} strokeWidth="1.5" />
          {[0, 14, 28, 42].map((d) => <path key={d} d={`M126 ${39 + d} q12 -7 24 0 t24 0 t24 0 t24 0 t24 0`} stroke={sk.accent} strokeWidth="3" fill="none" opacity="0.85" />)}
          <path id="pf-pm-arc" d="M28 60 A42 42 0 0 1 112 60" fill="none" />
          <text fontFamily="'Anton', sans-serif" fontSize="11" letterSpacing="2" fill={sk.accent}><textPath href="#pf-pm-arc" startOffset="50%" textAnchor="middle">CUPID’S POST</textPath></text>
          <text x="70" y="94" textAnchor="middle" fontFamily="'Anton', sans-serif" fontSize="10" fill={sk.accent}>14 · II</text>
        </svg>
        <span className="relative ml-[-104px] font-['Anton'] text-[22px] uppercase leading-none tracking-[0.06em]" style={{ color: sk.accent }}>{t('Case closed')}</span>
        {/* the wax heart seal pressing onto it */}
        <span className={calm ? 'absolute right-[18px] top-[34px]' : 'pf-seal absolute right-[18px] top-[34px]'}><WaxHeart size={52} /></span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Sleeper Car: its own table, buttons and stamp
 *   C2: the buttons are train tickets, a perforated stub on the left with a punched hole.
 *   C4: the table is the compartment's little wooden table by the window, bands of light from passing lamps sliding over it.
 *   C6: CASE CLOSED is printed on a big ticket, then the conductor's punch clips a hole and his stamp lands. */

const TICKET = 'radial-gradient(120% 80% at 50% 0%, rgba(255,255,255,0.35), transparent 60%), linear-gradient(180deg, #f6e2b0, #e8cc8a)';

function TicketButton({ id, acc, submit, disabled, onClick, sk, children }: { id: string; acc: boolean; submit?: boolean; disabled?: boolean; onClick?: () => void; sk: ClueSkin; children: ReactNode }) {
  return (
    <motion.button id={id} type={submit ? 'submit' : 'button'} disabled={disabled} whileTap={disabled ? undefined : { scale: 0.96 }} onClick={() => { if (disabled) return; sfx.click(); onClick?.(); }}
      className="relative inline-flex h-[50px] shrink-0 items-center gap-1 overflow-hidden pl-1 pr-4 text-[17px] font-semibold disabled:opacity-45"
      style={{ background: acc ? 'linear-gradient(180deg, #8a1424, #5a0a14)' : TICKET, color: acc ? '#fff2dc' : '#3a1e0a', borderRadius: 6, WebkitMaskImage: 'radial-gradient(circle 7px at 0 50%, transparent 98%, #000), radial-gradient(circle 7px at 100% 50%, transparent 98%, #000)', WebkitMaskComposite: 'source-in', maskImage: 'radial-gradient(circle 7px at 0 50%, transparent 98%, #000), radial-gradient(circle 7px at 100% 50%, transparent 98%, #000)', maskComposite: 'intersect', boxShadow: `0 6px 14px -6px rgba(0,0,0,0.7)` }}>
      <span aria-hidden className="pointer-events-none absolute inset-y-[6px] left-[52px] w-0 border-l-2 border-dashed" style={{ borderColor: acc ? 'rgba(255,220,180,0.45)' : 'rgba(138,106,58,0.6)' }} />
      <span aria-hidden className="pointer-events-none absolute left-[60px] top-[6px] h-[6px] w-[6px] rounded-full" style={{ background: acc ? '#2a0408' : '#3a1e0a' }} />
      <ClueEmblem s={sk} size={40} />
      <span className="relative ml-3" style={acc ? { textShadow: '0 1px 2px rgba(0,0,0,0.6)' } : undefined}>{children}</span>
    </motion.button>
  );
}

function TrainDesk({ sk, calm }: { sk: ClueSkin; calm: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1, background: 'radial-gradient(130% 100% at 50% 45%, transparent 40%, rgba(4,2,8,0.85)), repeating-linear-gradient(90deg, rgba(0,0,0,0.14) 0 2px, transparent 2px 13px), linear-gradient(180deg, #6a3a1e, #3a1e0e)' }}>
      {/* lamps outside the window sweeping across the table */}
      {!calm && [0, 1, 2].map((i) => <div key={i} className="pf-trainlight absolute inset-y-0 w-[18%]" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,214,140,0.18), transparent)', animationDelay: `${-i * 1.1}s` }} />)}
      <div className="absolute inset-x-0 top-0 h-[8%]" style={{ background: 'linear-gradient(180deg, #c9a24a, #8a6a2a)', opacity: 0.7 }} />
      <div className="absolute left-1/2 top-[56%]" style={{ opacity: 0.08, transform: 'translate(-50%, -50%) rotate(-8deg)' }}>
        <ClueEmblem s={sk} size={Math.round(Math.min(typeof window !== 'undefined' ? window.innerWidth : 600, 640) * 0.7)} still />
      </div>
    </div>
  );
}

function TrainStamp({ sk, calm }: { sk: ClueSkin; calm: boolean }) {
  return (
    <div className="relative mx-auto mt-3 flex justify-center">
      <div className="pf-postmark relative inline-flex items-center gap-2 py-2 pl-2 pr-8" style={{ background: TICKET, borderRadius: 6, transform: 'rotate(-4deg)', boxShadow: `0 0 0 2px ${sk.accent}, 0 14px 28px -10px rgba(0,0,0,0.85)` }}>
        <ClueEmblem s={sk} size={50} />
        <div className="border-l-2 border-dashed pl-3" style={{ borderColor: 'rgba(138,106,58,0.6)' }}>
          <div className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: '#7a1a14' }}>{t('Sleeper Train')}</div>
          <div className="font-['Anton'] text-[26px] uppercase leading-none tracking-[0.06em]" style={{ color: '#3a1e0a' }}>{t('Case closed')}</div>
        </div>
        {/* the punched hole and the conductor's stamp */}
        <span className={calm ? 'absolute right-3 top-3 h-3 w-3 rounded-full bg-[#14080a]' : 'pf-punch absolute right-3 top-3 h-3 w-3 rounded-full bg-[#14080a]'} />
        <span className={calm ? 'absolute -bottom-3 right-5 rounded-full border-2 px-2 py-0.5 text-[9px] font-bold uppercase' : 'pf-seal absolute -bottom-3 right-5 rounded-full border-2 px-2 py-0.5 text-[9px] font-bold uppercase'} style={{ borderColor: '#1f3a8a', color: '#1f3a8a', background: 'rgba(255,255,255,0.6)', transform: 'rotate(-10deg)' }}>{t('Checked')}</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Candlelit Archive: its own table, buttons and stamp
 *   C2: the buttons are leather book spines with gold bands and a gilt title line.
 *   C4: the table is the reading desk by candlelight, the light flickering over the green leather top.
 *   C6: CASE CLOSED is written on a parchment slip and sealed with a drop of red wax. */

const LEATHER = 'repeating-linear-gradient(90deg, rgba(0,0,0,0.12) 0 1px, transparent 1px 5px), linear-gradient(180deg, #6a1a14, #3a0a08)';
const LEATHER_LIGHT = 'repeating-linear-gradient(90deg, rgba(0,0,0,0.08) 0 1px, transparent 1px 5px), linear-gradient(180deg, #2a4a3a, #14281e)';

function SpineButton({ id, acc, submit, disabled, onClick, sk, children }: { id: string; acc: boolean; submit?: boolean; disabled?: boolean; onClick?: () => void; sk: ClueSkin; children: ReactNode }) {
  return (
    <motion.button id={id} type={submit ? 'submit' : 'button'} disabled={disabled} whileTap={disabled ? undefined : { scale: 0.96 }} onClick={() => { if (disabled) return; sfx.click(); onClick?.(); }}
      className="relative inline-flex h-[50px] shrink-0 items-center gap-1 overflow-hidden rounded-[6px] pl-1 pr-4 text-[17px] font-semibold disabled:opacity-45"
      style={{ background: acc ? LEATHER : LEATHER_LIGHT, color: '#f6e6b8', boxShadow: '0 6px 14px -6px rgba(0,0,0,0.7), inset 0 0 0 1px rgba(0,0,0,0.4)' }}>
      {[6, 40].map((y) => <span key={y} aria-hidden className="pointer-events-none absolute inset-x-2 h-[3px] rounded-full" style={{ top: y, background: 'linear-gradient(90deg, #8a6a2a, #f2d88a, #8a6a2a)' }} />)}
      <ClueEmblem s={sk} size={40} />
      <span className="relative" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}>{children}</span>
    </motion.button>
  );
}

function LibraryDesk({ sk, calm }: { sk: ClueSkin; calm: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1, background: 'radial-gradient(130% 100% at 50% 45%, transparent 38%, rgba(4,2,0,0.88)), linear-gradient(180deg, #1f3a2a, #0e1e14)' }}>
      <div className="absolute inset-[4%] rounded-[10px]" style={{ boxShadow: 'inset 0 0 0 3px rgba(201,162,74,0.45)' }} />
      <div className={calm ? 'absolute left-[8%] top-[6%] h-[50%] w-[50%] rounded-full' : 'pf-candle absolute left-[8%] top-[6%] h-[50%] w-[50%] rounded-full'} style={{ background: 'radial-gradient(circle, rgba(255,200,110,0.22), transparent 70%)' }} />
      <div className="absolute left-1/2 top-[58%]" style={{ opacity: 0.08, transform: 'translate(-50%, -50%) rotate(-8deg)' }}>
        <ClueEmblem s={sk} size={Math.round(Math.min(typeof window !== 'undefined' ? window.innerWidth : 600, 640) * 0.7)} still />
      </div>
    </div>
  );
}

function ArchiveStamp({ sk, calm }: { sk: ClueSkin; calm: boolean }) {
  return (
    <div className="relative mx-auto mt-3 flex justify-center">
      <div className="pf-postmark relative inline-flex items-center gap-2 py-2 pl-2 pr-10" style={{ background: 'radial-gradient(120% 90% at 50% 50%, #f6ecd6, #e0cc9a)', borderRadius: 4, transform: 'rotate(-3deg)', boxShadow: '0 14px 28px -10px rgba(0,0,0,0.85)' }}>
        <ClueEmblem s={sk} size={50} />
        <span className="font-['Anton'] text-[26px] uppercase leading-none tracking-[0.06em]" style={{ color: '#3a1e0a' }}>{t('Case closed')}</span>
        <span className={calm ? 'absolute -right-3 top-1/2 -translate-y-1/2' : 'pf-seal absolute -right-3 top-1/2 -translate-y-1/2'}>
          <svg viewBox="-14 -14 28 28" width="46" height="46" aria-hidden>
            <circle r="11" fill="#9a1a24" stroke="#5a0a10" strokeWidth="1" />
            {Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 10.4} cy={Math.sin(a) * 10.4} r="2.4" fill="#9a1a24" />; })}
            <circle r="6.6" fill="none" stroke="#5a0a10" strokeWidth="1" />
            <path d="M-3 -3 L0 3 L3 -3" stroke="#5a0a10" strokeWidth="1.4" fill="none" />
            <path d="M-6 -7 Q-3 -9 0 -8.4" stroke="#ff8a8a" strokeWidth="1" fill="none" opacity="0.6" />
          </svg>
        </span>
      </div>
    </div>
  );
}
