import { describe, it, expect } from 'vitest';
import {
  beginJudgment,
  castJudgment,
  resolveJudgment,
  submitLastWords,
  canLeaveLastWords,
  createGame,
  defaultSettings,
  ackReveal,
  advance,
  submitNightAction,
  castVote,
  resolveVotes,
  resolveNight,
  checkWin,
  buildView,
  getNightPrompts,
  beginVoting,
  validateRoles,
  TRAITS,
  suggestRoles,
  inspectClue,
  postChat,
  voteWeight
} from './index';
import type { GameSettings, RoleId } from './index';

const lobby = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i}`, avatar: i, isHost: i === 0 }));

function gameWith(roles: Partial<Record<RoleId, number>>, n: number, extra: Partial<GameSettings> = {}) {
  const s = { ...defaultSettings(n), playMode: 'task' as const, moveCards: false, roles, randomEvents: false, trial: false, firstMorning: false, ...extra };
  const st = createGame(lobby(n), s, 42, 1000);
  st.players.forEach((p) => ackReveal(st, p.id));
  advance(st, 2000); // -> night 1
  return st;
}
const byRole = (st: ReturnType<typeof gameWith>, r: RoleId) => st.players.filter((p) => p.role === r);

describe('setup', () => {
  it('assigns exactly the configured roles and fills with citizens', () => {
    const st = gameWith({ mafia: 2, detective: 1, doctor: 1 }, 8);
    expect(byRole(st, 'mafia').length).toBe(2);
    expect(byRole(st, 'detective').length).toBe(1);
    expect(byRole(st, 'doctor').length).toBe(1);
    expect(byRole(st, 'citizen').length).toBe(4);
  });
  it('rejects invalid configs', () => {
    expect(validateRoles({ ...defaultSettings(), playMode: 'task' as const, moveCards: false, roles: { mafia: 3 } }, 6)).toBeTruthy();
    expect(validateRoles({ ...defaultSettings(), playMode: 'task' as const, moveCards: false, roles: {} }, 6)).toBeTruthy();
    expect(validateRoles({ ...defaultSettings(), playMode: 'task' as const, moveCards: false, roles: { mafia: 1 } }, 3)).toBeTruthy();
    expect(validateRoles({ ...defaultSettings(), playMode: 'task' as const, moveCards: false, roles: { mafia: 1 } }, 4)).toBeNull();
  });
});

describe('night resolution', () => {
  it('mafia kill works and doctor save blocks it', () => {
    const st = gameWith({ mafia: 1, doctor: 1 }, 5);
    const mafia = byRole(st, 'mafia')[0];
    const doc = byRole(st, 'doctor')[0];
    const victim = byRole(st, 'citizen')[0];
    expect(submitNightAction(st, mafia.id, 'mafia', victim.id)).toBeNull();
    expect(submitNightAction(st, doc.id, 'doctor', victim.id)).toBeNull();
    const rep = resolveNight(st, 3000);
    expect(rep.deaths.length).toBe(0);
    expect(rep.saved).toBe(true);
    expect(st.phase).toBe('dayAnnounce');
  });
  it('kills without protection, godfather overrides, and appears innocent', () => {
    const st = gameWith({ mafia: 1, godfather: 1, detective: 1 }, 8);
    const gf = byRole(st, 'godfather')[0];
    const mafia = byRole(st, 'mafia')[0];
    const det = byRole(st, 'detective')[0];
    const cits = byRole(st, 'citizen');
    submitNightAction(st, mafia.id, 'mafia', cits[0].id);
    submitNightAction(st, gf.id, 'mafia', cits[1].id);
    submitNightAction(st, det.id, 'detective', gf.id);
    const rep = resolveNight(st, 3000);
    expect(rep.deaths.map((d) => d.playerId)).toEqual([cits[1].id]);
    expect(rep.investigations[det.id].result).toBe('innocent');
    expect(st.players.find((p) => p.id === cits[1].id)!.alive).toBe(false);
  });
  it('detective sees mafia as suspicious', () => {
    const st = gameWith({ mafia: 1, detective: 1 }, 5);
    const det = byRole(st, 'detective')[0];
    const mafia = byRole(st, 'mafia')[0];
    submitNightAction(st, det.id, 'detective', mafia.id);
    submitNightAction(st, mafia.id, 'mafia', null);
    const rep = resolveNight(st, 3000);
    expect(rep.investigations[det.id].result).toBe('suspicious');
  });
  it('bodyguard shield is permanent and one-time', () => {
    const st = gameWith({ mafia: 1, bodyguard: 1 }, 6);
    const bg = byRole(st, 'bodyguard')[0];
    const mafia = byRole(st, 'mafia')[0];
    const cit = byRole(st, 'citizen')[0];
    submitNightAction(st, bg.id, 'bodyguard', cit.id);
    submitNightAction(st, mafia.id, 'mafia', cit.id);
    let rep = resolveNight(st, 3000);
    expect(rep.guarded).toBe(true);
    expect(rep.deaths.length).toBe(0);
    advance(st, 4000); // discussion
    advance(st, 5000); // voting
    advance(st, 6000); // voteResult (nobody)
    advance(st, 7000); // night 2
    expect(getNightPrompts(st, bg.id)[0].kind).toBe('none');
    submitNightAction(st, mafia.id, 'mafia', cit.id);
    rep = resolveNight(st, 8000);
    expect(rep.deaths.map((d) => d.playerId)).toEqual([cit.id]);
  });
  it('sheriff shot kills mafia, guilt kills sheriff when shooting town', () => {
    const st = gameWith({ mafia: 2, sheriff: 1 }, 8, { sheriffShots: 2 });
    const sh = byRole(st, 'sheriff')[0];
    const [m1, m2] = byRole(st, 'mafia');
    submitNightAction(st, sh.id, 'sheriff', m1.id);
    submitNightAction(st, m1.id, 'mafia', null);
    submitNightAction(st, m2.id, 'mafia', null);
    let rep = resolveNight(st, 3000);
    expect(rep.deaths.map((d) => [d.playerId, d.cause])).toEqual([[m1.id, 'sheriff']]);
    advance(st, 4000); advance(st, 5000); advance(st, 6000); advance(st, 7000);
    const cit = byRole(st, 'citizen')[0];
    submitNightAction(st, sh.id, 'sheriff', cit.id);
    submitNightAction(st, m2.id, 'mafia', null);
    rep = resolveNight(st, 8000);
    expect(rep.deaths.map((d) => d.cause).sort()).toEqual(['guilt', 'sheriff']);
  });
  it('silencer silences (from night 2); survivor vest saves', () => {
    const st = gameWith({ silencer: 1, survivor: 1 }, 6);
    const sil = byRole(st, 'silencer')[0];
    const sv = byRole(st, 'survivor')[0];
    const cit = byRole(st, 'citizen')[0];
    expect(submitNightAction(st, sil.id, 'silencer', cit.id)).toMatch(/ability/);
    submitNightAction(st, sil.id, 'mafia', null);
    submitNightAction(st, sv.id, 'survivor', false);
    resolveNight(st, 3000);
    advance(st, 3001); advance(st, 3002); advance(st, 3003); advance(st, 3004);
    expect(st.phase).toBe('night');
    expect(submitNightAction(st, sil.id, 'silencer', cit.id)).toBeNull();
    submitNightAction(st, sil.id, 'mafia', sv.id);
    submitNightAction(st, sv.id, 'survivor', true);
    const rep = resolveNight(st, 4000);
    expect(rep.silenced).toBe(cit.id);
    expect(st.players.find((p) => p.id === cit.id)!.silenced).toBe(true);
    expect(rep.deaths.length).toBe(0);
    expect(sv.vestsLeft).toBe(1);
  });
});

describe('voting', () => {
  function toVoting(st: ReturnType<typeof gameWith>) {
    st.players.forEach((p) => getNightPrompts(st, p.id).forEach((pr) => pr.kind !== 'none' && submitNightAction(st, p.id, pr.kind, null)));
    advance(st, 3000); advance(st, 4000); advance(st, 5000);
    expect(st.phase).toBe('voting');
  }
  it('plurality eliminates top, overriding duplicate votes', () => {
    const st = gameWith({ mafia: 1 }, 5);
    toVoting(st);
    const [a, b, c, d, e] = st.players;
    castVote(st, a.id, b.id);
    castVote(st, a.id, c.id); // changed vote - only last counts
    castVote(st, b.id, c.id);
    castVote(st, d.id, null);
    castVote(st, e.id, c.id);
    const res = resolveVotes(st, 6000);
    expect(res.tally[c.id]).toBe(3);
    expect(res.votes.length).toBe(4);
    expect(res.eliminated).toBe(c.id);
    expect(c.alive).toBe(false);
  });
  it('tie -> no elimination by default; revote rule triggers revote', () => {
    const st = gameWith({ mafia: 1 }, 5, { tieRule: 'revote' });
    toVoting(st);
    const [a, b, c, d, e] = st.players;
    castVote(st, a.id, b.id);
    castVote(st, b.id, a.id);
    castVote(st, c.id, b.id);
    castVote(st, d.id, a.id);
    castVote(st, e.id, null);
    const res = resolveVotes(st, 6000);
    expect(res.revote).toBe(true);
    expect(st.phase).toBe('voting');
    expect(st.revoteCandidates?.sort()).toEqual([a.id, b.id].sort());
    expect(castVote(st, c.id, d.id)).toBeTruthy(); // not a candidate
    castVote(st, c.id, a.id);
    castVote(st, d.id, a.id);
    const res2 = resolveVotes(st, 7000);
    expect(res2.eliminated).toBe(a.id);
  });
  it('majority mode requires > half', () => {
    const st = gameWith({ mafia: 1 }, 6, { voteMode: 'majority' });
    toVoting(st);
    const [a, b, c, d, e, f] = st.players;
    castVote(st, a.id, b.id); castVote(st, c.id, b.id); castVote(st, d.id, b.id);
    castVote(st, e.id, null); castVote(st, f.id, null); castVote(st, b.id, null);
    expect(resolveVotes(st, 6000).eliminated).toBeNull(); // 3 of 6 is not > half
  });
  it('jester wins when voted out and keeps the game going', () => {
    const st = gameWith({ mafia: 1, jester: 1 }, 6);
    toVoting(st);
    const j = byRole(st, 'jester')[0];
    st.players.filter((p) => p.id !== j.id).forEach((p) => castVote(st, p.id, j.id));
    const res = resolveVotes(st, 6000);
    expect(res.jesterWin).toBe(true);
    expect(st.phase).toBe('voteResult');
    expect(st.winner).toBeNull();
  });
});

describe('win conditions', () => {
  it('town wins when mafia gone; mafia wins at parity; survivor shares win', () => {
    const st = gameWith({ mafia: 1, survivor: 1 }, 5);
    const m = byRole(st, 'mafia')[0];
    m.alive = false;
    const w = checkWin(st)!;
    expect(w.team).toBe('town');
    expect(w.winners).toContain(byRole(st, 'survivor')[0].id);
    m.alive = true;
    byRole(st, 'citizen').forEach((c) => (c.alive = false));
    expect(checkWin(st)!.team).toBe('mafia');
  });
});

describe('client view privacy', () => {
  it('hides other roles, shows mafia allies, shows own investigation only', () => {
    const st = gameWith({ mafia: 2, detective: 1 }, 7);
    const [m1, m2] = byRole(st, 'mafia');
    const det = byRole(st, 'detective')[0];
    const cit = byRole(st, 'citizen')[0];
    const vCit = buildView(st, cit.id);
    expect(vCit.players.filter((p) => p.role !== null).map((p) => p.id)).toEqual([cit.id]);
    const vM = buildView(st, m1.id);
    expect(vM.me!.allies).toEqual([m2.id]);
    expect(vM.players.find((p) => p.id === m2.id)!.role).toBe('mafia');
    expect(vM.players.find((p) => p.id === det.id)!.role).toBeNull();
    submitNightAction(st, det.id, 'detective', m1.id);
    submitNightAction(st, m1.id, 'mafia', null);
    submitNightAction(st, m2.id, 'mafia', null);
    resolveNight(st, 3000);
    expect(buildView(st, det.id).lastNight!.myInvestigation!.result).toBe('suspicious');
    expect(buildView(st, cit.id).lastNight!.myInvestigation).toBeNull();
    expect(buildView(st, cit.id).log.some((l) => l.text.includes('Investigation'))).toBe(false);
  });
  it('game over reveals everything', () => {
    const st = gameWith({ mafia: 1 }, 4);
    byRole(st, 'mafia')[0].alive = false;
    advance(st, 3000); // resolves night: dawn plays first
    expect(st.phase).toBe('dayAnnounce');
    expect(buildView(st, st.players[1].id).ending).toBe(true);
    advance(st, 4000); // then the game ends
    expect(st.phase).toBe('gameOver');
    const v = buildView(st, st.players[0].id);
    expect(v.players.every((p) => p.role !== null)).toBe(true);
  });
});

describe('cupid, bomb, baker, crime scenes', () => {
  it('cupid binds lovers; a night kill takes the lover too, with a crime scene', () => {
    const st = gameWith({ mafia: 1, cupid: 1 }, 7, { map: 'hospital' });
    const cupid = byRole(st, 'cupid')[0];
    const mafia = byRole(st, 'mafia')[0];
    const [a, b] = byRole(st, 'citizen');
    expect(getNightPrompts(st, cupid.id)[0]).toMatchObject({ kind: 'cupid', pick: 2 });
    expect(submitNightAction(st, cupid.id, 'cupid', [a.id, a.id])).toBeTruthy();
    expect(submitNightAction(st, cupid.id, 'cupid', [a.id, b.id])).toBeNull();
    submitNightAction(st, mafia.id, 'mafia', a.id);
    const rep = resolveNight(st, 3000);
    expect(a.loverId).toBe(b.id);
    expect(rep.deaths.map((d) => [d.playerId, d.cause])).toEqual([[a.id, 'mafia'], [b.id, 'heartbreak']]);
    expect(rep.deaths[0].scene?.room).toBeTruthy();
    expect(st.map).toBe('hospital');
    expect(buildView(st, b.id).me!.loverId).toBe(a.id);
  });
  it('voting out a lover takes the other lover', () => {
    const st = gameWith({ mafia: 1, cupid: 1 }, 7);
    const cupid = byRole(st, 'cupid')[0];
    const [a, b] = byRole(st, 'citizen');
    submitNightAction(st, cupid.id, 'cupid', [a.id, b.id]);
    st.players.forEach((p) => getNightPrompts(st, p.id).forEach((pr) => pr.kind === 'mafia' && submitNightAction(st, p.id, 'mafia', null)));
    resolveNight(st, 3000);
    advance(st, 4000); advance(st, 5000);
    st.players.filter((p) => p.id !== a.id).forEach((p) => castVote(st, p.id, a.id));
    const res = resolveVotes(st, 6000);
    expect(res.eliminated).toBe(a.id);
    expect(res.extraDeaths).toEqual([{ playerId: b.id, cause: 'heartbreak', by: a.id }]);
    expect(b.alive).toBe(false);
  });
  it('bomb killed by mafia takes a mafia member; voted out takes a voter', () => {
    const st = gameWith({ mafia: 2, bomb: 1 }, 8);
    const bomb = byRole(st, 'bomb')[0];
    const [m1, m2] = byRole(st, 'mafia');
    submitNightAction(st, m1.id, 'mafia', bomb.id);
    submitNightAction(st, m2.id, 'mafia', bomb.id);
    const rep = resolveNight(st, 3000);
    expect(rep.deaths[0]).toMatchObject({ playerId: bomb.id, cause: 'mafia' });
    expect(rep.deaths[1].cause).toBe('bomb');
    expect([m1.id, m2.id]).toContain(rep.deaths[1].playerId);

    const st2 = gameWith({ mafia: 1, bomb: 1 }, 7);
    const bomb2 = byRole(st2, 'bomb')[0];
    st2.players.forEach((p) => getNightPrompts(st2, p.id).forEach((pr) => pr.kind === 'mafia' && submitNightAction(st2, p.id, 'mafia', null)));
    resolveNight(st2, 3000); advance(st2, 4000); advance(st2, 5000);
    const voters = st2.players.filter((p) => p.id !== bomb2.id).slice(0, 4);
    voters.forEach((p) => castVote(st2, p.id, bomb2.id));
    const res = resolveVotes(st2, 6000);
    expect(res.extraDeaths.length).toBe(1);
    expect(res.extraDeaths[0].cause).toBe('bomb');
    expect(voters.map((v) => v.id)).toContain(res.extraDeaths[0].playerId);
  });
  it('baker bread doubles a vote the next day', () => {
    const st = gameWith({ mafia: 1, baker: 1 }, 6);
    const baker = byRole(st, 'baker')[0];
    const [a, b] = byRole(st, 'citizen');
    submitNightAction(st, baker.id, 'baker', a.id);
    st.players.forEach((p) => getNightPrompts(st, p.id).forEach((pr) => pr.kind === 'mafia' && submitNightAction(st, p.id, 'mafia', null)));
    const rep = resolveNight(st, 3000);
    expect(rep.bread).toEqual([a.id]);
    advance(st, 4000); advance(st, 5000);
    castVote(st, a.id, b.id);
    expect(resolveVotes(st, 6000).tally[b.id]).toBe(2);
    expect(st.bread).toEqual([]);
  });
});

describe('trial and last words', () => {
  function toVoting(st: ReturnType<typeof gameWith>) {
    st.players.forEach((p) => getNightPrompts(st, p.id).forEach((pr) => pr.kind !== 'none' && submitNightAction(st, p.id, pr.kind, null)));
    advance(st, 3000); advance(st, 4000); advance(st, 5000);
  }
  it('top-voted player goes on trial; guilty majority executes, otherwise spared', () => {
    const st = gameWith({ mafia: 1 }, 6, { trial: true });
    toVoting(st);
    const [a, b, c, d, e, f] = st.players;
    [b, c, d, e].forEach((p) => castVote(st, p.id, a.id));
    resolveVotes(st, 6000);
    expect(st.phase).toBe('defense');
    expect(a.alive).toBe(true);
    beginJudgment(st, 7000);
    expect(castJudgment(st, a.id, 'innocent')).toBeTruthy(); // accused can't judge
    castJudgment(st, b.id, 'guilty'); castJudgment(st, c.id, 'innocent'); castJudgment(st, d.id, 'innocent');
    const res = resolveJudgment(st, 8000);
    expect(res.trial).toMatchObject({ accused: a.id, guilty: 1, innocent: 2, spared: true });
    expect(res.eliminated).toBeNull();
    expect(a.alive).toBe(true);
    expect(st.phase).toBe('voteResult');

    advance(st, 9000); // night 2
    st.players.forEach((p) => p.alive && getNightPrompts(st, p.id).forEach((pr) => pr.kind !== 'none' && submitNightAction(st, p.id, pr.kind, null)));
    advance(st, 10000); advance(st, 11000); advance(st, 12000);
    const alive = st.players.filter((p) => p.alive);
    alive.filter((p) => p.id !== b.id).forEach((p) => castVote(st, p.id, b.id));
    resolveVotes(st, 13000);
    advance(st, 14000); // defense -> judgment
    expect(st.phase).toBe('judgment');
    alive.filter((p) => p.id !== b.id).forEach((p) => castJudgment(st, p.id, 'guilty'));
    const r2 = resolveJudgment(st, 15000);
    expect(r2.eliminated).toBe(b.id);
    expect(b.alive).toBe(false);
  });
  it('dead players can leave last words once, the same day they died', () => {
    const st = gameWith({ mafia: 1 }, 5);
    const m = byRole(st, 'mafia')[0];
    const victim = byRole(st, 'citizen')[0];
    submitNightAction(st, m.id, 'mafia', victim.id);
    resolveNight(st, 3000);
    expect(canLeaveLastWords(st, victim.id)).toBe(true);
    expect(canLeaveLastWords(st, m.id)).toBe(false);
    expect(submitLastWords(st, victim.id, '  It was   the quiet one.  ', 3500)).toBeNull();
    expect(st.lastWords[victim.id]).toBe('It was the quiet one.');
    expect(submitLastWords(st, victim.id, 'again', 3600)).toBeTruthy();
    expect(buildView(st, m.id).players.find((p) => p.id === victim.id)!.lastWords).toBe('It was the quiet one.');
    expect(st.log.some((l) => l.text === `Last words of ${victim.name}: "It was the quiet one."`)).toBe(true);
  });
});

describe('hard mode', () => {
  it('needs 10 players, gives everyone a unique public trait', () => {
    expect(validateRoles({ ...defaultSettings(9), playMode: 'task' as const, moveCards: false, hardMode: true }, 9)).toMatch(/Hard mode/);
    const st = gameWith({ mafia: 2, detective: 1 }, 12, { hardMode: true });
    const traits = st.players.map((p) => p.trait);
    expect(new Set(traits).size).toBe(12);
    expect(buildView(st, st.players[0].id).players.every((p) => !!p.trait)).toBe(true);
  });
  it('detective gets three clue words, exactly one pointing to a living Mafia member', () => {
    for (let seed = 0; seed < 25; seed++) {
      const s = { ...defaultSettings(12), playMode: 'task' as const, moveCards: false, roles: { mafia: 2, detective: 1 }, randomEvents: false, trial: false, hardMode: true, firstMorning: false };
      const lobby = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: i, isHost: i === 0 }));
      const st = createGame(lobby, s, 1000 + seed, 0);
      st.players.forEach((p) => ackReveal(st, p.id));
      advance(st, 1);
      const det = st.players.find((p) => p.role === 'detective')!;
      expect(getNightPrompts(st, det.id)[0].kind).toBe('none');
      st.players.filter((p) => p.role === 'mafia').forEach((m) => submitNightAction(st, m.id, 'mafia', null));
      const rep = resolveNight(st, 2);
      const words = rep.clues[det.id].map((c) => c.word);
      expect(words).toHaveLength(3);
      const owners = words.map((w) => st.players.find((p) => TRAITS.find((t) => t.id === p.trait)!.words.includes(w))!);
      expect(new Set(owners.map((o) => o.id)).size).toBe(3);
      expect(owners.filter((o) => o.role === 'mafia')).toHaveLength(1);
      expect(owners.some((o) => o.id === det.id)).toBe(false);
      const v = buildView(st, det.id);
      expect(v.lastNight!.myClues!.map((c) => c.word)).toEqual(words);
      expect(v.lastNight!.myClues!.every((c) => c.ownerId === null)).toBe(true);
      expect(v.me!.notebook[0].clues).toEqual(words);
      expect(buildView(st, owners[0].id === det.id ? owners[1].id : st.players.find((p) => p.role === 'citizen')!.id).lastNight!.myClues).toBeNull();
    }
  });
  it('trait clue words are unique across traits', () => {
    const all = TRAITS.flatMap((t) => t.words);
    expect(new Set(all).size).toBe(all.length);
    expect(TRAITS.length).toBeGreaterThanOrEqual(36);
  });
});


describe('special roles & options', () => {
  const nightOf = (st: ReturnType<typeof gameWith>) => {
    st.players.forEach((p) => getNightPrompts(st, p.id).forEach((pr) => {
      if (pr.kind !== 'none' && !(p.id in ((st.actions as unknown as Record<string, Record<string, unknown>>)[pr.kind] ?? {}))) submitNightAction(st, p.id, pr.kind, pr.kind === 'survivor' ? false : null);
    }));
  };
  const toDay = (st: ReturnType<typeof gameWith>, t: number) => { nightOf(st); return resolveNight(st, t); };
  const nextNight = (st: ReturnType<typeof gameWith>, t: number) => { advance(st, t); advance(st, t + 1); advance(st, t + 2); advance(st, t + 3); };

  it('auto-balance only places core roles', () => {
    for (const n of [4, 8, 12, 20, 36]) {
      const r = suggestRoles(n);
      expect(Object.keys(r).every((k) => ['mafia', 'godfather', 'detective', 'doctor'].includes(k))).toBe(true);
    }
  });
  it('silencer cannot act on night 1 and then recharges for 3 nights', () => {
    const st = gameWith({ silencer: 1 }, 7);
    const sil = byRole(st, 'silencer')[0];
    expect(getNightPrompts(st, sil.id).some((p) => p.kind === 'silencer')).toBe(false);
    toDay(st, 3000); nextNight(st, 4000);
    expect(st.day).toBe(2);
    const cit = byRole(st, 'citizen')[0];
    expect(submitNightAction(st, sil.id, 'silencer', cit.id)).toBeNull();
    toDay(st, 5000);
    expect(cit.silenced).toBe(true);
    nextNight(st, 6000);
    expect(getNightPrompts(st, sil.id).some((p) => p.kind === 'silencer')).toBe(false); // night 3
    toDay(st, 7000); nextNight(st, 8000);
    expect(getNightPrompts(st, sil.id).some((p) => p.kind === 'silencer')).toBe(false); // night 4
    toDay(st, 9000); nextNight(st, 10000);
    expect(getNightPrompts(st, sil.id).some((p) => p.kind === 'silencer')).toBe(true); // night 5
  });
  it('locksmith stops a lone mafia kill; a lightkeeper protects from the lock', () => {
    const st = gameWith({ mafia: 1, locksmith: 1, lightkeeper: 1 }, 8);
    const [m] = byRole(st, 'mafia');
    const ls = byRole(st, 'locksmith')[0];
    const lk = byRole(st, 'lightkeeper')[0];
    const cit = byRole(st, 'citizen')[0];
    submitNightAction(st, m.id, 'mafia', cit.id);
    submitNightAction(st, ls.id, 'locksmith', m.id);
    expect(toDay(st, 3000).deaths).toHaveLength(0);
    nextNight(st, 4000);
    submitNightAction(st, m.id, 'mafia', cit.id);
    submitNightAction(st, ls.id, 'locksmith', m.id);
    submitNightAction(st, lk.id, 'lightkeeper', m.id);
    expect(toDay(st, 5000).deaths.map((d) => d.playerId)).toEqual([cit.id]);
    expect(st.log.some((l) => l.onlyFor?.includes(lk.id) && l.text.includes('tried to tamper'))).toBe(true);
  });
  it('shapeshifter shows a disguise', () => {
    const st = gameWith({ mafia: 1, shapeshifter: 1, detective: 1 }, 10);
    const det = byRole(st, 'detective')[0];
    const sh = byRole(st, 'shapeshifter')[0];
    const cit = byRole(st, 'citizen')[0];
    submitNightAction(st, det.id, 'detective', sh.id);
    submitNightAction(st, sh.id, 'shapeshifter', cit.id);
    expect(toDay(st, 5000).investigations[det.id].result).toBe('innocent');
  });
  it('oracle sees more each night on the same player', () => {
    const st = gameWith({ mafia: 1, oracle: 1 }, 7);
    const or = byRole(st, 'oracle')[0];
    const [m] = byRole(st, 'mafia');
    const visions: string[] = [];
    for (let n = 0; n < 3; n++) {
      submitNightAction(st, or.id, 'oracle', m.id);
      toDay(st, 3000 + n * 10);
      visions.push(st.log.filter((l) => l.onlyFor?.includes(or.id)).at(-1)!.text);
      nextNight(st, 3005 + n * 10);
    }
    expect(visions).toEqual([`Vision: ${m.name} acts at night.`, `Vision: ${m.name} is on the Mafia team.`, `Vision: ${m.name} is the Mafia.`]);
  });
  it('gambler: a right guess earns a charm that blocks a kill; a wrong guess costs the vote', () => {
    const st = gameWith({ mafia: 1, gambler: 1 }, 7);
    const g = byRole(st, 'gambler')[0];
    const [m] = byRole(st, 'mafia');
    const cit = byRole(st, 'citizen')[0];
    submitNightAction(st, g.id, 'gambler', `${m.id}|mafia`);
    toDay(st, 3000);
    expect(g.charm).toBe(1);
    nextNight(st, 4000);
    submitNightAction(st, m.id, 'mafia', g.id);
    expect(submitNightAction(st, g.id, 'gambler', `${cit.id}|mafia`)).toBeNull();
    expect(toDay(st, 5000).deaths).toHaveLength(0);
    advance(st, 5001); advance(st, 5002);
    expect(castVote(st, g.id, m.id)).toMatch(/bad bet/);
  });
  it('retributionist takes a dead doctor’s power and protects with it', () => {
    const st = gameWith({ mafia: 1, doctor: 1, retributionist: 1 }, 8);
    const [m] = byRole(st, 'mafia');
    const doc = byRole(st, 'doctor')[0];
    const ret = byRole(st, 'retributionist')[0];
    const cit = byRole(st, 'citizen')[0];
    submitNightAction(st, m.id, 'mafia', doc.id);
    toDay(st, 3000);
    nextNight(st, 4000);
    submitNightAction(st, ret.id, 'retributionist', doc.id);
    toDay(st, 5000);
    expect(ret.ability).toBe('doctor');
    nextNight(st, 6000);
    expect(getNightPrompts(st, ret.id)[0].kind).toBe('doctor');
    submitNightAction(st, ret.id, 'doctor', cit.id);
    submitNightAction(st, m.id, 'mafia', cit.id);
    expect(toDay(st, 7000).deaths).toHaveLength(0);
  });
  it('witness sees the killer; mayor votes twice on odd days', () => {
    const st = gameWith({ mafia: 1, witness: 1, mayor: 1 }, 7);
    const [m] = byRole(st, 'mafia');
    const w = byRole(st, 'witness')[0];
    const mayor = byRole(st, 'mayor')[0];
    submitNightAction(st, m.id, 'mafia', w.id);
    toDay(st, 3000);
    expect(w.sawKiller).toBe(m.id);
    expect(buildView(st, w.id).me!.sawKiller).toBe(m.id);
    expect(voteWeight(st, mayor.id)).toBe(2);
    nextNight(st, 4000); toDay(st, 5000);
    expect(voteWeight(st, mayor.id)).toBe(1);
  });
  it('mafia can pick the room and weapon', () => {
    const st = gameWith({ mafia: 1 }, 5, { mafiaChooseScene: true, map: 'villa' });
    const [m] = byRole(st, 'mafia');
    const cit = byRole(st, 'citizen')[0];
    const sc = getNightPrompts(st, m.id).find((p) => p.kind === 'scene')!;
    expect(submitNightAction(st, m.id, 'scene', `${sc.rooms![2]}|${sc.methods![1]}`)).toBeNull();
    submitNightAction(st, m.id, 'mafia', cit.id);
    const rep = toDay(st, 3000);
    expect(rep.deaths[0].scene).toMatchObject({ room: sc.rooms![2], method: sc.methods![1] });
  });
  it('hard mode: clue owners stay hidden until checked; 1–2 checks per morning', () => {
    const s = { ...defaultSettings(12), playMode: 'task' as const, moveCards: false, roles: { mafia: 2, detective: 1 }, randomEvents: false, trial: false, hardMode: true, firstMorning: false };
    const lobby = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: i, isHost: i === 0 }));
    const st = createGame(lobby, s, 77, 0);
    st.players.forEach((p) => ackReveal(st, p.id));
    advance(st, 1);
    const det = st.players.find((p) => p.role === 'detective')!;
    st.players.filter((p) => p.role === 'mafia').forEach((m) => submitNightAction(st, m.id, 'mafia', null));
    const rep = resolveNight(st, 2);
    const allowed = rep.clueReveals[det.id];
    expect([1, 2]).toContain(allowed);
    expect(inspectClue(st, det.id, 0)).toBeNull();
    let v = buildView(st, det.id);
    expect(v.lastNight!.myClues![0].ownerId).toBe(rep.clues[det.id][0].owner);
    expect(v.lastNight!.myClues![1].ownerId).toBeNull();
    expect(inspectClue(st, det.id, 1) === null).toBe(allowed === 2);
    expect(inspectClue(st, det.id, 2)).toMatch(/No ID checks/);
    v = buildView(st, det.id);
    expect(v.lastNight!.myClueChecksLeft).toBe(0);
  });
  it('secret votes hide who voted for whom; medium and lovers have private channels', () => {
    const st = gameWith({ mafia: 1, medium: 1, cupid: 1 }, 7, { secretVotes: true });
    const [m] = byRole(st, 'mafia');
    const med = byRole(st, 'medium')[0];
    const cup = byRole(st, 'cupid')[0];
    const [a, b] = byRole(st, 'citizen');
    submitNightAction(st, cup.id, 'cupid', [a.id, b.id]);
    expect(postChat(st, a.id, 'hi love', 'lovers', 1)).toMatch(/Not allowed/); // not lovers until dawn
    toDay(st, 3000);
    expect(postChat(st, a.id, 'hi love', 'lovers', 1)).toBeNull();
    expect(buildView(st, b.id).chat.some((c) => c.text === 'hi love')).toBe(true);
    expect(buildView(st, m.id).chat.some((c) => c.text === 'hi love')).toBe(false);
    advance(st, 3001); advance(st, 3002);
    castVote(st, m.id, a.id);
    expect(buildView(st, b.id).votes).toBeNull();
    expect(postChat(st, med.id, 'spirits?', 'dead', 1)).toMatch(/only reach the dead at night/);
  });
});

describe('first morning', () => {
  it('starts the game in a calm morning with no vote, then night 1', () => {
    const s = { ...defaultSettings(6), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, detective: 1 }, randomEvents: false };
    const st = createGame(lobby(6), s, 7, 1000);
    st.players.forEach((p) => ackReveal(st, p.id));
    advance(st, 2000);
    expect(st.phase).toBe('discussion');
    expect(st.day).toBe(0);
    expect(st.players.every((p) => p.alive)).toBe(true);
    advance(st, 3000);
    expect(st.phase).toBe('night');
    expect(st.day).toBe(1);
  });
});

describe('special roles batch 3', () => {
  it('veteran on alert shoots the Mafia visitor and survives', () => {
    const st = gameWith({ mafia: 1, veteran: 1 }, 6);
    const vet = byRole(st, 'veteran')[0];
    const maf = byRole(st, 'mafia')[0];
    expect(submitNightAction(st, vet.id, 'veteran', true)).toBeNull();
    expect(submitNightAction(st, maf.id, 'mafia', vet.id)).toBeNull();
    const r = resolveNight(st, 5000);
    expect(vet.alive).toBe(true);
    expect(maf.alive).toBe(false);
    expect(r.deaths[0].cause).toBe('veteran');
    expect(vet.alertsLeft).toBe(1);
  });

  it('framer makes an innocent look suspicious; coroner sees through a cleaned body', () => {
    const st = gameWith({ mafia: 1, framer: 1, janitor: 1, detective: 1, coroner: 1 }, 10);
    const det = byRole(st, 'detective')[0];
    const fr = byRole(st, 'framer')[0];
    const jan = byRole(st, 'janitor')[0];
    const cit = byRole(st, 'citizen');
    submitNightAction(st, fr.id, 'framer', cit[0].id);
    submitNightAction(st, det.id, 'detective', cit[0].id);
    submitNightAction(st, jan.id, 'janitor', 'clean');
    for (const m of [byRole(st, 'mafia')[0], fr, jan]) submitNightAction(st, m.id, 'mafia', cit[1].id);
    const r = resolveNight(st, 5000);
    expect(r.investigations[det.id].result).toBe('suspicious');
    expect(cit[1].alive).toBe(false);
    expect(cit[1].cleaned).toBe(true);
    const outsider = buildView(st, cit[2].id);
    expect(outsider.players.find((p) => p.id === cit[1].id)!.role).toBeNull();
    advance(st, 6000); advance(st, 7000); // -> discussion -> voting
    for (const p of st.players.filter((x) => x.alive)) castVote(st, p.id, null);
    resolveVotes(st, 8000);
    advance(st, 9000); // -> night 2
    const cor = byRole(st, 'coroner')[0];
    cit[1].stained = false; // a perfect cleaning hides everything...
    expect(submitNightAction(st, cor.id, 'coroner', cit[1].id)).toBeNull();
    resolveNight(st, 10000);
    expect(st.log.some((l) => l.onlyFor?.includes(cor.id) && l.text.includes('scrubbed too well'))).toBe(true);
    advance(st, 11000); advance(st, 12000);
    for (const p of st.players.filter((x) => x.alive)) castVote(st, p.id, null);
    resolveVotes(st, 13000);
    advance(st, 14000);
    cit[1].stained = true; // ...but a missed stain gives the truth away
    submitNightAction(st, cor.id, 'coroner', cit[1].id);
    resolveNight(st, 15000);
    expect(st.log.some((l) => l.onlyFor?.includes(cor.id) && l.text.startsWith(`Autopsy: ${cit[1].name} was the Citizen.`))).toBe(true);
  });

  it('serial killer survives the Mafia and wins in the final two', () => {
    const st = gameWith({ mafia: 1, serialkiller: 1 }, 4);
    const sk = byRole(st, 'serialkiller')[0];
    const maf = byRole(st, 'mafia')[0];
    const cits = byRole(st, 'citizen');
    submitNightAction(st, maf.id, 'mafia', sk.id);
    submitNightAction(st, sk.id, 'serialkiller', cits[0].id);
    resolveNight(st, 5000);
    expect(sk.alive).toBe(true);
    expect(cits[0].alive).toBe(false);
    cits[1].alive = false;
    const win = checkWin(st);
    expect(win?.team).toBe('neutral');
    expect(win?.winners).toContain(sk.id);
  });

  it('executioner wins when the target is voted out; twins see each other; journalist publishes', () => {
    const st = gameWith({ mafia: 1, executioner: 1, twin: 2, journalist: 1 }, 8);
    const ex = byRole(st, 'executioner')[0];
    const [t1, t2] = byRole(st, 'twin');
    expect(buildView(st, t1.id).players.find((p) => p.id === t2.id)!.role).toBe('twin');
    const jr = byRole(st, 'journalist')[0];
    const maf = byRole(st, 'mafia')[0];
    submitNightAction(st, jr.id, 'journalist', maf.id);
    const r = resolveNight(st, 5000);
    expect(r.news?.role).toBe('mafia');
    expect(st.log.some((l) => !l.onlyFor && l.text === `Breaking news: ${maf.name} is the Mafia.`)).toBe(true);
    advance(st, 6000); advance(st, 7000);
    const target = ex.execTarget!;
    for (const p of st.players.filter((x) => x.alive && x.id !== target)) castVote(st, p.id, target);
    resolveVotes(st, 8000);
    expect(ex.execWon).toBe(true);
    expect(validateRoles({ ...defaultSettings(8), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, twin: 1 } }, 8)).toMatch(/pairs/);
  });

  it('spy reads the mafia chat without names', () => {
    const st = gameWith({ mafia: 2, spy: 1 }, 8);
    const maf = byRole(st, 'mafia')[0];
    postChat(st, maf.id, 'kill the doctor tonight please', 'mafia', 5000);
    const spy = byRole(st, 'spy')[0];
    const msg = buildView(st, spy.id).chat.find((c) => c.channel === 'mafia')!;
    expect(msg.name).toBe('???');
    expect(msg.from).not.toBe(maf.id);
  });
});

describe('practice: choose your own role', () => {
  it('gives the chosen role to that player, falling back to the same team', () => {
    for (const role of ['doctor', 'sheriff', 'jester', 'citizen'] as RoleId[]) {
      const st = createGame(lobby(8), { ...defaultSettings(8), playMode: 'task' as const, moveCards: false, roles: { mafia: 2, doctor: 1, detective: 1, sheriff: 1, jester: 1 } }, 5, 1000, 'g', { playerId: 'p3', role });
      expect(st.players[3].role).toBe(role);
      expect(st.players.filter((p) => p.role === role).length).toBe(role === 'citizen' ? 2 : 1);
    }
    // a lone Mafia at 6 players becomes the Godfather: asking for Mafia still lands on the Mafia team
    const small = createGame(lobby(6), { ...defaultSettings(6), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, doctor: 1, detective: 1 } }, 9, 1000, 'g', { playerId: 'p0', role: 'mafia' });
    expect(['mafia', 'godfather']).toContain(small.players[0].role);
  });
});

describe('realistic mode', () => {
  const realGame = (roles: Partial<Record<RoleId, number>>, n: number) => gameWith(roles, n, { realisticMode: true, map: 'house', interference: false });

  it('everyone hides; the Mafia raids a room and kills someone hiding there', () => {
    const st = realGame({ mafia: 1, security: 1 }, 10);
    const maf = byRole(st, 'mafia')[0];
    const sec = byRole(st, 'security')[0];
    const prompts = getNightPrompts(st, maf.id).map((p) => p.kind);
    expect(prompts).toContain('hide');
    expect(prompts).toContain('raid');
    expect(prompts).not.toContain('mafia');
    const cits = byRole(st, 'citizen');
    for (const p of st.players) submitNightAction(st, p.id, 'hide', p.id === cits[0].id ? 'the attic' : 'the basement');
    submitNightAction(st, maf.id, 'raid', 'the attic');
    submitNightAction(st, sec.id, 'security', 'the attic');
    const r = resolveNight(st, 5000);
    expect(cits[0].alive).toBe(false);
    expect(r.deaths[0].scene!.room).toBe('the attic');
    const feed = buildView(st, sec.id).lastNight!.myCamera!;
    expect(feed.seen).toContain(cits[0].id);
    expect(feed.events.some((e) => e.text === 'Footprints lead toward the basement.')).toBe(true);
  });

  it('an armed CCTV alarm rings for everyone and can scare the raiders off', () => {
    const st = realGame({ mafia: 1, security: 1 }, 10);
    const maf = byRole(st, 'mafia')[0];
    const sec = byRole(st, 'security')[0];
    const cits = byRole(st, 'citizen');
    expect(getNightPrompts(st, sec.id).map((p) => p.kind)).toEqual(expect.arrayContaining(['alarm', 'replay', 'security']));
    for (const p of st.players) submitNightAction(st, p.id, 'hide', p.id === cits[0].id ? 'the attic' : 'the basement');
    submitNightAction(st, maf.id, 'raid', 'the attic');
    submitNightAction(st, sec.id, 'security', 'the attic');
    submitNightAction(st, sec.id, 'alarm', true);
    submitNightAction(st, sec.id, 'replay', true);
    resolveNight(st, 5000);
    const other = buildView(st, cits[1].id).lastNight!;
    expect(other.alarms).toHaveLength(1);
    expect(other.alarms![0].room).toBe('the attic');
    expect(cits[0].alive).toBe(other.alarms![0].stopped);
    // the tape is public, and the guard is out
    expect(other.publicFootage!.by).toBe(sec.id);
    expect(other.publicFootage!.feed.events.some((e) => e.text.startsWith('The alarm goes off'))).toBe(true);
    expect(sec.replayUsed).toBe(true);
    expect(getNightPrompts(st, sec.id).map((p) => p.kind)).not.toContain('replay');
  });

  it('the alarm sometimes stops the raid, sometimes not', () => {
    const outcomes = new Set<boolean>();
    for (let seed = 1; seed <= 30 && outcomes.size < 2; seed++) {
      const st = realGame({ mafia: 1, security: 1 }, 10);
      st.seed = seed * 7919;
      const maf = byRole(st, 'mafia')[0];
      const sec = byRole(st, 'security')[0];
      const cit = byRole(st, 'citizen')[0];
      for (const p of st.players) submitNightAction(st, p.id, 'hide', p.id === cit.id ? 'the attic' : 'the basement');
      submitNightAction(st, maf.id, 'raid', 'the attic');
      submitNightAction(st, sec.id, 'security', 'the attic');
      submitNightAction(st, sec.id, 'alarm', true);
      resolveNight(st, 5000);
      outcomes.add(cit.alive);
    }
    expect(outcomes.size).toBe(2);
  });

  it('an empty raid kills one Mafia member only when 3+ are alive', () => {
    const small = realGame({ mafia: 2 }, 8);
    for (const p of small.players) submitNightAction(small, p.id, 'hide', 'the kitchen');
    for (const m of byRole(small, 'mafia')) submitNightAction(small, m.id, 'raid', 'the garage');
    const r1 = resolveNight(small, 5000);
    expect(r1.deaths.length).toBe(0);

    const big = realGame({ mafia: 3 }, 10);
    for (const p of big.players) submitNightAction(big, p.id, 'hide', 'the kitchen');
    for (const m of byRole(big, 'mafia')) submitNightAction(big, m.id, 'raid', 'the garage');
    const r2 = resolveNight(big, 5000);
    expect(r2.deaths.length).toBe(1);
    expect(r2.deaths[0].cause).toBe('exposed');
    expect(byRole(big, 'mafia').filter((m) => !m.alive).length).toBe(1);
  });

  it('the Security Guard needs realistic mode', () => {
    expect(validateRoles({ ...defaultSettings(6), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, security: 1 } }, 6)).toMatch(/Realistic/);
  });
});

describe('presets and bots', () => {
  it('every preset makes valid setups, and full bot games always finish', async () => {
    const { presetRoles, PRESETS, botNight, botVote, botJudge, alivePlayers } = await import('./index');
    for (const p of PRESETS) {
      for (const n of [5, 8, 12, 16]) {
        const r = presetRoles(p.id, n, n * 7);
        expect(validateRoles({ ...defaultSettings(n), playMode: 'task' as const, moveCards: false, roles: r.roles, realisticMode: r.realisticMode }, n)).toBeNull();
        const st = createGame(lobby(n), { ...defaultSettings(n), playMode: 'task' as const, moveCards: false, roles: r.roles, realisticMode: r.realisticMode }, n * 31, 0);
        st.players.forEach((pl) => ackReveal(st, pl.id));
        let clock = 0;
        for (let i = 0; i < 300 && st.phase !== 'gameOver'; i++) {
          clock += 1000;
          if (st.phase === 'night') alivePlayers(st).forEach((pl) => botNight(st, pl.id));
          if (st.phase === 'voting') alivePlayers(st).forEach((pl) => botVote(st, pl.id));
          if (st.phase === 'judgment') alivePlayers(st).forEach((pl) => botJudge(st, pl.id));
          advance(st, clock);
        }
        expect(st.phase).toBe('gameOver');
      }
    }
  });
  it('the recap keeps every night and is only shown once the game is over', async () => {
    const { botNight, botVote, botJudge, alivePlayers, buildView: getView } = await import('./index');
    const st = createGame(lobby(8), { ...defaultSettings(8), playMode: 'task' as const, moveCards: false }, 77, 0);
    st.players.forEach((pl) => ackReveal(st, pl.id));
    let clock = 0;
    let midGame: unknown = 'unset';
    for (let i = 0; i < 300 && st.phase !== 'gameOver'; i++) {
      clock += 1000;
      if (st.phase === 'night') alivePlayers(st).forEach((pl) => botNight(st, pl.id));
      if (st.phase === 'voting') alivePlayers(st).forEach((pl) => botVote(st, pl.id));
      if (st.phase === 'judgment') alivePlayers(st).forEach((pl) => botJudge(st, pl.id));
      advance(st, clock);
      if (st.phase === 'dayAnnounce' && midGame === 'unset') midGame = getView(st, st.players[0].id).recap;
    }
    expect(midGame).toBeNull();
    const v = getView(st, st.players[0].id);
    expect(v.recap?.nights.length).toBe(st.nightReports.length);
    expect(v.recap?.nights[0].acts.some((a) => a.kind === 'mafia')).toBe(true);
  });
});

describe('quick setup: play modes and role sets', () => {
  it('every role set in every mode is valid and bot games finish', async () => {
    const { roleSetRoles, ROLE_SETS, PLAY_MODES, botNight, botVote, botJudge, alivePlayers } = await import('./index');
    for (const set of ROLE_SETS) for (const m of PLAY_MODES) for (const n of [4, 5, 6, 8, 10, 12, 16]) {
      for (const seed of [1, 2, 3]) {
        const roles = roleSetRoles(set.id, n, m.id, n * 13 + seed);
        const settings = { ...defaultSettings(n), roles, playMode: m.id, realisticMode: m.id === 'realistic' };
        expect(validateRoles(settings, n), `${set.id}/${m.id}/${n}: ${JSON.stringify(roles)}`).toBeNull();
        const total = Object.values(roles).reduce((a, b) => a + (b ?? 0), 0);
        if (set.id === 'nocitizen') {
          expect(total, `${n} ${JSON.stringify(roles)}`).toBe(n);
          expect(roles.mafia ?? 0).toBe(0);
          expect(roles.godfather ?? 0).toBe(0);
        }
        if (set.id === 'important') expect(Object.keys(roles).every((r) => ['mafia', 'godfather', 'detective', 'doctor'].includes(r))).toBe(true);
        if (seed !== 1) continue;
        const st = createGame(lobby(n), settings, n * 31, 0);
        st.players.forEach((pl) => ackReveal(st, pl.id));
        let clock = 0;
        for (let i = 0; i < 300 && st.phase !== 'gameOver'; i++) {
          clock += 1000;
          if (st.phase === 'night') alivePlayers(st).forEach((pl) => botNight(st, pl.id));
          if (st.phase === 'voting') alivePlayers(st).forEach((pl) => botVote(st, pl.id));
          if (st.phase === 'judgment') alivePlayers(st).forEach((pl) => botJudge(st, pl.id));
          advance(st, clock);
        }
        expect(st.phase).toBe('gameOver');
      }
    }
  });
  it('Classic mode leaves out special moves', () => {
    const roles = { mafia: 1, sheriff: 1, gambler: 1, detective: 1 } as Partial<Record<RoleId, number>>;
    for (const mode of ['task', 'classic'] as const) {
      const st = gameWith(roles, 7, { playMode: mode, firstNightKill: true });
      const sheriff = st.players.find((p) => p.role === 'sheriff')!;
      const kinds = getNightPrompts(st, sheriff.id).map((p) => p.kind);
      if (mode === 'classic') expect(kinds).not.toContain('interrogate');
      else expect(kinds).toContain('interrogate');
    }
  });
});


describe('move cards and the game master', () => {
  it('special moves come as cards from night 2, are kept, and are spent when played', () => {
    const roles = { mafia: 1, sheriff: 1, detective: 1, doctor: 1 } as Partial<Record<RoleId, number>>;
    let drawn = 0, spent = 0, kept = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const st = createGame(lobby(7), { ...defaultSettings(7), roles, playMode: 'task', moveCards: true, randomEvents: false, trial: false, firstMorning: false, firstNightKill: true }, seed, 0);
      st.players.forEach((p) => ackReveal(st, p.id));
      advance(st, 1); // night 1: nobody draws
      const sheriff = st.players.find((p) => p.role === 'sheriff')!;
      expect(sheriff.moveCards ?? []).toEqual([]);
      expect(getNightPrompts(st, sheriff.id).map((p) => p.kind)).not.toContain('interrogate');
      expect(getNightPrompts(st, sheriff.id, true).map((p) => p.kind)).toContain('interrogate');
      for (let night = 2; night <= 4 && st.phase !== 'gameOver'; night++) {
        skipToNextNight(st, night * 10);
        if (st.phase !== 'night' || !sheriff.alive) break;
        const hand = sheriff.moveCards ?? [];
        expect(hand.length).toBeLessThanOrEqual(2);
        if (sheriff.newCard) { drawn++; expect(hand).toContain(sheriff.newCard); }
        if (hand.includes('interrogate')) {
          expect(getNightPrompts(st, sheriff.id).map((p) => p.kind)).toContain('interrogate');
          if (night % 2 === 0) {
            const target = st.players.find((p) => p.alive && p.id !== sheriff.id)!.id;
            expect(submitNightAction(st, sheriff.id, 'interrogate', target)).toBeNull();
            resolveNight(st, night * 10 + 5);
            expect(sheriff.moveCards ?? []).not.toContain('interrogate');
            spent++;
            break;
          } else kept++;
        }
      }
    }
    expect(drawn).toBeGreaterThan(5);
    expect(spent).toBeGreaterThan(0);
  });
  it('a host who only watches gets no role and sees every role', () => {
    const st = createGame(lobby(6).slice(1), { ...defaultSettings(5) }, 3, 0);
    st.gmId = 'p0';
    const v = buildView(st, 'p0');
    expect(v.me).toBeNull();
    expect(v.gm && Object.keys(v.gm.roles).length).toBe(5);
    expect(v.players.every((p) => p.role !== null)).toBe(true);
    const player = buildView(st, 'p1');
    expect(player.gm).toBeNull();
  });
});


describe('last stand and rising for a day', () => {
  it('the bodyguard dies in their client’s place and takes the attacker down', () => {
    const st = gameWith({ mafia: 1, bodyguard: 1, doctor: 1 }, 7, { firstNightKill: true });
    const bg = byRole(st, 'bodyguard')[0];
    const maf = byRole(st, 'mafia')[0];
    const client = st.players.find((p) => p.role === 'citizen')!;
    bg.guardTarget = client.id;
    expect(getNightPrompts(st, bg.id).map((p) => p.kind)).toContain('laststand');
    expect(submitNightAction(st, bg.id, 'laststand', true)).toBeNull();
    submitNightAction(st, maf.id, 'mafia', client.id);
    const doc = byRole(st, 'doctor')[0];
    submitNightAction(st, doc.id, 'doctor', doc.id);
    resolveNight(st, 5000);
    expect(client.alive).toBe(true);
    expect(bg.alive).toBe(false);
    expect(maf.alive).toBe(false);
    expect(bg.lastStandUsed).toBe(true);
  });
  it('a raised player talks and votes for one day only', () => {
    const st = gameWith({ mafia: 1, retributionist: 1, doctor: 1 }, 7, { firstNightKill: true });
    const ret = byRole(st, 'retributionist')[0];
    const maf = byRole(st, 'mafia')[0];
    const ghost = st.players.find((p) => p.role === 'citizen')!;
    // the ghost dies on night 1
    submitNightAction(st, maf.id, 'mafia', ghost.id);
    resolveNight(st, 3000);
    expect(ghost.alive).toBe(false);
    for (let t = 4000; st.phase !== 'night' && t < 4100; t++) { if (st.phase === 'voting') { st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null)); resolveVotes(st, t); } else advance(st, t); }
    expect(st.phase).toBe('night');
    expect(getNightPrompts(st, ret.id).map((p) => p.kind)).toContain('rise');
    expect(submitNightAction(st, ret.id, 'rise', ghost.id)).toBeNull();
    resolveNight(st, 8000);
    expect(ghost.risenDay).toBe(st.day);
    expect(buildView(st, ghost.id).me?.risen).toBe(true);
    for (let t = 9000; st.phase !== 'voting' && t < 9050; t++) advance(st, t);
    expect(st.phase).toBe('voting');
    const target = st.players.find((p) => p.alive && p.id !== ghost.id)!.id;
    expect(castVote(st, ghost.id, target)).toBeNull();
    expect(postChat(st, ghost.id, 'I am back', 'public', 9003)).toBeNull();
    expect(getNightPrompts(st, ret.id).map((p) => p.kind)).not.toContain('rise');
    // the next day they are gone again
    st.day += 1;
    expect(castVote(st, ghost.id, target)).not.toBeNull();
  });
});

/** Plays quietly through to the next night (nobody acts, nobody is voted out). */
function skipToNextNight(st: ReturnType<typeof createGame>, t: number) {
  st.players.filter((p) => p.alive).forEach((p) => submitNightAction(st, p.id, 'hide', null));
  resolveNight(st, t);
  if (st.phase === 'gameOver') return;
  advance(st, t + 1); advance(st, t + 2);
  st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null));
  resolveVotes(st, t + 3);
  advance(st, t + 4);
}

describe('lone Mafia raid bonus (realistic mode)', () => {
  it('odds sum to 1 and shift toward more rooms as the town shrinks', async () => {
    const { raidOdds } = await import('./index');
    for (const a of [7, 6, 5, 4]) expect(raidOdds(a).reduce((x, o) => x + o.chance, 0)).toBeCloseTo(1);
    const one = (a: number) => raidOdds(a).find((o) => o.slots === 1)!.chance;
    const many = (a: number) => raidOdds(a).filter((o) => o.slots === 'all' || (o.slots as number) >= 4).reduce((x, o) => x + o.chance, 0);
    expect(one(4)).toBeLessThan(one(7));
    expect(many(4)).toBeGreaterThan(many(7) * 2);
  });

  it('several rooms can be raided, but only one person dies', () => {
    let found = false;
    for (let seed = 1; seed < 400 && !found; seed++) {
      const st = createGame(lobby(6), { ...defaultSettings(6), playMode: 'task' as const, moveCards: false, roles: { mafia: 1 }, realisticMode: true, interference: false, map: 'house', randomEvents: false, firstMorning: false }, seed, 0);
      st.players.forEach((p) => ackReveal(st, p.id));
      advance(st, 1000);
      skipToNextNight(st, 1100); // night 1 is an opening night: test the bonus on night 2
      if (st.phase !== 'night' || typeof st.raidSlots !== 'number' || st.raidSlots < 2) continue;
      found = true;
      const maf = byRole(st, 'mafia')[0];
      const rooms = ['the attic', 'the kitchen', 'the garage', 'the basement', 'the bathroom'];
      st.players.forEach((p, i) => submitNightAction(st, p.id, 'hide', rooms[i % rooms.length]));
      const prompt = getNightPrompts(st, maf.id).find((p) => p.kind === 'raid')!;
      expect(prompt.pick).toBe(st.raidSlots);
      expect(submitNightAction(st, maf.id, 'raid', rooms.slice(0, st.raidSlots))).toBeNull();
      expect(submitNightAction(st, maf.id, 'raid', [...rooms, 'the staircase', 'the living room'].slice(0, st.raidSlots + 1))).toBe('Invalid choice.');
      submitNightAction(st, maf.id, 'raid', rooms.slice(0, st.raidSlots));
      const r = resolveNight(st, 5000);
      expect(r.deaths.filter((d) => d.cause === 'mafia').length).toBe(1);
      expect(r.raidRooms!.length).toBeGreaterThanOrEqual(2);
    }
    expect(found).toBe(true);
  });

  it('only for a lone Mafia in a town of fewer than 10', () => {
    const big = createGame(lobby(10), { ...defaultSettings(10), playMode: 'task' as const, moveCards: false, roles: { mafia: 1 }, realisticMode: true, randomEvents: false, firstMorning: false }, 3, 0);
    big.players.forEach((p) => ackReveal(big, p.id));
    advance(big, 1000);
    skipToNextNight(big, 1100);
    skipToNextNight(big, 1200); // 10 players: two opening nights
    expect(big.day).toBe(3);
    expect(big.raidSlots ?? null).toBeNull();
  });
});

describe('signal interference (realistic mode)', () => {
  it('jams some town powers and corrupts some results, never the Mafia', () => {
    let jams = 0, corrupt = 0, mafiaJammed = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const st = createGame(lobby(10), { ...defaultSettings(10), playMode: 'task' as const, moveCards: false, roles: { mafia: 2, detective: 1, doctor: 1, security: 1 }, realisticMode: true, randomEvents: false, firstMorning: false }, seed, 0);
      st.players.forEach((p) => ackReveal(st, p.id));
      advance(st, 1000);
      for (const id of st.jammed ?? []) {
        const p = st.players.find((x) => x.id === id)!;
        if (p.role === 'mafia') mafiaJammed++;
        jams++;
        expect(getNightPrompts(st, id).some((pr) => pr.note?.startsWith('ERROR'))).toBe(true);
        expect(getNightPrompts(st, id).some((pr) => pr.kind === p.role)).toBe(false);
      }
      const det = st.players.find((p) => p.role === 'detective')!;
      const cit = st.players.find((p) => p.role === 'citizen')!;
      if (!(st.jammed ?? []).includes(det.id)) submitNightAction(st, det.id, 'detective', cit.id);
      const r = resolveNight(st, 5000);
      if (r.corrupted?.includes(det.id)) {
        corrupt++;
        expect(r.investigations[det.id]).toBeUndefined();
      }
    }
    expect(mafiaJammed).toBe(0);
    expect(jams).toBeGreaterThan(20);
    expect(corrupt).toBeGreaterThan(5);
  });
});

describe('hacker BUFF / NERF', () => {
  const hackUntilLive = (mode: 'buff' | 'nerf', extra: Partial<GameSettings>, start = 1, roles: Partial<Record<RoleId, number>> = { mafia: 1, hacker: 1, detective: 1, doctor: 1 }) => {
    for (let seed = start; seed < start + 200; seed++) {
      const st = createGame(lobby(12), { ...defaultSettings(12), playMode: 'task' as const, moveCards: false, roles, randomEvents: false, firstMorning: false, trial: false, ...extra }, seed, 0);
      st.players.forEach((p) => ackReveal(st, p.id));
      advance(st, 1000); // night 1
      const hk = byRole(st, 'hacker')[0];
      const pr = getNightPrompts(st, hk.id).find((p) => p.kind === 'hacker')!;
      expect(pr.options).toEqual(['buff', 'nerf']);
      expect(submitNightAction(st, hk.id, 'hacker', 'boom')).toBe('Invalid choice.');
      submitNightAction(st, hk.id, 'hacker', mode);
      resolveNight(st, 2000);
      if (!st.hackPending) continue; // the firewall held (25%)
      advance(st, 3000); advance(st, 4000);
      for (const p of st.players.filter((x) => x.alive)) castVote(st, p.id, null);
      resolveVotes(st, 5000);
      advance(st, 6000); // night 2: the hack runs
      expect(st.day).toBe(2);
      expect(st.activeHack).toBe(mode);
      // no hacking on even nights
      expect(getNightPrompts(st, hk.id).some((p) => p.kind === 'hacker')).toBe(false);
      return st;
    }
    throw new Error('hack never succeeded');
  };

  it('works about 3 times out of 4', () => {
    let ok = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const st = createGame(lobby(8), { ...defaultSettings(8), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, hacker: 1 }, randomEvents: false, firstMorning: false }, seed, 0);
      st.players.forEach((p) => ackReveal(st, p.id));
      advance(st, 1000);
      submitNightAction(st, byRole(st, 'hacker')[0].id, 'hacker', 'nerf');
      resolveNight(st, 2000);
      if (st.hackPending) ok++;
    }
    expect(ok / 200).toBeGreaterThan(0.62);
    expect(ok / 200).toBeLessThan(0.88);
  });

  it('NERF in realistic mode scrambles most town maps and never the Mafia', () => {
    const st = hackUntilLive('nerf', { realisticMode: true });
    const hacked = st.mapHacked ?? [];
    expect(hacked.length).toBeGreaterThan(3);
    expect(hacked.every((id) => !['mafia', 'hacker'].includes(st.players.find((p) => p.id === id)!.role))).toBe(true);
    const victim = st.players.find((p) => hacked.includes(p.id))!;
    expect(getNightPrompts(st, victim.id).some((p) => p.kind === 'hide')).toBe(false);
    expect(getNightPrompts(st, victim.id).some((p) => p.note?.startsWith('HACKED'))).toBe(true);
  });

  it('NERF in normal mode switches jamming on', () => {
    let jams = 0;
    for (let i = 0; i < 6; i++) jams += (hackUntilLive('nerf', { map: 'house' }, 1 + i * 37).jammed ?? []).length;
    expect(jams).toBeGreaterThan(0);
  });

  it('BUFF in realistic mode with two Mafia can give extra rooms', () => {
    let multi = 0;
    for (let i = 0; i < 8; i++) {
      const st = hackUntilLive('buff', { realisticMode: true, interference: false, map: 'villa' }, 1 + i * 41);
      if (typeof st.raidSlots === 'number' && st.raidSlots > 1) multi++;
    }
    expect(multi).toBeGreaterThan(0);
  });
});

describe('realistic opening nights', () => {
  it('the Mafia may raid every room early on, longer in bigger towns', async () => {
    const { openingNights } = await import('./index');
    expect([4, 9, 10, 19, 20, 29, 30, 36].map(openingNights)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
    const st = createGame(lobby(12), { ...defaultSettings(12), playMode: 'task' as const, moveCards: false, roles: { mafia: 2 }, realisticMode: true, interference: false, map: 'house', randomEvents: false, firstMorning: false }, 9, 0);
    st.players.forEach((p) => ackReveal(st, p.id));
    advance(st, 1000);
    const m = byRole(st, 'mafia')[0];
    const pr = getNightPrompts(st, m.id).find((p) => p.kind === 'raid')!;
    expect(pr.pick).toBe(8);
    expect(getNightPrompts(st, m.id).some((p) => p.kind === 'mafia')).toBe(false); // rooms, never a player
    st.players.forEach((p) => submitNightAction(st, p.id, 'hide', 'the attic'));
    byRole(st, 'mafia').forEach((x) => submitNightAction(st, x.id, 'raid', pr.rooms!));
    const r = resolveNight(st, 2000);
    expect(r.deaths.filter((d) => d.cause === 'mafia').length).toBe(1);
  });
});

describe('first night jamming', () => {
  it('jams about half of the town powers on night 1 in realistic mode', () => {
    let powers = 0, jammed = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const st = createGame(lobby(10), { ...defaultSettings(10), playMode: 'task' as const, moveCards: false, roles: { mafia: 2, detective: 1, doctor: 1, sheriff: 1, tracker: 1 }, realisticMode: true, randomEvents: false, firstMorning: false }, seed, 0);
      st.players.forEach((p) => ackReveal(st, p.id));
      advance(st, 1000);
      powers += 4;
      jammed += (st.jammed ?? []).length;
    }
    expect(jammed / powers).toBeGreaterThan(0.42);
    expect(jammed / powers).toBeLessThan(0.58);
  });
});

describe('role abilities: contract, plant/clean, surgery, stakeout, repair', () => {
  it('Godfather contract: a vote-out pays the Mafia a second victim next night (normal mode)', () => {
    const st = gameWith({ godfather: 1, mafia: 1 }, 9);
    const gf = byRole(st, 'godfather')[0];
    const m = byRole(st, 'mafia')[0];
    const cits = byRole(st, 'citizen');
    expect(submitNightAction(st, gf.id, 'contract', cits[0].id)).toBeNull();
    submitNightAction(st, gf.id, 'mafia', null);
    submitNightAction(st, m.id, 'mafia', null);
    resolveNight(st, 2000);
    expect(st.contract?.target).toBe(cits[0].id);
    advance(st, 3000); advance(st, 4000);
    st.players.filter((p) => p.alive && p.id !== cits[0].id).forEach((p) => castVote(st, p.id, cits[0].id));
    resolveVotes(st, 5000);
    expect(st.contractReward).toBe(2);
    advance(st, 6000); // night 2
    expect(getNightPrompts(st, gf.id).some((p) => p.kind === 'contract')).toBe(false); // once per game
    submitNightAction(st, gf.id, 'mafia', cits[1].id);
    const r = resolveNight(st, 7000);
    expect(r.deaths.filter((d) => d.cause === 'mafia').length).toBe(2);
  });

  it('Janitor: two modes, three-night cooldown, planted clue names an innocent', () => {
    const st = gameWith({ mafia: 1, janitor: 1 }, 9);
    const j = byRole(st, 'janitor')[0];
    const m = byRole(st, 'mafia')[0];
    const cit = byRole(st, 'citizen');
    expect(getNightPrompts(st, j.id).find((p) => p.kind === 'janitor')!.options).toEqual(['clean', 'plant']);
    submitNightAction(st, j.id, 'janitor', 'plant');
    [m, j].forEach((x) => submitNightAction(st, x.id, 'mafia', cit[0].id));
    const r = resolveNight(st, 2000);
    const planted = cit[0].plantedOn!;
    expect(planted).toBeTruthy();
    expect(r.deaths[0].scene!.clue).toContain(st.players.find((p) => p.id === planted)!.name);
    advance(st, 3000); advance(st, 4000);
    st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null));
    resolveVotes(st, 5000);
    advance(st, 6000);
    expect(getNightPrompts(st, j.id).some((p) => p.kind === 'janitor')).toBe(false); // resting
  });

  it('Doctor surgery revives about half the time; a failure exposes the Doctor', () => {
    let revived = 0, exposed = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const st = createGame(lobby(8), { ...defaultSettings(8), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, doctor: 1 }, randomEvents: false, trial: false, firstMorning: false }, seed, 0);
      st.players.forEach((p) => ackReveal(st, p.id));
      advance(st, 1000);
      const doc = byRole(st, 'doctor')[0];
      const maf = byRole(st, 'mafia')[0];
      const cit = byRole(st, 'citizen')[0];
      submitNightAction(st, maf.id, 'mafia', cit.id);
      resolveNight(st, 2000);
      advance(st, 3000); advance(st, 4000);
      st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null));
      resolveVotes(st, 5000);
      advance(st, 6000);
      const pr = getNightPrompts(st, doc.id).find((p) => p.kind === 'surgery');
      expect(pr?.targets).toEqual([cit.id]);
      submitNightAction(st, doc.id, 'surgery', cit.id);
      const r = resolveNight(st, 7000);
      if (r.revived?.includes(cit.id)) { revived++; expect(cit.alive).toBe(true); }
      else if (st.log.some((l) => l.onlyFor?.includes(maf.id) && l.text.includes(`the Doctor is ${doc.name}`))) exposed++;
    }
    expect(revived).toBeGreaterThan(20);
    expect(exposed).toBeGreaterThan(20);
  });

  it('Detective stakeout lists the visitors of a house', () => {
    const st = gameWith({ mafia: 1, detective: 1, doctor: 1 }, 8);
    const det = byRole(st, 'detective')[0];
    const doc = byRole(st, 'doctor')[0];
    const maf = byRole(st, 'mafia')[0];
    const cit = byRole(st, 'citizen')[0];
    submitNightAction(st, det.id, 'stakeout', cit.id);
    submitNightAction(st, doc.id, 'doctor', cit.id);
    submitNightAction(st, maf.id, 'mafia', cit.id);
    resolveNight(st, 2000);
    const line = st.log.filter((l) => l.onlyFor?.includes(det.id)).find((l) => l.text.startsWith('Stakeout'))!;
    expect(line.text).toContain(doc.name);
    expect(line.text).toContain(maf.name);
  });

  it('CCTV repair turns the cameras off and halves tomorrow’s jamming', () => {
    const st = createGame(lobby(10), { ...defaultSettings(10), playMode: 'task' as const, moveCards: false, roles: { mafia: 2, security: 1, detective: 1 }, realisticMode: true, randomEvents: false, firstMorning: false }, 4, 0);
    st.players.forEach((p) => ackReveal(st, p.id));
    advance(st, 1000);
    const sec = byRole(st, 'security')[0];
    if (!(st.jammed ?? []).includes(sec.id)) {
      expect(submitNightAction(st, sec.id, 'repair', true)).toBeNull();
      submitNightAction(st, sec.id, 'security', 'the kitchen');
      const r = resolveNight(st, 2000);
      expect(r.cameras?.[sec.id]).toBeUndefined();
      expect(st.repairedNight).toBe(2);
    }
  });
});

describe('oracle flash, lightkeeper floodlight, locksmith', () => {
  it('Oracle flash shows an exact role at once, then the crystal cracks for two nights', () => {
    const st = gameWith({ mafia: 1, oracle: 1 }, 8);
    const or = byRole(st, 'oracle')[0];
    const m = byRole(st, 'mafia')[0];
    expect(submitNightAction(st, or.id, 'flash', m.id)).toBeNull();
    resolveNight(st, 2000);
    expect(st.log.some((l) => l.onlyFor?.includes(or.id) && l.text.startsWith(`Flash vision: ${m.name} is the`))).toBe(true);
    advance(st, 3000); advance(st, 3001);
    st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null));
    resolveVotes(st, 3002);
    advance(st, 3003);
    expect(getNightPrompts(st, or.id).some((p) => p.note?.includes('cracked'))).toBe(true);
    expect(getNightPrompts(st, or.id).some((p) => p.kind === 'oracle' || p.kind === 'flash')).toBe(false);
  });

  it('Locksmith catches a role red-handed when the locked player acts', () => {
    const st = gameWith({ mafia: 1, locksmith: 1, doctor: 1 }, 8);
    const ls = byRole(st, 'locksmith')[0];
    const doc = byRole(st, 'doctor')[0];
    submitNightAction(st, ls.id, 'locksmith', doc.id);
    submitNightAction(st, doc.id, 'doctor', doc.id);
    resolveNight(st, 2000);
    expect(st.log.some((l) => l.onlyFor?.includes(ls.id) && l.text.includes(`${doc.name} tried to use a power. They are the Doctor.`))).toBe(true);
  });

  it('a locked room cannot be raided (unless the lock is picked); a floodlit room blinds the raid', () => {
    let safeLock = 0, safeBeam = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const kind of ['lockroom', 'floodlight'] as const) {
        const roles = kind === 'lockroom' ? { mafia: 1, locksmith: 1 } : { mafia: 1, lightkeeper: 1 };
        const st = createGame(lobby(12), { ...defaultSettings(12), playMode: 'task' as const, moveCards: false, roles, realisticMode: true, interference: false, map: 'house', randomEvents: false, firstMorning: false }, seed, 0);
        st.players.forEach((p) => ackReveal(st, p.id));
        advance(st, 1000);
        const actor = byRole(st, kind === 'lockroom' ? 'locksmith' : 'lightkeeper')[0];
        const m = byRole(st, 'mafia')[0];
        st.players.forEach((p) => submitNightAction(st, p.id, 'hide', p.id === m.id || p.id === actor.id ? 'the garage' : 'the attic'));
        expect(submitNightAction(st, actor.id, kind, 'the attic')).toBeNull();
        submitNightAction(st, m.id, 'raid', ['the attic']);
        const r = resolveNight(st, 2000);
        if (!r.deaths.some((d) => d.cause === 'mafia')) kind === 'lockroom' ? safeLock++ : safeBeam++;
      }
    }
    expect(safeLock).toBeGreaterThan(22); // ~75% of the time the lock holds
    expect(safeBeam).toBe(40);
  });

  it('Lightkeeper works with a Hacker or in realistic mode, not alone in normal mode', () => {
    expect(validateRoles({ ...defaultSettings(8), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, lightkeeper: 1 } }, 8)).toMatch(/Lightkeeper/);
    expect(validateRoles({ ...defaultSettings(8), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, hacker: 1, lightkeeper: 1 } }, 8)).toBeNull();
    expect(validateRoles({ ...defaultSettings(8), playMode: 'task' as const, moveCards: false, roles: { mafia: 1, lightkeeper: 1 }, realisticMode: true }, 8)).toBeNull();
  });
});

describe('intimidation, jester curse, executioner tricks, interrogation', () => {
  it('Mafia intimidation: no vote and scared silent for the first seconds of discussion', () => {
    const st = gameWith({ mafia: 2 }, 9);
    const m = byRole(st, 'mafia')[0];
    const cit = byRole(st, 'citizen')[0];
    expect(submitNightAction(st, m.id, 'intimidate', cit.id)).toBeNull();
    resolveNight(st, 2000);
    advance(st, 3000); // discussion
    expect(postChat(st, cit.id, 'help', 'public', 4000)).toMatch(/scared/);
    expect(postChat(st, cit.id, 'ok now', 'public', 14000)).toBeNull();
    advance(st, 15000); // voting
    expect(castVote(st, cit.id, m.id)).toMatch(/lost your vote/);
  });

  it('Jester: voted out curses a voter, who dies the next night', () => {
    const st = gameWith({ mafia: 1, jester: 1 }, 8);
    const j = byRole(st, 'jester')[0];
    resolveNight(st, 2000);
    advance(st, 3000); advance(st, 4000);
    st.players.filter((p) => p.alive && p.id !== j.id).forEach((p) => castVote(st, p.id, j.id));
    resolveVotes(st, 5000);
    const cursed = st.jesterCurse!.target;
    advance(st, 6000); // night 2
    const r = resolveNight(st, 7000);
    expect(r.deaths.find((d) => d.playerId === cursed)?.cause).toBe('curse');
  });

  it('Jester fake guilt fools the Detective once', () => {
    const st = gameWith({ mafia: 1, jester: 1, detective: 1 }, 8);
    const j = byRole(st, 'jester')[0];
    const det = byRole(st, 'detective')[0];
    submitNightAction(st, j.id, 'fakeguilt', true);
    submitNightAction(st, det.id, 'detective', j.id);
    expect(resolveNight(st, 2000).investigations[det.id].result).toBe('suspicious');
    expect(j.fakeGuiltUsed).toBe(true);
  });

  it('Executioner can swap targets and start a public rumor', () => {
    const st = gameWith({ mafia: 1, executioner: 1 }, 9);
    const ex = byRole(st, 'executioner')[0];
    const pr = getNightPrompts(st, ex.id).find((p) => p.kind === 'switchtarget')!;
    expect(pr.targets.length).toBe(2);
    submitNightAction(st, ex.id, 'switchtarget', pr.targets[0]);
    const victim = st.players.find((p) => p.id !== ex.id && p.role === 'citizen')!;
    submitNightAction(st, ex.id, 'rumor', victim.id);
    resolveNight(st, 2000);
    expect(ex.execTarget).toBe(pr.targets[0]);
    expect(st.log.some((l) => !l.onlyFor && l.text === `Rumor: someone saw ${victim.name} sneaking out last night.`)).toBe(true);
  });

  it('Sheriff interrogation shows a guilty heart racing, and replaces the shot', () => {
    const st = gameWith({ mafia: 1, sheriff: 1 }, 8);
    const sh = byRole(st, 'sheriff')[0];
    const m = byRole(st, 'mafia')[0];
    submitNightAction(st, sh.id, 'sheriff', m.id);
    submitNightAction(st, sh.id, 'interrogate', m.id);
    const r = resolveNight(st, 2000);
    expect(r.interrogation).toEqual({ sheriff: sh.id, target: m.id, spike: true });
    expect(m.alive).toBe(true);
    expect(sh.shotsLeft).toBe(1);
  });
});

describe('gambler double bet, serial killer frenzy, spy wiretap, witness premonition, twin bond', () => {
  it('Gambler: a winning double bet steals the power for the next night', () => {
    const st = gameWith({ mafia: 1, gambler: 1, doctor: 1 }, 8);
    const g = byRole(st, 'gambler')[0];
    const doc = byRole(st, 'doctor')[0];
    expect(getNightPrompts(st, g.id).map((p) => p.kind)).toContain('doublebet');
    expect(submitNightAction(st, g.id, 'doublebet', true)).toBeNull();
    expect(submitNightAction(st, g.id, 'gambler', `${doc.id}|doctor`)).toBeNull();
    resolveNight(st, 2000);
    expect(g.stolen).toEqual({ role: 'doctor', night: 2 });
    expect(g.doubleBetUsed).toBe(true);
    st.day = 2; st.phase = 'night'; st.actions = { ...st.actions, doctor: {} };
    const kinds = getNightPrompts(st, g.id).map((p) => p.kind);
    expect(kinds).toContain('doctor');
    expect(kinds).not.toContain('doublebet');
  });

  it('Serial Killer: two kills earn a frenzy night with a second victim', () => {
    const st = gameWith({ mafia: 1, serialkiller: 1 }, 10);
    const sk = byRole(st, 'serialkiller')[0];
    expect(getNightPrompts(st, sk.id).map((p) => p.kind)).not.toContain('frenzy');
    sk.skKills = 2;
    const [a, b] = byRole(st, 'citizen');
    expect(submitNightAction(st, sk.id, 'serialkiller', a.id)).toBeNull();
    expect(submitNightAction(st, sk.id, 'frenzy', b.id)).toBeNull();
    resolveNight(st, 2000);
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(false);
    expect(sk.skKills).toBe(4);
    expect(sk.frenzyUsed).toBe(1);
  });

  it('Spy wiretap: once per game, sometimes names a Mafia member', () => {
    let named = false;
    for (let seed = 1; seed <= 20 && !named; seed++) {
      const st = gameWith({ mafia: 2, spy: 1 }, 9);
      st.seed = seed * 101;
      const spy = byRole(st, 'spy')[0];
      expect(submitNightAction(st, spy.id, 'wiretap', true)).toBeNull();
      resolveNight(st, 2000);
      expect(spy.wiretapUsed).toBe(true);
      const line = st.log.find((l) => l.onlyFor?.includes(spy.id) && l.text.startsWith('Wiretap: you heard'));
      if (line) {
        named = true;
        expect(byRole(st, 'mafia').some((m) => line.text.includes(m.name))).toBe(true);
      }
    }
    expect(named).toBe(true);
  });

  it('Witness premonition: survives the attack and sees the attacker', () => {
    const st = gameWith({ mafia: 1, witness: 1 }, 8);
    const w = byRole(st, 'witness')[0];
    const m = byRole(st, 'mafia')[0];
    submitNightAction(st, m.id, 'mafia', w.id);
    expect(submitNightAction(st, w.id, 'premonition', true)).toBeNull();
    resolveNight(st, 2000);
    expect(w.alive).toBe(true);
    expect(w.sawKiller).toBe(m.id);
    expect(w.premonitionUsed).toBe(true);
  });

  it('Twin bond: the other twin takes the blow', () => {
    const st = gameWith({ mafia: 1, twin: 2 }, 8);
    const [a, b] = byRole(st, 'twin');
    const m = byRole(st, 'mafia')[0];
    submitNightAction(st, m.id, 'mafia', a.id);
    expect(submitNightAction(st, b.id, 'bond', true)).toBeNull();
    resolveNight(st, 2000);
    expect(a.alive).toBe(true);
    expect(b.alive).toBe(false);
    expect(st.log.some((l) => l.onlyFor?.includes(a.id) && l.text.includes(m.name))).toBe(true);
  });
});

describe('the second set of secret moves', () => {
  const cit = (st: ReturnType<typeof gameWith>, k = 0) => st.players.filter((p) => p.role === 'citizen')[k];
  const events = (st: ReturnType<typeof gameWith>) => st.log.filter((l) => !l.onlyFor).map((l) => l.text).join('\n');
  const privateTo = (st: ReturnType<typeof gameWith>, id: string) => st.log.filter((l) => l.onlyFor?.includes(id)).map((l) => l.text).join('\n');
  /** from dawn straight into the vote */
  const toVote = (st: ReturnType<typeof gameWith>, t: number) => { advance(st, t); advance(st, t + 1); };

  it('Cupid: the arrow of truth tells everyone if two players are on the same side, and gives Cupid away', () => {
    const st = gameWith({ mafia: 1, cupid: 1 }, 6);
    const c = byRole(st, 'cupid')[0], m = byRole(st, 'mafia')[0];
    expect(submitNightAction(st, c.id, 'truearrow', [m.id, cit(st).id])).toBeNull();
    resolveNight(st, 3000);
    expect(events(st)).toContain(`${m.name} and ${cit(st).name} are on different sides`);
    expect(privateTo(st, m.id)).toContain(`${c.name} is Cupid`);
  });
  it('Baker: crumbs name every visitor, and nobody gets a double vote', () => {
    const st = gameWith({ mafia: 1, baker: 1, doctor: 1 }, 7);
    const b = byRole(st, 'baker')[0], d = byRole(st, 'doctor')[0];
    submitNightAction(st, b.id, 'crumbs', cit(st).id);
    submitNightAction(st, d.id, 'doctor', cit(st).id);
    resolveNight(st, 3000);
    expect(events(st)).toContain(`${d.name} visited ${cit(st).name} last night`);
    expect(st.bread).toEqual([]);
  });
  it('Coroner: a line-up of three always holds the killer, and the killer learns who the Coroner is', () => {
    const st = gameWith({ mafia: 1, coroner: 1, doctor: 1 }, 8, { firstNightKill: true });
    const c = byRole(st, 'coroner')[0], m = byRole(st, 'mafia')[0], v = cit(st);
    submitNightAction(st, m.id, 'mafia', v.id);
    resolveNight(st, 3000);
    toVote(st, 3500); st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null)); resolveVotes(st, 4000); advance(st, 4100);
    expect(submitNightAction(st, c.id, 'lineup', v.id)).toBeNull();
    resolveNight(st, 5000);
    const line = privateTo(st, c.id).split('\n').find((l) => l.startsWith('Line-up'))!;
    expect(line).toContain(m.name);
    expect(line.split(':')[1].split(',').length).toBe(3);
    expect(privateTo(st, m.id)).toContain(`${c.name} is the Coroner`);
  });
  it('Tracker: the GPS reports every morning and the usual tracking is gone', () => {
    const st = gameWith({ mafia: 1, tracker: 1, doctor: 1 }, 8, { firstNightKill: true });
    const tr = byRole(st, 'tracker')[0], m = byRole(st, 'mafia')[0];
    submitNightAction(st, tr.id, 'gps', m.id);
    submitNightAction(st, m.id, 'mafia', cit(st).id);
    resolveNight(st, 3000);
    expect(privateTo(st, tr.id)).toContain(`GPS: ${m.name} visited ${cit(st).name}`);
    toVote(st, 3500); st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null)); resolveVotes(st, 4000); advance(st, 4100);
    expect(getNightPrompts(st, tr.id).map((p) => p.kind)).not.toContain('tracker');
    submitNightAction(st, m.id, 'mafia', cit(st, 1).id);
    resolveNight(st, 5000);
    expect(privateTo(st, tr.id)).toContain(`GPS: ${m.name} visited ${cit(st, 1).name}`);
  });
  it('Veteran: the sunrise shot goes through protection, and the Veteran is revealed and spent', () => {
    const st = gameWith({ mafia: 1, veteran: 1, doctor: 1 }, 7);
    const v = byRole(st, 'veteran')[0], m = byRole(st, 'mafia')[0], d = byRole(st, 'doctor')[0];
    submitNightAction(st, v.id, 'daylight', m.id);
    submitNightAction(st, d.id, 'doctor', m.id);
    resolveNight(st, 3000);
    expect(m.alive).toBe(false);
    expect(v.alertsLeft).toBe(0);
    expect(events(st)).toContain(`${v.name}, the Veteran, shot ${m.name}`);
  });
  it('Journalist: the live broadcast reports the night without names and spends the big story', () => {
    const st = gameWith({ mafia: 1, journalist: 1, doctor: 1 }, 7, { firstNightKill: true });
    const j = byRole(st, 'journalist')[0], m = byRole(st, 'mafia')[0], d = byRole(st, 'doctor')[0];
    submitNightAction(st, j.id, 'live', true);
    submitNightAction(st, d.id, 'doctor', cit(st).id);
    submitNightAction(st, m.id, 'mafia', cit(st, 1).id);
    resolveNight(st, 3000);
    expect(events(st)).toContain(`Live: someone protected ${cit(st).name}.`);
    expect(events(st)).toContain(`Live: the Mafia went after ${cit(st, 1).name}.`);
    expect(j.journalistUsed).toBe(true);
  });
  it('Medium: at a séance the dead vote as one and the Medium does not vote', () => {
    const st = gameWith({ mafia: 1, medium: 1, doctor: 1 }, 8, { firstNightKill: true });
    const md = byRole(st, 'medium')[0], m = byRole(st, 'mafia')[0], ghost = cit(st);
    submitNightAction(st, m.id, 'mafia', ghost.id);
    submitNightAction(st, md.id, 'seance', true);
    resolveNight(st, 3000);
    toVote(st, 3500);
    expect(st.phase).toBe('voting');
    expect(buildView(st, ghost.id).me?.spiritVote).toBe(true);
    expect(castVote(st, ghost.id, m.id)).toBeNull();
    expect(castVote(st, md.id, m.id)).not.toBeNull();
    castVote(st, cit(st, 1).id, m.id);
    expect(resolveVotes(st, 4000).tally[m.id]).toBe(3);
  });
  it('Mayor: under martial law the Mayor’s vote decides, and an innocent takes the Mayor down', () => {
    const st = gameWith({ mafia: 1, mayor: 1, doctor: 1 }, 7);
    const my = byRole(st, 'mayor')[0];
    submitNightAction(st, my.id, 'martial', true);
    resolveNight(st, 3000);
    toVote(st, 3500);
    st.players.filter((p) => p.alive && p.id !== my.id).forEach((p) => castVote(st, p.id, null));
    castVote(st, my.id, cit(st).id);
    const r = resolveVotes(st, 4000);
    expect(r.eliminated).toBe(cit(st).id);
    expect(my.alive).toBe(false);
  });
  it('Bomb: the wired player takes a Mafia member down, and the Bomb no longer blows', () => {
    const st = gameWith({ mafia: 2, bomb: 1, doctor: 1 }, 8, { firstNightKill: true });
    const b = byRole(st, 'bomb')[0], ms = byRole(st, 'mafia');
    submitNightAction(st, b.id, 'wire', cit(st).id);
    ms.forEach((m) => submitNightAction(st, m.id, 'mafia', cit(st).id));
    resolveNight(st, 3000);
    expect(cit(st).alive).toBe(false);
    expect(ms.filter((m) => !m.alive).length).toBe(1);
    expect(b.defused).toBe(true);
  });
  it('Locksmith: a curfew stops every visit but the one to the Locksmith', () => {
    const st = gameWith({ mafia: 1, locksmith: 1, doctor: 1 }, 7, { firstNightKill: true });
    const ls = byRole(st, 'locksmith')[0], m = byRole(st, 'mafia')[0];
    submitNightAction(st, ls.id, 'curfew', true);
    submitNightAction(st, m.id, 'mafia', cit(st).id);
    resolveNight(st, 3000);
    expect(cit(st).alive).toBe(true);
    expect(privateTo(st, m.id)).toContain(`${ls.name}, the Locksmith`);
  });
  it('Silencer: the gag holds night after night while the Silencer lives', () => {
    const st = gameWith({ silencer: 1, doctor: 1 }, 7);
    const sil = byRole(st, 'silencer')[0], v = cit(st);
    skipToNextNight(st, 3000);
    expect(submitNightAction(st, sil.id, 'gag', v.id)).toBeNull();
    resolveNight(st, 5000);
    expect(v.silenced).toBe(true);
    advance(st, 5100); advance(st, 5200); st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null)); resolveVotes(st, 5300); advance(st, 5400);
    expect(getNightPrompts(st, sil.id).map((p) => p.kind)).not.toContain('silencer');
    resolveNight(st, 6000);
    expect(v.silenced).toBe(true);
  });
  it('Hacker: a hijacked Doctor protects someone else, and hacking pauses', () => {
    const st = gameWith({ mafia: 1, hacker: 1, doctor: 1 }, 8, { firstNightKill: true });
    const hk = byRole(st, 'hacker')[0], m = byRole(st, 'mafia')[0], d = byRole(st, 'doctor')[0];
    submitNightAction(st, d.id, 'doctor', cit(st).id);
    expect(submitNightAction(st, hk.id, 'hijack', [m.id, cit(st, 1).id])).not.toBeNull(); // a Mafia device cannot be hijacked
    expect(submitNightAction(st, hk.id, 'hijack', [d.id, cit(st, 1).id])).toBeNull();
    submitNightAction(st, m.id, 'mafia', cit(st).id);
    resolveNight(st, 3000);
    expect(cit(st).alive).toBe(false);
    expect(privateTo(st, d.id)).toContain('Your device was hacked');
    expect(hk.hackPauseUntil).toBe(4);
  });
  it('Shapeshifter: a faked death looks real, keeps them hunting, and the Coroner can open the grave', () => {
    const st = gameWith({ mafia: 1, shapeshifter: 1, coroner: 1, doctor: 1 }, 9);
    const sh = byRole(st, 'shapeshifter')[0], c = byRole(st, 'coroner')[0];
    submitNightAction(st, sh.id, 'fakedeath', true);
    resolveNight(st, 3000);
    expect(sh.alive).toBe(true);
    expect(buildView(st, cit(st).id).players.find((p) => p.id === sh.id)?.alive).toBe(false);
    expect(buildView(st, byRole(st, 'mafia')[0].id).players.find((p) => p.id === sh.id)?.alive).toBe(true);
    toVote(st, 3500);
    expect(castVote(st, sh.id, cit(st).id)).not.toBeNull();
    st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null)); resolveVotes(st, 4000); advance(st, 4100);
    expect(getNightPrompts(st, sh.id).map((p) => p.kind)).toContain('mafia');
    submitNightAction(st, c.id, 'coroner', sh.id);
    resolveNight(st, 5000);
    expect(sh.fakeDead).toBe(false);
    expect(events(st)).toContain('they are the Shapeshifter');
  });
  it('Janitor: a wiped memory leaves the Detective with nothing', () => {
    const st = gameWith({ mafia: 1, janitor: 1, detective: 1 }, 8);
    const j = byRole(st, 'janitor')[0], det = byRole(st, 'detective')[0];
    submitNightAction(st, det.id, 'detective', j.id);
    submitNightAction(st, j.id, 'erase', det.id);
    const r = resolveNight(st, 3000);
    expect(r.investigations[det.id]).toBeUndefined();
    expect(privateTo(st, det.id)).toContain('A page was torn');
    expect(privateTo(st, det.id)).not.toContain('Investigation:');
  });
  it('Framer: mass hysteria rigs the Detective for two nights, or half-works for one', () => {
    let full = 0, half = 0, second = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const st = gameWith({ mafia: 1, framer: 1, detective: 1, doctor: 1 }, 9);
      st.seed = seed * 7919;
      const f = byRole(st, 'framer')[0], m = byRole(st, 'mafia')[0], det = byRole(st, 'detective')[0];
      const c = st.players.find((p) => p.role === 'citizen')!;
      submitNightAction(st, f.id, 'smear', true);
      submitNightAction(st, det.id, 'detective', c.id);
      const r = resolveNight(st, 3000);
      expect(f.smearUsed).toBe(true);
      expect(st.smear).toBeTruthy();
      if (st.smear!.all) {
        full++;
        expect(r.investigations[det.id].result).toBe('suspicious');
        expect(st.smear!.until).toBe(st.day + 1);
        // the next night: the Mafia look clean, and so does the Framer
        if (st.phase !== 'gameOver') {
          advance(st, 5001); advance(st, 5002);
          st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null));
          resolveVotes(st, 5003);
          advance(st, 5004);
        }
        if (st.phase === 'night' && det.alive && m.alive) {
          submitNightAction(st, det.id, 'detective', m.id);
          const r2 = resolveNight(st, 9000);
          expect(r2.investigations[det.id]?.result).toBe('innocent');
          second++;
        }
      } else {
        half++;
        const pool = st.players.filter((p) => p.alive && p.id !== f.id).length;
        expect(st.smear!.targets.length).toBe(Math.ceil(pool / 2));
        expect(st.smear!.targets).not.toContain(f.id);
        expect(st.smear!.until).toBe(st.day);
        expect(r.investigations[det.id].result).toBe(st.smear!.targets.includes(c.id) ? 'suspicious' : 'innocent');
      }
    }
    // roughly one in four works fully
    expect(full).toBeGreaterThan(2);
    expect(half).toBeGreaterThan(full);
    expect(second).toBeGreaterThan(0);
  });
  it('Framer: a half-working hysteria still shows the Framer as Suspicious', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const st = gameWith({ mafia: 1, framer: 1, detective: 1, doctor: 1 }, 9);
      st.seed = seed * 104723;
      const f = byRole(st, 'framer')[0], det = byRole(st, 'detective')[0];
      submitNightAction(st, f.id, 'smear', true);
      submitNightAction(st, det.id, 'detective', f.id);
      const r = resolveNight(st, 3000);
      expect(r.investigations[det.id].result).toBe(st.smear!.all ? 'innocent' : 'suspicious');
    }
  });
  it('Grinch: a robbed Doctor saves nobody, and the same player cannot be robbed two nights running', () => {
    const st = gameWith({ grinch: 1, mafia: 1, doctor: 1, detective: 1 }, 8, { firstNightKill: true });
    const g = byRole(st, 'grinch')[0], m = byRole(st, 'mafia')[0], doc = byRole(st, 'doctor')[0];
    const c = st.players.find((p) => p.role === 'citizen')!;
    expect(getNightPrompts(st, g.id).find((p) => p.kind === 'grinch')?.targets).toContain(doc.id);
    expect(getNightPrompts(st, g.id).find((p) => p.kind === 'grinch')?.targets).not.toContain(m.id);
    submitNightAction(st, g.id, 'grinch', doc.id);
    submitNightAction(st, doc.id, 'doctor', c.id);
    submitNightAction(st, m.id, 'mafia', c.id);
    submitNightAction(st, g.id, 'mafia', c.id);
    const r = resolveNight(st, 3000);
    expect(c.alive).toBe(false);
    expect(r.saved).toBe(false);
    expect(st.log.some((l) => l.text.includes('presents were stolen') && l.onlyFor?.includes(doc.id))).toBe(true);
    if (st.phase === 'gameOver') return;
    advance(st, 3001); advance(st, 3002);
    st.players.filter((p) => p.alive).forEach((p) => castVote(st, p.id, null));
    resolveVotes(st, 3003); advance(st, 3004);
    expect(st.phase).toBe('night');
    expect(getNightPrompts(st, g.id).find((p) => p.kind === 'grinch')?.targets).not.toContain(doc.id);
  });
  it('Grinch: stealing Christmas stops every town power, leaves a green trail, then a two-night pause and a three-night rule', () => {
    const st = gameWith({ grinch: 1, mafia: 1, doctor: 1, detective: 1 }, 8, { firstNightKill: true });
    const g = byRole(st, 'grinch')[0], m = byRole(st, 'mafia')[0], doc = byRole(st, 'doctor')[0], det = byRole(st, 'detective')[0];
    const c = st.players.find((p) => p.role === 'citizen')!;
    submitNightAction(st, g.id, 'stealxmas', true);
    submitNightAction(st, det.id, 'detective', m.id);
    submitNightAction(st, doc.id, 'doctor', c.id);
    submitNightAction(st, m.id, 'mafia', c.id);
    const r = resolveNight(st, 3000);
    expect(r.xmasStolen).toBe(true);
    expect(r.investigations[det.id]).toBeUndefined();
    expect(c.alive).toBe(false);
    expect(r.greenTrail).toHaveLength(3);
    expect(r.greenTrail).toContain(g.name);
    expect(g.stealXmasUsed).toBe(true);
    expect(buildView(st, det.id).lastNight?.greenTrail).toContain(g.name);
    // the next two nights: no robbing; the third night: robbing again
    const day = st.day;
    for (const d of [day + 1, day + 2]) {
      st.day = d; st.phase = 'night';
      expect(getNightPrompts(st, g.id).some((p) => p.kind === 'grinch')).toBe(false);
      expect(getNightPrompts(st, g.id).some((p) => p.kind === 'stealxmas')).toBe(false);
    }
    st.day = day + 3;
    g.grinchRobbed = { [doc.id]: day + 1, [det.id]: day };
    const targets = getNightPrompts(st, g.id).find((p) => p.kind === 'grinch')?.targets ?? [];
    expect(targets).not.toContain(doc.id); // robbed two nights ago: still within three nights
    expect(targets).toContain(det.id); // robbed three nights ago: free again
  });
  it('Survivor: the human shield sends the attack elsewhere and burns every vest', () => {
    const st = gameWith({ mafia: 1, survivor: 1, doctor: 1 }, 7, { firstNightKill: true });
    const sv = byRole(st, 'survivor')[0], m = byRole(st, 'mafia')[0];
    submitNightAction(st, sv.id, 'decoy', true);
    submitNightAction(st, m.id, 'mafia', sv.id);
    const r = resolveNight(st, 3000);
    expect(sv.alive).toBe(true);
    expect(sv.vestsLeft).toBe(0);
    expect(r.deaths.length).toBe(1);
  });
});
