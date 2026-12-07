import { useSyncExternalStore } from 'react';
import { FIREBASE_CONFIG } from './firebaseConfig';
import { getPrefs, onPrefs, setPrefs, prefsStored } from './prefs';
import { syncProfile } from './cosmetics';
import { blankSave, mergeSave, pickSave, sameSave, type Save } from './cloudMerge';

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
      const before = getPrefs().cloudUid;
      user = u ? { uid: u.uid, email: u.email, name: u.displayName } : null;
      state = 'ready';
      stopListening();
      if (u) {
        if (!before) saveGuest(); // a guest signing in: keep their own progress aside
        else if (before !== u.uid) applySave(blankSave(guestSave())); // another account was on this device: none of it carries over
        setPrefs({ cloudUid: u.uid, cloudEmail: u.email ?? undefined });
        void syncCloud().then(listen);
      } else if (before) {
        // signed out: the account's progress stays in the account; this device goes back to its guest
        clearBase();
        applySave(blankSave(guestSave()));
        setPrefs({ cloudUid: undefined, cloudEmail: undefined });
      }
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
  // the sign-in listener normally does this; make sure this device is a guest again even if it did not run
  if (getPrefs().cloudUid) {
    stopListening();
    user = null;
    clearBase();
    applySave(blankSave(guestSave()));
    setPrefs({ cloudUid: undefined, cloudEmail: undefined });
    emit();
  }
}

// ------------------------------------------------------------- cloud save
// The account is the real save; each device keeps the last version it saw (the base) and sends
// only what changed since then (see cloudMerge.ts). Writes go through a transaction with a
// revision number, and a live listener brings every other signed-in device up to date at once.
const BASE_KEY = 'nightfall.cloud.base.v1';
const GUEST_KEY = 'nightfall.guest.save.v1';
type Base = { uid: string; rev: number; data: Save };
let applying = false;
let syncing: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let unlisten: (() => void) | null = null;

const readJson = <T,>(key: string): T | null => { try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : null; } catch { return null; } };
const writeJson = (key: string, v: unknown) => { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage blocked */ } };
const loadBase = (uid: string) => { const b = readJson<Base>(BASE_KEY); return b && b.uid === uid ? b : null; };
const saveBase = (b: Base) => writeJson(BASE_KEY, b);
const clearBase = () => writeJson(BASE_KEY, null);
/** The guest's own progress on this device, put aside while an account is signed in. */
function saveGuest() { writeJson(GUEST_KEY, pickSave(getPrefs() as unknown as Record<string, unknown>)); }
function guestSave(): Save { const g = readJson<Save>(GUEST_KEY); return g ? { ...g } : { name: getPrefs().name, avatar: getPrefs().avatar }; }

/** Writes a save into the prefs without that write being sent back to the cloud. */
function applySave(data: Save) {
  const d = { ...data };
  if (d.name === undefined) delete d.name; // a save never takes away the name or the portrait
  if (d.avatar === undefined) delete d.avatar;
  applying = true;
  try { setPrefs({ ...(d as object), onboarded: true } as never); syncProfile(); } finally { applying = false; }
}

/** Brings this device and the account together: the device's changes on top of the cloud. */
function syncCloud(): Promise<void> {
  if (syncing) { again = true; return syncing; }
  // this device could not save its own progress (storage full): do not send a half-saved state to the account
  if (!prefsStored()) return Promise.resolve();
  syncing = (async () => {
    const { db, F } = await load();
    const u = user;
    if (!u) return;
    const ref = F.doc(db, 'users', u.uid);
    const local = pickSave(getPrefs() as unknown as Record<string, unknown>);
    const base = loadBase(u.uid);
    let result: Base | null = null;
    let fresh = false;
    await F.runTransaction(db, async (tx: any) => {
      const snap = await tx.get(ref);
      const cloud: Save | null = snap.exists() ? pickSave(snap.data()) : null;
      const rev = snap.exists() ? Number(snap.data().rev ?? 0) : 0;
      let data: Save;
      let write = true;
      fresh = false;
      if (!cloud) {
        // a brand-new account: it starts with what this device has, and the guest's progress moves into it
        data = local;
        fresh = true;
      } else if (!base) {
        // first time this account is on this device: the account wins, nothing here is added to it
        data = cloud;
        write = false;
      } else if (rev === base.rev && sameSave(cloud, base.data)) {
        // nothing changed in the cloud since this device last saw it (merged all the same, so an old copy of the
        // save on this device can never take constellations, stars or skins away from the account)
        data = mergeSave(base.data, local, cloud);
        write = !sameSave(data, cloud);
      } else {
        // the cloud changed: another device, or an edit made by hand in the Firebase console (which does not
        // touch `rev`). Its changes go under this device's, so neither is lost.
        data = mergeSave(base.data, local, cloud);
        write = !sameSave(data, cloud);
      }
      const nextRev = write ? rev + 1 : rev;
      if (write) tx.set(ref, { ...data, rev: nextRev, email: u.email ?? null, updatedAt: F.serverTimestamp() }, { merge: true });
      result = { uid: u.uid, rev: nextRev, data };
    }).catch(() => { result = null; });
    if (!result || user?.uid !== u.uid) return;
    const r = result as Base;
    if (fresh) writeJson(GUEST_KEY, null);
    saveBase(r);
    // anything played while this sync was on its way is kept on top of the result, for the next sync to send
    const now = pickSave(getPrefs() as unknown as Record<string, unknown>);
    if (sameSave(now, local)) applySave(blankSave(r.data));
    else { applySave(blankSave(mergeSave(local, now, r.data))); again = true; }
  })().finally(() => {
    syncing = null;
    if (again) { again = false; void syncCloud(); }
  });
  return syncing;
}

/** Hear about changes made on the account's other devices right away. */
async function listen() {
  const { db, F } = await load();
  const u = user;
  if (!u || unlisten) return;
  unlisten = F.onSnapshot(F.doc(db, 'users', u.uid), (snap: any) => {
    if (snap.metadata?.hasPendingWrites || !snap.exists()) return;
    const rev = Number(snap.data().rev ?? 0);
    const base = loadBase(u.uid);
    // a newer revision from another device, or the same revision edited by hand in the console
    if (!base || rev > base.rev || !sameSave(pickSave(snap.data()), base.data)) void syncCloud();
  }, () => {});
}
function stopListening() { if (unlisten) { unlisten(); unlisten = null; } }

onPrefs(() => {
  if (!user || applying) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void syncCloud(), 1200);
});
// coming back to a tab or a phone: catch up first
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && user) void syncCloud(); });
