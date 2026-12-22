import { useEffect, useState } from 'react';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { isCalm } from '../lib/motion';
import { DISPLAY, MONO } from './CipherKit';

/* ============================================================ Jumpscare (Night Cipher rooms)
 * A wrong word in jumpscare mode: a face lunges out of the dark for a moment, then the screen freezes over in red
 * ice for three seconds (the rest of NC_FREEZE_MS), with a countdown. The board can't be touched until the ice melts; then it answers again.
 * The face comes with a colour-split, torn, stuttering picture and a synthesised scream (muted with the sound).
 * Under Reduce motion and the Battery saver there is no face, no flashing and no shaking: only the red ice and its words. */

/** the thing in the wall: drawn for this game, nobody else's. `plain` drops the colour-split filter (for the torn slices). */
function Face({ plain, uid }: { plain?: boolean; uid: string }) {
  const id = (n: string) => `js-${n}-${uid}`;
  const up = Array.from({ length: 13 }, (_, i) => 44 + i * 9.4);
  const down = Array.from({ length: 11 }, (_, i) => 52 + i * 9.6);
  return (
    <svg viewBox="0 0 200 320" className="nc-scare-face overflow-visible" aria-hidden>
      <defs>
        <radialGradient id={id('skin')} cx="50%" cy="34%" r="72%"><stop offset="0" stopColor="#eeeadc" /><stop offset="0.5" stopColor="#a9a596" /><stop offset="0.82" stopColor="#4c473e" /><stop offset="1" stopColor="#121110" /></radialGradient>
        <radialGradient id={id('hollow')} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#3a3630" stopOpacity="0.9" /><stop offset="1" stopColor="#3a3630" stopOpacity="0" /></radialGradient>
        <radialGradient id={id('socket')} cx="50%" cy="48%" r="55%"><stop offset="0" stopColor="#000" /><stop offset="0.65" stopColor="#060000" /><stop offset="1" stopColor="#4a0008" /></radialGradient>
        <radialGradient id={id('throat')} cx="50%" cy="38%" r="60%"><stop offset="0" stopColor="#b3000f" /><stop offset="0.35" stopColor="#3d0005" /><stop offset="1" stopColor="#000" /></radialGradient>
        <filter id={id('glow')} x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        {/* the picture splits into its red and blue, and the two jump apart */}
        <filter id={id('rgb')} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r" />
          <feOffset in="r" dx="-5" dy="0" result="ro"><animate attributeName="dx" values="-5;9;-13;3;-7;14;-2;0" dur="0.42s" repeatCount="indefinite" calcMode="discrete" /></feOffset>
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b" />
          <feOffset in="b" dx="5" dy="0" result="bo"><animate attributeName="dx" values="5;-10;12;-4;8;-12;3;0" dur="0.42s" repeatCount="indefinite" calcMode="discrete" /></feOffset>
          <feBlend mode="screen" in="ro" in2="g" result="rg" />
          <feBlend mode="screen" in="rg" in2="bo" />
        </filter>
      </defs>
      <g filter={plain ? undefined : `url(#${id('rgb')})`}>
        {/* long wet hair behind */}
        <g className="js-hair" fill="none" stroke="#070404" strokeLinecap="round">
          <path d="M44 40 C20 90 18 170 30 262" strokeWidth="9" /><path d="M60 22 C30 80 34 180 22 268" strokeWidth="6" /><path d="M156 40 C180 90 182 170 170 262" strokeWidth="9" /><path d="M140 22 C170 80 166 180 178 268" strokeWidth="6" />
        </g>
        {/* the throat, seen when the jaw drops */}
        <path d="M38 146 Q100 138 162 146 L156 236 Q100 268 44 236 Z" fill={`url(#${id('throat')})`} />
        {/* strings of spit stretching as it opens */}
        <g className="js-strand" fill="none" stroke="#d9cfc0" strokeOpacity="0.55" strokeWidth="1.2"><path d="M62 154 q3 22 -1 44" /><path d="M118 152 q-4 26 2 50" /><path d="M140 154 q2 18 -2 38" /></g>
        {/* the jaw: unhinged, far too long, needle teeth */}
        <g className="js-jaw">
          <path d="M42 150 Q100 166 158 150 L152 204 Q132 258 100 262 Q68 258 48 204 Z" fill={`url(#${id('skin')})`} />
          <path d="M60 228 q40 18 80 0" fill="none" stroke="#2a2420" strokeWidth="1.4" opacity="0.6" />
          {down.map((x, k) => <path key={k} d={`M${x - 3.4} 160 L${x} ${142 - (k % 3) * 4 - (k > 3 && k < 7 ? 5 : 0)} L${x + 3.4} 160 Z`} fill="#e4dccb" stroke="#5a4a3a" strokeWidth="0.5" />)}
        </g>
        {/* the head */}
        <path d="M100 6 C152 6 178 46 176 96 C174 124 168 138 162 148 Q130 140 100 146 Q70 140 38 148 C32 138 26 124 24 96 C22 46 48 6 100 6 Z" fill={`url(#${id('skin')})`} />
        <ellipse cx="50" cy="124" rx="18" ry="14" fill={`url(#${id('hollow')})`} /><ellipse cx="150" cy="124" rx="18" ry="14" fill={`url(#${id('hollow')})`} />
        {/* cracks in the skin */}
        <g fill="none" stroke="#3b2c24" strokeWidth="1" opacity="0.75"><path d="M100 8 l-4 18 l7 10 l-5 14" /><path d="M34 70 l12 6 l4 12 l10 2" /><path d="M170 64 l-10 10 l2 12 l-9 6" /><path d="M76 132 l8 -6 l10 4" /></g>
        {/* a third eye splitting open on the brow */}
        <g className="js-third"><ellipse cx="100" cy="48" rx="5.5" ry="13" fill="#050000" stroke="#5a0008" strokeWidth="1.2" /><circle cx="100" cy="49" r="2.4" fill="#ff2a2a" filter={`url(#${id('glow')})`} /></g>
        {/* sockets with pinprick eyes */}
        <path d="M46 80 Q66 60 90 78 Q95 100 80 114 Q58 120 49 104 Q42 92 46 80 Z" fill={`url(#${id('socket')})`} />
        <path d="M154 82 Q136 66 112 80 Q107 100 121 110 Q141 114 150 102 Q157 92 154 82 Z" fill={`url(#${id('socket')})`} />
        <g className="js-pupils" filter={`url(#${id('glow')})`}><circle cx="70" cy="95" r="3.2" fill="#fff" /><circle cx="131" cy="93" r="2.4" fill="#fff" /></g>
        {/* blood running from the eyes */}
        <g className="js-drip" fill="#6e0008"><path d="M62 114 q-3 20 -1 44 q2 6 4 0 q1 -22 0 -44 Z" /><path d="M76 112 q2 12 0 24 q2 4 3 0 q0 -14 -1 -24 Z" /><path d="M128 110 q4 22 2 50 q2 6 4 0 q0 -28 -3 -50 Z" /></g>
        {/* nose: two slits */}
        <path d="M93 112 q-3 10 1 16 M107 112 q3 10 -1 16" stroke="#120808" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        {/* the grin torn into the cheeks, upper needles */}
        <path d="M38 148 Q30 134 26 126 M162 148 Q170 134 174 126" stroke="#2a0a0a" strokeWidth="2" fill="none" />
        {up.map((x, k) => <path key={k} d={`M${x - 3.6} ${146 - Math.abs(6 - k) * 0.4} L${x} ${164 + (k % 2 ? 0 : 5) + (k > 3 && k < 9 ? 4 : 0)} L${x + 3.6} ${146 - Math.abs(6 - k) * 0.4} Z`} fill="#ece4d2" stroke="#5a4a3a" strokeWidth="0.5" />)}
        {/* hair hanging over the face */}
        <g fill="none" stroke="#070404" strokeLinecap="round" opacity="0.92"><path d="M96 6 C88 30 82 60 86 92" strokeWidth="4" /><path d="M110 8 C116 40 122 70 118 104" strokeWidth="3" /><path d="M70 12 C56 40 50 70 54 98" strokeWidth="3.5" /></g>
      </g>
    </svg>
  );
}

/** the scare itself: the thing lunges through a torn, flickering picture */
function Scare() {
  return (
    <div className="nc-scare absolute inset-0 overflow-hidden" style={{ background: '#000' }}>
      <div className="nc-scare-lunge absolute inset-0 flex items-center justify-center"><Face uid="main" /></div>
      {/* torn strips: the same picture, slid sideways */}
      {[0, 1, 2].map((k) => (
        <div key={k} className={`nc-tear nc-tear-${k} absolute inset-0 flex items-center justify-center`} aria-hidden><div className="nc-scare-lunge flex h-full w-full items-center justify-center"><Face plain uid={`t${k}`} /></div></div>
      ))}
      <div className="nc-scan pointer-events-none absolute inset-0" />
      <div className="nc-blocks pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 75% 70% at 50% 48%, transparent 55%, rgba(0,0,0,0.85) 100%)' }} />
    </div>
  );
}

/** `until`: when the freeze ends, in this device's clock */
/** how long the thing stays on screen before the ice */
export const SCARE_MS = 1150;

export function Jumpscare({ until, onDone }: { until: number; onDone: () => void }) {
  const calm = isCalm();
  const [scare, setScare] = useState(!calm);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!calm) sfx.scream();
    const a = setTimeout(() => setScare(false), SCARE_MS);
    const b = setInterval(() => setNow(Date.now()), 100);
    const c = setTimeout(onDone, Math.max(0, until - Date.now()));
    return () => { clearTimeout(a); clearInterval(b); clearTimeout(c); };
  }, [until]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <div className="fixed inset-0 z-[70] select-none" data-cipher-jumpscare role="alert" aria-live="assertive" style={{ touchAction: 'none' }} onPointerDown={(e) => e.preventDefault()}>
      {scare ? (
        <Scare />
      ) : (
        <div className="nc-freeze absolute inset-0 flex flex-col items-center justify-center text-center" style={{ padding: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)', background: 'radial-gradient(70% 60% at 50% 50%, rgba(200,10,20,0.35), rgba(90,0,6,0.78))' }}>
          {/* red ice creeping in from the edges, and a crack across the glass */}
          <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 120px 40px rgba(255,90,90,0.45), inset 0 0 0 6px rgba(255,170,170,0.35)' }} />
          <svg viewBox="0 0 400 800" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-70" aria-hidden>
            <g fill="none" stroke="#ffd0d0" strokeWidth="2" strokeLinecap="round">
              <path d="M200 380 L120 250 L140 160 L60 40 M200 380 L300 300 L330 180 L390 120 M200 380 L260 520 L230 640 L300 790 M200 380 L90 470 L70 620 L10 700" />
              <path d="M120 250 L60 270 M300 300 L360 330 M260 520 L330 540 M90 470 L30 440" strokeWidth="1.2" />
            </g>
          </svg>
          <div className="relative nc-freeze-word uppercase leading-none" style={{ fontFamily: DISPLAY, color: '#ffe4e4', textShadow: '0 4px 0 #5a0006, 0 0 40px rgba(255,60,60,0.8)', letterSpacing: '0.06em' }}>{t('Frozen')}</div>
          <div className="nc-freeze-count relative mt-[1.5vh] leading-none tabular-nums" style={{ fontFamily: DISPLAY, color: '#fff' }}>{left}</div>
          <div className="nc-freeze-note relative mt-[1.5vh] max-w-[min(22rem,86vw)] px-6 font-bold uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: 'rgba(255,228,228,0.85)' }}>{t('Wrong word. The wall holds you for a moment.')}</div>
        </div>
      )}
    </div>
  );
}
