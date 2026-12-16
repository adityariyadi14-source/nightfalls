// Sketch Artist over peer-to-peer: a host and two guests draw and guess a full game, then a one-phone round.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const PEER_PORT = 9041, WEB_PORT = 9042;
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
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.addInitScript(([n, i, port]) => {
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port, path: '/nf', secure: false, config: { iceServers: [] } }));
    localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 3, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', guestId: null, secret: null, localId: 'skpeer' + i + 'abcdef', photoPixel: true, onboarded: true, introSeen: true }));
  }, [names[i], i, PEER_PORT]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(names[i] + ': ' + e.message));
  pages.push(p);
}
try {
  const [ava, ben, cy] = pages;
  await ava.goto(BASE);
  await ava.click('[data-game="sketch"]');
  await ava.waitForSelector('text=Draw the suspect');
  if (shots) await ava.screenshot({ path: shots + '/sk-hub.png' });
  await ava.click('button:has-text("Create a room")');
  await ava.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await ava.locator('h1 .font-mono').textContent()).trim();
  for (const p of [ben, cy]) {
    await p.goto(BASE + '#join-' + code);
    await p.click('button:has-text("Join")');
    await p.waitForSelector('text=Lobby', { timeout: 20000 });
  }
  await ava.waitForSelector('text=Ready: 3 players', { timeout: 20000 });
  await ava.click('button:has-text("Game settings")');
  await ava.getByRole('button', { name: '1×', exact: true }).click();
  await ava.getByRole('button', { name: 'Done', exact: true }).click();
  if (shots) await ava.screenshot({ path: shots + '/sk-lobby.png' });
  await ava.click('button:has-text("Start game")');

  const ink = (pg) => pg.evaluate(() => {
    const c = document.querySelector('canvas');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 64) if (d[i] < 100) n++;
    return n;
  });
  const round = async (drawer, others, k) => {
    await drawer.waitForSelector('text=Pick a word to draw', { timeout: 20000 });
    await drawer.locator('div.grid button').first().click();
    await drawer.waitForSelector('text=Draw this', { timeout: 15000 });
    const word = (await drawer.locator('text=Draw this').locator('xpath=following-sibling::div[1]').textContent()).trim().toLowerCase();
    const box = await drawer.locator('canvas').boundingBox();
    await drawer.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
    await drawer.mouse.down();
    for (let i = 0; i <= 20; i++) { await drawer.mouse.move(box.x + box.width * (0.2 + i * 0.03), box.y + box.height * (0.3 + Math.sin(i / 3) * 0.2)); await sleep(20); }
    await drawer.mouse.up();
    // the bug: after letting go, moving across the sheet kept drawing. It must not.
    const before = await ink(drawer);
    for (let i = 0; i <= 12; i++) { await drawer.mouse.move(box.x + box.width * (0.15 + i * 0.05), box.y + box.height * 0.8); await sleep(15); }
    await sleep(100);
    assert((await ink(drawer)) === before, `round ${k}: a hovering pointer draws nothing once the line is finished`);
    await sleep(700);
    assert((await ink(others[0])) > 20, `round ${k}: the drawing reaches the others live`);
    if (k === 0 && shots) await others[0].screenshot({ path: shots + '/sk-guesser.png', fullPage: true });
    if (k === 0 && shots) await drawer.screenshot({ path: shots + '/sk-drawer.png', fullPage: true });
    await others[0].fill('input[placeholder="Type your guess…"]', 'zzzz');
    await others[0].click('button:has-text("Send")');
    await others[1].waitForSelector('text=zzzz', { timeout: 15000 });
    for (const o of others) {
      await o.fill('input[placeholder="Type your guess…"]', word);
      await o.click('button:has-text("Send")');
    }
    await drawer.waitForSelector('text=The word was', { timeout: 15000 });
    assert(true, `round ${k}: everyone guessed "${word}"`);
    if (k === 0 && shots) await drawer.screenshot({ path: shots + '/sk-reveal.png', fullPage: true });
  };
  await round(ava, [ben, cy], 0);
  await round(ben, [ava, cy], 1);
  await round(cy, [ava, ben], 2);
  await ava.waitForSelector('text=Sketches filed', { timeout: 20000 });
  assert(true, 'three rounds, then the final board');
  if (shots) await ava.screenshot({ path: shots + '/sk-final.png', fullPage: true });

  // one phone
  const p = ben;
  await p.goto(BASE + '#sketch-local');
  await p.waitForSelector('text=Who is at the table?');
  await p.click('button:has-text("Start drawing")');
  await p.waitForSelector('text=Pass the phone to');
  await p.click('button:has-text("I\'m")');
  await p.locator('div.grid button').first().click();
  await p.waitForSelector('canvas');
  const box = await p.locator('canvas').boundingBox();
  await p.mouse.move(box.x + 50, box.y + 50); await p.mouse.down(); await p.mouse.move(box.x + 200, box.y + 120, { steps: 10 }); await p.mouse.up();
  await sleep(300);
  assert((await ink(p)) > 10, 'one phone: drawing on the sheet');
  await p.click('button:has-text("Player 2")');
  await p.click('button:has-text("End this drawing")');
  await p.waitForSelector('text=The word was');
  assert(true, 'one phone: a round with a scorer');
  assert(errs.length === 0, 'no page errors ' + errs.join(' | '));
} catch (e) {
  failed = true;
  console.error(e);
  if (shots) for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: `${shots}/sk-fail-${i}.png`, fullPage: true }).catch(() => {});
} finally {
  await b.close();
  web.close();
  peerSrv.kill();
  process.exit(failed ? 1 : 0);
}
