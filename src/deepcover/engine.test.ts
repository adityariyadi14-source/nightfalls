import { describe, expect, it } from 'vitest';
import { ALL_CASES, caseOf, dailyCases, depthOf, emptySeen, endlessCases, markSeen, match, norm, randomCases, repeatWeight, shareText } from './engine';
import { moonState, zoneOf } from './sky';
import { PROMPTS } from './data';

const c = (id: string) => caseOf(PROMPTS.find((p) => p.id === id)!);

describe('Deep Cover', () => {
  it('every case is a real list with one Mole deep in it, and no repeats', () => {
    expect(PROMPTS.length).toBeGreaterThanOrEqual(70);
    for (const p of PROMPTS) {
      const raw = p.list.split('|').map((x) => norm(x.replace(/^\*/, '').split('/')[0]));
      const dup = raw.filter((x, i) => raw.indexOf(x) !== i);
      expect(dup, `${p.id} repeats ${dup.join(', ')}`).toEqual([]);
      const k = caseOf(p);
      expect(k.answers.length, p.id).toBeGreaterThanOrEqual(30);
      const moles = k.answers.filter((a) => a.mole);
      expect(moles.length, `${p.id} has one Mole`).toBe(1);
      expect(moles[0].idx / k.answers.length, `${p.id} Mole is deep`).toBeGreaterThan(0.45);
      expect(k.answers[0].tier).toBe(1);
      expect(k.answers[k.answers.length - 1].tier).toBe(5);
    }
  });

  it('matches names, aliases, prefixes and small typos, but not nonsense', () => {
    expect(match(c('laut'), 'Lumba lumba')?.name).toBe('lumba-lumba');
    expect(match(c('laut'), 'hiu')?.name).toBe('ikan hiu');
    expect(match(c('laut'), 'ikan napoleon')?.name).toBe('ikan napoleon');
    expect(match(c('laut'), 'napoleon')?.name).toBe('ikan napoleon');
    expect(match(c('laut'), 'gurta')?.name).toBe('gurita');
    expect(match(c('tarian'), 'saman')?.name).toBe('tari saman');
    expect(match(c('kota'), 'Jogja')?.name).toBe('yogyakarta');
    expect(match(c('buah'), 'strawberry')?.name).toBe('stroberi');
    expect(match(c('buah'), 'mobil')).toBeNull();
    expect(match(c('buah'), 'a')).toBeNull();
    expect(match(c('unsur'), 'emas')?.tier).toBe(1);
    expect(match(c('laut'), 'krill')?.mole).toBe(true);
  });

  it('rarer answers go deeper', () => {
    const k = c('buah');
    expect(depthOf(match(k, 'apel')!)).toBeLessThan(depthOf(match(k, 'matoa')!));
    expect(depthOf(match(k, 'buah merah')!)).toBe(1500);
  });

  it('the day is the same for everyone and holds seven different cases', () => {
    const a = dailyCases('2026-11-28'), b = dailyCases('2026-11-28'), d = dailyCases('2026-11-29');
    expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(new Set(a.map((x) => x.id)).size).toBe(7);
    expect(a.map((x) => x.id)).not.toEqual(d.map((x) => x.id));
    expect(ALL_CASES().length).toBe(PROMPTS.length);
  });

  it('the share line and the sky', () => {
    const k = c('buah');
    const line = shareText('2026-11-28', [match(k, 'apel'), null, match(k, 'buah merah')], 1010, 'Lautan Awan');
    expect(line).toContain('28/11');
    expect(line).toContain('🌑☁️🌝');
    expect(line).toContain('Lautan Awan');
    expect(zoneOf(0).name).toBe('Atap Kota');
    expect(zoneOf(1500).name).toBe('Lautan Awan');
    expect(zoneOf(25000).name).toBe('Ujung Cerita');
    expect(moonState(0)).toMatchObject({ red: 0, glitch: 0, crack: 0 });
    expect(moonState(7).red).toBe(1);
    expect(moonState(10).glitch).toBe(1);
    expect(moonState(15).crack).toBeCloseTo(0.75);
    expect(moonState(20).crack).toBe(1);
    expect(moonState(21).cycle).toBe(1);
    expect(endlessCases(100).length).toBe(100);
  });

  it('asks recently seen cases rarely, and less rarely as other cases go by', () => {
    expect(repeatWeight(undefined)).toBe(1);
    expect(repeatWeight(0)).toBeCloseTo(0.05);
    expect(repeatWeight(150)).toBeCloseTo(0.2);
    expect(repeatWeight(375)).toBeCloseTo(0.6);
    expect(repeatWeight(600)).toBe(1);
    // one case just seen: over many seven-case draws it should turn up far less often than a fresh one
    const all = ALL_CASES();
    let seen = emptySeen();
    seen = markSeen(seen, all[0].id);
    let mine = 0, other = 0, k = 1;
    const rand = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
    for (let i = 0; i < 20000; i++) { const ids = randomCases(rand, 7, seen).map((c) => c.id); if (ids.includes(all[0].id)) mine++; if (ids.includes(all[1].id)) other++; }
    expect(mine / other).toBeLessThan(0.12);
    expect(mine).toBeGreaterThan(0);
  }, 60000);

  it('keeps an endless run from repeating a case soon after it came up', () => {
    const ids = endlessCases(120).map((c) => c.id);
    expect(new Set(ids.slice(0, 100)).size).toBeGreaterThan(90);
  });
});
