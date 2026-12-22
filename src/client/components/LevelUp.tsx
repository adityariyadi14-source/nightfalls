import { useEffect, useRef, useState } from 'react';
import { usePrefs } from '../lib/prefs';
import { playerLevel } from '../lib/progress';
import { passLevel, passOpen, PASS_NAME } from '../lib/pass';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { useCalm, useSaverLevel } from '../lib/motion';

/* ============================================================ Level up
 * When the player's level or their Battle Pass level goes up, the screen dims and a bar fills from empty to full,
 * then bursts ("pop") into the new level. Two at once wait in line. A tap closes it; it also closes by itself.
 * Under Reduce motion and the Battery saver there is no filling or burst: the new level simply fades in.
 * Each device remembers the last levels it showed, so a save synced from another device does not replay old ones;
 * the very first look only notes the levels. */

type Up = { kind: 'player' | 'pass'; level: number; key: number };
const SEEN = 'nf-levels-seen-v1';
type Seen = { player?: number; pass?: string };
const readSeen = (): Seen => { try { return JSON.parse(localStorage.getItem(SEEN) ?? '{}') as Seen; } catch { return {}; } };
const writeSeen = (s: Seen) => { try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch { /* private mode */ } };
/** the pass level is kept per season, so a new season starting at level 1 is not a level-up */
const passKey = (season: string, level: number) => `${season}:${level}`;

let queueHook: ((u: Omit<Up, 'key'>) => void) | null = null;
/** show the animation now (the preview's button uses this) */
export function showLevelUp(kind: Up['kind'] = 'player', level?: number) {
  queueHook?.({ kind, level: level ?? (kind === 'pass' ? passLevel().level : playerLevel()) });
}

export function LevelUpHost() {
  const p = usePrefs();
  const [queue, setQueue] = useState<Up[]>([]);
  const n = useRef(0);
  useEffect(() => {
    queueHook = (u) => setQueue((q) => [...q, { ...u, key: ++n.current }]);
    if (typeof window !== 'undefined') (window as unknown as { __nfLevelUp?: (k?: Up['kind']) => void }).__nfLevelUp = (k) => showLevelUp(k ?? 'player');
    return () => { queueHook = null; };
  }, []);
  // watch both levels; a rise since the last one shown on this device is a level-up
  useEffect(() => {
    const seen = readSeen();
    const lv = playerLevel(p);
    const open = passOpen();
    const pl = open ? passLevel().level : 0;
    const pk = open ? passKey(PASS_NAME, pl) : seen.pass;
    const ups: Omit<Up, 'key'>[] = [];
    if (seen.player !== undefined && lv > seen.player) ups.push({ kind: 'player', level: lv });
    if (open && seen.pass) {
      const [season, was] = seen.pass.split(':');
      if (season === PASS_NAME && pl > Number(was)) ups.push({ kind: 'pass', level: pl });
    }
    if (seen.player !== lv || seen.pass !== pk) writeSeen({ player: lv, pass: pk });
    if (ups.length) setQueue((q) => [...q, ...ups.map((u) => ({ ...u, key: ++n.current }))]);
  }, [p]);
  const cur = queue[0];
  if (!cur) return null;
  return <LevelUpShow key={cur.key} up={cur} onDone={() => setQueue((q) => q.slice(1))} />;
}

const FILL_MS = 900;
function LevelUpShow({ up, onDone }: { up: Up; onDone: () => void }) {
  const reduce = useCalm();
  const saver = useSaverLevel();
  const calm = reduce || saver >= 3;
  const [popped, setPopped] = useState(calm);
  useEffect(() => {
    if (calm) sfx.success();
    const a = calm ? 0 : window.setTimeout(() => { setPopped(true); sfx.levelUp(); }, FILL_MS + 120);
    const b = window.setTimeout(onDone, calm ? 2200 : 3200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pass = up.kind === 'pass';
  const accent = pass ? '#ffcf5a' : '#b48cff';
  const accent2 = pass ? '#ff8a3a' : '#5ad8ff';
  return (
    <div className={`lvup fixed inset-0 z-[90] flex items-center justify-center ${calm ? 'lvup-calm' : ''}`} role="status" aria-live="polite" data-level-up={up.kind}
      onClick={() => { sfx.click(); onDone(); }} style={{ padding: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' }}>
      <div className="lvup-dim absolute inset-0" style={{ background: `radial-gradient(60% 50% at 50% 48%, ${accent}26, rgba(4,3,10,0.86) 70%)` }} />
      <div className="relative flex w-[min(88vw,420px)] flex-col items-center text-center">
        {/* the burst */}
        {popped && !calm && <>
          <span className="lvup-ring absolute left-1/2 top-[46%] h-[min(70vw,340px)] w-[min(70vw,340px)] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ boxShadow: `0 0 0 3px ${accent}, 0 0 60px 10px ${accent}88` }} />
          {Array.from({ length: 14 }, (_, k) => {
            const a = (k / 14) * Math.PI * 2;
            return <span key={k} className="lvup-bit absolute left-1/2 top-[46%] h-2 w-2 rounded-full" style={{ background: k % 2 ? accent : accent2, boxShadow: `0 0 10px ${k % 2 ? accent : accent2}`, ['--dx' as string]: `${Math.cos(a) * 160}px`, ['--dy' as string]: `${Math.sin(a) * 160}px`, animationDelay: `${(k % 3) * 30}ms` }} />;
          })}
        </>}
        <div className="lvup-label text-[13px] font-bold uppercase tracking-[0.24em]" style={{ color: accent }}>{pass ? PASS_NAME : t('Your level')}</div>
        {/* the number: the old one under the bar, the new one bursting out of it */}
        <div className="relative mt-2 flex h-[clamp(96px,26vw,150px)] items-center justify-center">
          {popped
            ? <div className="lvup-num leading-none tabular-nums" style={{ fontFamily: '"Anton", Impact, sans-serif', fontSize: 'clamp(96px,26vw,150px)', color: '#fff', textShadow: `0 0 40px ${accent}, 0 6px 0 rgba(0,0,0,0.4)` }}>{up.level}</div>
            : <div className="leading-none tabular-nums text-white/40" style={{ fontFamily: '"Anton", Impact, sans-serif', fontSize: 'clamp(72px,20vw,110px)' }}>{Math.max(1, up.level - 1)}</div>}
        </div>
        {/* the bar, from empty to full */}
        <div className="relative mt-4 h-3 w-full overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,0.1)', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.2)' }}>
          <div className={`${calm ? '' : 'lvup-fill '}h-full rounded-full`} style={{ width: '100%', background: `linear-gradient(90deg, ${accent2}, ${accent})`, boxShadow: `0 0 16px ${accent}`, animationDuration: `${FILL_MS}ms` }} />
          {!calm && <span className="lvup-shine pointer-events-none absolute inset-y-0 w-1/4" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)', animationDelay: `${FILL_MS}ms` }} />}
        </div>
        <div className={`${popped ? 'lvup-title ' : 'opacity-0 '}mt-5 text-[clamp(26px,7vw,36px)] font-black uppercase tracking-[0.04em] text-white`}>{t('Level up!')}</div>
        <div className={`${popped ? 'lvup-sub ' : 'opacity-0 '}mt-1 text-[14px] text-white/70`}>{pass ? t('Battle Pass level {n}', { n: up.level }) : t('Level {n}', { n: up.level })}</div>
        <div className="mt-6 text-[11px] uppercase tracking-[0.2em] text-white/35">{t('Tap to close')}</div>
      </div>
    </div>
  );
}
