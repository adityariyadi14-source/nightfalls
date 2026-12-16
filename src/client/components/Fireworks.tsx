import { useEffect, useRef } from 'react';
import { useCalm } from '../lib/motion';

/* Fireworks on a canvas: a rocket climbs slowly on a thin spark trail, opens into a wide shower that hangs,
 * drifts down and fades, and a few leave a glitter of falling sparks. Everything runs on real time, so a
 * 120 Hz phone shows the same calm show as a 60 Hz one. `rate` is rockets per second (each launch waits for
 * its own gap, so they never come in clumps); `burst` fires a few one after another, half a second apart. */

const COLORS = ['#ff6b78', '#ffd24a', '#6fe0a0', '#7cc4ff', '#ff9cf2', '#fff4d6', '#ffae5a', '#c4a4ff'];
interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; r: number; rocket?: boolean; glitter?: boolean; ty?: number; trail?: number }

/** at most this many showers in the sky at once */
const MAX_AIR = 4;

export function Fireworks({ rate = 0.7, burst = 0, z = 70, className = 'fixed inset-0' }: { rate?: number; burst?: number; z?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useCalm();
  useEffect(() => {
    const cv = ref.current;
    if (!cv || calm) return;
    const g = cv.getContext('2d');
    if (!g) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    window.addEventListener('resize', size);
    const parts: Part[] = [];
    let air = 0;
    const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
    const launch = () => {
      if (air >= MAX_AIR || W === 0) return;
      air++;
      const x = W * (0.18 + Math.random() * 0.64);
      const ty = H * (0.14 + Math.random() * 0.28);
      // just enough speed to reach the top, about 1.4 s of climbing
      const vy = -Math.sqrt(2 * 0.045 * (H + 10 - ty));
      parts.push({ x, y: H + 10, vx: (Math.random() - 0.5) * 0.5, vy, life: 0, max: 400, c: pick(), r: 1.8, rocket: true, ty });
    };
    const explode = (p: Part) => {
      const n = 46 + Math.floor(Math.random() * 18);
      const two = Math.random() < 0.4 ? pick() : p.c;
      const ring = Math.random() < 0.25;
      const willow = !ring && Math.random() < 0.3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.08;
        const sp = ring ? 2.1 : 0.5 + Math.random() * 2.1;
        parts.push({
          x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0,
          max: willow ? 150 + Math.random() * 40 : 100 + Math.random() * 50,
          c: willow ? '#ffd98a' : i % 2 ? p.c : two, r: 1.5 + Math.random() * 0.9, glitter: willow || Math.random() < 0.08
        });
      }
      // a soft flash where it opened
      parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0, max: 14, c: '#fff6e0', r: 18 });
    };
    const timers: number[] = [];
    for (let i = 0; i < burst; i++) timers.push(window.setTimeout(launch, 250 + i * 520));
    // each launch waits a gap around 1/rate, with a little play so they never line up
    let nextAt = performance.now() + (burst ? burst * 520 + 400 : 300);
    const gap = () => (1000 / Math.max(0.05, rate)) * (0.7 + Math.random() * 0.6);
    let last = performance.now(), raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(50, now - last); last = now;
      const f = dt / 16.667;
      if (rate > 0 && now >= nextAt) { launch(); nextAt = now + gap(); }
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = `rgba(0,0,0,${Math.min(0.5, 0.1 * f)})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += f;
        if (p.rocket) {
          p.x += p.vx * f; p.y += p.vy * f; p.vy += 0.045 * f;
          g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
          p.trail = (p.trail ?? 0) + f;
          if (p.trail > 1.5) { p.trail = 0; parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 0.3, vy: 0.4 + Math.random() * 0.4, life: 0, max: 26, c: '#ffb84a', r: 1 }); }
          if (p.y <= (p.ty ?? 0) || p.vy >= 0) { parts.splice(i, 1); air = Math.max(0, air - 1); explode(p); }
          continue;
        }
        const drag = Math.pow(0.982, f);
        p.vx *= drag; p.vy = p.vy * drag + 0.018 * f;
        p.x += p.vx * f; p.y += p.vy * f;
        const k = 1 - p.life / p.max;
        if (k <= 0) { parts.splice(i, 1); continue; }
        // glitter twinkles as it falls
        const tw = p.glitter && k < 0.6 ? (Math.random() < 0.5 ? 0.25 : 1) : 1;
        g.globalAlpha = Math.max(0, Math.min(1, k * 1.4)) * tw * (p.r > 10 ? 0.35 : 1);
        g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, p.r > 10 ? p.r * (1 - k * 0.3) : p.r * (0.5 + k * 0.6), 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); window.removeEventListener('resize', size); };
  }, [calm, rate, burst]);
  if (calm) return null;
  return <canvas ref={ref} aria-hidden className={`pointer-events-none ${className}`} style={{ zIndex: z, width: '100%', height: '100%' }} />;
}
