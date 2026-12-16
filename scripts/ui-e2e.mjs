// The shell: intro, the home cards, the ☰ menu, Closet, Shop (a real purchase) and a game's slide tutorial.
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const PORT = 9041;
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(PORT);
const BASE = `http://localhost:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const assert = (c, m) => { if (!c) { console.error('ASSERT FAIL:', m); failed = true; throw new Error(m); } else console.log('ok -', m); };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript(() => {
  if (sessionStorage.seeded) return;
  sessionStorage.seeded = 1;
  localStorage.setItem('nightfall.tut.test', '1');
  localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: 'Uji', avatar: 2, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', localId: 'uiabc', onboarded: true, introSeen: true, coins: 1000, look: 'modern' }));
});
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
const prefs = () => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')));
try {
  await p.goto(BASE);
  assert((await p.locator('[data-intro]').count()) === 1, 'the intro plays on the first visit');
  await p.click('text=Skip');
  await p.waitForSelector('[data-intro]', { state: 'detached' });
  assert((await p.locator('[data-game]').count()) === 8, 'eight game cards on the home screen');
  assert((await p.locator('[data-shelf="party"] [data-game]').count()) === 5 && (await p.locator('[data-shelf="solo"] [data-game]').count()) === 3, 'two shelves: five to play together, three on your own');
  assert((await p.locator('[data-today]').count()) >= 3, 'the Today rail has cards');
  // two columns on a laptop, the odd last card of a shelf centred
  const shelf = p.locator('[data-shelf="party"] [data-game]');
  for (const k of [0, 1, 4]) { await shelf.nth(k).scrollIntoViewIfNeeded(); await sleep(900); }
  const boxes = await shelf.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: Math.round(r.x), w: Math.round(r.width) })));
  assert(boxes[0].x < boxes[1].x, 'two cards per row on a laptop');
  const last = boxes[4], vw = 1280;
  assert(Math.abs(last.x + last.w / 2 - vw / 2) < 12, 'the odd last card sits in the middle');
  // the menu
  await p.click('#app-menu');
  await p.waitForSelector('[data-menu]');
  for (const label of ['Closet', 'WISH', 'Shop', 'Rewards', 'Settings', 'How to play']) assert((await p.locator(`[data-menu] >> text=${label}`).count()) > 0, `menu has ${label}`);
  await p.click('[data-menu] >> text=Closet');
  await p.waitForSelector('text=collected');
  // the frames you own are listed; the rest are summed up, and open into small locked tiles
  await p.click('[data-missing] button');
  assert((await p.locator('[data-item]').count()) + (await p.locator('[data-locked]').count()) > 10, 'the closet lists the frames, owned and still to find');
  // the shop: buy one Standard Fate
  await p.goto(BASE + '#shop');
  await p.waitForSelector('[data-buy="standard-1"]');
  const before = (await prefs()).coins;
  await p.click('[data-buy="standard-1"]');
  await sleep(300);
  const after = await prefs();
  assert(after.coins === before - 160 && (after.stdFates ?? 0) >= 1, `bought a Fate: ${before} → ${after.coins}`);
  // a game's tutorial on the first visit, not the second
  await p.goto(BASE + '#coldcase');
  await p.waitForSelector('[data-tutorial="coldcase"]');
  for (let k = 0; k < 4; k++) { await p.click('#tut-next'); await sleep(450); }
  await p.waitForSelector('[data-tutorial]', { state: 'detached' });
  assert((await prefs()).tutSeen?.coldcase === true, 'finishing the tutorial remembers it');
  await p.goto(BASE + '#menu');
  await p.goto(BASE + '#coldcase');
  await sleep(800);
  assert((await p.locator('[data-tutorial]').count()) === 0, 'not shown again');
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await b.close();
  web.close();
}
console.log(failed ? 'UI FAILED' : 'UI OK');
process.exit(failed ? 1 : 0);
