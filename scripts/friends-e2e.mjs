// Friends end-to-end: two phones meet in a peer-to-peer room, add each other as friends, see each other online,
// one invites the other from the lobby and the other joins from the invite popup.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const PEER_PORT = 9015, WEB_PORT = 9016;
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
const prefs = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')));
try {
  const A = await open('Ava', 0), B = await open('Ben', 1);
  // 1. they meet in a room
  await A.goto(BASE + '#menu'); await A.waitForSelector('text=Create room');
  await A.click('text=Create room'); await A.click('button:has-text("Create room") >> nth=-1');
  await A.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await A.locator('h1 .font-mono').textContent()).trim();
  await B.goto(BASE + '#join-' + code); await B.click('button:has-text("Join")');
  await B.waitForSelector('text=Lobby', { timeout: 20000 }); await sleep(1500);
  assert((await prefs(A)).recent?.some((r) => r.fid === 'friend1abcd' && r.name === 'Ben'), 'Ava remembers playing with Ben');
  // 2. add each other from the lobby
  // 2. Ava asks Ben to be friends; Ben sees the request and accepts it: both lists hold each other
  await A.locator('[data-add-friend="friend1abcd"]').click({ force: true }); await sleep(300);
  assert(!((await prefs(A)).friends ?? []).length && (await prefs(A)).sentRequests?.[0]?.fid === 'friend1abcd', 'Ava’s request is pending, not a friendship yet');
  await B.waitForSelector('[data-friend-request]', { timeout: 10000 });
  await B.click('[data-accept-request]'); await sleep(2500);
  assert((await prefs(B)).friends?.[0]?.name === 'Ava', 'Ben accepted: Ava is his friend');
  assert((await prefs(A)).friends?.[0]?.name === 'Ben', 'and Ben is Ava’s friend too, without her doing anything');
  assert(!((await prefs(A)).sentRequests ?? []).length, 'Ava’s pending request is cleared');
  // 3. Ben leaves the room and goes home; Ava sees him online and invites him
  await B.goto(BASE + '#friends'); await sleep(2500);
  await A.click('[data-invite-friends]'); await sleep(4000);
  await A.screenshot({ path: '/tmp/nf-shots/friends-invite-sheet.png' }).catch(() => {});
  const online = await A.locator('[data-invite-sheet] >> text=Online').count();
  assert(online >= 1, 'Ava sees Ben online in the invite sheet');
  await A.locator('[data-invite="friend1abcd"]').click(); await sleep(2500);
  assert((await A.locator('[data-invite="friend1abcd"]:has-text("Invited")').count()) === 1, 'the invite was delivered');
  assert((await B.locator('[data-invite-popup]').count()) === 1, 'Ben gets the invite popup');
  await B.screenshot({ path: '/tmp/nf-shots/friends-invite-popup.png' }).catch(() => {});
  // 4. Ben's friends list shows Ava in her room, then he joins from the invite
  await sleep(500);
  const row = await B.locator('[data-friend="friend0abcd"]').textContent();
  assert(/room/i.test(row ?? '') && (row ?? '').includes(code), 'Ben sees Ava is in room ' + code + ': ' + row);
  await B.click('[data-join-invite]');
  await B.waitForSelector('button:has-text("Join")', { timeout: 10000 }).then(() => B.click('button:has-text("Join")')).catch(() => {});
  await B.waitForSelector('text=Lobby', { timeout: 20000 }); await sleep(1000);
  assert((await A.locator('.card-player').count()) >= 2, 'Ben is back in Ava’s room from the invite');
  // 5. the friend card
  await B.goto(BASE + '#friends'); await sleep(1500);
  await B.locator('[data-friend="friend0abcd"] button').first().click(); await sleep(1200);
  assert((await B.locator('[data-friend-card]').count()) === 1, 'the friend card opens');
  await B.screenshot({ path: '/tmp/nf-shots/friends-card.png' }).catch(() => {});
  // 6. adding by code: a made-up code is refused; a real one (online) is added, and they are asked to add back
  const C = await open('Cy', 2);
  await C.goto(BASE + '#friends'); await sleep(3500);
  await C.fill('input[placeholder]', 'zzzzzzzzzz'); await C.click('[data-add-code]'); await sleep(8000);
  assert(!((await prefs(C)).friends ?? []).length, 'a code nobody has is not added');
  await A.goto(BASE + '#friends'); await sleep(3500);
  await C.fill('input[placeholder]', 'friend0abcd'); await C.click('[data-add-code]'); await sleep(4000);
  const cs = (await prefs(C)).sentRequests ?? [];
  assert(cs.length === 1 && cs[0].name === 'Ava', 'Cy sent Ava a request by her code, with her name: ' + JSON.stringify(cs.map((f) => f.name)));
  await A.waitForSelector('[data-friend-request]', { timeout: 8000 });
  await A.screenshot({ path: '/tmp/nf-shots/friends-request.png' }).catch(() => {});
  assert((await A.locator('[data-requests] [data-accept="friend2abcd"]').count()) === 1, 'the request also waits in Ava’s Friends page');
  // Ava declines from the list: nothing changes, the request is gone
  await A.click('[data-decline-request]'); await sleep(500);
  assert(!((await prefs(A)).friendRequests ?? []).length && !((await prefs(A)).friends ?? []).some((f) => f.fid === 'friend2abcd'), 'declined: no friendship, no request left');
  // Cy asks again; this time Ava accepts and both become friends
  await C.click('[data-cancel="friend0abcd"]'); await sleep(300);
  await C.fill('input[placeholder]', 'friend0abcd'); await C.click('[data-add-code]'); await sleep(4000);
  await A.waitForSelector('[data-friend-request]', { timeout: 8000 });
  await A.click('[data-accept-request]'); await sleep(2500);
  assert(((await prefs(A)).friends ?? []).some((f) => f.fid === 'friend2abcd' && f.name === 'Cy'), 'Ava accepted Cy');
  assert(((await prefs(C)).friends ?? []).some((f) => f.fid === 'friend0abcd' && f.name === 'Ava'), 'and Cy has Ava back, on his side too');
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) { failed = true; console.error(e); }
await b.close(); web.close(); peerSrv.kill();
console.log(failed ? 'FRIENDS FAILED' : 'FRIENDS OK');
process.exit(failed ? 1 : 0);
