/* ============================================================ holding frames
 * Imported first thing in main.tsx, before framer-motion takes its copy of requestAnimationFrame.
 * While the battery saver lets the menus sleep (lib/perf.ts), frame callbacks are held instead of
 * run 60 times a second, so JS-driven loops (framer-motion's repeat: Infinity and the like) stop
 * too. On the next touch they all run again from where they were. */

type Held = { id: number; cb: FrameRequestCallback };
const native = typeof window !== 'undefined' ? window.requestAnimationFrame.bind(window) : null;
const nativeCancel = typeof window !== 'undefined' ? window.cancelAnimationFrame.bind(window) : null;
let held: Held[] | null = null;
let nextId = -1;
/* A frame cap: while nobody is touching the screen, JS-driven loops (framer-motion's repeat: Infinity,
 * ~150 of them in the app) need not redraw 60-120 times a second. Callbacks are gathered and run together
 * at most `cap` times a second; between those the phone really idles (a timer, not a frame request). */
let cap = 0;
let capped: Held[] = [];
let capTimer: ReturnType<typeof setTimeout> | null = null;
let lastFlush = 0;
function flushCapped() {
  capTimer = null;
  native!((ts) => {
    lastFlush = performance.now();
    const q = capped; capped = [];
    for (const h of q) h.cb(ts);
  });
}

if (native && nativeCancel) {
  window.requestAnimationFrame = (cb: FrameRequestCallback) => {
    if (!held && cap) {
      const id = nextId--;
      capped.push({ id, cb });
      if (!capTimer) capTimer = setTimeout(flushCapped, Math.max(0, 1000 / cap - (performance.now() - lastFlush)));
      return id;
    }
    if (!held) return native(cb);
    const id = nextId--;
    held.push({ id, cb });
    return id;
  };
  window.cancelAnimationFrame = (id: number) => {
    if (id < 0) { if (held) held = held.filter((h) => h.id !== id); capped = capped.filter((h) => h.id !== id); return; }
    nativeCancel(id);
  };
}

/** the frame request the browser itself offers, before the hold and the cap: for measuring the real frame rate */
export const realFrame = (cb: FrameRequestCallback) => (native ? native(cb) : 0);
export const realCancel = (id: number) => { if (nativeCancel) nativeCancel(id); };
/** the cap in force now (0: none) */
export const frameCap = () => cap;

export function holdFrames(on: boolean) {
  if (!native) return;
  if (on) { held ??= []; return; }
  if (!held) return;
  const q = held;
  held = null;
  for (const h of q) native(h.cb);
}

/** cap JS frame callbacks at `fps` a second (0: no cap, every frame) */
export function capFrames(fps: number) {
  if (!native || fps === cap) return;
  cap = fps;
  if (!fps && capped.length) {
    // back to every frame: what was waiting runs on the next one
    if (capTimer) { clearTimeout(capTimer); capTimer = null; }
    const q = capped; capped = [];
    for (const h of q) native(h.cb);
  }
}
