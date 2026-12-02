import { getPrefs, setPrefs, usePrefs } from './prefs';
import { sfx } from './audio';

/* Two looks for the shell: "classic" (the original noir pages: big game posters, the player pass, the
 * purple WISH hall, the serif Deep Cover sky) and "modern" (the iOS-style pages). Games themselves are
 * the same in both. Classic is the default. */
export type Look = 'classic' | 'modern';
export const lookOf = (): Look => (getPrefs().look === 'modern' ? 'modern' : 'classic');
export function useLook(): Look { return usePrefs().look === 'modern' ? 'modern' : 'classic'; }
export function setLook(l: Look) { sfx.select(); setPrefs({ look: l }); }
