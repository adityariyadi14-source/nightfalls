// Friends through the server: two phones on a fake Firebase (with the security rules acted out), and no
// phone-to-phone link at all. A friend is found and added by code while they are offline, gets the request
// when they come back, and likes arrive the same way. Codes nobody owns are refused, and nobody can write
// someone else's profile.
import http from 'node:http'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let pw;
try { pw = req('playwright'); } catch { pw = req(process.env.PLAYWRIGHT_PATH ?? '/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9095;
const html = fs.readFileSync('docs/index.html');

// ---- the fake Firestore, with the rules from FIREBASE-RULES.md acted out
const store = new Map(); // path -> data
let seq = 0;
const claimOf = (fid, uid) => store.has(`fclaims/${fid}_${uid}`);
function rule(op, path, data, uid) {
  const p = path.split('/');
  if (!uid) return false;
  if (p[0] === 'codes') return op === 'read';
  if (p[0] === 'fkeys') return op === 'create' && typeof data?.secret === 'string' && data.secret.length >= 16;
  if (p[0] === 'fclaims') return op === 'create' && p[1] === `${data.fid}_${uid}` && store.get(`fkeys/${data.fid}`)?.secret === data.secret;
  if (p[0] === 'profiles') return op === 'read' || ((op === 'create' || op === 'update') && claimOf(p[1], uid) && data.fid === p[1]);
  if (p[0] === 'inbox') {
    if (op === 'read' || op === 'list' || op === 'delete') return claimOf(p[1], uid);
    if (op === 'create') return claimOf(data.from, uid) && ['request', 'like', 'unlike', 'follow', 'unfollow', 'invite'].includes(data.kind);
  }
  return false;
}
const srv = http.createServer((q, r) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'content-type': 'application/json' };
  if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end(); }
  if (q.url === '/op') {
    let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
      const { op, path, data, uid, merge } = JSON.parse(b);
      const send = (code, v) => { r.writeHead(code, cors); r.end(JSON.stringify(v ?? {})); };
      if (op === 'get') return rule('read', path, null, uid) ? send(200, { data: store.get(path) ?? null }) : send(403);
      if (op === 'list') {
        if (!rule('list', path + '/x', null, uid)) return send(403);
        const out = [...store.entries()].filter(([k]) => k.startsWith(path + '/') && k.split('/').length === path.split('/').length + 1).map(([k, v]) => ({ path: k, data: v }));
        return send(200, { docs: out });
      }
      if (op === 'set') {
        const exists = store.has(path);
        if (!rule(exists ? 'update' : 'create', path, data, uid)) return send(403);
        store.set(path, merge && exists ? { ...store.get(path), ...data } : data); return send(200);
      }
      if (op === 'add') { const p = `${path}/a${++seq}`; if (!rule('create', p, data, uid)) return send(403); store.set(p, data); return send(200, { path: p }); }
      if (op === 'del') { if (!rule('delete', path, null, uid)) return send(403); store.delete(path); return send(200); }
      send(400);
    });
    return;
  }
  const f = (q.url || '').split(/[?#]/)[0];
  if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); }
  r.writeHead(200, { 'content-type': 'text/html' }); r.end(html);
}).listen(PORT);

const B = `http://localhost:${PORT}`;
const FAKE = {
  'firebase-app.js': `const apps={};export function initializeApp(c,n='[DEFAULT]'){return apps[n]=apps[n]||{c,n};} export function getApp(n='[DEFAULT]'){if(!apps[n])throw new Error('no app');return apps[n];}`,
  'firebase-auth.js': `let uid=localStorage.getItem('fake.anon')||('u'+Math.random().toString(36).slice(2,10));localStorage.setItem('fake.anon',uid);window.__uid=uid;
export function getAuth(){return {currentUser:null};} export async function signInAnonymously(){return {user:{uid}};}
export const browserLocalPersistence={}; export async function setPersistence(){} export async function getRedirectResult(){return null;} export function onAuthStateChanged(a,cb){setTimeout(()=>cb(null),0);return ()=>{};}`,
  'firebase-firestore.js': `const op=async(o)=>{const r=await fetch('${B}/op',{method:'POST',body:JSON.stringify({...o,uid:window.__uid})});if(r.status!==200)throw Object.assign(new Error('permission-denied'),{code:'permission-denied'});return r.json();};
export function getFirestore(){return {};} export function doc(db,...p){return {path:p.join('/')};} export function collection(db,...p){return {path:p.join('/')};}
export function query(c){return c;} export function limit(){return null;} export function serverTimestamp(){return {toMillis:()=>Date.now()};}
export async function getDoc(ref){const j=await op({op:'get',path:ref.path});return {exists:()=>!!j.data,data:()=>j.data};}
export async function getDocs(q){const j=await op({op:'list',path:q.path});return {docs:j.docs};}
export async function setDoc(ref,data,o){await op({op:'set',path:ref.path,data:JSON.parse(JSON.stringify(data)),merge:!!(o&&o.merge)});}
export async function addDoc(c,data){return op({op:'add',path:c.path,data:JSON.parse(JSON.stringify(data))});}
export async function deleteDoc(ref){await op({op:'del',path:ref.path});}
export function onSnapshot(c,cb,err){const seen=new Set();const tick=async()=>{try{const j=await op({op:'list',path:c.path});const ch=j.docs.filter((d)=>!seen.has(d.path)).map((d)=>{seen.add(d.path);return {type:'added',doc:{ref:{path:d.path},data:()=>d.data}};});if(ch.length)cb({docChanges:()=>ch});}catch(e){err&&err(e);}};tick();const id=setInterval(tick,500);return ()=>clearInterval(id);}`
};

const b = await chromium.launch();
let failed = false;
const assert = (c, m) => { console.log(c ? 'ok -' : 'FAIL -', m); if (!c) failed = true; };
const errs = [];
async function phone(name, i) {
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  await ctx.addInitScript((s) => localStorage.setItem('nightfall.roomServer', s), process.env.ROOM_SERVER ?? 'off'); // rooms: peer-to-peer unless ROOM_SERVER points at a room server
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: FAKE[route.request().url().split('/').pop()] }));
  await ctx.addInitScript(([n, i]) => {
    sessionStorage.setItem('nightfall.intro.session', '1');
    // no phone-to-phone link: everything has to go through the server
    localStorage.setItem('nightfall.peerServer', JSON.stringify({ host: '127.0.0.1', port: 1, path: '/nf', secure: false, config: { iceServers: [] } }));
    if (!localStorage.getItem('nightfall.prefs.v1')) localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: i * 5, sfx: false, music: false, lang: 'en', localId: 'so' + i + 'abcdefgh', friendId: 'social' + i + 'abc', friendSecret: 'secret-of-player-' + i + '-xyz', photoPixel: true, onboarded: true, introSeen: true, look: 'modern' }));
  }, [name, i]);
  return ctx;
}
const prefs = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')));
try {
  const ctxA = await phone('Ava', 0), ctxB = await phone('Ben', 1);
  // Ava opens the game once (her profile goes up), then closes it
  let A = await ctxA.newPage(); A.on('pageerror', (e) => errs.push('A: ' + e.message));
  await A.goto(B + '/#friends'); await sleep(5000);
  assert(store.get('profiles/social0abc')?.name === 'Ava', 'Ava’s profile is on the server');
  assert(!JSON.stringify(store.get('profiles/social0abc')).includes('secret-of'), 'the secret is not in the public profile');
  await A.close();

  // Ben adds her by code while she is offline
  const Bp = await ctxB.newPage(); Bp.on('pageerror', (e) => errs.push('B: ' + e.message));
  await Bp.goto(B + '/#friends'); await sleep(4500);
  await Bp.fill('input[placeholder]', 'nosuch12345'); await Bp.click('[data-add-code]'); await sleep(3000);
  assert(!((await prefs(Bp)).friends ?? []).length, 'a code nobody owns is refused');
  await Bp.fill('input[placeholder]', 'social0abc'); await Bp.click('[data-add-code]'); await sleep(3000);
  const bs = (await prefs(Bp)).sentRequests ?? [];
  assert(bs.length === 1 && bs[0].name === 'Ava' && !((await prefs(Bp)).friends ?? []).length, 'Ben sent Ava a request by code while she was offline: ' + JSON.stringify(bs.map((f) => f.name)));
  assert([...store.keys()].some((k) => k.startsWith('inbox/social0abc/items/')), 'the request waits in Ava’s inbox');

  // nobody can write Ava's profile: Ben tries
  const denied = await Bp.evaluate(async () => (await fetch('/op', { method: 'POST', body: JSON.stringify({ op: 'set', path: 'profiles/social0abc', data: { fid: 'social0abc', name: 'hacked' }, uid: window.__uid }) })).status);
  assert(denied === 403 && store.get('profiles/social0abc').name === 'Ava', 'Ben cannot write Ava’s profile');
  // nor read her inbox
  const peek = await Bp.evaluate(async () => (await fetch('/op', { method: 'POST', body: JSON.stringify({ op: 'list', path: 'inbox/social0abc/items', uid: window.__uid }) })).status);
  assert(peek === 403, 'Ben cannot read Ava’s inbox');

  // Ava comes back: the request pops up, and the like is counted
  A = await ctxA.newPage(); A.on('pageerror', (e) => errs.push('A: ' + e.message));
  await A.goto(B + '/#friends');
  await A.waitForSelector('[data-friend-request]', { timeout: 12000 });
  await A.screenshot({ path: '/tmp/nf-shots/social-request.png' }).catch(() => {});
  await A.click('[data-accept-request]'); await sleep(1500);
  const ap = await prefs(A);
  assert((ap.friends ?? []).some((f) => f.fid === 'social1abc' && f.name === 'Ben'), 'Ava accepted Ben');
  await sleep(3000);
  assert(((await prefs(Bp)).friends ?? []).some((f) => f.fid === 'social0abc' && f.name === 'Ava'), 'Ben has Ava as a friend too, through the server');
  // and Ben likes her profile
  await Bp.goto(B + '/#friends'); await sleep(2500);
  await Bp.locator('[data-friend="social0abc"] button').first().click(); await sleep(800);
  await Bp.click('[data-friend-view]'); await sleep(2500);
  await Bp.click('[data-like]'); await sleep(4000);
  assert(((await prefs(A)).social?.likers ?? []).includes('social1abc'), 'Ben’s like reached Ava');
  await sleep(2000);
  assert(![...store.keys()].some((k) => k.startsWith('inbox/social0abc/items/')), 'Ava’s inbox is emptied once read');
  // Ben sees Ava online now
  await Bp.goto(B + '/#friends'); await sleep(5000);
  const row = await Bp.locator('[data-friend="social0abc"]').textContent();
  assert(/online|In a|room/i.test(row ?? '') && !/offline/i.test(row ?? ''), 'Ben sees Ava online: ' + row);
  // a redeem code made in the console
  store.set('codes/NATAL2026', { stardust: 500, enh: 2, label: 'Merry Christmas' });
  const before = (await prefs(Bp)).coins ?? 1000;
  await Bp.goto(B + '/#rewards'); await sleep(1500);
  await Bp.fill('[data-redeem-input]', 'natal2026'); await Bp.click('[data-redeem] button[type=submit]'); await sleep(2500);
  const after = await prefs(Bp);
  assert((after.coins ?? 0) === before + 500 && after.redeemed?.includes('NATAL2026'), 'a redeem code pays once: ' + before + ' -> ' + after.coins);
  await Bp.keyboard.press('Escape'); await Bp.mouse.click(5, 5); await sleep(400);
  await Bp.fill('[data-redeem-input]', 'NATAL2026'); await Bp.click('[data-redeem] button[type=submit]'); await sleep(2000);
  assert(((await prefs(Bp)).coins ?? 0) === before + 500, 'and not twice');
  assert(errs.length === 0, 'no page errors ' + JSON.stringify(errs));
} catch (e) { failed = true; console.error(e); }
await b.close(); srv.close();
console.log(failed ? 'SOCIAL FAILED' : 'SOCIAL OK');
process.exit(failed ? 1 : 0);
