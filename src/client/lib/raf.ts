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

if (native && nativeCancel) {
  window.requestAnimationFrame = (cb: FrameRequestCallback) => {
    if (!held) return native(cb);
    const id = nextId--;
    held.push({ id, cb });
    return id;
  };
  window.cancelAnimationFrame = (id: number) => {
    if (id < 0) { if (held) held = held.filter((h) => h.id !== id); return; }
    nativeCancel(id);
  };
}

export function holdFrames(on: boolean) {
  if (!native) return;
  if (on) { held ??= []; return; }
  if (!held) return;
  const q = held;
  held = null;
  for (const h of q) native(h.cb);
}
