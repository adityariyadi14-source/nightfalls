import { it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { BOARD_SETS } from '../lib/boardSkins';
import { MiniBoard, SetSplash, PARTS } from './BoardSets';
import { Board, Backdrop, DemoBoard } from './CipherKit';
import { Jumpscare } from './Jumpscare';
import { tryPath } from '../../wordgrid/engine';
import { RARITY } from '../lib/cosmetics';

it('every board set draws everywhere', () => {
  const b = 'abcdefghijklmnopqrstuvwxy'.split('');
  const counts: Record<string, number> = {};
  const arts = new Set<string>();
  for (const f of BOARD_SETS) {
    counts[f.rarity] = (counts[f.rarity] ?? 0) + 1;
    arts.add(f.board!.art);
    const s = f.board!;
    const h = renderToString(<><MiniBoard def={f} size={80} /><Backdrop skin={s} low /><Board board={b} skin={s} onTry={(p) => tryPath(b, p, new Set(), new Set())} /><DemoBoard skin={s} /><SetSplash s={s} seed={3} /></>);
    expect(h.length).toBeGreaterThan(500);
    expect(PARTS[s.art].splash).toBeTruthy();
  }
  expect(counts).toEqual({ mythical: 2, legendary: 3, epic: 4, rare: 5, common: 6 });
  expect(arts.size).toBe(20);
  expect(renderToString(<Jumpscare until={Date.now() + 3000} onDone={() => {}} />)).toContain('data-cipher-jumpscare');
  expect(RARITY.mythical).toBeTruthy();
});
