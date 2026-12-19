import type { ReactNode } from 'react';
import type { MothSkin } from '../lib/cosmetics';

/* Seat decorations for the Deep Cover lobby: a limited Mythical or a Sovereign Luna dresses its player's banner in its
 * own theme (the Nine-Tail fans its tails under the seat and wears a crown, the whale spouts water and blows bubbles,
 * the kitten has ears and a curly tail...). Drawn in the banner's own units: the card is 136 wide and 275 tall with its
 * point at 68,275; everything is still, so six of them cost nothing. */

const R = (inner: ReactNode) => <g transform="translate(136 0) scale(-1 1)">{inner}</g>;
/** draw a piece on the left and its mirror on the right */
const Both = ({ children }: { children: ReactNode }) => <>{children}{R(children)}</>;
const Bubble = ({ x, y, r }: { x: number; y: number; r: number }) => <g><circle cx={x} cy={y} r={r} fill="rgba(190,230,255,0.25)" stroke="#bfe6ff" strokeWidth="1" /><circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.28} fill="#ffffff" opacity="0.8" /></g>;
const Star = ({ x, y, s = 1, c = '#ffffff' }: { x: number; y: number; s?: number; c?: string }) => <path d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z" transform={`translate(${x} ${y}) scale(${s})`} fill={c} />;
const Cloud = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <path d="M-12 4 a6 6 0 0 1 3 -10 a8 8 0 0 1 13 -3 a7 7 0 0 1 12 4 a6 6 0 0 1 2 9 Z" transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff" opacity="0.9" />;
const Leaf = ({ x, y, r, c = '#4ac06a' }: { x: number; y: number; r: number; c?: string }) => <path d="M0 0 C4 -4 11 -4 15 0 C11 4 4 4 0 0 Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={c} stroke="#1f6a34" strokeWidth="0.7" />;

function pieces(key: string, s: MothSkin): ReactNode {
  const e = s.edge;
  switch (key) {
    case 'thief': return (
      <>
        {/* long bunny ears behind the top, a mask across it, the loot sack hanging off the point */}
        <Both><ellipse cx="42" cy="-14" rx="7" ry="22" transform="rotate(-10 42 -14)" fill={s.body} stroke={e} strokeWidth="1.2" /><ellipse cx="42" cy="-14" rx="3.2" ry="15" transform="rotate(-10 42 -14)" fill="#ffc6d8" /></Both>
        <path d="M48 -10 C56 -16 62 -14 68 -11 C74 -14 80 -16 88 -10 C86 -3 80 -1 75 -3 C72 -4 70 -5 68 -5 C66 -5 64 -4 61 -3 C56 -1 50 -3 48 -10 Z" fill="#14161f" stroke="#ffffff" strokeWidth="0.6" />
        <Both><ellipse cx="58" cy="-9" rx="3.4" ry="2.6" fill="#ffffff" /></Both>
        <path d="M84 262 C98 258 108 268 106 282 C104 294 90 296 84 288 C80 282 78 270 84 262 Z" fill="#b8925a" stroke="#4a3414" strokeWidth="1.2" />
        <path d="M95 275 A5 5 0 1 0 99 283 A4 4 0 1 1 95 275 Z" fill="#3a5aa8" />
        <path d="M110 290 L114 295 L110 300 L106 295 Z" fill="#ff8ab4" stroke="#ffffff" strokeWidth="0.6" />
        <circle cx="74" cy="300" r="3" fill="#ffd24a" stroke="#a8781a" strokeWidth="0.6" />
      </>
    );
    case 'kitsune': return (
      <>
        {/* a fan of tails spread under the seat, foxfire at the top corners and a little crown */}
        {[-60, -38, -16, 16, 38, 60].map((a, k) => (
          <path key={k} d="M0 0 C-9 20 -9 50 0 70 C9 50 9 20 0 0 Z" transform={`translate(68 258) rotate(${a + 180}) translate(0 -2)`} fill={k % 2 ? '#e8f4ff' : '#9fb8ff'} stroke="#c9a24e" strokeWidth="0.8" />
        ))}
        <path d="M56 -2 L58 -16 L63 -8 L68 -20 L73 -8 L78 -16 L80 -2 Z" fill="#e8c27a" stroke="#7a4a10" strokeWidth="1" />
        <circle cx="68" cy="-12" r="2" fill="#7aa2ff" />
        <Both><path d="M2 -4 C-4 -12 -2 -22 4 -28 C6 -20 12 -16 10 -8 C9 -4 6 -2 2 -4 Z" fill="#bfe6ff" stroke="#5a7aff" strokeWidth="0.8" /><path d="M4 -8 C2 -12 3 -16 5 -19 C6 -15 8 -13 7 -10 Z" fill="#ffffff" /></Both>
      </>
    );
    case 'token': return (
      <g shapeRendering="crispEdges">
        {/* an arcade coin on top, stacks of pixel coins on the sides, pixel stars under the point */}
        <circle cx="68" cy="-12" r="13" fill="#ffd84a" stroke="#c98a10" strokeWidth="2" />
        <Star x={68} y={-12} s={2} c="#c98a10" />
        <Both>{[0, 1, 2, 3].map((k) => <rect key={k} x="-12" y={150 - k * 7} width="12" height="5" fill={k % 2 ? '#ffd84a' : '#e8a82a'} stroke="#7a4a10" strokeWidth="0.6" />)}</Both>
        {[[50, 292, '#5ef2ff'], [68, 304, '#ff5ea8'], [86, 292, '#ffe45e']].map(([x, y, c], k) => <g key={k}><rect x={(x as number) - 2} y={(y as number) - 6} width="4" height="12" fill={c as string} /><rect x={(x as number) - 6} y={(y as number) - 2} width="12" height="4" fill={c as string} /></g>)}
      </g>
    );
    case 'robo': return (
      <>
        {/* an antenna with a glowing bulb, bolts down the sides, thruster flames under the point */}
        <path d="M68 0 L68 -18" stroke="#8a9ab8" strokeWidth="2.4" />
        <circle cx="68" cy="-22" r="5" fill="#ff3fd0" stroke="#ffffff" strokeWidth="1" />
        <Both>{[60, 120, 180].map((y) => <g key={y}><circle cx="-4" cy={y} r="5" fill="#a8b8d8" stroke="#4a5a7a" strokeWidth="1" /><path d={`M-7 ${y} L-1 ${y} M-4 ${y - 3} L-4 ${y + 3}`} stroke="#4a5a7a" strokeWidth="1.2" /></g>)}</Both>
        <Both><path d="M58 282 C54 292 56 302 60 308 C62 300 64 294 62 284 Z" fill="#4af0ff" /><path d="M58 284 C56 290 57 296 59 300 C60 295 61 291 60 286 Z" fill="#ffffff" /></Both>
      </>
    );
    case 'bunny': return (
      <>
        {/* two long ears, a fluffy tail under the point, little stars */}
        <Both><ellipse cx="48" cy="-16" rx="8" ry="24" transform="rotate(-14 48 -16)" fill={s.body} stroke={e} strokeWidth="1.2" /><ellipse cx="48" cy="-16" rx="3.6" ry="16" transform="rotate(-14 48 -16)" fill="#ffc6d8" /></Both>
        <circle cx="68" cy="290" r="11" fill="#ffffff" stroke={e} strokeWidth="1" />
        <Both><Star x={-6} y={110} c="#ffe9a8" /><Star x={-8} y={170} s={0.7} c="#ffe9a8" /></Both>
      </>
    );
    case 'kitty': return (
      <>
        {/* cat ears on the top corners, a curly tail off the point, clouds on the sides */}
        <Both><path d="M2 2 L14 -34 L38 2 Z" fill={s.body} stroke={e} strokeWidth="1.2" strokeLinejoin="round" /><path d="M10 0 L15 -22 L29 0 Z" fill="#ffc6d8" /></Both>
        <path d="M80 268 C96 276 108 268 106 254 C104 244 94 244 94 252" stroke={s.w2} strokeWidth="6" fill="none" strokeLinecap="round" />
        <Cloud x={-4} y={130} /><Cloud x={140} y={190} s={0.8} />
      </>
    );
    case 'owl': return (
      <>
        {/* feather tufts on the top corners, feathered wings on the sides, a branch under the point */}
        <Both><path d="M6 2 C2 -10 4 -22 12 -30 C14 -20 20 -12 26 -6 C20 -2 12 0 6 2 Z" fill={s.w2} stroke={e} strokeWidth="1" /></Both>
        <Both>{[0, 1, 2, 3].map((k) => <path key={k} d={`M0 ${90 + k * 18} C-10 ${94 + k * 18} -16 ${104 + k * 18} -18 ${114 + k * 18} C-10 ${110 + k * 18} -4 ${106 + k * 18} 0 ${104 + k * 18} Z`} fill={k % 2 ? s.w1 : s.w2} stroke={e} strokeWidth="0.8" />)}</Both>
        <path d="M24 290 C50 282 86 282 112 292" stroke="#6a4a2a" strokeWidth="5" fill="none" strokeLinecap="round" />
        <Leaf x={30} y={288} r={150} /><Leaf x={104} y={290} r={30} />
      </>
    );
    case 'bat': return (
      <>
        {/* bat wings flaring from the top corners, a crescent moon under the point */}
        <Both><path d="M8 6 C-4 -4 -12 -18 -14 -30 C-8 -24 -2 -24 2 -28 C4 -20 10 -18 14 -22 C14 -12 18 -6 24 -2 C18 2 12 4 8 6 Z" fill="#5a3a9a" stroke="#c8b0ff" strokeWidth="1.1" strokeLinejoin="round" /></Both>
        <path d="M58 282 A14 14 0 1 0 82 296 A11 11 0 1 1 58 282 Z" fill="#ffe9a8" />
        <Both><path d="M-8 150 l4 3 l4 -3 l-1 5 l-3 2 l-3 -2 Z" fill="#8a6ad8" /></Both>
      </>
    );
    case 'whale': return (
      <>
        {/* a water spout on top, bubbles up the sides, a tail fluke under the point */}
        <path d="M68 2 C66 -8 64 -14 60 -18 M68 2 C68 -10 68 -18 68 -26 M68 2 C70 -8 72 -14 76 -18" stroke="#8ad8ff" strokeWidth="3" fill="none" strokeLinecap="round" />
        {[[56, -22], [68, -30], [80, -22]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="3" fill="#bfe6ff" />)}
        <Both><Bubble x={-6} y={120} r={6} /><Bubble x={-10} y={150} r={4} /><Bubble x={-5} y={176} r={3} /></Both>
        <path d="M68 270 C56 284 40 290 30 286 C40 296 58 296 68 288 C78 296 96 296 106 286 C96 290 80 284 68 270 Z" fill={s.w2} stroke={e} strokeWidth="1.1" />
      </>
    );
    case 'seahorse': return (
      <>
        {/* a crest on top, seaweed up the sides, a curled tail under the point, bubbles */}
        <path d="M56 2 C58 -8 62 -14 68 -18 C74 -14 78 -8 80 2" fill={s.w1} stroke={e} strokeWidth="1" />
        <Both><path d="M-2 240 C-12 220 4 200 -6 180 C-14 164 2 150 -4 134" stroke="#3ac07a" strokeWidth="4" fill="none" strokeLinecap="round" /></Both>
        <path d="M68 272 C68 292 84 300 92 292 C98 286 92 278 86 282" stroke={s.w2} strokeWidth="5" fill="none" strokeLinecap="round" />
        <Bubble x={42} y={-14} r={4} /><Bubble x={96} y={-20} r={3} />
      </>
    );
    case 'werewolf': return (
      <>
        {/* wolf ears on the top corners, a full moon behind the top, claw marks on the sides */}
        <circle cx="68" cy="-10" r="16" fill="#ffe9a8" opacity="0.9" />
        <Both><path d="M2 4 L10 -26 L30 2 Z" fill={s.w2} stroke={e} strokeWidth="1.2" strokeLinejoin="round" /><path d="M9 0 L12 -14 L22 0 Z" fill="#8a6a5a" /></Both>
        <Both>{[0, 1, 2].map((k) => <path key={k} d={`M${-4 - k * 4} ${120 + k * 3} L${-12 - k * 4} ${150 + k * 3}`} stroke="#ff8a8a" strokeWidth="2" strokeLinecap="round" />)}</Both>
      </>
    );
    case 'vampire': return (
      <>
        {/* a tall cape collar flaring from the top corners, a red rose under the point, little bats */}
        <Both><path d="M2 8 C-6 -6 -8 -20 -4 -32 C4 -20 14 -12 30 -6 C20 0 10 4 2 8 Z" fill="#2a0a1a" stroke="#c8102e" strokeWidth="1.2" /></Both>
        <circle cx="68" cy="290" r="8" fill="#c8102e" /><path d="M64 288 C66 284 70 284 72 288 M62 292 C66 290 70 290 74 292" stroke="#7a0818" strokeWidth="1" fill="none" />
        <Leaf x={60} y={296} r={160} c="#2a8a4a" /><Leaf x={76} y={296} r={20} c="#2a8a4a" />
        <Both><path d="M-10 160 l4 3 l4 -3 l-1 5 l-3 2 l-3 -2 Z" fill="#2a0a1a" /></Both>
      </>
    );
    case 'balloon': return (
      <>
        {/* a little balloon floating above, bunting across the top, clouds on the sides */}
        <path d="M68 -40 C78 -40 82 -32 81 -26 C80 -20 74 -16 71 -12 L65 -12 C62 -16 56 -20 55 -26 C54 -32 58 -40 68 -40 Z" fill={s.w2} stroke={e} strokeWidth="1" />
        <rect x="64" y="-8" width="8" height="5" fill="#b87e44" stroke="#6a4220" strokeWidth="0.6" />
        <path d="M0 -18 Q28 -12 54 -18 M82 -18 Q108 -12 136 -18" stroke="#ffffff" strokeWidth="0.8" fill="none" opacity="0.7" />
        {[14, 36, 100, 122].map((x, k) => <path key={x} d={`M${x - 6} -16 L${x + 6} -16 L${x} -5 Z`} fill={['#ff8ab0', '#8ad8ff', '#ffe45e', '#8ae0a8'][k]} />)}
        <Cloud x={-4} y={120} /><Cloud x={138} y={170} s={0.9} /><Cloud x={0} y={220} s={0.7} />
      </>
    );
    case 'kite': return (
      <>
        {/* a diamond kite at the top corner, its tail with bows trailing down the side */}
        <path d="M120 -34 L134 -14 L120 8 L106 -14 Z" fill={s.w2} stroke={e} strokeWidth="1.1" />
        <path d="M120 -34 L120 8 M106 -14 L134 -14" stroke={e} strokeWidth="0.8" />
        <path d="M120 8 C150 40 128 80 146 120 C160 150 140 190 150 220" stroke="#ffffff" strokeWidth="1" fill="none" />
        {[[134, 50], [142, 110], [146, 170]].map(([x, y], k) => <path key={k} d={`M${x - 6} ${y - 3} L${x} ${y} L${x - 6} ${y + 3} Z M${x + 6} ${y - 3} L${x} ${y} L${x + 6} ${y + 3} Z`} fill={['#ff8ab0', '#ffe45e', '#8ad8ff'][k]} />)}
      </>
    );
    case 'dandelion': return (
      <>
        {/* a dandelion clock above the seat, seeds drifting down the sides, leaves under the point */}
        <path d="M68 0 L68 -14" stroke="#7ac86a" strokeWidth="2" />
        <circle cx="68" cy="-24" r="12" fill="rgba(255,255,255,0.2)" />
        {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return <path key={k} d={`M68 -24 L${68 + Math.cos(a) * 12} ${-24 + Math.sin(a) * 12}`} stroke="#ffffff" strokeWidth="0.8" />; })}
        <Both>{[110, 160, 210].map((y, k) => <g key={y} transform={`translate(${-6 - k * 3} ${y}) rotate(${-20 + k * 15})`}><path d="M0 0 L0 8" stroke="#ffffff" strokeWidth="0.8" />{[-40, 0, 40].map((r) => <path key={r} d="M0 0 L0 -5" transform={`rotate(${r})`} stroke="#ffffff" strokeWidth="0.7" />)}</g>)}</Both>
        <Leaf x={66} y={286} r={160} c="#5ab85a" /><Leaf x={70} y={286} r={20} c="#5ab85a" />
      </>
    );
    case 'humming': return (
      <>
        {/* a flower on each top corner, a vine down the side, a blossom under the point */}
        <Both>{[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="6" cy="-10" rx="4" ry="7" transform={`rotate(${r} 6 -2)`} fill="#ff6a9a" />)}<circle cx="6" cy="-2" r="3" fill="#ffd24a" /></Both>
        <path d="M-6 30 C4 70 -10 110 0 150 C8 180 -6 210 2 240" stroke="#3a9a4a" strokeWidth="2" fill="none" />
        <Leaf x={-2} y={80} r={200} /><Leaf x={0} y={150} r={-20} /><Leaf x={0} y={210} r={200} />
        {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="68" cy="282" rx="5" ry="9" transform={`rotate(${r} 68 290)`} fill={s.spot} />)}
        <circle cx="68" cy="290" r="3.6" fill="#ffd24a" />
      </>
    );
    default: return null;
  }
}

/** the decoration for a seat whose Luna has one, behind the banner; null for every other Luna */
export function SeatDecor({ s }: { s: MothSkin }) {
  const key = s.shape ?? s.fx ?? '';
  const art = pieces(key, s);
  if (!art) return null;
  return (
    <svg aria-hidden viewBox="-16 -46 168 362" className="pointer-events-none absolute -left-[12%] -top-[46px] h-[calc(100%+87px)] w-[124%] overflow-visible" preserveAspectRatio="none">
      {art}
    </svg>
  );
}
