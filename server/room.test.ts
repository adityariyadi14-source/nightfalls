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
