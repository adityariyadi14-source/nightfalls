import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { MothSkin } from '../lib/cosmetics';
import { Face, Frame } from './BreezeLunas';
import type { LunaMood } from './PassLunaFx';

/* Rosebud Luna (Valentine's Night, Mythical). Luna has become a rosebud fairy: her body is a closed red bud held in
 * green sepals, her wings are four big rose petals that beat like a moth's, her antennae are curling tendrils with a
 * tiny heart on each tip, and a thorny stem with one leaf trails below her. Petals slip from her wings as she flies
 * and little hearts rise. Her show (`idle`): the bud opens, a full rose unfurls behind her ring by ring, she twirls
 * once, a ring of hearts bursts out and the petals spiral away before the rose folds shut again. */

type P = { s: MothSkin; size?: number; beat?: number; style?: CSSProperties; className?: string; idle?: number; flying?: boolean; mood?: LunaMood; rising?: boolean };

const heart = (r: number) => `M0 ${r * 0.9} C${-r * 1.4} ${-r * 0.1} ${-r * 0.7} ${-r * 1.2} 0 ${-r * 0.45} C${r * 0.7} ${-r * 1.2} ${r * 1.4} ${-r * 0.1} 0 ${r * 0.9} Z`;
/** one rose petal, its base at 0,0, pointing up */
const PETAL = 'M0 0 C-14 -4 -22 -22 -14 -36 C-8 -44 -2 -40 0 -36 C2 -40 8 -44 14 -36 C22 -22 14 -4 0 0 Z';

export function RosebudLuna({ s, size, style, className, idle = 0, flying, mood, rising }: P) {
  const id = useId().replace(/:/g, '');
  const pet = `p${id}`, bud = `b${id}`, leaf = `l${id}`;
  const showing = idle > 0;
  const D = '4.6s';
  const flap = flying || rising ? '0.32s' : '0.9s';
  const wings: [number, number, number][] = [[-1, 58, 1], [1, 58, 1], [-1, 128, 0.72], [1, 128, 0.72]];
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth defs={
      <>
        <linearGradient id={pet} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={s.w2} /><stop offset="0.55" stopColor={s.w1} /><stop offset="1" stopColor="#fff0f4" /></linearGradient>
        <radialGradient id={bud} cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#ff6a8a" /><stop offset="0.6" stopColor={s.w2} /><stop offset="1" stopColor={s.edge} /></radialGradient>
        <linearGradient id={leaf} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7ac85a" /><stop offset="1" stopColor="#2a6a2a" /></linearGradient>
      </>
    }>
      {/* the show: a full rose unfurling behind her, ring by ring */}
      {showing && (
        <g opacity="0">
          <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.1;0.25;0.8;1" dur={D} fill="freeze" />
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0;40" dur={D} fill="freeze" />
            {[[8, 50, 0], [6, 38, 20], [5, 27, 8]].map(([n, r, off], ring) => (
              <g key={ring}>
                <animateTransform attributeName="transform" type="scale" values="0;0;1.05;1;1;0.2" keyTimes={`0;${0.08 + ring * 0.06};${0.26 + ring * 0.06};${0.34 + ring * 0.06};0.8;1`} dur={D} fill="freeze" />
                {Array.from({ length: n }, (_, k) => (
                  <path key={k} d={PETAL} transform={`rotate(${off + (k * 360) / n}) scale(${r / 40})`} fill={`url(#${pet})`} stroke={s.edge} strokeWidth={1.2 * (40 / r)} opacity={0.95 - ring * 0.05} />
                ))}
              </g>
            ))}
          </g>
        </g>
      )}
      {/* the rising: a stream of petals pours down behind her as she climbs */}
      {rising && Array.from({ length: 6 }, (_, k) => (
        <path key={`rp${k}`} d={heart(2.6)} fill={k % 2 ? s.w1 : s.w2} opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${(k % 3 - 1) * 8} 34;${(k % 3 - 1) * 20} 90`} dur="1.1s" begin={`${k * 0.18}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur="1.1s" begin={`${k * 0.18}s`} repeatCount="indefinite" />
        </path>
      ))}
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur={flying ? '1.4s' : '3.4s'} repeatCount="indefinite" />
        <g>
          {showing && <animateTransform attributeName="transform" type="rotate" values="0;0;360;360" keyTimes="0;0.3;0.55;1" dur={D} calcMode="spline" keySplines="0 0 1 1;0.5 0 0.3 1;0 0 1 1" fill="freeze" />}
          {/* the thorny stem trailing below, with its one leaf */}
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-6 0 14;6 0 14;-6 0 14" dur="3s" repeatCount="indefinite" />
            <path d="M0 14 C-3 24 4 32 1 44" stroke="#3a7a2a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            {[[-1.4, 22, -1], [3, 31, 1], [0.6, 39, -1]].map(([x, y, d], k) => <path key={k} d={`M${x} ${y} l${d * 2.6} -1.2 l${-d * 2.2} 2.4 Z`} fill="#2a5a1a" />)}
            <path d="M2 28 C10 24 15 27 17 32 C11 34 5 32 2 28 Z" fill={`url(#${leaf})`} stroke="#1f4a1a" strokeWidth="0.5" />
            <path d="M3 28.6 Q10 29 16 31.6" stroke="#bfe8a0" strokeWidth="0.5" fill="none" />
          </g>
          {/* her four petal wings, beating */}
          {wings.map(([side, ang, k], i) => (
            <g key={i} transform={`translate(${side * 4} ${i < 2 ? -6 : 6})`}>
              <g>
                <animateTransform attributeName="transform" type="scale" values={`${side} 1;${side * 0.45} 1;${side} 1`} dur={flap} begin={`${i < 2 ? 0 : 0.06}s`} repeatCount="indefinite" />
                <g>
                  {showing && <animateTransform attributeName="transform" type="rotate" values={`0;0;${i < 2 ? -24 : 24};${i < 2 ? -24 : 24};0`} keyTimes="0;0.1;0.25;0.75;0.9" dur={D} fill="freeze" />}
                  <g transform={`rotate(${ang}) scale(${k})`}>
                    <path d={PETAL} fill={`url(#${pet})`} stroke={s.edge} strokeWidth="1" />
                    <path d="M0 -2 C-1.6 -12 -1.6 -24 0 -34" stroke={s.edge} strokeWidth="0.6" fill="none" opacity="0.4" />
                    <path d="M-7 -8 C-11 -17 -11 -25 -7 -31" stroke="#ffffff" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.5" />
                    <path d={heart(3)} transform="translate(0 -22)" fill={s.spot} opacity="0.85" />
                  </g>
                </g>
              </g>
            </g>
          ))}
          {/* her antennae: tendrils curling up, each with a tiny heart on the tip */}
          {[-1, 1].map((d) => (
            <g key={d}>
              <animateTransform attributeName="transform" type="rotate" values={`${-d * 5} 0 -14;${d * 6} 0 -14;${-d * 5} 0 -14`} dur="2.6s" begin={`${d > 0 ? 0.4 : 0}s`} repeatCount="indefinite" />
              <path d={`M${d * 2} -14 C${d * 3} -24 ${d * 10} -30 ${d * 14} -28 C${d * 17} -26 ${d * 15} -22 ${d * 12} -23.6`} stroke="#3a7a2a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
              <path d={heart(2.4)} transform={`translate(${d * 14.6} -30)`} fill={s.w2} stroke={s.edge} strokeWidth="0.4" />
            </g>
          ))}
          {/* her body: the closed bud in its sepals */}
          <g>
            {showing && <animateTransform attributeName="transform" type="scale" values="1;1;1.12;1.12;1" keyTimes="0;0.1;0.25;0.75;0.9" dur={D} fill="freeze" />}
            {[-1, 0, 1].map((d) => <path key={d} d={`M${d * 6} 12 C${d * 14 - 2} 10 ${d * 14} 0 ${d * 10} -4 C${d * 8} 2 ${d * 4} 8 ${d * 6} 12 Z`} fill={`url(#${leaf})`} stroke="#1f4a1a" strokeWidth="0.5" />)}
            <path d="M0 -18 C-12 -18 -15 -4 -10 6 C-6 13 6 13 10 6 C15 -4 12 -18 0 -18 Z" fill={`url(#${bud})`} stroke={s.edge} strokeWidth="1" />
            <path d="M-6 -16 C-2 -8 -2 2 -6 8 M6 -16 C2 -8 2 2 6 8" stroke={s.edge} strokeWidth="0.6" fill="none" opacity="0.5" />
            <path d="M-7 -14 C-9 -10 -9 -6 -8 -3" stroke="#ffd0dc" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.7" />
            <path d="M-3 -18 Q0 -21 3 -18" stroke={s.edge} strokeWidth="0.8" fill="none" />
            <Face s={s} y={-4} w={4.6} mood={mood} blush="#ffb3c6" />
          </g>
        </g>
      </g>
      {/* petals slipping from her wings, and little hearts rising */}
      {Array.from({ length: flying ? 6 : 4 }, (_, k) => (
        <path key={`pf${k}`} d="M0 -2.4 C2.4 -2.4 2.6 1.6 0 2.4 C-2.6 1.6 -2.4 -2.4 0 -2.4 Z" fill={k % 2 ? s.w1 : s.w2} opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${(k % 2 ? 1 : -1) * (18 + k * 3)} 0;${(k % 2 ? 1 : -1) * (26 + k * 4)} 58`} dur={`${2.6 + k * 0.4}s`} begin={`${k * 0.7}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.9;0" dur={`${2.6 + k * 0.4}s`} begin={`${k * 0.7}s`} repeatCount="indefinite" />
        </path>
      ))}
      {[-24, 10, 30].map((x, k) => (
        <path key={`h${k}`} d={heart(1.8)} fill={s.spot} opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${x} 20;${x + 4} -48`} dur="3.6s" begin={`${k * 1.2}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur="3.6s" begin={`${k * 1.2}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* the show: a ring of hearts bursts out and the petals spiral away */}
      {showing && (
        <>
          <circle r="26" fill="none" stroke="#ffd0dc" strokeWidth="2.4" opacity="0">
            <animate attributeName="r" values="24;24;64" keyTimes="0;0.5;0.7" dur={D} fill="freeze" />
            <animate attributeName="opacity" values="0;0;0.9;0" keyTimes="0;0.5;0.54;0.7" dur={D} fill="freeze" />
          </circle>
          {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; const x = Math.cos(a) * 58, y = Math.sin(a) * 50; return (
            <path key={`hb${k}`} d={heart(k % 2 ? 2.2 : 3.2)} fill={k % 2 ? '#ffffff' : s.w1} opacity="0">
              <animateTransform attributeName="transform" type="translate" values={`0 0;0 0;${x} ${y}`} keyTimes="0;0.5;0.8" dur={D} fill="freeze" />
              <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.5;0.62;0.9" dur={D} fill="freeze" />
            </path>
          ); })}
        </>
      )}
    </Frame>
  );
}
