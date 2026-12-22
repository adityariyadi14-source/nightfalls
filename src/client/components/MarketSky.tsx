import { memo } from 'react';

/** A fixed skyline that stays anchored to the right edge of the market sign. */
export const MarketSky = memo(function MarketSky() {
  return (
    <svg aria-hidden viewBox="0 0 600 160" className="pointer-events-none absolute -right-10 bottom-0 h-full w-auto max-w-none [mask-image:linear-gradient(to_right,transparent,black_35%)] sm:right-0">
      <defs>
        <radialGradient id="market-halo">
          <stop stopColor="#ffbd79" />
          <stop offset=".4" stopColor="#f38e94" stopOpacity=".7" />
          <stop offset="1" stopColor="#9451ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="market-moon" x2="0" y2="1">
          <stop stopColor="#fffae2" /><stop offset="1" stopColor="#ffc48b" />
        </linearGradient>
        <g id="market-house">
          <path fill="#251a42" d="M0 0h46v80H0z" />
          <path fill="#130f28" d="M-5 1 10-21h34L51 1H31v79H0V1Z" />
          <path fill="#483063" d="m-5 1 15-22L26 1Z" />
          <path fill="#24183d" d="M7-9h5v8H7zM34-27h5v11h-5z"/>
          <path fill="#ffc07e" d="M6 8h3v7H6zm6 0h3v7h-3zm24-1h4v8h-4zM17 24h4v7h-4zM6 24h4v7H6z" />
        </g>
        <g id="market-lantern">
          <circle r="18" fill="url(#market-halo)" opacity=".7" />
          <path fill="#1a1029" d="m-6-4 6-5 6 5-2 10h-8z" />
          <path fill="#ffb54e" d="M-4-3H4L3 4h-6Z" />
          <path fill="#fff4ab" d="M-2-3h4v6h-4z" />
        </g>
      </defs>
      <ellipse cx="438" cy="119" rx="290" ry="175" fill="url(#market-halo)" />
      {Array.from({ length: 48 }, (_, i) => (
        <circle key={i} cx={(i * 157) % 599} cy={(i * 39) % 113} r={i % 4 ? .7 : 1.3} fill="#ffebd1" opacity=".75" />
      ))}
      <circle cx="441" cy="64" r="47" fill="none" stroke="#ffdfb7" opacity=".45" />
      <circle cx="441" cy="64" r="39" fill="url(#market-moon)" />
      <path fill="#ffd6d0" opacity=".46" d="m322 65 102-3 35 3zm110-20 53-4 45 4zM175 93l92-6 70 6z" />
      <path fill="#6d487c" d="M0 125 84 95l33 11 104-42 83 46 85-25 74 19 83-46 54 39v63H0Z" />
      <path fill="#422b61" d="M0 133 140 87l91 34 71-45 62 28 63-20 61 19 112-47v104H0Z" />
      <g fill="#211536">
        <path d="M358 143V64h-5l9-12 9-33 9 33 9 12h-5v79zM370 10h2v22h-2zM481 128V73h-4l11-23 11 23h-4v55z" />
        <circle cx="371" cy="76" r="9" fill="#ffd79a" />
        <path d="M371 69v7l5 2" stroke="#371c39" fill="none" strokeWidth="2" />
        <path fill="#ffca81" d="M366 89h3v10h-3zm7 0h3v10h-3zm13-23h-30v-2h30z" />
      </g>
      {[123, 117, 131, 105, 126, 117, 100, 120, 106, 112, 94, 86, 105, 73].map((y, i) =>
        <use key={i} href="#market-house" x={i * 45} y={y} />)}
      <path fill="#100c1f" d="M0 156 68 125l54 20 64-32 68 28 96-15 31 14 65-23 23 7 63-33 68 34v35H0Z" />
      <path d="M205 16Q321 166 473 105Q552 78 612 2" fill="none" stroke="#190e29" strokeWidth="2" />
      {[[248, 64], [297, 99], [355, 120], [416, 121], [475, 104], [530, 78], [576, 42]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0-6v19" stroke="#180e28" />
          <use href="#market-lantern" y="17" />
        </g>
      ))}
    </svg>
  );
});
