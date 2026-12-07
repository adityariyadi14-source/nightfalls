import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { KillCinematic } from '../components/KillCinematic';
import { DawnBlessing } from '../components/DawnBlessing';
import type { ClientView } from '../../engine';
import { EVENTS, MAPS, ROLES } from '../../engine';
import { Button, Panel } from '../components/ui';
import { PlayerCard, PlayerGrid } from '../components/PlayerGrid';
import { Timer } from '../components/Timer';
import { LogFeed } from '../components/LogFeed';
import { Chat } from '../components/Chat';
import { Avatar } from '../components/Avatar';
import { sfx } from '../lib/audio';
import type { GameActions } from './types';
import { t } from '../lib/i18n';
import { LastWordsPrompt, LastWordsQuote } from '../components/LastWords';
import { DetectiveNotebook } from '../components/Notebook';
import { MorningReport } from './MorningReport';
import { Icon, RoleIcon } from '../components/Icon';
import { RoleGuideCard, RolesInGame } from '../components/RoleGuide';
import { CameraFeed } from '../components/CameraFeed';

export function DayScreen({ view, actions }: { view: ClientView; actions: GameActions }) {
  const me = view.me;
  const announce = view.phase === 'dayAnnounce';
  const night = view.lastNight;
  const deaths = night?.deaths ?? [];
  const [flash, setFlash] = useState(false);
  const filmed = deaths.some((d) => d.scene && d.cause !== 'heartbreak' && d.cause !== 'guilt');
  const [cine, setCine] = useState(() => announce && filmed);
  // let the sunrise transition play before the first kill scene
  const [cineReady, setCineReady] = useState(false);
  useEffect(() => {
    if (!cine) return;
    const tm = setTimeout(() => setCineReady(true), night?.floodlit ? 4300 : 2500);
    return () => clearTimeout(tm);
  }, [cine]);
  const [rolled, setRolled] = useState(!(announce && filmed));
  const [blessing, setBlessing] = useState<'healed' | 'guarded' | null>(null);
  const [blessed, setBlessed] = useState(false);
  useEffect(() => {
    if (!announce || !rolled || blessed) return;
    setBlessed(true);
    const kind = night?.healed ? 'healed' : night?.guarded ? 'guarded' : null;
    if (kind) setTimeout(() => setBlessing(kind), deaths.length ? 1800 : 600);
  }, [announce, rolled, blessed]);
  useEffect(() => {
    if (announce && night?.bread.length && rolled) setTimeout(() => sfx.bread(), 1500);
  }, [announce, view.day, rolled]);
  useEffect(() => {
    if (announce && deaths.length && rolled) {
      setFlash(true);
      deaths.forEach((d, i) =>
        setTimeout(() => {
          if (d.cause === 'sheriff' || d.cause === 'guilt' || d.cause === 'veteran') sfx.gunshot();
          else if (d.cause === 'bomb') sfx.explosion();
          else if (d.cause === 'heartbreak' || d.cause === 'curse') sfx.heartbreak();
          else sfx.stab();
        }, 300 + i * 700)
      );
      const t = setTimeout(() => setFlash(false), 1700);
      return () => clearTimeout(t);
    }
  }, [announce, view.day, rolled]);
  const event = view.activeEvent ? EVENTS[view.activeEvent] : null;
  const alive = view.players.filter((p) => p.alive);
  const firstMorning = view.phase === 'discussion' && view.day === 0;
  const chatDisabled = !me ? t('Shared table') : !me.alive && !me.risen ? t('The dead cannot speak') : me.silenced ? t('You have been silenced today') : false;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-8 pt-4">
      <DawnBlessing kind={blessing} onDone={() => setBlessing(null)} />
      <AnimatePresence>{cine && cineReady && <KillCinematic view={view} onDone={() => { setCine(false); setRolled(true); }} />}</AnimatePresence>
      {flash && <div className="flash-red" />}
      {flash && <Drips />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="title text-5xl">{firstMorning ? t('First morning') : t('Day {n}', { n: String(view.day).padStart(2, '0') })}</h2>
          <p className="text-xs text-muted">{firstMorning ? t('Nobody has died yet. Get to know the town.') : announce ? t('The town wakes to the news.') : t('Discuss. Accuse. Defend.')}</p>
        </div>
        {actions.mode === 'online' || !announce ? <div className="w-full sm:w-64"><Timer endsAt={view.phaseEndsAt} startedAt={view.phaseStartedAt} offset={actions.clockOffset} label={firstMorning ? t('Night falls in') : announce ? t('Discussion starts in') : t('Discussion')} /></div> : null}
      </div>

      <LastWordsPrompt view={view} actions={actions} />

      {announce && night && (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="glass mb-4 p-5 text-center">
          {deaths.length === 0 ? (
            <>
              <div className="flex justify-center text-accent2"><Icon name={night.peaceful ? 'peaceful_night' : 'eye'} size={44} strokeWidth={1.3} /></div>
              <h3 className="title mt-3 text-4xl">{night.peaceful ? t('A peaceful night.') : t('Nobody died last night.')}</h3>
              {(night.saved || night.guarded) && <p className="mt-1 text-sm text-accent2">{night.saved ? t('Someone was attacked but survived!') : t('A Bodyguard blocked an attack.')}</p>}
            </>
          ) : (
            <>
              <h3 className="title glitch text-4xl text-danger">{deaths.length === 1 ? t('A body was found') : t('{n} bodies were found', { n: deaths.length })}</h3>
              <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-muted">{t('Crime scene · {map}', { map: MAPS[view.map]?.name ?? '' })}</p>
              <div className="mt-4 grid gap-3 text-left sm:grid-cols-2">
                {deaths.map((d, i) => {
                  const p = view.players.find((x) => x.id === d.playerId)!;
                  return (
                    <motion.article key={d.playerId} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.6, duration: 0.4 }} className="border border-danger/70 bg-danger/[0.06]">
                      <header className="flex items-center justify-between bg-danger px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-ink">
                        <span>{t('Case file')} #{String(view.day).padStart(2, '0')}-{i + 1}</span>
                        {d.scene && <span className="tabular-nums">{t('T.O.D.')} {d.scene.time}</span>}
                      </header>
                      <div className="flex gap-3 p-3">
                        <div className="relative shrink-0">
                          <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={64} dead />
                        </div>
                        <div className="min-w-0 text-[12px] leading-relaxed">
                          <div className="title text-2xl">{p.name}</div>
                          {p.role && <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: ROLES[p.role].color }}><RoleIcon role={p.role} size={12} /> {t(ROLES[p.role].name)}</div>}
                        </div>
                      </div>
                      {p.lastWords && <div className="px-3 pb-2"><LastWordsQuote text={p.lastWords} /></div>}
                      {d.scene && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-danger/30 px-3 py-2 text-[12px]">
                          <dt className="text-muted">{t('Found')}</dt><dd className="min-w-0 text-fg">{t('in {room}', { room: d.scene.room })}</dd>
                          <dt className="text-muted">{t('Cause')}</dt><dd className="min-w-0 text-fg">{t(d.scene.method)}</dd>
                          <dt className="text-muted">{t('Clue')}</dt><dd className="min-w-0 text-accent2">{t(d.scene.clue)}</dd>
                        </dl>
                      )}
                    </motion.article>
                  );
                })}
              </div>
              {(night.saved || night.guarded) && <p className="mt-3 text-sm text-accent2">{night.saved ? t('Someone else was attacked but survived!') : t('A Bodyguard blocked another attack.')}</p>}
            </>
          )}
          {night.silenced && <p className="mt-3 text-sm text-fuchsia-300"><Icon name="mute" size={14} className="mr-1 align-[-2px]" />{t('{name} has been silenced and cannot speak today.', { name: view.players.find((p) => p.id === night.silenced)?.name })}</p>}
          {(night.revived ?? []).map((id) => {
            const p = view.players.find((x) => x.id === id);
            if (!p) return null;
            return (
              <motion.div key={id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1 }} onAnimationStart={() => setTimeout(() => sfx.angel(), 1000)} className="relative mx-auto mt-4 flex max-w-sm items-center gap-3 overflow-hidden border border-[#78ec96]/70 bg-[#78ec96]/10 p-3 text-left">
                <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.8, 0, 0.5, 0] }} transition={{ delay: 1, duration: 0.8 }} />
                <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={52} />
                <div className="relative">
                  <div className="title text-2xl text-[#78ec96]">{t('A miracle!')}</div>
                  <div className="text-[13px]">{t('{name} has been brought back to life.', { name: p.name })}</div>
                </div>
              </motion.div>
            );
          })}
          {night.news && (
            <motion.div initial={{ opacity: 0, rotate: -2, y: 10 }} animate={{ opacity: 1, rotate: -1, y: 0 }} transition={{ delay: 0.8 }} className="mx-auto mt-4 max-w-sm bg-[#e8e2c9] p-3 text-left text-[#1a1712] shadow-xl">
              <div className="border-b-2 border-[#1a1712] pb-1 text-center font-display text-2xl uppercase tracking-widest">{t('The Nightfall Times')}</div>
              <div className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em]">{t('Breaking news')}</div>
              <div className="font-display text-xl leading-tight">{t('{name} is the {role}!', { name: view.players.find((p) => p.id === night.news!.targetId)?.name ?? '?', role: t(ROLES[night.news.role].name) })}</div>
            </motion.div>
          )}
          {night.xmasStolen && <HumbugNotice trail={night.greenTrail ?? []} />}
          {night.floodlit && <LighthouseNotice />}
          {(night.alarms ?? []).map((a) => <AlarmNotice key={a.room} room={a.room} stopped={a.stopped} />)}
          {night.publicFootage && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="mx-auto mt-4 max-w-md text-left">
              <div className="mb-1 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#9ef0c6]">
                <motion.span className="h-2 w-2 rounded-full bg-[#ff4d5e]" animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 1 }} />
                {t('Played for everyone by {name}, the Security Guard', { name: view.players.find((p) => p.id === night.publicFootage!.by)?.name ?? '?' })}
              </div>
              <CameraFeed feed={night.publicFootage.feed} view={view} />
            </motion.div>
          )}
          {night.interrogation && <HeartMonitor view={view} data={night.interrogation} />}
          {night.bread.length > 0 && <p className="mt-3 text-sm text-amber-200"><Icon name="baker" size={14} className="mr-1 align-[-2px]" />{t('{name} woke up to fresh bread. Their vote counts double today.', { name: night.bread.map((id) => view.players.find((p) => p.id === id)?.name).join(', ') })}</p>}
          <div className="mx-auto mt-4 max-w-md text-left"><MorningReport view={view} actions={actions} /></div>
          {(actions.isHost || actions.mode === 'local') && (
            <Button className="mt-5" variant={view.ending ? 'danger' : undefined} onClick={() => actions.skipPhase()}>{view.ending ? t('See how it ends') : actions.mode === 'local' ? t('Begin discussion') : t('Skip to discussion')}</Button>
          )}
        </motion.div>
      )}

      {event && !announce && (
        <div className="mb-4 rounded-2xl border border-accent2/40 bg-accent2/10 p-3 text-sm">
          <Icon name={event.id} size={16} className="mr-2 align-[-3px] text-accent2" /><strong>{t(event.name)}:</strong> {t(event.description)}
          {view.doubleVoter && <span className="ml-1">{t("Elder:")} <strong>{view.players.find((p) => p.id === view.doubleVoter)?.name}</strong>.</span>}
        </div>
      )}

      {firstMorning && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-4 grid gap-4 md:grid-cols-2">
          <Panel title="Welcome to Nightfall">
            <ol className="space-y-2 text-[13px] text-fg/90">
              <li><span className="font-mono text-accent">01</span> {t('Someone in this town is Mafia. Nobody knows who, except the Mafia themselves.')}</li>
              <li><span className="font-mono text-accent">02</span> {t('Introduce yourself and act natural. Watch how people talk.')}</li>
              <li><span className="font-mono text-accent">03</span> {t('Tonight everyone sleeps and the special roles act. Tomorrow you find out who died, discuss, and vote.')}</li>
            </ol>
            {me && <div className="mt-3"><RoleGuideCard role={me.role} /></div>}
          </Panel>
          <Panel title="Roles in this game"><RolesInGame view={view} /></Panel>
        </motion.div>
      )}

      <div className={`grid gap-4 ${actions.mode === 'online' || actions.practice ? 'md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_23rem]' : ''}`}>
        <div className="space-y-4">
          <Panel title={t(`Town · ${alive.length} alive`)}>
            <PlayerGrid>{view.players.map((p) => <PlayerCard key={p.id} p={p} meId={me?.id} small />)}</PlayerGrid>
          </Panel>
          {!announce && view.lastNight?.myClues && <MorningReport view={view} actions={actions} />}
          {!announce && <DetectiveNotebook view={view} />}
          {!announce && (
            <Panel title={t("Chronicle")}><LogFeed log={view.log} /></Panel>
          )}
          {!announce && (actions.isHost || actions.mode === 'local') && (
            <div className="sticky bottom-0 z-20 -mx-4 bg-gradient-to-t from-ink via-ink/95 to-transparent px-4 pb-3 pt-6" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
              {firstMorning ? (
                <Button size="lg" className="w-full" onClick={() => { sfx.click(); actions.skipPhase(); }}>
                  <Icon name="moon" size={16} /> {t('Start the first night')}
                </Button>
              ) : (
                <Button size="lg" className="w-full" variant="danger" onClick={() => { sfx.gavel(); actions.skipPhase(); }}>
                  {actions.mode === 'local' ? t('Open the vote') : t('End discussion & vote now')}
                </Button>
              )}
            </div>
          )}
        </div>
        {(actions.mode === 'online' || actions.practice) && (
          <Panel title={me && !me.alive && !me.risen ? t('Graveyard chat') : t('Town square')} className="flex h-[min(26rem,65dvh)] flex-col md:sticky md:top-3 md:h-[calc(100dvh-7rem)] md:max-h-[44rem]">
            {me && !me.alive && !me.risen ? (
              <Chat messages={view.chat} channel="dead" meId={me.id} onSend={(t) => actions.chat(t, 'dead')} />
            ) : (
              <Chat messages={view.chat} channel="public" meId={me?.id} onSend={(t) => actions.chat(t, 'public')} disabled={announce ? false : chatDisabled} />
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}

function Drips() {
  const drops = [6, 14, 23, 31, 44, 52, 63, 71, 80, 88, 95];
  return (
    <div className="drips" aria-hidden>
      {drops.map((x, i) => (
        <span key={x} style={{ left: `${x}%`, animationDelay: `${(i % 4) * 0.12}s`, ['--h' as string]: `${80 + ((i * 53) % 220)}px`, width: `${3 + (i % 3) * 2}px` }} />
      ))}
    </div>
  );
}

/** The Sheriff's interrogation, shown to everyone at dawn: a heart-rate trace that either spikes or stays flat. */
function HeartMonitor({ view, data }: { view: ClientView; data: { sheriff: string; target: string; spike: boolean } }) {
  const sh = view.players.find((p) => p.id === data.sheriff);
  const tg = view.players.find((p) => p.id === data.target);
  const color = data.spike ? '#ff4d5e' : '#78ec96';
  // build an ECG-like path: a few calm beats, then (maybe) a wild run
  const pts: string[] = [];
  let x = 0;
  for (let b = 0; b < 10; b++) {
    const wild = data.spike && b >= 5;
    const amp = wild ? 34 + ((b * 7) % 9) : 14;
    const gap = wild ? 14 : 26;
    pts.push(`L${x + gap * 0.5},40 L${x + gap * 0.6},${40 - amp} L${x + gap * 0.7},${40 + amp * 0.5} L${x + gap * 0.8},40 L${x + gap},40`);
    x += gap;
  }
  const d = `M0,40 ${pts.join(' ')}`;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="mx-auto mt-4 max-w-sm border bg-black p-3 text-left font-mono" style={{ borderColor: color + '88' }}>
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em]" style={{ color }}>
        <span>{t('Interrogation room')}</span>
        <motion.span animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: data.spike ? 0.4 : 1 }}>● {data.spike ? t('{n} bpm', { n: 148 }) : t('{n} bpm', { n: 72 })}</motion.span>
      </div>
      <svg viewBox={`0 0 ${x} 80`} className="my-2 h-16 w-full" preserveAspectRatio="none" aria-hidden>
        <motion.path d={d} fill="none" stroke={color} strokeWidth={2} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.2, duration: 2.4, ease: 'linear' }} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
      </svg>
      <div className="text-[13px] text-fg/90">
        {t('{sheriff}, the Sheriff, put {name} under the lamp.', { sheriff: sh?.name ?? '?', name: tg?.name ?? '?' })}{' '}
        <strong style={{ color }}>{data.spike ? t('Their heart was racing.') : t('They stayed calm.')}</strong>
      </div>
      <div className="mt-1 text-[10px] text-muted">{t('Nerves are not proof: innocent hearts race too, sometimes.')}</div>
    </motion.div>
  );
}

/** Dawn note after the Humbug stole Christmas: green snow, an empty tree, and the green trail's three names. */
function HumbugNotice({ trail }: { trail: string[] }) {
  const flakes = Array.from({ length: 18 }, (_, i) => i);
  return (
    <motion.div data-humbug-notice initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="relative mx-auto mt-4 max-w-sm overflow-hidden border border-[#7ddc6a]/60 bg-[#0a1a0e] p-3 text-left">
      {flakes.map((i) => (
        <motion.span key={i} className="pointer-events-none absolute h-1.5 w-1.5 rounded-full bg-[#8dff6a]" style={{ left: `${(i * 37) % 100}%`, top: -6, opacity: 0.7, boxShadow: '0 0 6px #8dff6a' }} animate={{ y: [0, 150], x: [0, i % 2 ? 8 : -8, 0] }} transition={{ repeat: Infinity, duration: 3 + (i % 5) * 0.6, delay: (i % 7) * 0.4, ease: 'linear' }} />
      ))}
      <div className="relative flex items-center gap-3">
        <svg viewBox="0 0 24 30" className="h-14 w-11 shrink-0" aria-hidden>
          <path d="M12 2 L20 16 H15 L21 26 H3 L9 16 H4 Z" fill="none" stroke="#7ddc6a" strokeWidth="1.4" strokeDasharray="3 2" />
          <rect x="10" y="26" width="4" height="3" fill="#6b4a2a" />
          <path d="M12 0.5 l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2-1.5-1.4 2-.3z" fill="#3a4a3a" />
        </svg>
        <div>
          <div className="title text-xl text-[#9dff7a]">{t('Christmas was stolen!')}</div>
          <div className="text-[12px] text-fg/85">{t('Last night every power in town did nothing. Only the Mafia moved.')}</div>
        </div>
      </div>
      {trail.length > 0 && (
        <div className="relative mt-3 border-t border-[#7ddc6a]/30 pt-2">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9dff7a]">{t('A green trail leads to')}</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {trail.map((n, k) => <motion.span key={n} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1 + k * 0.25 }} className="rounded-full border border-[#7ddc6a]/50 bg-[#7ddc6a]/15 px-2.5 py-0.5 text-[13px] font-semibold text-white">{n}</motion.span>)}
          </div>
          <div className="mt-1 text-[11px] text-fg/60">{t('One of them is the Humbug.')}</div>
        </div>
      )}
    </motion.div>
  );
}

/** Dawn note after the Lightkeeper floodlit the town: a small lighthouse with a turning beam. */
function LighthouseNotice() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="relative mx-auto mt-4 flex max-w-sm items-center gap-3 overflow-hidden border border-[#ffe9a0]/60 bg-[#0b1530] p-3 text-left">
      <motion.div className="pointer-events-none absolute left-[30px] top-[18px] h-24 w-[26rem] origin-left" style={{ marginTop: '-3rem', background: 'linear-gradient(90deg, rgba(255,240,170,0.45), rgba(255,240,170,0) 70%)', clipPath: 'polygon(0 47%, 100% 0, 100% 100%, 0 53%)' }} animate={{ rotate: [-18, 18, -18], opacity: [0.9, 0.5, 0.9] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }} />
      <svg viewBox="0 0 24 48" className="relative h-14 w-7 shrink-0" aria-hidden>
        <path d="M6 46 L8 14 L16 14 L18 46 Z" fill="#e9e4d4" />
        <path d="M6.8 34 L7.2 27 L16.8 27 L17.2 34 Z M7.6 22 L7.9 17 L16.1 17 L16.4 22 Z" fill="#c0392b" />
        <motion.rect x="9" y="7" width="6" height="6" fill="#ffe9a0" animate={{ opacity: [1, 0.6, 1] }} transition={{ repeat: Infinity, duration: 1.4 }} />
        <path d="M8 7 L12 3 L16 7 Z" fill="#1a1a22" />
      </svg>
      <div className="relative">
        <div className="title text-xl text-[#ffe9a0]">{t('The lighthouse kept watch')}</div>
        <div className="text-[12px] text-fg/85">{t('The whole town was floodlit last night: no glitches, locks or hacks, tonight included.')}</div>
      </div>
    </motion.div>
  );
}

/** A CCTV alarm went off somewhere last night: a flashing siren for everyone. */
function AlarmNotice({ room, stopped }: { room: string; stopped: boolean }) {
  useEffect(() => {
    const tm = setTimeout(() => sfx.siren(), 900);
    return () => clearTimeout(tm);
  }, []);
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 }} className="relative mx-auto mt-4 flex max-w-sm items-center gap-3 overflow-hidden border border-[#ff4d5e]/70 bg-[#2a0a10] p-3 text-left">
      <motion.div className="pointer-events-none absolute inset-0" animate={{ background: ['rgba(255,77,94,0.25)', 'rgba(255,77,94,0)', 'rgba(80,140,255,0.2)', 'rgba(255,77,94,0)'] }} transition={{ repeat: 4, duration: 1.2, delay: 0.9 }} />
      <motion.div className="relative text-3xl" animate={{ rotate: [0, -12, 12, -12, 0] }} transition={{ repeat: 3, duration: 0.5, delay: 0.9 }}>🚨</motion.div>
      <div className="relative">
        <div className="title text-xl text-[#ff8a95]">{t('Alarm in {room}!', { room: t(room) })}</div>
        <div className="text-[12px] text-fg/85">{stopped ? t('The siren scared the intruders off. Nobody died there.') : t('Someone broke in during the night. The siren rang out over town.')}</div>
      </div>
    </motion.div>
  );
}
