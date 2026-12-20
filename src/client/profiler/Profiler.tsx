import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCalm } from '../lib/motion';
import { IOS, IosButton } from '../components/ios';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { navigate } from '../lib/router';
import { giveFates, itemById, type ClueSkin } from '../lib/cosmetics';
import { ClueFrameLayer, PAD } from './ClueFrames';
import { ClueEmblem } from './ClueSkins';
import { CaseButton, ClosedStamp, DeskLayer, useClueCons, PF_CONS } from './ClueCons';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { ROOMS_AVAILABLE } from '../lib/env';
import { connect, send, useOnline } from '../online/socket';
import { todayKey } from '../../cases/engine';
import { HINTS, starText, starsOf, loadDays, markSeen, profilerToday, saveDay, seenCases } from './store';
import { ID } from '../lib/i18n-id';
import { CATS, CLUES, caseAt, check, dailyIndex, fitsAll, known, nextCase, norm, suspects, type Case, type Clue } from '../../profiler/engine';
import type { Cat } from '../../profiler/words';

/* Profiler: read the clue, name a suspect. Each new clue narrows the profile, and your suspect has to fit every clue
 * so far or you name another. Five clues and the case is closed. One daily case, and practice cases as often as you like. */

export const AMBER = '#e8b45a';
export const PAPER = '#f2e8d2';
export const INK = '#2a2116';
export const OK = '#2f8f4e';
export const BAD = '#c0392b';
const FIRST_DAY = new Date(2026, 11, 20).getTime();
/** ★★★★½☆-style line for a star score in halves */
const starLine = (s: number) => { const f = Math.floor(s), h = s - f >= 0.5; return '★'.repeat(f) + (h ? '½' : '') + '☆'.repeat(5 - f - (h ? 1 : 0)); };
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
  bathroom: 'You find it in the bathroom.', write: 'You write or draw with it.',
  // places
  country: 'It is a country.', city: 'It is a city.', island: 'It is an island, or a country made of islands.', capital: 'It is a capital city.',
  asia: 'It is in Asia.', europe: 'It is in Europe.', africa: 'It is in Africa.', america: 'It is in the Americas.', oceania: 'It is in Oceania.',
  english: 'People there speak English.', desert: 'It has a desert.',
  // science and space
  space: 'It is found in outer space.', planet: 'It is a planet.', sky: 'You can see it in the sky.', light: 'It gives off light.',
  element: 'It is a chemical element.', gas: 'It is a gas at room temperature.', liquid: 'It is a liquid.', solid: 'It is a solid.',
  body: 'It is part of the human body.', organ: 'It is an organ inside the body.', tool: 'Scientists or doctors use it as a tool.',
  nature: 'It happens or is found in nature.', tiny: 'It is too small to see without a microscope.', hot: 'It is very hot.', cold: 'It is very cold.',
  // sport, games and music
  sport: 'It is a sport.', ball: 'It is played with a ball.', team: 'It is played in teams.', racket: 'It is played with a racket, bat or stick.',
  fight: 'It is a fighting sport.', outdoor: 'It is played outdoors.', indoor: 'It is played indoors.', wheels: 'It uses wheels.',
  instrument: 'It is a musical instrument.', strings: 'It has strings.', wind: 'You blow into it to play it.', hit: 'You hit or shake it to play it.',
  keys: 'It has keys.', bamboo: 'It is made of bamboo.', genre: 'It is a kind of music.', board: 'It is a board or table game.'
};
/** where a tag means something else in a category */
const TAG_IN: Partial<Record<Cat, Record<string, string>>> = {
  object: { big: 'It is too big to carry alone.' },
  place: {
    red: 'Its flag has red.', white: 'Its flag has white.', blue: 'Its flag has blue.', green: 'Its flag has green.', yellow: 'Its flag has yellow.',
    black: 'Its flag has black.', orange: 'Its flag has orange.', sea: 'It is by the sea.', hot: 'It is warm all year round.',
    snow: 'It snows there in winter.', big: 'It is a very big country.', indo: 'It is in Indonesia.'
  },
  science: { metal: 'It is a metal, or made of metal.', big: 'It is huge.', water: 'It has to do with water.', round: 'It is round.' },
  play: { water: 'It happens in or on water.', snow: 'It is played on snow or ice.', indo: 'It comes from Indonesia.', big: 'It is too big to carry alone.', small: 'It fits in your hand.' }
};
const CAT: Record<Cat, string> = {
  food: 'Name something you can eat.', animal: 'Name an animal.', object: 'Name a thing you could find at home or at school.',
  place: 'Name a place in the world: a country, a city or an island.', science: 'Name something from science or outer space.',
  play: 'Name a sport, a game, a musical instrument or a kind of music.'
};
/** the categories as the practice picker shows them */
export const CAT_NAME: Record<Cat, string> = { food: 'Food', animal: 'Animals', object: 'Things', place: 'Places', science: 'Science & space', play: 'Sport & music' };

/** the cases are Indonesian, so their clues read in Indonesian whatever language the rest of the app is in */
const tid = (text: string, params?: Record<string, string | number>) => { let s = (ID as Record<string, string>)[text] ?? text; for (const [k, v] of Object.entries(params ?? {})) s = s.split(`{${k}}`).join(String(v)); return s; };
export function clueText(c: Clue, cat: Case['cat']): string {
  switch (c.k) {
    case 'cat': return tid(CAT[c.cat]);
    case 'tag': return tid(TAG_IN[cat]?.[c.tag] ?? TAG[c.tag] ?? c.tag);
    case 'start': return tid('It starts with the letter {l}.', { l: c.l.toUpperCase() });
    case 'end': return tid('It ends with the letter {l}.', { l: c.l.toUpperCase() });
    case 'has': return tid('It contains the letter {l}.', { l: c.l.toUpperCase() });
    case 'not': return tid('It must not contain the letter {l}.', { l: c.l.toUpperCase() });
    case 'min': return tid('It has at least {n} letters.', { n: c.n });
    case 'max': return tid('It has at most {n} letters.', { n: c.n });
    case 'len': return tid('It has exactly {n} letters.', { n: c.n });
  }
}

/* ---------------------------------------------------------------- the hub: a case folder waiting on the table */

/** things land on the table: they drop in on a slight arc, squash as they hit and settle with a small bounce */
const land = (delay: number, rot = 0, from = -30) => ({
  initial: { y: -160, x: from, rotate: rot - 12, opacity: 0, scaleX: 0.94, scaleY: 1.08 },
  animate: { y: [-160, 0, -7, 0], x: [from, 0, 0, 0], rotate: [rot - 12, rot, rot, rot], opacity: [0, 1, 1, 1], scaleX: [0.94, 1.07, 0.98, 1], scaleY: [1.08, 0.9, 1.03, 1] },
  transition: { delay, duration: 0.75, times: [0, 0.55, 0.78, 1], ease: [0.3, 0, 0.2, 1] }
});

export function ProfilerHub() {
  const [run, setRun] = useState<{ key: string; daily: boolean; idx: number } | null>(null);
  // practice can stick to one category; the choice is remembered on this device
  const [pcat, setPcat] = useState<Cat | 'all'>(() => { try { const v = localStorage.getItem('nf-profiler-cat'); return v && (CATS as string[]).includes(v) ? (v as Cat) : 'all'; } catch { return 'all'; } });
  const pickCat = (c: Cat | 'all') => { setPcat(c); try { localStorage.setItem('nf-profiler-cat', c); } catch { /* private mode */ } };
  const practice = () => ({ key: 'p' + Date.now(), daily: false, idx: nextCase(seenCases(), Math.random, [dailyIndex(todayKey())], pcat === 'all' ? undefined : pcat) });
  const [opening, setOpening] = useState<'daily' | 'practice' | null>(null);
  const calm = useCalm();
  const day = profilerToday();
  const [vw, setVw] = useState(() => window.innerWidth);
  useEffect(() => { const on = () => setVw(window.innerWidth); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  const wide = vw >= 860;
  // rooms: this phone opens one, or joins with a code
  const online = useOnline();
  const [nick, setNick] = useState(getPrefs().name || '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'' | 'create' | 'join'>('');
  useEffect(() => { if (ROOMS_AVAILABLE) connect(); }, []);
  useEffect(() => {
    if (!busy || !online.room) return;
    if (busy === 'create' && online.room.gameType !== 'profiler') send({ t: 'setGameType', gameType: 'profiler' });
    navigate('/room');
  }, [busy, online.room?.code]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveNick = () => { if (!getPrefs().name) setPrefs({ name: nick.trim().slice(0, 20), onboarded: true }); };
  const create = () => { if (!nick.trim()) return; saveNick(); setBusy('create'); send({ t: 'createRoom', isPublic: false }); setTimeout(() => setBusy((b) => (b === 'create' ? '' : b)), 8000); };
  const join = () => { const c = code.trim().toUpperCase(); if (!nick.trim() || c.length < 4) return; saveNick(); setBusy('join'); send({ t: 'joinRoom', code: c }); setTimeout(() => setBusy((b) => (b === 'join' ? '' : b)), 8000); };
  const n = caseNo(todayKey());
  // tap: the folder dips (anticipation), the case file slides out of it, and the case opens straight after
  const open = (which: 'daily' | 'practice') => {
    if (opening) return;
    setOpening(which);
    setTimeout(() => { setRun(which === 'daily' ? { key: todayKey(), daily: true, idx: dailyIndex(todayKey()) } : practice()); setOpening(null); }, calm ? 0 : 560);
  };
  if (run) return <ProfilerRun key={run.key} seed={run.key} idx={run.idx} daily={run.daily} onExit={() => setRun(null)} onPractice={() => setRun(practice())} />;
  const stars = day?.done ? starsOf(day.chain.length, day.hints, day.gaveUp) : 0;
  return (
    <div className="ios fixed inset-0 z-[5] overflow-y-auto" style={{ background: WOOD, fontFamily: IOS.font, color: IOS.label }}>
      <DeskLayer />
      <div className="relative flex h-12 items-center px-3" style={{ marginTop: 'env(safe-area-inset-top)' }}>
        <button type="button" onClick={() => navigate('/')} className="flex items-center gap-1 px-2 py-2 text-[17px]" style={{ color: AMBER }}>
          <svg viewBox="0 0 12 20" width="11" height="18" aria-hidden><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>{t('Home')}
        </button>
      </div>
      {/* a phone gets one column; an iPad or a laptop gets the folder on the left and everything else on the right */}
      <div style={wide ? { display: 'grid', gridTemplateColumns: 'minmax(380px, 460px) minmax(360px, 500px)', columnGap: 56, justifyContent: 'center', alignItems: 'start', padding: '28px 32px 160px' } : { padding: '0 20px 160px' }}>
      <div className="flex flex-col items-center">
        {/* the name, on a typed label, with the magnifying glass resting on it and swaying a little */}
        <motion.div {...land(0.05, -2)} className="relative mt-2 rounded-[3px] px-7 pb-3 pt-4 text-center" style={{ background: `linear-gradient(180deg, ${PAPER}, #e2d3b0)`, color: INK, boxShadow: '0 14px 30px -12px rgba(0,0,0,0.85)' }}>
          <div className="font-mono text-[34px] font-black uppercase tracking-[0.18em]">Profiler</div>
          <div className="mt-0.5 max-w-[260px] text-[13px] leading-snug" style={{ fontFamily: 'ui-serif, Georgia, serif', color: 'rgba(42,33,22,0.75)' }}>{t('Five clues, one suspect')}</div>
          <motion.svg viewBox="0 0 60 60" width="62" height="62" className="absolute -right-8 -top-6" aria-hidden
            animate={calm ? undefined : { rotate: [-8, 6, -8] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }} style={{ transformOrigin: '30% 30%' }}>
            <circle cx="24" cy="24" r="15" fill="rgba(207,227,255,0.35)" stroke="#2a2116" strokeWidth="5" /><path d="M35 35 L52 52" stroke="#5a3a1a" strokeWidth="8" strokeLinecap="round" /><path d="M16 18 A10 10 0 0 1 24 13" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
          </motion.svg>
        </motion.div>

        {/* today's case: the one big thing on the table */}
        <motion.div {...land(0.22, 1.5, 40)} className="relative mt-10 shrink-0" style={{ width: wide ? 420 : 'min(340px, calc(100vw - 48px))', height: wide ? 250 : 230 }}>
          <motion.div role="button" tabIndex={0} id="pf-daily" onClick={() => open('daily')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') open('daily'); }} aria-label={day?.done ? t('See today’s case') : t('Case #{n} · today', { n })}
            drag={!calm} dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} dragElastic={0.32} dragSnapToOrigin
            whileHover={{ y: -4, rotate: -0.6 }} whileTap={{ scaleX: 1.04, scaleY: 0.94, y: 4 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            className="absolute inset-0 cursor-pointer text-left" style={{ touchAction: 'pan-y' }}>
            {/* the folder's back, its tab and the case file inside */}
            <div className="absolute inset-x-0 bottom-0 top-5 rounded-[6px]" style={{ background: 'linear-gradient(180deg, #d9ac5e, #a97a32)', boxShadow: '0 24px 40px -14px rgba(0,0,0,0.9)' }} />
            <div className="absolute left-4 top-0 h-8 w-[46%] rounded-t-[8px] px-3 pt-1.5 font-mono text-[12px] font-black uppercase tracking-[0.16em]" style={{ background: '#d9ac5e', color: '#5a3a10' }}>{t('Case #{n}', { n })}</div>
            {/* the case file: it peeks out of the folder, and on a tap it rises out whole and comes to the front */}
            <motion.div className="absolute top-7 flex h-[150px] flex-col rounded-[3px] px-4 pt-3" animate={opening === 'daily' ? { y: -158, rotate: -3, scale: 1.04 } : { y: 0, rotate: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              style={{ left: 18, width: 'calc(100% - 36px)', zIndex: opening === 'daily' ? 3 : 1, background: `linear-gradient(180deg, ${PAPER}, #e6d9bb)`, color: INK, boxShadow: '0 -2px 8px -3px rgba(0,0,0,0.35), 0 16px 30px -12px rgba(0,0,0,0.7)' }}>
              <MoonPin />
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: '#8a2a1a' }}>{t('Clue {n} of {m}', { n: 1, m: CLUES })}</div>
              <div className="mt-2 space-y-2">{[86, 64].map((w, i) => <div key={i} className="h-[6px] rounded-full" style={{ width: `${w}%`, background: 'rgba(42,33,22,0.2)' }} />)}</div>
              <div className="mt-auto border-t border-dashed pb-2 pt-1.5 text-center" style={{ borderColor: 'rgba(42,33,22,0.3)' }}>
                <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em]" style={{ color: 'rgba(42,33,22,0.55)' }}>{t('Suspect')}</div>
                <div className="font-mono text-[20px] font-black leading-none">?</div>
              </div>
            </motion.div>
            {/* the folder's front, with today's stamp */}
            <div className="absolute inset-x-0 bottom-0 h-[150px] rounded-[6px] px-5 pt-5" style={{ zIndex: 2, background: 'linear-gradient(180deg, #e8be70, #c08c3c)', boxShadow: '0 -2px 0 rgba(255,240,200,0.35) inset, 0 -8px 16px -10px rgba(0,0,0,0.5)' }}>
              <div className="font-mono text-[12px] font-bold uppercase tracking-[0.2em]" style={{ color: '#5a3a10' }}>{t('Today’s case')}</div>
              <div className="mt-1 text-[22px] font-bold leading-tight" style={{ color: '#3a2508', fontFamily: 'ui-serif, Georgia, serif' }}>{day?.done ? (day.gaveUp ? t('Case unsolved') : t('Case closed')) : t('Five clues, one suspect')}</div>
              <div className="mt-2 text-[13px] font-semibold" style={{ color: '#5a3a10' }}>{day?.done ? t('See today’s case') : t('Tap to open the file')}</div>
            </div>
              {/* the stamp: the one bright red thing on the table, so the eye goes to it first */}
              <motion.div initial={calm ? false : { scale: 2.4, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ delay: 0.85, type: 'spring', stiffness: 520, damping: 14 }}
                className="absolute right-3 top-0 rounded-[5px] px-3 py-1.5 text-center font-mono font-black uppercase" style={{ zIndex: 4, color: day?.done ? OK : '#c0392b', boxShadow: `0 0 0 3px ${day?.done ? OK : '#c0392b'} inset`, background: 'rgba(255,245,225,0.55)', backdropFilter: 'blur(1px)' }}>
                <div className="text-[18px] tracking-[0.14em]">{day?.done ? `${starText(stars)}/5` : t('New')}</div>
                {day?.done && !day.gaveUp && <div className="text-[11px] tracking-[0.1em]">{starLine(stars)}</div>}
              </motion.div>
          </motion.div>
        </motion.div>

      </div>
      <div className="flex flex-col" style={{ alignItems: wide ? 'stretch' : 'center', paddingTop: wide ? 8 : 0 }}>
        {/* practice: a pile of plain folders to the side, quieter than today's case */}
        <motion.button type="button" id="pf-practice" {...land(0.4, -3, -40)} onClick={() => open('practice')} whileTap={{ scaleX: 1.05, scaleY: 0.93 }}
          className="relative flex h-[74px] shrink-0 items-center gap-4 rounded-[6px] px-4 text-left" style={{ marginTop: wide ? 0 : 32, width: wide ? '100%' : 'min(300px, calc(100vw - 64px))', background: 'linear-gradient(180deg, #8a6a3e, #6a4c26)', boxShadow: '6px 6px 0 -1px #5a3e1c, 11px 11px 0 -2px #4a3216, 0 18px 30px -12px rgba(0,0,0,0.9)' }}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-mono text-[22px] font-black" style={{ background: 'rgba(255,241,204,0.16)', color: '#fff1cc' }}>∞</span>
          <span>
            <span className="block text-[17px] font-semibold" style={{ color: '#fff1cc' }}>{t('Practice case')}</span>
            <span className="block text-[13px]" style={{ color: 'rgba(255,241,204,0.7)' }}>{opening === 'practice' ? t('Opening…') : pcat === 'all' ? t('A new case every time') : t(CAT_NAME[pcat])}</span>
          </span>
        </motion.button>
        {/* which files the practice pile deals from: index tabs, the chosen one pulled up */}
        <motion.div {...land(0.48, 0, -20)} className="mt-4 flex flex-wrap justify-center gap-1.5" style={{ width: wide ? '100%' : 'min(320px, calc(100vw - 48px))' }} role="radiogroup" aria-label={t('Practice category')}>
          {(['all', ...CATS] as const).map((c) => {
            const on = pcat === c;
            return (
              <motion.button key={c} type="button" id={`pf-cat-${c}`} role="radio" aria-checked={on} onClick={() => pickCat(c)} whileTap={{ scale: 0.93 }} animate={{ y: on ? -3 : 0 }}
                className="h-8 rounded-[5px] px-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em]"
                style={{ background: on ? PAPER : 'rgba(255,241,204,0.12)', color: on ? '#8a2a1a' : 'rgba(255,241,204,0.8)', boxShadow: on ? '0 6px 12px -6px rgba(0,0,0,0.8)' : '0 0 0 1px rgba(255,241,204,0.2) inset' }}>
                {c === 'all' ? t('All') : t(CAT_NAME[c])}
              </motion.button>
            );
          })}
        </motion.div>

        {/* with friends: the same case for everyone in a room */}
        <motion.div {...land(0.48, 1, 30)} className="relative mt-8 shrink-0 rounded-[6px] p-4" style={{ width: wide ? '100%' : 'min(340px, calc(100vw - 48px))', background: `linear-gradient(180deg, ${PAPER}, #e2d3b0)`, color: INK, boxShadow: '0 16px 30px -14px rgba(0,0,0,0.9)' }}>
          <div className="flex items-center gap-2">
                        <span className="font-mono text-[15px] font-black uppercase tracking-[0.1em]">{t('Play with friends')}</span>
          </div>
          <p className="mt-1 text-[13px]" style={{ color: 'rgba(42,33,22,0.72)', fontFamily: 'ui-serif, Georgia, serif' }}>{t('Everyone works the same case at once. 2–8 players.')}</p>
          {!ROOMS_AVAILABLE ? <p className="mt-3 text-[13px]" style={{ color: 'rgba(42,33,22,0.6)' }}>{t('Rooms are not available in this version.')}</p> : (
            <>
              {!getPrefs().name && <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder={t('Your name')} className="mt-3 h-11 w-full rounded-[10px] px-3 text-[16px] outline-none" style={{ background: 'rgba(255,255,255,0.6)', color: INK, boxShadow: '0 0 0 1px rgba(42,33,22,0.25) inset' }} />}
              <div className="mt-3 flex gap-2">
                <IosButton id="pf-create" size="medium" tint={AMBER} ink={INK} disabled={!nick.trim() || !!busy} onClick={create}>{busy === 'create' ? t('Opening…') : t('Create room')}</IosButton>
              </div>
              <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); join(); }}>
                <input id="pf-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} placeholder={t('Room code')} autoCapitalize="characters" className="h-11 min-w-0 flex-1 rounded-[10px] px-3 font-mono text-[16px] uppercase tracking-[0.2em] outline-none" style={{ background: 'rgba(255,255,255,0.6)', color: INK, boxShadow: '0 0 0 1px rgba(42,33,22,0.25) inset' }} />
                <IosButton id="pf-join" size="medium" tint="#5a3a10" submit className="!w-auto px-5" disabled={code.trim().length < 4 || !nick.trim() || !!busy}>{t('Join')}</IosButton>
              </form>
            </>
          )}
        </motion.div>

        {/* how to play: three index cards, dealt one after another */}
        <div className="grid w-full gap-2.5" style={{ marginTop: wide ? 28 : 40, gridTemplateColumns: wide || vw >= 600 ? 'repeat(3, minmax(0, 1fr))' : '1fr' }}>
          {[t('1. Read the first clue and name a suspect that fits.'), t('2. Open the next clue. If your suspect still fits every clue, keep it. If not, name a new one.'), t('3. After the fifth clue, close the case. Fewer suspects, better score.')].map((txt, i) => (
            <motion.div key={i} {...land(0.55 + i * 0.09, [-3, 1.5, -1][i], 0)} className="rounded-[4px] p-2.5 text-left text-[12px] leading-snug" style={{ background: '#fbf6ea', color: INK, boxShadow: '0 10px 20px -10px rgba(0,0,0,0.85)', backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 17px, rgba(90,140,200,0.18) 17px 18px)' }}>
              <div className="mb-1 font-mono text-[20px] font-black" style={{ color: '#8a2a1a' }}>{i + 1}</div>
              {txt.replace(/^\d\.\s*/, '')}
            </motion.div>
          ))}
        </div>
        <p className="mt-5 text-[13px]" style={{ color: 'rgba(255,241,204,0.6)' }}>{t('Answers are Indonesian words.')}</p>
      </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- a case */

function ProfilerRun({ seed, idx, daily, onExit, onPractice }: { seed: string; idx: number; daily: boolean; onExit: () => void; onPractice: () => void }) {
  const cs = useMemo(() => caseAt(idx), [idx]);
  const lang = cs.lang;
  useEffect(() => markSeen(idx), [idx]);
  const saved = daily ? loadDays()[seed] : undefined;
  const [step, setStep] = useState(saved?.done ? CLUES - 1 : 0);
  const [chain, setChain] = useState<string[]>(saved?.chain ?? []);
  const [tries, setTries] = useState(saved?.tries ?? 0);
  const [hints, setHints] = useState(saved?.hints ?? 0);
  const [done, setDone] = useState(!!saved?.done);
  const [gaveUp, setGaveUp] = useState(!!saved?.gaveUp);
  const [typed, setTyped] = useState('');
  const [peek, setPeek] = useState<number | null>(null);
  const [ready, setReady] = useState(!!saved?.done);
  const [miss, setMiss] = useState<{ word: string; broke: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const suspect = chain[chain.length - 1];
  const marks = suspect ? check(suspect, cs, step) : null;
  const fits = fitsAll(marks);

  const finish = (g: boolean) => {
    setDone(true); setGaveUp(g);
    if (daily) saveDay(seed, { done: true, chain, tries, gaveUp: g, hints });
    // a closed case pays Shards of Lens for the Case Board banner: two for the daily, one for practice
    if (!g) { const n = daily ? 2 : 1; giveFates('lens', n); setTimeout(() => toast(t('+{n} Shards of Lens', { n }), 'success'), 1400); }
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
  // ask for a word: one that fits every clue so far (not one already named) goes into the box; half a star each, twice a case
  const hint = () => {
    if (hints >= HINTS) return;
    const pool = suspects(cs, step).filter((w) => !chain.includes(w));
    const all = pool.length ? pool : suspects(cs, step);
    if (!all.length) return;
    setTyped(all[Math.floor(Math.random() * all.length)]);
    setHints((n) => n + 1);
    setTimeout(() => input.current?.focus(), 40);
  };
  const next = () => {
    if (step === CLUES - 1) finish(false);
    else { setStep(step + 1); setMiss(null); setTimeout(() => input.current?.focus(), 60); }
  };

  const shown = miss?.word ?? suspect;
  const shownFits = miss ? false : fits;
  // clues cleared: all five once the case is closed, else the ones the last suspect got through
  const solved = gaveUp ? step : CLUES;
  const stars = starsOf(chain.length, hints, gaveUp);
  const share = () => {
    const txt = `Profiler ${daily ? '#' + caseNo(seed) : t('practice')} · ${starText(stars)}/5 ${starLine(stars)}${hints ? ` · ${t('{n} words asked for', { n: hints })}` : ''}\n${t('{n} suspects, {m} tries', { n: chain.length, m: tries })}\nnightfalls.my.id`;
    navigator.clipboard.writeText(txt).then(() => toast(t('Copied!'), 'success'), () => toast(txt, 'info'));
  };

  const cons = useClueCons();
  return (
    <div className="ios fixed inset-0 z-[5] flex flex-col" style={{ background: WOOD, fontFamily: IOS.font, color: IOS.label }}>
      <DeskLayer />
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
                      <motion.div key={shown + step} initial={{ scale: 1.9, opacity: 0, rotate: -16 }} animate={shownFits ? { scale: 1, opacity: 1, rotate: -6 } : { scale: 1, opacity: 1, rotate: -6, x: [0, -9, 8, -6, 4, 0] }} transition={shownFits ? { type: 'spring', stiffness: 420, damping: 16 } : { type: 'spring', stiffness: 420, damping: 16, x: { delay: 0.12, duration: 0.42 } }}
                        className="mx-auto mt-1 inline-block rounded-[4px] px-3 py-1 font-mono text-[15px] font-black uppercase tracking-[0.16em]" style={{ color: shownFits ? OK : BAD, boxShadow: `0 0 0 2.5px ${shownFits ? OK : BAD} inset` }}>
                        {shownFits ? t('Fits') : t('No fit')}
                      </motion.div>
                    )}
                    <div className="mt-2 text-[13px]" style={{ color: 'currentColor', opacity: 0.72 }}>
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
              <CaseButton id="pf-name" kind="accuse" submit tint={AMBER} ink={INK} disabled={!typed.trim()}>{t('Accuse')}</CaseButton>
            ) : (
              <CaseButton id="pf-next" kind="next" tint={OK} onClick={next}>{step === CLUES - 1 ? t('Close case') : t('Next clue')}</CaseButton>
            )}
          </form>
        {/* the trail: how the suspect stands against each clue so far */}
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {cs.clues.map((_, i) => {
            const r = miss ? check(miss.word, cs, step) : marks;
            const on = i <= step && !!shown;
            // an opened clue's chip opens that clue again, so earlier clues can be read back
            return <button type="button" key={i} id={`pf-peek-${i + 1}`} disabled={i > step} onClick={() => setPeek(i)} aria-label={t('See clue {n}', { n: i + 1 })} className="flex h-7 min-w-[44px] items-center justify-center rounded-full px-2 font-mono text-[12px] font-bold" style={{ background: i > step ? 'rgba(0,0,0,0.25)' : on ? (r?.[i] ? 'rgba(47,143,78,0.85)' : 'rgba(192,57,43,0.85)') : 'rgba(242,232,210,0.18)', color: '#fff8e6', boxShadow: i <= step ? '0 0 0 1px rgba(255,248,230,0.35) inset' : undefined }}>#{i + 1}{on ? (r?.[i] ? ' ✓' : ' ✗') : ''}</button>;
          })}
        </div>
        <div className="mt-1.5 text-center text-[11px]" style={{ color: 'rgba(255,241,204,0.5)' }}>{t('Tap a number to read that clue again')}</div>
        <div className="mt-2 flex justify-center">
          <motion.button type="button" id="pf-hint" disabled={hints >= HINTS} onClick={hint} whileTap={{ scale: 0.94 }}
            className="flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold" style={{ background: hints >= HINTS ? 'rgba(242,232,210,0.08)' : 'rgba(232,180,90,0.22)', color: hints >= HINTS ? 'rgba(255,241,204,0.4)' : '#fff1cc', boxShadow: '0 0 0 1px rgba(232,180,90,0.35) inset' }}>
            <span aria-hidden>💡</span>{t('Ask for a word')} <span className="font-mono text-[11px] opacity-80">{HINTS - hints}/{HINTS} · −½★</span>
          </motion.button>
        </div>
        <button type="button" id="pf-giveup" className="mx-auto mt-2 block text-[13px]" style={{ color: 'rgba(255,241,204,0.6)' }} onClick={() => finish(true)}>{t('Give up and see the answers')}</button>
        <AnimatePresence>{peek !== null && <CluePeek n={peek + 1} text={clueText(cs.clues[peek], cs.cat)} onClose={() => setPeek(null)} />}</AnimatePresence>
          </motion.div>
        )}

        {done && (
          <div className="flex-1 overflow-y-auto px-4 pb-[max(48px,env(safe-area-inset-bottom))] text-center"><div className="mx-auto max-w-[520px]">
            <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }} className="font-mono text-[56px] font-black leading-none" style={{ color: AMBER, textShadow: '0 0 24px rgba(232,180,90,0.45)' }}>{starText(stars)}/5</motion.div>
            {!gaveUp && cons.sk && cons.c >= PF_CONS.stamp ? <ClosedStamp /> : <motion.div initial={{ scale: 2.4, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -5 }} transition={{ delay: 0.15, type: 'spring', stiffness: 520, damping: 14 }}
              className="mx-auto mt-2 inline-block rounded-[4px] px-3 py-1 font-mono text-[14px] font-black uppercase tracking-[0.18em]" style={{ color: gaveUp ? '#ff7a6a' : '#7be0a0', boxShadow: `0 0 0 2.5px ${gaveUp ? '#ff7a6a' : '#7be0a0'} inset` }}>{gaveUp ? t('Case unsolved') : t('Case closed')}</motion.div>}
            <div className="relative mt-3 flex justify-center gap-1.5">
              {stars === 5 && Array.from({ length: 14 }, (_, i) => {
                const a = (i / 14) * Math.PI * 2, d = 90 + (i % 3) * 30;
                return <motion.span key={'b' + i} className="pointer-events-none absolute left-1/2 top-1/2 h-2.5 w-1.5 rounded-[1px]" style={{ background: [AMBER, '#fff1cc', '#7be0a0', '#ff9f7a'][i % 4] }}
                  initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.6 + 30, opacity: 0, rotate: 360 + i * 40 }} transition={{ delay: 1, duration: 1.3, ease: [0.1, 0.8, 0.3, 1] }} />;
              })}
              {Array.from({ length: 5 }, (_, i) => (
                <motion.svg key={i} viewBox="0 0 24 24" width="34" height="34" initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.35 + i * 0.12, type: 'spring', stiffness: 380, damping: 13 }}>
                  {i + 0.5 === stars && <defs><linearGradient id={`pf-half-${i}`}><stop offset="0.5" stopColor={AMBER} /><stop offset="0.5" stopColor="rgba(232,180,90,0.16)" /></linearGradient></defs>}
                  <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" fill={i + 1 <= stars ? AMBER : i + 0.5 === stars ? `url(#pf-half-${i})` : 'rgba(232,180,90,0.16)'} stroke={i < stars ? '#fff1cc' : 'rgba(232,180,90,0.3)'} strokeWidth="1" strokeLinejoin="round" />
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
const STAGE_FADE = 'linear-gradient(to bottom, transparent 0, #000 22px, #000 calc(100% - 38px), transparent 100%)';
const REACH = R + Math.hypot(CW, CH) / 2 + 16;

/** five cards on a wheel that fills the table. On arrival the camera starts close in at the wheel's middle and pulls
 * back while the wheel spins, until the whole wheel shows, then the camera glides in on the clue; each next clue turns the wheel so the new card swings in along the
 * curve from the right, with a breath of zoom on the way. `onReady` once the camera has landed. */
export function Ring({ step, onReady, children }: { step: number; onReady: () => void; children: (i: number) => ReactNode }) {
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
  // a frame skin spills past the card's edges, so fit the card with room for it and nudge it down by the roof
  const fk = useClueSkin()?.frame, fp = fk ? PAD[fk] : { t: 0, p: 0, b: 0 };
  const far = Math.min(W, H) / (2 * REACH);
  const zi = Math.min(1, (H - 56) / (CH + fp.t + fp.b), (W - 24) / (CW + 2 * fp.p));
  const at = (z: number, centred: boolean) => ({ scale: z, y: H / 2 + (centred ? 0 : (R + (fp.t - fp.b) / 2) * z) });
  const breathe = !!turns && near && !calm;
  return (
    // the stage fades out at its top and bottom edges instead of cutting the side cards and skins off on a hard line
    <div ref={box} className="relative min-h-0 flex-1 overflow-hidden" style={{ WebkitMaskImage: STAGE_FADE, maskImage: STAGE_FADE }}>
      {size && (
        <motion.div className="absolute left-1/2 top-0" style={{ transformOrigin: '0 0' }} key={turns}
          initial={calm || turns ? false : { scale: Math.max(1.3, far * 3.2), y: H / 2 }}
          animate={breathe ? { scale: [zi, zi * 0.72, zi], y: [at(zi, false).y, H / 2 + (R + (fp.t - fp.b) / 2) * zi * 0.72, at(zi, false).y] } : near ? at(zi, false) : at(far, true)}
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
export const WOOD = [
  'radial-gradient(55% 45% at 50% 42%, rgba(255,196,120,0.30), transparent 72%)',
  'radial-gradient(130% 100% at 50% 45%, transparent 45%, rgba(10,5,2,0.78))',
  'repeating-linear-gradient(0deg, rgba(20,10,4,0.55) 0 2px, rgba(255,220,170,0.06) 2px 3px, transparent 3px 120px)',
  GRAIN,
  'linear-gradient(180deg, #7a4e2a, #5a361b 60%, #45280f)'
].join(', ');

export const MoonPin = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" className="absolute left-1/2 top-[-12px] -translate-x-1/2" aria-hidden><circle cx="12" cy="12" r="9" fill={AMBER} stroke="#6a4612" strokeWidth="1.4" /><path d="M15 6 A7 7 0 1 0 15 18 A5.5 5.5 0 1 1 15 6 Z" fill="#fff8e6" /></svg>
);

/** the clue card skin the player wears, if any */
export function useClueSkin(): ClueSkin | undefined { const prefs = usePrefs(); return prefs.clueSkin ? itemById(prefs.clueSkin)?.clue : undefined; }

export function ClueFace({ n, text, live, children }: { n: number; text: string; live: boolean; children: ReactNode }) {
  const sk = useClueSkin();
  const head = sk?.accent ?? '#8a2a1a';
  const fk = sk?.frame;
  return (
    <div className="relative h-full w-full" style={{ filter: fk && !live ? 'brightness(0.8)' : undefined }}>
    {fk && <ClueFrameLayer kind={fk} layer="back" still={!live} />}
    <div className="relative z-[1] flex h-full w-full flex-col rounded-[6px] px-5 pb-5 pt-6" style={{ background: sk?.paper ?? `linear-gradient(180deg, ${PAPER}, #e6d9bb)`, color: sk?.ink ?? INK, boxShadow: live ? '0 22px 44px -12px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.5) inset' : '0 12px 26px -10px rgba(0,0,0,0.8)', filter: live || fk ? undefined : 'brightness(0.8)' }}>
      {!fk && <MoonPin />}
      {/* the skin's emblem, stuck over the top-right corner like a sticker (a frame skin is its own decoration) */}
      {sk && !fk && <div className="pointer-events-none absolute -right-4 -top-5"><ClueEmblem s={sk} size={56} still={!live} /></div>}
      <div className="flex items-center justify-between border-b pb-2 font-mono text-[12px] font-bold uppercase tracking-[0.14em]" style={{ borderColor: 'currentColor', borderBottomColor: 'rgba(127,110,90,0.35)', color: head }}>
        <span>{t('Clue {n} of {m}', { n, m: CLUES })}</span>
        <span className="flex gap-1" style={{ marginRight: sk && !fk ? 34 : 0 }}>{Array.from({ length: CLUES }, (_, i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: i < n ? head : 'rgba(127,110,90,0.3)' }} />)}</span>
      </div>
      <p className="mt-3 text-[19px] font-semibold leading-snug" style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{text}</p>
      <div className="mt-auto border-t border-dashed pt-3 text-center" style={{ borderColor: 'rgba(127,110,90,0.4)' }}>
        <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ opacity: 0.6 }}>{t('Suspect')}</div>
        {children}
      </div>
    </div>
    {fk && <ClueFrameLayer kind={fk} layer="front" still={!live} />}
    </div>
  );
}

export function CardBack({ n }: { n: number }) {
  const sk = useClueSkin();
  const fk = sk?.frame;
  return (
    <div className="relative h-full w-full">
    {fk && <ClueFrameLayer kind={fk} layer="back" still />}
    <div className="relative z-[1] flex h-full w-full flex-col items-center justify-center rounded-[6px]" style={{ background: sk?.back ?? 'linear-gradient(160deg, #c99a4a, #7a5220)', boxShadow: '0 12px 26px -10px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,240,200,0.35) inset' }}>
      {!fk && <MoonPin />}
      <div className="absolute inset-3 rounded-[4px]" style={{ boxShadow: '0 0 0 1.5px rgba(255,240,200,0.35) inset' }} />
      {sk ? <ClueEmblem s={sk} size={110} still /> : <svg viewBox="0 0 60 60" width="70" height="70" aria-hidden><circle cx="30" cy="30" r="26" fill="none" stroke="#fff1cc" strokeWidth="2" strokeDasharray="3 4" opacity="0.7" /><path d="M36 14 A17 17 0 1 0 36 46 A13 13 0 1 1 36 14 Z" fill="#fff1cc" opacity="0.85" /></svg>}
      <div className="mt-3 font-mono text-[14px] font-black uppercase tracking-[0.24em]" style={{ color: '#fff1cc' }}>{t('Clue {n} of {m}', { n, m: CLUES })}</div>
      <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: 'rgba(255,241,204,0.6)' }}>{t('Sealed')}</div>
    </div>
    {fk && <ClueFrameLayer kind={fk} layer="front" still />}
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

/** an earlier clue, opened again from its number under the input; tap anywhere to put it back */
export function CluePeek({ n, text, onClose }: { n: number; text: string; onClose: () => void }) {
  const sk = useClueSkin();
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} role="dialog" aria-label={t('Clue {n} of {m}', { n, m: CLUES })}
      style={{ background: 'rgba(10,5,2,0.55)' }}>
      <motion.div initial={{ y: 60, rotate: -6, scale: 0.9 }} animate={{ y: 0, rotate: -1.5, scale: 1 }} exit={{ y: 40, rotate: 4, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        className="relative w-full max-w-[320px] rounded-[6px] px-5 pb-5 pt-5" style={{ background: sk?.paper ?? `linear-gradient(180deg, ${PAPER}, #e6d9bb)`, color: sk?.ink ?? INK, boxShadow: '0 24px 48px -14px rgba(0,0,0,0.9)' }}>
        <div className="border-b pb-2 font-mono text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: sk?.accent ?? '#8a2a1a', borderBottomColor: 'rgba(127,110,90,0.35)' }}>{t('Clue {n} of {m}', { n, m: CLUES })}</div>
        <p className="mt-3 text-[20px] font-semibold leading-snug" style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{text}</p>
        <div className="mt-4 text-center text-[12px]" style={{ opacity: 0.6 }}>{t('Tap anywhere to close')}</div>
      </motion.div>
    </motion.div>
  );
}
