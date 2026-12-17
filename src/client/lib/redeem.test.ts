import { describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

vi.mock('./socialCloud', () => ({ getCode: async (c: string) => (c === 'MOONTEST' ? { moonstone: 100, stardust: 50 } : null) }));

const { redeemCode } = await import('./redeem');
const { setPrefs } = await import('./prefs');
const { wallet } = await import('./cosmetics');

describe('redeem codes', () => {
  it('a code can give Moonstone, once per account', async () => {
    setPrefs({ moonstones: 10, coins: 0, redeemed: [] } as any);
    const r = await redeemCode('moontest');
    expect(r.ok && r.got.moonstone).toBe(100);
    expect(wallet().moonstones).toBe(110);
    expect((await redeemCode('MOONTEST')).ok).toBe(false);
    expect(wallet().moonstones).toBe(110);
  });
});
