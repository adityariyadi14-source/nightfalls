// Spectating end-to-end: five players start a Mafia game in a peer-to-peer room, a sixth opens the link
// and watches it (no roles shown) instead of being turned away.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const PEER_PORT = 9017, WEB_PORT = 9018;
const peerSrv = spawn('node_modules/.bin/peerjs', ['--port', String(PEER_PORT), '--path', '/nf', '--host', '127.0.0.1'], { stdio: ['ignore', 'pipe', 'pipe'] });
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(WEB_PORT);
await new Promise((r) => setTimeout(r, 1500));
const BASE = `http://localhost:${WEB_PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const assert = (c, m) => { console.log(c ? 'ok -' : 'FAIL -', m); if (!c) failed = true; };
const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errs = [];
async function open(name, i) {
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.addInitScript(([n, i, port]) => {
    sessionStorage.setItem('nightfall.intro.session', '1');
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port, path: '/nf', secure: false, config: { iceServers: [] } }));
    if (!localStorage.getItem('nightfall.prefs.v1')) localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 5, sfx: false, music: false, lang: 'en', guestId: null, secret: null, localId: 'fr' + i + 'abcdefgh', friendId: 'friend' + i + 'abcd', photoPixel: true, onboarded: true, introSeen: true, look: 'modern' }));
  }, [name, i, PEER_PORT]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  return p;
}
const names = ['Ava', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay'];
try {
  const P = [];
  for (let i = 0; i < 6; i++) P.push(await open(names[i], i));
  const [A] = P;
  await A.goto(BASE + '#menu'); await A.waitForSelector('text=Create room');
  await A.click('text=Create room'); await A.click('button:has-text("Create room") >> nth=-1');
  await A.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await A.locator('h1 .font-mono').textContent()).trim();
  for (const p of P.slice(1, 5)) { await p.goto(BASE + '#join-' + code); await p.click('button:has-text("Join")'); }
  for (const p of P.slice(1, 5)) await p.waitForSelector('text=Lobby', { timeout: 20000 });
  await sleep(800);
  await A.click('button:has-text("Start game")');
  await A.waitForSelector('[data-skip-tutorial]', { timeout: 15000 }); await A.click('[data-skip-tutorial]');
  await sleep(3000);
  // Fay opens the link while the game is running
  const F = P[5];
  await F.goto(BASE + '#join-' + code); await F.click('button:has-text("Join")');
  await F.waitForSelector('[data-spectator]', { timeout: 20000 });
  assert(true, 'the latecomer gets the spectator screen');
  assert((await F.locator('[data-spec-player]').count()) === 5, 'she sees the five players');
  assert((await F.locator('[data-spectator] >> text=/Doctor|Detective|Sheriff|Mafia|Citizen/').count()) === 0, 'no roles are shown to her');
  await sleep(1500);
  await F.screenshot({ path: '/tmp/nf-shots/spectator.png' });
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) { failed = true; console.error(e); }
await b.close(); web.close(); peerSrv.kill();
console.log(failed ? 'SPECTATE FAILED' : 'SPECTATE OK');
process.exit(failed ? 1 : 0);
