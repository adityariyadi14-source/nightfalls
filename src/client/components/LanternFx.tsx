import { useMemo } from 'react';
import { lanternOn } from '../lib/lantern';
import { useSaverLevel } from '../lib/motion';
import { PaperLantern } from './LanternFrames';

/* ============================================================ the Lantern Festival on the home screen
 * A string of red lanterns swaying along the top, a warm glow low in the sky and a few sky lanterns
 * drifting up behind the page. Only during the event; the battery saver keeps the lanterns and drops
 * the rising ones. Only transforms and opacity animate, and nothing ever catches a tap. */

function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

/** The hanging string of lanterns, in place of the Christmas lights. */
export function LanternString() {
  const lv = useSaverLevel();
  if (!lanternOn()) return null;
  const n = 9;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-20 overflow-hidden">
      <svg className="absolute inset-x-0 top-0 h-8 w-full" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 1 Q5.5 7 11 2 T22 2 T33 2 T44 2 T55 2 T66 2 T77 2 T88 2 T100 2" stroke="#7a0a14" strokeWidth="0.5" fill="none" /></svg>
      {Array.from({ length: n }, (_, i) => {
        const x = (i + 0.5) * (100 / n);
        const y = 2 + Math.abs(Math.sin((x / 11) * Math.PI)) * 14;
        const big = i % 2 === 0;
        return (
          <span key={i} className={lv >= 4 ? 'absolute' : 'lny-sway absolute'} style={{ left: `calc(${x}% - 14px)`, top: y, width: 28, transformOrigin: '50% 0', animationDuration: `${2.6 + (i % 3) * 0.6}s`, animationDelay: `${-i * 0.4}s` }}>
            <svg viewBox="-16 -2 32 34" width={big ? 28 : 22} className="mx-auto block overflow-visible"><PaperLantern s={1} /></svg>
          </span>
        );
      })}
    </div>
  );
}

/** Sky lanterns rising slowly behind the page, and a warm glow low in the sky. */
export function SkyLanterns({ n: want = 10 }: { n?: number }) {
  const lv = useSaverLevel();
  const n = lv >= 4 ? 0 : lv >= 2 ? Math.ceil(want / 2) : want;
  const all = useMemo(() => { const r = seeded(2027); return Array.from({ length: want }, () => ({ x: 4 + r() * 92, s: 10 + r() * 12, d: 22 + r() * 18, b: -r() * 40, sway: 8 + r() * 24 })); }, [want]);
  if (!lanternOn()) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[75vh] overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: 'radial-gradient(70% 60% at 50% 100%, rgba(212,20,44,0.22), transparent 70%)' }} />
      {all.slice(0, n).map((l, i) => (
        <span key={i} className="lny-rise absolute bottom-0" style={{ left: `${l.x}%`, width: l.s, height: l.s * 1.25, animationDuration: `${l.d}s`, animationDelay: `${l.b}s`, ['--sway' as string]: `${l.sway}px` }}>
          <span className="block h-full w-full rounded-t-[45%] rounded-b-[20%]" style={{ background: 'linear-gradient(180deg, #ffd25a, #ff8a2a 60%, #d4142c)', boxShadow: '0 0 14px 4px rgba(255,160,60,0.45)' }} />
        </span>
      ))}
    </div>
  );
}
