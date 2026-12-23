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
  localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: 'Uji', avatar: 2, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', localId: 'uiabc', onboarded: true, introSeen: true, owned: ['gold', 'galaxy'], cons: { gold: 2 }, coins: 1000, look: 'modern' }));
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
  assert((await p.locator('[data-shelf="party"] [data-game]').count()) === 4 && (await p.locator('[data-shelf="solo"] [data-game]').count()) === 4, 'two shelves of four games each');
  assert((await p.locator('[data-today]').count()) >= 3, 'the Today rail has cards');
  assert(await p.locator('[data-quick-game]').count() === 8, 'the spotlight includes every game');
  await p.click('[data-quick-game="profiler"]');
  assert(await p.locator('[data-spotlight-play="profiler"]').count() === 1, 'selection changes the featured game');
  // two columns on a laptop
  const shelf = p.locator('[data-shelf="party"] [data-game]');
  for (const k of [0, 1, 3]) { await shelf.nth(k).scrollIntoViewIfNeeded(); await sleep(900); }
  const boxes = await shelf.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: Math.round(r.x), w: Math.round(r.width) })));
  assert(boxes[0].x < boxes[1].x, 'two cards per row on a laptop');
  assert(boxes[2].x < boxes[3].x, 'the second row also holds two cards');
  // the menu
  await p.click('#app-menu');
  await p.waitForSelector('[data-menu]');
  for (const label of ['Closet', 'WISH', 'Shop', 'Rewards', 'Settings', 'How to play']) assert((await p.locator(`[data-menu] >> text=${label}`).count()) > 0, `menu has ${label}`);
  await p.click('[data-menu] >> text=Closet');
  await p.waitForSelector('text=collected');
  // the frames you own are listed; the rest are summed up, and open into small locked tiles
  await p.click('[data-missing] button');
  assert((await p.locator('[data-item]').count()) + (await p.locator('[data-locked]').count()) > 10, 'the closet lists the frames, owned and still to find');
  await p.click('[data-favourite="gold"]');
  await p.click('[data-favourites]');
  assert(await p.locator('[data-item]').count() === 1, 'favourites filter the collection');
  await p.click('[data-inspect="gold"]');
  await p.click('[data-preview-level="6"]');
  assert(await p.locator('[role="dialog"] [data-evolution="gold"][data-level="6"]').count() === 1, 'preview shows C6');
  assert((await prefs()).cons.gold === 2, 'preview leaves the saved level alone');
  await p.keyboard.press('Escape');
  await p.waitForSelector('[data-preview-level]', { state: 'detached' });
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
  // The Classic category strip stays on one line and the last slot is reachable by scrolling.
  await p.evaluate(() => {
    const key = 'nightfall.prefs.v1';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), look: 'classic', lang: 'id' }));
  });
  await p.goto(BASE + '#closet');
  await p.reload();
  await p.waitForSelector('[data-classic-slots]');
  for (const width of [1180, 390]) {
    await p.setViewportSize({ width, height: 820 });
    const cells = await p.locator('[data-classic-slots] button').evaluateAll(els =>
      els.map(e => ({ w: e.offsetWidth, h: e.offsetHeight, y: e.offsetTop, fits: e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight })));
    assert(cells.length === 9 && new Set(cells.map(c => c.y)).size === 1
      && cells.every(c => c.fits && Math.abs(c.w - cells[0].w) <= 1 && c.h === cells[0].h), `Classic has one row of equal tabs at ${width}px`);
    const strip = p.locator('[data-slide-strip="classic-slots"]');
    assert(await strip.evaluate(el => el.scrollWidth > el.clientWidth), 'the categories can slide horizontally');
    await strip.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    await p.click('[data-slot-tab="board"]');
    assert(await strip.evaluate(el => el.scrollLeft > 0 && !!el.querySelector('[data-slot-tab="board"][aria-pressed="true"]')), 'last category is selectable');
    await strip.evaluate(el => { el.scrollLeft = 0; });
    await p.click('[data-slot-tab="frame"]');
  }
  await p.fill('[data-skin-search]', 'gold');
  await p.click('[data-favourites]');
  assert(await p.locator('[data-item="gold"]').count() === 1 && await p.locator('[data-item]').count() === 1, 'Classic search and saved favourites work together');
  // Scroll a full collection in both directions. Only the nearby cards should mount their art.
  for (const look of ['classic', 'modern']) {
    await p.setViewportSize({ width: 390, height: 720 });
    await p.evaluate((look) => {
      const key = 'nightfall.prefs.v1';
      const owned = ['gold', 'blood-moon', 'ghost', 'spy', 'eclipse', 'galaxy', 'astrolabe', 'constellation', 'royal',
        'godfather', 'wraith', 'swan-black', 'swan-koi', 'witch-cat', 'rain-boat', 'carn-thunder', 'abyss-jelly', 'obs-nebula',
        'obs-clockmoon', 'obs-cometcrown', 'obs-comettail', 'obs-starfall', 'obs-moonlace', 'xmas-wreath'];
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), look, owned, cons: Object.fromEntries(owned.map(id => [id, 6])) }));
    }, look);
    await p.reload();
    const cards = p.locator('[data-item]');
    const first = cards.first().locator('[data-evolution]');
    const last = cards.last().locator('[data-evolution]');
    await first.waitFor();
    assert(await cards.count() === 24 && await last.count() === 0, look + ' keeps distant frames unmounted');
    await cards.last().scrollIntoViewIfNeeded();
    await last.waitFor();
    await first.waitFor({ state: 'detached' });
    await cards.first().scrollIntoViewIfNeeded();
    await first.waitFor();
    await last.waitFor({ state: 'detached' });
    assert(await first.getAttribute('data-level') === '6', look + ' restores the C6 preview on return');
  }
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
