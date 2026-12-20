import type React from 'react';
import { motion } from 'framer-motion';
import { GamePickerRow } from './GamePicker';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ---------------------------------------------------------------- the room code, dressed for each game
 * Mafia: a black velvet card with a gold border and a wax seal. Undercover: a manila case tag pinned to the board.
 * Cold Case: an evidence label. Sketch Artist: a torn sketchbook page. The game switch sits beside it as one icon. */
export type CodeKind = 'mafia' | 'uc' | 'cc' | 'sk';
const CODE_LOOK: Record<CodeKind, { card: React.CSSProperties; label: string; ink: string; sub: string; tint: string; font: string; rot: number }> = {
  mafia: { card: { background: 'radial-gradient(80% 70% at 50% 0%, rgba(212,175,55,0.18), transparent 70%), linear-gradient(180deg, #1a0a0e, #0a0507)', boxShadow: '0 0 0 1.5px #d4af37, 0 0 0 5px #0a0507, 0 0 0 6px rgba(212,175,55,0.5), 0 18px 36px -14px rgba(0,0,0,0.9)', borderRadius: 10 }, label: '#d4af37', ink: '#f6e7c1', sub: 'rgba(246,231,193,0.75)', tint: '#d4af37', font: "'Anton', Impact, sans-serif", rot: 0 },
  uc: { card: { background: 'linear-gradient(180deg, #f2dca4, #e2c47e)', boxShadow: '0 14px 26px -12px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(90,60,20,0.25)', borderRadius: 3 }, label: '#8a1a14', ink: '#1c1816', sub: '#5a3a10', tint: '#d01f1f', font: "'Special Elite', 'Courier New', monospace", rot: -2 },
  cc: { card: { background: 'linear-gradient(180deg, #fbf6e8, #eadfc4)', boxShadow: '0 0 0 2px #1c1816, 0 0 0 5px #fbf6e8, 0 0 0 6.5px #c0392b, 0 16px 28px -12px rgba(0,0,0,0.85)', borderRadius: 4 }, label: '#c0392b', ink: '#1c1816', sub: '#4a3a2a', tint: '#c0392b', font: "'Special Elite', 'Courier New', monospace", rot: 1.5 },
  sk: { card: { background: 'repeating-linear-gradient(180deg, transparent 0 23px, rgba(90,140,200,0.28) 23px 24px), linear-gradient(180deg, #fffdf6, #f3ecd8)', boxShadow: '0 16px 28px -12px rgba(0,0,0,0.85)', borderRadius: 2 }, label: '#d0342c', ink: '#2a1f18', sub: '#5a4a3a', tint: '#ff8a3c', font: "'Permanent Marker', 'Comic Sans MS', cursive", rot: -1.5 },
};

export function CodeCard({ kind, code, onCopyCode, onCopyLink, onInvite, demo }: { kind: CodeKind; code: string; onCopyCode: () => void; onCopyLink: () => void; onInvite: () => void; demo?: boolean }) {
  const L = CODE_LOOK[kind];
  const btn = (k: string, icon: string, label: string, on: () => void) => (
    <button key={k} id={`lobby-${k}`} type="button" onClick={() => { sfx.click(); on(); }} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold"
      style={{ background: kind === 'mafia' ? 'rgba(212,175,55,0.14)' : 'rgba(0,0,0,0.07)', color: L.ink, boxShadow: `inset 0 0 0 1.2px ${kind === 'mafia' ? 'rgba(212,175,55,0.55)' : 'rgba(0,0,0,0.25)'}` }}>
      <span aria-hidden>{icon}</span>{label}
    </button>
  );
  return (
    <div className="relative mb-5 mt-1 flex items-start justify-center">
      <motion.div initial={{ y: -30, opacity: 0, rotate: L.rot * 3 }} animate={{ y: 0, opacity: 1, rotate: L.rot }} transition={{ type: 'spring', stiffness: 260, damping: 17 }}
        className="relative px-7 pb-4 pt-3 text-center" style={L.card}>
        {kind === 'uc' && <span aria-hidden className="absolute left-1/2 top-[-9px] h-[18px] w-[18px] -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 35% 35%, #ff6a5a, #a01010)', boxShadow: '0 3px 4px rgba(0,0,0,0.5)' }} />}
        {kind === 'uc' && <span aria-hidden className="absolute left-3 top-3 h-3 w-3 rounded-full" style={{ boxShadow: 'inset 0 0 0 2px rgba(90,60,20,0.55)' }} />}
        {kind === 'mafia' && <span aria-hidden className="absolute -right-3 -top-3 flex h-10 w-10 items-center justify-center rounded-full font-['Anton'] text-[15px]" style={{ background: 'radial-gradient(circle at 38% 32%, #e0303c, #7a0a14 70%)', color: '#ffd9c0', boxShadow: '0 4px 8px rgba(0,0,0,0.6), inset 0 0 0 3px rgba(0,0,0,0.18)' }}>N</span>}
        {kind === 'cc' && <span aria-hidden className="absolute -left-2 top-3 rotate-[-8deg] px-1.5 text-[10px] font-bold uppercase tracking-[0.12em]" style={{ background: '#c0392b', color: '#fbf6e8' }}>{t('Evidence')}</span>}
        <div className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: L.label }}>{t('Room code')}</div>
        <button type="button" data-room-code onClick={onCopyCode} aria-label={t('Copy code')} className="block w-full text-[44px] leading-[1.05] tracking-[0.16em]" style={{ color: L.ink, fontFamily: L.font }}>{code}</button>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {btn('copy-link', '🔗', t('Copy invite link'), onCopyLink)}
          <span data-invite-friends className="inline-flex">{btn('invite', '👥', t('Invite friends'), onInvite)}</span>
        </div>
      </motion.div>
      <div className="absolute right-0 top-0">{demo ? <span className="flex h-[58px] w-[58px] items-center justify-center rounded-[14px] bg-black/30 text-[22px]">{kind === 'uc' ? '🕵️' : '🔪'}</span> : <GamePickerRow tint={L.tint} square />}</div>
    </div>
  );
}
