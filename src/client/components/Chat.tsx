import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../../engine';
import { t } from '../lib/i18n';
import { sfx } from '../lib/audio';

/* ============================================================ the chat
 * Bubbles: mine on the right in the channel's colour, everyone else on the left with a coloured initial and
 * their name over the first of a run of messages. Narrator lines sit in the middle. The input is 16 px so
 * iPhones and iPads do not zoom in when it is tapped. The list only jumps to the bottom when you are
 * already there; otherwise a "new messages" pill appears. */

const HUES = [4, 28, 48, 140, 170, 200, 220, 260, 290, 320];
const hue = (s: string) => HUES[[...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % HUES.length];
const CHANNEL_COLOR: Record<string, string> = { public: 'rgb(var(--c-accent))', mafia: '#c8303a', dead: '#71717a', lovers: '#ec4899' };

export function Chat({
  messages,
  channel,
  onSend,
  disabled,
  placeholder,
  meId,
  className = ''
}: {
  messages: ChatMessage[];
  channel: 'public' | 'mafia' | 'dead' | 'lovers';
  onSend: (text: string) => void;
  disabled?: string | false;
  placeholder?: string;
  meId?: string | null;
  className?: string;
}) {
  const [text, setText] = useState('');
  const [unseen, setUnseen] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const list = messages.filter((m) => m.channel === channel);
  const toBottom = (smooth = false) => { ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); setUnseen(0); };
  useEffect(() => {
    const last = list[list.length - 1];
    const mine = last?.from === meId;
    if (atBottom.current || mine) toBottom();
    else if (last) setUnseen((n) => n + 1);
    if (last && !mine && last.from !== 'system') sfx.hover();
  }, [list.length]);
  const submit = () => {
    const v = text.trim();
    if (!v || disabled) return;
    onSend(v);
    setText('');
    atBottom.current = true;
  };
  const tone = CHANNEL_COLOR[channel] ?? CHANNEL_COLOR.public;
  return (
    <div data-chat={channel} className={`relative flex h-full min-h-0 flex-col ${className}`}>
      <div ref={ref} onScroll={(e) => { const el = e.currentTarget; atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; if (atBottom.current) setUnseen(0); }} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-0.5 pb-1">
        {list.length === 0 && <p className="py-8 text-center text-[13px] text-muted">{t(channel === 'mafia' ? 'Whisper to your allies.' : channel === 'dead' ? 'The dead can speak freely here.' : channel === 'lovers' ? 'Only your lover can read this.' : 'Say something to the town.')}</p>}
        {list.map((m, i) => {
          if (m.from === 'system') return <div key={m.id} className="my-2 px-4 text-center text-[12px] italic leading-snug text-muted">{m.text}</div>;
          const mine = m.from === meId;
          const prev = list[i - 1];
          const first = !prev || prev.from !== m.from;
          const h = hue(m.from);
          return (
            <div key={m.id} className={`flex items-end gap-2 ${first ? 'mt-2.5' : 'mt-0.5'} ${mine ? 'justify-end' : 'justify-start'}`}>
              {!mine && (first
                ? <span className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white" style={{ background: `hsl(${h} 55% 42%)` }}>{m.name.slice(0, 1).toUpperCase()}</span>
                : <span className="w-7 shrink-0" />)}
              <div className={`max-w-[78%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                {first && !mine && <span className="mb-0.5 px-1 text-[11px] font-semibold" style={{ color: `hsl(${h} 70% 68%)` }}>{m.name}</span>}
                <span className={`whitespace-pre-wrap break-words px-3 py-1.5 text-[15px] leading-[1.35] ${mine ? 'rounded-[16px] rounded-br-[5px] text-white' : 'rounded-[16px] rounded-bl-[5px] bg-white/[0.08] text-fg'}`} style={mine ? { background: tone } : undefined}>{m.text}</span>
              </div>
            </div>
          );
        })}
      </div>
      {unseen > 0 && (
        <button type="button" onClick={() => toBottom(true)} className="absolute bottom-[68px] left-1/2 -translate-x-1/2 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-black shadow-lg">↓ {t('{n} new', { n: unseen })}</button>
      )}
      <form
        className="mt-2 flex items-center gap-2 rounded-full border border-white/10 bg-ink/70 p-1 pl-4"
        style={{ boxShadow: `inset 0 0 0 1px ${disabled ? 'transparent' : 'rgba(255,255,255,0.02)'}` }}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          data-chat-input
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!!disabled}
          maxLength={280}
          enterKeyHint="send"
          placeholder={t(disabled || placeholder || 'Message…')}
          className="min-w-0 flex-1 appearance-none !border-0 !bg-transparent py-2 text-[16px] !shadow-none !outline-none placeholder:text-muted/60 disabled:opacity-60"
        />
        <button type="submit" aria-label={t('Send')} disabled={!!disabled || !text.trim()} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition disabled:opacity-30" style={{ background: tone }}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M4 12l15-7-5 15-3-6z" fill="currentColor" /></svg>
        </button>
      </form>
    </div>
  );
}
