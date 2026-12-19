import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useCalm } from '../lib/motion';
import { IOS, IosButton, IosPage, NavBar } from '../components/ios';
import { currentLang, t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { todayKey } from '../../cases/engine';
import { loadDays, profilerToday, saveDay } from './store';
import { CLUES, check, deal, fitsAll, known, norm, suspects, type Case, type Clue, type Lang } from './engine';

/* Profiler: read the clue, name a suspect. Each new clue narrows the profile, and your suspect has to fit every clue
 * so far or you name another. Five clues and the case is closed. One daily case, and practice cases as often as you like. */

const AMBER = '#e8b45a';
const PAPER = '#f2e8d2';
const INK = '#2a2116';
const OK = '#2f8f4e';
const BAD = '#c0392b';
const FIRST_DAY = new Date(2026, 11, 20).getTime();
const caseNo = (key: string) => Math.max(1, Math.round((new Date(key + 'T00:00:00').getTime() - FIRST_DAY) / 86400000) + 1);


const TAG: Record<string, string> = {
  fruit: 'It is a fruit.', veg: 'It is a vegetable.', sweet: 'It tastes sweet.', savory: 'It tastes savory.', spicy: 'It is spicy.',
  tree: 'It grows on a tree.', plant: 'It comes from a plant.', pit: 'It has one big hard seed inside.', seeds: 'It has seeds inside.',
  cook: 'It is usually cooked before you eat it.', raw: 'You can eat it raw.', sea: 'It comes from the sea.', meat: 'It is made of meat.',
  flour: 'It is made from flour.', snack: 'It is a snack.', round: 'It is round.',
  red: 'It can be red.', yellow: 'It can be yellow.', green: 'It can be green.', orange: 'It can be orange.', white: 'It can be white.',
  brown: 'It can be brown.', black: 'It can be black.', purple: 'It can be purple.', gray: 'It can be gray.', pink: 'It can be pink.', blue: 'It can be blue.',
  fly: 'It can fly.', swim: 'It can swim.', legs4: 'It walks on four legs.', legs2: 'It walks on two legs.', fur: 'It has fur.',
  pet: 'People keep it as a pet.', farm: 'It lives on farms.', wild: 'It lives in the wild.', big: 'It is bigger than a person.',
  small: 'It fits in your hand.', insect: 'It is an insect.', egg: 'It hatches from an egg.', night: 'It comes out at night.',
  stripes: 'It has stripes.', spots: 'It has spots.', horns: 'It has horns or antlers.',
  kitchen: 'You find it in the kitchen.', school: 'You use it at school.', elec: 'It needs electricity or batteries.',
  wood: 'It can be made of wood.', metal: 'It can be made of metal.', glass: 'It can be made of glass.', plastic: 'It can be made of plastic.',
  soft: 'It is soft.', sharp: 'It is sharp.', pocket: 'It fits in your pocket.', bedroom: 'You find it in a bedroom.',
  bathroom: 'You find it in the bathroom.', write: 'You write or draw with it.'
};
const CAT = { food: 'Name something you can eat.', animal: 'Name an animal.', object: 'Name a thing you could find at home or at school.' };
const BIG_OBJECT = 'It is too big to carry alone.';

export function clueText(c: Clue, cat: Case['cat']): string {
  switch (c.k) {
    case 'cat': return t(CAT[c.cat]);
    case 'tag': return t(c.tag === 'big' && cat === 'object' ? BIG_OBJECT : TAG[c.tag] ?? c.tag);
    case 'start': return t('It starts with the letter {l}.', { l: c.l.toUpperCase() });
    case 'end': return t('It ends with the letter {l}.', { l: c.l.toUpperCase() });
    case 'has': return t('It contains the letter {l}.', { l: c.l.toUpperCase() });
    case 'not': return t('It must not contain the letter {l}.', { l: c.l.toUpperCase() });
    case 'min': return t('It has at least {n} letters.', { n: c.n });
    case 'max': return t('It has at most {n} letters.', { n: c.n });
    case 'len': return t('It has exactly {n} letters.', { n: c.n });
  }
}

/* ---------------------------------------------------------------- the hub */

export function ProfilerHub() {
  const [run, setRun] = useState<{ key: string; daily: boolean } | null>(null);
  const day = profilerToday();
  if (run) return <ProfilerRun key={run.key} seed={run.key} daily={run.daily} onExit={() => setRun(null)} onPractice={() => setRun({ key: 'p' + Date.now(), daily: false })} />;
  return (
    <IosPage style={{ background: 'radial-gradient(80% 50% at 50% -10%, rgba(232,180,90,0.22), transparent 60%), linear-gradient(180deg, #120d07, #000 70%)', minHeight: '100%' }}>
      <NavBar back="/" backLabel={t('Home')} tint={AMBER} title="Profiler" />
      <div className="mx-auto mt-4 max-w-[460px] text-center">
        <Dossier className="mx-auto" />
        <h1 className="mt-5 text-[34px] font-bold tracking-tight">Profiler</h1>
        <p className="mx-auto mt-2 max-w-[340px] text-[15px]" style={{ color: IOS.label2 }}>{t('Five clues, one suspect. Every clue narrows the profile, and your suspect has to fit them all.')}</p>
        <div className="mt-7 flex flex-col gap-3">
          <IosButton id="pf-daily" tint={AMBER} ink={INK} onClick={() => setRun({ key: todayKey(), daily: true })}>
            {day?.done ? t('See today’s case') : t('Case #{n} · today', { n: caseNo(todayKey()) })}
          </IosButton>
          <IosButton id="pf-practice" kind="tinted" tint={AMBER} onClick={() => setRun({ key: 'p' + Date.now(), daily: false })}>{t('Practice case')}</IosButton>
        </div>
        <div className="mt-8 rounded-[16px] p-4 text-left text-[14px] leading-relaxed" style={{ background: 'rgba(232,180,90,0.08)', boxShadow: '0 0 0 1px rgba(232,180,90,0.2) inset', color: IOS.label2 }}>
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: AMBER }}>{t('How to play')}</div>
          <p>{t('1. Read the first clue and name a suspect that fits.')}</p>
          <p>{t('2. Open the next clue. If your suspect still fits every clue, keep it. If not, name a new one.')}</p>
          <p>{t('3. After the fifth clue, close the case. Fewer suspects, better score.')}</p>
          <p className="mt-2 text-[13px]" style={{ color: IOS.label3 }}>{currentLang() === 'id' ? t('Answers are Indonesian words.') : t('Answers are English words.')}</p>
        </div>
      </div>
    </IosPage>
  );
}

function Dossier({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 96" width="120" height="96" className={className} aria-hidden>
      <defs>
        <linearGradient id="pfF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0c878" /><stop offset="1" stopColor="#a8742a" /></linearGradient>
        <radialGradient id="pfM" cx="40%" cy="35%" r="60%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#cfe3ff" /></radialGradient>
      </defs>
      <path d="M10 22 H46 L54 30 H110 V86 H10 Z" fill="url(#pfF)" stroke="#6a4612" strokeWidth="1.5" />
      <rect x="18" y="14" width="78" height="58" rx="2" fill={PAPER} transform="rotate(-5 57 43)" />
      <path d="M26 30 H80 M26 40 H72 M26 50 H76" stroke="#b9ab8c" strokeWidth="2" transform="rotate(-5 57 43)" />
      <path d="M10 40 H110 V86 H10 Z" fill="url(#pfF)" stroke="#6a4612" strokeWidth="1.5" />
      <circle cx="86" cy="60" r="15" fill="none" stroke="#2a2116" strokeWidth="4" /><path d="M97 71 L108 82" stroke="#2a2116" strokeWidth="6" strokeLinecap="round" />
      <circle cx="86" cy="60" r="11" fill="url(#pfM)" opacity="0.5" />
    </svg>
  );
}

/* ---------------------------------------------------------------- a case */

function ProfilerRun({ seed, daily, onExit, onPractice }: { seed: string; daily: boolean; onExit: () => void; onPractice: () => void }) {
  const lang: Lang = currentLang() === 'id' ? 'id' : 'en';
  const cs = useMemo(() => deal(daily ? 'pf:' + seed : seed, lang), [seed, daily, lang]);
  const saved = daily ? loadDays()[seed] : undefined;
  const [step, setStep] = useState(saved?.done ? CLUES - 1 : 0);
  const [chain, setChain] = useState<string[]>(saved?.chain ?? []);
  const [tries, setTries] = useState(saved?.tries ?? 0);
  const [done, setDone] = useState(!!saved?.done);
  const [gaveUp, setGaveUp] = useState(!!saved?.gaveUp);
  const [typed, setTyped] = useState('');
  const [ready, setReady] = useState(!!saved?.done);
  const [miss, setMiss] = useState<{ word: string; broke: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const suspect = chain[chain.length - 1];
  const marks = suspect ? check(suspect, cs, step) : null;
  const fits = fitsAll(marks);

  const finish = (g: boolean) => {
    setDone(true); setGaveUp(g);
    if (daily) saveDay(seed, { done: true, chain, tries, gaveUp: g });
  };
  const name = () => {
    const w = norm(typed);
    if (!w) return;
    if (!known(w, lang).length) { toast(t('Not in our files. Try another word.'), 'info', 2500); return; }
    const r = check(w, cs, step)!;
    setTries((n) => n + 1);
    if (fitsAll(r)) {
      if (w !== suspect) setChain((c) => [...c, w]);
      setMiss(null); setTyped('');
    } else {
      setMiss({ word: w, broke: r.findIndex((x) => !x) + 1 });
    }
  };
  const next = () => {
    if (step === CLUES - 1) finish(false);
    else { setStep(step + 1); setMiss(null); setTimeout(() => input.current?.focus(), 60); }
  };

  const shown = miss?.word ?? suspect;
  const shownFits = miss ? false : fits;
  // clues cleared: all five once the case is closed, else the ones the last suspect got through
  const solved = gaveUp ? step : CLUES;
  const stars = gaveUp ? 0 : Math.max(1, 6 - Math.max(1, chain.length));
  const share = () => {
    const txt = `Profiler ${daily ? '#' + caseNo(seed) : t('practice')} · ${stars}/5 ${'★'.repeat(stars) + '☆'.repeat(5 - stars)}\n${t('{n} suspects, {m} tries', { n: chain.length, m: tries })}\nnightfalls.my.id`;
    navigator.clipboard.writeText(txt).then(() => toast(t('Copied!'), 'success'), () => toast(txt, 'info'));
  };

  return (
    <div className="ios fixed inset-0 z-[5] flex flex-col" style={{ background: WOOD, fontFamily: IOS.font, color: IOS.label }}>
      <div className="relative flex h-12 shrink-0 items-center justify-center px-3" style={{ marginTop: 'env(safe-area-inset-top)' }}>
        <button type="button" onClick={onExit} className="absolute left-2 flex items-center gap-1 px-2 py-2 text-[17px]" style={{ color: AMBER }}>
          <svg viewBox="0 0 12 20" width="11" height="18" aria-hidden><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>Profiler
        </button>
        <span className="text-[17px] font-semibold" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}>{daily ? t('Case #{n}', { n: caseNo(seed) }) : t('Practice case')}</span>
      </div>
        {/* the clue cards on a ring: it spins in zoomed out, zooms in on the clue, and turns to bring in the next */}
        {!done && (
          <Ring step={step} onReady={() => setReady(true)}>
            {(i) => i > step ? <CardBack n={i + 1} /> : (
              <ClueFace n={i + 1} text={clueText(cs.clues[i], cs.cat)} live={i === step}>
                {i === step ? (
                  <>
                    <div className="mt-1 min-h-[38px] font-mono text-[30px] font-bold uppercase tracking-[0.06em]">{shown ?? '?'}</div>
                    {shown && (
                      <motion.div key={shown + step} initial={{ scale: 1.8, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                        className="mx-auto mt-1 inline-block rounded-[4px] px-3 py-1 font-mono text-[15px] font-black uppercase tracking-[0.16em]" style={{ color: shownFits ? OK : BAD, boxShadow: `0 0 0 2.5px ${shownFits ? OK : BAD} inset` }}>
                        {shownFits ? t('Fits') : t('No fit')}
                      </motion.div>
                    )}
                    <div className="mt-2 text-[13px]" style={{ color: 'rgba(42,33,22,0.7)' }}>
                      {!shown ? t('Name something that fits this clue.') : shownFits ? t('Fits every clue so far.') : miss ? t('It breaks clue {n}. Name another suspect.', { n: miss.broke }) : t('It no longer fits. Name a new suspect.')}
                    </div>
                  </>
                ) : <div className="mt-2 font-mono text-[22px] font-bold uppercase opacity-70">✓</div>}
              </ClueFace>
            )}
          </Ring>
        )}

        {!done && (
          <motion.div className="mx-auto w-full max-w-[520px] shrink-0 px-4 pb-[max(20px,env(safe-area-inset-bottom))]" initial={false} animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }} transition={{ type: 'spring', stiffness: 200, damping: 22 }} style={{ pointerEvents: ready ? 'auto' : 'none' }}>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); name(); }}>
            <input ref={input} id="pf-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t('Type a suspect…')} maxLength={24}
              className="min-w-0 flex-1 rounded-[12px] px-4 text-[17px] outline-none" style={{ background: 'rgba(242,232,210,0.1)', boxShadow: '0 0 0 1px rgba(242,232,210,0.2) inset', color: IOS.label, height: 50 }} />
            {typed.trim() || !fits ? (
              <IosButton id="pf-name" submit tint={AMBER} ink={INK} className="!w-auto px-5" disabled={!typed.trim()}>{t('Accuse')}</IosButton>
            ) : (
              <IosButton id="pf-next" tint={OK} className="!w-auto px-5" onClick={next}>{step === CLUES - 1 ? t('Close case') : t('Next clue')}</IosButton>
            )}
          </form>
        {/* the trail: how the suspect stands against each clue so far */}
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {cs.clues.map((_, i) => {
            const r = miss ? check(miss.word, cs, step) : marks;
            const on = i <= step && !!shown;
            return <span key={i} className="flex h-7 min-w-[44px] items-center justify-center rounded-full px-2 font-mono text-[12px] font-bold" style={{ background: i > step ? 'rgba(0,0,0,0.25)' : on ? (r?.[i] ? 'rgba(47,143,78,0.85)' : 'rgba(192,57,43,0.85)') : 'rgba(242,232,210,0.18)', color: '#fff8e6' }}>#{i + 1}{on ? (r?.[i] ? ' ✓' : ' ✗') : ''}</span>;
          })}
        </div>
        <button type="button" id="pf-giveup" className="mx-auto mt-3 block text-[13px]" style={{ color: 'rgba(255,241,204,0.6)' }} onClick={() => finish(true)}>{t('Give up and see the answers')}</button>
          </motion.div>
        )}

        {done && (
          <div className="flex-1 overflow-y-auto px-4 pb-[max(48px,env(safe-area-inset-bottom))] text-center"><div className="mx-auto max-w-[520px]">
            <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }} className="font-mono text-[56px] font-black leading-none" style={{ color: AMBER, textShadow: '0 0 24px rgba(232,180,90,0.45)' }}>{stars}/5</motion.div>
            <div className="mt-1 text-[13px] font-semibold uppercase tracking-[0.14em]" style={{ color: AMBER }}>{gaveUp ? t('Case unsolved') : t('Case closed')}</div>
            <div className="mt-3 flex justify-center gap-1.5">
              {Array.from({ length: 5 }, (_, i) => (
                <motion.svg key={i} viewBox="0 0 24 24" width="34" height="34" initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.35 + i * 0.12, type: 'spring', stiffness: 380, damping: 13 }}>
                  <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" fill={i < stars ? AMBER : 'rgba(232,180,90,0.16)'} stroke={i < stars ? '#fff1cc' : 'rgba(232,180,90,0.3)'} strokeWidth="1" strokeLinejoin="round" />
                </motion.svg>
              ))}
            </div>
            {/* the case's five clue cards, fanned out like a hand; the clues themselves are listed below, readable */}
            <Fan solved={solved} />
            <div className="mx-auto mt-2 flex max-w-[420px] flex-col gap-1.5 text-left">
              {cs.clues.map((c, i) => (
                <div key={i} className="flex items-center gap-3 rounded-[10px] px-3 py-2 text-[14px]" style={{ background: 'rgba(242,232,210,0.92)', color: INK, boxShadow: '0 4px 12px -6px rgba(0,0,0,0.6)' }}>
                  <span className="w-7 shrink-0 font-mono text-[12px] font-bold" style={{ color: '#8a2a1a' }}>#{i + 1}</span>
                  <span className="flex-1 leading-snug" style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{clueText(c, cs.cat)}</span>
                  <span className="font-mono text-[16px] font-black" style={{ color: i < solved ? OK : BAD }}>{i < solved ? '✓' : '✗'}</span>
                </div>
              ))}
            </div>
            {chain.length > 0 && <div className="mt-2 font-mono text-[15px] font-bold uppercase">{chain.join(' → ')}</div>}
            <div className="mt-1 text-[13px]" style={{ color: 'rgba(255,241,204,0.75)' }}>{t('{n} suspects, {m} tries', { n: chain.length, m: tries })}</div>
            <div className="mt-4 text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'rgba(255,241,204,0.65)' }}>{t('Every suspect that fits all five clues')}</div>
            <div className="mt-1 font-mono text-[15px] font-bold uppercase" style={{ color: '#fff1cc' }}>{suspects(cs).join(' · ')}</div>
            <div className="mt-5 flex gap-2">
              <IosButton kind="tinted" tint={AMBER} onClick={share}>{t('Share')}</IosButton>
              <IosButton id="pf-again" tint={AMBER} ink={INK} onClick={onPractice}>{t('Practice case')}</IosButton>
            </div>
          </div>
          </div>
        )}
    </div>
  );
}

/* ---------------------------------------------------------------- the ring of clue cards */

const R = 470, CW = 270, CH = 320, STEP = 360 / CLUES;
const REACH = R + Math.hypot(CW, CH) / 2 + 16;

/** five cards on a wheel that fills the table. On arrival the camera starts close in at the wheel's middle and pulls
 * back while the wheel spins, until the whole wheel shows, then the camera glides in on the clue; each next clue turns the wheel so the new card swings in along the
 * curve from the right, with a breath of zoom on the way. `onReady` once the camera has landed. */
function Ring({ step, onReady, children }: { step: number; onReady: () => void; children: (i: number) => ReactNode }) {
  const calm = useCalm();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [near, setNear] = useState(calm);
  const [turns, setTurns] = useState(0);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!size) return;
    if (near) { const id = setTimeout(onReady, calm ? 0 : 900); return () => clearTimeout(id); }
    const id = setTimeout(() => setNear(true), 1900); return () => clearTimeout(id);
  }, [near, !!size]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (step) setTurns((n) => n + 1); }, [step]);
  const W = size?.w ?? 360, H = size?.h ?? 420;
  const far = Math.min(W, H) / (2 * REACH);
  const zi = Math.min(1, (H - 24) / CH, (W - 24) / CW);
  const at = (z: number, centred: boolean) => ({ scale: z, y: H / 2 + (centred ? 0 : R * z) });
  const breathe = !!turns && near && !calm;
  return (
    <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
      {size && (
        <motion.div className="absolute left-1/2 top-0" style={{ transformOrigin: '0 0' }} key={turns}
          initial={calm || turns ? false : { scale: Math.max(1.3, far * 3.2), y: H / 2 }}
          animate={breathe ? { scale: [zi, zi * 0.72, zi], y: [at(zi, false).y, H / 2 + R * zi * 0.72, at(zi, false).y] } : near ? at(zi, false) : at(far, true)}
          transition={breathe ? { duration: 1, times: [0, 0.45, 1], ease: [0.45, 0, 0.2, 1] } : near ? { type: 'spring', stiffness: 55, damping: 15 } : { duration: 1.9, ease: [0.16, 1, 0.3, 1] }}>
          <motion.div style={{ transformOrigin: '0 0' }} initial={calm ? false : { rotate: turns ? -(step - 1) * STEP : 240 }} animate={{ rotate: -step * STEP }}
            transition={turns ? { type: 'spring', stiffness: 55, damping: 12, mass: 0.9 } : { duration: 1.9, ease: [0.16, 1, 0.3, 1] }}>
            {Array.from({ length: CLUES }, (_, i) => {
              const a = (i * STEP - 90) * Math.PI / 180;
              return (
                <div key={i} className="absolute" style={{ width: CW, height: CH, left: R * Math.cos(a) - CW / 2, top: R * Math.sin(a) - CH / 2, transform: `rotate(${i * STEP}deg)` }}>
                  {children(i)}
                </div>
              );
            })}
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

/* a lamp-lit wooden table: planks with grain, a warm pool of light in the middle and dark edges */
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.16" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0 0.02  0 0 0 1.1 -0.35"/></filter><rect width="480" height="480" filter="url(#g)"/></svg>')}")`;
const WOOD = [
  'radial-gradient(55% 45% at 50% 42%, rgba(255,196,120,0.30), transparent 72%)',
  'radial-gradient(130% 100% at 50% 45%, transparent 45%, rgba(10,5,2,0.78))',
  'repeating-linear-gradient(0deg, rgba(20,10,4,0.55) 0 2px, rgba(255,220,170,0.06) 2px 3px, transparent 3px 120px)',
  GRAIN,
  'linear-gradient(180deg, #7a4e2a, #5a361b 60%, #45280f)'
].join(', ');

const MoonPin = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" className="absolute left-1/2 top-[-12px] -translate-x-1/2" aria-hidden><circle cx="12" cy="12" r="9" fill={AMBER} stroke="#6a4612" strokeWidth="1.4" /><path d="M15 6 A7 7 0 1 0 15 18 A5.5 5.5 0 1 1 15 6 Z" fill="#fff8e6" /></svg>
);

function ClueFace({ n, text, live, children }: { n: number; text: string; live: boolean; children: ReactNode }) {
  return (
    <div className="relative flex h-full w-full flex-col rounded-[6px] px-5 pb-5 pt-6" style={{ background: `linear-gradient(180deg, ${PAPER}, #e6d9bb)`, color: INK, boxShadow: live ? '0 22px 44px -12px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.5) inset' : '0 12px 26px -10px rgba(0,0,0,0.8)', filter: live ? undefined : 'brightness(0.8)' }}>
      <MoonPin />
      <div className="flex items-center justify-between border-b pb-2 font-mono text-[12px] font-bold uppercase tracking-[0.14em]" style={{ borderColor: 'rgba(42,33,22,0.25)', color: '#8a2a1a' }}>
        <span>{t('Clue {n} of {m}', { n, m: CLUES })}</span>
        <span className="flex gap-1">{Array.from({ length: CLUES }, (_, i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: i < n ? '#8a2a1a' : 'rgba(42,33,22,0.2)' }} />)}</span>
      </div>
      <p className="mt-3 text-[19px] font-semibold leading-snug" style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{text}</p>
      <div className="mt-auto border-t border-dashed pt-3 text-center" style={{ borderColor: 'rgba(42,33,22,0.3)' }}>
        <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: 'rgba(42,33,22,0.55)' }}>{t('Suspect')}</div>
        {children}
      </div>
    </div>
  );
}

function CardBack({ n }: { n: number }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center rounded-[6px]" style={{ background: 'linear-gradient(160deg, #c99a4a, #7a5220)', boxShadow: '0 12px 26px -10px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,240,200,0.35) inset' }}>
      <MoonPin />
      <div className="absolute inset-3 rounded-[4px]" style={{ boxShadow: '0 0 0 1.5px rgba(255,240,200,0.35) inset' }} />
      <svg viewBox="0 0 60 60" width="70" height="70" aria-hidden><circle cx="30" cy="30" r="26" fill="none" stroke="#fff1cc" strokeWidth="2" strokeDasharray="3 4" opacity="0.7" /><path d="M36 14 A17 17 0 1 0 36 46 A13 13 0 1 1 36 14 Z" fill="#fff1cc" opacity="0.85" /></svg>
      <div className="mt-3 font-mono text-[14px] font-black uppercase tracking-[0.24em]" style={{ color: '#fff1cc' }}>{t('Clue {n} of {m}', { n, m: CLUES })}</div>
      <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: 'rgba(255,241,204,0.6)' }}>{t('Sealed')}</div>
    </div>
  );
}

/** the five case cards fanned like a hand, sized to the screen so none runs off the edge */
function Fan({ solved }: { solved: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(340);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect(); }, []);
  const cw = Math.min(96, w / 4.2), ch = cw * 1.4, gap = Math.min(cw * 0.78, (w - cw - 24) / 4);
  return (
    <div ref={box} className="relative mx-auto mt-5 w-full max-w-[420px]" style={{ height: ch + 34 }}>
      {Array.from({ length: CLUES }, (_, i) => {
        const k = i - 2;
        return (
          <motion.div key={i} initial={{ y: ch + 40, rotate: 0, x: 0, opacity: 0 }} animate={{ y: Math.abs(k) * 7, rotate: k * 9, x: k * gap, opacity: 1 }} transition={{ delay: 0.9 + i * 0.08, type: 'spring', stiffness: 160, damping: 16 }}
            className="absolute left-1/2 top-0 flex flex-col items-center justify-center rounded-[6px]" style={{ width: cw, height: ch, marginLeft: -cw / 2, transformOrigin: '50% 130%', background: `linear-gradient(180deg, ${PAPER}, #e6d9bb)`, color: INK, boxShadow: '0 10px 22px -8px rgba(0,0,0,0.8)' }}>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: '#8a2a1a' }}>#{i + 1}</span>
            <span className="mt-1 font-mono font-black leading-none" style={{ fontSize: cw * 0.42, color: i < solved ? OK : BAD }}>{i < solved ? '✓' : '✗'}</span>
          </motion.div>
        );
      })}
    </div>
  );
}
