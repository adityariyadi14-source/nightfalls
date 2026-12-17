import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { redeemCode, type Redeemed } from '../lib/redeem';
import { itemById } from '../lib/cosmetics';
import { StardustIcon } from './Stardust';
import { GingerbreadIcon } from './Gingerbread';
import { MoonstoneIcon } from './Moonstone';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/** Type a code from the game's owner and get what it holds. */
export function RedeemBox() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [got, setGot] = useState<Redeemed | null>(null);
  const go = async () => {
    if (busy || !code.trim()) return;
    setBusy(true);
    const r = await redeemCode(code);
    setBusy(false);
    if (!r.ok) { sfx.error(); toast(t(r.error), 'warn', 5000); return; }
    sfx.success();
    setCode('');
    setGot(r.got);
  };
  return (
    <section data-redeem className="rounded-[16px] border border-white/15 bg-black/35 p-4">
      <div className="font-['Anton'] text-[20px] uppercase tracking-wide text-[#ffe08a]">🎟️ {t('Redeem a code')}</div>
      <div className="text-[12px] text-[#d8cbb0]">{t('Got a code from Nightfalls? Type it here. Each code works once.')}</div>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void go(); }}>
        <input data-redeem-input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={32} placeholder={t('CODE')} autoCapitalize="characters" autoCorrect="off" spellCheck={false} className="h-11 min-w-0 flex-1 rounded-[10px] border border-white/15 bg-black/40 px-3 font-mono text-[16px] tracking-[0.15em] text-white outline-none placeholder:text-white/30 focus:border-[#f2b134]" />
        <button type="submit" disabled={busy || !code.trim()} className="h-11 rounded-[10px] bg-gradient-to-b from-[#f2b134] to-[#b07410] px-4 font-['Anton'] text-[16px] uppercase tracking-wide text-[#2a1805] disabled:opacity-40">{busy ? '…' : t('Redeem')}</button>
      </form>
      <AnimatePresence>
        {got && (
          <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGot(null)}>
            <motion.div className="w-full max-w-xs rounded-[20px] border border-[#f2b134]/50 bg-[#1a120a] p-5 text-center text-white" initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} onClick={(e) => e.stopPropagation()}>
              <div className="text-[46px]">🎁</div>
              <div className="font-['Anton'] text-[24px] uppercase text-[#ffe08a]">{t('Code redeemed!')}</div>
              {got.label && <div className="mt-1 text-[13px] text-white/75">{got.label}</div>}
              <div className="mt-3 flex flex-wrap justify-center gap-2 text-[15px] font-bold">
                {!!got.stardust && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><StardustIcon size={16} />{got.stardust.toLocaleString('id-ID')}</span>}
                {!!got.moonstone && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><MoonstoneIcon size={16} />{got.moonstone.toLocaleString('id-ID')}</span>}
                {!!got.enh && <span className="rounded-full bg-white/10 px-3 py-1">✦ {got.enh}</span>}
                {!!got.std && <span className="rounded-full bg-white/10 px-3 py-1">✧ {got.std}</span>}
                {!!got.gingerbread && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><GingerbreadIcon size={16} />{got.gingerbread}</span>}
                {got.item && <span className="rounded-full bg-white/10 px-3 py-1">🖼️ {t(itemById(got.item)?.name ?? '')}</span>}
              </div>
              <button type="button" onClick={() => setGot(null)} className="mt-5 w-full rounded-[12px] bg-gradient-to-b from-[#f2b134] to-[#b07410] py-2.5 font-['Anton'] text-[16px] uppercase text-[#2a1805]">{t('Nice!')}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
