import { describe, expect, it } from 'vitest';
import { PF_AUTO_MS, PF_BET_MS, PF_START_POINTS, buildPfView, createPfGame, defaultPfSettings, pfAct, pfName, pfTick, validatePf, witnessScore } from './multi';
import { suspects, caseAt, CLUES } from './engine';

const seats = [{ id: 'a', name: 'A', avatar: 0, isHost: true, connected: true }, { id: 'b', name: 'B', avatar: 1, isHost: false, connected: true }];
describe('Profiler rooms', () => {
  it('opens the next clue when everyone fits, hides words, and ranks at the end', () => {
    const g = createPfGame(seats, defaultPfSettings(), 0);
    const cs = caseAt(g.caseIdx);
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
  it('moves on by itself when everyone\'s suspect already fits the new clue', () => {
    const g = createPfGame(seats, defaultPfSettings(), 0);
    const last = suspects(caseAt(g.caseIdx), CLUES - 1)[0];
    pfName(g, 'a', last, 1); pfName(g, 'b', last, 1);
    expect(g.step).toBe(1);
    expect(g.endsAt).toBe(1 + PF_AUTO_MS);
    expect(pfTick(g, 1 + PF_AUTO_MS)).toBe(true);
    expect(g.step).toBe(2);
  });
  it('refuses words outside the files', () => {
    const g = createPfGame(seats, defaultPfSettings(), 0);
    expect(pfName(g, 'a', 'zzzz', 1)).toMatch(/files/);
  });
});

describe('Profiler special modes', () => {
  const three = [...seats, { id: 'c', name: 'C', avatar: 2, isHost: false, connected: true }];
  it('False Witness: the witness knows the answer, slips in a false clue no answer fits, and is voted on at the end', () => {
    expect(validatePf(2, 'witness')).toMatch(/at least 3/);
    const g = createPfGame(three, { ...defaultPfSettings(), mode: 'witness' }, 0);
    expect(g.witness).toBeTruthy(); expect(g.fakeOptions).toHaveLength(3); expect(g.fakeStep).toBeGreaterThanOrEqual(1); expect(g.fakeStep).toBeLessThanOrEqual(3);
    const w = g.witness!;
    const v = buildPfView(g, w);
    expect(v.witness?.me).toBe(true); expect(v.witness?.answers?.length).toBeGreaterThan(0);
    expect(buildPfView(g, three.find((p) => p.id !== w)!.id).witness?.answers).toBeUndefined();
    expect(pfAct(g, w, { a: 'fake', pick: 1 }, 1)).toBeNull();
    const answers = suspects(caseAt(g.caseIdx));
    expect(answers.every((a) => !suspects({ ...caseAt(g.caseIdx), clues: [...caseAt(g.caseIdx).clues.slice(0, g.fakeStep), g.fake!] }, g.fakeStep).includes(a))).toBe(true);
    expect(pfName(g, w, answers[0], 1)).toMatch(/witness/);
    let t = 1; while (g.phase === 'clue' && t < 20) pfTick(g, (t += 1) * 100_000);
    expect(g.phase).toBe('vote');
    for (const p of three) if (p.id !== w) pfAct(g, p.id, { a: 'vote', target: w }, t * 100_000);
    expect(g.phase).toBe('gameOver');
    const end = buildPfView(g, w);
    expect(end.witness?.who).toBe(w); expect(end.witness?.fake).toEqual(g.fake);
    expect(witnessScore(g, g.players.find((p) => p.id === w)!)).toBe(0);
  });
  it('Bet: bets go in before each clue, pay by the odds when the suspect fits, and are lost when it does not', () => {
    const g = createPfGame(seats, { ...defaultPfSettings(), mode: 'bet' }, 0);
    expect(g.phase).toBe('bet');
    expect(buildPfView(g, 'a').clues).toHaveLength(0);
    pfAct(g, 'a', { a: 'bet', amount: 50 }, 1); pfAct(g, 'b', { a: 'bet', amount: 25 }, 1);
    expect(g.phase).toBe('clue');
    const cs = caseAt(g.caseIdx);
    pfName(g, 'a', suspects(cs, 0)[0], 2);
    expect(pfTick(g, 2 + 61_000)).toBe(true);
    expect(g.players.find((p) => p.id === 'a')!.points).toBe(PF_START_POINTS + 150);
    expect(g.players.find((p) => p.id === 'b')!.points).toBe(PF_START_POINTS - 25);
    expect(g.phase).toBe('bet');
    expect(pfTick(g, 2 + 61_000 + PF_BET_MS)).toBe(true);
    expect(g.phase).toBe('clue');
  });
});
