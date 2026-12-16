// Undercover over peer-to-peer: one host + three guests play a whole game, then a pass-and-play game.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const PEER_PORT = 9021, WEB_PORT = 9022;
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
const names = ['Ava', 'Ben', 'Cy', 'Dee'];
const pages = [], errs = [];
for (let i = 0; i < 4; i++) {
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.addInitScript(([n, i, port]) => {
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port, path: '/nf', secure: false, config: { iceServers: [] } }));
    localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 3, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', guestId: null, secret: null, localId: 'ucpeer' + i + 'abcdef', photoPixel: true, onboarded: true, introSeen: true }));
  }, [names[i], i, PEER_PORT]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(names[i] + ': ' + e.message));
  pages.push(p);
}
try {
  const host = pages[0];
  await host.goto(BASE);
  await host.waitForSelector('[data-game="undercover"]');
  if (shots) await host.screenshot({ path: shots + '/landing.png' });
  await host.click('[data-game="undercover"]');
  // first visit: the tutorial
  await host.waitForSelector('text=Everyone gets a word card');
  for (let k = 0; k < 5; k++) { if (shots && k === 1) await host.screenshot({ path: shots + '/uc-tut.png' }); await host.click('button:has-text("Next")'); await sleep(250); }
  await host.click('button:has-text("let’s play")');
  await host.waitForSelector('text=Identity file');
  assert(true, 'tutorial then the Undercover home with the agent card');
  if (shots) await host.screenshot({ path: shots + '/uc-hub.png' });
  assert((await host.locator('button[aria-label="Choose game"]').count()) === 1, 'a button back to the game picker');
  await host.click('button:has-text("Create a room")');
  await host.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await host.locator('h1 .font-mono').textContent()).trim();
  assert(/^[A-Z0-9]{5}$/.test(code), 'undercover room ' + code);
  for (const p of pages.slice(1)) {
    await p.goto(BASE + '#join-' + code);
    await p.click('button:has-text("Join")');
    await p.waitForSelector('text=Lobby', { timeout: 20000 });
  }
  await host.waitForSelector('text=Ready: 4 players', { timeout: 20000 });
  assert(/e4472f/.test(await pages[1].locator('button:has-text("Undercover")').first().getAttribute('class')), 'guests see Undercover selected');
  if (shots) await host.screenshot({ path: shots + '/uc-lobby.png' });
  await host.click('button:has-text("Start game")');
  for (const p of pages) await p.waitForSelector('button:has-text("Got it")', { timeout: 15000 });
  await pages[1].click('button[aria-label="Flip the card"]');
  await sleep(600);
  if (shots) await pages[1].screenshot({ path: shots + '/uc-online-card.png' });
  for (const p of pages) await p.click('button:has-text("Got it")');
  await host.waitForSelector('text=Clue time', { timeout: 15000 });
  assert(true, 'everyone saw their word, clue round 1 started');
  // play: whoever has the clue box types; host skips discussion; everyone votes the first option
  let over = false;
  for (let step = 0; step < 200 && !over; step++) {
    for (const p of pages) {
      const box = p.locator('input[placeholder^="One word"]');
      if (await box.count()) { await box.fill('clue' + step); await p.click('button:has-text("Send")'); }
      const vote = p.locator('button[data-suspect]:not([disabled])');
      if (await p.locator('text=Tap a suspect').count() && await vote.count()) {
        await vote.first().click().catch(() => {});
        await p.locator('button:has-text("Vote out")').last().click({ timeout: 2000 }).catch(() => {});
      }
    }
    if (await host.locator('button:has-text("Go to voting")').count()) {
      if (shots && step < 30) await host.screenshot({ path: shots + '/uc-discuss.png' });
      await host.click('button:has-text("Go to voting")');
    }
    if (shots && step < 40 && await host.locator('text=Tap a suspect').count()) await host.screenshot({ path: shots + '/uc-vote.png' });
    if (await host.locator('button:has-text("Next"):visible').count()) {
      if (shots) await host.screenshot({ path: shots + '/uc-result.png' });
      await host.click('button:has-text("Next"):visible');
    }
    for (const p of pages) {
      const g = p.locator('input[placeholder^="The civilians"]');
      if (await g.count()) { await g.fill('nope'); await p.click('button:has-text("Guess")'); }
    }
    over = (await host.locator('text=Back to the lobby').count()) > 0;
    await sleep(300);
  }
  assert(over, 'online undercover game reached the end');
  const title = await host.locator('h1.title').first().textContent();
  assert(/win/.test(title), 'winner shown: ' + title);
  if (shots) await host.screenshot({ path: shots + '/uc-over.png', fullPage: true });
  await host.click('button:has-text("Back to the lobby")');
  await host.waitForSelector('text=Lobby', { timeout: 10000 });
  assert(true, 'back to the lobby');

  // pass & play
  const p = pages[1];
  await p.goto(BASE + '#undercover-local');
  if (shots) await p.screenshot({ path: shots + '/uc-setup.png' });
  await p.click('button:has-text("Start")');
  for (let i = 0; i < 5; i++) {
    await p.click('button[aria-label="Flip the card"]');
    await sleep(400);
    if (i === 0 && shots) await p.screenshot({ path: shots + '/uc-card.png' });
    await p.click('button:has-text("Done,")');
  }
  await p.waitForSelector('text=Clue time');
  let localOver = false;
  for (let k = 0; k < 10 && !localOver; k++) {
    if (shots && k === 0) await p.screenshot({ path: shots + '/uc-local-round.png' });
    await p.click('button:has-text("Go to voting")');
    await sleep(300);
    await p.locator('button[data-suspect]:not([disabled])').first().click();
    await p.locator('button:has-text("Vote out")').last().click();
    await sleep(400);
    if (await p.locator('button:has-text("Let Mr. White guess")').count()) {
      await p.click('button:has-text("Let Mr. White guess")');
      await p.fill('input[placeholder^="The civilians"]', 'nope');
      await p.click('button:has-text("Guess")');
    } else await p.click('button:has-text("Continue")');
    await sleep(300);
    localOver = (await p.locator('button:has-text("Play again")').count()) > 0;
  }
  assert(localOver, 'pass & play game reached the end');
  if (shots) await p.screenshot({ path: shots + '/uc-local.png', fullPage: true });
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) {
  console.error(e);
  failed = true;
} finally {
  await b.close();
  web.close();
  peerSrv.kill();
}
console.log(failed ? 'UC E2E FAILED' : 'UC E2E OK');
process.exit(failed ? 1 : 0);
