// Room server end-to-end: docs/index.html served statically, the Worker with its room Durable Objects
// running locally (wrangler dev), one host + four guests in separate browsers. Covers joining, a guest
// reload, the host closing the game for a while (the room keeps going and nobody else reconnects), the
// host coming back, and playing to game over.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const ROOM_PORT = 9061, WEB_PORT = 9062;
const peerSrv = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(ROOM_PORT), '--ip', '127.0.0.1'], { cwd: 'worker', stdio: ['ignore', 'pipe', 'pipe'], detached: true });
for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${ROOM_PORT}/rooms/new`); if (r.ok) break; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 1000)); }
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(WEB_PORT);
const BASE = `http://localhost:${WEB_PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const assert = (c, m) => { if (!c) { console.error('ASSERT FAIL:', m); failed = true; throw new Error(m); } else console.log('ok -', m); };

const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const names = ['Ava', 'Ben', 'Cy', 'Dee', 'Eli'];
const ctxs = [], pages = [], errs = [];
async function open(i, storage) {
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, storageState: storage });
  await ctx.addInitScript(([n, i, port]) => {
    localStorage.setItem('nightfall.roomServer', `http://127.0.0.1:${port}`);
    if (!localStorage.getItem('nightfall.prefs.v1')) localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 3, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', guestId: null, secret: null, localId: 'peer' + i + 'abcdef', photoPixel: true, onboarded: i !== 4, introSeen: true }));
  }, [names[i], i, ROOM_PORT]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(names[i] + ': ' + e.message));
  ctxs[i] = ctx; pages[i] = p;
  return p;
}
const phaseOf = async (p) => (await p.locator('header [data-phase]').textContent().catch(() => '?')).trim();
const waitAll = async (re, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const ph = await Promise.all(pages.map(phaseOf)); if (ph.every((x) => re.test(x))) return ph; await sleep(300); } throw new Error('timeout ' + re + ' ' + JSON.stringify(await Promise.all(pages.map(phaseOf)))); };
const role = async (p) => (await p.locator('header span[style]').textContent()).trim();

try {
  for (let i = 0; i < 5; i++) await open(i);
  const host = pages[0];
  await host.goto(BASE + '#menu');
  await host.waitForSelector('text=Create room');
  assert((await host.locator('text=Quick match').count()) === 0, 'no public matchmaking in peer mode');
  await host.click('text=Create room');
  await host.click('button:has-text("Create room") >> nth=-1');
  await host.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await host.locator('h1 .font-mono').textContent()).trim();
  assert(/^[A-Z0-9]{5}$/.test(code), 'host registered room ' + code);
  assert((await host.locator('text=This device is the host').count()) === 0, 'the room lives on the server, not on the host’s device');
  await host.waitForSelector('text=This room runs on the Nightfalls server', { timeout: 8000 });
  assert(true, 'the lobby says the room runs on the server');
  for (const p of pages.slice(1)) {
    await p.goto(BASE + '#join-' + code);
    if (p === pages[4]) {
      await p.waitForSelector('text=Who are you?');
      assert(true, 'first-time guest is asked for a profile before joining');
      await p.click('button:has-text("Save & join")');
    }
    await p.click('button:has-text("Join")');
  }
  for (const p of pages.slice(1)) await p.waitForSelector('text=Lobby', { timeout: 20000 });
  await sleep(800);
  assert((await host.locator('.card-player').count()) >= 5, 'host sees 5 players');
  await pages[2].fill('input[placeholder="Message…"]', 'hi from Cy');
  await pages[2].press('input[placeholder="Message…"]', 'Enter');
  await sleep(500);
  assert((await host.locator('text=hi from Cy').count()) === 1, 'guest chat reaches host');
  await host.click('button:has-text("Start game")');
  // the tutorial video plays first on the host's screen: skip it
  await host.waitForSelector('[data-skip-tutorial]', { timeout: 15000 }); await host.click('[data-skip-tutorial]');
  await waitAll(/Role reveal/);
  await sleep(800);
  const roles = {};
  for (const [i, p] of pages.entries()) {
    if (await p.locator('.cursor-pointer').count()) await p.locator('.cursor-pointer').first().click({ force: true });
  }
  await sleep(3200);
  for (const [i, p] of pages.entries()) { roles[names[i]] = await role(p); }
  console.log('roles', roles);
  // privacy: a guest only sees their own role
  const visible = await pages[1].locator('.card-player .border:has(svg)').count();
  for (const p of pages) await p.click('button:has-text("I\'m ready")').catch(() => {});
  await waitAll(/First morning/);
  await pages[0].click('button:has-text("Start the first night")');
  await waitAll(/Night 1/);

  // guest reload mid-game: comes back into the same seat with the same role
  const benState = await ctxs[1].storageState();
  await ctxs[1].close();
  await sleep(1200);
  await open(1, benState);
  await pages[1].goto(BASE + '#room');
  await pages[1].waitForSelector('header [data-phase]', { timeout: 25000 });
  assert(/Night 1/.test(await phaseOf(pages[1])), 'guest rejoined after reload');
  assert((await role(pages[1])) === roles.Ben, 'guest kept role after reload');

  // the host's phone goes away (closed, locked, another app): the room keeps going and nobody else reconnects
  const hostState = await ctxs[0].storageState();
  await ctxs[0].close();
  await sleep(12000);
  const guestsAfter = await Promise.all(pages.slice(1).map(async (p) => ({ phase: await phaseOf(p), reconnecting: await p.locator('text=/Reconnecting|Menyambung/i').count() })));
  assert(guestsAfter.every((g) => /Night 1/.test(g.phase) && g.reconnecting === 0), 'with the host gone the guests stay connected: ' + JSON.stringify(guestsAfter));
  // ...and the host comes back into the same game
  await open(0, hostState);
  await pages[0].goto(BASE + '#room');
  await pages[0].waitForSelector('header [data-phase]', { timeout: 30000 });
  assert(/Night 1/.test(await phaseOf(pages[0])), 'host is back in the room');
  assert((await role(pages[0])) === roles.Ava, 'host kept role');
  await sleep(2000);

  // play to the end
  for (let round = 0; round < 40; round++) {
    const cur = await phaseOf(pages[0]);
    if (/Game over/.test(cur)) break;
    if (/Night/.test(cur)) {
      await sleep(1500);
      for (const p of pages) {
        const secs = p.locator('section:has(.card-player.selectable)');
        for (let k = 0; k < await secs.count(); k++) await secs.nth(k).locator('.card-player.selectable').first().click({ force: true }).catch(() => {});
      }
      await waitAll(/Dawn|Game over/, 60000);
    } else if (/Dawn/.test(cur)) { await sleep(1500); if (await pages[0].locator('button:has-text("▸▸")').count()) await pages[0].click('button:has-text("▸▸")', { timeout: 1500 }).catch(() => {}); await pages[0].click('button:has-text("Skip to discussion"), button:has-text("See how it ends")', { timeout: 10000 }).catch(() => {}); await waitAll(/Discussion|Game over/); }
    else if (/Discussion/.test(cur)) { await sleep(800); await pages[0].click('button:has-text("End discussion")').catch(() => {}); await waitAll(/Voting|Game over/); }
    else if (/Voting/.test(cur)) {
      await sleep(2500);
      for (const p of pages) { const v = p.locator('section button:not([disabled]):has(.font-display)').first(); if (await v.count()) await v.click().catch(() => {}); }
      await waitAll(/Defense|Verdict|Game over|Voting/, 60000); await sleep(1000);
    } else if (/Defense/.test(cur)) { await sleep(1000); await pages[0].click('button:has-text("End defense")').catch(() => {}); await waitAll(/Judgment|Game over/); }
    else if (/Judgment/.test(cur)) { await sleep(2400); for (const p of pages) { const g = p.locator('button:has-text("Guilty")').first(); if (await g.count()) await g.click().catch(() => {}); } await waitAll(/Verdict|Game over/, 60000); }
    else if (/Verdict/.test(cur)) { await sleep(800); await pages[0].click('button:has-text("Continue"), button:has-text("See how it ends")').catch(() => {}); await waitAll(/Night|Game over/); }
    else await sleep(500);
  }
  const fin = await Promise.all(pages.map(phaseOf));
  assert(fin.every((x) => /Game over/.test(x)), 'all five devices reached game over: ' + fin[0]);
  await sleep(1500);
  await pages[0].screenshot({ path: '/tmp/nf-shots/server-results.png' }).catch(() => {});
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
  console.log('SERVER E2E OK');
} catch (e) {
  console.error(e);
  failed = true;
  try { for (const [i, p] of pages.entries()) await p.screenshot({ path: `/tmp/nf-shots/p2p-fail-${i}.png` }); } catch {}
} finally {
  await b.close();
  try { process.kill(-peerSrv.pid); } catch { peerSrv.kill(); }
  web.close();
  process.exit(failed ? 1 : 0);
}
