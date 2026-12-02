import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { ClientView, PublicPlayer } from '../../engine';
import { ROLES } from '../../engine';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { Panel } from '../components/ui';
import { residentNumber } from '../components/ResidentCard';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import type { GameActions } from './types';
import { morningLines } from './morningInfo';
import { CameraFeed } from '../components/CameraFeed';
import { SignalError } from '../components/SignalError';

/** A resident ID card for investigations: scanned, then stamped. */
export function InvestigationCard({ player, result, animate = true }: { player: PublicPlayer; result: 'suspicious' | 'innocent'; animate?: boolean }) {
  const [stamped, setStamped] = useState(!animate);
  useEffect(() => {
    if (!animate) return;
    sfx.scan();
    const tm = setTimeout(() => {
      setStamped(true);
      sfx.stamp();
    }, 1500);
    return () => clearTimeout(tm);
  }, [player.id, animate]);
  const bad = result === 'suspicious';
  const color = bad ? 'rgb(var(--c-danger))' : 'rgb(var(--c-accent2))';
  return (
    <div className="relative mx-auto w-full max-w-[22rem] overflow-hidden border border-line bg-panel" style={{ aspectRatio: '1.586' }}>
      <div className="flex items-center justify-between bg-accent px-3 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-ink">
        <span>{t('Town of Nightfall')}</span>
        <span>{t('Resident card')}</span>
      </div>
      <div className="grid h-[calc(100%-1.6rem)] grid-cols-[34%_1fr] gap-3 p-3">
        <div className="flex items-center justify-center border border-line bg-ink">
          <Avatar index={player.avatar} photo={player.photo} frame={player.frame} size={84} ring={false} />
        </div>
        <div className="min-w-0 text-[10px]">
          <div className="text-[8px] uppercase tracking-[0.2em] text-muted">{t('Resident no.')}</div>
          <div className="font-mono text-[11px] font-bold">{residentNumber(player.id)}</div>
          <div className="mt-1.5 text-[8px] uppercase tracking-[0.2em] text-muted">{t('Name')}</div>
          <div className="title truncate text-2xl">{player.name}</div>
          <div className="mt-1 text-[8px] uppercase tracking-[0.2em] text-muted">{t('Background check')}</div>
          <div className="font-bold uppercase" style={{ color: stamped ? color : undefined }}>{stamped ? t(bad ? 'SUSPICIOUS' : 'INNOCENT') : t('Checking…')}</div>
        </div>
      </div>
      {!stamped && (
        <motion.div className="absolute inset-x-0 h-8" style={{ background: 'linear-gradient(transparent, rgb(var(--c-accent2) / 0.45), transparent)' }} initial={{ top: '-10%' }} animate={{ top: ['-10%', '100%', '-10%'] }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
      )}
      {stamped && (
        <motion.div
          className="absolute left-1/2 top-1/2 border-4 px-4 py-1 font-display text-3xl uppercase tracking-widest"
          style={{ borderColor: color, color, x: '-50%', y: '-50%' }}
          initial={{ scale: 3, opacity: 0, rotate: -30 }}
          animate={{ scale: 1, opacity: 0.92, rotate: -12 }}
          transition={{ type: 'spring', stiffness: 400, damping: 14 }}
        >
          {t(bad ? 'Suspicious' : 'Innocent')}
        </motion.div>
      )}
    </div>
  );
}

/** Hard mode: three blurred ID cards, each with a clue word. Check 1–2 of them each morning. */
export function ClueBoard({ view, actions }: { view: ClientView; actions: GameActions }) {
  const clues = view.lastNight?.myClues ?? [];
  const left = view.lastNight?.myClueChecksLeft ?? 0;
  const owner = (id: string | null) => (id ? view.players.find((p) => p.id === id) : undefined);
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent2"><Icon name="detective" size={13} /> {t('Evidence found')}</span>
        <span className="chip">{t('ID checks left: {n}', { n: left })}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {clues.map((c, i) => {
          const p = owner(c.ownerId);
          return (
            <div key={i} className="relative overflow-hidden border border-accent2/50 bg-panel" style={{ aspectRatio: '0.7' }}>
              <div className={`absolute inset-0 flex flex-col items-center justify-center gap-1 p-1 transition-[filter] duration-700 ${p ? '' : 'blur-[6px]'}`}>
                <Avatar index={p?.avatar ?? i * 5 + 3} photo={p?.photo} size={44} ring={false} />
                <div className="w-full truncate text-center text-[10px] font-bold uppercase">{p ? p.name : '██████'}</div>
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-ink/85 px-1 py-1.5 text-center font-mono text-[12px] font-bold uppercase tracking-wider text-fg">{t(c.word)}</div>
              {!p && (
                <button
                  type="button"
                  disabled={left <= 0}
                  onClick={() => { sfx.scan(); actions.inspectClue?.(i); }}
                  className="absolute inset-x-1 top-1 border border-accent2/70 bg-ink/80 py-1 text-[9px] font-bold uppercase tracking-wider text-accent2 disabled:opacity-30"
                >
                  {t('Check ID')}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-muted">{t('Each word hints at one player’s trait. Exactly one of the three is Mafia. Only you can see this.')}</p>
    </div>
  );
}

/** Everything private that happened to this player last night. */
export function MorningReport({ view, actions }: { view: ClientView; actions: GameActions }) {
  const me = view.me;
  const night = view.lastNight;
  if (!me || !night) return null;
  const inv = night.myInvestigation;
  const target = inv ? view.players.find((p) => p.id === inv.targetId) : undefined;
  const lines = morningLines(view);
  const killer = me.sawKiller ? view.players.find((p) => p.id === me.sawKiller) : undefined;
  const errors = lines.filter((l) => l.text.startsWith('ERROR:'));
  const rest = lines.filter((l) => !l.text.startsWith('ERROR:'));
  if (!inv && !night.myClues && !lines.length && !killer && !night.myCamera) return null;
  return (
    <Panel title="Your private report" right={<span className="chip"><Icon name="lock" size={11} /> {t('only you')}</span>}>
      <div className="space-y-3">
        {inv && target && <InvestigationCard player={target} result={inv.result} />}
        {night.myClues && <ClueBoard view={view} actions={actions} />}
        {errors.filter((l) => !l.text.includes('jammed')).map((l) => <SignalError key={l.id} kind="corrupted" text={l.text} />)}
        {night.myCamera && <CameraFeed feed={night.myCamera} view={view} />}
        {killer && (
          <div className="flex items-center gap-3 border border-danger/60 bg-danger/10 p-3">
            <Avatar index={killer.avatar} photo={killer.photo} frame={killer.frame} size={44} />
            <div className="text-[13px]">{t('With your last breath you saw your killer: {name}.', { name: killer.name })}</div>
          </div>
        )}
        {rest.map((l) => (
          <motion.div key={l.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-2 border-l-2 pl-3 text-[13px]" style={{ borderColor: ROLES[me.power]?.color ?? 'rgb(var(--c-accent))' }}>
            <span>{t(l.text)}</span>
          </motion.div>
        ))}
      </div>
    </Panel>
  );
}
