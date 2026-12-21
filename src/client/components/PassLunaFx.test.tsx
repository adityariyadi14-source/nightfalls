import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Luna } from './Luna';
import { PassMoonArt, hasPassFx, liftOff } from './PassLunaFx';
import { itemById } from '../lib/cosmetics';

const PASS = ['moth-bp1', 'moth-bp1b', 'moth-bp2', 'moth-bp2b'];

describe('battle-pass Lunas in the game', () => {
  it('all four have moods, a flight and a moon', () => {
    for (const id of PASS) expect(hasPassFx(itemById(id)!.moth)).toBe(true);
  });
  it('each mood changes how she looks, and flying adds her own trail', () => {
    for (const id of PASS) {
      const s = itemById(id)!.moth!;
      const calm = renderToStaticMarkup(<Luna skin={s} size={100} />);
      for (const mood of ['miss', 'hurry', 'lost', 'late'] as const) expect(renderToStaticMarkup(<Luna skin={s} size={100} mood={mood} />)).not.toBe(calm);
      expect(renderToStaticMarkup(<Luna skin={s} size={100} flying />)).not.toBe(calm);
    }
  });
  it('every pass skin dresses the moon', () => {
    for (const fx of ['thief', 'kitsune', 'token', 'robo']) expect(renderToStaticMarkup(<PassMoonArt fx={fx} size={100} />)).toContain('<svg');
  });
});

describe('the Sky Voyage and Dandelion Breeze Mythicals in the game', () => {
  const MYTH = ['moth-balloon', 'moth-kite', 'moth-dandelion', 'moth-humming'];
  it('pull faces for every mood, take a pose of their own while climbing and dress the moon', async () => {
    const { hasMoodFx } = await import('./PassLunaFx');
    for (const id of MYTH) {
      const s = itemById(id)!.moth!;
      expect(hasMoodFx(s)).toBe(true);
      expect(hasPassFx(s)).toBe(false);
      const calm = renderToStaticMarkup(<Luna skin={s} size={100} />);
      for (const mood of ['miss', 'hurry', 'lost', 'late'] as const) expect(renderToStaticMarkup(<Luna skin={s} size={100} mood={mood} />)).not.toBe(calm);
      expect(renderToStaticMarkup(<Luna skin={s} size={100} flying rising />)).not.toBe(renderToStaticMarkup(<Luna skin={s} size={100} flying />));
      expect(renderToStaticMarkup(<PassMoonArt fx={s.fx!} size={100} />)).toContain('<path');
    }
  });
  it('each one lifts off its own way, in the game alone and in a room alike', () => {
    for (const id of PASS) expect(liftOff(itemById(id)!.moth, 2)).not.toBeNull();
    expect(liftOff(itemById('moth-bp1b')!.moth, 2)).toHaveProperty('scale');
    expect(liftOff(undefined, 2)).toBeNull();
  });
});
