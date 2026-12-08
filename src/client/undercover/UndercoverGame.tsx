import { useEffect, useMemo, useRef, useState } from 'react';
import { XmasGameFx } from '../components/XmasFx';
import { AnimatePresence, motion } from 'framer-motion';
import type { UcRole, UcView } from '../../undercover/engine';
import type { UcAction } from '../../shared/protocol';
import { Button, Modal } from '../components/ui';
import { Avatar } from '../components/Avatar';
import { Timer } from '../components/Timer';
import { Chat } from '../components/Chat';
import { Icon } from '../components/Icon';
import { sfx, setMusicMood } from '../lib/audio';
import { Background } from '../components/Background';
import { WordFlipCard } from './WordFlipCard';
import { BoardStrings, CameraRig, CorkBoard, Scatter, CountUp, GlassCrack, HangingLamp, SpyMark, Stamp, Suspect, Tape, TapeSweep, TypeTitle, UcConfirm, useTension } from './kit';
import { t } from '../lib/i18n';
import { rewardGame } from '../lib/cosmetics';
import { toast } from '../lib/toast';

export interface UcActions {
  act: (a: UcAction) => void;
  chat: (text: string) => void;
  skip: () => void;
  playAgain: () => void;
  leave: () => void;
  isHost: boolean;
  clockOffset: number;
}

export const UC_ROLE: Record<UcRole, { name: string; color: string; blurb: string }> = {
  civilian: { name: 'Civilian', color: '#2f7fd0', blurb: 'Had the common word.' },
  undercover: { name: 'Undercover', color: '#d01f1f', blurb: 'Had the other word.' },
  blank: { name: 'Mr. White', color: '#1c1816', blurb: 'Had no word at all.' }
};

const PHASE: Record<UcView['phase'], { title: string; hint: string; color: string }> = {
  reveal: { title: 'Your case file', hint: 'Open your file, memorise the word, close it again.', color: '#efe9df' },
  clues: { title: 'Clue time', hint: 'Describe your secret word in the order shown, with one word or a short phrase.', color: '#7ddc8c' },
  discuss: { title: 'Interrogation', hint: 'Who sounded off? Compare the clues, accuse, defend.', color: '#f2b134' },
  vote: { title: 'Elimination', hint: 'Tap the suspect you want out. Votes stay secret until everyone is done.', color: '#ff6b5e' },
  result: { title: 'Verdict', hint: 'The file of the eliminated suspect is opened.', color: '#efe9df' },
  guess: { title: 'Last chance', hint: 'Mr. White can still win by guessing the civilians’ word.', color: '#efe9df' },
  gameOver: { title: 'Case closed', hint: '', color: '#efe9df' }
};

/** Your word during the game, as a folded note you can peek at. */
export function WordCard({ word, blank }: { word: string | null; blank: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <motion.button type="button" onClick={() => { setShown(!shown); sfx.click(); }} whileTap={{ scale: 0.97 }} className="paper flex min-h-[4.4rem] flex-col items-center justify-center px-3 py-2 text-center">
      <span className="text-[11px] uppercase tracking-[0.15em] text-[#1c1816]/60">{blank ? 'Mr. White' : t('Your word')}</span>
      <AnimatePresence mode="wait">
        {shown ? (
          <motion.span key="on" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="font-['Anton'] text-[24px] uppercase leading-tight text-[#1c1816]">{blank ? '???' : word}</motion.span>
        ) : (
          <motion.span key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[20px] tracking-[0.2em] text-[#1c1816]">█████</motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export function UndercoverGame({ view, actions, conn, roomCode, scores }: { view: UcView; actions: UcActions; conn?: string; roomCode?: string; scores?: Record<string, number> }) {
  const board = useRef<HTMLDivElement>(null);
  const me = view.me;
  const ph = PHASE[view.phase];
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [help, setHelp] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => { if (chatOpen) setSeen(view.chat.length); }, [chatOpen, view.chat.length]);
  const unread = Math.max(0, view.chat.length - seen);
  useEffect(() => setMusicMood(view.phase === 'vote' ? 'tense' : view.phase === 'gameOver' ? 'menu' : 'day'), [view.phase]);
  useEffect(() => {
    if (view.phase === 'vote') sfx.gavel();
    if (view.phase === 'result') view.lastOut?.playerId ? sfx.stamp() : sfx.whoosh();
    if (view.phase === 'gameOver') sfx.stinger(view.winner?.team === 'civilian' ? 'town' : view.winner?.team === 'blank' ? 'neutral' : 'mafia');
    setPick(null);
  }, [view.phase, view.round]);
  const myTurn = view.phase === 'clues' && view.speaker === me?.id;
  useEffect(() => { if (myTurn) sfx.select(); }, [myTurn, view.round]);
  const { crack, lampOut } = useTension(view.phase === 'discuss');

  const totalInfiltrators = view.settings.undercovers + view.settings.blanks;
  const caught = view.players.filter((p) => !p.alive && p.role && p.role !== 'civilian').length;
  // speaking order for this round, then anyone else (out players) at the end
  const ordered = useMemo(() => {
    const ids = view.order.length ? view.order : view.players.map((p) => p.id);
    const rest = view.players.filter((p) => !ids.includes(p.id)).map((p) => p.id);
    return [...ids, ...rest].map((id) => view.players.find((p) => p.id === id)!).filter(Boolean);
  }, [view.order, view.players]);
  const clueOf = (id: string) => {
    const mine = view.clues.filter((c) => c.playerId === id && c.text);
    const now = view.clues.find((c) => c.playerId === id && c.round === view.round);
    if (view.phase === 'clues') return now ? now.text || '—' : '';
    return mine.length ? mine[mine.length - 1].text : '';
  };
  const canVote = view.phase === 'vote' && !!me?.alive;
  const votable = (id: string) => canVote && id !== me?.id && !!view.players.find((p) => p.id === id)?.alive && (!view.runoff || view.runoff.includes(id));

  return (
    <div className="uc min-h-full">
      <Background uc />
      <XmasGameFx game="uc" />
      <CorkBoard>
    <div key={view.phase === 'result' ? `shake-${view.round}` : 'calm'} className={`relative mx-auto w-full max-w-3xl px-3 pb-32 pt-3 landscape:max-w-6xl ${view.phase === 'result' && view.lastOut?.playerId ? 'uc-shake' : ''}`}>
      {view.phase !== 'reveal' && <TapeSweep text={t(ph.title)} k={`${view.phase}-${view.round}`} />}
      <AnimatePresence>{view.phase === 'discuss' && <HangingLamp key="lamp" out={lampOut} />}</AnimatePresence>
      {crack && view.phase === 'discuss' && <GlassCrack k={crack.k} x={crack.x} y={crack.y} />}
      {/* top bar */}
      <div className="flex items-center justify-between gap-2">
        <button type="button" data-edge="left" onClick={() => setConfirmLeave(true)} className="uc-round !h-11 !w-11 bg-[#efe9df] text-[#1c1816]" aria-label={t('Leave')}><Icon name="back" size={18} /></button>
        <div className="flex items-center gap-2">
          {roomCode && <span className="chip">#{roomCode}</span>}
          <span className="chip">{view.round ? t('Round {n}', { n: view.round }) : t('Start')}</span>
          {conn && conn !== 'online' && <span className="chip !bg-[#f2b134]">{t('reconnecting…')}</span>}
        </div>
        <button type="button" data-edge="right" onClick={() => setHelp(true)} className="uc-round !h-11 !w-11 bg-[#2f7fd0] font-['Anton'] text-[24px] text-white" aria-label={t('Help')}>?</button>
      </div>

      {view.phase !== 'reveal' && view.phase !== 'gameOver' && (
        <CameraRig focus={pick}>
          <div className="mt-4 text-center">
            <TypeTitle key={view.phase} text={t(ph.title)} className="text-[40px] leading-none" style={{ color: ph.color, textShadow: '0 3px 0 rgba(0,0,0,0.6)' }} />
            <p className="on-felt-muted mx-auto mt-2 max-w-md text-[14px] leading-snug">{view.phase === 'vote' && view.runoff ? t('Tie! Vote again between the marked suspects.') : t(ph.hint)}</p>
            {view.phaseEndsAt && <div className="mx-auto mt-3 w-40"><Timer endsAt={view.phaseEndsAt} startedAt={view.phaseStartedAt} offset={actions.clockOffset} compact /></div>}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="paper flex min-h-[4.4rem] flex-col items-center justify-center px-3 py-2">
              <span className="text-[11px] uppercase tracking-[0.15em] text-[#1c1816]/60">{t('Infiltrators left')}</span>
              <span className="mt-0.5 flex items-center gap-2"><SpyMark size={30} ring="#1c1816" ink="#efe9df" /><span className="font-['Anton'] text-[26px] text-[#1c1816]">{totalInfiltrators - caught}</span></span>
            </div>
            {me && me.alive ? <WordCard word={me.word} blank={me.blank} /> : <div className="paper flex items-center justify-center p-2 text-center text-[13px]">{t('You are out. Watch quietly.')}</div>}
          </div>
          {/* the board */}
          <div ref={board} className="relative mt-8">
            <BoardStrings container={board} ids={ordered.filter((p) => p.alive).map((p) => p.id)} deps={[view.round]} />
            <Scatter seed={`${view.id}-${view.round}`} items={ordered.map((p, i) => {
              const out = !p.alive;
              const votes = view.phase === 'result' ? view.lastOut?.tally?.[p.id] : undefined;
              return { id: p.id, node: (
                <Suspect
                  i={i}
                  p={p}
                  n={view.phase === 'clues' || view.phase === 'discuss' ? (out ? undefined : i + 1) : undefined}
                  active={view.speaker === p.id || pick === p.id || view.myVote === p.id}
                  dim={view.phase === 'vote' && !out && !votable(p.id) && p.id !== me?.id}
                  note={out ? (p.role ? t(UC_ROLE[p.role].name) : '') : clueOf(p.id)}
                  out={out ? true : undefined}
                  mark={out && p.role ? (p.role === 'civilian' ? 'x' : 'circle') : undefined}
                  badge={votes ? <span className="absolute -left-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[#efe9df] bg-[#1c1816] font-['Anton'] text-[15px] text-white">{votes}</span> : view.phase === 'vote' && view.voted.includes(p.id) ? <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-[3px] border-[#efe9df] bg-[#7ddc8c] text-[13px] text-[#1c1816]">✓</span> : undefined}
                  onClick={votable(p.id) ? () => { sfx.select(); setPick(p.id); } : undefined}
                />
              ) };
            })} />
          </div>
        </CameraRig>
      )}

      {view.phase === 'reveal' && <RevealStage view={view} actions={actions} />}
      {view.phase === 'gameOver' && <GameOverStage view={view} actions={actions} scores={scores} />}
      {view.phase === 'clues' && <ClueSheet view={view} actions={actions} />}
      {view.phase === 'result' && <ResultCard view={view} />}
      {view.phase === 'guess' && <GuessSheet view={view} actions={actions} />}

      {/* bottom bar */}
      {view.phase !== 'reveal' && view.phase !== 'gameOver' && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-3xl items-center gap-3 px-4 pb-5 pt-3" style={{ background: 'linear-gradient(transparent, rgba(8,4,2,0.75) 45%)' }}>
          <div className="flex-1">
            {actions.isHost && ['clues', 'discuss', 'result'].includes(view.phase) ? (
              <Button size="lg" className="w-full !py-3.5" onClick={actions.skip}>{view.phase === 'discuss' ? t('Go to voting') : view.phase === 'clues' ? t('Skip this turn') : t('Next')}</Button>
            ) : view.phase === 'vote' && me?.alive ? (
              <div className="rounded-full bg-[#efe9df] py-3 text-center font-['Anton'] text-[18px] uppercase text-[#1c1816]">{view.myVote ? t('Vote cast · {n}/{m}', { n: view.voted.length, m: view.players.filter((p) => p.alive).length }) : t('Tap a suspect')}</div>
            ) : (
              <div className="rounded-full bg-[#efe9df]/90 py-3 text-center text-[14px] text-[#1c1816]">{view.phase === 'clues' ? (myTurn ? t('Your turn!') : t('{name} is thinking…', { name: view.players.find((p) => p.id === view.speaker)?.name ?? '?' })) : t('Waiting for the host…')}</div>
            )}
          </div>
          <button type="button" onClick={() => setChatOpen(true)} className="uc-round relative bg-[#f07c4a] text-white" aria-label={t('Table chat')}>
            <Icon name="menu" size={22} />
            {unread > 0 && <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#d01f1f] px-1 text-[12px] text-white">{unread}</span>}
          </button>
        </div>
      )}

      <UcConfirm
        open={!!pick}
        title={t('Eliminate {name}?', { name: view.players.find((p) => p.id === pick)?.name ?? '' })}
        who={view.players.find((p) => p.id === pick)}
        yes={t('Vote out')}
        no={t('Cancel')}
        onNo={() => setPick(null)}
        onYes={() => { sfx.vote(); actions.act({ a: 'vote', target: pick }); setPick(null); }}
      />
      <Modal open={chatOpen} onClose={() => setChatOpen(false)} title={t('Table chat')}>
        <div className="flex h-[60vh] flex-col">
          <Chat messages={view.chat.map((m) => ({ ...m, channel: 'public' as const }))} channel="public" meId={me?.id} disabled={me && !me.alive && view.phase !== 'gameOver' ? t('Players who are out can only watch') : false} onSend={actions.chat} />
        </div>
      </Modal>
      <Modal open={help} onClose={() => setHelp(false)} title={t(ph.title)}>
        <p className="text-[14px] leading-relaxed">{t(ph.hint) || t('The game is over.')}</p>
        <p className="mt-3 text-[13px] leading-relaxed opacity-70">{t('Civilians win when every Undercover and Mr. White is out. The infiltrators win if they survive until the civilians are no longer the majority. A caught Mr. White can still steal the win by guessing the civilians’ word.')}</p>
      </Modal>
      <Modal open={confirmLeave} onClose={() => setConfirmLeave(false)} title={t('Leave the game?')}>
        <p className="text-sm">{t('You will be out of this game.')}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={() => setConfirmLeave(false)}>{t('Stay')}</Button>
          <Button onClick={actions.leave}>{t('Leave')}</Button>
        </div>
      </Modal>
    </div>
      </CorkBoard>
    </div>
  );
}

function RevealStage({ view, actions }: { view: UcView; actions: UcActions }) {
  const me = view.me;
  const done = !!me && view.acked.includes(me.id);
  return (
    <div className="mx-auto max-w-md space-y-6 pt-6 text-center">
      <h1 className="title text-[38px] leading-none">{t('Your case file')}</h1>
      {me && <WordFlipCard word={me.word} blank={me.blank} />}
      <Button size="lg" className="w-full !py-4" disabled={done} onClick={() => actions.act({ a: 'ack' })}>
        {done ? t('Waiting for the others… {n}/{m}', { n: view.acked.length, m: view.players.length }) : t('Got it')}
      </Button>
    </div>
  );
}

function ClueSheet({ view, actions }: { view: UcView; actions: UcActions }) {
  const me = view.me;
  const myTurn = view.speaker === me?.id;
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (myTurn) { setText(''); setTimeout(() => input.current?.focus(), 80); }
  }, [myTurn, view.round]);
  if (!myTurn) return null;
  return (
    <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="paper mt-6 p-4">
      <div className="mb-2 text-center font-['Anton'] text-[22px] uppercase text-[#d01f1f]">{t('Your turn!')}</div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) actions.act({ a: 'clue', text }); }}>
        <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={40} placeholder={t('One word or a short phrase…')} className="min-w-0 flex-1 px-3 py-2.5 text-[17px] outline-none" />
        <Button type="submit" disabled={!text.trim()}>{t('Send')}</Button>
      </form>
      <p className="mt-2 text-center text-[12px] opacity-70">{me?.blank ? t('You have no word: give a vague clue that fits what you heard so far.') : t('Do not say your word. Too obvious and the Undercover learns it; too vague and you look suspicious.')}</p>
    </motion.div>
  );
}

function ResultCard({ view }: { view: UcView }) {
  const out = view.lastOut;
  const p = view.players.find((x) => x.id === out?.playerId);
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 px-6">
      {p && out?.role ? (
        <motion.div initial={{ y: 60, rotate: 6, opacity: 0 }} animate={{ y: 0, rotate: -3, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} className="paper w-full max-w-xs p-4 pb-5 text-center">
          <div className="text-[12px] uppercase tracking-[0.2em] opacity-60">{t('Wanted')}</div>
          <div className="mx-auto mt-3 flex justify-center"><Suspect p={p} big out mark={out.role === 'civilian' ? 'x' : 'circle'} /></div>
          <div className="mt-3">
            <Stamp color={UC_ROLE[out.role].color} rotate={-8} className="!text-[24px]">{t(UC_ROLE[out.role].name)}</Stamp>
          </div>
          <p className="mt-3 text-[13px] opacity-70">{t(UC_ROLE[out.role].blurb)}</p>
        </motion.div>
      ) : (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="paper w-full max-w-xs p-6 text-center">
          <div className="title text-[34px] leading-none">{out?.tie ? t('Still a tie') : t('Nobody voted')}</div>
          <p className="mt-2 text-sm opacity-70">{t('Nobody is out this round.')}</p>
        </motion.div>
      )}
    </div>
  );
}

function GuessSheet({ view, actions }: { view: UcView; actions: UcActions }) {
  const mine = view.lastOut?.playerId === view.me?.id;
  const [text, setText] = useState('');
  const blank = view.players.find((p) => p.id === view.lastOut?.playerId);
  return (
    <div className="paper mt-6 p-4 text-center">
      <div className="mx-auto flex justify-center"><SpyMark size={56} ring="#1c1816" ink="#efe9df" /></div>
      {mine && !view.guess ? (
        <>
          <p className="my-2 text-[14px]">{t('You were caught, but you can still win: guess the civilians’ word exactly.')}</p>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) actions.act({ a: 'guess', text }); }}>
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={40} placeholder={t('The civilians’ word…')} className="min-w-0 flex-1 px-3 py-2.5 text-[17px] outline-none" />
            <Button type="submit" disabled={!text.trim()}>{t('Guess')}</Button>
          </form>
        </>
      ) : view.guess ? (
        <p className="mt-2 text-[15px]">{t('{name} guessed “{word}”.', { name: blank?.name ?? '?', word: view.guess.text })} <strong style={{ color: view.guess.correct ? '#d01f1f' : '#2f7fd0' }}>{view.guess.correct ? t('Correct!') : t('Wrong.')}</strong></p>
      ) : (
        <p className="mt-2 text-[14px]">{t('{name} was Mr. White and is trying to guess your word…', { name: blank?.name ?? '?' })}</p>
      )}
    </div>
  );
}

function GameOverStage({ view, actions, scores }: { view: UcView; actions: UcActions; scores?: Record<string, number> }) {
  const w = view.winner;
  const won = !!view.me && !!w?.winners.includes(view.me.id);
  const title = w?.team === 'civilian' ? t('The civilians win') : w?.team === 'blank' ? t('Mr. White wins') : t('The infiltrators win');
  useEffect(() => {
    if (!view.me) return;
    const n = rewardGame(`uc-${view.id}`, won, { game: 'uc', role: view.me.role, team: w?.team ?? null, online: true });
    if (n) setTimeout(() => toast(`${t('+{n} Stardust', { n })} · ${t('+1 {item}', { item: t('Shards of Lup') })}`, 'success'), 2000);
  }, [view.id]);
  const total = (id: string) => scores?.[id] ?? view.points[id] ?? 0;
  const rows = [...view.players].sort((a, b) => total(b.id) - total(a.id) || (view.points[b.id] ?? 0) - (view.points[a.id] ?? 0));
  return (
    <div className="relative space-y-6 pt-4">
      <Tape text={`${t('Case closed')} · `} rotate={-3} className="-mx-8" size={22} />
      <div className="text-center">
        <TypeTitle text={title} className="text-[44px] leading-none" />
        <p className="on-felt-muted mt-1">{won ? t('You won!') : view.me ? t('You lost this one.') : ''}</p>
      </div>
      {view.words && (
        <div className="grid grid-cols-2 gap-3">
          <motion.div initial={{ y: 30, rotate: 8, opacity: 0 }} animate={{ y: 0, rotate: -2, opacity: 1 }} transition={{ delay: 0.3 }} className="paper p-3 text-center"><div className="text-[11px] uppercase tracking-[0.2em] opacity-60">{t('Civilians')}</div><div className="font-['Anton'] text-[28px] uppercase leading-tight text-[#2f7fd0]">{view.words.civilian}</div></motion.div>
          <motion.div initial={{ y: 30, rotate: -8, opacity: 0 }} animate={{ y: 0, rotate: 2, opacity: 1 }} transition={{ delay: 0.45 }} className="paper p-3 text-center"><div className="text-[11px] uppercase tracking-[0.2em] opacity-60">Undercover</div><div className="font-['Anton'] text-[28px] uppercase leading-tight text-[#d01f1f]">{view.words.undercover}</div></motion.div>
        </div>
      )}
      <Scoreboard rows={rows} points={view.points} total={total} />
      {actions.isHost ? <Button size="lg" className="w-full !py-4" onClick={actions.playAgain}>{t('Back to the lobby')}</Button> : <p className="on-felt-muted text-center text-sm">{t('Waiting for the host to start a new round…')}</p>}
    </div>
  );
}

/** Points table: one evidence strip per player, winners first, the new points rolling in. */
export function Scoreboard({ rows, points, total }: { rows: { id: string; name: string; avatar: number; photo?: string; frame?: string; role: UcRole | null; alive: boolean }[]; points: Record<string, number>; total: (id: string) => number }) {
  return (
    <div className="glass p-3 pt-5">
      <div className="mb-2 text-center font-['Anton'] text-[22px] uppercase tracking-wide">{t('Points')}</div>
      <div className="space-y-2">
        {rows.map((p, i) => {
          const gained = points[p.id] ?? 0;
          return (
            <motion.div key={p.id} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.5 + i * 0.08 }} className={`flex items-center gap-3 rounded-[3px] px-2 py-1.5 ${gained ? 'bg-[#fff3a8]' : 'bg-white/60'}`}>
              <span className="w-5 text-center font-['Anton'] text-[16px] opacity-60">{i + 1}</span>
              <div className={`h-11 w-11 shrink-0 border-[3px] border-white shadow ${p.alive ? '' : 'grayscale'}`}><Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={38} ring={false} /></div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold">{p.name}</div>
                {p.role && <div className="text-[11px] uppercase tracking-wider" style={{ color: UC_ROLE[p.role].color }}>{t(UC_ROLE[p.role].name)}</div>}
              </div>
              {gained > 0 && <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: -8 }} transition={{ delay: 0.9 + i * 0.08, type: 'spring', stiffness: 400 }} className="rounded-full bg-[#f2b134] px-2 py-0.5 font-['Anton'] text-[14px] text-[#1c1816] shadow">+{gained}</motion.span>}
              <span className="w-14 text-right font-['Anton'] text-[24px] leading-none"><CountUp to={total(p.id)} delay={0.6 + i * 0.08} /><span className="ml-0.5 text-[11px] opacity-60">{t('pts')}</span></span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
