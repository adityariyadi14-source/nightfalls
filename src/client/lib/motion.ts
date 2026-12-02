import { getPrefs, usePrefs } from './prefs';

/** The phone asks for less motion. */
const osCalm = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Reduce motion: the player's own choice, or the phone's when they have not chosen. */
export const isCalm = () => getPrefs().calm ?? osCalm();
export function useCalm() {
  const p = usePrefs();
  return p.calm ?? osCalm();
}
