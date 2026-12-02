import { useState } from 'react';
import { motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { SpyMark, Stamp } from './kit';

/** Mr. White's calling card is the spy himself. */
export const MrWhiteMark = ({ size = 64 }: { size?: number }) => <SpyMark size={size} />;

/**
 * Your secret word as a case file: a manila folder stamped TOP SECRET until you tap it,
 * then it flips to the typed page inside. Tap again to close it before passing the phone.
 */
export function WordFlipCard({ word, blank, onFlip, startOpen = false }: { word: string | null; blank: boolean; onFlip?: (open: boolean) => void; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const flip = () => {
    const next = !open;
    setOpen(next);
    onFlip?.(next);
    next ? sfx.whoosh() : sfx.click();
  };
  return (
    <div className="mx-auto w-[min(16.5rem,76vw)]" style={{ perspective: 1100 }}>
      <motion.button
        type="button"
        onClick={flip}
        aria-label={open ? t('Hide the card') : t('Flip the card')}
        className="relative block aspect-[5/7] w-full"
        style={{ transformStyle: 'preserve-3d' }}
        initial={{ rotateY: startOpen ? 180 : 0, rotate: -3, y: 40, opacity: 0 }}
        animate={{ rotateY: open ? 180 : 0, rotate: open ? 0 : -3, y: 0, opacity: 1 }}
        transition={{ rotateY: { type: 'spring', stiffness: 150, damping: 17 }, rotate: { duration: 0.4 }, y: { type: 'spring', stiffness: 220, damping: 20 }, opacity: { duration: 0.25 } }}
        whileTap={{ scale: 0.97 }}
      >
        {/* back: a manila case folder */}
        <div className="absolute inset-0 rounded-[4px] shadow-[0_24px_40px_-14px_rgba(0,0,0,0.9)]" style={{ backfaceVisibility: 'hidden', background: 'linear-gradient(170deg, #d9b97c 0%, #c9a563 60%, #b89254 100%)' }}>
          <div className="absolute -top-4 left-4 h-6 w-24 rounded-t-[6px]" style={{ background: '#d9b97c' }} />
          <span className="absolute -top-[9px] right-6 h-[18px] w-[18px] rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a80 0 18%, #e0241b 40%, #8e0f0b 100%)', boxShadow: '0 3px 5px rgba(0,0,0,0.6)' }} />
          <div className="absolute left-4 right-4 top-5 flex justify-between text-[11px] uppercase tracking-[0.15em] text-[#3b2a12]">
            <span>{t('Case file')}</span><span>№ 0{(word?.length ?? 7) * 13}</span>
          </div>
          <div className="absolute inset-x-5 top-12 border-t border-[#3b2a12]/30" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <SpyMark size={96} ring="#f4f0e7" />
            <Stamp rotate={-10} className="!text-[22px]">Top secret</Stamp>
            <span className="text-[13px] uppercase tracking-[0.2em] text-[#3b2a12]">{t('tap to open')}</span>
          </div>
        </div>
        {/* face: the typed page inside */}
        <div
          className="absolute inset-0 overflow-hidden rounded-[3px] shadow-[0_24px_40px_-14px_rgba(0,0,0,0.9)]"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', background: 'linear-gradient(180deg, #f6f2e9, #ece5d5)' }}
        >
          <div className="absolute right-6 top-[-6px] h-10 w-4 rounded-full border-[3px] border-[#9aa0a6]" />
          <div className="absolute left-4 right-4 top-4 text-[11px] uppercase tracking-[0.18em] text-[#1c1816]/60">{t('Classified · eyes only')}</div>
          <div className="absolute inset-x-4 top-9 border-t-2 border-[#1c1816]" />
          {blank ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
              <SpyMark size={92} ring="#1c1816" ink="#f4f0e7" />
              <div className="mt-3 font-['Anton'] text-[34px] uppercase leading-none text-[#1c1816]">Mr. White</div>
              <div className="mt-1 text-[26px] tracking-[0.3em] text-[#1c1816]">█████</div>
              <div className="mt-3 text-[12px] leading-snug text-[#1c1816]/70">{t('No word for you. Listen, blend in, bluff.')}</div>
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
              <div className="text-[12px] uppercase tracking-[0.2em] text-[#1c1816]/60">{t('Your code word')}</div>
              <div className="mt-2 break-words font-['Anton'] text-[clamp(2.4rem,11vw,3.3rem)] uppercase leading-[0.95] text-[#1c1816]">{word}</div>
              <div className="mt-3 h-[2px] w-24 bg-[#d01f1f]" />
              <div className="mt-3 text-[12px] leading-snug text-[#1c1816]/65">{t('Remember it. Do not say it out loud.')}</div>
            </div>
          )}
          <div className="absolute bottom-4 right-4"><Stamp rotate={-14} className="!text-[13px]">{t('Confidential')}</Stamp></div>
        </div>
      </motion.button>
      <p className="on-felt-muted mt-4 text-center text-[13px]">{open ? t('Tap the card again to hide it.') : t('Make sure nobody is looking.')}</p>
    </div>
  );
}
