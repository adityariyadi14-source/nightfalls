import { useEffect, type RefObject } from 'react';
import { useIsPresent } from 'framer-motion';

/* ============================================================ full-screen overlays
 * A full-screen moment (the wish cinematic, an advent door, Sleigh Run, the daily bonus) sits on top of
 * a whole page that kept animating underneath it: on WISH that was ~1,900 elements, a hundred
 * twinkling stars and the banner art, all redrawn every frame behind an opaque screen. While an overlay
 * is up, everything else on the page is hidden (not painted) and its animations are paused; it all
 * comes back as soon as the overlay starts to leave, so nothing pops. */

let covers = 0;
/** Is a full-screen overlay up? */
export const coverActive = () => covers > 0;
const paused = new Set<Animation>();
const marked: Element[] = [];

function cover(keep: Element) {
  // every sibling along the way up from the overlay to <body>
  for (let el: Element | null = keep; el && el !== document.body; el = el.parentElement) {
    const parent: HTMLElement | null = el.parentElement;
    if (!parent) break;
    for (const sib of Array.from(parent.children) as Element[]) {
      if (sib === el || sib.hasAttribute('data-covered') || sib.tagName === 'SCRIPT' || sib.tagName === 'STYLE') continue;
      sib.setAttribute('data-covered', '');
      marked.push(sib);
    }
  }
  for (const a of document.getAnimations()) {
    const t = (a.effect as KeyframeEffect | null)?.target as Element | null | undefined;
    if (t && t.closest('[data-covered]') && a.playState === 'running') { a.pause(); paused.add(a); }
  }
  for (const m of marked) for (const svg of m.querySelectorAll('svg')) { try { svg.pauseAnimations(); } catch { /* ignore */ } }
}

function uncover() {
  for (const m of marked.splice(0)) {
    m.removeAttribute('data-covered');
    for (const svg of m.querySelectorAll('svg')) { if (svg.closest('.fx-still,[data-rest]') || svg.hasAttribute('data-off')) continue; try { svg.unpauseAnimations(); } catch { /* ignore */ } }
  }
  for (const a of paused) { try { a.play(); } catch { /* gone */ } }
  paused.clear();
}

/** Hides and pauses the rest of the page while this full-screen overlay is on screen.
 *  `delay`: wait for the overlay's own fade-in first. */
export function useCover(ref: RefObject<Element>, delay = 350) {
  const present = useIsPresent();
  useEffect(() => {
    if (!present) return;
    let on = false;
    const id = setTimeout(() => {
      if (!ref.current) return;
      covers++;
      on = true;
      if (covers === 1) cover(ref.current);
    }, delay);
    return () => {
      clearTimeout(id);
      if (on && --covers === 0) uncover();
    };
  }, [present]);
}
