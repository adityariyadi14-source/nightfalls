import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { ChatMessage } from '../../engine';
import { t } from '../lib/i18n';
import { sfx } from '../lib/audio';

/* ============================================================ the chat, tucked away
 * In a game the chat no longer takes a column of its own. It waits as a round bubble in the corner with
 * the number of unread messages; a new message peeks out next to it for a moment. Tap the bubble and the
 * chat opens over the game (a sheet from the bottom on phones, a panel in the corner on wider screens);
 * tap outside, the ✕ or Esc to tuck it away again. What was read is remembered per channel, so moving
 * from the discussion to the vote does not bring old messages back as unread. */

const seen: Record<string, number> = {};
const TONE: Record<string, string> = { public: 'rgb(var(--c-accent))', mafia: '#c8303a', dead: '#71717a', lovers: '#ec4899' };

export function ChatDock({ title, messages, channel, meId, slot = 0, children }: { title: string; messages: ChatMessage[]; channel: string; meId?: string | null; slot?: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // several chats at night (the Mafia den and a lover's whisper): their bubbles stack, and opening one closes the others
  const me = `${channel}:${title}`;
  useEffect(() => {
    const f = (e: Event) => { if ((e as CustomEvent<string>).detail !== me) setOpen(false); };
    window.addEventListener('nf-chatdock', f);
    return () => window.removeEventListener('nf-chatdock', f);
  }, [me]);
  useEffect(() => { if (open) window.dispatchEvent(new CustomEvent('nf-chatdock', { detail: me })); }, [open, me]);
  const list = messages.filter((m) => m.channel === channel && m.from !== 'system');
  if ((seen[channel] ?? 0) > list.length) seen[channel] = 0; // a new game
  const [read, setRead] = useState(seen[channel] ?? list.length);
  const unread = open ? 0 : Math.max(0, list.length - read);
  const [peek, setPeek] = useState<ChatMessage | null>(null);
  const last = list[list.length - 1];
  const first = useRef(true);
  // a new message from someone else peeks out of the bubble while the chat is closed
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (open || !last || last.from === meId) return;
    setPeek(last);
    sfx.hover();
    const id = setTimeout(() => setPeek(null), 3500);
    return () => clearTimeout(id);
  }, [list.length]);
  useEffect(() => { if (open) { seen[channel] = list.length; setRead(list.length); } }, [open, list.length, channel]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const tone = TONE[channel] ?? TONE.public;
  const toggle = () => { sfx.click(); setPeek(null); setOpen((o) => !o); };
  // on <body>: a screen transition's transform would otherwise pin "fixed" to the game column, not the screen
  return createPortal(
    <>
      {/* the bubble */}
      <div className="fixed z-[45] flex items-end gap-2" style={{ right: 'max(16px, env(safe-area-inset-right))', bottom: `calc(max(16px, env(safe-area-inset-bottom)) + ${84 + slot * 68}px)` }}>
        <AnimatePresence>
          {peek && !open && (
            <motion.button type="button" onClick={toggle} key={peek.id} data-chat-peek className="mb-2 max-w-[min(16rem,60vw)] rounded-[16px] rounded-br-[4px] border border-white/10 bg-ink/95 px-3 py-2 text-left shadow-[0_10px_30px_-10px_#000]"
              initial={{ opacity: 0, x: 12, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 12, scale: 0.9 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }}>
              <span className="block truncate text-[11px] font-bold" style={{ color: tone }}>{peek.name}</span>
              <span className="line-clamp-2 block text-[13px] leading-snug text-fg">{peek.text}</span>
            </motion.button>
          )}
        </AnimatePresence>
        <motion.button type="button" data-chat-bubble={channel} aria-label={title} aria-expanded={open} onClick={toggle} whileTap={{ scale: 0.92 }}
          className="relative flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_10px_28px_-8px_rgba(0,0,0,0.9)]"
          style={{ background: open ? '#2a2a2e' : tone, boxShadow: `0 10px 28px -8px rgba(0,0,0,0.9), 0 0 0 2px rgba(255,255,255,0.12)` }}>
          {open ? <span className="text-[20px] leading-none">✕</span> : (
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>
          )}
          {unread > 0 && !open && (
            <motion.span key={unread} data-chat-unread initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-[12px] font-bold tabular-nums text-black shadow">{unread > 99 ? '99+' : unread}</motion.span>
          )}
        </motion.button>
      </div>

      {/* the open chat */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-[46] bg-black/40 md:bg-black/20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div data-chat-panel role="dialog" aria-label={title}
              className="fixed inset-x-0 bottom-0 z-[47] flex h-[72dvh] flex-col overflow-hidden rounded-t-[20px] border border-white/10 bg-ink shadow-[0_-20px_60px_-20px_#000] md:inset-x-auto md:bottom-[calc(max(16px,env(safe-area-inset-bottom))+84px)] md:right-[max(16px,env(safe-area-inset-right))] md:h-[min(36rem,72dvh)] md:w-[24rem] md:rounded-[20px]"
              initial={{ y: 40, opacity: 0, scale: 0.97 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 40, opacity: 0, scale: 0.97 }} transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              style={{ transformOrigin: '100% 100%', paddingBottom: 'env(safe-area-inset-bottom)' }}>
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <span className="flex items-center gap-2 font-mono text-[12px] font-bold uppercase tracking-[0.25em] text-fg"><span className="h-2 w-2 rounded-full" style={{ background: tone }} />{title}</span>
                <button type="button" data-chat-close onClick={() => { sfx.click(); setOpen(false); }} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[14px]" aria-label={t('Close')}>✕</button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col px-3 pb-3 pt-2">{children}</div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}
