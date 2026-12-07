import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { GamePickerRow } from '../components/GamePicker';
import { CircleButton, Group, IOS, IosButton, IosPage, NavBar, Row, Segmented, Sheet, SPRING } from '../components/ios';
import { SlideTutorial } from '../components/SlideTutorial';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { giveFates, wallet } from '../lib/cosmetics';
import { ROOMS_AVAILABLE } from '../lib/env';
import { connect, send, useOnline } from '../online/socket';
import { todayKey } from '../../cases/engine';
import { AL_MAX, AL_MIN, AL_QUESTIONS, AL_READ, dailyWitness } from '../../alibi/engine';
import type { AlView } from '../../alibi/engine';

/* ============================================================ Alibi
 * A noir night in lamplight: paper for the story, a red card for the Culprit, brass for the buttons.
 * Room: read, answer in secret, see everyone's answers together, vote. Solo: "Saksi Harian". */

export const AL_TINT = '#f5c26b';
const INK = '#1a1206';
const RED = '#ff5a5f';
const PAPER = '#f4ecdc';
const SKY = 'radial-gradient(80% 50% at 50% 0%, rgba(245,194,107,0.18), transparent 70%), radial-gradient(60% 40% at 100% 100%, rgba(255,90,95,0.10), transparent 70%), linear-gradient(180deg, #120d08, #050403 70%)';
const OPT = ['A', 'B', 'C', 'D'];

/** The lamp: a soft warm cone of light, the noir signature of the game. */
function Lamp({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 ${className}`} aria-hidden>
      <div className="mx-auto h-10 w-px bg-white/20" />
      <div className="mx-auto h-4 w-12 rounded-t-[20px]" style={{ background: 'linear-gradient(180deg, #3a3024, #1b150e)' }} />
      <motion.div className="mx-auto h-[260px] w-[320px]" style={{ background: 'conic-gradient(from 160deg at 50% 0%, transparent 0deg, rgba(245,194,107,0.16) 14deg, rgba(245,194,107,0.22) 20deg, rgba(245,194,107,0.16) 26deg, transparent 40deg)', willChange: 'opacity' }} animate={{ opacity: [0.75, 1, 0.8, 1] }} transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }} />
    </div>
  );
}

/** The story, typed on paper. */
function Paper({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: -0.6 }} transition={SPRING} className="relative rounded-[6px] px-5 pb-6 pt-5 text-left shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9)]" style={{ background: `linear-gradient(180deg, ${PAPER}, #e8dcc4)`, color: '#2a2016', fontFamily: "'Special Elite', 'Courier New', monospace" }}>
      <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.2em]" style={{ color: '#8a5a2a' }}><span>{t('Case file')}</span><span>⌛</span></div>
      <div className="text-[19px] leading-6" style={{ fontFamily: IOS.display, fontWeight: 700 }}>{title}</div>
      <div className="mt-3 text-[15px] leading-[23px]">{children}</div>
    </motion.div>
  );
}

function Clock({ until, total, offset = 0 }: { until: number; total: number; offset?: number }) {
  const [now, setNow] = useState(Date.now() + offset);
  useEffect(() => { const id = setInterval(() => setNow(Date.now() + offset), 250); return () => clearInterval(id); }, [offset]);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <div data-clock={left} className="mx-auto flex max-w-[16rem] items-center gap-2">
      <div className="h-1 flex-1 overflow-hidden rounded-full" style={{ background: IOS.fill }}><div className="h-full rounded-full" style={{ width: `${Math.min(100, (left / total) * 100)}%`, background: left <= 5 ? RED : AL_TINT, transition: 'width 0.25s linear' }} /></div>
      <span className="w-7 text-right text-[13px] font-semibold tabular-nums" style={{ color: left <= 5 ? RED : IOS.label2 }}>{left}</span>
    </div>
  );
}

// ================================================================ hub
export function AlibiHub() {
  const prefs = usePrefs();
  const online = useOnline();
  const [name, setName] = useState(prefs.name);
  const [busy, setBusy] = useState<'' | 'create' | 'join'>('');
  const [joining, setJoining] = useState(false);
  const [code, setCode] = useState('');
  const [how, setHow] = useState(false);
  const today = todayKey();
  const done = prefs.alibi?.daily?.[today];
  useEffect(() => { if (ROOMS_AVAILABLE) connect(); }, []);
  useEffect(() => {
    if (!busy || !online.room) return;
    if (busy === 'create' && online.room.gameType !== 'alibi') send({ t: 'setGameType', gameType: 'alibi' });
    navigate('/room');
  }, [busy, online.room?.code]);
  const ready = !!name.trim();
  const saveName = () => setPrefs({ name: name.trim().slice(0, 20) || prefs.name, onboarded: true });
  const card = 'rounded-[22px] p-5';
  const cardStyle = { background: 'rgba(28,22,16,0.72)', backdropFilter: 'saturate(160%) blur(24px)', WebkitBackdropFilter: 'saturate(160%) blur(24px)', boxShadow: '0 0 0 0.5px rgba(245,194,107,0.16) inset' };
  const caption = 'text-[13px] font-semibold uppercase leading-[18px] tracking-[0.04em]';
  return (
    <div className="relative min-h-full overflow-hidden" style={{ background: SKY, color: IOS.label }}>
      <Lamp />
      <IosPage className="hub-scale">
        <NavBar back="/" backLabel="Nightfalls" tint={AL_TINT} right={<CircleButton label={t('How to play')} onClick={() => setHow(true)} tint={AL_TINT}>?</CircleButton>} />
        <div className="relative mt-24 text-center">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
            <div className="mx-auto mb-4 w-fit rotate-[-3deg] rounded-[4px] px-4 py-2 text-[12px] uppercase tracking-[0.3em]" style={{ background: PAPER, color: '#8a1a1a', fontFamily: "'Special Elite', monospace", boxShadow: '0 10px 24px -10px rgba(0,0,0,0.8)' }}>{t('Where were you last night?')}</div>
            <h1 className="text-[44px] font-bold leading-[48px] tracking-[-0.03em]" style={{ fontFamily: IOS.display }}>Alibi</h1>
            <p className="mx-auto mt-2 max-w-[24rem] text-[17px] leading-[22px]" style={{ color: IOS.label2 }}>{t('Everyone read what happened. One of you was not there. Answer the details, then find the liar.')}</p>
          </motion.div>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <motion.section className={card} style={cardStyle} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.05 }}>
            <div className={caption} style={{ color: AL_TINT }}>{t('Play together')} · {AL_MIN}–{AL_MAX}</div>
            <div className="mt-2 text-[22px] font-semibold leading-7 tracking-[-0.02em]">{t('Find the Culprit')}</div>
            <p className="mt-1 text-[15px] leading-5" style={{ color: IOS.label2 }}>{t('One player only knows where it happened. Their answers have to blend in with yours.')}</p>
            {ROOMS_AVAILABLE ? (
              <>
                <input id="al-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder={t('Your name')} aria-label={t('Your name')} className="mt-4 h-11 w-full rounded-[10px] px-3 text-[17px] outline-none" style={{ background: IOS.fill, color: IOS.label }} />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <IosButton id="al-create" tint={AL_TINT} ink={INK} disabled={!ready || !!busy} onClick={() => { saveName(); setBusy('create'); send({ t: 'createRoom', isPublic: false }); }}>{busy === 'create' ? t('Creating…') : t('Create room')}</IosButton>
                  <IosButton id="al-join" kind="gray" tint={AL_TINT} disabled={!ready || !!busy} onClick={() => setJoining(true)}>{t('Join')}</IosButton>
                </div>
              </>
            ) : <p className="mt-3 text-[13px]" style={{ color: IOS.label2 }}>{t('Rooms need an internet connection.')}</p>}
          </motion.section>
          <motion.section className={card} style={cardStyle} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.1 }}>
            <div className={caption} style={{ color: AL_TINT }}>{t('Solo')} · {t('Daily')}</div>
            <div className="mt-2 text-[22px] font-semibold leading-7 tracking-[-0.02em]">{t('Daily Witness')}</div>
            {done ? (
              <>
                <div className="mt-2 text-[34px] font-bold tabular-nums" style={{ color: AL_TINT }}>{done.score}/{done.of}</div>
                <p className="text-[15px]" style={{ color: IOS.label2 }}>{t('A new night at midnight.')}</p>
              </>
            ) : (
              <>
                <p className="mt-1 text-[15px] leading-5" style={{ color: IOS.label2 }}>{t('One night a day, the same for everyone. Read it once, then answer six questions from memory.')}</p>
                <IosButton id="al-daily" className="mt-4 w-full" tint={AL_TINT} ink={INK} onClick={() => navigate('/alibi-daily')}>{t('Read the file')}</IosButton>
              </>
            )}
          </motion.section>
        </div>
      </IosPage>
      <AnimatePresence>
        {joining && (
          <Sheet open onClose={() => setJoining(false)} title={t('Join a room')}>
            <form onSubmit={(e) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (c.length < 4) return; saveName(); setBusy('join'); send({ t: 'joinRoom', code: c }); }}>
              <input id="al-room-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCDE" aria-label={t('Room code')} className="h-[56px] w-full rounded-[12px] text-center text-[28px] font-bold tracking-[0.3em] outline-none" style={{ background: IOS.fill, color: IOS.label, fontFamily: IOS.rounded }} />
              <IosButton id="al-join-go" submit className="mt-4 w-full" tint={AL_TINT} ink={INK} disabled={code.length < 4 || busy === 'join'}>{busy === 'join' ? t('Joining…') : t('Join')}</IosButton>
            </form>
          </Sheet>
        )}
      </AnimatePresence>
      <AnimatePresence>{how && <SlideTutorial game="alibi" onClose={() => setHow(false)} />}</AnimatePresence>
    </div>
  );
}

// ================================================================ room
function leave() { send({ t: 'leaveRoom' }); navigate('/alibi'); }

export function AlibiRoom() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId ?? '';
  const isHost = room.hostId === me;
  if (room.status === 'lobby' || !room.al) return <AlLobby />;
  return <AlGame v={room.al} me={me} isHost={isHost} offset={online.clockOffset} code={room.code} />;
}

function AlLobby() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId;
  const isHost = room.hostId === me;
  const connected = room.players.filter((p) => p.connected).length;
  const s = room.alSettings;
  const link = `${location.origin}${location.pathname}#join-${room.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast(t('Invite link copied'), 'success'); } catch { toast(link, 'info', 6000); } };
  const canStart = isHost && connected >= AL_MIN && connected <= AL_MAX;
  return (
    <div className="relative min-h-full overflow-hidden" style={{ background: SKY, color: IOS.label }}>
      <IosPage>
        <NavBar onBack={leave} backLabel={t('Leave')} title="Alibi" tint={AL_TINT} />
        <div className="mt-4 text-center">
          <div className="text-[13px] font-semibold uppercase tracking-[0.06em]" style={{ color: IOS.label2 }}>{t('Room code')}</div>
          <div data-room-code className="mt-1 text-[48px] font-bold leading-[56px] tracking-[0.18em]" style={{ fontFamily: IOS.rounded }}>{room.code}</div>
          <IosButton className="mt-3" size="medium" kind="tinted" tint={AL_TINT} onClick={copy}>{t('Copy invite link')}</IosButton>
        </div>
        <GamePickerRow tint={AL_TINT} />
        <Group header={t('Players · {n}/{max}', { n: room.players.length, max: AL_MAX })} footer={connected < AL_MIN ? t('Alibi needs at least {n} players.', { n: AL_MIN }) : undefined}>
          {room.players.map((p) => (
            <Row key={p.id} icon={<Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={29} ring={false} />} iconBg="transparent" title={<>{p.name}{p.id === me && <span style={{ color: IOS.label2 }}> · {t('you')}</span>}</>} subtitle={!p.connected ? t('Reconnecting…') : undefined} value={p.isHost ? t('Host') : undefined}>
              {isHost && p.id !== me && <IosButton size="small" kind="gray" tint={RED} onClick={() => send({ t: 'kick', playerId: p.id })}>{t('Remove')}</IosButton>}
            </Row>
          ))}
        </Group>
        <Group header={t('Settings')} footer={isHost ? t('One player is secretly the Culprit: they never see the story.') : t('Only the host can change these.')}>
          <div className="space-y-3 px-4 py-3">
            <div>
              <div className="mb-2 text-[15px]" style={{ color: IOS.label2 }}>{t('Questions')}</div>
              {isHost ? <Segmented id="al-q" value={s.questions} onChange={(v) => send({ t: 'updateAlSettings', settings: { questions: v } })} options={AL_QUESTIONS.map((n) => ({ value: n, label: String(n) }))} /> : <div className="text-[17px]">{s.questions}</div>}
            </div>
            <div>
              <div className="mb-2 text-[15px]" style={{ color: IOS.label2 }}>{t('Time to read')}</div>
              {isHost ? <Segmented id="al-read" value={s.read} onChange={(v) => send({ t: 'updateAlSettings', settings: { read: v } })} options={AL_READ.map((n) => ({ value: n, label: `${n} ${t('sec')}` }))} /> : <div className="text-[17px]">{s.read} {t('sec')}</div>}
            </div>
          </div>
        </Group>
        <div className="mt-8">
          {isHost ? <IosButton id="al-start" className="w-full" tint={AL_TINT} ink={INK} disabled={!canStart} onClick={() => send({ t: 'startGame' })}>{t('Start · {n} players', { n: connected })}</IosButton>
            : <div className="flex h-[50px] items-center justify-center gap-2 rounded-[14px] text-[17px]" style={{ background: IOS.fill2, color: IOS.label2 }}><span className="h-2 w-2 animate-pulse rounded-full" style={{ background: AL_TINT }} />{t('Waiting for the host to start…')}</div>}
        </div>
      </IosPage>
    </div>
  );
}

function AlGame({ v, me, isHost, offset, code }: { v: AlView; me: string; isHost: boolean; offset: number; code: string }) {
  const [confirm, setConfirm] = useState(false);
  const prevPhase = useRef(v.phase);
  useEffect(() => {
    if (prevPhase.current !== v.phase) {
      if (v.phase === 'reveal') sfx.reveal();
      else if (v.phase === 'question') sfx.whoosh();
      else if (v.phase === 'gameOver') sfx.wishFanfare(v.result?.witnessesWin === (v.me === 'witness') ? 3 : 1);
      prevPhase.current = v.phase;
    }
  }, [v.phase]);
  // pay once at the end
  const paid = useRef(false);
  useEffect(() => {
    if (v.phase !== 'gameOver' || paid.current || !v.result) return;
    paid.current = true;
    const key = `al-${code}-${v.until}`;
    const p = getPrefs();
    if ((p.paidGames ?? []).includes(key)) return;
    const won = (v.me === 'witness') === v.result.witnessesWin;
    const coins = 25 + (won ? 25 : 0);
    setPrefs({ coins: wallet().coins + coins, paidGames: [...(p.paidGames ?? []), key].slice(-60) });
    giveFates('standard', won ? 1 : 0);
    setTimeout(() => toast(t('+{n} Stardust', { n: coins }), 'success'), 900);
  }, [v.phase]);
  const qTotal = v.phase === 'read' ? v.settings.read : v.phase === 'vote' ? 60 : 20;
  return (
    <div className="ios relative min-h-[100dvh] overflow-hidden" style={{ background: SKY, color: IOS.label, fontFamily: IOS.font }}>
      <IosPage>
        <NavBar onBack={() => setConfirm(true)} backLabel={t('Leave')} tint={AL_TINT} title={v.phase === 'read' ? t('The night') : v.phase === 'vote' ? t('Vote') : v.phase === 'gameOver' ? t('Verdict') : t('Question {n} of {m}', { n: v.qIndex + 1, m: v.total })} right={<span className="rounded-full px-2.5 py-1 text-[12px] font-semibold tracking-[0.1em]" style={{ background: IOS.fill2, color: IOS.label2 }}>{code}</span>} />
        {v.phase !== 'gameOver' && <div className="mt-2"><Clock until={v.until} total={qTotal} offset={offset} /></div>}

        <AnimatePresence mode="wait">
          {/* ---- reading */}
          {v.phase === 'read' && (
            <motion.div key="read" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -10 }} className="mt-5">
              {v.me === 'culprit' ? (
                <motion.div data-role="culprit" initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="rounded-[22px] p-6 text-center" style={{ background: 'linear-gradient(160deg, #5a1418, #1f0708)', boxShadow: `0 0 0 1px ${RED}66 inset, 0 30px 60px -30px ${RED}` }}>
                  <div className="text-[48px]">🕵️</div>
                  <div className="mt-2 text-[13px] font-semibold uppercase tracking-[0.12em]" style={{ color: '#ff9a9e' }}>{t('You are the Culprit')}</div>
                  <div className="mt-2 text-[22px] font-bold leading-7" style={{ fontFamily: IOS.display }}>{v.place}</div>
                  <p className="mx-auto mt-3 max-w-[22rem] text-[15px] leading-5" style={{ color: 'rgba(255,220,220,0.75)' }}>{t('That is all you know. The others are reading what really happened. Guess what they will answer, and do not stand out.')}</p>
                </motion.div>
              ) : (
                <div data-role="witness">
                  <div className="mb-3 text-center text-[13px] font-semibold uppercase tracking-[0.08em]" style={{ color: AL_TINT }}>{t('You were there. Remember the details.')}</div>
                  <Paper title={v.title}>{v.text}</Paper>
                </div>
              )}
              {isHost && <div className="mt-5 text-center"><IosButton size="medium" kind="gray" tint={AL_TINT} onClick={() => send({ t: 'al', action: { a: 'next' } })}>{t('Everyone is ready')}</IosButton></div>}
            </motion.div>
          )}

          {/* ---- a question, and its reveal */}
          {(v.phase === 'question' || v.phase === 'reveal') && v.question && (
            <motion.div key={`q${v.qIndex}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="mt-6">
              <h2 data-al-q className="text-center text-[26px] font-bold leading-8 tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{v.question.q}</h2>
              <div className="mt-6 grid gap-3">
                {v.question.options.map((o, k) => {
                  const mine = v.myPick === k;
                  const right = v.question!.correct === k;
                  const who = v.phase === 'reveal' ? v.players.filter((p) => p.pick === k) : [];
                  return (
                    <motion.button key={k} type="button" data-opt={k} disabled={v.phase !== 'question' || v.myPick !== null} whileTap={{ scale: 0.98 }} onClick={() => { sfx.select(); send({ t: 'al', action: { a: 'pick', option: k } }); }}
                      className="relative flex min-h-[56px] items-center gap-3 rounded-[16px] px-4 py-3 text-left disabled:cursor-default"
                      style={{ background: v.phase === 'reveal' && right ? 'rgba(48,209,88,0.18)' : mine ? 'rgba(245,194,107,0.18)' : IOS.cell, boxShadow: v.phase === 'reveal' && right ? '0 0 0 2px #30d158 inset' : mine ? `0 0 0 2px ${AL_TINT} inset` : '0 0 0 0.5px rgba(255,255,255,0.08) inset' }}>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] font-bold" style={{ background: mine ? AL_TINT : IOS.fill, color: mine ? INK : IOS.label }}>{OPT[k]}</span>
                      <span className="min-w-0 flex-1 text-[17px] leading-[22px]">{o}</span>
                      {v.phase === 'reveal' && who.length > 0 && (
                        <span className="flex -space-x-2">{who.map((p) => <motion.span key={p.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={SPRING} title={p.name}><Avatar index={p.avatar} photo={p.photo} size={26} ring={false} /></motion.span>)}</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
              {/* who has answered */}
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {v.players.map((p) => (
                  <span key={p.id} data-picked={p.picked ? 1 : 0} className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[13px]" style={{ background: IOS.fill2, opacity: p.connected ? 1 : 0.4 }}>
                    <Avatar index={p.avatar} photo={p.photo} size={22} ring={false} />
                    {p.name}
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.picked ? '#30d158' : 'rgba(235,235,245,0.3)' }} />
                  </span>
                ))}
              </div>
              {v.phase === 'reveal' && isHost && <div className="mt-5 text-center"><IosButton size="medium" kind="gray" tint={AL_TINT} onClick={() => send({ t: 'al', action: { a: 'next' } })}>{t('Next')}</IosButton></div>}
            </motion.div>
          )}

          {/* ---- the vote */}
          {v.phase === 'vote' && (
            <motion.div key="vote" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6">
              <h2 className="text-center text-[26px] font-bold leading-8 tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{v.me === 'culprit' ? t('Point at someone else') : t('Who was not there?')}</h2>
              <p className="mt-1 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('Talk it over, then vote. A tie lets the Culprit go.')}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {v.players.filter((p) => p.id !== me).map((p) => {
                  const on = v.myVote === p.id;
                  return (
                    <motion.button key={p.id} type="button" data-vote={p.id} whileTap={{ scale: 0.96 }} onClick={() => { sfx.vote(); send({ t: 'al', action: { a: 'vote', target: p.id } }); }} className="flex flex-col items-center gap-2 rounded-[18px] p-4" style={{ background: on ? 'rgba(255,90,95,0.18)' : IOS.cell, boxShadow: on ? `0 0 0 2px ${RED} inset` : '0 0 0 0.5px rgba(255,255,255,0.08) inset' }}>
                      <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={52} ring={false} />
                      <span className="max-w-full truncate text-[15px] font-semibold">{p.name}</span>
                      <span className="text-[12px]" style={{ color: p.voted ? '#30d158' : IOS.label3 }}>{p.voted ? t('voted') : t('thinking…')}</span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ---- the verdict */}
          {v.phase === 'gameOver' && v.result && (() => {
            const culprit = v.players.find((p) => p.id === v.result!.culpritId)!;
            const won = (v.me === 'witness') === v.result.witnessesWin;
            return (
              <motion.div key="over" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 pb-6">
                <motion.div initial={{ scale: 0.9, rotate: -4, opacity: 0 }} animate={{ scale: 1, rotate: -2, opacity: 1 }} transition={{ ...SPRING, delay: 0.2 }} className="mx-auto flex max-w-[22rem] flex-col items-center rounded-[22px] p-6 text-center" style={{ background: v.result.witnessesWin ? 'linear-gradient(160deg, #1f3a26, #0b140e)' : 'linear-gradient(160deg, #5a1418, #1f0708)' }}>
                  <div className="text-[13px] font-semibold uppercase tracking-[0.12em]" style={{ color: IOS.label2 }}>{t('The Culprit was')}</div>
                  <div className="mt-3"><Avatar index={culprit.avatar} photo={culprit.photo} frame={culprit.frame} size={72} ring={false} /></div>
                  <div data-culprit className="mt-2 text-[28px] font-bold" style={{ fontFamily: IOS.display }}>{culprit.name}</div>
                  <div className="mt-2 rounded-full px-3 py-1 text-[15px] font-semibold" style={{ background: v.result.witnessesWin ? 'rgba(48,209,88,0.2)' : 'rgba(255,90,95,0.2)', color: v.result.witnessesWin ? '#30d158' : '#ff8a8e' }}>{v.result.witnessesWin ? t('Caught! The witnesses win') : t('Got away! The Culprit wins')}</div>
                  <div className="mt-3 text-[17px] font-semibold">{won ? t('You win') : t('You lose')}</div>
                </motion.div>
                <Group header={t('Votes')}>
                  {[...v.players].sort((a, b) => b.votes - a.votes).map((p) => <Row key={p.id} icon={<Avatar index={p.avatar} photo={p.photo} size={29} ring={false} />} iconBg="transparent" title={<>{p.name}{p.culprit ? ' 🕵️' : ''}</>} value={`${p.votes}`} />)}
                </Group>
                {v.recap && (
                  <Group header={t('The answers')}>
                    {v.recap.map((r, k) => (
                      <div key={k} className="ios-row px-4 py-3" style={k ? { boxShadow: `inset 0 0.5px 0 ${IOS.sep}` } : undefined}>
                        <div className="text-[15px] font-semibold">{r.q}</div>
                        <div className="text-[13px]" style={{ color: '#30d158' }}>✓ {r.options[r.correct]}</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">{v.players.map((p) => { const pk = r.picks[p.id]; return <span key={p.id} className="rounded-full px-2 py-[2px] text-[12px]" style={{ background: IOS.fill2, color: pk === r.correct ? IOS.label : pk === undefined ? IOS.label3 : '#ff8a8e' }}>{p.name}: {pk === undefined ? '—' : OPT[pk]}</span>; })}</div>
                      </div>
                    ))}
                  </Group>
                )}
                {v.text && <div className="mt-8"><Paper title={v.title}>{v.text}</Paper></div>}
                <div className="mt-8 grid gap-3">
                  {isHost ? <IosButton id="al-again" tint={AL_TINT} ink={INK} onClick={() => send({ t: 'playAgain' })}>{t('Play again')}</IosButton> : <div className="text-center text-[15px]" style={{ color: IOS.label2 }}>{t('The host can start another game.')}</div>}
                  <IosButton kind="gray" tint={AL_TINT} onClick={leave}>{t('Leave room')}</IosButton>
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </IosPage>
      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirm(false)}>
            <motion.div initial={{ scale: 1.1, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING} className="w-[270px] overflow-hidden rounded-[14px] text-center" style={{ background: 'rgba(30,30,32,0.92)', backdropFilter: 'blur(30px)' }} onClick={(e) => e.stopPropagation()}>
              <div className="px-4 pb-4 pt-5"><div className="text-[17px] font-semibold">{t('Leave the room?')}</div></div>
              <div className="grid grid-cols-2 text-[17px]" style={{ boxShadow: `inset 0 0.5px 0 ${IOS.sep}` }}>
                <button type="button" className="h-11" style={{ color: AL_TINT }} onClick={() => setConfirm(false)}>{t('Stay')}</button>
                <button type="button" className="h-11 font-semibold" style={{ color: RED, boxShadow: `inset 0.5px 0 0 ${IOS.sep}` }} onClick={leave}>{t('Leave')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ================================================================ solo Daily: Saksi Harian
export function AlibiDaily() {
  usePrefs();
  const today = todayKey();
  const [d] = useState(() => dailyWitness(today));
  const done = getPrefs().alibi?.daily?.[today];
  const [stage, setStage] = useState<'read' | 'ask' | 'done'>(done ? 'done' : 'read');
  const [k, setK] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [left, setLeft] = useState(45);
  const t0 = useRef(Date.now());
  useEffect(() => {
    if (stage !== 'read') return;
    const id = setInterval(() => setLeft((x) => { if (x <= 1) { clearInterval(id); setStage('ask'); return 0; } return x - 1; }), 1000);
    return () => clearInterval(id);
  }, [stage]);
  const score = answers.filter((a, i) => a === d.questions[i].correct).length;
  const pick = (o: number) => {
    const all = [...answers, o];
    setAnswers(all);
    o === d.questions[k].correct ? sfx.match() : sfx.nomatch();
    if (all.length >= d.questions.length) {
      const sc = all.filter((a, i) => a === d.questions[i].correct).length;
      const p = getPrefs();
      setPrefs({ alibi: { daily: { ...(p.alibi?.daily ?? {}), [today]: { score: sc, of: all.length, ms: Date.now() - t0.current } } }, coins: wallet().coins + 20 + sc * 5 });
      setTimeout(() => toast(t('+{n} Stardust', { n: 20 + sc * 5 }), 'success'), 600);
      setTimeout(() => setStage('done'), 700);
    } else setTimeout(() => setK((x) => x + 1), 450);
  };
  const share = async () => {
    const sq = d.questions.map((q, i) => (answers[i] === q.correct ? '🟨' : '⬛')).join('');
    const text = `Alibi · ${t('Daily Witness')} ${today.slice(8, 10)}/${today.slice(5, 7)}\n${sq}\n${score}/${d.questions.length} · Nightfalls`;
    try { await navigator.clipboard.writeText(text); toast(t('Copied!'), 'success'); } catch { toast(text, 'info'); }
  };
  const q = d.questions[k];
  return (
    <div className="ios relative min-h-[100dvh] overflow-hidden" style={{ background: SKY, color: IOS.label, fontFamily: IOS.font }}>
      <IosPage>
        <NavBar back="/alibi" backLabel="Alibi" tint={AL_TINT} title={t('Daily Witness')} />
        {stage === 'read' && (
          <div className="mt-3">
            <div className="mb-4"><Clock until={Date.now() + left * 1000} total={45} /></div>
            <Paper title={d.story.title}>{d.story.text}</Paper>
            <IosButton id="al-daily-ready" className="mt-6 w-full" tint={AL_TINT} ink={INK} onClick={() => setStage('ask')}>{t('I remember it')}</IosButton>
          </div>
        )}
        {stage === 'ask' && q && (
          <AnimatePresence mode="wait">
            <motion.div key={k} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.3 }} className="mt-6">
              <div className="text-center text-[13px] font-semibold uppercase tracking-[0.08em]" style={{ color: AL_TINT }}>{t('Question {n} of {m}', { n: k + 1, m: d.questions.length })}</div>
              <h2 className="mt-2 text-center text-[26px] font-bold leading-8 tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{q.q}</h2>
              <div className="mt-6 grid gap-3">
                {q.options.map((o, i) => {
                  const chosen = answers[k];
                  const shown = chosen !== undefined;
                  return (
                    <motion.button key={i} type="button" data-opt={i} disabled={shown} whileTap={{ scale: 0.98 }} onClick={() => pick(i)} className="flex min-h-[56px] items-center gap-3 rounded-[16px] px-4 py-3 text-left" style={{ background: shown && i === q.correct ? 'rgba(48,209,88,0.18)' : shown && i === chosen ? 'rgba(255,90,95,0.18)' : IOS.cell }}>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] font-bold" style={{ background: IOS.fill }}>{OPT[i]}</span>
                      <span className="text-[17px] leading-[22px]">{o}</span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
        {stage === 'done' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="mt-10 text-center">
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em]" style={{ color: AL_TINT }}>{t('Your memory tonight')}</div>
            <div data-al-score className="mt-2 text-[64px] font-bold tabular-nums leading-none" style={{ fontFamily: IOS.display }}>{answers.length ? score : done?.score}/{d.questions.length}</div>
            {answers.length > 0 && <div className="mt-3 text-[28px] tracking-[0.15em]">{d.questions.map((qq, i) => (answers[i] === qq.correct ? '🟨' : '⬛')).join('')}</div>}
            <p className="mt-3 text-[15px]" style={{ color: IOS.label2 }}>{t('A new night at midnight.')}</p>
            <div className="mt-6 grid gap-3">
              {answers.length > 0 && <IosButton tint={AL_TINT} ink={INK} onClick={share}>{t('Share')}</IosButton>}
              <IosButton kind="gray" tint={AL_TINT} onClick={() => navigate('/alibi')}>{t('Done')}</IosButton>
            </div>
            <div className="mt-8"><Paper title={d.story.title}>{d.story.text}</Paper></div>
          </motion.div>
        )}
      </IosPage>
    </div>
  );
}
