/*
 * Moon's Battle Pass II: Arcade 1987 (26 January – 6 March 2027). A neon game centre after dark. Event tiers,
 * never in a WISH: Insert Coin (Special, free track), Player One at level 1, the Arcade Cabinet at 30 and its
 * gold recolour, the Champion Cabinet, at 60 (Sovereign, the paid track).
 * The photo is the circle at 50,50 with radius 50 inside MythicArt's -45..145 view box; nothing is drawn over it.
 * SVG + SMIL, one animateTransform per element (nested groups when a piece both moves and turns).
 */

const P = (a: number, r: number) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r] as const;
const PINK = '#ff3fd0', CYAN = '#5ef2ff', SUN = '#ffe45e', DEEP = '#12052a', INK = '#2a0a3a';
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
/** the photo's own circle, as a hole cut out of anything filled around it */
const HOLE = 'M0 50 A50 50 0 1 0 100 50 A50 50 0 1 0 0 50 Z';

/** a pixel sprite from rows of letters, `px` units a pixel, centred on 0,0 */
function sprite(rows: string[], pal: Record<string, string>, px: number) {
  const w = rows[0].length, h = rows.length;
  const out: JSX.Element[] = [];
  rows.forEach((row, r) => {
    let c = 0;
    while (c < w) {
      const ch = row[c];
      let e = c + 1;
      while (e < w && row[e] === ch) e++;
      if (pal[ch]) out.push(<rect key={`${r}-${c}`} x={(c - w / 2) * px} y={(r - h / 2) * px} width={(e - c) * px} height={px} fill={pal[ch]} />);
      c = e;
    }
  });
  return out;
}
/** a little moth, the arcade's "enemy" (two frames) */
const BUG_A = ['o.....o', '.o...o.', 'aaobbaa', 'aabbbaa', '.a.b.a.', '..o.o..'];
const BUG_B = ['.o...o.', '.o...o.', '.aobba.', 'aabbbaa', 'aa.b.aa', '.o...o.'];
/** the player's ship */
const SHIP = ['...w...', '...w...', '..wcw..', '.wcccw.', 'wwcpcww', 'w.ppp.w', '..y.y..'];
const HEART = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];

/* ---------------------------------------------------------------- Special: Insert Coin (free, level 20) */
export function InsertCoin({ id, small }: { id: string; small: boolean }) {
  const n = small ? 20 : 32;
  const blocks = Array.from({ length: n }, (_, k) => P(-90 + (k * 360) / n, 55));
  const cols = [PINK, CYAN, SUN];
  return (
    <>
      <defs>
        <radialGradient id={`${id}-c`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fff6c0" /><stop offset="0.55" stopColor="#ffd84a" /><stop offset="1" stopColor="#b07f10" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="51.2" fill="none" stroke={INK} strokeWidth="2.4" />
      {blocks.map(([x, y], k) => (
        <rect key={k} x={x - 2.6} y={y - 2.6} width="5.2" height="5.2" fill={cols[k % 3]} stroke={INK} strokeWidth="0.6">
          {!small && <animate attributeName="opacity" values="1;0.6;0.6;1" keyTimes="0;0.12;0.88;1" dur="2.4s" begin={`${(k / n) * 2.4}s`} repeatCount="indefinite" calcMode="discrete" />}
        </rect>
      ))}
      {/* the coin, spinning */}
      <g transform="translate(94 6)">
        <circle r="17" fill="#ffd84a" opacity="0.22"><animate attributeName="opacity" values="0.1;0.35;0.1" dur="1.6s" repeatCount="indefinite" /></circle>
        <g>
          {!small && <animateTransform attributeName="transform" type="scale" values="1 1;0.55 1;0.12 1;0.55 1;1 1" dur="1.2s" repeatCount="indefinite" calcMode="discrete" />}
          <circle r="12" fill={`url(#${id}-c)`} stroke="#8a5a08" strokeWidth="1.4" />
          <circle r="8.6" fill="none" stroke="#b07f10" strokeWidth="0.9" />
          <path d="M-1 -6 A6 6 0 1 0 4 4.6 A4.6 4.6 0 1 1 -1 -6 Z" fill="#b07f10" />
        </g>
      </g>
      {!small && (
        <text x="50" y="122" textAnchor="middle" fontFamily={MONO} fontWeight="900" fontSize="9.5" letterSpacing="1.4" fill={SUN} stroke={INK} strokeWidth="2.4" paintOrder="stroke">
          <animate attributeName="opacity" values="1;0" dur="1.1s" repeatCount="indefinite" calcMode="discrete" />INSERT COIN
        </text>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Sovereign: Player One (level 1)
 * The photo is the planet the player guards. A pixel ship circles it, firing; a wave of pixel moths hangs over
 * the top and pops into bits one by one ("+500"), then comes back; a neon HUD ring turns; three hearts and
 * PLAYER 1 READY blink at the bottom. */
export function PlayerOne({ id, small }: { id: string; small: boolean }) {
  const D = 6;
  const bugs = small ? [-120, -90, -60] : [-140, -115, -90, -65, -40];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-h`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={CYAN} /><stop offset="0.5" stopColor={PINK} /><stop offset="1" stopColor={SUN} /></linearGradient>
        <radialGradient id={`${id}-g`}><stop offset="0.7" stopColor={PINK} stopOpacity="0" /><stop offset="0.86" stopColor={PINK} stopOpacity="0.28" /><stop offset="1" stopColor={PINK} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="74" fill={`url(#${id}-g)`} />
      {/* the HUD ring: ticks and arcs turning */}
      <g>
        {!small && <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="30s" repeatCount="indefinite" />}
        <circle cx="50" cy="50" r="66" fill="none" stroke={`url(#${id}-h)`} strokeWidth="1.6" strokeDasharray="22 6 3 6" />
        {Array.from({ length: 24 }, (_, k) => { const [x1, y1] = P(k * 15, 69); const [x2, y2] = P(k * 15, k % 2 ? 71 : 73); return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={CYAN} strokeWidth="1" opacity="0.7" />; })}
      </g>
      <circle cx="50" cy="50" r="51.4" fill="none" stroke={CYAN} strokeWidth="1.6" />
      <circle cx="50" cy="50" r="53.6" fill="none" stroke={PINK} strokeWidth="0.8" opacity="0.7" />
      {/* the stars */}
      {!small && [[-30, -20], [128, -26], [-36, 104], [134, 96], [-22, 50], [124, 54], [8, -34], [96, 136]].map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`} fill={k % 2 ? CYAN : '#ffffff'}>
          <animate attributeName="opacity" values="1;0.2;1" dur={`${1.2 + (k % 3) * 0.5}s`} begin={`${-k * 0.3}s`} repeatCount="indefinite" calcMode="discrete" />
          <rect x="-0.8" y="-2.4" width="1.6" height="4.8" /><rect x="-2.4" y="-0.8" width="4.8" height="1.6" />
        </g>
      ))}
      {/* the wave of moths over the top: each pops in turn and comes back */}
      {bugs.map((a, k) => {
        const [x, y] = P(a, 82);
        const t0 = ((k + 1) / (bugs.length + 1)).toFixed(3), t1 = (Math.min(0.98, (k + 1) / (bugs.length + 1) + 0.12)).toFixed(3);
        const pal = { o: SUN, a: k % 2 ? PINK : CYAN, b: '#ffffff' };
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <g>
              {!small && <animate attributeName="opacity" values="1;0;1" keyTimes={`0;${t0};${t1}`} dur={`${D}s`} repeatCount="indefinite" calcMode="discrete" />}
              <g>
                {!small && <animateTransform attributeName="transform" type="translate" values="0 0;0 2;0 0;0 -2" dur="1.2s" begin={`${-k * 0.25}s`} repeatCount="indefinite" calcMode="discrete" />}
                <g>{!small && <animate attributeName="opacity" values="1;0" dur="0.6s" repeatCount="indefinite" calcMode="discrete" />}{sprite(BUG_A, pal, 2)}</g>
                {!small && <g opacity="0"><animate attributeName="opacity" values="0;1" dur="0.6s" repeatCount="indefinite" calcMode="discrete" />{sprite(BUG_B, pal, 2)}</g>}
              </g>
            </g>
            {!small && (
              <g opacity="0">
                <animate attributeName="opacity" values="0;1;0" keyTimes={`0;${t0};${(+t0 + 0.07).toFixed(3)}`} dur={`${D}s`} repeatCount="indefinite" calcMode="discrete" />
                {[[-6, -6], [6, -6], [-7, 4], [7, 4], [0, -8], [0, 7]].map(([dx, dy], j) => <rect key={j} x={dx - 1.2} y={dy - 1.2} width="2.4" height="2.4" fill={j % 2 ? SUN : '#ffffff'} />)}
                <text y="-10" textAnchor="middle" fontFamily={MONO} fontWeight="900" fontSize="6" fill={SUN} stroke={INK} strokeWidth="1.6" paintOrder="stroke">+500</text>
              </g>
            )}
          </g>
        );
      })}
      {/* the ship circling the photo, nose outward, firing */}
      <g>
        <animateTransform attributeName="transform" type="rotate" values={small ? '-90 50 50' : '-200 50 50;20 50 50;-200 50 50'} dur={`${D * 2}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
        <g transform="translate(110 50) rotate(90)">
          {!small && [0, 1, 2].map((j) => (
            <rect key={j} x="-0.8" width="1.6" height="5" fill={CYAN}>
              <animate attributeName="y" values="-8;-30" dur="0.5s" begin={`${j * 0.166}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0" dur="0.5s" begin={`${j * 0.166}s`} repeatCount="indefinite" />
            </rect>
          ))}
          {sprite(SHIP, { w: '#ffffff', c: CYAN, p: PINK, y: SUN }, 1.8)}
          <rect x="-2.2" y="6" width="1.6" height="2.4" fill={SUN}><animate attributeName="height" values="2.4;4.4;2.4" dur="0.2s" repeatCount="indefinite" /></rect>
          <rect x="0.6" y="6" width="1.6" height="2.4" fill={SUN}><animate attributeName="height" values="4.4;2.4;4.4" dur="0.2s" repeatCount="indefinite" /></rect>
        </g>
      </g>
      {/* three hearts and PLAYER 1 */}
      <g transform="translate(50 116)">
        {[-12, 0, 12].map((x) => <g key={x} transform={`translate(${x} 0)`}>{sprite(HEART, { r: '#ff3a6a', w: '#ffffff' }, 1.4)}</g>)}
      </g>
      {!small && (
        <text x="50" y="134" textAnchor="middle" fontFamily={MONO} fontWeight="900" fontSize="8" letterSpacing="1.2" fill={CYAN} stroke={INK} strokeWidth="2.2" paintOrder="stroke">
          PLAYER 1<animate attributeName="opacity" values="1;1;0.2" keyTimes="0;0.7;1" dur="1.4s" repeatCount="indefinite" calcMode="discrete" />
        </text>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Sovereign: Arcade Cabinet (level 30) and Champion Cabinet (60)
 * The photo is the screen of an upright arcade cabinet. On the marquee the high score climbs on rolling digits
 * and a pixel Luna flies across; bulbs chase round the marquee; neon runs up the side art; on the control panel
 * the joystick wobbles and the buttons light in turn; INSERT COIN blinks on the coin door. */
export interface CabPal { body: string; body2: string; a: string; b: string; m1: string; m2: string; text: string; trim: string; bulb: string }
export const CAB: CabPal = { body: '#1a0838', body2: '#3a0a5a', a: PINK, b: CYAN, m1: '#ff5ea8', m2: '#6a1aff', text: '#fff27a', trim: CYAN, bulb: '#fff6c0' };
export const CHAMP: CabPal = { body: '#140c04', body2: '#3a260a', a: '#ffd84a', b: '#ff4a3a', m1: '#fff0b0', m2: '#c98a20', text: '#2a1404', trim: '#ffd84a', bulb: '#ffffff' };

const CAB_PATH = 'M-8 -44 H108 V-6 L118 2 V98 L136 116 V144 H-36 V116 L-18 98 V2 L-8 -6 Z';
const LUNA_MINI = ['o.....o', '.o...o.', 'aaobbaa', 'aabbbaa', 'aab.baa', '.o...o.'];

function Odometer({ x, y, digits, dur, color }: { x: number; y: number; digits: number[]; dur: (i: number) => number | null; color: string }) {
  const h = 8;
  return (
    <g transform={`translate(${x} ${y})`} fontFamily={MONO} fontWeight="900" fontSize="9" fill={color}>
      {digits.map((d, i) => {
        const t = dur(i);
        const steps = Array.from({ length: 10 }, (_, k) => `0 ${-((d + k) % 10) * h}`);
        return (
          <svg key={i} x={i * 6.4} y={-h + 1} width="6.4" height={h} overflow="hidden">
            <g>
              {t && <animateTransform attributeName="transform" type="translate" values={steps.join(';')} dur={`${t}s`} repeatCount="indefinite" calcMode="discrete" />}
              <g transform={`translate(0 ${t ? 0 : -d * h})`}>
                {Array.from({ length: 10 }, (_, k) => <text key={k} x="0.4" y={(k + 1) * h - 1}>{k}</text>)}
              </g>
            </g>
          </svg>
        );
      })}
    </g>
  );
}

export function ArcadeCabinet({ id, small, pal = CAB }: { id: string; small: boolean; pal?: CabPal }) {
  const bulbs: [number, number][] = [];
  for (let x = -4; x <= 104; x += 9) { bulbs.push([x, -41]); }
  for (let x = 104; x >= -4; x -= 9) { bulbs.push([x, -9]); }
  return (
    <>
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={pal.body2} /><stop offset="0.5" stopColor={pal.body} /><stop offset="1" stopColor={pal.body2} /></linearGradient>
        <linearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={pal.m1} /><stop offset="1" stopColor={pal.m2} /></linearGradient>
        <linearGradient id={`${id}-p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.body2} /><stop offset="1" stopColor={pal.body} /></linearGradient>
        <radialGradient id={`${id}-s`}><stop offset="0.9" stopColor={pal.b} stopOpacity="0" /><stop offset="0.96" stopColor={pal.b} stopOpacity="0.45" /><stop offset="1" stopColor={pal.b} stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}-q`}><rect x="-2" y="-38" width="104" height="26" rx="2" /></clipPath>
      </defs>
      {/* the cabinet, with the screen cut out */}
      <path d={`${CAB_PATH} ${HOLE}`} fillRule="evenodd" fill={`url(#${id}-b)`} stroke={pal.trim} strokeWidth="1.2" strokeLinejoin="round" />
      {/* the screen's bezel and its glow */}
      <circle cx="50" cy="50" r="53" fill="none" stroke="#05030a" strokeWidth="6" />
      <circle cx="50" cy="50" r="50.8" fill="none" stroke={pal.b} strokeWidth="1.2">
        <animate attributeName="opacity" values="1;0.6;1;0.85;1" dur="2.3s" repeatCount="indefinite" />
      </circle>
      <circle cx="50" cy="50" r="58" fill={`url(#${id}-s)`} />
      {/* the marquee: the score rolling up, a pixel Luna crossing */}
      <rect x="-2" y="-38" width="104" height="26" rx="2" fill={`url(#${id}-m)`} />
      <g clipPath={`url(#${id}-q)`}>
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x="-2" y={-36 + k * 4.4} width="104" height="0.8" fill="#000" opacity="0.12" />)}
        {!small && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="-20 -16;120 -16;120 -16" keyTimes="0;0.6;1" dur="7s" repeatCount="indefinite" />
            <g>
              <animateTransform attributeName="transform" type="translate" values="0 0;0 -1.6;0 0;0 1.6" dur="0.8s" repeatCount="indefinite" calcMode="discrete" />
              {sprite(LUNA_MINI, { o: pal.text, a: pal.a, b: '#ffffff' }, 1.4)}
            </g>
          </g>
        )}
      </g>
      <text x="4" y="-27" fontFamily={MONO} fontWeight="900" fontSize="7" letterSpacing="1" fill={pal.text}>HI-SCORE</text>
      {small
        ? <text x="96" y="-17" textAnchor="end" fontFamily={MONO} fontWeight="900" fontSize="9" fill={pal.text}>987650</text>
        : <Odometer x={57.6} y={-16} digits={[0, 9, 8, 7, 6, 5]} color={pal.text} dur={(i) => (i === 5 ? 0.5 : i === 4 ? 5 : i === 3 ? 50 : null)} />}
      {/* bulbs chasing round the marquee */}
      {bulbs.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r="1.5" fill={pal.bulb}>
          {!small && <animate attributeName="opacity" values="1;0.25;0.25" keyTimes="0;0.34;1" dur="0.9s" begin={`${(k % 3) * 0.3}s`} repeatCount="indefinite" calcMode="discrete" />}
        </circle>
      ))}
      {/* the side art: neon running up, a lightning flash */}
      {[[-13, 1], [113, -1]].map(([x, d]) => (
        <g key={x}>
          {[0, 1, 2].map((j) => (
            <line key={j} x1={x + d * j * 2.2} y1="96" x2={x + d * j * 2.2} y2="6" stroke={j % 2 ? pal.b : pal.a} strokeWidth="1.1" strokeDasharray="10 80" strokeLinecap="round">
              {!small && <animate attributeName="stroke-dashoffset" values="0;-90" dur={`${1.6 + j * 0.4}s`} repeatCount="indefinite" />}
            </line>
          ))}
          <path d={`M${x + d * 1} 40 L${x + d * 5} 50 L${x + d * 1} 52 L${x + d * 4} 64`} fill="none" stroke={pal.text} strokeWidth="1" strokeLinejoin="round" opacity="0.8">
            {!small && <animate attributeName="opacity" values="0.2;0.2;1;0.2" keyTimes="0;0.8;0.85;1" dur="3s" begin={x < 0 ? '0s' : '1.5s'} repeatCount="indefinite" />}
          </path>
        </g>
      ))}
      {/* the control panel */}
      <path d="M-18 102 H118 L130 116 H-30 Z" fill={`url(#${id}-p)`} stroke={pal.trim} strokeWidth="0.8" />
      <g transform="translate(10 110)">
        <ellipse rx="7" ry="2.4" fill="#05030a" />
        <g>
          {!small && <animateTransform attributeName="transform" type="rotate" values="0;-22;14;0;18;-10;0" dur="2.2s" repeatCount="indefinite" />}
          <line x1="0" y1="0" x2="0" y2="-9" stroke="#c8c8d8" strokeWidth="1.6" strokeLinecap="round" />
          <circle cy="-10" r="3.4" fill={pal.a} stroke="#05030a" strokeWidth="0.6" /><circle cx="-1" cy="-11" r="1" fill="#ffffff" opacity="0.8" />
        </g>
      </g>
      {[[66, 111, pal.a], [80, 108, pal.b], [94, 111, pal.text]].map(([x, y, c], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <ellipse rx="4" ry="1.8" fill="#05030a" cy="1" />
          <ellipse rx="3.4" ry="1.6" fill={c as string}>
            {!small && <animate attributeName="ry" values="1.6;1.6;0.8;1.6" keyTimes="0;0.6;0.7;1" dur="1.8s" begin={`${k * 0.6}s`} repeatCount="indefinite" />}
          </ellipse>
          <circle r="5" fill={c as string} opacity="0">
            {!small && <animate attributeName="opacity" values="0;0;0.5;0" keyTimes="0;0.6;0.7;1" dur="1.8s" begin={`${k * 0.6}s`} repeatCount="indefinite" />}
          </circle>
        </g>
      ))}
      {/* the coin door */}
      <rect x="28" y="120" width="44" height="20" rx="2" fill="#05030a" stroke={pal.trim} strokeWidth="0.6" />
      {[40, 60].map((x) => (
        <g key={x}>
          <rect x={x - 3} y="123" width="6" height="7" rx="1" fill="#ff2a2a"><animate attributeName="opacity" values="1;0.5;1" dur="1.2s" repeatCount="indefinite" /></rect>
          <rect x={x - 0.5} y="124" width="1" height="5" fill="#05030a" />
        </g>
      ))}
      {!small && (
        <text x="50" y="137" textAnchor="middle" fontFamily={MONO} fontWeight="900" fontSize="5" letterSpacing="0.6" fill={pal.bulb}>
          <animate attributeName="opacity" values="1;0" dur="1s" repeatCount="indefinite" calcMode="discrete" />INSERT COIN
        </text>
      )}
    </>
  );
}
