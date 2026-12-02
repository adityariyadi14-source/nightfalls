import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Group, IOS, Row, Toggle } from './ios';
import { installApp, notifySupported, setReminders, testReminder, usePwa } from '../lib/pwa';
import { usePrefs } from '../lib/prefs';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* Install to the home screen and the daily reminder: a group for the menu, a card for the event screens,
 * and the steps for iPhone (Safari has no install button of its own). */

export function useInstall() {
  const pwa = usePwa();
  const [iosSteps, setIosSteps] = useState(false);
  const install = async () => {
    sfx.click();
    const r = await installApp();
    if (r === 'ios') setIosSteps(true);
    else if (r === 'unavailable') toast(t('Open the browser menu and choose “Install app” or “Add to Home screen”.'), 'info');
    else if (r === 'accepted') toast(t('Nightfalls is on your home screen!'), 'success');
  };
  return { pwa, install, iosSteps, closeIos: () => setIosSteps(false) };
}

export async function toggleReminders(on: boolean) {
  const r = await setReminders(on);
  if (r === 'denied') toast(t('Notifications are blocked. Allow them for this site in the browser settings.'), 'warn');
  else if (r === 'unsupported') toast(t('This browser cannot show reminders. Install the app first, or try Chrome.'), 'warn');
  else if (r === 'on') { toast(t('Daily reminder on. We will nudge you once a day.'), 'success'); void testReminder(); }
}

export function AppGroup() {
  const prefs = usePrefs();
  const { pwa, install, iosSteps, closeIos } = useInstall();
  return (
    <>
      <Group header={t('App')} footer={t('Reminders come once a day when there is something waiting, like an advent door. Some browsers only send them for the installed app.')}>
        {!pwa.standalone && <Row icon="📲" iconBg="#30d158" title={t('Install Nightfalls')} subtitle={t('An icon on your home screen, full screen, works offline')} onClick={() => void install()} />}
        <Row title={t('Daily reminder')} chevron={false}><Toggle label={t('Daily reminder')} on={!!prefs.reminders} onChange={(v) => void toggleReminders(v)} /></Row>
        {prefs.reminders && notifySupported() && <Row icon="🔔" iconBg="#ff9f0a" title={t('Send a test reminder')} onClick={() => { void testReminder(); }} />}
      </Group>
      <IosSteps open={iosSteps} onClose={closeIos} />
    </>
  );
}

/** A card for the event screens: install and turn on reminders so no door is missed. */
export function ReminderCard() {
  const prefs = usePrefs();
  const { pwa, install, iosSteps, closeIos } = useInstall();
  if (pwa.standalone && prefs.reminders) return null;
  return (
    <section data-reminder-card className="mt-5 flex items-center gap-3 rounded-[16px] border border-white/15 bg-black/35 p-3">
      <span className="text-[30px]">🔔</span>
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-bold">{t('Never miss a door')}</div>
        <div className="text-[12px] text-white/65">{t('Install Nightfalls and turn on the daily reminder.')}</div>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5">
        {!pwa.standalone && <button type="button" onClick={() => void install()} className="rounded-full bg-[#30d158] px-3 py-1.5 text-[12px] font-bold text-black">📲 {t('Install')}</button>}
        {!prefs.reminders && <button type="button" data-remind-on onClick={() => void toggleReminders(true)} className="rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-bold">🔔 {t('Remind me')}</button>}
      </div>
      <IosSteps open={iosSteps} onClose={closeIos} />
    </section>
  );
}

function IosSteps({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="ios fixed inset-0 z-[95] flex items-end justify-center bg-black/60 sm:items-center" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="m-3 w-full max-w-sm rounded-[18px] p-5" style={{ background: '#1c1c1e' }} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} onClick={(e) => e.stopPropagation()}>
            <div className="text-center text-[17px] font-semibold">{t('Install on iPhone')}</div>
            <ol className="mt-4 space-y-3 text-[15px]">
              <li className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10">1</span>{t('Open nightfalls.my.id in Safari')}</li>
              <li className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10">2</span><span>{t('Tap Share')} <svg className="inline" width="16" height="18" viewBox="0 0 16 18" aria-hidden><path d="M8 1v11M4 5l4-4 4 4M2 9v7h12V9" fill="none" stroke="#0a84ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span></li>
              <li className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10">3</span>{t('Choose “Add to Home Screen”')}</li>
            </ol>
            <p className="mt-4 text-[13px]" style={{ color: IOS.label2 }}>{t('On iPhone the app works from the Home Screen, but Safari does not allow daily reminders yet.')}</p>
            <button type="button" onClick={onClose} className="mt-4 h-11 w-full rounded-[12px] text-[17px] font-semibold" style={{ background: IOS.blue }}>{t('OK')}</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
