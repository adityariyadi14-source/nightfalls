import { useId } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { MothSkin } from '../lib/cosmetics';
import { DRIFT, LunaFace, Puff, R4, StarRing } from './Luna';
import { Dizzy, MoodEye, MoodMouth, RainCloud, Sweat, type LunaMood } from './PassLunaFx';

/* The Sky Voyage Lunas (22 February – 15 March 2027) and the Dandelion Breeze Lunas (15 March – 5 April 2027). None of
 * them is a moth: Luna has become a hot-air balloon, a kite, a pinwheel, a little airship, a cloud, a dandelion clock,
 * a hummingbird, a ladybug, a tulip bud and a flower. The four Mythicals put on a show when left alone (`idle`), pull
 * faces in Deep Cover (`mood`) and climb to the moon in a way of their own (`rising`). */

type P = { s: MothSkin; size?: number; beat?: number; style?: CSSProperties; className?: string; idle?: number; flying?: boolean; mood?: LunaMood; rising?: boolean };

/** the frame every one of them is drawn in: the glow round her and, for a Mythical, the ring of stars */
export function Frame({ s, size = 120, style, className = '', flying, myth, children, defs }: { s: MothSkin; size?: number; style?: CSSProperties; className?: string; flying?: boolean; myth?: boolean; children: ReactNode; defs?: ReactNode }) {
  const aura = `a${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="-70 -64 140 128" width={size} height={size} aria-hidden className={className} style={{ overflow: 'visible', ...style }}>
      <defs>
        <radialGradient id={aura}><stop offset="0" stopColor={s.glow} stopOpacity="0.55" /><stop offset="1" stopColor={s.glow} stopOpacity="0" /></radialGradient>
        {defs}
      </defs>
      <circle r={flying ? 74 : 62} fill={`url(#${aura})`} style={{ transition: 'r 0.6s' }} />
      {myth && <StarRing c={s.spot} />}
      {children}
    </svg>
  );
}

/** her face, or the face she pulls for a mood */
export function Face({ s, y, w = 7, mood, blush, mouth = true }: { s: MothSkin; y: number; w?: number; mood?: LunaMood; blush?: string; mouth?: boolean }) {
  const face = mood && mood !== 'hurry' ? mood : undefined;
  const b = blush ?? s.spot;
  if (!face) return <LunaFace y={y} w={w} eye={s.eye} blush={b} mouth={mouth} />;
  return (
    <g>
      {[-w, w].map((x, k) => <MoodEye key={x} x={x} y={y} r={3.1} side={k ? 1 : -1} mood={face} ink={s.eye} />)}
      {[-w, w].map((x) => <ellipse key={`b${x}`} cx={x * 1.45} cy={y + 5} rx="3.2" ry="1.8" fill={b} opacity="0.75" />)}
      <MoodMouth y={y + 5.4} mood={face} ink={s.eye} />
    </g>
  );
}

/** the marks for a mood that every one of them shares: sweat in the last seconds, a rain cloud when the light is lost,
 *  stars circling when the clock runs out. `miss` is each one's own. */
export function Emote({ mood, y, x = 0, w = 20, miss }: { mood?: LunaMood; y: number; x?: number; w?: number; miss?: ReactNode }) {
  if (!mood) return null;
  if (mood === 'hurry') return <g key="hurry"><Sweat x={x - w} y={y + 12} /><Sweat x={x + w} y={y + 8} d={0.45} /></g>;
  if (mood === 'lost') return <g key="lost"><RainCloud x={x} y={y - 12} /></g>;
  if (mood === 'late') return <g key="late"><Dizzy x={x} y={y - 2} /></g>;
  return <g key="miss">{miss}</g>;
}

/** wind lines rushing down past her while she climbs */
export function Updraft({ c = '#ffffff' }: { c?: string }) {
  return (
    <g stroke={c} strokeLinecap="round">
      {[-50, -34, -18, 20, 36, 52].map((lx, k) => (
        <path key={k} d={`M${lx} -40 q${k % 2 ? 3 : -3} 10 0 20`} fill="none" strokeWidth={k % 2 ? 1 : 1.6} opacity="0">
          <animateTransform attributeName="transform" type="translate" values="0 -30;0 90" dur={`${0.55 + (k % 3) * 0.12}s`} begin={`${-k * 0.13}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.6;0" dur={`${0.55 + (k % 3) * 0.12}s`} begin={`${-k * 0.13}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  );
}

/** a soft cloud sailing past behind her, or sliding down past her as she climbs */
function PassingClouds({ rising }: { rising?: boolean }) {
  if (rising) return (
    <g>
      {[[-44, 0], [38, 0.5], [-10, 1]].map(([x, d], k) => (
        <g key={k} opacity="0">
          <animateTransform attributeName="transform" type="translate" values="0 -80;0 90" dur="1.5s" begin={`${-d}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.85;0.85;0" keyTimes="0;0.15;0.8;1" dur="1.5s" begin={`${-d}s`} repeatCount="indefinite" />
          <Puff x={x} y={0} s={1.1 - k * 0.15} fill="#ffffff" />
        </g>
      ))}
    </g>
  );
  return (
    <g>
      {[[30, 0, 1], [-12, 7, 0.75]].map(([y, d, sc], k) => (
        <g key={k} opacity="0">
          <animateTransform attributeName="transform" type="translate" values="80 0;-80 0" dur="14s" begin={`${-d}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.7;0.7;0" keyTimes="0;0.15;0.85;1" dur="14s" begin={`${-d}s`} repeatCount="indefinite" />
          <Puff x={0} y={y} s={sc} fill="#ffffff" />
        </g>
      ))}
    </g>
  );
}

/* ------------------------------------------------------------------------------------------------ Sky Voyage */

const ENVELOPE = 'M0 -56 C24 -56 36 -40 35 -24 C34 -10 22 0 11 10 L-11 10 C-22 0 -34 -10 -35 -24 C-36 -40 -24 -56 0 -56 Z';

/** Hot-air Balloon (Mythical, Sky Voyage): Luna is the balloon, a striped envelope with her face on it and two little
 *  antennae on the crown, a wicker basket below with sandbags on its sides, and the burner flickering between. She
 *  sways and bobs as clouds sail by. Her show: the burner roars, she swells and three little balloons float up past her.
 *  In Deep Cover she drops a sandbag at a wrong guess, sags when the light is lost and her flame goes out when time
 *  runs out; climbing, the burner blazes and the clouds slide away below. */
export function BalloonLuna({ s, size, style, className, idle = 0, flying, mood, rising }: P) {
  const id = useId().replace(/:/g, '');
  const clip = `c${id}`, shade = `s${id}`, fire = `f${id}`, wick = `w${id}`;
  const showing = idle > 0;
  const roar = flying || rising;
  const out = mood === 'late';
  const gores = [-4, -3, -2, -1, 0, 1, 2, 3];
  const cx = (k: number) => k * 20, bx = (k: number) => Math.max(-11, Math.min(11, k * 3.6));
  const flame = (
    <g transform="translate(0 18)">
      <g>
        <animateTransform attributeName="transform" type="scale" values={roar ? '1.5 1.7;1.3 1.9;1.6 1.6;1.5 1.7' : '1 1;0.9 1.2;1.1 0.95;1 1'} dur={roar ? '0.25s' : '0.6s'} repeatCount="indefinite" />
        <path d="M0 -11 C3.6 -6.5 4.6 -3 0 0 C-4.6 -3 -3.6 -6.5 0 -11 Z" fill={`url(#${fire})`} />
        <path d="M0 -6.5 C1.8 -4 2.2 -2 0 0 C-2.2 -2 -1.8 -4 0 -6.5 Z" fill="#fff6c8" />
      </g>
    </g>
  );
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth defs={
      <>
        <clipPath id={clip}><path d={ENVELOPE} /></clipPath>
        <radialGradient id={shade} cx="32%" cy="26%" r="80%"><stop offset="0" stopColor="#ffffff" stopOpacity="0.55" /><stop offset="0.45" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#3a0a14" stopOpacity="0.35" /></radialGradient>
        <linearGradient id={fire} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffd24a" /><stop offset="0.6" stopColor="#ff8a2a" /><stop offset="1" stopColor="#ff4a3a" stopOpacity="0.6" /></linearGradient>
        <linearGradient id={wick} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8a46a" /><stop offset="1" stopColor="#a8703a" /></linearGradient>
      </>
    }>
      <PassingClouds rising={rising} />
      {rising && <Updraft />}
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -2;0 2;0 -2" dur={flying ? '1.6s' : '3.2s'} repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-4 0 -20;4 0 -20;-4 0 -20" dur="4.4s" repeatCount="indefinite" />
          {/* ropes, burner and basket */}
          <g stroke="#6a4220" strokeWidth="0.8">
            {[[-11, -8.5], [-4, -3], [4, 3], [11, 8.5]].map(([a, b]) => <line key={a} x1={a} y1="10" x2={b} y2="26" />)}
          </g>
          <rect x="-5" y="17.5" width="10" height="3" rx="1" fill="#5a5a6a" stroke="#2a2a3a" strokeWidth="0.6" />
          {!out && flame}
          {out && [0, 1, 2].map((k) => (
            <circle key={k} cx="0" cy="14" r="2.4" fill="#8a8a9a" opacity="0">
              <animate attributeName="cy" values="16;-2" dur="1.6s" begin={`${k * 0.5}s`} repeatCount="indefinite" />
              <animate attributeName="r" values="2;5" dur="1.6s" begin={`${k * 0.5}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0.7;0" dur="1.6s" begin={`${k * 0.5}s`} repeatCount="indefinite" />
            </circle>
          ))}
          {showing && (
            <g transform="translate(0 18)" opacity="0">
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.5;0.65" dur="4.6s" fill="freeze" />
              <path d="M0 -30 C9 -16 10 -6 0 0 C-10 -6 -9 -16 0 -30 Z" fill={`url(#${fire})`}>
                <animateTransform attributeName="transform" type="scale" values="1 0.9;1.1 1.1;0.95 1" dur="0.2s" repeatCount="indefinite" />
              </path>
            </g>
          )}
          {/* sandbags (the right one drops at a wrong guess) */}
          {[-1, 1].map((d) => (
            <g key={d}>
              {mood === 'miss' && d > 0 && <animateTransform attributeName="transform" type="translate" values="0 0;2 4;6 54" keyTimes="0;0.2;1" dur="0.9s" fill="freeze" />}
              {mood === 'miss' && d > 0 && <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.7;1" dur="0.9s" fill="freeze" />}
              <line x1={d * 10} y1="28" x2={d * 14} y2="33" stroke="#6a4220" strokeWidth="0.7" />
              <path d={`M${d * 14 - 3.4} 34.5 Q${d * 14} 32 ${d * 14 + 3.4} 34.5 Q${d * 14 + 4.4} 40 ${d * 14} 41 Q${d * 14 - 4.4} 40 ${d * 14 - 3.4} 34.5 Z`} fill="#e4d4a8" stroke="#8a7040" strokeWidth="0.7" />
              <line x1={d * 14 - 2.6} y1="35.4" x2={d * 14 + 2.6} y2="35.4" stroke="#8a7040" strokeWidth="0.6" />
            </g>
          ))}
          <path d="M-10 26 L10 26 L8.6 38 Q0 40.4 -8.6 38 Z" fill={`url(#${wick})`} stroke="#6a4220" strokeWidth="0.9" strokeLinejoin="round" />
          {[30, 33.4].map((y) => <path key={y} d={`M-9.4 ${y} Q0 ${y + 1} 9.4 ${y}`} stroke="#6a4220" strokeWidth="0.5" fill="none" opacity="0.6" />)}
          {[-6, -2, 2, 6].map((x) => <line key={x} x1={x} y1="28" x2={x * 0.92} y2="38.6" stroke="#6a4220" strokeWidth="0.45" opacity="0.5" />)}
          <rect x="-11.4" y="24.6" width="22.8" height="3" rx="1.4" fill="#b87e44" stroke="#6a4220" strokeWidth="0.8" />
          {/* the envelope: her */}
          <g transform="translate(0 10)"><g>
            {mood === 'lost' && <animateTransform attributeName="transform" type="scale" values="1 1;1.06 0.84" dur="1.2s" fill="freeze" />}
            <g transform="translate(0 -10)">
            {showing && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1.06 1.06;1.06 1.06;1 1" keyTimes="0;0.12;0.3;0.55;0.75" dur="4.6s" fill="freeze" />}
            {/* her antennae, curling off the crown */}
            {[-1, 1].map((d) => (
              <path key={d} d={`M${d * 3} -55 C${d * 5} -61 ${d * 10} -64 ${d * 14} -62 C${d * 16} -61 ${d * 15} -58 ${d * 12.6} -59`} stroke={s.edge} strokeWidth="1.3" fill="none" strokeLinecap="round">
                <animateTransform attributeName="transform" type="rotate" values={`${-d * 4} 0 -55;${d * 6} 0 -55;${-d * 4} 0 -55`} dur="2.6s" repeatCount="indefinite" />
              </path>
            ))}
            <g clipPath={`url(#${clip})`}>
              <rect x="-40" y="-60" width="80" height="74" fill={s.w2} />
              {gores.map((k, i) => (i % 2 ? null : <path key={k} d={`M0 -56 Q${cx(k)} -22 ${bx(k)} 10 L${bx(k + 1)} 10 Q${cx(k + 1)} -22 0 -56 Z`} fill={s.w1} />))}
              {/* a band of little diamonds round her waist, and a scalloped trim at the bottom */}
              <path d="M-40 -6 L40 -6 L40 -1 L-40 -1 Z" fill={s.edge} opacity="0.85" />
              {Array.from({ length: 11 }, (_, k) => <path key={k} d={`M${-30 + k * 6} -3.5 l2 -1.8 l2 1.8 l-2 1.8 Z`} fill={s.spot} />)}
              {Array.from({ length: 6 }, (_, k) => <path key={`sc${k}`} d={`M${-15 + k * 5} 4 a2.5 2.5 0 0 0 5 0`} fill={s.spot} stroke={s.edge} strokeWidth="0.5" />)}
              <rect x="-40" y="-60" width="80" height="74" fill={`url(#${shade})`} />
            </g>
            <path d={ENVELOPE} fill="none" stroke={s.edge} strokeWidth="1.2" />
            <path d="M-22 -44 C-16 -51 -8 -53 -2 -53" stroke="#ffffff" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.6" />
            <rect x="-11" y="8.4" width="22" height="3.2" rx="1.2" fill={s.edge} />
            {/* her face, on a pale patch so it reads on the stripes */}
            <ellipse cx="0" cy="-24" rx="15" ry="11" fill={s.body} opacity="0.92" />
            <Face s={s} y={-25} w={7} mood={mood} />
            {mood === 'lost' && [-12, 0, 12].map((x) => <path key={x} d={`M${x - 3} -40 q3 4 0 8`} stroke={s.edge} strokeWidth="0.7" fill="none" opacity="0.6" />)}
          </g></g></g>
          {showing && [[-30, '#ff8ab0', 0.5], [26, '#8ad8ff', 0.9], [-6, '#ffe45e', 1.3]].map(([x, c, d], k) => (
            <g key={`mb${k}`} opacity="0">
              <animateTransform attributeName="transform" type="translate" values={`${x} 60;${(x as number) + 6} -70`} dur="2.6s" begin={`${d}s`} fill="freeze" />
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.8;1" dur="2.6s" begin={`${d}s`} fill="freeze" />
              <path d="M0 0 C-6 0 -8 -6 -8 -10 C-8 -15 -4 -18 0 -18 C4 -18 8 -15 8 -10 C8 -6 6 0 0 0 Z" fill={c as string} stroke="#ffffff" strokeWidth="0.6" />
              <path d="M-4 -13 Q-3 -16 0 -16" stroke="#ffffff" strokeWidth="1.2" fill="none" opacity="0.7" />
              <path d="M0 0 q2 5 -1 10 q-2 4 1 8" stroke="#ffffff" strokeWidth="0.6" fill="none" />
            </g>
          ))}
        </g>
        <Emote mood={mood} y={-60} w={36} />
      </g>
    </Frame>
  );
}

/** one link of the kite's tail: a length of string with a bow on it, swinging, and the rest of the tail hanging from it */
function TailLink({ k, n, s, still }: { k: number; n: number; s: MothSkin; still?: boolean }) {
  if (k >= n) return null;
  const a = still ? 6 : 16 + k * 3;
  return (
    <g transform={k === 0 ? undefined : 'translate(0 9)'}>
      <g>
        <animateTransform attributeName="transform" type="rotate" values={`${-a};${a};${-a}`} dur={still ? '0.5s' : '1.6s'} begin={`${-k * 0.22}s`} repeatCount="indefinite" />
        <line x1="0" y1="0" x2="0" y2="9" stroke={s.edge} strokeWidth="0.8" />
        <g transform="translate(0 9)">
          <path d="M0 0 L-5 -2.6 L-5 2.6 Z M0 0 L5 -2.6 L5 2.6 Z" fill={k % 2 ? s.spot : s.w2} stroke={s.edge} strokeWidth="0.5" strokeLinejoin="round" />
          <circle r="1.2" fill={s.edge} />
        </g>
        <TailLink k={k + 1} n={n} s={s} still={still} />
      </g>
    </g>
  );
}

/** Kite (Mythical, Sky Voyage): Luna is a diamond kite with her face on a round patch where the spars cross, two curls
 *  of antenna at the top, and a long tail of bows that whips and weaves; the string trails away below. She swoops and
 *  tilts in the wind. Her show: a loop-the-loop with a burst of streamers. In Deep Cover a wrong guess makes her
 *  lurch in a gust, she droops when the light is lost; climbing, her tail streams straight out behind her. */
export function KiteLuna({ s, size, style, className, idle = 0, flying, mood, rising }: P) {
  const id = useId().replace(/:/g, '');
  const sheen = `s${id}`;
  const showing = idle > 0;
  const panels: [string, string][] = [['M0 -46 L-28 -12 L0 -12 Z', s.w1], ['M0 -46 L28 -12 L0 -12 Z', s.w2], ['M28 -12 L0 26 L0 -12 Z', s.w1], ['M-28 -12 L0 26 L0 -12 Z', s.w2]];
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth defs={
      <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.5" /><stop offset="0.5" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#000000" stopOpacity="0.15" /></linearGradient>
    }>
      <PassingClouds rising={rising} />
      {rising && <Updraft />}
      {/* the string, trailing away and sagging a little in the wind */}
      <path d="M0 -12 Q-24 36 -72 66" stroke="#ffffff" strokeWidth="0.7" fill="none" opacity="0.75">
        <animate attributeName="d" values="M0 -12 Q-24 36 -72 66;M0 -12 Q-14 40 -72 66;M0 -12 Q-24 36 -72 66" dur="3.2s" repeatCount="indefinite" />
      </path>
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values={rising ? '0 0;0 -2;0 0' : '0 0;6 -4;0 -6;-6 -3;0 0'} dur={flying ? '1.8s' : '4s'} repeatCount="indefinite" />
        <g>
          {!rising && <animateTransform attributeName="transform" type="rotate" values="-10 0 -12;8 0 -12;-10 0 -12" dur="3.2s" repeatCount="indefinite" />}
          {showing && <animateTransform attributeName="transform" type="rotate" values="0 0 -12;0 0 -12;360 0 -12;360 0 -12" keyTimes="0;0.2;0.55;1" dur="4.6s" fill="freeze" additive="sum" calcMode="spline" keySplines="0 0 1 1;0.5 0 0.3 1;0 0 1 1" />}
          {mood === 'miss' && <animateTransform attributeName="transform" type="rotate" values="0 0 -12;-28 0 -12;18 0 -12;-8 0 -12;0 0 -12" dur="0.9s" fill="freeze" additive="sum" />}
          {mood === 'lost' && <animateTransform attributeName="transform" type="rotate" values="0 0 -12;30 0 -12" dur="1.2s" fill="freeze" additive="sum" />}
          <g transform="translate(0 26)"><TailLink k={0} n={6} s={s} still={rising} /></g>
          {panels.map(([d, c], k) => <path key={k} d={d} fill={c} />)}
          {/* a band of colour inside the edge */}
          <path d="M0 -40 L23 -12 L0 20 L-23 -12 Z" fill="none" stroke={s.spot} strokeWidth="1.6" opacity="0.9" />
          <path d="M0 -46 L28 -12 L0 26 L-28 -12 Z" fill={`url(#${sheen})`} />
          <path d="M0 -46 L28 -12 L0 26 L-28 -12 Z" fill="none" stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
          <line x1="0" y1="-46" x2="0" y2="26" stroke={s.edge} strokeWidth="1" opacity="0.7" />
          <line x1="-28" y1="-12" x2="28" y2="-12" stroke={s.edge} strokeWidth="1" opacity="0.7" />
          {[[-14, -30], [14, -30], [14, 6], [-14, 6]].map(([x, y], k) => <path key={k} d={R4} transform={`translate(${x} ${y}) scale(0.8)`} fill="#ffffff" opacity="0.85"><animate attributeName="opacity" values="0.2;1;0.2" dur="2.4s" begin={`${k * 0.6}s`} repeatCount="indefinite" /></path>)}
          {[-1, 1].map((d) => (
            <path key={d} d={`M${d * 1.4} -45 C${d * 4} -52 ${d * 9} -56 ${d * 13} -54 C${d * 15} -53 ${d * 14} -50 ${d * 11.6} -51`} stroke={s.edge} strokeWidth="1.2" fill="none" strokeLinecap="round">
              <animateTransform attributeName="transform" type="rotate" values={`${-d * 5} 0 -45;${d * 6} 0 -45;${-d * 5} 0 -45`} dur="2.2s" repeatCount="indefinite" />
            </path>
          ))}
          <circle cx="0" cy="-12" r="13" fill={s.body} stroke={s.edge} strokeWidth="1" />
          <Face s={s} y={-13} w={5.6} mood={mood} />
        </g>
        {showing && Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; const c = [s.w1, s.w2, s.spot, '#ffffff'][k % 4]; return (
          <path key={`st${k}`} d="M0 0 q4 -3 8 0 t8 0" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0" transform={`translate(0 -12) rotate(${(a * 180) / Math.PI})`}>
            <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.5;0.6;0.9" dur="4.6s" fill="freeze" />
            <animateTransform attributeName="transform" type="translate" values={`0 -12;0 -12;${Math.cos(a) * 44} ${-12 + Math.sin(a) * 40}`} keyTimes="0;0.5;0.9" dur="4.6s" fill="freeze" additive="replace" />
          </path>
        ); })}
        <Emote mood={mood} y={-56} w={30} miss={
          <g stroke="#ffffff" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.9">
            <animate attributeName="opacity" values="0.9;0" dur="1s" fill="freeze" />
            <path d="M34 -30 q10 -2 12 6 q1 6 -6 5"><animateTransform attributeName="transform" type="translate" values="0 0;-14 4" dur="1s" fill="freeze" /></path>
            <path d="M30 -16 h14 q6 0 5 -5"><animateTransform attributeName="transform" type="translate" values="0 0;-18 2" dur="1s" fill="freeze" /></path>
          </g>
        } />
      </g>
    </Frame>
  );
}

/** Pinwheel (Legendary, Sky Voyage): Luna's face on the pin of a paper pinwheel, its four curled blades spinning round
 *  her (fast when she flies), on a candy-striped stick with a bow tied on it; the wind blows little swirls past. */
export function PinwheelLuna({ s, size, style, className, flying }: P) {
  const id = useId().replace(/:/g, '');
  const fold = `f${id}`;
  const blade = (c: string, k: number) => (
    <g key={k} transform={`rotate(${k * 90})`}>
      <path d="M0 0 L0 -33 Q16 -34 25 -21 Q13 -9 0 0 Z" fill={c} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
      <path d="M0 0 L0 -33 L11 -14 Z" fill={`url(#${fold})`} />
      {[[7, -21], [14, -24], [12, -15]].map(([x, y], j) => <circle key={j} cx={x} cy={y} r={j ? 1.4 : 2} fill={s.spot} opacity="0.9" />)}
    </g>
  );
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={
      <linearGradient id={fold} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000000" stopOpacity="0.28" /><stop offset="1" stopColor="#ffffff" stopOpacity="0.15" /></linearGradient>
    }>
      {/* little swirls of wind */}
      {[[-40, 18, 0], [36, -30, 1.6]].map(([x, y, d], k) => (
        <path key={k} d={`M${x} ${y} q8 -6 14 0 q4 5 -2 6 q-4 0 -3 -3`} stroke="#ffffff" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0">
          <animateTransform attributeName="transform" type="translate" values="12 0;-14 0" dur="3.2s" begin={`${d}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.8;0" dur="3.2s" begin={`${d}s`} repeatCount="indefinite" />
        </path>
      ))}
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-6 0 56;6 0 56;-6 0 56" dur="3.6s" repeatCount="indefinite" />
        {/* the stick, striped like candy, with a bow */}
        <line x1="0" y1="-10" x2="0" y2="56" stroke={s.body} strokeWidth="4.6" strokeLinecap="round" />
        <line x1="0" y1="-8" x2="0" y2="54" stroke={s.spot} strokeWidth="4.6" strokeDasharray="3 3.4" />
        <line x1="0" y1="-10" x2="0" y2="56" stroke={s.edge} strokeWidth="5.6" strokeLinecap="round" opacity="0.25" />
        <g transform="translate(0 26)">
          {[-1, 1].map((d) => (
            <g key={d}>
              <path d={`M0 0 L${d * 4} 10 L${d * 8} 18`} stroke={s.w2} strokeWidth="2.4" fill="none" strokeLinecap="round">
                <animate attributeName="d" values={`M0 0 L${d * 4} 10 L${d * 8} 18;M0 0 L${d * 6} 9 L${d * 6} 18;M0 0 L${d * 4} 10 L${d * 8} 18`} dur="1.4s" begin={`${d * 0.3}s`} repeatCount="indefinite" />
              </path>
              <path d={`M0 0 C${d * 4} -6 ${d * 11} -5 ${d * 10} 0 C${d * 11} 5 ${d * 4} 6 0 0 Z`} fill={s.w2} stroke={s.edge} strokeWidth="0.7" />
            </g>
          ))}
          <circle r="2" fill={s.spot} stroke={s.edge} strokeWidth="0.6" />
        </g>
        <g transform="translate(0 -12)">
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={flying ? '0.6s' : '3.6s'} repeatCount="indefinite" />
            {[s.w1, s.w2, s.w1, s.w2].map(blade)}
          </g>
          <circle r="11.5" fill={s.body} stroke={s.edge} strokeWidth="1.1" />
          <circle r="11.5" fill="none" stroke={s.spot} strokeWidth="1.2" strokeDasharray="1.6 2.2" opacity="0.8" />
          <LunaFace y={-1} w={4.6} eye={s.eye} blush={s.spot} blink={4.4} />
        </g>
      </g>
    </Frame>
  );
}

/** Little Zeppelin (Legendary, Sky Voyage): Luna is a chubby airship with her face at the nose and two antennae on top,
 *  ribbed like a lantern, a gondola with lit windows hanging beneath, fins at the tail, the propeller whirring and
 *  puffing, and a pennant flying from the tail. */
export function ZeppelinLuna({ s, size, style, className, flying }: P) {
  const id = useId().replace(/:/g, '');
  const hull = `h${id}`, clip = `c${id}`;
  const rib = (x: number) => { const h = 19 * Math.sqrt(1 - (x / 42) ** 2); return `M${x} ${-14 - h} A6 ${h} 0 0 1 ${x} ${-14 + h}`; };
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={
      <>
        <linearGradient id={hull} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <clipPath id={clip}><ellipse cx="0" cy="-14" rx="42" ry="19" /></clipPath>
      </>
    }>
      <PassingClouds />
      <g>
        <animateTransform attributeName="transform" type="translate" values={DRIFT} dur={flying ? '2.4s' : '5s'} repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-3 0 -6;3 0 -6;-3 0 -6" dur="4.2s" repeatCount="indefinite" />
          {/* exhaust puffs from the propeller */}
          {[0, 1, 2].map((k) => (
            <circle key={k} cx="-52" cy="-14" r="2.4" fill="#ffffff" opacity="0">
              <animate attributeName="cx" values="-52;-72" dur="1.8s" begin={`${k * 0.6}s`} repeatCount="indefinite" />
              <animate attributeName="r" values="2;5.4" dur="1.8s" begin={`${k * 0.6}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0.7;0" dur="1.8s" begin={`${k * 0.6}s`} repeatCount="indefinite" />
            </circle>
          ))}
          {/* the pennant from the tail */}
          <path d="M-46 -30 L-66 -34 L-62 -29 L-66 -24 Z" fill={s.spot} stroke={s.edge} strokeWidth="0.6" strokeLinejoin="round">
            <animate attributeName="d" values="M-46 -30 L-66 -34 L-62 -29 L-66 -24 Z;M-46 -30 L-65 -31 L-61 -27 L-66 -21 Z;M-46 -30 L-66 -34 L-62 -29 L-66 -24 Z" dur="0.9s" repeatCount="indefinite" />
          </path>
          <line x1="-46" y1="-30" x2="-40" y2="-28" stroke={s.edge} strokeWidth="0.8" />
          {/* gondola, hung under the hull */}
          <g stroke={s.edge} strokeWidth="0.8">{[-9, -3, 3, 9].map((x) => <line key={x} x1={x * 1.4} y1="3" x2={x} y2="9" />)}</g>
          <path d="M-14 9 L14 9 Q14 18 8 19 L-8 19 Q-14 18 -14 9 Z" fill={s.edge} stroke={s.edge} strokeWidth="0.8" />
          <rect x="-14" y="8" width="28" height="2.6" rx="1.2" fill={s.spot} />
          {[-8, 0, 8].map((x, k) => (
            <circle key={x} cx={x} cy="14" r="2.3" fill="#ffe8a0">
              <animate attributeName="fill" values="#ffe8a0;#fff6d0;#ffe8a0" dur="2.2s" begin={`${k * 0.5}s`} repeatCount="indefinite" />
            </circle>
          ))}
          {/* fins */}
          <path d="M-30 -28 L-48 -40 L-50 -26 L-38 -22 Z" fill={s.spot} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
          <path d="M-30 0 L-48 12 L-50 -2 L-38 -6 Z" fill={s.spot} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
          {/* propeller: a hub and two blades whirring */}
          <circle cx="-44" cy="-14" r="2.6" fill={s.edge} />
          <ellipse cx="-47" cy="-14" rx="1.8" ry="11" fill={s.body} stroke={s.edge} strokeWidth="0.7" opacity="0.85">
            <animate attributeName="ry" values="11;1;11" dur={flying ? '0.12s' : '0.3s'} repeatCount="indefinite" />
          </ellipse>
          {/* the hull: her */}
          <ellipse cx="0" cy="-14" rx="42" ry="19" fill={`url(#${hull})`} />
          <g clipPath={`url(#${clip})`}>
            {[-28, -14, 0, 14].map((x) => <path key={x} d={rib(x)} stroke={s.w2} strokeWidth="0.9" fill="none" opacity="0.7" />)}
            <rect x="-44" y="-12" width="88" height="5" fill={s.spot} opacity="0.85" />
            <rect x="-44" y="-12" width="88" height="1" fill="#ffffff" opacity="0.6" />
          </g>
          <ellipse cx="0" cy="-14" rx="42" ry="19" fill="none" stroke={s.edge} strokeWidth="1.2" />
          <path d="M-24 -29 C-10 -33 8 -33 20 -30" stroke="#ffffff" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.75" />
          <path d="M-30 -14 L-48 -14 L-50 -8 L-36 -10 Z" fill={s.spot} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
          {[-1, 1].map((d) => (
            <path key={d} d={`M${20 + d * 3} -31 C${21 + d * 5} -38 ${24 + d * 9} -42 ${28 + d * 10} -41 C${30 + d * 11} -40 ${29 + d * 10} -37 ${27 + d * 8.6} -38`} stroke={s.edge} strokeWidth="1.2" fill="none" strokeLinecap="round">
              <animateTransform attributeName="transform" type="rotate" values={`-5 20 -31;6 20 -31;-5 20 -31`} dur="2.4s" begin={`${d * 0.3}s`} repeatCount="indefinite" />
            </path>
          ))}
          <g transform="translate(24 -17)"><LunaFace w={5.6} eye={s.eye} blush={s.spot} blink={4.8} /></g>
        </g>
      </g>
    </Frame>
  );
}

const CLOUD: [number, number, number][] = [[-20, 4, 12], [-8, -6, 14], [8, -9, 16], [21, 2, 12], [-10, 9, 12], [9, 9, 13]];

/** Sky Voyage Epics (Sunny cloud, Rainbow cloud, Rain cloud, Paper plane): Luna is a fluffy little cloud with a face and
 *  two tiny wings, bobbing along. Each one brings something: the sun peeking out behind her, a rainbow arching over her,
 *  a patter of rain under her, or a paper plane looping round her. */
export function CloudLuna({ s, size, style, className, flying }: P) {
  const id = useId().replace(/:/g, '');
  const fill = `f${id}`;
  const acc = s.acc;
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={
      <linearGradient id={fill} gradientUnits="userSpaceOnUse" x1="0" y1="-26" x2="0" y2="24"><stop offset="0" stopColor={s.w1} /><stop offset="0.55" stopColor={s.body} /><stop offset="1" stopColor={s.w2} /></linearGradient>
    }>
      {acc === 'sun' && (
        <g transform="translate(18 -20)">
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="16s" repeatCount="indefinite" />
            {Array.from({ length: 12 }, (_, k) => <path key={k} d="M0 -15 L2.4 -24 L-2.4 -24 Z" fill="#ffc83a" transform={`rotate(${k * 30})`} />)}
          </g>
          <circle r="13" fill="#ffd84a" stroke="#e8a020" strokeWidth="1" />
          <circle r="13" fill="#ffe98a" opacity="0.5"><animate attributeName="r" values="13;15;13" dur="2.4s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.5;0;0.5" dur="2.4s" repeatCount="indefinite" /></circle>
        </g>
      )}
      {acc === 'rainbow' && (
        <g>
          {['#ff8a8a', '#ffc86a', '#ffe86a', '#8ae8a8', '#8ac8ff', '#b89aff'].map((c, k) => (
            <path key={c} d={`M${-40 + k * 3.4} 8 A${40 - k * 3.4} ${42 - k * 3.4} 0 0 1 ${40 - k * 3.4} 8`} stroke={c} strokeWidth="3.6" fill="none" opacity="0.9" />
          ))}
          {[[-34, -24], [32, -30], [0, -46]].map(([x, y], k) => <path key={k} d={R4} transform={`translate(${x} ${y})`} fill="#ffffff"><animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" begin={`${k * 0.6}s`} repeatCount="indefinite" /></path>)}
        </g>
      )}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur={flying ? '1.4s' : '3s'} repeatCount="indefinite" />
        {/* tiny wings */}
        {[-1, 1].map((d) => (
          <g key={d} transform={`translate(${d * 30} -2) scale(${d} 1)`}>
            <path d="M0 0 C6 -8 14 -10 16 -6 C12 -5 14 -1 10 0 C12 2 8 5 0 3 Z" fill="#ffffff" stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round">
              <animateTransform attributeName="transform" type="rotate" values="10;-20;10" dur={flying ? '0.3s' : '0.7s'} repeatCount="indefinite" />
            </path>
          </g>
        ))}
        {/* the cloud: drawn outline first, then filled, so the bumps join into one soft shape */}
        {CLOUD.map(([x, y, r], k) => <circle key={`o${k}`} cx={x} cy={y} r={r} fill={s.edge} stroke={s.edge} strokeWidth="2.4" />)}
        {CLOUD.map(([x, y, r], k) => <circle key={`f${k}`} cx={x} cy={y} r={r} fill={`url(#${fill})`} />)}
        <path d="M-14 -14 C-10 -19 -4 -20 0 -19" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.9" />
        <LunaFace y={2} w={7} eye={s.eye} blush={s.spot} />
        {acc === 'drop' && (
          <g>
            {[-14, -4, 6, 16].map((x, k) => (
              <path key={x} d="M0 -3 C2 0 2.6 1.6 2.6 2.4 A2.6 2.6 0 0 1 -2.6 2.4 C-2.6 1.6 -2 0 0 -3 Z" fill={s.spot} stroke="#3a7ab0" strokeWidth="0.4" opacity="0">
                <animateTransform attributeName="transform" type="translate" values={`${x} 22;${x - 2} 52`} dur="0.9s" begin={`${-k * 0.28}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.75;1" dur="0.9s" begin={`${-k * 0.28}s`} repeatCount="indefinite" />
              </path>
            ))}
          </g>
        )}
      </g>
      {acc === 'plane' && (
        <g>
          <ellipse cx="0" cy="0" rx="50" ry="36" fill="none" stroke={s.edge} strokeWidth="0.7" strokeDasharray="2 3" opacity="0.5" />
          <g>
            <animateMotion path="M50 0 A50 36 0 1 1 -50 0 A50 36 0 1 1 50 0" dur="5s" repeatCount="indefinite" rotate="auto" />
            <g transform="rotate(90)">
              <path d="M0 -9 L5 6 L0 3 L-5 6 Z" fill="#ffffff" stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
              <path d="M0 -9 L0 3" stroke={s.edge} strokeWidth="0.6" />
              <path d="M0 3 L1.6 5" stroke={s.spot} strokeWidth="1" />
            </g>
          </g>
        </g>
      )}
    </Frame>
  );
}

/* ------------------------------------------------------------------------------------------ Dandelion Breeze */

/** one dandelion seed: a fluffy parachute of hairs on a fine stalk, with the seed at its foot (drawn pointing up) */
function Seed({ c, edge }: { c: string; edge: string }) {
  return (
    <g>
      {[-60, -35, -12, 12, 35, 60].map((a) => <line key={a} x1="0" y1="0" x2="0" y2="-5" stroke={c} strokeWidth="0.55" transform={`rotate(${a})`} />)}
      <circle r="0.9" fill={c} />
      <line x1="0" y1="0" x2="0" y2="7" stroke={c} strokeWidth="0.45" />
      <ellipse cx="0" cy="8.6" rx="0.9" ry="1.8" fill={edge} />
    </g>
  );
}

/** Dandelion (Mythical, Dandelion Breeze): Luna is a dandelion clock, a soft ball of seeds round her face on a long
 *  green stem with toothed leaves; every few seconds a seed lets go and floats off on the breeze, and grows back. Her
 *  show: a gust blows a whole cloud of seeds away while she shuts her eyes, then the ball fills in again. In Deep Cover
 *  a wrong guess shakes three seeds loose, she droops when the light is lost; climbing, a trail of seeds streams away
 *  below her. */
export function DandelionLuna({ s, size, style, className, idle = 0, flying, mood, rising }: P) {
  const showing = idle > 0;
  const N = 26;
  const loose = new Set([3, 10, 17, 23]);
  const fil = Array.from({ length: N }, (_, k) => { const a = (k / N) * Math.PI * 2 - Math.PI / 2; return { k, a, x: Math.cos(a), y: Math.sin(a) }; });
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth>
      {rising && <Updraft />}
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -2;0 2;0 -2" dur={flying ? '1.6s' : '3.4s'} repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-5 0 58;5 0 58;-5 0 58" dur="4s" repeatCount="indefinite" />
          {mood === 'lost' && <animateTransform attributeName="transform" type="rotate" values="0 0 58;22 0 58" dur="1.4s" fill="freeze" additive="sum" />}
          {showing && <animateTransform attributeName="transform" type="rotate" values="0 0 58;0 0 58;8 0 58;-4 0 58;2 0 58;0 0 58" keyTimes="0;0.2;0.3;0.42;0.55;1" dur="4.6s" fill="freeze" additive="sum" />}
          {/* stem and leaves */}
          <path d="M0 0 C4 18 -4 38 1 60" stroke="#5a9a3a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M0 0 C4 18 -4 38 1 60" stroke="#9ad86a" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.7" />
          {[-1, 1].map((d) => (
            <g key={d} transform={`translate(0 52) scale(${d} 1)`}>
              <path d="M0 0 L8 -4 L7 -1 L14 -7 L13 -3 L21 -10 L20 -5 L28 -12 C26 -2 16 4 0 4 Z" fill="#6aaa44" stroke="#3a6a24" strokeWidth="0.8" strokeLinejoin="round">
                <animateTransform attributeName="transform" type="rotate" values="0;-6;0" dur="2.6s" begin={`${d * 0.4}s`} repeatCount="indefinite" />
              </path>
            </g>
          ))}
          {/* the clock: hairs out from her face, each ending in a tuft */}
          <g transform="translate(0 -12)">
            <circle r="38" fill={s.w2} opacity="0.12" />
            <g>
              {showing && <animate attributeName="opacity" values="1;1;0.25;0.25;1" keyTimes="0;0.25;0.4;0.7;0.95" dur="4.6s" fill="freeze" />}
              {fil.map(({ k, x, y }) => {
                const r = 34 + (k % 3) * 2;
                return (
                  <g key={k} opacity="1">
                    {loose.has(k) && <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.5;0.52;0.85;1" dur="7s" begin={`${-k * 0.9}s`} repeatCount="indefinite" />}
                    <line x1={x * 11} y1={y * 11} x2={x * r} y2={y * r} stroke="#ffffff" strokeWidth="0.6" opacity="0.75" />
                    <g transform={`translate(${x * r} ${y * r}) rotate(${(Math.atan2(y, x) * 180) / Math.PI + 90})`}>
                      {[-55, -28, 0, 28, 55].map((a) => <line key={a} x1="0" y1="0" x2="0" y2="-4.6" stroke={s.w1} strokeWidth="0.6" transform={`rotate(${a})`} />)}
                      <circle r="1" fill="#ffffff" />
                    </g>
                  </g>
                );
              })}
            </g>
            {/* a seed letting go and drifting off on the breeze, now and then */}
            {!rising && fil.filter(({ k }) => loose.has(k)).map(({ k, x, y }) => (
              <g key={`lo${k}`} opacity="0">
                <animateMotion path={`M${x * 36} ${y * 36} c${12 + k} -8 ${24 + k} ${-4 - k % 5} ${44 + k} -${18 + (k % 4) * 6}`} keyPoints="0;0;1;1" keyTimes="0;0.5;0.85;1" calcMode="linear" dur="7s" begin={`${-k * 0.9}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5;0.52;0.75;0.85;1" dur="7s" begin={`${-k * 0.9}s`} repeatCount="indefinite" />
                <g transform="rotate(30)"><Seed c="#ffffff" edge={s.edge} /></g>
              </g>
            ))}
            <circle r="12" fill={s.body} stroke={s.edge} strokeWidth="0.9" />
            {Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return <circle key={k} cx={Math.cos(a) * 10.4} cy={Math.sin(a) * 10.4} r="1.1" fill={s.spot} opacity="0.7" />; })}
            {showing ? (
              <g>
                <path d="M-7.6 -1 q2.6 2 5 0 M2.6 -1 q2.6 2 5 0" stroke={s.eye} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                <ellipse cx="0" cy="4.4" rx="1.8" ry="2.2" fill={s.eye} />
              </g>
            ) : <Face s={s} y={-1} w={5} mood={mood} />}
          </g>
        </g>
        {/* the show: a gust takes a cloud of seeds away */}
        {showing && Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; const x0 = Math.cos(a) * 30, y0 = -12 + Math.sin(a) * 30; return (
          <g key={`g${k}`} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`${x0} ${y0};${x0} ${y0};${x0 + 70 + (k % 4) * 10} ${y0 - 30 - (k % 3) * 12}`} keyTimes="0;0.25;0.8" dur="4.6s" fill="freeze" />
            <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.25;0.28;0.65;0.8" dur="4.6s" fill="freeze" />
            <g transform={`rotate(${50 + (k % 5) * 10})`}><Seed c="#ffffff" edge={s.edge} /></g>
          </g>
        ); })}
        {showing && [0, 1, 2].map((k) => (
          <path key={`wl${k}`} d={`M-60 ${-30 + k * 18} q30 -6 60 0 t60 0`} stroke="#ffffff" strokeWidth="1.2" fill="none" opacity="0">
            <animate attributeName="opacity" values="0;0;0.7;0" keyTimes="0;0.22;0.35;0.6" dur="4.6s" fill="freeze" />
          </path>
        ))}
        {/* climbing: seeds streaming away below her */}
        {rising && Array.from({ length: 6 }, (_, k) => (
          <g key={`r${k}`} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`${(k - 2.5) * 10} 10;${(k - 2.5) * 22} 80`} dur="1.2s" begin={`${-k * 0.2}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="1.2s" begin={`${-k * 0.2}s`} repeatCount="indefinite" />
            <g transform="rotate(180)"><Seed c="#ffffff" edge={s.edge} /></g>
          </g>
        ))}
        <Emote mood={mood} y={-54} w={30} miss={
          <g>
            {[[-26, -40, -40, 0], [24, -44, 30, 0.1], [30, -20, 50, 0.2]].map(([x, y, dx, d], k) => (
              <g key={k} opacity="0">
                <animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x + dx} ${y - 30}`} dur="1.4s" begin={`${d}s`} fill="freeze" />
                <animate attributeName="opacity" values="0;1;0" dur="1.4s" begin={`${d}s`} fill="freeze" />
                <Seed c="#ffffff" edge={s.edge} />
              </g>
            ))}
          </g>
        } />
      </g>
    </Frame>
  );
}

/** Hummingbird (Mythical, Dandelion Breeze): Luna is a tiny hummingbird seen from the side, a shimmering green back, a
 *  ruby throat that flashes, a long fine beak and a fan of tail feathers, her wings a blur as she hovers and bobs. Her
 *  show: a flower opens in front of her, she darts in to sip and hearts float up. In Deep Cover a wrong guess knocks a
 *  feather loose; climbing, she points her beak at the moon and leaves a trail of sparkles. */
export function HummingLuna({ s, size, style, className, idle = 0, flying, mood, rising }: P) {
  const id = useId().replace(/:/g, '');
  const back = `b${id}`, throat = `t${id}`;
  const showing = idle > 0;
  const face = mood && mood !== 'hurry' ? mood : undefined;
  const flap = rising || flying ? '0.07s' : '0.11s';
  const wing = 'M0 0 C-4 -14 -16 -30 -32 -34 C-26 -26 -18 -14 -8 2 Z';
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth defs={
      <>
        <linearGradient id={back} x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="0.6" stopColor={s.w2} /><stop offset="1" stopColor={s.edge} /></linearGradient>
        <linearGradient id={throat} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={s.spot} /><stop offset="0.5" stopColor="#ffb0d8" /><stop offset="1" stopColor={s.spot} />
          <animate attributeName="x1" values="0;1;0" dur="2.4s" repeatCount="indefinite" />
        </linearGradient>
      </>
    }>
      {rising && <Updraft />}
      {showing && (
        <g transform="translate(56 -12)">
          <g>
            <animateTransform attributeName="transform" type="scale" values="0;0;1;1;0" keyTimes="0;0.08;0.2;0.82;1" dur="4.6s" fill="freeze" />
            <path d="M0 0 C2 14 -2 30 2 44" stroke="#5a9a3a" strokeWidth="2" fill="none" />
            <path d="M1 22 C8 16 14 18 16 22 C10 24 6 24 1 22 Z" fill="#6aaa44" />
            {[-40, -15, 15, 40].map((a) => <path key={a} d="M0 0 C-5 -8 -4 -16 0 -20 C4 -16 5 -8 0 0 Z" fill={a % 2 ? '#ff7ab0' : '#ff9ac8'} stroke="#b83a6a" strokeWidth="0.6" transform={`rotate(${a - 90})`} />)}
            <circle r="3" fill="#ffe07a" />
          </g>
        </g>
      )}
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -2;1 2;0 -2" dur="0.8s" repeatCount="indefinite" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values={rising ? '-26 0 0;-30 0 0;-26 0 0' : '-3 0 0;3 0 0;-3 0 0'} dur="2.6s" repeatCount="indefinite" />
          {showing && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;10 4;8 4;10 4;0 0" keyTimes="0;0.2;0.3;0.55;0.7;0.85" dur="4.6s" fill="freeze" additive="sum" />}
          {/* the far wing, a blur behind her */}
          <g transform="translate(-2 -10)">
            <path d={wing} fill={s.w2} opacity="0.45">
              <animateTransform attributeName="transform" type="rotate" values="-36;34;-36" dur={flap} repeatCount="indefinite" />
            </path>
          </g>
          {/* tail feathers */}
          {[-18, 0, 18].map((a) => <path key={a} d="M0 0 C-3 6 -4 14 -2 20 C1 15 3 7 0 0 Z" fill={a ? s.w2 : s.edge} stroke={s.edge} strokeWidth="0.6" transform={`translate(-18 12) rotate(${30 + a})`} />)}
          {/* body */}
          <path d="M6 -20 C-8 -20 -22 -4 -22 10 C-22 18 -14 20 -6 16 C6 10 16 2 20 -6 Z" fill={`url(#${back})`} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
          <path d="M14 -2 C6 8 -6 15 -16 16 C-10 10 0 4 8 -4 Z" fill={s.body} opacity="0.9" />
          <circle cx="12" cy="-12" r="11" fill={`url(#${back})`} stroke={s.edge} strokeWidth="1" />
          <path d="M4 -4 C10 -2 18 -4 21 -9 C22 -3 16 4 8 3 Z" fill={`url(#${throat})`} />
          <path d="M8 -22 C12 -24 17 -23 19 -20" stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.6" />
          {/* beak */}
          <path d="M21 -13 L48 -16 L21 -10 Z" fill={s.edge} stroke={s.edge} strokeWidth="0.6" strokeLinejoin="round" />
          {/* her eye: big and shiny, or the face she pulls */}
          {face ? <MoodEye x={14} y={-13} r={3.4} side={1} mood={face} ink={s.eye} /> : (
            <g transform="translate(0 -13)"><g>
              <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.1;1 1;1 1" keyTimes="0;0.9;0.94;0.98;1" dur="4.4s" repeatCount="indefinite" />
              <g transform="translate(0 13)">
                <ellipse cx="14" cy="-13" rx="3.8" ry="4.3" fill={s.eye} />
                <circle cx="15.3" cy="-14.6" r="1.5" fill="#fff" />
                <circle cx="13" cy="-11.6" r="0.7" fill="#fff" opacity="0.8" />
              </g>
            </g></g>
          )}
          <ellipse cx="17" cy="-6" rx="3" ry="1.6" fill="#ffb0c8" opacity="0.7" />
          {/* her antennae, a Luna to the end */}
          <path d="M8 -22 C6 -30 10 -34 14 -33 C16 -32 15 -30 13 -30.6" stroke={s.edge} strokeWidth="1" fill="none" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" values="-6 8 -22;6 8 -22;-6 8 -22" dur="2.2s" repeatCount="indefinite" />
          </path>
          {/* the near wing: a blur with a solid wing through it */}
          <g transform="translate(-2 -10)">
            <path d={wing} fill={s.w1} opacity="0.22" transform="rotate(-34)" />
            <path d={wing} fill={s.w1} opacity="0.22" transform="rotate(30)" />
            <path d={wing} fill={s.w1} stroke={s.edge} strokeWidth="0.7" opacity="0.9">
              <animateTransform attributeName="transform" type="rotate" values="-34;30;-34" dur={flap} repeatCount="indefinite" />
            </path>
          </g>
          {mood === 'miss' && (
            <path d="M0 -3 C2 0 2 4 0 7 C-2 4 -2 0 0 -3 Z" fill={s.w1} stroke={s.edge} strokeWidth="0.5" opacity="0">
              <animateTransform attributeName="transform" type="translate" values="-10 4;-18 22;-12 40;-20 58" dur="1.6s" fill="freeze" />
              <animate attributeName="opacity" values="1;1;0" dur="1.6s" fill="freeze" />
            </path>
          )}
        </g>
        {showing && [0, 1, 2].map((k) => (
          <path key={`h${k}`} d="M0 2 C-4 -2 -4 -6 0 -4 C4 -6 4 -2 0 2 Z" fill="#ff7ab0" opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`${40 + k * 6} 0;${36 + k * 10} -40`} dur="1.6s" begin={`${1.6 + k * 0.4}s`} fill="freeze" />
            <animate attributeName="opacity" values="0;1;0" dur="1.6s" begin={`${1.6 + k * 0.4}s`} fill="freeze" />
          </path>
        ))}
        {rising && Array.from({ length: 5 }, (_, k) => (
          <path key={`sp${k}`} d={R4} fill={k % 2 ? s.w1 : s.spot} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`${-14 + k * 3} 16;${-24 + k * 8} 70`} dur="0.9s" begin={`${-k * 0.18}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0" dur="0.9s" begin={`${-k * 0.18}s`} repeatCount="indefinite" />
          </path>
        ))}
        <Emote mood={mood} x={10} y={-44} w={22} />
      </g>
    </Frame>
  );
}

/** Ladybug (Legendary, Dandelion Breeze): Luna is a round ladybug seen from the front, big shiny eyes on her dark head,
 *  antennae bobbing, little legs pedalling; now and then her red shell cracks open and her wings flicker, and when she
 *  flies it opens wide and the wings buzz. */
export function LadybugLuna({ s, size, style, className, flying }: P) {
  const id = useId().replace(/:/g, '');
  const shell = `s${id}`, wing = `w${id}`;
  const half = 'M0 -10 C-18 -10 -30 4 -30 18 C-30 32 -16 40 0 40 Z';
  const spots: [number, number, number][] = [[-12, 4, 4.4], [-21, 19, 4], [-10, 27, 3.8]];
  const open = (d: number) => flying
    ? <animateTransform attributeName="transform" type="rotate" values={`${d * 24} 0 -8`} dur="1s" fill="freeze" />
    : <animateTransform attributeName="transform" type="rotate" values={`0 0 -8;0 0 -8;${d * 12} 0 -8;${d * 12} 0 -8;0 0 -8`} keyTimes="0;0.7;0.76;0.9;0.96" dur="6s" repeatCount="indefinite" />;
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={
      <>
        <radialGradient id={shell} cx="35%" cy="25%" r="85%"><stop offset="0" stopColor={s.w1} /><stop offset="0.7" stopColor={s.w2} /><stop offset="1" stopColor={s.edge} /></radialGradient>
        <linearGradient id={wing} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.75" /><stop offset="1" stopColor="#d8ecff" stopOpacity="0.35" /></linearGradient>
      </>
    }>
      <g>
        <animateTransform attributeName="transform" type="translate" values={DRIFT} dur={flying ? '2s' : '4.6s'} repeatCount="indefinite" />
        {/* legs */}
        {[-1, 1].map((d) => [6, 16, 26].map((y, k) => (
          <path key={`${d}${y}`} d={`M${d * 24} ${y} q${d * 8} 2 ${d * 10} 8`} stroke={s.body} strokeWidth="2" fill="none" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" values={`-8 ${d * 24} ${y};8 ${d * 24} ${y};-8 ${d * 24} ${y}`} dur="0.8s" begin={`${k * 0.2 + (d > 0 ? 0.1 : 0)}s`} repeatCount="indefinite" />
          </path>
        )))}
        {/* wings, under the shell */}
        <g opacity={flying ? 1 : 0}>
          {!flying && <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.7;0.76;0.9;0.96" dur="6s" repeatCount="indefinite" />}
          {[-1, 1].map((d) => (
            <g key={d} transform={`scale(${d} 1)`}>
              <path d="M2 -6 C14 -26 40 -30 50 -14 C44 2 20 10 4 6 Z" fill={`url(#${wing})`} stroke="#a8c8e8" strokeWidth="0.6">
                <animateTransform attributeName="transform" type="rotate" values="-8 2 0;10 2 0;-8 2 0" dur="0.09s" repeatCount="indefinite" />
              </path>
              <path d="M6 -2 C18 -12 34 -16 46 -14 M10 2 C22 -2 34 -4 44 -8" stroke="#a8c8e8" strokeWidth="0.5" fill="none" />
            </g>
          ))}
        </g>
        {/* the shell: two halves */}
        {[-1, 1].map((d) => (
          <g key={d}>
            {open(d)}
            <g transform={`scale(${d} 1)`}>
              <path d={half} fill={`url(#${shell})`} stroke={s.edge} strokeWidth="1.1" strokeLinejoin="round" />
              {spots.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill={s.spot} />)}
              <path d="M-8 -4 C-16 -2 -22 4 -24 10" stroke="#ffffff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.55" />
            </g>
          </g>
        ))}
        {/* head and face */}
        {[-1, 1].map((d) => (
          <g key={`a${d}`}>
            <animateTransform attributeName="transform" type="rotate" values={`${-d * 5} ${d * 5} -28;${d * 7} ${d * 5} -28;${-d * 5} ${d * 5} -28`} dur="1.8s" repeatCount="indefinite" />
            <path d={`M${d * 5} -28 C${d * 7} -38 ${d * 12} -44 ${d * 17} -46`} stroke={s.body} strokeWidth="1.5" fill="none" strokeLinecap="round" />
            <circle cx={d * 17.6} cy="-46.4" r="2.6" fill={s.body} />
          </g>
        ))}
        <ellipse cx="0" cy="-17" rx="16" ry="13.4" fill={s.body} stroke={s.edge} strokeWidth="1" />
        <path d="M-9 -27 C-5 -29.6 2 -29.6 6 -28" stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.35" />
        {[-6.2, 6.2].map((x) => (
          <g key={x}>
            <g transform="translate(0 -18)"><g>
              <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.1;1 1;1 1" keyTimes="0;0.9;0.94;0.98;1" dur="5s" repeatCount="indefinite" />
              <g transform="translate(0 18)">
                <ellipse cx={x} cy="-18" rx="4.4" ry="5" fill={s.eye} />
                <ellipse cx={x + 0.6} cy="-17.4" rx="2.8" ry="3.3" fill={s.edge} />
                <circle cx={x + 1.6} cy="-19" r="1.3" fill="#ffffff" />
              </g>
            </g></g>
            <ellipse cx={x * 1.5} cy="-10.4" rx="2.8" ry="1.5" fill="#ff8aa8" opacity="0.7" />
          </g>
        ))}
        <path d="M-2.4 -10.6 q1.2 1.5 2.4 0 q1.2 1.5 2.4 0" stroke="#ffffff" strokeWidth="1" fill="none" strokeLinecap="round" />
      </g>
    </Frame>
  );
}

/** Tulip Bud (Legendary, Dandelion Breeze): Luna is a tulip bud with her face on the front petal, waving her two long
 *  leaves like arms; every few seconds her petals open, her stamens peep out and pollen sparkles up, then she closes
 *  again. When she flies she stays in full bloom. */
export function TulipLuna({ s, size, style, className, flying }: P) {
  const id = useId().replace(/:/g, '');
  const petal = `p${id}`, inner = `i${id}`;
  const bloom = (d: number) => flying
    ? <animateTransform attributeName="transform" type="rotate" values={`${d * 28} ${d * 4} 8`} dur="1s" fill="freeze" />
    : <animateTransform attributeName="transform" type="rotate" values={`0 ${d * 4} 8;0 ${d * 4} 8;${d * 28} ${d * 4} 8;${d * 28} ${d * 4} 8;0 ${d * 4} 8`} keyTimes="0;0.55;0.65;0.88;1" dur="7s" repeatCount="indefinite" />;
  const bloomOp = flying ? undefined : <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.58;0.66;0.86;0.96" dur="7s" repeatCount="indefinite" />;
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={
      <>
        <linearGradient id={petal} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.w1} /><stop offset="1" stopColor={s.w2} /></linearGradient>
        <linearGradient id={inner} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.w2} /><stop offset="1" stopColor={s.edge} /></linearGradient>
      </>
    }>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-4 0 60;4 0 60;-4 0 60" dur="3.8s" repeatCount="indefinite" />
        {/* stem and leaf arms */}
        <path d="M0 10 C2 28 -2 44 0 62" stroke={s.body} strokeWidth="3.4" fill="none" strokeLinecap="round" />
        {[-1, 1].map((d) => (
          <g key={d} transform={`scale(${d} 1)`}>
            <path d="M0 46 C-12 40 -24 26 -26 8 C-18 16 -10 30 0 40 Z" fill={s.body} stroke="#2a6a2a" strokeWidth="0.9" strokeLinejoin="round">
              <animateTransform attributeName="transform" type="rotate" values="0 0 46;-14 0 46;0 0 46" dur={flying ? '0.6s' : '1.8s'} begin={`${d * 0.3}s`} repeatCount="indefinite" />
            </path>
          </g>
        ))}
        {/* stamens and pollen, when she opens */}
        <g opacity={flying ? 1 : 0}>
          {bloomOp}
          {[-6, 0, 6].map((x) => (
            <g key={x}>
              <line x1={x * 0.4} y1="-20" x2={x} y2="-42" stroke="#3a2a14" strokeWidth="1" />
              <ellipse cx={x} cy="-43" rx="1.8" ry="2.6" fill={s.spot} />
            </g>
          ))}
          {[0, 1, 2, 3].map((k) => (
            <path key={k} d={R4} fill={s.spot} opacity="0">
              <animateTransform attributeName="transform" type="translate" values={`${(k - 1.5) * 6} -44;${(k - 1.5) * 14} -64`} dur="1.4s" begin={`${k * 0.35}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0" dur="1.4s" begin={`${k * 0.35}s`} repeatCount="indefinite" />
            </path>
          ))}
        </g>
        {/* the back petal and the two side petals, which open outward */}
        <path d="M-10 -20 Q0 -50 10 -20 Z" fill={`url(#${inner})`} stroke={s.edge} strokeWidth="0.9" strokeLinejoin="round" />
        {[-1, 1].map((d) => (
          <g key={d}>
            {bloom(d)}
            <path d={d < 0 ? 'M-4 10 C-22 8 -28 -14 -22 -40 Q-14 -28 -4 -22 Z' : 'M4 10 C22 8 28 -14 22 -40 Q14 -28 4 -22 Z'} fill={`url(#${petal})`} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
            <path d={d < 0 ? 'M-8 4 C-18 0 -22 -14 -20 -30' : 'M8 4 C18 0 22 -14 20 -30'} stroke="#ffffff" strokeWidth="0.9" fill="none" opacity="0.4" />
          </g>
        ))}
        {/* the front petal, with her face */}
        <path d="M-18 -26 Q-10 -30 0 -42 Q10 -30 18 -26 C21 -6 16 12 0 12 C-16 12 -21 -6 -18 -26 Z" fill={`url(#${petal})`} stroke={s.edge} strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M-12 -24 C-14 -14 -12 -4 -8 2" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.45" />
        {[-1, 1].map((d) => (
          <path key={`an${d}`} d={`M${d * 2} -40 C${d * 3} -48 ${d * 8} -52 ${d * 12} -50 C${d * 14} -49 ${d * 13} -46 ${d * 10.6} -47`} stroke={s.edge} strokeWidth="1.2" fill="none" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" values={`${-d * 5} 0 -40;${d * 6} 0 -40;${-d * 5} 0 -40`} dur="2.4s" repeatCount="indefinite" />
          </path>
        ))}
        <LunaFace y={-12} w={6} eye={s.eye} blush="#ff7aa0" blink={4.6} />
      </g>
    </Frame>
  );
}

/** the petals of a Dandelion Breeze Epic, by flower */
function Petals({ acc, s, grad }: { acc?: string; s: MothSkin; grad: string }) {
  const g = `url(#${grad})`;
  if (acc === 'daisy') return <>{Array.from({ length: 16 }, (_, k) => <ellipse key={k} cx="0" cy="-24" rx="3.8" ry="11" fill={g} stroke={s.edge} strokeWidth="0.5" transform={`rotate(${k * 22.5})`} />)}</>;
  if (acc === 'clover') return (
    <>
      {[45, 135, 225, 315].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M0 -10 C-4 -16 -17 -18 -17 -28 C-17 -35 -8 -37 -4 -33 C-2 -31 0 -29 0 -27 C0 -29 2 -31 4 -33 C8 -37 17 -35 17 -28 C17 -18 4 -16 0 -10 Z" fill={g} stroke={s.edge} strokeWidth="0.8" strokeLinejoin="round" />
          <path d="M-7 -24 Q0 -20 7 -24" stroke="#ffffff" strokeWidth="1.2" fill="none" opacity="0.7" />
        </g>
      ))}
    </>
  );
  if (acc === 'violet') return (
    <>
      {[[-35, 1.15, s.w1], [35, 1.15, s.w1], [-110, 1, s.w2], [110, 1, s.w2], [180, 1.05, s.w2]].map(([a, sc, c], k) => (
        <g key={k} transform={`rotate(${a}) scale(${sc})`}>
          <path d="M0 -8 C-12 -12 -14 -30 0 -32 C14 -30 12 -12 0 -8 Z" fill={c as string} stroke={s.edge} strokeWidth="0.7" />
          {(a as number) > 90 || (a as number) < -90 ? [-3, 0, 3].map((x) => <line key={x} x1={x * 0.4} y1="-12" x2={x} y2="-22" stroke={s.edge} strokeWidth="0.7" opacity="0.7" />) : null}
        </g>
      ))}
    </>
  );
  // sakura: five notched petals
  return <>{Array.from({ length: 5 }, (_, k) => (
    <g key={k} transform={`rotate(${k * 72})`}>
      <path d="M0 -10 C-12 -14 -15 -28 -8 -34 L0 -30 L8 -34 C15 -28 12 -14 0 -10 Z" fill={g} stroke={s.edge} strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M0 -12 L0 -24 M-3 -14 L-4 -22 M3 -14 L4 -22" stroke={s.edge} strokeWidth="0.5" opacity="0.5" />
    </g>
  ))}</>;
}

/** Dandelion Breeze Epics (Blossom, Daisy, Clover, Violet): Luna is a flower with her face at its heart, her petals
 *  turning slowly, flapping two leaves for wings and shedding a petal now and then. */
export function BloomLuna({ s, size, style, className, flying }: P) {
  const id = useId().replace(/:/g, '');
  const grad = `g${id}`;
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={
      <radialGradient id={grad} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="36"><stop offset="0.25" stopColor={s.w2} /><stop offset="1" stopColor={s.w1} /></radialGradient>
    }>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 -3;0 3;0 -3" dur={flying ? '1.4s' : '3.2s'} repeatCount="indefinite" />
        <path d="M0 14 C4 26 -6 34 0 44 C3 48 7 46 6 42" stroke="#5a9a3a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {[-1, 1].map((d) => (
          <g key={d} transform={`translate(${d * 12} 18) scale(${d} 1)`}>
            <path d="M0 0 C8 -10 22 -10 28 -4 C22 4 10 6 0 0 Z" fill="#6aba54" stroke="#2a6a2a" strokeWidth="0.8">
              <animateTransform attributeName="transform" type="rotate" values="10;-24;10" dur={flying ? '0.32s' : '0.8s'} repeatCount="indefinite" />
            </path>
          </g>
        ))}
        <g transform="translate(0 -6)">
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={flying ? '6s' : '22s'} repeatCount="indefinite" />
            <Petals acc={s.acc} s={s} grad={grad} />
          </g>
          <circle r="13" fill={s.body} stroke={s.edge} strokeWidth="1" />
          {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return <circle key={k} cx={Math.cos(a) * 11} cy={Math.sin(a) * 11} r="0.9" fill={s.spot} opacity="0.8" />; })}
          <LunaFace y={0} w={5} eye={s.eye} blush="#ff8aa8" blink={4.8} />
        </g>
        {[0, 1].map((k) => (
          <path key={`f${k}`} d="M0 -3 C3 -3 4 0 0 3 C-4 0 -3 -3 0 -3 Z" fill={s.acc === 'clover' ? '#8ad878' : s.w2} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`${k ? 24 : -22} 0;${k ? 34 : -36} 56`} dur="3.4s" begin={`${k * 1.7}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="3.4s" begin={`${k * 1.7}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
    </Frame>
  );
}
