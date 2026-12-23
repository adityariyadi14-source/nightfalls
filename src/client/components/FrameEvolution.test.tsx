import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Still } from './Still';
import { FRAMES, slotOf } from '../lib/cosmetics';
import { FRAME_DESIGNS, FrameEvolution } from './FrameEvolution';

vi.mock("../lib/motion", () => ({ useCalm: () => false, useSaverLevel: () => 2 }));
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

it('keeps the C6 art but skips loops in thumbnails and moving highlights in battery saver', () => {
  const def = FRAMES.find(f => f.id === 'swan-black')!;
  const frame = <FrameEvolution def={def} size={100} level={6} />;
  const preview = renderToStaticMarkup(frame);
  expect(preview).toContain('evo-lift');
  expect(preview).not.toContain('evo-flow');
  const thumbnail = renderToStaticMarkup(<Still>{frame}</Still>);
  expect(thumbnail).toContain('data-level="6"');
  expect(thumbnail).not.toContain('class="evo-');
  expect(thumbnail.match(/<path /g)?.length).toEqual(preview.match(/<path /g)?.length);
});
