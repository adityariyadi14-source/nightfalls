import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FRAMES, slotOf } from '../lib/cosmetics';
import { FRAME_DESIGNS, FrameEvolution } from './FrameEvolution';

vi.mock("../lib/motion", () => ({ useCalm: () => true }));
it('gives each constellation frame a distinct silhouette and six visible stages', () => {
  const frames = FRAMES.filter(f => slotOf(f) === 'frame' && !f.tone && ['legendary', 'mythical'].includes(f.rarity));
  expect(Object.keys(FRAME_DESIGNS).sort()).toEqual(frames.map(f => f.id).sort());
  const designs = new Set<string>();
  for (const def of frames) {
    const stages = Array.from({ length: 6 }, (_, i) => {
      const svg = renderToStaticMarkup(<FrameEvolution def={def} level={i + 1} size={80} subtle />);
      return svg.slice(svg.indexOf('<g'));
    });
    expect(new Set(stages).size, def.id).toBe(6);
    designs.add(FRAME_DESIGNS[def.id].slice(0, 3).join('/'));
  }
  expect(designs.size).toBe(frames.length);
});
