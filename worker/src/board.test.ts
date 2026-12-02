import { describe, expect, it } from 'vitest';
import { cleanName, dayCases, rankBoard, readSubmit, scoreDay, sumWeek, weekOf } from './board';
import { dailyCases, depthOf } from '../../src/deepcover/engine';

const NOW = new Date('2026-12-01T10:00:00Z');
const ok = { date: '2026-12-01', pid: 'abcdef12', name: 'Ava', picks: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] };

describe('Deep Cover leaderboard', () => {
  it('takes only a fair submission: today, a player id, a name, seven answers', () => {
    expect(readSubmit(ok, NOW)).toMatchObject({ date: '2026-12-01', pid: 'abcdef12', name: 'Ava' });
    expect(readSubmit({ ...ok, date: '2026-11-20' }, NOW)).toBeNull();
    expect(readSubmit({ ...ok, picks: ['a'] }, NOW)).toBeNull();
    expect(readSubmit({ ...ok, pid: 'x' }, NOW)).toBeNull();
    expect(readSubmit({ ...ok, name: '   ' }, NOW)).toBeNull();
    expect(cleanName('  <b>Budi</b>   Santoso   yang  sangat panjang ')).toBe('bBudi/b Santoso yang');
  });

  it('works the height out itself from the answers, never trusting a number', async () => {
    const date = '2026-12-01';
    const cases = dailyCases(date);
    const picks = cases.map((c, k) => (k === 6 ? 'zzqx bukan apa apa' : c.answers[c.answers.length - 1].name));
    const want = cases.slice(0, 6).reduce((a, c) => a + depthOf(c.answers[c.answers.length - 1]), 0);
    const s = await scoreDay(date, picks, async () => null);
    expect(s.depth).toBe(want);
    expect(s.tiers[6]).toBe(0);
    // an AI-accepted answer counts at the tier the checker gave it
    const t = await scoreDay(date, [null, null, null, null, null, null, 'jawaban baru'], async () => ({ valid: true, tier: 4 }));
    expect(t.depth).toBe(600);
    expect(t.tiers).toEqual([0, 0, 0, 0, 0, 0, 4]);
  });

  it('ranks deepest first and finds your place', () => {
    const rows = [{ pid: 'a', name: 'A', depth: 100, tiers: '1111111' }, { pid: 'b', name: 'B', depth: 900, tiers: '5500000' }, { pid: 'c', name: 'C', depth: 900, tiers: '5511111' }];
    const r = rankBoard(rows, 'a', 2);
    expect(r.top.map((x) => x.name)).toEqual(['C', 'B']);
    expect(r.me).toMatchObject({ rank: 3, depth: 100 });
    expect(r.total).toBe(3);
  });

  it('picks the same seven cases as the game, with the same answers', () => {
    for (const d of ['2026-11-30', '2026-12-01', '2027-03-15']) {
      const mine = dayCases(d), game = dailyCases(d);
      expect(mine.map((c) => c.id)).toEqual(game.map((c) => c.id));
      expect(mine[3].answers).toEqual(game[3].answers);
    }
  });

  it('adds a week up', () => {
    expect(weekOf('2026-12-07')).toEqual(['2026-12-07', '2026-12-06', '2026-12-05', '2026-12-04', '2026-12-03', '2026-12-02', '2026-12-01']);
    const w = sumWeek([[{ pid: 'a', name: 'A', depth: 100, tiers: '' }], [{ pid: 'a', name: 'A2', depth: 50, tiers: '' }, { pid: 'b', name: 'B', depth: 120, tiers: '' }]]);
    expect(w.find((x) => x.pid === 'a')).toMatchObject({ depth: 150, days: 2, name: 'A2' });
  });
});
