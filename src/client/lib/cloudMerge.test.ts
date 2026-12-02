import { describe, expect, it } from 'vitest';
import { mergeSave } from './cloudMerge';

describe('cloud save merge', () => {
  it('coins spent on one phone stay spent when an old phone syncs', () => {
    const base = { coins: 1000, owned: ['wood'] };
    const cloud = { coins: 840, owned: ['wood', 'galaxy'] }; // phone A pulled and pushed
    const phoneB = { coins: 1000, owned: ['wood'] }; // phone B still shows the old balance
    expect(mergeSave(base, phoneB, cloud).coins).toBe(840);
  });
  it('coins earned on the old phone are added, not lost', () => {
    const r = mergeSave({ coins: 1000 }, { coins: 1020 }, { coins: 840 });
    expect(r.coins).toBe(860);
  });
  it('owned skins come from both sides, and a frame changed on this phone wins', () => {
    const r = mergeSave({ owned: ['a'], frame: 'a' }, { owned: ['a', 'b'], frame: 'b' }, { owned: ['a', 'c'], frame: 'a' });
    expect(r.owned).toEqual(['a', 'c', 'b']);
    expect(r.frame).toBe('b');
  });
  it('constellations and shards merge key by key as differences', () => {
    const r = mergeSave({ stellas: { x: 2 }, moonShards: 5 }, { stellas: { x: 1 }, moonShards: 8 }, { stellas: { x: 3, y: 1 }, moonShards: 5 });
    expect(r.stellas).toEqual({ x: 2, y: 1 });
    expect(r.moonShards).toBe(8);
  });
  it('a balance never goes below zero', () => {
    expect(mergeSave({ coins: 200 }, { coins: 40 }, { coins: 40 }).coins).toBe(0);
  });
});
