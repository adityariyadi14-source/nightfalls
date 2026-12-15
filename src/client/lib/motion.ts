import { getPrefs, usePrefs, type Prefs } from './prefs';

/** The phone asks for less motion. */
const osCalm = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Battery saver turned on by the player: the full lite mode (lib/perf.ts). Touch screens that never chose only get
 *  the gentle saver (small skins still, menus sleep), so this needs the player's own yes. */
const lite = (p: Pick<Prefs, 'saver'>) => p.saver === true;
export const liteOn = () => lite(getPrefs());
export function useLite() {
  return lite(usePrefs());
}
/** Reduce motion as the player (or the phone) chose it: what its own switch shows. */
export const calmChosen = () => getPrefs().calm ?? osCalm();
/** Looping effects stop: the player's Reduce motion (or the phone's), or the lite Battery saver. */
export const isCalm = () => liteOn() || calmChosen();
export function useCalm() {
  const p = usePrefs();
  return lite(p) || (p.calm ?? osCalm());
}
