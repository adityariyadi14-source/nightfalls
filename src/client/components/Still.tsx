import { createContext, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

/** Holds a skin preview still: CSS animations paused, SVG (SMIL) animations stopped at a frame that shows the effect.
 *  Used for grids of thumbnails, where dozens of looping effects would otherwise repaint every frame. */
const done = new WeakSet<SVGSVGElement>();

/** True inside a Still: effects that loop by script (not CSS or SVG) check it and stay out of the thumbnail. */
export const StillCtx = createContext(false);

export function Still({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // after every render, but each svg only once (setCurrentTime makes the browser redo the whole drawing)
    ref.current?.querySelectorAll('svg').forEach((s) => {
      if (done.has(s) || !s.querySelector('animate,animateTransform,animateMotion,set')) return;
      done.add(s);
      try { s.pauseAnimations(); s.setCurrentTime(0.9); } catch { /* no SVG animation support */ }
    });
  });
  return <StillCtx.Provider value={true}><div ref={ref} className={`fx-still ${className}`}>{children}</div></StillCtx.Provider>;
}
