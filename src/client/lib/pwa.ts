import { useSyncExternalStore } from 'react';
import { getPrefs, onPrefs, setPrefs } from './prefs';

/* ============================================================ Nightfalls as an app
 * The site can be installed to the home screen (manifest + service worker, both served next to index.html on
 * nightfalls.my.id) and can remind the player once a day. Reminders are shown by the service worker on its
 * daily background check, which only some browsers run (Chrome and Edge, for an installed app); the app keeps a
 * small state there (language, doors opened, gift taken, last visit) so the reminder says the right thing. */

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let deferred: InstallEvent | null = null;
let installed = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
let version = 0;
const bump = () => { version++; emit(); };

const pad = (n: number) => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const STATE_URL = '/__nf_state';
const secure = () => typeof window !== 'undefined' && window.isSecureContext && location.protocol !== 'file:';

export const isStandalone = () => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
export const isIOS = () => typeof navigator !== 'undefined' && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
export const notifySupported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && secure();

export function initPwa() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; bump(); });
  window.addEventListener('appinstalled', () => { installed = true; deferred = null; bump(); });
  // only the real site has sw.js beside it (the preview and the file build do not)
  if (import.meta.env.VITE_P2P === '1' && 'serviceWorker' in navigator && secure()) navigator.serviceWorker.register('/sw.js').catch(() => {});
  void syncState();
  let timer: ReturnType<typeof setTimeout> | undefined;
  onPrefs(() => { clearTimeout(timer); timer = setTimeout(() => void syncState(), 800); });
}

/** Tells the service worker what the reminder should say. */
async function syncState() {
  if (!secure() || !('caches' in window)) return;
  try {
    const p = getPrefs();
    const c = await caches.open('nf-state');
    const old = await c.match(STATE_URL).then((r) => (r ? r.json() : {})).catch(() => ({}));
    const s = { ...old, on: !!p.reminders, lang: p.lang, advent: p.xmas?.advent ?? [], nyGift: !!p.ny?.gift, opened: dayKey() };
    await c.put(STATE_URL, new Response(JSON.stringify(s), { headers: { 'content-type': 'application/json' } }));
  } catch { /* storage blocked */ }
}

export function usePwa() {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => version);
  return { canPrompt: !!deferred, standalone: isStandalone() || installed, ios: isIOS() };
}

/** Shows the browser's install prompt where there is one; on iPhone the player is shown the steps instead. */
export async function installApp(): Promise<'accepted' | 'dismissed' | 'ios' | 'unavailable'> {
  if (deferred) {
    const e = deferred;
    deferred = null; bump();
    await e.prompt();
    const r = await e.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
    return r.outcome;
  }
  return isIOS() ? 'ios' : 'unavailable';
}

/** Turns the daily reminder on or off. */
export async function setReminders(on: boolean): Promise<'on' | 'off' | 'denied' | 'unsupported'> {
  if (!on) {
    setPrefs({ reminders: false });
    try { const reg = await navigator.serviceWorker?.getRegistration(); await (reg as ServiceWorkerRegistration & { periodicSync?: { unregister: (t: string) => Promise<void> } })?.periodicSync?.unregister('nf-daily'); } catch { /* */ }
    return 'off';
  }
  if (!notifySupported()) return 'unsupported';
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') return 'denied';
  setPrefs({ reminders: true });
  try {
    const reg = await navigator.serviceWorker.ready;
    const ps = (reg as ServiceWorkerRegistration & { periodicSync?: { register: (t: string, o: { minInterval: number }) => Promise<void> } }).periodicSync;
    if (ps) await ps.register('nf-daily', { minInterval: 12 * 3600 * 1000 });
  } catch { /* the browser decides when (or whether) to run it */ }
  await syncState();
  return 'on';
}

/** Can this browser run the daily background check? */
export async function backgroundSupported() {
  try { const reg = await navigator.serviceWorker?.getRegistration(); return !!reg && 'periodicSync' in reg; } catch { return false; }
}

/** Shows a reminder now, so the player sees what it looks like. */
export async function testReminder(): Promise<boolean> {
  try {
    await syncState();
    const reg = await navigator.serviceWorker.ready;
    if (!reg.active) return false;
    reg.active.postMessage({ t: 'nf-test-reminder' });
    return true;
  } catch { return false; }
}
