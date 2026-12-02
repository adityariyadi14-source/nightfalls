import { describe, expect, it } from 'vitest';
import { buildCcView, ccAccept, ccAnswer, ccAsk, ccGiveUp, ccGuess, ccNext, ccRemovePlayer, ccSet, ccTick, createCcGame, defaultCcSettings, guesserOf, setterOf } from './engine';

const lobby = ['A', 'B', 'C', 'D'].map((id, i) => ({ id, name: id, avatar: i }));

describe('Cold Case', () => {
  it('rotates: the player before you sets your secret', () => {
    const s = createCcGame(lobby, defaultCcSettings(), 0);
    expect(guesserOf(s, 0)).toBe('A');
    expect(setterOf(s, 0)).toBe('D');
    expect(guesserOf(s, 1)).toBe('B');
    expect(setterOf(s, 1)).toBe('A');
    expect(s.totalRounds).toBe(4);
  });

  it('hides the secret from the detective only, until the reveal', () => {
    const s = createCcGame(lobby, defaultCcSettings(), 0);
    expect(ccSet(s, 'A', 'word', 'Kucing', 'Hewan', 1)).toBe('Someone else is choosing this secret.');
    expect(ccSet(s, 'D', 'word', 'Kucing', 'Hewan', 1)).toBeNull();
    expect(buildCcView(s, 'A').case!.secret).toBeNull();
    expect(buildCcView(s, 'B').case!.secret).toBe('Kucing');
    ccGuess(s, 'A', 'kucing!', 2);
    expect(s.phase).toBe('reveal');
    expect(buildCcView(s, 'A').case!.secret).toBe('Kucing');
  });

  it('questions, answers, scoring and the end', () => {
    const s = createCcGame(lobby.slice(0, 2), { ...defaultCcSettings(), maxQuestions: 10 }, 0);
    ccSet(s, 'B', 'number', '42', '', 0);
    expect(ccAsk(s, 'B', 'Is it big?', 1)).toBe('Only the detective asks.');
    expect(ccAsk(s, 'A', 'Lebih dari 10?', 1)).toBeNull();
    expect(ccAnswer(s, 'A', 'yes')).toBe('The detective cannot answer their own question.');
    expect(ccAnswer(s, 'B', 'yes')).toBeNull();
    ccGuess(s, 'A', '41', 2);
    expect(s.phase).toBe('ask');
    ccGuess(s, 'A', '42', 3);
    expect(s.scores.A).toBe(14); // 15 - 1 question
    expect(s.scores.B).toBe(3);
    ccNext(s, 4);
    expect(s.phase).toBe('set');
    ccSet(s, 'A', 'word', 'Rumah sakit', '', 5);
    ccGuess(s, 'B', 'klinik', 6);
    expect(ccAccept(s, 'A', 7)).toBeNull(); // the setter is generous
    ccNext(s, 8);
    expect(s.phase).toBe('gameOver');
  });

  it('time runs out, giving up, and leavers', () => {
    const s = createCcGame(lobby.slice(0, 3), { ...defaultCcSettings(), minutes: 2 }, 0);
    ccSet(s, 'C', 'word', 'Bulan', '', 0);
    expect(ccTick(s, 60_000)).toBe(false);
    expect(ccTick(s, 120_001)).toBe(true);
    expect(s.phase).toBe('reveal');
    expect(s.scores.C).toBe(2);
    ccNext(s, 1);
    ccSet(s, 'A', 'word', 'Bintang', '', 1);
    ccGiveUp(s, 'B', 2);
    expect(s.cases[1].gaveUp).toBe(true);
    ccNext(s, 3);
    ccRemovePlayer(s, 'B', 4); // B was about to set C's secret
    expect(s.phase).toBe('reveal');
  });
});

describe('Cold Case: turns mode', () => {
  const turns = { ...defaultCcSettings(), mode: 'turns' as const };
  it('everyone writes at once, then one question each, round and round', async () => {
    const { ccPass, asker } = await import('./engine');
    const s = createCcGame(lobby.slice(0, 3), turns, 0);
    expect(s.cases.map((c) => [c.setter, c.guesser])).toEqual([['C', 'A'], ['A', 'B'], ['B', 'C']]);
    ccSet(s, 'C', 'word', 'Kucing', '', 0);
    ccSet(s, 'A', 'word', 'Bulan', '', 0);
    expect(s.phase).toBe('set');
    ccSet(s, 'B', 'number', '7', '', 0);
    expect(s.phase).toBe('ask');
    expect(asker(s)).toBe('A');
    // each player sees the others' secrets but not their own
    const va = buildCcView(s, 'A');
    expect(va.cases.find((c) => c.guesser === 'A')!.secret).toBeNull();
    expect(va.cases.find((c) => c.guesser === 'B')!.secret).toBe('Bulan');
    expect(ccAsk(s, 'B', 'me?', 1)).toBe('Wait for your turn.');
    expect(ccAsk(s, 'A', 'Animal?', 1)).toBeNull();
    expect(ccAsk(s, 'A', 'Again?', 1)).toBe('One question per turn.');
    ccAnswer(s, 'B', 'yes', 2);
    expect(s.passAt).toBeNull();
    ccAnswer(s, 'C', 'yes', 2);
    expect(s.passAt).toBe(2502);
    ccTick(s, 3000);
    expect(asker(s)).toBe('B');
    // anyone may guess any time; a solved player drops out of the rotation
    ccGuess(s, 'A', 'kucing', 3100);
    expect(s.cases[0].solved).toBe(true);
    ccPass(s, 'B');
    expect(asker(s)).toBe('C');
    ccPass(s, 'C');
    expect(asker(s)).toBe('B');
    ccGuess(s, 'B', 'bulan', 3200);
    expect(asker(s)).toBe('C');
    ccGiveUp(s, 'C', 3300);
    expect(s.phase).toBe('gameOver');
    expect(s.scores.A).toBe(14 + 3); // solved in 1 question + wrote B's case which got cracked
  });
});
