import { describe, expect, it } from 'vitest';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const { setPrefs, getPrefs } = await import('./prefs');
const C = await import('./cosmetics');

describe('a frame and its colours (battle-pass level 60)', () => {
  it('Eclipse is a colour of Moon’s Crown, Champion of the Arcade Cabinet', () => {
    expect(C.toneBase('bp1-crown2')).toBe('bp1-crown');
    expect(C.toneBase('bp2-cab2')).toBe('bp2-cab');
    expect(C.colourways('bp1-crown').map((c) => c.name)).toEqual(['Gold', 'Eclipse']);
    expect(C.colourways('bp2-cab2').map((c) => c.id)).toEqual(['bp2-cab', 'bp2-cab2']);
    expect(C.colourways('moth-bp1')).toEqual([]);
    expect(C.itemById('bp1-crown2')?.name).toBe(C.itemById('bp1-crown')?.name);
  });
  it('counts a frame once, whatever colours of it are owned', () => {
    expect(C.ownedCount(['bp1-crown', 'bp1-crown2', 'moth-bp1'])).toBe(2);
  });
  it('a player who had Eclipse Crown keeps wearing it, owns the frame, and the colours share their stars', () => {
    setPrefs({ owned: ['bp1-crown2'], frame: 'bp1-crown2', levels: { 'bp1-crown2': 3 } } as any);
    C.settleTones();
    const p = getPrefs();
    expect(p.owned).toEqual(expect.arrayContaining(['bp1-crown', 'bp1-crown2']));
    expect(p.frame).toBe('bp1-crown2');
    expect(p.levels?.['bp1-crown']).toBe(3);
    // nothing to do a second time
    C.settleTones();
    expect(getPrefs().owned?.filter((x) => x === 'bp1-crown')).toHaveLength(1);
  });
  it('raising the frame a star raises its colours too', () => {
    setPrefs({ owned: ['bp2-cab', 'bp2-cab2'], levels: {}, shards: 100000 } as any);
    expect(C.upgradeFrame('bp2-cab')).toBe(true);
    expect(getPrefs().levels?.['bp2-cab2']).toBe(2);
  });
});
