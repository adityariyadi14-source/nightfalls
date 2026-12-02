/* Builder for the big batches of Deep Cover categories (the n1…n10 files).
 * Lists are written most obvious first with the Mole marked "*". This tidies them as they load:
 * repeats are dropped (by the same normalised name the game matches on), and if the Mole sits too
 * near the top it is moved three quarters of the way down, so it always stays a deep secret. */
import type { Prompt } from './data';

const key = (x: string) => x.replace(/^\*/, '').split('/')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

export function pack(id: string, icon: string, q: string, list: string): Prompt {
  const seen = new Set<string>();
  const items = list.split('|').map((x) => x.trim()).filter((x) => { const k = key(x); if (!k || seen.has(k)) return false; seen.add(k); return true; });
  let m = items.findIndex((x) => x.startsWith('*'));
  // only one Mole: any later "*" is just an ordinary answer
  for (let i = m + 1; m >= 0 && i < items.length; i++) if (items[i].startsWith('*')) items[i] = items[i].slice(1);
  // no Mole marked: the answer three quarters down becomes it
  if (m < 0) { m = Math.floor(items.length * 0.75); items[m] = '*' + items[m]; }
  if (m / items.length <= 0.5) { const [mole] = items.splice(m, 1); items.splice(Math.floor(items.length * 0.75), 0, mole); }
  return { id, icon, q, list: items.join('|') };
}
