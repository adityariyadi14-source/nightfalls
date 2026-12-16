// Cold Case over peer-to-peer: a host and two guests play a full game, then a one-phone game.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const PEER_PORT = 9031, WEB_PORT = 9032;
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
    localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 3, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', guestId: null, secret: null, localId: 'ccpeer' + i + 'abcdef', photoPixel: true, onboarded: true, introSeen: true }));
  }, [names[i], i, PEER_PORT]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(names[i] + ': ' + e.message));
  pages.push(p);
}
try {
  const [ava, ben, cy] = pages;
  await ava.goto(BASE);
  await ava.waitForSelector('[data-game="coldcase"]');
  await ava.click('[data-game="coldcase"]');
  await ava.waitForSelector('text=Ask anything. They can only say');
  if (shots) await ava.screenshot({ path: shots + '/cc-hub.png' });
  await ava.click('button:has-text("Create a room")');
  await ava.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await ava.locator('h1 .font-mono').textContent()).trim();
  assert(/^[A-Z0-9]{5}$/.test(code), 'cold case room ' + code);
  for (const p of [ben, cy]) {
    await p.goto(BASE + '#join-' + code);
    await p.click('button:has-text("Join")');
    await p.waitForSelector('text=Lobby', { timeout: 20000 });
  }
  await ava.waitForSelector('text=Ready: 3 players', { timeout: 20000 });
  if (shots) await ava.screenshot({ path: shots + '/cc-lobby.png' });
  await ava.click('button:has-text("Start game")');

  // case 1: Cy writes for Ava
  await cy.waitForSelector('text=Write the case for Ava', { timeout: 15000 });
  await ava.waitForSelector('text=No peeking', { timeout: 15000 });
  await cy.fill('input[placeholder="e.g. Cat"]', 'Kucing');
  await cy.fill('input[placeholder^="Hint for the detective"]', 'Animal');
  await cy.click('button:has-text("Seal the file")');
  await ava.waitForSelector('text=Top secret', { timeout: 15000 });
  assert(!(await ava.content()).includes('>Kucing<'), 'the detective cannot see the secret');
  await ben.waitForSelector('text=Kucing', { timeout: 15000 });
  assert(true, 'witnesses see the secret');
  await ava.fill('input[placeholder^="Ask anything"]', 'Does it meow?');
  await ava.click('button:has-text("Ask")');
  await ben.waitForSelector('text=Does it meow?', { timeout: 15000 });
  if (shots) await ben.screenshot({ path: shots + '/cc-witness.png', fullPage: true });
  await ben.click('button:has-text("Yes")');
  await cy.waitForSelector('text=Does it meow?', { timeout: 15000 });
  await cy.click('button:has-text("Yes")');
  await ava.waitForSelector('text=Yes ×2', { timeout: 15000 });
  assert(true, 'answers reach the detective');
  if (shots) await ava.screenshot({ path: shots + '/cc-detective.png', fullPage: true });
  await ava.fill('input[placeholder="Your guess"]', 'anjing');
  await ava.click('button:has-text("Guess")');
  await ava.waitForSelector('text=is not it', { timeout: 15000 });
  await ava.fill('input[placeholder="Your guess"]', 'kucing');
  await ava.click('button:has-text("Guess")');
  await ava.waitForSelector('text=Case closed', { timeout: 15000 });
  assert(true, 'a right guess closes the case');
  if (shots) await ava.screenshot({ path: shots + '/cc-reveal.png', fullPage: true });
  await ava.click('button:has-text("Next case")');

  // case 2: Ava writes a number for Ben, Ben gives up
  await ava.waitForSelector('text=Write the case for Ben', { timeout: 15000 });
  await ava.click('button:has-text("Number")');
  await ava.fill('input[placeholder="e.g. 42"]', '42');
  await ava.click('button:has-text("Seal the file")');
  await ben.waitForSelector('text=Top secret', { timeout: 15000 });
  await ben.click('button:has-text("Give up")');
  await ben.click('button:has-text("Yes, give up")');
  await ben.waitForSelector('text=Cold case', { timeout: 15000 });
  assert(true, 'giving up files a cold case');
  await ben.click('button:has-text("Next case")');

  // case 3: Ben writes for Cy, the writer accepts a near guess
  await ben.waitForSelector('text=Write the case for Cy', { timeout: 15000 });
  await ben.fill('input[placeholder="e.g. Cat"]', 'Rumah sakit');
  await ben.click('button:has-text("Seal the file")');
  await cy.waitForSelector('text=Top secret', { timeout: 15000 });
  await cy.fill('input[placeholder="Your guess"]', 'klinik');
  await cy.click('button:has-text("Guess")');
  await ben.waitForSelector('text=as correct', { timeout: 15000 });
  await ben.click('button:has-text("as correct")');
  await cy.waitForSelector('text=Case closed', { timeout: 15000 });
  await cy.click('button:has-text("See the results")');
  await ava.waitForSelector('text=All cases filed', { timeout: 15000 });
  assert(true, 'three cases, then the final board');
  if (shots) await ava.screenshot({ path: shots + '/cc-final.png', fullPage: true });

  // turns mode: everyone writes at once, one question each
  await ava.click('button:has-text("Back to the lobby")');
  await ava.waitForSelector('text=Lobby', { timeout: 15000 });
  await ava.click('button:has-text("Game settings")');
  await ava.click('button:has-text("Everyone has a secret")');
  await ava.getByRole('button', { name: 'Done', exact: true }).click();
  await ava.waitForSelector('text=Ready: 3 players', { timeout: 15000 });
  await ava.click('button:has-text("Start game")');
  const write = async (pg, who, secret) => { await pg.waitForSelector(`text=Write the case for ${who}`, { timeout: 15000 }); await pg.fill('input[placeholder="e.g. Cat"]', secret); await pg.click('button:has-text("Seal the file")'); };
  await write(cy, 'Ava', 'Pisang');
  await write(ava, 'Ben', 'Gitar');
  await write(ben, 'Cy', 'Kereta');
  await ava.waitForSelector('text=Your turn: ask one question', { timeout: 15000 });
  await sleep(800);
  const avaText = (await ava.innerText('body')).toLowerCase();
  assert(avaText.includes('gitar') && !avaText.includes('pisang'), 'everyone sees the others\' secrets but not their own');
  if (shots) await ava.screenshot({ path: shots + '/cc-turns.png', fullPage: true });
  await ava.fill('input[placeholder^="Ask anything"]', 'Is it food?');
  await ava.click('button:has-text("Ask")');
  for (const pg of [ben, cy]) { await pg.waitForSelector('text=Is it food?', { timeout: 15000 }); await pg.click('button:has-text("Yes")'); }
  await ben.waitForSelector('text=Your turn: ask one question', { timeout: 15000 });
  assert(true, 'the turn passes on its own once everyone answered');
  if (shots) await ben.screenshot({ path: shots + '/cc-turns-ben.png', fullPage: true });
  await cy.fill('input[placeholder="Guess your secret any time"]', 'kereta');
  await cy.click('button:has-text("Guess")');
  await cy.waitForSelector('text=You cracked yours', { timeout: 15000 });
  assert(true, 'a player can guess out of turn');
  await ava.fill('input[placeholder="Guess your secret any time"]', 'pisang');
  await ava.click('button:has-text("Guess")');
  await ben.click('button:has-text("Give up")');
  await ben.click('button:has-text("Yes, give up")');
  await ava.waitForSelector('text=All cases filed', { timeout: 15000 });
  assert(true, 'turns game ends when every case is closed');

  // one phone
  const p = ben;
  await p.goto(BASE + '#coldcase-local');
  await p.waitForSelector('text=Who is at the table?');
  await p.click('button:has-text("Open the first case")');
  await p.waitForSelector('text=Pass the phone to');
  await p.click('button:has-text("I\'m")');
  await p.fill('input[placeholder="e.g. Cat"]', 'Bulan');
  await p.click('button:has-text("Seal the file")');
  await p.waitForSelector('text=Top secret');
  await p.click('button:has-text("A question was asked")');
  await p.click('button:has-text("A question was asked")');
  await p.fill('input[placeholder="Your guess"]', 'bulan');
  await p.click('button:has-text("Guess")');
  await p.waitForSelector('text=Case closed');
  assert(true, 'one-phone case cracked');
  if (shots) await p.screenshot({ path: shots + '/cc-local.png', fullPage: true });
  assert(errs.length === 0, 'no page errors ' + errs.join(' | '));
} catch (e) {
  failed = true;
  console.error(e);
  if (shots) for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: `${shots}/cc-fail-${i}.png`, fullPage: true }).catch(() => {});
} finally {
  await b.close();
  web.close();
  peerSrv.kill();
  process.exit(failed ? 1 : 0);
}
