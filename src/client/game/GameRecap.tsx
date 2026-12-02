import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { ClientView, Death, RecapAct, RoleId, VoteResult } from '../../engine';
import { ROLES } from '../../engine';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { PROMPT_TITLE } from './NightScreen';
import { t } from '../lib/i18n';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';

/* ============================================================ the whole story
 * Once the game is over everyone sees what really happened: every night's choices (who the Mafia went for,
 * who the Doctor protected, every secret move), who died and why, and every day's vote. The best moments
 * are picked out on top, and the whole thing can be shared as a picture. */

type P = ClientView['players'][number];
const CAUSE: Record<Death['cause'], string> = {
  mafia: 'killed by the Mafia', sheriff: 'shot by the Sheriff', vote: 'voted out', guilt: 'died of guilt', bomb: 'caught in a bomb blast',
  heartbreak: 'died of a broken heart', serial: 'killed by the Serial Killer', veteran: 'shot by the Veteran', exposed: 'exposed', curse: 'cursed by the Jester', laststand: 'taken down in a last stand'
};
// choices that are not worth a line in the story (where someone hid, the Mafia's chosen weapon)
const QUIET = new Set(['hide', 'scene']);
const teamColor = (role: RoleId | null) => (!role ? '#bbb' : ROLES[role].team === 'mafia' ? '#ff5a6a' : ROLES[role].team === 'town' ? '#9fd8ff' : '#c49cff');

export interface Moment { icon: string; text: string; tone: string }

/** The best bits: saves, the Mafia caught, a Sheriff's lucky shot, first blood. */
export function moments(view: ClientView): Moment[] {
  const r = view.recap;
  if (!r) return [];
  const name = (id?: string | null) => view.players.find((p) => p.id === id)?.name ?? '?';
  const role = (id?: string | null) => view.players.find((p) => p.id === id)?.role ?? null;
  const out: Moment[] = [];
  for (const n of r.nights) {
    const hit = n.acts.find((a) => a.kind === 'mafia' && a.target)?.target;
    const doc = n.acts.find((a) => a.kind === 'doctor' && a.target === hit);
    if (hit && doc && n.healed) out.push({ icon: '🩺', text: t('{a} saved {b} from the Mafia on night {n}', { a: name(doc.by), b: name(hit), n: n.night }), tone: '#7fe0a0' });
    for (const d of n.deaths) {
      if (d.cause === 'sheriff' && role(d.playerId) && ROLES[role(d.playerId)!].team === 'mafia') out.push({ icon: '🎯', text: t('{a} shot {b}, who was Mafia', { a: name(d.by), b: name(d.playerId) }), tone: '#ffd24a' });
    }
  }
  const first = r.nights.find((n) => n.deaths.length);
  if (first) out.push({ icon: '🩸', text: t('First blood: {b} on night {n}', { b: name(first.deaths[0].playerId), n: first.night }), tone: '#ff5a6a' });
  for (const v of r.votes) {
    if (!v.eliminated || v.revote) continue;
    const ro = role(v.eliminated);
    if (ro && ROLES[ro].team === 'mafia') out.push({ icon: '⚖️', text: t('The town caught {b} on day {n}', { b: name(v.eliminated), n: v.day }), tone: '#9fd8ff' });
    else if (ro && ROLES[ro].team === 'town') out.push({ icon: '😬', text: t('The town voted out {b}, who was innocent', { b: name(v.eliminated) }), tone: '#ffb38a' });
  }
  return out.slice(0, 4);
}

export function GameRecap({ view }: { view: ClientView }) {
  const r = view.recap;
  const [open, setOpen] = useState(true);
  const byId = useMemo(() => Object.fromEntries(view.players.map((p) => [p.id, p])), [view.players]);
  if (!r || (!r.nights.length && !r.votes.length)) return null;
  const story = buildStory(r.nights, r.votes);
  const best = moments(view);
  return (
    <section className="glass mt-4 p-4" data-recap>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl uppercase tracking-widest">{t('The whole story')}</h2>
        <div className="flex gap-2">
          <button type="button" data-share-recap onClick={() => { sfx.click(); void shareRecap(view); }} className="chip !px-3 !py-1.5 text-xs font-bold">📤 {t('Share')}</button>
          <button type="button" onClick={() => setOpen((o) => !o)} className="chip !px-3 !py-1.5 text-xs">{open ? t('Hide') : t('Show')}</button>
        </div>
      </div>
      {best.length > 0 && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {best.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }} className="flex items-center gap-2 border px-3 py-2 text-sm" style={{ borderColor: `${m.tone}66`, background: `${m.tone}12` }}>
              <span className="text-lg">{m.icon}</span><span>{m.text}</span>
            </motion.div>
          ))}
        </div>
      )}
      {open && (
        <ol className="relative mt-4 space-y-3 border-l border-line/60 pl-4">
          {story.map((s, i) => (
            <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(1.2, 0.05 * i) }} className="relative">
              <span className="absolute -left-[23px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full" style={{ background: s.kind === 'night' ? '#3a3f7a' : '#c78a3a', boxShadow: `0 0 8px ${s.kind === 'night' ? '#6a7aff' : '#ffb84a'}` }} />
              <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted">{s.kind === 'night' ? `🌙 ${t('Night {n}', { n: s.n })}` : `☀️ ${t('Day {n}', { n: s.n })}`}</div>
              {s.kind === 'night' ? <NightBlock acts={s.acts} deaths={s.deaths} healed={s.healed} byId={byId} /> : <DayBlock v={s.v} byId={byId} />}
            </motion.li>
          ))}
        </ol>
      )}
    </section>
  );
}

type Step = { kind: 'night'; n: number; acts: RecapAct[]; deaths: Death[]; healed?: boolean } | { kind: 'day'; n: number; v: VoteResult };
function buildStory(nights: NonNullable<ClientView['recap']>['nights'], votes: VoteResult[]): Step[] {
  const out: Step[] = [];
  const days = Array.from(new Set([...nights.map((n) => n.night), ...votes.map((v) => v.day)])).sort((a, b) => a - b);
  for (const d of days) {
    const n = nights.find((x) => x.night === d);
    if (n) out.push({ kind: 'night', n: d, acts: n.acts.filter((a) => !QUIET.has(a.kind)), deaths: n.deaths, healed: n.healed });
    for (const v of votes.filter((x) => x.day === d)) out.push({ kind: 'day', n: d, v });
  }
  return out;
}

function Who({ p }: { p?: P }) {
  if (!p) return <span className="font-semibold">?</span>;
  return (
    <span className="inline-flex items-center gap-1.5 align-middle">
      <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={20} ring={false} />
      <span className="font-semibold">{p.name}</span>
      {p.role && <span className="text-[10px] uppercase tracking-wider" style={{ color: teamColor(p.role) }}>{t(ROLES[p.role].name)}</span>}
    </span>
  );
}

function NightBlock({ acts, deaths, healed, byId }: { acts: RecapAct[]; deaths: Death[]; healed?: boolean; byId: Record<string, P> }) {
  // the Mafia vote together: one line per target
  const mafia = acts.filter((a) => a.kind === 'mafia');
  const mafiaTargets = Array.from(new Set(mafia.map((a) => a.target).filter(Boolean))) as string[];
  const rest = acts.filter((a) => a.kind !== 'mafia');
  const target = (id: string | null | undefined) => (id ? byId[id] ? <Who p={byId[id]} /> : <span className="font-semibold">{t(id)}</span> : null);
  return (
    <div className="mt-1.5 space-y-1.5 text-sm">
      {mafiaTargets.map((tg) => (
        <div key={tg} className="flex flex-wrap items-center gap-1.5"><Icon name="mafia" size={14} className="text-danger" /><span className="text-danger">{t('The Mafia went for')}</span>{target(tg)}</div>
      ))}
      {rest.map((a, i) => {
        const meta = (PROMPT_TITLE as Record<string, { verb: string }>)[a.kind];
        return (
          <div key={i} className="flex flex-wrap items-center gap-1.5 text-fg/90">
            <Who p={byId[a.by]} />
            <span className="text-muted">→ {t(meta?.verb ?? a.kind)}</span>
            {target(a.target)}
            {a.second && <>{byId[a.second] ? <><span className="text-muted">&</span>{target(a.second)}</> : <span className="text-muted">({t(a.second)})</span>}</>}
          </div>
        );
      })}
      {!acts.length && <div className="text-muted">{t('A quiet night.')}</div>}
      {healed && <div className="text-[#7fe0a0]">🩺 {t('A life was saved.')}</div>}
      {deaths.map((d) => (
        <div key={d.playerId} className="flex flex-wrap items-center gap-1.5 text-danger">💀 {target(d.playerId)} <span>{t(CAUSE[d.cause] ?? d.cause)}</span></div>
      ))}
    </div>
  );
}

function DayBlock({ v, byId }: { v: VoteResult; byId: Record<string, P> }) {
  const groups = new Map<string, string[]>();
  for (const r of v.votes) { const k = r.targetId ?? 'skip'; groups.set(k, [...(groups.get(k) ?? []), r.voterId]); }
  const rows = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  return (
    <div className="mt-1.5 space-y-1.5 text-sm">
      {v.eliminated ? <div className="flex flex-wrap items-center gap-1.5">⚖️ <Who p={byId[v.eliminated]} /> <span>{t('was voted out')}</span></div> : <div className="text-muted">{v.revote ? t('A tie: the vote went again.') : t('Nobody was voted out.')}</div>}
      {rows.length > 0 && (
        <div className="space-y-1 border-l-2 border-line/40 pl-2 text-xs text-muted">
          {rows.map(([tg, voters]) => (
            <div key={tg} className="flex flex-wrap items-center gap-1">
              <span className="font-bold text-fg">{tg === 'skip' ? t('Skip') : byId[tg]?.name ?? '?'}</span>
              <span>· {voters.length} ·</span>
              <span>{voters.map((id) => byId[id]?.name ?? '?').join(', ')}</span>
            </div>
          ))}
        </div>
      )}
      {v.extraDeaths.map((d) => <div key={d.playerId} className="flex flex-wrap items-center gap-1.5 text-danger">💀 <Who p={byId[d.playerId]} /> <span>{t(CAUSE[d.cause] ?? d.cause)}</span></div>)}
    </div>
  );
}

/* ------------------------------------------------------------ the picture to share */
/** Draws the result, the best moments and everyone's role on a 1080×1920 card (the size of a phone story). */
export async function recapImage(view: ClientView): Promise<Blob | null> {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); if (!g) return null;
  const win = view.winner;
  const mafiaWon = win?.team === 'mafia';
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, mafiaWon ? '#3a0610' : '#0c1430'); bg.addColorStop(1, '#05060c');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // moon and stars
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + ((i * 37) % 10) / 14})`; g.beginPath(); g.arc((i * 151) % W, (i * 97) % 520, 1 + (i % 3), 0, Math.PI * 2); g.fill(); }
  const moon = g.createRadialGradient(860, 190, 10, 880, 200, 120); moon.addColorStop(0, mafiaWon ? '#ffb0b0' : '#fffbe6'); moon.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = moon; g.beginPath(); g.arc(880, 200, 120, 0, Math.PI * 2); g.fill();
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.65)'; g.font = '600 30px system-ui, sans-serif'; g.fillText('NIGHTFALLS · MAFIA', 72, 110);
  g.fillStyle = mafiaWon ? '#ff5a6a' : '#ffffff'; g.font = '900 92px system-ui, sans-serif';
  const title = !win ? '' : win.team === 'draw' ? t('Draw') : win.team === 'town' ? t('The Town Wins') : win.team === 'mafia' ? t('The Mafia Wins') : t('{team} Wins', { team: win.team });
  wrap(g, title.toUpperCase(), 72, 220, W - 360, 96);
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '500 32px system-ui, sans-serif';
  g.fillText(`${t(view.day === 1 ? '{n} day' : '{n} days', { n: view.day })} · ${t('{n} players', { n: view.players.length })}`, 72, 400);
  // the best moments
  let y = 480;
  g.font = '700 30px system-ui, sans-serif'; g.fillStyle = '#ffd98a'; g.fillText(t('Best moments').toUpperCase(), 72, y); y += 20;
  for (const m of moments(view)) {
    y += 58;
    g.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(g, 60, y - 42, W - 120, 56, 14); g.fill();
    g.fillStyle = '#fff'; g.font = '500 30px system-ui, sans-serif'; g.fillText(`${m.icon}  ${m.text}`.slice(0, 60), 80, y - 4);
  }
  // everyone's role
  y += 80;
  g.font = '700 30px system-ui, sans-serif'; g.fillStyle = '#ffd98a'; g.fillText(t('Who was who').toUpperCase(), 72, y); y += 20;
  const cols = 2, colW = (W - 144) / cols;
  view.players.slice(0, 16).forEach((p, i) => {
    const x = 72 + (i % cols) * colW, yy = y + 50 + Math.floor(i / cols) * 52;
    const won = !!win?.winners.includes(p.id);
    g.fillStyle = won ? '#ffd24a' : 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x + 10, yy - 10, 8, 0, Math.PI * 2); g.fill();
    const label = `${p.alive ? '' : '💀 '}${p.name}`.slice(0, 16);
    g.fillStyle = p.alive ? '#fff' : 'rgba(255,255,255,0.55)'; g.font = '600 30px system-ui, sans-serif'; g.fillText(label, x + 30, yy);
    const w = g.measureText(label).width;
    if (p.role) { g.fillStyle = teamColor(p.role); g.font = '500 24px system-ui, sans-serif'; g.fillText(t(ROLES[p.role].name), x + 30 + w + 14, yy); }
  });
  // how it went, in a few lines, if there is room
  y += 50 + Math.ceil(Math.min(16, view.players.length) / cols) * 52 + 40;
  const lines: string[] = [];
  const nm = (id?: string | null) => view.players.find((p) => p.id === id)?.name ?? '?';
  const r = view.recap;
  if (r) {
    const days = Array.from(new Set([...r.nights.map((n) => n.night), ...r.votes.map((v) => v.day)])).sort((a, b) => a - b);
    for (const d of days) {
      const n = r.nights.find((x) => x.night === d);
      if (n) lines.push(`🌙 ${t('Night {n}', { n: d })}: ${n.deaths.length ? n.deaths.map((x) => `💀 ${nm(x.playerId)}`).join(', ') : t('A quiet night.')}`);
      const v = r.votes.filter((x) => x.day === d && !x.revote).pop();
      if (v) lines.push(`☀️ ${t('Day {n}', { n: d })}: ${v.eliminated ? `⚖️ ${nm(v.eliminated)} ${t('was voted out')}` : t('Nobody was voted out.')}`);
    }
  }
  if (lines.length && y < H - 200) {
    g.textAlign = 'left'; g.font = '700 30px system-ui, sans-serif'; g.fillStyle = '#ffd98a'; g.fillText(t('How it went').toUpperCase(), 72, y);
    g.font = '500 28px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.85)';
    const room = Math.floor((H - 130 - y) / 44);
    const shown = lines.length > room ? [...lines.slice(0, room - 1), '…'] : lines;
    shown.forEach((l, i) => g.fillText(l.slice(0, 52), 72, y + 50 + i * 44));
  }
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = '500 28px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('nightfalls.my.id', W / 2, H - 50);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' '); let line = '';
  for (const w of words) { const test = line ? `${line} ${w}` : w; if (g.measureText(test).width > max && line) { g.fillText(line, x, y); line = w; y += lh; } else line = test; }
  g.fillText(line, x, y);
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export async function shareRecap(view: ClientView) {
  const blob = await recapImage(view);
  if (!blob) return;
  const file = new File([blob], 'nightfalls-mafia.png', { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  try {
    if (nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], title: 'Nightfalls', text: 'nightfalls.my.id' }); return; }
  } catch { /* cancelled */ return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'nightfalls-mafia.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(t('Picture saved'), 'success');
}
