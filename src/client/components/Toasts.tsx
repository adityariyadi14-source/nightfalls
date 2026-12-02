import { AnimatePresence, motion } from 'framer-motion';
import { t } from '../lib/i18n';
import { useToasts } from '../lib/toast';
import { IOS, SPRING } from './ios';

export function Toasts() {
  const toasts = useToasts();
  return (
    <div className="pointer-events-none fixed left-1/2 top-[max(10px,env(safe-area-inset-top))] z-[70] flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col items-center gap-2">
      <AnimatePresence>
        {toasts.map((x) => (
          <motion.div
            key={x.id}
            layout
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.92 }}
            transition={SPRING}
            className="flex max-w-full items-center gap-2.5 rounded-full py-2.5 pl-3.5 pr-4 text-[15px] font-medium leading-5 tracking-[-0.01em]"
            style={{ fontFamily: IOS.font, color: '#fff', background: 'rgba(28,28,30,0.86)', backdropFilter: 'saturate(180%) blur(24px)', WebkitBackdropFilter: 'saturate(180%) blur(24px)', boxShadow: '0 0 0 0.5px rgba(255,255,255,0.1) inset, 0 10px 30px -10px rgba(0,0,0,0.7)' }}
          >
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: x.kind === 'error' ? '#ff453a' : x.kind === 'success' ? '#30d158' : x.kind === 'warn' ? '#ff9f0a' : '#0a84ff' }} />
            <span className="min-w-0">{t(x.text)}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
