/*
 * Valentine's Week (7 – 15 February 2027).
 * Event shop (event tiers, never in a WISH): Chocolate Box, Satin Bow (Special); Love Lock (Eternal). The seventh
 * letter, on 14 February: Rose Moon (Eternal).
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box: nothing is drawn over it,
 * and big soft shapes go through a mask with a hole the size of the photo.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const around = (n: number, r: number, start = -90) => Array.from({ length: n }, (_, i) => P(start + (i * 360) / n, r));

const ROSE = '#d6164a', DEEPROSE = '#7a0824', PINK = '#ff9ab4', BLUSH = '#ffe0e8', GOLD = '#ffd27a', DEEPGOLD = '#b8862a', COCOA = '#4a2414', MILK = '#8a4a26';

/** the mask that keeps big shapes off the photo */
function Hole({ id, r = 51 }: { id: string; r?: number }) {
  return (
    <mask id={`${id}-hole`} maskUnits="userSpaceOnUse" x="-45" y="-45" width="190" height="190">
      <rect x="-45" y="-45" width="190" height="190" fill="#fff" />
      <circle cx="50" cy="50" r={r} fill="#000" />
    </mask>
  );
}

/** a heart centred on 0,0, about 2r wide */
export const heart = (r: number) => `M0 ${r * 0.9} C${-r * 1.4} ${-r * 0.1} ${-r * 0.7} ${-r * 1.2} 0 ${-r * 0.45} C${r * 0.7} ${-r * 1.2} ${r * 1.4} ${-r * 0.1} 0 ${r * 0.9} Z`;
export function Heart({ r = 6, fill = ROSE, stroke }: { r?: number; fill?: string; stroke?: string }) {
  return <path d={heart(r)} fill={fill} stroke={stroke} strokeWidth={stroke ? r * 0.12 : undefined} />;
}

/** a rose seen from above, centred on 0,0: rings of petals round a tight bud */
export function Rose({ r = 6, a = ROSE, b = DEEPROSE }: { r?: number; a?: string; b?: string }) {
  return (
    <g>
      {Array.from({ length: 5 }, (_, k) => <ellipse key={`o${k}`} cx="0" cy={-r * 0.55} rx={r * 0.55} ry={r * 0.5} fill={a} stroke={b} strokeWidth={r * 0.06} transform={`rotate(${k * 72})`} />)}
      {Array.from({ length: 4 }, (_, k) => <ellipse key={`i${k}`} cx="0" cy={-r * 0.3} rx={r * 0.38} ry={r * 0.34} fill={a} stroke={b} strokeWidth={r * 0.06} transform={`rotate(${k * 90 + 36})`} />)}
      <path d={`M${-r * 0.22} 0 A${r * 0.22} ${r * 0.22} 0 1 1 ${r * 0.18} ${r * 0.12}`} fill="none" stroke={b} strokeWidth={r * 0.08} strokeLinecap="round" />
    </g>
  );
}

/* ---------------------------------------------------------------- Special: Chocolate Box */
/** A box of bonbons: a gold foil rim with a scalloped paper liner, eight chocolates sitting round the photo in
 *  little paper cups (dark with a gold leaf, milk with a swirl, a white one with a strawberry drizzle, a red heart).
 *  Now and then one hops up in its cup and settles, and cocoa sparkles drift. */
export function ChocolateBox({ id, small }: { id: string; small: boolean }) {
  const kinds = ['dark', 'heart', 'milk', 'white', 'dark', 'heart', 'milk', 'white'] as const;
  const spots = around(8, 59, -90);
  return (
    <>
      <defs>
        <Hole id={id} r={52} />
        <linearGradient id={`${id}-foil`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2c4" /><stop offset="0.45" stopColor={GOLD} /><stop offset="1" stopColor={DEEPGOLD} /></linearGradient>
        <radialGradient id={`${id}-dark`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#7a4a2a" /><stop offset="1" stopColor="#2a1208" /></radialGradient>
        <radialGradient id={`${id}-milk`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#c88a5a" /><stop offset="1" stopColor={MILK} /></radialGradient>
        <radialGradient id={`${id}-white`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#e8d8c0" /></radialGradient>
        <radialGradient id={`${id}-red`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ff6a8a" /><stop offset="1" stopColor="#a00c34" /></radialGradient>
      </defs>
      {/* the box's base: a dark ring under everything, with a scalloped paper liner */}
      <g mask={`url(#${id}-hole)`}>
        <circle cx="50" cy="50" r="62" fill="#3a0a1a" />
        {around(36, 52.5).map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.6" fill="#fff4f0" />)}
        <circle cx="50" cy="50" r="52.4" fill="#fff4f0" />
      </g>
      <circle cx="50" cy="50" r="68" fill="none" stroke={`url(#${id}-foil)`} strokeWidth="3" />
      <circle cx="50" cy="50" r="68" fill="none" stroke="#fff6d8" strokeWidth="0.6" strokeDasharray="2 5" opacity="0.8">
        <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="30s" repeatCount="indefinite" />
      </circle>
      {spots.map(([x, y], k) => {
        if (small && k % 2) return null;
        const kind = kinds[k];
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            {/* the paper cup */}
            <path d="M-7.6 -1 L-6.2 6 L6.2 6 L7.6 -1 Z" fill="#5a1a2a" />
            {[-5, -2.5, 0, 2.5, 5].map((dx) => <path key={dx} d={`M${dx} 0 L${dx * 0.85} 6`} stroke="#8a2a3a" strokeWidth="0.5" />)}
            <g>
              <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -5;0 0.6;0 0;0 0" keyTimes="0;0.7;0.76;0.82;0.86;1" dur="8s" begin={`${k * 1}s`} repeatCount="indefinite" />
              {kind === 'heart' ? (
                <g transform="translate(0 0.6)"><path d={heart(6.4)} fill={`url(#${id}-red)`} stroke="#6a0420" strokeWidth="0.5" /><path d="M-3.4 -2.6 Q-2 -4.4 0 -3" stroke="#ffd0dc" strokeWidth="0.9" fill="none" strokeLinecap="round" /></g>
              ) : (
                <g>
                  <ellipse cx="0" cy="0" rx="6.6" ry="5.8" fill={`url(#${id}-${kind})`} stroke={kind === 'white' ? '#c8b090' : '#1a0804'} strokeWidth="0.5" />
                  {kind === 'dark' && <path d="M-2.4 -2.4 L2.6 -1 L-0.4 2.2 Z" fill={GOLD} stroke={DEEPGOLD} strokeWidth="0.3" />}
                  {kind === 'milk' && <path d="M-4 0 Q-2 -3 0 0 T4 0" stroke="#e8b88a" strokeWidth="0.9" fill="none" strokeLinecap="round" />}
                  {kind === 'white' && <path d="M-5 -1 L-3 1 L-1 -1.4 L1 1 L3 -1.2 L5 0.8" stroke="#e0244a" strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
                  <ellipse cx="-2.4" cy="-2.6" rx="1.8" ry="0.9" fill="#ffffff" opacity="0.35" />
                </g>
              )}
            </g>
          </g>
        );
      })}
      {/* cocoa sparkles drifting up past the box */}
      {!small && Array.from({ length: 7 }, (_, k) => { const [x] = P(-160 + k * 22, 70); return (
        <circle key={k} cx={x} cy="128" r="0.9" fill={GOLD} opacity="0">
          <animate attributeName="cy" values="128;-28" dur={`${7 + (k % 3)}s`} begin={`${-k * 1.1}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;0" dur={`${7 + (k % 3)}s`} begin={`${-k * 1.1}s`} repeatCount="indefinite" />
        </circle>
      ); })}
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={BLUSH} strokeWidth="0.8" />
    </>
  );
}

/* ---------------------------------------------------------------- Special: Satin Bow */
/** The photo is wrapped like a present: a pink satin ribbon runs round it with a light gliding along the satin,
 *  a big bow sits on top with its loops breathing and its tails fluttering, and a little gift tag swings below. */
export function SatinBow({ id, small }: { id: string; small: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-satin`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd0dc" /><stop offset="0.5" stopColor={PINK} /><stop offset="1" stopColor="#d65a80" /></linearGradient>
        <linearGradient id={`${id}-loop`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc0d0" /><stop offset="1" stopColor="#c8406a" /></linearGradient>
      </defs>
      {/* the ribbon round the photo, a soft band with a light running along it */}
      <circle cx="50" cy="50" r="55" fill="none" stroke={`url(#${id}-satin)`} strokeWidth="7" />
      <circle cx="50" cy="50" r="55" fill="none" stroke="#9a2a50" strokeWidth="0.5" strokeDasharray="0.8 2.2" opacity="0.6" transform="rotate(0 50 50)" />
      <circle cx="50" cy="50" r="55" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="20 326" opacity="0.6">
        <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="7s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="58.6" fill="none" stroke="#fff0f4" strokeWidth="0.6" />
      {/* the tails, fluttering under the bow */}
      {[-1, 1].map((s) => (
        <g key={s} transform="translate(50 -6)">
          <g>
            <animateTransform attributeName="transform" type="rotate" values={`${s * 4};${s * -4};${s * 4}`} dur={`${2.4 + (s > 0 ? 0.4 : 0)}s`} repeatCount="indefinite" />
            <path d={`M0 0 C${s * 8} 8 ${s * 14} 14 ${s * 12} 26 L${s * 18} 22 L${s * 20} 30 C${s * 24} 16 ${s * 12} 6 ${s * 2} -1 Z`} fill={`url(#${id}-loop)`} stroke="#9a2a50" strokeWidth="0.5" />
          </g>
        </g>
      ))}
      {/* the bow: two loops breathing, a knot in the middle */}
      <g transform="translate(50 -8)">
        {[-1, 1].map((s) => (
          <g key={s}>
            <animateTransform attributeName="transform" type="scale" values="1 1;1.06 0.96;1 1" dur="3.2s" begin={`${s > 0 ? 0.3 : 0}s`} repeatCount="indefinite" />
            <path d={`M0 0 C${s * 6} -14 ${s * 24} -18 ${s * 26} -6 C${s * 27} 4 ${s * 12} 6 0 0 Z`} fill={`url(#${id}-loop)`} stroke="#9a2a50" strokeWidth="0.6" />
            <path d={`M${s * 4} -3 C${s * 10} -11 ${s * 20} -12 ${s * 22} -6`} stroke="#ffe6ee" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.8" />
            <path d={`M${s * 2} -1 C${s * 10} -4 ${s * 18} -4 ${s * 22} -2`} stroke="#b83a62" strokeWidth="0.6" fill="none" opacity="0.7" />
          </g>
        ))}
        <rect x="-4.6" y="-5" width="9.2" height="9" rx="3" fill={PINK} stroke="#9a2a50" strokeWidth="0.6" />
        <path d="M-2.6 -3.4 Q0 -4.6 2.6 -3.4" stroke="#ffe6ee" strokeWidth="1" fill="none" strokeLinecap="round" />
      </g>
      {/* the gift tag swinging from the ribbon at the bottom right */}
      {!small && (
        <g transform="translate(90 92)">
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-12;12;-12" dur="2.8s" repeatCount="indefinite" />
            <path d="M0 0 L0 6" stroke="#9a2a50" strokeWidth="0.6" />
            <path d="M-6 6 L6 6 L6 20 L-6 20 Z" fill="#fffaf2" stroke={DEEPGOLD} strokeWidth="0.6" />
            <circle cx="0" cy="8.4" r="1" fill="none" stroke={DEEPGOLD} strokeWidth="0.5" />
            <g transform="translate(0 15)"><Heart r={3.2} /></g>
          </g>
        </g>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Love Lock */
/** A bridge railing curves under the photo, hung with padlocks left by couples. A gold heart padlock hangs at the
 *  bottom: its key turns, the shackle clicks shut, a little ring of hearts pops and the river below glints. */
export function LoveLock({ id, small }: { id: string; small: boolean }) {
  const locks = around(small ? 5 : 9, 60, 20).filter((_, k, a) => k !== Math.floor(a.length / 2));
  const cols = ['#c0c8d0', '#ff8aac', '#8ac8ff', '#ffd27a', '#b8e08a', '#d0a0ff', '#ff9a6a', '#c0c8d0'];
  return (
    <>
      <defs>
        <Hole id={id} r={52} />
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2c4" /><stop offset="0.5" stopColor={GOLD} /><stop offset="1" stopColor="#9a6a10" /></linearGradient>
        <linearGradient id={`${id}-river`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a5a8a" stopOpacity="0" /><stop offset="1" stopColor="#1a2a4a" stopOpacity="0.8" /></linearGradient>
      </defs>
      {/* the river behind, glinting */}
      <g mask={`url(#${id}-hole)`}>
        <ellipse cx="50" cy="112" rx="70" ry="22" fill={`url(#${id}-river)`} />
        {[[22, 118], [60, 124], [84, 114], [40, 128]].map(([x, y], k) => (
          <path key={k} d={`M${x - 5} ${y} h10`} stroke="#cfe4ff" strokeWidth="0.8" strokeLinecap="round" opacity="0">
            <animate attributeName="opacity" values="0;0.9;0" dur={`${2.4 + k * 0.5}s`} begin={`${k * 0.7}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
      {/* the railing: an iron arc with posts, and a chain-link band */}
      <path d="M-6 60 A56 56 0 0 0 106 60" fill="none" stroke="#2a2a34" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M-10 52 A60 60 0 0 0 110 52" fill="none" stroke="#3a3a46" strokeWidth="1.6" strokeLinecap="round" />
      {around(13, 58, 0).filter(([, y]) => y > 50).map(([x, y], k) => <path key={k} d={`M${x} ${y - 4} L${x} ${y + 4}`} stroke="#2a2a34" strokeWidth="1" />)}
      {/* padlocks left on it, rocking a little */}
      {locks.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y + 2})`}>
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-6 0 -3;6 0 -3;-6 0 -3" dur={`${2.6 + (k % 3) * 0.5}s`} repeatCount="indefinite" />
            <path d="M-2.2 0 V-3 A2.2 2.2 0 0 1 2.2 -3 V0" fill="none" stroke="#8a8f98" strokeWidth="1" />
            {k % 3 === 1 ? <path d={heart(3.4)} transform="translate(0 2.6)" fill={cols[k % cols.length]} stroke="#3a3a46" strokeWidth="0.4" /> : <rect x="-3.2" y="0" width="6.4" height="5.4" rx="1" fill={cols[k % cols.length]} stroke="#3a3a46" strokeWidth="0.4" />}
            <circle cx="0" cy="2.6" r="0.6" fill="#2a2a34" />
          </g>
        </g>
      ))}
      {/* the gold heart padlock at the bottom, the key turning and the shackle clicking shut */}
      <g transform="translate(50 110)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="-5 0 -8;5 0 -8;-5 0 -8" dur="3.4s" repeatCount="indefinite" />
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 -3;0 -3;0 0;0 0;0 -3" keyTimes="0;0.4;0.46;0.9;1" dur="5s" repeatCount="indefinite" />
            <path d="M-5 -2 V-9 A5 5 0 0 1 5 -9 V-2" fill="none" stroke="#c8ccd4" strokeWidth="2.2" />
          </g>
          <path d={heart(10)} transform="translate(0 5)" fill={`url(#${id}-gold)`} stroke="#7a5208" strokeWidth="0.8" />
          <path d="M-5 0 Q-3 -3 0 -1" stroke="#fffbe8" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity="0.8" />
          <circle cx="0" cy="6" r="1.8" fill="#5a3a08" /><path d="M-0.6 6 L0 10 L0.6 6 Z" fill="#5a3a08" />
          {/* the key, turning in the lock */}
          <g transform="translate(0 6)">
            <g>
              <animateTransform attributeName="transform" type="rotate" values="0;0;90;90;0" keyTimes="0;0.2;0.4;0.9;1" dur="5s" repeatCount="indefinite" />
              <path d="M0 0 L12 0" stroke="#e8c27a" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M9 0 v2.2 M11 0 v1.6" stroke="#e8c27a" strokeWidth="1" />
              <path d={heart(3)} transform="translate(15 0) rotate(-90)" fill="none" stroke="#e8c27a" strokeWidth="1.2" />
            </g>
          </g>
          {/* the click: a ring of little hearts */}
          {[0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 6) * Math.PI * 2; return (
            <path key={k} d={heart(1.8)} fill={PINK} opacity="0">
              <animateTransform attributeName="transform" type="translate" values={`0 4;0 4;${Math.cos(a) * 18} ${4 + Math.sin(a) * 16}`} keyTimes="0;0.46;0.7" dur="5s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.46;0.52;0.72;1" dur="5s" repeatCount="indefinite" />
            </path>
          ); })}
        </g>
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="1.4" />
    </>
  );
}

/* ---------------------------------------------------------------- Eternal: Rose Moon (the seventh letter) */
/** A great pink moon rises behind the photo with a soft halo. Climbing roses wind round the ring and bloom one
 *  after another, a constellation of hearts circles slowly with its lines drawn in starlight, petals spiral out on
 *  the wind, and now and then a shooting star crosses with a trail of tiny hearts. */
export function RoseMoon({ id, small }: { id: string; small: boolean }) {
  const roses = around(small ? 4 : 7, 57, -60);
  const stars = around(9, 78, -80);
  return (
    <>
      <defs>
        <Hole id={id} r={51} />
        <radialGradient id={`${id}-moon`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fff0f4" /><stop offset="0.6" stopColor="#ffb3c6" /><stop offset="1" stopColor="#e06a8a" /></radialGradient>
        <radialGradient id={`${id}-halo`}><stop offset="0.55" stopColor="#ff9ab4" stopOpacity="0.55" /><stop offset="1" stopColor="#ff9ab4" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-vine`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a8a3a" /><stop offset="1" stopColor="#1f4a1a" /></linearGradient>
      </defs>
      {/* the moon and its halo, behind the photo */}
      <g mask={`url(#${id}-hole)`}>
        <circle cx="50" cy="50" r="96" fill={`url(#${id}-halo)`}><animate attributeName="opacity" values="0.75;1;0.75" dur="5s" repeatCount="indefinite" /></circle>
        <circle cx="50" cy="50" r="64" fill={`url(#${id}-moon)`} />
        {[[22, 8, 4], [86, 22, 3], [12, 84, 3.4], [92, 80, 2.6]].map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill="#e06a8a" opacity="0.25" />)}
      </g>
      {/* the constellation of hearts, turning slowly */}
      {!small && (
        <g>
          <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="80s" repeatCount="indefinite" />
          <path d={`M${stars.map(([x, y]) => `${x} ${y}`).join(' L')} Z`} fill="none" stroke="#fff0f4" strokeWidth="0.35" strokeDasharray="1 2.4" opacity="0.6" />
          {stars.map(([x, y], k) => (
            <g key={k} transform={`translate(${x} ${y})`}>
              <path d={heart(k % 3 ? 1.6 : 2.6)} fill="#fff0f4"><animate attributeName="opacity" values="0.35;1;0.35" dur={`${1.8 + (k % 4) * 0.5}s`} begin={`${k * 0.3}s`} repeatCount="indefinite" /></path>
            </g>
          ))}
        </g>
      )}
      {/* the climbing rose vine round the ring */}
      <circle cx="50" cy="50" r="56" fill="none" stroke={`url(#${id}-vine)`} strokeWidth="2.2" strokeDasharray="26 6 14 8" />
      {around(small ? 8 : 16, 56, -75).map(([x, y], k) => (
        <ellipse key={k} cx={x} cy={y} rx="3.4" ry="1.6" fill="#5aa83a" stroke="#1f4a1a" strokeWidth="0.3" transform={`rotate(${(k * 360) / (small ? 8 : 16) - 75 + 50} ${x} ${y})`} />
      ))}
      {/* the roses, blooming one after another */}
      {roses.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g>
            <animateTransform attributeName="transform" type="scale" values="0.55;0.55;1.08;1;1;0.55" keyTimes="0;0.1;0.22;0.3;0.85;1" dur="9s" begin={`${k * (9 / roses.length)}s`} repeatCount="indefinite" />
            <g><animateTransform attributeName="transform" type="rotate" from="0" to="40" dur="9s" begin={`${k * (9 / roses.length)}s`} repeatCount="indefinite" />
              <Rose r={7} a={k % 2 ? '#ff6a8a' : ROSE} b={DEEPROSE} />
            </g>
          </g>
        </g>
      ))}
      {/* petals spiralling out on the wind */}
      {!small && Array.from({ length: 8 }, (_, k) => { const [x0, y0] = P(k * 45, 58); const [x1, y1] = P(k * 45 + 60, 96); return (
        <path key={k} d="M0 -2.4 C2.4 -2.4 2.6 1.6 0 2.4 C-2.6 1.6 -2.4 -2.4 0 -2.4 Z" fill={k % 2 ? PINK : '#ff6a8a'} opacity="0">
          <animateTransform attributeName="transform" type="translate" values={`${x0} ${y0};${x1} ${y1}`} dur="6s" begin={`${k * 0.75}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.95;0" dur="6s" begin={`${k * 0.75}s`} repeatCount="indefinite" />
        </path>
      ); })}
      {/* a shooting star with a trail of tiny hearts */}
      <g opacity="0">
        <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.7;0.74;0.86;0.9" dur="7s" repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="translate" values="-40 -30;-40 -30;60 10;140 50" keyTimes="0;0.7;0.8;0.9" dur="7s" repeatCount="indefinite" />
        <path d="M0 0 L-26 -10" stroke="#fff0f4" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
        {[8, 15, 22].map((d, k) => <path key={k} d={heart(1.4 - k * 0.3)} transform={`translate(${-d} ${-d * 0.38})`} fill={PINK} />)}
        <circle r="2.2" fill="#ffffff" />
      </g>
      <circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff0f4" strokeWidth="1" />
    </>
  );
}
