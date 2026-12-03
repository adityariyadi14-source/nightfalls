/* ============================================================ when each word is spoken
 * Subtitles follow the narrator: the recording is read for its pauses (the loudness, 20 ms at a time), the
 * sentence is split at its punctuation, and every pause in the text is matched to a pause in the voice. The
 * words in between share the time by their length. Works for any recording, in any language, with no
 * timing file to keep up to date. */

export type Seg = { start: number; end: number };

/** The stretches of speech in a recording, in seconds from `from` (where playback starts). */
export function speechSegments(samples: Float32Array, rate: number, from = 0): Seg[] {
  const win = Math.max(1, Math.round(rate * 0.02));
  const rms: number[] = [];
  for (let i = Math.round(from * rate); i < samples.length; i += win) {
    let s = 0;
    const end = Math.min(samples.length, i + win);
    for (let j = i; j < end; j++) s += samples[j] * samples[j];
    rms.push(Math.sqrt(s / Math.max(1, end - i)));
  }
  if (!rms.length) return [];
  const sorted = [...rms].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * 0.95)] || 0;
  const th = Math.max(0.008, loud * 0.12);
  const raw: Seg[] = [];
  let open = -1;
  rms.forEach((v, k) => {
    if (v >= th && open < 0) open = k;
    if (v < th && open >= 0) { raw.push({ start: open * 0.02, end: k * 0.02 }); open = -1; }
  });
  if (open >= 0) raw.push({ start: open * 0.02, end: rms.length * 0.02 });
  // join stretches split by a breath shorter than 0.14 s, drop clicks
  const out: Seg[] = [];
  for (const s of raw) {
    const last = out[out.length - 1];
    if (last && s.start - last.end < 0.14) last.end = s.end;
    else out.push({ ...s });
  }
  return out.filter((s) => s.end - s.start >= 0.08);
}

const PAUSE = /[.,!?…;:]$|\.\.\.$/;
const weight = (w: string) => Math.max(2, w.replace(/[^\p{L}\p{N}]/gu, '').length + 1);

/** When each word of `text` starts, in seconds from the start of playback. */
export function wordTimes(text: string, segs: Seg[], fallbackSecs = 0): number[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const w = words.map(weight);
  const sumW = (a: number, b: number) => w.slice(a, b).reduce((x, y) => x + y, 0);
  const total = sumW(0, words.length);
  if (!segs.length) {
    const end = fallbackSecs || words.length * 0.38;
    let acc = 0;
    return w.map((x) => { const t = (end * acc) / total; acc += x; return t; });
  }
  // speech time (pauses left out) <-> real time
  const speechAt = (real: number) => segs.reduce((a, s) => a + Math.max(0, Math.min(real, s.end) - s.start), 0);
  const realAt = (st: number) => {
    let left = st;
    // a moment exactly at the end of a stretch belongs to the start of the next one
    for (const s of segs) { const d = s.end - s.start; if (left < d - 1e-6) return s.start + left; left -= d; }
    return segs[segs.length - 1].end;
  };
  const speech = speechAt(Infinity);
  const gaps = segs.slice(0, -1).map((s, j) => ({ at: s.end, next: segs[j + 1].start, len: segs[j + 1].start - s.end }));
  const breaks: number[] = [];
  words.forEach((x, i) => { if (i < words.length - 1 && PAUSE.test(x)) breaks.push(i + 1); });

  // match pauses in the text to pauses in the voice: every in-order pairing is tried, and the one where each
  // phrase takes about the time its length asks for wins. A long pause left unmatched, or a comma read
  // without a pause, costs a little.
  type Pair = [number, number]; // [break index, gap index]
  let best: Pair[] = [], bestCost = Infinity;
  const cost = (pairs: Pair[]) => {
    let c = 0, a = 0, from = segs[0].start;
    const chunk = (b: number, to: number) => { const exp = (sumW(a, b) / total) * speech; const got = speechAt(to) - speechAt(from); c += (got - exp) ** 2; };
    for (const [bi, gi] of pairs) { chunk(breaks[bi], gaps[gi].at); a = breaks[bi]; from = gaps[gi].next; }
    chunk(words.length, segs[segs.length - 1].end);
    const usedG = new Set(pairs.map((p) => p[1]));
    gaps.forEach((g, gi) => { if (!usedG.has(gi)) c += 0.6 * g.len; });
    c += 0.04 * (breaks.length - pairs.length);
    return c;
  };
  const walk = (bi: number, gi: number, pairs: Pair[]) => {
    const c = cost(pairs);
    if (c < bestCost) { bestCost = c; best = [...pairs]; }
    for (let b = bi; b < breaks.length; b++) for (let g = gi; g < gaps.length; g++) { pairs.push([b, g]); walk(b + 1, g + 1, pairs); pairs.pop(); }
  };
  if (breaks.length * gaps.length <= 120) walk(0, 0, []);

  // within each phrase, words share its speech time by their length
  const times = new Array<number>(words.length).fill(0);
  const spread = (a: number, b: number, fromReal: number, toReal: number) => {
    const s0 = speechAt(fromReal), s1 = speechAt(toReal), sum = sumW(a, b) || 1;
    let acc = 0;
    for (let i = a; i < b; i++) { times[i] = realAt(s0 + ((s1 - s0) * acc) / sum); acc += w[i]; }
  };
  let a = 0, from = segs[0].start;
  for (const [bi, gi] of best) { spread(a, breaks[bi], from, gaps[gi].at); a = breaks[bi]; from = gaps[gi].next; }
  spread(a, words.length, from, segs[segs.length - 1].end);
  return times;
}
