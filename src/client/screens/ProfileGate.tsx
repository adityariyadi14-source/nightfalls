import { motion } from 'framer-motion';
import { Button, Page, TopBar } from '../components/ui';
import { ResidentCard } from '../components/ResidentCard';
import { setPrefs, usePrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/** First visit: set a name (and optionally a photo) before creating or joining a room. */
export function ProfileGate({ joining }: { joining?: string }) {
  const prefs = usePrefs();
  const ok = prefs.name.trim().length >= 1;
  return (
    <Page>
      <TopBar title="Who are you?" onBack={() => navigate('/menu')} />
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 max-w-lg text-sm text-muted">
        {joining
          ? t('Before you enter room {code}, fill in your resident card. Everyone at the table will see this name and photo.', { code: joining })
          : t('Before you open a room, fill in your resident card. Everyone at the table will see this name and photo.')}
      </motion.p>
      <div className="mx-auto max-w-md">
        <ResidentCard />
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={!ok}
          onClick={() => {
            sfx.stamp();
            setPrefs({ onboarded: true, name: prefs.name.trim() });
          }}
        >
          {joining ? t('Save & join') : t('Save & continue')}
        </Button>
      </div>
    </Page>
  );
}
