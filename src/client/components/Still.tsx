import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

/** Holds a skin preview still: CSS animations paused, SVG (SMIL) animations stopped at a frame that shows the effect.
 *  Used for grids of thumbnails, where dozens of looping effects would otherwise repaint every frame. */
const done = new WeakSet<SVGSVGElement>();

export function Still({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // after every render, but each svg only once (setCurrentTime makes the browser redo the whole drawing)
    ref.current?.querySelectorAll('svg').forEach((s) => { if (done.has(s)) return; done.add(s); try { s.pauseAnimations(); s.setCurrentTime(0.9); } catch { /* not an animated svg */ } });
  });
  return <div ref={ref} className={`fx-still ${className}`}>{children}</div>;
}
