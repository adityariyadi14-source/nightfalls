import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { GamePickerRow } from '../components/GamePicker';
import { InviteSheet } from '../screens/Friends';
import { useFriends } from '../lib/friends';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { passGame } from '../lib/pass';
import { send, useOnline } from '../online/socket';
import { ROUNDS, solve, tryPath, wordScore } from '../../wordgrid/engine';
import type { NcPlayerView, NcView } from '../../wordgrid/multi';
import { NC_FREEZE_MS } from '../../wordgrid/multi';
import { ASH, BLOOD, BONE, BloodTitle, Board, Candle, Countdown, DISPLAY, FRESH, GLOW, Label, MONO, SOFT, SPRING, Scratch, Slab, Wall, codebook, codebookNow, eventPay, num, press, rise, stagger, useBoardSkin, useCount } from './CipherKit';
import { Jumpscare } from './Jumpscare';
import { MiniBoard } from './BoardSets';
import { RARITY, giveFates, itemById, type BoardSkin } from '../lib/cosmetics';
import { noteCipher } from '../lib/cipherStats';

/* ============================================================ Night Cipher with friends
 * One board for the whole room, turned over at the same moment after a short countdown, and one candle for everyone.
 * Words are checked here first (so a miss answers at once) and then by the server, which keeps the scores. The live
 * top three, and your own place, sit at the left of the board on an iPad or a laptop and across the top on a phone.
 * (The room's rules live in src/wordgrid/multi.ts; only its types are imported here, so the word list stays out of
 * this screen's bundle until the game opens.) */

const MIN = 2, MAX = 8;
const leave = () => { send({ t: 'leaveRoom' }); navigate('/cipher'); };

export function CipherRoom() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId ?? '';
  const [low, setLow] = useState(false);
  const nc = room.nc;
  const playing = room.status !== 'lobby' && nc && nc.phase !== 'gameOver';
  const skin = useBoardSkin();
  return (
    <Wall low={!!playing && low} wide={!!nc && room.status !== 'lobby'} skin={skin}>
      <div className="flex items-center justify-between">
        <motion.button type="button" {...press} onClick={() => { sfx.click(); if (!playing || confirm(t('Leave this round? Its score will be lost.'))) leave(); }} className="rounded-[4px] px-3 py-1.5 text-[13px] font-bold uppercase tracking-[0.12em]" style={{ fontFamily: MONO, background: 'rgba(0,0,0,0.55)', color: BONE, boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.18)' }}>← {t('Leave')}</motion.button>
        <span className="text-[12px] font-bold uppercase tracking-[0.3em]" style={{ fontFamily: MONO, color: 'rgba(234,223,200,0.5)' }}>{room.code}</span>
      </div>
      {room.status === 'lobby' || !nc ? <div key="lobby" className="nc-screen"><Lobby /></div>
        : nc.phase === 'gameOver' ? <div key={`end-${nc.startsAt}`} className="nc-screen"><Results view={nc} me={me} isHost={room.hostId === me} /></div>
          : <div key={`play-${nc.startsAt}`} className="nc-screen-zoom"><Play view={nc} me={me} offset={online.clockOffset} onLow={setLow} skin={skin} /></div>}
    </Wall>
  );
}

/* ---------------------------------------------------------------- lobby */

function Lobby() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId;
  const isHost = room.hostId === me;
  const connected = room.players.filter((p) => p.connected).length;
  const secs = room.ncSettings?.seconds ?? 120;
  const mode = room.ncSettings?.mode ?? 'classic';
  const [inviting, setInviting] = useState(false);
  useFriends();
  const link = `${location.origin}${location.pathname}#join-${room.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast(t('Invite link copied'), 'success'); } catch { toast(link, 'info', 6000); } };
  const canStart = isHost && connected >= MIN && connected <= MAX;
  return (
    <motion.div className="mt-4 text-center" data-cipher-lobby>
      <motion.div className="nc-in-zoom nc-d1"><BloodTitle text={t('Night Cipher')} size="clamp(2.2rem, 10vw, 3.2rem)" seed={3} /></motion.div>
      <motion.div className="nc-in nc-d2 relative mx-auto mt-10 max-w-sm">
        {/* the room code, cut into a stone */}
        <div className="rounded-[10px] px-5 pb-4 pt-3" style={{ background: 'linear-gradient(160deg, #3b3134, #17110f)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.07), 0 4px 0 #040203, 0 20px 40px -20px #000' }}>
          <Label>{t('Room code')}</Label>
          <div data-room-code className="mt-1 text-[46px] leading-none tracking-[0.18em]" style={{ fontFamily: DISPLAY, color: BONE, textShadow: '0 -1px 0 #000' }}>{room.code}</div>
          <div className="mt-3 flex items-center justify-center gap-2">
            <Slab ghost className="!py-1.5 text-[13px] font-bold" onClick={copy}>🔗 {t('Copy invite link')}</Slab>
            <span data-invite-friends className="inline-flex"><Slab className="!py-1.5 text-[13px] font-bold" onClick={() => setInviting(true)}>{t('Invite friends')}</Slab></span>
          </div>
          <InviteSheet open={inviting} onClose={() => setInviting(false)} roomCode={room.code} />
        </div>
        <div className="absolute -right-2 -top-4"><GamePickerRow tint={FRESH} square /></div>
      </motion.div>

      <div className="mx-auto mt-8 flex max-w-xl items-baseline justify-between px-1">
        <Label>{t('Players · {n}/{max}', { n: room.players.length, max: MAX })}</Label>
        {connected < MIN && <span className="text-[12px]" style={{ color: 'rgba(234,223,200,0.6)' }}>{t('Waiting for at least one more player.')}</span>}
      </div>
      <motion.div className="nc-in nc-d3 mx-auto mt-3 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: Math.max(4, room.players.length) }, (_, k) => {
          const p = room.players[k];
          return (
            <motion.div key={p ? p.id : `e${k}`} layout initial={{ opacity: 0, scale: 0.7, y: 16 }} animate={{ opacity: p && !p.connected ? 0.5 : 1, scale: 1, y: 0 }} transition={{ ...SPRING, delay: k * 0.05 }} className="relative flex h-[128px] flex-col items-center justify-center rounded-[10px] px-2" style={p ? { background: 'linear-gradient(160deg, #2b2326, #110c0d)', boxShadow: `0 3px 0 #000, inset 0 0 0 1px ${p.id === me ? 'rgba(200,20,31,0.5)' : 'rgba(234,223,200,0.08)'}`, } : { boxShadow: 'inset 0 0 0 1.5px rgba(234,223,200,0.12)', background: 'rgba(0,0,0,0.25)' }}>
              {p ? (
                <>
                  {p.isHost && <span className="absolute left-2 top-2 rounded-[3px] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-[0.1em]" style={{ fontFamily: MONO, color: GLOW, boxShadow: `inset 0 0 0 1.2px ${GLOW}` }}>{t('Host')}</span>}
                  <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={50} ring={false} />
                  <div className="mt-2 w-full truncate text-[15px] uppercase" style={{ fontFamily: DISPLAY, color: BONE, letterSpacing: '0.04em' }}>{p.name}</div>
                  {p.id === me && <div className="text-[11px]" style={{ color: ASH }}>{t('you')}</div>}
                  {isHost && p.id !== me && <button type="button" className="mt-0.5 text-[12px] font-semibold" style={{ color: '#ff6b60' }} onClick={() => send({ t: 'kick', playerId: p.id })}>{t('Remove')}</button>}
                </>
              ) : <span className="nc-pulse text-[30px]" style={{ fontFamily: DISPLAY, color: 'rgba(200,20,31,0.3)' }}>?</span>}
            </motion.div>
          );
        })}
      </motion.div>

      <Label className="mt-8">{t('Mode')}</Label>
      <div className="mx-auto mt-2 grid max-w-sm grid-cols-2 gap-2 text-left">
        {(['classic', 'jumpscare'] as const).map((m) => {
          const on = mode === m;
          return (
            <motion.button key={m} type="button" id={`nc-mode-${m}`} {...(isHost ? press : {})} disabled={!isHost} aria-pressed={on} onClick={() => { if (isHost) { sfx.click(); send({ t: 'updateNcSettings', settings: { mode: m } }); } }}
              className="relative overflow-hidden rounded-[10px] p-3 disabled:cursor-default" style={{ background: on ? 'linear-gradient(160deg, rgba(200,20,31,0.32), rgba(30,3,6,0.95))' : 'linear-gradient(160deg, #2b2326, #110c0d)', boxShadow: `0 3px 0 #000, inset 0 0 0 1px ${on ? 'rgba(255,59,48,0.6)' : 'rgba(234,223,200,0.08)'}`, opacity: !isHost && !on ? 0.5 : 1 }}>
              <div className="text-[18px] uppercase leading-none" style={{ fontFamily: DISPLAY, color: BONE }}>{m === 'classic' ? t('Classic') : t('Jumpscare')}</div>
              <div className="mt-1 text-[11px] leading-snug" style={{ color: ASH }}>{m === 'classic' ? t('Just the race for words.') : t('A wrong word scares you and freezes you for 3 seconds.')}</div>
              {m === 'jumpscare' && <span aria-hidden className="absolute right-2 top-2 text-[16px]">👁️</span>}
            </motion.button>
          );
        })}
      </div>

      <Label className="mt-6">{t('Time on the candle')}</Label>
      <div className="mt-2 flex justify-center gap-2">
        {ROUNDS.map((s) => (
          <motion.button key={s} type="button" {...(isHost ? press : {})} id={`nc-secs-${s}`} disabled={!isHost} onClick={() => { if (isHost) { sfx.click(); send({ t: 'updateNcSettings', settings: { seconds: s } }); } }} className="rounded-[4px] px-4 py-1.5 text-[15px] disabled:cursor-default" style={{ fontFamily: DISPLAY, letterSpacing: '0.06em', background: secs === s ? `linear-gradient(180deg, ${FRESH}, ${BLOOD})` : 'rgba(0,0,0,0.5)', color: secs === s ? '#fff' : BONE, boxShadow: secs === s ? '0 3px 0 #2a0205' : 'inset 0 0 0 1px rgba(234,223,200,0.18)', opacity: !isHost && secs !== s ? 0.5 : 1 }}>{t('{n} min', { n: s / 60 })}</motion.button>
        ))}
      </div>
      <div className="mx-auto mt-7 max-w-sm">
        {isHost ? <Slab id="nc-start" className="w-full text-[22px] uppercase tracking-[0.08em]" disabled={!canStart} onClick={() => { sfx.click(); send({ t: 'startGame' }); }}><span style={{ fontFamily: DISPLAY }}>{t('Light the candle')}</span></Slab>
          : <div className="nc-pulse text-[14px]" style={{ color: 'rgba(234,223,200,0.7)' }}>{t('Waiting for the host to start.')}</div>}
      </div>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- the live top three */

/** The top three and, when you are lower down, your own place. A column on an iPad or a laptop, a row on a phone. */
function Leaders({ players, me, mine, offset = 0 }: { players: NcPlayerView[]; me: string; mine: number; offset?: number }) {
  const shown = players.map((p) => (p.id === me ? { ...p, score: Math.max(p.score, mine) } : p)).sort((a, b) => b.score - a.score || a.rank - b.rank).map((p, i) => ({ ...p, rank: i + 1 }));
  const top = shown.slice(0, 3);
  const self = shown.find((p) => p.id === me);
  const list = self && self.rank > 3 ? [...top, self] : top;
  return (
    <LayoutGroup><div data-cipher-leaders className="flex gap-1.5 md:flex-col md:gap-2">
      <div className="hidden md:block"><Label>{t('Top 3')}</Label></div>
      {list.map((p, k) => {
        const you = p.id === me;
        const crown = p.rank === 1;
        return (
          <motion.div key={p.id} layout transition={SPRING} data-leader={p.rank} className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[8px] px-1.5 py-1.5 md:flex-none md:flex-row md:gap-2.5 md:px-3 md:py-2.5 ${k === 3 ? 'md:mt-2' : ''}`}
            style={{ background: you ? 'linear-gradient(160deg, rgba(200,20,31,0.32), rgba(40,4,8,0.8))' : 'linear-gradient(160deg, rgba(43,35,38,0.92), rgba(14,9,10,0.95))', boxShadow: `0 3px 0 #000, inset 0 0 0 1px ${you ? 'rgba(255,59,48,0.55)' : 'rgba(234,223,200,0.08)'}`, transition: 'background 0.2s' }}>
            <div className="flex items-center gap-1">
              <span className="text-[15px] leading-none md:w-5 md:text-[20px]" style={{ fontFamily: DISPLAY, color: crown ? GLOW : ASH }}>{p.rank}</span>
              <div className="relative">
                <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={28} ring={false} />
                {crown && <span aria-hidden className="absolute -right-1 -top-1.5 h-2.5 w-2.5 rounded-full" style={{ background: FRESH, boxShadow: `0 0 8px ${GLOW}` }} />}
              </div>
            </div>
            <div className="min-w-0 max-w-full text-center md:flex-1 md:text-left">
              <div className="truncate text-[11px] font-bold uppercase md:text-[13px]" style={{ fontFamily: MONO, color: you ? '#ffd7d0' : BONE }}>{you ? t('You') : p.name}</div>
              {(p.frozenUntil ?? 0) > Date.now() + offset && <span className="nc-pulse absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-[3px] px-1 text-[9px] font-black uppercase md:left-auto md:right-2 md:top-1 md:translate-x-0" style={{ fontFamily: MONO, background: '#c8141f', color: '#fff' }}>{t('Frozen')}</span>}
              <div className="hidden text-[11px] md:block" style={{ color: ASH }}>{t('{n} words', { n: p.words })}</div>
            </div>
            <motion.div key={p.score} initial={p.score ? { scale: 1.3 } : false} animate={{ scale: 1 }} transition={SPRING} className="text-[15px] leading-none tabular-nums md:text-[22px]" style={{ fontFamily: DISPLAY, color: you ? '#fff' : '#ff6b60' }}>{num(p.score)}</motion.div>
          </motion.div>
        );
      })}
    </div></LayoutGroup>
  );
}

/* ---------------------------------------------------------------- the round */

function Play({ view, me, offset, onLow, skin }: { view: NcView; me: string; offset: number; onLow: (low: boolean) => void; skin?: BoardSkin }) {
  const [book, setBook] = useState(codebookNow);
  useEffect(() => { if (!book) void codebook().then(setBook); }, []);
  const [now, setNow] = useState(() => Date.now() + offset);
  const counting = view.phase === 'count' || now < view.startsAt;
  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => setNow(Date.now() + offset), 200);
    return () => clearInterval(id);
  }, [counting, offset]);
  const mineView = view.players.find((p) => p.id === me);
  // words found on this device this round, added to what the server already counted
  const [local, setLocal] = useState<string[]>([]);
  const round = useRef(view.startsAt);
  if (round.current !== view.startsAt) { round.current = view.startsAt; if (local.length) setLocal([]); }
  const found = useMemo(() => [...new Set([...local, ...(mineView?.found ?? [])])], [local, mineView?.found]);
  const foundSet = useMemo(() => new Set(found), [found]);
  const score = found.reduce((a, w) => a + wordScore(w.length), 0);
  const shownScore = useCount(score, 450);
  /* jumpscare mode: a word that isn't in the codebook scares you and freezes you (this device's clock) */
  const [frozen, setFrozen] = useState(0);
  const [, rerender] = useState(0);
  const serverFrozen = (mineView?.frozenUntil ?? 0) - offset;
  const freezeEnd = Math.max(frozen, serverFrozen);
  const isFrozen = freezeEnd > Date.now();
  const onTry = (p: number[]) => {
    const r = tryPath(view.board, p, book?.set ?? new Set(), foundSet);
    if (r.ok) { setLocal((f) => [r.word, ...f]); send({ t: 'nc', action: { a: 'word', path: p } }); }
    else if (r.why === 'unknown' && view.mode === 'jumpscare' && !isFrozen) { setFrozen(Date.now() + NC_FREEZE_MS); send({ t: 'nc', action: { a: 'miss' } }); }
    return r;
  };
  const board = counting ? view.board.map(() => '') : view.board;
  return (
    <div className="mt-3 md:grid md:grid-cols-[240px_minmax(0,1fr)] md:items-start md:gap-8" data-cipher-room-round>
      <div className="md:sticky md:top-4 md:pt-12"><Leaders players={view.players} me={me} mine={score} offset={offset} /></div>
      <div className="mx-auto w-full max-w-[460px]">
        <div className="mt-3 flex items-end justify-between md:mt-0">
          <div>
            <Label>{t('Your points')}</Label>
            <div className="mt-1 text-[40px] leading-none tabular-nums" style={{ fontFamily: DISPLAY, color: FRESH, textShadow: `0 2px 0 ${BLOOD}` }} data-cipher-score>{num(shownScore)}</div>
          </div>
          {counting ? <span className="text-[13px] font-bold uppercase tracking-[0.2em]" style={{ fontFamily: MONO, color: ASH }}>{t('Get ready')}</span>
            : <Candle ends={view.endsAt} secs={view.seconds} offset={offset} onLow={onLow} />}
        </div>
        <div className="relative mt-1">
          <Board board={board} onTry={onTry} faceDown={counting} disabled={!book || isFrozen} skin={skin} />
          {counting && <Countdown until={view.startsAt} offset={offset} />}
          {isFrozen && <Jumpscare key={freezeEnd} until={freezeEnd} onDone={() => { setFrozen(0); rerender((n) => n + 1); }} />}
        </div>
        <div className="mt-3 text-[12px]" style={{ color: 'rgba(234,223,200,0.6)', fontFamily: MONO }}>{t('{n} words found', { n: found.length })}</div>
        <div className="mt-2 flex flex-wrap gap-1.5" data-cipher-found>{found.map((w) => <Scratch key={w} w={w} />)}</div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- the end */

function Results({ view, me, isHost }: { view: NcView; me: string; isHost: boolean }) {
  const [book, setBook] = useState(codebookNow);
  useEffect(() => { if (!book) void codebook().then(setBook); }, []);
  const mine = view.players.find((p) => p.id === me);
  const won = mine?.rank === 1 && view.players.length > 1 && (mine?.score ?? 0) > 0;
  // the battle pass counts the round once
  const paid = useRef(0);
  useEffect(() => {
    if (paid.current === view.startsAt) return;
    paid.current = view.startsAt;
    passGame({ won, game: 'cipher', online: true });
    giveFates('blood', 1);
    eventPay();
    noteCipher({ room: 1, roomWins: won ? 1 : 0, words: mine?.found?.length ?? 0, scares: view.mode === 'jumpscare' ? mine?.scares ?? 0 : 0 }, mine?.score ?? 0);
    setTimeout(() => toast(t('+{n} Shards of Blood', { n: 1 }), 'success'), 1500);
    won ? sfx.jackpot() : sfx.success();
  }, [view.startsAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => (book ? solve(view.board, book.trie) : []), [book, view.board]);
  const missed = all.filter((w) => !(mine?.found ?? []).includes(w)).slice(0, 12);
  const [open, setOpen] = useState<string | null>(me);
  const winner = view.players[0];
  // the winner's board set, shown off under the title
  const online = useOnline();
  const winSet = itemById(online.room?.players.find((p) => p.id === winner?.id)?.board);
  return (
    <div className="mx-auto mt-5 max-w-xl text-center" data-cipher-room-result>
      <Label>{t('The candle went out')}</Label>
      <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.1 }} className="mt-2"><BloodTitle text={won ? t('You win') : t('{name} wins', { name: winner?.name ?? '' })} size="clamp(2.4rem, 11vw, 3.6rem)" seed={view.startsAt % 89} /></motion.div>
      {winSet?.board && (
        <div className="nc-in-pop nc-d5 mx-auto mt-10 flex max-w-xs items-center gap-3 rounded-[12px] p-2.5 text-left" style={{ background: 'rgba(0,0,0,0.45)', boxShadow: `inset 0 0 0 1px ${winSet.board.rim}55, 0 0 40px -10px ${winSet.board.glow}` }}>
          <MiniBoard def={winSet} size={64} />
          <div className="min-w-0">
            <Label>{t('Winning board')}</Label>
            <div className="truncate text-[18px] uppercase leading-tight" style={{ fontFamily: DISPLAY, color: BONE }}>{t(winSet.name)}</div>
            <div className="text-[11px] uppercase tracking-[0.12em]" style={{ fontFamily: MONO, color: winSet.board.glow }}>{t(RARITY[winSet.rarity].name)}</div>
          </div>
        </div>
      )}
      <motion.div className="mt-10 grid gap-2 text-left">
        {view.players.map((p, idx) => {
          const you = p.id === me;
          const isOpen = open === p.id;
          return (
            <motion.button key={p.id} type="button" layout whileTap={{ scale: 0.98 }} onClick={() => setOpen(isOpen ? null : p.id)} className="nc-in-slide rounded-[10px] px-3 py-2.5 text-left" style={{ animationDelay: `${350 + idx * 90}ms`, background: you ? 'linear-gradient(160deg, rgba(200,20,31,0.28), rgba(30,3,6,0.9))' : 'linear-gradient(160deg, rgba(43,35,38,0.92), rgba(14,9,10,0.95))', boxShadow: `0 3px 0 #000, inset 0 0 0 1px ${you ? 'rgba(255,59,48,0.5)' : 'rgba(234,223,200,0.08)'}` }}>
              <div className="flex items-center gap-3">
                <span className="w-6 text-center text-[24px] leading-none" style={{ fontFamily: DISPLAY, color: p.rank === 1 ? GLOW : ASH }}>{p.rank}</span>
                <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={38} ring={false} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] uppercase" style={{ fontFamily: DISPLAY, color: BONE, letterSpacing: '0.04em' }}>{p.name}{you ? ` · ${t('you')}` : ''}</div>
                  <div className="text-[11px]" style={{ color: ASH }}>{t('{n} words', { n: p.words })}{view.mode === 'jumpscare' && p.scares ? ` · ${t('scared {n}×', { n: p.scares })}` : ''}{p.found?.length ? ` · ${t('longest')}: ${p.found.reduce((a, w) => (w.length > a.length ? w : a), '').toUpperCase()}` : ''}</div>
                </div>
                <span className="text-[26px] leading-none tabular-nums" style={{ fontFamily: DISPLAY, color: '#ff6b60' }}>{num(p.score)}</span>
              </div>
              <AnimatePresence initial={false}>
                {isOpen && !!p.found?.length && (
                  <motion.div key="words" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }} style={{ overflow: 'hidden' }}>
                    <div className="flex flex-wrap gap-1.5 pt-2.5">{[...p.found].sort((a, b) => b.length - a.length).map((w, i) => <Scratch key={w} w={w} delay={i * 25} />)}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </motion.div>
      {missed.length > 0 && (
        <div className="mt-5 rounded-[10px] p-3 text-left" style={{ background: 'rgba(0,0,0,0.45)', boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.1)' }}>
          <Label>{t('Words you missed')}</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">{missed.map((w) => <Scratch key={w} w={w} dim />)}</div>
        </div>
      )}
      <div className="mx-auto mt-6 max-w-sm">
        {isHost ? <Slab id="nc-again" className="w-full text-[20px] uppercase tracking-[0.06em]" onClick={() => { sfx.click(); send({ t: 'playAgain' }); }}><span style={{ fontFamily: DISPLAY }}>{t('Play again')}</span></Slab>
          : <div className="text-[14px]" style={{ color: 'rgba(234,223,200,0.7)' }}>{t('The host can start another game.')}</div>}
      </div>
    </div>
  );
}
