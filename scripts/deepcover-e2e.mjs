// Deep Cover: today's seven cases, a miss, a common answer, a rare one, the Mole, the results and the reward.
import http from 'node:http';
import fs from 'node:fs';
import { execSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const PORT = 9072;
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(PORT);
const BASE = `http://localhost:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const assert = (c, m) => { if (!c) { console.error('ASSERT FAIL:', m); failed = true; throw new Error(m); } else console.log('ok -', m); };
const shots = process.env.SHOTS;
// the answer lists as the game folds them (base lists + extras): question → [first answer, a deep one, the Mole]
const KEY = {};
const lists = JSON.parse(execSync(`npx tsx -e "import { PROMPTS } from './src/deepcover/data'; console.log(JSON.stringify(PROMPTS.map((p) => [p.q, p.list])))"`, { encoding: 'utf8', maxBuffer: 64 << 20 }));
for (const [q, list] of lists) {
  const items = list.split('|');
  const name = (x) => x.replace(/^\*/, '').split('/')[0];
  KEY[q] = { first: name(items[0]), deep: name(items[items.length - 1]), mole: name(items.find((x) => x.startsWith('*'))) };
}
// the leaderboard Worker, played by a local stand-in with the same scoring code
const mock = spawn('npx', ['tsx', 'scripts/mock-worker.ts', '9051'], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => mock.stdout.once('data', r));
const API = 'https://nightfalls-deepcover.adityariyadi14.workers.dev';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 420, height: 880 } });
const forward = async (route) => { const rq = route.request(); const u = new URL(rq.url()); const r = await fetch('http://127.0.0.1:9051' + u.pathname + u.search, { method: rq.method(), headers: { 'content-type': 'application/json' }, body: rq.method() === 'POST' ? rq.postData() : undefined }); await route.fulfill({ status: r.status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: await r.text() }); };
await ctx.route(API + '/**', forward);
await ctx.addInitScript(() => {
  if (sessionStorage.seeded) return;
  sessionStorage.seeded = 1;
  localStorage.setItem('nightfall.dc.code', 'test-code');
  localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: 'Det', avatar: 1, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', localId: 'deepcoverabc', photoPixel: true, onboarded: true, introSeen: true, coins: 1000 }));
});
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
const prefs = () => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')));
try {
  await p.goto(BASE);
  await p.click('[data-game="deepcover"]');
  await p.waitForSelector('text=Deep Cover');
  await sleep(1200);
  if (shots) await p.screenshot({ path: shots + '/dc-hub.png', fullPage: true });
  await p.getByRole('button', { name: /^Fly/ }).first().click();
  const play = async (k, ans) => {
    await p.waitForSelector('input[placeholder="type an answer"]');
    await p.fill('input', ans);
    await p.keyboard.press('Enter');
    await p.waitForSelector('[data-reveal]');
    return Number(await p.locator('[data-reveal]').getAttribute('data-reveal'));
  };
  const qOf = async () => { await sleep(700); await p.waitForSelector('[data-q]'); return (await p.locator('[data-q]').textContent()).trim(); };
  const got = [];
  for (let k = 0; k < 7; k++) {
    await p.waitForSelector('input[placeholder="type an answer"]');
    const key = KEY[await qOf()];
    assert(!!key, `daily case ${k + 1} is a known category`);
    if (k === 0) {
      await p.fill('input', 'zzqxv'); await p.keyboard.press('Enter'); await sleep(400);
      assert(await p.isVisible('text=not in the files'), 'a wrong answer is rejected without ending the case');
    }
    got.push(await play(k, k === 0 ? key.first : k === 1 ? key.deep : k === 2 ? key.mole : key.first));
    const tier = (await p.locator('[data-tier]').textContent()).trim();
    if (k === 0) assert(tier === 'Redup', 'an obvious answer is Redup');
    if (k === 1) assert(tier === 'Purnama', 'the rarest answer is Purnama');
    if (k === 2) { assert(tier === 'Gerhana', 'the secret answer is Gerhana'); if (shots) { await sleep(1400); await p.screenshot({ path: shots + '/dc-climb.png' }); } }
    if (k < 6) await p.click('text=tap to continue');
  }
  assert(got[0] === 10 && got[1] === 850 && got[2] === 1500, `Luna rises 10 / 850 / 1500 m (${got.slice(0, 3).join(', ')})`);
  await p.waitForSelector('text=Luna reached', { timeout: 8000 });
  assert((await p.locator('[data-moon]').first().getAttribute('data-moon')).startsWith('1.00/0.00'), 'after seven cases the moon is blood red');
  const s = await prefs();
  const day = Object.values(s.deepcover.daily)[0];
  assert(day && day.depth === 10 + 850 + 1500 + 40, `the flight is saved with its height (${day?.depth} m)`);
  assert(s.coins === 1000 + Math.min(120, 30 + Math.floor(day.depth / 60)) && s.lunaShards === 1, 'the daily reward and a Shard of Luna are paid');
  await p.waitForFunction(() => document.querySelector('[data-placed]')?.textContent.includes('#1 of 1'), null, { timeout: 15000 });
  assert(true, 'the Daily goes onto today’s board: #1 of 1');
  const placedDay = Object.values((await prefs()).deepcover.daily)[0];
  assert(placedDay.typed.length === 7 && placedDay.placed?.rank === 1, 'the typed answers and the place are saved');
  await sleep(600);
  if (shots) await p.screenshot({ path: shots + '/dc-results.png', fullPage: true });
  // a second player, whose Daily never reached the board, is sent again from the hub; then the full board
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx2.route(API + '/**', forward);
  const typedPicks = placedDay.typed.map((x, k) => (k < 3 ? 'zzqx nope' : x));
  await ctx2.addInitScript((tp) => { const d = new Date(); const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: 'Bea', avatar: 3, lang: 'en', localId: 'boardbea42', onboarded: true, introSeen: true, sfx: false, music: false, volume: 0.5, theme: 'blood', deepcover: { daily: { [key]: { depth: 1, picks: [], tiers: [], typed: tp } }, best: 0 } })); }, typedPicks);
  const p2 = await ctx2.newPage();
  await p2.goto(BASE + '#deepcover');
  await p2.waitForFunction(() => document.querySelectorAll('[data-board-row]').length === 2, null, { timeout: 15000 });
  const rowsText = await p2.locator('[data-board-row]').allTextContents();
  assert(rowsText[0].includes('Det') && rowsText[1].includes('Bea') && rowsText[1].includes('you'), 'the hub board ranks both players, the late one sent again: ' + rowsText.join(' | '));
  await p2.click('#board-all');
  await p2.waitForSelector('text=Today’s Daily');
  await p2.click('[role=tab]:has-text("This week")');
  await p2.waitForFunction(() => document.body.innerText.includes('1 days') || document.body.innerText.includes('1 day'), null, { timeout: 10000 });
  assert(true, 'the week board adds the days up');
  if (shots) await p2.screenshot({ path: shots + '/dc-board.png', fullPage: true });
  await ctx2.close();
  await p.goto(BASE + '#deepcover'); await p.reload();
  assert(await p.waitForSelector('text=new cases at midnight', { timeout: 8000 }).then(() => true, () => false), 'the hub shows today as done');

  // Ascent 20: the moon glitches, cracks and breaks
  await p.goto(BASE + '#deepcover-ascent-20'); await p.reload();
  for (let k = 0; k < 20; k++) {
    const key = KEY[await qOf()];
    await play(k, key.first);
    const mo = await p.locator('[data-moon]').first().getAttribute('data-moon');
    if (k === 9) { assert(mo === '1.00/1.00/0.00', `case 10: the moon glitches (${mo})`); if (shots) await p.screenshot({ path: shots + '/dc-glitch.png' }); }
    if (k === 14) { assert(mo === '1.00/1.00/0.75', `case 15: the moon is nearly cracked (${mo})`); if (shots) await p.screenshot({ path: shots + '/dc-crack.png' }); }
    if (k < 19) await p.click('text=tap to continue');
  }
  await p.waitForSelector('text=Luna reached', { timeout: 8000 });
  assert((await p.locator('[data-moon]').first().getAttribute('data-moon')) === '1.00/1.00/1.00', 'after twenty cases the moon is broken');
  await sleep(1500);
  if (shots) await p.screenshot({ path: shots + '/dc-broken.png' });
  assert((await prefs()).deepcover.ascent['20'] === 200, 'the ascent record is kept');

  // Unlimited: answer, then land
  await p.goto(BASE + '#deepcover-ascent-unlimited'); await p.reload();
  await play(0, KEY[await qOf()].first);
  await p.click('button:has-text("Land")');
  await p.waitForSelector('text=Luna reached');
  assert(true, 'unlimited lands whenever you like');
  assert(errs.length === 0, 'no page errors ' + errs.join(' | '));
} catch (e) {
  failed = true;
  console.error(e);
  if (shots) await p.screenshot({ path: shots + '/dc-fail.png', fullPage: true }).catch(() => {});
} finally {
  await b.close();
  web.close();
  mock.kill();
  process.exit(failed ? 1 : 0);
}
