import { useState } from 'react';
import { validateUc } from '../../undercover/engine';
import type { UcSettings } from '../../undercover/engine';
import { UC_PACKS, wordList } from '../../undercover/words';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

function Count({ n, label, dark, onMinus, onPlus, disabled }: { n: number; label: string; dark?: boolean; onMinus: () => void; onPlus: () => void; disabled?: boolean }) {
  const btn = `flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-['Anton'] text-[26px] leading-none shadow-[0_4px_0_rgba(0,0,0,0.35)] active:translate-y-[2px] disabled:opacity-30 ${dark ? 'bg-[#1c1816] text-white' : 'bg-white text-[#1c1816]'}`;
  return (
    <div className="flex items-center justify-center gap-3">
      <button type="button" className={btn} disabled={disabled} onClick={() => { sfx.click(); onMinus(); }} aria-label={`- ${label}`}>−</button>
      <span className={`min-w-[11rem] rounded-full px-5 py-2 text-center font-['Anton'] text-[24px] uppercase tracking-wide shadow-[0_4px_0_rgba(0,0,0,0.3)] ${dark ? 'bg-[#1c1816] text-white' : 'bg-white text-[#1c1816]'}`}>{n} {label}</span>
      <button type="button" className={btn} disabled={disabled} onClick={() => { sfx.click(); onPlus(); }} aria-label={`+ ${label}`}>+</button>
    </div>
  );
}

/** Undercover setup, kept to the essentials: how many players, how many infiltrators, which words. */
export function UcSettingsForm({ settings, players, onChange, readOnly, onPlayers }: { settings: UcSettings; players: number; onChange: (p: Partial<UcSettings>) => void; readOnly?: boolean; onPlayers?: (n: number) => void }) {
  const [more, setMore] = useState(false);
  const err = validateUc(settings, players);
  const civ = Math.max(0, players - settings.undercovers - settings.blanks);
  const packs = UC_PACKS;
  const pack = packs.find((p) => p.id === (settings.pack ?? 'all')) ?? packs[0];
  return (
    <div className={`space-y-5 ${readOnly ? 'pointer-events-none opacity-80' : ''}`}>
      <div className="text-center">
        <div className="font-['Anton'] text-[44px] uppercase leading-none text-[#efe9df]">{t('Players: {n}', { n: players })}</div>
        {onPlayers && (
          <input type="range" min={3} max={20} value={players} onChange={(e) => onPlayers(Number(e.target.value))} className="mt-4 w-full accent-[#d01f1f]" aria-label={t('Players')} style={{ border: 'none' }} />
        )}
      </div>
      <div className="paper space-y-3 p-4">
        <div className="flex justify-center">
          <span className="rounded-full bg-[#4aa3f0] px-5 py-1.5 font-['Anton'] text-[24px] uppercase tracking-wide text-white shadow-[0_4px_0_rgba(0,0,0,0.3)]">{t('{n} Civilians', { n: civ })}</span>
        </div>
        <Count n={settings.undercovers} label="Undercover" dark onMinus={() => onChange({ undercovers: Math.max(0, settings.undercovers - 1) })} onPlus={() => onChange({ undercovers: Math.min(6, settings.undercovers + 1) })} />
        <Count n={settings.blanks} label="Mr. White" onMinus={() => onChange({ blanks: Math.max(0, settings.blanks - 1) })} onPlus={() => onChange({ blanks: Math.min(3, settings.blanks + 1) })} />
      </div>
      <div className="paper p-3">
        <div className="mb-2 text-center text-[12px] uppercase tracking-[0.15em] text-[#1c1816]/70">{t('Word language')}</div>
        <div className="grid grid-cols-2 gap-2">
          {(['id', 'en'] as const).map((l) => (
            <button key={l} type="button" onClick={() => { sfx.click(); onChange({ lang: l }); }} className={`rounded-full py-2 font-['Anton'] text-[18px] uppercase tracking-wide shadow-[0_3px_0_rgba(0,0,0,0.3)] ${settings.lang === l ? 'bg-[#d01f1f] text-white' : 'bg-white text-[#1c1816]'}`}>
              {l === 'id' ? '🇮🇩 Indonesia' : '🇬🇧 English'}
            </button>
          ))}
        </div>
        {settings.lang === 'id' && (
          <>
            <div className="mb-2 mt-3 text-center text-[12px] uppercase tracking-[0.15em] text-[#1c1816]/70">{t('Words')}</div>
            <div className="grid grid-cols-2 gap-2">
              {packs.map((p) => (
                <button key={p.id} type="button" onClick={() => { sfx.click(); onChange({ pack: p.id }); }} className={`rounded-[4px] px-2 py-1.5 text-left shadow-[0_2px_0_rgba(0,0,0,0.25)] ${pack.id === p.id ? 'bg-[#fff3a8] ring-2 ring-[#d01f1f]' : 'bg-white'}`}>
                  <div className="flex items-baseline justify-between font-['Anton'] text-[15px] uppercase text-[#1c1816]">{t(p.name)} <span className="font-mono text-[10px] opacity-50">{wordList('id', p.id).length}</span></div>
                  <div className="text-[11px] leading-tight text-[#1c1816]/60">{t(p.desc)}</div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="text-center">
        <button type="button" onClick={() => setMore(!more)} className="on-felt-muted text-[13px] underline underline-offset-4">{more ? t('Hide timers') : t('Timers')}</button>
      </div>
      {more && (
        <div className="paper grid grid-cols-3 gap-2 p-3 text-center">
          {([
            ['clueSeconds', 'Per clue', 15, 120, 5],
            ['discussSeconds', 'Discussion', 20, 600, 10],
            ['voteSeconds', 'Voting', 15, 180, 5]
          ] as const).map(([k, label, lo, hi, step]) => (
            <div key={k}>
              <div className="text-[11px] uppercase tracking-wider text-[#1c1816]/60">{t(label)}</div>
              <div className="mt-1 flex items-center justify-center gap-1">
                <button type="button" onClick={() => onChange({ [k]: Math.max(lo, settings[k] - step) })} className="h-7 w-7 rounded-full bg-[#1c1816] text-white">−</button>
                <span className="w-10 font-['Anton'] text-[18px] text-[#1c1816]">{settings[k]}s</span>
                <button type="button" onClick={() => onChange({ [k]: Math.min(hi, settings[k] + step) })} className="h-7 w-7 rounded-full bg-[#1c1816] text-white">+</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {err && <p className="text-center text-sm text-[#ff6b5e]">{t(err)}</p>}
    </div>
  );
}
