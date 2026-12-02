// Plays thousands of bot games per preset and player count and prints who wins.
// Usage: npx tsx scripts/balance.ts [gamesPerCell]
import { createGame, defaultSettings, ackReveal, advance, alivePlayers, presetRoles, PRESETS, botNight, botVote, botJudge } from '../src/engine';
import type { PresetId, RoleId } from '../src/engine';

const GAMES = Number(process.argv[2] ?? 300);
const COUNTS = [6, 8, 10, 12, 15];

export function simulate(preset: PresetId, n: number, seed: number) {
  const { roles, realisticMode } = presetRoles(preset, n, seed);
  const lobby = Array.from({ length: n }, (_, i) => ({ id: `b${i}`, name: `Bot${i}`, avatar: i, isHost: i === 0 }));
  const st = createGame(lobby, { ...defaultSettings(n), roles, realisticMode, randomEvents: true, map: 'random' }, seed * 2654435761 >>> 0, 0);
  st.players.forEach((p) => ackReveal(st, p.id));
  let clock = 1000;
  for (let step = 0; step < 400 && st.phase !== 'gameOver'; step++) {
    clock += 1000;
    if (st.phase === 'night') alivePlayers(st).forEach((p) => botNight(st, p.id));
    if (st.phase === 'voting') alivePlayers(st).forEach((p) => botVote(st, p.id));
    if (st.phase === 'judgment') alivePlayers(st).forEach((p) => botJudge(st, p.id));
    advance(st, clock);
  }
  return { winner: st.winner?.team ?? 'unfinished', roles: Object.keys(roles) as RoleId[], days: st.day, winners: st.winner?.winners ?? [], st };
}

if (process.argv[1]?.endsWith('balance.ts')) {
  const roleWins: Record<string, { games: number; won: number }> = {};
  console.log('preset      n   town  mafia  neutral draw  unfin  avg-days');
  for (const p of PRESETS) {
    for (const n of COUNTS) {
      const c: Record<string, number> = {};
      let days = 0;
      for (let g = 1; g <= GAMES; g++) {
        const r = simulate(p.id, n, g + n * 1000);
        c[r.winner] = (c[r.winner] ?? 0) + 1;
        days += r.days;
        for (const pl of r.st.players) {
          const k = pl.role;
          roleWins[k] ??= { games: 0, won: 0 };
          roleWins[k].games++;
          if (r.winners.includes(pl.id)) roleWins[k].won++;
        }
      }
      const pct = (k: string) => String(Math.round(((c[k] ?? 0) / GAMES) * 100)).padStart(4) + '%';
      console.log(`${p.id.padEnd(10)} ${String(n).padStart(2)} ${pct('town')} ${pct('mafia')} ${pct('neutral')}  ${pct('draw')} ${pct('unfinished')}  ${(days / GAMES).toFixed(1)}`);
    }
  }
  console.log('\nwin rate per role (all presets):');
  Object.entries(roleWins).sort((a, b) => b[1].won / b[1].games - a[1].won / a[1].games).forEach(([r, v]) => console.log(`  ${r.padEnd(15)} ${String(Math.round((v.won / v.games) * 100)).padStart(3)}%  (${v.games})`));
}
