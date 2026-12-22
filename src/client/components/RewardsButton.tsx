import { usePrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { claimable } from '../lib/progress';

/** A gift button with a red count of rewards waiting to be claimed. */
export function RewardsButton({ className = '', compact }: { className?: string; compact?: boolean }) {
  usePrefs();
  const n = claimable();
  return (
    <button type="button" aria-label={t('Rewards')} onClick={() => { sfx.click(); navigate('/rewards'); }} className={`relative rounded-full border border-[#f2b134]/60 bg-black/50 px-3 py-1.5 text-[12px] font-bold uppercase tracking-wider text-[#ffe08a] ${className}`}>
      🎁 <span className={compact ? 'hidden sm:inline' : undefined}>{t('Rewards')}</span>
      {n > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d01f1f] px-1 text-[11px] leading-none text-white shadow">{n}</span>}
    </button>
  );
}
