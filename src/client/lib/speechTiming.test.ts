import { describe, expect, it } from 'vitest';
import { speechSegments, wordTimes } from './speechTiming';

/** A fake recording: tone where there is speech, silence in the pauses. */
function voice(rate: number, parts: [number, number][]) {
  const end = parts[parts.length - 1][1] + 0.3;
  const f = new Float32Array(Math.round(end * rate));
  for (const [a, b] of parts) for (let i = Math.round(a * rate); i < Math.round(b * rate); i++) f[i] = 0.4 * Math.sin(i * 0.2);
  return f;
}

describe('subtitles that follow the voice', () => {
  it('finds the stretches of speech and the pauses between them', () => {
    const segs = speechSegments(voice(8000, [[0, 1.6], [2.5, 3.8], [4.5, 6.2]]), 8000);
    expect(segs).toHaveLength(3);
    expect(segs[1].start).toBeCloseTo(2.5, 1);
    expect(segs[2].end).toBeCloseTo(6.2, 1);
  });
  it('a breath inside a phrase does not split it, and the first word after a pause starts when the voice does', () => {
    const segs = speechSegments(voice(8000, [[0, 1.6], [1.7, 2.4], [3.4, 5]]), 8000);
    expect(segs).toHaveLength(2);
    const t = wordTimes('Selamat datang di Nightfalls. Kota ini terlihat tenang.', segs);
    expect(t[0]).toBeCloseTo(0, 1);
    expect(t[4]).toBeCloseTo(3.4, 1); // "Kota" after the pause
    expect(t[3]).toBeLessThan(2.4);
  });
  it('matches each sentence to its own pause even when sentence lengths mislead', () => {
    // "Lalu kalian berdiskusi. Siapa yang mencurigakan? Hati-hati... Mafia juga ikut bicara."
    const segs = speechSegments(voice(8000, [[0, 1.5], [1.95, 3.2], [3.8, 4.65], [5.4, 7]]), 8000);
    const t = wordTimes('Lalu kalian berdiskusi. Siapa yang mencurigakan? Hati-hati... Mafia juga ikut bicara.', segs);
    expect(t[3]).toBeCloseTo(1.95, 1); // Siapa
    expect(t[6]).toBeCloseTo(3.8, 1); // Hati-hati...
    expect(t[7]).toBeCloseTo(5.4, 1); // Mafia
  });
  it('without any pauses the words share the whole length', () => {
    const t = wordTimes('one two three', [], 3);
    expect(t[0]).toBe(0);
    expect(t[2]).toBeGreaterThan(t[1]);
    expect(t[2]).toBeLessThan(3);
  });
});
