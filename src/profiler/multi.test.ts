import { describe, expect, it } from 'vitest';
import { buildPfView, createPfGame, defaultPfSettings, pfName, pfTick } from './multi';
import { suspects, deal, CLUES } from './engine';

const seats = [{ id: 'a', name: 'A', avatar: 0, isHost: true, connected: true }, { id: 'b', name: 'B', avatar: 1, isHost: false, connected: true }];
describe('Profiler rooms', () => {
  it('opens the next clue when everyone fits, hides words, and ranks at the end', () => {
    const g = createPfGame(seats, defaultPfSettings(), 0);
    const cs = deal(g.seed, g.settings.lang);
    let guard = 0;
    while (g.phase === 'clue' && guard++ < 20) {
      const st = g.step;
      expect(pfName(g, 'a', suspects(cs, st)[0], 1)).toBeNull();
      if (g.phase === 'clue' && g.step === st) expect(buildPfView(g, 'b').players.find((p) => p.id === 'a')!.chain).toBeNull();
      if (g.phase === 'clue' && g.step === st) expect(pfName(g, 'b', suspects(cs, CLUES - 1)[0], 1)).toBeNull();
    }
    expect(g.phase).toBe('gameOver');
    const v = buildPfView(g, 'a');
    expect(v.answers!.length).toBeGreaterThan(0);
    expect(v.players.every((p) => p.chain !== null && p.rank)).toBe(true);
  });
  it('moves on when the clock runs out', () => {
    const g = createPfGame(seats, defaultPfSettings(), 0);
    expect(pfTick(g, 61_000)).toBe(true);
    expect(g.step).toBe(1);
  });
  it('refuses words outside the files', () => {
    const g = createPfGame(seats, defaultPfSettings(), 0);
    expect(pfName(g, 'a', 'zzzz', 1)).toMatch(/files/);
  });
});
