import { useEffect, useRef } from 'react';
import { useCalm } from '../lib/motion';

/* Fireworks on a canvas: rockets climb with a spark trail, burst into a shower of colour that falls and fades,
 * some crackle into a second burst. `rate` is rockets per second; `burst` fires a volley straight away. */

const COLORS = ['#ff4d5a', '#ffd24a', '#4dd68a', '#5ab4ff', '#ff8af0', '#ffffff', '#ff9a3a', '#b48cff'];
interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; r: number; rocket?: boolean; crackle?: boolean; ty?: number }

export function Fireworks({ rate = 1.2, burst = 0, z = 70, className = 'fixed inset-0' }: { rate?: number; burst?: number; z?: number; className?: string }) {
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
    const launch = () => {
      const x = W * (0.15 + Math.random() * 0.7);
      parts.push({ x, y: H + 10, vx: (Math.random() - 0.5) * 1.2, vy: -(H * 0.012 + 6 + Math.random() * 3), life: 0, max: 200, c: COLORS[Math.floor(Math.random() * COLORS.length)], r: 2.2, rocket: true, ty: H * (0.15 + Math.random() * 0.3) });
    };
    const explode = (p: Part, n = 70, crackle = true) => {
      const c2 = Math.random() < 0.35 ? COLORS[Math.floor(Math.random() * COLORS.length)] : p.c;
      const ring = Math.random() < 0.3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.1;
        const sp = ring ? 4.2 : 1 + Math.random() * 4.4;
        parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 55 + Math.random() * 35, c: i % 2 ? p.c : c2, r: 1.6 + Math.random() * 1.2, crackle: crackle && Math.random() < 0.12 });
      }
    };
    for (let i = 0; i < burst; i++) setTimeout(launch, i * 180);
    let acc = 0, last = performance.now(), raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(50, now - last); last = now;
      acc += (dt / 1000) * rate;
      while (acc >= 1) { launch(); acc -= 1; }
      if (Math.random() < (dt / 1000) * rate - Math.floor((dt / 1000) * rate)) launch();
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life++;
        if (p.rocket) {
          p.x += p.vx; p.y += p.vy; p.vy += 0.12;
          g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
          if (Math.random() < 0.6) parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 0.6, vy: 1 + Math.random(), life: 0, max: 18, c: '#ffb84a', r: 1.1 });
          if (p.y <= (p.ty ?? 0) || p.vy >= 0) { parts.splice(i, 1); explode(p); }
          continue;
        }
        p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.06;
        const k = 1 - p.life / p.max;
        if (k <= 0) { if (p.crackle) explode({ ...p, c: '#fff6d0' }, 8, false); parts.splice(i, 1); continue; }
        g.globalAlpha = Math.max(0, k);
        g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, p.r * (0.6 + k * 0.6), 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }, [calm, rate, burst]);
  if (calm) return null;
  return <canvas ref={ref} aria-hidden className={`pointer-events-none ${className}`} style={{ zIndex: z, width: '100%', height: '100%' }} />;
}
