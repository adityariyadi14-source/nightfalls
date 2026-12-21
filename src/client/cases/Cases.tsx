import { useEffect, useMemo, useState } from 'react';
import { XmasGameFx } from '../components/XmasFx';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '../components/Icon';
import { LangSwitch } from '../components/LangSwitch';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { grant } from '../lib/progress';
import { candyForGame, snCoins } from '../lib/xmas';
import { orangesForGame } from '../lib/lantern';
import { datesForGame } from '../lib/ramadan';
import { chocsForGame } from '../lib/valentine';
import { docSkin, giveFates } from '../lib/cosmetics';
import { DocFx } from '../components/DocSkins';
import { clueText, culpritOf, seedOf, dailyPuzzle, DAILY_REWARD, MAX_MISTAKES, SIZE, solutionLines, todayKey } from '../../cases/engine';
import type { Difficulty, Lang, Puzzle } from '../../cases/engine';
import { CHAPTERS, chapterPuzzle } from '../../cases/story';
import { Avatar } from '../components/Avatar';
import { EvidenceBoard, EvidenceModal, EVIDENCE_ICON, evidenceList } from './Evidence';
import type { Chapter } from '../../cases/story';

/* ============================================================== the desk
 * A detective's desk at night: dark wood, a green banker's lamp, case files and a typewriter's ink. */

const INK = '#efe6d2';
const DIM = '#a39a86';
const GOLD = '#e8c66a';
const GREEN = '#2f8a5a';
const NOISE = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.1 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export function DeskScene({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-full overflow-hidden pb-16" style={{ color: INK, fontFamily: "'Special Elite', 'Courier New', monospace" }}>
      <XmasGameFx game="cases" />
      <div className="pointer-events-none fixed inset-0" style={{ backgroundImage: `${NOISE}, radial-gradient(55% 40% at 18% 8%, rgba(120,220,150,0.18), transparent 70%), radial-gradient(70% 60% at 50% 40%, rgba(255,210,140,0.07), transparent 70%), repeating-linear-gradient(92deg, rgba(0,0,0,0.12) 0 3px, transparent 3px 28px), linear-gradient(180deg, #2b1d14, #1a110b 70%, #120b07)` }} />
      {/* the banker's lamp */}
      <div className="pointer-events-none fixed left-[6%] top-0 hidden sm:block">
        <div className="h-10 w-px bg-black/60" style={{ marginLeft: 52 }} />
        <div className="h-8 w-28 rounded-t-[60px] bg-gradient-to-b from-[#2f8a5a] to-[#164d31] shadow-[0_8px_20px_rgba(0,0,0,0.6)]" />
        <div className="mx-auto -mt-1 h-2 w-20 rounded-full" style={{ background: '#fff3c4', boxShadow: '0 0 40px 16px rgba(160,255,190,0.25)' }} />
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}

function Btn({ children, onClick, disabled, tone = 'gold', className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: 'gold' | 'ghost' | 'red' | 'green'; className?: string }) {
  const look = tone === 'gold' ? { background: 'linear-gradient(180deg, #f6dc8e, #c9952c)', color: '#2a1a05', boxShadow: '0 5px 0 #6e4d10' } : tone === 'red' ? { background: 'linear-gradient(180deg, #d6453c, #8e1a14)', color: '#fff3ea', boxShadow: '0 5px 0 #4f0b07' } : tone === 'green' ? { background: 'linear-gradient(180deg, #4fb37a, #1f6a42)', color: '#f0fff4', boxShadow: '0 5px 0 #0f3a22' } : { background: 'rgba(255,255,255,0.06)', color: INK, boxShadow: 'inset 0 0 0 1px rgba(239,230,210,0.25)' };
  return <motion.button type="button" whileTap={disabled ? undefined : { scale: 0.96, y: 2 }} disabled={disabled} onClick={() => { sfx.click(); onClick?.(); }} className={`rounded-[10px] px-4 py-3 font-['Anton'] text-[18px] uppercase tracking-wide disabled:opacity-40 ${className}`} style={look}>{children}</motion.button>;
}

const lang = (): Lang => (getPrefs().lang === 'en' ? 'en' : 'id');
const DIFF_LABEL: Record<Difficulty, string> = { normal: 'Normal', hard: 'Hard', nightmare: 'Nightmare' };
const DIFF_COLOR: Record<Difficulty, string> = { normal: '#7fd39b', hard: '#e8c66a', nightmare: '#ff5a5a' };

function progress() {
  const p = getPrefs().cases ?? { story: {}, daily: {} };
  return { story: p.story ?? {}, daily: p.daily ?? {} };
}
const storyDone = () => CHAPTERS.every((ch) => (progress().story[ch.id] ?? 0) > 0);
const Stars = ({ n, max = 3, size = 14, on = GOLD, off = 'rgba(255,255,255,0.18)' }: { n: number; max?: number; size?: number; on?: string; off?: string }) => <span style={{ fontSize: size, letterSpacing: 2 }}>{Array.from({ length: max }, (_, i) => <span key={i} style={{ color: i < n ? on : off }}>★</span>)}</span>;

function untilMidnight() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const ms = next.getTime() - now.getTime();
  return `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`;
}

// ================================================================ hub
export function CasesHub() {
  usePrefs();
  const pr = progress();
  const done = storyDone();
  const today = todayKey();
  const L = lang();
  const nextCh = CHAPTERS.findIndex((ch) => !(pr.story[ch.id] > 0));
  return (
    <DeskScene>
      <div className="hub-scale mx-auto max-w-xl px-4 pt-4">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => navigate('/')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40" aria-label={t('Home')}><Icon name="back" size={18} /></button>
          <span data-edge="right" className="rounded-full bg-black/40 p-1"><LangSwitch /></span>
        </div>
        <motion.div className="mt-8 text-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-[12px] uppercase tracking-[0.4em]" style={{ color: GOLD }}>{t('Game 5')} · {t('Solo')}</div>
          <h1 className="font-serif text-[clamp(2.6rem,12vw,3.8rem)] italic leading-none" style={{ textShadow: '0 0 30px rgba(232,198,106,0.35)' }}>Case of the Day</h1>
          <p className="mt-2 text-[14px]" style={{ color: DIM }}>{t('Read the clues. Fill the grid. Name the culprit.')}</p>
        </motion.div>

        {/* the story */}
        <section className="mt-8">
          <div className="mb-2 flex items-end justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-[0.3em]" style={{ color: DIM }}>{t('Story')}</div>
              <div className="font-serif text-[24px] italic">{t('The Lamplight Files')}</div>
            </div>
            <span className="text-[12px]" style={{ color: DIM }}>{CHAPTERS.filter((c) => pr.story[c.id] > 0).length}/{CHAPTERS.length}</span>
          </div>
          <div className="space-y-2">
            {CHAPTERS.map((ch, k) => {
              const stars = pr.story[ch.id] ?? 0;
              const open = k === 0 || (pr.story[CHAPTERS[k - 1].id] ?? 0) > 0;
              const next = k === nextCh;
              return (
                <motion.button key={ch.id} type="button" disabled={!open} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: k * 0.05 }} onClick={() => { sfx.click(); navigate(`/case/${ch.id}`); }} className="flex w-full items-center gap-3 rounded-[8px] px-3 py-3 text-left disabled:opacity-45" style={{ background: open ? `${NOISE}, linear-gradient(180deg, #e2c48a, #cfad70)` : 'rgba(0,0,0,0.35)', color: open ? '#2a1d0c' : INK, boxShadow: next ? `0 0 0 2px ${GOLD}, 0 0 20px rgba(232,198,106,0.4)` : '0 6px 14px -8px rgba(0,0,0,0.8)' }}>
                  <span className="font-['Anton'] text-[26px] leading-none opacity-70">{String(ch.n).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-['Anton'] text-[17px] uppercase tracking-wide">{ch.title[L]}</span>
                    <span className="block text-[11px] opacity-75">{ch.suspects.length}×{ch.suspects.length} · {t(DIFF_LABEL[ch.style])}{stars ? '' : ` · +${ch.reward.coins} ${t('Stardust')}`}</span>
                  </span>
                  {open ? (stars ? <Stars n={stars} size={16} on="#7a3e08" off="rgba(42,29,12,0.22)" /> : next ? <span className="rounded-[4px] bg-[#2a1d0c] px-2 py-0.5 text-[11px] uppercase text-[#e8c66a]">{t('Next')}</span> : null) : <Icon name="lock" size={16} />}
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* the daily cases */}
        <section className="mt-8">
          <div className="mb-2 flex items-end justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-[0.3em]" style={{ color: DIM }}>{t('Daily')} · {today}</div>
              <div className="font-serif text-[24px] italic">{t('The case of the day')}</div>
            </div>
            {done && <span className="text-[12px]" style={{ color: DIM }}>{t('New cases in {t}', { t: untilMidnight() })}</span>}
          </div>
          {!done ? (
            <div className="rounded-[10px] border border-dashed border-white/20 bg-black/30 p-5 text-center">
              <Icon name="lock" size={26} />
              <p className="mt-2 text-[14px]">{t('Finish The Lamplight Files to open the detective agency. New cases every day after that.')}</p>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-3">
              {(['normal', 'hard', 'nightmare'] as const).map((d) => {
                const rec = pr.daily[today]?.[d];
                const r = DAILY_REWARD[d];
                return (
                  <motion.button key={d} type="button" whileTap={{ scale: 0.97 }} onClick={() => { sfx.click(); navigate(`/case/daily-${d}`); }} className="relative overflow-hidden rounded-[10px] p-4 text-left" style={{ background: d === 'nightmare' ? 'linear-gradient(160deg, #3a0c0c, #140404)' : 'rgba(0,0,0,0.4)', boxShadow: `inset 0 0 0 1.5px ${DIFF_COLOR[d]}88` }}>
                    {d === 'nightmare' && <span className="pointer-events-none absolute inset-0 animate-pulse" style={{ background: 'radial-gradient(60% 50% at 80% 0%, rgba(255,60,60,0.25), transparent 70%)' }} />}
                    <div className="relative font-['Anton'] text-[22px] uppercase tracking-wide" style={{ color: DIFF_COLOR[d] }}>{t(DIFF_LABEL[d])}</div>
                    <div className="relative text-[12px]" style={{ color: DIM }}>{SIZE[d]} {t('suspects')}{MAX_MISTAKES[d] < 99 ? ` · ${t('{n} mistakes allowed', { n: MAX_MISTAKES[d] - 1 })}` : ''}</div>
                    <div className="relative mt-2 text-[13px]">{rec ? <span className="text-[#7fd39b]">✓ {t('Solved')} <Stars n={rec.stars} size={12} /></span> : <span style={{ color: GOLD }}>+{r.coins} {t('Stardust')}{r.std ? ` · +${r.std} Fate` : ''}</span>}</div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </DeskScene>
  );
}

// ================================================================ the grid
type Mark = 0 | 1 | 2; // empty, crossed out, confirmed
type Board = { sp: Mark[][]; si: Mark[][]; pi: Mark[][] };
const emptyBoard = (n: number): Board => ({ sp: Array.from({ length: n }, () => Array(n).fill(0)), si: Array.from({ length: n }, () => Array(n).fill(0)), pi: Array.from({ length: n }, () => Array(n).fill(0)) });

function Grid({ rows, cols, cells, onTap }: { rows: string[]; cols: string[]; cells: Mark[][]; onTap: (r: number, c: number) => void }) {
  const n = cols.length;
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto border-separate" style={{ borderSpacing: 3 }}>
        <thead>
          <tr>
            <th />
            {cols.map((c) => <th key={c} className="max-w-[72px] px-0.5 pb-1 align-bottom text-[11px] font-normal leading-tight" style={{ color: DIM }}><span className="line-clamp-2">{c}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r}>
              <th className="max-w-[92px] truncate pr-2 text-right text-[13px] font-normal">{r}</th>
              {Array.from({ length: n }, (_, j) => {
                const m = cells[i][j];
                return (
                  <td key={j}>
                    <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => onTap(i, j)} className="flex items-center justify-center rounded-[6px] font-['Anton'] text-[20px]" style={{ width: n >= 5 ? 44 : 52, height: n >= 5 ? 44 : 52, background: m === 2 ? 'rgba(47,138,90,0.85)' : m === 1 ? 'rgba(160,40,30,0.25)' : 'rgba(239,230,210,0.08)', boxShadow: m === 2 ? '0 0 12px rgba(80,200,130,0.5)' : 'inset 0 0 0 1px rgba(239,230,210,0.15)', color: m === 2 ? '#fff' : '#ff7a6a' }}>
                      <AnimatePresence mode="wait">{m ? <motion.span key={m} initial={{ scale: 1.8, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.5, opacity: 0 }}>{m === 2 ? '✓' : '✗'}</motion.span> : null}</AnimatePresence>
                    </motion.button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ================================================================ a case
type Spec = { kind: 'story'; ch: Chapter } | { kind: 'daily'; d: Difficulty; date: string };

function specOf(id: string): Spec | null {
  if (id.startsWith('daily-')) {
    const d = id.slice(6) as Difficulty;
    if (!['normal', 'hard', 'nightmare'].includes(d)) return null;
    return { kind: 'daily', d, date: todayKey() };
  }
  const ch = CHAPTERS.find((c) => c.id === id);
  return ch ? { kind: 'story', ch } : null;
}

/** The case clock, ticking on its own so the whole notebook is not redrawn every second. */
function Clock({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  const s = Math.floor((now - since) / 1000);
  return <>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</>;
}

export function CaseRun({ id }: { id: string }) {
  usePrefs();
  const spec = useMemo(() => specOf(id), [id]);
  const L = lang();
  const p: Puzzle | null = useMemo(() => (spec ? (spec.kind === 'story' ? chapterPuzzle(spec.ch) : dailyPuzzle(spec.date, spec.d)) : null), [id]);
  const n = p?.suspects.length ?? 3;
  const [stage, setStage] = useState<'intro' | 'board' | 'solved' | 'failed' | 'outro'>(spec?.kind === 'story' ? 'intro' : 'board');
  const [page, setPage] = useState(0);
  const [board, setBoard] = useState<Board>(() => emptyBoard(n));
  const [tab, setTab] = useState<'sp' | 'si' | 'pi'>('sp');
  const [struck, setStruck] = useState<number[]>([]);
  const [auto, setAuto] = useState(true);
  const [mistakes, setMistakes] = useState(0);
  const [accusing, setAccusing] = useState(false);
  const [started] = useState(Date.now());
  const [stars, setStars] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const nb = docSkin('casefile');
  const [openEv, setOpenEv] = useState<number | null>(null);
  const evidence = useMemo(() => (p ? evidenceList(p, L) : []), [id, L]);
  if (!spec || !p) return <DeskScene><div className="p-8 text-center">{t('Case not found.')} <button className="underline" onClick={() => navigate('/cases')}>{t('Back')}</button></div></DeskScene>;
  // a daily case needs the story first
  if (spec.kind === 'daily' && !storyDone()) { setTimeout(() => navigate('/cases'), 0); return null; }
  const d: Difficulty = spec.kind === 'daily' ? spec.d : spec.ch.style;
  const maxMistakes = spec.kind === 'daily' ? MAX_MISTAKES[d] : 99;
  const title = spec.kind === 'story' ? spec.ch.title[L] : `${t('Daily case')} · ${t(DIFF_LABEL[d])}`;
  const places = p.places.map((x) => x[L]);
  const items = p.items.map((x) => x[L]);
  const weapon = items[p.weapon];

  const tap = (which: 'sp' | 'si' | 'pi', r: number, c: number) => {
    sfx.select();
    setBoard((b) => {
      const g = b[which].map((row) => [...row]) as Mark[][];
      const next = ((g[r][c] + 1) % 3) as Mark;
      g[r][c] = next;
      if (next === 2 && auto) for (let k = 0; k < n; k++) { if (k !== c && g[r][k] === 0) g[r][k] = 1; if (k !== r && g[k][c] === 0) g[k][c] = 1; }
      return { ...b, [which]: g };
    });
  };

  const accuse = (s: number) => {
    setAccusing(false);
    if (s === culpritOf(p)) {
      const st = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
      setStars(st);
      sfx.wishFanfare(3);
      const pr = progress();
      if (spec.kind === 'story') {
        const first = !(pr.story[spec.ch.id] > 0);
        setPrefs({ cases: { ...pr, story: { ...pr.story, [spec.ch.id]: Math.max(st, pr.story[spec.ch.id] ?? 0) } } });
        if (first) { const rw = { ...spec.ch.reward, coins: snCoins('cases', spec.ch.reward.coins ?? 0) }; grant(rw); giveFates('lamp', 2); candyForGame('cases'); orangesForGame('cases'); datesForGame('cases'); chocsForGame('cases'); setTimeout(() => toast(`+${rw.coins} ${t('Stardust')}${spec.ch.reward.std ? ` · +${spec.ch.reward.std} Standard Fate` : ''}`, 'success'), 800); }
      } else {
        const day = pr.daily[spec.date] ?? {};
        const first = !day[spec.d];
        setPrefs({ cases: { ...pr, daily: { ...pr.daily, [spec.date]: { ...day, [spec.d]: { stars: Math.max(st, day[spec.d]?.stars ?? 0), ms: Date.now() - started } } } } });
        if (first) { const r = { ...DAILY_REWARD[spec.d], coins: snCoins('cases', DAILY_REWARD[spec.d].coins ?? 0) }; grant(r); giveFates('lamp', 1); candyForGame('cases'); orangesForGame('cases'); datesForGame('cases'); chocsForGame('cases'); setTimeout(() => toast(`+${r.coins} ${t('Stardust')}${r.std ? ` · +${r.std} Standard Fate` : ''}`, 'success'), 800); }
      }
      setStage('solved');
    } else {
      const m = mistakes + 1;
      setMistakes(m);
      sfx.error();
      toast(t('{name} has an alibi. That is not your culprit.', { name: p.suspects[s] }), 'warn');
      if (m >= maxMistakes) setStage('failed');
    }
  };

  const restart = () => { setBoard(emptyBoard(n)); setMistakes(0); setStruck([]); setStage('board'); };

  // ---------------------------------------------------------------- intro / outro (story)
  if ((stage === 'intro' || stage === 'outro') && spec.kind === 'story') {
    const pages = (stage === 'intro' ? spec.ch.intro : spec.ch.outro)[L];
    const last = page >= pages.length - 1;
    const nextChapter = CHAPTERS[CHAPTERS.findIndex((c) => c.id === spec.ch.id) + 1];
    return (
      <DeskScene>
        <div className="mx-auto flex min-h-[90vh] max-w-lg flex-col justify-center px-5">
          <div className="text-center text-[12px] uppercase tracking-[0.35em]" style={{ color: GOLD }}>{t('Chapter {n}', { n: spec.ch.n })}{stage === 'outro' ? ` · ${t('Case closed')}` : ''}</div>
          <div className="mb-6 text-center font-serif text-[clamp(2rem,9vw,2.8rem)] italic leading-tight">{spec.ch.title[L]}</div>
          <AnimatePresence mode="wait">
            <motion.div key={`${stage}-${page}`} initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45 }} className="min-h-[9rem] rounded-[6px] p-5 text-[16px] leading-relaxed text-[#2a1d0c]" style={{ backgroundImage: `${NOISE}, linear-gradient(180deg, #f1e6cc, #e2d2ae)`, boxShadow: '0 18px 30px -12px rgba(0,0,0,0.85)' }}>
              {pages[page]}
            </motion.div>
          </AnimatePresence>
          <div className="mt-2 flex justify-center gap-1.5">{pages.map((_, k) => <span key={k} className="h-1.5 w-6 rounded-full" style={{ background: k <= page ? GOLD : 'rgba(255,255,255,0.2)' }} />)}</div>
          <div className="mt-6 flex gap-2">
            {!last && <Btn tone="ghost" className="flex-1" onClick={() => setPage(pages.length - 1)}>{t('Skip')}</Btn>}
            {!last ? <Btn className="flex-1" onClick={() => setPage(page + 1)}>{t('Next')} →</Btn>
              : stage === 'intro' ? <Btn className="flex-1" onClick={() => { setPage(0); setStage('board'); }}>🔍 {t('Open the case')}</Btn>
              : nextChapter ? <Btn className="flex-1" onClick={() => { setPage(0); navigate(`/case/${nextChapter.id}`); }}>{t('Chapter {n}', { n: nextChapter.n })} →</Btn>
              : <Btn className="flex-1" onClick={() => navigate('/cases')}>{t('Open the agency')} →</Btn>}
          </div>
          {stage === 'outro' && last && <button type="button" className="mt-3 text-center text-[13px] underline" style={{ color: DIM }} onClick={() => navigate('/cases')}>{t('Back to the case files')}</button>}
        </div>
      </DeskScene>
    );
  }

  // ---------------------------------------------------------------- solved / failed
  if (stage === 'solved' || stage === 'failed') {
    const ok = stage === 'solved';
    return (
      <DeskScene>
        <div className="mx-auto max-w-lg px-5 pt-10 text-center">
          <motion.div initial={{ scale: 3, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 13 }} className="mx-auto w-fit border-4 px-4 py-1 font-['Anton'] text-[clamp(2rem,10vw,3rem)] uppercase tracking-[0.12em]" style={{ borderColor: ok ? '#4fb37a' : '#d6453c', color: ok ? '#7fd39b' : '#ff7a6a' }}>{ok ? t('Case closed') : t('Case failed')}</motion.div>
          {ok && <div className="mt-4"><Stars n={stars} size={34} /></div>}
          <div className="mt-4 text-[15px]">{ok ? t('It was {name}, with the {item}.', { name: p.suspects[culpritOf(p)], item: weapon }) : t('Too many wrong accusations. The trail went cold.')}</div>
          {ok && (
            <div className="mx-auto mt-5 max-w-sm space-y-1 rounded-[6px] p-4 text-left text-[14px] text-[#2a1d0c]" style={{ backgroundImage: `${NOISE}, linear-gradient(180deg, #f1e6cc, #e2d2ae)` }}>
              {solutionLines(p, L).map((l, k) => <motion.div key={l} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + k * 0.12 }} className={k === culpritOf(p) ? 'font-bold text-[#8e1a14]' : ''}>{k === culpritOf(p) ? '▶ ' : ''}{l}</motion.div>)}
              {spec.kind === 'daily' && <div className="pt-2 text-[12px] opacity-70">⏱ <Clock since={started} /> · {mistakes} {t('mistakes')}</div>}
            </div>
          )}
          <div className="mt-6 flex gap-2">
            {ok && spec.kind === 'story' ? <Btn className="flex-1" onClick={() => { setPage(0); setStage('outro'); }}>{t('Continue the story')} →</Btn> : !ok ? <Btn className="flex-1" onClick={restart}>{t('Try again')}</Btn> : null}
            <Btn tone="ghost" className="flex-1" onClick={() => navigate('/cases')}>{t('Case files')}</Btn>
          </div>
        </div>
      </DeskScene>
    );
  }

  // ---------------------------------------------------------------- the board
  const tabs: { k: 'sp' | 'si' | 'pi'; label: string }[] = [{ k: 'sp', label: t('Who · Where') }, { k: 'si', label: t('Who · What') }, { k: 'pi', label: t('What · Where') }];
  return (
    <DeskScene>
      <div className="mx-auto max-w-2xl px-3 pt-3">
        <div className="flex items-center justify-between gap-2">
          <button type="button" data-edge="left" onClick={() => navigate('/cases')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40" aria-label={t('Back')}><Icon name="back" size={18} /></button>
          <div className="min-w-0 text-center">
            <div className="truncate font-serif text-[20px] italic leading-tight">{title}</div>
            <div className="text-[11px] uppercase tracking-[0.25em]" style={{ color: DIFF_COLOR[d] }}>{n}×{n} · {t(DIFF_LABEL[d])}</div>
          </div>
          <div className="text-right text-[12px]">
            {spec.kind === 'daily' && <div>⏱ <Clock since={started} /></div>}
            {maxMistakes < 99 ? <div>{Array.from({ length: maxMistakes }, (_, k) => <span key={k} style={{ color: k < mistakes ? '#ff5a5a' : 'rgba(255,255,255,0.25)' }}>✗</span>)}</div> : mistakes ? <div style={{ color: '#ff7a6a' }}>✗ {mistakes}</div> : null}
          </div>
        </div>

        {/* the brief */}
        <div className="relative isolate mt-4 overflow-hidden rounded-[6px] p-4 text-[14px] leading-relaxed text-[#2a1d0c]" style={nb ? { background: nb.bg, color: nb.ink, boxShadow: '0 14px 24px -12px rgba(0,0,0,0.85)' } : { backgroundImage: `${NOISE}, linear-gradient(180deg, #e2c48a, #cfad70)`, boxShadow: '0 14px 24px -12px rgba(0,0,0,0.85)' }}>
          {nb && <span className="absolute inset-0 -z-10"><DocFx fx={nb.fx} accent={nb.accent} art={nb.art} /></span>}
          <div className="mb-1 text-[11px] uppercase tracking-[0.25em] opacity-70">{t('Case file')}</div>
          {t('Each suspect was in exactly one place and held exactly one item. The culprit is whoever held the {item}.', { item: weapon })}
          {spec.kind === 'story' && <button type="button" className="ml-1 underline opacity-70" onClick={() => { setPage(0); setStage('intro'); }}>{t('Read the story again')}</button>}
        </div>

        {/* the lineup */}
        <div className="mt-3 flex justify-center gap-3">
          {p.suspects.map((s, k) => (
            <motion.div key={s} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: k * 0.06 }} className="text-center">
              <div className="rounded-[4px] bg-[#f1e6cc] p-1 shadow-[0_6px_12px_-6px_rgba(0,0,0,0.9)]" style={{ transform: `rotate(${(k % 3) - 1}deg)` }}><Avatar index={seedOf(s) % 24} size={n > 4 ? 46 : 54} ring={false} /></div>
              <div className="mt-1 text-[12px]">{s}</div>
            </motion.div>
          ))}
        </div>

        {/* the evidence */}
        <div className="mt-3 rounded-[10px] bg-black/35 p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="font-['Anton'] text-[16px] uppercase tracking-wide" style={{ color: GOLD }}>🗃 {t('Evidence')}</div>
            <div className="text-[12px]" style={{ color: DIM }}>{t('{n} of {m} examined', { n: found.length, m: evidence.length })}</div>
          </div>
          <EvidenceBoard list={evidence} found={found} onOpen={setOpenEv} />
        </div>

        {/* the notebook: only what you have uncovered */}
        <div className="relative isolate mt-3 overflow-hidden rounded-[6px] p-3 text-[#1f2a36]" style={nb ? { background: `repeating-linear-gradient(180deg, transparent 0 27px, ${nb.line ?? 'rgba(60,110,170,0.22)'} 27px 28px), linear-gradient(90deg, transparent 30px, ${nb.accent}66 30px 31px, transparent 31px), ${nb.bg}`, color: nb.ink } : { backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 27px, rgba(60,110,170,0.22) 27px 28px), linear-gradient(90deg, transparent 30px, rgba(208,52,44,0.3) 30px 31px, transparent 31px), linear-gradient(180deg, #f6f2e6, #ebe5d2)' }}>
          {nb && <span className="absolute inset-0 -z-10"><DocFx fx={nb.fx} accent={nb.accent} art={nb.art} /></span>}
          <div className="mb-1 pl-8 font-['Anton'] text-[15px] uppercase tracking-wide">{t('Notebook')} <span className="font-normal opacity-60">· {t('tap to cross out')}</span></div>
          {found.length === 0 && <div className="pl-8 text-[14px] italic leading-[28px] opacity-60">{t('Empty. Examine the evidence to fill it.')}</div>}
          <AnimatePresence initial={false}>
            {[...found].sort((a, b) => a - b).map((k) => (
              <motion.button key={k} type="button" initial={{ opacity: 0, x: -14, height: 0 }} animate={{ opacity: struck.includes(k) ? 0.4 : 1, x: 0, height: 'auto' }} onClick={() => setStruck((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))} className="notebook-clue block w-full pl-8 text-left text-[15px] leading-[28px]" style={{ textDecoration: struck.includes(k) ? 'line-through' : 'none' }}>
                <span className="mr-1">{EVIDENCE_ICON[evidence[k].kind]}</span><span className="mr-1 font-bold">{k + 1}.</span>{clueText(p, p.clues[k], L)}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        {/* the grid */}
        <div className="mt-3 rounded-[10px] bg-black/35 p-3">
          <div className="mb-3 grid grid-cols-3 gap-1">
            {tabs.map((x) => <button key={x.k} type="button" onClick={() => { sfx.select(); setTab(x.k); }} className="rounded-[6px] py-2 text-[12px]" style={tab === x.k ? { background: GREEN, color: '#fff' } : { background: 'rgba(255,255,255,0.06)' }}>{x.label}</button>)}
          </div>
          {tab === 'sp' && <Grid rows={p.suspects} cols={places} cells={board.sp} onTap={(r, c) => tap('sp', r, c)} />}
          {tab === 'si' && <Grid rows={p.suspects} cols={items} cells={board.si} onTap={(r, c) => tap('si', r, c)} />}
          {tab === 'pi' && <Grid rows={items} cols={places} cells={board.pi} onTap={(r, c) => tap('pi', r, c)} />}
          <div className="mt-3 flex items-center justify-between text-[12px]" style={{ color: DIM }}>
            <span>{t('Tap: ✗ ruled out → ✓ confirmed → empty')}</span>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> {t('Auto ✗')}</label>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <Btn tone="ghost" onClick={() => { setBoard(emptyBoard(n)); setStruck([]); }}>{t('Reset')}</Btn>
          <Btn tone="red" className="flex-1" onClick={() => setAccusing(true)}>⚖ {t('Accuse')}</Btn>
        </div>
      </div>

      {openEv !== null && <EvidenceModal key={openEv} p={p} ev={evidence[openEv]} L={L} found={found.includes(openEv)} onFound={() => setFound((f) => (f.includes(openEv) ? f : [...f, openEv]))} onClose={() => setOpenEv(null)} />}
      <AnimatePresence>
        {accusing && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAccusing(false)}>
            <motion.div className="w-full max-w-sm space-y-2 rounded-[12px] bg-[#1a110b] p-4" initial={{ y: 40 }} animate={{ y: 0 }} onClick={(e) => e.stopPropagation()} style={{ boxShadow: 'inset 0 0 0 1px rgba(232,198,106,0.4)' }}>
              <div className="font-['Anton'] text-[22px] uppercase">{t('Who held the {item}?', { item: weapon })}</div>
              {maxMistakes < 99 && <p className="text-[12px]" style={{ color: DIM }}>{t('A wrong accusation costs one ✗.')}</p>}
              {p.suspects.map((s, k) => <button key={s} type="button" onClick={() => accuse(k)} className="w-full rounded-[8px] bg-white/8 px-4 py-3 text-left text-[17px]" style={{ background: 'rgba(255,255,255,0.07)' }}>{s}</button>)}
              <button type="button" onClick={() => setAccusing(false)} className="w-full pt-1 text-center text-[13px] underline" style={{ color: DIM }}>{t('Cancel')}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DeskScene>
  );
}
