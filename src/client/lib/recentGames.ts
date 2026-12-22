import { getPrefs, setPrefs } from './prefs';

export const GAME_LINKS: Record<string, [string, string]> = {
  mafia: ['Mafia', '/menu'], undercover: ['Undercover', '/undercover'],
  coldcase: ['Cold Case', '/coldcase'], sketch: ['Sketch Artist', '/sketch'],
  cases: ['Case of the Day', '/cases'], deepcover: ['Deep Cover', '/deepcover'],
  profiler: ['Profiler', '/profiler'], cipher: ['Night Cipher', '/cipher'],
};

/** An entry means a game was opened from Home or Profile, not a match played. */
export function rememberGame(id: string) {
  const p = getPrefs();
  const previous = p.recentGames ?? (p.lastGame ? [p.lastGame] : []);
  setPrefs({ lastGame: id, recentGames: [id, ...previous.filter(g => g !== id)].slice(0, 3) });
}
