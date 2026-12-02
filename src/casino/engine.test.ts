import { describe, expect, it } from 'vitest';
import {
  bjDeal, bjDouble, bjHit, bjStand, closeness, colorOf, dicePay, freshDay, handValue, heatFor, heistLoot, isBlackjack,
  roulettePay, shoe, slotsPay, SYMS, vaultCode, WHEEL
} from './engine';
import type { Card, Sym } from './engine';

const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const c = (r: number, s = 0): Card => ({ r, s });

describe('Casino Heist', () => {
  it('counts blackjack hands, aces soft and hard', () => {
    expect(handValue([c(1), c(13)]).total).toBe(21);
    expect(isBlackjack([c(1), c(12)])).toBe(true);
    expect(handValue([c(1), c(1), c(9)]).total).toBe(21);
    expect(handValue([c(1), c(9), c(5)])).toEqual({ total: 15, soft: false });
    expect(handValue([c(10), c(9), c(5)]).total).toBe(24);
  });

  it('plays blackjack hands to a sane end and pays right', () => {
    const rng = seeded(7);
    let back = 0, staked = 0;
    for (let i = 0; i < 4000; i++) {
      const g = bjDeal(10, rng);
      // a simple strategy: hit below 17, double on 11
      if (g.phase === 'play' && handValue(g.player).total === 11) bjDouble(g, rng);
      while (g.phase === 'play' && handValue(g.player).total < 17) bjHit(g, rng);
      bjStand(g, rng);
      expect(g.phase).toBe('done');
      expect(handValue(g.dealer).total >= 17 || g.outcome === 'bust' || isBlackjack(g.player) || isBlackjack(g.dealer)).toBe(true);
      staked += g.bet; back += g.payout;
      if (g.outcome === 'blackjack') expect(g.payout).toBe(25);
      if (g.outcome === 'push') expect(g.payout).toBe(g.bet);
    }
    const rtp = back / staked;
    expect(rtp).toBeGreaterThan(0.88);
    expect(rtp).toBeLessThan(1.02);
  });

  it('a fixed deck plays out exactly', () => {
    // pop() takes from the end: player 10, dealer 9, player 7, dealer 8 → 17 v 17 push
    const deck = [c(2), c(3), c(4), c(5), c(6), c(2), c(3), c(4), c(5), c(6), c(2), c(3), c(4), c(5), c(6), c(8), c(7), c(9), c(10)];
    const g = bjDeal(20, () => 0.5, deck);
    bjStand(g, () => 0.5);
    expect(g.outcome).toBe('push');
    expect(g.payout).toBe(20);
  });

  it('roulette pays the table and keeps a small edge', () => {
    expect(WHEEL.length).toBe(37);
    expect(new Set(WHEEL).size).toBe(37);
    expect(colorOf(0)).toBe('green');
    expect(roulettePay({ k: 'num', n: 17 }, 17, 10)).toBe(360);
    expect(roulettePay({ k: 'red' }, 1, 10)).toBe(20);
    expect(roulettePay({ k: 'red' }, 0, 10)).toBe(0);
    expect(roulettePay({ k: 'dozen', d: 2 }, 36, 10)).toBe(30);
    // every bet returns 36/37 of the stake on average
    for (const b of [{ k: 'red' }, { k: 'odd' }, { k: 'high' }, { k: 'dozen', d: 1 }, { k: 'num', n: 5 }] as const) {
      const back = WHEEL.reduce((a, n) => a + roulettePay(b, n, 1), 0);
      expect(back).toBe(36);
    }
  });

  it('slots and dice return most of the stake but not all', () => {
    const p = (id: Sym) => SYMS.find((s) => s.id === id)!.weight / SYMS.reduce((a, s) => a + s.weight, 0);
    let rtp = 0;
    for (const a of SYMS) for (const b of SYMS) for (const d of SYMS) rtp += p(a.id) * p(b.id) * p(d.id) * slotsPay([a.id, b.id, d.id], 1);
    expect(rtp).toBeGreaterThan(0.85);
    expect(rtp).toBeLessThan(1);
    let dice = { under: 0, seven: 0, over: 0 };
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (const k of ['under', 'seven', 'over'] as const) dice[k] += dicePay(k, [a, b], 1) / 36;
    expect(dice.seven).toBeCloseTo(30 / 36);
    expect(dice.under).toBeCloseTo(30 / 36);
  });

  it('the vault, the heat and the day', () => {
    const code = vaultCode(seeded(3));
    expect(code).toHaveLength(3);
    expect(closeness(code[0], code[0])).toBe(1);
    expect(closeness(39, 1)).toBeGreaterThan(0.5); // wraps round
    expect(heatFor(0, 10)).toBe(0);
    expect(heatFor(360, 10)).toBeGreaterThan(heatFor(20, 10));
    expect(heistLoot(40).chips).toBeGreaterThan(heistLoot(1).chips);
    const s = freshDay(undefined, '2026-11-28');
    expect(s.chips).toBe(1000);
    expect(freshDay({ ...s, chips: 40 }, '2026-11-29').chips).toBe(1000);
    expect(freshDay({ ...s, chips: 5000 }, '2026-11-29').chips).toBe(5000);
    expect(shoe(seeded(1)).length).toBe(208);
  });
});
