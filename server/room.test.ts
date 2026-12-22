import { describe, expect, it } from 'vitest';
import { Room } from './room';
import type { Client } from './room';

const ws = () => ({ readyState: 1, OPEN: 1, sent: [] as unknown[], send(m: string) { this.sent.push(JSON.parse(m)); }, close() {} });
const client = (id: string, name: string): Client => ({ ws: ws() as unknown as Client['ws'], guestId: id, name, avatar: 1, roomCode: null, alive: true, fid: 'fid' + id + 'abcd' });

describe('watching a running Mafia game', () => {
  it('a latecomer watches without seeing roles, and gets a seat in the next round', () => {
    const r = new Room('ABCDE', false, 'p1');
    for (let i = 1; i <= 5; i++) expect(r.addPlayer(client('p' + i, 'P' + i))).toBeNull();
    r.updateSettings('p1', { tutorialVideo: false });
    expect(r.startGame('p1')).toBeNull();
    expect(r.status).toBe('playing');
    // someone opens the link now
    expect(r.addPlayer(client('late', 'Late'))).toBeNull();
    expect(r.seats.some((s) => s.id === 'late')).toBe(false);
    const v = r.view('late');
    expect(v.spectating).toBe(true);
    expect(v.game?.me).toBeNull();
    expect(v.game?.players.every((p) => p.alive ? p.role === null : true)).toBe(true);
    expect(r.view('p1').spectators?.map((s) => s.name)).toEqual(['Late']);
    // the game ends and the host starts the next round: the watcher sits down
    r.status = 'ended';
    expect(r.playAgain('p1')).toBeNull();
    expect(r.seats.some((s) => s.id === 'late')).toBe(true);
    expect(r.spectators.length).toBe(0);
  });
  it('other games still turn latecomers away', () => {
    const r = new Room('FGHIJ', false, 'p1');
    r.setGameType?.('p1', 'undercover');
    for (let i = 1; i <= 4; i++) r.addPlayer(client('p' + i, 'P' + i));
    r.startGame('p1');
    if (r.status === 'playing') expect(r.addPlayer(client('late', 'Late'))).toMatch(/in progress/);
  });
});

describe('Night Cipher in a room', () => {
  it('starts after a countdown, scores words, keeps through a save, and ends on the clock', async () => {
    const { snapshotRoom, restoreRoom } = await import('./hub');
    const { buildTrie, solve, SIZE } = await import('../src/wordgrid/engine');
    const { WORDS } = await import('../src/wordgrid/words');
    const r = new Room('NCNCN', false, 'p1');
    r.addPlayer(client('p1', 'P1'));
    expect(r.setGameType('p1', 'cipher')).toBeNull();
    expect(r.startGame('p1')).toMatch(/at least 2/);
    r.addPlayer(client('p2', 'P2'));
    expect(r.updateNcSettings('p1', { seconds: 60 })).toBeNull();
    expect(r.startGame('p1')).toBeNull();
    expect(r.view('p1').maxPlayers).toBe(8);
    const g = r.nc!;
    expect(r.view('p2').nc?.board.every((l) => l === '')).toBe(true);
    g.startsAt = Date.now() - 1; // skip the countdown
    // the longest word on the board, traced
    const word = solve(g.board, buildTrie(WORDS.split('\n')))[0];
    const nb = (i: number) => [-1, 0, 1].flatMap((dr) => [-1, 0, 1].map((dc) => [Math.floor(i / SIZE) + dr, (i % SIZE) + dc])).filter(([a, b]) => a >= 0 && b >= 0 && a < SIZE && b < SIZE).map(([a, b]) => a * SIZE + b).filter((j) => j !== i);
    const go = (p: number[]): number[] | null => { if (p.length === word.length) return p; for (const j of p.length ? nb(p[p.length - 1]) : g.board.map((_, i) => i)) if (!p.includes(j) && g.board[j] === word[p.length]) { const q = go([...p, j]); if (q) return q; } return null; };
    expect(r.ncAction('p2', { a: 'word', path: go([])! })).toBeNull();
    const v = r.view('p1').nc!;
    expect(v.players[0].id).toBe('p2');
    expect(v.players[0].found).toBeNull();
    // a server restart keeps the round
    const fresh = new Room('NCNCN', false, 'p1');
    restoreRoom(fresh, snapshotRoom(r));
    expect(fresh.nc?.players.find((p) => p.id === 'p2')?.found).toEqual([word]);
    g.endsAt = Date.now() - 1;
    r.tick(Date.now());
    expect(r.status).toBe('ended');
    expect(r.view('p1').nc?.players[0].found).toEqual([word]);
    expect(r.playAgain('p1')).toBeNull();
    expect(r.nc).toBeNull();
  });
});
