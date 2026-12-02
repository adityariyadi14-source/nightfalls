import { useEffect, useState } from 'react';

/* The intro hands over to the home screen like a camera move, not a fade: while it plays, the home screen
 * keeps its header invisible (but in place, so the intro can fly the moon and the title onto it) and holds
 * its cards back; when the intro lands, the cards rise in. */
let active = false;
const subs = new Set<(v: boolean) => void>();
export function setIntroActive(v: boolean) { active = v; subs.forEach((f) => f(v)); }
export const introActive = () => active;
/** true once the home screen may show everything */
export function useIntroDone() {
  const [done, setDone] = useState(!active);
  useEffect(() => { const f = (v: boolean) => setDone(!v); subs.add(f); setDone(!active); return () => { subs.delete(f); }; }, []);
  return done;
}
