import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PlayMode, RoleSetId } from '../../engine';
import { FloorPlan } from './FloorPlan';
import { PLAY_MODES, ROLE_SETS, roleSetRoles, ROLES, CORE_ROLES, SPECIAL_ROLES, isCoreRole, validateRoles, suggestRoles, MAPS, MAP_IDS, HARD_MODE_MIN_PLAYERS } from '../../engine';
import type { GameSettings, RoleId } from '../../engine';
import { THEMES } from '../lib/themes';
import { Field, Panel, Segmented, Stepper, Toggle, Button } from './ui';
import { EVENTS } from '../../engine';
import { t } from '../lib/i18n';
import { Icon, RoleIcon } from './Icon';

export function SettingsForm({
  settings,
  onChange,
  playerCount,
  mode,
  readOnly
}: {
  settings: GameSettings;
  onChange: (patch: Partial<GameSettings>) => void;
  playerCount: number;
  mode: 'online' | 'local';
  readOnly?: boolean;
}) {
  const totalSpecial = Object.values(settings.roles).reduce((a, b) => a + (b ?? 0), 0);
  const citizens = Math.max(0, playerCount - totalSpecial);
  const error = useMemo(() => validateRoles(settings, playerCount), [settings, playerCount]);
  // tweaking a role by hand turns the quick role set into a custom one
  const setRole = (r: RoleId, n: number) => onChange({ roles: { ...settings.roles, [r]: n }, roleSet: undefined });
  const playMode: PlayMode = settings.playMode ?? (settings.realisticMode ? 'realistic' : 'task');
  const pickMode = (m: PlayMode) => {
    const realistic = m === 'realistic';
    const roles = settings.roleSet ? roleSetRoles(settings.roleSet, playerCount, m) : realistic ? settings.roles : { ...settings.roles, security: 0 };
    onChange({ playMode: m, realisticMode: realistic, roles });
  };
  const pickSet = (id: RoleSetId) => onChange({ roleSet: id, roles: roleSetRoles(id, playerCount, playMode) });
  // a quick role set follows the number of players as people join or leave
  const lastCount = useRef(playerCount);
  useEffect(() => {
    if (readOnly || lastCount.current === playerCount) return;
    lastCount.current = playerCount;
    if (settings.roleSet) onChange({ roles: roleSetRoles(settings.roleSet, playerCount, playMode) });
  }, [playerCount]);
  const fmtSec = (v: number) => (v >= 60 ? `${Math.floor(v / 60)}m${v % 60 ? ` ${v % 60}s` : ''}` : `${v}s`);
  const dis = readOnly ? 'pointer-events-none opacity-70' : '';
  const [tab, setTab] = useState<'quick' | 'roles' | 'special' | 'rules' | 'mode' | 'look'>('quick');
  const specialCount = SPECIAL_ROLES.reduce((a, r) => a + (settings.roles[r] ?? 0), 0);
  const TABS = [
    { id: 'quick', label: 'Quick' },
    { id: 'roles', label: 'Roles' },
    { id: 'special', label: 'Special', badge: specialCount },
    { id: 'mode', label: 'Map' },
    { id: 'rules', label: 'Rules' },
    { id: 'look', label: 'Look' }
  ] as const;
  const lineup = (Object.entries(settings.roles) as [RoleId, number][]).filter(([, n]) => n > 0);

  return (
    <div className="space-y-3">
      <div className="sticky top-0 z-20 -mx-1 bg-ink/90 px-1 pb-2 pt-1 backdrop-blur">
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="chip">{t('{n} players', { n: playerCount })}</span>
          {error ? <span className="chip !border-danger/60 !text-danger">{t(error)}</span> : <span className="chip !border-accent2/50 !text-accent2">{t("Balanced")}</span>}
          {settings.realisticMode && <span className="chip !text-[#9ef0c6]"><Icon name="cctv" size={11} /> {t('Realistic')}</span>}
          {settings.hardMode && <span className="chip">{t('Hard mode')}</span>}
        </div>
        <div className="grid grid-cols-6 border border-line" role="tablist">
          {TABS.map((x, i) => (
            <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} onClick={() => setTab(x.id)} className={`relative px-1 py-2 text-[10px] font-bold uppercase tracking-wider sm:text-[11px] ${i ? 'border-l border-line' : ''} ${tab === x.id ? 'bg-accent text-ink' : 'text-muted hover:text-fg'}`}>
              <span className="mr-1 font-mono opacity-60">{i + 1}</span>{t(x.label)}
              {'badge' in x && x.badge > 0 && <span className={`ml-1 font-mono ${tab === x.id ? '' : 'text-accent'}`}>·{x.badge}</span>}
            </button>
          ))}
        </div>
      </div>
    <div className={`space-y-4 ${dis}`}>
      {tab === 'quick' && (
        <div className="space-y-4">
          <Panel title={<span><span className="mr-2 font-mono text-accent">1</span>{t('How do you want to play?')}</span>}>
            <div className="grid gap-2 sm:grid-cols-3">
              {PLAY_MODES.map((m) => {
                const on = playMode === m.id;
                return (
                  <motion.button key={m.id} id={`mode-${m.id}`} type="button" whileTap={{ scale: 0.97 }} onClick={() => pickMode(m.id)} aria-pressed={on}
                    className={`flex flex-col items-start gap-1 border-2 p-3 text-left transition ${on ? 'border-accent bg-accent/10 shadow-glow' : 'border-line/60 bg-ink/40 hover:border-accent/50'}`}>
                    <span className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wider"><Icon name={m.id === 'realistic' ? 'cctv' : m.id === 'task' ? 'check' : 'mafia'} size={14} className={on ? 'text-accent' : 'text-muted'} />{t(m.name)}{on && <span className="ml-1 text-accent">✓</span>}</span>
                    <span className="text-[12px] leading-snug text-muted">{t(m.description)}</span>
                  </motion.button>
                );
              })}
            </div>
          </Panel>
          <Panel title={<span><span className="mr-2 font-mono text-accent">2</span>{t('Which roles?')}</span>}>
            <div className="grid gap-2 sm:grid-cols-3">
              {ROLE_SETS.map((r) => {
                const on = settings.roleSet === r.id;
                return (
                  <motion.button key={r.id} id={`roleset-${r.id}`} type="button" whileTap={{ scale: 0.97 }} onClick={() => pickSet(r.id)} aria-pressed={on}
                    className={`flex flex-col items-start gap-1 border-2 p-3 text-left transition ${on ? 'border-accent bg-accent/10 shadow-glow' : 'border-line/60 bg-ink/40 hover:border-accent/50'}`}>
                    <span className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wider"><Icon name={r.id === 'random' ? 'random' : r.id === 'nocitizen' ? 'jester' : 'detective'} size={14} className={on ? 'text-accent' : 'text-muted'} />{t(r.name)}{on && <span className="ml-1 text-accent">✓</span>}</span>
                    <span className="text-[12px] leading-snug text-muted">{t(r.description)}</span>
                  </motion.button>
                );
              })}
            </div>
            {settings.roleSet === 'random' && !readOnly && <Button size="sm" variant="ghost" className="mt-2" onClick={() => pickSet('random')}><Icon name="random" size={14} /> {t('Shuffle again')}</Button>}
            {!settings.roleSet && <p className="mt-2 text-[11px] text-muted">{t('Custom roles: you changed them by hand. Pick a set above to start over.')}</p>}
          </Panel>
          {mode === 'online' && (
            <Panel title={<span><span className="mr-2 font-mono text-accent">3</span>{t('Does the host play?')}</span>}>
              <div className="grid gap-2 sm:grid-cols-2">
                {([[false, 'The host plays too', 'Everyone gets a role, the host included.'], [true, 'The host runs the game', 'The host gets no role and watches everything: every role (tap to see) and the night’s choices. Great on a big TV.']] as const).map(([on, title, hint]) => {
                  const sel = !!settings.gmHost === on;
                  return (
                    <motion.button key={String(on)} id={on ? 'gm-on' : 'gm-off'} type="button" whileTap={{ scale: 0.97 }} onClick={() => onChange({ gmHost: on })} aria-pressed={sel}
                      className={`flex flex-col items-start gap-1 border-2 p-3 text-left transition ${sel ? 'border-accent bg-accent/10 shadow-glow' : 'border-line/60 bg-ink/40 hover:border-accent/50'}`}>
                      <span className="text-[13px] font-bold uppercase tracking-wider">{on ? '📺 ' : '🎭 '}{t(title)}{sel && <span className="ml-1 text-accent">✓</span>}</span>
                      <span className="text-[12px] leading-snug text-muted">{t(hint)}</span>
                    </motion.button>
                  );
                })}
              </div>
            </Panel>
          )}
          {mode === 'online' && (
            <Panel title={<span><span className="mr-2 font-mono text-accent">4</span>{t('Tutorial video')}</span>}>
              <div className="grid gap-2 sm:grid-cols-2">
                {([[true, 'Play it first', 'A short film on how to play, on every player’s screen, before the cards are dealt. Anyone can skip it.'], [false, 'No tutorial', 'The cards are dealt right away.']] as const).map(([on, title, hint]) => {
                  const sel = (settings.tutorialVideo !== false) === on;
                  return (
                    <motion.button key={String(on)} id={on ? 'tut-on' : 'tut-off'} type="button" whileTap={{ scale: 0.97 }} onClick={() => onChange({ tutorialVideo: on })} aria-pressed={sel}
                      className={`flex flex-col items-start gap-1 border-2 p-3 text-left transition ${sel ? 'border-accent bg-accent/10 shadow-glow' : 'border-line/60 bg-ink/40 hover:border-accent/50'}`}>
                      <span className="text-[13px] font-bold uppercase tracking-wider">{on ? '🎬 ' : '⏭ '}{t(title)}{sel && <span className="ml-1 text-accent">✓</span>}</span>
                      <span className="text-[12px] leading-snug text-muted">{t(hint)}</span>
                    </motion.button>
                  );
                })}
              </div>
            </Panel>
          )}
          <Panel title={t('Who plays tonight')}>
            <div className="flex flex-wrap gap-1.5">
              {lineup.map(([r, n]) => <span key={r} className="chip" style={{ color: ROLES[r].color }}><RoleIcon role={r} size={12} /> {t(ROLES[r].name)}{n > 1 ? ` ×${n}` : ''}</span>)}
              {citizens > 0 && <span className="chip"><RoleIcon role="citizen" size={12} /> {t('Citizen')} ×{citizens}</span>}
            </div>
            <p className="mt-3 text-[12px] text-muted">{t(playMode === 'classic' ? 'At night: pick a player and you are done. No tasks.' : playMode === 'task' ? 'At night: pick a player. Special roles may also use a secret move, locked in with a short task.' : 'At night: hide in a room, then pick. The Mafia raids rooms instead of players.')}</p>
            {!readOnly && <Button variant="ghost" className="mt-3 w-full" onClick={() => setTab('roles')}>{t('Fine-tune the roles')} →</Button>}
          </Panel>
        </div>
      )}

      {tab === 'roles' && <Panel
        title="Core roles"
        right={
          !readOnly && (
            <Button size="sm" variant="ghost" onClick={() => onChange({ roles: { ...Object.fromEntries(Object.entries(settings.roles).filter(([r]) => !isCoreRole(r as RoleId))), ...suggestRoles(playerCount) } })}>
              {t("Auto-balance")}
            </Button>
          )
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="chip">{t('{n} players', { n: playerCount })}</span>
          <span className="chip">{t('{n} citizens fill the rest', { n: citizens })}</span>
          {error ? <span className="chip !border-danger/60 !text-danger">{t(error)}</span> : <span className="chip !border-accent2/50 !text-accent2">{t("Balanced")}</span>}
        </div>
        <p className="mb-3 text-[11px] text-muted">{t('Auto-balance only sets these. Everyone else is a Citizen unless you add special roles below.')}</p>
        <RoleRows roles={CORE_ROLES.filter((r) => r !== 'citizen')} settings={settings} setRole={setRole} />
        {!readOnly && <Button variant="ghost" className="mt-3 w-full" onClick={() => setTab('special')}>{t('Next: special roles')} →</Button>}
      </Panel>}

      {tab === 'special' && <SpecialRoles settings={settings} setRole={setRole} count={specialCount} />}

      {tab === 'rules' && <Panel title="Timers">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Discussion"><Stepper value={settings.discussionSeconds} min={20} max={600} step={10} format={fmtSec} onChange={(v) => onChange({ discussionSeconds: v })} /></Field>
          <Field label="Voting"><Stepper value={settings.votingSeconds} min={15} max={300} step={5} format={fmtSec} onChange={(v) => onChange({ votingSeconds: v })} /></Field>
          {mode === 'online' && (
            <>
              <Field label="Night"><Stepper value={settings.nightSeconds} min={15} max={180} step={5} format={fmtSec} onChange={(v) => onChange({ nightSeconds: v })} /></Field>
              <Field label="Role reveal"><Stepper value={settings.revealSeconds} min={5} max={60} step={5} format={fmtSec} onChange={(v) => onChange({ revealSeconds: v })} /></Field>
            </>
          )}
        </div>
      </Panel>}

      {tab === 'mode' && (
        <Panel title="Game mode">
          <div className="grid gap-3 sm:grid-cols-2">
            <Toggle checked={!!settings.realisticMode} onChange={(v) => pickMode(v ? 'realistic' : playMode === 'realistic' ? 'task' : playMode)} label="Realistic mode" hint="Everyone hides in a room at night. The Mafia raids a room instead of picking a person. Adds the Security Guard role." />
            <Toggle checked={!!settings.hardMode && playerCount >= HARD_MODE_MIN_PLAYERS} onChange={(v) => playerCount >= HARD_MODE_MIN_PLAYERS && onChange({ hardMode: v })} label="Hard mode" hint={playerCount >= HARD_MODE_MIN_PLAYERS ? 'Public traits; the Detective gets three clues, one is Mafia' : 'Needs at least 10 players'} />
          </div>
          {settings.realisticMode && (
            <div className="mt-3"><Toggle checked={settings.interference !== false} onChange={(v) => onChange({ interference: v })} label="Signal interference" hint="Town powers sometimes get jammed (can't act) or come back corrupted (result lost). Balances realistic mode." /></div>
          )}
          {settings.realisticMode && (
            <div className="mt-3 space-y-2 border border-[#9ef0c6]/40 bg-black/40 p-3 text-[12px] text-fg/85">
              <div className="font-bold uppercase tracking-wider text-[#9ef0c6]"><Icon name="cctv" size={12} /> {t('How realistic mode works')}</div>
              <ul className="list-disc space-y-1 pl-5">
                <li>{t('Every night, everyone picks a room to hide in. The Mafia hides too, so nobody looks suspicious.')}</li>
                <li>{t('The Mafia does not pick a victim. They pick a room. Someone hiding there dies.')}</li>
                <li>{t('If the room is empty the hunt fails. With 3 or more Mafia alive, one of them dies (most likely the one who chose the room).')}</li>
                <li>{t('The Security Guard watches one camera: who hid there, who came in, and where the footprints lead.')}</li>
                <li>{t('Lone Mafia bonus: when only one Mafia is left and fewer than 10 players are alive, they roll for extra rooms each night (2 to 5 rooms, or a rare jackpot to pick anyone). The smaller the town, the better the odds.')}</li>
              </ul>
            </div>
          )}
        </Panel>
      )}

      {tab === 'rules' && <Panel title="Rules">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Vote mode" hint={settings.voteMode === 'majority' ? t('needs more than half') : t('most votes wins')}>
            <Segmented value={settings.voteMode} onChange={(v) => onChange({ voteMode: v })} options={[{ value: 'plurality', label: t('Plurality') }, { value: 'majority', label: t('Majority') }]} />
          </Field>
          <Field label="Tie-break">
            <Segmented value={settings.tieRule} onChange={(v) => onChange({ tieRule: v })} options={[{ value: 'noElimination', label: t('No kill') }, { value: 'revote', label: t('Revote') }, { value: 'random', label: t('Random') }]} />
          </Field>
          <Toggle checked={!!settings.secretVotes} onChange={(v) => onChange({ secretVotes: v })} label="Secret voting" hint="Nobody sees who voted for whom, only the totals" />
          <Toggle checked={!!settings.mafiaChooseScene} onChange={(v) => onChange({ mafiaChooseScene: v })} label="Mafia picks place & weapon" hint="The killers choose where and how the victim dies" />
          <Toggle checked={settings.trial} onChange={(v) => onChange({ trial: v })} label="Trial before execution" hint="The accused defends, then guilty or not guilty" />
          <Toggle checked={settings.lastWords} onChange={(v) => onChange({ lastWords: v })} label="Last words" hint="The dead leave one final message" />
          {settings.trial && <Field label="Defense time"><Stepper value={settings.defenseSeconds} min={10} max={120} step={5} format={fmtSec} onChange={(v) => onChange({ defenseSeconds: v })} /></Field>}
          {settings.trial && mode === 'online' && <Field label="Judgment time"><Stepper value={settings.judgmentSeconds} min={10} max={60} step={5} format={fmtSec} onChange={(v) => onChange({ judgmentSeconds: v })} /></Field>}
          <Toggle checked={settings.revealRolesOnDeath} onChange={(v) => onChange({ revealRolesOnDeath: v })} label="Reveal roles on death" />
          <Toggle checked={settings.allowSkipVote} onChange={(v) => onChange({ allowSkipVote: v })} label="Allow skipping the vote" />
          <Toggle checked={settings.firstNightKill} onChange={(v) => onChange({ firstNightKill: v })} label="Mafia can kill on night 1" />
          <Toggle checked={settings.doctorSelfHeal} onChange={(v) => onChange({ doctorSelfHeal: v })} label="Doctor may protect self" />
          <Toggle checked={settings.sheriffGuilt} onChange={(v) => onChange({ sheriffGuilt: v })} label="Sheriff dies if they shoot Town" />
          <Field label="Sheriff shots"><Stepper value={settings.sheriffShots} min={1} max={5} onChange={(v) => onChange({ sheriffShots: v })} /></Field>
          <Field label="Survivor vests"><Stepper value={settings.survivorVests} min={0} max={5} onChange={(v) => onChange({ survivorVests: v })} /></Field>
          {mode === 'online' && <Toggle checked={settings.mafiaChat} onChange={(v) => onChange({ mafiaChat: v })} label="Mafia night chat" />}
          {mode === 'local' && (
            <>
              <Toggle checked={settings.promptAllAtNight} onChange={(v) => onChange({ promptAllAtNight: v })} label="Prompt everyone at night" hint="Hides who has abilities" />
              <Toggle checked={settings.secretBallot} onChange={(v) => onChange({ secretBallot: v })} label="Secret ballot voting" hint="Pass-and-play votes vs. open table vote" />
            </>
          )}
        </div>
      </Panel>}

      {tab === 'rules' && <Panel title="Random events">
        <Toggle checked={settings.randomEvents} onChange={(v) => onChange({ randomEvents: v })} label="Enable random events" hint="Blood Moon, Secret Ballot, Thick Fog and more" />
        {settings.randomEvents && (
          <div className="mt-3">
            <Field label="Event chance per phase" hint={`${Math.round(settings.eventChance * 100)}%`}>
              <input type="range" min={5} max={80} step={5} value={Math.round(settings.eventChance * 100)} onChange={(e) => onChange({ eventChance: Number(e.target.value) / 100 })} className="w-full accent-[rgb(var(--c-accent))]" />
            </Field>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.values(EVENTS).map((e) => (
                <span key={e.id} className="chip" title={t(e.description)}><Icon name={e.id} size={12} /> {t(e.name)}</span>
              ))}
            </div>
          </div>
        )}
      </Panel>}

      {tab === 'mode' && <Panel title="Map">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(['random', ...MAP_IDS] as const).map((id) => {
            const m = id === 'random' ? null : MAPS[id];
            const active = (settings.map ?? 'random') === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ map: id })}
                className={`flex flex-col items-start gap-1 border p-3 text-left transition ${active ? 'border-accent bg-accent/10 shadow-glow' : 'border-line/60 bg-ink/40 hover:border-accent/50'}`}
              >
                <Icon name={id} size={22} className={active ? 'text-accent' : 'text-muted'} />
                <span className="text-[12px] font-bold uppercase tracking-wider">{t(m ? m.name : 'Random')}</span>
                <span className="text-[11px] leading-snug text-muted">{t(m ? m.description : 'A different place every game.')}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-muted">{t('The map decides where bodies are found and how each victim was killed.')}</p>
        {settings.realisticMode && settings.map && settings.map !== 'random' && <div className="mt-3"><FloorPlan map={settings.map} compact /></div>}
      </Panel>}

      {tab === 'look' && <Panel title="Colour profile">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {THEMES.map((th) => (
            <button
              key={th.id}
              type="button"
              onClick={() => onChange({ theme: th.id })}
              className={`rounded-xl border p-3 text-left transition ${settings.theme === th.id ? 'border-accent bg-accent/15 shadow-glow' : 'border-line/50 bg-ink/40 hover:border-accent/50'}`}
            >
              <ThemeSwatch vars={th.vars} />
              <div className="mt-2 text-sm font-semibold">{t(th.name)}</div>
              <div className="text-[11px] text-muted">{t(th.description)}</div>
            </button>
          ))}
        </div>
      </Panel>}
    </div>
    </div>
  );
}

const PER_PAGE = 8;
function SpecialRoles({ settings, setRole, count }: { settings: GameSettings; setRole: (r: RoleId, n: number) => void; count: number }) {
  const [team, setTeam] = useState<'all' | 'town' | 'mafia' | 'neutral' | 'added'>('all');
  const [page, setPage] = useState(0);
  const list = SPECIAL_ROLES.filter((r) => (team === 'all' ? true : team === 'added' ? (settings.roles[r] ?? 0) > 0 : ROLES[r].team === team));
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const cur = Math.min(page, pages - 1);
  const shown = list.slice(cur * PER_PAGE, cur * PER_PAGE + PER_PAGE);
  const filters = [['all', 'All'], ['town', 'Town'], ['mafia', 'Mafia'], ['neutral', 'Neutral'], ['added', 'Added']] as const;
  return (
    <Panel title="Special roles" right={<span className="chip">{t('{n} added', { n: count })}</span>}>
      <p className="mb-3 text-[11px] text-muted">{t('Never added automatically. Pick the ones you want for this game.')}</p>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {filters.map(([id, label]) => (
          <button key={id} type="button" onClick={() => { setTeam(id); setPage(0); }} className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${team === id ? 'border-accent bg-accent/15 text-fg' : 'border-line text-muted'}`}>{t(label)}</button>
        ))}
      </div>
      {shown.length ? <RoleRows roles={shown} settings={settings} setRole={setRole} /> : <p className="py-6 text-center text-[12px] text-muted">{t('Nothing here yet.')}</p>}
      {pages > 1 && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <Button size="sm" variant="ghost" disabled={cur === 0} onClick={() => setPage(cur - 1)}>← {t('Back')}</Button>
          <div className="flex gap-1">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} type="button" onClick={() => setPage(i)} className={`h-8 w-8 border font-mono text-[12px] ${i === cur ? 'border-accent bg-accent text-ink' : 'border-line text-muted'}`}>{i + 1}</button>
            ))}
          </div>
          <Button size="sm" variant="ghost" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>{t('Next')} →</Button>
        </div>
      )}
    </Panel>
  );
}

export function ThemeSwatch({ vars }: { vars: Record<string, string> }) {
  return (
    <div className="flex h-9 w-full items-end gap-[3px] border border-line bg-[#060607] p-1.5" aria-hidden>
      {[60, 90, 40, 75, 100, 55, 30, 85].map((h, i) => (
        <span key={i} className="flex-1" style={{ height: `${h}%`, background: `rgb(${i % 4 === 3 ? vars['--c-accent2'] : vars['--c-accent']})`, opacity: 0.35 + (h / 100) * 0.65 }} />
      ))}
    </div>
  );
}

function RoleRows({ roles, settings, setRole }: { roles: RoleId[]; settings: GameSettings; setRole: (r: RoleId, n: number) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {roles.map((r) => {
        const def = ROLES[r];
        const n = settings.roles[r] ?? 0;
        const locked = (r === 'lightkeeper' && !(settings.roles.locksmith ?? 0) && !(settings.roles.hacker ?? 0) && !settings.realisticMode) || (r === 'security' && !settings.realisticMode);
        const max = r === 'twin' ? 2 : r === 'godfather' || r === 'cupid' || r === 'mayor' || r === 'journalist' ? 1 : 6;
        return (
          <div key={r} className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${n > 0 ? 'border-line/70 bg-ink/50' : 'border-line/30 bg-ink/20 opacity-80'}`}>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0" style={{ color: def.color }}><RoleIcon role={r} size={22} /></span>
              <div className="min-w-0">
                <div className="text-sm font-semibold" style={{ color: def.color }}>
                  {t(def.name)} <span className="ml-1 text-[9px] font-bold uppercase tracking-wider text-muted">{t(def.team === 'mafia' ? 'Mafia' : def.team === 'neutral' ? 'Neutral' : 'Town')}</span>
                </div>
                <div className="text-[11px] leading-snug text-muted">{locked ? t(r === 'security' ? 'Turn on Realistic mode first.' : 'Needs a Locksmith, a Hacker or Realistic mode.') : t(def.short)}</div>
              </div>
            </div>
            <div className={`shrink-0 ${locked && !n ? 'pointer-events-none opacity-30' : ''}`}><Stepper value={n} min={0} max={max} step={r === 'twin' ? 2 : 1} onChange={(v) => setRole(r, v)} /></div>
          </div>
        );
      })}
    </div>
  );
}
