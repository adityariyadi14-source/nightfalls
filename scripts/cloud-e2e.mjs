// Two "phones" and a fake Firebase: an account switch must not carry coins over,
// and coins spent on one phone must stay spent when the other phone syncs or reloads.
import http from 'node:http'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9093;
const html = fs.readFileSync('/home/user/nightfalls/docs/index.html');
const docs = {};
const srv = http.createServer((q, r) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
  if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end(); }
  const m = q.url.match(/^\/doc\/(.+)$/);
  if (m) {
    if (q.method === 'POST') { let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => { const old = docs[m[1]] ?? {}, nw = JSON.parse(b), merged = { ...old };
      // like Firestore's set(..., { merge: true }): maps are merged key by key, a key left out is kept
      for (const [k, v] of Object.entries(nw)) merged[k] = v && typeof v === 'object' && !Array.isArray(v) && old[k] && typeof old[k] === 'object' && !Array.isArray(old[k]) ? { ...old[k], ...v } : v;
      docs[m[1]] = merged; r.writeHead(200, cors); r.end('{}'); }); return; }
    r.writeHead(200, { ...cors, 'content-type': 'application/json' }); return r.end(JSON.stringify({ data: docs[m[1]] ?? null }));
  }
  const f = (q.url || '').split(/[?#]/)[0];
  if (/^\/nf-[\w.-]+\.js$/.test(f) && fs.existsSync('docs' + f)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync('docs' + f)); }
  r.writeHead(200, { 'content-type': 'text/html' }); r.end(html);
}).listen(PORT);
const FAKE = {
  'firebase-app.js': `export function initializeApp(c){return {c};}`,
  'firebase-auth.js': `const subs=[];const K='fake.auth.user';let cur=null;try{cur=JSON.parse(localStorage.getItem(K));}catch{}
export function getAuth(){return {};} export const browserLocalPersistence={}; export async function setPersistence(){} export async function getRedirectResult(){return null;}
export function onAuthStateChanged(a,cb){subs.push(cb);setTimeout(()=>cb(cur),0);return ()=>{};}
export class GoogleAuthProvider{setCustomParameters(){}}
export async function signInWithPopup(){cur=window.__fakeNext;localStorage.setItem(K,JSON.stringify(cur));subs.forEach((cb)=>cb(cur));return {user:cur};}
export async function signOut(){cur=null;localStorage.removeItem(K);subs.forEach((cb)=>cb(null));}
export async function signInWithRedirect(){} export async function createUserWithEmailAndPassword(){throw new Error('x');} export async function signInWithEmailAndPassword(){throw new Error('x');} export async function sendPasswordResetEmail(){} export async function updateProfile(){}`,
  'firebase-firestore.js': `const B='http://localhost:${PORT}';
export function getFirestore(){return {};} export function doc(d,c,id){return {id};} export function serverTimestamp(){return Date.now();}
const get=async(ref)=>(await fetch(B+'/doc/'+ref.id)).json(); const snap=(j)=>({exists:()=>!!j.data,data:()=>j.data,metadata:{hasPendingWrites:false}});
export async function runTransaction(db,fn){const w=[];await fn({get:async(ref)=>snap(await get(ref)),set:(ref,data)=>w.push([ref,data])});for(const [ref,data] of w) await fetch(B+'/doc/'+ref.id,{method:'POST',body:JSON.stringify(data)});}
export function onSnapshot(ref,cb){let last='';const id=setInterval(async()=>{const j=await get(ref);const k=JSON.stringify(j.data);if(k!==last){last=k;cb(snap(j));}},400);return ()=>clearInterval(id);}
export async function getDoc(ref){return snap(await get(ref));} export async function setDoc(ref,data){await fetch(B+'/doc/'+ref.id,{method:'POST',body:JSON.stringify(data)});}`
};
const b = await chromium.launch();
let failed = false;
const assert = (c, m) => { console.log(c ? 'ok -' : 'FAIL -', m); if (!c) failed = true; };
async function phone(name) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: FAKE[route.request().url().split('/').pop()] }));
  await ctx.addInitScript((n) => { sessionStorage.setItem('nightfall.intro.session', '1'); if (!localStorage.getItem('nightfall.prefs.v1')) localStorage.setItem('nightfall.prefs.v1', JSON.stringify({ name: n, avatar: 1, lang: 'en', onboarded: true, introSeen: true, look: 'modern', localId: n + 'abcdef', photoPixel: true, sfx: false, music: false })); }, name);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log(name, 'pageerror', e.message)); if (process.env.DEBUG) p.on('console', (m) => console.log(name, 'console', m.text().slice(0, 200)));
  return p;
}
const coins = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')).coins ?? 1000);
/** the profile opens on the showcase; the sign-in buttons are on the full page behind Edit */
async function openFullProfile(p) {
  await p.goto(`http://localhost:${PORT}/#profile`); await sleep(1500);
  if (await p.locator('[data-profile-showcase]').count()) { await p.click('[data-edit-profile]'); await sleep(600); }
}
async function signIn(p, uid) {
  await openFullProfile(p);
  await p.evaluate((uid) => { window.__fakeNext = { uid, email: uid + '@test', displayName: uid }; }, uid);
  await p.click('button:has-text("Continue with Google")'); await sleep(2500);
  if (process.env.DEBUG) console.log('after sign-in', await p.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')).cloudUid), JSON.stringify(docs));
}
async function signOut(p) { await openFullProfile(p); await p.click('button:has-text("Sign out")'); await sleep(1500); }
async function buy(p) { await p.goto(`http://localhost:${PORT}/#shop`); await sleep(1500); await p.locator('[data-buy="enhanced-1"]').first().click(); await sleep(2500); }

try {
  // 1. account A gets a different balance from the guest
  const A = await phone('Ana');
  await signIn(A, 'acctA');
  assert((await coins(A)) === 1000, 'a new account starts with the guest progress');
  await buy(A); await buy(A);
  assert((await coins(A)) === 680, 'spent 320 on account A: ' + (await coins(A)));
  assert(docs.acctA?.coins === 680, 'the cloud has 680 too: ' + docs.acctA?.coins);
  // 2. sign out: back to the guest, not account A's coins
  await signOut(A);
  const guest = await coins(A);
  assert(guest === 1000 || guest === undefined, 'signed out shows a fresh guest balance, not 680: ' + guest);
  // 3. a second account must not get account A's coins
  docs.acctB = { coins: 5000, rev: 3, owned: [] };
  await signIn(A, 'acctB');
  assert((await coins(A)) === 5000, 'account B shows its own coins: ' + (await coins(A)));
  assert(docs.acctA.coins === 680, 'account A is untouched');
  // 4. two phones on account B: spending on one cannot be undone by the other
  const P2 = await phone('Ben');
  await signIn(P2, 'acctB');
  assert((await coins(P2)) === 5000, 'phone 2 sees 5000');
  await buy(A);
  await sleep(2500);
  assert(docs.acctB.coins === 4840, 'cloud after spending on phone 1: ' + docs.acctB.coins);
  assert((await coins(P2)) === 4840, 'phone 2 updates live to 4840: ' + (await coins(P2)));
  await P2.reload(); await sleep(3000);
  assert((await coins(P2)) === 4840 && docs.acctB.coins === 4840, 'after reloading phone 2 the coins stay spent: ' + (await coins(P2)) + ' / ' + docs.acctB.coins);
  await A.reload(); await sleep(3000);
  assert((await coins(A)) === 4840, 'phone 1 after reload: ' + (await coins(A)));
  // 5. an edit made by hand in the Firebase console (no new rev) reaches both phones and is not overwritten
  docs.acctB = { ...docs.acctB, coins: 99999, fates: '7', owned: [...(docs.acctB.owned ?? []), 'galaxy'] };
  await sleep(3000);
  assert((await coins(A)) === 99999 && (await coins(P2)) === 99999, 'a console edit shows up live on both phones: ' + (await coins(A)) + ' / ' + (await coins(P2)));
  assert((await A.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')).owned ?? [])).includes('galaxy'), 'an item added in the console is owned');
  assert((await A.evaluate(() => JSON.parse(localStorage.getItem('nightfall.prefs.v1')).fates)) === 7, 'a number typed as text in the console still counts');
  await buy(A); await sleep(2500);
  assert(docs.acctB.coins === 99839 && (await coins(P2)) === 99839, 'spending after the edit keeps it: ' + docs.acctB.coins);
  // the same edit while the app is closed is picked up on the next start
  await P2.close();
  docs.acctB = { ...docs.acctB, coins: 12345 };
  const P3 = await phone('Ben'); await signIn(P3, 'acctB');
  await A.reload(); await sleep(3500);
  assert((await coins(A)) === 12345, 'a console edit made while the app was closed is there on the next start: ' + (await coins(A)));
} catch (e) { failed = true; console.error(e); }
await b.close(); srv.close();
console.log(failed ? 'CLOUD FAILED' : 'CLOUD OK');
process.exit(failed ? 1 : 0);
