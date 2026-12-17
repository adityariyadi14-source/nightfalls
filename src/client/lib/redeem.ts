import { getPrefs, setPrefs } from './prefs';
import { grant, type Reward } from './progress';
import { itemById, wallet } from './cosmetics';
import { addGingerbread } from './xmas';
import { getCode } from './socialCloud';

/* ============================================================ redeem codes
 * The owner makes a code in the Firebase console: a document in the `codes` collection whose id is the code
 * (in capitals), with any of these fields:
 *   stardust: number · moonstone: number · enh: number (Enhanced Fates) · std: number (Standard Fates) · gingerbread: number
 *   item: "skin-id" · expires: "2026-12-31" (last day it works) · label: "a note shown to the player"
 * A code works once per account. The game can only read a code that is typed exactly: the list of codes
 * itself stays hidden. */

export interface Redeemed { stardust: number; moonstone: number; enh: number; std: number; gingerbread: number; item?: string; label?: string }
export type RedeemResult = { ok: true; got: Redeemed } | { ok: false; error: string };

const num = (v: unknown) => Math.max(0, Math.min(1e6, Math.floor(Number(v) || 0)));

export async function redeemCode(raw: string): Promise<RedeemResult> {
  const code = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return { ok: false, error: 'That code does not look right.' };
  if ((getPrefs().redeemed ?? []).includes(code)) return { ok: false, error: 'You already used this code.' };
  const d = await getCode(code);
  if (d === undefined) return { ok: false, error: 'Could not check the code. Check your connection and try again.' };
  if (d === null) return { ok: false, error: 'There is no such code.' };
  if (typeof d.expires === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.expires) && new Date(`${d.expires}T23:59:59`).getTime() < Date.now()) return { ok: false, error: 'This code has expired.' };
  const got: Redeemed = { stardust: num(d.stardust), moonstone: num(d.moonstone), enh: num(d.enh), std: num(d.std), gingerbread: num(d.gingerbread), item: typeof d.item === 'string' && itemById(d.item) ? d.item : undefined, label: typeof d.label === 'string' ? d.label.slice(0, 120) : undefined };
  const r: Reward = { coins: got.stardust || undefined, enh: got.enh || undefined, std: got.std || undefined };
  setPrefs({ redeemed: [...(getPrefs().redeemed ?? []), code] });
  grant(r);
  if (got.moonstone) setPrefs({ moonstones: wallet().moonstones + got.moonstone });
  if (got.gingerbread) addGingerbread(got.gingerbread);
  if (got.item && !wallet().owned.includes(got.item)) setPrefs({ owned: [...wallet().owned, got.item] });
  return { ok: true, got };
}
