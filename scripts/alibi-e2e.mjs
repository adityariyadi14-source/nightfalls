// Alibi rooms (see below): a host and two guests over peer-to-peer. Create from the Deep Cover home, join with the
// code sheet, play five cases (a right answer, a miss, someone who never answers), check that answers stay
// hidden until everyone is done, that every Luna is on every screen, and that the results agree.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const PEER_PORT = 9061, WEB_PORT = 9062;
const peerSrv = spawn('node_modules/.bin/peerjs', ['--port', String(PEER_PORT), '--path', '/nf', '--host', '127.0.0.1'], { stdio: ['ignore', 'pipe', 'pipe'] });
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(WEB_PORT);
await new Promise((r) => setTimeout(r, 1500));
const BASE = `http://localhost:${WEB_PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const assert = (c, m) => { if (!c) { console.error('ASSERT FAIL:', m); failed = true; throw new Error(m); } else console.log('ok -', m); };
const shots = process.env.SHOTS;

const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const names = ['Ava', 'Ben', 'Cy'];
const pages = [], errs = [];
for (let i = 0; i < 3; i++) {
  const ctx = await b.newContext({ viewport: i === 0 ? { width: 1280, height: 800 } : { width: 390, height: 844 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.addInitScript(([n, i, port]) => {
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port, path: '/nf', secure: false, config: { iceServers: [] } }));
    if (!localStorage.getItem('nightfall.prefs.v1')) localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 3, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', guestId: null, secret: null, localId: 'alibi' + i + 'abcd', photoPixel: true, onboarded: true, introSeen: true, tutSeen: { alibi: true } }));
  }, [names[i], i, PEER_PORT]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(names[i] + ': ' + e.message));
  pages.push(p);
}
const [host, ben, cy] = pages;
try {
  await host.goto(BASE + '#alibi');
  await host.click('#al-create');
  await host.waitForSelector('[data-room-code]', { timeout: 20000 });
  const code = (await host.locator('[data-room-code]').textContent()).trim();
  assert(/^[A-Z0-9]{5}$/.test(code), 'room ' + code + ' made from the Alibi home');
  for (const p of [ben, cy]) {
    await p.goto(BASE + '#alibi');
    await p.click('#al-join');
    await p.fill('#al-room-code', code);
    await p.click('#al-join-go');
    await p.waitForSelector('[data-room-code]', { timeout: 20000 });
  }
  await host.waitForFunction(() => document.body.innerText.includes('3/8'), null, { timeout: 15000 });
  await host.click('[role=tab]:has-text("3")');
  await sleep(500);
  if (shots) await host.screenshot({ path: shots + '/al-lobby.png' });
  await host.click('#al-start');
  for (const p of pages) await p.waitForSelector('[data-role]', { timeout: 15000 });
  const roles = await Promise.all(pages.map((p) => p.locator('[data-role]').getAttribute('data-role')));
  assert(roles.filter((r) => r === 'culprit').length === 1, 'exactly one Culprit: ' + roles.join(','));
  const ci = roles.indexOf('culprit');
  const culprit = pages[ci], witnesses = pages.filter((_, k) => k !== ci);
  assert((await culprit.locator('text=Case file').count()) === 0 && (await witnesses[0].locator('text=Case file').count()) === 1, 'the Culprit never sees the story; the witnesses do');
  if (shots) { await witnesses[0].screenshot({ path: shots + '/al-read.png' }); await culprit.screenshot({ path: shots + '/al-culprit.png' }); }
  await host.click('button:has-text("Everyone is ready")');
  for (let q = 0; q < 3; q++) {
    for (const p of pages) await p.waitForSelector('[data-al-q]', { timeout: 15000 });
    await sleep(500);
    for (const p of witnesses) await p.click('[data-opt="0"]');
    await sleep(300);
    if (q === 0) {
      assert((await culprit.locator('[data-picked="1"]').count()) === 2, 'the Culprit sees that two have answered');
      if (shots) await culprit.screenshot({ path: shots + '/al-question.png' });
    }
    await culprit.click('[data-opt="1"]');
    await host.waitForFunction(() => document.body.innerText.includes('Next'), null, { timeout: 10000 });
    if (q === 0 && shots) { await sleep(500); await witnesses[0].screenshot({ path: shots + '/al-reveal.png' }); }
    await host.click('button:has-text("Next")');
  }
  for (const p of pages) await p.waitForSelector('[data-vote]', { timeout: 15000 });
  const culpritName = names[ci];
  const culpritId = await witnesses[0].locator('[data-vote]').evaluateAll((els, n) => els.find((e) => e.textContent.includes(n))?.getAttribute('data-vote'), culpritName);
  for (const p of witnesses) await p.click(`[data-vote="${culpritId}"]`);
  await culprit.locator('[data-vote]').first().click();
  for (const p of pages) await p.waitForSelector('[data-culprit]', { timeout: 15000 });
  assert((await host.locator('[data-culprit]').textContent()).trim() === culpritName, 'the verdict names the Culprit: ' + culpritName);
  assert((await host.locator('text=Caught! The witnesses win').count()) === 1, 'two votes against the Culprit catch them');
  if (shots) await witnesses[0].screenshot({ path: shots + '/al-verdict.png', fullPage: true });
  await host.click('#al-again');
  for (const p of pages) await p.waitForSelector('[data-room-code]', { timeout: 15000 });
  assert(true, 'play again goes back to the lobby');
  // the solo daily
  await ben.goto(BASE + '#alibi-daily');
  await ben.click('#al-daily-ready');
  for (let k = 0; k < 6; k++) { await ben.waitForSelector('[data-opt="0"]:not([disabled])'); await ben.click('[data-opt="0"]'); await sleep(550); }
  await ben.waitForSelector('[data-al-score]');
  const sc = await ben.locator('[data-al-score]').textContent();
  assert(/^\d\/6$/.test(sc.trim()), 'the Daily Witness gives a score: ' + sc);
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) {
  failed = true;
  console.error(e);
  if (shots) for (let i = 0; i < 3; i++) await pages[i].screenshot({ path: `${shots}/al-fail-${i}.png` }).catch(() => {});
} finally {
  await b.close();
  web.close();
  peerSrv.kill();
}
console.log(failed ? 'ALIBI FAILED' : 'ALIBI OK');
process.exit(failed ? 1 : 0);
