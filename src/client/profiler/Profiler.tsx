import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
  const stars = gaveUp ? 0 : chain.length <= 2 ? 3 : chain.length === 3 ? 2 : 1;
  const share = () => {
    const txt = `Profiler ${daily ? '#' + caseNo(seed) : t('practice')} · ${gaveUp ? t('unsolved') : '★'.repeat(stars) + '☆'.repeat(3 - stars)}\n${t('{n} suspects, {m} tries', { n: chain.length, m: tries })}\nnightfalls.my.id`;
    navigator.clipboard.writeText(txt).then(() => toast(t('Copied!'), 'success'), () => toast(txt, 'info'));
  };

  return (
    <IosPage style={{ background: 'radial-gradient(70% 40% at 50% 30%, rgba(232,180,90,0.16), transparent 70%), linear-gradient(180deg, #120d07, #050403 80%)', minHeight: '100%' }}>
      <NavBar onBack={onExit} backLabel="Profiler" tint={AMBER} title={daily ? t('Case #{n}', { n: caseNo(seed) }) : t('Practice case')} />
      <div className="mx-auto max-w-[520px]">
        {/* the trail: every clue so far, with how the suspect stands against it */}
        <div className="mb-4 flex flex-col gap-1.5">
          {cs.clues.slice(0, step).map((c, i) => (
            <div key={i} className="flex items-center gap-3 rounded-[10px] px-3 py-2 text-[13px]" style={{ background: 'rgba(242,232,210,0.07)', boxShadow: '0 0 0 1px rgba(242,232,210,0.1) inset' }}>
              <span className="w-12 shrink-0 font-mono text-[11px] font-bold uppercase" style={{ color: AMBER }}>#{i + 1}</span>
              <span className="flex-1" style={{ color: IOS.label2 }}>{clueText(c, cs.cat)}</span>
              {shown && <span className="font-bold" style={{ color: (miss ? check(miss.word, cs, step) : marks)?.[i] ? '#5fd38a' : '#ff6b5b' }}>{(miss ? check(miss.word, cs, step) : marks)?.[i] ? '✓' : '✗'}</span>}
            </div>
          ))}
        </div>

        {/* the clue card, pinned to the board */}
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 24, rotate: 3 }} animate={{ opacity: 1, y: 0, rotate: -1.2 }} exit={{ opacity: 0, y: -16, rotate: -4 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="relative rounded-[6px] px-5 pb-6 pt-7" style={{ background: `linear-gradient(180deg, ${PAPER}, #e6d9bb)`, color: INK, boxShadow: '0 18px 40px -12px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.6) inset' }}>
            <svg viewBox="0 0 24 24" width="26" height="26" className="absolute left-1/2 top-[-12px] -translate-x-1/2" aria-hidden><circle cx="12" cy="12" r="9" fill={AMBER} stroke="#6a4612" strokeWidth="1.4" /><path d="M15 6 A7 7 0 1 0 15 18 A5.5 5.5 0 1 1 15 6 Z" fill="#fff8e6" /></svg>
            <div className="flex items-center justify-between border-b pb-2 font-mono text-[12px] font-bold uppercase tracking-[0.14em]" style={{ borderColor: 'rgba(42,33,22,0.25)', color: '#8a2a1a' }}>
              <span>{t('Clue {n} of {m}', { n: step + 1, m: CLUES })}</span>
              <span className="flex gap-1">{Array.from({ length: CLUES }, (_, i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: i <= step ? '#8a2a1a' : 'rgba(42,33,22,0.2)' }} />)}</span>
            </div>
            <p className="mt-3 text-[21px] font-semibold leading-snug" style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{clueText(cs.clues[step], cs.cat)}</p>
            <div className="mt-5 border-t border-dashed pt-4 text-center" style={{ borderColor: 'rgba(42,33,22,0.3)' }}>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: 'rgba(42,33,22,0.55)' }}>{t('Suspect')}</div>
              <div className="mt-1 min-h-[40px] font-mono text-[32px] font-bold uppercase tracking-[0.06em]">{shown ?? '?'}</div>
              {shown && (
                <motion.div key={shown + step} initial={{ scale: 1.8, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="mx-auto mt-2 inline-block rounded-[4px] px-3 py-1 font-mono text-[15px] font-black uppercase tracking-[0.16em]" style={{ color: shownFits ? OK : BAD, boxShadow: `0 0 0 2.5px ${shownFits ? OK : BAD} inset` }}>
                  {shownFits ? t('Fits') : t('No fit')}
                </motion.div>
              )}
              <div className="mt-2 text-[13px]" style={{ color: 'rgba(42,33,22,0.7)' }}>
                {!shown ? t('Name something that fits this clue.') : shownFits ? t('Fits every clue so far.') : miss ? t('It breaks clue {n}. Name another suspect.', { n: miss.broke }) : t('It no longer fits. Name a new suspect.')}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {!done ? (
          <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); name(); }}>
            <input ref={input} id="pf-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t('Type a suspect…')} maxLength={24}
              className="min-w-0 flex-1 rounded-[12px] px-4 text-[17px] outline-none" style={{ background: 'rgba(242,232,210,0.1)', boxShadow: '0 0 0 1px rgba(242,232,210,0.2) inset', color: IOS.label, height: 50 }} />
            {typed.trim() || !fits ? (
              <IosButton id="pf-name" submit tint={AMBER} ink={INK} className="!w-auto px-5" disabled={!typed.trim()}>{t('Accuse')}</IosButton>
            ) : (
              <IosButton id="pf-next" tint={OK} className="!w-auto px-5" onClick={next}>{step === CLUES - 1 ? t('Close case') : t('Next clue')}</IosButton>
            )}
          </form>
        ) : null}
        {!done && <button type="button" id="pf-giveup" className="mx-auto mt-4 block text-[13px]" style={{ color: IOS.label3 }} onClick={() => finish(true)}>{t('Give up and see the answers')}</button>}

        {done && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 rounded-[18px] p-5 text-center" style={{ background: 'rgba(232,180,90,0.1)', boxShadow: '0 0 0 1px rgba(232,180,90,0.3) inset' }}>
            <div className="text-[13px] font-semibold uppercase tracking-[0.14em]" style={{ color: AMBER }}>{gaveUp ? t('Case unsolved') : t('Case closed')}</div>
            {!gaveUp && <div className="mt-1 text-[30px] tracking-[0.2em]" style={{ color: AMBER }}>{'★'.repeat(stars)}<span style={{ opacity: 0.25 }}>{'★'.repeat(3 - stars)}</span></div>}
            {chain.length > 0 && <div className="mt-2 font-mono text-[15px] font-bold uppercase">{chain.join(' → ')}</div>}
            <div className="mt-1 text-[13px]" style={{ color: IOS.label2 }}>{t('{n} suspects, {m} tries', { n: chain.length, m: tries })}</div>
            <div className="mt-4 text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: IOS.label3 }}>{t('Every suspect that fits all five clues')}</div>
            <div className="mt-1 font-mono text-[14px] uppercase" style={{ color: IOS.label2 }}>{suspects(cs).join(' · ')}</div>
            <div className="mt-5 flex gap-2">
              <IosButton kind="tinted" tint={AMBER} onClick={share}>{t('Share')}</IosButton>
              <IosButton id="pf-again" tint={AMBER} ink={INK} onClick={onPractice}>{t('Practice case')}</IosButton>
            </div>
          </motion.div>
        )}
      </div>
    </IosPage>
  );
}
