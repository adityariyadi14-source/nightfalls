import { useEffect, useState } from 'react';
import { usePrefs } from '../lib/prefs';
import { frameCap, realCancel, realFrame } from '../lib/raf';

/** A small FPS readout (Settings → Show FPS): frames in the last half second, and the slowest frame. It counts the
 *  screen's real frames, not the ones the battery saver lets through to the game's own loops, and says so when
 *  those are capped (it used to read the capped count, so a resting menu looked like a slow phone). */
export function FpsMeter() {
  const on = usePrefs().fps;
  const [s, setS] = useState({ fps: 0, worst: 0, idle: false, cap: 0 });
  useEffect(() => {
    if (!on) return;
    let raf = 0, n = 0, worst = 0, last = performance.now(), from = last;
    const f = (t: number) => {
      n++; worst = Math.max(worst, t - last); last = t;
      if (t - from >= 500) {
        setS({ fps: Math.round((n * 1000) / (t - from)), worst: Math.round(worst), idle: document.documentElement.classList.contains('nf-idle'), cap: frameCap() });
        n = 0; worst = 0; from = t;
      }
      raf = realFrame(f);
    };
    raf = realFrame(f);
    return () => realCancel(raf);
  }, [on]);
  if (!on) return null;
  const col = s.fps >= 55 ? '#30d158' : s.fps >= 40 ? '#ffd60a' : '#ff453a';
  return (
    <div data-fps className="pointer-events-none fixed bottom-[max(8px,env(safe-area-inset-bottom))] left-2 z-[999] rounded-md bg-black/75 px-2 py-1 font-mono text-[11px] leading-tight text-white">
      <span style={{ color: col }}>{s.fps} fps</span> · {s.worst} ms{s.cap ? ` · ${s.cap} cap` : ''}
    </div>
  );
}
