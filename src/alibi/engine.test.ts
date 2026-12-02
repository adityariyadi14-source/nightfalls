import { describe, expect, it } from 'vitest';
import { alNext, alPick, alRemovePlayer, alTick, alVote, AL_ANSWER_S, AL_REVEAL_MS, buildAlView, caughtOf, createAlGame, dailyWitness, sanitizeAlSettings, defaultAlSettings, validateAl } from './engine';
import { STORIES } from './stories';

const P = (id: string, host = false) => ({ id, name: id, avatar: 0, isHost: host, connected: true });
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('Alibi', () => {
  it('every story is complete: a scene, a place, six questions with four different answers', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(16);
    for (const s of STORIES) {
      expect(s.text.length, s.id).toBeGreaterThan(200);
      expect(s.qs.length, s.id).toBe(6);
      for (const q of s.qs) expect(new Set([q.a, ...q.wrong]).size, `${s.id}: ${q.q}`).toBe(4);
    }
    expect(new Set(STORIES.map((s) => s.id)).size).toBe(STORIES.length);
  });

  it('fits three to eight players', () => {
    expect(validateAl(2)).toBeTruthy();
    expect(validateAl(3)).toBeNull();
    expect(validateAl(8)).toBeNull();
    expect(validateAl(9)).toBeTruthy();
    expect(sanitizeAlSettings(defaultAlSettings(), { questions: 9 as 3, read: 60 })).toEqual({ questions: 4, read: 60 });
  });

  it('hides the story from the culprit, the picks until all are in, and catches a culprit who guesses wrong', () => {
    const g = createAlGame([P('a', true), P('b'), P('c'), P('d')], { questions: 3, read: 30 }, 0, rng(7));
    const culprit = g.culpritId;
    const witness = g.players.find((p) => p.id !== culprit)!.id;
    expect(buildAlView(g, culprit).text).toBeNull();
    expect(buildAlView(g, culprit).me).toBe('culprit');
    expect(buildAlView(g, witness).text).toContain(' ');
    // reading ends on time
    expect(alTick(g, 30_000)).toBe(true);
    expect(g.phase).toBe('question');
    let now = 30_000;
    for (let k = 0; k < 3; k++) {
      const right = g.questions[k].correct;
      for (const p of g.players) if (p.id !== culprit) alPick(g, p.id, right, now);
      // nobody sees a pick before everyone answers
      expect(buildAlView(g, culprit).players.find((p) => p.id === witness)!.pick).toBeNull();
      expect(buildAlView(g, culprit).players.find((p) => p.id === witness)!.picked).toBe(true);
      alPick(g, culprit, (right + 1) % 4, now);
      expect(g.phase).toBe('reveal');
      expect(buildAlView(g, culprit).question!.correct).toBe(right);
      now += AL_REVEAL_MS;
      alTick(g, now);
    }
    expect(g.phase).toBe('vote');
    expect(alVote(g, witness, witness, now)).toBeTruthy();
    for (const p of g.players) alVote(g, p.id, p.id === culprit ? witness : culprit, now);
    expect(g.phase).toBe('gameOver');
    const v = buildAlView(g, witness);
    expect(v.result).toMatchObject({ caught: culprit, culpritId: culprit, witnessesWin: true });
    expect(v.recap!.length).toBe(3);
    expect(v.players.find((p) => p.id === culprit)!.culprit).toBe(true);
  });

  it('lets the culprit go on a tied vote, and runs on the clock when people do not answer', () => {
    const g = createAlGame([P('a', true), P('b'), P('c'), P('d')], { questions: 3, read: 30 }, 0, rng(3));
    alNext(g, 'a', 1000);
    expect(g.phase).toBe('question');
    let now = 1000;
    for (let k = 0; k < 3; k++) { now += AL_ANSWER_S * 1000; alTick(g, now); now += AL_REVEAL_MS; alTick(g, now); }
    expect(g.phase).toBe('vote');
    g.votes = { a: 'b', b: 'a', c: 'd', d: 'c' };
    expect(caughtOf(g)).toBeNull();
    now += 60_000; alTick(g, now);
    expect(buildAlView(g, 'a').result!.witnessesWin).toBe(g.culpritId === null);
  });

  it('ends with the witnesses winning if the culprit leaves', () => {
    const g = createAlGame([P('a', true), P('b'), P('c')], { questions: 3, read: 30 }, 0, rng(11));
    alRemovePlayer(g, g.culpritId, 5);
    expect(g.phase).toBe('gameOver');
    expect(buildAlView(g, g.players.find((p) => p.id !== g.culpritId)!.id).result!.witnessesWin).toBe(true);
  });

  it('gives everyone the same daily story', () => {
    const a = dailyWitness('2026-12-01'), b = dailyWitness('2026-12-01');
    expect(a.story.id).toBe(b.story.id);
    expect(a.questions.map((q) => q.options.join())).toEqual(b.questions.map((q) => q.options.join()));
    expect(a.questions.length).toBe(6);
  });
});
