// Deep Cover rooms: a host and two guests over peer-to-peer. Create from the Deep Cover home, join with the
// code sheet, play five cases (a right answer, a miss, someone who never answers), check that answers stay
// hidden until everyone is done, that every Luna is on every screen, and that the results agree.
import { spawn, execSync } from 'node:child_process';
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
const KEY = {};
const lists = JSON.parse(execSync(`npx tsx -e "import { PROMPTS } from './src/deepcover/data'; console.log(JSON.stringify(PROMPTS.map((p) => [p.q, p.list])))"`, { encoding: 'utf8', maxBuffer: 64 << 20 }));
for (const [q, list] of lists) { const items = list.split('|'); const name = (x) => x.replace(/^\*/, '').split('/')[0]; KEY[q] = { first: name(items[0]), deep: name(items[items.length - 1]) }; }

const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const names = ['Ava', 'Ben', 'Cy'];
const pages = [], errs = [];
for (let i = 0; i < 3; i++) {
  const ctx = await b.newContext({ viewport: i === 0 ? { width: 1280, height: 800 } : { width: 390, height: 844 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.addInitScript(([n, i, port]) => {
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port, path: '/nf', secure: false, config: { iceServers: [] } }));
    if (!localStorage.getItem('nightfall.prefs.v1')) localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 3, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', guestId: null, secret: null, localId: 'dcroom' + i + 'abc', photoPixel: true, onboarded: true, introSeen: true }));
  }, [names[i], i, PEER_PORT]);
  // the AI checker, faked: one made-up answer is accepted, everything else is not
  await ctx.route('**/check', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    const ok = body.answer === 'jawaban ai unik';
    await new Promise((r) => setTimeout(r, 600));
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(ok ? { valid: true, name: 'jawaban ai unik', tier: 4 } : { valid: false }) });
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(names[i] + ': ' + e.message));
  pages.push(p);
}
const [host, ben, cy] = pages;
try {
  await host.goto(BASE + '#deepcover');
  await host.click('#dc-create');
  await host.waitForSelector('[data-room-code]', { timeout: 20000 });
  const code = (await host.locator('[data-room-code]').textContent()).trim();
  assert(/^[A-Z0-9]{5}$/.test(code), 'host made room ' + code + ' from the Deep Cover home');
  for (const p of [ben, cy]) {
    await p.goto(BASE + '#deepcover');
    await p.click('#dc-join');
    await p.fill('#dc-room-code', code);
    await p.click('#dc-join-go');
    await p.waitForSelector('[data-room-code]', { timeout: 20000 });
  }
  await host.waitForFunction(() => document.body.innerText.includes('3/6'), null, { timeout: 15000 });
  assert(true, 'lobby shows 3/6 players');
  // shortest game, longest clock
  await host.click('[role=tab]:has-text("5")');
  await host.click('[role=tab]:has-text("60")');
  await sleep(600);
  if (shots) await host.screenshot({ path: shots + '/dcr-lobby.png' });
  await host.click('#dc-start');
  for (const p of pages) await p.waitForSelector('[data-q]', { timeout: 15000 });
  assert((await host.locator('[data-luna]').count()) === 3 && (await cy.locator('[data-luna]').count()) === 3, 'every Luna on every screen');
  await ben.click('[data-emote-btn="🔥"]');
  await host.waitForFunction(() => [...document.querySelectorAll('[data-emote]')].some((e) => e.textContent === '🔥'), null, { timeout: 8000 });
  assert(true, 'a reaction from Ben shows above his Luna on the host’s screen');

  let prevQ = '';
  for (let r = 0; r < 5; r++) {
    await host.waitForFunction((n) => document.body.innerText.includes(`Case ${n}`), r + 1, { timeout: 20000 });
    for (const p of pages) await p.waitForSelector('#dc-guess', { timeout: 15000 });
    await host.waitForFunction((prev) => { const qs = document.querySelectorAll('[data-q]'); return qs.length === 1 && qs[0].textContent.trim() !== prev; }, prevQ, { timeout: 15000 });
    const q = (await host.locator('[data-q]').textContent()).trim();
    prevQ = q;
    const k = KEY[q];
    assert(!!k, `case ${r + 1}: ${q}`);
    // Ava: the deepest answer; Ben: a miss first, then the obvious one
    await host.fill('#dc-guess', k.deep); await host.press('#dc-guess', 'Enter');
    await ben.fill('#dc-guess', 'zzqx not a thing'); await ben.press('#dc-guess', 'Enter');
    await ben.waitForFunction(() => document.body.innerText.includes('left'), null, { timeout: 8000 });
    await ben.fill('#dc-guess', r === 2 ? 'jawaban ai unik' : k.first); await ben.press('#dc-guess', 'Enter');
    await sleep(700);
    if (r === 0) {
      // Cy has not answered: no answers shown yet, but Ava and Ben show as done
      assert((await cy.locator('[data-pick]').count()) === 0, 'answers hidden while someone is still answering');
      assert((await cy.locator('[data-luna] [data-done="1"]').count()) === 2, 'Cy sees that two players are done');
      if (shots) await cy.screenshot({ path: shots + '/dcr-waiting.png' });
    }
    // Cy answers in round 1, then stays silent in round 2 (the host skips the clock by everyone else being done? no: the clock must run)
    if (r !== 1) { await cy.fill('#dc-guess', k.first); await cy.press('#dc-guess', 'Enter'); }
    if (r === 1) {
      // wait for the clock (60 s) by leaving Cy out: shorten by having the host check the flight starts on time
      await host.waitForSelector('[data-pick]', { timeout: 70000 });
    }
    for (const p of pages) await p.waitForFunction(() => document.querySelectorAll('[data-pick]').length === 3, null, { timeout: 70000 });
    assert(true, `case ${r + 1}: every answer revealed at once`);
    if (r === 2) {
      const picks = await host.locator('[data-pick]').allTextContents();
      assert(picks.includes('jawaban ai unik'), 'an answer the AI checker accepted counts in the room: ' + picks.join(', '));
    }
    if (r === 0) {
      const picks = await ben.locator('[data-pick]').allTextContents();
      assert(picks.includes(k.deep) && picks.includes(k.first), 'Ben sees Ava’s and his own answers');
      await sleep(1500);
      if (shots) { await host.screenshot({ path: shots + '/dcr-fly-host.png' }); await ben.screenshot({ path: shots + '/dcr-fly-ben.png' }); }
    }
    await host.click('button:has-text("Next case"), button:has-text("See results")');
  }
  for (const p of pages) await p.waitForSelector('text=Standings', { timeout: 20000 });
  const first = await host.locator('section:has-text("Standings") .ios-row >> nth=0').textContent();
  assert(first.includes('Ava'), 'Ava (deepest answers) wins: ' + first);
  const avaRow = await host.locator('section:has-text("Standings") .ios-row:has-text("Ava")').textContent();
  assert(!avaRow.includes('☁️'), 'Ava landed every case: ' + avaRow);
  const cyRow = await cy.locator('section:has-text("Standings") .ios-row:has-text("Cy")').textContent();
  assert(cyRow.includes('☁️'), 'Cy’s silent case shows as a cloud');
  if (shots) { await host.screenshot({ path: shots + '/dcr-results.png', fullPage: true }); await cy.screenshot({ path: shots + '/dcr-results-phone.png', fullPage: true }); }
  await host.click('#dc-again');
  for (const p of pages) await p.waitForSelector('[data-room-code]', { timeout: 15000 });
  assert(true, 'play again returns everyone to the lobby');
  // the host switches the room to another game from this lobby, and back to a Mafia-style lobby
  await host.click('#switch-game');
  await host.click('#pick-undercover');
  for (const p of pages) await p.waitForFunction(() => /lobby/i.test(document.body.innerText) && /undercover/i.test(document.body.innerText) && !document.querySelector('#dc-again'), null, { timeout: 15000 });
  assert(true, 'from the Deep Cover lobby the host switches everyone to Undercover');
  await host.click('button:has-text("Secret roles, nights and votes")');
  for (const p of pages) await p.waitForSelector('text=Lobby', { timeout: 15000 });
  assert(true, 'and from Undercover on to Mafia');
  // the bug: the host goes away, a player leaves; they must not be pulled back into the room
  await host.context().close();
  await sleep(1500);
  await ben.click('button[aria-label="Back"]');
  await ben.click('button:has-text("Leave")');
  await sleep(25000);
  const stuck = await ben.evaluate(() => location.hash.includes('room') || !!document.querySelector('[data-room-code]') || document.body.innerText.includes('Lobby'));
  const last = await ben.evaluate(() => localStorage.getItem('nightfall.p2p.last.v1'));
  assert(!stuck && last === null, 'a player who left after the host went away stays out: no room, nothing saved to bring it back (' + last + ')');
  // and a reload does not resurrect it either
  await ben.reload();
  await sleep(6000);
  assert(!(await ben.evaluate(() => location.hash.includes('room') || !!document.querySelector('[data-room-code]') || document.body.innerText.includes('Lobby'))), 'a reload does not bring the old room back');
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) {
  failed = true;
  console.error(e);
  if (shots) for (let i = 0; i < 3; i++) await pages[i].screenshot({ path: `${shots}/dcr-fail-${i}.png` }).catch(() => {});
} finally {
  await b.close();
  web.close();
  peerSrv.kill();
}
console.log(failed ? 'DC ROOM FAILED' : 'DC ROOM OK');
process.exit(failed ? 1 : 0);
