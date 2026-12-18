import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { MothSkin } from '../lib/cosmetics';
import { R4 } from './Luna';
import { Emote, Frame, Updraft } from './BreezeLunas';
import { MoodEye, MoodMouth, Sweat, type LunaMood } from './PassLunaFx';

type P = { s: MothSkin; size?: number; beat?: number; style?: CSSProperties; className?: string; idle?: number; flying?: boolean; mood?: LunaMood; rising?: boolean };

/** a bat wing, the right one, from the shoulder at 0,0: three fingers and a scalloped edge between them */
const WING = 'M0 0 C6 -14 18 -24 32 -27 C30 -21 31 -15 35 -11 C30 -10 26 -6 27 -1 C22 -3 18 -1 17 3 C12 0 6 1 0 4 Z';
/** the seed dots of her strawberry colouring, kept off her muzzle, eyes and belly */
const SEEDS: [number, number][] = [[-19, -15], [19, -15], [-16, -6], [16, -6], [-12, -24], [12, -24], [-17, 9], [17, 9], [-18, 18], [18, 18], [-13, 25], [13, 25]];
const SEED = 'M0 -1.9 C1.1 -0.6 1.1 0.8 0 1.7 C-1.1 0.8 -1.1 -0.6 0 -1.9 Z';
/** her face: big shiny eyes and a small smile on the muzzle, or the face she pulls for a mood */
function DrakeFace({ s, mood }: { s: MothSkin; mood?: LunaMood }) {
  const face = mood && mood !== 'hurry' ? mood : undefined;
  return (
    <g>
      {[-1, 1].map((d) => <ellipse key={`bl${d}`} cx={d * 14} cy="-8.4" rx="3.6" ry="2" fill="#ff8aa0" opacity="0.8" />)}
      {face ? (
        <>
          {[-1, 1].map((d) => <MoodEye key={d} x={d * 8.4} y={-16} r={4.2} side={d as -1 | 1} mood={face} ink={s.eye} />)}
          <MoodMouth y={-3.4} w={3} mood={face} ink={s.eye} />
        </>
      ) : (
        <>
          {[-1, 1].map((d) => (
            <g key={d}>
              <ellipse cx={d * 8.4} cy="-16" rx="4.1" ry="5" fill={s.eye}>
                <animate attributeName="ry" values="5;5;0.6;5;5" keyTimes="0;0.9;0.93;0.96;1" dur="5s" repeatCount="indefinite" />
              </ellipse>
              <circle cx={d * 8.4 + 1.4} cy="-17.8" r="1.6" fill="#ffffff" />
              <circle cx={d * 8.4 - 1.2} cy="-14" r="0.8" fill="#ffffff" opacity="0.8" />
            </g>
          ))}
          <path d="M-3 -4 Q-1.5 -2.4 0 -4 Q1.5 -2.4 3 -4" stroke={s.eye} strokeWidth="0.9" fill="none" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}
const LEAF = 'M0 0 C4 -3.6 10 -3.2 14 0 C10 3 4 3.6 0 0 Z';

/** Strawberry Drake (Legendary, Silent Night): Luna has become a chubby little bat-dragon in strawberry colours: a
 *  big round head and round body, red with seed dots, a cream muzzle and belly, fin ears, a strawberry-leaf cap with a
 *  sprig of holly, candy-cane horns, bat wings, a knitted scarf, stubby legs and a curly tail ending in a leaf. Her show: she takes a big breath and puffs out a stream of sparkles and a heart.
 *  In Deep Cover she huffs smoke and loses a seed at a wrong guess, her wings droop when the light is lost, stars
 *  circle her when time runs out; climbing, her wings beat hard and sparkles fall away beneath her. */
export function DrakeLuna({ s, size, style, className, idle = 0, flying, mood, rising }: P) {
  const id = useId().replace(/:/g, '');
  const red = `r${id}`, wing = `w${id}`, shine = `h${id}`;
  const showing = idle > 0;
  const droop = mood === 'lost';
  const flap = rising ? '0.24s' : flying ? '0.32s' : droop ? '2.4s' : '0.9s';
  const swing = rising ? '-34;14;-34' : droop ? '58;64;58' : '-24;4;-24';
  const leaves = [-150, -122, -96, -84, -58, -30];
  const wings = [-1, 1].map((d) => (
    <g key={d} transform={`translate(${d * 16} 2) scale(${d * 1.15} 1.15)`}>
      <g>
        <animateTransform attributeName="transform" type="rotate" values={swing} dur={flap} repeatCount="indefinite" />
        {showing && <animateTransform attributeName="transform" type="rotate" values="0;0;-22;-22;0" keyTimes="0;0.35;0.45;0.8;1" dur="4.6s" additive="sum" fill="freeze" />}
        <path d={WING} fill={`url(#${wing})`} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M0 1 L32 -27 M1 2 L35 -11 M1 2.6 L27 -1 M1 3 L17 3" stroke="#ffc2cc" strokeWidth="1.1" strokeLinecap="round" opacity="0.9" />
        <circle cx="32" cy="-27" r="1.4" fill="#ffe2e6" />
      </g>
    </g>
  ));
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={
      <>
        <radialGradient id={red} cx="36%" cy="28%" r="80%"><stop offset="0" stopColor={s.w1} /><stop offset="0.55" stopColor={s.w2} /><stop offset="1" stopColor="#8a0820" /></radialGradient>
        <linearGradient id={wing} x1="0" y1="0" x2="1" y2="-1"><stop offset="0" stopColor="#7a0822" /><stop offset="1" stopColor="#e8445a" /></linearGradient>
        <radialGradient id={shine} cx="30%" cy="22%" r="40%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.55" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
      </>
    }>
      {/* snow drifting down past her, or streaming away below while she climbs */}
      {rising ? <Updraft /> : [[-48, 0], [-30, 2.2], [44, 1.1], [26, 3.3], [-56, 4.1], [56, 2.8]].map(([x, d], k) => (
        <circle key={`sn${k}`} cx={x} r={k % 2 ? 1.3 : 1.9} fill="#ffffff" opacity="0">
          <animate attributeName="cy" values="-60;60" dur={`${5 + (k % 3)}s`} begin={`${-d}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.85;0.85;0" keyTimes="0;0.15;0.8;1" dur={`${5 + (k % 3)}s`} begin={`${-d}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {rising && [0, 1, 2, 3, 4].map((k) => (
        <path key={`sp${k}`} d={R4} fill={k % 2 ? '#ffd24a' : '#ffffff'} opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${(k - 2) * 6} 34;${(k - 2) * 14} 80`} dur="0.9s" begin={`${-k * 0.18}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur="0.9s" begin={`${-k * 0.18}s`} repeatCount="indefinite" />
        </path>
      ))}
      <g key={idle} transform={rising ? 'rotate(-6)' : undefined}>
        <g>
          <animateTransform attributeName="transform" type="translate" values={flying || rising ? '0 -3;0 3;0 -3' : '0 -2;0 2;0 -2'} dur={flying || rising ? '0.5s' : '3s'} repeatCount="indefinite" />
          {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -6;0 0;0 0" keyTimes="0;0.2;0.32;0.45;1" dur="4.6s" additive="sum" fill="freeze" />}
          {wings}
          {/* the tail, curling off to the side and ending in a leaf */}
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-6 14 24;8 14 24;-6 14 24" dur={flying || rising ? '0.8s' : '2.6s'} repeatCount="indefinite" />
            <path d="M14 24 C24 33 37 29 38 19 C39 13 35 10 32 13" stroke={s.w2} strokeWidth="4.2" fill="none" strokeLinecap="round" />
            <path d="M14 24 C24 33 37 29 38 19" stroke="#ff8a98" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.6" />
            <path d="M32 13 C28 8 30 3 35 2 C36 7 35 11 32 13 Z" fill="#2fa85a" stroke="#14602e" strokeWidth="0.7" />
          </g>
          {/* chubby legs, with pink toe beans */}
          {[-1, 1].map((d) => (
            <g key={`lg${d}`}>
              <ellipse cx={d * 11} cy="30" rx="7" ry="5.6" fill={`url(#${red})`} stroke={s.edge} strokeWidth="0.9" />
              <ellipse cx={d * 11} cy="33" rx="5" ry="2.6" fill={s.body} />
              {[-2.4, 0, 2.4].map((x) => <circle key={x} cx={d * 11 + x} cy="32.6" r="0.9" fill="#ff9ab0" />)}
            </g>
          ))}
          {/* her round body and cream belly */}
          <g>
            {showing && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1.07 1.04;0.97 1.01;1 1" keyTimes="0;0.12;0.3;0.42;0.6" dur="4.6s" fill="freeze" />}
            <ellipse cx="0" cy="14" rx="20" ry="18.5" fill={`url(#${red})`} stroke={s.edge} strokeWidth="1" />
            <ellipse cx="0" cy="17" rx="12" ry="13" fill={s.body} />
            {[10, 15, 20, 25].map((y) => <path key={y} d={`M${-10 + Math.abs(y - 17) * 0.35} ${y} Q0 ${y + 1.6} ${10 - Math.abs(y - 17) * 0.35} ${y}`} stroke="#f0c8a8" strokeWidth="0.8" fill="none" />)}
            {/* stubby arms, paws together on her belly */}
            {[-1, 1].map((d) => <path key={`ar${d}`} d={`M${d * 15} 6 C${d * 17} 12 ${d * 12} 17 ${d * 7} 16`} stroke={s.w2} strokeWidth="5.6" fill="none" strokeLinecap="round" />)}
            {[-1, 1].map((d) => <circle key={`pw${d}`} cx={d * 6.6} cy="16" r="3.1" fill={s.body} stroke={s.edge} strokeWidth="0.6" />)}
          </g>
          {/* ears, little fins with a pink inside */}
          {[-1, 1].map((d) => (
            <g key={`er${d}`} transform={`translate(${d * 19} -21) scale(${d} 1)`}>
              <g>
                <animateTransform attributeName="transform" type="rotate" values={droop ? '30;30' : '-4;6;-4'} dur="3s" repeatCount="indefinite" />
                <path d="M0 0 C4 -6 10 -9 15 -8 C12 -4 9 1 2 5 Z" fill={`url(#${red})`} stroke={s.edge} strokeWidth="0.8" />
                <path d="M2 1 C5 -3 9 -5 12 -6 C10 -3 7 0 3 3 Z" fill="#ffb3c4" />
              </g>
            </g>
          ))}
          {/* her big round head */}
          <ellipse cx="0" cy="-15" rx="22" ry="18.5" fill={`url(#${red})`} stroke={s.edge} strokeWidth="1.1" />
          {SEEDS.map(([x, y], k) => (
            <path key={k} d={SEED} transform={`translate(${x} ${y}) rotate(${x * 1.4})`} fill={s.spot} stroke="#b8862a" strokeWidth="0.35">
              {mood === 'miss' && k === 1 && <animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x + 14} ${y - 16};${x + 26} ${y + 34}`} keyTimes="0;0.35;1" dur="1s" fill="freeze" />}
            </path>
          ))}
          <ellipse cx="0" cy="-15" rx="22" ry="18.5" fill={`url(#${shine})`} />
          {/* muzzle with two nostrils, and her face */}
          <ellipse cx="0" cy="-6.6" rx="11.5" ry="7.6" fill={s.body} />
          {[-1, 1].map((d) => <ellipse key={`ns${d}`} cx={d * 2.8} cy="-8.6" rx="0.9" ry="0.6" fill="#c0607a" />)}
          <DrakeFace s={s} mood={mood} />
          {/* the knitted scarf, with its end hanging down */}
          <path d="M-17 -2 Q0 4 17 -2 L17 3.6 Q0 9.6 -17 3.6 Z" fill="#1f8a4a" stroke="#0f5a2c" strokeWidth="0.7" />
          {[-11, -3.6, 3.6, 11].map((x) => <path key={x} d={`M${x - 1.1} ${0.8 - Math.abs(x) * 0.08} l2.2 0 l0 4.2 l-2.2 0 Z`} fill="#ffffff" opacity="0.9" />)}
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-4 -11 3;8 -11 3;-4 -11 3" dur={flying || rising ? '0.5s' : '2.2s'} repeatCount="indefinite" />
            <path d="M-14 3 L-8 3 L-7.6 15 L-13.4 15.4 Z" fill="#1f8a4a" stroke="#0f5a2c" strokeWidth="0.7" />
            <path d="M-13.6 7.6 L-7.8 7.6 M-13.5 11.2 L-7.7 11" stroke="#ffffff" strokeWidth="1.3" />
            {[-13, -11.3, -9.6, -7.9].map((x) => <line key={x} x1={x} y1="15.2" x2={x} y2="18" stroke="#0f5a2c" strokeWidth="0.8" />)}
          </g>
          {/* candy-cane horns */}
          {[-1, 1].map((d) => (
            <g key={`hn${d}`} transform={`translate(${d * 10} -30) scale(${d * 0.9} 0.9)`}>
              <path d="M0 0 C0 -8 2 -13 7 -13 C10 -13 11 -10 9 -8" stroke="#ffffff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
              <path d="M0 0 C0 -8 2 -13 7 -13 C10 -13 11 -10 9 -8" stroke="#e0243c" strokeWidth="3.4" fill="none" strokeDasharray="2.2 2.2" />
            </g>
          ))}
          {/* the leaf crown and a sprig of holly */}
          <g transform="translate(0 -32)">
            {leaves.map((a, k) => (
              <path key={a} d={LEAF} transform={`rotate(${a + (droop ? (a < -90 ? -14 : 14) : 0)}) scale(${k % 3 === 1 ? 0.8 : 1})`} fill="#2fa85a" stroke="#14602e" strokeWidth="0.7" />
            ))}
            <path d="M0 -1 C0 -6 2 -9 5 -10" stroke="#3a7a2a" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M5 -10 l4 -3 l1 2 l3 -1 l-1 3 l2 2 l-4 1 Z" fill="#1f7a3a" stroke="#0f4a22" strokeWidth="0.5" />
            {[[4, -12], [6.8, -11.4], [5.4, -9.2]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.5" fill="#e0142c" stroke="#7a0818" strokeWidth="0.4" />)}
          </g>
          {/* her show: a big breath, then a stream of sparkles and a heart */}
          {showing && [0, 1, 2, 3, 4, 5].map((k) => (
            <path key={`br${k}`} d={R4} fill={k % 2 ? '#ffd24a' : '#ffffff'} opacity="0">
              <animateTransform attributeName="transform" type="translate" values={`6 -5;6 -5;${26 + k * 7} ${-12 - (k % 3) * 6}`} keyTimes={`0;${(0.42 + k * 0.03).toFixed(2)};1`} dur="4.6s" fill="freeze" />
              <animate attributeName="opacity" values="0;0;1;0" keyTimes={`0;${(0.42 + k * 0.03).toFixed(2)};${(0.5 + k * 0.03).toFixed(2)};0.9`} dur="4.6s" fill="freeze" />
            </path>
          ))}
          {showing && (
            <path d="M0 3 C-3 0 -6 -2 -6 -5 C-6 -7.4 -3 -8 0 -5.4 C3 -8 6 -7.4 6 -5 C6 -2 3 0 0 3 Z" fill="#ff5a7a" stroke="#ffffff" strokeWidth="0.8" opacity="0">
              <animateTransform attributeName="transform" type="translate" values="8 -4;8 -4;46 -30" keyTimes="0;0.5;1" dur="4.6s" fill="freeze" />
              <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.5;0.56;0.85;1" dur="4.6s" fill="freeze" />
            </path>
          )}
        </g>
        <Emote mood={mood} y={-52} w={30} miss={
          <g>
            {/* a huff of smoke from her nose */}
            {[-1, 1].map((d) => [0, 1].map((k) => (
              <circle key={`${d}${k}`} cx={d * 3} cy="-9" r="2" fill="#c8c0d0" opacity="0">
                <animate attributeName="opacity" values="0;0.85;0" dur="1.1s" begin={`${k * 0.2}s`} fill="freeze" />
                <animate attributeName="r" values="1.6;5" dur="1.1s" begin={`${k * 0.2}s`} fill="freeze" />
                <animateTransform attributeName="transform" type="translate" values={`0 0;${d * 12} -6`} dur="1.1s" begin={`${k * 0.2}s`} fill="freeze" />
              </circle>
            )))}
            <Sweat x={-24} y={-30} />
          </g>
        } />
      </g>
    </Frame>
  );
}
