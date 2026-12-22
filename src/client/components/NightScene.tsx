import { memo, useId } from 'react';
import type { Prefs } from '../lib/prefs';

/** Layered landscape for profile stages and game spotlights. Each instance owns its SVG paint IDs. */
export const NightScene = memo(function NightScene({ scene = 'skyline', tint, wide }: {
  scene?: Prefs['profileScene']; tint?: string; wide?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const polar = scene === 'aurora';
  const dark = scene === 'eclipse';
  const accent = tint ?? (polar ? '#49e4cf' : dark ? '#ff6955' : '#b897ff');
  const x = wide ? 456 : 300;
  const y = wide ? 123 : 138;
  return <svg aria-hidden viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
    <defs>
      <radialGradient id={id+'sky'} cx={x/600} cy=".55" r=".78">
        <stop stopColor={accent} stopOpacity=".76" /><stop offset=".68" stopColor="#16132d" /><stop offset="1" stopColor="#090817" />
      </radialGradient>
      <linearGradient id={id+'mist'} x2="0" y2="1">
        <stop stopColor={accent} stopOpacity="0"/><stop offset="1" stopColor={accent} />
      </linearGradient>
      <pattern id={id+'stars'} width="173" height="121" patternUnits="userSpaceOnUse">
        {Array.from({length: 22}, (_,i)=><circle key={i} cx={(i*101)%173} cy={(i*i*13)%121} r={i%5 ? .65 : 1.2} fill="white" opacity={i%4 ? .44 : .88}/>)}
        <path d="M44 22l1 5 4 1-4 1-1 5-1-5-4-1 4-1z" fill="#ffecc0"/>
      </pattern>
    </defs>
    <rect width="600" height="360" fill={`url(#${id}sky)`}/>
    <rect width="600" height="265" fill={`url(#${id}stars)`}/>
    {polar && <g fill={`url(#${id}mist)`}>
      <path d="M0 0H600V64C412 208 364 35 254 120S61 206 0 126Z" opacity=".76"/>
      <path d="M0 0H600V38C442 6 296 237 162 109S90 165 0 184Z" opacity=".45"/>
    </g>}
    <g transform={`translate(${x} ${y})`}>
      <circle r="92" fill="none" stroke={accent} opacity=".55" />
      <circle r="106" fill="none" stroke="#ffedd9" opacity=".46" strokeDasharray="1 7"/>
      <circle r="72" fill={dark ? '#150d1d' : '#fff0d1'} stroke={dark ? '#ffbf99' : '#fffbe6'} strokeWidth={dark ? 4 : 1}/>
      {!dark && <path d="M-72 0A72 72 0 0 0 72 0Z" fill={`url(#${id}mist)`} opacity=".6" />}
      <path d="M-157 18l139-6 48 6zm168-43 140-7 60 7z" fill="#fce1dd" opacity=".36"/>
    </g>
    <path d="M0 153L80 188 154 132 239 205 300 173 359 221 476 160 524 180 600 118V360H0Z" fill="#141329" opacity=".58"/>
    <path d="M0 139L123 207 181 185 256 233 343 220 441 188 481 207 600 159V360H0Z" fill="#15122b"/>
    {scene === 'skyline' ? Array.from({length:24},(_,i)=>{
      const h=64+(i*77)%89;
      return <g key={i} transform={`translate(${i*26-12} ${360-h})`}>
        <path d="M0 0L14-21 29 0V170H0Z" fill="#0b0a17"/>
        <path d="M18-9v-13h4v20" fill="#0b0a17"/>
        <path d="M5 5h3v7H5zm7 0h3v7h-3zm0 15h3v7h-3z" fill="#ffce86" opacity={i%4 ? .74 : .15}/>
      </g>;
    }) : Array.from({length:43},(_,i)=>
      <path key={i} transform={`translate(${i*15} ${245+(i*31)%52})`} d="M0-65L-13-26H-8L-22 5H-14L-32 39H32L14 5H22L8-26H13Z" fill="#090e1c"/>)}
    <path d="M0 221Q150 295 306 264T600 236V360H0Z" fill="#090816" opacity=".86"/>
  </svg>;
});
