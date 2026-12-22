import { useEffect, useMemo, useState } from 'react';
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
import { ASH, BLOOD, BONE, BloodTitle, Board, Candle, DISPLAY, FRESH, Label, MONO, Mark, Scratch, Slab, Wall, codebook, codebookNow, num } from './CipherKit';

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

type Game = { daily: boolean; board: string[]; all: string[]; ends: number; secs: number };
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
    setGame({ daily, board, all: words, ends: Date.now() + secs * 1000, secs });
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
  const back = () => { sfx.click(); if (game) { if (confirm(t('Leave this round? Its score will be lost.'))) { setGame(null); setLow(false); } } else if (done) setDone(null); else navigate('/'); };
  return (
    <Wall low={!!game && low}>
      <button type="button" data-edge="left" onClick={back} className="rounded-[4px] px-3 py-1.5 text-[13px] font-bold uppercase tracking-[0.12em]" style={{ fontFamily: MONO, background: 'rgba(0,0,0,0.55)', color: BONE, boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.18)' }}>← {t('Back')}</button>
      {game && book ? <Round g={game} dict={book.set} onEnd={finish} onLow={setLow} />
        : done ? <Result d={done} save={save} onAgain={() => start(false)} onHub={() => setDone(null)} />
          : <Hub save={save} ready={!!book} secs={secs} setSecs={(v) => { setSecs(v); store({ ...load(), round: v }); }} onStart={start} />}
    </Wall>
  );
}

function Hub({ save, ready, secs, setSecs, onStart }: { save: Save; ready: boolean; secs: number; setSecs: (v: number) => void; onStart: (daily: boolean) => void }) {
  const today = save.daily[dayKey()];
  return (
    <div className="mt-4 text-center" data-cipher-hub>
      <div className="flex justify-center"><Mark size={70} /></div>
      <div className="mt-1"><BloodTitle text={t('Night Cipher')} /></div>
      <p className="mx-auto mt-9 max-w-sm text-[14px] leading-relaxed" style={{ color: 'rgba(234,223,200,0.75)' }}>{t('A message was left on the wall, written in blood. Trace its words through neighbouring letters, any direction, diagonals too, before the candle burns out.')}</p>

      <div className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2">
        {[3, 4, 5, 6, 7, 8].map((n) => (
          <div key={n} className="rounded-[8px] px-2 py-2" style={{ background: 'linear-gradient(160deg, #2b2326, #120d0e)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), 0 2px 0 #000' }}>
            <div className="text-[17px] leading-none" style={{ fontFamily: DISPLAY, color: BONE }}>{n === 8 ? '8+' : n} <span className="text-[12px]" style={{ fontFamily: MONO, color: ASH }}>{t('letters')}</span></div>
            <div className="mt-1 text-[12px] font-bold" style={{ fontFamily: MONO, color: '#ff6b60' }}>{num(wordScore(n))}{n === 8 ? '+' : ''}</div>
          </div>
        ))}
      </div>

      <Label className="mt-6">{t('Time on the candle')}</Label>
      <div className="mt-2 flex justify-center gap-2">
        {ROUNDS.map((s) => (
          <button key={s} type="button" data-cipher-time={s} onClick={() => { sfx.click(); setSecs(s); }} className="rounded-[4px] px-4 py-1.5 text-[15px]" style={{ fontFamily: DISPLAY, letterSpacing: '0.06em', background: secs === s ? `linear-gradient(180deg, ${FRESH}, ${BLOOD})` : 'rgba(0,0,0,0.5)', color: secs === s ? '#fff' : BONE, boxShadow: secs === s ? '0 3px 0 #2a0205' : 'inset 0 0 0 1px rgba(234,223,200,0.18)' }}>{t('{n} min', { n: s / 60 })}</button>
        ))}
      </div>

      <div className="mx-auto mt-6 flex max-w-sm flex-col gap-2.5">
        <Slab id="cipher-daily" disabled={!ready} onClick={() => onStart(true)}>
          <span data-cipher-daily className="block text-[22px] uppercase leading-none tracking-[0.06em]" style={{ fontFamily: DISPLAY }}>{ready ? t('Today’s cipher') : t('Opening the codebook…')}</span>
          <span className="mt-1 block text-[11px] font-semibold opacity-80">{today !== undefined ? t('Your best today: {n} points', { n: num(today) }) : t('Same board for everyone today · first round pays Stardust')}</span>
        </Slab>
        <Slab ghost disabled={!ready} onClick={() => onStart(false)}><span data-cipher-practice className="text-[15px] font-bold">{t('Practice: a new board')}</span></Slab>
      </div>
      {save.best > 0 && <div className="mt-4 text-[13px]" style={{ color: 'rgba(234,223,200,0.65)' }}>{t('Best score')}: <span style={{ fontFamily: DISPLAY, color: '#ff6b60', fontSize: 17 }}>{num(save.best)}</span></div>}
      <Together />
    </div>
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
    <div className="relative mx-auto mt-10 max-w-sm rounded-[10px] px-4 pb-4 pt-5 text-left" data-cipher-together style={{ background: 'linear-gradient(160deg, rgba(43,35,38,0.9), rgba(14,9,10,0.95))', boxShadow: '0 18px 40px -18px #000, inset 0 0 0 1px rgba(200,20,31,0.25)' }}>
      <Label>{t('With friends')}</Label>
      <div className="mt-1 text-[22px] uppercase leading-none" style={{ fontFamily: DISPLAY, color: BONE }}>{t('Same wall, same candle')}</div>
      <p className="mt-1.5 text-[13px]" style={{ color: 'rgba(234,223,200,0.65)' }}>{t('Everyone gets the same board at once. Scores show live; the highest when the candle dies wins. 2–8 players.')}</p>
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
          <div className="mt-1 text-[40px] leading-none tabular-nums" style={{ fontFamily: DISPLAY, color: FRESH, textShadow: `0 2px 0 ${BLOOD}` }} data-cipher-score>{num(score)}</div>
        </div>
        <Candle ends={g.ends} secs={g.secs} onOut={() => onEnd(g, live.found, live.score)} onLow={onLow} />
      </div>
      <div className="mt-1"><Board board={g.board} onTry={onTry} /></div>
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
  useEffect(() => { if (d.paid) toast(t('+{n} Stardust for today’s cipher', { n: d.paid }), 'success'); }, []);
  return (
    <div className="mt-6 text-center" data-cipher-result>
      <Label>{t('The candle went out')}</Label>
      <div className="mt-2"><BloodTitle text={num(d.score)} size="clamp(3.4rem, 17vw, 5rem)" seed={d.score % 97} /></div>
      <div className="mt-8 text-[13px]" style={{ color: 'rgba(234,223,200,0.7)' }}>{t('points')}{d.best && <span className="ml-2 rounded-[3px] px-2 py-0.5 text-[11px] font-black uppercase" style={{ background: FRESH, color: '#fff' }}>{t('New best!')}</span>}</div>
      <div className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2">
        {[[num(d.found.length), t('words')], [longest ? longest.toUpperCase() : '—', t('longest')], [num(save.best), t('best score')]].map(([v, l], i) => (
          <div key={i} className="rounded-[8px] px-2 py-2" style={{ background: 'linear-gradient(160deg, #2b2326, #120d0e)', boxShadow: '0 2px 0 #000' }}>
            <div className="truncate text-[20px] leading-tight" style={{ fontFamily: DISPLAY, color: BONE }}>{v}</div>
            <div className="text-[11px]" style={{ color: ASH }}>{l}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 text-[12px]" style={{ color: 'rgba(234,223,200,0.6)' }}>{t('{n} of {m} words on this board', { n: d.found.length, m: d.all.length })}</div>
      {missed.length > 0 && (
        <div className="mx-auto mt-5 max-w-sm rounded-[10px] p-3 text-left" style={{ background: 'rgba(0,0,0,0.45)', boxShadow: 'inset 0 0 0 1px rgba(234,223,200,0.1)' }}>
          <Label>{t('Words you missed')}</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">{missed.map((w) => <Scratch key={w} w={w} dim />)}</div>
        </div>
      )}
      <div className="mx-auto mt-6 flex max-w-sm gap-2">
        <Slab className="flex-1 text-[16px] font-black uppercase tracking-[0.06em]" onClick={onAgain}>{t('Practice again')}</Slab>
        <Slab ghost className="flex-1 text-[15px] font-bold" onClick={() => { sfx.click(); onHub(); }}>{t('Done')}</Slab>
      </div>
    </div>
  );
}
