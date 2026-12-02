import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { ClientView, NightPrompt, PublicPlayer } from '../../engine';
import { ROLES, EVENTS } from '../../engine';
import type { NightActionKind } from '../../engine/game';
import { PlayerCard, PlayerGrid } from '../components/PlayerGrid';
import { Button, Panel } from '../components/ui';
import { Chat } from '../components/Chat';
import { Timer } from '../components/Timer';
import { Avatar } from '../components/Avatar';
import type { GameActions } from './types';
import { t } from '../lib/i18n';
import { sfx } from '../lib/audio';
import { NightTask } from './NightTask';
import { SleepOverlay } from '../components/ScreenFx';
import { DetectiveNotebook } from '../components/Notebook';
import { ActionFx, type FxKind } from '../components/ActionFx';
import { Icon, RoleIcon } from '../components/Icon';
import { FloorPlan } from '../components/FloorPlan';
import { SignalError } from '../components/SignalError';
import { HackChoice, HackPuzzle, HackStatus, HackedNotice } from '../components/Hack';
import { Breakers, Constellation, Roulette, Tuner, Defib, Focus, Lens, Lockpick, RansomNote, Scrub, Spotlight, WaxSeal, Wires } from '../components/Minigames';

const PROMPT_TITLE: Record<NightPrompt['kind'], { title: string; verb: string }> = {
  mafia: { title: 'Choose a victim', verb: 'Eliminate' },
  detective: { title: 'Investigate a player', verb: 'Investigate' },
  doctor: { title: 'Protect a player', verb: 'Protect' },
  bodyguard: { title: 'Choose who to guard (permanent)', verb: 'Guard' },
  sheriff: { title: 'Take a shot', verb: 'Shoot' },
  silencer: { title: 'Silence a player', verb: 'Silence' },
  survivor: { title: 'Wear a bulletproof vest tonight?', verb: 'Wear vest' },
  cupid: { title: 'Choose two lovers', verb: 'Bind' },
  baker: { title: 'Deliver bread', verb: 'Deliver' },
  scene: { title: 'Choose the place and the weapon', verb: 'Chosen' },
  hacker: { title: 'Launch a hack', verb: 'Uploaded' },
  locksmith: { title: 'Lock a door', verb: 'Locked' },
  oracle: { title: 'Study a player', verb: 'Studying' },
  gambler: { title: 'Place your bet', verb: 'Bet placed' },
  lightkeeper: { title: 'Shine your light', verb: 'Lit' },
  shapeshifter: { title: 'Take someone’s shape', verb: 'Disguised' },
  retributionist: { title: 'Take a dead player’s power', verb: 'Taken' },
  hide: { title: 'Where do you hide tonight?', verb: 'Hidden' },
  contract: { title: 'Put out a contract', verb: 'Contract' },
  surgery: { title: 'Emergency surgery', verb: 'Operating' },
  stakeout: { title: 'Stake out', verb: 'Watching' },
  repair: { title: 'Repair the network?', verb: 'Repairing' },
  flash: { title: 'Flash vision', verb: 'Seen' },
  roomsense: { title: 'Flash vision: a room', verb: 'Seen' },
  floodlight: { title: 'Floodlight the town', verb: 'Lit' },
  lockroom: { title: 'Lock a room', verb: 'Locked' },
  intimidate: { title: 'Send a threat', verb: 'Threaten' },
  alarm: { title: 'Arm the alarm', verb: 'Armed' },
  doublebet: { title: 'Double or nothing?', verb: 'All in' },
  frenzy: { title: 'Frenzy: a second victim', verb: 'Hunt' },
  wiretap: { title: 'Wiretap the Mafia', verb: 'Tapped' },
  premonition: { title: 'A bad feeling', verb: 'Alert' },
  laststand: { title: 'Last stand', verb: 'Stand guard' },
  rise: { title: 'Rise for a day', verb: 'Raise' },
  bond: { title: 'Twin bond', verb: 'Bonded' },
  replay: { title: 'Play the tape for everyone?', verb: 'Play' },
  fakeguilt: { title: 'Act guilty tonight?', verb: 'Act' },
  switchtarget: { title: 'Change your target', verb: 'Switch' },
  rumor: { title: 'Start a rumor', verb: 'Whisper' },
  interrogate: { title: 'Interrogate', verb: 'Interrogate' },
  raid: { title: 'Which room do you raid?', verb: 'Raid set' },
  security: { title: 'Pick a camera to watch', verb: 'Watching' },
  serialkiller: { title: 'Choose your victim', verb: 'Marked' },
  janitor: { title: 'Clean up or frame someone', verb: 'Ready' },
  framer: { title: 'Frame a player', verb: 'Framed' },
  coroner: { title: 'Examine a body', verb: 'Examining' },
  tracker: { title: 'Follow a player', verb: 'Following' },
  veteran: { title: 'Go on alert tonight?', verb: 'On alert' },
  journalist: { title: 'Investigate a story', verb: 'Story filed' },
  none: { title: 'Tonight', verb: '' }
};

type Pick = string | null | boolean | string[];
const FX_KINDS: Record<string, true> = { serialkiller: true, framer: true, coroner: true, tracker: true, journalist: true, veteran: true, janitor: true, doctor: true, bodyguard: true, mafia: true, sheriff: true, detective: true, silencer: true, cupid: true, baker: true, hacker: true, locksmith: true, lightkeeper: true, oracle: true, gambler: true, shapeshifter: true, retributionist: true, survivor: true };

export function NightScreen({ view, actions }: { view: ClientView; actions: GameActions }) {
  const me = view.me!;
  const role = ROLES[me.role];
  const prompts = view.nightPrompts;
  const [local, setLocal] = useState<Record<string, Pick | undefined>>({});
  const spectating = !me.alive;
  const allSubmitted = prompts.every((p) => p.submitted || p.optional);
  const idle = prompts.length > 0 && prompts.every((p) => p.kind === 'none');
  const [taskDone, setTaskDone] = useState(false);
  const ready = allSubmitted && (!idle || taskDone || actions.mode === 'online');
  const isMafiaTeam = me.allies.length > 0 || role.team === 'mafia';
  const [awake, setAwake] = useState(false);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(false);
    if (!allSubmitted) return;
    const tm = setTimeout(() => setSettled(true), idle ? 900 : 4500);
    return () => clearTimeout(tm);
  }, [allSubmitted, idle, awake]);
  const asleep = actions.mode === 'online' && !spectating && allSubmitted && settled && !awake && (idle || !isMafiaTeam);
  const event = view.activeEvent ? EVENTS[view.activeEvent] : null;
  const lover = me.loverId ? view.players.find((p) => p.id === me.loverId) : null;

  const [fx, setFx] = useState<{ kind: FxKind; target?: PublicPlayer; key: number } | null>(null);
  const pick = (kind: NightActionKind, value: Pick) => {
    const fxKind = (kind in FX_KINDS ? kind : null) as FxKind | null;
    if (fxKind && value !== null && value !== false) {
      const tid = typeof value === 'string' ? value.split('|')[0] : Array.isArray(value) ? value[1] : undefined;
      setFx({ kind: fxKind, target: tid ? view.players.find((p) => p.id === tid) : undefined, key: Date.now() });
    }
    setLocal((l) => ({ ...l, [kind]: value }));
    actions.nightAction(kind, value);
    setAwake(false);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-8 pt-4">
      <ActionFx fx={fx} onDone={() => setFx(null)} />
      {!spectating && <NewCard view={view} />}
      <SleepOverlay open={asleep} canWake={!idle} onWake={() => setAwake(true)} endsAt={view.phaseEndsAt} startedAt={view.phaseStartedAt} offset={actions.clockOffset} />
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
        <div className="glass flex items-center gap-3 p-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center border" style={{ color: role.color, borderColor: role.color + '88' }}><RoleIcon role={me.role} size={26} /></span>
          <div className="min-w-0">
            <div className="title text-3xl" style={{ color: role.color }}>{t(role.name)}</div>
            <div className="text-xs text-muted">{spectating ? t('You are dead. Watch the night unfold.') : t(role.short)}</div>
          </div>
        </div>
        {actions.mode === 'online' && <div className="w-full md:w-64"><Timer endsAt={view.phaseEndsAt} startedAt={view.phaseStartedAt} offset={actions.clockOffset} label={t('Night {n}', { n: view.day })} /></div>}
      </div>

      {!spectating && (me.gamblerWins !== undefined || (me.charm ?? 0) > 0 || me.power !== me.role || me.execTarget || me.alertsLeft !== undefined) && (
        <div className="mb-4 flex flex-wrap gap-2 text-[11px]">
          {me.gamblerWins !== undefined && <span className="chip !text-amber-200">{t('Correct guesses: {n}', { n: me.gamblerWins })}</span>}
          {(me.charm ?? 0) > 0 && <span className="chip !text-amber-200">{t('Lucky charms: {n}', { n: me.charm ?? 0 })}</span>}
          {me.power !== me.role && <span className="chip !text-sky-200">{t('Taken power: {role}', { role: ROLES[me.power].name })}</span>}
          {me.execTarget && <span className="chip !text-orange-200">{t('Your target: {name}', { name: view.players.find((p) => p.id === me.execTarget)?.name ?? '?' })}</span>}
          {me.alertsLeft !== undefined && <span className="chip !text-lime-200">{t('Alerts left: {n}', { n: me.alertsLeft })}</span>}
        </div>
      )}
      {me.hack && !spectating && <HackStatus active={me.hack.active} pending={me.hack.pending} />}
      {lover && !spectating && (
        <div className="mb-4 flex items-center gap-2 border border-pink-400/60 bg-pink-400/5 p-3 text-[13px] text-pink-200">
          <Icon name="cupid" size={16} /> {t('You are in love with {name}. If one of you dies, so does the other.', { name: lover.name })}
        </div>
      )}

      {event && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-4 border border-accent2/50 bg-accent2/5 p-3 text-[13px]">
          <Icon name={event.id} size={16} className="mr-2 align-[-3px] text-accent2" />
          <strong>{t(event.name)}:</strong> {t(event.description)}
        </motion.div>
      )}

      <div className={`grid gap-4 ${(role.team === 'mafia' || lover || me.role === 'medium' || me.role === 'spy') && !spectating ? 'lg:grid-cols-[1fr_20rem]' : ''}`}>
        <div className="space-y-4">
          {spectating ? (
            <Panel title={t('Spectating')}>
              <p className="text-sm text-muted">{t('The living are making their moves in secret. As a spirit you can see every role.')}</p>
              <div className="mt-3"><PlayerGrid>{view.players.map((p) => <PlayerCard key={p.id} p={p} small meId={me.id} />)}</PlayerGrid></div>
            </Panel>
          ) : (
            <>
              {prompts.filter((p) => !p.optional).map((prompt, i) => (
                <PromptPanel
                  key={`${prompt.kind}-${i}`}
                  prompt={prompt}
                  view={view}
                  localValue={local[prompt.kind]}
                  onPick={pick}
                  // pretend-busy chores: only on a shared phone, where the people next to you could see you idle
                  task={actions.mode === 'local' && prompt === prompts.find((p) => p.kind === 'none') ? <TaskShell onSkip={() => setTaskDone(true)}><NightTask seed={`${view.id}-${me.id}-${view.day}`} onDone={() => setTaskDone(true)} /></TaskShell> : undefined}
                  shared={actions.mode === 'local'}
                />
              ))}
              {prompts.filter((p) => p.optional).map((prompt, i) => (
                <MoveCard key={`${prompt.kind}-m${i}`} prompt={prompt} view={view} current={local[prompt.kind] !== undefined ? local[prompt.kind] : prompt.current} onPick={pick} fromHand={!!me.moveCards?.includes(prompt.kind)}>
                  <PromptPanel prompt={prompt} view={view} localValue={local[prompt.kind]} onPick={pick} inCard />
                </MoveCard>
              ))}
            </>
          )}

          {!spectating && <DetectiveNotebook view={view} />}
          {!spectating && actions.mode === 'local' && (
            <Button size="lg" className="w-full" disabled={!ready} onClick={() => actions.done?.()}>
              {ready ? t(actions.practice ? 'Done' : 'Done — pass the device') : idle ? t('Finish your task to continue') : t('Choose or skip to continue')}
            </Button>
          )}
          {!spectating && actions.mode === 'online' && (
            <div className="text-center text-sm text-muted">{allSubmitted ? t('Your choice is locked in. You can still change it until night ends.') : t('Make your move before the night ends.')}</div>
          )}
          {!spectating && actions.mode === 'online' && (
            <Panel title={t('Town · {n} alive', { n: view.players.filter((p) => p.alive).length })}>
              <PlayerGrid cols="grid-cols-4 sm:grid-cols-6 md:grid-cols-8">{view.players.map((p) => <PlayerCard key={p.id} p={p} small meId={me.id} />)}</PlayerGrid>
            </Panel>
          )}
        </div>

        {role.team === 'mafia' && !spectating && (
          <Panel title={t('Mafia den')} className="flex h-[26rem] flex-col">
            <div className="mb-2 flex flex-wrap gap-2">
              {view.players.filter((p) => p.id === me.id || me.allies.includes(p.id)).map((a) => {
                const tg = view.mafiaTargetVotes?.[a.id];
                const tp = tg ? view.players.find((p) => p.id === tg) ?? (view.settings.realisticMode ? { name: t(tg) } : null) : null;
                return (
                  <div key={a.id} className="flex items-center gap-1.5 bg-ink/50 px-2 py-1 text-xs">
                    <Avatar index={a.avatar} photo={a.photo} frame={a.frame} size={22} ring={false} />
                    <span className={`font-semibold ${!a.alive ? 'line-through opacity-60' : ''}`}>{a.name}</span>
                    {a.alive && <span className="text-muted">→ {tg === undefined ? '…' : tp ? tp.name : t('no kill')}</span>}
                  </div>
                );
              })}
            </div>
            <Chat messages={view.chat} channel="mafia" meId={me.id} onSend={(x) => actions.chat(x, 'mafia')} disabled={!view.settings.mafiaChat ? t('Mafia chat disabled') : !me.alive ? t('You are dead') : false} />
          </Panel>
        )}
        {lover && !spectating && (
          <Panel title="Lovers’ whisper" className="flex h-72 flex-col">
            <Chat messages={view.chat} channel="lovers" meId={me.id} onSend={(x) => actions.chat(x, 'lovers')} placeholder={t('Only {name} can read this', { name: lover.name })} />
          </Panel>
        )}
        {me.role === 'spy' && !spectating && (
          <Panel title="Bugged line: Mafia chat" className="flex h-80 flex-col">
            <Chat messages={view.chat} channel="mafia" meId={me.id} onSend={() => undefined} disabled={t('You can only listen')} />
          </Panel>
        )}
        {me.role === 'medium' && !spectating && (
          <Panel title="Séance: the dead are listening" className="flex h-80 flex-col">
            <Chat messages={view.chat} channel="dead" meId={me.id} onSend={(x) => actions.chat(x, 'dead')} />
          </Panel>
        )}
        {spectating && actions.mode === 'online' && (
          <Panel title={t('Graveyard chat')} className="flex h-80 flex-col"><Chat messages={view.chat} channel="dead" meId={me.id} onSend={(x) => actions.chat(x, 'dead')} /></Panel>
        )}
      </div>
    </div>
  );
}

function PromptPanel({ prompt, view, localValue, onPick, task, shared, inCard }: { prompt: NightPrompt; view: ClientView; localValue: Pick | undefined; onPick: (k: NightActionKind, v: Pick) => void; task?: React.ReactNode; shared?: boolean; inCard?: boolean }) {
  if (inCard) prompt = { ...prompt, note: undefined }; // the move card already says what it does
  const meta = PROMPT_TITLE[prompt.kind];
  const current = localValue !== undefined ? localValue : prompt.current;
  const [pair, setPair] = useState<string[]>(Array.isArray(prompt.current) ? prompt.current : []);
  const lockedChip = (label: string) => <span className="chip !border-accent2/60 !text-accent2"><Icon name="check" size={11} /> {label}</span>;

  if (prompt.kind === 'none' && prompt.note?.startsWith('HACKED')) {
    return (
      <div className="space-y-3">
        <HackedNotice text={prompt.note} />
        {task && <Panel title={t('Tonight')}>{task}</Panel>}
      </div>
    );
  }
  if (['contract', 'janitor', 'surgery', 'stakeout', 'repair', 'flash', 'roomsense', 'floodlight', 'lockroom', 'intimidate', 'fakeguilt', 'switchtarget', 'rumor', 'interrogate', 'alarm', 'replay', 'doublebet', 'frenzy', 'wiretap', 'premonition', 'bond', 'laststand', 'rise'].includes(prompt.kind)) return <SkillPrompt prompt={prompt} view={view} current={current} onPick={onPick} meta={meta} lockedChip={lockedChip} />;
  if (prompt.kind === 'hacker') return <HackerPrompt prompt={prompt} view={view} current={current} onPick={onPick} meta={meta} lockedChip={lockedChip} />;
  if (prompt.kind === 'none' && prompt.note?.startsWith('ERROR')) {
    return (
      <div className="space-y-3">
        <SignalError kind="jammed" text={prompt.note} />
        <Panel title={t('Tonight')}>
          <IdleNote shared={shared} />
          {task}
        </Panel>
      </div>
    );
  }
  if (prompt.kind === 'none') {
    return (
      <Panel title={t('Tonight')}>
        <p className="text-sm text-fg/90">{prompt.note ? t(prompt.note) : ''}</p>
        <IdleNote shared={shared} />
        {task}
      </Panel>
    );
  }
  if (prompt.kind === 'raid' && (prompt.pick ?? 1) > 1) return <MultiRaid prompt={prompt} view={view} current={current} onPick={onPick} meta={meta} lockedChip={lockedChip} />;
  if (prompt.kind === 'hide' || prompt.kind === 'raid' || prompt.kind === 'security') {
    const k = prompt.kind;
    const cur = typeof current === 'string' ? current : null;
    return (
      <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(cur ? t(cur) : t('skipped'))}>
        {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
        <FloorPlan map={view.map} selected={cur} onSelect={(room) => onPick(k, room)} tone={k === 'raid' ? 'raid' : k === 'security' ? 'cam' : 'hide'} you={k === 'raid' ? (view.nightPrompts.find((x) => x.kind === 'hide')?.current as string | null) : undefined} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-muted">{cur ? t('Selected: {room}', { room: t(cur) }) : t('Tap a room on the map.')}</span>
          {k !== 'hide' && <Button size="sm" variant={prompt.submitted && cur === null ? 'primary' : 'ghost'} onClick={() => onPick(k, null)}>{t('Skip tonight')}</Button>}
        </div>
      </Panel>
    );
  }
  if (prompt.kind === 'veteran') {
    const k = prompt.kind;
    return (
      <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(current === true ? t(meta.verb) : t('skipped'))}>
        {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
        <div className="flex gap-2">
          <Button variant={current === true ? 'primary' : 'ghost'} className="flex-1" onClick={() => onPick(k, true)}><Icon name={k} size={16} /> {t('Go on alert')}</Button>
          <Button variant={current === false && prompt.submitted ? 'primary' : 'ghost'} className="flex-1" onClick={() => onPick(k, false)}>{t('Not tonight')}</Button>
        </div>
      </Panel>
    );
  }
  if (prompt.kind === 'survivor') {
    return (
      <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(t('locked'))}>
        {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
        <div className="flex gap-2">
          <Button variant={current === true ? 'primary' : 'ghost'} className="flex-1" onClick={() => onPick('survivor', true)}><Icon name="survivor" size={16} /> {t('Wear vest')}</Button>
          <Button variant={current === false && prompt.submitted ? 'primary' : 'ghost'} className="flex-1" onClick={() => onPick('survivor', false)}>{t('Stay exposed')}</Button>
        </div>
      </Panel>
    );
  }
  if (prompt.kind === 'scene') return <ScenePrompt prompt={prompt} view={view} current={current} onPick={onPick} meta={meta} lockedChip={lockedChip} />;
  if (prompt.kind === 'gambler') return <GamblerPrompt prompt={prompt} view={view} current={current} onPick={onPick} meta={meta} lockedChip={lockedChip} />;
  if (prompt.kind === 'cupid') {
    const toggle = (id: string) => {
      const next = pair.includes(id) ? pair.filter((x) => x !== id) : [...pair, id].slice(-2);
      setPair(next);
      if (next.length === 2) onPick('cupid', next);
    };
    const done = prompt.submitted && Array.isArray(current) && current.length === 2;
    return (
      <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(done ? t('Bound') : t('skipped'))}>
        {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
        <p className="mb-2 text-[12px] text-pink-200">{t('{n} of 2 chosen', { n: pair.length })}</p>
        <PlayerGrid>
          {prompt.targets.map((id) => {
            const p = view.players.find((x) => x.id === id)!;
            return <PlayerCard key={id} p={p} selected={pair.includes(id)} onSelect={() => toggle(id)} meId={view.me?.id} />;
          })}
        </PlayerGrid>
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant={prompt.submitted && current === null ? 'primary' : 'ghost'} onClick={() => { setPair([]); onPick('cupid', null); }}>{t('No lovers')}</Button>
        </div>
      </Panel>
    );
  }
  const kind = prompt.kind as NightActionKind;
  return (
    <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(current ? t(meta.verb) : t('skipped'))}>
      {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
      <PlayerGrid>
        {prompt.targets.map((id) => {
          const p = view.players.find((x) => x.id === id)!;
          return <PlayerCard key={id} p={p} selected={current === id} onSelect={() => onPick(kind, id)} meId={view.me?.id} />;
        })}
      </PlayerGrid>
      {prompt.canSkip && (
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant={prompt.submitted && current === null ? 'primary' : 'ghost'} onClick={() => onPick(kind, null)}>
            {kind === 'bodyguard' ? t('Decide later') : t('Skip tonight')}
          </Button>
        </div>
      )}
    </Panel>
  );
}

function ScenePrompt({ prompt, view, current, onPick, meta, lockedChip }: { prompt: NightPrompt; view: ClientView; current: Pick | undefined; onPick: (k: NightActionKind, v: Pick) => void; meta: { title: string; verb: string }; lockedChip: (label: string) => React.ReactNode }) {
    const cur = Array.isArray(current) ? current : null;
    const [room, setRoom] = useState<string | null>(cur?.[0] ?? null);
    const [method, setMethod] = useState<string | null>(cur?.[1] ?? null);
    const choose = (r: string | null, m: string | null) => {
      setRoom(r);
      setMethod(m);
      if (r && m) onPick('scene', `${r}|${m}`);
    };
    return (
      <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(cur ? t('Chosen') : t('skipped'))}>
        {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
        <div className="label mb-2">{t('Where')}</div>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {prompt.rooms!.map((r) => (
            <button key={r} type="button" onClick={() => choose(r, method)} className={`border px-2.5 py-1.5 text-[12px] ${room === r ? 'border-danger bg-danger/20 text-fg' : 'border-line text-muted hover:border-danger/60'}`}>{t(r)}</button>
          ))}
        </div>
        <div className="label mb-2">{t('How')}</div>
        <div className="flex flex-col gap-1.5">
          {prompt.methods!.map((m) => (
            <button key={m} type="button" onClick={() => choose(room, m)} className={`border px-2.5 py-1.5 text-left text-[12px] ${method === m ? 'border-danger bg-danger/20 text-fg' : 'border-line text-muted hover:border-danger/60'}`}>{t(m)}</button>
          ))}
        </div>
        <div className="mt-3 flex justify-end"><Button size="sm" variant="ghost" onClick={() => { setRoom(null); setMethod(null); onPick('scene', null); }}>{t('Leave it to fate')}</Button></div>
      </Panel>
    );
  }

function GamblerPrompt({ prompt, view, current, onPick, meta, lockedChip }: { prompt: NightPrompt; view: ClientView; current: Pick | undefined; onPick: (k: NightActionKind, v: Pick) => void; meta: { title: string; verb: string }; lockedChip: (label: string) => React.ReactNode }) {
    const [tid, rid] = typeof current === 'string' ? current.split('|') : [null, null];
    const [target, setTarget] = useState<string | null>(tid);
    const [guess, setGuess] = useState<string | null>(rid);
    const place = (tg: string | null, g: string | null) => {
      setTarget(tg);
      setGuess(g);
      if (tg && g) onPick('gambler', `${tg}|${g}`);
    };
    return (
      <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(tid ? t('Bet placed') : t('skipped'))}>
        {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
        <div className="label mb-2">{t('1 · Who?')}</div>
        <PlayerGrid>
          {prompt.targets.map((id) => {
            const p = view.players.find((x) => x.id === id)!;
            return <PlayerCard key={id} p={p} selected={target === id} onSelect={() => place(id, guess)} meId={view.me?.id} small />;
          })}
        </PlayerGrid>
        <div className="label mb-2 mt-4">{t('2 · Which role?')}</div>
        <div className="flex flex-wrap gap-1.5">
          {prompt.roles!.map((r) => (
            <button key={r} type="button" onClick={() => place(target, r)} className={`inline-flex items-center gap-1 border px-2 py-1.5 text-[12px] ${guess === r ? 'bg-ink' : 'text-muted'}`} style={{ borderColor: guess === r ? ROLES[r].color : undefined, color: guess === r ? ROLES[r].color : undefined }}>
              <RoleIcon role={r} size={13} /> {t(ROLES[r].name)}
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-end"><Button size="sm" variant="ghost" onClick={() => { setTarget(null); setGuess(null); onPick('gambler', null); }}>{t('No bet tonight')}</Button></div>
      </Panel>
    );
  }

/** A lone Mafia's lucky night: raid several rooms at once. */
function MultiRaid({ prompt, view, current, onPick, meta, lockedChip }: { prompt: NightPrompt; view: ClientView; current: Pick | undefined; onPick: (k: NightActionKind, v: Pick) => void; meta: { title: string; verb: string }; lockedChip: (label: string) => React.ReactNode }) {
  const max = prompt.pick ?? 1;
  const opening = !!prompt.note?.startsWith('Opening night');
  const [rooms, setRooms] = useState<string[]>(Array.isArray(current) ? current : []);
  const [rolled, setRolled] = useState(opening);
  useEffect(() => {
    if (opening) return;
    sfx.dice();
    const tm = setTimeout(() => setRolled(true), 1100);
    return () => clearTimeout(tm);
  }, []);
  const toggle = (room: string) => {
    const next = rooms.includes(room) ? rooms.filter((r) => r !== room) : [...rooms, room].slice(-max);
    setRooms(next);
    if (next.length) onPick('raid', next);
  };
  return (
    <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(rooms.length ? t('{n} rooms', { n: rooms.length }) : t('skipped'))}>
      <div className="mb-3 flex items-center gap-3 border border-amber-400/60 bg-amber-400/10 p-3">
        <motion.div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-amber-300 font-display text-3xl text-amber-200" animate={rolled ? { rotate: 0, scale: [1.3, 1] } : { rotate: [0, 90, 180, 270, 360] }} transition={rolled ? { type: 'spring', stiffness: 400 } : { repeat: Infinity, duration: 0.4, ease: 'linear' }}>
          {rolled ? max : '?'}
        </motion.div>
        <div className="text-[13px]">
          <div className="font-bold uppercase tracking-wider text-amber-200">{t(opening ? 'Opening night' : 'Lucky night')}</div>
          <div className="text-fg/85">{opening ? t('Nobody knows where to hide yet: raid every room if you like. You still take only one victim.') : rolled ? t('You can raid up to {n} rooms tonight. You still take only one victim.', { n: max }) : t('Rolling…')}</div>
        </div>
      </div>
      <FloorPlan map={view.map} selected={rooms} onSelect={toggle} tone="raid" you={view.nightPrompts.find((x) => x.kind === 'hide')?.current as string | null} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] text-muted">{t('{a} of {b} rooms chosen', { a: rooms.length, b: max })}</span>
        <div className="flex gap-2">
          {max >= (prompt.rooms?.length ?? 99) && <Button size="sm" variant="danger" onClick={() => { const all = prompt.rooms ?? []; setRooms(all); onPick('raid', all); }}>{t('Raid every room')}</Button>}
          <Button size="sm" variant={prompt.submitted && !rooms.length ? 'primary' : 'ghost'} onClick={() => { setRooms([]); onPick('raid', null); }}>{t('Skip tonight')}</Button>
        </div>
      </div>
    </Panel>
  );
}

/** The Hacker: crack the puzzle, then upload BUFF or NERF. */
function HackerPrompt({ prompt, view, current, onPick, meta, lockedChip }: { prompt: NightPrompt; view: ClientView; current: Pick | undefined; onPick: (k: NightActionKind, v: Pick) => void; meta: { title: string; verb: string }; lockedChip: (label: string) => React.ReactNode }) {
  const [cracked, setCracked] = useState(typeof current === 'string' || view.settings.playMode === 'classic');
  const cur = typeof current === 'string' ? current : null;
  return (
    <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(cur ? cur.toUpperCase() : t('skipped'))}>
      {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
      {cracked ? (
        <HackChoice realistic={!!view.settings.realisticMode} current={cur} onPick={(m) => onPick('hacker', m)} />
      ) : (
        <TaskShell onSkip={() => setCracked(true)}><HackPuzzle seed={`${view.id}-${view.me?.id}-${view.day}`} onSolved={() => setCracked(true)} /></TaskShell>
      )}
    </Panel>
  );
}

/** Special abilities behind a quick skill check: contract, clean/plant, surgery, stakeout, repair. */
function SkillPrompt({ prompt, view, current, onPick, meta, lockedChip }: { prompt: NightPrompt; view: ClientView; current: Pick | undefined; onPick: (k: NightActionKind, v: Pick) => void; meta: { title: string; verb: string }; lockedChip: (label: string) => React.ReactNode }) {
  const k = prompt.kind as NightActionKind;
  const chosen = current !== null && current !== undefined && current !== false;
  const seed = `${view.id}-${view.me?.id}-${view.day}-${k}`;
  // these tricks need no skill check
  const quick = k === 'fakeguilt' || k === 'switchtarget' || k === 'rumor' || k === 'replay' || k === 'frenzy' || k === 'premonition' || k === 'bond';
  const yesNo: Partial<Record<string, string>> = { laststand: 'Stand guard tonight', replay: 'Play it at dawn', doublebet: 'Bet double tonight', wiretap: 'Use the wiretap', premonition: 'Trust the feeling', bond: 'Guard my twin', fakeguilt: 'Act guilty' };
  // Task and Realistic Mode: choose first, then a short task locks the choice in. Classic Mode: no task.
  const needsTask = view.settings.playMode !== 'classic' && !quick;
  const [unlocked, setUnlocked] = useState(chosen || !needsTask);
  const [pending, setPending] = useState<Pick | undefined>(undefined);
  const choose = (kind: NightActionKind, v: Pick) => {
    if (v === null || v === false || unlocked) { onPick(kind, v); return; }
    sfx.select();
    setPending(v);
  };
  const setSolved = (_: boolean) => { setUnlocked(true); if (pending !== undefined) onPick(k, pending); setPending(undefined); };
  const game =
    k === 'contract' ? <WaxSeal onDone={() => setSolved(true)} />
    : k === 'janitor' ? <Scrub onDone={() => setSolved(true)} />
    : k === 'surgery' ? <Defib onDone={() => setSolved(true)} />
    : k === 'stakeout' ? <Focus seed={seed} onDone={() => setSolved(true)} />
    : k === 'flash' || k === 'roomsense' ? <Constellation seed={seed} onDone={() => setSolved(true)} />
    : k === 'floodlight' ? <Lens seed={seed} onDone={() => setSolved(true)} />
    : k === 'lockroom' ? <Lockpick onDone={() => setSolved(true)} />
    : k === 'intimidate' ? <RansomNote seed={seed} onDone={() => setSolved(true)} />
    : k === 'interrogate' ? <Spotlight onDone={() => setSolved(true)} />
    : k === 'alarm' ? <Breakers seed={seed} onDone={() => setSolved(true)} />
    : k === 'doublebet' ? <Roulette onDone={() => setSolved(true)} />
    : k === 'laststand' ? <Focus seed={seed} onDone={() => setSolved(true)} />
    : k === 'rise' ? <Constellation seed={seed} onDone={() => setSolved(true)} />
    : k === 'wiretap' ? <Tuner seed={seed} onDone={() => setSolved(true)} />
    : k === 'fakeguilt' || k === 'switchtarget' || k === 'rumor' ? null
    : <Wires seed={seed} onDone={() => setSolved(true)} />;
  const label = typeof current === 'string' ? (view.players.find((p) => p.id === current)?.name ?? t(current.toUpperCase() === current ? current : current)) : current === true ? t(meta.verb) : '';
  return (
    <Panel title={t(meta.title)} right={prompt.submitted && lockedChip(chosen ? label || t(meta.verb) : t('skipped'))}>
      {prompt.note && <p className="mb-3 text-xs text-muted">{t(prompt.note)}</p>}
      {needsTask && !unlocked && <Steps step={pending === undefined ? 1 : 2} />}
      {pending !== undefined ? (
        <div>
          <div className="mb-2 text-[13px] font-bold text-fg">{t('Finish this to lock it in')}</div>
          <TaskShell onSkip={() => setSolved(true)}>{game}</TaskShell>
          <button type="button" onClick={() => setPending(undefined)} className="mt-2 text-[12px] text-muted underline underline-offset-4">{t('Change my choice')}</button>
        </div>
      ) : k === 'janitor' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {(['clean', 'plant'] as const).map((m) => (
            <motion.button key={m} type="button" whileTap={{ scale: 0.96 }} onClick={() => choose('janitor', m)} className={`border-2 p-3 text-left ${current === m ? 'border-accent bg-accent/10' : 'border-line'}`}>
              <div className="font-mono text-lg font-bold uppercase tracking-[0.2em]">{t(m === 'clean' ? 'CLEAN' : 'PLANT')}</div>
              <div className="text-[12px] text-muted">{t(m === 'clean' ? 'Hide the victim’s role and wipe the scene.' : 'Leave evidence pointing at an innocent.')}</div>
            </motion.button>
          ))}
        </div>
      ) : k === 'repair' ? (
        <Button className="w-full" onClick={() => choose('repair', true)}><Icon name="security" size={16} /> {t('Repair the network')}</Button>
      ) : k === 'alarm' ? (
        <Button className="w-full" variant={current === true ? 'primary' : undefined} onClick={() => choose('alarm', true)}><Icon name="security" size={16} /> {t('Arm the alarm on my camera')}</Button>
      ) : k !== 'replay' && k !== 'fakeguilt' && yesNo[k] ? (
        <div className="flex gap-2">
          <Button className="flex-1" variant={current === true ? 'primary' : 'ghost'} onClick={() => choose(k, true)}><Icon name={view.me?.role ?? 'citizen'} size={16} /> {t(yesNo[k]!)}</Button>
          <Button className="flex-1" variant={current === false && prompt.submitted ? 'primary' : 'ghost'} onClick={() => onPick(k, false)}>{t('Not tonight')}</Button>
        </div>
      ) : k === 'replay' ? (
        <div className="flex gap-2">
          <Button className="flex-1" variant={current === true ? 'primary' : 'ghost'} onClick={() => choose('replay', true)}><Icon name="security" size={16} /> {t('Play it at dawn')}</Button>
          <Button className="flex-1" variant={current === false && prompt.submitted ? 'primary' : 'ghost'} onClick={() => onPick('replay', false)}>{t('Not tonight')}</Button>
        </div>
      ) : k === 'fakeguilt' ? (
        <div className="flex gap-2">
          <Button className="flex-1" variant={current === true ? 'primary' : 'ghost'} onClick={() => choose('fakeguilt', true)}><Icon name="jester" size={16} /> {t('Act guilty')}</Button>
          <Button className="flex-1" variant={current === false && prompt.submitted ? 'primary' : 'ghost'} onClick={() => onPick('fakeguilt', false)}>{t('Not tonight')}</Button>
        </div>
      ) : k === 'floodlight' && !prompt.rooms ? (
        <Button className="w-full" onClick={() => choose('floodlight', true)}><Icon name="lightkeeper" size={16} /> {t('Light up the town')}</Button>
      ) : prompt.rooms ? (
        <FloorPlan map={view.map} selected={typeof current === 'string' ? current : null} onSelect={(room) => choose(k, room)} tone="cam" />
      ) : (
        <PlayerGrid>
          {prompt.targets.map((id) => {
            const p = view.players.find((x) => x.id === id)!;
            return <PlayerCard key={id} p={p} selected={current === id || pending === id} onSelect={() => choose(k, id)} meId={view.me?.id} />;
          })}
        </PlayerGrid>
      )}
    </Panel>
  );
}

/** Step dots for a move that needs a task: 1 choose, 2 the task, then it is locked. */
function Steps({ step }: { step: 1 | 2 }) {
  const items = [t('Choose'), t('Task'), t('Locked')];
  return (
    <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
      {items.map((label, i) => (
        <span key={label} className="flex items-center gap-2">
          <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${i + 1 === step ? 'border-accent bg-accent text-ink' : i + 1 < step ? 'border-accent text-accent' : 'border-line text-muted'}`}>{i + 1 < step ? '✓' : i + 1}</span>
          <span className={i + 1 === step ? 'text-fg' : 'text-muted'}>{label}</span>
          {i < 2 && <span className="h-px w-4 bg-line" />}
        </span>
      ))}
    </div>
  );
}

/** Said plainly to everyone with nothing to do tonight. */
function IdleNote({ shared }: { shared?: boolean }) {
  return (
    <div className="mb-3 mt-2 border-l-2 border-accent2/60 pl-3 text-[13px] leading-relaxed">
      <div className="font-bold text-fg">{t('Nothing to choose tonight.')}</div>
      <div className="text-muted">{shared ? t('The little task below changes nothing. It only keeps you busy, so the people next to you cannot tell who has a power.') : t('Just wait for morning. Your screen goes dark until then.')}</div>
    </div>
  );
}

const ONCE = /^Once per game/;
/** A special move: a card under your main action. Tap it to use it; ignore it and nothing happens. */
function MoveCard({ prompt, view, current, onPick, children, fromHand }: { prompt: NightPrompt; view: ClientView; current: Pick | undefined; onPick: (k: NightActionKind, v: Pick) => void; children: React.ReactNode; fromHand?: boolean }) {
  const k = prompt.kind as NightActionKind;
  const used = current !== null && current !== undefined && current !== false;
  const [open, setOpen] = useState(used);
  const role = view.me ? ROLES[view.me.role] : null;
  const meta = PROMPT_TITLE[prompt.kind];
  const skip = () => { setOpen(false); onPick(k, ['repair', 'alarm', 'doublebet', 'wiretap', 'replay', 'fakeguilt', 'premonition', 'bond', 'laststand'].includes(k) ? false : null); };
  const effect = (prompt.note ?? '').replace(ONCE, '').replace(/^[:\s]+/, '');
  return (
    <motion.section data-move={k} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden border-2 p-4" style={{ borderColor: (role?.color ?? '#d9a21b') + '88', background: `linear-gradient(135deg, ${(role?.color ?? '#d9a21b')}1f, rgba(0,0,0,0.35) 60%)` }}>
      <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: role?.color }}>
        <span>✦ {t(fromHand ? 'Move card in your hand' : 'Secret move')}</span>
        <span className="flex items-center gap-2">{ONCE.test(prompt.note ?? '') && <span className="chip !py-0">{t('1× per game')}</span>}{used && <span className="chip !py-0 !border-accent2/60 !text-accent2">✓ {t('Used tonight')}</span>}</span>
      </div>
      {!open ? (
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center border" style={{ color: role?.color, borderColor: (role?.color ?? '#fff') + '66' }}><Icon name={view.me?.role ?? 'citizen'} size={24} /></span>
          <div className="min-w-0 flex-1">
            <div className="text-[17px] font-bold">{t(meta?.title ?? 'Special move')}</div>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">{t(effect)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => { sfx.click(); setOpen(true); }}>{t('Use this move')} ▸</Button>
              {prompt.submitted && !used ? <span className="self-center text-[12px] text-muted">{t(fromHand ? 'Kept for another night' : 'Not used tonight')}</span> : <Button size="sm" variant="ghost" onClick={skip}>{t(fromHand ? 'Keep it for later' : 'Not tonight')}</Button>}
            </div>
          </div>
        </div>
      ) : (
        <div>
          {children}
          <button type="button" onClick={skip} className="mt-2 text-[12px] text-muted underline underline-offset-4">{t('Cancel this move')}</button>
        </div>
      )}
    </motion.section>
  );
}

/** The moment a move card is drawn: it flips over in the middle of the screen, then goes to your hand. */
function NewCard({ view }: { view: ClientView }) {
  const card = view.me?.newCard;
  const key = `nf-card-${view.id}-${view.day}`;
  const [seen, setSeen] = useState(() => { try { return !!sessionStorage.getItem(key); } catch { return false; } });
  // wait for the "night falls" banner to go, so the draw is seen, not hidden behind it
  const [ready, setReady] = useState(false);
  useEffect(() => { if (!card || seen) return; const id = setTimeout(() => setReady(true), Math.max(0, Math.min(2600, view.phaseStartedAt + 2600 - Date.now()))); return () => clearTimeout(id); }, [card, seen]);
  const prompt = card ? view.nightPrompts.find((p) => p.kind === card) : undefined;
  const role = view.me ? ROLES[view.me.role] : null;
  const tint = role?.color ?? '#d9a21b';
  const close = () => { sfx.click(); setSeen(true); try { sessionStorage.setItem(key, '1'); } catch { /* private mode */ } };
  useEffect(() => {
    if (!ready || seen) return;
    sfx.notify();
    const id = setTimeout(() => sfx.reveal(), 1150); // the flip
    return () => clearTimeout(id);
  }, [ready, seen]);
  if (!card || seen || !ready) return null;
  const meta = PROMPT_TITLE[card as NightPrompt['kind']];
  // translate the whole note first, then drop "Once per game:" / "Or …" (the card says those already)
  let effect = t(prompt?.note ?? '').replace(/^(Once per game|Sekali per (game|permainan))\s*[:.]\s*/i, '').replace(/^(Or|Atau)\s+/i, '');
  effect = effect.charAt(0).toUpperCase() + effect.slice(1);
  return (
    <motion.div data-new-card className="fixed inset-0 z-[90] flex items-center justify-center p-6" initial={{ backgroundColor: 'rgba(0,0,0,0)' }} animate={{ backgroundColor: 'rgba(0,0,0,0.85)' }} transition={{ duration: 0.4 }} onClick={close}>
      <div className="w-full max-w-[18rem] text-center" onClick={(e) => e.stopPropagation()}>
        <motion.div className="text-[13px] font-bold uppercase tracking-[0.3em]" style={{ color: tint }} initial={{ y: -14, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: [0.9, 1.12, 1] }} transition={{ delay: 1.2, duration: 0.5 }}>✦ {t('New move card!')}</motion.div>
        <div className="relative mt-3 aspect-[3/4] w-full" style={{ perspective: 900 }}>
          {/* the burst when it turns over */}
          <motion.div className="pointer-events-none absolute left-1/2 top-1/2 h-[140%] w-[140%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(circle, ${tint}88, transparent 60%)` }} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: [0.2, 1.3, 1.1], opacity: [0, 1, 0.35] }} transition={{ delay: 1.05, duration: 0.9 }} />
          {[...Array(10)].map((_, k) => (
            <motion.span key={k} className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full" style={{ background: tint }} initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: Math.cos((k / 10) * Math.PI * 2) * 160, y: Math.sin((k / 10) * Math.PI * 2) * 190, opacity: [0, 1, 0] }} transition={{ delay: 1.1, duration: 0.9, ease: 'easeOut' }} />
          ))}
          {/* the card slides up face down, spinning, waits a beat, then turns over */}
          <motion.div className="absolute inset-0" initial={{ y: 420, rotate: -25, scale: 0.55 }} animate={{ y: [420, 0, -10, 0], rotate: [-25, 4, 0, 0], scale: [0.55, 1, 1.04, 1] }} transition={{ duration: 1.0, times: [0, 0.55, 0.8, 1], ease: 'easeOut' }}>
            <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }} initial={{ rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ delay: 1.05, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}>
              {/* back */}
              <div className="absolute inset-0 flex items-center justify-center border-2" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', borderColor: tint + 'aa', background: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.05) 0 6px, transparent 6px 12px), linear-gradient(160deg, #241a14, #0d0a08)', boxShadow: `0 0 30px -8px ${tint}` }}>
                <motion.span className="text-[64px]" style={{ color: tint }} animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 0.5, repeat: 2 }}>✦</motion.span>
              </div>
              {/* face */}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 border-2 p-5" style={{ backfaceVisibility: 'hidden', borderColor: tint, background: `radial-gradient(80% 60% at 50% 25%, ${tint}40, transparent 70%), linear-gradient(160deg, #1f1712, #0d0a09)`, boxShadow: `0 0 50px -10px ${tint}` }}>
                <span className="flex h-16 w-16 items-center justify-center border" style={{ color: tint, borderColor: tint + '66' }}><Icon name={view.me?.role ?? 'citizen'} size={32} /></span>
                <div className="title text-[26px] leading-tight">{t(meta?.title ?? 'Special move')}</div>
                <p className="text-[13px] leading-snug text-fg/80">{effect}</p>
              </div>
            </motion.div>
          </motion.div>
        </div>
        <motion.p className="mt-4 text-[13px] text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>{t('It stays in your hand until you play it, tonight or any night after.')}</motion.p>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9 }}><Button className="mt-3 w-full" onClick={close}>{t('Add to my hand')}</Button></motion.div>
      </div>
    </motion.div>
  );
}

/** Wraps a task: if it has not been done after a while, offer a way past it, so nobody gets stuck. */
function TaskShell({ children, onSkip, after = 20 }: { children: React.ReactNode; onSkip: () => void; after?: number }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = setTimeout(() => setReady(true), after * 1000); return () => clearTimeout(id); }, []);
  return (
    <div>
      {children}
      {ready && (
        <motion.button type="button" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} onClick={() => { sfx.click(); onSkip(); }} className="mt-2 w-full border border-dashed border-line py-2 text-[12px] text-muted">
          {t('Too hard? Skip the task')} →
        </motion.button>
      )}
    </div>
  );
}
