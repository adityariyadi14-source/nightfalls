import { useEffect, useMemo, useRef, useState } from 'react';
import { XmasGameFx } from '../components/XmasFx';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { LangSwitch } from '../components/LangSwitch';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { usePrefs } from '../lib/prefs';
import { docSkin } from '../lib/cosmetics';
import { DocFx } from '../components/DocSkins';
import { ONLINE_AVAILABLE, P2P_MODE } from '../lib/env';
import { connect, send, useOnline } from '../online/socket';
import { rewardGame } from '../lib/cosmetics';
import type { CcAction } from '../../shared/protocol';
import {
  buildCcView, ccAccept, ccAsk, ccGiveUp, ccGuess, ccNext, ccPass, ccSet, ccTick, asker, createCcGame, defaultCcSettings, sanitizeCcSettings, suggestSecret,
  CC_MAX_PLAYERS, CC_MIN_PLAYERS
} from '../../coldcase/engine';
import type { CcAnswer, CcCaseView, CcKind, CcSettings, CcState, CcView } from '../../coldcase/engine';

/* ============================================================== the room
 * Cold Case is played in an interrogation room: steel-blue concrete, a one-way mirror,
 * a single lamp over a metal table, a manila case file and rubber stamps for answers. */

const INK = '#e9e4d6';
const DIM = '#93a0ad';
const LAMP = '#ffd98a';
const ANSWER: Record<CcAnswer, { label: string; color: string; short: string }> = {
  yes: { label: 'Yes', color: '#3fae5a', short: 'Y' },
  no: { label: 'No', color: '#d0342c', short: 'N' },
  maybe: { label: 'Maybe', color: '#e0a128', short: '?' },
  unknown: { label: "Don't know", color: '#7d8794', short: '–' }
};
const NOISE = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.12 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export function CcScene({ children }: { children: ReactNode }) {
  return (
    <div className="cc relative min-h-full overflow-hidden pb-16" style={{ color: INK, fontFamily: "'Special Elite', 'Courier New', monospace" }}>
      <XmasGameFx game="cc" />
      <div className="pointer-events-none fixed inset-0" style={{ backgroundImage: `${NOISE}, radial-gradient(60% 45% at 50% 30%, rgba(255,217,138,0.16), transparent 70%), linear-gradient(180deg, #1d2833 0%, #141c25 55%, #0b1016 100%)` }} />
      {/* the one-way mirror */}
      <div className="pointer-events-none fixed left-1/2 top-[7vh] h-[22vh] w-[86vw] max-w-3xl -translate-x-1/2 rounded-[4px] border-[6px] border-[#2a333d]" style={{ background: 'linear-gradient(115deg, rgba(255,255,255,0.06) 0 18%, transparent 18% 30%, rgba(255,255,255,0.04) 30% 34%, transparent 34%), linear-gradient(180deg, #0b1118, #121b24)', boxShadow: 'inset 0 0 40px rgba(0,0,0,0.8), 0 10px 30px rgba(0,0,0,0.5)' }} />
      {/* the lamp and its cone */}
      <div className="pointer-events-none fixed left-1/2 top-0 h-[10vh] w-px -translate-x-1/2 bg-[#0a0d10]" />
      <motion.div className="pointer-events-none fixed left-1/2 top-[10vh] -translate-x-1/2" animate={{ rotate: [-1.5, 1.5, -1.5] }} transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }} style={{ transformOrigin: '50% -10vh' }}>
        <div className="mx-auto h-7 w-20 rounded-t-[40px] bg-gradient-to-b from-[#3a4652] to-[#1b222a] shadow-[0_6px_14px_rgba(0,0,0,0.6)]" />
        <div className="mx-auto -mt-1 h-3 w-9 rounded-full" style={{ background: LAMP, boxShadow: `0 0 30px 10px ${LAMP}88` }} />
      </motion.div>
      <div className="pointer-events-none fixed left-1/2 top-[11vh] h-[90vh] w-[130vw] -translate-x-1/2" style={{ background: `conic-gradient(from 160deg at 50% 0%, transparent 0deg, ${LAMP}14 12deg, ${LAMP}1c 20deg, ${LAMP}14 28deg, transparent 40deg)` }} />
      {/* the metal table */}
      <div className="relative">{children}</div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24" style={{ background: 'linear-gradient(180deg, transparent, rgba(74,85,96,0.55) 40%, #1a2027)' }} />
    </div>
  );
}

function Btn({ children, onClick, disabled, tone = 'lamp', className = '', submit }: { children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: 'lamp' | 'ghost' | 'red'; className?: string; submit?: boolean }) {
  const look = tone === 'lamp' ? { background: `linear-gradient(180deg, #ffe3a3, #d9a64a)`, color: '#2a1a05', boxShadow: '0 5px 0 #7a5418' } : tone === 'red' ? { background: 'linear-gradient(180deg, #d6453c, #8e1a14)', color: '#fff3ea', boxShadow: '0 5px 0 #4f0b07' } : { background: 'rgba(255,255,255,0.06)', color: INK, boxShadow: 'inset 0 0 0 1px rgba(233,228,214,0.25)' };
  return (
    <motion.button type={submit ? 'submit' : 'button'} whileTap={disabled ? undefined : { scale: 0.96, y: 2 }} disabled={disabled} onClick={() => { sfx.click(); onClick?.(); }} className={`rounded-[10px] px-4 py-3 font-['Anton'] text-[18px] uppercase tracking-wide disabled:opacity-40 ${className}`} style={look}>{children}</motion.button>
  );
}

const field = 'w-full rounded-[8px] border border-[#e9e4d6]/25 bg-black/35 px-3 py-3 text-[16px] text-[#e9e4d6] outline-none placeholder:text-[#93a0ad] focus:border-[#ffd98a]';

function Badge({ children, color }: { children: ReactNode; color: string }) {
  return <span className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ background: `${color}26`, color, boxShadow: `inset 0 0 0 1px ${color}66` }}>{children}</span>;
}

/** Everyone at the table, with who's guessing and who wrote the case. */
function Lineup({ v }: { v: CcView }) {
  const c = v.case;
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {v.order.map((id) => {
        const p = v.players.find((x) => x.id === id)!;
        const det = c?.guesser === id;
        const writer = c?.setter === id;
        return (
          <div key={id} className={`flex min-w-[64px] flex-col items-center rounded-[10px] px-1.5 py-2 ${det ? 'bg-[#ffd98a]/15' : 'bg-black/20'}`} style={{ boxShadow: det ? `inset 0 0 0 1.5px ${LAMP}` : undefined, opacity: p.connected === false ? 0.45 : 1 }}>
            <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={36} ring={false} />
            <div className="mt-1 max-w-[64px] truncate text-[11px]">{id === v.me ? t('You') : p.name}</div>
            <div className="text-[11px] font-bold" style={{ color: LAMP }}>{v.scores[id] ?? 0}</div>
            {det && <span className="mt-0.5"><Badge color={LAMP}>🔍 {t('Detective')}</Badge></span>}
            {writer && <span className="mt-0.5"><Badge color="#9cc3e6">✎ {t('Writer')}</Badge></span>}
          </div>
        );
      })}
    </div>
  );
}

function Timer({ endsAt, offset = 0 }: { endsAt: number | null; offset?: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const iv = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(iv);
  }, [endsAt]);
  if (!endsAt) return null;
  const left = Math.max(0, Math.round((endsAt - (now + offset)) / 1000));
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');
  return <span className={`rounded-[6px] bg-black/40 px-2 py-1 font-['Anton'] text-[16px] tracking-wide ${left <= 20 ? 'animate-pulse text-[#ff6a5a]' : ''}`}>⏱ {mm}:{ss}</span>;
}

/** The manila case file: open for witnesses, sealed for the detective. */
function CaseFile({ c, sealed, round, total, left }: { c: CcCaseView; sealed: boolean; round: number; total: number; left: number }) {
  usePrefs();
  const skin = docSkin('dossier');
  const stamp = skin?.accent ?? '#b3161b';
  return (
    <motion.div initial={{ rotate: -3, y: 20, opacity: 0 }} animate={{ rotate: -1, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 18 }} className="relative mx-auto w-full max-w-md">
      <div className="ml-6 h-5 w-28 rounded-t-[8px]" style={{ background: skin?.edge ?? '#c9a66b' }} />
      <div className="relative isolate overflow-hidden rounded-[4px_10px_10px_10px] p-5 text-[#2a1d0c]" style={skin ? { background: skin.bg, color: skin.ink, boxShadow: '0 18px 30px -12px rgba(0,0,0,0.85)' } : { backgroundImage: `${NOISE}, linear-gradient(180deg, #e2c48a, #cfad70)`, boxShadow: '0 18px 30px -12px rgba(0,0,0,0.85)' }}>
        {skin && <span className="absolute inset-0 -z-10"><DocFx fx={skin.fx} accent={skin.accent} /></span>}
        <div className="flex items-center justify-between text-[12px] uppercase tracking-[0.2em]">
          <span>{t('Case file')} · №{String(round + 1).padStart(3, '0')}<span className="opacity-60">/{total}</span></span>
          <span>{c.kind === 'number' ? t('A number') : t('A word')}</span>
        </div>
        <div className="relative mt-3 border-t pt-4 text-center" style={{ borderColor: skin ? `${skin.ink}4d` : 'rgba(42,29,12,0.3)' }}>
          {sealed ? (
            <div className="relative py-3">
              <div className="mx-auto h-14 rounded-[4px]" style={{ background: skin ? skin.ink : '#2a1d0c', opacity: 0.85 }} />
              <motion.div className="absolute left-1/2 top-1/2 whitespace-nowrap border-[3px] px-3 py-1 font-['Anton'] text-[26px] uppercase tracking-[0.15em]" style={{ x: '-50%', y: '-50%', borderColor: stamp, color: stamp }} initial={{ scale: 2.4, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 0.9, rotate: -6 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.25 }}>{t('Top secret')}</motion.div>
            </div>
          ) : (
            <div className="py-1">
              <div className="text-[11px] uppercase tracking-[0.25em] opacity-70">{t('The secret')}</div>
              <div className="break-words font-['Anton'] text-[clamp(2rem,10vw,3rem)] uppercase leading-none tracking-wide">{c.secret}</div>
              <div className="mt-2 text-[12px]" style={{ color: stamp }}>{t("Don't say it! Only answer what the detective asks.")}</div>
            </div>
          )}
          {c.hint && <div className="mt-3 inline-block rounded-[4px] bg-[#fff3c4] px-2 py-1 text-[13px] text-[#2a1d0c] shadow-[0_2px_4px_rgba(0,0,0,0.3)]" style={{ transform: 'rotate(-2deg)' }}>{t('Hint')}: {c.hint}</div>}
        </div>
        <div className="mt-4 flex justify-between text-[12px]">
          <span>{t('Questions')}: {c.questions.length}{Number.isFinite(left) ? ` · ${t('{n} left', { n: left })}` : ''}</span>
          <span>{t('Guesses')}: {c.guesses.length}</span>
        </div>
      </div>
    </motion.div>
  );
}

/** The interview notes: every question with everyone's stamped answer, and any wrong guesses. */
function Notepad({ c, v, highlightLast }: { c: CcCaseView; v: { players: CcView['players']; me: string }; highlightLast?: boolean }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [c.questions.length, c.guesses.length]);
  const items = [
    ...c.questions.map((q) => ({ at: q.at, k: 'q' as const, q })),
    ...c.guesses.map((g) => ({ at: g.at, k: 'g' as const, g }))
  ].sort((a, b) => a.at - b.at);
  if (!items.length) return <p className="py-4 text-center text-[13px]" style={{ color: DIM }}>{t('No questions yet.')}</p>;
  return (
    <div className="scrollbar-thin max-h-[38vh] space-y-2 overflow-y-auto rounded-[6px] p-3 text-[#1f2a36]" style={{ backgroundImage: `repeating-linear-gradient(180deg, transparent 0 25px, rgba(60,110,170,0.25) 25px 26px), linear-gradient(90deg, transparent 32px, rgba(208,52,44,0.35) 32px 33px, transparent 33px), linear-gradient(180deg, #f6f2e6, #ebe5d2)` }}>
      {items.map((it, k) => {
        if (it.k === 'g') return (
          <motion.div key={`g${k}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="pl-9 text-[14px]">
            <span className="font-bold">{t('Guess')}:</span> “{it.g.text}” <span className="font-['Anton'] uppercase" style={{ color: it.g.correct ? '#2d8a45' : '#b3161b' }}>{it.g.correct ? t('Correct') : t('Wrong')}</span>
          </motion.div>
        );
        const q = it.q;
        const last = highlightLast && q.n === c.questions.length;
        const counts = (Object.keys(ANSWER) as CcAnswer[]).map((a) => [a, Object.values(q.answers).filter((x) => x === a).length] as const).filter(([, n]) => n);
        return (
          <motion.div key={`q${q.n}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`rounded-[4px] pl-9 ${last ? 'bg-[#ffd98a]/35' : ''}`}>
            <div className="text-[15px]"><span className="font-bold">Q{q.n}.</span> {q.text || <i className="opacity-60">{t('(asked out loud)')}</i>}</div>
            {Object.keys(q.answers).length > 0 && (
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {counts.map(([a, n]) => <span key={a} className="rounded-[3px] px-1.5 font-['Anton'] text-[12px] uppercase tracking-wide text-white" style={{ background: ANSWER[a].color }}>{t(ANSWER[a].label)} ×{n}</span>)}
                <span className="flex -space-x-1.5">
                  {Object.entries(q.answers).map(([id, a]) => {
                    const p = v.players.find((x) => x.id === id);
                    return p ? <span key={id} className="rounded-full" style={{ boxShadow: `0 0 0 2px ${ANSWER[a].color}` }} title={`${p.name}: ${t(ANSWER[a].label)}`}><Avatar index={p.avatar} photo={p.photo} size={18} ring={false} /></span> : null;
                  })}
                </span>
              </div>
            )}
          </motion.div>
        );
      })}
      <div ref={end} />
    </div>
  );
}

/** Four rubber stamps: Yes / No / Maybe / Don't know. */
function Stamps({ mine, onAnswer }: { mine?: CcAnswer; onAnswer: (a: CcAnswer) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {(Object.keys(ANSWER) as CcAnswer[]).map((a) => {
        const on = mine === a;
        return (
          <motion.button key={a} type="button" whileTap={{ scale: 0.9, rotate: -3 }} onClick={() => { sfx.stamp(); setTimeout(() => sfx[a](), 120); onAnswer(a); }} className="relative rounded-[8px] border-[3px] py-3 font-['Anton'] text-[22px] uppercase tracking-[0.1em]" style={{ borderColor: ANSWER[a].color, color: on ? '#fff' : ANSWER[a].color, background: on ? ANSWER[a].color : 'rgba(0,0,0,0.3)', transform: `rotate(${a === 'yes' || a === 'maybe' ? -1.5 : 1.5}deg)`, boxShadow: on ? `0 0 20px ${ANSWER[a].color}` : undefined }}>
            {t(ANSWER[a].label)}
            {on && <motion.span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[14px]" style={{ color: ANSWER[a].color }} initial={{ scale: 0 }} animate={{ scale: 1 }}>✓</motion.span>}
          </motion.button>
        );
      })}
    </div>
  );
}

/** The writer chooses a word or a number for the detective. */
function SecretForm({ guesserName, lang, onSeal }: { guesserName: string; lang: 'id' | 'en'; onSeal: (kind: CcKind, secret: string, hint: string) => void }) {
  const [kind, setKind] = useState<CcKind>('word');
  const [secret, setSecret] = useState('');
  const [hint, setHint] = useState('');
  const ok = kind === 'number' ? /^-?\d+([.,]\d+)?$/.test(secret.trim()) : secret.trim().length > 0;
  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-3 rounded-[12px] border border-[#e9e4d6]/15 bg-black/40 p-4 backdrop-blur-sm">
      <div className="font-['Anton'] text-[22px] uppercase tracking-wide">{t('Write the case for {name}', { name: guesserName })}</div>
      <p className="text-[13px]" style={{ color: DIM }}>{t('Pick a word or a number. Everyone except {name} will see it.', { name: guesserName })}</p>
      <div className="grid grid-cols-2 gap-2">
        {(['word', 'number'] as const).map((k) => (
          <button key={k} type="button" onClick={() => { sfx.select(); setKind(k); setSecret(''); }} className="rounded-[8px] py-2.5 font-['Anton'] text-[16px] uppercase tracking-wide" style={kind === k ? { background: LAMP, color: '#2a1a05' } : { background: 'rgba(255,255,255,0.06)', color: INK }}>{k === 'word' ? `Aa ${t('Word')}` : `123 ${t('Number')}`}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <input className={field} inputMode={kind === 'number' ? 'decimal' : 'text'} maxLength={40} placeholder={kind === 'number' ? t('e.g. 42') : t('e.g. Cat')} value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" />
        <button type="button" onClick={() => { sfx.select(); setSecret(suggestSecret(kind, lang)); }} className="shrink-0 rounded-[8px] bg-white/10 px-3 text-[13px]" title={t('Random')}>🎲 {t('Random')}</button>
      </div>
      <input className={field} maxLength={40} placeholder={t('Hint for the detective (optional), e.g. Animal')} value={hint} onChange={(e) => setHint(e.target.value)} autoComplete="off" />
      <Btn className="w-full" disabled={!ok} onClick={() => onSeal(kind, secret.trim(), hint.trim())}>🔒 {t('Seal the file')}</Btn>
    </motion.div>
  );
}

function RevealCard({ c, v, canNext, onNext, last }: { c: CcCaseView; v: CcView; canNext: boolean; onNext: () => void; last: boolean }) {
  const name = (id: string) => (id === v.me ? t('You') : v.players.find((p) => p.id === id)?.name ?? '?');
  useEffect(() => { (c.solved ? sfx.success : sfx.error)(); }, []);
  return (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative space-y-4 text-center">
      <div className="relative mx-auto max-w-md overflow-hidden rounded-[10px] p-6 text-[#2a1d0c]" style={{ backgroundImage: `${NOISE}, linear-gradient(180deg, #e2c48a, #cfad70)` }}>
        <div className="mt-3 text-[12px] uppercase tracking-[0.25em] opacity-70">{t('The secret was')}</div>
        <div className="break-words font-['Anton'] text-[clamp(2.2rem,11vw,3.4rem)] uppercase leading-none">{c.secret ?? '?'}</div>
        <motion.div className="absolute -right-1 -top-1 border-[3px] bg-[#e2c48a]/60 px-2 py-0.5 font-['Anton'] text-[17px] uppercase tracking-[0.12em]" style={{ borderColor: c.solved ? '#2d8a45' : '#3a5a7a', color: c.solved ? '#2d8a45' : '#3a5a7a' }} initial={{ scale: 3, rotate: 20, opacity: 0 }} animate={{ scale: 1, rotate: 12, opacity: 0.9 }} transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 0.2 }}>{c.solved ? t('Case closed') : t('Cold case')}</motion.div>
        <div className="mt-3 text-[14px]">
          {c.solved ? (c.questions.length === 1 ? t('{name} cracked it in 1 question.', { name: name(c.guesser) }) : t('{name} cracked it in {n} questions.', { name: name(c.guesser), n: c.questions.length })) : c.gaveUp ? t('{name} gave up.', { name: name(c.guesser) }) : t('{name} ran out of time or questions.', { name: name(c.guesser) })}
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {Object.entries(c.points).map(([id, n]) => <span key={id} className="rounded-[4px] bg-[#2a1d0c] px-2 py-0.5 text-[13px] text-[#ffd98a]">{name(id)} +{n}</span>)}
        </div>
      </div>
      {canNext ? <Btn className="w-full max-w-md" onClick={onNext}>{last ? t('See the results') : t('Next case')} →</Btn> : <p className="text-[13px]" style={{ color: DIM }}>{t('Waiting for the next case…')}</p>}
    </motion.div>
  );
}

function FinalBoard({ v, children }: { v: CcView; children: ReactNode }) {
  const rows = [...v.players].sort((a, b) => (v.scores[b.id] ?? 0) - (v.scores[a.id] ?? 0));
  const solved = v.history.filter((c) => c.solved).length;
  return (
    <div className="space-y-4">
      <motion.h2 initial={{ letterSpacing: '0.5em', opacity: 0 }} animate={{ letterSpacing: '0.04em', opacity: 1 }} className="text-center font-['Anton'] text-[clamp(2.4rem,11vw,3.6rem)] uppercase leading-none">{t('All cases filed')}</motion.h2>
      <p className="text-center text-[13px]" style={{ color: DIM }}>{t('{n} of {m} cases cracked', { n: solved, m: v.history.length })}</p>
      <div className="space-y-2">
        {rows.map((p, k) => (
          <motion.div key={p.id} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: k * 0.08 }} className="flex items-center gap-3 rounded-[10px] px-3 py-2" style={{ background: k === 0 ? `${LAMP}26` : 'rgba(0,0,0,0.3)', boxShadow: k === 0 ? `inset 0 0 0 1.5px ${LAMP}` : undefined }}>
            <span className="w-6 font-['Anton'] text-[20px]" style={{ color: k === 0 ? LAMP : DIM }}>{k + 1}</span>
            <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={34} ring={false} />
            <span className="flex-1 truncate">{p.id === v.me ? t('You') : p.name}{k === 0 && ' 🏆'}</span>
            <span className="font-['Anton'] text-[22px]" style={{ color: LAMP }}>{v.scores[p.id] ?? 0}</span>
          </motion.div>
        ))}
      </div>
      {children}
    </div>
  );
}

/** What the detective sees and does while the case is open. */
function DetectivePanel({ c, left, onAsk, onGuess, onGiveUp, local }: { c: CcCaseView; left: number; onAsk: (text: string) => void; onGuess: (text: string) => void; onGiveUp: () => void; local?: boolean }) {
  const [q, setQ] = useState('');
  const [g, setG] = useState('');
  const [sure, setSure] = useState(false);
  const noMore = left <= 0;
  const lastQ = c.questions[c.questions.length - 1];
  const lastWrong = c.guesses.length > 0 && !c.guesses[c.guesses.length - 1].correct ? c.guesses[c.guesses.length - 1] : null;
  return (
    <div className="space-y-3">
      {!local && lastQ && <p className="text-[12px]" style={{ color: DIM }}>{t('Answers in: {n}', { n: Object.keys(lastQ.answers).length })}</p>}
      {lastWrong && <motion.div key={c.guesses.length} initial={{ x: [-8, 8, -6, 0] as unknown as number }} animate={{ x: 0 }} className="rounded-[8px] bg-[#d0342c]/20 px-3 py-2 text-[13px] text-[#ffb3ab]">✗ “{lastWrong.text}” {t('is not it.')}</motion.div>}
      {local ? (
        <Btn className="w-full" disabled={noMore} onClick={() => onAsk('')}>＋ {t('A question was asked')} {Number.isFinite(left) ? `(${left})` : ''}</Btn>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (noMore) return; onAsk(q); setQ(''); }}>
          <input className={field} maxLength={160} disabled={noMore} placeholder={noMore ? t('No questions left') : t('Ask anything… e.g. Is it an animal?')} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          <Btn submit disabled={noMore} className="shrink-0 !px-4">{q.trim() ? t('Ask') : t('Ask aloud')}</Btn>
        </form>
      )}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!g.trim()) return; onGuess(g.trim()); setG(''); }}>
        <input className={field} maxLength={40} inputMode={c.kind === 'number' ? 'decimal' : 'text'} placeholder={c.kind === 'number' ? t('Your guess (a number)') : t('Your guess')} value={g} onChange={(e) => setG(e.target.value)} autoComplete="off" />
        <Btn submit tone="red" disabled={!g.trim()} className="shrink-0 !px-4">{t('Guess')}</Btn>
      </form>
      <div className="text-center">
        {sure ? (
          <span className="text-[13px]">{t('Give up this case?')} <button type="button" className="underline" style={{ color: '#ff8a7a' }} onClick={onGiveUp}>{t('Yes, give up')}</button> · <button type="button" className="underline" onClick={() => setSure(false)}>{t('Cancel')}</button></span>
        ) : <button type="button" className="text-[13px] underline underline-offset-4" style={{ color: DIM }} onClick={() => setSure(true)}>{t('Give up')}</button>}
      </div>
    </div>
  );
}

// ================================================================ online game
export interface CcActions {
  act: (a: CcAction) => void;
  leave: () => void;
  playAgain: () => void;
  isHost: boolean;
  clockOffset?: number;
}

export function ColdCaseGame({ view: v, actions, roomCode }: { view: CcView; actions: CcActions; roomCode?: string }) {
  if (v.mode === 'turns') return <TurnsGame v={v} actions={actions} roomCode={roomCode} />;
  return <ClassicGame v={v} actions={actions} roomCode={roomCode} />;
}

function ClassicGame({ v, actions, roomCode }: { v: CcView; actions: CcActions; roomCode?: string }) {
  const c = v.case;
  const me = v.me;
  const name = (id?: string) => (id === me ? t('You') : v.players.find((p) => p.id === id)?.name ?? '?');
  const left = c && v.settings.maxQuestions ? Math.max(0, v.settings.maxQuestions - c.questions.length) : Infinity;
  const paid = useRef(false);
  useEffect(() => {
    if (v.phase !== 'gameOver' || paid.current) return;
    paid.current = true;
    const best = Math.max(...Object.values(v.scores));
    const n = rewardGame(`cc-${v.id}`, (v.scores[me] ?? 0) === best && best > 0, { game: 'cc', online: true });
    if (n) setTimeout(() => toast(t('+{n} Stardust', { n }), 'success'), 1500);
  }, [v.phase]);
  // a sound when a new question arrives for the witnesses
  const qn = c?.questions.length ?? 0;
  useEffect(() => { if (qn && c?.guesser !== me) sfx.notify(); }, [qn]);
  const lastQ = c?.questions[c.questions.length - 1];
  // the detective hears each answer land: a bright yes, a low no, a wobbly maybe
  const nAns = lastQ ? Object.keys(lastQ.answers).length : 0;
  const prevAns = useRef(0);
  useEffect(() => {
    if (c?.guesser === me && lastQ && nAns > prevAns.current) { const a = Object.values(lastQ.answers)[nAns - 1]; if (a) sfx[a](); }
    prevAns.current = nAns;
  }, [nAns, qn]);
  return (
    <CcScene>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <button type="button" data-edge="left" onClick={actions.leave} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40" aria-label={t('Leave')}><Icon name="back" size={18} /></button>
          <div className="text-center">
            <div className="font-['Anton'] text-[22px] uppercase leading-none tracking-wide">Cold Case</div>
            {roomCode && <div className="text-[11px] tracking-[0.3em]" style={{ color: DIM }}>{roomCode}</div>}
          </div>
          <Timer endsAt={v.phase === 'ask' ? v.phaseEndsAt : null} offset={actions.clockOffset} />
          {!(v.phase === 'ask' && v.phaseEndsAt) && <span className="w-10" />}
        </div>
        <div className="mt-[26vh]"><Lineup v={v} /></div>
        <div className="mt-4 space-y-4">
          <AnimatePresence mode="wait">
            {v.phase === 'set' && c && (
              <motion.div key={`set-${v.round}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {c.setter === me ? (
                  <SecretForm guesserName={name(c.guesser)} lang={v.settings.lang} onSeal={(kind, secret, hint) => actions.act({ a: 'set', kind, secret, hint })} />
                ) : (
                  <div className="rounded-[12px] bg-black/40 p-5 text-center">
                    <motion.div className="mx-auto mb-2 text-[40px]" animate={{ rotate: [-8, 8, -8] }} transition={{ repeat: Infinity, duration: 1.2 }}>✎</motion.div>
                    <div className="font-['Anton'] text-[20px] uppercase">{t('{a} is writing a case for {b}', { a: name(c.setter), b: name(c.guesser) })}</div>
                    {c.guesser === me && <p className="mt-2 text-[13px]" style={{ color: LAMP }}>{t("You're the detective next. No peeking!")}</p>}
                  </div>
                )}
              </motion.div>
            )}
            {v.phase === 'ask' && c && (
              <motion.div key={`ask-${v.round}`} className="space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <CaseFile c={c} sealed={c.guesser === me} round={v.round} total={v.totalRounds} left={left} />
                <div className="text-center text-[13px]" style={{ color: DIM }}>{c.guesser === me ? t('You are the detective. Ask anything, then guess.') : t('{name} is the detective. Answer each question honestly.', { name: name(c.guesser) })}</div>
                {c.guesser !== me && lastQ && (
                  <div className="space-y-2 rounded-[12px] bg-black/40 p-3">
                    <div className="text-[13px]" style={{ color: DIM }}>Q{lastQ.n}</div>
                    <div className="text-[18px]">{lastQ.text || t('(asked out loud)')}</div>
                    <Stamps mine={lastQ.answers[me]} onAnswer={(answer) => actions.act({ a: 'answer', answer })} />
                  </div>
                )}
                {c.guesser !== me && !lastQ && <p className="text-center text-[14px]">{t('Waiting for the first question…')}</p>}
                {c.setter === me && c.guesses.length > 0 && !c.guesses[c.guesses.length - 1].correct && (
                  <button type="button" onClick={() => actions.act({ a: 'accept' })} className="w-full rounded-[8px] border border-[#3fae5a]/60 bg-[#3fae5a]/10 py-2 text-[13px] text-[#9be0ad]">✓ {t('Count “{g}” as correct', { g: c.guesses[c.guesses.length - 1].text })}</button>
                )}
                {c.guesser === me && <DetectivePanel c={c} left={left} onAsk={(text) => actions.act({ a: 'ask', text })} onGuess={(text) => actions.act({ a: 'guess', text })} onGiveUp={() => actions.act({ a: 'giveup' })} />}
                <Notepad c={c} v={v} highlightLast />
              </motion.div>
            )}
            {v.phase === 'reveal' && c && (
              <motion.div key={`rev-${v.round}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <RevealCard c={c} v={v} last={v.round + 1 >= v.totalRounds} canNext={actions.isHost || c.guesser === me || c.setter === me} onNext={() => actions.act({ a: 'next' })} />
              </motion.div>
            )}
            {v.phase === 'gameOver' && (
              <motion.div key="over" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <FinalBoard v={v}>
                  <div className="flex gap-2">
                    {actions.isHost && <Btn className="flex-1" onClick={actions.playAgain}>{t('Back to the lobby')}</Btn>}
                    <Btn tone="ghost" className="flex-1" onClick={actions.leave}>{t('Leave')}</Btn>
                  </div>
                </FinalBoard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </CcScene>
  );
}

// ================================================================ settings
export function CcSettingsForm({ settings: s, readOnly, onChange }: { settings: CcSettings; readOnly?: boolean; onChange: (p: Partial<CcSettings>) => void }) {
  const Row = ({ label, opts, val, k, fmt }: { label: string; opts: number[]; val: number; k: keyof CcSettings; fmt: (n: number) => string }) => (
    <div>
      <div className="mb-1 text-[12px] uppercase tracking-[0.15em]" style={{ color: DIM }}>{t(label)}</div>
      <div className="flex flex-wrap gap-1.5">
        {opts.map((o) => <button key={o} type="button" disabled={readOnly} onClick={() => onChange({ [k]: o })} className="rounded-[6px] px-3 py-1.5 text-[14px] disabled:cursor-default" style={val === o ? { background: LAMP, color: '#2a1a05' } : { background: 'rgba(255,255,255,0.08)', color: INK }}>{fmt(o)}</button>)}
      </div>
    </div>
  );
  return (
    <div className="space-y-4" style={{ fontFamily: "'Special Elite', 'Courier New', monospace" }}>
      <div>
        <div className="mb-1 text-[12px] uppercase tracking-[0.15em]" style={{ color: DIM }}>{t('Mode')}</div>
        <div className="grid grid-cols-2 gap-1.5">
          {(['classic', 'turns'] as const).map((m) => (
            <button key={m} type="button" disabled={readOnly} onClick={() => onChange({ mode: m })} className="rounded-[8px] px-3 py-2 text-left disabled:cursor-default" style={(s.mode ?? 'classic') === m ? { background: LAMP, color: '#2a1a05' } : { background: 'rgba(255,255,255,0.08)', color: INK }}>
              <div className="font-['Anton'] text-[15px] uppercase tracking-wide">{t(m === 'classic' ? 'Classic' : 'Turns')}</div>
              <div className="text-[11px] leading-snug opacity-80">{t(m === 'classic' ? 'One detective at a time, the rest answer.' : 'Everyone has a secret. One question each, then the next player.')}</div>
            </button>
          ))}
        </div>
      </div>
      {(s.mode ?? 'classic') === 'classic' && <Row label="Rounds (everyone is the detective once per round)" opts={[1, 2, 3]} val={s.laps} k="laps" fmt={(n) => `${n}×`} />}
      <Row label="Questions per case" opts={[10, 15, 20, 30, 0]} val={s.maxQuestions} k="maxQuestions" fmt={(n) => (n ? String(n) : t('No limit'))} />
      <Row label={(s.mode ?? 'classic') === 'turns' ? 'Time for the whole game' : 'Time per case'} opts={(s.mode ?? 'classic') === 'turns' ? [0, 5, 10, 15, 20] : [0, 2, 3, 5, 10]} val={s.minutes} k="minutes" fmt={(n) => (n ? t('{n} min', { n }) : t('No limit'))} />
      <div>
        <div className="mb-1 text-[12px] uppercase tracking-[0.15em]" style={{ color: DIM }}>{t('Random words in')}</div>
        <div className="flex gap-1.5">
          {(['id', 'en'] as const).map((l) => <button key={l} type="button" disabled={readOnly} onClick={() => onChange({ lang: l })} className="rounded-[6px] px-3 py-1.5 text-[14px]" style={s.lang === l ? { background: LAMP, color: '#2a1a05' } : { background: 'rgba(255,255,255,0.08)', color: INK }}>{l === 'id' ? 'Indonesia' : 'English'}</button>)}
        </div>
      </div>
    </div>
  );
}

// ================================================================ how to play
function HowTo({ onClose }: { onClose: () => void }) {
  const steps = [
    ['✎', 'The player before you writes a secret for you: a word or a number. Everyone sees it except you.'],
    ['🔍', 'You are the detective. Ask anything you like: "Is it an animal?", "Is it bigger than 50?", "If my crush were this, would my mum be sad?"'],
    ['🗳', 'Everyone else may only answer: Yes, No, Maybe or Don\'t know.'],
    ['🎯', 'Guess whenever you like. Fewer questions, more points. The writer scores too when the case is cracked.'],
    ['🔁', 'Then you write the secret for the next player, and so on round the table.']
  ];
  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="w-full max-w-sm space-y-3 rounded-[14px] p-5 text-[#2a1d0c]" style={{ backgroundImage: `${NOISE}, linear-gradient(180deg, #e2c48a, #cfad70)`, fontFamily: "'Special Elite', monospace" }} initial={{ scale: 0.9, rotate: -2 }} animate={{ scale: 1, rotate: 0 }} onClick={(e) => e.stopPropagation()}>
        <div className="font-['Anton'] text-[26px] uppercase">{t('How to play')}</div>
        {steps.map(([i, s]) => <div key={s} className="flex gap-3 text-[14px] leading-snug"><span className="text-[20px]">{i}</span><span>{t(s)}</span></div>)}
        <button type="button" onClick={onClose} className="mt-2 w-full rounded-[8px] bg-[#2a1d0c] py-2.5 font-['Anton'] uppercase text-[#ffd98a]">{t('Got it')}</button>
      </motion.div>
    </motion.div>
  );
}

// ================================================================ the hub
export function ColdCaseHub() {
  const online = useOnline();
  const prefs = usePrefs();
  const [creating, setCreating] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => { if (ONLINE_AVAILABLE) connect(); }, []);
  useEffect(() => {
    if (!creating || !online.room) return;
    if (online.room.gameType !== 'coldcase') send({ t: 'setGameType', gameType: 'coldcase' });
    navigate('/room');
  }, [creating, online.room?.code]);
  const ready = !!prefs.onboarded && !!prefs.name.trim();
  const canCreate = ready && !creating && (P2P_MODE ? online.status !== 'connecting' : online.status === 'online');
  return (
    <CcScene>
      <div className="hub-scale mx-auto max-w-md px-4 pt-4">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => navigate('/')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40" aria-label={t('Home')}><Icon name="back" size={18} /></button>
          <span className="rounded-full bg-black/40 p-1"><LangSwitch /></span>
          <button type="button" data-edge="right" onClick={() => setHelp(true)} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 font-['Anton'] text-[18px]">?</button>
        </div>
        <motion.div className="mt-[18vh] text-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-[12px] uppercase tracking-[0.4em]" style={{ color: LAMP }}>{t('Game 3')}</div>
          <h1 className="font-['Anton'] text-[clamp(3.4rem,17vw,5rem)] uppercase leading-[0.9] tracking-wide" style={{ textShadow: `0 0 30px ${LAMP}55` }}>Cold Case</h1>
          <p className="mt-2 text-[14px]" style={{ color: DIM }}>{t('Ask anything. They can only say yes, no, maybe or don’t know.')}</p>
        </motion.div>
        <div className="mt-8 space-y-3">
          {ONLINE_AVAILABLE && (
            <>
              <Btn className="w-full !py-4 !text-[22px]" disabled={!canCreate} onClick={() => { setCreating(true); send({ t: 'createRoom', isPublic: false }); }}>{creating ? t('Creating room…') : t('Create a room')}</Btn>
              <Btn tone="ghost" className="w-full !py-4 !text-[22px]" disabled={!ready} onClick={() => navigate('/join')}>{t('Join a room')}</Btn>
            </>
          )}
          <Btn tone="ghost" className="w-full !py-4 !text-[22px]" onClick={() => navigate('/coldcase/local')}>{t('One phone, pass it around')}</Btn>
          {!ready && <p className="text-center text-[13px]" style={{ color: DIM }}>{t('Set your name in your Profile to play online.')}</p>}
        </div>
      </div>
      <AnimatePresence>{help && <HowTo onClose={() => setHelp(false)} />}</AnimatePresence>
    </CcScene>
  );
}

// ================================================================ one phone
type LocalStage = 'setup' | 'pass' | 'play';

export function ColdCaseLocal() {
  const prefs = usePrefs();
  const [stage, setStage] = useState<LocalStage>('setup');
  const [names, setNames] = useState<string[]>([prefs.name || 'Player 1', 'Player 2', 'Player 3']);
  const [settings, setSettings] = useState<CcSettings>(() => ({ ...defaultCcSettings(prefs.lang === 'en' ? 'en' : 'id') }));
  const g = useRef<CcState | null>(null);
  const [, force] = useState(0);
  const rerender = () => force((k) => k + 1);
  const [peek, setPeek] = useState(false);
  const paid = useRef(false);
  useEffect(() => {
    const iv = setInterval(() => { if (g.current && ccTick(g.current, Date.now())) rerender(); }, 500);
    return () => clearInterval(iv);
  }, []);
  const s = g.current;
  const view = useMemo(() => (s ? buildCcView(s, '__table__') : null), [s, s?.phase, s?.round, s?.cases[s?.round ?? 0]?.questions.length, s?.cases[s?.round ?? 0]?.guesses.length, stage]);
  useEffect(() => {
    if (s?.phase !== 'gameOver' || paid.current) return;
    paid.current = true;
    const best = Math.max(...Object.values(s.scores));
    const n = rewardGame(`ccl-${s.id}`, (s.scores.p0 ?? 0) === best && best > 0, { game: 'cc', online: false });
    if (n) setTimeout(() => toast(t('+{n} Stardust', { n }), 'success'), 1500);
  }, [s?.phase]);

  const start = () => {
    const players = names.map((n, i) => ({ id: `p${i}`, name: n.trim() || `Player ${i + 1}`, avatar: (prefs.avatar + i * 5) % 24, photo: i === 0 ? prefs.photo : undefined }));
    g.current = createCcGame(players, settings, Date.now());
    paid.current = false;
    setStage('pass');
    sfx.click();
  };
  const nameOf = (id?: string) => s?.players.find((p) => p.id === id)?.name ?? '?';

  if (stage === 'setup' || !s || !view) {
    return (
      <CcScene>
        <div className="mx-auto max-w-md px-4 pt-4">
          <button type="button" data-edge="left" onClick={() => navigate('/coldcase')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40"><Icon name="back" size={18} /></button>
          <div className="mt-[24vh] space-y-4 rounded-[12px] bg-black/45 p-4 backdrop-blur-sm">
            <div className="font-['Anton'] text-[26px] uppercase">{t('Who is at the table?')}</div>
            <p className="text-[13px]" style={{ color: DIM }}>{t('In this order: each player writes the secret for the next one.')}</p>
            {names.map((n, i) => (
              <div key={i} className="flex gap-2">
                <span className="flex w-7 items-center justify-center font-['Anton'] text-[18px]" style={{ color: LAMP }}>{i + 1}</span>
                <input className={field} value={n} maxLength={18} onChange={(e) => setNames(names.map((x, k) => (k === i ? e.target.value : x)))} />
                {names.length > CC_MIN_PLAYERS && <button type="button" onClick={() => setNames(names.filter((_, k) => k !== i))} className="px-2 text-[18px]" style={{ color: DIM }}>✕</button>}
              </div>
            ))}
            {names.length < CC_MAX_PLAYERS && <button type="button" onClick={() => setNames([...names, `Player ${names.length + 1}`])} className="w-full rounded-[8px] border border-dashed border-[#e9e4d6]/30 py-2 text-[14px]">＋ {t('Add a player')}</button>}
            <CcSettingsForm settings={settings} onChange={(p) => setSettings(sanitizeCcSettings(settings, p))} />
            <Btn className="w-full !py-4 !text-[22px]" onClick={start}>{t('Open the first case')}</Btn>
          </div>
        </div>
      </CcScene>
    );
  }

  if (s.settings.mode === 'turns') return <TurnsLocal s={s} rerender={rerender} stage={stage} setStage={setStage} onAgain={start} onNewTable={() => { g.current = null; setStage('setup'); }} />;
  const c = s.cases[s.round];
  const left = settings.maxQuestions ? Math.max(0, settings.maxQuestions - c.questions.length) : Infinity;
  const cv = view.case!;
  return (
    <CcScene>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => navigate('/coldcase')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40"><Icon name="back" size={18} /></button>
          <div className="font-['Anton'] text-[22px] uppercase tracking-wide">Cold Case</div>
          <Timer endsAt={s.phase === 'ask' ? s.phaseEndsAt : null} />
          {!(s.phase === 'ask' && s.phaseEndsAt) && <span className="w-10" />}
        </div>
        <div className="mt-[26vh]"><Lineup v={{ ...view, me: '__table__' }} /></div>
        <div className="mt-4 space-y-4">
          {s.phase === 'set' && stage === 'pass' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 rounded-[12px] bg-black/45 p-5 text-center">
              <div className="text-[40px]">📱➡️</div>
              <div className="font-['Anton'] text-[24px] uppercase">{t('Pass the phone to {name}', { name: nameOf(c.setter) })}</div>
              <p className="text-[14px]" style={{ color: LAMP }}>{t('{name}, look away while the secret is written!', { name: nameOf(c.guesser) })}</p>
              <Btn className="w-full" onClick={() => setStage('play')}>{t("I'm {name}", { name: nameOf(c.setter) })}</Btn>
            </motion.div>
          )}
          {s.phase === 'set' && stage === 'play' && (
            <SecretForm guesserName={nameOf(c.guesser)} lang={settings.lang} onSeal={(kind, secret, hint) => { ccSet(s, c.setter, kind, secret, hint, Date.now()); sfx.stamp(); rerender(); }} />
          )}
          {s.phase === 'ask' && (
            <>
              <CaseFile c={{ ...cv, secret: peek ? c.secret : null }} sealed={!peek} round={s.round} total={s.totalRounds} left={left} />
              <button type="button" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} className="w-full select-none rounded-[8px] bg-white/10 py-2 text-[13px]">👁 {t('Hold to peek at the secret ({name}, look away!)', { name: nameOf(c.guesser) })}</button>
              <div className="text-center text-[13px]" style={{ color: DIM }}>{t('{name} asks out loud. Everyone answers: Yes, No, Maybe or Don’t know.', { name: nameOf(c.guesser) })}</div>
              <DetectivePanel local c={cv} left={left} onAsk={(text) => { ccAsk(s, c.guesser, text, Date.now()); sfx.select(); rerender(); }} onGuess={(text) => { ccGuess(s, c.guesser, text, Date.now()); rerender(); }} onGiveUp={() => { ccGiveUp(s, c.guesser, Date.now()); rerender(); }} />
              {c.guesses.length > 0 && !c.guesses[c.guesses.length - 1].correct && (
                <button type="button" onClick={() => { ccAccept(s, c.setter, Date.now()); rerender(); }} className="w-full rounded-[8px] border border-[#3fae5a]/60 bg-[#3fae5a]/10 py-2 text-[13px] text-[#9be0ad]">✓ {t('{name}: count “{g}” as correct', { name: nameOf(c.setter), g: c.guesses[c.guesses.length - 1].text })}</button>
              )}
              <Notepad c={cv} v={{ players: s.players, me: '__table__' }} />
            </>
          )}
          {s.phase === 'reveal' && <RevealCard c={{ ...cv, secret: c.secret }} v={{ ...view, me: '__table__' }} last={s.round + 1 >= s.totalRounds} canNext onNext={() => { ccNext(s, Date.now()); setStage('pass'); rerender(); }} />}
          {s.phase === 'gameOver' && (
            <FinalBoard v={{ ...view, me: '__table__' }}>
              <div className="flex gap-2">
                <Btn className="flex-1" onClick={start}>{t('Play again')}</Btn>
                <Btn tone="ghost" className="flex-1" onClick={() => { g.current = null; setStage('setup'); }}>{t('New table')}</Btn>
              </div>
            </FinalBoard>
          )}
        </div>
      </div>
    </CcScene>
  );
}

// ================================================================ turns mode
/** Everyone at the table with their secret on show, except your own; whose turn it is glows. */
function TurnsLineup({ v, me }: { v: CcView; me: string }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {v.order.map((id) => {
        const p = v.players.find((x) => x.id === id)!;
        const c = v.cases.find((x) => x.guesser === id)!;
        const turn = v.turn === id;
        const done = c.solved || c.gaveUp;
        return (
          <motion.div key={id} layout className="relative flex items-center gap-2 rounded-[10px] px-2 py-2" animate={{ scale: turn ? 1.03 : 1 }} style={{ background: turn ? `${LAMP}22` : 'rgba(0,0,0,0.35)', boxShadow: turn ? `inset 0 0 0 1.5px ${LAMP}, 0 0 18px ${LAMP}55` : undefined, opacity: done ? 0.6 : 1 }}>
            <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={34} ring={false} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px]">{id === me ? t('You') : p.name} <span style={{ color: LAMP }}>· {v.scores[id] ?? 0}</span></div>
              <div className="truncate font-['Anton'] text-[15px] uppercase leading-tight" style={{ color: id === me && !done ? DIM : INK }}>{c.secret ?? (c.written ? '???' : '…')}</div>
              <div className="text-[10px]" style={{ color: DIM }}>{c.solved ? `✓ ${t('Cracked')}` : c.gaveUp ? `✗ ${t('Gave up')}` : `${c.questions.length} ${t('Questions').toLowerCase()}`}</div>
            </div>
            {turn && <span className="absolute -right-1 -top-1 rounded-full px-1.5 text-[10px] font-bold" style={{ background: LAMP, color: '#2a1a05' }}>🔍</span>}
          </motion.div>
        );
      })}
    </div>
  );
}

function GuessBox({ c, onGuess, onGiveUp }: { c: CcCaseView; onGuess: (text: string) => void; onGiveUp: () => void }) {
  const [g, setG] = useState('');
  const [sure, setSure] = useState(false);
  const lastWrong = c.guesses.length > 0 && !c.guesses[c.guesses.length - 1].correct ? c.guesses[c.guesses.length - 1] : null;
  return (
    <div className="space-y-2">
      {lastWrong && <div className="rounded-[8px] bg-[#d0342c]/20 px-3 py-2 text-[13px] text-[#ffb3ab]">✗ “{lastWrong.text}” {t('is not it.')}</div>}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!g.trim()) return; onGuess(g.trim()); setG(''); }}>
        <input className={field} maxLength={40} inputMode={c.kind === 'number' ? 'decimal' : 'text'} placeholder={t('Guess your secret any time')} value={g} onChange={(e) => setG(e.target.value)} autoComplete="off" />
        <Btn submit tone="red" disabled={!g.trim()} className="shrink-0 !px-4">{t('Guess')}</Btn>
      </form>
      <div className="text-center">
        {sure ? (
          <span className="text-[13px]">{t('Give up this case?')} <button type="button" className="underline" style={{ color: '#ff8a7a' }} onClick={onGiveUp}>{t('Yes, give up')}</button> · <button type="button" className="underline" onClick={() => setSure(false)}>{t('Cancel')}</button></span>
        ) : <button type="button" className="text-[12px] underline underline-offset-4" style={{ color: DIM }} onClick={() => setSure(true)}>{t('Give up')}</button>}
      </div>
    </div>
  );
}

function TurnsGame({ v, actions, roomCode }: { v: CcView; actions: CcActions; roomCode?: string }) {
  const me = v.me;
  const name = (id?: string | null) => (id === me ? t('You') : v.players.find((p) => p.id === id)?.name ?? '?');
  const mine = v.cases.find((c) => c.guesser === me);
  const writing = v.cases.find((c) => c.setter === me);
  const turnCase = v.turn ? v.cases.find((c) => c.guesser === v.turn) : undefined;
  const lastQ = turnCase?.questions[turnCase.questions.length - 1];
  const myTurn = v.turn === me;
  const max = v.settings.maxQuestions;
  const myLeft = mine && max ? Math.max(0, max - mine.questions.length) : Infinity;
  const [q, setQ] = useState('');
  const paid = useRef(false);
  useEffect(() => {
    if (v.phase !== 'gameOver' || paid.current) return;
    paid.current = true;
    const best = Math.max(...Object.values(v.scores));
    const n = rewardGame(`cc-${v.id}`, (v.scores[me] ?? 0) === best && best > 0, { game: 'cc', online: true });
    if (n) setTimeout(() => toast(t('+{n} Stardust', { n }), 'success'), 1500);
  }, [v.phase]);
  useEffect(() => { if (myTurn) sfx.notify(); }, [v.turn]);
  const qcount = turnCase?.questions.length ?? 0;
  useEffect(() => { if (qcount && !myTurn) sfx.select(); }, [qcount, v.turn]);
  const toAccept = v.cases.find((c) => c.setter === me && !c.solved && !c.gaveUp && c.guesses.length && !c.guesses[c.guesses.length - 1].correct);
  return (
    <CcScene>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <button type="button" data-edge="left" onClick={actions.leave} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40" aria-label={t('Leave')}><Icon name="back" size={18} /></button>
          <div className="text-center">
            <div className="font-['Anton'] text-[22px] uppercase leading-none tracking-wide">Cold Case</div>
            <div className="text-[11px] tracking-[0.3em]" style={{ color: DIM }}>{t('Turns')}{roomCode ? ` · ${roomCode}` : ''}</div>
          </div>
          <Timer endsAt={v.phase === 'ask' ? v.phaseEndsAt : null} offset={actions.clockOffset} />
          {!(v.phase === 'ask' && v.phaseEndsAt) && <span className="w-10" />}
        </div>
        <div className="mt-[26vh]"><TurnsLineup v={v} me={me} /></div>
        <div className="mt-4 space-y-4">
          {v.phase === 'set' && (
            writing && !writing.written ? (
              <SecretForm guesserName={name(writing.guesser)} lang={v.settings.lang} onSeal={(kind, secret, hint) => actions.act({ a: 'set', kind, secret, hint })} />
            ) : (
              <div className="rounded-[12px] bg-black/40 p-5 text-center">
                <div className="font-['Anton'] text-[20px] uppercase">{t('Waiting for the others to write…')}</div>
                <p className="mt-1 text-[13px]" style={{ color: DIM }}>{t('{n} of {m} cases written', { n: v.cases.filter((c) => c.written).length, m: v.cases.length })}</p>
              </div>
            )
          )}
          {v.phase === 'ask' && (
            <>
              {/* whose turn */}
              <motion.div key={`turn-${v.turn}-${qcount}`} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="rounded-[12px] p-4" style={{ background: myTurn ? `${LAMP}1f` : 'rgba(0,0,0,0.4)', boxShadow: myTurn ? `inset 0 0 0 1.5px ${LAMP}` : undefined }}>
                <div className="font-['Anton'] text-[22px] uppercase tracking-wide">{myTurn ? t('Your turn: ask one question') : t("{name}'s turn", { name: name(v.turn) })}</div>
                {!myTurn && turnCase?.secret && <div className="mt-1 text-[13px]">{t('Their secret')}: <span className="font-['Anton'] text-[16px] uppercase" style={{ color: LAMP }}>{turnCase.secret}</span>{turnCase.hint ? <span style={{ color: DIM }}> · {t('Hint')}: {turnCase.hint}</span> : null}</div>}
                {myTurn && !v.asked && (
                  <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); actions.act({ a: 'ask', text: q }); setQ(''); }}>
                    <input className={field} maxLength={160} disabled={myLeft <= 0} placeholder={myLeft <= 0 ? t('No questions left') : t('Ask anything… e.g. Is it an animal?')} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
                    <Btn submit disabled={myLeft <= 0} className="shrink-0 !px-4">{q.trim() ? t('Ask') : t('Ask aloud')}</Btn>
                  </form>
                )}
                {v.asked && lastQ && (
                  <div className="mt-3 space-y-2">
                    <div className="text-[18px]">Q{lastQ.n}. {lastQ.text || t('(asked out loud)')}</div>
                    {!myTurn && <Stamps mine={lastQ.answers[me]} onAnswer={(answer) => actions.act({ a: 'answer', answer })} />}
                    {myTurn && <p className="text-[13px]" style={{ color: DIM }}>{t('Answers in: {n}', { n: Object.keys(lastQ.answers).length })} · {t('the turn passes once everyone has answered')}</p>}
                  </div>
                )}
                {(myTurn || actions.isHost) && <button type="button" onClick={() => actions.act({ a: 'pass' })} className="mt-3 text-[12px] underline underline-offset-4" style={{ color: DIM }}>{myTurn ? t('Pass to the next player') : t('Skip this turn (host)')} →</button>}
              </motion.div>
              {turnCase && <Notepad c={turnCase} v={v} highlightLast />}
              {toAccept && (
                <button type="button" onClick={() => actions.act({ a: 'accept' })} className="w-full rounded-[8px] border border-[#3fae5a]/60 bg-[#3fae5a]/10 py-2 text-[13px] text-[#9be0ad]">✓ {t('{name} guessed “{g}”: count it as correct', { name: name(toAccept.guesser), g: toAccept.guesses[toAccept.guesses.length - 1].text })}</button>
              )}
              {/* my own case */}
              {mine && !mine.solved && !mine.gaveUp && (
                <div className="space-y-2 rounded-[12px] bg-black/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-['Anton'] text-[16px] uppercase tracking-wide">{t('Your case')}</span>
                    <span className="text-[12px]" style={{ color: DIM }}>{mine.kind === 'number' ? t('A number') : t('A word')}{mine.hint ? ` · ${t('Hint')}: ${mine.hint}` : ''}{Number.isFinite(myLeft) ? ` · ${t('{n} left', { n: myLeft })}` : ''}</span>
                  </div>
                  <GuessBox c={mine} onGuess={(text) => actions.act({ a: 'guess', text })} onGiveUp={() => actions.act({ a: 'giveup' })} />
                  {!myTurn && mine.questions.length > 0 && <details className="text-[13px]"><summary className="cursor-pointer" style={{ color: DIM }}>{t('Your notes')} ({mine.questions.length})</summary><div className="mt-2"><Notepad c={mine} v={v} /></div></details>}
                </div>
              )}
              {mine && (mine.solved || mine.gaveUp) && <div className="rounded-[10px] bg-black/35 p-3 text-center text-[14px]">{mine.solved ? `✓ ${t('You cracked yours! Keep answering for the others.')}` : t('You gave up. Keep answering for the others.')}</div>}
            </>
          )}
          {v.phase === 'gameOver' && (
            <FinalBoard v={v}>
              <div className="space-y-1.5">
                {v.history.map((c) => <div key={c.guesser} className="flex items-center justify-between rounded-[8px] bg-black/30 px-3 py-1.5 text-[13px]"><span>{name(c.guesser)}</span><span className="font-['Anton'] uppercase" style={{ color: c.solved ? '#9be0ad' : '#ff8a7a' }}>{c.secret} {c.solved ? `✓ ${c.questions.length}Q` : '✗'}</span></div>)}
              </div>
              <div className="flex gap-2">
                {actions.isHost && <Btn className="flex-1" onClick={actions.playAgain}>{t('Back to the lobby')}</Btn>}
                <Btn tone="ghost" className="flex-1" onClick={actions.leave}>{t('Leave')}</Btn>
              </div>
            </FinalBoard>
          )}
        </div>
      </div>
    </CcScene>
  );
}

/** Turns mode on one phone: everyone writes in turn, then the phone goes round one question at a time. */
function TurnsLocal({ s, rerender, stage, setStage, onAgain, onNewTable }: { s: CcState; rerender: () => void; stage: LocalStage; setStage: (st: LocalStage) => void; onAgain: () => void; onNewTable: () => void }) {
  const nameOf = (id?: string | null) => s.players.find((p) => p.id === id)?.name ?? '?';
  const [peek, setPeek] = useState(false);
  const [who, setWho] = useState<string | null>(null);
  const view = buildCcView(s, '__table__');
  const write = s.cases.find((c) => !c.secret);
  const a = asker(s);
  const guesser = who && s.cases.find((c) => c.guesser === who && !c.solved && !c.gaveUp) ? who : a;
  const gc = s.cases.find((c) => c.guesser === guesser);
  const ac = s.cases.find((c) => c.guesser === a);
  const max = s.settings.maxQuestions;
  const aLeft = ac && max ? Math.max(0, max - ac.questions.length) : Infinity;
  const open = s.cases.filter((c) => !c.solved && !c.gaveUp).map((c) => c.guesser);
  const lineup: CcView = { ...view, me: '__table__', cases: view.cases.map((c) => ({ ...c, secret: s.phase === 'gameOver' ? c.secret : null })) };
  return (
    <CcScene>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => navigate('/coldcase')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40"><Icon name="back" size={18} /></button>
          <div className="text-center"><div className="font-['Anton'] text-[22px] uppercase tracking-wide">Cold Case</div><div className="text-[11px] tracking-[0.3em]" style={{ color: DIM }}>{t('Turns')}</div></div>
          <Timer endsAt={s.phase === 'ask' ? s.phaseEndsAt : null} />
          {!(s.phase === 'ask' && s.phaseEndsAt) && <span className="w-10" />}
        </div>
        <div className="mt-[26vh]"><TurnsLineup v={lineup} me="__table__" /></div>
        <div className="mt-4 space-y-4">
          {s.phase === 'set' && write && (stage === 'pass' ? (
            <div className="space-y-3 rounded-[12px] bg-black/45 p-5 text-center">
              <div className="text-[40px]">📱➡️</div>
              <div className="font-['Anton'] text-[24px] uppercase">{t('Pass the phone to {name}', { name: nameOf(write.setter) })}</div>
              <p className="text-[14px]" style={{ color: LAMP }}>{t('{name}, look away while the secret is written!', { name: nameOf(write.guesser) })}</p>
              <Btn className="w-full" onClick={() => setStage('play')}>{t("I'm {name}", { name: nameOf(write.setter) })}</Btn>
            </div>
          ) : (
            <SecretForm key={write.setter} guesserName={nameOf(write.guesser)} lang={s.settings.lang} onSeal={(kind, secret, hint) => { ccSet(s, write.setter, kind, secret, hint, Date.now()); sfx.stamp(); setStage('pass'); rerender(); }} />
          ))}
          {s.phase === 'ask' && a && ac && (
            <>
              <motion.div key={`${a}-${ac.questions.length}`} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-3 rounded-[12px] p-4" style={{ background: `${LAMP}1f`, boxShadow: `inset 0 0 0 1.5px ${LAMP}` }}>
                <div className="font-['Anton'] text-[22px] uppercase tracking-wide">{t("{name}'s turn", { name: nameOf(a) })}</div>
                <p className="text-[13px]" style={{ color: DIM }}>{t('{name} asks ONE question out loud. Everyone answers: Yes, No, Maybe or Don’t know.', { name: nameOf(a) })}</p>
                <button type="button" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} className="w-full select-none rounded-[8px] bg-black/40 py-2 text-[13px]">
                  {peek ? <span className="font-['Anton'] text-[22px] uppercase" style={{ color: LAMP }}>{ac.secret}</span> : <>👁 {t('Hold to peek at the secret ({name}, look away!)', { name: nameOf(a) })}</>}
                </button>
                <Btn className="w-full" disabled={aLeft <= 0} onClick={() => { ccAsk(s, a, '', Date.now()); ccPass(s, a); sfx.select(); rerender(); }}>✓ {t('Asked & answered: next player')} {Number.isFinite(aLeft) ? `(${aLeft})` : ''}</Btn>
                <button type="button" onClick={() => { ccPass(s, a); rerender(); }} className="text-[12px] underline underline-offset-4" style={{ color: DIM }}>{t('Skip this turn')} →</button>
              </motion.div>
              {/* anyone may guess at any time */}
              <div className="space-y-2 rounded-[12px] bg-black/40 p-3">
                <div className="font-['Anton'] text-[16px] uppercase tracking-wide">{t('Who wants to guess?')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {open.map((id) => <button key={id} type="button" onClick={() => setWho(id)} className="rounded-[6px] px-2.5 py-1 text-[13px]" style={guesser === id ? { background: LAMP, color: '#2a1a05' } : { background: 'rgba(255,255,255,0.08)' }}>{nameOf(id)}</button>)}
                </div>
                {gc && guesser && <GuessBox key={guesser} c={{ ...gc, secret: null, written: true }} onGuess={(text) => { ccGuess(s, guesser, text, Date.now()); rerender(); }} onGiveUp={() => { ccGiveUp(s, guesser, Date.now()); setWho(null); rerender(); }} />}
                {gc && gc.guesses.length > 0 && !gc.guesses[gc.guesses.length - 1].correct && (
                  <button type="button" onClick={() => { ccAccept(s, gc.setter, Date.now()); rerender(); }} className="w-full rounded-[8px] border border-[#3fae5a]/60 bg-[#3fae5a]/10 py-2 text-[13px] text-[#9be0ad]">✓ {t('{name}: count “{g}” as correct', { name: nameOf(gc.setter), g: gc.guesses[gc.guesses.length - 1].text })}</button>
                )}
              </div>
            </>
          )}
          {s.phase === 'gameOver' && (
            <FinalBoard v={{ ...view, me: '__table__' }}>
              <div className="space-y-1.5">
                {s.cases.map((c) => <div key={c.guesser} className="flex items-center justify-between rounded-[8px] bg-black/30 px-3 py-1.5 text-[13px]"><span>{nameOf(c.guesser)}</span><span className="font-['Anton'] uppercase" style={{ color: c.solved ? '#9be0ad' : '#ff8a7a' }}>{c.secret} {c.solved ? `✓ ${c.questions.length}Q` : '✗'}</span></div>)}
              </div>
              <div className="flex gap-2">
                <Btn className="flex-1" onClick={onAgain}>{t('Play again')}</Btn>
                <Btn tone="ghost" className="flex-1" onClick={onNewTable}>{t('New table')}</Btn>
              </div>
            </FinalBoard>
          )}
        </div>
      </div>
    </CcScene>
  );
}
