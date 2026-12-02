import { useState } from 'react';
import { motion } from 'framer-motion';
import type { ClientView, RoleId } from '../../engine';
import { ROLES, ROLE_ORDER, TEAM_LABEL } from '../../engine';
import { Icon, RoleIcon } from './Icon';
import { roleGuide } from '../lib/roleGuide';
import { t } from '../lib/i18n';

/** "How to play your role" in three steps: night, day, win. */
export function RoleGuideCard({ role, compact }: { role: RoleId; compact?: boolean }) {
  const def = ROLES[role];
  const g = roleGuide(role);
  const rows: [string, string, string][] = [
    ['moon', t('At night'), g.night],
    ['sun', t('During the day'), g.day],
    ['crown', t('How you win'), g.win]
  ];
  return (
    <div className="border bg-ink/50 p-3" style={{ borderColor: def.color + '66' }}>
      {!compact && (
        <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: def.color }}>
          <RoleIcon role={role} size={14} /> {t('How to play: {role}', { role: t(def.name) })}
        </div>
      )}
      <ol className="space-y-2">
        {rows.map(([icon, label, text], i) => (
          <motion.li key={label} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.12 }} className="flex gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border border-line bg-panel text-fg/80"><Icon name={icon} size={14} /></span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">{label}</div>
              <div className="text-[13px] leading-snug text-fg/90">{text}</div>
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

/** Every role in play this game, with counts. Tap one to read how it works. */
export function RolesInGame({ view }: { view: ClientView }) {
  const [open, setOpen] = useState<RoleId | null>(null);
  const counts = view.settings.roles as Partial<Record<RoleId, number>>;
  const total = view.players.length;
  const special = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const list = ROLE_ORDER.map((r) => [r, r === 'citizen' ? (counts.citizen ?? 0) + Math.max(0, total - special) : counts[r] ?? 0] as const).filter(([, n]) => n > 0);
  return (
    <div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {list.map(([r, n]) => {
          const def = ROLES[r];
          const active = open === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setOpen(active ? null : r)}
              className={`flex min-w-0 items-center gap-2 border px-2 py-1.5 text-left transition ${active ? 'bg-panel' : 'bg-ink/40 hover:bg-panel'}`}
              style={{ borderColor: active ? def.color : def.color + '44' }}
            >
              <span style={{ color: def.color }}><RoleIcon role={r} size={16} /></span>
              <span className="min-w-0 flex-1 truncate text-[12px] font-bold uppercase tracking-wider" style={{ color: def.color }}>{t(def.name)}</span>
              <span className="font-mono text-[12px] text-muted">×{n}</span>
            </button>
          );
        })}
      </div>
      {open && (
        <motion.div key={open} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2">
          <div className="mb-1 text-[11px] uppercase tracking-[0.18em] text-muted">{t('{team} team', { team: t(TEAM_LABEL[ROLES[open].team]) })}</div>
          <RoleGuideCard role={open} />
        </motion.div>
      )}
      <p className="mt-2 text-[11px] text-muted">{t('Tap a role to see how it plays.')}</p>
    </div>
  );
}
