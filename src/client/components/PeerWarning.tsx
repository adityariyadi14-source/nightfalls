import { Icon } from './Icon';
import { t } from '../lib/i18n';

/** Shown when the page was opened as a local file or preview, where peer rooms can't connect. */
export function PeerWarning() {
  return (
    <div className="flex items-start gap-3 border border-amber-400/60 bg-amber-400/5 p-3 text-[12px] leading-relaxed text-amber-100">
      <Icon name="globe" size={18} className="mt-0.5 shrink-0" />
      <span>{t('Playing across phones needs the website link (https://…) opened in Safari or Chrome. File previews and chat-app viewers block the connection. Pass & play still works here.')}</span>
    </div>
  );
}
