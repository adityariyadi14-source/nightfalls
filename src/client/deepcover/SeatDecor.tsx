import { useId } from 'react';
import type { ReactNode } from 'react';
import type { MothSkin } from '../lib/cosmetics';
import { useCalm } from '../lib/motion';

/* Seat decorations for the Deep Cover lobby. A limited Mythical or a Sovereign Luna dresses its player's seat in its own
 * theme, drawn with the same care as the skin: gradients, highlights and the skin's own colours. Only a Sovereign's
 * decoration moves (the Nine-Tail's tails sway, Moon Thief's loot falls...); a Mythical's holds still.
 * Units are the seat's own: it is 136 wide and 272 tall, its sides end at 245 and its point is at 68,272. Everything
 * sits behind the seat, so the name and the Daily high are never covered. */

type Ctx = { s: MothSkin; id: (n: string) => string; anim: boolean };
const MIR = (inner: ReactNode) => <g transform="translate(136 0) scale(-1 1)">{inner}</g>;
const Both = ({ children }: { children: ReactNode }) => <>{children}{MIR(children)}</>;
/** a gentle swing around a point, only when the decoration may move */
const Sway = ({ on, x, y, a, dur, delay = 0 }: { on: boolean; x: number; y: number; a: number; dur: number; delay?: number }) => (on ? <animateTransform attributeName="transform" type="rotate" values={`${-a} ${x} ${y};${a} ${x} ${y};${-a} ${x} ${y}`} dur={`${dur}s`} begin={`${-delay}s`} repeatCount="indefinite" /> : null);
const Spark = ({ x, y, r = 4, c = '#ffffff', on, d = 0 }: { x: number; y: number; r?: number; c?: string; on?: boolean; d?: number }) => (
  <path d={`M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28} Z`} fill={c}>
    {on && <animate attributeName="opacity" values="1;0.15;1" dur="1.6s" begin={`${-d}s`} repeatCount="indefinite" />}
  </path>
);
const Bubble = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g><circle cx={x} cy={y} r={r} fill="rgba(190,232,255,0.18)" stroke="#d8f2ff" strokeWidth="1.1" /><path d={`M${x - r * 0.55} ${y - r * 0.1} A${r * 0.6} ${r * 0.6} 0 0 1 ${x - r * 0.1} ${y - r * 0.6}`} stroke="#ffffff" strokeWidth="1.2" fill="none" strokeLinecap="round" /></g>
);
const Puff = ({ x, y, s = 1, id }: { x: number; y: number; s?: number; id: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-20 6 a8 8 0 0 1 4 -13 a11 11 0 0 1 18 -5 a9 9 0 0 1 16 5 a8 8 0 0 1 3 13 Z" fill={`url(#${id})`} stroke="rgba(150,170,220,0.5)" strokeWidth="0.8" />
    <path d="M-12 -4 a7 7 0 0 1 9 -6" stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.9" />
  </g>
);
const Leaf = ({ x, y, r, s = 1, id }: { x: number; y: number; r: number; s?: number; id: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d="M0 0 C5 -6 15 -6 21 0 C15 6 5 6 0 0 Z" fill={`url(#${id})`} stroke="#1f6a34" strokeWidth="0.7" /><path d="M2 0 L18 0" stroke="#1f6a34" strokeWidth="0.5" opacity="0.6" /></g>
);
const lin = (id: string, stops: [number, string, number?][], x2 = 0, y2 = 1) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>{stops.map(([o, c, a], k) => <stop key={k} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}</linearGradient>
);
const rad = (id: string, stops: [number, string, number?][], cx = '50%', cy = '50%') => (
  <radialGradient id={id} cx={cx} cy={cy} r="60%">{stops.map(([o, c, a], k) => <stop key={k} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}</radialGradient>
);

/* ------------------------------------------------------------------ Sovereign: these move */

/** the Nine-Tail's tails in seat units: [outline, soft white tip, white tip, tip point]; four sweep up the left side (mirrored for the right) and one hangs from the point */
const FOX_TAILS: [string, string, string, [number, number]][] = [["M66.4 258.8 L62.7 259.5 L59.0 260.0 L55.3 260.2 L51.5 260.1 L47.7 259.7 L44.0 259.1 L40.2 258.3 L36.4 257.2 L32.7 255.9 L29.1 254.4 L25.5 252.6 L21.9 250.7 L18.4 248.5 L15.0 246.1 L11.7 243.5 L8.5 240.7 L5.4 237.7 L2.4 234.5 L-0.5 231.0 L-3.3 227.3 L-6.0 223.4 L-8.6 219.1 L-11.0 214.6 L-13.3 209.8 L-15.5 204.6 L-17.4 199.1 L-19.3 193.2 L-21.1 186.9 L-22.7 180.3 L-24.3 173.2 L-25.8 165.6 L-27.2 157.5 L-28.5 148.8 L-30.0 139.5 L-31.8 129.5 L-38.0 118.0 L-38.0 118.0 L-47.3 127.4 L-51.4 137.5 L-54.1 147.5 L-55.9 157.3 L-56.9 166.8 L-57.1 176.1 L-56.7 185.1 L-55.6 193.7 L-54.0 202.0 L-51.8 209.9 L-49.1 217.4 L-45.9 224.5 L-42.5 231.2 L-38.6 237.4 L-34.5 243.2 L-30.0 248.6 L-25.3 253.5 L-20.4 258.0 L-15.3 262.0 L-10.0 265.5 L-4.6 268.6 L0.9 271.2 L6.4 273.4 L12.0 275.1 L17.6 276.4 L23.1 277.2 L28.5 277.7 L33.9 277.7 L39.1 277.3 L44.1 276.6 L49.0 275.5 L53.6 274.0 L58.1 272.3 L62.2 270.2 L66.1 267.8 L69.6 265.2 Z", "M-19.9 191.0 L-21.0 187.1 L-22.1 183.0 L-23.1 178.8 L-24.0 174.4 L-25.0 169.8 L-25.9 165.1 L-26.7 160.1 L-27.6 155.0 L-28.4 149.6 L-29.3 144.0 L-30.2 138.1 L-31.3 132.0 L-32.9 125.4 L-38.0 118.0 L-38.0 118.0 L-45.2 123.6 L-48.4 129.7 L-50.9 136.0 L-52.8 142.2 L-54.3 148.3 L-55.5 154.4 L-56.3 160.4 L-56.8 166.2 L-57.1 172.0 L-57.1 177.7 L-56.8 183.2 L-56.3 188.6 L-55.6 193.9 L-54.6 199.1 Z", "M-26.2 163.0 L-26.9 159.2 L-27.5 155.3 L-28.2 151.3 L-28.8 147.1 L-29.5 142.8 L-30.2 138.3 L-31.0 133.7 L-32.0 128.9 L-33.5 123.8 L-38.0 118.0 L-38.0 118.0 L-44.2 122.1 L-47.0 126.7 L-49.2 131.5 L-51.0 136.2 L-52.5 140.9 L-53.7 145.6 L-54.7 150.2 L-55.5 154.8 L-56.2 159.3 L-56.6 163.8 Z", [-38, 118]], ["M66.2 259.1 L62.6 260.4 L58.9 261.3 L55.1 262.1 L51.4 262.7 L47.6 263.0 L43.8 263.1 L40.0 263.1 L36.3 262.8 L32.6 262.3 L29.0 261.7 L25.5 260.9 L22.1 259.9 L18.7 258.8 L15.5 257.5 L12.5 256.0 L9.5 254.5 L6.7 252.8 L4.1 250.9 L1.6 249.0 L-0.7 246.9 L-2.9 244.7 L-5.0 242.4 L-7.0 239.9 L-8.8 237.2 L-10.6 234.3 L-12.2 231.2 L-13.7 227.8 L-15.2 224.2 L-16.8 220.2 L-18.2 215.8 L-19.7 211.1 L-21.1 205.8 L-22.5 200.0 L-24.0 193.7 L-26.0 186.6 L-32.0 178.0 L-32.0 178.0 L-40.6 184.4 L-44.2 191.6 L-46.7 198.9 L-48.2 206.1 L-48.9 213.2 L-49.0 220.1 L-48.4 226.8 L-47.3 233.2 L-45.5 239.4 L-43.1 245.2 L-40.3 250.6 L-37.1 255.7 L-33.5 260.4 L-29.6 264.7 L-25.4 268.6 L-21.0 272.0 L-16.4 275.0 L-11.6 277.6 L-6.7 279.7 L-1.7 281.5 L3.3 282.8 L8.4 283.7 L13.5 284.3 L18.5 284.5 L23.5 284.4 L28.5 284.0 L33.3 283.2 L38.0 282.2 L42.6 280.9 L47.1 279.3 L51.4 277.4 L55.5 275.3 L59.4 273.0 L63.1 270.5 L66.6 267.8 L69.8 264.9 Z", "M-14.3 226.5 L-15.2 224.2 L-16.1 221.8 L-17.1 219.3 L-18.0 216.6 L-18.9 213.8 L-19.7 210.7 L-20.6 207.5 L-21.5 204.2 L-22.4 200.6 L-23.3 196.7 L-24.3 192.7 L-25.4 188.4 L-27.1 183.7 L-32.0 178.0 L-32.0 178.0 L-38.6 181.7 L-41.6 186.1 L-43.8 190.5 L-45.5 195.0 L-46.8 199.5 L-47.8 204.0 L-48.5 208.4 L-48.9 212.8 L-49.1 217.1 L-49.0 221.3 L-48.6 225.4 L-48.0 229.4 L-47.2 233.4 L-46.2 237.2 Z", "M-20.1 209.4 L-20.8 207.0 L-21.4 204.4 L-22.1 201.7 L-22.8 198.9 L-23.5 195.9 L-24.2 192.8 L-25.1 189.6 L-26.1 186.1 L-27.6 182.5 L-32.0 178.0 L-32.0 178.0 L-37.7 180.6 L-40.3 183.9 L-42.3 187.3 L-43.9 190.7 L-45.2 194.1 L-46.3 197.5 L-47.2 200.9 L-47.9 204.3 L-48.4 207.6 L-48.8 211.0 Z", [-32, 178]], ["M65.8 259.9 L62.6 262.0 L59.3 263.9 L56.0 265.7 L52.5 267.3 L49.0 268.7 L45.5 270.0 L41.9 271.2 L38.4 272.1 L34.8 272.9 L31.3 273.6 L27.9 274.1 L24.5 274.4 L21.3 274.5 L18.2 274.5 L15.3 274.3 L12.5 274.0 L10.0 273.6 L7.7 273.0 L5.7 272.4 L3.9 271.7 L2.5 270.9 L1.2 270.2 L0.2 269.4 L-0.6 268.6 L-1.3 267.9 L-2.0 267.0 L-2.8 266.0 L-3.6 264.8 L-4.6 263.2 L-5.6 261.1 L-6.6 258.5 L-7.6 255.2 L-8.6 251.4 L-9.7 246.8 L-11.1 241.4 L-16.0 234.0 L-16.0 234.0 L-24.1 237.9 L-27.9 243.1 L-30.5 248.4 L-32.3 253.8 L-33.4 259.1 L-33.7 264.4 L-33.4 269.6 L-32.3 274.6 L-30.5 279.4 L-28.1 283.8 L-25.1 287.7 L-21.6 291.2 L-17.8 294.1 L-13.7 296.5 L-9.4 298.4 L-5.1 299.7 L-0.6 300.5 L3.8 301.0 L8.2 301.0 L12.6 300.7 L17.0 300.1 L21.3 299.1 L25.5 297.9 L29.7 296.5 L33.8 294.8 L37.8 292.8 L41.7 290.7 L45.6 288.4 L49.2 285.8 L52.8 283.2 L56.2 280.3 L59.4 277.3 L62.4 274.2 L65.3 270.9 L67.9 267.6 L70.2 264.1 Z", "M-3.1 265.6 L-3.6 264.8 L-4.2 263.9 L-4.8 262.8 L-5.4 261.5 L-6.0 260.0 L-6.7 258.3 L-7.3 256.3 L-7.9 254.2 L-8.6 251.7 L-9.2 249.0 L-9.9 246.1 L-10.7 242.7 L-11.9 239.0 L-16.0 234.0 L-16.0 234.0 L-22.2 236.0 L-25.1 239.1 L-27.4 242.3 L-29.2 245.6 L-30.7 248.9 L-31.9 252.2 L-32.7 255.5 L-33.3 258.8 L-33.6 262.1 L-33.7 265.3 L-33.5 268.5 L-33.0 271.6 L-32.3 274.7 L-31.3 277.7 Z", "M-6.9 257.5 L-7.4 256.0 L-7.9 254.3 L-8.4 252.5 L-8.8 250.6 L-9.3 248.4 L-9.9 246.2 L-10.5 243.7 L-11.2 241.0 L-12.3 238.0 L-16.0 234.0 L-16.0 234.0 L-21.3 235.4 L-23.8 237.6 L-25.8 240.0 L-27.5 242.4 L-28.9 244.9 L-30.1 247.4 L-31.1 249.9 L-31.9 252.4 L-32.6 254.9 L-33.1 257.4 Z", [-16, 234]], ["M65.5 261.0 L63.4 264.2 L61.1 267.4 L58.8 270.5 L56.4 273.4 L53.9 276.3 L51.4 279.1 L48.8 281.7 L46.2 284.3 L43.6 286.7 L41.0 289.0 L38.4 291.1 L35.8 293.2 L33.3 295.1 L30.9 296.8 L28.5 298.4 L26.2 299.9 L24.1 301.2 L22.1 302.3 L20.3 303.2 L18.7 303.9 L17.3 304.5 L16.3 304.8 L15.7 304.9 L15.6 304.9 L16.3 304.8 L18.0 304.9 L20.5 305.8 L23.3 308.0 L24.9 311.0 L25.2 313.4 L24.6 314.5 L23.6 314.6 L22.6 313.6 L21.5 311.7 L20.2 309.0 L16.0 304.0 L16.0 304.0 L9.4 304.4 L6.3 306.4 L4.0 308.7 L2.3 311.4 L1.2 314.4 L0.9 318.1 L1.9 322.5 L4.8 326.9 L9.1 330.1 L13.7 331.5 L17.7 331.7 L21.1 331.1 L24.1 330.2 L26.7 329.0 L29.2 327.6 L31.7 326.0 L34.0 324.2 L36.4 322.2 L38.7 320.1 L41.0 317.8 L43.3 315.3 L45.6 312.6 L47.9 309.8 L50.1 306.8 L52.3 303.7 L54.4 300.5 L56.5 297.1 L58.5 293.7 L60.4 290.1 L62.2 286.4 L63.9 282.7 L65.5 278.9 L67.0 275.0 L68.3 271.0 L69.5 267.0 L70.5 263.0 Z", "M21.6 306.5 L23.2 308.0 L24.4 309.8 L25.1 311.6 L25.2 313.0 L25.0 314.0 L24.5 314.6 L23.9 314.7 L23.3 314.4 L22.7 313.7 L22.1 312.7 L21.4 311.4 L20.6 309.7 L19.5 307.6 L16.0 304.0 L16.0 304.0 L11.0 303.8 L8.6 304.8 L6.7 306.1 L5.2 307.5 L3.9 308.9 L2.8 310.5 L1.9 312.3 L1.3 314.2 L0.9 316.4 L1.0 318.8 L1.6 321.5 L2.9 324.4 L4.9 327.0 L7.5 329.2 Z", "M24.3 314.7 L23.8 314.6 L23.4 314.4 L22.9 313.9 L22.4 313.3 L21.9 312.5 L21.4 311.4 L20.8 310.2 L20.1 308.7 L19.1 307.0 L16.0 304.0 L16.0 304.0 L11.7 303.6 L9.7 304.3 L8.0 305.2 L6.6 306.1 L5.5 307.2 L4.4 308.3 L3.5 309.4 L2.7 310.7 L2.0 312.0 L1.5 313.4 Z", [16, 304]], ["M65.8 261.6 L64.7 264.7 L63.7 267.8 L62.8 270.9 L62.1 274.0 L61.5 277.1 L61.0 280.1 L60.6 283.2 L60.3 286.1 L60.1 289.0 L60.0 291.9 L59.9 294.7 L59.9 297.5 L60.0 300.2 L60.1 302.8 L60.2 305.4 L60.3 307.9 L60.5 310.2 L60.7 312.5 L60.8 314.7 L60.9 316.8 L61.1 318.8 L61.1 320.7 L61.2 322.4 L61.2 324.1 L61.2 325.6 L61.1 327.1 L61.1 328.4 L61.1 329.6 L61.1 330.9 L61.2 332.1 L61.3 333.5 L61.4 334.9 L61.6 336.6 L61.7 338.6 L62.0 341.1 L64.0 346.0 L64.0 346.0 L69.1 347.5 L72.2 346.6 L74.7 345.1 L76.9 343.3 L78.7 341.1 L80.2 338.8 L81.3 336.3 L82.2 333.8 L82.8 331.2 L83.1 328.6 L83.2 326.0 L83.1 323.5 L82.9 321.0 L82.5 318.5 L82.1 316.1 L81.6 313.7 L81.0 311.3 L80.3 309.0 L79.6 306.6 L78.9 304.3 L78.2 302.0 L77.4 299.7 L76.6 297.3 L75.8 294.9 L75.0 292.5 L74.3 290.1 L73.5 287.6 L72.9 285.1 L72.2 282.5 L71.6 279.9 L71.1 277.2 L70.7 274.4 L70.4 271.6 L70.2 268.6 L70.1 265.6 L70.2 262.4 Z", "M61.1 328.8 L61.1 329.6 L61.1 330.4 L61.1 331.1 L61.2 331.9 L61.2 332.7 L61.3 333.6 L61.4 334.4 L61.5 335.4 L61.5 336.5 L61.6 337.6 L61.7 339.0 L61.9 340.5 L62.2 342.4 L64.0 346.0 L64.0 346.0 L67.8 347.6 L69.9 347.4 L71.8 346.8 L73.4 346.0 L74.9 345.0 L76.3 343.9 L77.5 342.6 L78.6 341.3 L79.6 339.9 L80.4 338.4 L81.1 336.9 L81.7 335.3 L82.2 333.7 L82.6 332.1 Z", "M61.3 333.9 L61.4 334.6 L61.5 335.3 L61.5 336.1 L61.6 337.0 L61.7 337.9 L61.7 338.9 L61.9 340.0 L62.0 341.3 L62.4 342.9 L64.0 346.0 L64.0 346.0 L67.1 347.5 L68.9 347.5 L70.4 347.2 L71.8 346.8 L73.1 346.2 L74.2 345.4 L75.3 344.6 L76.3 343.8 L77.3 342.8 L78.1 341.8 Z", [64, 346]]];

function Kitsune({ s, id, anim }: Ctx) {
  return (
    <>
      <defs>
        {lin(id('t'), [[0, s.w1], [1, s.w2]], 1, 1)}
        {lin(id('tb'), [[0, s.w2], [1, '#4a62d0']], 1, 1)}
        {lin(id('ear'), [[0, s.w2], [0.5, s.w1], [1, s.body]])}
        {lin(id('gold'), [[0, '#fffbea'], [0.5, '#e8c27a'], [1, '#7a4a10']])}
        {rad(id('ff'), [[0, '#ffffff'], [0.45, '#bfe6ff'], [1, '#5a7aff', 0]], '50%', '70%')}
        {rad(id('halo'), [[0, s.glow, 0.7], [1, s.glow, 0]])}
      </defs>
      <circle cx="68" cy="-6" r="38" fill={`url(#${id('halo')})`} />
      {/* nine tails fanning out from the point, each curling on its own */}
      {FOX_TAILS.map(([d, soft, tip, [x, y]], k) => {
        const one = (side: number) => (
          <g key={`${k}${side}`}>
            <Sway on={anim} x={68} y={262} a={k === 4 ? 4 : 5} dur={2.6 + (k % 3) * 0.5} delay={k * 0.4 + side * 0.9} />
            <path d={d} fill={`url(#${(k + side) % 2 ? id('t') : id('tb')})`} stroke={s.edge} strokeWidth="1" strokeOpacity="0.85" strokeLinejoin="round" />
            <path d={soft} fill="#ffffff" opacity="0.5" />
            <path d={tip} fill="#ffffff" opacity="0.96" />
            <g transform={`translate(${x} ${y})`}>
              <circle r="8" fill="#9fc8ff" opacity="0.28" />
              <path d="M0 -10 C4 -5 5 1 0 5 C-5 1 -4 -5 0 -10 Z" fill={`url(#${id('ff')})`}>
                {anim && <animateTransform attributeName="transform" type="scale" values="0.85;1.2;0.85" dur={`${0.8 + (k % 4) * 0.2}s`} begin={`${-side * 0.3}s`} repeatCount="indefinite" />}
              </path>
            </g>
          </g>
        );
        return k === 4 ? one(0) : <g key={k}>{one(0)}{MIR(one(1))}</g>;
      })}
      {/* fox ears rising from the top corners */}
      <Both>
        <g>
          <Sway on={anim} x={20} y={6} a={3} dur={3.2} />
          <path d="M-6 14 C-14 -6 -16 -28 -10 -48 C8 -40 32 -22 48 4 Z" fill={`url(#${id('ear')})`} stroke={s.edge} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M3 8 C-3 -6 -5 -22 -2 -34 C10 -28 24 -16 34 2 Z" fill="#ffd0de" opacity="0.9" />
          <path d="M-10 -48 C-11 -40 -10 -34 -7 -30 C-4 -38 -2 -42 -10 -48 Z" fill="#ffffff" opacity="0.9" />
          <path d="M6 -4 C8 -10 10 -14 14 -16 M10 2 C14 -4 18 -6 22 -6" stroke="#ffffff" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.7" />
        </g>
      </Both>
      {/* the crown, a little tilted, with its sapphire */}
      <g transform="rotate(-6 68 -8)">
        <path d="M48 6 L50 -18 L59 -7 L68 -26 L77 -7 L86 -18 L88 6 Z" fill={`url(#${id('gold')})`} stroke="#7a4a10" strokeWidth="1" strokeLinejoin="round" />
        <rect x="47" y="2" width="42" height="6" rx="2" fill={`url(#${id('gold')})`} stroke="#7a4a10" strokeWidth="0.8" />
        <ellipse cx="68" cy="-4" rx="3.6" ry="4.4" fill="#5a7aff" stroke="#ffffff" strokeWidth="0.8" />
        {[50, 68, 86].map((x, k) => <circle key={x} cx={x} cy={k === 1 ? -26 : -18} r="2" fill="#ffffff" />)}
      </g>
      <Spark x={30} y={-30} r={4} on={anim} /><Spark x={108} y={-40} r={3} on={anim} d={0.8} />
    </>
  );
}

function Thief({ s, id, anim }: Ctx) {
  return (
    <>
      <defs>
        {rad(id('moon'), [[0, '#ffffff'], [0.6, s.w1], [1, s.spot]], '40%', '35%')}
        {rad(id('glow'), [[0, s.glow, 0.6], [1, s.glow, 0]])}
        {lin(id('cape'), [[0, '#3a2f68'], [1, s.w2]])}
        {lin(id('lin'), [[0, '#9a4ac8'], [1, '#5a2a8a']])}
        {lin(id('sack'), [[0, '#d8b27a'], [1, '#7a5a2a']], 1, 1)}
        {lin(id('ear'), [[0, s.body], [1, s.w1]])}
      </defs>
      {/* the crescent she came for, glowing behind the top, with her mask over it */}
      <circle cx="68" cy="-18" r="40" fill={`url(#${id('glow')})`}>{anim && <animate attributeName="opacity" values="0.7;1;0.7" dur="3s" repeatCount="indefinite" />}</circle>
      <path d="M50 -30 A26 26 0 1 0 90 -44 A20 20 0 1 1 50 -30 Z" fill={`url(#${id('moon')})`} />
      {/* bunny ears from the top corners, one bent */}
      <g><Sway on={anim} x={28} y={4} a={3} dur={2.8} />
        <ellipse cx="22" cy="-30" rx="10" ry="36" transform="rotate(-14 22 -30)" fill={`url(#${id('ear')})`} stroke={s.edge} strokeWidth="1.2" />
        <ellipse cx="22" cy="-28" rx="4.6" ry="26" transform="rotate(-14 22 -30)" fill="#ffc6d8" />
      </g>
      <g><Sway on={anim} x={108} y={4} a={4} dur={2.4} delay={0.6} />
        <path d="M100 6 C96 -24 102 -50 116 -58 C126 -62 132 -54 124 -48 C116 -42 118 -20 118 6 Z" fill={`url(#${id('ear')})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M106 2 C104 -20 108 -40 118 -50" stroke="#ffc6d8" strokeWidth="4.6" fill="none" strokeLinecap="round" />
      </g>
      <path d="M48 -24 C56 -32 63 -30 68 -26 C73 -30 80 -32 88 -24 C86 -15 79 -13 74 -16 C71 -18 69 -19 68 -19 C67 -19 65 -18 62 -16 C57 -13 50 -15 48 -24 Z" fill="#14161f" stroke="#ffffff" strokeWidth="0.6" />
      <Both><ellipse cx="58" cy="-22" rx="3.8" ry="3" fill="#ffffff" /></Both>
      {/* the cape, torn into tails, fluttering off the bottom corners */}
      <Both>
        <g><Sway on={anim} x={6} y={240} a={5} dur={1.8} />
          <path d="M8 236 C-6 252 -20 270 -34 300 C-26 296 -20 300 -14 292 C-10 300 -2 302 2 292 C8 300 16 300 18 288 C20 276 22 260 26 244 Z" fill={`url(#${id('cape')})`} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
          <path d="M12 242 C2 256 -8 272 -18 290 C-10 286 -2 282 6 270 C12 260 16 252 18 244 Z" fill={`url(#${id('lin')})`} opacity="0.85" />
        </g>
      </Both>
      {/* the loot sack hanging off the point, and its loot falling */}
      <g><Sway on={anim} x={68} y={272} a={6} dur={1.6} />
        <path d="M60 274 C46 280 42 300 50 314 C58 326 80 326 88 314 C96 300 90 280 76 274 Z" fill={`url(#${id('sack')})`} stroke="#4a3414" strokeWidth="1.2" />
        <path d="M60 274 C64 270 72 270 76 274 C72 278 64 278 60 274 Z" fill="#8a6a3a" stroke="#4a3414" strokeWidth="1" />
        <path d="M66 300 A7 7 0 1 0 72 311 A5.6 5.6 0 1 1 66 300 Z" fill="#3a5aa8" />
      </g>
      {[[-30, '#ff8ab4', 0], [26, '#ffd24a', 0.5], [-8, s.spot, 1], [40, '#ff8ab4', 1.5]].map(([dx, c, d], k) => (
        <g key={k} opacity={anim ? 0 : 0.9} transform={anim ? undefined : `translate(${68 + (dx as number) * 0.7} ${330 + k * 6})`}>
          {anim && <animateTransform attributeName="transform" type="translate" values={`68 318;${68 + (dx as number)} 356`} dur="2s" begin={`${-(d as number)}s`} repeatCount="indefinite" />}
          {anim && <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.7;1" dur="2s" begin={`${-(d as number)}s`} repeatCount="indefinite" />}
          {k % 2 ? <circle r="3.4" fill={c as string} stroke="#a8781a" strokeWidth="0.7" /> : <path d="M0 -4.6 L3.6 -0.6 L0 4.6 L-3.6 -0.6 Z" fill={c as string} stroke="#ffffff" strokeWidth="0.6" />}
        </g>
      ))}
    </>
  );
}

function Token({ s, id, anim }: Ctx) {
  const px = (x: number, y: number, c: string, w = 4, h = 4) => <rect x={x} y={y} width={w} height={h} fill={c} />;
  return (
    <g shapeRendering="crispEdges">
      <defs>{rad(id('g'), [[0, s.glow, 0.5], [1, s.glow, 0]])}</defs>
      <circle cx="68" cy="-22" r="40" fill={`url(#${id('g')})`} />
      {/* a big pixel coin spinning on top */}
      <g transform="translate(68 -24)">
        <g>
          {anim && <animateTransform attributeName="transform" type="scale" values="1 1;0.15 1;1 1" dur="1.6s" repeatCount="indefinite" />}
          {[[-8, -16, 16, 4], [-12, -12, 24, 4], [-16, -8, 32, 16], [-12, 8, 24, 4], [-8, 12, 16, 4]].map(([x, y, w, h], k) => <rect key={k} x={x} y={y} width={w} height={h} fill="#c98a10" />)}
          {[[-8, -12, 16, 4], [-12, -8, 24, 16], [-8, 8, 16, 4]].map(([x, y, w, h], k) => <rect key={`i${k}`} x={x} y={y} width={w} height={h} fill={s.spot} />)}
          {px(-2, -6, '#c98a10', 4, 12)}{px(-6, -2, '#c98a10', 12, 4)}
          {px(-8, -8, '#ffffff')}
        </g>
      </g>
      {/* pixel hearts on the top corners */}
      <Both>
        <g transform="translate(-6 -22)">
          {anim && <animate attributeName="opacity" values="1;1;0.3;1" dur="1.2s" repeatCount="indefinite" calcMode="discrete" />}
          {[[0, 0, 8, 4], [12, 0, 8, 4], [-4, 4, 28, 8], [0, 12, 20, 4], [4, 16, 12, 4], [8, 20, 4, 4]].map(([x, y, w, h], k) => <rect key={k} x={x} y={y} width={w} height={h} fill={s.w1} />)}
          {px(0, 4, '#ffffff')}
        </g>
      </Both>
      {/* chasing marquee lights down both sides */}
      <Both>
        {Array.from({ length: 11 }, (_, k) => (
          <rect key={k} x="-12" y={20 + k * 20} width="7" height="7" fill={k % 2 ? s.w2 : s.w1} opacity="0.4">
            {anim && <animate attributeName="opacity" values="0.3;1;0.3" dur="1.1s" begin={`${-(k / 11) * 1.1}s`} repeatCount="indefinite" calcMode="discrete" />}
          </rect>
        ))}
      </Both>
      {/* coins popping out under the point, and a score */}
      {[0, 1, 2].map((k) => (
        <g key={k} opacity={anim ? 0 : 1} transform={anim ? undefined : `translate(${48 + k * 20} ${296 + (k % 2) * 8})`}>
          {anim && <animateTransform attributeName="transform" type="translate" values={`68 280;${44 + k * 24} ${300 + (k % 2) * 10};${40 + k * 28} 330`} dur="1.4s" begin={`${-k * 0.45}s`} repeatCount="indefinite" />}
          {anim && <animate attributeName="opacity" values="0;1;0" dur="1.4s" begin={`${-k * 0.45}s`} repeatCount="indefinite" />}
          <rect x="-4" y="-6" width="8" height="12" fill="#c98a10" /><rect x="-6" y="-4" width="12" height="8" fill="#c98a10" /><rect x="-2" y="-4" width="4" height="8" fill={s.spot} />
        </g>
      ))}
      <text x="68" y="318" textAnchor="middle" fontFamily="ui-monospace, monospace" fontWeight="900" fontSize="12" fill={s.spot} stroke={s.edge} strokeWidth="2.4" paintOrder="stroke">
        {anim && <animate attributeName="opacity" values="1;0" dur="0.9s" repeatCount="indefinite" calcMode="discrete" />}+100
      </text>
    </g>
  );
}

function Robo({ s, id, anim }: Ctx) {
  return (
    <>
      <defs>
        {lin(id('metal'), [[0, '#e8eef8'], [0.5, '#a8b4cc'], [1, '#5a6684']], 1, 1)}
        {lin(id('flame'), [[0, '#ffffff'], [0.3, s.w2], [1, s.w1, 0]])}
        {rad(id('bulb'), [[0, '#ffffff'], [0.4, s.w1], [1, s.w1, 0]])}
      </defs>
      {/* antennas with blinking bulbs on the top corners, and a scanning visor between them */}
      <Both>
        <path d="M14 2 L6 -36" stroke={`url(#${id('metal')})`} strokeWidth="3" strokeLinecap="round" />
        <circle cx="5" cy="-40" r="9" fill={`url(#${id('bulb')})`}>{anim && <animate attributeName="opacity" values="1;0.3;1" dur="1s" repeatCount="indefinite" />}</circle>
        <circle cx="5" cy="-40" r="3.4" fill="#ffffff" />
      </Both>
      <rect x="38" y="-20" width="60" height="16" rx="8" fill="#1a0838" stroke={`url(#${id('metal')})`} strokeWidth="2.4" />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <rect key={k} x={44 + k * 8.6} y="-15" width="6" height="6" rx="1.4" fill={s.w2} opacity="0.25">
          {anim && <animate attributeName="opacity" values="0.2;1;0.2" dur="1.2s" begin={`${-k * 0.2}s`} repeatCount="indefinite" />}
        </rect>
      ))}
      {/* riveted side plates with glowing circuit lines */}
      <Both>
        <path d="M0 40 L-14 52 L-14 200 L0 212" fill={`url(#${id('metal')})`} stroke="#4a5672" strokeWidth="1" />
        {[60, 110, 160].map((y) => <circle key={y} cx="-7" cy={y} r="2.6" fill="#5a6684" stroke="#ffffff" strokeWidth="0.6" />)}
        <path d="M-7 70 L-7 100 L-3 104 L-3 140 L-7 144 L-7 150" stroke={s.w2} strokeWidth="1.6" fill="none">{anim && <animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" repeatCount="indefinite" />}</path>
      </Both>
      {/* twin thrusters under the point, blazing */}
      <Both>
        <path d="M50 276 L62 276 L60 288 L52 288 Z" fill={`url(#${id('metal')})`} stroke="#4a5672" strokeWidth="1" />
        <path d="M51 290 C48 302 52 316 56 326 C60 316 64 302 61 290 Z" fill={`url(#${id('flame')})`}>
          {anim && <animateTransform attributeName="transform" type="scale" values="1 1;1 1.25;1 0.9;1 1" dur="0.4s" repeatCount="indefinite" additive="sum" />}
        </path>
      </Both>
    </>
  );
}

/* ------------------------------------------------------------------ limited Mythicals: these hold still */

function Bunny({ s, id }: Ctx) {
  return (
    <>
      <defs>{lin(id('ear'), [[0, s.body], [1, s.w2]])}{rad(id('tail'), [[0, '#ffffff'], [1, s.w2]], '40%', '35%')}</defs>
      <Both>
        <ellipse cx="38" cy="-28" rx="12" ry="40" transform="rotate(-12 38 -28)" fill={`url(#${id('ear')})`} stroke={s.edge} strokeWidth="1.2" />
        <ellipse cx="38" cy="-26" rx="5.6" ry="29" transform="rotate(-12 38 -28)" fill={s.spot} opacity="0.75" />
        <path d="M30 -52 C30 -60 32 -64 36 -66" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" transform="rotate(-12 38 -28)" />
      </Both>
      {/* a bow between the ears */}
      <path d="M68 -6 C56 -18 48 -12 50 -4 C52 4 60 2 68 -6 C76 2 84 4 86 -4 C88 -12 80 -18 68 -6 Z" fill={s.spot} stroke={s.edge} strokeWidth="1" />
      <circle cx="68" cy="-6" r="4" fill="#ffffff" stroke={s.edge} strokeWidth="0.8" />
      {/* a fluffy tail under the point */}
      <circle cx="68" cy="292" r="16" fill={`url(#${id('tail')})`} stroke={s.edge} strokeWidth="1" />
      <path d="M58 286 a10 10 0 0 1 8 -8" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" />
      <Both><Spark x={-18} y={120} r={5} c="#ffe9a8" /><Spark x={-12} y={180} r={3.4} c={s.spot} /></Both>
    </>
  );
}

function Kitty({ s, id }: Ctx) {
  return (
    <>
      <defs>{lin(id('ear'), [[0, s.w2], [1, s.body]])}{lin(id('tail'), [[0, s.w1], [1, s.w2]], 1, 0)}{rad(id('cloud'), [[0, '#ffffff'], [1, s.w1]], '45%', '30%')}</defs>
      <Both>
        <path d="M0 6 L18 -44 L46 4 Z" fill={`url(#${id('ear')})`} stroke={s.edge} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M10 2 L19 -28 L35 2 Z" fill={s.spot} opacity="0.85" />
        <path d="M14 -4 L17 -14 M22 -4 L20 -16" stroke="#ffffff" strokeWidth="1" opacity="0.8" />
      </Both>
      {/* a curly tail off the point */}
      <path d="M76 266 C96 286 122 288 128 266 C134 244 112 238 108 254" stroke={`url(#${id('tail')})`} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M76 266 C96 286 122 288 128 266 C134 244 112 238 108 254" stroke={s.edge} strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.4" />
      <Puff x={-12} y={150} id={id('cloud')} /><Puff x={150} y={210} s={0.8} id={id('cloud')} /><Puff x={-6} y={258} s={0.7} id={id('cloud')} />
    </>
  );
}

function Owl({ s, id }: Ctx) {
  return (
    <>
      <defs>{lin(id('f'), [[0, s.body], [1, s.w2]])}{lin(id('f2'), [[0, s.w1], [1, s.edge]])}{lin(id('leaf'), [[0, '#7ae09a'], [1, '#2a8a4a']])}</defs>
      <Both><path d="M4 8 C-4 -12 -2 -34 10 -50 C12 -36 20 -22 32 -10 C22 -4 12 2 4 8 Z" fill={`url(#${id('f')})`} stroke={s.edge} strokeWidth="1" /><path d="M8 -6 C6 -20 8 -32 12 -40" stroke={s.spot} strokeWidth="1.4" fill="none" /></Both>
      {/* layered feather wings down the sides */}
      <Both>
        {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M2 ${80 + k * 22} C-14 ${84 + k * 22} -26 ${98 + k * 22} -30 ${114 + k * 22} C-18 ${110 + k * 22} -8 ${106 + k * 22} 2 ${104 + k * 22} Z`} fill={`url(#${k % 2 ? id('f') : id('f2')})`} stroke={s.edge} strokeWidth="0.8" />)}
      </Both>
      <path d="M18 288 C48 278 88 278 120 290" stroke="#6a4a2a" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M18 288 C48 278 88 278 120 290" stroke="#a87a4a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <Leaf x={24} y={286} r={150} id={id('leaf')} /><Leaf x={112} y={288} r={30} id={id('leaf')} /><Leaf x={90} y={282} r={-40} s={0.8} id={id('leaf')} />
      <path d="M54 300 A10 10 0 1 0 70 310 A8 8 0 1 1 54 300 Z" fill={s.spot} opacity="0.85" />
    </>
  );
}

function Bat({ s, id }: Ctx) {
  const wing = 'M10 8 C-6 -6 -16 -26 -18 -46 C-10 -38 -2 -38 4 -44 C6 -32 14 -30 20 -36 C20 -22 26 -12 36 -6 C26 0 18 4 10 8 Z';
  return (
    <>
      <defs>{lin(id('w'), [[0, s.w1], [1, s.w2]])}{rad(id('moon'), [[0, '#fff8e0'], [1, s.spot]], '40%', '35%')}</defs>
      <Both><path d={wing} fill={`url(#${id('w')})`} stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" /><path d="M10 8 L-18 -46 M10 8 L4 -44 M10 8 L20 -36" stroke={s.glow} strokeWidth="0.9" opacity="0.6" /></Both>
      <path d="M52 284 A20 20 0 1 0 86 304 A15 15 0 1 1 52 284 Z" fill={`url(#${id('moon')})`} />
      <Both>{[120, 190].map((y, k) => <path key={y} d={`M${-14 + k * 4} ${y} l6 4 l6 -4 l-1.6 7 l-4.4 3 l-4.4 -3 Z`} fill={s.w1} stroke={s.edge} strokeWidth="0.6" />)}</Both>
      <Both><Spark x={-4} y={240} r={3.6} c={s.spot} /></Both>
    </>
  );
}

function Whale({ s, id }: Ctx) {
  return (
    <>
      <defs>{lin(id('water'), [[0, '#ffffff'], [1, s.glow]])}{lin(id('fluke'), [[0, s.w1], [1, s.w2]])}</defs>
      {/* a spout of water on top */}
      <path d="M68 4 C66 -14 60 -26 50 -34 M68 4 C68 -16 68 -30 68 -46 M68 4 C70 -14 76 -26 86 -34" stroke={`url(#${id('water')})`} strokeWidth="5" fill="none" strokeLinecap="round" />
      {[[46, -40, 5], [68, -54, 6], [90, -40, 5], [56, -50, 3], [80, -52, 3]].map(([x, y, r], k) => <path key={k} d={`M${x} ${y - r} C${x + r * 0.7} ${y} ${x + r * 0.7} ${y + r * 0.6} ${x} ${y + r} C${x - r * 0.7} ${y + r * 0.6} ${x - r * 0.7} ${y} ${x} ${y - r} Z`} fill="#bfe8ff" stroke="#ffffff" strokeWidth="0.6" />)}
      <Both><Bubble x={-14} y={110} r={9} /><Bubble x={-20} y={150} r={5.6} /><Bubble x={-10} y={182} r={4} /><Bubble x={-16} y={214} r={6.6} /></Both>
      {/* a whale's tail under the point */}
      <path d="M68 266 C56 284 34 296 18 290 C30 306 56 306 68 294 C80 306 106 306 118 290 C102 296 80 284 68 266 Z" fill={`url(#${id('fluke')})`} stroke={s.edge} strokeWidth="1.2" />
      <path d="M30 296 C44 300 56 298 64 292" stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.7" />
    </>
  );
}

function Seahorse({ s, id }: Ctx) {
  return (
    <>
      <defs>{lin(id('c'), [[0, s.spot], [1, s.edge]])}{lin(id('w'), [[0, '#7ae0a8'], [1, '#1f8a5a']])}{lin(id('b'), [[0, s.w1], [1, s.w2]])}</defs>
      <path d="M48 6 C52 -10 60 -22 68 -28 C76 -22 84 -10 88 6" fill={`url(#${id('b')})`} stroke={s.edge} strokeWidth="1" />
      {[56, 68, 80].map((x) => <path key={x} d={`M${x} 2 L${x} -14`} stroke={s.edge} strokeWidth="0.8" opacity="0.6" />)}
      {/* seaweed up both sides, coral at the bottom corners */}
      <Both>
        <path d="M-6 250 C-20 226 0 204 -14 182 C-24 164 -4 146 -14 126 C-18 116 -12 104 -16 94" stroke={`url(#${id('w')})`} strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M10 262 C4 250 0 240 -4 228 M10 262 C14 248 20 240 26 232 M8 256 C0 252 -8 250 -14 246" stroke={`url(#${id('c')})`} strokeWidth="5" fill="none" strokeLinecap="round" />
      </Both>
      <path d="M68 270 C68 296 88 306 98 296 C106 288 98 276 90 282" stroke={`url(#${id('b')})`} strokeWidth="7" fill="none" strokeLinecap="round" />
      <Bubble x={36} y={-20} r={5} /><Bubble x={102} y={-28} r={4} /><Bubble x={110} y={-46} r={3} />
    </>
  );
}

function Werewolf({ s, id }: Ctx) {
  return (
    <>
      <defs>{rad(id('moon'), [[0, '#ffe0d8'], [0.6, s.glow], [1, '#7a1414']], '40%', '35%')}{lin(id('fur'), [[0, s.w1], [1, s.w2]])}{rad(id('halo'), [[0, s.glow, 0.5], [1, s.glow, 0]])}</defs>
      <circle cx="68" cy="-20" r="46" fill={`url(#${id('halo')})`} />
      <circle cx="68" cy="-20" r="24" fill={`url(#${id('moon')})`} />
      <Both>
        <path d="M0 8 L12 -46 L44 4 Z" fill={`url(#${id('fur')})`} stroke={s.edge} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M10 2 L14 -28 L32 2 Z" fill="#8a6a7a" />
        <path d="M4 -10 l-6 -4 M6 -20 l-6 -3" stroke={s.w1} strokeWidth="1.2" strokeLinecap="round" />
      </Both>
      <Both>{[0, 1, 2].map((k) => <path key={k} d={`M${-6 - k * 6} ${110 + k * 4} Q${-14 - k * 6} ${130 + k * 4} ${-12 - k * 6} ${154 + k * 4}`} stroke={s.spot} strokeWidth="3" fill="none" strokeLinecap="round" />)}</Both>
      <path d="M44 270 L50 290 L58 276 L64 298 L70 278 L78 296 L84 276 L92 288 L94 268" fill={`url(#${id('fur')})`} stroke={s.edge} strokeWidth="1" strokeLinejoin="round" />
    </>
  );
}

function Vampire({ s, id }: Ctx) {
  return (
    <>
      <defs>{lin(id('cape'), [[0, '#3a1424'], [1, s.w2]])}{lin(id('lining'), [[0, '#ff4a5a'], [1, s.w1]])}{rad(id('rose'), [[0, '#ff6a7a'], [1, '#7a0818']], '45%', '40%')}{lin(id('leaf'), [[0, '#5ac07a'], [1, '#1f6a34']])}</defs>
      {/* a tall cape collar flaring from the top corners */}
      <Both>
        <path d="M0 12 C-12 -8 -16 -32 -8 -54 C4 -36 18 -22 40 -12 C26 -4 12 4 0 12 Z" fill={`url(#${id('cape')})`} stroke={s.w1} strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M4 4 C-4 -10 -6 -28 -2 -42 C8 -28 18 -18 32 -12 C22 -6 12 0 4 4 Z" fill={`url(#${id('lining')})`} opacity="0.9" />
      </Both>
      {/* a red rose under the point */}
      <Leaf x={58} y={298} r={150} id={id('leaf')} /><Leaf x={78} y={298} r={30} id={id('leaf')} />
      <circle cx="68" cy="290" r="12" fill={`url(#${id('rose')})`} stroke="#5a0410" strokeWidth="1" />
      <path d="M62 288 C64 282 72 282 74 288 C72 294 64 294 62 288 Z M58 292 C62 298 74 298 78 292" stroke="#5a0410" strokeWidth="1" fill="none" />
      <Both>{[130, 200].map((y) => <path key={y} d={`M-16 ${y} l6 4 l6 -4 l-1.6 7 l-4.4 3 l-4.4 -3 Z`} fill="#2a0a1a" stroke={s.w1} strokeWidth="0.6" />)}</Both>
    </>
  );
}

function Balloon({ s, id }: Ctx) {
  return (
    <>
      <defs>{lin(id('env'), [[0, s.w1], [1, s.w2]], 1, 0)}{rad(id('cloud'), [[0, '#ffffff'], [1, '#e8eefc']], '45%', '30%')}</defs>
      {/* a little hot-air balloon floating above the seat */}
      <path d="M68 -70 C84 -70 90 -58 89 -48 C88 -38 78 -32 74 -26 L62 -26 C58 -32 48 -38 47 -48 C46 -58 52 -70 68 -70 Z" fill={`url(#${id('env')})`} stroke={s.edge} strokeWidth="1.2" />
      <path d="M68 -70 C62 -60 60 -44 64 -26 M68 -70 C74 -60 76 -44 72 -26" stroke={s.edge} strokeWidth="0.8" fill="none" opacity="0.6" />
      <path d="M56 -62 C58 -66 62 -68 66 -68" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M63 -26 L64 -18 M73 -26 L72 -18" stroke="#6a4220" strokeWidth="0.8" />
      <rect x="61" y="-18" width="14" height="9" rx="1.6" fill="#c8904a" stroke="#6a4220" strokeWidth="0.8" />
      {/* bunting along the top */}
      <path d="M0 -4 Q34 6 60 -4 M76 -4 Q102 6 136 -4" stroke="#ffffff" strokeWidth="0.9" fill="none" opacity="0.8" />
      {[12, 30, 48, 88, 106, 124].map((x, k) => <path key={x} d={`M${x - 6} ${-2 + Math.sin(k) * 1.5} L${x + 6} ${-2 + Math.sin(k) * 1.5} L${x} 10 Z`} fill={[s.w2, s.w1, s.spot][k % 3]} stroke="#ffffff" strokeWidth="0.5" />)}
      <Puff x={-14} y={150} id={id('cloud')} /><Puff x={152} y={200} s={0.85} id={id('cloud')} /><Puff x={-6} y={244} s={0.7} id={id('cloud')} />
    </>
  );
}

function Kite({ s, id }: Ctx) {
  return (
    <>
      <defs>{lin(id('a'), [[0, s.w1], [1, '#3a9ae0']], 1, 1)}{lin(id('b'), [[0, s.w2], [1, '#d04a8a']], 1, 1)}{rad(id('cloud'), [[0, '#ffffff'], [1, '#e8eefc']], '45%', '30%')}</defs>
      {/* a diamond kite over the top corner, its bow tail trailing down the side */}
      <g transform="rotate(14 120 -22)">
        <path d="M120 -60 L140 -22 L120 0 Z" fill={`url(#${id('a')})`} /><path d="M120 -60 L100 -22 L120 0 Z" fill={`url(#${id('b')})`} />
        <path d="M120 -60 L140 -22 L120 0 L100 -22 Z" fill="none" stroke={s.edge} strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M120 -60 L120 0 M100 -22 L140 -22" stroke={s.edge} strokeWidth="0.9" />
      </g>
      <path d="M118 0 C150 30 130 70 150 110 C166 140 146 180 156 214" stroke="#ffffff" strokeWidth="1.2" fill="none" />
      {[[140, 40], [146, 100], [152, 160], [154, 206]].map(([x, y], k) => <path key={k} d={`M${x - 8} ${y - 5} L${x} ${y} L${x - 8} ${y + 5} Z M${x + 8} ${y - 5} L${x} ${y} L${x + 8} ${y + 5} Z`} fill={[s.spot, s.w2, s.w1, s.spot][k]} stroke="#ffffff" strokeWidth="0.5" />)}
      <Puff x={-14} y={200} id={id('cloud')} /><Puff x={-4} y={-14} s={0.75} id={id('cloud')} />
    </>
  );
}

function Dandelion({ s, id }: Ctx) {
  return (
    <>
      <defs>{rad(id('puff'), [[0, '#ffffff', 0.5], [1, s.glow, 0]])}{lin(id('leaf'), [[0, '#9ae07a'], [1, '#3a8a3a']])}</defs>
      {/* a dandelion clock on top */}
      <path d="M68 6 C66 -6 70 -14 68 -24" stroke="#6ab85a" strokeWidth="2.4" fill="none" />
      <circle cx="68" cy="-40" r="24" fill={`url(#${id('puff')})`} />
      {Array.from({ length: 22 }, (_, k) => { const a = (k / 22) * Math.PI * 2; const x = 68 + Math.cos(a) * 20, y = -40 + Math.sin(a) * 20; return <g key={k}><path d={`M68 -40 L${x} ${y}`} stroke="#ffffff" strokeWidth="0.7" opacity="0.85" /><circle cx={x} cy={y} r="1.6" fill="#ffffff" /></g>; })}
      <circle cx="68" cy="-40" r="3" fill={s.spot} />
      {/* seeds drifting down the sides */}
      <Both>{[100, 150, 200, 240].map((y, k) => <g key={y} transform={`translate(${-10 - (k % 2) * 8} ${y}) rotate(${-20 + k * 12})`}><path d="M0 0 L0 10" stroke="#ffffff" strokeWidth="0.8" />{[-50, -25, 0, 25, 50].map((r) => <path key={r} d="M0 0 L0 -6" transform={`rotate(${r})`} stroke="#ffffff" strokeWidth="0.7" />)}<circle cy="10" r="1" fill={s.edge} /></g>)}</Both>
      <Leaf x={64} y={284} r={160} s={1.3} id={id('leaf')} /><Leaf x={72} y={284} r={20} s={1.3} id={id('leaf')} /><Leaf x={68} y={290} r={90} s={1} id={id('leaf')} />
    </>
  );
}

function Humming({ s, id }: Ctx) {
  const flower = (x: number, y: number, sc: number) => (
    <g transform={`translate(${x} ${y}) scale(${sc})`}>
      {[0, 72, 144, 216, 288].map((r) => <path key={r} d="M0 0 C-7 -6 -6 -18 0 -20 C6 -18 7 -6 0 0 Z" transform={`rotate(${r})`} fill={`url(#${id('petal')})`} stroke="#c81a5a" strokeWidth="0.6" />)}
      <circle r="3.6" fill="#ffd24a" /><path d="M0 0 L4 -10" stroke="#ffd24a" strokeWidth="1" />
    </g>
  );
  return (
    <>
      <defs>{rad(id('petal'), [[0, '#ffd0e0'], [1, s.spot]], '50%', '90%')}{lin(id('leaf'), [[0, s.w1], [1, s.w2]])}</defs>
      {flower(6, -8, 1.2)}{flower(130, -10, 1)}
      <path d="M-8 30 C6 70 -14 110 0 150 C10 180 -8 214 2 244" stroke="#3a9a4a" strokeWidth="2.4" fill="none" />
      <Leaf x={-4} y={70} r={200} id={id('leaf')} /><Leaf x={0} y={130} r={-20} id={id('leaf')} /><Leaf x={-2} y={200} r={200} id={id('leaf')} />
      {flower(68, 292, 1.1)}
      {/* a tiny hummingbird by the right flower */}
      <g transform="translate(150 30) scale(0.9)">
        <path d="M0 0 C6 -6 14 -6 18 -2 C14 2 6 4 0 0 Z" fill={`url(#${id('leaf')})`} />
        <path d="M18 -2 L28 -4" stroke="#1a1a1a" strokeWidth="1" />
        <path d="M6 -2 C2 -14 8 -20 12 -18 C12 -12 10 -6 8 -2 Z" fill={s.w1} opacity="0.8" />
        <circle cx="15" cy="-3" r="0.9" fill="#1a1a1a" />
        <path d="M0 0 L-8 2 L-6 -2 Z" fill={s.w2} />
      </g>
    </>
  );
}

const ART: Record<string, (c: Ctx) => ReactNode> = {
  kitsune: Kitsune, thief: Thief, token: Token, robo: Robo,
  bunny: Bunny, kitty: Kitty, owl: Owl, bat: Bat, whale: Whale, seahorse: Seahorse, werewolf: Werewolf, vampire: Vampire,
  balloon: Balloon, kite: Kite, dandelion: Dandelion, humming: Humming
};

/** the decoration behind a seat whose Luna has one; `moving` for a Sovereign (and not in battery saver) */
export function SeatDecor({ s, moving }: { s: MothSkin; moving?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const calm = useCalm();
  const Art = ART[s.shape ?? s.fx ?? ''];
  if (!Art) return null;
  return (
    <svg aria-hidden viewBox="-60 -80 256 440" width="256" height="440" className="pointer-events-none absolute overflow-visible" style={{ left: -60, top: -80 }}>
      {Art({ s, id: (n) => `sd${uid}${n}`, anim: !!moving && !calm })}
    </svg>
  );
}
