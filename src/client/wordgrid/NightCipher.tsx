import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { grant } from '../lib/progress';
import { passGame } from '../lib/pass';
import { getPrefs, setPrefs } from '../lib/prefs';
import { ROOMS_AVAILABLE } from '../lib/env';
import { connect, send, useOnline } from '../online/socket';
import { DEFAULT_ROUND, ROUNDS, daySeed, makeBoard, tryPath, wordScore } from '../../wordgrid/engine';
import { ASH, BLOOD, BONE, BloodTitle, Board, Candle, Countdown, DISPLAY, DemoBoard, FRESH, GLOW, Label, MONO, SOFT, SPRING, Scratch, Sheet, Slab, Wall, codebook, codebookNow, num, press, rise, stagger, useCount } from './CipherKit';
import { isCalm } from '../lib/motion';
import { useCalm } from '../lib/motion';

/* ============================================================ Night Cipher (Sandi Malam)
 * A message written in blood on the wall of an empty house: a 5×5 board of stones with letters cut into them.
 * Trace words through neighbouring stones, in any of the eight directions, each stone once per word, before the
 * candle burns out. Longer words score far more.
 *  - Today's cipher: one board for everyone, by date. The first finished round of the day pays Stardust.
 *  - Practice: a new board every time.
 *  - With friends: a room, the same board for everyone at once, scores live (see CipherRoom).
 * Every finished round counts as a game for the battle pass. */

const STORE = 'nf-cipher-v1';
type Save = { best: number; daily: Record<string, number>; plays: number; round?: number };
const load = (): Save => { try { return { best: 0, daily: {}, plays: 0, ...JSON.parse(localStorage.getItem(STORE) ?? '{}') }; } catch { return { best: 0, daily: {}, plays: 0 }; } };
const store = (s: Save) => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* private mode */ } };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Stardust for the day's first round: a tenth of the score, at most 400 */
export const dailyPay = (score: number) => Math.min(400, Math.round(score / 10));

/** `starts`: when the stones turn over, after the countdown */
type Game = { daily: boolean; board: string[]; all: string[]; starts: number; ends: number; secs: number };
/** how long the countdown before a round lasts (none under Reduce motion and the Battery saver) */
const COUNT_MS = 2400;
type Done = { daily: boolean; score: number; found: string[]; all: string[]; best: boolean; paid: number };

export function NightCipher() {
  const [book, setBook] = useState(codebookNow);
  const [game, setGame] = useState<Game | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [save, setSave] = useState(load);
  const [secs, setSecs] = useState<number>(save.round ?? DEFAULT_ROUND);
  const [low, setLow] = useState(false);
  useEffect(() => { if (!book) void codebook().then(setBook); }, []);
  const start = (daily: boolean) => {
    if (!book) return;
    const seed = daily ? daySeed(dayKey()) : (Math.random() * 2 ** 32) >>> 0;
    const { board, words } = makeBoard(seed, book.trie);
    sfx.click();
    setDone(null);
    setLow(false);
    const starts = Date.now() + (isCalm() ? 0 : COUNT_MS);
    setGame({ daily, board, all: words, starts, ends: starts + secs * 1000, secs });
  };
  const finish = (g: Game, found: string[], score: number) => {
    const s = load();
    const today = dayKey();
    let paid = 0;
    if (g.daily && s.daily[today] === undefined) { paid = dailyPay(score); if (paid) grant({ coins: paid }); }
    if (g.daily) s.daily[today] = Math.max(s.daily[today] ?? 0, score);
    const best = score > s.best;
    s.best = Math.max(s.best, score);
    s.plays++;
    s.round = g.secs;
    store(s);
    setSave(s);
    passGame({ won: false });
    sfx.success();
    setGame(null);
    setLow(false);
    setDone({ daily: g.daily, score, found, all: g.all, best, paid });
  };
  const [rules, setRules] = useState(false);
  const back = () => { sfx.click(); if (game) { if (confirm(t('Leave this round? Its score will be lost.'))) { setGame(null); setLow(false); } } else if (done) setDone(null); else navigate('/'); };
  return (
    <Wall low={!!game && low} wide={!game && !done}>
      <div className="flex items-center justify-between">
        <motion.button type="button" {...press} data-edge="left" onClick={back} className="rounded-[4px] px-3 py-1.5 text-[13px] font-bold uppercase tracking-[0.12em]" style={{ fontFamily: MONO, background: 'rgba(0,0,0,0.55)', color: BONE, boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.18)' }}>← {t('Back')}</motion.button>
        <AnimatePresence>{!game && !done && <motion.button key="howto" type="button" {...press} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} data-cipher-howto onClick={() => { sfx.click(); setRules(true); }} className="rounded-[4px] px-3 py-1.5 text-[13px] font-bold uppercase tracking-[0.12em]" style={{ fontFamily: MONO, background: 'rgba(0,0,0,0.55)', color: BONE, boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.18)' }}>? {t('How to play')}</motion.button>}</AnimatePresence>
      </div>
      <HowTo open={rules} onClose={() => setRules(false)} />
      {/* one screen at a time: the title screen leans in towards the wall, the round rises out of it, the result settles */}
      <AnimatePresence mode="wait" initial={false}>
        {game && book ? (
          <motion.div key={`round-${game.starts}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={SOFT}>
            <Round g={game} dict={book.set} onEnd={finish} onLow={setLow} />
          </motion.div>
        ) : done ? (
          <motion.div key="result" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={SOFT}>
            <Result d={done} save={save} onAgain={() => start(false)} onHub={() => setDone(null)} />
          </motion.div>
        ) : (
          <motion.div key="hub" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }}>
            <Hub save={save} ready={!!book} secs={secs} setSecs={(v) => { setSecs(v); store({ ...load(), round: v }); }} onStart={start} />
          </motion.div>
        )}
      </AnimatePresence>
    </Wall>
  );
}

/** the day's cipher number, counted from the first one */
const cipherNo = (day: string) => Math.max(1, Math.round((Date.parse(`${day}T12:00:00`) - Date.parse('2026-12-21T12:00:00')) / 864e5) + 1);

/** how long until the next day's board, ticking each second */
function NextBoard() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const end = new Date(now); end.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0'), mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
  return <span className="tabular-nums">{hh}:{mm}:{ss}</span>;
}

/** the rules, kept out of the way in a sheet */
export function HowTo({ open, onClose }: { open: boolean; onClose: () => void }) {
  const steps: [string, string][] = [
    ['1', t('Drag across neighbouring letters, any of the eight directions, diagonals too. Or tap them one by one.')],
    ['2', t('Each letter once per word, at least 3 letters. Only real Indonesian words count.')],
    ['3', t('Find as many as you can before the candle burns out. Long words are worth far more.')]
  ];
  return (
    <Sheet open={open} onClose={onClose} title={t('How to play')}>
      <div className="mt-4 grid gap-3">
        {steps.map(([n, txt]) => (
          <div key={n} className="flex gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[18px]" style={{ fontFamily: DISPLAY, background: `linear-gradient(180deg, ${FRESH}, ${BLOOD})`, color: '#fff' }}>{n}</span>
            <p className="text-[14px] leading-snug" style={{ color: 'rgba(234,223,200,0.85)' }}>{txt}</p>
          </div>
        ))}
      </div>
      <Label className="mt-6">{t('Points per word')}</Label>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {[3, 4, 5, 6, 7, 8].map((n) => (
          <div key={n} className="flex items-baseline justify-between rounded-[6px] px-2.5 py-2" style={{ background: 'rgba(0,0,0,0.4)', boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.08)' }}>
            <span className="text-[16px] leading-none" style={{ fontFamily: DISPLAY, color: BONE }}>{n === 8 ? '8+' : n}</span>
            <span className="text-[12px] font-bold" style={{ fontFamily: MONO, color: '#ff6b60' }}>{num(wordScore(n))}{n === 8 ? '+' : ''}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[12px]" style={{ color: ASH }}>{t('Today’s cipher is the same board for everyone, and your first round each day pays Stardust. Every round counts for the battle pass.')}</p>
    </Sheet>
  );
}

function Hub({ save, ready, secs, setSecs, onStart }: { save: Save; ready: boolean; secs: number; setSecs: (v: number) => void; onStart: (daily: boolean) => void }) {
  const calm = useCalm();
  const day = dayKey();
  const today = save.daily[day];
  const played = today !== undefined;
  const [together, setTogether] = useState(false);
  const stats: [string, string][] = [
    [t('Best score'), save.best ? num(save.best) : '—'],
    [t('Today'), played ? num(today!) : t('Not yet')],
    [t('Rounds'), num(save.plays)]
  ];
  return (
    <motion.div variants={stagger(0.07)} initial="hide" animate="show" className="mt-2 md:mt-8 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-14" data-cipher-hub>
      {/* the hook: the wall itself, words tracing across it in blood */}
      <motion.div variants={{ hide: { opacity: 0, scale: 0.85, rotateX: 25 }, show: { opacity: 1, scale: 1, rotateX: 0, transition: { type: 'spring', stiffness: 140, damping: 18 } } }} className="mx-auto w-full max-w-[250px] sm:max-w-[300px] md:max-w-[440px]"><DemoBoard calm={calm} /></motion.div>

      <motion.div variants={stagger(0.08, 0.15)} className="relative mt-6 text-center md:mt-0 md:text-left">
        <motion.div variants={rise}><Label>{t('Cipher #{n}', { n: cipherNo(day) })} · {t('Word game')}</Label></motion.div>
        <motion.div variants={{ hide: { opacity: 0, y: -24, scale: 1.15 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 200, damping: 16 } } }} className="mt-2"><BloodTitle text={t('Night Cipher')} size="clamp(3rem, 12vw, 4.8rem)" /></motion.div>
        <motion.p variants={rise} className="mx-auto mt-9 max-w-sm text-[16px] leading-snug md:mx-0" style={{ color: 'rgba(234,223,200,0.85)' }}>{t('One wall. One candle. How many words can you pull out of the blood before the light dies?')}</motion.p>

        {/* what you have on this wall so far */}
        <motion.div variants={rise} className="mx-auto mt-5 grid max-w-sm grid-cols-3 overflow-hidden rounded-[10px] md:mx-0" style={{ background: 'rgba(0,0,0,0.45)', boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.08)' }}>
          {stats.map(([l, v], i) => (
            <div key={l} className="px-2 py-2.5 text-center" style={{ borderLeft: i ? '1px solid rgba(234,223,200,0.08)' : undefined }}>
              <div className="truncate text-[20px] leading-none tabular-nums" style={{ fontFamily: DISPLAY, color: i === 1 && played ? '#ff6b60' : BONE }}>{v}</div>
              <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: ASH }}>{l}</div>
            </div>
          ))}
        </motion.div>

        {/* the main thing to do: today's board */}
        <motion.div variants={rise} className="mx-auto mt-6 max-w-sm md:mx-0">
          <Slab id="cipher-daily" className="w-full !py-4" disabled={!ready} onClick={() => onStart(true)}>
            <span data-cipher-daily className="block text-[28px] uppercase leading-none tracking-[0.05em]" style={{ fontFamily: DISPLAY }}>{!ready ? t('Opening the codebook…') : played ? t('Play today’s cipher again') : t('Play today’s cipher')}</span>
            <span className="mt-1.5 block text-[12px] font-semibold opacity-85">{played ? t('Your best today: {n} points', { n: num(today!) }) : t('Same board for everyone · first round pays Stardust')}</span>
          </Slab>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5" role="group" aria-label={t('Time on the candle')}>
              <span className="mr-0.5 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: ASH }}>{t('Candle')}</span>
              {ROUNDS.map((s) => (
                <motion.button key={s} type="button" {...press} data-cipher-time={s} aria-pressed={secs === s} onClick={() => { sfx.click(); setSecs(s); }} className="relative h-8 rounded-[5px] px-2.5 text-[14px]" style={{ fontFamily: DISPLAY, letterSpacing: '0.04em', background: 'rgba(0,0,0,0.45)', color: secs === s ? '#fff' : ASH, boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.12)' }}>
                  {secs === s && <motion.span layoutId="nc-secs" transition={SPRING} className="absolute inset-0 rounded-[5px]" style={{ background: 'rgba(200,20,31,0.32)', boxShadow: 'inset 0 0 0 1px rgba(255,59,48,0.65)' }} />}
                  <span className="relative">{t('{n} min', { n: s / 60 })}</span>
                </motion.button>
              ))}
            </div>
            <span className="text-[11px]" style={{ fontFamily: MONO, color: ASH }}>{t('New wall in')} <span style={{ color: BONE }}><NextBoard /></span></span>
          </div>
        </motion.div>

        {/* the other two ways in */}
        <motion.div variants={rise} className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-2.5 text-left md:mx-0">
          <ModeCard id="cipher-practice" art="dice" title={t('Practice')} sub={t('A new wall every time')} disabled={!ready} onClick={() => onStart(false)} />
          <ModeCard id="cipher-together" art="candles" title={t('With friends')} sub={t('Same wall, live scores · 2–8')} on={together} onClick={() => { sfx.click(); setTogether((v) => !v); }} />
        </motion.div>
        <AnimatePresence initial={false}>
          {together && (
            <motion.div key="together" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }} style={{ overflow: 'hidden' }}>
              <Together />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

/** a way into the game, with its own small picture */
function ModeCard({ id, art, title, sub, onClick, disabled, on }: { id: string; art: 'dice' | 'candles'; title: string; sub: string; onClick: () => void; disabled?: boolean; on?: boolean }) {
  return (
    <motion.button id={id} type="button" disabled={disabled} onClick={onClick} aria-expanded={art === 'candles' ? !!on : undefined} whileTap={disabled ? undefined : { scale: 0.95 }} whileHover={disabled ? undefined : { y: -3 }} transition={SPRING}
      className="relative overflow-hidden rounded-[12px] p-3 text-left disabled:opacity-45"
      style={{ background: on ? 'linear-gradient(160deg, rgba(200,20,31,0.3), rgba(30,3,6,0.95))' : 'linear-gradient(160deg, #2b2326, #110c0d)', boxShadow: `0 4px 0 #000, inset 0 0 0 1px ${on ? 'rgba(255,59,48,0.55)' : 'rgba(234,223,200,0.08)'}` }}>
      <svg width="46" height="34" viewBox="0 0 46 34" aria-hidden>
        {art === 'dice' ? (
          <g>
            <rect x="2" y="8" width="20" height="20" rx="4" fill="#3b3134" stroke="#000" />
            <text x="12" y="23" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill={BONE}>K</text>
            <g transform="rotate(12 30 13)">
              <rect x="20" y="3" width="20" height="20" rx="4" fill="#4a0710" stroke={FRESH} />
              <text x="30" y="18" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#ffe1da">A</text>
            </g>
          </g>
        ) : (
          <g>
            {[8, 22, 36].map((x, k) => (
              <g key={x}>
                <rect x={x - 3.5} y={14 + (k % 2) * 4} width="7" height={18 - (k % 2) * 4} rx="1.5" fill="#e6dcc8" />
                <path d={`M${x} ${4 + (k % 2) * 4} c3 4 3 7 0 9 c-3 -2 -3 -5 0 -9z`} fill={k === 1 ? GLOW : '#ffb347'} className="nc-flame" style={{ transformOrigin: `${x}px ${13 + (k % 2) * 4}px` }} />
              </g>
            ))}
          </g>
        )}
      </svg>
      <div className="mt-2 text-[20px] uppercase leading-none" style={{ fontFamily: DISPLAY, color: BONE, letterSpacing: '0.03em' }}>{title}</div>
      <div className="mt-1 text-[11px] leading-snug" style={{ color: ASH }}>{sub}</div>
      <motion.span aria-hidden animate={{ rotate: art === 'candles' && on ? 90 : 0 }} transition={SPRING} className="absolute right-3 top-3 text-[14px]" style={{ color: on ? GLOW : 'rgba(234,223,200,0.35)' }}>▸</motion.span>
    </motion.button>
  );
}

/** play with friends: open a room on this phone, or join one with its code */
function Together() {
  const online = useOnline();
  const [nick, setNick] = useState(getPrefs().name || '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'' | 'create' | 'join'>('');
  useEffect(() => { if (ROOMS_AVAILABLE) connect(); }, []);
  useEffect(() => {
    if (!busy || !online.room) return;
    if (busy === 'create' && online.room.gameType !== 'cipher') send({ t: 'setGameType', gameType: 'cipher' });
    navigate('/room');
  }, [busy, online.room?.code]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ROOMS_AVAILABLE) return null;
  const saveNick = () => { if (!getPrefs().name) setPrefs({ name: nick.trim().slice(0, 20), onboarded: true }); };
  const create = () => { if (!nick.trim()) return; saveNick(); sfx.click(); setBusy('create'); send({ t: 'createRoom', isPublic: false }); setTimeout(() => setBusy((b) => (b === 'create' ? '' : b)), 8000); };
  const join = () => { const c = code.trim().toUpperCase(); if (!nick.trim() || c.length < 4) return; saveNick(); sfx.click(); setBusy('join'); send({ t: 'joinRoom', code: c }); setTimeout(() => setBusy((b) => (b === 'join' ? '' : b)), 8000); };
  const field = { background: 'rgba(0,0,0,0.55)', color: BONE, boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.2)' };
  return (
    <div className="relative mx-auto mt-2.5 max-w-sm rounded-[12px] px-4 pb-4 pt-3 text-left md:mx-0" data-cipher-together style={{ background: 'linear-gradient(160deg, rgba(43,35,38,0.9), rgba(14,9,10,0.95))', boxShadow: '0 18px 40px -18px #000, inset 0 0 0 1px rgba(200,20,31,0.25)' }}>
      <p className="text-[12px]" style={{ color: 'rgba(234,223,200,0.65)' }}>{t('Everyone gets the same board at once. Scores show live; the highest when the candle dies wins. 2–8 players.')}</p>
      {!getPrefs().name && <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder={t('Your name')} className="mt-3 h-11 w-full rounded-[6px] px-3 text-[16px] outline-none" style={field} />}
      <Slab id="cipher-create" className="mt-3 w-full text-[16px] font-black uppercase tracking-[0.08em]" disabled={!nick.trim() || !!busy} onClick={create}>{busy === 'create' ? t('Opening…') : t('Create room')}</Slab>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); join(); }}>
        <input id="cipher-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} placeholder={t('Room code')} autoCapitalize="characters" className="h-11 min-w-0 flex-1 rounded-[6px] px-3 font-mono text-[16px] uppercase tracking-[0.2em] outline-none" style={field} />
        <Slab ghost type="submit" className="!py-0 px-5 text-[15px] font-bold" disabled={code.trim().length < 4 || !nick.trim() || !!busy}>{busy === 'join' ? '…' : t('Join')}</Slab>
      </form>
    </div>
  );
}

function Round({ g, dict, onEnd, onLow }: { g: Game; dict: Set<string>; onEnd: (g: Game, found: string[], score: number) => void; onLow: (low: boolean) => void }) {
  const [found, setFound] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const foundSet = useMemo(() => new Set(found), [found]);
  const live = { found, score };
  // the countdown: the stones stay face down until the round starts
  const [counting, setCounting] = useState(() => Date.now() < g.starts);
  useEffect(() => { if (!counting) return; const id = setTimeout(() => { setCounting(false); sfx.whoosh(); }, Math.max(0, g.starts - Date.now())); return () => clearTimeout(id); }, [counting, g.starts]);
  const shown = useCount(score, 450);
  const onTry = (p: number[]) => {
    const r = tryPath(g.board, p, dict, foundSet);
    if (r.ok) { setFound((f) => [r.word, ...f]); setScore((s) => s + r.points); }
    return r;
  };
  return (
    <div className="mt-3" data-cipher-round>
      <div className="flex items-end justify-between">
        <div>
          <Label>{g.daily ? t('Today’s cipher') : t('Practice')}</Label>
          <motion.div key={score} initial={score ? { scale: 1.18 } : false} animate={{ scale: 1 }} transition={SPRING} className="mt-1 origin-left text-[40px] leading-none tabular-nums" style={{ fontFamily: DISPLAY, color: FRESH, textShadow: `0 2px 0 ${BLOOD}` }} data-cipher-score>{num(shown)}</motion.div>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {counting
            ? <motion.span key="ready" exit={{ opacity: 0, y: -8 }} className="pb-2 text-[13px] font-bold uppercase tracking-[0.2em]" style={{ fontFamily: MONO, color: ASH }}>{t('Get ready')}</motion.span>
            : <motion.div key="candle" initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING}><Candle ends={g.ends} secs={g.secs} onOut={() => onEnd(g, live.found, live.score)} onLow={onLow} /></motion.div>}
        </AnimatePresence>
      </div>
      <div className="relative mt-1">
        <Board board={counting ? g.board.map(() => '') : g.board} onTry={onTry} faceDown={counting} />
        {counting && <Countdown until={g.starts} />}
      </div>
      <div className="mt-3 flex items-center justify-between text-[12px]" style={{ color: 'rgba(234,223,200,0.6)', fontFamily: MONO }}>
        <span>{t('{n} words found', { n: found.length })}</span>
        <button type="button" onClick={() => { if (confirm(t('End the round now?'))) onEnd(g, found, score); }} className="underline">{t('End round')}</button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" data-cipher-found>{found.map((w) => <Scratch key={w} w={w} />)}</div>
    </div>
  );
}

function Result({ d, save, onAgain, onHub }: { d: Done; save: Save; onAgain: () => void; onHub: () => void }) {
  const longest = d.found.reduce((a, w) => (w.length > a.length ? w : a), '');
  const missed = d.all.filter((w) => !d.found.includes(w)).slice(0, 12);
  // the score counts up from nothing, then the rest comes in under it
  const score = useCount(d.score, isCalm() ? 0 : 1300, isCalm() ? d.score : 0);
  useEffect(() => { if (d.paid) toast(t('+{n} Stardust for today’s cipher', { n: d.paid }), 'success'); }, []);
  return (
    <motion.div variants={stagger(0.09, 0.2)} initial="hide" animate="show" className="mt-6 text-center" data-cipher-result>
      <motion.div variants={rise}><Label>{t('The candle went out')}</Label></motion.div>
      <motion.div variants={{ hide: { opacity: 0, scale: 0.6 }, show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 220, damping: 15 } } }} className="mt-2"><BloodTitle text={num(score)} size="clamp(3.4rem, 17vw, 5rem)" seed={d.score % 97} /></motion.div>
      <motion.div variants={rise} className="mt-8 flex items-center justify-center gap-2 text-[13px]" style={{ color: 'rgba(234,223,200,0.7)' }}>
        {t('points')}
        {d.best && (
          <motion.span initial={{ scale: 2.6, rotate: -24, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ delay: 1.45, type: 'spring', stiffness: 520, damping: 14 }} onAnimationComplete={() => sfx.gavel()}
            className="inline-block rounded-[3px] px-2 py-0.5 text-[12px] font-black uppercase" style={{ background: FRESH, color: '#fff', boxShadow: `0 0 18px ${GLOW}` }}>{t('New best!')}</motion.span>
        )}
      </motion.div>
      <motion.div variants={stagger(0.08)} className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2">
        {[[num(d.found.length), t('words')], [longest ? longest.toUpperCase() : '—', t('longest')], [num(save.best), t('best score')]].map(([v, l], i) => (
          <motion.div key={i} variants={{ hide: { opacity: 0, y: 24, rotateX: -60 }, show: { opacity: 1, y: 0, rotateX: 0, transition: SPRING } }} className="rounded-[8px] px-2 py-2" style={{ background: 'linear-gradient(160deg, #2b2326, #120d0e)', boxShadow: '0 2px 0 #000' }}>
            <div className="truncate text-[20px] leading-tight" style={{ fontFamily: DISPLAY, color: BONE }}>{v}</div>
            <div className="text-[11px]" style={{ color: ASH }}>{l}</div>
          </motion.div>
        ))}
      </motion.div>
      <motion.div variants={rise} className="mt-2 text-[12px]" style={{ color: 'rgba(234,223,200,0.6)' }}>{t('{n} of {m} words on this board', { n: d.found.length, m: d.all.length })}</motion.div>
      {missed.length > 0 && (
        <motion.div variants={rise} className="mx-auto mt-5 max-w-sm rounded-[10px] p-3 text-left" style={{ background: 'rgba(0,0,0,0.45)', boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.1)' }}>
          <Label>{t('Words you missed')}</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">{missed.map((w, i) => <Scratch key={w} w={w} dim delay={900 + i * 50} />)}</div>
        </motion.div>
      )}
      <motion.div variants={rise} className="mx-auto mt-6 flex max-w-sm gap-2">
        <Slab className="flex-1 text-[16px] font-black uppercase tracking-[0.06em]" onClick={onAgain}>{t('Practice again')}</Slab>
        <Slab ghost className="flex-1 text-[15px] font-bold" onClick={() => { sfx.click(); onHub(); }}>{t('Done')}</Slab>
      </motion.div>
    </motion.div>
  );
}
