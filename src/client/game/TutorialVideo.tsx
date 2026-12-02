import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LINES, type LineId } from '../../shared/voice';
import { Avatar } from '../components/Avatar';
import { RoleIcon } from '../components/Icon';
import { ROLES, type GameSettings, type RoleId, type Team } from '../../engine';
import { getPrefs } from '../lib/prefs';
import { playLine, preloadVoice, stopLine } from '../lib/voice';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ the Mafia tutorial video
 * Plays on the host's screen (often a TV) before the cards are dealt, while everyone else waits.
 * Built like a short film: a slow camera drift in every shot, drifting fog and embers, an iris wipe
 * between shots, chapter titles that slam in, subtitles that appear word by word, and sound effects on
 * the beats. The special roles of THIS game get their own cards. Narration plays when recorded.
 * Sizes use cqw (1% of the picture's width), so it looks the same on a phone or a TV. */

const RED = '#e0303f', BLUE = '#5aa8ff', GOLD = '#f2c94a', GREEN = '#8fdcaa';
const CARD_SECS = 3.6;

type Shot = { line: LineId; chapter: string; roles?: RoleId[]; team?: Team };

const caption = (id: LineId) => (getPrefs().lang === 'en' ? LINES[id].en : LINES[id].id);

/** The special roles in this game, grouped by side (Citizen and plain Mafia are explained elsewhere). */
function specialsOf(settings?: GameSettings): Record<Team, RoleId[]> {
  const picked = Object.entries(settings?.roles ?? {}).filter(([, n]) => (n ?? 0) > 0).map(([r]) => r as RoleId);
  const list = picked.length ? picked : (['doctor', 'detective', 'sheriff', 'godfather', 'silencer', 'jester'] as RoleId[]);
  const out: Record<Team, RoleId[]> = { town: [], mafia: [], neutral: [] };
  for (const r of list) if (ROLES[r] && r !== 'citizen' && r !== 'mafia') out[ROLES[r].team].push(r);
  return out;
}

function shotsFor(settings?: GameSettings): Shot[] {
  const sp = specialsOf(settings);
  const s: Shot[] = [
    { line: 'tut_1', chapter: 'Nightfalls' },
    { line: 'tut_2', chapter: 'Two sides' },
    { line: 'tut_3', chapter: 'Your card' }
  ];
  if (sp.town.length) s.push({ line: 'tut_town', chapter: 'Town roles', roles: sp.town.slice(0, 6), team: 'town' });
  if (sp.mafia.length) s.push({ line: 'tut_mafia', chapter: 'Mafia roles', roles: sp.mafia.slice(0, 5), team: 'mafia' });
  if (sp.neutral.length) s.push({ line: 'tut_neutral', chapter: 'Neutral roles', roles: sp.neutral.slice(0, 5), team: 'neutral' });
  s.push({ line: 'tut_4', chapter: 'The night' });
  if (settings?.playMode !== 'classic') s.push({ line: 'tut_5', chapter: 'Tasks & moves' });
  s.push({ line: 'tut_6', chapter: 'The morning' }, { line: 'tut_7', chapter: 'The talk' }, { line: 'tut_8', chapter: 'The vote' }, { line: 'tut_9', chapter: 'Winning' }, { line: 'tut_10', chapter: 'Ready?' });
  return s;
}

/** Seconds a shot needs: the narration, the time to read it, and the role cards. */
const minSecs = (s: Shot) => Math.max(caption(s.line).length * 0.062 + 2.2, s.roles ? 1.6 + s.roles.length * CARD_SECS : 0, 6.5);

export function TutorialVideo({ onDone, settings }: { onDone: () => void; settings?: GameSettings }) {
  const shots = useMemo(() => shotsFor(settings), [settings]);
  const [k, setK] = useState(-1); // -1: the opening titles
  const [dur, setDur] = useState(8);
  const [ending, setEnding] = useState(false);
  const done = useRef(false);
  const finish = () => { if (done.current) return; done.current = true; stopLine(); sfx.cardDeal(); setEnding(true); setTimeout(onDone, 1600); };
  useEffect(() => {
    preloadVoice(shots.map((s) => s.line));
    sfx.night();
    const a = setTimeout(() => setK(0), 3400);
    return () => { clearTimeout(a); stopLine(); };
  }, []);
  useEffect(() => {
    if (k < 0 || done.current) return;
    if (k >= shots.length) { finish(); return; }
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    const base = minSecs(shots[k]);
    setDur(base);
    sfx.whoosh();
    // the narration starts once the wipe has opened the shot
    const lead = setTimeout(() => {
      void playLine(shots[k].line).then((voice) => {
        if (!alive) return;
        const secs = Math.max(base, voice + 1.4);
        setDur(secs);
        timer = setTimeout(() => alive && setK((x) => x + 1), Math.max(500, secs * 1000 - (Date.now() - started)));
      });
    }, 500);
    return () => { alive = false; clearTimeout(lead); if (timer) clearTimeout(timer); };
  }, [k]);
  const shot = k >= 0 && k < shots.length ? shots[k] : null;
  return (
    <motion.div data-tutorial-video className="fixed inset-0 z-[90] flex items-center justify-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="relative aspect-video w-[min(100vw,177.78vh)] overflow-hidden bg-black" style={{ containerType: 'inline-size' } as CSSProperties}>
        <AnimatePresence mode="wait">
          {k < 0 && <Opening key="open" />}
          {shot && (
            <motion.div key={shot.line} className="absolute inset-0"
              initial={{ clipPath: 'circle(0% at 50% 50%)' }} animate={{ clipPath: 'circle(75% at 50% 50%)' }} exit={{ opacity: 0, scale: 1.06, filter: 'blur(6px)' }}
              transition={{ clipPath: { duration: 0.9, ease: [0.6, 0, 0.2, 1] }, default: { duration: 0.45 } }}>
              {/* the camera drifts slowly through every shot */}
              <motion.div className="absolute inset-0" initial={{ scale: 1.02, x: '0%' }} animate={{ scale: 1.1, x: k % 2 ? '1.5%' : '-1.5%' }} transition={{ duration: dur + 1, ease: 'linear' }}>
                <ShotScene shot={shot} dur={dur} />
              </motion.div>
              <Chapter n={k + 1} title={shot.chapter} />
            </motion.div>
          )}
          {ending && <Dealing key="deal" />}
        </AnimatePresence>
        <Vignette />
        <Grain />
        {shot && !ending && <Subtitle key={shot.line} text={caption(shot.line)} secs={dur} />}
        {/* letterbox bars and a progress line that follows the real length of each shot */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[4.5%] bg-black" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[4.5%] bg-black" />
        <div className="absolute inset-x-[2%] bottom-[1.6%] flex gap-[0.4cqw]">
          {shots.map((s, i) => <span key={s.line} className="h-[0.35cqw] min-h-[3px] flex-1 overflow-hidden rounded-full bg-white/15"><motion.span key={i === k ? `${s.line}-${dur}` : s.line} className="block h-full rounded-full" style={{ background: RED }} initial={{ width: i < k || ending ? '100%' : '0%' }} animate={{ width: i < k || ending || i === k ? '100%' : '0%' }} transition={i === k ? { duration: dur, ease: 'linear' } : { duration: 0.2 }} /></span>)}
        </div>
      </div>
      {!ending && (
        <button type="button" data-skip-tutorial onClick={() => { sfx.click(); finish(); }} className="fixed right-4 top-[max(16px,env(safe-area-inset-top))] z-[91] flex items-center gap-2 rounded-full border border-white/30 bg-black/60 px-4 py-2 text-[14px] font-bold uppercase tracking-wider text-white backdrop-blur hover:bg-white hover:text-black">
          {t('Skip')} <span aria-hidden>⏭</span>
        </button>
      )}
    </motion.div>
  );
}

/** What the other players see meanwhile. */
export function TutorialWait() {
  return (
    <div data-tutorial-wait className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden bg-black px-6 text-center" style={{ background: 'radial-gradient(60% 50% at 50% 40%, #2a0b12, #000 70%)' }}>
      <Embers n={18} color={RED} />
      <motion.div className="title text-glow relative text-[clamp(4.5rem,22vw,10rem)] leading-none tracking-[0.06em] text-white" initial={{ scale: 1.2, opacity: 0, filter: 'blur(10px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 1.1 }}>MAFIA</motion.div>
      <motion.div className="relative mt-1 h-[3px] w-40 origin-left rounded-full" style={{ background: RED }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.8, duration: 0.6 }} />
      <p className="relative mt-4 max-w-sm text-[16px] leading-relaxed text-white/80">{t('Watch the tutorial on your host’s screen.')}</p>
      <div className="relative mt-6 flex gap-1.5">{[0, 1, 2].map((i) => <motion.span key={i} className="h-2 w-2 rounded-full" style={{ background: RED }} animate={{ opacity: [0.2, 1, 0.2], y: [0, -4, 0] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />)}</div>
    </div>
  );
}

// ------------------------------------------------------------------ film pieces
function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }
const cq = (n: number) => `${n}cqw`;

function Grain() {
  return <motion.div className="pointer-events-none absolute inset-[-10%] opacity-[0.06]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }} animate={{ y: ['0%', '2%', '0%'] }} transition={{ duration: 0.3, repeat: Infinity }} />;
}
function Vignette() {
  return <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(75% 70% at 50% 50%, transparent 55%, rgba(0,0,0,0.75))' }} />;
}
/** Embers (or dust, or fireflies) drifting up through the shot. */
function Embers({ n = 22, color = '#ffb36b', seed = 3 }: { n?: number; color?: string; seed?: number }) {
  const dots = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: r() * 100, s: 0.2 + r() * 0.45, d: 6 + r() * 8, b: -r() * 12, sway: (r() - 0.5) * 8 })); }, [n, seed]);
  return (
    <div className="pointer-events-none absolute inset-0">
      {dots.map((p, i) => (
        <motion.span key={i} className="absolute rounded-full" style={{ left: `${p.x}%`, bottom: '-4%', width: cq(p.s), height: cq(p.s), background: color, boxShadow: `0 0 ${cq(p.s * 3)} ${color}` }}
          animate={{ y: ['0cqw', '-62cqw'], x: ['0cqw', cq(p.sway)], opacity: [0, 0.9, 0] }} transition={{ duration: p.d, repeat: Infinity, delay: p.b, ease: 'linear' }} />
      ))}
    </div>
  );
}
function Fog({ color = 'rgba(160,140,200,0.10)' }: { color?: string }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      {[0, 1].map((i) => <motion.div key={i} className="absolute h-[40%] w-[160%]" style={{ bottom: `${i * 14}%`, left: '-30%', background: `radial-gradient(50% 50% at 50% 50%, ${color}, transparent 70%)`, filter: 'blur(2cqw)' }} animate={{ x: i ? ['-8%', '8%'] : ['8%', '-8%'] }} transition={{ duration: 14 + i * 4, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }} />)}
    </div>
  );
}
function Stars({ n = 40 }: { n?: number }) {
  const st = useMemo(() => { const r = seeded(9); return Array.from({ length: n }, () => ({ x: r() * 100, y: r() * 55, s: 0.12 + r() * 0.22, d: 2 + r() * 3 })); }, [n]);
  return <div className="pointer-events-none absolute inset-0">{st.map((s, i) => <motion.span key={i} className="absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: cq(s.s), height: cq(s.s) }} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: s.d, repeat: Infinity, delay: i * 0.13 }} />)}</div>;
}

/** The chapter title: a small number, then a word that slams in with a red underline. */
function Chapter({ n, title }: { n: number; title: string }) {
  return (
    <div className="pointer-events-none absolute left-[5%] top-[8%]">
      <motion.div className="font-mono font-bold uppercase tracking-[0.4em] text-white/55" style={{ fontSize: cq(0.95) }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>{t('Chapter')} {String(n).padStart(2, '0')}</motion.div>
      <motion.div className="title leading-none text-white" style={{ fontSize: cq(3.4) }} initial={{ opacity: 0, scale: 1.6, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ delay: 0.6, duration: 0.45, ease: [0.2, 0.9, 0.3, 1.2] }}>{t(title)}</motion.div>
      <motion.div className="mt-[0.4cqw] h-[0.3cqw] origin-left rounded-full" style={{ background: RED, width: cq(8) }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.95, duration: 0.5 }} />
    </div>
  );
}

const KEY = /^(mafia|warga|town|townsfolk|kota|dokter|doctor|detektif|detective|voting|vote|malam|night|netral|neutral|kartu|card|pagi|morning|bohong|lie|menang|wins?|rahasia|secret|task)[.,!?…]*$/i;
/** Subtitles that appear word by word across most of the shot; the key words light up. */
function Subtitle({ text, secs }: { text: string; secs: number }) {
  const words = text.split(' ');
  const per = Math.min(0.32, Math.max(0.08, (secs * 0.6) / words.length));
  return (
    <div className="pointer-events-none absolute inset-x-[7%] bottom-[8%] text-center" style={{ fontSize: cq(1.85), lineHeight: 1.5 }}>
      <span className="rounded-[0.5cqw] px-[1cqw] py-[0.3cqw] [box-decoration-break:clone]" style={{ background: 'rgba(0,0,0,0.55)' }}>
        {words.map((w, i) => (
          <motion.span key={i} className="inline-block font-semibold" style={{ color: KEY.test(w) ? (/(mafia|bohong|lie)/i.test(w) ? '#ff6b78' : GOLD) : '#fff', marginRight: '0.32em' }} initial={{ opacity: 0, y: '0.4em', filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.7 + i * per, duration: 0.3 }}>{w}</motion.span>
        ))}
      </span>
    </div>
  );
}

function Opening() {
  const letters = 'MAFIA'.split('');
  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.2, filter: 'blur(10px)' }} transition={{ duration: 0.6 }} style={{ background: 'radial-gradient(60% 60% at 50% 50%, #2a0b16, #000 75%)' }}>
      <Embers n={26} color={RED} />
      <motion.div className="font-bold uppercase text-white/60" style={{ fontSize: cq(1.3), letterSpacing: '0.6em' }} initial={{ opacity: 0, letterSpacing: '1.4em' }} animate={{ opacity: 1, letterSpacing: '0.6em' }} transition={{ duration: 1.4 }}>Nightfalls</motion.div>
      <div className="title text-glow flex leading-none text-white" style={{ fontSize: cq(13) }}>
        {letters.map((ch, i) => <motion.span key={i} initial={{ opacity: 0, y: '40%', rotateX: 90 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.5 + i * 0.12, duration: 0.6, ease: [0.2, 0.9, 0.3, 1.1] }}>{ch}</motion.span>)}
      </div>
      <motion.div className="h-[0.35cqw] origin-center rounded-full" style={{ background: RED, width: cq(30) }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.4, duration: 0.6 }} />
      <motion.div className="mt-[1cqw] uppercase" style={{ color: RED, fontSize: cq(1.6), letterSpacing: '0.35em' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }}>{t('How to play')}</motion.div>
    </motion.div>
  );
}
function Dealing() {
  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="relative" style={{ width: cq(26), height: cq(16) }}>
        {[0, 1, 2, 3, 4].map((i) => <motion.div key={i} className="absolute left-1/2 top-0 rounded-[0.6cqw] border-2" style={{ width: cq(8), height: cq(11.5), marginLeft: cq(-4), borderColor: '#5a2a3a', background: 'repeating-linear-gradient(45deg, #1c1022 0 0.6cqw, #2a1430 0.6cqw 1.2cqw)' }} initial={{ y: 0, rotate: 0, x: 0 }} animate={{ x: cq((i - 2) * 7), rotate: (i - 2) * 9, y: cq(Math.abs(i - 2) * 0.8) }} transition={{ delay: i * 0.08, type: 'spring', stiffness: 160, damping: 14 }} />)}
      </div>
      <div className="title mt-[2cqw] tracking-[0.12em] text-white" style={{ fontSize: cq(4) }}>{t('Dealing the cards…')}</div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ cast
function Face({ i, size = 7, style }: { i: number; size?: number; style?: CSSProperties }) {
  return <div className="overflow-hidden rounded-full border-[0.2cqw] border-white/20 [&>div]:!h-full [&>div]:!w-full" style={{ width: cq(size), height: cq(size), ...style }}><Avatar index={i} size={96} ring={false} /></div>;
}
/** A villager standing in the street: a gentle idle bob, a soft shadow. */
function Person({ i, x, y, size = 7, delay = 0, children }: { i: number; x: number; y: number; size?: number; delay?: number; children?: ReactNode }) {
  return (
    <motion.div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }} initial={{ opacity: 0, y: '30%' }} animate={{ opacity: 1, y: '-50%' }} transition={{ delay, type: 'spring', stiffness: 140, damping: 16 }}>
      <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 2.4 + (i % 3) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}><Face i={i} size={size} /></motion.div>
      <div className="mx-auto mt-[0.4cqw] h-[0.6cqw] rounded-full bg-black/50 blur-[2px]" style={{ width: cq(size * 0.8) }} />
      {children}
    </motion.div>
  );
}
function Ico({ role, size, color, glow }: { role: RoleId; size: number; color?: string; glow?: boolean }) {
  const c = color ?? ROLES[role].color;
  return <span className="inline-flex items-center justify-center [&>svg]:h-full [&>svg]:w-full" style={{ width: cq(size), height: cq(size), color: c, filter: glow ? `drop-shadow(0 0 ${cq(size * 0.3)} ${c})` : undefined }}><RoleIcon role={role} size={64} /></span>;
}
/** Run sound effects on the beats of a shot. */
function useCues(cues: [number, () => void][]) {
  useEffect(() => { const ts = cues.map(([s, f]) => setTimeout(f, s * 1000)); return () => ts.forEach(clearTimeout); }, []);
}

// ------------------------------------------------------------------ the shots
function ShotScene({ shot, dur }: { shot: Shot; dur: number }) {
  if (shot.roles && shot.team) return <RolesShot roles={shot.roles} team={shot.team} />;
  switch (shot.line) {
    case 'tut_1': return <TownShot />;
    case 'tut_2': return <SidesShot />;
    case 'tut_3': return <CardShot />;
    case 'tut_4': return <NightShot />;
    case 'tut_5': return <TaskShot />;
    case 'tut_6': return <MorningShot />;
    case 'tut_7': return <TalkShot />;
    case 'tut_8': return <VoteShot />;
    case 'tut_9': return <WinShot />;
    case 'tut_10': return <EndShot dur={dur} />;
    default: return null;
  }
}

function NightSky({ moon = true, red = false }: { moon?: boolean; red?: boolean }) {
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #070614 0%, #150d2a 60%, #24123a 100%)' }} />
      <Stars />
      {moon && <motion.div className="absolute rounded-full" style={{ right: '12%', top: '14%', width: cq(9), height: cq(9), background: red ? 'radial-gradient(circle at 35% 35%, #ff9a9a, #a3121e)' : 'radial-gradient(circle at 35% 35%, #fffbe8, #cfc7ad)', boxShadow: `0 0 ${cq(6)} ${red ? '#e0303f' : '#fff6c8'}66` }} animate={{ y: ['0cqw', '-0.6cqw', '0cqw'] }} transition={{ duration: 6, repeat: Infinity }} />}
      {moon && <motion.div className="absolute h-[5%] w-[22%] rounded-full" style={{ right: '4%', top: '18%', background: 'rgba(20,14,40,0.85)', filter: 'blur(0.8cqw)' }} animate={{ x: ['10%', '-60%'] }} transition={{ duration: 16, ease: 'linear' }} />}
    </>
  );
}
function Skyline({ lit = 1, out = false }: { lit?: number; out?: boolean }) {
  const houses = [[2, 14, 30], [14, 12, 42], [24, 16, 26], [38, 10, 50], [46, 15, 34], [60, 12, 44], [70, 16, 30], [84, 14, 40]];
  return (
    <div className="absolute inset-x-0 bottom-0 h-[44%]">
      {houses.map(([x, w, h], i) => (
        <div key={i} className="absolute bottom-0" style={{ left: `${x}%`, width: `${w}%`, height: `${h * 2}%`, background: '#0b0913', boxShadow: 'inset 0 0.2cqw 0 #1e1a33' }}>
          <div className="absolute -top-[18%] left-[10%] h-[20%] w-[80%]" style={{ background: '#0b0913', clipPath: 'polygon(0 100%, 50% 0, 100% 100%)' }} />
          {[0, 1, 2].map((j) => <motion.span key={j} className="absolute h-[12%] w-[16%]" style={{ left: `${14 + j * 30}%`, top: '24%', background: GOLD, boxShadow: `0 0 ${cq(0.8)} ${GOLD}` }} initial={{ opacity: lit }} animate={out ? { opacity: [lit, lit, 0] } : { opacity: [lit, lit * 0.35, lit] }} transition={out ? { duration: 0.3, delay: 0.6 + ((i * 3 + j) % 8) * 0.25 } : { duration: 2 + ((i + j) % 3), repeat: Infinity, delay: (i * 0.7 + j) % 3 }} />)}
        </div>
      ))}
    </div>
  );
}

function TownShot() {
  useCues([[3.2, () => sfx.glitch()]]);
  return (
    <>
      <NightSky />
      {/* a shooting star */}
      <motion.div className="absolute h-[0.15cqw] w-[8cqw] rounded-full" style={{ top: '12%', left: '20%', background: 'linear-gradient(90deg, transparent, #fff)', rotate: '-20deg' }} initial={{ x: 0, opacity: 0 }} animate={{ x: '30cqw', y: '8cqw', opacity: [0, 1, 0] }} transition={{ delay: 1.6, duration: 1 }} />
      <Fog />
      <Skyline />
      <Embers n={10} color="#ffd9a0" seed={5} />
      {/* someone watching from the alley */}
      <motion.div className="absolute flex" style={{ left: '35.5%', bottom: '22%', gap: cq(0.7) }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0.2, 1] }} transition={{ delay: 3, duration: 2.4 }}>
        {[0, 1].map((e) => <span key={e} className="rounded-full" style={{ width: cq(0.7), height: cq(0.45), background: RED, boxShadow: `0 0 ${cq(1.2)} ${RED}` }} />)}
      </motion.div>
    </>
  );
}

function SidesShot() {
  useCues([[0.6, () => sfx.whoosh()], [1.4, () => sfx.explosion()], [4, () => sfx.pop()]]);
  const town: RoleId[] = ['citizen', 'doctor', 'detective', 'sheriff'];
  return (
    <>
      <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, #0b1a33 0%, #0b0b18 50%, #2a0b12 100%)` }} />
      <Embers n={14} color={BLUE} seed={2} />
      <motion.div className="absolute inset-y-0 left-0 flex w-1/2 flex-col items-center justify-center" initial={{ x: '-60%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.3 }}>
        <div className="title leading-none" style={{ fontSize: cq(6), color: BLUE, textShadow: `0 0 ${cq(3)} ${BLUE}88` }}>{t('Town')}</div>
        <div className="mt-[2cqw] flex" style={{ gap: cq(1.6) }}>{town.map((r, i) => <motion.div key={r} className="flex flex-col items-center" initial={{ y: 30, opacity: 0 }} animate={{ y: [0, -6, 0], opacity: 1 }} transition={{ opacity: { delay: 1 + i * 0.15 }, y: { delay: 1 + i * 0.15, duration: 2.2, repeat: Infinity } }}><Ico role={r} size={5} glow /><span className="mt-[0.4cqw] font-bold uppercase" style={{ fontSize: cq(0.9), color: ROLES[r].color }}>{t(ROLES[r].name)}</span></motion.div>)}</div>
      </motion.div>
      <motion.div className="absolute inset-y-0 right-0 flex w-1/2 flex-col items-center justify-center" initial={{ x: '60%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.3 }}>
        <div className="title leading-none" style={{ fontSize: cq(6), color: RED, textShadow: `0 0 ${cq(3)} ${RED}88` }}>{t('Mafia')}</div>
        <div className="mt-[2cqw] flex" style={{ gap: cq(1.6) }}>{(['mafia', 'godfather'] as RoleId[]).map((r, i) => <motion.div key={r} className="flex flex-col items-center" initial={{ y: 30, opacity: 0 }} animate={{ y: [0, -6, 0], opacity: 1 }} transition={{ opacity: { delay: 1.1 + i * 0.15 }, y: { delay: 1.1 + i * 0.15, duration: 2.2, repeat: Infinity } }}><Ico role={r} size={5} glow /><span className="mt-[0.4cqw] font-bold uppercase" style={{ fontSize: cq(0.9), color: ROLES[r].color }}>{t(ROLES[r].name)}</span></motion.div>)}</div>
      </motion.div>
      {/* the clash in the middle */}
      <motion.div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 title" style={{ fontSize: cq(5), color: '#fff' }} initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.4, type: 'spring', stiffness: 300, damping: 12 }}>VS</motion.div>
      <motion.div className="absolute left-1/2 top-1/2 h-[0.3cqw] w-[30cqw] -translate-x-1/2 -translate-y-1/2" style={{ background: 'linear-gradient(90deg, transparent, #fff, transparent)' }} initial={{ scaleX: 0, opacity: 1 }} animate={{ scaleX: [0, 1.4], opacity: [1, 0] }} transition={{ delay: 1.4, duration: 0.6 }} />
      <motion.div className="absolute bottom-[16%] left-1/2 flex -translate-x-1/2 items-center rounded-full border border-white/20 bg-black/40 px-[1.4cqw] py-[0.5cqw]" style={{ gap: cq(0.8) }} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 4, type: 'spring' }}>
        <Ico role="jester" size={2.4} /><span className="font-bold uppercase text-white/80" style={{ fontSize: cq(1) }}>+ {t('Neutral')}</span>
      </motion.div>
    </>
  );
}

function CardShot() {
  useCues([[0.4, () => sfx.cardDeal()], [0.6, () => sfx.cardDeal()], [0.8, () => sfx.cardDeal()], [2.2, () => sfx.cardSpin()], [2.9, () => sfx.reveal()]]);
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 60% at 50% 50%, #1b1030, #050409 75%)' }} />
      {/* a spotlight */}
      <motion.div className="absolute left-1/2 top-[-20%] h-[140%] w-[34%] -translate-x-1/2" style={{ background: 'linear-gradient(180deg, rgba(255,240,200,0.18), transparent 80%)', clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0 100%)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 0.8 }} />
      {/* cards fly out to every player */}
      {[-3, -2, -1, 1, 2, 3].map((p, i) => <motion.div key={p} className="absolute left-1/2 top-1/2 rounded-[0.5cqw] border-2" style={{ width: cq(6), height: cq(8.6), marginLeft: cq(-3), marginTop: cq(-4.3), borderColor: '#4a2a40', background: 'repeating-linear-gradient(45deg, #1c1022 0 0.5cqw, #2a1430 0.5cqw 1cqw)' }} initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: cq(p * 13), y: cq(14 + Math.abs(p) * 1.5), rotate: p * 12, opacity: 0.55 }} transition={{ delay: 0.3 + i * 0.1, type: 'spring', stiffness: 120, damping: 15 }} />)}
      {/* yours, turned over */}
      <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2" style={{ perspective: 1000 }}>
        <motion.div className="relative" style={{ width: cq(15), height: cq(21.5), transformStyle: 'preserve-3d' }} initial={{ rotateY: 0, scale: 0.6, y: '20%' }} animate={{ rotateY: [0, 0, 180], scale: [0.6, 1, 1], y: 0 }} transition={{ duration: 3, times: [0, 0.6, 1], delay: 0.4 }}>
          <div className="absolute inset-0 flex items-center justify-center rounded-[1cqw] border-2" style={{ backfaceVisibility: 'hidden', borderColor: '#5a3a50', background: 'repeating-linear-gradient(45deg, #1c1022 0 0.8cqw, #2a1430 0.8cqw 1.6cqw)' }}><span className="title text-white/40" style={{ fontSize: cq(4) }}>?</span></div>
          <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[1cqw] border-2" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', borderColor: GREEN, background: 'linear-gradient(160deg, #0f1c18, #070b0a)', boxShadow: `0 0 ${cq(4)} ${GREEN}55` }}>
            <Ico role="doctor" size={7} glow />
            <span className="title mt-[1cqw]" style={{ fontSize: cq(2.6), color: GREEN }}>{t(ROLES.doctor.name)}</span>
            <motion.div className="absolute inset-y-0 w-[40%]" style={{ background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.35), transparent)' }} initial={{ x: '-150%' }} animate={{ x: '350%' }} transition={{ delay: 3.6, duration: 1 }} />
          </div>
        </motion.div>
      </div>
      <motion.div className="absolute right-[22%] top-[30%]" style={{ fontSize: cq(6) }} initial={{ opacity: 0, scale: 0, rotate: -20 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 4.2, type: 'spring' }}>🤫</motion.div>
    </>
  );
}

/** One special role at a time: a big glowing card with what the role does; the others wait in a row below. */
function RolesShot({ roles, team }: { roles: RoleId[]; team: Team }) {
  const [i, setI] = useState(-1);
  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = [];
    roles.forEach((_, k) => ts.push(setTimeout(() => { setI(k); sfx.cardSpin(); }, (1.2 + k * CARD_SECS) * 1000)));
    return () => ts.forEach(clearTimeout);
  }, []);
  const tint = team === 'town' ? BLUE : team === 'mafia' ? RED : '#c48cff';
  const r = i >= 0 ? ROLES[roles[i]] : null;
  return (
    <>
      <div className="absolute inset-0" style={{ background: `radial-gradient(70% 70% at 50% 45%, ${tint}26, #06050c 75%)` }} />
      <Embers n={16} color={tint} seed={team.length} />
      {/* rotating rays behind the card */}
      <motion.div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ width: cq(46), height: cq(46), background: `repeating-conic-gradient(${tint}22 0 6deg, transparent 6deg 18deg)`, WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 70%)' }} animate={{ rotate: 360 }} transition={{ duration: 30, repeat: Infinity, ease: 'linear' }} />
      <AnimatePresence mode="wait">
        {r && (
          <motion.div key={r.id} className="absolute left-1/2 top-[44%] flex -translate-x-1/2 -translate-y-1/2 items-center overflow-hidden rounded-[1.4cqw] border-2" style={{ width: cq(60), height: cq(22), gap: cq(2.4), padding: cq(2.2), borderColor: r.color, background: 'linear-gradient(135deg, rgba(10,10,20,0.92), rgba(20,16,32,0.92))', boxShadow: `0 0 ${cq(5)} ${r.color}55` }}
            initial={{ x: '40%', opacity: 0, rotateY: -40 }} animate={{ x: '-50%', opacity: 1, rotateY: 0 }} exit={{ x: '-140%', opacity: 0, rotateY: 40 }} transition={{ type: 'spring', stiffness: 110, damping: 16 }}>
            <div className="relative flex shrink-0 items-center justify-center" style={{ width: cq(13), height: cq(13) }}>
              <motion.span className="absolute inset-0 rounded-full border-2 border-dashed" style={{ borderColor: `${r.color}aa` }} animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }} />
              <motion.span className="absolute inset-[12%] rounded-full" style={{ background: `${r.color}22` }} animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />
              <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2, type: 'spring', stiffness: 260, damping: 12 }}><Ico role={r.id} size={7} glow /></motion.span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold uppercase tracking-[0.25em]" style={{ fontSize: cq(0.9), color: tint }}>{t(team === 'town' ? 'Town' : team === 'mafia' ? 'Mafia' : 'Neutral')}</div>
              <div className="title leading-none" style={{ fontSize: cq(3.6), color: r.color }}>{t(r.name)}</div>
              <div className="mt-[0.8cqw] leading-snug text-white/90" style={{ fontSize: cq(1.8) }}>
                {t(r.short).split(' ').map((w, k) => <motion.span key={k} className="inline-block" style={{ marginRight: '0.3em' }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 + k * 0.06 }}>{w}</motion.span>)}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* the line-up */}
      <div className="absolute bottom-[19%] left-1/2 flex -translate-x-1/2" style={{ gap: cq(1.2) }}>
        {roles.map((id, k) => (
          <motion.div key={id} className="flex items-center justify-center rounded-full border-2" style={{ width: cq(4.4), height: cq(4.4), borderColor: k === i ? ROLES[id].color : 'rgba(255,255,255,0.15)', background: k === i ? `${ROLES[id].color}33` : 'rgba(0,0,0,0.4)' }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: k <= i ? 1 : 0.45, y: 0, scale: k === i ? 1.2 : 1 }} transition={{ delay: k * 0.08 }}>
            <Ico role={id} size={2.4} color={k <= i ? undefined : 'rgba(255,255,255,0.5)'} />
          </motion.div>
        ))}
      </div>
    </>
  );
}

function NightShot() {
  useCues([[0.3, () => sfx.night()], [3.2, () => sfx.knife()], [3.6, () => sfx.shield()], [5.6, () => sfx.oracle()], [6.6, () => sfx.reveal()]]);
  const xs = [20, 35, 50, 65, 80];
  return (
    <>
      <NightSky red />
      <Skyline lit={0.9} out />
      <motion.div className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: 0.45 }} transition={{ delay: 1.2, duration: 1.4 }} />
      <Fog color="rgba(120,90,160,0.12)" />
      {xs.map((x, i) => <Person key={i} i={i + 2} x={x} y={60} size={6.4} delay={0.2 + i * 0.1} />)}
      {/* the Mafia's slash on the middle one... */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 56.25" preserveAspectRatio="none">
        <motion.path d="M44 26 L56 41" stroke={RED} strokeWidth="0.7" strokeLinecap="round" fill="none" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: [0, 1, 1, 0] }} transition={{ delay: 3.1, duration: 0.9 }} style={{ filter: `drop-shadow(0 0 1px ${RED})` }} />
      </svg>
      <motion.div className="absolute left-1/2 top-[27%] -translate-x-1/2" initial={{ opacity: 0, y: '-60%' }} animate={{ opacity: [0, 1, 1, 0.8], y: 0 }} transition={{ delay: 2.4, duration: 0.8 }}><Ico role="mafia" size={4} color={RED} glow /></motion.div>
      {/* ...stopped by the Doctor's shield */}
      <motion.div className="absolute rounded-full border-[0.3cqw]" style={{ left: '50%', top: '60%', width: cq(10), height: cq(10), marginLeft: cq(-5), marginTop: cq(-6), borderColor: GREEN, boxShadow: `0 0 ${cq(3)} ${GREEN}, inset 0 0 ${cq(2)} ${GREEN}` }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.15, 1], opacity: 1 }} transition={{ delay: 3.5, duration: 0.6 }} />
      {[0, 1].map((k) => <motion.div key={k} className="absolute rounded-full border" style={{ left: '50%', top: '60%', width: cq(10), height: cq(10), marginLeft: cq(-5), marginTop: cq(-6), borderColor: GREEN }} initial={{ scale: 1, opacity: 0 }} animate={{ scale: [1, 1.8], opacity: [0.8, 0] }} transition={{ delay: 3.7 + k * 0.4, duration: 1 }} />)}
      {/* the Detective's lens sweeping along the street, stopping on one */}
      <motion.div className="absolute" style={{ top: '46%' }} initial={{ left: '12%', opacity: 0 }} animate={{ left: ['12%', '80%', '73%'], opacity: 1 }} transition={{ delay: 4.6, duration: 1.8, times: [0, 0.75, 1] }}>
        <Ico role="detective" size={5} glow />
      </motion.div>
      <motion.div className="absolute rounded-[0.4cqw] border-2 px-[0.8cqw] font-bold uppercase" style={{ left: '74%', top: '37%', fontSize: cq(1.2), borderColor: RED, color: RED, rotate: '-8deg' }} initial={{ scale: 2.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 6.6, type: 'spring', stiffness: 400, damping: 14 }}>{t('Suspicious')}</motion.div>
    </>
  );
}

function TaskShot() {
  useCues([[0.8, () => sfx.pop()], [1.4, () => sfx.pop()], [2, () => sfx.pop()], [2.6, () => sfx.success()], [3.8, () => sfx.wishMerge()]]);
  const dots = [[30, 30], [70, 26], [62, 70], [34, 66]];
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 60% at 40% 50%, #18122e, #050409 75%)' }} />
      <Embers n={12} color={GOLD} seed={7} />
      {/* a phone doing a quick task: join the stars */}
      <motion.div className="absolute left-[30%] top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[2cqw] border-[0.35cqw] border-white/30 bg-[#0c0c16]" style={{ width: cq(17), height: cq(30) }} initial={{ y: '-30%', opacity: 0, rotate: -6 }} animate={{ y: '-50%', opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 90, damping: 14 }}>
        <svg viewBox="0 0 100 100" className="absolute left-0 top-[18%] w-full">
          {dots.map(([x, y], i) => <motion.circle key={i} cx={x} cy={y} r="4" fill={GOLD} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.1 }} />)}
          <motion.path d={`M${dots.map((d) => d.join(' ')).join(' L')} Z`} fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.8, duration: 1.8, ease: 'easeInOut' }} />
        </svg>
        <motion.div className="absolute inset-x-0 bottom-[10%] text-center font-bold uppercase" style={{ color: GOLD, fontSize: cq(1.3) }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 2.6, type: 'spring' }}>✓ {t('Task done')}</motion.div>
        <motion.div className="absolute inset-0" style={{ background: `radial-gradient(circle, ${GOLD}55, transparent 60%)` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }} transition={{ delay: 2.6, duration: 0.8 }} />
      </motion.div>
      <motion.div className="absolute left-[30%] top-[22%] -translate-x-1/2 font-bold uppercase text-white/70" style={{ fontSize: cq(1.1) }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ delay: 2.8, duration: 1.4 }}>{t('Power unlocked')}</motion.div>
      {/* a secret move card arrives, spinning */}
      <div className="absolute left-[64%] top-1/2 -translate-x-1/2 -translate-y-1/2">
        <motion.div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ width: cq(30), height: cq(30), background: `repeating-conic-gradient(${GOLD}33 0 6deg, transparent 6deg 18deg)`, WebkitMaskImage: 'radial-gradient(circle, black 15%, transparent 65%)' }} initial={{ opacity: 0 }} animate={{ opacity: 1, rotate: 360 }} transition={{ opacity: { delay: 3.8 }, rotate: { duration: 14, repeat: Infinity, ease: 'linear' } }} />
        <motion.div className="relative flex flex-col items-center justify-center rounded-[1cqw] border-2" style={{ width: cq(13), height: cq(18.5), borderColor: GOLD, background: 'linear-gradient(160deg, #3a2a08, #140e04)', boxShadow: `0 0 ${cq(4)} ${GOLD}66` }} initial={{ y: '120%', rotateY: 540, opacity: 0, scale: 0.6 }} animate={{ y: 0, rotateY: 0, opacity: 1, scale: 1 }} transition={{ delay: 3.6, duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}>
          <span style={{ fontSize: cq(5) }}>🃏</span>
          <span className="mt-[0.6cqw] text-center font-bold uppercase leading-tight" style={{ color: GOLD, fontSize: cq(1.2) }}>{t('Secret move')}</span>
          <span className="mt-[0.4cqw] text-white/60" style={{ fontSize: cq(0.9) }}>{t('from night 2')}</span>
        </motion.div>
      </div>
    </>
  );
}

function MorningShot() {
  useCues([[0.4, () => sfx.day()], [2.9, () => sfx.paper()], [3.4, () => sfx.death()]]);
  return (
    <>
      <motion.div className="absolute inset-0" initial={{ background: 'linear-gradient(180deg, #070614, #24123a)' }} animate={{ background: 'linear-gradient(180deg, #ff9f6b, #7a3a5e)' }} transition={{ duration: 2.4 }} />
      <motion.div className="absolute left-1/2 rounded-full" style={{ width: cq(12), height: cq(12), marginLeft: cq(-6), background: 'radial-gradient(circle, #fff6c8, #ffb347)', boxShadow: `0 0 ${cq(10)} #ffb347` }} initial={{ top: '75%' }} animate={{ top: '14%' }} transition={{ duration: 2.4, ease: 'easeOut' }} />
      {/* birds */}
      {[0, 1, 2].map((b) => (
        <motion.svg key={b} viewBox="0 0 20 8" className="absolute" style={{ width: cq(2.2), top: `${18 + b * 6}%` }} initial={{ left: '-5%' }} animate={{ left: '105%' }} transition={{ delay: 1 + b * 0.4, duration: 7, ease: 'linear' }}>
          <motion.path d="M0 4 Q5 0 10 4 Q15 0 20 4" fill="none" stroke="#3a1a20" strokeWidth="1.4" animate={{ d: ['M0 4 Q5 0 10 4 Q15 0 20 4', 'M0 2 Q5 6 10 4 Q15 6 20 2', 'M0 4 Q5 0 10 4 Q15 0 20 4'] }} transition={{ duration: 0.6, repeat: Infinity }} />
        </motion.svg>
      ))}
      <Skyline lit={0.1} />
      {/* the morning paper */}
      <motion.div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 rounded-[0.4cqw] p-[1.6cqw] text-[#1c1410]" style={{ width: cq(34), background: '#f3ead6', boxShadow: '0 1.5cqw 3cqw rgba(0,0,0,0.5)' }} initial={{ scale: 0.1, rotate: 720, opacity: 0 }} animate={{ scale: 1, rotate: -3, opacity: 1 }} transition={{ delay: 2.6, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}>
        <div className="border-b-2 border-[#1c1410] pb-[0.4cqw] text-center font-black uppercase tracking-[0.2em]" style={{ fontSize: cq(1.3) }}>The Nightfalls Times</div>
        <div className="mt-[1cqw] flex items-center" style={{ gap: cq(1.6) }}>
          <div className="grayscale"><Face i={4} size={7} /></div>
          <div>
            <div className="title leading-none" style={{ fontSize: cq(2.6) }}>✝ {t('Found at dawn')}</div>
            <div className="mt-[0.4cqw] font-semibold" style={{ fontSize: cq(1.3), color: '#6a5a4a' }}>{t('Role')}: {t(ROLES.citizen.name)}</div>
          </div>
        </div>
      </motion.div>
    </>
  );
}

function TalkShot() {
  useCues([[0.9, () => sfx.pop()], [1.7, () => sfx.pop()], [2.5, () => sfx.pop()], [3.3, () => sfx.pop()], [4.6, () => sfx.glitch()]]);
  const seats = [[16, 66], [32, 58], [50, 54], [68, 58], [84, 66]];
  const lines = [[0, '?'], [2, '!'], [4, '…'], [1, '?!']] as const;
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 55% at 50% 100%, #3a2412, #0c0806 75%)' }} />
      {/* a lamp swinging over the table */}
      <motion.div className="absolute left-1/2 top-0 origin-top" style={{ height: '30%' }} animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
        <div className="mx-auto h-full w-[0.15cqw] bg-white/30" />
        <div className="-mt-[0.4cqw] rounded-b-full" style={{ width: cq(5), height: cq(2.4), marginLeft: cq(-2.4), background: '#2a2a2a', boxShadow: `0 ${cq(2)} ${cq(8)} ${GOLD}66` }} />
      </motion.div>
      <div className="absolute left-1/2 top-[74%] -translate-x-1/2 rounded-[50%]" style={{ width: cq(70), height: cq(12), background: 'radial-gradient(ellipse, #5a3a1e, #2a1a0c)' }} />
      {seats.map(([x, y], i) => <Person key={i} i={i + 6} x={x} y={y} size={6.4} delay={i * 0.1} />)}
      {lines.map(([who, s], k) => (
        <motion.div key={k} className="absolute rounded-[1cqw] bg-white px-[1.2cqw] py-[0.5cqw] font-black text-black" style={{ left: `${seats[who][0]}%`, top: `${seats[who][1] - 22}%`, fontSize: cq(2.4), x: '-50%' }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.2, 1], opacity: 1, rotate: [0, -6, 4, 0] }} transition={{ delay: 0.9 + k * 0.8, duration: 0.5 }}>{s}</motion.div>
      ))}
      {/* the liar: a red glint the others cannot see */}
      <motion.div className="absolute rounded-full" style={{ left: `${seats[3][0]}%`, top: `${seats[3][1]}%`, width: cq(9), height: cq(9), marginLeft: cq(-4.5), marginTop: cq(-5), boxShadow: `0 0 ${cq(4)} ${RED}` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.4, 1] }} transition={{ delay: 4.6, duration: 1.6 }} />
      <motion.div className="absolute font-bold uppercase" style={{ left: `${seats[3][0]}%`, top: `${seats[3][1] - 22}%`, fontSize: cq(1.6), color: RED, x: '-50%' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 5.2 }}>{t('Trust me!')}</motion.div>
    </>
  );
}

function VoteShot() {
  useCues([[1, () => sfx.vote()], [1.4, () => sfx.vote()], [1.8, () => sfx.vote()], [2.2, () => sfx.vote()], [3.4, () => sfx.gavel()], [4.6, () => sfx.reveal()]]);
  const seats = [16, 33, 50, 67, 84];
  const target = 2;
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 60% at 50% 40%, #2a1016, #070407 75%)' }} />
      {/* votes fly to the accused */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 56.25" preserveAspectRatio="none">
        {seats.map((x, i) => i !== target && <motion.path key={i} d={`M${x} 34 Q${(x + 50) / 2} ${22} 50 30`} stroke={GOLD} strokeWidth="0.35" strokeDasharray="1 1" fill="none" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 1 + (i > target ? i - 1 : i) * 0.4, duration: 0.5 }} />)}
      </svg>
      {seats.map((x, i) => (
        <Person key={i} i={i + 10} x={x} y={i === target ? 52 : 62} size={i === target ? 8 : 6.2} delay={i * 0.08}>
          {i === target && <motion.div className="absolute -right-[1cqw] -top-[1cqw] flex items-center justify-center rounded-full font-bold text-white" style={{ width: cq(3), height: cq(3), background: RED, fontSize: cq(1.4) }} initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ delay: 2.4 }}>4</motion.div>}
        </Person>
      ))}
      {/* the gavel comes down; the screen shakes */}
      <motion.div className="absolute inset-0" initial={{ x: 0 }} animate={{ x: [0, -8, 7, -4, 0] }} transition={{ delay: 3.4, duration: 0.35 }}>
        <motion.div className="absolute right-[16%] top-[16%] origin-bottom-right" style={{ fontSize: cq(6) }} initial={{ rotate: -50, opacity: 0 }} animate={{ rotate: [-50, -50, 10, 0], opacity: 1 }} transition={{ delay: 2.8, duration: 0.7, times: [0, 0.5, 0.85, 1] }}>🔨</motion.div>
      </motion.div>
      <motion.div className="absolute left-1/2 top-[18%] flex -translate-x-1/2 items-center rounded-[0.6cqw] border-2 px-[1.6cqw] py-[0.6cqw]" style={{ gap: cq(1), borderColor: RED, color: RED, background: 'rgba(0,0,0,0.5)' }} initial={{ opacity: 0, scale: 2.2 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 4.6, type: 'spring', stiffness: 380, damping: 14 }}>
        <Ico role="mafia" size={3} color={RED} glow /><span className="title" style={{ fontSize: cq(3) }}>{t('Mafia')}!</span>
      </motion.div>
    </>
  );
}

function WinShot() {
  useCues([[0.6, () => sfx.angel()], [3.8, () => sfx.siren()]]);
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #0b1a33, #0b0b18 50%, #2a0b12)' }} />
      {/* a balance: who outweighs whom */}
      <div className="absolute left-1/2 top-[22%] -translate-x-1/2" style={{ width: cq(52) }}>
        <div className="mx-auto h-[24cqw] w-[0.5cqw] bg-white/25" />
        <motion.div className="absolute left-0 right-0 top-[2cqw] origin-center" initial={{ rotate: 0 }} animate={{ rotate: [0, -10, -10, 0, 0] }} transition={{ duration: 7, times: [0, 0.15, 0.45, 0.6, 1] }}>
          <div className="h-[0.5cqw] rounded-full bg-white/50" />
          <div className="absolute left-0 top-0 flex flex-col items-center" style={{ width: cq(18), marginLeft: cq(-4) }}>
            <div className="h-[5cqw] w-[0.15cqw] bg-white/30" />
            <div className="flex justify-center rounded-b-full border-2 border-t-0 px-[1cqw] pb-[0.6cqw]" style={{ borderColor: BLUE, gap: cq(0.4) }}>{[0, 1, 2].map((k) => <Ico key={k} role="citizen" size={3.4} color={BLUE} />)}</div>
          </div>
          <div className="absolute right-0 top-0 flex flex-col items-center" style={{ width: cq(18), marginRight: cq(-4) }}>
            <div className="h-[5cqw] w-[0.15cqw] bg-white/30" />
            <div className="flex justify-center rounded-b-full border-2 border-t-0 px-[1cqw] pb-[0.6cqw]" style={{ borderColor: RED, gap: cq(0.4) }}>{[0, 1].map((k) => <motion.span key={k} initial={{ opacity: 1 }} animate={{ opacity: [1, 0.25, 0.25, 1] }} transition={{ duration: 7, times: [0, 0.12, 0.5, 0.6] }}><Ico role="mafia" size={3.4} color={RED} /></motion.span>)}</div>
          </div>
        </motion.div>
      </div>
      <motion.div className="title absolute left-[8%] top-[64%]" style={{ fontSize: cq(4), color: BLUE }} initial={{ opacity: 0, x: -30 }} animate={{ opacity: [0, 1, 1, 0.35] }} transition={{ duration: 7, times: [0.05, 0.12, 0.5, 0.6] }}>{t('Town wins')}</motion.div>
      <motion.div className="title absolute right-[8%] top-[64%]" style={{ fontSize: cq(4), color: RED }} initial={{ opacity: 0, x: 30 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: 7, times: [0, 0.55, 0.62] }}>{t('Mafia wins')}</motion.div>
      <motion.div className="absolute right-[8%] top-[76%] text-white/70" style={{ fontSize: cq(1.4) }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: 7, times: [0, 0.6, 0.68] }}>{t('as many Mafia as town')}</motion.div>
      <motion.div className="absolute left-[8%] top-[76%] text-white/70" style={{ fontSize: cq(1.4) }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0.35] }} transition={{ duration: 7, times: [0.08, 0.16, 0.5, 0.6] }}>{t('every Mafia caught')}</motion.div>
    </>
  );
}

function EndShot({ dur }: { dur: number }) {
  useCues([[Math.max(2.4, dur - 3.4), () => sfx.glitch()]]);
  const at = Math.max(2.4, dur - 3.4);
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 60% at 50% 50%, #1a0610, #000 75%)' }} />
      <Embers n={24} color={RED} seed={11} />
      <motion.div className="absolute left-1/2 top-[30%] flex -translate-x-1/2 items-center text-white/80" style={{ gap: cq(1), fontSize: cq(1.8) }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: [0, 1, 1, 0], y: 0 }} transition={{ duration: at, times: [0, 0.1, 0.85, 1] }}><span style={{ fontSize: '1.6em' }}>🤐</span>{t('Out of the game? Stay quiet.')}</motion.div>
      <motion.div className="title text-glow absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap leading-none text-white" style={{ fontSize: cq(9) }} initial={{ opacity: 0, scale: 1.6, filter: 'blur(14px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', x: ['-50%', '-50%', '-49%', '-51%', '-50%'] }} transition={{ delay: at, duration: 0.8, x: { delay: at + 0.8, duration: 0.25 } }}>{t('Trust no one.')}</motion.div>
      <motion.div className="absolute inset-0" style={{ background: RED, mixBlendMode: 'overlay' }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.6, 0] }} transition={{ delay: at + 0.7, duration: 0.5 }} />
    </>
  );
}
