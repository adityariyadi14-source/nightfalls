import { FIREBASE_CONFIG } from './firebaseConfig';

/* ============================================================ friends through Firebase
 * Every player has a public profile at profiles/{friend code} (look, numbers, flex, when last seen) and an
 * inbox at inbox/{friend code}/items for friend requests, likes, follows and invites. So friends can be
 * found, added, liked and invited while they are offline, and see each other online without a direct link.
 *
 * Who may write a profile or read an inbox: whoever proves the code's secret. The first device of a code
 * stores the secret in fkeys/{code} (nobody can read it back); every device then files a claim
 * fclaims/{code}_{its uid} carrying the same secret, which the rules accept only if it matches. Devices sign
 * in anonymously on a second Firebase app, so this never touches the player's own account sign-in.
 * If anything here fails (rules not set up yet, no network), the friends code falls back to phone-to-phone. */

const V = '10.12.2';
const CDN = `https://www.gstatic.com/firebasejs/${V}`;
export const ONLINE_MS = 300000;

type Fs = { db: any; F: any; uid: string };
let boot: Promise<Fs | null> | null = null;
let claimed: { fid: string; ok: boolean } | null = null;

function connect(): Promise<Fs | null> {
  if (!FIREBASE_CONFIG || typeof window === 'undefined') return Promise.resolve(null);
  if (boot) return boot;
  boot = (async () => {
    try {
      const [app, A, F] = await Promise.all([
        import(/* @vite-ignore */ `${CDN}/firebase-app.js`),
        import(/* @vite-ignore */ `${CDN}/firebase-auth.js`),
        import(/* @vite-ignore */ `${CDN}/firebase-firestore.js`)
      ]);
      let a: any;
      try { a = app.getApp('social'); } catch { a = app.initializeApp(FIREBASE_CONFIG, 'social'); }
      const auth = A.getAuth(a);
      const u = auth.currentUser ?? (await A.signInAnonymously(auth)).user;
      if (!u?.uid) return null;
      return { db: F.getFirestore(a), F, uid: u.uid };
    } catch { return null; }
  })();
  boot.then((x) => { if (!x) setTimeout(() => { boot = null; }, 60000); });
  return boot;
}

/** Prove this device holds the code (once per code). False when the rules are not set up or the secret differs. */
async function claim(fid: string, secret: string): Promise<Fs | null> {
  const c = await connect();
  if (!c) return null;
  // a claim that worked is remembered; one that failed (rules not set up yet, a bad moment) is tried again
  if (claimed?.fid === fid && claimed.ok) return c;
  const { db, F, uid } = c;
  // the first device of this code stores its secret; later ones are refused, which is fine
  await F.setDoc(F.doc(db, 'fkeys', fid), { secret }).catch(() => {});
  await F.setDoc(F.doc(db, 'fclaims', `${fid}_${uid}`), { fid, secret }).catch(() => {});
  // the claim worked if this device may now read its own inbox
  const ok = await F.getDocs(F.query(F.collection(db, 'inbox', fid, 'items'), F.limit(1))).then(() => true, () => false);
  claimed = ok ? { fid, ok } : null;
  return ok ? c : null;
}

export type Profile = Record<string, unknown> & { fid: string; seenMs?: number };

/** Put my public profile up (and say I am online now). */
export async function publishProfile(fid: string, secret: string, data: Record<string, unknown>): Promise<boolean> {
  const c = await claim(fid, secret);
  if (!c) return false;
  const { db, F } = c;
  return F.setDoc(F.doc(db, 'profiles', fid), { ...data, fid, seenMs: Date.now(), seen: F.serverTimestamp() }, { merge: true }).then(() => true, () => false);
}

/** Someone's public profile, or null (no such code, or Firebase not reachable). undefined: could not ask. */
export async function getProfile(fid: string): Promise<Profile | null | undefined> {
  const c = await connect();
  if (!c) return undefined;
  const { db, F } = c;
  try {
    const s = await F.getDoc(F.doc(db, 'profiles', fid));
    if (!s.exists()) return null;
    const d = s.data();
    const seen = typeof d.seen?.toMillis === 'function' ? d.seen.toMillis() : Number(d.seenMs) || 0;
    return { ...d, fid, seenMs: seen };
  } catch { return undefined; }
}

export type InboxItem = { kind: 'request' | 'like' | 'unlike' | 'follow' | 'unfollow' | 'invite'; from: string; look?: Record<string, unknown>; code?: string | null; game?: string | null };
/** Leave something in a player's inbox (they get it now, or when they next open the game). */
export async function sendInbox(myFid: string, secret: string, to: string, item: Omit<InboxItem, 'from'>): Promise<boolean> {
  const c = await claim(myFid, secret);
  if (!c) return false;
  const { db, F } = c;
  return F.addDoc(F.collection(db, 'inbox', to, 'items'), { ...item, from: myFid, at: F.serverTimestamp() }).then(() => true, () => false);
}

/** Hear my inbox: each item is handed over once, then removed. */
let unlisten: (() => void) | null = null;
export async function listenInbox(fid: string, secret: string, onItem: (i: InboxItem) => void): Promise<boolean> {
  const c = await claim(fid, secret);
  if (!c) return false;
  const { db, F } = c;
  if (unlisten) { unlisten(); unlisten = null; }
  unlisten = F.onSnapshot(F.collection(db, 'inbox', fid, 'items'), (snap: any) => {
    snap.docChanges().forEach((ch: any) => {
      if (ch.type !== 'added') return;
      const d = ch.doc.data();
      if (d && typeof d.from === 'string' && typeof d.kind === 'string') onItem(d as InboxItem);
      F.deleteDoc(ch.doc.ref).catch(() => {});
    });
  }, () => {});
  return true;
}
export function stopInbox() { if (unlisten) { unlisten(); unlisten = null; } claimed = null; }

/** A redeem code the owner made in the console (codes/{CODE}), or null when there is no such code; undefined: could not ask. */
export async function getCode(code: string): Promise<Record<string, unknown> | null | undefined> {
  const c = await connect();
  if (!c) return undefined;
  const { db, F } = c;
  try { const s = await F.getDoc(F.doc(db, 'codes', code)); return s.exists() ? s.data() : null; } catch { return undefined; }
}
