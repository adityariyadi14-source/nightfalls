import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { Icon } from '../components/Icon';
import { LangSwitch } from '../components/LangSwitch';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { cardSkin, wallet } from '../lib/cosmetics';
import { todayKey } from '../../cases/engine';
import {
  BET_STEPS, bjDeal, bjDouble, bjHit, bjStand, CAUGHT_FINE, clampBet, closeness, colorOf, DIAL, dicePay, freshDay, handValue,
  HEAT_MAX, heatFor, HEIST_SECONDS, heistLoot, isRed, MIN_BET, RANKS, RED, rollDice, roulettePay, slotsPay, spinSlots, spinWheel,
  SUITS, SYMS, vaultCode, WHEEL
} from '../../casino/engine';
import type { Blackjack, Card, CasinoSave, DiceBet, RouletteBet, Sym } from '../../casino/engine';

/* ============================================================ The Lucky Lamp
 * The Mafia's casino under the city. Felt, brass and a neon sign; chips only, never coins. */

const FELT = '#0f4a33';
const BRASS = '#e8c66a';
const INK = '#f3ece0';
const DIM = '#b7ab92';
const rng = Math.random;

// ------------------------------------------------------------------ the purse
function useCasino() {
  const p = usePrefs();
  const s = freshDay(p.casino, todayKey());
  useEffect(() => { if (!p.casino || p.casino.day !== s.day) setPrefs({ casino: s }); }, [s.day]);
  const save = (patch: Partial<CasinoSave>) => {
    const cur = freshDay(getPrefs().casino, todayKey());
    const next = { ...cur, ...patch };
    next.best = Math.max(next.best, next.chips);
    setPrefs({ casino: next });
  };
  /** Take a stake off the table. False if the purse is short. */
  const stake = (n: number) => { const cur = freshDay(getPrefs().casino, todayKey()); if (n < MIN_BET || cur.chips < n) return false; save({ chips: cur.chips - n, spins: cur.spins + 1 }); return true; };
  /** Hand chips back after a round; a win warms the house up. */
  const settle = (payout: number, bet: number) => {
    const cur = freshDay(getPrefs().casino, todayKey());
    const heat = Math.min(HEAT_MAX, cur.heat + heatFor(payout - bet, bet));
    save({ chips: cur.chips + payout, heat });
  };
  return { s, save, stake, settle };
}

// ------------------------------------------------------------------ scenery
export function CasinoScene({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-full overflow-hidden pb-16" style={{ color: INK }}>
      <div className="pointer-events-none fixed inset-0" style={{ background: 'radial-gradient(60% 40% at 50% 0%, rgba(255,90,120,0.22), transparent 70%), radial-gradient(80% 60% at 50% 110%, rgba(232,198,106,0.12), transparent 70%), repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 46px), linear-gradient(180deg, #2a0d14, #170609 60%, #0b0305)' }} />
      <div className="relative">{children}</div>
    </div>
  );
}

function Neon() {
  return (
    <div className="mx-auto w-fit text-center">
      <div className="font-['Anton'] text-[clamp(2.2rem,10vw,3.6rem)] uppercase leading-none tracking-wide" style={{ color: '#fff0d6', textShadow: '0 0 2px #fff, 0 0 8px #ffb062, 0 0 22px rgba(255,90,60,0.7)' }}>The Lucky Lamp</div>
      <div className="mt-1 text-[11px] uppercase tracking-[0.45em]" style={{ color: '#ff9aa8', textShadow: '0 0 8px #ff3a52' }}>{t('Casino · members only')}</div>
    </div>
  );
}

function ChipIcon({ size = 18, color = '#d0342c' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <circle cx="20" cy="20" r="18" fill={color} stroke="#1a0508" strokeWidth="1.5" />
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x="18" y="2.5" width="4" height="7" fill="#fff" transform={`rotate(${i * 45} 20 20)`} />)}
      <circle cx="20" cy="20" r="10.5" fill="none" stroke="#fff" strokeWidth="1.4" strokeDasharray="2 2" />
      <circle cx="20" cy="20" r="8" fill={color} />
    </svg>
  );
}

/** The purse, ticking up and down as chips move. */
function Purse({ chips }: { chips: number }) {
  const mv = useMotionValue(chips);
  const shown = useTransform(mv, (v) => Math.round(v).toLocaleString('id-ID'));
  useEffect(() => { const c = animate(mv, chips, { duration: 0.6, ease: [0.22, 1, 0.36, 1] }); return c.stop; }, [chips]);
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8c66a]/40 bg-black/50 py-1 pl-1.5 pr-3 font-['Anton'] text-[17px] tracking-wide"><ChipIcon size={20} /><motion.span>{shown}</motion.span></span>;
}

function Heat({ heat }: { heat: number }) {
  const full = heat >= HEAT_MAX;
  return (
    <div className="w-full">
      <div className="flex justify-between text-[10px] uppercase tracking-[0.25em]" style={{ color: full ? '#ff7a6a' : DIM }}><span>👁 {t('Heat')}</span><span>{full ? t('The vault is open!') : `${heat}/${HEAT_MAX}`}</span></div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/50">
        <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, #e8c66a, #ff7a3c, #ff2a44)' }} animate={{ width: `${(heat / HEAT_MAX) * 100}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
      </div>
    </div>
  );
}

function Btn({ children, onClick, disabled, tone = 'brass', className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: 'brass' | 'red' | 'ghost' | 'green'; className?: string }) {
  const look = tone === 'brass' ? { background: 'linear-gradient(180deg, #f6dc8e, #c9952c)', color: '#2a1a05', boxShadow: '0 5px 0 #6e4d10' } : tone === 'red' ? { background: 'linear-gradient(180deg, #e0505a, #9a1420)', color: '#fff3ea', boxShadow: '0 5px 0 #4f0b10' } : tone === 'green' ? { background: 'linear-gradient(180deg, #4fb37a, #1f6a42)', color: '#f0fff4', boxShadow: '0 5px 0 #0f3a22' } : { background: 'rgba(255,255,255,0.07)', color: INK, boxShadow: 'inset 0 0 0 1px rgba(243,236,224,0.25)' };
  return <motion.button type="button" whileTap={disabled ? undefined : { scale: 0.95, y: 3 }} disabled={disabled} onClick={() => { sfx.click(); onClick?.(); }} className={`rounded-[10px] px-4 py-3 font-['Anton'] text-[18px] uppercase tracking-wide disabled:opacity-40 ${className}`} style={look}>{children}</motion.button>;
}

/** Pick a stake by tapping chips. */
function BetPicker({ bet, setBet, chips, disabled }: { bet: number; setBet: (n: number) => void; chips: number; disabled?: boolean }) {
  const colors = ['#e8e2d8', '#d0342c', '#2f6fd0', '#1f8a45', '#1c1816', '#8a3ad0'];
  return (
    <div className="space-y-2">
      <div className="text-center text-[11px] uppercase tracking-[0.3em]" style={{ color: DIM }}>{t('Your bet')}: <span className="font-['Anton'] text-[16px] tracking-wide" style={{ color: BRASS }}>{bet}</span></div>
      <div className="flex flex-wrap justify-center gap-2">
        {BET_STEPS.map((n, i) => (
          <motion.button key={n} type="button" disabled={disabled || n > chips} whileTap={{ scale: 0.88, y: -6 }} animate={{ y: bet === n ? -6 : 0 }} onClick={() => { sfx.chip(); setBet(n); }} className="relative flex h-12 w-12 items-center justify-center rounded-full font-['Anton'] text-[13px] disabled:opacity-30" style={{ background: `radial-gradient(circle, ${colors[i]} 52%, transparent 53%), repeating-conic-gradient(${colors[i]} 0 22deg, #fff 22deg 45deg)`, color: i === 0 ? '#1c1816' : '#fff', boxShadow: bet === n ? `0 0 0 3px ${BRASS}, 0 8px 12px -4px rgba(0,0,0,0.8)` : '0 4px 8px -3px rgba(0,0,0,0.8)' }}>{n}</motion.button>
        ))}
      </div>
    </div>
  );
}

/** A win or a loss, said big. */
function Verdict({ text, good, big }: { text: string; good: boolean; big?: boolean }) {
  return (
    <motion.div key={text} initial={{ scale: 1.6, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 1, rotate: -2 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="mx-auto w-fit border-[3px] px-4 py-1 font-['Anton'] text-[clamp(1.6rem,7vw,2.4rem)] uppercase tracking-[0.1em]" style={{ borderColor: good ? '#7fd39b' : '#ff7a6a', color: good ? '#7fd39b' : '#ff7a6a', textShadow: big ? '0 0 18px rgba(127,211,155,0.8)' : undefined }}>{text}</motion.div>
  );
}

function Header({ title, s, back = '/casino' }: { title: string; s: CasinoSave; back?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate(back); }} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45" aria-label={t('Back')}><Icon name="back" size={18} /></button>
      <div className="min-w-0 truncate font-['Anton'] text-[20px] uppercase tracking-wide" style={{ color: BRASS }}>{title}</div>
      <span data-edge="right"><Purse chips={s.chips} /></span>
    </div>
  );
}

// ------------------------------------------------------------------ the floor
const TABLES = [
  { id: 'blackjack', icon: '🃏', name: 'Blackjack', blurb: 'Beat the dealer to 21. Blackjack pays 3:2.' },
  { id: 'roulette', icon: '🎡', name: 'Roulette', blurb: 'Red or black, a dozen, or one number for 35:1.' },
  { id: 'slots', icon: '🎰', name: 'Slots', blurb: 'Three alike pays big. Three 💰 pays ×100.' },
  { id: 'dice', icon: '🎲', name: 'Over / Under', blurb: 'Two dice: over 7, under 7, or exactly 7 for ×5.' }
] as const;

export function CasinoHub() {
  const { s } = useCasino();
  const full = s.heat >= HEAT_MAX;
  return (
    <CasinoScene>
      <div className="hub-scale mx-auto max-w-xl px-4 pt-4">
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate('/'); }} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45" aria-label={t('Back')}><Icon name="back" size={18} /></button>
          <LangSwitch />
          <span data-edge="right"><Purse chips={s.chips} /></span>
        </div>
        <div className="mt-6"><Neon /></div>
        <div className="mx-auto mt-5 max-w-sm"><Heat heat={s.heat} /></div>
        <p className="mt-2 text-center text-[12px]" style={{ color: DIM }}>{t('Win and the house starts watching. When the heat is full, the vault downstairs is yours to crack.')}</p>

        {/* the vault */}
        <motion.button type="button" disabled={!full} whileTap={full ? { scale: 0.97 } : undefined} onClick={() => { sfx.vault(); navigate('/casino-heist'); }} className="relative mt-4 flex w-full items-center gap-4 overflow-hidden rounded-[14px] p-4 text-left disabled:cursor-not-allowed" style={{ background: full ? 'linear-gradient(135deg, #5a0d16, #1c0508)' : 'linear-gradient(135deg, #2a2a2e, #141416)', boxShadow: full ? '0 0 0 2px #ff3a52, 0 0 30px rgba(255,58,82,0.45)' : 'inset 0 0 0 1px rgba(255,255,255,0.1)' }}>
          {full && <motion.span className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-white/10" initial={{ x: '-150%' }} animate={{ x: '400%' }} transition={{ repeat: Infinity, duration: 2.6, repeatDelay: 3 }} />}
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[28px]" style={{ background: 'radial-gradient(circle at 35% 30%, #d8dde3, #6b737d 60%, #2a2f35)', boxShadow: 'inset 0 0 0 3px #3a3f45' }}>{full ? '💰' : '🔒'}</div>
          <div className="min-w-0">
            <div className="font-['Anton'] text-[20px] uppercase tracking-wide" style={{ color: full ? '#ffb3c0' : '#8d8a86' }}>{t('The Vault')}</div>
            <div className="text-[12px]" style={{ color: full ? '#ffd6dc' : '#77736e' }}>{full ? t('Heist ready: crack the dial before the guard comes back.') : t('Locked. Fill the heat meter to get in.')}</div>
          </div>
        </motion.button>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {TABLES.map((tb, i) => (
            <motion.button key={tb.id} type="button" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 * i }} whileTap={{ scale: 0.96 }} onClick={() => { sfx.select(); navigate(`/casino-${tb.id}`); }} className="relative overflow-hidden rounded-[14px] p-4 text-left" style={{ background: `radial-gradient(90% 70% at 50% 0%, rgba(255,255,255,0.08), transparent 70%), ${FELT}`, boxShadow: `inset 0 0 0 2px ${BRASS}55, 0 10px 18px -10px rgba(0,0,0,0.9)` }}>
              <div className="text-[34px] leading-none">{tb.icon}</div>
              <div className="mt-2 font-['Anton'] text-[18px] uppercase tracking-wide" style={{ color: BRASS }}>{t(tb.name)}</div>
              <div className="mt-1 text-[12px] leading-snug" style={{ color: '#d8e8dd' }}>{t(tb.blurb)}</div>
            </motion.button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px]" style={{ color: DIM }}>
          <div className="rounded-[10px] bg-black/35 p-2"><div className="font-['Anton'] text-[18px]" style={{ color: BRASS }}>{s.best.toLocaleString('id-ID')}</div>{t('Best purse')}</div>
          <div className="rounded-[10px] bg-black/35 p-2"><div className="font-['Anton'] text-[18px]" style={{ color: '#7fd39b' }}>{s.heists}</div>{t('Vaults cracked')}</div>
          <div className="rounded-[10px] bg-black/35 p-2"><div className="font-['Anton'] text-[18px]" style={{ color: '#ff7a6a' }}>{s.caught}</div>{t('Times caught')}</div>
        </div>
        <p className="mt-4 text-center text-[11px] leading-relaxed" style={{ color: '#8f8574' }}>{t('Chips are only for this casino: they cannot be bought, and never turn into Stardust. Every day your purse is topped back up to {n}.', { n: 1000 })}</p>
      </div>
    </CasinoScene>
  );
}

// ------------------------------------------------------------------ cards
function PlayingCard({ c, hidden, i = 0 }: { c: Card; hidden?: boolean; i?: number }) {
  const skin = cardSkin();
  return (
    <motion.div className="relative h-[92px] w-[64px] shrink-0" style={{ perspective: 600 }} initial={{ x: 160, y: -140, rotate: 18, opacity: 0 }} animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 170, damping: 20, delay: i * 0.12 }} onAnimationStart={() => setTimeout(sfx.cardDeal, i * 120)}>
      <motion.div className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }} initial={{ rotateY: 180 }} animate={{ rotateY: hidden ? 180 : 0 }} transition={{ duration: 0.45, delay: hidden ? 0 : i * 0.12 + 0.2, ease: [0.4, 0, 0.2, 1] }}>
        <div className="absolute inset-0 rounded-[7px] bg-[#fbf8f1] p-1.5 shadow-[0_6px_12px_-4px_rgba(0,0,0,0.8)]" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', color: isRed(c) ? '#c8102e' : '#141414' }}>
          <div className="font-['Anton'] text-[18px] leading-none">{RANKS[c.r]}</div>
          <div className="text-[14px] leading-none">{SUITS[c.s]}</div>
          <div className="absolute inset-0 flex items-center justify-center text-[30px]">{SUITS[c.s]}</div>
          <div className="absolute bottom-1.5 right-1.5 rotate-180 font-['Anton'] text-[18px] leading-none">{RANKS[c.r]}</div>
        </div>
        <div className="absolute inset-0 rounded-[7px] shadow-[0_6px_12px_-4px_rgba(0,0,0,0.8)]" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)', background: skin?.back ?? 'repeating-linear-gradient(45deg, #9a1420 0 6px, #6e0d16 6px 12px)', boxShadow: `inset 0 0 0 3px #fbf8f1, inset 0 0 0 4px ${skin?.edge ?? '#6e0d16'}` }} />
      </motion.div>
    </motion.div>
  );
}

export function BlackjackTable() {
  const { s, stake, settle } = useCasino();
  const [bet, setBet] = useState(25);
  const [g, setG] = useState<Blackjack | null>(null);
  const [n, setN] = useState(0); // re-render after mutating the hand
  const done = !!g && g.phase === 'done';
  const paid = useRef(false);
  useEffect(() => {
    if (!g || g.phase !== 'done' || paid.current) return;
    paid.current = true;
    settle(g.payout, g.bet);
    setTimeout(() => { if (g.payout > g.bet) { g.outcome === 'blackjack' ? sfx.jackpot() : sfx.success(); sfx.chip(); } else if (g.payout === g.bet) sfx.notify(); else sfx.error(); }, 500);
  }, [g?.phase, n]);
  const deal = () => {
    const b = clampBet(bet, s.chips);
    if (!stake(b)) { toast(t('Not enough chips.'), 'warn'); return; }
    sfx.chip();
    paid.current = false;
    setG(bjDeal(b, rng));
  };
  const act = (f: (g: Blackjack, r: typeof rng) => void) => { if (!g) return; f(g, rng); setN((x) => x + 1); };
  const dv = g ? handValue(done ? g.dealer : g.dealer.slice(0, 1)).total : 0;
  const pv = g ? handValue(g.player).total : 0;
  const words: Record<string, [string, boolean]> = { blackjack: ['Blackjack!', true], win: ['You win', true], dealerBust: ['Dealer bust!', true], push: ['Push', true], lose: ['Dealer wins', false], bust: ['Bust', false] };
  const canDouble = !!g && g.phase === 'play' && g.player.length === 2 && s.chips >= g.bet;
  return (
    <CasinoScene>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <Header title={t('Blackjack')} s={s} />
        <div className="relative mt-4 min-h-[380px] overflow-hidden rounded-[70px_70px_18px_18px] px-5 pb-5 pt-7" style={{ background: `radial-gradient(70% 60% at 50% 30%, #1a6a49, ${FELT} 70%)`, boxShadow: `inset 0 0 0 6px #5a2a12, inset 0 0 0 9px ${BRASS}66, 0 20px 30px -14px rgba(0,0,0,0.9)` }}>
          <div className="text-center text-[11px] uppercase tracking-[0.3em] text-white/50">{t('Dealer stands on 17 · Blackjack pays 3:2')}</div>
          {/* dealer */}
          <div className="mt-3 text-center text-[12px] uppercase tracking-[0.2em] text-white/70">{t('Dealer')}{g ? ` · ${dv}${done ? '' : ' + ?'}` : ''}</div>
          <div className="mt-2 flex min-h-[92px] justify-center gap-2">{g?.dealer.map((c, i) => <PlayingCard key={`d${i}`} c={c} i={i === 1 ? 3 : i} hidden={i === 1 && !done} />)}</div>
          {/* verdict */}
          <div className="my-3 flex h-12 items-center justify-center">{done && g?.outcome && <Verdict text={t(words[g.outcome][0])} good={words[g.outcome][1]} big={g.outcome === 'blackjack'} />}</div>
          {/* player */}
          <div className="flex min-h-[92px] justify-center gap-2">{g?.player.map((c, i) => <PlayingCard key={`p${i}`} c={c} i={i < 2 ? i * 2 : 0} />)}</div>
          <div className="mt-2 text-center text-[12px] uppercase tracking-[0.2em] text-white/70">{g ? `${t('You')} · ${pv}${g.doubled ? ` · ${t('doubled')}` : ''}` : t('Place a bet and deal')}</div>
          {done && g && <div className="mt-1 text-center text-[13px]" style={{ color: g.payout > g.bet ? '#7fd39b' : DIM }}>{g.payout > g.bet ? `+${g.payout - g.bet}` : g.payout === g.bet ? t('Stake back') : `−${g.bet}`}</div>}
        </div>
        <div className="mt-4">
          {!g || done ? (
            <div className="space-y-3">
              <BetPicker bet={bet} setBet={setBet} chips={s.chips} />
              <Btn className="w-full" disabled={s.chips < MIN_BET} onClick={deal}>🃏 {t('Deal')}</Btn>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <Btn tone="green" onClick={() => act(bjHit)}>{t('Hit')}</Btn>
              <Btn tone="red" onClick={() => act(bjStand)}>{t('Stand')}</Btn>
              <Btn tone="ghost" disabled={!canDouble} onClick={() => { if (g && stake(g.bet)) { sfx.chip(); act(bjDouble); } }}>{t('Double')}</Btn>
            </div>
          )}
        </div>
      </div>
    </CasinoScene>
  );
}

// ------------------------------------------------------------------ roulette
function Wheel({ rot, ball }: { rot: number; ball: number | null }) {
  const R = 140;
  const seg = 360 / WHEEL.length;
  return (
    <div className="relative mx-auto" style={{ width: R * 2, height: R * 2 }}>
      <div className="absolute -inset-3 rounded-full" style={{ background: 'radial-gradient(circle, #3a1a0a 60%, #1a0a04)', boxShadow: `inset 0 0 0 4px ${BRASS}88, 0 20px 30px -12px rgba(0,0,0,0.9)` }} />
      <motion.svg viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} className="absolute inset-0" animate={{ rotate: rot }} transition={{ duration: 4.2, ease: [0.12, 0.6, 0.18, 1] }} style={{ willChange: 'transform' }}>
        {WHEEL.map((n, i) => {
          const a0 = ((i * seg - seg / 2 - 90) * Math.PI) / 180, a1 = ((i * seg + seg / 2 - 90) * Math.PI) / 180;
          const fill = n === 0 ? '#1f8a45' : RED.has(n) ? '#b3161b' : '#141414';
          const am = ((i * seg - 90) * Math.PI) / 180;
          return (
            <g key={n}>
              <path d={`M0 0 L${Math.cos(a0) * R} ${Math.sin(a0) * R} A${R} ${R} 0 0 1 ${Math.cos(a1) * R} ${Math.sin(a1) * R} Z`} fill={fill} stroke={BRASS} strokeWidth="0.6" />
              <text x={Math.cos(am) * (R - 14)} y={Math.sin(am) * (R - 14)} fill="#fff" fontSize="10" fontFamily="Anton" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${i * seg} ${Math.cos(am) * (R - 14)} ${Math.sin(am) * (R - 14)})`}>{n}</text>
            </g>
          );
        })}
        <circle r={R - 30} fill="#2a1206" stroke={BRASS} strokeWidth="2" />
        <circle r={R - 58} fill="#5a2a12" />
        {[0, 1, 2, 3].map((k) => <rect key={k} x="-3" y={-(R - 34)} width="6" height={R - 34} fill={BRASS} transform={`rotate(${k * 90})`} rx="3" />)}
        <circle r="12" fill={BRASS} />
      </motion.svg>
      {/* the pointer and the ball resting in the top pocket */}
      <div className="absolute left-1/2 top-[-14px] h-0 w-0 -translate-x-1/2 border-x-[9px] border-t-[16px] border-x-transparent" style={{ borderTopColor: BRASS }} />
      <AnimatePresence>{ball !== null && <motion.div className="absolute left-1/2 top-[12px] h-3.5 w-3.5 rounded-full bg-white shadow-[0_0_8px_#fff]" style={{ x: '-50%' }} initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 12 }} />}</AnimatePresence>
    </div>
  );
}

export function RouletteTable() {
  const { s, stake, settle } = useCasino();
  const [bet, setBet] = useState(25);
  const [pick, setPick] = useState<RouletteBet>({ k: 'red' });
  const [rot, setRot] = useState(0);
  const [result, setResult] = useState<{ n: number; pay: number; stake: number } | null>(null);
  const [spinning, setSpinning] = useState(false);
  const spin = () => {
    const b = clampBet(bet, s.chips);
    if (spinning || !stake(b)) { if (!spinning) toast(t('Not enough chips.'), 'warn'); return; }
    sfx.chip();
    setResult(null);
    setSpinning(true);
    const n = spinWheel(rng);
    const i = WHEEL.indexOf(n);
    const target = -(i * (360 / WHEEL.length));
    const next = rot + 360 * 6 + ((((target - rot) % 360) + 360) % 360);
    setRot(next);
    sfx.wheel();
    setTimeout(() => {
      const pay = roulettePay(pick, n, b);
      settle(pay, b);
      setResult({ n, pay, stake: b });
      setSpinning(false);
      if (pay > 0) { (pick.k === 'num' ? sfx.jackpot : sfx.success)(); sfx.chip(); } else sfx.error();
    }, 4300);
  };
  const label = (b: RouletteBet) => b.k === 'num' ? `${t('Number')} ${b.n}` : b.k === 'dozen' ? `${b.d * 12 + 1}–${b.d * 12 + 12}` : t({ red: 'Red', black: 'Black', odd: 'Odd', even: 'Even', low: '1–18', high: '19–36' }[b.k]);
  const same = (a: RouletteBet, b: RouletteBet) => JSON.stringify(a) === JSON.stringify(b);
  const outside: RouletteBet[] = [{ k: 'red' }, { k: 'black' }, { k: 'odd' }, { k: 'even' }, { k: 'low' }, { k: 'high' }, { k: 'dozen', d: 0 }, { k: 'dozen', d: 1 }, { k: 'dozen', d: 2 }];
  return (
    <CasinoScene>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <Header title={t('Roulette')} s={s} />
        <div className="mt-6"><Wheel rot={rot} ball={result ? result.n : null} /></div>
        <div className="my-4 flex h-14 items-center justify-center">
          {result && (
            <div className="flex items-center gap-3">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex h-12 w-12 items-center justify-center rounded-full font-['Anton'] text-[22px]" style={{ background: colorOf(result.n) === 'red' ? '#b3161b' : colorOf(result.n) === 'green' ? '#1f8a45' : '#141414', boxShadow: `0 0 0 2px ${BRASS}` }}>{result.n}</motion.div>
              <Verdict text={result.pay > 0 ? `+${result.pay - result.stake}` : t('No luck')} good={result.pay > 0} big={result.pay >= result.stake * 10} />
            </div>
          )}
        </div>
        <div className="rounded-[14px] p-3" style={{ background: FELT, boxShadow: `inset 0 0 0 2px ${BRASS}55` }}>
          <div className="grid grid-cols-3 gap-1.5">
            {outside.map((b) => (
              <button key={JSON.stringify(b)} type="button" disabled={spinning} onClick={() => { sfx.select(); setPick(b); }} className="rounded-[8px] py-2 font-['Anton'] text-[14px] uppercase" style={{ background: b.k === 'red' ? '#b3161b' : b.k === 'black' ? '#141414' : 'rgba(255,255,255,0.08)', boxShadow: same(b, pick) ? `0 0 0 3px ${BRASS}` : 'inset 0 0 0 1px rgba(255,255,255,0.15)' }}>{label(b)} <span className="opacity-60">{b.k === 'dozen' ? '2:1' : '1:1'}</span></button>
            ))}
          </div>
          <div className="mt-2 text-center text-[11px] uppercase tracking-[0.2em] text-white/60">{t('or one number')} · 35:1</div>
          <div className="mt-1.5 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-[3px]">
            {Array.from({ length: 37 }, (_, n) => (
              <button key={n} type="button" disabled={spinning} onClick={() => { sfx.select(); setPick({ k: 'num', n }); }} className="aspect-square rounded-[4px] text-[10px] font-bold" style={{ background: n === 0 ? '#1f8a45' : RED.has(n) ? '#b3161b' : '#141414', boxShadow: pick.k === 'num' && pick.n === n ? `0 0 0 2px ${BRASS}` : undefined }}>{n}</button>
            ))}
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <BetPicker bet={bet} setBet={setBet} chips={s.chips} disabled={spinning} />
          <Btn className="w-full" disabled={spinning || s.chips < MIN_BET} onClick={spin}>🎡 {spinning ? t('Spinning…') : `${t('Spin')} · ${label(pick)}`}</Btn>
        </div>
      </div>
    </CasinoScene>
  );
}

// ------------------------------------------------------------------ slots
const ICON: Record<Sym, string> = Object.fromEntries(SYMS.map((x) => [x.id, x.icon])) as Record<Sym, string>;
const CELL = 84;
function Reel({ result, k, spin }: { result: Sym; k: number; spin: number }) {
  // a long strip that ends on the result: the reel scrolls down it and lands with a little bounce
  const strip = useMemo(() => [...Array.from({ length: 14 + k * 5 }, () => SYMS[Math.floor(Math.random() * SYMS.length)].id), result], [spin]);
  const end = -(strip.length - 1) * CELL;
  return (
    <div className="relative h-[84px] w-[84px] overflow-hidden rounded-[10px] bg-[#fbf8f1]" style={{ boxShadow: 'inset 0 10px 14px -8px rgba(0,0,0,0.6), inset 0 -10px 14px -8px rgba(0,0,0,0.6)' }}>
      <motion.div key={spin} initial={{ y: 0 }} animate={{ y: spin ? [0, end - 14, end] : end }} transition={{ duration: 1.1 + k * 0.45, times: [0, 0.9, 1], ease: [0.3, 0, 0.2, 1] }} onAnimationComplete={() => { if (spin) sfx.reelStop(); }} style={{ willChange: 'transform' }}>
        {strip.map((sym, i) => <div key={i} className="flex h-[84px] items-center justify-center text-[46px]">{ICON[sym]}</div>)}
      </motion.div>
    </div>
  );
}

export function SlotsTable() {
  const { s, stake, settle } = useCasino();
  const [bet, setBet] = useState(25);
  const [reels, setReels] = useState<Sym[]>(['cash', 'lamp', 'badge']);
  const [spin, setSpin] = useState(0);
  const [busy, setBusy] = useState(false);
  const [win, setWin] = useState<number | null>(null);
  const [pull, setPull] = useState(false);
  const go = () => {
    const b = clampBet(bet, s.chips);
    if (busy || !stake(b)) { if (!busy) toast(t('Not enough chips.'), 'warn'); return; }
    sfx.chip();
    setPull(true); setTimeout(() => setPull(false), 350);
    const r = spinSlots(rng);
    setReels(r); setSpin((x) => x + 1); setBusy(true); setWin(null);
    setTimeout(() => {
      const pay = slotsPay(r, b);
      settle(pay, b);
      setWin(pay - b);
      setBusy(false);
      if (pay >= b * 20) sfx.jackpot(); else if (pay > b) sfx.success(); else if (pay === b) sfx.notify(); else sfx.error();
    }, 2100);
  };
  const three = !busy && win !== null && reels[0] === reels[1] && reels[1] === reels[2];
  return (
    <CasinoScene>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <Header title={t('Slots')} s={s} />
        <div className="relative mx-auto mt-6 w-fit">
          <div className="relative rounded-[24px] p-4 pt-10" style={{ background: 'linear-gradient(180deg, #b3161b, #6e0d16)', boxShadow: `inset 0 0 0 4px ${BRASS}, 0 20px 30px -12px rgba(0,0,0,0.9)` }}>
            <div className="absolute inset-x-0 top-2 text-center font-['Anton'] text-[18px] uppercase tracking-[0.2em]" style={{ color: '#ffe08a', textShadow: '0 0 10px #ff8a3c' }}>💰 Lucky Lamp 💰</div>
            {/* marquee bulbs */}
            <div className="absolute inset-x-6 top-[30px] flex justify-between">{Array.from({ length: 9 }, (_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${three ? 'skin-pulse' : ''}`} style={{ background: three ? '#fff' : '#ffd27a', boxShadow: '0 0 6px #ffd27a', animationDelay: `${i * 0.1}s` }} />)}</div>
            <div className="flex gap-2 rounded-[14px] bg-black/60 p-2">{reels.map((r, k) => <Reel key={k} k={k} result={r} spin={spin} />)}</div>
            <div className="pointer-events-none absolute inset-x-4 top-[calc(50%+8px)] h-[2px]" style={{ background: 'rgba(255,58,82,0.6)' }} />
          </div>
          {/* the lever */}
          <button type="button" onClick={go} disabled={busy} aria-label={t('Pull')} className="absolute -right-9 top-6 h-32 w-8">
            <motion.div className="mx-auto h-24 w-2 origin-bottom rounded-full bg-gradient-to-b from-[#d8dde3] to-[#6b737d]" animate={{ scaleY: pull ? 0.35 : 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} />
            <motion.div className="absolute left-1/2 h-7 w-7 -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a80, #d0142c 55%, #6a0008)', top: 0 }} animate={{ y: pull ? 62 : 0 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} />
            <div className="absolute bottom-0 left-1/2 h-6 w-5 -translate-x-1/2 rounded-[4px] bg-[#3a3f45]" />
          </button>
        </div>
        <div className="my-4 flex h-14 items-center justify-center">{win !== null && !busy && <Verdict text={win > 0 ? `+${win}` : win === 0 ? t('Stake back') : t('No luck')} good={win >= 0} big={three} />}</div>
        <div className="mx-auto grid max-w-sm grid-cols-3 gap-1.5 text-center text-[12px]">
          {[...SYMS].reverse().map((x) => <div key={x.id} className="rounded-[8px] bg-black/35 py-1">{x.icon}{x.icon}{x.icon} <b style={{ color: BRASS }}>×{x.pays}</b></div>)}
        </div>
        <p className="mt-1.5 text-center text-[11px]" style={{ color: DIM }}>{t('Two 💰 anywhere: ×3 · any pair: stake back')}</p>
        <div className="mt-4 space-y-3">
          <BetPicker bet={bet} setBet={setBet} chips={s.chips} disabled={busy} />
          <Btn className="w-full" disabled={busy || s.chips < MIN_BET} onClick={go}>🎰 {busy ? t('Spinning…') : t('Pull')}</Btn>
        </div>
      </div>
    </CasinoScene>
  );
}

// ------------------------------------------------------------------ dice
const PIPS: Record<number, [number, number][]> = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]] };
function Die({ v, rolling, k }: { v: number; rolling: boolean; k: number }) {
  const [face, setFace] = useState(v);
  useEffect(() => {
    if (!rolling) { setFace(v); return; }
    const iv = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 90);
    return () => clearInterval(iv);
  }, [rolling, v]);
  return (
    <motion.svg viewBox="0 0 100 100" className="h-24 w-24" animate={rolling ? { rotate: [0, 200 + k * 60, 380 + k * 90], y: [0, -60, 0], x: [0, k ? 20 : -20, 0] } : { rotate: k ? 6 : -8, y: 0, x: 0 }} transition={rolling ? { duration: 0.9, ease: [0.3, 0, 0.3, 1] } : { type: 'spring', stiffness: 260, damping: 14 }} style={{ filter: 'drop-shadow(0 8px 6px rgba(0,0,0,0.6))' }}>
      <rect x="4" y="4" width="92" height="92" rx="18" fill="#fbf8f1" stroke="#c9c1b0" strokeWidth="2" />
      {PIPS[face].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill={face === 1 ? '#c8102e' : '#141414'} />)}
    </motion.svg>
  );
}
export function DiceTable() {
  const { s, stake, settle } = useCasino();
  const [bet, setBet] = useState(25);
  const [pick, setPick] = useState<DiceBet>('over');
  const [dice, setDice] = useState<[number, number]>([3, 4]);
  const [rolling, setRolling] = useState(false);
  const [res, setRes] = useState<{ pay: number; stake: number } | null>(null);
  const roll = () => {
    const b = clampBet(bet, s.chips);
    if (rolling || !stake(b)) { if (!rolling) toast(t('Not enough chips.'), 'warn'); return; }
    sfx.chip(); sfx.dice();
    const d = rollDice(rng);
    setRes(null); setRolling(true); setDice(d);
    setTimeout(() => {
      setRolling(false);
      const pay = dicePay(pick, d, b);
      settle(pay, b);
      setRes({ pay, stake: b });
      if (pay > 0) { (pick === 'seven' ? sfx.jackpot : sfx.success)(); sfx.chip(); } else sfx.error();
    }, 950);
  };
  const opts: { k: DiceBet; label: string; pays: string }[] = [{ k: 'under', label: 'Under 7', pays: '1:1' }, { k: 'seven', label: 'Exactly 7', pays: '4:1' }, { k: 'over', label: 'Over 7', pays: '1:1' }];
  return (
    <CasinoScene>
      <div className="mx-auto max-w-xl px-4 pt-4">
        <Header title={t('Over / Under')} s={s} />
        <div className="mt-6 flex h-[220px] items-center justify-center gap-6 rounded-[18px]" style={{ background: `radial-gradient(70% 60% at 50% 40%, #1a6a49, ${FELT} 75%)`, boxShadow: `inset 0 0 0 5px #5a2a12, 0 20px 30px -14px rgba(0,0,0,0.9)` }}>
          <Die v={dice[0]} rolling={rolling} k={0} />
          <Die v={dice[1]} rolling={rolling} k={1} />
        </div>
        <div className="my-4 flex h-14 items-center justify-center gap-3">
          {res && <><span className="font-['Anton'] text-[28px]" style={{ color: BRASS }}>= {dice[0] + dice[1]}</span><Verdict text={res.pay > 0 ? `+${res.pay - res.stake}` : t('No luck')} good={res.pay > 0} big={pick === 'seven' && res.pay > 0} /></>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {opts.map((o) => <button key={o.k} type="button" disabled={rolling} onClick={() => { sfx.select(); setPick(o.k); }} className="rounded-[10px] py-3 font-['Anton'] text-[16px] uppercase" style={{ background: pick === o.k ? 'linear-gradient(180deg, #f6dc8e, #c9952c)' : 'rgba(255,255,255,0.07)', color: pick === o.k ? '#2a1a05' : INK }}>{t(o.label)}<div className="text-[12px] opacity-70">{o.pays}</div></button>)}
        </div>
        <div className="mt-4 space-y-3">
          <BetPicker bet={bet} setBet={setBet} chips={s.chips} disabled={rolling} />
          <Btn className="w-full" disabled={rolling || s.chips < MIN_BET} onClick={roll}>🎲 {t('Roll')}</Btn>
        </div>
      </div>
    </CasinoScene>
  );
}

// ------------------------------------------------------------------ the heist
export function VaultHeist() {
  const { s, save } = useCasino();
  const ready = s.heat >= HEAT_MAX;
  const code = useMemo(() => vaultCode(rng), []);
  const [step, setStep] = useState(0);
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState(HEIST_SECONDS);
  const [phase, setPhase] = useState<'brief' | 'crack' | 'won' | 'caught'>('brief');
  const [loot, setLoot] = useState<{ chips: number; coins: number } | null>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const target = code[step];
  const near = phase === 'crack' && step < 3 ? closeness(at, target) : 0;
  useEffect(() => {
    if (phase !== 'crack') return;
    const iv = setInterval(() => setLeft((x) => {
      if (x <= 1) { clearInterval(iv); caught(); return 0; }
      if (x <= 11) sfx.tick();
      return x - 1;
    }), 1000);
    return () => clearInterval(iv);
  }, [phase]);
  // resting on the right number for a moment locks it in
  useEffect(() => {
    if (hold.current) clearTimeout(hold.current);
    if (phase !== 'crack' || at !== target) return;
    sfx.tumbler();
    hold.current = setTimeout(() => {
      sfx.lock();
      if (step === 2) win();
      else setStep(step + 1);
    }, 550);
  }, [at, step, phase]);
  const win = () => {
    const l = heistLoot(left);
    setLoot(l);
    setPhase('won');
    sfx.vault(); setTimeout(sfx.jackpot, 600);
    const cur = freshDay(getPrefs().casino, todayKey());
    save({ chips: cur.chips + l.chips, heat: 0, heists: cur.heists + 1 });
    setPrefs({ coins: wallet().coins + l.coins });
  };
  const caught = () => {
    setPhase('caught');
    sfx.siren();
    const cur = freshDay(getPrefs().casino, todayKey());
    save({ chips: Math.floor(cur.chips * (1 - CAUGHT_FINE)), heat: 0, caught: cur.caught + 1 });
  };
  const turn = (e: React.PointerEvent) => {
    const r = dialRef.current!.getBoundingClientRect();
    const a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    const deg = ((a * 180) / Math.PI + 90 + 360) % 360;
    const v = Math.round((deg / 360) * DIAL) % DIAL;
    if (v !== last.current) { last.current = v; setAt(v); if (closeness(v, target) < 1) sfx.tick(); }
  };
  if (!ready && phase === 'brief') return (
    <CasinoScene><div className="mx-auto max-w-md px-6 pt-24 text-center"><div className="text-[48px]">🔒</div><p className="mt-3">{t('Locked. Fill the heat meter to get in.')}</p><Btn className="mt-6" onClick={() => navigate('/casino')}>{t('Back to the floor')}</Btn></div></CasinoScene>
  );
  return (
    <CasinoScene>
      <div className="mx-auto max-w-md px-4 pt-4">
        <Header title={t('The Vault')} s={s} />
        {phase === 'brief' && (
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-8 rounded-[8px] p-5 text-[#2a1d0c]" style={{ background: 'linear-gradient(180deg, #f1e6cc, #e2d2ae)' }}>
            <div className="text-[11px] uppercase tracking-[0.3em] opacity-60">{t('The plan')}</div>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px]">
              <li>{t('Turn the dial slowly. The light glows warmer as you get close.')}</li>
              <li>{t('Rest on the right number until it clicks. Three numbers open the door.')}</li>
              <li>{t('You have {n} seconds before the guard is back. The faster, the bigger the take.', { n: HEIST_SECONDS })}</li>
              <li>{t('Caught, and the house keeps a third of your chips.')}</li>
            </ol>
            <Btn tone="red" className="mt-4 w-full" onClick={() => { sfx.vault(); setPhase('crack'); }}>💰 {t('Start the heist')}</Btn>
          </motion.div>
        )}
        {phase === 'crack' && (
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">{[0, 1, 2].map((k) => <motion.span key={k} className="h-4 w-4 rounded-full" animate={{ scale: k < step ? [1.4, 1] : 1 }} style={{ background: k < step ? '#7fd39b' : '#3a3f45', boxShadow: k < step ? '0 0 10px #7fd39b' : 'inset 0 0 0 1px rgba(255,255,255,0.2)' }} />)}</div>
              <div className="font-['Anton'] text-[28px]" style={{ color: left <= 10 ? '#ff5a5a' : BRASS }}>0:{String(left).padStart(2, '0')}</div>
            </div>
            {/* the guard's torch sweeps the corridor */}
            <div className="relative mt-3 h-10 overflow-hidden rounded-[8px] bg-black/50">
              <motion.div className="absolute top-0 h-full w-24" style={{ background: 'radial-gradient(closest-side, rgba(255,240,180,0.55), transparent)' }} animate={{ left: ['-20%', '100%'] }} transition={{ repeat: Infinity, duration: Math.max(1.5, left / 6), ease: 'easeInOut', repeatType: 'reverse' }} />
              <div className="absolute inset-0 flex items-center justify-center text-[11px] uppercase tracking-[0.3em] text-white/50">{left <= 10 ? t('Footsteps…') : t('Corridor clear')}</div>
            </div>
            {/* the tumbler light */}
            <div className="mt-5 flex items-center justify-center gap-3">
              <span className="text-[12px] uppercase tracking-[0.2em]" style={{ color: DIM }}>{t('Tumbler')}</span>
              <div className="h-3 w-40 overflow-hidden rounded-full bg-black/60"><motion.div className="h-full rounded-full" animate={{ width: `${near * 100}%`, background: near >= 1 ? '#7fd39b' : near > 0.6 ? '#ffb13a' : '#ff5a3c' }} transition={{ duration: 0.15 }} /></div>
              <span data-near={near >= 1 ? 1 : 0} className="h-4 w-4 rounded-full" style={{ background: near >= 1 ? '#7fd39b' : `rgba(255,${Math.round(90 + near * 120)},60,${0.2 + near * 0.8})`, boxShadow: near > 0.3 ? `0 0 ${near * 18}px rgba(255,200,80,${near})` : 'none' }} />
            </div>
            {/* the dial */}
            <div ref={dialRef} className="relative mx-auto mt-5 h-[280px] w-[280px] touch-none select-none" onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); turn(e); }} onPointerMove={(e) => { if (e.buttons) turn(e); }}>
              <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #e3e7ec, #8a929c 55%, #3a3f45)', boxShadow: 'inset 0 0 0 6px #2a2f35, 0 20px 30px -12px rgba(0,0,0,0.9)' }} />
              <motion.div className="absolute inset-4 rounded-full" animate={{ rotate: -at * (360 / DIAL) }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
                {Array.from({ length: DIAL }, (_, i) => (
                  <div key={i} className="absolute left-1/2 top-0 h-1/2 origin-bottom" style={{ transform: `translateX(-50%) rotate(${i * (360 / DIAL)}deg)` }}>
                    <div className="mx-auto w-[2px] bg-[#1c1f23]" style={{ height: i % 5 ? 8 : 16 }} />
                    {i % 5 === 0 && <div className="mt-0.5 text-center font-['Anton'] text-[13px] text-[#1c1f23]">{i}</div>}
                  </div>
                ))}
                <div className="absolute inset-[30%] rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #f1f3f6, #9aa2ac 60%, #4a5058)', boxShadow: '0 4px 8px rgba(0,0,0,0.5)' }} />
              </motion.div>
              <div className="absolute left-1/2 top-[-10px] h-0 w-0 -translate-x-1/2 border-x-[9px] border-t-[16px] border-x-transparent border-t-[#ff3a52]" />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-['Anton'] text-[30px] text-[#1c1f23]">{at}</div>
            </div>
            <p className="mt-4 text-center text-[13px]" style={{ color: DIM }}>{t('Drag round the dial. Number {n} of 3.', { n: step + 1 })}</p>
          </div>
        )}
        {(phase === 'won' || phase === 'caught') && (
          <div className="mt-10 text-center">
            <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 14 }} className="text-[72px]">{phase === 'won' ? '💰' : '🚨'}</motion.div>
            <Verdict text={phase === 'won' ? t('Vault cracked!') : t('Caught!')} good={phase === 'won'} big={phase === 'won'} />
            {phase === 'won' && loot && (
              <div className="mt-4 space-y-1 text-[16px]">
                <div className="flex items-center justify-center gap-2"><ChipIcon size={20} /> +{loot.chips.toLocaleString('id-ID')} {t('chips')}</div>
                <div style={{ color: BRASS }}>+{loot.coins} {t('Stardust')}</div>
              </div>
            )}
            {phase === 'caught' && <p className="mt-4 text-[14px]" style={{ color: DIM }}>{t('The guard drags you out. The house keeps a third of your chips.')}</p>}
            <Btn className="mt-6" onClick={() => navigate('/casino')}>{t('Back to the floor')}</Btn>
          </div>
        )}
      </div>
    </CasinoScene>
  );
}
