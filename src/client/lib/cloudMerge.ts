/* How a device's save and the account's cloud save are put together.
 *
 * Every device remembers the last version it saw in the cloud (the "base"). What changed on the
 * device since then is applied on top of whatever is in the cloud now: coins and shards as a
 * difference (spend 160 here, earn 20 there: both count once), owned skins as a union, everything
 * else from whichever side changed it. So a second phone with an old balance can never put spent
 * coins back, and signing in on a new phone can never copy one account's coins into another. */

export const SAVED = ['name', 'avatar', 'photo', 'photoPixel', 'coins', 'owned', 'frame', 'cases', 'stellas', 'cardSkin', 'polaroid', 'moonShards', 'lupShards', 'duskShards', 'inkShards', 'lampShards', 'lensShards', 'clueSkin', 'bloodShards', 'boardSkin', 'cipher', 'ccSkin', 'skSkin', 'caseSkin', 'casino', 'deepcover', 'lunaSkin', 'lunaShards', 'bannerPity', 'pity', 'pulls', 'lastDaily', 'paidGames', 'fates', 'shards', 'levels', 'firstTenUsed', 'mythicPity', 'mythicPityStd', 'mythicGuaranteed', 'stdFates', 'cons', 'stats', 'daily', 'streak', 'achClaimed', 'mileClaimed', 'weekly', 'mythicTargets', 'xmas', 'ny', 'lantern', 'ramadan', 'valentine', 'friendId', 'friendSecret', 'friends', 'social', 'redeemed', 'luckyAt', 'luckyDone', 'shopLog', 'boosts', 'moonstones', 'moonPacks', 'weekPack', 'bpass', 'friendRequests', 'sentRequests', 'wishLog'] as const;
export type Save = Record<string, unknown>;

/** Counters: the device's change is added to the cloud's value. */
const NUMBERS = new Set(['coins', 'moonstones', 'moonShards', 'lupShards', 'duskShards', 'inkShards', 'lampShards', 'lunaShards', 'lensShards', 'bloodShards', 'fates', 'shards', 'stdFates', 'pulls', 'pity', 'mythicPity', 'mythicPityStd']);
/** Maps of counters (skin id -> number): the same, key by key. */
const NUMBER_MAPS = new Set(['stellas', 'cons', 'levels', 'cipher']);
/** Maps that only ever go up (constellations, frame stars): never lower than either side. */
const NEVER_DOWN = new Set(['cons', 'levels', 'cipher']);
/** Lists that only grow: everything from both sides. */
const SETS = new Set(['owned', 'achClaimed', 'mileClaimed', 'paidGames', 'redeemed', 'wishLog']);

// a number typed into the Firebase console as text ("5000") still counts
const num = (v: unknown) => { const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) ? n : 0; };
/** JSON with object keys sorted, so the same save always reads the same (Firestore does not keep key order). */
export function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v as object).filter((k) => (v as Record<string, unknown>)[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v ?? null);
}
export const sameSave = (a: unknown, b: unknown) => stable(a ?? null) === stable(b ?? null);
const same = sameSave;

/** Puts this device's changes since `base` on top of `cloud`. */
export function mergeSave(base: Save, local: Save, cloud: Save): Save {
  const out: Save = {};
  for (const k of SAVED) {
    const b = base[k], l = local[k], c = cloud[k];
    if (NUMBERS.has(k)) {
      if (l === undefined && c === undefined) continue;
      out[k] = Math.max(0, num(c) + (num(l) - num(b)));
    } else if (NUMBER_MAPS.has(k)) {
      const bm = (b ?? {}) as Record<string, number>, lm = (l ?? {}) as Record<string, number>, cm = (c ?? {}) as Record<string, number>;
      const keys = new Set([...Object.keys(cm), ...Object.keys(lm)]);
      if (!keys.size) continue;
      const m: Record<string, number> = {};
      for (const key of keys) {
        let v = num(cm[key]) + (num(lm[key]) - num(bm[key]));
        // a constellation or a star is never taken away: an old copy of the save on one device must not lower it
        if (NEVER_DOWN.has(k)) v = Math.max(v, num(cm[key]), num(lm[key]));
        if (v > 0) m[key] = k === 'levels' ? Math.max(1, v) : v;
        // a Stella spent down to 0 is written as 0, not left out: the account is saved with a merge, which keeps a
        // key that is missing, so a spent Stella came back on the next sync (and could be spent again, up to C6)
        else if (k === 'stellas' && (key in lm || key in cm)) m[key] = 0;
      }
      out[k] = m;
    } else if (SETS.has(k)) {
      if (l === undefined && c === undefined) continue;
      const list = Array.from(new Set([...((c as unknown[]) ?? []), ...((l as unknown[]) ?? [])]));
      out[k] = k === 'paidGames' ? list.slice(-60) : k === 'wishLog' ? (list as string[]).sort().slice(-600) : list;
    } else if (k === 'luckyDone') {
      // once the welcome Mythical has come on any device, it never comes again
      if (c || l) out[k] = true;
    } else if (k === 'lastDaily') {
      const v = [c, l].filter((x): x is string => typeof x === 'string').sort().pop();
      if (v !== undefined) out[k] = v;
    } else {
      // anything else: the device's value if it changed it, otherwise the cloud's
      const v = same(l, b) ? c : l;
      if (v !== undefined) out[k] = v;
    }
  }
  // a skin never has more Stellas waiting than it has stars left to light (C6 at most)
  const cons = (out.cons ?? {}) as Record<string, number>, st = out.stellas as Record<string, number> | undefined;
  if (st) for (const id of Object.keys(st)) st[id] = Math.max(0, Math.min(num(st[id]), 6 - num(cons[id])));
  return out;
}

/** The saved part of the prefs. */
export function pickSave(p: Record<string, unknown>): Save {
  const out: Save = {};
  for (const k of SAVED) if (p[k] !== undefined) out[k] = NUMBERS.has(k) ? num(p[k]) : p[k];
  return out;
}

/** Everything saved, cleared (a fresh guest): undefined fields fall back to their defaults. */
export function blankSave(keep: Save = {}): Save {
  const out: Save = {};
  for (const k of SAVED) out[k] = undefined;
  return { ...out, ...keep };
}
