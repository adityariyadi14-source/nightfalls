import { setPrefs } from '../lib/prefs';
import { useSaverLevel, type SaverLevel } from '../lib/motion';
import { t } from '../lib/i18n';
import { sfx } from '../lib/audio';

/** The battery saver, in six steps from Off to Max (what each one does: lib/motion.ts). */
export const SAVER_STEPS: { name: string; what: string }[] = [
  { name: 'Off', what: 'Everything moves at full quality.' },
  { name: 'Low', what: 'Menus rest after 10 s without a touch; tiny skins hold still.' },
  { name: 'Gentle', what: 'Small skins hold still, no blur; menus rest after 6 s.' },
  { name: 'Balanced', what: 'Only big skins move; no blur and no background music.' },
  { name: 'High', what: 'Every skin holds still; snow, rain and other looping effects stop.' },
  { name: 'Max', what: 'Nothing moves on its own; wishes show their result at once.' },
];

/** Six steps in a row; the colours come from the screen it sits on. */
export function SaverLevels({ accent = '#d9a21b', text = '#f3ece0', sub = '#c9bfae', track = 'rgba(255,255,255,0.08)', title = true }: { accent?: string; text?: string; sub?: string; track?: string; title?: boolean }) {
  const level = useSaverLevel();
  const pick = (v: SaverLevel) => { sfx.select(); setPrefs({ saverLevel: v, saver: undefined, autoLite: false }); };
  return (
    <div data-saver-levels className="w-full">
      {title && (
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <span className="text-[15px] font-bold" style={{ color: text }}>{t('Battery saver')}</span>
          <span className="text-[13px] font-semibold" style={{ color: level ? accent : sub }}>{t(SAVER_STEPS[level].name)}</span>
        </div>
      )}
      <div className="grid grid-cols-6 gap-1 rounded-[10px] p-1" style={{ background: track }} role="radiogroup" aria-label={t('Battery saver')}>
        {SAVER_STEPS.map((st, i) => (
          <button key={i} type="button" role="radio" aria-checked={level === i} data-saver={i} onClick={() => pick(i as SaverLevel)}
            className="flex min-w-0 flex-col items-center gap-1 rounded-[8px] px-0 py-1.5 text-[10px] font-semibold leading-none tracking-tight transition-colors"
            style={{ background: level === i ? accent : 'transparent', color: level === i ? '#111' : sub }}>
            {/* a battery that fills up the harder it saves */}
            <span className="relative block h-[9px] w-[18px] rounded-[2px] border" style={{ borderColor: level === i ? '#111' : sub }}>
              <span className="absolute inset-y-[1px] left-[1px] rounded-[1px]" style={{ width: `${(i / 5) * 13}px`, background: level === i ? '#111' : sub }} />
            </span>
            <span className="w-full overflow-hidden whitespace-nowrap text-center">{t(st.name)}</span>
          </button>
        ))}
      </div>
      <div className="mt-1.5 text-[12px] leading-snug" style={{ color: sub }}>{t(SAVER_STEPS[level].what)}</div>
    </div>
  );
}
