import { describe, it, expect } from 'vitest';
import { ucPoints, UC_POINTS, buildUcView, createUcGame, currentSpeaker, defaultUcSettings, ucAck, ucAdvance, ucClue, ucGuess, ucTick, ucVote, validateUc, normalizeWord } from './engine';
import { WORDS_EN, WORDS_ID, WORDS_ID_DEEP, WORDS_ID_FUNNY, wordList } from './words';

const lobby = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: i }));
const start = (n: number, over: Partial<ReturnType<typeof defaultUcSettings>> = {}, seed = 7) => {
  const s = createUcGame(lobby(n), { ...defaultUcSettings(n), ...over }, seed, 0);
  s.players.forEach((p) => ucAck(s, p.id));
  ucTick(s, 1);
  return s;
};
const allClues = (s: ReturnType<typeof start>) => {
  while (s.phase === 'clues') expect(ucClue(s, currentSpeaker(s)!, `hint ${s.turn}`, 10)).toBeNull();
};

describe('undercover', () => {
  it('deals one word to civilians, a different one to the undercover, none to the blank', () => {
    const s = createUcGame(lobby(7), defaultUcSettings(7), 3, 0);
    const civ = s.players.filter((p) => p.role === 'civilian');
    const uc = s.players.filter((p) => p.role === 'undercover');
    const bl = s.players.filter((p) => p.role === 'blank');
    expect(uc.length).toBe(2);
    expect(bl.length).toBe(1);
    expect(new Set(civ.map((p) => p.word)).size).toBe(1);
    expect(uc[0].word).not.toBe(civ[0].word);
    expect(bl[0].word).toBeNull();
    // the undercover cannot tell they are the undercover from their view
    expect(buildUcView(s, uc[0].id).me!.role).toBeNull();
    expect(buildUcView(s, bl[0].id).me!.blank).toBe(true);
    expect(buildUcView(s, civ[0].id).players.every((p) => p.role === null)).toBe(true);
  });

  it('runs clue turns in order, then discussion, then the vote', () => {
    const s = start(5);
    expect(s.phase).toBe('clues');
    expect(s.players.find((p) => p.id === s.order[0])!.role).not.toBe('blank');
    const sp = currentSpeaker(s)!;
    const other = s.players.find((p) => p.id !== sp)!.id;
    expect(ucClue(s, other, 'nope', 5)).toMatch(/turn/);
    const word = s.players.find((p) => p.id === sp)!.word;
    if (word) expect(ucClue(s, sp, `it is ${word}!`, 5)).toMatch(/own word/);
    allClues(s);
    expect(s.phase).toBe('discuss');
    expect(s.clues.length).toBe(5);
    ucAdvance(s, 20);
    expect(s.phase).toBe('vote');
  });

  it('voting out every infiltrator makes the civilians win', () => {
    const s = start(5, { undercovers: 1, blanks: 0 });
    const uc = s.players.find((p) => p.role === 'undercover')!;
    allClues(s);
    ucAdvance(s, 20);
    for (const p of s.players) ucVote(s, p.id, p.id === uc.id ? s.players.find((x) => x.id !== uc.id)!.id : uc.id);
    ucTick(s, 21);
    expect(s.phase).toBe('result');
    expect(s.lastOut!.playerId).toBe(uc.id);
    ucTick(s, 99999);
    expect(s.phase).toBe('gameOver');
    expect(s.winner!.team).toBe('civilian');
  });

  it('the undercover wins when the civilians run out', () => {
    const s = start(3, { undercovers: 1, blanks: 0 });
    const civ = s.players.filter((p) => p.role === 'civilian');
    allClues(s);
    ucAdvance(s, 20);
    for (const p of s.players) ucVote(s, p.id, p.id === civ[0].id ? civ[1].id : civ[0].id);
    ucTick(s, 21);
    ucTick(s, 99999);
    expect(s.winner!.team).toBe('infiltrators');
  });

  it('a tie goes to a runoff, a second tie sends nobody out', () => {
    const s = start(5, { undercovers: 1, blanks: 0 });
    allClues(s);
    ucAdvance(s, 20);
    const ids = s.players.map((p) => p.id);
    // p0,p1 vote p2; p2,p3 vote p0; p4 abstains
    ucVote(s, ids[0], ids[2]); ucVote(s, ids[1], ids[2]); ucVote(s, ids[2], ids[0]); ucVote(s, ids[3], ids[0]); ucVote(s, ids[4], null);
    ucTick(s, 21);
    expect(s.phase).toBe('vote');
    expect(s.runoff!.sort()).toEqual([ids[0], ids[2]].sort());
    expect(ucVote(s, ids[1], ids[3])).toMatch(/tied/);
    ucVote(s, ids[0], ids[2]); ucVote(s, ids[1], ids[2]); ucVote(s, ids[2], ids[0]); ucVote(s, ids[3], ids[0]); ucVote(s, ids[4], null);
    ucTick(s, 22);
    expect(s.phase).toBe('result');
    expect(s.lastOut!.playerId).toBeNull();
    expect(s.players.every((p) => p.alive)).toBe(true);
  });

  it('a voted-out Blank who guesses the civilian word wins alone', () => {
    const s = start(6, { undercovers: 1, blanks: 1 });
    const bl = s.players.find((p) => p.role === 'blank')!;
    allClues(s);
    ucAdvance(s, 20);
    for (const p of s.players) ucVote(s, p.id, p.id === bl.id ? s.players.find((x) => x.id !== bl.id)!.id : bl.id);
    ucTick(s, 21);
    ucTick(s, 99999);
    expect(s.phase).toBe('guess');
    expect(ucGuess(s, bl.id, ` ${s.words.civilian.toUpperCase()} `, 100000)).toBeNull();
    expect(s.winner).toEqual({ team: 'blank', winners: [bl.id] });
  });

  it('points: winners score by role', () => {
    const s = start(5, { undercovers: 1, blanks: 0 });
    const uc = s.players.find((p) => p.role === 'undercover')!;
    allClues(s);
    ucAdvance(s, 20);
    for (const p of s.players) ucVote(s, p.id, p.id === uc.id ? s.players.find((x) => x.id !== uc.id)!.id : uc.id);
    ucTick(s, 21);
    ucTick(s, 99999);
    const pts = ucPoints(s);
    expect(Object.keys(pts).length).toBe(4);
    expect(Object.values(pts).every((n) => n === UC_POINTS.civilian)).toBe(true);
    expect(buildUcView(s, uc.id).points).toEqual(pts);
  });

  it('settings: civilians must be the majority', () => {
    expect(validateUc({ ...defaultUcSettings(4), undercovers: 2, blanks: 0 }, 4)).toMatch(/majority/);
    expect(validateUc(defaultUcSettings(4), 4)).toBeNull();
    expect(validateUc(defaultUcSettings(2), 2)).toMatch(/at least/);
  });

  it('word categories: each pack deals from its own list', () => {
    expect(WORDS_ID_FUNNY.length).toBe(25);
    expect(WORDS_ID_DEEP.length).toBe(25);
    expect(wordList('id', 'all').length).toBe(WORDS_ID.length + 50);
    for (let seed = 1; seed < 30; seed++) {
      const s = createUcGame(lobby(5), { ...defaultUcSettings(5), pack: 'deep' }, seed, 0);
      expect(WORDS_ID_DEEP.some(([a, b]) => [a, b].includes(s.words.civilian) && [a, b].includes(s.words.undercover))).toBe(true);
    }
    for (const [a, b] of [...WORDS_ID_FUNNY, ...WORDS_ID_DEEP]) expect(normalizeWord(a)).not.toBe(normalizeWord(b));
  });

  it('word lists: distinct pairs, no word repeated inside a pair', () => {
    for (const list of [WORDS_ID, WORDS_EN]) {
      expect(list.length).toBeGreaterThan(80);
      for (const [a, b] of list) expect(normalizeWord(a)).not.toBe(normalizeWord(b));
    }
  });
});
