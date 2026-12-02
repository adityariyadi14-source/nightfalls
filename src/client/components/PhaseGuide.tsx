import { motion } from 'framer-motion';
import type { ClientView } from '../../engine';
import { Icon } from './Icon';
import { t } from '../lib/i18n';

const STEPS = [
  { key: 'night', icon: 'moon', label: 'Night' },
  { key: 'dawn', icon: 'sun', label: 'Dawn' },
  { key: 'talk', icon: 'eye', label: 'Discuss' },
  { key: 'vote', icon: 'vote', label: 'Vote' }
] as const;

function stepOf(view: ClientView): (typeof STEPS)[number]['key'] | null {
  switch (view.phase) {
    case 'night': return 'night';
    case 'dayAnnounce': return 'dawn';
    case 'discussion': return view.day === 0 ? null : 'talk';
    case 'voting': case 'defense': case 'judgment': case 'voteResult': return 'vote';
    default: return null;
  }
}

/** One line that always answers "what do I do now?", plus where we are in the day/night cycle. */
export function phaseHint(view: ClientView, mode: 'online' | 'local', isHost: boolean): string {
  const me = view.me;
  const dead = me && !me.alive;
  if (dead && view.phase !== 'gameOver') return t('You are dead. Watch quietly and keep the secrets.');
  switch (view.phase) {
    case 'roleReveal':
      return t('Tap your card to see your secret role. Do not show anyone.');
    case 'night':
      if (!me) return t('Night: pass the device as shown.');
      return view.nightPrompts.some((p) => p.kind !== 'none' && !p.submitted && !p.optional) ? t('Make your secret move below, then wait for dawn.') : t('Your part is done. Wait for dawn.');
    case 'dayAnnounce':
      return t('Morning news: see who survived the night.');
    case 'discussion':
      if (view.day === 0) return mode === 'local' || isHost ? t('Introduce yourselves. Tap “Start the first night” when everyone is ready.') : t('Introduce yourselves and read your role guide. Night falls when the timer ends.');
      return mode === 'local' || isHost ? t('Discuss who the Mafia might be, then open the vote.') : t('Discuss who the Mafia might be. The vote opens when the timer ends.');
    case 'voting':
      if (!me) return t('Vote: tap a voter, then their choice.');
      return view.myVote === undefined ? t('Vote for the player you think is Mafia.') : t('Vote cast. You can change it until everyone has voted.');
    case 'defense':
      return me && view.trial?.accused === me.id ? t('You are on trial. Defend yourself!') : t('Listen to the accused defend themselves.');
    case 'judgment':
      return t('Decide: guilty or not guilty?');
    case 'voteResult':
      return t('The verdict is in.');
    default:
      return '';
  }
}

export function PhaseGuide({ view, mode, isHost }: { view: ClientView; mode: 'online' | 'local'; isHost: boolean }) {
  const hint = phaseHint(view, mode, isHost);
  const step = stepOf(view);
  if (!hint) return null;
  return (
    <div className="border-b border-line/30 bg-ink/40">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5">
        {step && (
          <ol className="flex items-center gap-1" aria-label={t('Day cycle')}>
            {STEPS.map((s, i) => {
              const on = s.key === step;
              return (
                <li key={s.key} className="flex items-center gap-1">
                  {i > 0 && <span className={`h-px w-2.5 ${on ? 'bg-accent' : 'bg-line'}`} />}
                  <span className={`flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${on ? 'bg-accent text-ink' : 'text-muted'}`}>
                    <Icon name={s.icon} size={10} />
                    <span className={on ? '' : 'hidden sm:inline'}>{t(s.label)}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <motion.p key={hint} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-w-0 basis-full text-[12px] text-fg/85 sm:basis-0 sm:flex-1">
          <span className="text-accent">›</span> {hint}
        </motion.p>
      </div>
    </div>
  );
}
