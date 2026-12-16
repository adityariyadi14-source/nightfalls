// Case of the Day: the story's first chapter end to end, then the daily cases once the story is done.
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const PORT = 9052;
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(PORT);
const BASE = `http://localhost:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const assert = (c, m) => { if (!c) { console.error('ASSERT FAIL:', m); failed = true; throw new Error(m); } else console.log('ok -', m); };
const shots = process.env.SHOTS;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 420, height: 880 } });
await ctx.addInitScript(() => {
  if (sessionStorage.seeded) return;
  sessionStorage.seeded = 1;
  localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: 'Det', avatar: 1, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', localId: 'casesabcdef', photoPixel: true, onboarded: true, introSeen: true, coins: 1000 }));
});
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));

// plays whichever evidence mini-game is open, the way a player would
const sweep = async (p, box, step = 12) => { for (let y = box.y + 6; y < box.y + box.height; y += step) { await p.mouse.move(box.x + 2, y); await p.mouse.down(); await p.mouse.move(box.x + box.width - 2, y, { steps: 8 }); await p.mouse.up(); } };
async function solveOpen(p) {
  const modal = p.locator('[data-ev]');
  const kind = await modal.getAttribute('data-ev');
  const filed = () => p.isVisible('button:has-text("Add to notebook")');
  if (kind === 'cctv') {
    for (let v = 0; v <= 100 && !(await filed()); v += 2.5) {
      await modal.locator('input[type=range]').fill(String(v));
      const en = modal.locator('button:has-text("Enhance!")');
      if (await en.count() && await en.isEnabled()) { await en.click(); break; }
    }
  } else if (kind === 'phone') {
    await modal.locator('button:has-text("Turn the phone over")').click();
    await sleep(700);
    const pin = (await modal.locator('text=/^\\d{4}$/').first().textContent()).trim();
    await modal.locator('button:has-text("Turn it back")').click();
    await sleep(700);
    for (const d of pin) await modal.getByRole('button', { name: d, exact: true }).click();
  } else if (kind === 'prints' || kind === 'file') {
    await sweep(p, await modal.locator('canvas').first().boundingBox());
    if (kind === 'prints') await modal.locator('button:has-text("Scan the prints")').click();
  } else if (kind === 'note') {
    const frame = await modal.locator('.border-dashed').first().boundingBox();
    for (let k = 0; k < 3; k++) {
      const b = await modal.locator('[data-placed]').nth(k).boundingBox();
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
      await p.mouse.move(frame.x + k * 100 + 50, frame.y + 85, { steps: 10 }); await p.mouse.up();
      await sleep(300);
    }
  } else if (kind === 'receipt') {
    const box = await modal.locator('[data-uv]').boundingBox();
    for (let y = box.y + 8; y < box.y + box.height; y += 20) { await p.mouse.move(box.x + 2, y); await p.mouse.move(box.x + box.width - 2, y, { steps: 20 }); }
  } else if (kind === 'tape') {
    await modal.locator('button:has-text("▶")').click();
    const slider = modal.locator('input[type=range]');
    await slider.fill(await slider.getAttribute('data-target'));
  } else if (kind === 'photo') {
    const b = await modal.locator('[data-shake]').boundingBox();
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    await p.mouse.move(cx, cy); await p.mouse.down();
    for (let k = 0; k < 16 && !(await filed()); k++) { await p.mouse.move(cx + 60, cy, { steps: 4 }); await p.mouse.move(cx - 60, cy, { steps: 4 }); }
    await p.mouse.up();
  } else if (kind === 'ink') {
    const b = await modal.locator('[data-hold]').boundingBox();
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await sleep(2600); await p.mouse.up();
  } else if (kind === 'witness') {
    for (let k = 0; k < 3 && !(await filed()); k++) { await modal.locator('[data-ask]').first().click(); await p.waitForFunction(() => document.querySelector('[data-ask]:not([disabled])') || [...document.querySelectorAll('button')].some((b) => b.textContent.includes('Add to notebook')), null, { timeout: 5000 }); await sleep(200); }
  } else if (kind === 'shoe') {
    const n = await modal.locator('[data-shoe]').count();
    for (let k = 0; k < n && !(await filed()); k++) { const b = modal.locator(`[data-shoe="${k}"]`); if (await b.isEnabled()) { await b.click(); await sleep(400); } }
  }
  await p.waitForSelector('button:has-text("Add to notebook")', { timeout: 8000 });
  return kind;
}
const allKinds = new Set();
async function examineAll(p, shots, tag) {
  const cards = p.locator('button:has-text("Sealed")');
  const kinds = new Set();
  while (await cards.count()) {
    await cards.first().click();
    await p.waitForSelector('[data-ev]');
    await sleep(400);
    const kind = await p.locator('[data-ev]').getAttribute('data-ev');
    const fresh = !allKinds.has(kind);
    if (shots && fresh) await p.screenshot({ path: `${shots}/ev-${kind}.png` });
    await solveOpen(p);
    kinds.add(kind); allKinds.add(kind);
    if (shots && fresh) { await sleep(900); await p.screenshot({ path: `${shots}/ev-${kind}-done.png` }); }
    await p.click('button:has-text("Add to notebook")');
    await p.waitForSelector('[data-ev]', { state: 'detached' });
  }
  return kinds;
}
const coins = () => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')).coins);
try {
  await p.goto(BASE);
  await p.click('[data-game="cases"]');
  await p.waitForSelector('text=The Lamplight Files');
  assert(await p.isVisible('text=Finish The Lamplight Files to open the detective agency'), 'daily cases are locked before the story');
  if (shots) await p.screenshot({ path: shots + '/cases-hub.png', fullPage: true });
  await p.click('text=The Broken Lamp');
  await p.waitForSelector('text=Chapter 1');
  if (shots) await p.screenshot({ path: shots + '/cases-intro.png' });
  for (let k = 0; k < 5 && !(await p.isVisible('button:has-text("Open the case")')); k++) { await p.click('button:has-text("Next")'); await sleep(450); }
  await p.click('button:has-text("Open the case")');
  await p.waitForSelector('text=Who held the', { state: 'detached' }).catch(() => {});
  await p.waitForSelector('text=Notebook');
  const sealed = await p.locator('button:has-text("Sealed")').count();
  assert(sealed >= 2 && (await p.locator('.notebook-clue').count()) === 0, `chapter 1 has ${sealed} sealed pieces of evidence and an empty notebook`);
  const k1 = await examineAll(p, shots, 'ch1');
  assert((await p.locator('.notebook-clue').count()) === sealed, `every piece examined (${[...k1].join(' ')}) and filed in the notebook`);
  await p.locator('table button').first().click();
  await p.locator('table button').first().click();
  await sleep(600);
  assert((await p.locator('table button').first().textContent()).includes('✓'), 'grid cells cycle to ✓');
  if (shots) await p.screenshot({ path: shots + '/cases-board.png', fullPage: true });
  await p.click('button:has-text("Accuse")');
  await p.getByRole('button', { name: 'Marco', exact: true }).click();
  await p.waitForSelector('text=has an alibi');
  assert(true, 'a wrong accusation is rejected');
  const before = await coins();
  await p.click('button:has-text("Accuse")');
  await p.getByRole('button', { name: 'Iris', exact: true }).click();
  await p.waitForSelector('text=Case closed');
  assert((await coins()) === before + 100, 'chapter reward paid');
  if (shots) await p.screenshot({ path: shots + '/cases-solved.png', fullPage: true });
  await p.click('button:has-text("Continue the story")');
  for (let k = 0; k < 6 && !(await p.isVisible('button:has-text("Chapter 2")')); k++) { await p.click('button:has-text("Next")'); await sleep(450); }
  assert(await p.isVisible('button:has-text("Chapter 2")'), 'the ending leads on to chapter 2');

  // finish the story (as if) and open the agency
  await p.evaluate(() => { const k = 'nightfall.prefs.v1'; const v = JSON.parse(localStorage.getItem(k)); v.cases = { story: { ch1: 2, ch2: 3, ch3: 3, ch4: 3, ch5: 3, ch6: 3 }, daily: {} }; localStorage.setItem(k, JSON.stringify(v)); });
  await p.goto(BASE + '#cases');
  await p.reload();
  await p.waitForSelector('text=Nightmare');
  assert(true, 'the daily cases open after the story');
  if (shots) await p.screenshot({ path: shots + '/cases-daily.png', fullPage: true });
  await p.goto(BASE + '#case-daily-nightmare');
  await p.waitForSelector('text=Notebook');
  const nClues = await p.locator('button:has-text("Sealed")').count();
  assert(nClues >= 4, `nightmare has ${nClues} pieces of evidence`);
  const k2 = await examineAll(p, shots, 'nm');
  assert((await p.locator('.notebook-clue').count()) === nClues, `nightmare evidence all worked: ${[...k2].join(' ')}`);
  if (shots) await p.screenshot({ path: shots + '/cases-nightmare.png', fullPage: true });
  const names = await p.locator('table tbody th').allTextContents();
  for (let k = 0; k < 3 && !(await p.isVisible('text=Case failed')); k++) {
    await p.click('button:has-text("Accuse")');
    await p.locator('.fixed button').filter({ hasText: names[k] }).first().click();
    await sleep(300);
    if (await p.isVisible('text=Case closed')) break;
  }
  assert((await p.isVisible('text=Case failed')) || (await p.isVisible('text=Case closed')), 'nightmare ends after three wrong accusations (or a lucky guess)');
  // every kind of evidence: chapters 1, 2 and 5 between them hold all eleven
  for (const ch of ['ch2', 'ch5']) {
    await p.goto(BASE + '#case-' + ch);
    await p.reload();
    await p.click('button:has-text("Skip")');
    await p.click('button:has-text("Open the case")');
    await p.waitForSelector('text=Notebook');
    await examineAll(p, shots, ch);
  }
  assert(allKinds.size === 11, `all eleven evidence games played: ${[...allKinds].join(' ')}`);
  await p.goto(BASE + '#case-daily-normal');
  await p.reload();
  await p.waitForSelector('text=Notebook');
  const nn = await p.locator('table tbody th').allTextContents();
  const c0 = await coins();
  for (const nm of nn) {
    await p.click('button:has-text("Accuse")');
    await p.locator('.fixed button').filter({ hasText: nm }).first().click();
    await sleep(300);
    if (await p.isVisible('text=Case closed')) break;
  }
  assert(await p.isVisible('text=Case closed'), 'the normal daily case can be solved');
  assert((await coins()) === c0 + 60, 'daily reward paid');
  assert(errs.length === 0, 'no page errors ' + errs.join(' | '));
} catch (e) {
  failed = true;
  console.error(e);
  if (shots) await p.screenshot({ path: shots + '/cases-fail.png', fullPage: true }).catch(() => {});
} finally {
  await b.close();
  web.close();
  process.exit(failed ? 1 : 0);
}
