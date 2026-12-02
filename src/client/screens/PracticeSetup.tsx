import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { PRESETS, ROLES, presetRoles, defaultSettings, validateRoles } from '../../engine';
import type { GameSettings, PresetId, RoleId } from '../../engine';
import { Button, Page, Panel, Stepper, TopBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { SettingsForm } from '../components/SettingsForm';
import { usePrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { startPracticeGame } from '../local/localGame';
import { t } from '../lib/i18n';
import { wornTag } from '../lib/cosmetics';

const build = (preset: PresetId, total: number, theme: GameSettings['theme']): GameSettings => {
  const r = presetRoles(preset, total);
  return { ...defaultSettings(total), roles: r.roles, realisticMode: r.realisticMode, playMode: r.realisticMode ? 'realistic' : preset === 'classic' ? 'classic' : 'task', roleSet: undefined, map: 'random', theme, randomEvents: preset !== 'classic' };
};

/** One player against bots: learn the roles without needing friends around. */
export function PracticeSetup() {
  const prefs = usePrefs();
  const [bots, setBots] = useState(6);
  const [preset, setPreset] = useState<PresetId | 'custom'>('classic');
  const total = bots + 1;
  const [settings, setSettings] = useState<GameSettings>(() => build('classic', 7, prefs.theme));
  const [myRole, setMyRole] = useState<RoleId | 'random'>('random');
  const [advanced, setAdvanced] = useState(false);

  const pickPreset = (id: PresetId) => {
    setPreset(id);
    setSettings(build(id, total, prefs.theme));
  };
  const changeBots = (n: number) => {
    setBots(n);
    // a preset rescales with the table; custom roles stay as they are
    if (preset !== 'custom') setSettings(build(preset, n + 1, prefs.theme));
  };
  // roles you can ask for: whatever is in this game, plus Citizen when there is room for one
  const available = useMemo(() => {
    const special = Object.entries(settings.roles).filter(([, n]) => (n ?? 0) > 0).map(([r]) => r as RoleId);
    const used = Object.values(settings.roles).reduce((a, b) => a + (b ?? 0), 0);
    return used < total ? (['citizen', ...special.filter((r) => r !== 'citizen')] as RoleId[]) : special;
  }, [settings.roles, total]);
  const role = myRole !== 'random' && available.includes(myRole) ? myRole : 'random';
  const error = validateRoles(settings, total);

  const start = () => {
    if (error) return;
    startPracticeGame({ name: prefs.name, avatar: prefs.avatar, photo: prefs.photo, frame: wornTag() ?? undefined }, bots, settings, role === 'random' ? undefined : role);
    navigate('/local/play');
  };
  return (
    <Page>
      <TopBar title="Practice vs bots" onBack={() => navigate('/menu')} />
      <div className="mx-auto max-w-xl space-y-4">
        <p className="text-sm text-muted">{t('Play a full game against bots on this device. Great for learning the roles before playing with friends.')}</p>
        <Panel title="Table">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex -space-x-2">
              <Avatar index={prefs.avatar} photo={prefs.photo} frame={prefs.frame && (prefs.levels?.[prefs.frame] ?? 1) > 1 ? `${prefs.frame}@${prefs.levels![prefs.frame]}` : prefs.frame} size={40} />
              {Array.from({ length: Math.min(bots, 8) }, (_, i) => (
                <motion.div key={i} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.04 }}>
                  <Avatar index={(prefs.avatar + 3 + i * 5) % 24} size={40} />
                </motion.div>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm"><span className="text-muted">{t('Bots')}</span><Stepper value={bots} min={4} max={14} onChange={changeBots} /></div>
          </div>
          <p className="mt-2 text-[12px] text-muted">{t('{n} players in total, including you.', { n: total })}</p>
        </Panel>
        <Panel title="Roles">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" onClick={() => pickPreset(p.id)} className={`border p-2.5 text-left ${preset === p.id ? 'border-accent bg-accent/10' : 'border-line/60 bg-ink/40'}`}>
                <div className="text-[12px] font-bold uppercase tracking-wider">{t(p.name)}</div>
                <div className="text-[11px] leading-snug text-muted">{t(p.description)}</div>
              </button>
            ))}
            <button type="button" onClick={() => { setPreset('custom'); setAdvanced(true); }} className={`border p-2.5 text-left ${preset === 'custom' ? 'border-accent bg-accent/10' : 'border-line/60 bg-ink/40'}`}>
              <div className="text-[12px] font-bold uppercase tracking-wider">{t('Custom')}</div>
              <div className="text-[11px] leading-snug text-muted">{t('Pick every role and rule yourself.')}</div>
            </button>
          </div>
        </Panel>
        <Panel title="Your role">
          <p className="mb-2 text-[12px] text-muted">{t('Want to practise a particular role? Pick it here. The bots get the rest.')}</p>
          <div className="flex flex-wrap gap-1.5">
            {(['random', ...available] as const).map((id) => (
              <button key={id} type="button" onClick={() => setMyRole(id)} className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[12px] font-bold uppercase tracking-wider ${role === id ? 'border-accent bg-accent/10 text-fg' : 'border-line text-muted'}`} style={id !== 'random' && role === id ? { borderColor: ROLES[id].color } : undefined}>
                <Icon name={id} size={13} /> {t(id === 'random' ? 'Random' : ROLES[id].name)}
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="All settings" right={<button type="button" onClick={() => setAdvanced(!advanced)} className="text-[11px] font-bold uppercase tracking-wider text-accent">{advanced ? t('Hide') : t('Show')}</button>}>
          {advanced ? (
            <SettingsForm settings={settings} playerCount={total} mode="local" onChange={(p) => { setPreset('custom'); setSettings((s) => ({ ...s, ...p })); }} />
          ) : (
            <p className="text-[12px] text-muted">{t('Roles, special roles, realistic mode, map, timers and rules: the same options as a real game.')}</p>
          )}
        </Panel>
        {error && <p className="text-sm text-accent">{t(error)}</p>}
        <Button size="lg" className="w-full" disabled={!!error} onClick={start}><Icon name="bolt" size={16} /> {t('Start practice')}</Button>
      </div>
    </Page>
  );
}
