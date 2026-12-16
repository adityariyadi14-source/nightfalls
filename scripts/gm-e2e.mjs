// The host runs the game: a Mafia room where the host gets no role and watches from the game master's
// screen (roles covered until tapped, tonight's choices folded away), while four guests play.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;

const PEER_PORT = 9071, WEB_PORT = 9072;
const peerSrv = spawn('node_modules/.bin/peerjs', ['--port', String(PEER_PORT), '--path', '/nf', '--host', '127.0.0.1'], { stdio: ['ignore', 'pipe', 'pipe'] });
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(WEB_PORT);
await new Promise((r) => setTimeout(r, 1500));
const BASE = `http://localhost:${WEB_PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shots = process.env.SHOTS;
let failed = false;
const assert = (c, m) => { if (!c) { console.error('ASSERT FAIL:', m); failed = true; throw new Error(m); } else console.log('ok -', m); };

const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const names = ['Gina', 'Ben', 'Cy', 'Dee', 'Eli'];
const pages = [], errs = [];
for (let i = 0; i < 5; i++) {
  const ctx = await b.newContext({ viewport: i === 0 ? { width: 1280, height: 800 } : { width: 400, height: 860 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.route('**/tts**', (r) => r.fulfill({ status: 404, body: '{}' }));
  await ctx.addInitScript(([n, i, port]) => {
    sessionStorage.setItem('nightfall.intro.session', '1');
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port, path: '/nf', secure: false, config: { iceServers: [] } }));
    if (!localStorage.getItem('nightfall.prefs.v1')) localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 3, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', guestId: null, secret: null, localId: 'gm' + i + 'abcdef', photoPixel: true, onboarded: true, introSeen: true, look: 'modern' }));
  }, [names[i], i, PEER_PORT]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(names[i] + ': ' + e.message));
  pages.push(p);
}
const [host, ...guests] = pages;
const phaseOf = async (p) => (await p.locator('header [data-phase]').textContent().catch(() => '?')).trim();
try {
  await host.goto(BASE + '#menu');
  await host.click('text=Create room');
  await host.click('button:has-text("Create room") >> nth=-1');
  await host.waitForSelector('text=Lobby', { timeout: 20000 });
  const code = (await host.locator('h1 .font-mono').textContent()).trim();
  for (const p of guests) { await p.goto(BASE + '#join-' + code); await p.click('button:has-text("Join")'); }
  for (const p of guests) await p.waitForSelector('text=Lobby', { timeout: 20000 });
  await sleep(800);
  // the host chooses to run the game
  await host.click('#gm-toggle');
  await sleep(600);
  if (shots) await host.screenshot({ path: shots + '/gm-lobby.png', fullPage: true });
  await host.click('button:has-text("Start game")');
  // first the tutorial video: on every screen (friends may be far apart); a guest who skips waits for the host
  await host.waitForSelector('[data-tutorial-video]', { timeout: 15000 });
  await guests[0].waitForSelector('[data-tutorial-video]', { timeout: 15000 });
  assert((await host.locator('[data-tutorial-wait]').count()) === 0, 'the video plays on the host and on the guests');
  await guests[1].click('[data-skip-tutorial]');
  await guests[1].waitForSelector('[data-tutorial-wait]', { timeout: 5000 });
  assert((await host.locator('[data-tutorial-video]').count()) === 1, 'a guest skipping does not stop it for the others');
  await sleep(6000);
  if (shots) { await host.screenshot({ path: shots + '/gm-tutorial.png' }); await guests[0].screenshot({ path: shots + '/gm-tutorial-wait.png' }); }
  assert((await guests[0].locator('header [data-phase]').count()) === 0, 'no cards are dealt during the video');
  await host.click('[data-skip-tutorial]');
  // the four guests get roles; the host gets the game master's screen
  await host.waitForSelector('[data-gm]', { timeout: 20000 });
  assert(true, 'the host sees the game master screen');
  for (const p of guests) await p.waitForSelector('header [data-phase]', { timeout: 20000 });
  assert((await host.locator('[data-gm-player]').count()) === 4, 'the game master sees the four players, not themself');
  assert((await host.locator('[data-gm-role]').count()) === 0, 'every role starts covered');
  // the phase banner covers the screen for a moment at the start: wait for it to go
  await host.waitForFunction(() => { const el = document.querySelector('[data-gm-player]'); if (!el) return false; const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!top && el.contains(top); }, null, { timeout: 15000 });
  await host.locator('[data-gm-player]').first().click();
  await sleep(400);
  assert((await host.locator('[data-gm-role]').count()) === 1, 'tapping a player shows only their role');
  if (shots) await host.screenshot({ path: shots + '/gm-reveal.png' });
  await host.locator('[data-gm-player]').first().click();
  // the role flips away with a short animation: wait for it to finish
  await host.waitForFunction(() => document.querySelectorAll('[data-gm-role]').length === 0, null, { timeout: 3000 }).catch(() => {});
  assert((await host.locator('[data-gm-role]').count()) === 0, 'tapping again covers it');
  // the guests play: through the reveal and the first morning, into the night
  for (const p of guests) { if (await p.locator('.cursor-pointer').count()) await p.locator('.cursor-pointer').first().click({ force: true }); }
  await sleep(3200);
  for (const p of guests) await p.click('button:has-text("I\'m ready")').catch(() => {});
  await host.click('button:has-text("Skip to the next phase")').catch(() => {});
  for (let k = 0; k < 6 && !/Night/.test(await phaseOf(guests[0])); k++) { await host.click('button:has-text("Skip to the next phase")').catch(() => {}); await sleep(1500); }
  assert(/Night/.test(await phaseOf(guests[0])), 'the game master moves the game on to the night');
  // a guest makes a choice; the folded list on the big screen counts it without naming it
  const g = guests[0];
  const cards = g.locator('section .card-player.selectable');
  if (await cards.count()) await cards.first().click({ force: true });
  await sleep(1200);
  const folded = await host.locator('text=/choices made so far/').textContent();
  assert(/\d+ choices made so far/.test(folded), 'tonight’s choices stay folded on the big screen: ' + folded);
  if (shots) await host.screenshot({ path: shots + '/gm-night.png', fullPage: true });
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) {
  failed = true;
  console.error(e);
  if (shots) for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: `${shots}/gm-fail-${i}.png` }).catch(() => {});
} finally {
  await b.close();
  web.close();
  peerSrv.kill();
}
console.log(failed ? 'GM FAILED' : 'GM OK');
process.exit(failed ? 1 : 0);
