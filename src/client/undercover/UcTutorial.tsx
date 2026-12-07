import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Page } from '../components/ui';
import { Avatar } from '../components/Avatar';
import { setPrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { MrWhiteMark } from './WordFlipCard';

/** A small index card with a handwritten word, for the illustrations. */
function Mini({ word, tilt = 0, odd, white, dim }: { word?: string; tilt?: number; odd?: boolean; white?: boolean; dim?: boolean }) {
  return (
    <motion.div
      initial={{ y: 30, opacity: 0, rotate: 0 }}
      animate={{ y: 0, opacity: dim ? 0.45 : 1, rotate: tilt }}
      transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      className={`flex h-24 w-[4.4rem] flex-col items-center justify-center rounded-[3px] shadow-[0_8px_14px_rgba(0,0,0,0.6)] ${white ? 'bg-white' : 'bg-[#f4f0e7]'} ${odd ? 'ring-4 ring-[#d01f1f]' : ''}`}
    >
      {white ? <MrWhiteMark size={40} /> : <span className="font-['Anton'] text-[20px] uppercase leading-none text-[#1c1816]">{word}</span>}
    </motion.div>
  );
}

function Bubble({ text, who, delay }: { text: string; who: number; delay: number }) {
  return (
    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay }} className="flex items-center gap-2">
      <Avatar index={who} size={30} ring={false} />
      <span className="marker rounded-[14px] rounded-bl-[2px] bg-white px-3 py-1 text-[20px] leading-tight text-[#d01f1f] shadow-[0_4px_8px_rgba(0,0,0,0.5)]">{text}</span>
    </motion.div>
  );
}

const SLIDES: { title: string; body: string; art: () => JSX.Element }[] = [
  {
    title: 'Everyone gets a word card',
    body: 'Most of the table gets the same secret word. Look at yours, remember it, tell nobody.',
    art: () => (
      <div className="flex justify-center gap-2">
        <Mini word={t('Coffee')} tilt={-6} />
        <Mini word={t('Coffee')} tilt={3} />
        <Mini word={t('Coffee')} tilt={-2} />
        <Mini word={t('Coffee')} tilt={5} />
      </div>
    )
  },
  {
    title: 'One card is different',
    body: 'The Undercover got a similar word. They do not know they are the odd one out, so they think they are a civilian.',
    art: () => (
      <div className="flex justify-center gap-2">
        <Mini word={t('Coffee')} tilt={-6} dim />
        <Mini word={t('Coffee')} tilt={3} dim />
        <Mini word={t('Tea')} tilt={-2} odd />
        <Mini word={t('Coffee')} tilt={5} dim />
      </div>
    )
  },
  {
    title: 'Mr. White has nothing',
    body: 'Mr. White gets an empty card and knows it. Listen to everyone, then bluff a clue that fits.',
    art: () => (
      <div className="flex justify-center gap-2">
        <Mini word={t('Coffee')} tilt={-6} dim />
        <Mini white tilt={4} />
        <Mini word={t('Coffee')} tilt={-3} dim />
      </div>
    )
  },
  {
    title: 'One clue each, in turn',
    body: 'Describe your word without saying it. Too obvious and the Undercover catches on. Too vague and you look guilty.',
    art: () => (
      <div className="mx-auto flex w-fit flex-col gap-2">
        <Bubble who={2} text={t('bitter')} delay={0.1} />
        <Bubble who={7} text={t('morning')} delay={0.4} />
        <Bubble who={12} text={t('with sugar')} delay={0.7} />
        <Bubble who={17} text={t('a leaf…?')} delay={1} />
      </div>
    )
  },
  {
    title: 'Vote out the odd one',
    body: 'Talk it over, then everyone votes. The player with the most votes is out and their card is shown. A tie means a quick revote.',
    art: () => (
      <div className="flex items-end justify-center gap-4">
        {[2, 7, 17, 12].map((a, i) => (
          <div key={a} className="flex flex-col items-center gap-1">
            <div className="flex h-5 gap-0.5">{Array.from({ length: [0, 1, 3, 0][i] }, (_, k) => <motion.span key={k} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + k * 0.2 }} className="h-4 w-4 rounded-full bg-[#d01f1f]" />)}</div>
            <div className={i === 2 ? 'rounded-[8px] ring-4 ring-[#d01f1f]' : ''}><Avatar index={a} size={44} ring={false} /></div>
          </div>
        ))}
      </div>
    )
  },
  {
    title: 'Who wins?',
    body: 'Civilians win when every Undercover and Mr. White is out. The infiltrators win if they survive until the civilians are no longer the majority. A caught Mr. White can still steal the win by guessing the civilians’ word.',
    art: () => (
      <div className="flex items-center justify-center gap-3">
        <Mini white tilt={-5} />
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 }} className="marker rounded-[3px] bg-white px-3 py-1 text-[26px] text-[#2f7d4f] shadow-[0_6px_12px_rgba(0,0,0,0.5)]">“{t('Coffee')}!” ✓</motion.div>
      </div>
    )
  }
];

export function UcTutorial() {
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const done = () => {
    setPrefs({ ucIntroSeen: true });
    sfx.stamp();
    navigate('/undercover');
  };
  const s = SLIDES[i];
  return (
    <Page>
      <div className="mb-4 flex items-center justify-between">
        <span className="title on-felt text-[30px]">{t('How to play')}</span>
        <button type="button" onClick={done} className="relative z-30 rounded-full bg-[#1c1816] px-3 py-1 text-[13px] font-bold text-[#f4efe6] shadow-[0_4px_8px_rgba(0,0,0,0.35)]">{t('Skip')}</button>
      </div>
      <div className="mx-auto max-w-lg">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, x: 40, rotate: 2 }} animate={{ opacity: 1, x: 0, rotate: -0.6 }} exit={{ opacity: 0, x: -40, rotate: -3 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }} className="glass p-5 pt-6">
            <div className="mb-1 text-right font-mono text-[11px] font-bold text-[#211c16]/50">{i + 1} / {SLIDES.length}</div>
            <div className="flex min-h-[9.5rem] items-center justify-center rounded-[8px] bg-[#1d1b1a] p-4" style={{ backgroundImage: 'repeating-linear-gradient(35deg, rgba(255,255,255,0.03) 0 2px, transparent 2px 5px)' }}>{s.art()}</div>
            <h2 className="title mt-4 text-[26px] leading-tight">{t(s.title)}</h2>
            <p className="mt-2 text-[15px] font-semibold leading-relaxed text-[#211c16]/80">{t(s.body)}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-4 flex justify-center gap-1.5">
          {SLIDES.map((_, k) => <button key={k} type="button" onClick={() => setI(k)} aria-label={`${k + 1}`} className={`h-2.5 rounded-full transition-all ${k === i ? 'w-7 bg-[#d01f1f]' : 'w-2.5 bg-[#efe9df]'}`} />)}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" disabled={i === 0} onClick={() => { sfx.click(); setI(i - 1); }} className="btn btn-ghost py-3">← {t('Back')}</button>
          <button type="button" onClick={() => { sfx.click(); last ? done() : setI(i + 1); }} className="btn btn-primary py-3">{last ? t('Got it, let’s play') : t('Next')} →</button>
        </div>
      </div>
    </Page>
  );
}
