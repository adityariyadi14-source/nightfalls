import { describe, expect, it } from 'vitest';
import { buildDcView, createDcGame, dcChecking, dcGuess, DC_CHECK_GRACE_MS, dcRemovePlayer, dcTick, defaultDcSettings, DC_FLY_MS, sanitizeDcSettings, validateDc } from './multi';
import { ALL_CASES, TRIES } from './engine';

const P = (id: string, host = false) => ({ id, name: id, avatar: 0, isHost: host, connected: true });
const first = (g: ReturnType<typeof createDcGame>) => ALL_CASES().find((c) => c.id === g.caseIds[g.round])!;

describe('Deep Cover together', () => {
  it('fits two to six players', () => {
    expect(validateDc(1)).toBeTruthy();
    expect(validateDc(2)).toBeNull();
    expect(validateDc(6)).toBeNull();
    expect(validateDc(7)).toBeTruthy();
    expect(sanitizeDcSettings(defaultDcSettings(), { rounds: 99 as 5, seconds: 60 })).toEqual({ rounds: 7, seconds: 60, mode: 'classic' });
  });

  it('hides answers until everyone is done, then flies everyone together', () => {
    const g = createDcGame([P('a', true), P('b'), P('c')], { rounds: 5, seconds: 45 }, 0);
    expect(g.caseIds.length).toBe(5);
    const c = first(g);
    const rare = c.answers[c.answers.length - 1];
    expect(dcGuess(g, 'a', c.answers[0].name, 10)).toBeNull();
    expect(g.phase).toBe('answer');
    // b sees that a is done, but not what a said
    const vb = buildDcView(g, 'b');
    const a = vb.players.find((p) => p.id === 'a')!;
    expect(a.entry.done).toBe(true);
    expect(a.entry.pick).toBeNull();
    expect(a.total).toBe(0);
    // a sees their own
    expect(buildDcView(g, 'a').players.find((p) => p.id === 'a')!.entry.pick).toBe(c.answers[0].name);
    dcGuess(g, 'b', rare.name, 20);
    // c misses six times: done, and the round lands
    for (let k = 0; k < TRIES; k++) dcGuess(g, 'c', `zzqx${k}nope`, 30);
    expect(g.phase).toBe('fly');
    const v = buildDcView(g, 'c');
    expect(v.players.find((p) => p.id === 'b')!.entry.pick).toBe(rare.name);
    expect(v.players.find((p) => p.id === 'b')!.total).toBeGreaterThan(v.players.find((p) => p.id === 'a')!.total);
    expect(v.players.find((p) => p.id === 'c')!.total).toBe(0);
    expect(v.players.find((p) => p.id === 'c')!.tiers).toEqual([0]);
    // after the flight: next case
    expect(dcTick(g, 30 + DC_FLY_MS)).toBe(true);
    expect(g.round).toBe(1);
    expect(g.phase).toBe('answer');
  });

  it('lands on time even if someone never answers, and ends after the last case', () => {
    const g = createDcGame([P('a', true), P('b')], { rounds: 5, seconds: 30 }, 0);
    let now = 0;
    for (let r = 0; r < 5; r++) {
      now += 30_000;
      expect(dcTick(g, now)).toBe(true);
      expect(g.phase).toBe('fly');
      now += DC_FLY_MS;
      dcTick(g, now);
    }
    expect(g.phase).toBe('gameOver');
    expect(buildDcView(g, 'a').recap?.length).toBe(5);
  });

  it('does not wait for a player who left', () => {
    const g = createDcGame([P('a', true), P('b')], { rounds: 5, seconds: 45 }, 0);
    dcGuess(g, 'a', first(g).answers[0].name, 5);
    dcRemovePlayer(g, 'b', 6);
    expect(g.phase).toBe('fly');
  });

  it('takes the AI checker’s verdict for answers the files lack, and waits for it a little past the clock', () => {
    const g = createDcGame([P('a', true), P('b')], { rounds: 5, seconds: 30 }, 0);
    dcGuess(g, 'a', first(g).answers[0].name, 5);
    // b's phone asks the checker; the clock runs out meanwhile
    dcChecking(g, 'b');
    expect(dcTick(g, 30_000)).toBe(false);
    expect(g.phase).toBe('answer');
    dcGuess(g, 'b', 'sesuatu yang baru', 31_000, { name: 'sesuatu yang baru', tier: 4 });
    expect(g.phase).toBe('fly');
    const b = buildDcView(g, 'a').players.find((p) => p.id === 'b')!;
    expect(b.entry.pick).toBe('sesuatu yang baru');
    expect(b.entry.tier).toBe(4);
    expect(b.total).toBe(600);
    // a verdict claiming the secret answer is not taken
    const h = createDcGame([P('a', true)], { rounds: 5, seconds: 30 }, 0);
    dcGuess(h, 'a', 'zzqx nope', 1, { name: 'x', tier: 6 });
    expect(h.entries[0].a.done).toBe(false);
    expect(h.entries[0].a.tries).toBe(1);
    // a checker that never answers does not hold the room forever
    const k = createDcGame([P('a', true), P('b')], { rounds: 5, seconds: 30 }, 0);
    dcChecking(k, 'a');
    expect(dcTick(k, 30_000 + DC_CHECK_GRACE_MS)).toBe(true);
    expect(k.phase).toBe('fly');
  });
});

describe('Deep Cover special modes', () => {
  const nonMole = (g: ReturnType<typeof createDcGame>) => first(g).answers.filter((a) => !a.mole);
  it('No Twins: the same answer flies nobody', () => {
    const g = createDcGame([P('a', true), P('b'), P('c')], { rounds: 5, seconds: 45, mode: 'twins' }, 0);
    const [x, y] = nonMole(g);
    dcGuess(g, 'a', x.name, 10); dcGuess(g, 'b', x.name, 10); dcGuess(g, 'c', y.name, 10);
    expect(g.phase).toBe('fly');
    const row = g.entries[0];
    expect(row.a.twin && row.b.twin).toBe(true);
    expect(g.totals.a).toBe(0);
    expect(g.totals.c).toBeGreaterThan(0);
  });
  it('Locked Letter: answers must start with the letter, and a hit flies higher', () => {
    const g = createDcGame([P('a', true), P('b')], { rounds: 5, seconds: 45, mode: 'letter' }, 0, () => 0.3);
    const L = buildDcView(g, 'a').letter!;
    expect(L).toMatch(/^[a-z]$/);
    const ok = nonMole(g).find((a) => a.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')[0] === L)!;
    const bad = nonMole(g).find((a) => a.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')[0] !== L);
    if (bad) expect(dcGuess(g, 'a', bad.name, 5)).toMatch(/must start with/);
    dcGuess(g, 'a', ok.name, 6);
    expect(g.entries[0].a.depth).toBeGreaterThan(0);
  });
  it('One Shot: one try a case', () => {
    const g = createDcGame([P('a', true), P('b')], { rounds: 5, seconds: 45, mode: 'one' }, 0);
    dcGuess(g, 'a', 'zzqqxx not a thing', 5);
    expect(g.entries[0].a.done).toBe(true);
    expect(g.entries[0].a.depth).toBe(0);
  });
});
