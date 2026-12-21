import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { InviteSheet } from '../screens/Friends';
import { useFriends } from '../lib/friends';
import { FileCheck } from './FileCheck';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import type { MotionValue, TargetAndTransition } from 'framer-motion';
import { Avatar } from '../components/Avatar';
import { Luna, LunaTrail } from '../components/Luna';
import { liftOff } from '../components/PassLunaFx';
import { GamePickerRow } from '../components/GamePicker';
import { Group, IOS, IosButton, IosPage, NavBar, Row, Segmented, SPRING } from '../components/ios';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { giveFates, itemById, wallet } from '../lib/cosmetics';
import { useCalm } from '../lib/motion';
import { send, useOnline } from '../online/socket';
import { DC_EMOTES, DC_MAX_PLAYERS, DC_MIN_PLAYERS, DC_MODES, DC_ROUNDS, DC_SECONDS, dcTries, type DcMode } from '../../deepcover/multi';
import { norm } from '../../deepcover/engine';
import type { DcPlayerView, DcView } from '../../deepcover/multi';
import { ALL_CASES, match, MISS_MOON, MOLE_MOON, TIER_SQUARE, TRIES } from '../../deepcover/engine';
import { checkIssue, checkRemote, remoteEnabled } from './remote';
import { ISSUE_TEXT } from './DeepCover';
import type { Tier } from '../../deepcover/engine';
import type { LobbyPlayerInfo } from '../../shared/protocol';
import { SeatDecor } from './SeatDecor';
import { SECRET_LABEL, TIER_LABEL } from '../../deepcover/sky';
import { candyForGame, snCoins } from '../lib/xmas';
import { orangesForGame } from '../lib/lantern';
import { datesForGame } from '../lib/ramadan';
import { chocsForGame } from '../lib/valentine';
import { City, Moon, MOONLIGHT, PALE, SECRET_GLOW, skyFor, Stars, Stream, TIER_GLOW, vis, World, fmt, lunaSkin } from './DeepCover';

/* The sky's big parts, each redrawn only when its own props change. Unwrapped, every letter typed in the answer
 * box, every reaction and every "checking..." from the other player redrew the city, the landmarks, the moon and
 * every player's Luna in full, which on a phone took the room down to about 20 frames a second. The game alone
 * has always used memo'd copies; the room now does too. */
const CityM = memo(City);
const MoonM = memo(Moon);
const StreamM = memo(Stream);
const WorldM = memo(World);
const LunaM = memo(Luna);
const TrailM = memo(LunaTrail);
import { moonState } from '../../deepcover/sky';

/* ============================================================ Deep Cover · a room
 * Lobby, the shared sky and the results. Everyone's Luna is on everyone's screen. While the case is
 * open they hover in a row; nobody can see what anyone answered, only who is done. When the last
 * player answers (or the clock runs out) every Luna takes off at the same moment, each as high as her
 * answer is worth, and the answers appear above them. The camera follows whoever is highest. */

const TINT = '#9db8ff';
const INK = '#06081a';
const FLY_S = 2.8;
const moon = (tier: number) => (tier === 0 ? MISS_MOON : tier === 6 ? MOLE_MOON : TIER_SQUARE[tier as Tier]);
const tierColor = (tier: number) => (tier === 6 ? SECRET_GLOW : tier === 0 ? '#e3a3b0' : TIER_GLOW[tier as Tier]);
const skinOf = (id?: string) => itemById(id)?.moth;

export function DeepCoverRoom() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId ?? '';
  // tell the room which Luna this phone flies (once per game)
  const sentSkin = useRef('');
  useEffect(() => {
    if (!room.dc || sentSkin.current === `${room.code}:${room.dc.rounds}:${room.dc.players.length}:${room.status}`) return;
    sentSkin.current = `${room.code}:${room.dc.rounds}:${room.dc.players.length}:${room.status}`;
    const skin = getPrefs().lunaSkin;
    if (skin) send({ t: 'dc', action: { a: 'skin', skin } });
  }, [!!room.dc, room.status]);
  if (room.status === 'lobby' || !room.dc) return <DcLobby />;
  if (room.dc.phase === 'gameOver') return <DcResults view={room.dc} me={me} isHost={room.hostId === me} code={room.code} />;
  return <DcSky view={room.dc} me={me} isHost={room.hostId === me} offset={online.clockOffset} code={room.code} />;
}

function leave() { send({ t: 'leaveRoom' }); navigate('/deepcover'); }

// ------------------------------------------------------------------ lobby
const NOTCH = 'polygon(0 0, 100% 0, 100% 90%, 50% 100%, 0 90%)';

/** a seat that gets the decoration: its Luna is a limited Mythical or a battle-pass Sovereign */
const decorated = (id?: string) => { const d = itemById(id); return !!d && (d.rarity === 'sovereign' || (d.rarity === 'mythical' && d.pool === 'limited')); };

/** One player's seat in the lobby: a pennant with the connection bars (and a house on the host's), their frame and name,
 *  their Luna and their highest Daily. Drawn still (no looping motion) so six of them cost nothing on an iPad. */
function LobbyBanner({ p, me }: { p: LobbyPlayerInfo; me: boolean }) {
  const lunaId = me ? getPrefs().lunaSkin : p.luna;
  const skin = me ? lunaSkin() : skinOf(p.luna);
  const best = me ? Math.max(getPrefs().deepcover?.best ?? 0, p.best ?? 0) : p.best ?? 0;
  const deco = decorated(lunaId) && skin;
  return (
    <div className="relative w-full" style={{ opacity: p.connected ? 1 : 0.45 }}>
      {deco && <SeatDecor s={skin} moving={itemById(lunaId)?.rarity === 'sovereign'} />}
      <div className="relative" style={{ clipPath: NOTCH, background: deco ? `linear-gradient(180deg, ${skin.glow}, ${skin.edge})` : 'rgba(157,184,255,0.35)', padding: 1.5 }}>
        <div className="relative flex h-[272px] flex-col items-center px-2 pb-6 pt-6" style={{ clipPath: NOTCH, background: 'linear-gradient(180deg, #1c2350 0%, #121638 55%, #0a0c22 100%)' }}>
          {/* connection bars, top left */}
          <div className="absolute left-2.5 top-2.5 flex items-end gap-[2px]" aria-label={p.connected ? t('Connected') : t('Reconnecting…')}>
            {[4, 7, 10].map((h, k) => <span key={h} className="w-[3px] rounded-[1px]" style={{ height: h, background: p.connected ? '#5ee08a' : k === 0 ? '#ff6961' : 'rgba(255,255,255,0.2)' }} />)}
          </div>
          {/* the host's house, top right */}
          {p.isHost && (
            <svg className="absolute right-2.5 top-2" width="15" height="14" viewBox="0 0 15 14" aria-label={t('Host')}><path d="M7.5 1 L14 6.6 L12 6.6 L12 13 L9 13 L9 9 L6 9 L6 13 L3 13 L3 6.6 L1 6.6 Z" fill="#ffffff" /></svg>
          )}
          {/* a frame can reach well past the photo, so it gets a box of its own above the name */}
          <div className="flex h-[70px] w-full shrink-0 items-center justify-center"><Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={46} ring={false} /></div>
          <div className="relative z-10 mt-1 w-full truncate text-center text-[15px] font-semibold" style={{ fontFamily: IOS.display, color: MOONLIGHT, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>{p.name}{me && <span className="font-normal" style={{ color: IOS.label2 }}> · {t('you')}</span>}</div>
          <div className="my-2 h-px w-3/4" style={{ background: 'rgba(157,184,255,0.3)' }} />
          <div className="relative z-0 shrink-0 overflow-hidden" style={{ width: 66, height: 66 }}><Luna skin={skin} size={66} beat={0.6} /></div>
          <div className="relative z-10 mt-2 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: IOS.label2 }}>{t('Highest Daily')}</div>
          <div className="relative z-10 text-[17px] font-bold tabular-nums" style={{ color: MOONLIGHT }}>{best > 0 ? `${fmt(best)} m` : '–'}</div>
        </div>
      </div>
    </div>
  );
}

/** A free seat, waiting for a friend to join. */
function EmptyBanner() {
  return (
    <div className="w-full" style={{ clipPath: NOTCH, background: 'rgba(157,184,255,0.2)', padding: 1.5 }}>
      <div className="flex h-[272px] flex-col items-center justify-center" style={{ clipPath: NOTCH, background: 'linear-gradient(180deg, rgba(40,52,120,0.45), rgba(14,18,48,0.65))' }}>
        <div className="flex h-12 w-12 items-center justify-center rounded-[10px] text-[26px] font-bold" style={{ background: 'rgba(6,8,26,0.7)', color: '#9db8ff', boxShadow: '0 0 0 1px rgba(157,184,255,0.35) inset' }}>?</div>
        <div className="mt-3 text-[12px]" style={{ color: IOS.label2 }}>{t('Waiting…')}</div>
      </div>
    </div>
  );
}

function DcLobby() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId;
  const isHost = room.hostId === me;
  const connected = room.players.filter((p) => p.connected).length;
  const s = room.dcSettings;
  const link = `${location.origin}${location.pathname}#join-${room.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast(t('Invite link copied'), 'success'); } catch { toast(link, 'info', 6000); } };
  const tooMany = connected > DC_MAX_PLAYERS;
  const canStart = isHost && connected >= DC_MIN_PLAYERS && !tooMany;
  const [inviting, setInviting] = useState(false);
  useFriends();
  return (
    <div className="relative min-h-full overflow-hidden" style={{ background: skyFor(0, 0) }}>
      <Stars n={30} />
      <IosPage wide>
        <NavBar onBack={leave} backLabel={t('Leave')} title="Deep Cover" tint={TINT} />
        {/* the code, big and easy to read out; the square game switch sits up here too */}
        <motion.div className="relative mt-4 text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
          <div className="text-[13px] font-semibold uppercase tracking-[0.06em]" style={{ color: IOS.label2 }}>{t('Room code')}</div>
          <div data-room-code className="mt-1 text-[48px] font-bold leading-[56px] tracking-[0.18em]" style={{ fontFamily: IOS.rounded }}>{room.code}</div>
          <div className="mt-3 flex justify-center gap-2">
            <IosButton size="medium" kind="tinted" tint={TINT} onClick={copy}>🔗 {t('Copy invite link')}</IosButton>
            <span data-invite-friends className="inline-flex"><IosButton size="medium" tint={TINT} onClick={() => setInviting(true)}>👥 {t('Invite friends')}</IosButton></span>
            <InviteSheet open={inviting} onClose={() => setInviting(false)} roomCode={room.code} />
          </div>
          <div className="absolute right-0 top-0"><GamePickerRow tint={TINT} square /></div>
        </motion.div>
        {/* everyone's banner: frame, name, their Luna under it and their highest Daily; empty slots wait for friends */}
        <div className="mt-7 flex items-baseline justify-between px-1">
          <div className="text-[13px] font-semibold uppercase tracking-[0.06em]" style={{ color: IOS.label2 }}>{t('Players · {n}/{max}', { n: room.players.length, max: DC_MAX_PLAYERS })}</div>
          {(tooMany || connected < DC_MIN_PLAYERS) && <div className="text-[13px]" style={{ color: IOS.label2 }}>{tooMany ? t('Deep Cover fits at most {n} players.', { n: DC_MAX_PLAYERS }) : t('Waiting for at least one more player.')}</div>}
        </div>
        {/* phones scroll the seats sideways; an iPad or a laptop fits all six */}
        <div className="-mx-4 flex snap-x gap-14 overflow-x-auto px-16 pb-24 pt-24 md:mx-0 md:grid md:grid-cols-6 md:gap-8 md:overflow-visible md:px-10" style={{ scrollbarWidth: 'none' }}>
          {Array.from({ length: Math.max(DC_MAX_PLAYERS, room.players.length) }, (_, k) => {
            const p = room.players[k];
            return (
              <div key={p ? p.id : `e${k}`} className="flex w-[136px] shrink-0 snap-start flex-col items-center md:justify-self-center">
                {p ? <LobbyBanner p={p} me={p.id === me} /> : <EmptyBanner />}
                {p && isHost && p.id !== me && <button type="button" className="mt-10 text-[13px] font-semibold" style={{ color: '#ff6961' }} onClick={() => send({ t: 'kick', playerId: p.id })}>{t('Remove')}</button>}
              </div>
            );
          })}
        </div>
        <Group header={t('Settings')} footer={isHost ? t('Answers stay hidden until everyone is done. Then all the Lunas fly together.') : t('Only the host can change these.')}>
          <div className="space-y-3 px-4 py-3">
            <div>
              <div className="mb-2 text-[15px]" style={{ color: IOS.label2 }}>{t('Mode')}</div>
              {isHost ? <Segmented id="dc-mode" value={s.mode ?? 'classic'} onChange={(v) => send({ t: 'updateDcSettings', settings: { mode: v } })} options={DC_MODES.map((m) => ({ value: m, label: t(DC_MODE_NAME[m]) }))} /> : <div className="text-[17px]">{t(DC_MODE_NAME[s.mode ?? 'classic'])}</div>}
              <p className="mt-1.5 text-[13px] leading-snug" style={{ color: IOS.label2 }}>{t(DC_MODE_BLURB[s.mode ?? 'classic'])}</p>
            </div>
            <div>
              <div className="mb-2 text-[15px]" style={{ color: IOS.label2 }}>{t('Cases')}</div>
              {isHost ? <Segmented id="dc-rounds" value={s.rounds} onChange={(v) => send({ t: 'updateDcSettings', settings: { rounds: v } })} options={DC_ROUNDS.map((n) => ({ value: n, label: String(n) }))} /> : <div className="text-[17px]">{s.rounds}</div>}
            </div>
            <div>
              <div className="mb-2 text-[15px]" style={{ color: IOS.label2 }}>{t('Time per case')}</div>
              {isHost ? <Segmented id="dc-seconds" value={s.seconds} onChange={(v) => send({ t: 'updateDcSettings', settings: { seconds: v } })} options={DC_SECONDS.map((n) => ({ value: n, label: `${n} ${t('sec')}` }))} /> : <div className="text-[17px]">{s.seconds} {t('sec')}</div>}
            </div>
          </div>
        </Group>
        <div className="mt-8 flex flex-col items-center">
          {isHost ? (
            <IosButton id="dc-start" className="w-full max-w-[420px]" tint={TINT} ink={INK} disabled={!canStart} onClick={() => send({ t: 'startGame' })}>{t('Start · {n} players', { n: connected })}</IosButton>
          ) : (
            <div className="flex h-[50px] w-full max-w-[420px] items-center justify-center gap-2 rounded-[14px] text-[17px]" style={{ background: IOS.fill2, color: IOS.label2 }}><span className="h-2 w-2 animate-pulse rounded-full" style={{ background: TINT }} />{t('Waiting for the host to start…')}</div>
          )}
        </div>
      </IosPage>
    </div>
  );
}

// ------------------------------------------------------------------ the shared sky
/** One player's Luna: her own height eases up with everyone else's, measured against the camera (the leader). */
function SkyLuna({ p, cam, x, base, lift, flying, reveal, me, size, round, offset, narrow }: { p: DcPlayerView; cam: MotionValue<number>; x: number; base: number; lift: number; flying: boolean; reveal: boolean; me: boolean; size: number; round: number; offset: number; narrow: boolean }) {
  // a reaction shows for 2.6 s from when it was sent (host time); its own timer, so the sky is not redrawn for it
  const [emote, setEmote] = useState<{ e: string; at: number } | null>(null);
  useEffect(() => {
    if (!p.emote) return;
    const age = Date.now() + offset - p.emote.at;
    if (age >= 2600) return;
    setEmote(p.emote);
    const id = setTimeout(() => setEmote(null), 2600 - age);
    return () => clearTimeout(id);
  }, [p.emote?.at]);
  const alt = useMotionValue(p.total);
  const maxDown = Math.max(40, typeof window !== 'undefined' ? window.innerHeight - base - 205 : 200);
  const y = useTransform([cam, alt] as MotionValue<number>[], ([c, a]: number[]) => Math.min(maxDown, Math.max(0, vis(c) - vis(a))));
  const pinned = useTransform([cam, alt] as MotionValue<number>[], ([c, a]: number[]) => (vis(c) - vis(a) > maxDown ? 1 : 0));
  const label = useTransform(alt, (a) => `${fmt(a)} m`);
  useEffect(() => { const c = animate(alt, p.total, { duration: FLY_S, ease: [0.3, 0, 0.2, 1] }); return () => c.stop(); }, [p.total]);
  const e = p.entry;
  const color = tierColor(e.tier);
  const calm = useCalm();
  const skin = skinOf(p.skin) ?? (me ? lunaSkin() : undefined);
  // each skin lifts off its own way, as in the game alone; the rest give a small wobble
  const takeOff: TargetAndTransition = (!calm && liftOff(skin, FLY_S * 0.85)) || { y: [0, -10, 0], rotate: [0, -6, 0], transition: { duration: FLY_S, ease: 'easeInOut' } };
  return (
    <motion.div data-luna={p.id} className="pointer-events-none absolute flex -translate-x-1/2 flex-col items-center" style={{ left: `${x}%`, top: base + lift, y }}>
      {/* the answer, once everyone has one */}
      <AnimatePresence>
        {reveal && (
          <motion.div key={`r${round}`} className="absolute bottom-[calc(100%+6px)] flex flex-col items-center whitespace-nowrap" initial={{ opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ ...SPRING, delay: 0.2 }}>
            <span data-pick className={`${narrow ? 'max-w-[7rem] text-[11px]' : 'max-w-[9.5rem] text-[13px]'} truncate rounded-full px-2.5 py-[3px] font-semibold`} style={{ background: 'rgba(6,8,22,0.72)', color, boxShadow: `0 0 0 0.5px ${color}66 inset` }}>{e.pick ?? '—'}{narrow && e.depth > 0 && <span className="ml-1 tabular-nums opacity-80">+{fmt(e.depth)}</span>}</span>
            {!narrow && e.depth > 0 && <span className="mt-0.5 text-[12px] font-semibold tabular-nums" style={{ color }}>+{fmt(e.depth)} m</span>}
            {e.twin && <span className="mt-0.5 rounded-full px-2 py-[1px] text-[11px] font-bold" style={{ background: 'rgba(255,69,58,0.85)', color: '#fff' }}>👯 {t('Twins: no flight')}</span>}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {emote && (
          <motion.span key={emote.at} data-emote className="absolute -top-2 left-[62%] z-10 text-[30px]" initial={{ opacity: 0, scale: 0.3, y: 10 }} animate={{ opacity: 1, scale: [0.3, 1.3, 1], y: -18 }} exit={{ opacity: 0, y: -40 }} transition={{ duration: 0.45 }}>{emote.e}</motion.span>
        )}
      </AnimatePresence>
      {/* hovering is a CSS loop (on the GPU); the lift-off wobble is a one-off */}
      <motion.div key={flying ? `f${round}` : 'idle'} className={flying ? 'relative' : 'dc-hover relative'} style={flying ? undefined : { animationDuration: `${2.4 + (x % 7) * 0.12}s`, animationDelay: `${-(x % 5) * 0.3}s` }} animate={flying ? takeOff : undefined}>
        {/* the trail a Mythical leaves as she climbs, and the climbing pose (the Nine-Tail's face turned up to the
            moon, the thief on her line...): the room only had the plain wobble before */}
        {flying && <TrailM skin={skin} run={round + 1} dur={FLY_S} calm={calm} />}
        <LunaM skin={skin} size={size} flying={flying} rising={flying} beat={flying ? (skin?.fx === 'owl' ? 0.9 : 0.16) : e.done ? 0.45 : 0.7} style={p.connected ? ON : OFF} />
      </motion.div>
      <div className="mt-0.5 flex max-w-[7.5rem] items-center gap-1 rounded-full px-2 py-[2px]" style={{ background: me ? 'rgba(157,184,255,0.22)' : 'rgba(6,8,22,0.6)' }}>
        {!reveal && <span data-done={e.done ? 1 : 0} className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: e.done ? '#30d158' : e.checking ? '#ff9f0a' : 'rgba(235,235,245,0.3)' }} />}
        <span className="truncate text-[12px] font-semibold" style={{ color: me ? TINT : IOS.label }}>{p.name}</span>
      </div>
      <motion.span className="text-[11px] tabular-nums" style={{ color: PALE }}>{label}</motion.span>
      <motion.span className="text-[11px]" style={{ color: PALE, opacity: pinned }}>↓</motion.span>
    </motion.div>
  );
}

const ON = { opacity: 1 };
const OFF = { opacity: 0.4 };
/** a Luna is redrawn only when her own player changes (a new answer, a reaction, the flight), not on every keystroke */
const SkyLunaM = memo(SkyLuna);

/** The answer clock, against the host's time. Its own component: the tick redraws these few pixels, not the sky. */
function DcClock({ until, seconds, offset }: { until: number; seconds: number; offset: number }) {
  const [now, setNow] = useState(Date.now() + offset);
  useEffect(() => { const id = setInterval(() => setNow(Date.now() + offset), 250); return () => clearInterval(id); }, [offset]);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <div data-clock={left} className="mx-auto mt-3 flex max-w-[14rem] items-center gap-2">
      <div className="h-1 flex-1 overflow-hidden rounded-full" style={{ background: IOS.fill }}>
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, (left / seconds) * 100)}%`, background: left <= 10 ? '#ff453a' : TINT, transition: 'width 0.25s linear, background 0.3s' }} />
      </div>
      <span className="w-7 text-right text-[13px] font-semibold tabular-nums" style={{ color: left <= 10 ? '#ff6961' : IOS.label2 }}>{left}</span>
    </div>
  );
}

function DcSky({ view, me, isHost, offset, code }: { view: DcView; me: string; isHost: boolean; offset: number; code: string }) {
  usePrefs();
  const calm = useCalm();
  const mine = view.players.find((p) => p.id === me);
  const answering = view.phase === 'answer';
  const flying = view.phase === 'fly';
  const [guess, setGuess] = useState('');
  const [shake, setShake] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const caseRef = useRef<HTMLDivElement>(null);
  const [caseBottom, setCaseBottom] = useState(0);
  useEffect(() => { const el = caseRef.current; if (!el) return; const f = () => setCaseBottom(el.getBoundingClientRect().bottom); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const [vh, setVh] = useState(typeof window !== 'undefined' ? window.innerHeight : 800);
  useEffect(() => { const f = () => setVh(window.innerHeight); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  // react to my own answer: a wrong one shakes, a right one rings
  const prev = useRef({ round: -1, tries: 0, done: false });
  useEffect(() => {
    const e = mine?.entry;
    if (!e) return;
    const p = prev.current;
    if (p.round === view.round) {
      if (e.tries > p.tries) { setShake((x) => x + 1); sfx.nomatch(); setGuess(''); }
      if (e.done && !p.done && e.pick) e.tier === 6 ? sfx.jackpot() : e.tier >= 4 ? sfx.success() : sfx.match();
    } else { setGuess(''); setTimeout(() => input.current?.focus(), 250); }
    prev.current = { round: view.round, tries: e.tries, done: e.done };
  }, [view.round, mine?.entry.tries, mine?.entry.done]);
  useEffect(() => { if (flying) sfx.whoosh(); }, [flying, view.round]);
  // the camera follows the leader
  const leader = Math.max(0, ...view.players.map((p) => p.total));
  const cam = useMotionValue(leader);
  const [climb, setClimb] = useState(0);
  useEffect(() => {
    if (cam.get() === leader) return;
    setClimb(leader - cam.get() >= 100 ? 1.6 : 0.8);
    const c = animate(cam, leader, { duration: FLY_S, ease: [0.3, 0, 0.2, 1] });
    const id = setTimeout(() => setClimb(0), FLY_S * 1000);
    return () => { c.stop(); clearTimeout(id); };
  }, [leader]);
  const done = view.round + (answering ? 0 : 1);
  const m = moonState(done);
  const moonSize = Math.min(150, Math.max(56, vh * 0.12), 64 + done * 8);
  const n = view.players.length;
  const lunaSize = n > 4 ? (typeof window !== 'undefined' && window.innerWidth < 640 ? 46 : 54) : n > 2 ? 64 : 76;
  // Lunas hover in the lower half; the leader at the baseline, the rest trail below
  const base = Math.min(vh - 170, Math.max(vh * 0.52, caseBottom + 120));
  const waitingOn = view.players.filter((p) => p.connected && !p.entry.done).length;
  const [checking, setChecking] = useState(false);
  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = guess.trim();
    if (!answering || !text || mine?.entry.done || checking || !view.case) return;
    const c = ALL_CASES().find((x) => x.id === view.case!.id);
    // Locked Letter: a wrong first letter costs no try, it just shakes
    if (view.mode === 'letter' && view.letter && norm(text)[0] !== view.letter) { setShake((x) => x + 1); toast(t('The answer must start with {l}.', { l: view.letter.toUpperCase() }), 'warn'); return; }
    // in the files: the host scores it straight away
    if (!c || match(c, text) || !remoteEnabled()) { send({ t: 'dc', action: { a: 'guess', text } }); return; }
    // not in the files: ask the AI checker (the host holds the round open a little while it answers)
    setChecking(true);
    send({ t: 'dc', action: { a: 'checking' } });
    const a = await checkRemote(c.id, c.q, text, undefined, undefined, 'daily');
    setChecking(false);
    const issue = checkIssue();
    if (!a && issue) {
      // the checker did not answer: the guess is not sent, so no try is used up
      send({ t: 'dc', action: { a: 'checking', off: true } });
      setShake((x) => x + 1);
      toast(t(ISSUE_TEXT[issue]), 'warn', 6000);
      return;
    }
    send({ t: 'dc', action: { a: 'guess', text, ai: a ? { name: a.name, tier: a.tier } : null } });
  };
  useEffect(() => { setChecking(false); }, [view.round]);
  const xs = useMemo(() => view.players.map((_, k) => ((k + 0.5) / n) * 100), [n]);
  // a flock, not a queue: with four or more, every other Luna flies a little lower, so names and answers have room
  const narrow = n > 4 && (typeof window !== 'undefined' ? window.innerWidth < 640 : false);
  const lifts = useMemo(() => view.players.map((_, k) => (n >= 4 && k % 2 ? (narrow ? 46 : 34) : 0)), [n, narrow]);
  return (
    <div className="ios relative h-[100dvh] overflow-hidden" style={{ fontFamily: IOS.font, color: MOONLIGHT, background: skyFor(leader, m.red), transition: 'background 1.2s' }}>
      <Stars n={(n > 3 ? 16 : 30) + Math.min(n > 3 ? 20 : 40, Math.floor(leader / 150))} alt={1} />
      <StreamM speed={calm ? 0 : climb} />
      <CityM alt={cam} />
      <WorldM alt={cam} top={base} clipTop={caseBottom} vh={vh} base={leader} aiming={false} dim />

      {/* bar */}
      <div className="absolute inset-x-0 top-0 z-30 mx-auto grid h-11 max-w-[900px] grid-cols-[1fr_auto_1fr] items-center px-2 pt-[env(safe-area-inset-top)]">
        <button type="button" onClick={() => { sfx.click(); setConfirm(true); }} className="flex h-11 items-center gap-1 pl-1 text-[17px]" style={{ color: TINT }}>
          <svg width="13" height="21" viewBox="0 0 13 21" aria-hidden><path d="M11 2 2.5 10.5 11 19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg><span className="ml-1">{t('Leave')}</span>
        </button>
        <div className="text-center text-[15px] font-semibold">{t('Case {n}', { n: view.round + 1 })} <span style={{ color: IOS.label2 }}>/ {view.rounds}</span></div>
        <div className="flex justify-end pr-2"><span className="rounded-full px-2.5 py-1 text-[12px] font-semibold tracking-[0.1em]" style={{ background: IOS.fill2, color: IOS.label2 }}>{code}</span></div>
      </div>

      {/* the moon */}
      <div className="pointer-events-none absolute left-1/2 top-[52px] z-0 -translate-x-1/2"><MoonM done={done} size={moonSize} flash={0} /></div>

      {/* the case */}
      <div ref={caseRef} className="absolute inset-x-0 z-20 mx-auto max-w-[560px] px-4 text-center" style={{ top: 60 + moonSize + 16 }}>
        <AnimatePresence mode="wait">
          <motion.div key={view.round} data-q initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4 }} className="text-[clamp(1.35rem,5.6vw,1.9rem)] font-semibold leading-tight tracking-[-0.02em]" style={{ fontFamily: IOS.display, textShadow: '0 2px 18px rgba(0,0,0,0.5)' }}>{view.case?.q}</motion.div>
        </AnimatePresence>
        {answering && <DcClock until={view.until} seconds={view.settings.seconds} offset={offset} />}
        {view.mode && view.mode !== 'classic' && (
          <div className="mt-2 flex justify-center">
            {view.mode === 'letter' && view.letter ? (
              <motion.span key={`L${view.round}`} initial={{ scale: 0.4, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={SPRING} className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[14px] font-semibold" style={{ background: 'rgba(6,8,22,0.6)', boxShadow: `0 0 0 1px ${TINT}88 inset` }}>
                {t('Starts with')} <span className="flex h-8 w-8 items-center justify-center rounded-full text-[19px] font-bold" style={{ background: TINT, color: INK }}>{view.letter.toUpperCase()}</span> <span style={{ color: IOS.label2 }}>×1,25</span>
              </motion.span>
            ) : (
              <span className="rounded-full px-3 py-1 text-[13px] font-semibold" style={{ background: 'rgba(6,8,22,0.6)', color: IOS.label2 }}>{view.mode === 'twins' ? `👯 ${t('No Twins')}` : `🎯 ${t('One Shot')} · ×1,5`}</span>
            )}
          </div>
        )}
        <div className="mt-4 min-h-[104px]">
          {answering && mine && !mine.entry.done && (
            <motion.form onSubmit={submit} animate={{ x: shake ? (shake % 2 ? [0, -10, 9, -6, 3, 0] : [0, 10, -9, 6, -3, 0]) : 0 }} transition={{ duration: 0.4 }} className="mx-auto flex max-w-[22rem] gap-2">
              <input id="dc-guess" ref={input} value={guess} disabled={checking} onChange={(e) => setGuess(e.target.value)} maxLength={40} autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="go" placeholder={t('type an answer')} className="h-[50px] min-w-0 flex-1 rounded-[14px] px-4 text-[17px] outline-none" style={{ background: 'rgba(118,118,128,0.24)', color: IOS.label, backdropFilter: 'blur(20px)' }} />
              <IosButton submit tint={TINT} ink={INK} disabled={!guess.trim() || checking} className="!px-4">{checking ? '…' : t('Fly')}</IosButton>
            </motion.form>
          )}
          {answering && mine && !mine.entry.done && checking && <FileCheck answer={guess.trim()} tint={TINT} />}
          {answering && mine && !mine.entry.done && !checking && <div className="mt-2 text-[13px]" style={{ color: mine.entry.tries ? '#ff9f9f' : IOS.label2 }}>{mine.entry.tries ? t('Not in the files · {n} left', { n: dcTries(view.settings) - mine.entry.tries }) : t('Your answer stays secret until everyone is done.')}</div>}
          {answering && mine?.entry.done && (
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING} className="mx-auto inline-flex flex-col items-center rounded-[14px] px-5 py-3" style={{ background: 'rgba(6,8,22,0.82)' }}>
              <span className="text-[17px] font-semibold" style={{ color: tierColor(mine.entry.tier) }}>{mine.entry.pick ?? t('Luna lost the light.')}</span>
              <span className="mt-0.5 text-[13px]" style={{ color: IOS.label2 }}>{t('Waiting for {n} more…', { n: waitingOn })}</span>
            </motion.div>
          )}
          {flying && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-2">
              <span className="text-[13px] font-semibold uppercase tracking-[0.06em]" style={{ color: IOS.label2 }}>{t('Everyone flies')}</span>
              {isHost && <IosButton size="medium" kind="gray" tint={TINT} onClick={() => send({ t: 'dc', action: { a: 'next' } })}>{view.round + 1 >= view.rounds ? t('See results') : t('Next case')}</IosButton>}
            </motion.div>
          )}
        </div>
      </div>

      {/* everyone's Luna */}
      <div className="absolute inset-y-0 left-2 right-14 z-10 mx-auto max-w-[900px] sm:left-6 sm:right-20">
        {view.players.map((p, k) => <SkyLunaM key={p.id} p={p} cam={cam} x={xs[k]} base={base} lift={lifts[k]} flying={flying} reveal={!answering} me={p.id === me} size={lunaSize} round={view.round} offset={offset} narrow={narrow} />)}
      </div>

      {/* reactions */}
      <div className="absolute bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 gap-1 rounded-full p-1" style={{ background: 'rgba(28,28,30,0.9)' }}>
        {DC_EMOTES.map((e) => <motion.button key={e} type="button" data-emote-btn={e} whileTap={{ scale: 0.8 }} onClick={() => { sfx.pop(); send({ t: 'dc', action: { a: 'emote', e } }); }} className="flex h-10 w-10 items-center justify-center rounded-full text-[22px]" aria-label={e}>{e}</motion.button>)}
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirm(false)}>
            <motion.div initial={{ scale: 1.1, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING} className="w-[270px] overflow-hidden rounded-[14px] text-center" style={{ background: 'rgba(30,30,32,0.92)', backdropFilter: 'blur(30px)' }} onClick={(e) => e.stopPropagation()}>
              <div className="px-4 pb-4 pt-5"><div className="text-[17px] font-semibold">{t('Leave the room?')}</div><div className="mt-1 text-[13px]" style={{ color: IOS.label2 }}>{t('Your Luna will stop flying in this game.')}</div></div>
              <div className="grid grid-cols-2 text-[17px]" style={{ boxShadow: `inset 0 0.5px 0 ${IOS.sep}` }}>
                <button type="button" className="h-11" style={{ color: TINT }} onClick={() => setConfirm(false)}>{t('Stay')}</button>
                <button type="button" className="h-11 font-semibold" style={{ color: '#ff453a', boxShadow: `inset 0.5px 0 0 ${IOS.sep}` }} onClick={leave}>{t('Leave')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ------------------------------------------------------------------ results
function DcResults({ view, me, isHost, code }: { view: DcView; me: string; isHost: boolean; code: string }) {
  const ranked = [...view.players].sort((a, b) => b.total - a.total);
  const top = ranked[0]?.total ?? 0;
  const won = !!ranked.length && ranked[0].id === me && top > 0;
  const paid = useRef(false);
  useEffect(() => {
    if (paid.current) return;
    paid.current = true;
    const key = `dc-${code}-${view.until}`;
    const p = getPrefs();
    if ((p.paidGames ?? []).includes(key)) return;
    const coins = snCoins('dc', 25 + (won ? 25 : 0));
    candyForGame('dc');
    orangesForGame('dc'); datesForGame('dc'); chocsForGame('dc');
    setPrefs({ coins: wallet().coins + coins, paidGames: [...(p.paidGames ?? []), key].slice(-60) });
    giveFates('luna', 1);
    sfx.wishFanfare(won ? 3 : 1);
    setTimeout(() => toast(t('+{n} Stardust · +1 Shards of Luna', { n: coins }), 'success'), 900);
  }, []);
  const podium = ranked.slice(0, 3);
  const order = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium;
  const medal = ['🥇', '🥈', '🥉'];
  return (
    <div className="relative min-h-full overflow-hidden" style={{ background: skyFor(Math.min(top, 3000), 0.35) }}>
      <Stars n={40} alt={1} />
      <IosPage>
        <NavBar onBack={leave} backLabel={t('Leave')} title={t('Results')} tint={TINT} />
        {/* the podium: Lunas at their heights */}
        <div className="mt-6 flex items-end justify-center gap-4">
          {order.map((p) => {
            const place = ranked.indexOf(p);
            const h = place === 0 ? 132 : place === 1 ? 96 : 72;
            return (
              <motion.div key={p.id} className="flex w-[104px] flex-col items-center" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.2 + (2 - place) * 0.15 }}>
                <Luna skin={skinOf(p.skin) ?? (p.id === me ? lunaSkin() : undefined)} size={place === 0 ? 76 : 60} beat={0.5} />
                <div className="mt-1 max-w-full truncate text-[15px] font-semibold">{p.name}</div>
                <div className="text-[13px] tabular-nums" style={{ color: IOS.label2 }}>{fmt(p.total)} m</div>
                <div className="mt-2 flex w-full items-start justify-center rounded-t-[12px] pt-2 text-[22px]" style={{ height: h, background: 'linear-gradient(180deg, rgba(157,184,255,0.28), rgba(157,184,255,0.06))' }}>{medal[place]}</div>
              </motion.div>
            );
          })}
        </div>
        <Group header={t('Standings')}>
          {ranked.map((p, k) => (
            <Row key={p.id} icon={<span className="text-[15px] font-semibold tabular-nums">{k + 1}</span>} iconBg={k === 0 ? 'rgba(255,214,10,0.25)' : IOS.fill2} title={<>{p.name}{p.id === me && <span style={{ color: IOS.label2 }}> · {t('you')}</span>}</>} subtitle={<span className="tracking-[0.12em]">{p.tiers.map(moon).join('')}</span>} value={<span className="tabular-nums">{fmt(p.total)} m</span>} />
          ))}
        </Group>
        {view.recap && (
          <Group header={t('Every answer')}>
            {view.recap.map((r, k) => (
              <div key={k} className="ios-row px-4 py-3" style={k ? { boxShadow: `inset 0 0.5px 0 ${IOS.sep}` } : undefined}>
                <div className="text-[15px] font-semibold leading-5">{r.q.replace(/^Sebutkan /, '')}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ranked.map((p) => { const a = r.picks[p.id]; return <span key={p.id} className="rounded-full px-2 py-[2px] text-[13px]" style={{ background: IOS.fill2, color: tierColor(a?.tier ?? 0) }}>{p.name}: {a?.pick ?? '—'}{a?.tier === 6 ? ` · ${SECRET_LABEL}` : a && a.tier > 0 ? ` · ${TIER_LABEL[a.tier as Tier]}` : ''}</span>; })}
                </div>
              </div>
            ))}
          </Group>
        )}
        <div className="mt-8 grid gap-3">
          {isHost ? <IosButton id="dc-again" tint={TINT} ink={INK} onClick={() => send({ t: 'playAgain' })}>{t('Play again')}</IosButton> : <div className="text-center text-[15px]" style={{ color: IOS.label2 }}>{t('The host can start another game.')}</div>}
          <IosButton kind="gray" tint={TINT} onClick={leave}>{t('Leave room')}</IosButton>
        </div>
      </IosPage>
    </div>
  );
}

export const DC_MODE_NAME: Record<DcMode, string> = { classic: 'Classic', twins: 'No Twins', letter: 'Locked Letter', one: 'One Shot' };
const DC_MODE_BLURB: Record<DcMode, string> = {
  classic: 'Six tries a case. Rarer answers fly higher.',
  twins: 'If someone else gives the same answer, neither Luna flies that case.',
  letter: 'Every case comes with a first letter. Answers must start with it, and a hit flies a quarter higher.',
  one: 'One try a case, no second chances. A hit flies half again higher.'
};
