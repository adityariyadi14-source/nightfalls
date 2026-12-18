import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { MothSkin } from '../lib/cosmetics';
import { R4 } from './Luna';
import { Emote, Face, Frame, Updraft } from './BreezeLunas';
import { Sweat, type LunaMood } from './PassLunaFx';

type P = { s: MothSkin; size?: number; beat?: number; style?: CSSProperties; className?: string; idle?: number; flying?: boolean; mood?: LunaMood; rising?: boolean };

/** the strawberry: round on top, coming to a point below */
const BERRY = 'M0 -26 C18 -27 29 -16 28 -1 C27 14 14 27 0 34 C-14 27 -27 14 -28 -1 C-29 -16 -18 -27 0 -26 Z';
/** her face sits on a cream heart */
const HEART = 'M0 9 C-8 4 -16 -1 -15 -8 C-14 -14 -6 -15 0 -10 C6 -15 14 -14 15 -8 C16 -1 8 4 0 9 Z';
/** a bat wing, the right one, from the shoulder at 0,0: three fingers and a scalloped edge between them */
const WING = 'M0 0 C6 -14 18 -24 32 -27 C30 -21 31 -15 35 -11 C30 -10 26 -6 27 -1 C22 -3 18 -1 17 3 C12 0 6 1 0 4 Z';
const SEED = 'M0 -1.9 C1.1 -0.6 1.1 0.8 0 1.7 C-1.1 0.8 -1.1 -0.6 0 -1.9 Z';
/** the seeds dotted over her, kept off her face and her scarf */
const SEEDS: [number, number][] = (() => {
  const out: [number, number][] = [];
  [-20, -13, -6, 1, 8, 16, 23, 29].forEach((y, r) => {
    for (let x = -26 + (r % 2) * 4; x <= 26; x += 8) {
      const half = y < 0 ? 27 - (y * y) / 60 : 27 - y * 0.78; // roughly inside the berry
      if (Math.abs(x) > half - 3) continue;
      if (y > -17 && y < 10 && Math.abs(x) < 17) continue; // the face
      if (y > 6 && y < 17) continue; // the scarf
      out.push([x, y]);
    }
  });
  return out;
})();

/** Strawberry Drake (Legendary, Silent Night): Luna has become a little dragon who is a strawberry, red and dotted
 *  with seeds, a green leaf crown with a sprig of holly, candy-cane horns, small bat wings, a knitted scarf and a
 *  curly tail ending in a leaf. Her show: she takes a big breath and puffs out a stream of sparkles and a heart.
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
    <g key={d} transform={`translate(${d * 22} -6) scale(${d * 1.12} 1.12)`}>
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
            <animateTransform attributeName="transform" type="rotate" values="-6 12 24;8 12 24;-6 12 24" dur={flying || rising ? '0.8s' : '2.6s'} repeatCount="indefinite" />
            <path d="M12 24 C24 33 37 29 38 19 C39 13 35 10 32 13" stroke={s.w2} strokeWidth="4.2" fill="none" strokeLinecap="round" />
            <path d="M12 24 C24 33 37 29 38 19" stroke="#ff8a98" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.6" />
            <path d="M32 13 C28 8 30 3 35 2 C36 7 35 11 32 13 Z" fill="#2fa85a" stroke="#14602e" strokeWidth="0.7" />
          </g>
          {/* little feet */}
          {[-1, 1].map((d) => <ellipse key={`ft${d}`} cx={d * 9} cy="31" rx="4.4" ry="2.6" fill={s.body} stroke={s.edge} strokeWidth="0.7" />)}
          {/* her: the berry */}
          <g>
            {showing && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1.08 1.05;0.96 1.02;1 1" keyTimes="0;0.12;0.3;0.42;0.6" dur="4.6s" fill="freeze" />}
            <path d={BERRY} fill={`url(#${red})`} stroke={s.edge} strokeWidth="1.1" />
            {SEEDS.map(([x, y], k) => (
              <path key={k} d={SEED} transform={`translate(${x} ${y}) rotate(${x * 1.2})`} fill={s.spot} stroke="#b8862a" strokeWidth="0.35">
                {mood === 'miss' && k === 3 && <animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x - 16} ${y - 18};${x - 30} ${y + 30}`} keyTimes="0;0.35;1" dur="1s" fill="freeze" />}
              </path>
            ))}
            <path d={BERRY} fill={`url(#${shine})`} />
            {/* her face, on a cream heart */}
            <path d={HEART} transform="translate(0 0)" fill={s.body} stroke={s.edge} strokeWidth="0.5" strokeOpacity="0.4" />
            <Face s={s} y={-5} w={6.6} mood={mood} blush="#ff8aa0" />
            {/* the knitted scarf, with its end hanging down */}
            <path d="M-22 8 Q0 15 22 8 L21 14 Q0 21 -21 14 Z" fill="#1f8a4a" stroke="#0f5a2c" strokeWidth="0.7" />
            {[-14, -5, 4, 13].map((x) => <path key={x} d={`M${x} ${10.4 + Math.abs(x) * -0.08} l2.4 0 l0 4.6 l-2.4 0 Z`} fill="#ffffff" opacity="0.9" />)}
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-4 14 13;6 14 13;-4 14 13" dur={flying || rising ? '0.5s' : '2.2s'} repeatCount="indefinite" />
              <path d="M11 13 L18 13 L18.6 25 L12.4 25.6 Z" fill="#1f8a4a" stroke="#0f5a2c" strokeWidth="0.7" />
              <path d="M12 18 L18.3 17.8 M12.2 21.4 L18.5 21.2" stroke="#ffffff" strokeWidth="1.4" />
              {[12.8, 14.6, 16.4, 18.2].map((x) => <line key={x} x1={x} y1="25.4" x2={x} y2="28.4" stroke="#0f5a2c" strokeWidth="0.8" />)}
            </g>
            {/* paws */}
            {[-1, 1].map((d) => <circle key={`pw${d}`} cx={d * 13} cy="18.5" r="3.2" fill={s.body} stroke={s.edge} strokeWidth="0.7" />)}
          </g>
          {/* candy-cane horns */}
          {[-1, 1].map((d) => (
            <g key={`hn${d}`} transform={`translate(${d * 11} -23) scale(${d} 1)`}>
              <path d="M0 0 C0 -8 2 -13 7 -13 C10 -13 11 -10 9 -8" stroke="#ffffff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
              <path d="M0 0 C0 -8 2 -13 7 -13 C10 -13 11 -10 9 -8" stroke="#e0243c" strokeWidth="3.4" fill="none" strokeDasharray="2.2 2.2" />
            </g>
          ))}
          {/* the leaf crown and a sprig of holly */}
          <g transform="translate(0 -25)">
            {leaves.map((a, k) => (
              <path key={a} d="M0 0 C4 -3.6 10 -3.2 14 0 C10 3 4 3.6 0 0 Z" transform={`rotate(${a + (droop ? (a < -90 ? -14 : 14) : 0)}) scale(${k % 3 === 1 ? 0.8 : 1})`} fill="#2fa85a" stroke="#14602e" strokeWidth="0.7" />
            ))}
            <path d="M0 -1 C0 -6 2 -9 5 -10" stroke="#3a7a2a" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M5 -10 l4 -3 l1 2 l3 -1 l-1 3 l2 2 l-4 1 Z" fill="#1f7a3a" stroke="#0f4a22" strokeWidth="0.5" />
            {[[4, -12], [6.8, -11.4], [5.4, -9.2]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.5" fill="#e0142c" stroke="#7a0818" strokeWidth="0.4" />)}
          </g>
          {/* her show: a big breath, then a stream of sparkles and a heart */}
          {showing && [0, 1, 2, 3, 4, 5].map((k) => (
            <path key={`br${k}`} d={R4} fill={k % 2 ? '#ffd24a' : '#ffffff'} opacity="0">
              <animateTransform attributeName="transform" type="translate" values={`4 0;4 0;${24 + k * 7} ${-6 - (k % 3) * 6}`} keyTimes={`0;${(0.42 + k * 0.03).toFixed(2)};1`} dur="4.6s" fill="freeze" />
              <animate attributeName="opacity" values="0;0;1;0" keyTimes={`0;${(0.42 + k * 0.03).toFixed(2)};${(0.5 + k * 0.03).toFixed(2)};0.9`} dur="4.6s" fill="freeze" />
            </path>
          ))}
          {showing && (
            <path d="M0 3 C-3 0 -6 -2 -6 -5 C-6 -7.4 -3 -8 0 -5.4 C3 -8 6 -7.4 6 -5 C6 -2 3 0 0 3 Z" fill="#ff5a7a" stroke="#ffffff" strokeWidth="0.8" opacity="0">
              <animateTransform attributeName="transform" type="translate" values="6 0;6 0;46 -26" keyTimes="0;0.5;1" dur="4.6s" fill="freeze" />
              <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.5;0.56;0.85;1" dur="4.6s" fill="freeze" />
            </path>
          )}
        </g>
        <Emote mood={mood} y={-48} w={30} miss={
          <g>
            {/* a huff of smoke from her nose */}
            {[-1, 1].map((d) => [0, 1].map((k) => (
              <circle key={`${d}${k}`} cx={d * 3} cy="-1" r="2" fill="#c8c0d0" opacity="0">
                <animate attributeName="opacity" values="0;0.85;0" dur="1.1s" begin={`${k * 0.2}s`} fill="freeze" />
                <animate attributeName="r" values="1.6;5" dur="1.1s" begin={`${k * 0.2}s`} fill="freeze" />
                <animateTransform attributeName="transform" type="translate" values={`0 0;${d * 12} -6`} dur="1.1s" begin={`${k * 0.2}s`} fill="freeze" />
              </circle>
            )))}
            <Sweat x={-22} y={-26} />
          </g>
        } />
      </g>
    </Frame>
  );
}
