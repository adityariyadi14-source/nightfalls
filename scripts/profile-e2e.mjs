// Profiles end-to-end: in a room, tapping a player opens their card and full profile (their flex skins with
// constellations), and likes, follows and the corner (+) friend button reach the other phone.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const PEER_PORT = 9019, WEB_PORT = 9020;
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
async function open(name, i, extra = {}) {
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.addInitScript(([n, i, port, extra]) => {
    sessionStorage.setItem('nightfall.intro.session', '1');
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port, path: '/nf', secure: false, config: { iceServers: [] } }));
    if (!localStorage.getItem('nightfall.prefs.v1')) localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 5, sfx: false, music: false, lang: 'en', guestId: null, secret: null, localId: 'fr' + i + 'abcdefgh', friendId: 'friend' + i + 'abcd', photoPixel: true, onboarded: true, introSeen: true, look: 'modern', ...extra }));
  }, [name, i, PEER_PORT, extra]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  return p;
}
const prefs = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')));
try {
  const A = await open('Ava', 0, { owned: ['galaxy', 'xmas-wreath', 'card-xmas'], frame: 'galaxy', cons: { galaxy: 6, 'card-xmas': 3 }, social: { likers: [], followers: [], following: [], liked: [], flex: ['galaxy', 'card-xmas'] } });
  const B = await open('Ben', 1);
  await A.goto(BASE + '#menu'); await A.waitForSelector('text=Create room');
  await A.click('text=Create room'); await A.click('button:has-text("Create room") >> nth=-1');
  await A.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await A.locator('h1 .font-mono').textContent()).trim();
  await B.goto(BASE + '#join-' + code); await B.click('button:has-text("Join")');
  await B.waitForSelector('text=Lobby', { timeout: 20000 }); await sleep(1500);
  // Ben taps Ava's card
  assert((await B.locator('[data-add-friend="friend0abcd"]').count()) === 1, 'the (+) sits on Ava\'s card');
  await B.locator('.card-player', { hasText: 'Ava' }).first().click(); await sleep(800);
  assert((await B.locator('[data-mini-profile]').count()) === 1, 'tapping a player opens their small card');
  await B.screenshot({ path: '/tmp/nf-shots/profile-mini.png' });
  await B.click('[data-view-profile]');
  await B.waitForSelector('[data-full-profile] [data-flex="galaxy"]', { timeout: 15000 });
  assert(true, 'the full profile loads her flex from her phone');
  const flexText = await B.locator('[data-flex="galaxy"]').textContent();
  assert(/C6/.test(flexText ?? ''), 'Galaxy shows C6: ' + flexText);
  assert(/C3/.test((await B.locator('[data-flex="card-xmas"]').textContent()) ?? ''), 'the Mafia card shows C3');
  await B.click('[data-like]'); await sleep(2500);
  await B.click('[data-follow]'); await sleep(2500);
  const a = await prefs(A);
  assert(a.social?.likers?.includes('friend1abcd'), 'Ava got Ben\'s like');
  assert(a.social?.followers?.includes('friend1abcd'), 'Ava got Ben as a follower');
  const likes = await B.locator('[data-full-profile] [data-count]').first().textContent();
  assert(likes === '1', 'Ben sees 1 like on her profile: ' + likes);
  await B.click('[data-full-profile] [data-profile-add]'); await sleep(400);
  assert((await prefs(B)).sentRequests?.some((f) => f.fid === 'friend0abcd') || (await prefs(B)).friends?.some((f) => f.fid === 'friend0abcd'), 'a friend request sent from her profile');
  await B.screenshot({ path: '/tmp/nf-shots/profile-full.png' });
  // unlike takes it back
  await B.click('[data-like]'); await sleep(2500);
  assert(!(await prefs(A)).social?.likers?.includes('friend1abcd'), 'unlike takes the like back');
  // Ava's own profile shows the follower
  await A.goto(BASE + '#profile'); await sleep(2000);
  // an upright phone opens on the showcase too; Edit opens the full page
  assert(await A.locator('[data-profile-showcase]').count() === 1, 'a phone opens on the showcase');
  assert(await A.locator('[data-medal]').count() === 6, 'six medals on the phone too');
  await A.screenshot({ path: '/tmp/nf-shots/profile-showcase-phone.png' });
  await A.click('[data-edit-profile]'); await sleep(600);
  await A.locator('[data-my-flex]').scrollIntoViewIfNeeded();
  await A.screenshot({ path: '/tmp/nf-shots/profile-mine.png' });
  await A.click('[data-back-showcase]'); await sleep(500);
  // on a wide screen the profile is a showcase: menu, pass with medals, and the flex skins on a stage
  await A.setViewportSize({ width: 1280, height: 800 }); await sleep(800);
  assert(await A.locator('[data-profile-showcase]').count() === 1, 'wide screen shows the showcase');
  assert(await A.locator('[data-medal]').count() === 6, 'six medals on the pass');
  assert(await A.locator('[data-stage] [data-flex], [data-stage] svg').count() > 0, 'a skin stands on the stage');
  await A.click('[data-stage-next]'); await sleep(500);
  await A.click('[data-tab=achievements]'); await sleep(400);
  assert(await A.locator('[data-ach]').count() > 10, 'the achievements tab shows every medal');
  await A.click('[data-tab=profile]'); await sleep(400);
  await A.screenshot({ path: '/tmp/nf-shots/profile-showcase.png' });
  await A.click('[data-edit-profile]'); await sleep(600);
  assert(await A.locator('[data-my-flex]').count() === 1 && await A.locator('[data-profile-showcase]').count() === 0, 'edit opens the full page');
  await A.click('[data-back-showcase]'); await sleep(500);
  assert(await A.locator('[data-profile-showcase]').count() === 1, 'and back to the showcase');
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) { failed = true; console.error(e); }
await b.close(); web.close(); peerSrv.kill();
console.log(failed ? 'PROFILE FAILED' : 'PROFILE OK');
process.exit(failed ? 1 : 0);
