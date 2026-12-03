import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ClientView, RoleId } from '../../engine';
import { ROLES } from '../../engine';
import type { GameActions } from './types';
import { Avatar } from '../components/Avatar';
import { RoleIcon } from '../components/Icon';
import { Timer } from '../components/Timer';
import { Button, Panel } from '../components/ui';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ the game master's screen
 * The host who does not play runs the game from here, often shared to a big TV. Everything secret stays
 * covered until the host asks for it: a player's role only shows after tapping their card (tap again to
 * cover it), and tonight's choices stay folded away. The narrator's voice plays from this screen too. */

const PHASE: Record<string, string> = { roleReveal: 'Cards are dealt', night: 'Night', dayAnnounce: 'Dawn', discussion: 'Discussion', voting: 'Voting', defense: 'Defense', judgment: 'Judgment', voteResult: 'Verdict', gameOver: 'Game over' };
const KIND: Record<string, string> = { mafia: 'kills', raid: 'raids', hide: 'hides in', doctor: 'protects', detective: 'investigates', sheriff: 'shoots', bodyguard: 'guards', silencer: 'silences', locksmith: 'locks', tracker: 'follows', oracle: 'studies', baker: 'bakes for', cupid: 'pairs', framer: 'frames', grinch: 'robs', janitor: 'cleans', security: 'watches', gambler: 'bets on' };

export function GmScreen({ view, actions }: { view: ClientView; actions: GameActions }) {
  const [shown, setShown] = useState<Set<string>>(new Set());
  const [nightOpen, setNightOpen] = useState(false);
  const roles = view.gm?.roles ?? {};
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? t(id);
  const toggle = (id: string) => { sfx.click(); setShown((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; }); };
  const alive = view.players.filter((p) => p.alive).length;
  const night = view.gm?.night ?? [];
  return (
    <div data-gm className="mx-auto w-full max-w-6xl px-4 pb-10 pt-4">
      {/* what is happening, big enough to read from the sofa */}
      <div className="glass mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-accent">{t('Game master')} · {t('you are not playing')}</div>
          <div className="title text-[clamp(2.2rem,6vw,3.6rem)] leading-none">{t(PHASE[view.phase] ?? view.phase)}{view.day ? ` ${view.day}` : ''}</div>
          <div className="mt-1 text-sm text-muted">{t('{n} alive', { n: alive })} · {t('{n} players', { n: view.players.length })}</div>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-72">
          {view.phaseEndsAt && <Timer endsAt={view.phaseEndsAt} startedAt={view.phaseStartedAt} offset={actions.clockOffset} label={t(PHASE[view.phase] ?? '')} />}
          {view.phase !== 'gameOver' && <Button size="sm" variant="ghost" onClick={() => { sfx.click(); actions.skipPhase(); }}>{t('Skip to the next phase')} ▸</Button>}
        </div>
      </div>

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-muted">{t('Tap a player to see their role. Tap again to cover it.')}</p>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => { sfx.click(); setShown(new Set()); }}>{t('Cover all')}</Button>
          <Button size="sm" variant="ghost" onClick={() => { sfx.click(); setShown(new Set(view.players.map((p) => p.id))); }}>{t('Show all')}</Button>
        </div>
      </div>
      {/* the table */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {view.players.map((p) => {
          const r = roles[p.id] as RoleId | undefined;
          const role = r ? ROLES[r] : null;
          const open = shown.has(p.id);
          const votes = view.phase === 'voting' ? view.voteTally?.[p.id] ?? 0 : 0;
          return (
            <motion.button key={p.id} type="button" data-gm-player={p.id} onClick={() => toggle(p.id)} whileTap={{ scale: 0.97 }}
              className={`relative flex flex-col items-center gap-2 border-2 p-3 text-center transition ${p.alive ? '' : 'opacity-45 grayscale'}`}
              style={{ borderColor: open && role ? role.color : 'rgba(255,255,255,0.12)', background: open && role ? `${role.color}1f` : 'rgba(0,0,0,0.35)', perspective: 600 }}>
              {votes > 0 && <span className="absolute right-2 top-2 rounded-full bg-danger px-2 text-[12px] font-bold text-white">{votes}</span>}
              <Avatar index={p.avatar} photo={p.photo} frame={p.frame} size={64} ring={false} />
              <span className="max-w-full truncate text-[15px] font-bold">{p.name}{!p.alive && ' ✝'}</span>
              <AnimatePresence mode="wait" initial={false}>
                {open && role ? (
                  <motion.span key="role" data-gm-role className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wider" style={{ color: role.color }} initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <RoleIcon role={r!} size={14} /> {t(role.name)}
                  </motion.span>
                ) : (
                  <motion.span key="hid" className="text-[12px] uppercase tracking-[0.2em] text-muted" initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: -90, opacity: 0 }} transition={{ duration: 0.2 }}>{t('tap to see')}</motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      {/* tonight's choices, folded away so a shared screen never gives them away by accident */}
      {view.phase === 'night' && (
        <Panel className="mt-4" title={t('Tonight’s choices')} right={<Button size="sm" variant="ghost" onClick={() => { sfx.click(); setNightOpen((v) => !v); }}>{nightOpen ? t('Hide') : t('Show')}</Button>}>
          {!nightOpen ? <p className="text-[13px] text-muted">{t('{n} choices made so far. Hidden so the big screen does not spoil them.', { n: night.length })}</p> : night.length === 0 ? <p className="text-[13px] text-muted">{t('Nobody has chosen yet.')}</p> : (
            <ul className="space-y-1 text-[14px]">
              {night.map((a, k) => (
                <li key={k}><strong>{nameOf(a.by)}</strong> <span className="text-muted">{t(KIND[a.kind] ?? a.kind)}</span> <strong>{a.target === 'true' ? '✓' : a.target.split(', ').map(nameOf).join(', ')}</strong></li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {/* what everyone has heard */}
      <Panel className="mt-4" title={t('Story so far')}>
        <ul className="scrollbar-thin max-h-56 space-y-1 overflow-y-auto text-[13px]">
          {[...view.log].reverse().slice(0, 30).map((l, k) => <li key={k} className="text-fg/85">{t(l.text)}</li>)}
        </ul>
      </Panel>
    </div>
  );
}
