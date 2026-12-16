// Plays a whole practice game (one human vs bots) in a browser, tapping through every screen.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
// the site loads its games as separate files, so it is served over http (a file:// page cannot load them)
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(9161);
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addInitScript(() => localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: 'Me', avatar: 2, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', photoPixel: true, guestId: null, secret: null, localId: 'x', onboarded: true, introSeen: true })));
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:9161/#practice');
await p.click('button:has-text("Chaos")');
await p.click('button:has-text("Start practice")');
const seen = new Set();
const tap = async (sel) => { const l = p.locator(sel).first(); if ((await l.count()) && (await l.isEnabled().catch(() => false))) { await l.click({ force: true, timeout: 2000 }).catch(() => {}); return true; } return false; };
let over = false;
for (let i = 0; i < 500; i++) {
  if (await p.locator('text=Play again').count()) { over = true; break; }
  if (await p.locator('text=pass the device').count()) seen.add('PASS-SCREEN-SHOWN');
  if (await tap('button:has-text("▸▸")')) { await sleep(150); continue; }
  if (await p.locator('text=Tap to continue').count()) { await p.mouse.click(200, 300); await sleep(300); continue; }
  if (await p.locator('button:has-text("Got it")').count()) {
    if (await p.locator('.cursor-pointer').count()) await p.locator('.cursor-pointer').first().click({ force: true }).catch(() => {});
    await sleep(900); await tap('button:has-text("Got it")'); seen.add('reveal'); continue;
  }
  const phase = (await p.locator('header [data-phase]').textContent().catch(() => '')) ?? '';
  if (/Night/.test(phase) && (await p.locator('button:has-text("Done"), button:has-text("Choose or skip"), button:has-text("Finish your task")').count())) {
    seen.add('night');
    const room = p.locator('svg g[role=button]');
    if (await room.count()) await room.nth(i % 7).click({ force: true }).catch(() => {});
    const cards = p.locator('section .card-player.selectable');
    if (await cards.count()) await cards.first().click({ force: true }).catch(() => {});
    await tap('button:has-text("Add to my hand")'); await tap('button:has-text("Stay exposed")'); await tap('button:has-text("Not tonight")');
    const skips = p.locator('button:has-text("Skip tonight"), button:has-text("Decide later"), button:has-text("No lovers"), button:has-text("No bet tonight"), button:has-text("Leave it to fate")');
    for (let k = 0; k < (await skips.count()); k++) await skips.nth(k).click({ force: true }).catch(() => {});
    if (await room.count()) await room.nth(i % 7).click({ force: true }).catch(() => {});
    if (await p.locator('text=Lock every door').count()) for (let k = 0; k < 12 && (await p.locator('button:has-text("open")').count()); k++) await p.locator('button:has-text("open")').first().click({ force: true });
    else if (await p.locator('text=Wipe the window').count()) for (let k = 0; k < 12 && (await p.locator('button[aria-label="foggy"]').count()); k++) await p.locator('button[aria-label="foggy"]').first().click({ force: true });
    else if (await p.locator('text=Sort the case files').count()) for (let n = 1; n <= 6; n++) await p.locator(`button:text-is("${String(n).padStart(2, '0')}")`).click({ force: true });
    else if (await p.locator('text=Enter the safe code').count()) { const code = (await p.locator('.tracking-\\[0\\.4em\\] span').first().textContent()).trim(); for (const d of code) await p.locator(`button.h-11:text-is("${d}")`).click({ force: true }); }
    await sleep(200);
    await tap('button:text-is("Done")');
    continue;
  }
  if (await p.locator('[data-chat-bubble]').count()) seen.add('chat-panel');
  if ((await p.locator('.chat-msg, [data-chat-msg]').count()) || (await p.locator('text=/citizen|suspicious|trust|vote/i').count())) seen.add('maybe-bot-chat');
  if (await p.locator('button:has-text("Guilty")').count()) { seen.add('judge'); await tap('button:has-text("Guilty")'); await tap('button:has-text("Confirm")'); continue; }
  if (await p.locator('button:has-text("Confirm")').count() && /Voting/.test(phase)) {
    seen.add('vote');
    const btn = p.locator('section button:not([disabled]):has(.font-display)').first();
    if (await btn.count()) await btn.click({ force: true }).catch(() => {}); else await tap('button:has-text("Skip vote")');
    await tap('button:has-text("Confirm")'); continue;
  }
  if (await tap('button:has-text("Done, hide it")')) { seen.add('morning'); continue; }
  if (await tap('button:has-text("Start the first night")')) { await sleep(400); continue; }
  if (await tap('button:has-text("See how it ends")')) { await sleep(400); continue; }
  if (await tap('button:has-text("Begin discussion")')) { await sleep(400); continue; }
  if (/Discussion/.test(phase) && !seen.has('waited')) { seen.add('waited'); await sleep(9000); await p.click('[data-chat-bubble]').catch(() => {}); await sleep(500); await p.screenshot({ path: '/tmp/nf-shots/practice-chat.png' }); await p.keyboard.press('Escape'); await sleep(300); }
  if (await tap('button:has-text("Open the vote")')) { await sleep(400); continue; }
  if (await tap('button:has-text("End defense")')) { await sleep(400); continue; }
  if (await tap('button:has-text("Continue")')) { await sleep(400); continue; }
  await sleep(300);
}
const botLines = await p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.local.game.v1') || '{}')?.state?.chat?.filter((c) => c.from !== 'system').length ?? 0);
console.log('seen', [...seen].join(','), 'bot chat lines', botLines, 'errors', errs);
await p.screenshot({ path: '/tmp/nf-shots/practice-end.png' });
if (!over || errs.length || seen.has('PASS-SCREEN-SHOWN') || !botLines) { console.error('PRACTICE FAIL', { over }); process.exit(1); }
console.log('PRACTICE E2E OK');
await b.close(); web.close();
