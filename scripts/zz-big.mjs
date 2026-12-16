import { createRequire } from 'node:module'; const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = req('/opt/node-tools/node_modules/playwright'); } const { chromium } = pw;
import http from 'node:http';
import fs from 'node:fs';
const html = fs.readFileSync('/home/user/nightfalls/docs/index.html');
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(9179);
const b = await chromium.launch();
const out = process.argv[2];
const ids = (process.argv[3] ?? 'ny-fireworks,ny-midnight,ny-toast').split(',');
const p = await b.newPage({ viewport: { width: 420, height: 900 }, deviceScaleFactor: 2 });
await p.addInitScript((ids) => {
  localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: 'Uji', avatar: 2, sfx: false, music: false, lang: 'id', localId: 'uiabc', onboarded: true, introSeen: true, coins: 5000, look: 'modern', owned: ids }));
}, ids);
await p.goto('http://127.0.0.1:9179/#/closet');
await p.waitForTimeout(2500);
await p.screenshot({ path: `${out}/closet.png` });
for (const id of ids) {
  const el = p.locator(`[data-item="${id}"], [data-closet-item="${id}"], [data-frame="${id}"]`).first();
  if (await el.count()) { await el.click(); await p.waitForTimeout(2200); await p.screenshot({ path: `${out}/big-${id}.png` }); }
  else console.log('no selector for', id);
}
await b.close(); srv.close();
