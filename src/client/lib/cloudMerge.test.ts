import { describe, expect, it } from 'vitest';
import { mergeSave, pickSave, sameSave } from './cloudMerge';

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

  it('takes edits made by hand in the console, even with numbers typed as text and keys in another order', () => {
    const base = { coins: 500, owned: ['a'], name: 'Vale' };
    const cloud = pickSave({ owned: ['a', 'galaxy'], name: 'Vale', coins: '9000' });
    const out = mergeSave(base, { coins: 400, owned: ['a'], name: 'Vale' }, cloud);
    expect(out.coins).toBe(8900);
    expect(out.owned).toEqual(['a', 'galaxy']);
    expect(sameSave({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 })).toBe(true);
  });
  it('an old copy of the save on a device never takes constellations or stars away', () => {
    // the device's base saw C6 and ★3, but its own save is an old one (C0, ★1): the account keeps C6 and ★3
    const base = { cons: { 'xmas-wreath': 6, galaxy: 6 }, levels: { galaxy: 3 }, owned: ['galaxy', 'xmas-wreath'] };
    const local = { cons: {}, levels: { galaxy: 1 }, owned: ['galaxy'] };
    const cloud = { cons: { 'xmas-wreath': 6, galaxy: 6 }, levels: { galaxy: 3 }, owned: ['galaxy', 'xmas-wreath'] };
    const out = mergeSave(base, local, cloud);
    expect(out.cons).toEqual({ 'xmas-wreath': 6, galaxy: 6 });
    expect(out.levels).toEqual({ galaxy: 3 });
    expect(out.owned).toEqual(['galaxy', 'xmas-wreath']);
    // a real gain on the device still counts
    const up = mergeSave(base, { ...cloud, cons: { 'xmas-wreath': 6, galaxy: 6, astrolabe: 2 } }, cloud);
    expect(up.cons).toEqual({ 'xmas-wreath': 6, galaxy: 6, astrolabe: 2 });
    // and a constellation added by hand in the console is kept too
    const hand = mergeSave(base, base, { ...cloud, cons: { 'xmas-wreath': 6, galaxy: 6, 'charm-kitten': 6 } });
    expect(hand.cons).toEqual({ 'xmas-wreath': 6, galaxy: 6, 'charm-kitten': 6 });
  });
  it('a Stella spent down to 0 is saved as 0, so a merge in the cloud cannot bring it back', () => {
    // the device lit C1 with its only Stella
    const r = mergeSave({ stellas: { x: 1 }, cons: {} }, { stellas: { x: 0 }, cons: { x: 1 } }, { stellas: { x: 1 }, cons: {} });
    expect(r.stellas).toEqual({ x: 0 });
    expect(r.cons).toEqual({ x: 1 });
    // what a deep-merging cloud keeps from that write is still 0, so the next sync does not give it back
    const cloud = { stellas: { ...{ x: 1 }, ...(r.stellas as object) }, cons: { x: 1 } };
    const again = mergeSave(r, r, cloud);
    expect((again.stellas as Record<string, number>).x).toBe(0);
  });
  it('no skin ever has more Stellas waiting than stars left to light', () => {
    const save = { stellas: { x: 4, y: 9 }, cons: { x: 6, y: 2 } };
    const r = mergeSave(save, save, save);
    expect(r.stellas).toEqual({ x: 0, y: 4 });
  });
});
