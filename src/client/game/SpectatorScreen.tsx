import { motion } from 'framer-motion';
import type { ClientView } from '../../engine';
import { ROLES } from '../../engine';
import type { LobbyPlayerInfo } from '../../shared/protocol';
import type { GameActions } from './types';
import { Avatar } from '../components/Avatar';
import { RoleIcon } from '../components/Icon';
import { Timer } from '../components/Timer';
import { Panel } from '../components/ui';
import { t } from '../lib/i18n';

/* ============================================================ watching
 * Someone who opens the room link while a Mafia game is running watches it from here: what phase it is, who is
 * still alive (roles only once a player is out and the game reveals them), the votes as they come in, the town
 * square chat and the story so far. When the host starts the next round, the watcher gets a seat. */

const PHASE: Record<string, string> = { roleReveal: 'Cards are dealt', night: 'Night', dayAnnounce: 'Dawn', discussion: 'Discussion', voting: 'Voting', defense: 'Defense', judgment: 'Judgment', voteResult: 'Verdict', gameOver: 'Game over' };

export function SpectatorScreen({ view, actions, spectators = [] }: { view: ClientView; actions: GameActions; spectators?: LobbyPlayerInfo[] }) {
  const alive = view.players.filter((p) => p.alive).length;
  const night = view.phase === 'night' || view.phase === 'roleReveal';
  const chat = view.chat.filter((c) => c.channel === 'public').slice(-40);
  return (
    <div data-spectator className="mx-auto w-full max-w-6xl px-4 pb-10 pt-4">
      <div className="glass mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-accent2">👁 {t('Watching')} · {t('you join the next round')}</div>
          <div className="title text-[clamp(2.2rem,6vw,3.6rem)] leading-none">{t(PHASE[view.phase] ?? view.phase)}{view.day ? ` ${view.day}` : ''}</div>
          <div className="mt-1 text-sm text-muted">{t('{n} alive', { n: alive })} · {t('{n} players', { n: view.players.length })} · 👁 {spectators.length}</div>
        </div>
        {view.phaseEndsAt && <div className="w-full sm:w-72"><Timer endsAt={view.phaseEndsAt} startedAt={view.phaseStartedAt} offset={actions.clockOffset} label={t(PHASE[view.phase] ?? '')} /></div>}
      </div>
      {night && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 border border-line/50 bg-ink/50 p-4 text-center text-[14px] text-muted">
          🌙 {view.phase === 'night' ? t('The town sleeps. Secret moves are being made... only the recap at the end shows them.') : t('Everyone is looking at their role card.')}
        </motion.div>
      )}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {view.players.map((p) => {
          const votes = view.phase === 'voting' ? view.voteTally?.[p.id] ?? 0 : 0;
          const role = p.role ? ROLES[p.role] : null;
          return (
            <motion.div key={p.id} layout data-spec-player={p.id} className={`relative flex flex-col items-center gap-1.5 border p-2.5 text-center ${p.alive ? 'border-line/50 bg-ink/40' : 'border-line/20 bg-ink/20 opacity-50 grayscale'}`}>
              {votes > 0 && <span className="absolute right-1.5 top-1.5 rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">{votes}</span>}
              <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={52} ring={false} dead={!p.alive} />
              <span className="max-w-full truncate text-[13px] font-bold">{p.name}{!p.alive && ' ✝'}</span>
              {role ? <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: role.color }}><RoleIcon role={p.role!} size={11} /> {t(role.name)}</span> : <span className="text-[11px] text-muted">{p.alive ? '?' : t('hidden')}</span>}
            </motion.div>
          );
        })}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel title={t('Town square')}>
          <ul className="scrollbar-thin max-h-64 space-y-1.5 overflow-y-auto text-[13px]">
            {chat.length === 0 && <li className="text-muted">{t('Nobody has said anything yet.')}</li>}
            {chat.map((c) => <li key={c.id}><strong className={c.from === 'system' ? 'text-accent' : ''}>{c.from === 'system' ? '•' : c.name}</strong> <span className="text-fg/85">{c.from === 'system' ? t(c.text) : c.text}</span></li>)}
          </ul>
        </Panel>
        <Panel title={t('Story so far')}>
          <ul className="scrollbar-thin max-h-64 space-y-1 overflow-y-auto text-[13px]">
            {[...view.log].reverse().slice(0, 40).map((l, k) => <li key={k} className="text-fg/85">{t(l.text)}</li>)}
          </ul>
        </Panel>
      </div>
      {spectators.length > 0 && <p className="mt-3 text-center text-[12px] text-muted">👁 {spectators.map((s) => s.name).join(', ')}</p>}
    </div>
  );
}
