import { useEffect, useMemo, useRef, useState } from 'react';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { grant } from '../lib/progress';
import { passGame } from '../lib/pass';
import { DEFAULT_ROUND, ROUNDS, SIZE, buildTrie, daySeed, makeBoard, tryPath, wordScore, type Trie } from '../../wordgrid/engine';

/* ============================================================ Night Cipher (Sandi Malam)
 * A coded message on the case desk: a 5×5 board of typewriter keys. Trace words through neighbouring keys, in any
 * of the eight directions, each key once per word, before the clock runs out. Longer words score far more.
 *  - Today's cipher: one board for everyone, by date. The first finished round of the day pays Stardust.
 *  - Practice: a new board every time.
 * Every finished round counts as a game for the battle pass. */

const INK = '#efe6d2', LAMP = '#f2c46b', THREAD = '#d01f1f';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const STORE = 'nf-cipher-v1';
type Save = { best: number; daily: Record<string, number>; plays: number; round?: number };
const load = (): Save => { try { return { best: 0, daily: {}, plays: 0, ...JSON.parse(localStorage.getItem(STORE) ?? '{}') }; } catch { return { best: 0, daily: {}, plays: 0 }; } };
const store = (s: Save) => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* private mode */ } };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const num = (n: number) => n.toLocaleString('id-ID');
/** Stardust for the day's first round: a tenth of the score, at most 400 */
export const dailyPay = (score: number) => Math.min(400, Math.round(score / 10));

/* the word list is big, so it loads only when the game opens, and only once */
let dict: { set: Set<string>; trie: Trie } | null = null;
async function codebook() {
  if (dict) return dict;
  const { WORDS } = await import('../../wordgrid/words');
  const list = WORDS.split('\n');
  dict = { set: new Set(list), trie: buildTrie(list) };
  return dict;
}

type Game = { daily: boolean; board: string[]; all: string[]; ends: number; secs: number };
type Done = { daily: boolean; score: number; found: string[]; all: string[]; best: boolean; paid: number };

export function NightCipher() {
  const [book, setBook] = useState(dict);
  const [game, setGame] = useState<Game | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [save, setSave] = useState(load);
  const [secs, setSecs] = useState<number>(save.round ?? DEFAULT_ROUND);
  useEffect(() => { if (!book) void codebook().then(setBook); }, []);
  const start = (daily: boolean) => {
    if (!book) return;
    const seed = daily ? daySeed(dayKey()) : (Math.random() * 2 ** 32) >>> 0;
    const { board, words } = makeBoard(seed, book.trie);
    sfx.click();
    setDone(null);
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
    setDone({ daily: g.daily, score, found, all: g.all, best, paid });
  };
  return (
    <div className="relative min-h-full overflow-hidden pb-16 text-[#efe6d2]" style={{ background: 'radial-gradient(70% 45% at 50% 0%, rgba(242,196,107,0.22), transparent 70%), radial-gradient(90% 60% at 50% 110%, rgba(208,31,31,0.12), transparent 70%), linear-gradient(180deg, #16100b, #0a0706)' }}>
      <div className="relative z-10 mx-auto max-w-xl px-4 pt-10">
        <button type="button" data-edge="left" onClick={() => { sfx.click(); if (game) { if (confirm(t('Leave this round? Its score will be lost.'))) setGame(null); } else navigate('/'); }} className="rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[13px]">← {t('Back')}</button>
        {game && book ? <Round g={game} dict={book.set} onEnd={finish} />
          : done ? <Result d={done} save={save} onAgain={() => start(false)} onHub={() => setDone(null)} />
            : <Hub save={save} ready={!!book} secs={secs} setSecs={(v) => { setSecs(v); store({ ...load(), round: v }); }} onStart={start} />}
      </div>
    </div>
  );
}

/** the game's mark: three keys joined by a red thread */
function Mark({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" aria-hidden>
      <path d="M18 22 L36 40 L54 26" fill="none" stroke={THREAD} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {[[18, 22, 'S'], [36, 40, 'A'], [54, 26, 'N']].map(([x, y, l]) => (
        <g key={l as string} transform={`translate(${x} ${y})`}>
          <circle r="11" fill="#2a201a" />
          <circle r="9" fill={INK} stroke="#8a7a5e" strokeWidth="1" />
          <text y="3.6" textAnchor="middle" fontFamily={MONO} fontWeight="800" fontSize="10" fill="#1a120c">{l}</text>
        </g>
      ))}
    </svg>
  );
}

function Hub({ save, ready, secs, setSecs, onStart }: { save: Save; ready: boolean; secs: number; setSecs: (v: number) => void; onStart: (daily: boolean) => void }) {
  const today = save.daily[dayKey()];
  return (
    <div className="mt-6 text-center" data-cipher-hub>
      <div className="flex justify-center"><Mark /></div>
      <div className="mt-2 text-[11px] font-bold uppercase tracking-[0.45em]" style={{ color: LAMP }}>{t('Solo · words')}</div>
      <h1 className="title mt-1 text-[clamp(2.6rem,12vw,3.6rem)] leading-none">{t('Night Cipher')}</h1>
      <p className="mx-auto mt-3 max-w-sm text-[14px] text-white/75">{t('A coded note was left on the desk. Trace words through neighbouring letters, in any direction, diagonals too. Each letter once per word.')}</p>

      <div className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2 text-[12px]">
        {[3, 4, 5, 6, 7, 8].map((n) => (
          <div key={n} className="rounded-[12px] border border-white/10 bg-black/30 px-2 py-1.5">
            <div className="font-bold" style={{ fontFamily: MONO }}>{n === 8 ? '8+' : n} {t('letters')}</div>
            <div style={{ color: LAMP }}>{num(wordScore(n))}{n === 8 ? '+' : ''} {t('points')}</div>
          </div>
        ))}
      </div>

      <div className="mt-5 text-[11px] font-bold uppercase tracking-[0.3em] text-white/60">{t('Time on the clock')}</div>
      <div className="mt-2 flex justify-center gap-2">
        {ROUNDS.map((s) => (
          <button key={s} type="button" data-cipher-time={s} onClick={() => { sfx.click(); setSecs(s); }} className="rounded-full border px-4 py-1.5 text-[14px] font-bold" style={{ borderColor: secs === s ? LAMP : 'rgba(255,255,255,0.15)', background: secs === s ? 'rgba(242,196,107,0.18)' : 'rgba(0,0,0,0.3)', color: secs === s ? LAMP : INK }}>{t('{n} min', { n: s / 60 })}</button>
        ))}
      </div>

      <div className="mx-auto mt-6 flex max-w-sm flex-col gap-2">
        <button type="button" data-cipher-daily disabled={!ready} onClick={() => onStart(true)} className="rounded-[16px] py-3.5 text-[17px] font-black text-[#1a120c] disabled:opacity-50" style={{ background: `linear-gradient(90deg, ${LAMP}, #ffd98a)` }}>
          {ready ? t('Today’s cipher') : t('Opening the codebook…')}
          <div className="text-[11px] font-semibold opacity-75">{today !== undefined ? t('Your best today: {n} points', { n: num(today) }) : t('Same board for everyone today · first round pays Stardust')}</div>
        </button>
        <button type="button" data-cipher-practice disabled={!ready} onClick={() => onStart(false)} className="rounded-[16px] border border-white/20 bg-black/35 py-3 text-[15px] font-bold disabled:opacity-50">{t('Practice: a new board')}</button>
      </div>
      {save.best > 0 && <div className="mt-4 text-[13px] text-white/65">{t('Best score')}: <span className="font-bold" style={{ color: LAMP }}>{num(save.best)}</span></div>}
    </div>
  );
}

/** the clock, ticking on its own so the board is not redrawn every second */
function Clock({ ends, secs, onOut }: { ends: number; secs: number; onOut: () => void }) {
  const [now, setNow] = useState(Date.now());
  const out = useRef(onOut);
  out.current = onOut;
  useEffect(() => {
    const id = setInterval(() => { const n = Date.now(); setNow(n); if (n >= ends) { clearInterval(id); out.current(); } }, 250);
    return () => clearInterval(id);
  }, [ends]);
  const left = Math.max(0, Math.ceil((ends - now) / 1000));
  const low = left <= 10;
  return (
    <div className="flex items-center gap-2" data-cipher-clock={left}>
      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${(left / secs) * 100}%`, background: low ? THREAD : LAMP, transition: 'width 0.25s linear' }} /></div>
      <span className="w-12 text-right text-[18px] font-bold tabular-nums" style={{ fontFamily: MONO, color: low ? '#ff6961' : INK }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
    </div>
  );
}

type Flash = { kind: 'ok' | 'found' | 'bad'; text: string; at: number } | null;

function Round({ g, dict, onEnd }: { g: Game; dict: Set<string>; onEnd: (g: Game, found: string[], score: number) => void }) {
  const [path, setPath] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<Flash>(null);
  const [flashPath, setFlashPath] = useState<{ cells: number[]; kind: 'ok' | 'found' | 'bad' } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const down = useRef(false);
  const foundSet = useMemo(() => new Set(found), [found]);
  const live = useRef({ found, score, foundSet });
  live.current = { found, score, foundSet };

  // the path lives in a ref too: the touch listeners below are attached once and must see the latest path
  const pathRef = useRef<number[]>([]);
  const setP = (p: number[]) => { pathRef.current = p; setPath(p); };
  const moved = useRef(false);
  /* Two ways to spell a word: drag a finger across the keys, or tap them one by one (a key that was touched and
   * let go without moving starts tapping); tapping the last key again, or Send, submits. */
  const [tapping, setTapping] = useState(false);
  const tapRef = useRef(false);
  const setTap = (v: boolean) => { tapRef.current = v; setTapping(v); };

  /** the key under a point; while dragging only near its middle, so diagonals are easy to draw */
  const cellAt = (x: number, y: number, loose = false): number | null => {
    const el = boardRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cw = r.width / SIZE, ch = r.height / SIZE;
    const c = Math.floor((x - r.left) / cw), row = Math.floor((y - r.top) / ch);
    if (c < 0 || c >= SIZE || row < 0 || row >= SIZE) return null;
    const dx = x - (r.left + (c + 0.5) * cw), dy = y - (r.top + (row + 0.5) * ch);
    return loose || Math.hypot(dx, dy) <= cw * 0.42 ? row * SIZE + c : null;
  };
  const near = (a: number, b: number) => Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) <= 1 && Math.abs((a % SIZE) - (b % SIZE)) <= 1;
  /** the path with key `i` added (or the last key taken back when `i` is the one before it) */
  const grow = (p: number[], i: number): number[] => {
    if (!p.length) return [i];
    const last = p[p.length - 1];
    if (i === last) return p;
    if (p.length >= 2 && i === p[p.length - 2]) return p.slice(0, -1);
    if (p.includes(i) || !near(last, i)) return p;
    sfx.type();
    return [...p, i];
  };
  const submit = (p = pathRef.current) => {
    down.current = false;
    setTap(false);
    setP([]);
    if (p.length < 1) return;
    const r = tryPath(g.board, p, dict, live.current.foundSet);
    const at = Date.now();
    if (r.ok) {
      setFound((f) => [r.word, ...f]);
      setScore((s) => s + r.points);
      setFlash({ kind: 'ok', text: `${r.word.toUpperCase()} +${num(r.points)}`, at });
      setFlashPath({ cells: p, kind: 'ok' });
      r.word.length >= 6 ? sfx.jackpot() : sfx.match();
    } else if (p.length >= 2) {
      setFlash({ kind: r.why === 'found' ? 'found' : 'bad', text: r.why === 'found' ? t('{w}: already found', { w: r.word.toUpperCase() }) : r.why === 'short' ? t('At least 3 letters') : t('{w}: not in the codebook', { w: r.word.toUpperCase() }), at });
      setFlashPath({ cells: p, kind: r.why === 'found' ? 'found' : 'bad' });
      sfx.nomatch();
    }
  };
  const press = (x: number, y: number) => {
    const i = cellAt(x, y, true);
    if (i === null) return;
    moved.current = false;
    const p = pathRef.current;
    if (tapRef.current && p.length) {
      if (i === p[p.length - 1]) { if (p.length >= 3) submit(p); else { setTap(false); setP([]); } return; }
      const q = grow(p, i);
      if (q !== p) { setP(q); return; }
    }
    setTap(false);
    down.current = true;
    sfx.type();
    setP([i]);
  };
  const drag = (x: number, y: number) => {
    if (!down.current) return;
    const i = cellAt(x, y);
    if (i === null) return;
    const p = pathRef.current;
    if (i !== p[p.length - 1]) moved.current = true;
    const q = grow(p, i);
    if (q !== p) setP(q);
  };
  const lift = () => {
    if (!down.current) return;
    down.current = false;
    if (!moved.current && pathRef.current.length === 1) { setTap(true); return; } // a tap: wait for the next key
    submit();
  };
  const handlers = useRef({ press, drag, lift });
  handlers.current = { press, drag, lift };
  /* Native listeners, not React's: on iPhone and iPad a touch has to be claimed (preventDefault, passive: false)
   * or the page, or the sheet the game sits in, takes it for a scroll and the keys never see the drag. */
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const h = () => handlers.current;
    const ts = (e: TouchEvent) => { e.preventDefault(); const p = e.changedTouches[0]; if (p) h().press(p.clientX, p.clientY); };
    const tm = (e: TouchEvent) => { e.preventDefault(); const p = e.touches[0]; if (p) h().drag(p.clientX, p.clientY); };
    const te = (e: TouchEvent) => { e.preventDefault(); h().lift(); };
    const md = (e: MouseEvent) => { if (e.button === 0) { e.preventDefault(); h().press(e.clientX, e.clientY); } };
    const mm = (e: MouseEvent) => h().drag(e.clientX, e.clientY);
    const mu = () => h().lift();
    el.addEventListener('touchstart', ts, { passive: false });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', te, { passive: false });
    el.addEventListener('touchcancel', te, { passive: false });
    el.addEventListener('mousedown', md);
    window.addEventListener('mousemove', mm);
    window.addEventListener('mouseup', mu);
    return () => {
      el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('touchcancel', te);
      el.removeEventListener('mousedown', md); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu);
    };
  }, []);
  useEffect(() => { if (!flashPath) return; const id = setTimeout(() => setFlashPath(null), 450); return () => clearTimeout(id); }, [flashPath]);
  useEffect(() => { if (!flash) return; const id = setTimeout(() => setFlash((f) => (f?.at === flash.at ? null : f)), 1400); return () => clearTimeout(id); }, [flash]);

  const shown = path.length ? path : flashPath?.cells ?? [];
  const tone = path.length ? 'live' : flashPath?.kind;
  const word = path.map((i) => g.board[i]).join('').toUpperCase();
  const lineCol = tone === 'ok' ? '#30d158' : tone === 'found' ? LAMP : tone === 'bad' ? '#ff453a' : THREAD;
  const centre = (i: number) => [((i % SIZE) + 0.5) * (100 / SIZE), (Math.floor(i / SIZE) + 0.5) * (100 / SIZE)];
  return (
    <div className="mt-4" data-cipher-round>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/55">{g.daily ? t('Today’s cipher') : t('Practice')}</div>
          <div className="title text-[2rem] leading-none tabular-nums" style={{ color: LAMP }} data-cipher-score>{num(score)}</div>
        </div>
        <Clock ends={g.ends} secs={g.secs} onOut={() => onEnd(g, live.current.found, live.current.score)} />
      </div>
      {/* the word being traced, or how the last one went */}
      <div className="mt-3 flex h-10 items-center justify-center">
        {word ? <span className="rounded-[10px] bg-black/50 px-3 py-1 text-[22px] font-black tracking-[0.18em]" style={{ fontFamily: MONO }}>{word}</span>
          : flash && <span key={flash.at} className="pane-pop rounded-full px-3 py-1 text-[14px] font-bold" style={{ background: flash.kind === 'ok' ? 'rgba(48,209,88,0.2)' : flash.kind === 'found' ? 'rgba(242,196,107,0.2)' : 'rgba(255,69,58,0.2)', color: flash.kind === 'ok' ? '#5ee08a' : flash.kind === 'found' ? LAMP : '#ff8a80' }}>{flash.text}</span>}
      </div>
      {/* the board: a sheet of typewriter keys on the desk */}
      <div className="mx-auto mt-2 w-full max-w-[420px] rounded-[22px] p-3" style={{ background: 'linear-gradient(160deg, #2a1f17, #17110c)', boxShadow: '0 20px 40px -20px rgba(0,0,0,0.9), inset 0 0 0 1px rgba(255,255,255,0.06)' }}>
        <div ref={boardRef} data-cipher-board className="relative grid aspect-square touch-none select-none grid-cols-5 gap-0" style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none', touchAction: 'none' }}>
          <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full" viewBox="0 0 100 100" aria-hidden>
            {shown.length > 1 && <polyline points={shown.map((i) => centre(i).join(',')).join(' ')} fill="none" stroke={lineCol} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />}
          </svg>
          {g.board.map((l, i) => {
            const on = shown.includes(i);
            return (
              <div key={i} data-cell={i} className="flex items-center justify-center p-[7%]">
                <div className="relative flex aspect-square w-full items-center justify-center rounded-full" style={{ background: on ? (tone === 'ok' ? '#2a5a36' : tone === 'bad' ? '#5a2020' : '#5a3a12') : '#0d0907', boxShadow: on ? `0 0 16px ${lineCol}88` : '0 3px 0 #050302', transform: on ? 'translateY(2px)' : undefined, transition: 'transform 0.08s, background 0.12s' }}>
                  <div className="flex h-[84%] w-[84%] items-center justify-center rounded-full text-[clamp(1.2rem,6.5vw,1.9rem)] font-black uppercase" style={{ fontFamily: MONO, background: on ? 'radial-gradient(circle at 40% 35%, #fff8e6, #f2d9a4)' : `radial-gradient(circle at 40% 35%, #fffaf0, ${INK} 60%, #cbbd9f)`, color: '#1a120c', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.18), 0 0 0 1.5px #8a7a5e' }}>{l}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* tapping, one key at a time: send or clear */}
      <div className="mt-2 flex h-9 items-center justify-center gap-2">
        {tapping && path.length > 0 ? (
          <>
            <button type="button" data-cipher-send disabled={path.length < 3} onClick={() => submit()} className="rounded-full px-4 py-1.5 text-[14px] font-black text-[#1a120c] disabled:opacity-40" style={{ background: LAMP }}>{t('Send')}</button>
            <button type="button" onClick={() => { setTap(false); setP([]); }} className="rounded-full border border-white/20 bg-black/40 px-4 py-1.5 text-[14px] font-bold">{t('Clear')}</button>
          </>
        ) : <span className="text-[11px] text-white/50">{t('Drag across the keys, or tap them one by one and tap the last one again to send.')}</span>}
      </div>
      {/* what has been found */}
      <div className="mt-4 flex items-center justify-between text-[12px] text-white/60"><span>{t('{n} words found', { n: found.length })}</span><button type="button" onClick={() => { if (confirm(t('End the round now?'))) onEnd(g, found, score); }} className="underline">{t('End round')}</button></div>
      <div className="mt-2 flex flex-wrap gap-1.5" data-cipher-found>
        {found.map((w) => <span key={w} className="pane-pop rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-bold uppercase" style={{ fontFamily: MONO }}>{w} <span style={{ color: LAMP }}>{wordScore(w.length)}</span></span>)}
      </div>
    </div>
  );
}

function Result({ d, save, onAgain, onHub }: { d: Done; save: Save; onAgain: () => void; onHub: () => void }) {
  const longest = d.found.reduce((a, w) => (w.length > a.length ? w : a), '');
  const missed = d.all.filter((w) => !d.found.includes(w)).slice(0, 12);
  useEffect(() => { if (d.paid) toast(t('+{n} Stardust for today’s cipher', { n: d.paid }), 'success'); }, []);
  return (
    <div className="mt-6 text-center" data-cipher-result>
      <div className="text-[11px] font-bold uppercase tracking-[0.4em] text-white/60">{t('Time’s up')}</div>
      <div className="title mt-1 text-[clamp(3.2rem,16vw,4.6rem)] leading-none tabular-nums" style={{ color: LAMP }}>{num(d.score)}</div>
      <div className="text-[13px] text-white/70">{t('points')}{d.best && <span className="ml-2 rounded-full px-2 py-0.5 text-[11px] font-black text-[#1a120c]" style={{ background: LAMP }}>{t('New best!')}</span>}</div>
      <div className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2">
        {[[num(d.found.length), t('words')], [longest ? longest.toUpperCase() : '—', t('longest')], [num(save.best), t('best score')]].map(([v, l], i) => (
          <div key={i} className="rounded-[14px] border border-white/10 bg-black/35 px-2 py-2"><div className="truncate text-[16px] font-black" style={{ fontFamily: MONO }}>{v}</div><div className="text-[11px] text-white/60">{l}</div></div>
        ))}
      </div>
      <div className="mt-2 text-[12px] text-white/60">{t('{n} of {m} words on this board', { n: d.found.length, m: d.all.length })}</div>
      {missed.length > 0 && (
        <div className="mx-auto mt-5 max-w-sm rounded-[16px] border border-white/10 bg-black/30 p-3 text-left">
          <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/55">{t('Words you missed')}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">{missed.map((w) => <span key={w} className="rounded-full border border-white/15 px-2.5 py-1 text-[12px] font-bold uppercase" style={{ fontFamily: MONO }}>{w} <span className="text-white/50">{wordScore(w.length)}</span></span>)}</div>
        </div>
      )}
      <div className="mx-auto mt-6 flex max-w-sm gap-2">
        <button type="button" onClick={onAgain} className="flex-1 rounded-[14px] py-3 text-[15px] font-black text-[#1a120c]" style={{ background: `linear-gradient(90deg, ${LAMP}, #ffd98a)` }}>{t('Practice again')}</button>
        <button type="button" onClick={() => { sfx.click(); onHub(); }} className="flex-1 rounded-[14px] border border-white/20 bg-black/35 py-3 text-[15px] font-bold">{t('Done')}</button>
      </div>
    </div>
  );
}
