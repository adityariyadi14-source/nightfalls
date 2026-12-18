import { useMemo } from 'react';
import { lanternOn } from '../lib/lantern';
import { ramadanOn } from '../lib/ramadan';
import { useSaverLevel } from '../lib/motion';
import { Crescent, Ketupat, Star5 } from './RamadanFrames';

/* ============================================================ Ramadan on the home screen
 * A string of ketupat and little stars swaying along the top with a gold crescent in the middle, and a few
 * slow gold sparks with a soft maghrib glow low in the sky. It waits until the Lantern Festival is over, so
 * the two strings never hang at once. The battery saver stills the swaying and drops the sparks. Only
 * transforms and opacity animate, and nothing ever catches a tap. */

function seeded(seed: number) { let h = seed >>> 0; return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296); }

const homeOn = () => ramadanOn() && !lanternOn();

/** The hanging string: ketupat and stars, the crescent in the middle. */
export function RamadanString() {
  const lv = useSaverLevel();
  if (!homeOn()) return null;
  const n = 9;
  return (
    <div aria-hidden data-ramadan-string className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-24 overflow-hidden">
      <svg className="absolute inset-x-0 top-0 h-8 w-full" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 1 Q5.5 7 11 2 T22 2 T33 2 T44 2 T55 2 T66 2 T77 2 T88 2 T100 2" stroke="#8a6a2a" strokeWidth="0.4" fill="none" /></svg>
      {Array.from({ length: n }, (_, i) => {
        const x = (i + 0.5) * (100 / n);
        const y = 2 + Math.abs(Math.sin((x / 11) * Math.PI)) * 14;
        const mid = i === Math.floor(n / 2);
        return (
          <span key={i} className={lv >= 4 ? 'absolute' : 'lny-sway absolute'} style={{ left: `calc(${x}% - 14px)`, top: y, width: 28, transformOrigin: '50% 0', animationDuration: `${2.6 + (i % 3) * 0.6}s`, animationDelay: `${-i * 0.4}s` }}>
            <svg viewBox="-14 -1 28 38" width={mid ? 34 : 22} className="mx-auto block overflow-visible">
              {mid ? (
                <g>
                  <line x1="0" y1="0" x2="0" y2="8" stroke="#c8902a" strokeWidth="0.8" />
                  <circle cy="18" r="13" fill="#ffe9a8" opacity="0.18" />
                  <g transform="translate(0 18)"><Crescent r={10} stroke="#c8902a" /></g>
                  <g transform="translate(4 18) scale(0.5)"><Star5 r={4} /></g>
                </g>
              ) : i % 2 ? (
                <g><line x1="0" y1="0" x2="0" y2="8" stroke="#c8902a" strokeWidth="0.6" /><g transform="translate(0 13)"><Star5 r={5} /></g></g>
              ) : <Ketupat s={0.9} />}
            </svg>
          </span>
        );
      })}
    </div>
  );
}

/** A soft maghrib glow low in the sky and gold sparks drifting up behind the page. */
export function RamadanSky({ n: want = 12 }: { n?: number }) {
  const lv = useSaverLevel();
  const n = lv >= 4 ? 0 : lv >= 2 ? Math.ceil(want / 2) : want;
  const all = useMemo(() => { const r = seeded(1448); return Array.from({ length: want }, () => ({ x: 4 + r() * 92, s: 2 + r() * 3, d: 16 + r() * 14, b: -r() * 30, sway: 6 + r() * 18 })); }, [want]);
  if (!homeOn()) return null;
  return (
    <div aria-hidden data-ramadan-sky className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[75vh] overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: 'radial-gradient(70% 60% at 50% 100%, rgba(255,150,80,0.16), rgba(42,138,106,0.08) 45%, transparent 72%)' }} />
      {all.slice(0, n).map((l, i) => (
        <span key={i} className="lny-rise absolute bottom-0 rounded-full" style={{ left: `${l.x}%`, width: l.s, height: l.s, background: '#ffd98a', boxShadow: '0 0 8px 2px rgba(255,217,138,0.6)', animationDuration: `${l.d}s`, animationDelay: `${l.b}s`, ['--sway' as string]: `${l.sway}px` }} />
      ))}
    </div>
  );
}
