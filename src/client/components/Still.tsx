import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

/** Holds a skin preview still: CSS animations paused, SVG (SMIL) animations stopped at a frame that shows the effect.
 *  Used for grids of thumbnails, where dozens of looping effects would otherwise repaint every frame. */
export function Still({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelectorAll('svg').forEach((s) => { try { s.pauseAnimations(); s.setCurrentTime(0.9); } catch { /* not an animated svg */ } });
  });
  return <div ref={ref} className={`fx-still ${className}`}>{children}</div>;
}
