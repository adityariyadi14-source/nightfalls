import { describe, expect, it } from 'vitest';
import { buildSkView, createSkGame, decodePoints, defaultSkSettings, drawerOf, encodePoints, skChoose, skClear, skGuess, skRemovePlayer, skStroke, skTick, skUndo, wordMask } from './engine';

const lobby = ['A', 'B', 'C'].map((id, i) => ({ id, name: id, avatar: i }));

describe('Sketch Artist', () => {
  it('packs points small and gets them back', () => {
    const pts: [number, number][] = [[0, 0], [1023, 1023], [512, 77]];
    const p = encodePoints(pts);
    expect(p.length).toBe(12);
    expect(decodePoints(p)).toEqual(pts);
  });

  it('a round: choose, draw, guess, score', () => {
    const s = createSkGame(lobby, { ...defaultSkSettings('en'), laps: 1 }, 0);
    expect(drawerOf(s)).toBe('A');
    expect(buildSkView(s, 'B').choices).toEqual([]);
    expect(buildSkView(s, 'A').choices.length).toBe(3);
    expect(skChoose(s, 'B', 0, 0)).toBe('The witness chooses the word.');
    skChoose(s, 'A', 1, 0);
    const word = s.word;
    expect(buildSkView(s, 'B').word).toBeNull();
    expect(buildSkView(s, 'B').mask.replace(/[^_]/g, '').length).toBe([...word].filter((c) => /[a-z0-9]/i.test(c)).length);
    expect(skStroke(s, 'B', { c: 0, w: 8, p: encodePoints([[1, 1], [5, 5]]), g: 1 })).toBe('Only the witness draws.');
    skStroke(s, 'A', { c: 2, w: 8, p: encodePoints([[1, 1], [5, 5]]), g: 1 });
    skStroke(s, 'A', { c: 2, w: 8, p: encodePoints([[5, 5], [9, 9]]), g: 1 });
    skStroke(s, 'A', { c: 3, w: 8, p: encodePoints([[9, 9]]), g: 2 });
    skUndo(s, 'A');
    expect(s.strokes.length).toBe(2);
    expect(s.points).toBe(4);
    skGuess(s, 'B', 'definitely wrong', 1000);
    expect(s.feed.at(-1)!.kind).toBe('guess');
    skGuess(s, 'B', word.toUpperCase(), 10_000);
    expect(s.guessed.B).toBe(10_000);
    expect(buildSkView(s, 'B').word).toBe(word);
    expect(s.scores.B).toBeGreaterThan(30);
    expect(s.scores.A).toBe(10);
    skGuess(s, 'C', word, 70_000);
    expect(s.phase).toBe('reveal'); // everyone got it
    expect(s.scores.C).toBeLessThan(s.scores.B);
    skTick(s, 70_000 + 6001);
    expect(s.phase).toBe('choose');
    expect(drawerOf(s)).toBe('B');
    skClear(s, 'B');
  });

  it('time runs out, hints appear, the game ends', () => {
    const s = createSkGame(lobby.slice(0, 2), { ...defaultSkSettings('en'), laps: 1, seconds: 60 }, 0);
    skTick(s, 15_001); // the witness was too slow: a word is picked for them
    expect(s.phase).toBe('draw');
    s.word = 'lighthouse'; // the word is random; very short ones (3 letters or fewer) get no hints by design
    expect(skTick(s, 15_001 + 46_000)).toBe(true); // 75% of the time gone → a hint appears
    expect(s.hint).toBeGreaterThan(0);
    skTick(s, 15_001 + 60_001);
    expect(s.phase).toBe('reveal');
    skTick(s, 15_001 + 60_001 + 6001);
    expect(drawerOf(s)).toBe('B');
    skRemovePlayer(s, 'B', 80_000);
    expect(s.phase).toBe('reveal');
    skTick(s, 90_000);
    expect(s.phase).toBe('gameOver');
  });

  it('masks keep spaces and dashes', () => {
    expect(wordMask('ice cream', 0)).toBe('___ _____');
    expect(wordMask('kupu-kupu', 0)).toBe('____-____');
  });
});
