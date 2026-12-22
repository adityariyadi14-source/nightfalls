import { it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { BOARD_SETS } from '../lib/boardSkins';
import { MiniBoard, SetSplash, PARTS } from './BoardSets';
import { Board, Backdrop, DemoBoard } from './CipherKit';
import { Jumpscare } from './Jumpscare';
import { tryPath } from '../../wordgrid/engine';
import { BANNERS, RARITY, WISH_GAMES } from '../lib/cosmetics';
import { SN_SKIN } from '../lib/xmas';
import { LN_SKIN } from '../lib/lantern';
import { RMD_SKIN } from '../lib/ramadan';
import { VDAY_SKIN } from '../lib/valentine';

it('every board set draws everywhere', () => {
  const b = 'abcdefghijklmnopqrstuvwxy'.split('');
  const counts: Record<string, number> = {};
  const arts = new Set<string>();
  for (const f of BOARD_SETS) {
    if (f.pool !== 'limited') counts[f.rarity] = (counts[f.rarity] ?? 0) + 1;
    arts.add(f.board!.art);
    const s = f.board!;
    const h = renderToString(<><MiniBoard def={f} size={80} /><Backdrop skin={s} low /><Board board={b} skin={s} onTry={(p) => tryPath(b, p, new Set(), new Set())} /><DemoBoard skin={s} /><SetSplash s={s} seed={3} /></>);
    expect(h.length).toBeGreaterThan(500);
    expect(PARTS[s.art].splash).toBeTruthy();
  }
  expect(counts).toEqual({ mythical: 2, legendary: 3, epic: 4, rare: 5, common: 6 });
  expect(arts.size).toBe(24);
  expect(renderToString(<Jumpscare until={Date.now() + 3000} onDone={() => {}} />)).toContain('data-cipher-jumpscare');
  expect(RARITY.mythical).toBeTruthy();
});

it('each event has its own Legendary board set, on its own banner and in the Night Cipher tab', () => {
  const ev: [string, string][] = [['xmas', SN_SKIN.nc], ['lantern', LN_SKIN.nc], ['ramadan', RMD_SKIN.nc], ['valentine', VDAY_SKIN.nc]];
  const nc = WISH_GAMES.find((g) => g.id === 'nc')!;
  for (const [bid, id] of ev) {
    const f = BOARD_SETS.find((x) => x.id === id)!;
    expect(f).toMatchObject({ rarity: 'legendary', pool: 'limited', slot: 'board' });
    const b = BANNERS.find((x) => x.id === bid)!;
    expect(b.featured).toContain(id);
    expect(b.slots).toContain('board');
    expect(nc.banners).toContain(bid);
  }
  // the Blood Wall never drops them
  expect(BANNERS.find((x) => x.id === 'wall')!.featured.some((id) => ev.some(([, e]) => e === id))).toBe(false);
});
