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

describe('Sketch Artist special modes', () => {
  const four = ['A', 'B', 'C', 'D'].map((id, i) => ({ id, name: id, avatar: i }));
  const line = (g: number, a: [number, number], b: [number, number]) => ({ c: 0, w: 14, p: encodePoints([a, b]), g });

  it('Relay: artists take turns every 20 s and all of them score', () => {
    const s = createSkGame(four, { ...defaultSkSettings('en'), laps: 1, mode: 'relay' }, 0);
    skChoose(s, 'A', 0, 0);
    expect(s.artists).toEqual(['A', 'B', 'C']);
    expect(buildSkView(s, 'B').word).toBe(s.word);
    expect(skStroke(s, 'B', line(1, [0, 0], [9, 9]), 1000)).toBe('Wait for your turn.');
    expect(skStroke(s, 'A', line(1, [0, 0], [9, 9]), 1000)).toBeNull();
    expect(skTick(s, 20_500)).toBe(true);
    expect(buildSkView(s, 'D').artist).toBe('B');
    expect(skStroke(s, 'B', line(2, [9, 9], [20, 20]), 20_600)).toBeNull();
    expect(skUndo(s, 'B')).toBeNull();
    expect(s.strokes.length).toBe(1);
    expect(skGuess(s, 'B', s.word, 21_000)).toBe('The witness cannot guess.');
    skGuess(s, 'D', s.word, 21_000);
    expect(s.phase).toBe('reveal');
    expect(s.scores.A).toBe(10);
    expect(s.scores.B).toBe(10);
    expect(s.scores.C).toBe(10);
  });

  it('Limited ink: no eraser or undo, the line stops when the ink runs out, ink left pays', () => {
    const s = createSkGame(lobby, { ...defaultSkSettings('en'), laps: 1, mode: 'ink' }, 0);
    skChoose(s, 'A', 0, 0);
    expect(skStroke(s, 'A', { ...line(1, [0, 0], [9, 9]), c: 99 }, 10)).toBe('No eraser in this mode.');
    skStroke(s, 'A', line(1, [0, 0], [100, 0]), 10);
    expect(skUndo(s, 'A')).toBe('No undo with limited ink.');
    expect(skClear(s, 'A')).toBe('No clearing in this mode.');
    const left = buildSkView(s, 'B').ink;
    expect(left).toBeGreaterThan(0.9);
    skGuess(s, 'B', s.word, 1000);
    expect(s.roundPoints.A).toBeGreaterThan(30);
    // a very long scribble is cut where the ink ends
    const t = createSkGame(lobby, { ...defaultSkSettings('en'), laps: 1, mode: 'ink' }, 0);
    skChoose(t, 'A', 0, 0);
    const zig: [number, number][] = Array.from({ length: 200 }, (_, i) => [i % 2 ? 1000 : 0, i * 3]);
    skStroke(t, 'A', { c: 0, w: 30, p: encodePoints(zig), g: 1 }, 10);
    expect(t.strokes[0].p.length / 4).toBeLessThan(200);
    expect(buildSkView(t, 'B').ink).toBe(0);
    expect(skStroke(t, 'A', line(2, [0, 0], [5, 5]), 20)).toBe('Out of ink.');
  });

  it('Fading ink: strokes keep their time; old ones make room when the page fills', () => {
    const s = createSkGame(lobby, { ...defaultSkSettings('en'), laps: 1, mode: 'fade' }, 0);
    skChoose(s, 'A', 0, 0);
    skStroke(s, 'A', line(1, [0, 0], [9, 9]), 500);
    expect(s.strokes[0].at).toBe(500);
    expect(skClear(s, 'A')).toBe('No clearing in this mode.');
    s.points = 8999;
    expect(skStroke(s, 'A', line(2, [0, 0], [9, 9]), 9000)).toBeNull();
    expect(s.strokes.length).toBe(1);
  });
});
