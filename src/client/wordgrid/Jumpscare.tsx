import { useEffect, useState } from 'react';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { isCalm } from '../lib/motion';
import { DISPLAY, MONO } from './CipherKit';

/* ============================================================ Jumpscare (Night Cipher rooms)
 * A wrong word in jumpscare mode: a face lunges out of the dark for a moment, then the screen freezes over in red
 * ice for three seconds, with a countdown. The board can't be touched until the ice melts; then it answers again.
 * Under Reduce motion and the Battery saver there is no face and no shaking: only the red ice and its words. */

/** the face: drawn for this game, nobody else's */
function Face() {
  return (
    <svg viewBox="0 0 200 240" className="nc-scare-face h-[78vh] max-h-[640px]" aria-hidden>
      <defs>
        <radialGradient id="js-skin" cx="50%" cy="40%" r="60%"><stop offset="0" stopColor="#e8e2d6" /><stop offset="0.7" stopColor="#9a948a" /><stop offset="1" stopColor="#2a2622" /></radialGradient>
        <radialGradient id="js-eye" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ff2a2a" /><stop offset="0.25" stopColor="#5a0000" /><stop offset="1" stopColor="#000" /></radialGradient>
      </defs>
      <path d="M100 8 C160 8 188 56 186 112 C184 170 150 226 100 232 C50 226 16 170 14 112 C12 56 40 8 100 8 Z" fill="url(#js-skin)" />
      {/* veins */}
      <g fill="none" stroke="#7a1a1a" strokeWidth="1.4" opacity="0.6"><path d="M40 60 q14 10 10 26 q-4 12 6 20" /><path d="M160 54 q-12 14 -6 28 q6 12 -4 24" /><path d="M100 14 q-6 16 4 30" /></g>
      {/* hollow eyes, too far apart, with a red point deep inside */}
      <ellipse cx="62" cy="100" rx="26" ry="34" fill="url(#js-eye)" />
      <ellipse cx="138" cy="100" rx="26" ry="34" fill="url(#js-eye)" />
      <path d="M60 134 q2 30 -6 46 M140 134 q-2 30 6 46" stroke="#5a0000" strokeWidth="3" fill="none" />
      {/* a mouth torn open */}
      <path d="M48 168 Q100 150 152 168 Q140 222 100 226 Q60 222 48 168 Z" fill="#050000" />
      <path d="M52 170 l8 14 l8 -12 l8 15 l8 -13 l8 15 l8 -15 l8 13 l8 -15 l8 12 l8 -14 l8 12" fill="none" stroke="#d8d0c0" strokeWidth="3" strokeLinejoin="bevel" />
      <path d="M62 210 l6 -12 l6 10 l6 -12 l6 12 l6 -12 l6 12 l6 -12 l6 10 l6 -12" fill="none" stroke="#c8c0b0" strokeWidth="2.6" strokeLinejoin="bevel" />
    </svg>
  );
}

/** `until`: when the freeze ends, in this device's clock */
export function Jumpscare({ until, onDone }: { until: number; onDone: () => void }) {
  const calm = isCalm();
  const [scare, setScare] = useState(!calm);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!calm) { sfx.glitch(); sfx.stab(); }
    const a = setTimeout(() => setScare(false), 700);
    const b = setInterval(() => setNow(Date.now()), 100);
    const c = setTimeout(onDone, Math.max(0, until - Date.now()));
    return () => { clearTimeout(a); clearInterval(b); clearTimeout(c); };
  }, [until]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <div className="fixed inset-0 z-[70] select-none" data-cipher-jumpscare role="alert" aria-live="assertive" style={{ touchAction: 'none' }} onPointerDown={(e) => e.preventDefault()}>
      {scare ? (
        <div className="nc-scare absolute inset-0 flex items-center justify-center" style={{ background: '#000' }}><Face /></div>
      ) : (
        <div className="nc-freeze absolute inset-0 flex flex-col items-center justify-center text-center" style={{ background: 'radial-gradient(70% 60% at 50% 50%, rgba(200,10,20,0.35), rgba(90,0,6,0.78))' }}>
          {/* red ice creeping in from the edges, and a crack across the glass */}
          <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 120px 40px rgba(255,90,90,0.45), inset 0 0 0 6px rgba(255,170,170,0.35)' }} />
          <svg viewBox="0 0 400 800" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-70" aria-hidden>
            <g fill="none" stroke="#ffd0d0" strokeWidth="2" strokeLinecap="round">
              <path d="M200 380 L120 250 L140 160 L60 40 M200 380 L300 300 L330 180 L390 120 M200 380 L260 520 L230 640 L300 790 M200 380 L90 470 L70 620 L10 700" />
              <path d="M120 250 L60 270 M300 300 L360 330 M260 520 L330 540 M90 470 L30 440" strokeWidth="1.2" />
            </g>
          </svg>
          <div className="relative text-[clamp(4rem,22vw,9rem)] uppercase leading-none" style={{ fontFamily: DISPLAY, color: '#ffe4e4', textShadow: '0 4px 0 #5a0006, 0 0 40px rgba(255,60,60,0.8)', letterSpacing: '0.06em' }}>{t('Frozen')}</div>
          <div className="relative mt-3 text-[64px] leading-none tabular-nums" style={{ fontFamily: DISPLAY, color: '#fff' }}>{left}</div>
          <div className="relative mt-3 max-w-xs px-6 text-[14px] font-bold uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: 'rgba(255,228,228,0.85)' }}>{t('Wrong word. The wall holds you for a moment.')}</div>
        </div>
      )}
    </div>
  );
}
