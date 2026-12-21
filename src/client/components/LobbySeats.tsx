import { Button, Modal } from './ui';
import { SettingsForm } from './SettingsForm';
import { defaultSettings } from '../../engine';
import type { GameSettings } from '../../engine';
import { CodeCard } from './LobbyCode';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { LobbyPlayerInfo } from '../../shared/protocol';
import { parseCard, parsePolaroid } from '../lib/cosmetics';
import { useCalm } from '../lib/motion';
import { t } from '../lib/i18n';
import { Avatar } from './Avatar';
import { CardBack, PolaroidExtras, pinStyle, polaroidStyle } from './Skins';

/* The Mafia and Undercover lobbies, dressed like their games (as Deep Cover and Profiler are):
 *  - Mafia: everyone is a face-down role card with their name above it, in their own card skin; the host's card wears a crown.
 *  - Undercover: everyone is a polaroid pinned to one string across the board, in their own polaroid skin; empty pins show "?".
 * The skins travel in each player's worn tag, so nothing new goes over the wire. */

type P = LobbyPlayerInfo;
export type SeatProps = { players: P[]; me: string | null; hostId: string; empty: number; onOpen: (p: P) => void; extra?: (p: P) => ReactNode };

/** the width of a box, kept up to date */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(360);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const read = () => { if (el.offsetWidth > 0) setW(el.offsetWidth); };
    read();
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/* ---------------------------------------------------------------- Mafia */

/** the back of a card for a player with no card skin: Nightfalls' own, a crescent over a fedora on burgundy */
function HouseBack() {
  return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'radial-gradient(70% 50% at 50% 40%, rgba(232,180,90,0.22), transparent 70%), repeating-linear-gradient(45deg, rgba(232,180,90,0.07) 0 6px, transparent 6px 12px), linear-gradient(180deg, #3a0d14, #1a0508)' }}>
      <span className="absolute inset-[6%] rounded-[3px]" style={{ boxShadow: '0 0 0 1.5px rgba(232,180,90,0.7) inset, 0 0 0 4px rgba(232,180,90,0.15) inset' }} />
      <svg viewBox="0 0 60 60" width="56%" aria-hidden>
        <path d="M40 8 A14 14 0 1 0 40 34 A11 11 0 1 1 40 8 Z" fill="#e8b45a" opacity="0.9" />
        <path d="M10 46 Q30 38 50 46 Q44 49 30 49 Q16 49 10 46 Z M18 44 Q20 30 30 30 Q40 30 42 44 Z" fill="#0d0405" stroke="#e8b45a" strokeWidth="1.2" />
        <path d="M19 41 Q30 37 41 41" stroke="#8a1a30" strokeWidth="3" fill="none" />
      </svg>
    </div>
  );
}
/** the host's crown, tipped on the card's top-right corner */
const Crown = () => (
  <svg viewBox="0 0 40 30" width="34" height="26" aria-label={t('Host')} className="absolute -right-3 -top-4 z-10" style={{ transform: 'rotate(18deg)', filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.6))' }}>
    <path d="M4 26 L2 8 L12 16 L20 3 L28 16 L38 8 L36 26 Z" fill="#f2c94c" stroke="#8a6420" strokeWidth="1.6" strokeLinejoin="round" />
    <rect x="4" y="22" width="32" height="5" rx="1.5" fill="#d9a63a" stroke="#8a6420" strokeWidth="1.2" />
    {[[2, 8], [20, 3], [38, 8]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill={i === 1 ? '#e0204a' : '#9fd8ff'} stroke="#fff6dc" strokeWidth="0.8" />)}
  </svg>
);

export function MafiaSeats({ players, me, hostId, empty, onOpen, extra }: SeatProps) {
  const calm = useCalm();
  const [ref, width] = useWidth<HTMLDivElement>();
  // as many cards across as fit, between 3 and 6, each at least 84px wide
  const across = Math.max(2, Math.min(5, Math.floor((width + 18) / 168) || 2));
  const w = Math.min(196, Math.floor((width - (across - 1) * 18) / across));
  const h = Math.round(w * 1.43);
  return (
    <div ref={ref} data-lobby="mafia" className="flex flex-wrap justify-center gap-x-[14px] gap-y-5 pt-2">
      {players.map((p, i) => {
        const c = parseCard(p.frame);
        return (
          <motion.div key={p.id} layout className="relative flex flex-col items-center" style={{ width: w }}
            initial={calm ? false : { y: -60, opacity: 0, rotate: -12 }} animate={{ y: 0, opacity: p.connected ? 1 : 0.5, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 20, delay: i * 0.05 }}>
            <div className="mb-1.5 w-full truncate text-center text-[13px] font-bold uppercase tracking-[0.08em]" title={p.name}>{p.name}{p.id === me ? ` · ${t('you')}` : ''}</div>
            <motion.button type="button" data-seat={p.id} onClick={() => onOpen(p)} whileHover={calm ? undefined : { y: -6, rotate: -1.5 }} whileTap={{ scale: 0.95 }}
              className="relative rounded-[4px]" style={{ width: w, height: h, boxShadow: c ? `0 0 0 1px ${c.skin.edge}, 0 0 16px ${c.skin.edge}55, 0 12px 20px -10px rgba(0,0,0,0.9)` : '0 0 0 1px rgba(232,180,90,0.5), 0 12px 20px -10px rgba(0,0,0,0.9)' }}>
              <span className="absolute inset-0 overflow-hidden rounded-[4px]">{c ? <CardBack skin={c.skin} compact={w < 150} cons={c.cons} /> : <HouseBack />}</span>
              {p.id === hostId && <Crown />}
              {!p.connected && <span className="absolute inset-x-1 bottom-2 rounded-full bg-black/70 px-1 py-0.5 text-center text-[10px] text-white">{t('reconnecting\u2026')}</span>}
            </motion.button>
            {extra?.(p)}
          </motion.div>
        );
      })}
      {Array.from({ length: empty }, (_, i) => (
        <div key={`e${i}`} className="flex flex-col items-center" style={{ width: w }}>
          <div className="mb-1.5 text-[13px] font-bold uppercase tracking-[0.08em] text-muted">{t('waiting')}</div>
          <div className="flex items-center justify-center rounded-[4px] border-2 border-dashed border-line/70 font-display text-[28px] text-muted" style={{ width: w, height: h }}>?</div>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Undercover */

function Polaroid({ p, me, size, hostId, onOpen, i }: { p?: P; me: string | null; size: number; hostId: string; onOpen?: () => void; i: number }) {
  const calm = useCalm();
  const pol = p ? parsePolaroid(p.frame)?.pol : undefined;
  const tilt = ((i * 37) % 9) - 4;
  return (
    <motion.div className="relative" style={{ transformOrigin: '50% 0%' }}
      initial={calm ? false : { y: -40, opacity: 0, rotate: tilt * 3 }} animate={calm ? { rotate: tilt, opacity: p && !p.connected ? 0.5 : 1 } : { y: 0, opacity: p && !p.connected ? 0.5 : 1, rotate: [tilt, tilt + 2.5, tilt - 1.5, tilt] }}
      transition={calm ? undefined : { y: { type: 'spring', stiffness: 260, damping: 18, delay: i * 0.06 }, opacity: { duration: 0.3 }, rotate: { duration: 5 + (i % 3), repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 } }}>
      <button type="button" data-seat={p?.id} disabled={!p} onClick={onOpen} className={`polaroid relative ${p ? '' : 'opacity-70'}`} style={polaroidStyle(pol)}>
        <span aria-hidden className="absolute -top-[7px] left-1/2 z-10 -ml-[7px] h-[14px] w-[14px] rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a80 0 18%, #e0241b 40%, #8e0f0b 100%)', boxShadow: '0 3px 4px rgba(0,0,0,0.6)', ...pinStyle(pol) }} />
        <PolaroidExtras pol={pol} />
        <div className="relative flex items-center justify-center overflow-hidden bg-[#2a2624]" style={{ width: size, height: size }}>
          {p ? <Avatar index={p.avatar} photo={p.photo} size={size} ring={false} /> : <span className="font-['Permanent_Marker'] text-[34px] text-[#efe9df]/60">?</span>}
          <span className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(255,255,255,0.18), transparent 40%, rgba(0,0,0,0.15))' }} />
          {p && p.id === hostId && <span className="absolute left-1 top-1 rotate-[-8deg] rounded-[2px] bg-[#d01f1f] px-1 font-['Anton'] text-[10px] uppercase tracking-[0.08em] text-white">{t('Host')}</span>}
        </div>
        <div className="marker absolute inset-x-1 bottom-0.5 z-[7] truncate text-center text-[13px] leading-[18px] text-[#1c1816]" style={pol ? { color: pol.ink } : undefined}>{p ? `${p.name}${p.id === me ? ' ·' : ''}` : t('waiting')}</div>
      </button>
    </motion.div>
  );
}

export function UcSeats({ players, me, hostId, empty, onOpen, extra }: SeatProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const size = width < 420 ? 96 : width < 900 ? 116 : 132;
  const cell = size + 44;
  const across = Math.max(2, Math.floor(width / cell) || 2);
  const slots: (P | undefined)[] = [...players, ...Array.from({ length: empty }, () => undefined)];
  const rows: (P | undefined)[][] = [];
  for (let k = 0; k < slots.length; k += across) rows.push(slots.slice(k, k + across));
  return (
    <div ref={ref} data-lobby="undercover" className="space-y-7 pt-3">
      {width > 0 && rows.map((row, r) => {
        // one string sagging across the row; every polaroid hangs from a pin on it
        const xs = row.map((_, k) => (k + 0.5) * (width / across));
        const sag = (x: number) => { const f = x / width; return 6 + 56 * f * (1 - f); };
        const d = `M0 6 Q${width / 2} 34 ${width} 6`;
        return (
          <div key={r} className="relative" style={{ paddingTop: 0 }}>
            <svg className="pointer-events-none absolute left-0 top-0 z-[1]" width={width} height="40" aria-hidden style={{ overflow: 'visible' }}>
              <path d={d} fill="none" stroke="#efe2c8" strokeWidth="2" opacity="0.85" />
              <path d={d} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="2" transform="translate(0 2)" />
            </svg>
            <div className="relative flex">
              {row.map((p, k) => (
                <div key={p?.id ?? `e${r}-${k}`} className="flex flex-col items-center" style={{ width: width / across, paddingTop: sag(xs[k]) }}>
                  <Polaroid p={p} me={me} size={size} hostId={hostId} onOpen={p ? () => onOpen(p) : undefined} i={r * across + k} />
                  {p && extra?.(p)}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- preview only
 * Rooms can't open inside the preview, so the preview page sets window.__nfPreview and offers buttons that open these
 * lobbies with made-up players. Nothing shows on the real site. */
const DEMO_CARDS = ['card-xmas', 'card-royal', '', 'card-aurora', 'card-casino', '', 'card-sakura', 'card-jade'];
const DEMO_POLS = ['pol-xmas', 'pol-royal', '', 'pol-holo', 'pol-sakura', '', 'pol-blueprint', 'pol-lilac'];
const DEMO_NAMES = ['dittdut', 'raka', 'nadia', 'bimo', 'sasa', 'kevin', 'tari', 'yoga'];
export function LobbyDemo() {
  const [which, setWhich] = useState<string | null>(null);
  const [n, setN] = useState(5);
  const [sets, setSets] = useState(false);
  const [chat, setChat] = useState(false);
  const [gs, setGs] = useState<GameSettings>(() => defaultSettings(6));
  useEffect(() => {
    const read = () => setWhich(location.hash === '#lobby-demo-mafia' ? 'mafia' : location.hash === '#lobby-demo-uc' ? 'uc' : null);
    read(); window.addEventListener('hashchange', read); return () => window.removeEventListener('hashchange', read);
  }, []);
  if (!which) return null;
  const uc = which === 'uc';
  const players: P[] = DEMO_NAMES.slice(0, n).map((name, i) => ({ id: `d${i}`, name, avatar: i * 3, isHost: i === 0, connected: i !== 4, frame: uc ? (DEMO_POLS[i] ? `~${DEMO_POLS[i]}#${i % 3}` : undefined) : (DEMO_CARDS[i] ? `^${DEMO_CARDS[i]}#${i % 4}` : undefined) } as P));
  const Seats = uc ? UcSeats : MafiaSeats;
  return (
    <div className={`fixed inset-0 z-[9000] overflow-y-auto ${uc ? 'uc' : 'mf-lobby'}`} style={{ background: uc ? 'radial-gradient(120% 80% at 50% 0%, #b8865a, #7a5532 60%, #4a3018)' : 'radial-gradient(120% 80% at 50% 0%, #1a1014, #060607)' }}>
      <div className="mx-auto max-w-[760px] px-4 pb-24 pt-6">
        <div className="mb-4 flex items-center gap-2">
          <button type="button" className="rounded-full bg-black/50 px-3 py-1.5 text-[13px] text-white" onClick={() => { location.hash = ''; }}>‹ {t('Back')}</button>
          <span className="flex-1 text-center text-[15px] font-bold text-white">{uc ? 'Lobby Undercover' : 'Lobby Mafia'} · {t('preview')}</span>
          <button type="button" className="rounded-full bg-black/50 px-3 py-1.5 text-[13px] text-white" onClick={() => setN(n >= 8 ? 2 : n + 1)}>{n} {t('players')}</button>
        </div>
        <CodeCard demo kind={uc ? 'uc' : 'mafia'} code="K7Q2" onCopyCode={() => undefined} onCopyLink={() => undefined} onInvite={() => undefined} />
        <section className="glass p-4"><header className="mb-3 border-b border-line/50 pb-2"><h3 className="label">{t('Players')}</h3></header>
        <Seats players={players} me="d0" hostId="d0" empty={Math.max(0, (uc ? 3 : 4) - n)} onOpen={() => undefined} extra={(p) => p.id !== 'd0' ? <div className="mt-1.5 text-[11px] text-danger">{t('remove')}</div> : null} />
        </section>
        {!uc && <div className="mt-4 flex gap-2"><Button size="lg" disabled>{t('Start game')}</Button><Button size="lg" variant="ghost" onClick={() => setSets(true)}>{t('Game settings')}</Button></div>}
        <button type="button" onClick={() => setChat(true)} className="fixed bottom-5 right-4 z-40 flex h-14 items-center gap-2 rounded-full px-5 text-[15px] font-bold" style={uc ? { background: '#efe9df', color: '#1c1816' } : { background: 'linear-gradient(180deg, #2a0e14, #12070a)', color: '#f6e7c1', boxShadow: '0 0 0 1.5px #d4af37' }}><span aria-hidden className="text-[20px]">💬</span>{t('Chat')}</button>
        <Modal open={chat} onClose={() => setChat(false)} title={t('Lobby chat')}><div className="flex h-[40vh] items-center justify-center text-[13px] text-muted">{t('Say something to the town.')}</div></Modal>
        <Modal wide open={sets} onClose={() => setSets(false)} title={t('Game settings')}><div className="scrollbar-thin max-h-[72vh] overflow-y-auto pr-1"><SettingsForm settings={gs} playerCount={6} mode="online" onChange={(p) => setGs((x) => ({ ...x, ...p }))} /></div><Button className="mt-3 w-full" onClick={() => setSets(false)}>{t('Done')}</Button></Modal>
      </div>
    </div>
  );
}
