// Nightfalls on nightfalls.my.id: works offline, and reminds you once a day (where the browser allows it).
const CACHE = 'nf-shell-v2';
const STATE = 'nf-state';
const STATE_URL = '/__nf_state';

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png'])).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== STATE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// network first, so a new version is always picked up; the cache only when offline
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname === STATE_URL) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => { if (res.ok && !url.pathname.startsWith('/voice/')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; })
      .catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' ? await caches.match('/') : undefined) || new Response('', { status: 504 }))
  );
});

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
async function readState() { const c = await caches.open(STATE); const r = await c.match(STATE_URL); return r ? r.json() : null; }
async function writeState(s) { const c = await caches.open(STATE); await c.put(STATE_URL, new Response(JSON.stringify(s), { headers: { 'content-type': 'application/json' } })); }

/** What to say today. The app keeps `state` up to date (language, doors opened, gift taken, last visit). */
function message(s, now) {
  const id = s.lang !== 'en';
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  if (y === 2026 && m === 11 && d <= 25 && !(s.advent || []).includes(d)) {
    return id ? { title: `🎁 Pintu ke-${d} sudah terbuka!`, body: d === 25 ? 'Hari Natal: frame Malam Sinterklas menunggumu.' : 'Buka kalender advent sebelum hari ini berakhir. Hadiahnya makin bagus tiap hari.', url: '/#natal' }
      : { title: `🎁 Door ${d} is open!`, body: d === 25 ? 'Christmas Day: Santa’s night frame is waiting.' : 'Open the advent calendar before the day ends. Every door is better than the last.', url: '/#christmas' };
  }
  if (y === 2026 && m === 11 && d === 31) return id ? { title: '🎆 Malam tahun baru!', body: 'Hitung mundur ke 2027 sudah dimulai di Nightfalls.', url: '/#tahunbaru' } : { title: '🎆 New Year’s Eve!', body: 'The countdown to 2027 has begun in Nightfalls.', url: '/#newyear' };
  if (y === 2027 && m === 0 && d <= 7 && !s.nyGift) return id ? { title: '🎁 Hadiah Tahun Baru menunggumu', body: '2.027 koin dan 2 Fate. Ambil sebelum 7 Januari.', url: '/#tahunbaru' } : { title: '🎁 Your New Year gift is waiting', body: '2,027 coins and 2 Fates. Take it before 7 January.', url: '/#newyear' };
  if (s.opened === dayKey(now)) return null;
  return id ? { title: '🌙 Hadiah harianmu siap', body: 'Kasus Deep Cover hari ini juga sudah ada. Sampai jumpa malam ini?', url: '/' } : { title: '🌙 Your daily reward is ready', body: 'Today’s Deep Cover case is up too. See you tonight?', url: '/' };
}

async function remind(force) {
  const s = await readState();
  if (!s || (!s.on && !force)) return;
  const now = new Date();
  const today = dayKey(now);
  if (!force && (s.notified === today || now.getHours() < 9)) return;
  const msg = message(s, now) || (force ? { title: '🌙 Nightfalls', body: s.lang === 'en' ? 'Reminders are on. See you tomorrow!' : 'Pengingat sudah aktif. Sampai jumpa besok!', url: '/' } : null);
  if (!msg) return;
  await self.registration.showNotification(msg.title, { body: msg.body, icon: '/icon-192.png', badge: '/icon-192.png', tag: 'nf-daily', data: { url: msg.url } });
  if (!force) await writeState({ ...s, notified: today });
}

self.addEventListener('periodicsync', (e) => { if (e.tag === 'nf-daily') e.waitUntil(remind(false)); });
self.addEventListener('message', (e) => { if (e.data && e.data.t === 'nf-test-reminder') e.waitUntil(remind(true)); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((c) => new URL(c.url).origin === location.origin);
    if (w) return w.focus().then((c) => (c && c.navigate ? c.navigate(url) : null));
    return self.clients.openWindow(url);
  }));
});
