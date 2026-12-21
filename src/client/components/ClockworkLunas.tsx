import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { MothSkin } from '../lib/cosmetics';
import { Face, Frame } from './BreezeLunas';
import type { LunaMood } from './PassLunaFx';

/* The Clockwork Lunas (5 – 26 April 2027). Luna is brass and springs. The Mythicals are the Pendulum, Luna as the
 * bob of a clock's pendulum swinging in front of its face (her show: the hands race round and the hour strikes in
 * rings of sound), and the Music Box, Luna turning on a little box whose pinned drum plays as notes float up (her
 * show: the lid flies wide and a fountain of notes bursts out). The Legendaries are the Pocket Watch, whose lid
 * swings open on her face, and the Wind-up Key, a tin Luna with a key turning in her back. The four Epics have
 * turning cog wings, each with a little piece of the works (`acc`). */

type P = { s: MothSkin; size?: number; beat?: number; style?: CSSProperties; className?: string; idle?: number; flying?: boolean; mood?: LunaMood; rising?: boolean };
const D = '4.6s';
const cog = (r: number, teeth: number) => {
  let d = '';
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2, a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r * 1.18;
    d += `${i ? 'L' : 'M'}${(Math.cos(a0) * rr).toFixed(2)} ${(Math.sin(a0) * rr).toFixed(2)} L${(Math.cos(a1) * rr).toFixed(2)} ${(Math.sin(a1) * rr).toFixed(2)} `;
  }
  return d + 'Z';
};
function BrassDefs({ id }: { id: string }) {
  return <linearGradient id={`brass${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2c4" /><stop offset="0.45" stopColor="#d8a84a" /><stop offset="1" stopColor="#7a5210" /></linearGradient>;
}
const NOTE = 'M0 0 V-10 L6 -12 V-2 M0 0 a2.4 1.8 0 1 1 -0.01 0 M6 -2 a2.4 1.8 0 1 1 -0.01 0';

export function PendulumLuna({ s, size, style, className, idle = 0, flying, mood, rising }: P) {
  const id = useId().replace(/:/g, '');
  const showing = idle > 0;
  const swing = flying || rising ? '1s' : '2s';
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth defs={<BrassDefs id={id} />}>
      {/* the clock face behind her */}
      <circle cy="-20" r="30" fill="#fbf6e6" stroke={`url(#brass${id})`} strokeWidth="4" />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <path key={i} d={`M${Math.sin(a) * 23} ${-20 - Math.cos(a) * 23} L${Math.sin(a) * 27} ${-20 - Math.cos(a) * 27}`} stroke="#3a2a10" strokeWidth={i % 3 ? 1 : 2.2} />; })}
      <g><animateTransform attributeName="transform" type="rotate" values={showing ? '0 0 -20;0 0 -20;720 0 -20;720 0 -20' : '0 0 -20;360 0 -20'} keyTimes={showing ? '0;0.1;0.45;1' : undefined} dur={showing ? D : '60s'} repeatCount={showing ? undefined : 'indefinite'} fill={showing ? 'freeze' : undefined} /><path d="M0 -20 V-42" stroke="#3a2a10" strokeWidth="1.6" strokeLinecap="round" /></g>
      <g><animateTransform attributeName="transform" type="rotate" values={showing ? '120 0 -20;120 0 -20;180 0 -20;180 0 -20' : '120 0 -20;480 0 -20'} keyTimes={showing ? '0;0.1;0.45;1' : undefined} dur={showing ? D : '720s'} repeatCount={showing ? undefined : 'indefinite'} fill={showing ? 'freeze' : undefined} /><path d="M0 -20 V-34" stroke="#3a2a10" strokeWidth="2.4" strokeLinecap="round" /></g>
      <circle cy="-20" r="2.6" fill={`url(#brass${id})`} />
      {/* the hour striking: rings of sound */}
      {showing && [0, 1, 2].map((k) => (
        <circle key={k} cy="-20" r="30" fill="none" stroke={s.glow} strokeWidth="2" opacity="0">
          <animate attributeName="r" values="30;30;64" keyTimes={`0;${0.45 + k * 0.1};${0.7 + k * 0.1}`} dur={D} fill="freeze" />
          <animate attributeName="opacity" values="0;0;0.9;0" keyTimes={`0;${0.45 + k * 0.1};${0.48 + k * 0.1};${0.7 + k * 0.1}`} dur={D} fill="freeze" />
        </circle>
      ))}
      <g key={idle}>
        {/* the pendulum: a brass rod and Luna as the bob */}
        <g><animateTransform attributeName="transform" type="rotate" values="-18 0 -20;18 0 -20;-18 0 -20" dur={swing} calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite" />
          <path d="M0 -20 V18" stroke={`url(#brass${id})`} strokeWidth="3" />
          {[-1, 1].map((d) => <path key={d} d={`M${d * 4} 26 C${d * 20} 10 ${d * 32} 18 ${d * 26} 32 C${d * 20} 40 ${d * 10} 36 ${d * 4} 32 Z`} fill={s.w1} stroke={s.edge} strokeWidth="0.8"><animateTransform attributeName="transform" type="scale" values="1 1;0.7 1;1 1" dur="0.9s" repeatCount="indefinite" /></path>)}
          <circle cy="30" r="14" fill={`url(#brass${id})`} stroke="#7a5210" strokeWidth="1" />
          <circle cy="30" r="10.6" fill={s.body} />
          <Face s={s} y={29} w={4} mood={mood} />
          {showing && <circle cy="30" r="18" fill={s.glow} opacity="0"><animate attributeName="opacity" values="0;0;0.6;0" keyTimes="0;0.45;0.5;0.8" dur={D} fill="freeze" /></circle>}
        </g>
      </g>
    </Frame>
  );
}

export function MusicBoxLuna({ s, size, style, className, idle = 0, flying, mood }: P) {
  const id = useId().replace(/:/g, '');
  const showing = idle > 0;
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} myth defs={<BrassDefs id={id} />}>
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -1;0 1;0 -1" dur="3.2s" repeatCount="indefinite" />
        {/* the open lid with a mirror */}
        <g>
          <animateTransform attributeName="transform" type="rotate" values={showing ? '0 -26 10;0 -26 10;-18 -26 10;-18 -26 10;0 -26 10' : '0 -26 10;-3 -26 10;0 -26 10'} keyTimes={showing ? '0;0.1;0.2;0.8;0.95' : undefined} dur={showing ? D : '4s'} repeatCount={showing ? undefined : 'indefinite'} fill={showing ? 'freeze' : undefined} />
          <path d="M-26 10 L-30 -30 L30 -30 L26 10 Z" fill="#6a3a1e" stroke="#3a1e0a" strokeWidth="1" />
          <path d="M-22 4 L-25 -25 L25 -25 L22 4 Z" fill="#cfe4f0" opacity="0.6" />
        </g>
        {/* the box with its drum and comb */}
        <rect x="-30" y="10" width="60" height="30" rx="3" fill="#8a4a24" stroke="#3a1e0a" strokeWidth="1" />
        <path d="M-30 18 H30" stroke={`url(#brass${id})`} strokeWidth="2" />
        <rect x="-20" y="24" width="40" height="10" rx="5" fill={`url(#brass${id})`} />
        <g><animateTransform attributeName="transform" type="translate" values="0 0;-6 0" dur="0.8s" repeatCount="indefinite" />{Array.from({ length: 10 }, (_, i) => <circle key={i} cx={-18 + i * 6} cy={i % 2 ? 27 : 31} r="0.9" fill="#5a3a10" />)}</g>
        <circle cx="34" cy="26" r="3" fill={`url(#brass${id})`} /><g transform="translate(34 26)"><g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="3s" repeatCount="indefinite" /><path d="M0 0 H7 M5 -2 H9 V2 H5" stroke="#d8a84a" strokeWidth="1.6" fill="none" /></g></g>
        {/* Luna turning on top */}
        <g transform="translate(0 4)">
          <g><animateTransform attributeName="transform" type="scale" values="1 1;-1 1;1 1" dur={showing ? '0.6s' : '2.4s'} repeatCount="indefinite" />
            {[-1, 1].map((d) => <path key={d} d={`M${d * 3} -10 C${d * 22} -30 ${d * 30} -14 ${d * 20} -4 C${d * 14} 2 ${d * 6} 0 ${d * 3} -4 Z`} fill={s.w1} stroke={s.edge} strokeWidth="0.8" />)}
            <ellipse cy="-8" rx="7" ry="9" fill={s.body} stroke={s.edge} strokeWidth="0.8" />
            <Face s={s} y={-10} w={3} mood={mood} />
          </g>
          <path d="M-6 2 H6" stroke={`url(#brass${id})`} strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
      {/* notes floating up (a fountain of them in the show) */}
      {Array.from({ length: showing ? 9 : 3 }, (_, k) => (
        <path key={k} d={NOTE} fill={k % 2 ? s.spot : s.w2} stroke={k % 2 ? s.spot : s.w2} strokeWidth="1.2" opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${(k % 3 - 1) * 8} 0;${(k % 3 - 1) * (showing ? 40 : 18) + (k % 2 ? 6 : -6)} ${showing ? -70 : -56}`} dur={showing ? '1.6s' : '3s'} begin={`${k * (showing ? 0.25 : 1)}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur={showing ? '1.6s' : '3s'} begin={`${k * (showing ? 0.25 : 1)}s`} repeatCount="indefinite" />
        </path>
      ))}
    </Frame>
  );
}

export function PocketWatchLuna({ s, size, style, className, idle = 0, flying, mood }: P) {
  const id = useId().replace(/:/g, '');
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={<BrassDefs id={id} />}>
      <g key={idle}>
        <animateTransform attributeName="transform" type="rotate" values="-8 0 -40;8 0 -40;-8 0 -40" dur={flying ? '1.2s' : '3s'} repeatCount="indefinite" />
        {/* the chain */}
        <path d="M0 -60 V-38" stroke={`url(#brass${id})`} strokeWidth="2" strokeDasharray="3 1.5" />
        <rect x="-4" y="-40" width="8" height="6" rx="1.5" fill={`url(#brass${id})`} />
        <circle r="28" cy="0" fill={`url(#brass${id})`} stroke="#7a5210" strokeWidth="1.2" />
        <circle r="23" fill="#fbf6e6" />
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <circle key={i} cx={Math.sin(a) * 19} cy={-Math.cos(a) * 19} r={i % 3 ? 0.8 : 1.4} fill="#3a2a10" />; })}
        <g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="10s" repeatCount="indefinite" /><path d="M0 2 V-18" stroke={s.spot} strokeWidth="1" /></g>
        <Face s={s} y={2} w={5} mood={mood} />
        {/* the lid, swinging open and shut */}
        <g transform="translate(-28 0)">
          <g><animateTransform attributeName="transform" type="scale" values="0.08 1;0.08 1;1 1;1 1;0.08 1" keyTimes="0;0.7;0.78;0.88;0.96" dur="6s" repeatCount="indefinite" />
            <circle cx="28" r="27" fill={`url(#brass${id})`} stroke="#7a5210" strokeWidth="1" />
            <circle cx="28" r="19" fill="none" stroke="#7a5210" strokeWidth="0.8" />
            <path d="M20 -6 Q28 -12 36 -6" stroke="#fff2c4" strokeWidth="1.4" fill="none" opacity="0.7" />
          </g>
        </g>
      </g>
    </Frame>
  );
}

export function WindKeyLuna({ s, size, style, className, idle = 0, flying, mood }: P) {
  const id = useId().replace(/:/g, '');
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={<BrassDefs id={id} />}>
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0;0 -2;0 0" dur={flying ? '0.6s' : '1.2s'} repeatCount="indefinite" />
        {/* the key in her back, turning */}
        <g transform="translate(0 -22)">
          <g><animateTransform attributeName="transform" type="scale" values="1 1;0.15 1;1 1" dur="1.6s" repeatCount="indefinite" />
            <path d="M0 0 V-10" stroke={`url(#brass${id})`} strokeWidth="3" />
            <path d="M0 -10 C-14 -10 -16 -24 -6 -24 C-2 -24 0 -18 0 -16 C0 -18 2 -24 6 -24 C16 -24 14 -10 0 -10 Z" fill={`url(#brass${id})`} stroke="#7a5210" strokeWidth="0.8" />
          </g>
        </g>
        {/* tin wings with rivets, ticking up and down */}
        {[-1, 1].map((d) => (
          <g key={d}><animateTransform attributeName="transform" type="rotate" values={`0;${d * -14};0`} dur="0.6s" calcMode="discrete" repeatCount="indefinite" />
            <path d={`M${d * 6} -10 L${d * 36} -26 L${d * 34} 4 L${d * 6} 6 Z`} fill={s.w1} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
            <path d={`M${d * 6} 6 L${d * 28} 10 L${d * 18} 28 L${d * 6} 14 Z`} fill={s.w2} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
            {[[16, -14], [28, -16], [26, -2]].map(([x, y]) => <circle key={x} cx={d * x} cy={y} r="1.2" fill={s.edge} />)}
          </g>
        ))}
        <rect x="-10" y="-22" width="20" height="44" rx="9" fill={s.body} stroke={s.edge} strokeWidth="1.2" />
        <path d="M-10 4 H10 M-10 12 H10" stroke={s.edge} strokeWidth="0.8" opacity="0.6" />
        <Face s={s} y={-8} w={4} mood={mood} />
        {/* little wheels underneath */}
        {[-6, 6].map((x) => <g key={x} transform={`translate(${x} 24)`}><circle r="3.4" fill={`url(#brass${id})`} /><g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="0.8s" repeatCount="indefinite" /><path d="M-3 0 H3" stroke="#7a5210" strokeWidth="0.8" /></g></g>)}
      </g>
    </Frame>
  );
}

export function GearLuna({ s, size, style, className, idle = 0, flying, mood }: P) {
  const id = useId().replace(/:/g, '');
  return (
    <Frame s={s} size={size} style={style} className={className} flying={flying} defs={<BrassDefs id={id} />}>
      <g key={idle}>
        <animateTransform attributeName="transform" type="translate" values="0 -2;0 2;0 -2" dur="3.2s" repeatCount="indefinite" />
        {/* four cog wings turning, each the other way from its neighbour */}
        {[[-20, -14, 16, 1], [20, -14, 16, -1], [-16, 14, 11, -1], [16, 14, 11, 1]].map(([x, y, r, dir], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g><animateTransform attributeName="transform" type="rotate" values={`0;${dir * 360}`} dur={`${flying ? 2 : 6}s`} repeatCount="indefinite" />
              <path d={cog(r, i < 2 ? 10 : 8)} fill={i < 2 ? s.w1 : s.w2} stroke={s.edge} strokeWidth="0.8" />
              <circle r={r * 0.45} fill="none" stroke={s.edge} strokeWidth="0.8" />
              {[0, 1, 2].map((k) => <path key={k} d={`M0 0 L${Math.cos((k / 3) * Math.PI * 2) * r * 0.9} ${Math.sin((k / 3) * Math.PI * 2) * r * 0.9}`} stroke={s.edge} strokeWidth="1.2" />)}
            </g>
          </g>
        ))}
        <ellipse rx="8" ry="18" fill={s.body} stroke={s.edge} strokeWidth="0.9" />
        {[-1, 1].map((d) => <path key={d} d={`M${d * 2} -16 L${d * 8} -28`} stroke={s.edge} strokeWidth="1" strokeLinecap="round" />)}
        <Face s={s} y={-6} w={3.4} mood={mood} />
      </g>
      {s.acc === 'cog' && <g transform="translate(-36 30)"><g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="3s" repeatCount="indefinite" /><path d={cog(7, 8)} fill={`url(#brass${id})`} stroke="#7a5210" strokeWidth="0.6" /><circle r="2.4" fill="#7a5210" /></g></g>}
      {s.acc === 'spring' && <g transform="translate(34 28)"><g><animateTransform attributeName="transform" type="scale" values="1 1;1 0.6;1 1.15;1 1" dur="0.9s" repeatCount="indefinite" /><path d="M0 10 C-6 8 -6 4 0 4 C6 4 6 0 0 0 C-6 0 -6 -4 0 -4 C6 -4 6 -8 0 -8 C-6 -8 -6 -12 0 -12" stroke="#c0c4cc" strokeWidth="1.6" fill="none" /></g></g>}
      {s.acc === 'bolt' && <g transform="translate(-34 -30)"><g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="2.2s" repeatCount="indefinite" /><path d="M-6 0 L-3 -5.2 L3 -5.2 L6 0 L3 5.2 L-3 5.2 Z" fill="#c0c4cc" stroke="#5a5e66" strokeWidth="0.6" /><circle r="2.2" fill="#5a5e66" /></g></g>}
      {s.acc === 'dial' && <g transform="translate(34 -30)"><circle r="8" fill="#fbf6e6" stroke={`url(#brass${id})`} strokeWidth="2" /><g><animateTransform attributeName="transform" type="rotate" values="-60;50;20;60;-60" dur="3s" repeatCount="indefinite" /><path d="M0 0 V-6" stroke="#d0142c" strokeWidth="1.2" /></g><circle r="1.2" fill="#3a2a10" /></g>}
    </Frame>
  );
}
