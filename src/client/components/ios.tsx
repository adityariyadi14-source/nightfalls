/* ============================================================ iOS kit
 * One set of measurements for every new screen, taken from Apple's Human Interface Guidelines:
 * 8-point grid, 16 px side margins (20 on wide screens), 44 px minimum touch targets,
 * Large Title 34/41 bold, Headline 17/22 semibold, Body 17/22, Subheadline 15/20,
 * Footnote 13/18, Caption 12/16. Inset grouped lists with 10 px corners and hairline separators
 * that start where the text starts. Materials are translucent with a saturated blur. */
import { motion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';
import { sfx } from '../lib/audio';
import { navigate } from '../lib/router';
import { t } from '../lib/i18n';

export const IOS = {
  font: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
  display: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
  rounded: "ui-rounded, 'SF Pro Rounded', -apple-system, 'Inter', sans-serif",
  label: 'rgba(255,255,255,1)',
  label2: 'rgba(235,235,245,0.6)',
  label3: 'rgba(235,235,245,0.3)',
  fill: 'rgba(118,118,128,0.24)',
  fill2: 'rgba(118,118,128,0.16)',
  cell: 'rgba(28,28,30,0.72)',
  sep: 'rgba(84,84,88,0.6)',
  blue: '#0a84ff',
  material: 'rgba(22,22,26,0.62)'
};
/** spring used for every press and appearance, so motion feels like one system */
export const SPRING = { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.8 };

/** Page shell: 16 px gutters, 20 on tablets, a 680 px reading column unless `wide`. */
export function IosPage({ children, wide, className = '', style }: { children: ReactNode; wide?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <div className={`ios relative min-h-full ${className}`} style={{ fontFamily: IOS.font, color: IOS.label, ...style }}>
      <div className={`relative mx-auto px-4 pb-[max(32px,env(safe-area-inset-bottom))] sm:px-5 ${wide ? 'max-w-[1040px]' : 'max-w-[680px]'}`}>{children}</div>
    </div>
  );
}

/** Navigation bar: 44 px tall, back chevron with its label in the tint colour, a centred inline title, optional trailing item. */
export function NavBar({ back, backLabel, title, right, tint = IOS.blue, onBack }: { back?: string; backLabel?: string; title?: ReactNode; right?: ReactNode; tint?: string; onBack?: () => void }) {
  return (
    <div className="sticky top-0 z-30 -mx-4 mb-2 px-2 pt-[env(safe-area-inset-top)] sm:-mx-5 sm:px-3">
      {/* the bar spans the whole window, so no lighter box shows on a wide screen. It is dark and frosted like iOS,
          so what scrolls under it never shows through the title and buttons */}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2" style={{ background: 'rgba(8,8,11,0.84)', WebkitBackdropFilter: 'blur(18px) saturate(1.4)', backdropFilter: 'blur(18px) saturate(1.4)', boxShadow: '0 0.5px 0 rgba(255,255,255,0.08)' }} />
      <div className="relative grid h-11 grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex">
          {(back || onBack) && (
            <button type="button" data-edge="left" onClick={() => { sfx.click(); onBack ? onBack() : navigate(back!); }} className="flex h-11 items-center gap-0.5 rounded-lg pl-1 pr-2 text-[17px] active:opacity-50" style={{ color: tint }} aria-label={backLabel ?? t('Back')}>
              <svg width="13" height="21" viewBox="0 0 13 21" aria-hidden><path d="M11 2 2.5 10.5 11 19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span className="ml-1.5 max-w-[9rem] truncate">{backLabel ?? t('Back')}</span>
            </button>
          )}
        </div>
        <div className="truncate px-2 text-center text-[17px] font-semibold tracking-[-0.02em]">{title}</div>
        <div className="flex justify-end pr-1"><div data-edge="right" className="flex">{right}</div></div>
      </div>
    </div>
  );
}

export function LargeTitle({ children, sub, className = '' }: { children: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={`pb-2 pt-1 ${className}`}>
      <h1 className="text-[34px] font-bold leading-[41px] tracking-[-0.025em]" style={{ fontFamily: IOS.display }}>{children}</h1>
      {sub && <p className="mt-1 text-[15px] leading-5" style={{ color: IOS.label2 }}>{sub}</p>}
    </div>
  );
}

/** Inset grouped section: header in footnote caps, 10 px corners, footer in footnote. */
export function Group({ header, footer, children, className = '' }: { header?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-[35px] first:mt-4 ${className}`}>
      {header && <div className="mb-[7px] px-4 text-[13px] uppercase leading-[18px] tracking-[0.02em]" style={{ color: IOS.label2 }}>{header}</div>}
      <div className="ios-group overflow-hidden rounded-[10px]" style={{ background: IOS.cell, backdropFilter: 'saturate(180%) blur(20px)', WebkitBackdropFilter: 'saturate(180%) blur(20px)' }}>{children}</div>
      {footer && <div className="mt-[7px] px-4 text-[13px] leading-[18px]" style={{ color: IOS.label2 }}>{footer}</div>}
    </section>
  );
}

/** A list row: 44 px minimum, 16 px insets, a 29 px rounded-square icon, hairline separator from the text edge. */
export function Row({ icon, iconBg, title, subtitle, value, onClick, chevron = !!onClick, children, tint, id }: { icon?: ReactNode; iconBg?: string; title: ReactNode; subtitle?: ReactNode; value?: ReactNode; onClick?: () => void; chevron?: boolean; children?: ReactNode; tint?: string; id?: string }) {
  const body = (
    <>
      {icon !== undefined && <span className="flex h-[29px] w-[29px] shrink-0 items-center justify-center rounded-[7px] text-[17px]" style={{ background: iconBg ?? IOS.fill }}>{icon}</span>}
      <span className="ios-row-text flex min-h-[44px] min-w-0 flex-1 items-center gap-3 py-[11px] pr-4">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] leading-[22px] tracking-[-0.02em]" style={{ color: tint }}>{title}</span>
          {subtitle && <span className="mt-0.5 block text-[15px] leading-5" style={{ color: IOS.label2 }}>{subtitle}</span>}
        </span>
        {value !== undefined && <span className="shrink-0 text-[17px] leading-[22px]" style={{ color: IOS.label2 }}>{value}</span>}
        {children}
        {chevron && <svg width="8" height="13" viewBox="0 0 8 13" className="shrink-0" aria-hidden><path d="m1.5 1.5 5 5-5 5" fill="none" stroke={IOS.label3} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </span>
    </>
  );
  const cls = 'ios-row flex w-full items-center gap-[14px] pl-4 text-left';
  return onClick ? <button type="button" id={id} onClick={() => { sfx.click(); onClick(); }} className={`${cls} active:bg-white/10`}>{body}</button> : <div id={id} className={cls}>{body}</div>;
}

/** Buttons: large (50 px, 14 px corners) for the main action, medium (34 px capsule) inline. */
export function IosButton({ children, onClick, kind = 'filled', size = 'large', tint = IOS.blue, ink = '#fff', disabled, className = '', submit, id }: { children: ReactNode; onClick?: () => void; kind?: 'filled' | 'tinted' | 'gray' | 'plain'; size?: 'large' | 'medium' | 'small'; tint?: string; ink?: string; disabled?: boolean; className?: string; submit?: boolean; id?: string }) {
  const dims = size === 'large' ? 'h-[50px] rounded-[14px] px-5 text-[17px]' : size === 'medium' ? 'h-[34px] rounded-full px-[14px] text-[15px]' : 'h-[28px] rounded-full px-3 text-[13px]';
  const look: CSSProperties = kind === 'filled' ? { background: tint, color: ink } : kind === 'tinted' ? { background: `color-mix(in srgb, ${tint} 22%, transparent)`, color: tint } : kind === 'gray' ? { background: IOS.fill, color: tint } : { color: tint };
  return (
    <motion.button id={id} type={submit ? 'submit' : 'button'} disabled={disabled} whileTap={disabled ? undefined : { scale: 0.97, opacity: 0.85 }} transition={SPRING} onClick={() => { if (disabled) return; sfx.click(); onClick?.(); }} className={`inline-flex items-center justify-center gap-2 font-semibold tracking-[-0.02em] disabled:opacity-35 ${dims} ${className}`} style={look}>
      {children}
    </motion.button>
  );
}

/** Segmented control: 32 px, 9 px outer corners, a raised thumb that slides between options. */
export function Segmented<T extends string | number>({ options, value, onChange, id }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; id: string }) {
  return (
    <div role="tablist" className="relative grid h-8 rounded-[9px] p-[2px]" style={{ background: IOS.fill, gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={String(o.value)} role="tab" aria-selected={on} type="button" onClick={() => { if (!on) { sfx.select(); onChange(o.value); } }} className="relative z-10 flex items-center justify-center rounded-[7px] text-[13px] font-medium tracking-[-0.01em]" style={{ color: IOS.label }}>
            {on && <motion.span layoutId={`seg-${id}`} transition={SPRING} className="absolute inset-0 rounded-[7px]" style={{ background: '#636366', boxShadow: '0 3px 8px rgba(0,0,0,0.12), 0 3px 1px rgba(0,0,0,0.04)' }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Round icon button (36 px) for nav bar trailing items. */
export function CircleButton({ children, onClick, label, tint = IOS.label }: { children: ReactNode; onClick: () => void; label: string; tint?: string }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.9 }} transition={SPRING} onClick={() => { sfx.click(); onClick(); }} aria-label={label} className="flex h-9 w-9 items-center justify-center rounded-full text-[15px] font-semibold" style={{ background: IOS.fill, color: tint }}>{children}</motion.button>
  );
}

/** A bottom sheet with a grabber, the way iOS presents a modal card. */
export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode }) {
  if (!open) return null;
  return (
    <motion.div className="ios fixed inset-0 z-50 flex items-end justify-center sm:items-center" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <motion.div className="relative w-full max-w-[540px] rounded-t-[14px] px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-2 sm:rounded-[14px] sm:p-5" style={{ background: 'rgba(28,28,30,0.96)', backdropFilter: 'blur(30px)' }} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SPRING} onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-[5px] w-9 rounded-full sm:hidden" style={{ background: IOS.label3 }} />
        {title && <div className="mb-3 text-center text-[17px] font-semibold">{title}</div>}
        {children}
      </motion.div>
    </motion.div>
  );
}

/** iOS switch: 51×31, green when on, the knob springs across. */
export function Toggle({ on, onChange, label, id }: { on: boolean; onChange: (v: boolean) => void; label: string; id?: string }) {
  return (
    <button id={id} type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => { sfx.select(); onChange(!on); }} className="relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200" style={{ background: on ? '#30d158' : 'rgba(120,120,128,0.32)' }}>
      <motion.span className="absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white" style={{ boxShadow: '0 3px 8px rgba(0,0,0,0.15), 0 3px 1px rgba(0,0,0,0.06)' }} animate={{ left: on ? 22 : 2 }} transition={SPRING} />
    </button>
  );
}
