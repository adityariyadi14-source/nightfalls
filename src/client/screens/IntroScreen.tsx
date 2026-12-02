import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { RoleId } from '../../engine';
import { CORE_ROLES, ROLES, ROLE_ORDER, TEAM_LABEL } from '../../engine';
import { Button, Page, TopBar } from '../components/ui';
import { Icon, RoleIcon } from '../components/Icon';
import { RoleGuideCard } from '../components/RoleGuide';
import { basics } from '../lib/roleGuide';
import { setPrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { ROOMS_AVAILABLE, P2P_MODE } from '../lib/env';

function RolePicker({ roles }: { roles: RoleId[] }) {
  const [open, setOpen] = useState<RoleId | null>(null);
  return (
    <div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {roles.map((r) => {
          const d = ROLES[r];
          const on = open === r;
          return (
            <button key={r} type="button" onClick={() => { sfx.click(); setOpen(on ? null : r); }} className={`flex min-w-0 items-center gap-2 border px-2 py-2 text-left ${on ? 'bg-panel' : 'bg-ink/40 hover:bg-panel'}`} style={{ borderColor: on ? d.color : d.color + '44' }}>
              <span style={{ color: d.color }}><RoleIcon role={r} size={18} /></span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-bold uppercase tracking-wider" style={{ color: d.color }}>{t(d.name)}</span>
                <span className="block truncate text-[10px] uppercase tracking-wider text-muted">{t(TEAM_LABEL[d.team])}</span>
              </span>
            </button>
          );
        })}
      </div>
      {open && <motion.div key={open} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2"><RoleGuideCard role={open} /></motion.div>}
    </div>
  );
}

export function IntroScreen() {
  const [i, setI] = useState(0);
  const b = basics();
  const finish = () => {
    setPrefs({ introSeen: true });
    sfx.click();
    navigate('/menu');
  };
  const slides: { title: string; body: React.ReactNode }[] = [
    {
      title: b[0][0],
      body: (
        <div className="space-y-4">
          <p className="text-[15px] leading-relaxed text-fg/90">{b[0][1]}</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            {(['town', 'mafia', 'neutral'] as const).map((team) => {
              const r = team === 'town' ? 'citizen' : team === 'mafia' ? 'mafia' : 'jester';
              return (
                <div key={team} className="border border-line/60 bg-ink/40 px-2 py-3">
                  <div className="flex justify-center" style={{ color: ROLES[r].color }}><RoleIcon role={r} size={30} /></div>
                  <div className="mt-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: ROLES[r].color }}>{t(TEAM_LABEL[team])}</div>
                </div>
              );
            })}
          </div>
        </div>
      )
    },
    {
      title: t('One day in Nightfall'),
      body: (
        <ol className="space-y-3">
          {b.slice(1, 4).map(([h, x], k) => (
            <li key={h} className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-accent/60 text-accent"><Icon name={['sun', 'moon', 'vote'][k]} size={16} /></span>
              <div><div className="font-bold uppercase tracking-wider">{h}</div><div className="text-[14px] text-fg/80">{x}</div></div>
            </li>
          ))}
        </ol>
      )
    },
    {
      title: b[4][0],
      body: (
        <div className="space-y-3 text-[14px] text-fg/90">
          <p>{b[4][1]}</p>
          <ul className="space-y-1.5 text-[13px] text-muted">
            <li><strong className="text-fg">{t('Jester')}</strong> {t('wins if voted out by the town (the game continues).')}</li>
            <li><strong className="text-fg">{t('Survivor')}</strong> {t('wins if alive at the end, alongside the winning team.')}</li>
            <li><strong className="text-fg">{t('Gambler')}</strong> {t('wins if alive at the end with one correct guess.')}</li>
          </ul>
          <p className="border-l-2 border-accent pl-3 text-[13px]">{t('Dead players stay in the room as ghosts: they can watch, but must keep the secrets.')}</p>
        </div>
      )
    },
    {
      title: t('Core roles'),
      body: (
        <div className="space-y-2">
          <p className="text-[13px] text-muted">{t('These are in almost every game. Auto-balance adds them for you. Tap one to learn it.')}</p>
          <RolePicker roles={[...CORE_ROLES, 'citizen'].filter((r, k, a) => a.indexOf(r) === k) as RoleId[]} />
        </div>
      )
    },
    {
      title: t('Special roles'),
      body: (
        <div className="space-y-2">
          <p className="text-[13px] text-muted">{t('The host adds these by hand to spice up a game. Tap one to learn it.')}</p>
          <RolePicker roles={ROLE_ORDER.filter((r) => !CORE_ROLES.includes(r) && r !== 'citizen')} />
        </div>
      )
    },
    {
      title: t('Playing together'),
      body: (
        <div className="space-y-3 text-[14px]">
          {ROOMS_AVAILABLE && (
            <div className="border border-line/60 bg-ink/40 p-3">
              <div className="mb-1 flex items-center gap-2 font-bold uppercase tracking-wider text-accent"><Icon name="globe" size={14} /> {t('Far apart: a room')}</div>
              <ol className="list-decimal space-y-1 pl-5 text-[13px] text-fg/85">
                <li>{t('One person taps Create room and shares the 5-letter code.')}</li>
                <li>{t('Everyone else taps Join room and types the code, from anywhere.')}</li>
                {P2P_MODE && <li>{t('The host keeps the game open and the screen on until the end: the room lives on the host’s phone.')}</li>}
                <li>{t('Talk on a voice or video call while you play. It is much more fun.')}</li>
              </ol>
            </div>
          )}
          <div className="border border-line/60 bg-ink/40 p-3">
            <div className="mb-1 flex items-center gap-2 font-bold uppercase tracking-wider text-accent2"><Icon name="device" size={14} /> {t('Same table: pass & play')}</div>
            <p className="text-[13px] text-fg/85">{t('One phone, passed around. Everyone looks only at their own turn. No internet needed.')}</p>
          </div>
        </div>
      )
    }
  ];
  const last = i === slides.length - 1;
  const go = (d: number) => { sfx.click(); setI((x) => Math.max(0, Math.min(slides.length - 1, x + d))); };
  return (
    <Page>
      <TopBar title="How to play" onBack={() => navigate('/menu')} right={<button className="text-[11px] uppercase tracking-[0.2em] text-muted hover:text-fg" onClick={finish}>{t('Skip')}</button>} />
      <div className="mx-auto flex max-w-xl flex-col">
        <div className="mb-4 flex gap-1">
          {slides.map((_, k) => (
            <button key={k} aria-label={`${k + 1}`} onClick={() => setI(k)} className={`h-1 flex-1 ${k <= i ? 'bg-accent' : 'bg-line/60'}`} />
          ))}
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.section key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }} className="min-h-[24rem]">
            <div className="mb-1 font-mono text-[11px] text-muted">{String(i + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</div>
            <h2 className="title mb-4 text-4xl sm:text-5xl">{slides[i].title}</h2>
            {slides[i].body}
          </motion.section>
        </AnimatePresence>
        <div className="sticky bottom-0 mt-6 flex gap-2 bg-gradient-to-t from-ink via-ink/95 to-transparent pb-3 pt-4">
          <Button variant="ghost" size="lg" className="flex-1" disabled={i === 0} onClick={() => go(-1)}>{t('Back')}</Button>
          {last ? (
            <Button size="lg" className="flex-[2]" onClick={finish}>{t('Let’s play')}</Button>
          ) : (
            <Button size="lg" className="flex-[2]" onClick={() => go(1)}>{t('Next')}</Button>
          )}
        </div>
        <button className="mb-6 text-center text-[11px] uppercase tracking-[0.2em] text-muted underline-offset-4 hover:underline" onClick={() => navigate('/rules')}>{t('Full rules & random events')}</button>
      </div>
    </Page>
  );
}
