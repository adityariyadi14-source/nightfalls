import { getPrefs, usePrefs, type Prefs } from './prefs';

/** The phone asks for less motion. */
const osCalm = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/* ------------------------------------------------------------ battery saver levels
 * 0 Off     everything moves
 * 1 Low     menus rest after 10 s without a touch; tiny skins (< 60 px) hold still
 * 2 Light   small skins (< 100 px) hold still; menus rest after 6 s       (touch screens that never chose)
 * 3 Medium  only big skins (200 px and up) move; no blur, no background music; menus rest after 4 s
 * 4 High    every skin holds still, looping effects stop (Reduce motion); menus rest after 3 s
 * 5 Max     the full lite mode: nothing moves on its own, wishes show their result at once
 * The old switch still reads right: saver true = 5, false = 0; autoLite (this phone could not keep up) = 5. */
export type SaverLevel = 0 | 1 | 2 | 3 | 4 | 5;
const coarse = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
export function saverLevel(p: Pick<Prefs, 'saver' | 'autoLite' | 'saverLevel'> = getPrefs()): SaverLevel {
  if (p.saverLevel !== undefined) return p.saverLevel;
  if (p.saver === true) return 5;
  if (p.saver === false) return 0;
  if (p.autoLite) return 5;
  return coarse() ? 2 : 0;
}
export function useSaverLevel() {
  return saverLevel(usePrefs());
}
const lite = (p: Pick<Prefs, 'saver' | 'autoLite' | 'saverLevel'>) => saverLevel(p) >= 5;
export const liteOn = () => lite(getPrefs());
export function useLite() {
  return lite(usePrefs());
}
/** Reduce motion as the player (or the phone) chose it: what its own switch shows. */
export const calmChosen = () => getPrefs().calm ?? osCalm();
/** Looping effects stop: the player's Reduce motion (or the phone's), or the Battery saver from High up. */
export const isCalm = () => saverLevel() >= 4 || calmChosen();
export function useCalm() {
  const p = usePrefs();
  return saverLevel(p) >= 4 || (p.calm ?? osCalm());
}
