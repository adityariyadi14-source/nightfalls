// Host migration: the host's browser dies mid-game, the next player takes over, the game goes on.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const PEER_PORT = 9021, WEB_PORT = 9022;
const peerSrv = spawn('node_modules/.bin/peerjs', ['--port', String(PEER_PORT), '--path', '/nf', '--host', '127.0.0.1'], { stdio: ['ignore', 'pipe', 'pipe'] });
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(WEB_PORT);
await new Promise((r) => setTimeout(r, 1500));
const BASE = `http://localhost:${WEB_PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const assert = (c, m) => { if (!c) { console.error('ASSERT FAIL:', m); failed = true; throw new Error(m); } else console.log('ok -', m); };
const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const names = ['Ava', 'Ben', 'Cy', 'Dee', 'Eli'];
const ctxs = [], pages = [], errs = [];
for (let i = 0; i < 5; i++) {
  const ctx = await b.newContext({ viewport: { width: 420, height: 860 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.addInitScript(([n, i, port]) => {
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port, path: '/nf', secure: false, config: { iceServers: [] } }));
    localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 3, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', guestId: null, secret: null, localId: 'mig' + i + 'abcdef', photoPixel: true, onboarded: true, introSeen: true }));
  }, [names[i], i, PEER_PORT]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(names[i] + ': ' + e.message));
  ctxs.push(ctx); pages.push(p);
}
const phaseOf = async (p) => (await p.locator('header [data-phase]').textContent().catch(() => '?'))?.trim();
try {
  const host = pages[0];
  await host.goto(BASE + '#menu');
  await host.click('text=Create room');
  await host.click('button:has-text("Create room") >> nth=-1');
  await host.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await host.locator('h1 .font-mono').textContent()).trim();
  for (const p of pages.slice(1)) { await p.goto(BASE + '#join-' + code); await p.click('button:has-text("Join")'); }
  for (const p of pages.slice(1)) await p.waitForSelector('text=Lobby', { timeout: 20000 });
  await sleep(1500);
  await host.click('button:has-text("Start game")');
  // the tutorial video plays first on the host's screen: skip it
  await host.waitForSelector('[data-skip-tutorial]', { timeout: 15000 }); await host.click('[data-skip-tutorial]');
  await sleep(2500);
  for (const p of pages) { if (await p.locator('.cursor-pointer').count()) await p.locator('.cursor-pointer').first().click({ force: true }); }
  await sleep(3200);
  for (const p of pages) await p.click('button:has-text("I\'m ready")').catch(() => {});
  await sleep(2500);
  const before = await Promise.all(pages.map(phaseOf));
  assert(before.every((x) => /First morning/.test(x)), 'everyone in the first morning: ' + before);
  await sleep(2000); // let a backup reach the successors
  // the host's phone dies
  await ctxs[0].close();
  const t0 = Date.now();
  let newHost = -1;
  while (Date.now() - t0 < 60000 && newHost < 0) {
    for (let i = 1; i < 5; i++) if (await pages[i].locator('text=You are the new host').count()) newHost = i;
    await sleep(500);
  }
  assert(newHost > 0, `${names[newHost]} took over the room after ${Math.round((Date.now() - t0) / 1000)}s`);
  // everyone left reconnects to the new host and the game goes on
  await sleep(6000);
  const after = await Promise.all(pages.slice(1).map(phaseOf));
  assert(after.every((x) => /First morning/.test(x)), 'the game state survived: ' + after);
  await pages[newHost].click('button:has-text("Start the first night")', { timeout: 10000 });
  const t1 = Date.now();
  let night = [];
  while (Date.now() - t1 < 20000) { night = await Promise.all(pages.slice(1).map(phaseOf)); if (night.every((x) => /Night 1/.test(x))) break; await sleep(400); }
  assert(night.every((x) => /Night 1/.test(x)), 'new host drives the game for everyone: ' + night);
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) {
  console.error(e);
  failed = true;
} finally {
  await b.close();
  web.close();
  peerSrv.kill();
}
console.log(failed ? 'MIGRATION FAIL' : 'MIGRATION OK');
process.exit(failed ? 1 : 0);
