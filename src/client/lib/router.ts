import { useEffect, useState } from 'react';

export type Route =
  | { name: 'landing' }
  | { name: 'menu' }
  | { name: 'create' }
  | { name: 'join'; code?: string }
  | { name: 'room' }
  | { name: 'local-setup' }
  | { name: 'local-play' }
  | { name: 'stats' }
  | { name: 'settings' }
  | { name: 'rules' }
  | { name: 'intro' }
  | { name: 'practice' }
  | { name: 'undercover' }
  | { name: 'coldcase' }
  | { name: 'cases' }
  | { name: 'profiler' }
  | { name: 'cipher' }
  | { name: 'deepcover'; mode?: 'daily' | 'ascent' | 'board'; n?: number }
  | { name: 'case'; id: string }
  | { name: 'sketch' }
  | { name: 'sketch-local' }
  | { name: 'coldcase-local' }
  | { name: 'undercover-local' }
  | { name: 'undercover-intro' }
  | { name: 'undercover-join' }
  | { name: 'gacha' }
  | { name: 'closet' }
  | { name: 'profile' }
  | { name: 'admin' }
  | { name: 'shop' }
  | { name: 'account' }
  | { name: 'rewards'; tab?: 'daily' | 'weekly' | 'milestones' | 'ach' }
  | { name: 'christmas' }
  | { name: 'newyear' }
  | { name: 'lantern' }
  | { name: 'ramadan' }
  | { name: 'valentine' }
  | { name: 'friends' };

/**
 * Routes live in plain `#name` fragments (letters, digits, hyphens) so links work inside
 * sandboxed hosts that only pass simple fragments. Legacy `#/a/b` paths are still understood.
 */
export function parseHash(h: string): Route {
  const raw = h.replace(/^#\/?/, '').replace(/\//g, '-');
  if (raw.startsWith('join-')) return { name: 'join', code: raw.slice(5).toUpperCase() };
  if (raw === 'deepcover') return { name: 'deepcover' };
  if (raw === 'deepcover-daily') return { name: 'deepcover', mode: 'daily' };
  if (raw === 'deepcover-board') return { name: 'deepcover', mode: 'board' };
  if (raw === 'deepcover-unlimited' || raw === 'deepcover-ascent-unlimited') return { name: 'deepcover', mode: 'ascent', n: 0 };
  if (/^deepcover-ascent-(7|10|15|20)$/.test(raw)) return { name: 'deepcover', mode: 'ascent', n: Number(raw.slice(17)) };
  if (raw.startsWith('case-')) return { name: 'case', id: raw.slice(5) };
  switch (raw) {
    case '': return { name: 'landing' };
    case 'menu': return { name: 'menu' };
    case 'create': return { name: 'create' };
    case 'join': return { name: 'join' };
    case 'room': return { name: 'room' };
    case 'local': return { name: 'local-setup' };
    case 'local-play': return { name: 'local-play' };
    case 'stats': return { name: 'stats' };
    case 'options':
    case 'settings': return { name: 'settings' };
    case 'rules': return { name: 'rules' };
    case 'intro': return { name: 'intro' };
    case 'practice': return { name: 'practice' };
    case 'undercover': return { name: 'undercover' };
    case 'coldcase': return { name: 'coldcase' };
    case 'cases': return { name: 'cases' };
    case 'profiler': return { name: 'profiler' };
    case 'cipher': case 'sandi': return { name: 'cipher' };
    case 'sketch': return { name: 'sketch' };
    case 'sketch-local': return { name: 'sketch-local' };
    case 'coldcase-local': return { name: 'coldcase-local' };
    case 'undercover-local': return { name: 'undercover-local' };
    case 'undercover-intro': return { name: 'undercover-intro' };
    case 'undercover-join': return { name: 'undercover-join' };
    case 'gacha': case 'wish': return { name: 'gacha' };
    case 'closet': return { name: 'closet' };
    case 'profile': return { name: 'profile' };
    case 'admin': return { name: 'admin' };
    case 'shop': return { name: 'shop' };
    case 'account': return { name: 'account' };
    case 'rewards': return { name: 'rewards' };
    case 'rewards-weekly': return { name: 'rewards', tab: 'weekly' };
    case 'rewards-milestones': return { name: 'rewards', tab: 'milestones' };
    case 'christmas': case 'natal': return { name: 'christmas' };
    case 'newyear': case 'tahunbaru': return { name: 'newyear' };
    case 'lantern': case 'imlek': case 'lampion': return { name: 'lantern' };
    case 'ramadan': case 'ramadhan': case 'lebaran': return { name: 'ramadan' };
    case 'valentine': case 'valentin': case 'vday': return { name: 'valentine' };
    case 'friends': case 'teman': return { name: 'friends' };
    default: return { name: 'landing' };
  }
}

/** Accepts app paths like '/local/play' and maps them to plain fragments like '#local-play'. */
export function toFragment(path: string) {
  const name = path.replace(/^\/+/, '').replace(/\//g, '-');
  return name === 'settings' ? 'options' : name;
}

export function navigate(path: string) {
  const frag = toFragment(path);
  if (location.hash.replace(/^#/, '') !== frag) location.hash = frag;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
