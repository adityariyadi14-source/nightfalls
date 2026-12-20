import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { GamePickerRow } from '../components/GamePicker';
import { InviteSheet } from '../screens/Friends';
import { useFriends } from '../lib/friends';
import { IOS, IosButton } from '../components/ios';
import { navigate } from '../lib/router';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { giveFates, itemById } from '../lib/cosmetics';
import { send, useOnline } from '../online/socket';
import { CLUES } from '../../profiler/engine';
import { SeatFrameLayer, type FrameKind } from './ClueFrames';
import { CaseButton, ClosedStamp, DeskLayer } from './ClueCons';
import { PF_BETS, PF_MAX_PLAYERS, PF_MIN_PLAYERS, PF_MODES, PF_ODDS, PF_SECONDS, PF_WITNESS_MIN, type PfMode } from '../../profiler/multi';
import type { PfPlayerView, PfView } from '../../profiler/multi';
import { AMBER, BAD, CardBack, ClueFace, CluePeek, INK, OK, PAPER, Ring, WOOD, clueText } from './Profiler';

/* Profiler with friends: the same case for everyone, suspects named in private, the next clue opening when everyone
 * fits (or the clock runs out), and the files opened for all at the end. */

const leave = () => { send({ t: 'leaveRoom' }); navigate('/profiler'); };
const CREAM = '#fff1cc';
const MODE_NAME: Record<PfMode, string> = { classic: 'Classic', witness: 'False Witness', bet: 'Wager' };
const MODE_BLURB: Record<PfMode, string> = {
  classic: 'Everyone works the same case. Fewest suspects wins.',
  witness: 'One player secretly knows the answer and slips in one false clue. At the end, vote on who it was. 3+ players.',
  bet: 'Start on 100 points and bet 10, 25 or 50 before each clue. Early clues pay more.'
};

export function ProfilerRoom() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId ?? '';
  if (room.status === 'lobby' || !room.pf) return <Table title="Profiler" onBack={leave} back={t('Leave')}><PfLobby /></Table>;
  if (room.pf.phase === 'gameOver') return <Table title={t('Case closed')} onBack={leave} back={t('Leave')} scroll><PfResults view={room.pf} me={me} isHost={room.hostId === me} /></Table>;
  return <Table title={room.pf.phase === 'vote' ? t('Who was the witness?') : t('Clue {n} of {m}', { n: room.pf.step + 1, m: CLUES })} onBack={leave} back={t('Leave')}><PfPlay view={room.pf} me={me} offset={online.clockOffset} /></Table>;
}

function Table({ title, back, onBack, children, scroll }: { title: string; back: string; onBack: () => void; children: React.ReactNode; scroll?: boolean }) {
  return (
    <div className={`ios fixed inset-0 z-[5] flex flex-col ${scroll ? 'overflow-y-auto' : ''}`} style={{ background: WOOD, fontFamily: IOS.font, color: IOS.label }}>
      <DeskLayer />
      <div className="relative flex h-12 shrink-0 items-center justify-center px-3" style={{ marginTop: 'env(safe-area-inset-top)' }}>
        <button type="button" onClick={onBack} className="absolute left-2 flex items-center gap-1 px-2 py-2 text-[17px]" style={{ color: AMBER }}>
          <svg viewBox="0 0 12 20" width="11" height="18" aria-hidden><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>{back}
        </button>
        <span className="text-[17px] font-semibold" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}>{title}</span>
      </div>
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- lobby: name tags pinned to the table */

function PfLobby() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId;
  const isHost = room.hostId === me;
  const connected = room.players.filter((p) => p.connected).length;
  const s = room.pfSettings;
  const link = `${location.origin}${location.pathname}#join-${room.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast(t('Invite link copied'), 'success'); } catch { toast(link, 'info', 6000); } };
  const mode = s.mode ?? 'classic';
  const [inviting, setInviting] = useState(false);
  useFriends();
  const canStart = isHost && connected >= (mode === 'witness' ? PF_WITNESS_MIN : PF_MIN_PLAYERS) && connected <= PF_MAX_PLAYERS;
  return (
    <div className="flex-1 overflow-y-auto px-4 pb-16">
      <div className="mx-auto max-w-[900px]">
        <div className="relative mt-3 flex justify-center">
          <motion.div initial={{ y: -40, rotate: -8, opacity: 0 }} animate={{ y: 0, rotate: -2, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="rounded-[4px] px-8 pb-4 pt-3 text-center" style={{ background: `linear-gradient(180deg, ${PAPER}, #e2d3b0)`, color: INK, boxShadow: '0 16px 30px -12px rgba(0,0,0,0.85)' }}>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#8a2a1a' }}>{t('Room code')}</div>
            <div data-room-code className="font-mono text-[42px] font-black leading-none tracking-[0.18em]">{room.code}</div>
            <div className="mt-2 flex items-center justify-center gap-3">
              <button type="button" onClick={copy} className="text-[13px] font-semibold underline decoration-dotted underline-offset-4" style={{ color: '#5a3a10' }}>🔗 {t('Copy invite link')}</button>
              <span data-invite-friends className="inline-flex"><button type="button" onClick={() => setInviting(true)} className="rounded-full px-2.5 py-1 text-[13px] font-semibold" style={{ background: '#5a3a10', color: PAPER }}>👥 {t('Invite friends')}</button></span>
            </div>
            <InviteSheet open={inviting} onClose={() => setInviting(false)} roomCode={room.code} />
          </motion.div>
          <div className="absolute right-0 top-0"><GamePickerRow tint={AMBER} square /></div>
        </div>

        <div className="mt-8 flex items-baseline justify-between px-1">
          <div className="text-[13px] font-semibold uppercase tracking-[0.08em]" style={{ color: 'rgba(255,241,204,0.75)' }}>{t('Players · {n}/{max}', { n: room.players.length, max: PF_MAX_PLAYERS })}</div>
          {connected < PF_MIN_PLAYERS && <div className="text-[13px]" style={{ color: 'rgba(255,241,204,0.65)' }}>{t('Waiting for at least one more player.')}</div>}
        </div>
        {/* each player is a case card; empty ones wait for friends. Two across on a phone, four on an iPad or laptop */}
        {/* each player is a case card; empty ones wait for friends. Two across on a phone, four on an iPad or laptop.
            A player wearing a framed clue skin gets their seat dressed in it, so the rows leave room above and between */}
        <div className="mt-12 grid grid-cols-2 gap-x-12 gap-y-[80px] px-5 md:grid-cols-4">
          {Array.from({ length: Math.max(4, room.players.length) }, (_, k) => {
            const p = room.players[k];
            const sk = p?.clue ? itemById(p.clue)?.clue : undefined;
            const fk = sk?.frame;
            const ink = fk ? sk!.ink : INK;
            return (
              <motion.div key={p ? p.id : `e${k}`} initial={{ y: -60, opacity: 0, rotate: k % 2 ? 6 : -6 }} animate={{ y: 0, opacity: p ? (p.connected ? 1 : 0.5) : 0.55, rotate: [-1.5, 1, -0.5, 1.5][k % 4] }} transition={{ delay: k * 0.06, type: 'spring', stiffness: 280, damping: 18 }}
                className="relative h-[150px]">
                {fk && <SeatDress kind={fk} />}
                <div className="relative z-[1] flex h-full flex-col items-center justify-center rounded-[5px] px-2" style={p ? { background: fk ? sk!.paper : `linear-gradient(180deg, ${PAPER}, #e6d9bb)`, color: ink, boxShadow: '0 12px 24px -10px rgba(0,0,0,0.85)' } : { boxShadow: '0 0 0 2px rgba(255,241,204,0.25) inset', background: 'rgba(0,0,0,0.12)' }}>
                {p ? (
                  <>
                    {p.isHost && <span className="absolute left-2 top-2 rounded-[3px] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-[0.1em]" style={{ color: fk ? sk!.accent : '#8a2a1a', boxShadow: `0 0 0 1.5px ${fk ? sk!.accent : '#8a2a1a'} inset` }}>{t('Host')}</span>}
                    <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={52} ring={false} />
                    <div className="mt-2 w-full truncate text-center font-mono text-[14px] font-bold uppercase">{p.name}{p.id === me ? ' ·' : ''}</div>
                    {p.id === me && <div className="text-[11px]" style={{ color: ink, opacity: 0.6 }}>{t('you')}</div>}
                    {isHost && p.id !== me && <button type="button" className="mt-1 text-[12px] font-semibold" style={{ color: BAD }} onClick={() => send({ t: 'kick', playerId: p.id })}>{t('Remove')}</button>}
                  </>
                ) : <span className="font-mono text-[28px] font-black" style={{ color: 'rgba(255,241,204,0.35)' }}>?</span>}
                </div>
                {fk && <SeatDress kind={fk} front />}
              </motion.div>
            );
          })}
        </div>

        <div className="mx-auto mt-8 grid max-w-[420px] gap-3">
          {/* the mode: three index cards, the chosen one pulled up and stamped */}
          <div className="relative rounded-[4px] px-4 pb-4 pt-3" style={{ background: `linear-gradient(180deg, ${PAPER}, #e2d3b0)`, color: INK, boxShadow: '0 14px 26px -12px rgba(0,0,0,0.85)', transform: 'rotate(0.6deg)' }}>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#8a2a1a' }}>{t('Mode')}</div>
            <div className="mt-3 grid gap-2">
              {PF_MODES.map((m) => {
                const on = mode === m;
                return (
                  <motion.button key={m} type="button" id={`pf-mode-${m}`} disabled={!isHost} whileTap={isHost ? { scale: 0.97 } : undefined} onClick={() => isHost && send({ t: 'updatePfSettings', settings: { mode: m } })} aria-pressed={on}
                    className="flex items-start gap-3 rounded-[6px] px-3 py-2.5 text-left" style={{ boxShadow: on ? '0 0 0 2.5px #8a2a1a inset' : '0 0 0 1.5px rgba(127,110,90,0.35) inset', background: on ? 'rgba(138,42,26,0.08)' : 'transparent', cursor: isHost ? 'pointer' : 'default' }}>
                    <span className="mt-0.5 text-[20px]" aria-hidden>{m === 'classic' ? '🔎' : m === 'witness' ? '🎭' : '🪙'}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[14px] font-black uppercase tracking-[0.06em]" style={{ color: on ? '#8a2a1a' : INK }}>{t(MODE_NAME[m])}</span>
                      <span className="block text-[12px] leading-snug" style={{ color: 'rgba(42,33,22,0.7)' }}>{t(MODE_BLURB[m])}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
          {/* the timer as a paper tag with a stamp for each choice, to sit with the cards on the table */}
          <div className="relative rounded-[4px] px-4 pb-4 pt-3" style={{ background: `linear-gradient(180deg, ${PAPER}, #e2d3b0)`, color: INK, boxShadow: '0 14px 26px -12px rgba(0,0,0,0.85)', transform: 'rotate(-0.8deg)' }}>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#8a2a1a' }}>{t('Time per clue')}</div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {PF_SECONDS.map((n) => {
                const on = s.seconds === n;
                return (
                  <motion.button key={n} type="button" id={`pf-seconds-${n}`} disabled={!isHost} whileTap={isHost ? { scale: 0.94 } : undefined} onClick={() => isHost && send({ t: 'updatePfSettings', settings: { seconds: n } })}
                    className="relative h-[46px] rounded-[6px] font-mono text-[16px] font-black" aria-pressed={on}
                    style={{ color: on ? '#8a2a1a' : 'rgba(42,33,22,0.55)', boxShadow: on ? '0 0 0 2.5px #8a2a1a inset' : '0 0 0 1.5px rgba(127,110,90,0.35) inset', background: on ? 'rgba(138,42,26,0.08)' : 'transparent', transform: on ? 'rotate(-3deg)' : undefined, cursor: isHost ? 'pointer' : 'default' }}>
                    {n} {t('sec')}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-[13px]" style={{ color: 'rgba(255,241,204,0.6)' }}>{t('Everyone gets the same case. Nobody sees your suspects until it is closed.')}</p>
        <div className="mt-6 flex justify-center">
          {isHost ? (
            <IosButton id="pf-start" className="w-full max-w-[420px]" tint={AMBER} ink={INK} disabled={!canStart} onClick={() => send({ t: 'startGame' })}>{t('Start · {n} players', { n: connected })}</IosButton>
          ) : (
            <div className="flex h-[50px] w-full max-w-[420px] items-center justify-center gap-2 rounded-[14px] text-[16px]" style={{ background: 'rgba(20,10,4,0.45)', color: 'rgba(255,241,204,0.8)' }}><span className="h-2 w-2 animate-pulse rounded-full" style={{ background: AMBER }} />{t('Waiting for the host to start…')}</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- playing together */

function Clock({ until, seconds, offset }: { until: number; seconds: number; offset: number }) {
  const [now, setNow] = useState(Date.now() + offset);
  useEffect(() => { const id = setInterval(() => setNow(Date.now() + offset), 250); return () => clearInterval(id); }, [offset]);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <div className="mx-auto flex w-full max-w-[16rem] items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: 'rgba(0,0,0,0.35)' }}>
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, (left / seconds) * 100)}%`, background: left <= 10 ? '#ff6b5b' : AMBER, transition: 'width 0.25s linear' }} />
      </div>
      <span className="w-7 text-right font-mono text-[13px] font-bold tabular-nums" style={{ color: left <= 10 ? '#ff8a7a' : CREAM }}>{left}</span>
    </div>
  );
}

function PfPlay({ view, me, offset }: { view: PfView; me: string; offset: number }) {
  const mine = view.players.find((p) => p.id === me);
  const [typed, setTyped] = useState('');
  const [peek, setPeek] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const suspect = mine?.chain?.[mine.chain.length - 1];
  const miss = mine?.miss;
  const shown = miss?.word ?? suspect;
  const fits = !miss && !!mine?.fits;
  const name = () => {
    const w = typed.trim();
    if (!w) return;
    send({ t: 'pf', action: { a: 'name', text: w } });
    setTyped('');
  };
  useEffect(() => { if (ready) input.current?.focus(); }, [view.step, ready]);
  return (
    <>
      {/* who has a fitting suspect already: a tick on their tag, never their word */}
      <div className="flex shrink-0 flex-wrap justify-center gap-1.5 px-3">
        {view.players.map((p) => <Tag key={p.id} p={p} me={p.id === me} />)}
      </div>
      <div className="mt-2 shrink-0 px-4"><Clock until={view.endsAt} seconds={view.seconds} offset={offset} /></div>
      <Ring step={view.step} onReady={() => setReady(true)}>
        {(i) => i > view.step || i >= view.clues.length ? <CardBack n={i + 1} /> : (
          <ClueFace n={i + 1} text={clueText(view.clues[i], view.cat)} live={i === view.step}>
            {i === view.step ? (
              <>
                <div className="mt-1 min-h-[38px] font-mono text-[30px] font-bold uppercase tracking-[0.06em]">{shown ?? '?'}</div>
                {shown && (
                  <motion.div key={shown + view.step} initial={{ scale: 1.9, opacity: 0, rotate: -16 }} animate={fits ? { scale: 1, opacity: 1, rotate: -6 } : { scale: 1, opacity: 1, rotate: -6, x: [0, -9, 8, -6, 4, 0] }} transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                    className="mx-auto mt-1 inline-block rounded-[4px] px-3 py-1 font-mono text-[15px] font-black uppercase tracking-[0.16em]" style={{ color: fits ? OK : BAD, boxShadow: `0 0 0 2.5px ${fits ? OK : BAD} inset` }}>
                    {fits ? t('Fits') : t('No fit')}
                  </motion.div>
                )}
                <div className="mt-2 text-[13px]" style={{ color: 'currentColor', opacity: 0.72 }}>
                  {!shown ? t('Name something that fits this clue.') : fits ? t('Waiting for the others…') : miss ? t('It breaks clue {n}. Name another suspect.', { n: miss.broke }) : t('It no longer fits. Name a new suspect.')}
                </div>
              </>
            ) : <div className="mt-2 font-mono text-[22px] font-bold uppercase opacity-70">✓</div>}
          </ClueFace>
        )}
      </Ring>
      <motion.div className="mx-auto w-full max-w-[520px] shrink-0 px-4 pb-[max(20px,env(safe-area-inset-bottom))]" initial={false} animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }} transition={{ type: 'spring', stiffness: 200, damping: 22 }} style={{ pointerEvents: ready ? 'auto' : 'none' }}>
        {view.phase === 'bet' ? <BetPanel view={view} mine={mine} /> : view.phase === 'vote' ? <VotePanel view={view} me={me} /> : view.witness?.me ? <WitnessPanel view={view} /> : (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); name(); }}>
          <input ref={input} id="pf-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t('Type a suspect…')} maxLength={24}
            className="min-w-0 flex-1 rounded-[12px] px-4 text-[17px] outline-none" style={{ background: 'rgba(20,10,4,0.5)', boxShadow: '0 0 0 1px rgba(255,241,204,0.25) inset', color: IOS.label, height: 50 }} />
          <CaseButton id="pf-name" kind="accuse" submit tint={AMBER} ink={INK} disabled={!typed.trim()}>{t('Accuse')}</CaseButton>
        </form>
        )}
        {view.mode === 'bet' && view.phase === 'clue' && mine?.bet != null && <p className="mt-2 text-center text-[12px]" style={{ color: CREAM }}>🪙 {t('Your bet on this clue: {n}, pays ×{x}', { n: mine.bet, x: String(PF_ODDS[view.step]).replace('.', ',') })}</p>}
        {/* every opened clue can be read again from its number */}
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {Array.from({ length: CLUES }, (_, i) => <button type="button" key={i} id={`pf-peek-${i + 1}`} disabled={i > view.step || i >= view.clues.length} onClick={() => setPeek(i)} aria-label={t('See clue {n}', { n: i + 1 })} className="flex h-7 min-w-[44px] items-center justify-center rounded-full px-2 font-mono text-[12px] font-bold" style={{ background: i > view.step ? 'rgba(0,0,0,0.25)' : i === view.step ? 'rgba(232,180,90,0.85)' : 'rgba(242,232,210,0.18)', color: i === view.step ? INK : '#fff8e6', boxShadow: i <= view.step ? '0 0 0 1px rgba(255,248,230,0.35) inset' : undefined }}>#{i + 1}</button>)}
        </div>
        <p className="mt-2 text-center text-[12px]" style={{ color: 'rgba(255,241,204,0.6)' }}>{t('The next clue opens when everyone fits, or when time runs out.')}</p>
        <AnimatePresence>{peek !== null && <CluePeek n={peek + 1} text={clueText(view.clues[peek], view.cat)} onClose={() => setPeek(null)} />}</AnimatePresence>
      </motion.div>
    </>
  );
}

/* ---------------------------------------------------------------- special modes */

/** Wager: before the clue turns over, three chips to bet with; what each pays on this clue under it */
function BetPanel({ view, mine }: { view: PfView; mine?: PfPlayerView }) {
  const pts = mine?.points ?? 0;
  return (
    <div className="mt-2 rounded-[6px] px-4 pb-4 pt-3 text-center" style={{ background: `linear-gradient(180deg, ${PAPER}, #e2d3b0)`, color: INK, boxShadow: '0 14px 26px -12px rgba(0,0,0,0.85)' }}>
      <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#8a2a1a' }}>{t('Bet on clue {n}', { n: view.step + 1 })} · {t('pays ×{x}', { x: String(PF_ODDS[view.step]).replace('.', ',') })}</div>
      <div className="mt-1 text-[13px]" style={{ color: 'rgba(42,33,22,0.7)' }}>{t('You have {n} points. Win if your suspect fits every clue when this one closes.', { n: pts })}</div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {PF_BETS.map((b) => {
          const on = mine?.bet === b;
          return (
            <motion.button key={b} type="button" id={`pf-bet-${b}`} disabled={pts <= 0} whileTap={{ scale: 0.92 }} onClick={() => send({ t: 'pf', action: { a: 'bet', amount: b } })} aria-pressed={on}
              className="flex h-[54px] flex-col items-center justify-center rounded-full font-mono font-black" style={{ background: on ? '#8a2a1a' : 'radial-gradient(circle at 35% 30%, #ffe9a8, #e8b45a 60%, #a87a20)', color: on ? CREAM : INK, boxShadow: '0 6px 12px -6px rgba(0,0,0,0.8), 0 0 0 3px rgba(255,255,255,0.35) inset' }}>
              <span className="text-[18px] leading-none">{b}</span>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-2 text-[12px]" style={{ color: 'rgba(42,33,22,0.6)' }}>{mine?.bet != null ? t('Bet placed. Waiting for the others…') : t('No bet means 10.')}</div>
    </div>
  );
}

/** False Witness, for the witness only: the answer, and the three false clues to choose one from */
function WitnessPanel({ view }: { view: PfView }) {
  const w = view.witness!;
  const at = (w.fakeStep ?? 0) + 1;
  const open = w.picked == null && view.step < (w.fakeStep ?? 0);
  return (
    <div className="mt-2 rounded-[6px] px-4 pb-4 pt-3" style={{ background: 'linear-gradient(180deg, #2a1a2e, #140a18)', color: CREAM, boxShadow: '0 0 0 1.5px #d4af37, 0 14px 26px -12px rgba(0,0,0,0.85)' }}>
      <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#d4af37' }}>🎭 {t('You are the witness')}</div>
      <div className="mt-1 text-[13px]">{t('The answer')}: <b className="font-mono uppercase">{w.answers?.join(' · ')}</b></div>
      {open ? (
        <>
          <div className="mt-2 text-[13px]" style={{ color: 'rgba(255,241,204,0.8)' }}>{t('Pick the false clue that goes in as clue {n}. The answer does not fit it.', { n: at })}</div>
          <div className="mt-2 grid gap-1.5">
            {w.options?.map((c, i) => (
              <motion.button key={i} type="button" id={`pf-fake-${i}`} whileTap={{ scale: 0.97 }} onClick={() => send({ t: 'pf', action: { a: 'fake', pick: i } })}
                className="rounded-[6px] px-3 py-2 text-left text-[14px]" style={{ background: 'rgba(255,241,204,0.1)', boxShadow: '0 0 0 1px rgba(212,175,55,0.45) inset', fontFamily: 'ui-serif, Georgia, serif' }}>{clueText(c, view.cat)}</motion.button>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-2 text-[13px]" style={{ color: 'rgba(255,241,204,0.8)' }}>
          {w.picked != null && w.options ? <>{t('Your false clue, clue {n}:', { n: at })} <i style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{clueText(w.options[w.picked], view.cat)}</i></> : t('Your false clue is in.')}
          <div className="mt-1">{t('Act like everyone else. Do not get caught.')}</div>
        </div>
      )}
    </div>
  );
}

/** False Witness, when the case closes: everyone but the witness names who they think it was */
function VotePanel({ view, me }: { view: PfView; me: string }) {
  const mine = view.players.find((p) => p.id === me);
  const [pick, setPick] = useState<string | null>(null);
  if (view.witness?.me) return <div className="mt-3 text-center text-[15px]" style={{ color: CREAM }}>🎭 {t('They are voting on who the witness was…')}</div>;
  return (
    <div className="mt-2 rounded-[6px] px-4 pb-4 pt-3" style={{ background: `linear-gradient(180deg, ${PAPER}, #e2d3b0)`, color: INK, boxShadow: '0 14px 26px -12px rgba(0,0,0,0.85)' }}>
      <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#8a2a1a' }}>{t('Who was the witness?')}</div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {view.players.filter((p) => p.id !== me).map((p) => (
          <motion.button key={p.id} type="button" id={`pf-vote-${p.id}`} disabled={mine?.voted} whileTap={{ scale: 0.95 }} onClick={() => { setPick(p.id); send({ t: 'pf', action: { a: 'vote', target: p.id } }); }}
            className="flex items-center gap-2 rounded-[6px] px-2 py-2 text-left text-[13px] font-semibold" style={{ boxShadow: pick === p.id ? '0 0 0 2.5px #8a2a1a inset' : '0 0 0 1.5px rgba(127,110,90,0.35) inset', background: pick === p.id ? 'rgba(138,42,26,0.08)' : 'transparent' }}>
            <Avatar index={p.avatar} photo={p.photo} frame={undefined} size={24} ring={false} /><span className="truncate">{p.name}</span>
          </motion.button>
        ))}
      </div>
      <div className="mt-2 text-center text-[12px]" style={{ color: 'rgba(42,33,22,0.6)' }}>{mine?.voted ? t('Vote in. Waiting for the others…') : t('A right guess is worth a point.')}</div>
    </div>
  );
}

function Tag({ p, me }: { p: PfPlayerView; me: boolean }) {
  return (
    <motion.span layout className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[12px] font-semibold" style={{ background: p.fits ? 'rgba(47,143,78,0.85)' : 'rgba(20,10,4,0.55)', color: CREAM, opacity: p.connected ? 1 : 0.45, boxShadow: me ? `0 0 0 1.5px ${AMBER}` : undefined }}>
      <Avatar index={p.avatar} photo={p.photo} frame={undefined} size={20} ring={false} />
      <span className="max-w-[80px] truncate">{p.name}</span>
      {p.points !== undefined && <span className="font-mono text-[11px]" style={{ color: AMBER }}>{p.points}</span>}
      <motion.span key={String(p.fits)} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>{p.fits ? '✓' : '…'}</motion.span>
    </motion.span>
  );
}

/* ---------------------------------------------------------------- the files open */

function PfResults({ view, me, isHost }: { view: PfView; me: string; isHost: boolean }) {
  // one Shard of Lens per room case, once
  useEffect(() => { giveFates('lens', 1); toast(t('+{n} Shards of Lens', { n: 1 }), 'success'); }, []);
  const stars = (p: PfPlayerView) => p.fits ? Math.max(1, 6 - Math.max(1, p.suspects)) : 0;
  const wit = view.mode === 'witness' ? view.witness : undefined;
  const who = wit ? view.players.find((p) => p.id === wit.who) : undefined;
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pb-20">
      {view.players.find((p) => p.id === me)?.fits && <ClosedStamp />}
      {wit && (
        <motion.div initial={{ scale: 0.8, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 1, rotate: -1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="mx-auto mt-2 max-w-[460px] rounded-[6px] px-4 py-3 text-center" style={{ background: 'linear-gradient(180deg, #2a1a2e, #140a18)', color: CREAM, boxShadow: '0 0 0 1.5px #d4af37, 0 14px 26px -12px rgba(0,0,0,0.85)' }}>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#d4af37' }}>🎭 {t('The witness was')}</div>
          <div className="mt-1 font-mono text-[22px] font-black uppercase">{who?.name ?? '?'}</div>
          {wit.fake && wit.fakeStep !== undefined && (
            <div className="mt-2 text-left text-[13px] leading-snug">
              <div><span style={{ color: '#ff8a7a' }}>{t('False clue {n}:', { n: wit.fakeStep + 1 })}</span> <span style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{clueText(wit.fake, view.cat)}</span></div>
              {wit.real && <div className="mt-0.5"><span style={{ color: '#7be0a0' }}>{t('Real clue {n}:', { n: wit.fakeStep + 1 })}</span> <span style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{clueText(wit.real, view.cat)}</span></div>}
            </div>
          )}
        </motion.div>
      )}
      <div className="mt-2 space-y-2.5">
        {view.players.map((p, i) => (
          <motion.div key={p.id} initial={{ x: i % 2 ? 60 : -60, opacity: 0, rotate: i % 2 ? 4 : -4 }} animate={{ x: 0, opacity: 1, rotate: [-0.8, 0.6, -0.4][i % 3] }} transition={{ delay: 0.15 + i * 0.1, type: 'spring', stiffness: 220, damping: 18 }}
            className="relative flex items-center gap-3 rounded-[6px] px-3 py-3" style={{ background: `linear-gradient(180deg, ${PAPER}, #e6d9bb)`, color: INK, boxShadow: i === 0 ? `0 0 0 2.5px ${AMBER}, 0 14px 28px -12px rgba(0,0,0,0.85)` : '0 10px 22px -10px rgba(0,0,0,0.85)' }}>
            <span className="w-7 shrink-0 text-center font-mono text-[22px] font-black" style={{ color: i === 0 ? '#b07a10' : 'rgba(42,33,22,0.5)' }}>{p.rank}</span>
            <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={40} ring={false} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-mono text-[15px] font-black uppercase">{p.witness ? '🎭 ' : ''}{p.name}{p.id === me ? ` · ${t('you')}` : ''}</div>
              <div className="truncate font-mono text-[12px] uppercase" style={{ color: 'rgba(42,33,22,0.7)' }}>{p.chain?.length ? p.chain.join(' → ') : t('No suspect')}</div>
            </div>
            <div className="shrink-0 text-right">
              {view.mode === 'bet' ? <div className="font-mono text-[18px] font-black" style={{ color: '#b07a10' }}>🪙 {p.points}</div>
                : view.mode === 'witness' ? <div className="font-mono text-[18px] font-black" style={{ color: '#b07a10' }}>{t('{n} pts', { n: p.score ?? 0 })}</div>
                : <div className="text-[14px] tracking-[0.05em]" style={{ color: '#b07a10' }}>{'★'.repeat(stars(p))}<span style={{ opacity: 0.25 }}>{'★'.repeat(5 - stars(p))}</span></div>}
              <div className="text-[11px]" style={{ color: 'rgba(42,33,22,0.6)' }}>{t('{n} suspects, {m} tries', { n: p.suspects, m: p.tries })}</div>
            </div>
          </motion.div>
        ))}
      </div>
      <div className="mt-6 text-center text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'rgba(255,241,204,0.65)' }}>{t('Every suspect that fits all five clues')}</div>
      <div className="mt-1 text-center font-mono text-[15px] font-bold uppercase" style={{ color: CREAM }}>{view.answers?.join(' · ')}</div>
      <div className="mx-auto mt-4 flex max-w-[420px] flex-col gap-1.5">
        {view.clues.map((c, i) => (
          <div key={i} className="flex items-center gap-3 rounded-[8px] px-3 py-2 text-[13px]" style={{ background: 'rgba(242,232,210,0.92)', color: INK }}>
            <span className="w-7 shrink-0 font-mono text-[12px] font-bold" style={{ color: '#8a2a1a' }}>#{i + 1}</span>
            <span className="flex-1" style={{ fontFamily: 'ui-serif, Georgia, serif', textDecoration: wit?.fakeStep === i && wit.fake ? 'line-through' : undefined }}>{clueText(c, view.cat)}</span>
            {wit?.fakeStep === i && wit.fake && <span className="font-mono text-[10px] font-black uppercase" style={{ color: BAD }}>{t('false')}</span>}
          </div>
        ))}
      </div>
      <div className="mx-auto mt-6 max-w-[420px]">
        {isHost ? <IosButton id="pf-again" tint={AMBER} ink={INK} onClick={() => send({ t: 'playAgain' })}>{t('Play again')}</IosButton> : <div className="text-center text-[15px]" style={{ color: 'rgba(255,241,204,0.75)' }}>{t('The host can start another game.')}</div>}
      </div>
    </div>
  );
}

/** the clue skin's dressing round a lobby seat, drawn to the seat's measured size */
function SeatDress({ kind, front }: { kind: FrameKind; front?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const read = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    read();
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={box} className="pointer-events-none absolute inset-0" style={{ zIndex: front ? 2 : 0 }}>{size && size.w > 0 && <SeatFrameLayer kind={kind} layer={front ? 'front' : 'back'} w={size.w} h={size.h} />}</div>;
}
