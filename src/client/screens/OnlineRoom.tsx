import type { GameSettings } from "../../engine";
import { TutorialVideo, TutorialWait } from '../game/TutorialVideo';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { MIN_PLAYERS, validateRoles } from '../../engine';
import { Background } from '../components/Background';
import { PlayerCard, PlayerGrid } from '../components/PlayerGrid';
import { SettingsForm } from '../components/SettingsForm';
import { Radar } from '../components/Radar';
import { Button, Modal, Page, Panel, TopBar } from '../components/ui';
import { Chat } from '../components/Chat';
import { GameShell } from '../game/GameShell';
import type { GameActions } from '../game/types';
import { navigate } from '../lib/router';
import { toast } from '../lib/toast';
import { isFriend, addFriend, recordRoom, setMyRoom, startFriendNet, useFriends, hasSent, friendToast } from '../lib/friends';
import { InviteSheet } from './Friends';
import { openProfile } from '../components/PlayerProfile';
import { SpectatorScreen } from '../game/SpectatorScreen';
import { setMusicMood, sfx } from '../lib/audio';
import { connect, send, useOnline } from '../online/socket';
import { t } from '../lib/i18n';
import { P2P_MODE } from '../lib/env';
import { loadLast } from '../online/p2p';
import { hostingRoom, onRoomServer } from '../online/socket';
import { Icon } from '../components/Icon';
import { UndercoverGame } from '../undercover/UndercoverGame';
import type { UcActions } from '../undercover/UndercoverGame';
import { UcSettingsForm } from '../undercover/UcSettingsForm';
import { CorkBoard } from '../undercover/kit';
import { validateUc, UC_MIN_PLAYERS } from '../../undercover/engine';
import { UC_PACKS } from '../../undercover/words';
import { CcScene, CcSettingsForm, ColdCaseGame } from '../coldcase/ColdCase';
import type { CcActions } from '../coldcase/ColdCase';
import { validateCc, CC_MIN_PLAYERS } from '../../coldcase/engine';
import { SketchGame, SkScene, SkSettingsForm } from '../sketch/Sketch';
import { DeepCoverRoom } from '../deepcover/DeepCoverRoom';
import { ProfilerRoom } from '../profiler/ProfilerRoom';
import { MafiaSeats, UcSeats } from '../components/LobbySeats';
import type { SkActions } from '../sketch/Sketch';
import { validateSk, SK_MIN_PLAYERS } from '../../sketch/engine';

export function OnlineRoom() {
  const online = useOnline();
  const room = online.room;
  useEffect(() => connect(), []);
  // remember who we play with, and let friends see (and join) this room while it is in the lobby
  useEffect(() => {
    if (!room) { setMyRoom(null, null, false); return; }
    recordRoom(room.code, room.players);
    setMyRoom(room.code, room.gameType, room.status !== 'lobby');
    startFriendNet();
  }, [room?.code, room?.players, room?.status, room?.gameType]);
  useEffect(() => () => setMyRoom(null, null, false), []);
  useEffect(() => {
    if (online.status === 'online' && !room && !(P2P_MODE && loadLast())) {
      const t = setTimeout(() => navigate('/menu'), 1500);
      return () => clearTimeout(t);
    }
  }, [online.status, room]);

  const actions = useMemo<GameActions>(
    () => ({
      mode: 'online',
      isHost: !!room && room.hostId === online.guestId,
      clockOffset: online.clockOffset,
      ackReveal: () => send({ t: 'ackReveal' }),
      nightAction: (kind, target) => send({ t: 'nightAction', kind, target }),
      vote: (target) => send({ t: 'vote', target }),
      judge: (verdict) => send({ t: 'judge', verdict }),
      lastWords: (text) => send({ t: 'lastWords', text }),
      chat: (text, channel) => send({ t: 'chat', text, channel }),
      inspectClue: (index) => send({ t: 'inspectClue', index }),
      skipPhase: () => send({ t: 'skipPhase' }),
      playAgain: () => send({ t: 'playAgain' }),
      leave: () => {
        send({ t: 'leaveRoom' });
        navigate(room?.gameType === 'undercover' ? '/undercover' : room?.gameType === 'coldcase' ? '/coldcase' : room?.gameType === 'sketch' ? '/sketch' : room?.gameType === 'deepcover' ? '/deepcover' : room?.gameType === 'profiler' ? '/profiler' : '/menu');
      }
    }),
    [room?.hostId, online.guestId, online.clockOffset, room?.gameType]
  );

  if (!room) {
    return (
      <Page>
        <Background />
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
          <Radar size={120} label={P2P_MODE ? t('Connecting to the host…') : online.status === 'online' ? t('Finding your room…') : t('Connecting to the server…')} />
          <Button variant="ghost" className="mt-6" onClick={() => navigate('/menu')}>{t("Back to menu")}</Button>
        </div>
      </Page>
    );
  }

  if (room.gameType === 'deepcover') return <DeepCoverRoom />;
  if (room.gameType === 'profiler') return <ProfilerRoom />;
  if (room.sk && room.status !== 'lobby') {
    const skActions: SkActions = {
      act: (action) => send({ t: 'sk', action }),
      playAgain: () => send({ t: 'playAgain' }),
      leave: actions.leave,
      isHost: actions.isHost,
      clockOffset: online.clockOffset
    };
    return <SketchGame view={room.sk} actions={skActions} roomCode={room.code} />;
  }
  if (room.cc && room.status !== 'lobby') {
    const ccActions: CcActions = {
      act: (action) => send({ t: 'cc', action }),
      playAgain: () => send({ t: 'playAgain' }),
      leave: actions.leave,
      isHost: actions.isHost,
      clockOffset: online.clockOffset
    };
    return <ColdCaseGame view={room.cc} actions={ccActions} roomCode={room.code} />;
  }
  if (room.uc && room.status !== 'lobby') {
    const ucActions: UcActions = {
      act: (action) => send({ t: 'uc', action }),
      chat: (text) => send({ t: 'chat', text, channel: 'public' }),
      skip: () => send({ t: 'skipPhase' }),
      playAgain: () => send({ t: 'playAgain' }),
      leave: actions.leave,
      isHost: actions.isHost,
      clockOffset: online.clockOffset
    };
    return <UndercoverGame view={room.uc} actions={ucActions} conn={online.status} roomCode={room.code} scores={room.ucScores} />;
  }
  // Mafia: the tutorial video plays on every screen; the host's Skip (or its end) deals the cards for everyone
  if (room.tutorial && room.status === 'lobby' && room.gameType === 'mafia') {
    return actions.isHost ? <TutorialVideo settings={room.settings} onDone={() => { send({ t: 'tutorial', on: false }); send({ t: 'startGame' }); }} /> : <GuestTutorial settings={room.settings} />;
  }
  if (room.game && room.status !== 'lobby') {
    return <GameShell view={room.game} actions={actions} conn={online.status} roomCode={room.code} spectating={!!room.spectating}>{room.spectating && room.game.phase !== 'gameOver' ? <SpectatorScreen view={room.game} actions={actions} spectators={room.spectators} /> : undefined}</GameShell>;
  }
  return <Lobby />;
}

function Lobby() {
  const online = useOnline();
  const room = online.room!;
  const me = online.guestId;
  const isHost = room.hostId === me;
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [inviting, setInviting] = useState(false);
  useFriends();
  useEffect(() => setMusicMood('menu'), []);
  const connected = room.players.filter((p) => p.connected).length;
  const uc = room.gameType === 'undercover';
  const cc = room.gameType === 'coldcase';
  const sk = room.gameType === 'sketch';
  const minPlayers = uc ? UC_MIN_PLAYERS : cc ? CC_MIN_PLAYERS : sk ? SK_MIN_PLAYERS : MIN_PLAYERS;
  const err = uc ? validateUc(room.ucSettings, connected) : cc ? validateCc(connected) : sk ? validateSk(connected) : validateRoles(room.settings, connected);
  const canStart = isHost && connected >= minPlayers && !err;
  const inviteLink = `${location.origin}${location.pathname}#join-${room.code}`;

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${what} copied`, 'success');
    } catch {
      toast(text, 'info', 6000);
    }
  };

  return (
    <div className={uc ? 'uc' : ''}>
    <BoardWrap on={uc} cc={cc} sk={sk}>
    <Page wide>
      <InviteSheet open={inviting} onClose={() => setInviting(false)} roomCode={room.code} />
      {!cc && !sk && <Background theme={room.settings.theme} uc={uc} />}
      <TopBar
        title={<span>{t("Lobby")} <span className="text-muted">·</span> <span className="font-mono tracking-[0.3em] text-accent">{room.code}</span></span>}
        onBack={() => setConfirmLeave(true)}
        right={
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => copy(room.code, 'Room code')}>{t("Copy code")}</Button>
            <Button size="sm" variant="ghost" onClick={() => copy(inviteLink, 'Invite link')}>{t("Copy link")}</Button>
            <span data-invite-friends className="inline-flex"><Button size="sm" onClick={() => setInviting(true)}>👥 {t('Invite friends')}</Button></span>
          </div>
        }
      />
      {P2P_MODE && (
        <div className={`mb-4 flex items-start gap-3 border p-3 text-[12px] leading-relaxed ${hostingRoom() ? 'border-amber-400/60 bg-amber-400/5 text-amber-100' : 'border-accent2/50 bg-accent2/5 text-fg/85'}`}>
          <Icon name={hostingRoom() ? 'device' : 'globe'} size={18} className="mt-0.5 shrink-0" />
          <span>
            {onRoomServer()
              ? t('This room runs on the Nightfalls server: anyone, the host too, can lock their phone or step away for a moment. If the connection drops, the game reconnects automatically.')
              : hostingRoom()
              ? t('This device is the host: the game runs here. Keep this page open and the screen on until the game ends. Share the code so friends can join.')
              : t('Connected to the host’s device. If the connection drops, the game reconnects automatically.')}
          </span>
        </div>
      )}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(['mafia', 'undercover', 'coldcase', 'sketch', 'deepcover'] as const).map((g) => {
          const on = room.gameType === g;
          return (
            <button key={g} type="button" disabled={!isHost} onClick={() => send({ t: 'setGameType', gameType: g })} className={`p-3 text-left transition ${uc ? `paper ${on ? '!bg-[#e4472f] !text-[#fff6e8]' : ''}` : `border-2 ${on ? 'border-accent bg-accent/10' : 'border-line/60 bg-ink/40'}`} ${isHost ? '' : 'cursor-default'}`}>
              <div className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider"><Icon name={g === 'mafia' ? 'mafia' : g === 'coldcase' ? 'key' : g === 'sketch' ? 'photo' : 'eye'} size={15} /> {g === 'coldcase' ? 'Cold Case' : g === 'sketch' ? 'Sketch Artist' : g === 'deepcover' ? 'Deep Cover' : t(g === 'mafia' ? 'Mafia' : 'Undercover')}{on && <Icon name="check" size={13} className="ml-auto text-accent" />}</div>
              <div className={`mt-0.5 text-[11px] leading-snug ${uc && on ? 'text-[#fff6e8]/85' : 'text-muted'}`}>{t(g === 'mafia' ? 'Secret roles, nights and votes. 4+ players.' : g === 'coldcase' ? 'Ask anything, they answer yes or no. 2+ players.' : g === 'sketch' ? 'One draws, the rest race to guess. 2+ players.' : g === 'deepcover' ? 'Rare answers fly highest. 2–6 players.' : 'Secret words: find who has a different one. 3+ players.')}</div>
            </button>
          );
        })}
      </div>
      {!isHost && <p className="-mt-2 mb-3 text-[11px] text-muted">{t('The host chooses the game.')}</p>}
      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <Panel
            title={t(`Players · ${room.players.length}/${room.maxPlayers}`)}
            right={<span className="chip"><Icon name={room.isPublic ? 'globe' : 'lock'} size={11} /> {room.isPublic ? t('public') : t('private')}</span>}
          >
            {(room.gameType === 'mafia' || uc) ? (() => {
              const Seats = uc ? UcSeats : MafiaSeats;
              return (
                <Seats players={room.players} me={me} hostId={room.hostId} empty={Math.max(0, minPlayers - room.players.length)}
                  onOpen={(p) => { sfx.click(); openProfile({ fid: p.fid, name: p.name, avatar: p.avatar, photo: p.photo, frame: p.frame }); }}
                  extra={(p) => (
                    <div className="mt-1.5 flex h-5 items-center gap-2 text-[11px]">
                      {isHost && p.id !== me && <button type="button" className={`${uc ? 'text-[#ffd9d0]' : 'text-danger'} hover:underline`} onClick={() => send({ t: 'kick', playerId: p.id })}>{t('remove')}</button>}
                      {p.id !== me && p.fid && !isFriend(p.fid) && !hasSent(p.fid) && <button type="button" data-add-friend={p.fid} className="rounded-full px-1.5 font-bold text-black" style={{ background: '#30d158' }} onClick={() => friendToast(addFriend(p.fid!, { name: p.name, avatar: p.avatar, photo: p.photo, frame: p.frame }))}>+ {t('Friend')}</button>}
                      {p.fid && isFriend(p.fid) && p.id !== me && <span className="text-muted">★ {t('Friend')}</span>}
                    </div>
                  )} />
              );
            })() : (
            <PlayerGrid>
              {room.players.map((p) => (
                <motion.div key={p.id} layout className="relative" initial={{ opacity: 0, y: -40, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }}>
                <PlayerCard
                  p={{ ...p, alive: true, silenced: false, role: null, team: null }}
                  meId={me}
                  onSelect={() => { sfx.click(); openProfile({ fid: p.fid, name: p.name, avatar: p.avatar, photo: p.photo, frame: p.frame }); }}
                  footer={isHost && p.id !== me ? <button className="text-[11px] text-danger hover:underline" onClick={(e) => { e.stopPropagation(); send({ t: 'kick', playerId: p.id }); }}>{t("remove")}</button> : p.fid && isFriend(p.fid) && p.id !== me ? <span className="text-[11px] text-muted">★ {t('Friend')}</span> : undefined}
                  badge={!p.connected ? <span className="chip !text-[10px]">{t("reconnecting\u2026")}</span> : undefined}
                />
                {/* add as a friend, right from the corner of their card */}
                {p.id !== me && p.fid && !isFriend(p.fid) && !hasSent(p.fid) && (
                  <motion.button type="button" data-add-friend={p.fid} aria-label={t('Add friend')} whileTap={{ scale: 0.85 }} onClick={(e) => { e.stopPropagation(); friendToast(addFriend(p.fid!, { name: p.name, avatar: p.avatar, photo: p.photo, frame: p.frame })); }}
                    className="absolute -right-1.5 -top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full text-[18px] font-bold leading-none text-black" style={{ background: '#30d158', boxShadow: '0 0 0 2px rgba(0,0,0,0.7), 0 2px 6px rgba(0,0,0,0.5)' }}>+</motion.button>
                )}
                </motion.div>
              ))}
              {Array.from({ length: Math.max(0, minPlayers - room.players.length) }).map((_, i) => (
                <div key={i} className="card-player border-dashed opacity-50"><div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-line text-xl text-muted">?</div><span className="text-xs text-muted">{t("waiting")}</span></div>
              ))}
            </PlayerGrid>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {err ? <span className="chip !border-amber-400/50 !text-amber-300">{t(err)}</span> : <span className="chip !border-accent2/50 !text-accent2">{t('Ready: {n} players', { n: connected })}</span>}
              {room.gameType === 'mafia' && <span className="chip">{room.settings.tutorialVideo !== false ? `🎬 ${t('Tutorial video: on')}` : `⏭ ${t('Tutorial video: off')}`}</span>}
              {!isHost && <span className="text-sm text-muted">{t("Waiting for the host to start\u2026")}</span>}
            </div>
            {isHost && (
              <motion.div className="mt-4 flex flex-wrap gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Button size="lg" disabled={!canStart} onClick={() => send(room.gameType === 'mafia' && room.settings.tutorialVideo !== false ? { t: 'tutorial', on: true } : { t: 'startGame' })}>{t("Start game")}</Button>
                <Button size="lg" variant="ghost" onClick={() => setShowSettings(true)}>{t("Game settings")}</Button>
              </motion.div>
            )}
            {isHost && (
              <button id="gm-toggle" type="button" role="switch" aria-checked={!!room.settings.gmHost} onClick={() => send({ t: 'updateSettings', settings: { gmHost: !room.settings.gmHost } })}
                className={`mt-3 flex w-full items-center gap-3 border p-3 text-left transition ${room.settings.gmHost ? 'border-accent bg-accent/10' : 'border-line/60 bg-ink/40'}`}>
                <span className="text-[22px]">📺</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold uppercase tracking-wider">{t('I run the game (no role)')}</span>
                  <span className="block text-[12px] text-muted">{t('Watch everyone from one screen, roles hidden until you tap. Share it to a TV.')}</span>
                </span>
                <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${room.settings.gmHost ? 'justify-end bg-accent' : 'justify-start bg-line'}`}><span className="h-5 w-5 rounded-full bg-white" /></span>
              </button>
            )}
            {!isHost && room.settings.gmHost && <p className="mt-3 text-[12px] text-muted">📺 {t('The host runs this game and does not get a role.')}</p>}
            {!isHost && <Button className="mt-4" variant="ghost" onClick={() => setShowSettings(true)}>{t("View settings")}</Button>}
          </Panel>
          <Panel title={t("Room summary")}>
            <SummaryChips />
          </Panel>
        </div>
        <Panel title={t("Lobby chat")} className="flex h-[26rem] flex-col lg:h-auto lg:min-h-[26rem]">
          <Chat messages={room.chat} channel="public" meId={me} onSend={(x) => send({ t: 'chat', text: x, channel: 'public' })} />
        </Panel>
      </div>

      <Modal open={showSettings} onClose={() => setShowSettings(false)} title={isHost ? t('Game settings') : t('Game settings (host only)')}>
        <div className="scrollbar-thin max-h-[70vh] overflow-y-auto pr-1">
          {sk ? (
            <SkSettingsForm settings={room.skSettings} readOnly={!isHost} onChange={(p) => send({ t: 'updateSkSettings', settings: p })} />
          ) : cc ? (
            <CcSettingsForm settings={room.ccSettings} readOnly={!isHost} onChange={(p) => send({ t: 'updateCcSettings', settings: p })} />
          ) : uc ? (
            <UcSettingsForm settings={room.ucSettings} players={Math.max(connected, UC_MIN_PLAYERS)} readOnly={!isHost} onChange={(p) => send({ t: 'updateUcSettings', settings: p })} />
          ) : (
            <SettingsForm settings={room.settings} playerCount={Math.max(connected - (room.settings.gmHost ? 1 : 0), MIN_PLAYERS)} mode="online" readOnly={!isHost} onChange={(p) => send({ t: 'updateSettings', settings: p })} />
          )}
        </div>
        <Button className="mt-3 w-full" onClick={() => setShowSettings(false)}>{t("Done")}</Button>
      </Modal>
      <Modal open={confirmLeave} onClose={() => setConfirmLeave(false)} title={t("Leave room?")}>
        <p className="text-sm text-muted">{hostingRoom() ? t('You are the host. Leaving closes the room for everyone.') : t("You'll lose your seat in this lobby.")}</p>
        <div className="mt-4 flex gap-2">
          <Button variant="danger" className="flex-1" onClick={() => { send({ t: 'leaveRoom' }); navigate(uc ? '/undercover' : cc ? '/coldcase' : sk ? '/sketch' : '/menu'); }}>{t("Leave")}</Button>
          <Button variant="ghost" className="flex-1" onClick={() => setConfirmLeave(false)}>{t("Stay")}</Button>
        </div>
      </Modal>
    </Page>
    </BoardWrap>
    </div>
  );
}

function BoardWrap({ on, cc, sk, children }: { on: boolean; cc?: boolean; sk?: boolean; children: React.ReactNode }) {
  if (sk) return <SkScene><div className="sk-lobby">{children}</div></SkScene>;
  if (cc) return <CcScene><div className="cc-lobby">{children}</div></CcScene>;
  return on ? <CorkBoard>{children}</CorkBoard> : <>{children}</>;
}

function SummaryChips() {
  const { room } = useOnline();
  if (!room) return null;
  const s = room.settings;
  const roles = Object.entries(s.roles).filter(([, n]) => n);
  if (room.gameType === 'sketch') {
    const k = room.skSettings;
    return (
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="chip">{t('{n}× round the table', { n: k.laps })}</span>
        <span className="chip">{t('{n}s to draw', { n: k.seconds })}</span>
        <span className="chip">{k.lang === 'id' ? 'Bahasa Indonesia' : 'English'}</span>
        <span className="chip">{t(k.hints ? 'Letter hints' : 'No hints')}</span>
      </div>
    );
  }
  if (room.gameType === 'coldcase') {
    const c = room.ccSettings;
    return (
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="chip">{t(c.mode === 'turns' ? 'Turns' : 'Classic')}</span>
        {c.mode !== 'turns' && <span className="chip">{t('{n}× round the table', { n: c.laps })}</span>}
        <span className="chip">{c.maxQuestions ? t('{n} questions', { n: c.maxQuestions }) : t('No question limit')}</span>
        <span className="chip">{c.minutes ? t('{n} min per case', { n: c.minutes }) : t('No time limit')}</span>
      </div>
    );
  }
  if (room.gameType === 'undercover') {
    const u = room.ucSettings;
    return (
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="chip">{t('{n} Undercover', { n: u.undercovers })}</span>
        <span className="chip">{t('{n} Mr. White', { n: u.blanks })}</span>
        <span className="chip">{t('clue {n}s', { n: u.clueSeconds })}</span>
        <span className="chip">{t('talk {n}s', { n: u.discussSeconds })}</span>
        <span className="chip">{t('vote {n}s', { n: u.voteSeconds })}</span>
        <span className="chip">{u.lang === 'id' ? 'Bahasa Indonesia' : 'English'}</span>
        {u.lang === 'id' && <span className="chip">{t(UC_PACKS.find((p) => p.id === (u.pack ?? 'all'))!.name)}</span>}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5 text-xs">
      {roles.map(([r, n]) => <span key={r} className="chip">{n}× {r}</span>)}
      <span className="chip">talk {s.discussionSeconds}s</span>
      <span className="chip">vote {s.votingSeconds}s · {s.voteMode}</span>
      <span className="chip">tie: {s.tieRule}</span>
      {s.randomEvents && <span className="chip">events {Math.round(s.eventChance * 100)}%</span>}
      <span className="chip">profile {s.theme}</span>
    </div>
  );
}

/** A guest watches the tutorial on their own screen too; skipping it just waits for the host. */
function GuestTutorial({ settings }: { settings: GameSettings }) {
  const [skipped, setSkipped] = useState(false);
  return skipped ? <TutorialWait skipped /> : <TutorialVideo guest settings={settings} onDone={() => setSkipped(true)} />;
}
