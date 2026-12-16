/* ============================================================ quiet prefetch
 * The site loads each game the first time it is opened (App.tsx). So that a game rarely has to be waited for,
 * once the page has settled the other game files are fetched in the background: fetched only, not run, so they
 * cost no CPU, and they land in the browser and service-worker caches. Skipped when the phone asks to save data
 * or is on a slow connection. The build lists the files in window.__nfFiles (scripts/build-pages.mjs). */
export function prefetchGames() {
  if (typeof window === 'undefined') return;
  const files = (window as unknown as { __nfFiles?: string[] }).__nfFiles;
  if (!files?.length) return;
  const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? '')) return;
  const idle = (f: () => void) => ((window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback ?? ((g: () => void) => setTimeout(g, 1)))(f, { timeout: 4000 });
  // the most opened first: wishes, the online room and Mafia, Deep Cover (with its word lists), then the rest
  const FIRST = ['nf-GachaScreen', 'nf-OnlineRoom', 'nf-GameShell', 'nf-DeepCover', 'nf-data', 'nf-UndercoverHub', 'nf-XmasEvent', 'nf-Cases'];
  const rank = (f: string) => { const k = FIRST.findIndex((p) => f.startsWith(p + '-')); return k < 0 ? FIRST.length : k; };
  const queue = [...files].sort((a, b) => rank(a) - rank(b));
  const next = () => {
    const f = queue.shift();
    if (!f) return;
    fetch('./' + f, { priority: 'low' } as RequestInit).catch(() => {}).finally(() => idle(next));
  };
  // three at a time, once the page has settled
  setTimeout(() => idle(() => { next(); next(); next(); }), 4000);
}
