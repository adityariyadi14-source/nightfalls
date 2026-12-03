import type { ChatMessage, ClientView, GameState, PublicPlayer } from './types';

/** What the Spy hears on the bugged Mafia line: no names, and some words lost to static. */
function bugged(c: ChatMessage): ChatMessage {
  let h = 0;
  for (const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const words = c.text.split(' ').map((w, i) => (((h >> (i % 24)) + i) % 3 === 0 ? '▒▒▒' : w));
  return { ...c, from: 'bugged', name: '???', text: words.join(' ') };
}
import { canLeaveLastWords, checkWin, getNightPrompts, judgmentVoters, powerOf, tallyVotes } from './game';
import { isMafia, teamOf } from './roles';

/**
 * Builds the state a single player is allowed to see.
 * Everything secret (other roles, private actions, other investigations) is stripped here,
 * so the server never sends a client anything it shouldn't know.
 */
export function buildView(state: GameState, viewerId: string | null): ClientView {
  const me = viewerId ? state.players.find((p) => p.id === viewerId) ?? null : null;
  const over = state.phase === 'gameOver';
  const meMafia = me ? isMafia(me.role) : false;
  const spectating = !!me && !me.alive;
  const gm = !!viewerId && !!state.gmId && viewerId === state.gmId;

  const canSeeRole = (pid: string) => {
    const p = state.players.find((x) => x.id === pid)!;
    if (over) return true;
    if (me && pid === me.id) return true;
    if (spectating || gm) return true; // spectators and the game master see everything
    if (meMafia && isMafia(p.role)) return true;
    if (me && me.role === 'twin' && p.role === 'twin') return true;
    if (!p.alive && state.settings.revealRolesOnDeath && !p.cleaned) return true;
    return false;
  };

  // who sees through a faked death or a scapegoat's fake card
  const sees = (p: (typeof state.players)[number]) => over || gm || spectating || (!!me && (p.id === me.id || (meMafia && isMafia(p.role))));
  const shownRole = (p: (typeof state.players)[number]) => (p.fakeRole && !sees(p) ? p.fakeRole : p.role);
  const players: PublicPlayer[] = state.players.map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    isHost: p.isHost,
    connected: p.connected,
    alive: p.alive && !(p.fakeDead && !sees(p)),
    risen: !p.alive && p.risenDay === state.day && state.phase !== 'night',
    silenced: p.silenced,
    lastWords: state.lastWords[p.id],
    trait: state.settings.hardMode ? p.trait : undefined,
    photo: p.photo,
    frame: p.frame,
    role: canSeeRole(p.id) || (p.fakeDead && state.settings.revealRolesOnDeath) ? shownRole(p) : null,
    team: canSeeRole(p.id) || (p.fakeDead && state.settings.revealRolesOnDeath) ? teamOf(shownRole(p)) : null
  }));

  const lastReport = state.nightReports[state.nightReports.length - 1] ?? null;
  const lastNight =
    lastReport && lastReport.night === state.day && state.phase !== 'night'
      ? {
          night: lastReport.night,
          deaths: lastReport.deaths,
          saved: lastReport.saved,
          healed: !!lastReport.healed,
          guarded: lastReport.guarded,
          silenced: lastReport.silenced,
          peaceful: lastReport.peaceful,
          bread: lastReport.bread,
          lovers: lastReport.lovers,
          myInvestigation: me ? lastReport.investigations[me.id] ?? null : null,
          myClues: me && lastReport.clues?.[me.id]
            ? lastReport.clues[me.id].map((c, i) => ({ word: c.word, ownerId: lastReport.clueInspected?.[me.id]?.includes(i) || over ? c.owner : null }))
            : null,
          myClueChecksLeft: me && lastReport.clues?.[me.id] ? Math.max(0, (lastReport.clueReveals?.[me.id] ?? 0) - (lastReport.clueInspected?.[me.id]?.length ?? 0)) : 0,
          mafiaTarget: meMafia || spectating || over ? lastReport.mafiaTarget : null,
          news: lastReport.news ?? null,
          revived: lastReport.revived ?? [],
          interrogation: lastReport.interrogation ?? null,
          floodlit: !!lastReport.floodlit,
          xmasStolen: !!lastReport.xmasStolen,
          greenTrail: lastReport.greenTrail ?? [],
          alarms: lastReport.alarms ?? [],
          publicFootage: lastReport.publicFootage ?? null,
          myCamera: me ? lastReport.cameras?.[me.id] ?? null : null,
          myCorrupted: !!me && !!lastReport.corrupted?.includes(me.id)
        }
      : null;

  const anonymous = state.activeEvent === 'anonymous_vote' || !!state.settings.secretVotes;
  const voteList = state.votes.map((v) => ({ voterId: v.voterId, targetId: v.targetId }));
  const lastVoteRaw = state.voteResults[state.voteResults.length - 1] ?? null;
  const lastVote =
    lastVoteRaw && lastVoteRaw.day === state.day && (state.phase === 'voteResult' || state.phase === 'voting' || over)
      ? anonymous && !over
        ? { ...lastVoteRaw, votes: [], trial: lastVoteRaw.trial ? { ...lastVoteRaw.trial, votes: [] } : undefined }
        : lastVoteRaw
      : null;

  const myVoteRec = me ? state.votes.find((v) => v.voterId === me.id) : undefined;

  const visibleLog = state.log.filter((l) => !l.onlyFor || (me && l.onlyFor.includes(me.id)) || over);
  const spy = !!me && me.alive && me.role === 'spy' && !over;
  const visibleChat = state.chat.filter((c) => {
    if (c.channel === 'public') return true;
    if (c.channel === 'mafia') return meMafia || over || spectating || spy;
    if (c.channel === 'dead') return spectating || over || (!!me && me.role === 'medium');
    if (c.channel === 'lovers') return over || spectating || (!!me && !!me.loverId);
    return false;
  });

  return {
    id: state.id,
    phase: state.phase,
    day: state.day,
    phaseStartedAt: state.phaseStartedAt,
    phaseEndsAt: state.phaseEndsAt,
    settings: state.settings,
    players,
    me: me
      ? {
          id: me.id,
          role: me.role,
          team: teamOf(me.role),
          alive: me.alive,
          risen: !me.alive && me.risenDay === state.day && state.phase !== 'night',
          silenced: me.silenced,
          allies: meMafia
            ? state.players.filter((p) => isMafia(p.role) && p.id !== me.id).map((p) => p.id)
            : me.role === 'twin'
              ? state.players.filter((p) => p.role === 'twin' && p.id !== me.id).map((p) => p.id)
              : [],
          execTarget: me.role === 'executioner' ? me.execTarget : undefined,
          alertsLeft: me.role === 'veteran' ? me.alertsLeft : undefined,
          hideRoom: state.settings.realisticMode ? me.hideRoom : undefined,
          jammed: state.phase === 'night' && !!state.jammed?.includes(me.id),
          moveCards: me.moveCards ?? [],
          newCard: state.phase === 'night' ? me.newCard : undefined,
          hack: meMafia ? { active: state.phase === 'night' ? state.activeHack ?? null : null, pending: state.hackPending?.mode ?? null } : undefined,
          shotsLeft: me.shotsLeft,
          vestsLeft: me.vestsLeft,
          guardTarget: me.guardTarget,
          guardUsed: me.guardUsed,
          loverId: me.loverId,
          canLeaveLastWords: canLeaveLastWords(state, me.id),
          power: powerOf(me),
          sawKiller: me.sawKiller,
          gamblerWins: me.role === 'gambler' ? me.gamblerWins ?? 0 : undefined,
          charm: me.charm,
          noVoteToday: me.noVoteDay === state.day || !!me.fakeDead,
          spiritVote: !me.alive && me.risenDay !== state.day && state.spiritDay === state.day,
          martial: !!state.martial && state.martial.day === state.day && state.martial.mayor === me.id,
          mayorDouble: me.role === 'mayor' ? state.day % 2 === 1 : undefined,
          notebook:
            powerOf(me) === 'detective'
              ? state.nightReports
                  .filter((r) => r.night < state.day || state.phase !== 'night')
                  .map((r) => {
                    const inv = r.investigations[me.id];
                    const cards = r.clues?.[me.id];
                    const clues = cards?.map((c) => c.word);
                    const clueOwners = cards?.map((c, i) => (r.clueInspected?.[me.id]?.includes(i) ? c.owner : null));
                    return { night: r.night, targetId: inv?.targetId, result: inv?.result, clues, clueOwners, fog: !inv && !clues };
                  })
              : []
        }
      : null,
    nightPrompts: me ? getNightPrompts(state, me.id) : [],
    gm: gm ? {
      roles: Object.fromEntries(state.players.map((p) => [p.id, p.role])),
      night: state.phase === 'night' ? Object.entries(state.actions as unknown as Record<string, Record<string, unknown>>).flatMap(([kind, byId]) => Object.entries(byId ?? {}).filter(([, v]) => v !== null && v !== undefined && v !== false).map(([by, v]) => ({ by, kind, target: Array.isArray(v) ? v.join(', ') : String(v) }))) : []
    } : null,
    lastNight,
    votes: state.phase === 'voting' ? (anonymous ? null : voteList) : null,
    myVote: myVoteRec ? myVoteRec.targetId : undefined,
    voteTally: state.phase === 'voting' ? tallyVotes(state) : {},
    lastVote,
    recap: over ? { nights: state.recap ?? [], votes: state.voteResults } : null,
    revoteCandidates: state.revoteCandidates,
    log: visibleLog,
    chat: spy ? visibleChat.map((c) => (c.channel === 'mafia' ? bugged(c) : c)) : visibleChat,
    activeEvent: state.activeEvent,
    doubleVoter: state.doubleVoter,
    trial: state.trial
      ? {
          accused: state.trial.accused,
          voted: Object.keys(state.trial.verdicts).length,
          voters: judgmentVoters(state).length,
          myVerdict: me ? state.trial.verdicts[me.id] ?? null : null
        }
      : null,
    recentlyDead: state.players.filter((p) => canLeaveLastWords(state, p.id)).map((p) => p.id),
    bread: state.bread,
    map: state.map,
    revealAcks: state.revealAcks,
    winner: state.winner,
    mafiaTargetVotes: meMafia && state.phase === 'night' ? (state.settings.realisticMode && state.raidSlots !== 'all' ? state.actions.raid : state.actions.mafia) : null,
    eventHistory: state.eventHistory,
    startedAt: state.startedAt,
    endedAt: state.endedAt,
    ending: (state.phase === 'dayAnnounce' || state.phase === 'voteResult') && !!checkWin(state)
  };
}
