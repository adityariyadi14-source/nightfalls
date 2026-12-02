import type { ClientView } from '../../engine';

/** Private log lines this player received during the last night. */
export function morningLines(view: ClientView) {
  const me = view.me;
  if (!me) return [];
  let from = 0;
  view.log.forEach((l, i) => { if (l.kind === 'phase' && l.text.startsWith('Night ')) from = i; });
  return view.log
    .slice(from)
    .filter((l) => l.onlyFor?.includes(me.id) && !l.text.startsWith('Investigation:') && !l.text.startsWith('Clues found:') && !l.text.startsWith('ID check:'));
}

export function hasMorningReport(view: ClientView) {
  const n = view.lastNight;
  if (!view.me || !n) return false;
  return !!(n.myInvestigation || n.myClues || n.myCamera || view.me.sawKiller || morningLines(view).length);
}
