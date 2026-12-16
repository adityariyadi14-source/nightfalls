// Casino Heist: every table plays a round, the purse moves, and a cracked vault pays out.
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const PORT = 9062;
const html = fs.readFileSync('docs/index.html');
const web = http.createServer((q, r) => { const f = (q.url || '').split(/[?#]/)[0]; if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(PORT);
const BASE = `http://localhost:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const assert = (c, m) => { if (!c) { console.error('ASSERT FAIL:', m); failed = true; throw new Error(m); } else console.log('ok -', m); };
const shots = process.env.SHOTS;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 420, height: 880 } });
await ctx.addInitScript(() => {
  if (sessionStorage.seeded) return;
  sessionStorage.seeded = 1;
  localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: 'Det', avatar: 1, theme: 'blood', sfx: false, music: false, volume: 0.5, lang: 'en', localId: 'casinoabcdef', photoPixel: true, onboarded: true, introSeen: true, coins: 1000 }));
});
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
const purse = () => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')).casino ?? null);
const prefs = () => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')));
try {
  await p.goto(BASE);
  await p.click('[data-game="casino"]');
  await p.waitForSelector('text=The Lucky Lamp');
  assert((await purse())?.chips === 1000, 'a fresh purse of 1000 chips');
  assert(await p.isDisabled('button:has-text("The Vault")'), 'the vault starts locked');
  if (shots) await p.screenshot({ path: shots + '/casino-floor.png', fullPage: true });

  // blackjack: deal, then stand until the hand is over
  await p.click('button:has-text("Blackjack")');
  await p.click('button:has-text("Deal")');
  await sleep(900);
  if (shots) await p.screenshot({ path: shots + '/casino-blackjack.png', fullPage: true });
  for (let k = 0; k < 3 && await p.isVisible('button:has-text("Stand")'); k++) { await p.click('button:has-text("Stand")'); await sleep(900); }
  await p.waitForSelector('button:has-text("Deal")');
  const afterBj = (await purse()).chips;
  assert(afterBj !== undefined && (await purse()).spins === 1, `a blackjack hand settled (purse ${afterBj})`);
  if (shots) await p.screenshot({ path: shots + '/casino-blackjack-done.png', fullPage: true });

  // roulette: red, spin
  await p.goto(BASE + '#casino-roulette'); await p.reload();
  await p.click('button:has-text("Spin")');
  await sleep(4800);
  assert(await p.isVisible('text=/^\\+\\d+$|No luck/'), 'the wheel lands and pays or not');
  if (shots) await p.screenshot({ path: shots + '/casino-roulette.png', fullPage: true });

  // slots
  await p.goto(BASE + '#casino-slots'); await p.reload();
  await p.getByRole('button', { name: /Pull/ }).last().click();
  await sleep(2600);
  assert(await p.isVisible('text=/^\\+\\d+$|No luck|Stake back/'), 'the reels stop and the line is read');
  if (shots) await p.screenshot({ path: shots + '/casino-slots.png', fullPage: true });

  // dice
  await p.goto(BASE + '#casino-dice'); await p.reload();
  await p.click('button:has-text("Roll")');
  await sleep(1400);
  assert(await p.isVisible('text=/^= \\d+$/'), 'the dice land');
  if (shots) await p.screenshot({ path: shots + '/casino-dice.png', fullPage: true });
  assert((await purse()).spins === 4, 'four rounds played');

  // the vault: fill the heat, read the code from the dial's answer by turning it all the way round
  await p.evaluate(() => { const k = 'nightfall.prefs.v1'; const v = JSON.parse(localStorage.getItem(k)); v.casino.heat = 100; localStorage.setItem(k, JSON.stringify(v)); });
  await p.goto(BASE + '#casino'); await p.reload();
  assert(!(await p.isDisabled('button:has-text("The Vault")')), 'full heat opens the vault');
  await p.click('button:has-text("The Vault")');
  await p.click('button:has-text("Start the heist")');
  const coins0 = (await prefs()).coins;
  const dial = await p.locator('.touch-none.select-none').boundingBox();
  const cx = dial.x + dial.width / 2, cy = dial.y + dial.height / 2;
  if (shots) await p.screenshot({ path: shots + '/casino-vault.png', fullPage: true });
  // sweep the dial number by number; when the tumbler light goes green, rest there until it clicks
  await p.mouse.move(cx, cy - 110); await p.mouse.down();
  for (let n = 0; n < 3 && !(await p.isVisible('text=Vault cracked!')); n++) {
    for (let v = 0; v < 40; v++) {
      const a = (v / 40) * Math.PI * 2 - Math.PI / 2;
      await p.mouse.move(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
      if (await p.locator('[data-near="1"]').count()) { await sleep(900); break; }
    }
  }
  await p.mouse.up();
  await p.waitForSelector('text=Vault cracked!', { timeout: 20000 });
  assert((await prefs()).coins > coins0, 'a cracked vault pays real coins');
  assert((await purse()).heat === 0 && (await purse()).heists === 1, 'the heat resets after the heist');
  if (shots) await p.screenshot({ path: shots + '/casino-won.png', fullPage: true });
  assert(errs.length === 0, 'no page errors ' + errs.join(' | '));
} catch (e) {
  failed = true;
  console.error(e);
  if (shots) await p.screenshot({ path: shots + '/casino-fail.png', fullPage: true }).catch(() => {});
} finally {
  await b.close();
  web.close();
  process.exit(failed ? 1 : 0);
}
