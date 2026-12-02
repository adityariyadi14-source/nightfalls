import { useSyncExternalStore } from 'react';
import { FIREBASE_CONFIG } from './firebaseConfig';
import { getPrefs, onPrefs, setPrefs } from './prefs';
import { START_COINS, syncProfile } from './cosmetics';

/* Google / email accounts and a cloud save, on Firebase. The SDK is only downloaded when the
   player opens the account screen or is already signed in, so the game itself stays light. */

const V = '10.12.2';
const CDN = `https://www.gstatic.com/firebasejs/${V}`;

export const cloudEnabled = !!FIREBASE_CONFIG;

type Fb = {
  auth: any; db: any;
  A: any; F: any;
};
let fb: Promise<Fb> | null = null;
/** The SDK once it has finished loading: lets the Google button open its popup in the same tap
    (Safari on iPhone/iPad blocks popups that open after any waiting). */
let ready: Fb | null = null;
let user: { uid: string; email: string | null; name: string | null } | null = null;
let state: 'idle' | 'loading' | 'ready' = 'idle';
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());

export function useCloud() {
  useSyncExternalStore(
    (l) => { subs.add(l); return () => subs.delete(l); },
    () => (user ? `${state}:${user.uid}` : state)
  );
  return { user, state };
}

function load(): Promise<Fb> {
  if (!FIREBASE_CONFIG) return Promise.reject(new Error('Login is not set up yet.'));
  if (fb) return fb;
  state = 'loading';
  emit();
  fb = (async () => {
    const [app, A, F] = await Promise.all([
      import(/* @vite-ignore */ `${CDN}/firebase-app.js`),
      import(/* @vite-ignore */ `${CDN}/firebase-auth.js`),
      import(/* @vite-ignore */ `${CDN}/firebase-firestore.js`)
    ]);
    const a = app.initializeApp(FIREBASE_CONFIG);
    const auth = A.getAuth(a);
    const db = F.getFirestore(a);
    await A.setPersistence(auth, A.browserLocalPersistence).catch(() => {});
    A.getRedirectResult(auth).catch(() => {});
    A.onAuthStateChanged(auth, (u: any) => {
      user = u ? { uid: u.uid, email: u.email, name: u.displayName } : null;
      state = 'ready';
      if (u) {
        setPrefs({ cloudUid: u.uid, cloudEmail: u.email ?? undefined });
        void pullCloud();
      } else setPrefs({ cloudUid: undefined, cloudEmail: undefined });
      emit();
    });
    ready = { auth, db, A, F };
    return ready;
  })();
  fb.catch(() => { fb = null; state = 'idle'; emit(); });
  return fb;
}

/** Start downloading the login SDK early (on the account screen) so buttons respond instantly. */
export function preloadCloud() {
  if (!cloudEnabled) return;
  load().catch(() => {});
}


/** If this device was signed in before, reconnect quietly in the background. */
export function bootCloud() {
  if (cloudEnabled && getPrefs().cloudUid) load().catch(() => {});
}

// -------------------------------------------------------------- sign in/out
const nice = (e: any): Error => {
  const c = String(e?.code ?? '');
  const map: Record<string, string> = {
    'auth/invalid-email': 'That email address is not valid.',
    'auth/missing-password': 'Type a password.',
    'auth/weak-password': 'The password needs at least 6 characters.',
    'auth/email-already-in-use': 'This email already has an account. Sign in instead.',
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/user-not-found': 'No account with this email. Create one first.',
    'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
    'auth/popup-closed-by-user': 'Sign-in was cancelled.',
    'auth/unauthorized-domain': 'This website is not allowed to sign in yet (add it in Firebase → Authentication → Settings → Authorized domains).',
    'auth/network-request-failed': 'No connection. Check your internet.'
  };
  return new Error(map[c] ?? e?.message ?? 'Something went wrong.');
};

export async function signInGoogle() {
  // No await before the popup when the SDK is ready, or Safari treats it as an unwanted popup.
  const { auth, A } = ready ?? (await load());
  const provider = new A.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await A.signInWithPopup(auth, provider);
  } catch (e: any) {
    const c = String(e?.code);
    // A redirect sign-in does not survive Safari's cross-site storage rules on a custom domain,
    // so only fall back to it where popups cannot work at all.
    if (c.includes('operation-not-supported')) return A.signInWithRedirect(auth, provider);
    if (c.includes('popup-blocked')) throw new Error('The sign-in window was blocked. Tap the Google button again.');
    throw nice(e);
  }
}

export async function signUpEmail(email: string, password: string) {
  const { auth, A } = await load();
  try {
    const cred = await A.createUserWithEmailAndPassword(auth, email.trim(), password);
    await A.updateProfile(cred.user, { displayName: getPrefs().name }).catch(() => {});
  } catch (e) { throw nice(e); }
}

export async function signInEmail(email: string, password: string) {
  const { auth, A } = await load();
  try { await A.signInWithEmailAndPassword(auth, email.trim(), password); } catch (e) { throw nice(e); }
}

export async function resetPassword(email: string) {
  const { auth, A } = await load();
  try { await A.sendPasswordResetEmail(auth, email.trim()); } catch (e) { throw nice(e); }
}

export async function signOutCloud() {
  const { auth, A } = await load();
  await A.signOut(auth);
}

// ------------------------------------------------------------- cloud save
const SAVED = ['name', 'avatar', 'coins', 'owned', 'frame', 'cases', 'stellas', 'cardSkin', 'polaroid', 'moonShards', 'lupShards', 'duskShards', 'inkShards', 'lampShards', 'ccSkin', 'skSkin', 'caseSkin', 'casino', 'deepcover', 'lunaSkin', 'lunaShards', 'bannerPity', 'pity', 'pulls', 'lastDaily', 'paidGames', 'fates', 'shards', 'levels', 'firstTenUsed', 'mythicPity', 'mythicPityStd', 'mythicGuaranteed', 'stdFates', 'cons', 'stats', 'daily', 'streak', 'achClaimed'] as const;
let pulling = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let last = '';

function snapshot() {
  const p = getPrefs() as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of SAVED) if (p[k] !== undefined) out[k] = p[k];
  return out;
}

/** First sign-in on a device: merge what is here with what is in the account. */
async function pullCloud() {
  const { db, F } = await load();
  if (!user) return;
  pulling = true;
  try {
    const ref = F.doc(db, 'users', user.uid);
    const snap = await F.getDoc(ref);
    const p = getPrefs();
    if (snap.exists()) {
      const c = snap.data() as Record<string, any>;
      const owned = Array.from(new Set([...(c.owned ?? []), ...(p.owned ?? [])]));
      const paid = Array.from(new Set([...(c.paidGames ?? []), ...(p.paidGames ?? [])])).slice(-60);
      setPrefs({
        name: c.name ?? p.name,
        avatar: c.avatar ?? p.avatar,
        coins: Math.max(c.coins ?? 0, p.coins ?? START_COINS),
        owned,
        frame: c.frame ?? p.frame,
        cardSkin: c.cardSkin ?? p.cardSkin,
        cases: { story: { ...(c.cases?.story ?? {}), ...Object.fromEntries(Object.entries(p.cases?.story ?? {}).map(([k, v]) => [k, Math.max(v, c.cases?.story?.[k] ?? 0)])) }, daily: { ...(c.cases?.daily ?? {}), ...(p.cases?.daily ?? {}) } },
        stellas: Object.fromEntries([...new Set([...Object.keys(c.stellas ?? {}), ...Object.keys(p.stellas ?? {})])].map((k) => [k, Math.max(c.stellas?.[k] ?? 0, p.stellas?.[k] ?? 0)])),
        moonShards: Math.max(c.moonShards ?? 0, p.moonShards ?? 0),
        lupShards: Math.max(c.lupShards ?? 0, p.lupShards ?? 0),
        duskShards: Math.max(c.duskShards ?? 0, p.duskShards ?? 0),
        inkShards: Math.max(c.inkShards ?? 0, p.inkShards ?? 0),
        lampShards: Math.max(c.lampShards ?? 0, p.lampShards ?? 0),
        ccSkin: c.ccSkin ?? p.ccSkin,
        lunaSkin: c.lunaSkin ?? p.lunaSkin,
        lunaShards: Math.max(c.lunaShards ?? 0, p.lunaShards ?? 0),
        skSkin: c.skSkin ?? p.skSkin,
        caseSkin: c.caseSkin ?? p.caseSkin,
        deepcover: { daily: { ...(c.deepcover?.daily ?? {}), ...(p.deepcover?.daily ?? {}) }, best: Math.max(c.deepcover?.best ?? 0, p.deepcover?.best ?? 0), ascent: Object.fromEntries([...new Set([...Object.keys(c.deepcover?.ascent ?? {}), ...Object.keys(p.deepcover?.ascent ?? {})])].map((k) => [k, Math.max(c.deepcover?.ascent?.[k] ?? 0, p.deepcover?.ascent?.[k] ?? 0)])) },
        casino: (c.casino?.best ?? 0) >= (p.casino?.best ?? 0) ? c.casino ?? p.casino : p.casino,
        bannerPity: { ...(p.bannerPity ?? {}), ...(c.bannerPity ?? {}) },
        polaroid: c.polaroid ?? p.polaroid,
        pity: Math.max(c.pity ?? 0, p.pity ?? 0),
        pulls: Math.max(c.pulls ?? 0, p.pulls ?? 0),
        lastDaily: [c.lastDaily, p.lastDaily].filter(Boolean).sort().pop(),
        paidGames: paid,
        fates: Math.max(c.fates ?? 0, p.fates ?? 0),
        shards: Math.max(c.shards ?? 0, p.shards ?? 0),
        levels: Object.fromEntries([...new Set([...Object.keys(c.levels ?? {}), ...Object.keys(p.levels ?? {})])].map((k) => [k, Math.max(c.levels?.[k] ?? 1, p.levels?.[k] ?? 1)])),
        firstTenUsed: !!(c.firstTenUsed || p.firstTenUsed),
        mythicPity: Math.max(c.mythicPity ?? 0, p.mythicPity ?? 0),
        mythicPityStd: Math.max(c.mythicPityStd ?? 0, p.mythicPityStd ?? 0),
        mythicGuaranteed: !!(c.mythicGuaranteed || p.mythicGuaranteed),
        stdFates: Math.max(c.stdFates ?? 0, p.stdFates ?? 0),
        // progress: keep whichever side has played more, and every achievement claimed on either
        stats: (Number(c.stats?.games ?? 0) >= Number(p.stats?.games ?? 0) ? c.stats : p.stats) ?? undefined,
        daily: (c.daily?.date ?? '') >= (p.daily?.date ?? '') ? c.daily ?? p.daily : p.daily,
        streak: (c.streak?.last ?? '') >= (p.streak?.last ?? '') ? c.streak ?? p.streak : p.streak,
        achClaimed: Array.from(new Set([...(c.achClaimed ?? []), ...(p.achClaimed ?? [])])),
        cons: Object.fromEntries([...new Set([...Object.keys(c.cons ?? {}), ...Object.keys(p.cons ?? {})])].map((k) => [k, Math.max(c.cons?.[k] ?? 0, p.cons?.[k] ?? 0)])),
        onboarded: true
      });
      syncProfile();
    }
    pulling = false;
    await pushCloud();
  } finally {
    pulling = false;
  }
}

async function pushCloud() {
  if (!user || pulling) return;
  const data = snapshot();
  const key = JSON.stringify(data);
  if (key === last) return;
  last = key;
  const { db, F } = await load();
  await F.setDoc(F.doc(db, 'users', user.uid), { ...data, email: user.email ?? null, updatedAt: F.serverTimestamp() }, { merge: true }).catch(() => { last = ''; });
}

onPrefs(() => {
  if (!user || pulling) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void pushCloud(), 1200);
});
