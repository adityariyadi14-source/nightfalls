/* ============================================================ back buttons at the screen's edge
 * Pages keep their content in a centred column, so on a laptop or an iPad the back button ended up in the
 * middle of the screen, far from where a thumb or the eye looks for it. Anything marked data-edge="left"
 * (back, leave, home) or data-edge="right" is slid to that edge of the window on wide screens, without
 * changing the page's layout: only its `translate` moves. Phones are left as they are. */

const WIDE = 900;
const GAP = 16;

function place() {
  const els = document.querySelectorAll<HTMLElement>('[data-edge]');
  els.forEach((el) => { el.style.translate = ''; });
  if (window.innerWidth < WIDE) return;
  const vw = document.documentElement.clientWidth;
  els.forEach((el) => {
    const r = el.getBoundingClientRect();
    // only buttons in the top band: a back arrow lower down belongs to its own card
    if (r.width === 0 || r.top > 160) return;
    const edge = el.dataset.edge === 'right';
    // stay inside a frame that clips its content (a board, a table): its edge counts as the screen's
    let lo = 0, hi = vw;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const o = getComputedStyle(a);
      if (o.overflowX !== 'visible' || o.overflow === 'hidden' || o.overflow === 'clip') { const ar = a.getBoundingClientRect(); lo = Math.max(lo, ar.left); hi = Math.min(hi, ar.right); }
    }
    const dx = edge ? Math.max(r.right, hi - GAP) - r.right : Math.min(r.left, lo + GAP) - r.left;
    if (Math.abs(dx) <= 8) return;
    el.style.translate = `${dx}px 0`;
    // game hubs are zoomed, which scales the move as well: measure once and correct
    const moved = el.getBoundingClientRect().left - r.left;
    if (Math.abs(moved) > 1 && Math.abs(moved - dx) > 1) el.style.translate = `${Math.round((dx * dx) / moved)}px 0`;
  });
}

let queued = 0;
let seen: HTMLElement[] = [];
const schedule = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; place(); }); };
/** pages slide and fade in: place now, and again once they have settled */
const settle = () => { schedule(); setTimeout(schedule, 350); setTimeout(schedule, 900); };

export function startEdges() {
  if (typeof window === 'undefined') return;
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', settle);
  // the page changed only if the set of edge buttons changed: clocks and chat do not trigger a re-measure
  new MutationObserver(() => {
    const now = [...document.querySelectorAll<HTMLElement>('[data-edge]')];
    if (now.length === seen.length && now.every((el, i) => el === seen[i])) return;
    seen = now;
    settle();
  }).observe(document.body, { childList: true, subtree: true });
  settle();
}
