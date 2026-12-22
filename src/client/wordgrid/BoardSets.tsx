import type { CSSProperties, ReactNode } from 'react';
import type { BoardArt, BoardSkin, FrameDef } from '../lib/cosmetics';

/* ============================================================ Night Cipher board sets: the drawings
 * Each set has its own stone (shape and the drawing cut into it), its own wall, and its own splash when a word lands;
 * no set is another set in new colours. Commons are still drawings; Rares move one thing; Epics bring the wall to
 * life; Legendaries move the stones and the wall; Mythicals are whole scenes. Every loop is CSS (styles.css, .nb-*)
 * and stops under Reduce motion and the Battery saver (html.calm). */

type Deco = (p: { i: number; hot: boolean; s: BoardSkin }) => ReactNode;
type Part = { shape?: CSSProperties; deco?: Deco; wall?: (s: BoardSkin) => ReactNode; splash: Splash; trail?: 'glow' | 'dash' | 'beads' };
type Splash = 'blood' | 'water' | 'ink' | 'drops' | 'notes' | 'shards' | 'wax' | 'mud' | 'feathers' | 'gears' | 'petals' | 'embers' | 'goo' | 'runes' | 'wisps' | 'rust' | 'dust' | 'snow' | 'coins' | 'stars' | 'hearts';

const R = (n: number) => { let a = (n * 2654435761) >>> 0; return () => { a = (Math.imul(a ^ (a >>> 15), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)) >>> 0; return a / 4294967296; }; };
const svg = (children: ReactNode, cls = '') => <svg viewBox="0 0 100 100" className={`pointer-events-none absolute inset-0 h-full w-full ${cls}`} aria-hidden>{children}</svg>;
const wallSvg = (children: ReactNode, cls = '') => <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" className={`pointer-events-none absolute inset-0 h-full w-full ${cls}`} aria-hidden>{children}</svg>;

export const PARTS: Record<BoardArt, Part> = {
  /* ---------------------------------------------------------------- Common */
  well: {
    splash: 'water',
    deco: ({ i }) => svg(<>
      <path d={`M${6 + (i % 3) * 4} 94 q8 -14 22 -6 q6 -10 16 -2 l0 8 z`} fill="#4a6a32" opacity="0.75" />
      <circle cx={18 + (i % 4) * 3} cy="88" r="4" fill="#6a8a3a" opacity="0.6" />
      <path d={`M${70 + (i % 2) * 8} 8 l-6 18 l5 10 l-4 14`} fill="none" stroke="#14140f" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="74" cy="72" rx="16" ry="9" fill="#0a1410" opacity="0.25" />
    </>),
    wall: () => wallSvg(<g fill="none" stroke="#2a3324" strokeWidth="3" opacity="0.6">{[0, 1, 2, 3, 4, 5, 6, 7].map((r) => <path key={r} d={`M0 ${r * 100 + 50} H400`} />)}{[0, 1, 2, 3, 4, 5, 6, 7].map((r) => [0, 1, 2, 3].map((c) => <path key={`${r}${c}`} d={`M${c * 110 + (r % 2) * 55} ${r * 100 + 50} v100`} />))}</g>)
  },
  plank: {
    splash: 'blood',
    shape: { borderRadius: '6%' },
    deco: ({ i }) => svg(<>
      {[18, 38, 62, 82].map((y, k) => <path key={y} d={`M0 ${y + ((i + k) % 3) * 2} C30 ${y - 6} 60 ${y + 8} 100 ${y - 2}`} fill="none" stroke="#1e1208" strokeWidth="1.6" opacity="0.55" />)}
      <circle cx="12" cy="12" r="4" fill="#5a5a5a" stroke="#1a1a1a" /><circle cx="88" cy="88" r="4" fill="#5a5a5a" stroke="#1a1a1a" />
      {i % 4 === 1 && <path d="M58 0 L52 30 L60 46" fill="none" stroke="#0e0804" strokeWidth="2.5" />}
    </>),
    wall: () => wallSvg(<g>{[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={k * 60} y="0" width="56" height="800" fill={k % 2 ? '#1a1008' : '#140c06'} />)}<path d="M120 0 V800 M300 0 V800" stroke="#000" strokeWidth="4" opacity="0.5" /></g>)
  },
  bathtile: {
    splash: 'rust',
    shape: { borderRadius: '4%' },
    deco: ({ i }) => svg(<>
      <rect x="2" y="2" width="96" height="96" fill="none" stroke="#7a8286" strokeWidth="3" />
      {i % 3 === 0 && <path d="M10 20 L40 48 L36 70 L60 96" fill="none" stroke="#5a6266" strokeWidth="1.6" />}
      {i % 5 === 2 && <><path d="M64 0 C64 12 66 18 66 30" stroke="#8a3a2a" strokeWidth="3" strokeLinecap="round" /><circle cx="66" cy="32" r="3" fill="#8a3a2a" /></>}
    </>),
    wall: () => wallSvg(<g stroke="#2a3034" strokeWidth="2" fill="none">{Array.from({ length: 17 }, (_, k) => <path key={k} d={`M${k * 25} 0 V800`} />)}{Array.from({ length: 33 }, (_, k) => <path key={`h${k}`} d={`M0 ${k * 25} H400`} />)}</g>)
  },
  newsprint: {
    splash: 'ink',
    shape: { borderRadius: '3%' },
    deco: ({ i }) => svg(<>
      <rect x="10" y="10" width="80" height="9" fill="#3a3630" opacity="0.5" />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={k % 2 ? 54 : 10} y={26 + Math.floor(k / 2) * 9} width="36" height="3" fill="#3a3630" opacity="0.35" />)}
      <ellipse cx={30 + (i % 3) * 18} cy={70 + (i % 2) * 10} rx="22" ry="14" fill="#5a5448" opacity="0.28" />
    </>),
    wall: () => wallSvg(<g fill="#2a2620" opacity="0.7">{Array.from({ length: 40 }, (_, k) => <rect key={k} x={(k % 4) * 100 + 10} y={Math.floor(k / 4) * 80 + 20} width={70 + (k % 3) * 8} height="4" />)}</g>)
  },
  brick: {
    splash: 'dust',
    shape: { borderRadius: '3%' },
    deco: ({ i }) => svg(<>
      <path d="M0 33 H100 M0 66 H100" stroke="#2a120a" strokeWidth="4" />
      <path d={`M${i % 2 ? 30 : 60} 0 V33 M${i % 2 ? 70 : 30} 33 V66 M${i % 2 ? 30 : 60} 66 V100`} stroke="#2a120a" strokeWidth="4" />
      {i % 4 === 3 && <path d="M100 0 L80 0 L100 18 Z" fill="#160804" />}
    </>),
    wall: () => wallSvg(<g fill="#1e0e08" stroke="#0c0503" strokeWidth="4">{Array.from({ length: 32 }, (_, r) => Array.from({ length: 5 }, (_, c) => <rect key={`${r}-${c}`} x={c * 90 - (r % 2) * 45} y={r * 26} width="90" height="26" />))}</g>)
  },
  fogglass: {
    splash: 'drops',
    deco: ({ i }) => svg(<>
      <rect width="100" height="100" fill="rgba(230,240,250,0.12)" />
      <path d={`M${15 + (i % 3) * 10} 10 C${30 + (i % 3) * 10} 40 ${20 + (i % 2) * 20} 70 ${40 + (i % 3) * 10} 95`} fill="none" stroke="rgba(10,14,18,0.55)" strokeWidth="7" strokeLinecap="round" />
      {[0, 1, 2].map((k) => <circle key={k} cx={70 + k * 8} cy={20 + ((i + k) % 4) * 14} r="2.2" fill="rgba(240,248,255,0.55)" />)}
    </>),
    wall: () => wallSvg(<g>{Array.from({ length: 14 }, (_, k) => <path key={k} d={`M${k * 30 + 8} 0 C${k * 30 + 12} 120 ${k * 30 + 2} 240 ${k * 30 + 9} 380`} stroke="rgba(200,215,230,0.07)" strokeWidth="5" fill="none" />)}</g>)
  },

  /* ---------------------------------------------------------------- Rare: one thing moves */
  grave: {
    splash: 'dust',
    shape: { borderRadius: '46% 46% 6% 6% / 34% 34% 6% 6%' },
    deco: () => svg(<>
      <path d="M50 10 V26 M43 16 H57" stroke="#2a2a28" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 96 q10 -10 18 -2 q8 -8 16 0" fill="#3a4a2a" opacity="0.7" />
      <path d="M78 34 l-4 10 l4 6" fill="none" stroke="#2a2a28" strokeWidth="1.5" />
    </>),
    // fog creeps across the graveyard
    wall: () => <>
      {wallSvg(<g fill="#0a0b0c">{[40, 140, 260, 350].map((x, k) => <path key={x} d={`M${x} 800 v-${60 + k * 12} q22 -26 44 0 v${60 + k * 12} z`} />)}<path d="M200 800 v-130 M180 690 h40" stroke="#0a0b0c" strokeWidth="10" /></g>)}
      <div className="nb-fog absolute inset-x-[-50%] bottom-0 h-[38%]" style={{ background: 'radial-gradient(50% 60% at 30% 70%, rgba(200,205,210,0.18), transparent 70%), radial-gradient(40% 50% at 75% 80%, rgba(200,205,210,0.14), transparent 70%)' }} />
    </>
  },
  asylum: {
    splash: 'rust',
    shape: { borderRadius: '5%' },
    deco: ({ i }) => svg(<>
      <path d="M50 0 V100 M0 50 H100" stroke="#6a8270" strokeWidth="2.4" />
      {i % 3 === 1 && <path d="M60 58 q10 6 6 18 q-4 10 6 18" fill="none" stroke="#5a1410" strokeWidth="3" opacity="0.6" />}
      {i % 4 === 0 && <rect x="8" y="8" width="34" height="34" fill="#4a5a4e" opacity="0.25" />}
    </>),
    // a fluorescent tube that will not stay on
    wall: () => <>
      {wallSvg(<g stroke="#2a3a32" strokeWidth="2" fill="none">{Array.from({ length: 17 }, (_, k) => <path key={k} d={`M${k * 25} 440 V800`} />)}{Array.from({ length: 15 }, (_, k) => <path key={`h${k}`} d={`M0 ${440 + k * 25} H400`} />)}</g>)}
      <div className="nb-tube absolute left-1/2 top-[7%] h-2 w-[46%] -translate-x-1/2 rounded-full" style={{ background: '#e8fff0', boxShadow: '0 0 30px 10px rgba(200,255,220,0.35), 0 0 120px 40px rgba(200,255,220,0.12)' }} />
    </>
  },
  musicbox: {
    splash: 'notes',
    shape: { borderRadius: '12%' },
    deco: ({ i }) => svg(<>
      <rect x="5" y="5" width="90" height="90" rx="10" fill="none" stroke="#c8a05a" strokeWidth="2.5" />
      <rect x="10" y="10" width="80" height="80" rx="7" fill="none" stroke="#c8a05a" strokeWidth="0.8" strokeDasharray="2 3" />
      {/* a little cog turning in one corner */}
      <g className="nb-spin" style={{ transformOrigin: `${i % 2 ? 84 : 16}px 84px` }}>
        <circle cx={i % 2 ? 84 : 16} cy="84" r="6" fill="none" stroke="#a8803a" strokeWidth="3" strokeDasharray="2.4 2" />
        <circle cx={i % 2 ? 84 : 16} cy="84" r="2" fill="#a8803a" />
      </g>
    </>),
    wall: () => wallSvg(<g fill="none" stroke="rgba(240,200,120,0.12)" strokeWidth="2">{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M0 ${300 + k * 14} H400`} />)}<text x="60" y="296" fontSize="40" fill="rgba(240,200,120,0.16)">♪</text><text x="300" y="350" fontSize="34" fill="rgba(240,200,120,0.12)">♫</text></g>)
  },
  bone: {
    splash: 'shards',
    shape: { borderRadius: '30% 30% 30% 30% / 22% 22% 22% 22%' },
    deco: ({ i }) => svg(<>
      <g opacity="0.22" fill="#3a2c18" transform={`rotate(${i % 2 ? 45 : -45} 50 50)`}><rect x="22" y="46" width="56" height="8" rx="4" /><circle cx="22" cy="44" r="6" /><circle cx="22" cy="56" r="6" /><circle cx="78" cy="44" r="6" /><circle cx="78" cy="56" r="6" /></g>
      {i % 3 === 2 && <path d="M30 6 l4 12 l-3 8" fill="none" stroke="#6a5a3a" strokeWidth="1.4" />}
    </>),
    // a wind chime of bones swaying from the ceiling
    wall: () => <div className="nb-swing absolute inset-x-0 top-0 h-[70%]" style={{ transformOrigin: '50% 0' }}>
      {wallSvg(<g stroke="#4a3e2a" strokeWidth="2" fill="#bfae88">{[60, 140, 220, 300].map((x, k) => <g key={x}><line x1={x} y1="0" x2={x} y2={300 + k * 60} /><rect x={x - 6} y={300 + k * 60} width="12" height="80" rx="6" /></g>)}</g>)}
    </div>
  },
  wax: {
    splash: 'wax',
    shape: { borderRadius: '10% 10% 16% 16%' },
    // wax runs down from the top of each stone, slowly
    deco: ({ i, s }) => svg(<>
      {[18 + (i % 3) * 6, 62 - (i % 2) * 8].map((x, k) => <g key={k} className="nb-melt" style={{ transformOrigin: `${x}px 0px`, animationDelay: `${(i * 0.37 + k) % 3}s` }}><rect x={x} y="0" width="9" height={22 + k * 10} rx="4.5" fill={s.rim} /><circle cx={x + 4.5} cy={22 + k * 10} r="5.5" fill={s.rim} /></g>)}
    </>),
    wall: () => wallSvg(<g>{[70, 200, 330].map((x, k) => <g key={x}><rect x={x - 12} y={560 + k * 20} width="24" height="240" fill="#3a0a0e" /><path d={`M${x} ${520 + k * 20} c10 14 10 26 0 34 c-10 -8 -10 -20 0 -34z`} fill="#ffb347" className="nb-wick" style={{ transformOrigin: `${x}px ${554 + k * 20}px` }} /></g>)}</g>)
  },

  /* ---------------------------------------------------------------- Epic: the wall comes alive */
  doll: {
    splash: 'blood',
    shape: { borderRadius: '22%' },
    deco: ({ i }) => svg(<>
      <circle cx="22" cy="70" r="9" fill="#ff9ab0" opacity="0.35" /><circle cx="78" cy="70" r="9" fill="#ff9ab0" opacity="0.35" />
      <path d={`M${i % 2 ? 72 : 28} 0 L${i % 2 ? 64 : 36} 22 L${i % 2 ? 74 : 26} 34 L${i % 2 ? 66 : 34} 52`} fill="none" stroke="#6a5a54" strokeWidth="1.6" />
      <path d="M6 50 H94" stroke="#b8a49a" strokeWidth="1" strokeDasharray="4 3" opacity="0.6" />
    </>),
    // a doll's eyes, too big, on the wall: they blink and follow
    wall: () => <div className="absolute left-1/2 top-[10%] flex -translate-x-1/2 gap-[10vw]">
      {[0, 1].map((k) => (
        <div key={k} className="nb-blink relative h-[11vw] max-h-[90px] w-[15vw] max-w-[120px] overflow-hidden rounded-[50%]" style={{ background: '#f4ece6', boxShadow: '0 0 0 3px #2a1a20, 0 0 40px rgba(255,154,176,0.15)' }}>
          <div className="nb-look absolute left-1/2 top-1/2 h-[80%] w-[44%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 40% 35%, #8ab8ff, #2a4a8a 60%, #0a1430)' }}>
            <div className="absolute left-1/2 top-1/2 h-[40%] w-[40%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" />
          </div>
        </div>
      ))}
    </div>
  },
  swamp: {
    splash: 'mud',
    shape: { borderRadius: '40% 46% 38% 44% / 44% 38% 46% 40%' },
    // a ripple opens in the water of each stone
    deco: ({ i }) => svg(<>
      <ellipse cx="50" cy="70" rx="30" ry="9" fill="none" stroke="#8aba4a" strokeWidth="1.5" className="nb-ripple" style={{ transformOrigin: '50px 70px', animationDelay: `${(i * 0.41) % 3}s` }} />
      <path d={`M${10 + (i % 3) * 6} 20 q6 -6 12 0 q6 -6 12 0`} fill="none" stroke="#4a6a2a" strokeWidth="2" opacity="0.7" />
    </>),
    wall: () => <>
      {wallSvg(<g fill="#0a1006">{[30, 90, 300, 360].map((x, k) => <path key={x} d={`M${x} 800 L${x + 4} ${560 - k * 20} L${x + 8} 800 Z`} />)}<ellipse cx="350" cy="140" rx="40" ry="40" fill="rgba(200,220,160,0.12)" /></g>)}
      <div className="nb-wave absolute inset-x-[-10%] bottom-0 h-[16%]" style={{ background: 'radial-gradient(60% 100% at 50% 100%, rgba(60,90,30,0.55), transparent 70%)' }} />
      {[18, 46, 72].map((x, k) => <span key={x} className="nb-bubble absolute bottom-[4%] h-2.5 w-2.5 rounded-full" style={{ left: `${x}%`, animationDelay: `${k * 1.3}s`, boxShadow: 'inset 0 0 0 1.5px rgba(160,210,110,0.7)' }} />)}
    </>
  },
  raven: {
    splash: 'feathers',
    shape: { borderRadius: '14%' },
    deco: ({ i }) => svg(<g opacity="0.3" fill="none" stroke="#9a9aca" strokeWidth="1.2" transform={`rotate(${(i % 4) * 30 - 40} 50 50)`}>
      <path d="M50 12 C66 34 66 66 50 90 C34 66 34 34 50 12 Z" /><path d="M50 14 V90" />{[28, 40, 52, 64].map((y) => <path key={y} d={`M50 ${y} l-10 -6 M50 ${y} l10 -6`} />)}
    </g>),
    // ravens cross the moon, one after another
    wall: () => <>
      <div className="absolute right-[14%] top-[8%] h-[18vw] max-h-[150px] w-[18vw] max-w-[150px] rounded-full" style={{ background: 'radial-gradient(circle at 40% 40%, #e8e8f4, #9a9ab8 70%, #5a5a78)', boxShadow: '0 0 60px rgba(200,200,255,0.25)' }} />
      {[0, 1, 2].map((k) => (
        <svg key={k} viewBox="0 0 40 20" className="nb-fly absolute h-6 w-12" style={{ top: `${10 + k * 7}%`, animationDelay: `${k * 3.2}s` }} aria-hidden>
          <path d="M0 10 Q10 0 20 10 Q30 0 40 10 Q30 6 20 14 Q10 6 0 10 Z" fill="#050508" />
        </svg>
      ))}
    </>
  },
  clock: {
    splash: 'gears',
    shape: { borderRadius: '50%' },
    // a clock face with its hands still moving, slowly, though the clock has stopped
    deco: ({ i }) => svg(<>
      {Array.from({ length: 12 }, (_, k) => <line key={k} x1="50" y1="6" x2="50" y2={k % 3 ? 11 : 15} stroke="#4a3418" strokeWidth={k % 3 ? 1.5 : 3} transform={`rotate(${k * 30} 50 50)`} />)}
      <g className="nb-hand" style={{ transformOrigin: '50px 50px', animationDuration: `${50 + (i % 7) * 9}s` }}><line x1="50" y1="50" x2="50" y2="18" stroke="#2a1a08" strokeWidth="2" opacity="0.35" /></g>
    </>),
    wall: () => <div className="nb-pendulum absolute left-1/2 top-0 h-[60%] w-10 -translate-x-1/2" style={{ transformOrigin: '50% 0' }}>
      <div className="absolute left-1/2 top-0 h-[86%] w-[3px] -translate-x-1/2" style={{ background: 'linear-gradient(#5a4a2a, #c8a050)' }} />
      <div className="absolute bottom-0 left-1/2 h-14 w-14 -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 40% 35%, #ffe8a8, #c8a050 60%, #6a5020)', boxShadow: '0 0 30px rgba(232,184,74,0.3)' }} />
    </div>
  },

  /* ---------------------------------------------------------------- Legendary: stones and wall both move */
  masque: {
    splash: 'petals',
    trail: 'beads',
    shape: { borderRadius: '18%' },
    deco: ({ i }) => svg(<>
      {[[8, 8, 0], [92, 8, 90], [92, 92, 180], [8, 92, 270]].map(([x, y, r]) => <path key={r} d="M0 0 c8 0 14 6 14 14 M0 0 c0 8 6 14 14 14" fill="none" stroke="#d9a842" strokeWidth="2" transform={`translate(${x} ${y}) rotate(${r})`} />)}
      <path d="M28 40 q22 -12 44 0 q-6 14 -22 12 q-16 2 -22 -12 Z" fill="none" stroke="#d9a842" strokeWidth="1.3" opacity="0.45" />
      {/* a gold sheen runs across the velvet */}
      <rect className="nb-gleam" x="-60" y="0" width="40" height="100" fill="url(#nb-gold)" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
      <defs><linearGradient id="nb-gold" x1="0" x2="1"><stop offset="0" stopColor="#ffe6a0" stopOpacity="0" /><stop offset="0.5" stopColor="#ffe6a0" stopOpacity="0.35" /><stop offset="1" stopColor="#ffe6a0" stopOpacity="0" /></linearGradient></defs>
    </>),
    // red curtains, and masks swaying on their ribbons
    wall: () => <>
      <div className="absolute inset-y-0 left-0 w-[14%]" style={{ background: 'repeating-linear-gradient(90deg, #4a0612 0 10px, #2a030a 10px 20px)', boxShadow: '10px 0 30px rgba(0,0,0,0.6)' }} />
      <div className="absolute inset-y-0 right-0 w-[14%]" style={{ background: 'repeating-linear-gradient(90deg, #4a0612 0 10px, #2a030a 10px 20px)', boxShadow: '-10px 0 30px rgba(0,0,0,0.6)' }} />
      {[22, 50, 78].map((x, k) => (
        <svg key={x} viewBox="0 0 60 120" className="nb-swing absolute top-0 h-[18vh] w-[10vh]" style={{ left: `calc(${x}% - 5vh)`, transformOrigin: '50% 0', animationDelay: `${k * 0.8}s` }} aria-hidden>
          <line x1="30" y1="0" x2="30" y2="60" stroke="#d9a842" strokeWidth="1.5" />
          <path d="M6 70 q24 -16 48 0 q-4 24 -24 22 q-20 2 -24 -22 Z" fill={k === 1 ? '#f4ece6' : '#1a0a10'} stroke="#d9a842" strokeWidth="2" />
          <ellipse cx="20" cy="76" rx="5" ry="3" fill="#000" /><ellipse cx="40" cy="76" rx="5" ry="3" fill="#000" />
        </svg>
      ))}
    </>
  },
  chapel: {
    splash: 'embers',
    trail: 'glow',
    shape: { borderRadius: '42% 42% 8% 8% / 30% 30% 8% 8%' },
    // embers glow in the cracks of each charred stone
    deco: ({ i }) => svg(<g className="nb-ember" style={{ animationDelay: `${(i * 0.29) % 2}s` }}>
      <path d={`M${20 + (i % 3) * 10} 100 L${30 + (i % 3) * 8} 70 L${22 + (i % 2) * 12} 52 L${36 + (i % 3) * 6} 30`} fill="none" stroke="#ff7a1a" strokeWidth="2.2" strokeLinecap="round" />
      <path d={`M${76 - (i % 2) * 10} 100 L${70 - (i % 3) * 4} 78`} fill="none" stroke="#ffb04a" strokeWidth="1.6" strokeLinecap="round" />
    </g>),
    // a stained-glass window lit by the fire, and flames along the floor
    wall: () => <>
      <svg viewBox="0 0 120 200" className="nb-flicker2 absolute left-1/2 top-[6%] h-[34vh] -translate-x-1/2" aria-hidden>
        <path d="M10 200 V60 Q60 -20 110 60 V200 Z" fill="#1a0a06" stroke="#3a1a0a" strokeWidth="6" />
        <path d="M18 196 V62 Q60 -8 102 62 V196 Z" fill="url(#nb-glass)" opacity="0.85" />
        <path d="M60 10 V196 M18 110 H102 M18 62 L102 160 M102 62 L18 160" stroke="#120604" strokeWidth="4" />
        <defs><linearGradient id="nb-glass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#ff4a1a" /><stop offset="0.5" stopColor="#ffb04a" /><stop offset="1" stopColor="#8a1a3a" /></linearGradient></defs>
      </svg>
      <div className="nb-fire absolute inset-x-0 bottom-0 h-[20%]" style={{ background: 'radial-gradient(30% 100% at 20% 100%, rgba(255,120,20,0.55), transparent 70%), radial-gradient(30% 100% at 60% 100%, rgba(255,80,10,0.5), transparent 70%), radial-gradient(25% 90% at 90% 100%, rgba(255,150,40,0.45), transparent 70%)' }} />
    </>
  },
  lab: {
    splash: 'goo',
    trail: 'glow',
    shape: { borderRadius: '14% 14% 30% 30%' },
    // a vial: the liquid inside bubbles
    deco: ({ i, s }) => svg(<>
      <rect x="0" y={52 + (i % 4) * 6} width="100" height="60" fill={s.glow} opacity="0.18" />
      <path d={`M0 ${52 + (i % 4) * 6} q25 -5 50 0 q25 5 50 0`} fill="none" stroke={s.glow} strokeWidth="1.5" opacity="0.6" />
      {[0, 1, 2].map((k) => <circle key={k} className="nb-rise" cx={22 + k * 26 + (i % 3) * 4} cy="92" r={2 + (k % 2)} fill={s.glow} opacity="0.7" style={{ animationDelay: `${(i * 0.3 + k * 0.7) % 2.4}s` }} />)}
      <rect x="6" y="6" width="10" height="40" rx="5" fill="rgba(255,255,255,0.12)" />
    </>),
    // shelves of jars, glowing in turn
    wall: () => wallSvg(<g>{[160, 360, 560].map((y, r) => <g key={y}><rect x="20" y={y} width="360" height="8" fill="#1a2a1a" />{[0, 1, 2, 3, 4].map((c) => <g key={c} className="nb-jar" style={{ animationDelay: `${(r * 5 + c) * 0.37}s` }}><rect x={40 + c * 70} y={y - 70} width="40" height="70" rx="8" fill="rgba(122,255,106,0.12)" stroke="rgba(122,255,106,0.4)" strokeWidth="2" /><rect x={44 + c * 70} y={y - 40} width="32" height="36" rx="5" fill="rgba(122,255,106,0.3)" /></g>)}</g>)}</g>)
  },

  /* ---------------------------------------------------------------- Legendary, from the events (each its own banner) */
  // Silent Night: ice blocks with holly frozen in them; a frosted chapel window, a wreath, and snow
  frost: {
    splash: 'snow',
    trail: 'dash',
    shape: { borderRadius: '12%' },
    deco: ({ i }) => svg(<>
      <path d="M0 0 H100 V10 Q88 16 78 9 Q66 17 54 9 Q42 16 30 9 Q18 17 8 10 Q4 13 0 10 Z" fill="#f4faff" opacity="0.85" />
      <path d={`M${60 + (i % 3) * 6} 14 l-4 20 l8 12 l-5 16`} fill="none" stroke="#e8f6ff" strokeWidth="1.2" opacity="0.7" />
      <g transform={`translate(${i % 2 ? 76 : 24} 78) rotate(${i % 2 ? -20 : 20})`} opacity="0.85">
        <path d="M0 0 C-10 -10 -20 -6 -22 -2 C-16 -2 -16 4 -20 6 C-12 8 -6 5 0 0 Z" fill="#1f7a3a" stroke="#0d4a21" strokeWidth="1" />
        <path d="M0 0 C10 -10 20 -6 22 -2 C16 -2 16 4 20 6 C12 8 6 5 0 0 Z" fill="#26914a" stroke="#0d4a21" strokeWidth="1" />
        <circle cx="-3" cy="3" r="3.4" fill="#d0142c" /><circle cx="3.5" cy="3.5" r="3.1" fill="#e8323c" /><circle cx="0" cy="-2" r="2.9" fill="#b3102a" />
      </g>
      {/* a cold glint slides over the ice */}
      <rect className="nb-gleam" x="-60" y="0" width="40" height="100" fill="url(#nb-frostg)" style={{ animationDelay: `${(i % 6) * 0.5}s` }} />
      <defs><linearGradient id="nb-frostg" x1="0" x2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset="0.5" stopColor="#ffffff" stopOpacity="0.45" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient></defs>
    </>),
    wall: () => <>
      <svg viewBox="0 0 120 180" className="absolute left-1/2 top-[5%] h-[30vh] -translate-x-1/2" aria-hidden>
        <path d="M8 180 V58 Q60 -14 112 58 V180 Z" fill="#0e1c2a" stroke="#22384e" strokeWidth="5" />
        <path d="M16 176 V60 Q60 0 104 60 V176 Z" fill="url(#nb-frostwin)" />
        <path d="M60 6 V176 M16 104 H104" stroke="#0a1420" strokeWidth="4" />
        <path d="M16 176 q12 -16 26 -6 q10 -14 22 -4 q12 -12 22 -2 q8 -8 18 -2 V176 Z" fill="#e8f4ff" opacity="0.5" />
        <ellipse className="nb-ember" cx="60" cy="150" rx="7" ry="11" fill="#ffcf7a" opacity="0.8" />
        <defs><radialGradient id="nb-frostwin" cx="50%" cy="78%" r="70%"><stop offset="0" stopColor="#ffcf8a" stopOpacity="0.55" /><stop offset="0.45" stopColor="#3a5a7a" stopOpacity="0.5" /><stop offset="1" stopColor="#0a1622" /></radialGradient></defs>
      </svg>
      <svg viewBox="0 0 80 110" className="nb-swing absolute right-[6%] top-0 h-[16vh]" style={{ transformOrigin: '50% 0', animationDuration: '6s' }} aria-hidden>
        <line x1="40" y1="0" x2="40" y2="36" stroke="#c8a05a" strokeWidth="1.5" />
        <circle cx="40" cy="70" r="28" fill="none" stroke="#1f6a34" strokeWidth="12" />
        <circle cx="40" cy="70" r="28" fill="none" stroke="#2f8a44" strokeWidth="4" strokeDasharray="3 5" />
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={40 + 28 * Math.cos((a * Math.PI) / 180)} cy={70 + 28 * Math.sin((a * Math.PI) / 180)} r="3.6" fill="#d0142c" />)}
        <path d="M32 44 l8 6 l8 -6 l-2 10 l-6 -2 l-6 2 Z" fill="#b3102a" />
      </svg>
      {Array.from({ length: 14 }, (_, k) => <span key={k} className="nb-snow absolute rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, width: 3 + (k % 3), height: 3 + (k % 3), opacity: 0.55 + (k % 3) * 0.12, animationDelay: `${(k * 0.83) % 7}s`, animationDuration: `${6 + (k % 4)}s` }} />)}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 45% at 0% 0%, rgba(230,245,255,0.18), transparent 60%), radial-gradient(60% 45% at 100% 100%, rgba(230,245,255,0.14), transparent 60%)' }} />
    </>
  },
  // Lantern Night: red lacquer stones under a gold seal, a tassel swaying from each; rows of lanterns and paper charms
  lantern: {
    splash: 'coins',
    trail: 'beads',
    shape: { borderRadius: '10%' },
    deco: ({ i, s }) => svg(<>
      <rect x="6" y="6" width="88" height="88" rx="8" fill="none" stroke={s.rim} strokeWidth="2" />
      <rect x="11" y="11" width="78" height="78" rx="6" fill="none" stroke={s.rim} strokeWidth="0.8" opacity="0.6" />
      {/* a knotted seal, glowing in turn */}
      <g className="nb-runeglow" style={{ animationDelay: `${(i * 0.37) % 3}s` }} opacity="0.4" fill="none" stroke={s.rim} strokeWidth="2.2">
        <rect x="34" y="34" width="32" height="32" transform="rotate(45 50 50)" />
        <path d="M50 30 V70 M30 50 H70" /><circle cx="50" cy="50" r="6" />
      </g>
      <g className="nb-swing" style={{ transformOrigin: '50px 86px', animationDuration: `${2.6 + (i % 3) * 0.4}s`, animationDelay: `${(i % 4) * 0.3}s` }}>
        <line x1="50" y1="86" x2="50" y2="92" stroke={s.rim} strokeWidth="1.4" /><path d="M46 92 h8 l2 8 h-12 Z" fill="#ffd25a" />
      </g>
    </>),
    wall: (s) => <>
      {[[14, 0], [38, 1], [62, 0], [86, 1]].map(([x, row], k) => (
        <svg key={k} viewBox="0 0 60 110" className="nb-swing absolute top-0 h-[17vh]" style={{ left: `calc(${x}% - 4.5vh)`, top: row ? '9%' : 0, transformOrigin: '50% 0', animationDelay: `${k * 0.7}s`, animationDuration: `${4 + (k % 2)}s` }} aria-hidden>
          <line x1="30" y1="0" x2="30" y2="26" stroke="#3a1a0a" strokeWidth="2" />
          <rect x="18" y="24" width="24" height="5" rx="2" fill="#c8901a" />
          <ellipse cx="30" cy="54" rx="24" ry="26" fill="#d4142c" />
          <ellipse className="nb-ember" cx="30" cy="54" rx="14" ry="18" fill="#ffb43a" opacity="0.55" />
          <path d="M14 54 q16 -30 32 0 M14 54 q16 30 32 0 M30 28 V80" stroke="#8a0a14" strokeWidth="1.2" fill="none" opacity="0.7" />
          <rect x="18" y="78" width="24" height="5" rx="2" fill="#c8901a" />
          <path d="M26 83 h8 l1 22 h-10 Z" fill="#ffd25a" opacity="0.9" />
        </svg>
      ))}
      {/* paper charms on a cord, fluttering */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 top-[34%] h-[9vh] w-full" aria-hidden>
        <path d="M0 6 Q200 34 400 6" stroke="#3a1a0a" strokeWidth="2" fill="none" />
      </svg>
      {[10, 30, 50, 70, 90].map((x, k) => <span key={x} className="nb-swing absolute h-[7vh] w-[2.6vh] rounded-[2px]" style={{ left: `${x}%`, top: `calc(34% + ${Math.round(Math.sin((x / 100) * Math.PI) * 3.4)}vh)`, transformOrigin: '50% 0', animationDuration: `${2 + (k % 3) * 0.5}s`, background: 'linear-gradient(180deg, #f4d86a, #d8b040)', boxShadow: `inset 0 0 0 1px #8a1010, 0 0 12px ${s.glow}44` }} />)}
      {[18, 44, 66, 88].map((x, k) => <span key={x} className="nb-float absolute bottom-[6%] h-1.5 w-1.5 rounded-full" style={{ left: `${x}%`, background: '#ffd25a', boxShadow: '0 0 8px #ffb43a', animationDelay: `${k * 1.3}s` }} />)}
    </>
  },
  // Ramadan Nights: tiles with an eight-point star in gold that turns slowly; the crescent, lamps, and a dome
  crescent: {
    splash: 'stars',
    trail: 'glow',
    shape: { borderRadius: '14%' },
    deco: ({ i, s }) => svg(<>
      <g className="nb-spin" style={{ transformOrigin: '50px 50px', animationDuration: `${22 + (i % 4) * 4}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }} fill="none" stroke={s.rim} strokeWidth="1.6" opacity="0.5">
        <rect x="26" y="26" width="48" height="48" /><rect x="26" y="26" width="48" height="48" transform="rotate(45 50 50)" />
        <circle cx="50" cy="50" r="12" strokeWidth="1" />
      </g>
      {[[8, 8], [92, 8], [8, 92], [92, 92]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y - 5} L${x + 2} ${y - 2} L${x + 5} ${y} L${x + 2} ${y + 2} L${x} ${y + 5} L${x - 2} ${y + 2} L${x - 5} ${y} L${x - 2} ${y - 2} Z`} fill={s.rim} opacity="0.55" />)}
    </>),
    wall: (s) => <>
      <svg viewBox="0 0 100 100" className="absolute right-[8%] top-[5%] h-[22vh]" aria-hidden>
        <path d="M62 8 A42 42 0 1 0 62 92 A34 34 0 1 1 62 8 Z" fill="#ffe9a8" style={{ filter: 'drop-shadow(0 0 14px rgba(255,220,140,0.6))' }} />
      </svg>
      {[[10, 14], [26, 30], [48, 10], [70, 34], [84, 52], [16, 50], [40, 44]].map(([x, y], k) => <span key={k} className="nb-twinkle absolute h-1 w-1 rounded-full bg-[#fff6d8]" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${k * 0.6}s`, boxShadow: '0 0 6px #ffe9a8' }} />)}
      {[18, 40, 62].map((x, k) => (
        <svg key={x} viewBox="0 0 40 110" className="nb-swing absolute top-0 h-[16vh]" style={{ left: `${x}%`, transformOrigin: '50% 0', animationDelay: `${k * 0.9}s`, animationDuration: `${5 + k * 0.6}s` }} aria-hidden>
          <line x1="20" y1="0" x2="20" y2="40" stroke="#c8962a" strokeWidth="1.2" />
          <path d="M12 40 h16 l4 10 l-4 34 h-16 l-4 -34 Z" fill="#1a2a2a" stroke="#c8962a" strokeWidth="1.6" />
          <path className="nb-ember" d="M13 52 h14 l-2 30 h-10 Z" fill={s.glow} opacity="0.7" />
          <path d="M16 40 l4 -8 l4 8 M14 84 h12 l-6 10 Z" fill="#c8962a" />
        </svg>
      ))}
      <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[22vh] w-full" aria-hidden>
        <path d="M0 140 V110 H120 V90 Q170 20 220 90 V110 H260 V60 h8 V110 H400 V140 Z" fill="#020a0c" />
        <path d="M168 34 l2 -12 l2 12 M264 60 l4 -10 l4 10" stroke="#020a0c" strokeWidth="3" />
      </svg>
    </>
  },
  // Valentine's Night: velvet stones with a beating heart under thorns; vines climbing the wall, petals falling
  thorns: {
    splash: 'hearts',
    trail: 'dash',
    shape: { borderRadius: '24%' },
    deco: ({ i, s }) => svg(<>
      <path d="M8 30 C20 10 40 8 52 14 M92 70 C80 90 60 92 48 86" fill="none" stroke="#2a0a10" strokeWidth="3" strokeLinecap="round" />
      {[[22, 14], [36, 10], [78, 86], [64, 90]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y} l3 -5 l1 6 Z`} fill="#2a0a10" />)}
      <path className="nb-beat" d="M50 70 C30 56 26 42 36 36 C42 32 48 36 50 42 C52 36 58 32 64 36 C74 42 70 56 50 70 Z" fill={s.rim} opacity="0.38" style={{ animationDelay: `${(i * 0.17) % 1.2}s` }} />
    </>),
    wall: () => <>
      {[0, 1].map((r) => (
        <svg key={r} viewBox="0 0 120 800" preserveAspectRatio="none" className="absolute inset-y-0 h-full w-[18%]" style={r ? { right: 0, transform: 'scaleX(-1)' } : { left: 0 }} aria-hidden>
          <path d="M10 800 C60 700 0 620 50 540 C100 460 10 400 40 300 C70 200 10 140 30 0" fill="none" stroke="#2a0810" strokeWidth="6" />
          {[700, 560, 420, 280, 140].map((y, k) => <g key={y} transform={`translate(${k % 2 ? 50 : 30} ${y})`}><circle r="14" fill="#9a0a2a" /><circle r="9" fill="#c8143a" /><circle r="4" fill="#6a0418" /><path d="M-14 6 l-12 4 l10 4 Z M14 -4 l12 -6 l-8 10 Z" fill="#1a4a1a" /></g>)}
          {[740, 610, 480, 350, 210, 80].map((y, k) => <path key={y} d={`M${k % 2 ? 46 : 22} ${y} l8 -6 l-2 10 Z`} fill="#2a0810" />)}
        </svg>
      ))}
      <div className="absolute left-1/2 top-[14%] h-[20vh] w-[20vh] -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,60,110,0.22), transparent 70%)' }} />
      {Array.from({ length: 10 }, (_, k) => <span key={k} className="nb-petal absolute" style={{ left: `${(k * 41 + 8) % 100}%`, width: 9, height: 13, borderRadius: '80% 10% 80% 10%', background: k % 3 ? '#c8143a' : '#ff6a8f', animationDelay: `${(k * 0.97) % 8}s`, animationDuration: `${7 + (k % 3)}s` }} />)}
    </>
  },

  /* ---------------------------------------------------------------- Mythical: whole scenes */
  moonrite: {
    splash: 'runes',
    trail: 'dash',
    shape: { borderRadius: '18%' },
    // a rune burns in every stone, inside a turning ring
    deco: ({ i, s }) => svg(<>
      <circle cx="50" cy="50" r="40" fill="none" stroke={s.rim} strokeWidth="1.2" strokeDasharray="3 6" opacity="0.6" className="nb-spin" style={{ transformOrigin: '50px 50px', animationDuration: `${14 + (i % 5) * 3}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }} />
      <path d={RUNES[i % RUNES.length]} fill="none" stroke={s.rim} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.35" className="nb-runeglow" style={{ animationDelay: `${(i * 0.23) % 3}s` }} />
    </>),
    // the red moon, and a summoning circle turning beneath it
    wall: (s) => <>
      <div className="absolute left-1/2 top-[4%] h-[38vw] max-h-[300px] w-[38vw] max-w-[300px] -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 42% 38%, #ff8a7a, #c8141f 55%, #4a0208)', boxShadow: `0 0 120px 30px rgba(255,40,60,0.35)` }} />
      <svg viewBox="0 0 200 200" className="nb-spin absolute left-1/2 top-[52%] h-[120vw] max-h-[900px] w-[120vw] max-w-[900px] -translate-x-1/2 -translate-y-1/2 opacity-30" style={{ animationDuration: '60s' }} aria-hidden>
        <circle cx="100" cy="100" r="92" fill="none" stroke={s.rim} strokeWidth="1" />
        <circle cx="100" cy="100" r="80" fill="none" stroke={s.rim} strokeWidth="0.6" strokeDasharray="2 4" />
        <path d={Array.from({ length: 5 }, (_, k) => { const a = (k * 144 - 90) * Math.PI / 180; return `${k ? 'L' : 'M'}${100 + 80 * Math.cos(a)} ${100 + 80 * Math.sin(a)}`; }).join(' ') + 'Z'} fill="none" stroke={s.rim} strokeWidth="0.8" />
        {Array.from({ length: 12 }, (_, k) => <path key={k} d={RUNES[k % RUNES.length]} transform={`rotate(${k * 30} 100 100) translate(94 2) scale(0.12)`} fill="none" stroke={s.rim} strokeWidth="8" />)}
      </svg>
      {[12, 30, 62, 84].map((x, k) => <span key={x} className="nb-float absolute bottom-[8%] h-1.5 w-1.5 rounded-full" style={{ left: `${x}%`, background: s.rim, boxShadow: `0 0 8px ${s.rim}`, animationDelay: `${k * 1.1}s` }} />)}
    </>
  },
  spirits: {
    splash: 'wisps',
    trail: 'glow',
    shape: { borderRadius: '30%' },
    // a face, faint, rises in a stone now and then and sinks back
    deco: ({ i, s }) => svg(<g className="nb-haunt" style={{ animationDelay: `${(i * 0.53) % 6}s` }}>
      <ellipse cx="36" cy="42" rx="7" ry="9" fill={s.rim} opacity="0.5" /><ellipse cx="64" cy="42" rx="7" ry="9" fill={s.rim} opacity="0.5" />
      <ellipse cx="50" cy="70" rx="8" ry="11" fill={s.rim} opacity="0.4" />
    </g>),
    // fog in layers, and the dead drifting through it
    wall: (s) => <>
      <div className="nb-fog absolute inset-x-[-50%] top-[30%] h-[40%]" style={{ background: 'radial-gradient(50% 50% at 30% 50%, rgba(127,247,255,0.10), transparent 70%), radial-gradient(40% 40% at 70% 60%, rgba(127,247,255,0.08), transparent 70%)' }} />
      <div className="nb-fog absolute inset-x-[-50%] bottom-0 h-[35%]" style={{ animationDirection: 'reverse', animationDuration: '34s', background: 'radial-gradient(50% 60% at 60% 70%, rgba(127,247,255,0.12), transparent 70%)' }} />
      {[0, 1, 2].map((k) => (
        <svg key={k} viewBox="0 0 60 90" className="nb-drift absolute h-[16vh] w-[11vh]" style={{ top: `${12 + k * 24}%`, animationDelay: `${k * 5}s`, animationDuration: `${18 + k * 4}s` }} aria-hidden>
          <path d="M30 4 C48 4 54 20 54 38 V84 l-8 -8 l-8 8 l-8 -8 l-8 8 l-8 -8 l-8 8 V38 C6 20 12 4 30 4 Z" fill={s.rim} opacity="0.16" />
          <ellipse cx="22" cy="34" rx="4" ry="6" fill="#02080a" opacity="0.5" /><ellipse cx="38" cy="34" rx="4" ry="6" fill="#02080a" opacity="0.5" />
        </svg>
      ))}
    </>
  }
};

/** a few runes, made up, for the Crimson Moon Rite */
const RUNES = [
  'M50 22 V78 M36 36 L64 64 M64 36 L36 64',
  'M38 24 V76 M38 24 L62 40 L38 56 M38 56 L62 76',
  'M50 20 L70 50 L50 80 L30 50 Z M50 20 V80',
  'M34 26 H66 M50 26 V74 M34 74 Q50 56 66 74',
  'M30 30 L50 74 L70 30 M40 52 H60',
  'M36 22 Q66 34 36 50 Q66 62 36 78'
];

/** the parts of a worn set, or none for the standard blood wall */
export const partsOf = (s?: BoardSkin) => (s ? PARTS[s.art] : undefined);

/* ---------------------------------------------------------------- splashes */

/** What flies when a word lands: each set throws something of its own. */
export function SetSplash({ s, seed }: { s: BoardSkin; seed: number }) {
  const kind = PARTS[s.art].splash;
  const r = R(seed * 97 + 13);
  const n = kind === 'runes' || kind === 'wisps' ? 1 : 7;
  const col = s.trail[1];
  const bits = Array.from({ length: n }, () => ({ a: r() * Math.PI * 2, d: 20 + r() * 26, z: 0.7 + r() * 0.8, rot: r() * 360 }));
  const piece = (b: typeof bits[number], k: number) => {
    const x = Math.cos(b.a) * b.d, y = Math.sin(b.a) * b.d;
    const T = `translate(${x} ${y}) rotate(${b.rot}) scale(${b.z})`;
    switch (kind) {
      case 'notes': return <text key={k} transform={T} fontSize="16" fill={col} textAnchor="middle">{k % 2 ? '♪' : '♫'}</text>;
      case 'shards': return <path key={k} transform={T} d="M-4 -6 L5 -2 L2 7 L-5 3 Z" fill={s.glow} />;
      case 'feathers': return <path key={k} transform={T} d="M0 -9 C5 -4 5 4 0 9 C-5 4 -5 -4 0 -9 Z M0 -9 V9" fill="#1a1a24" stroke={col} strokeWidth="0.6" />;
      case 'gears': return <circle key={k} transform={T} r="5" fill="none" stroke={col} strokeWidth="2.4" strokeDasharray="2 1.6" />;
      case 'petals': return <ellipse key={k} transform={T} rx="3.2" ry="6" fill={k % 3 ? '#c8141f' : col} />;
      case 'embers': return <circle key={k} cx={x} cy={y - 8} r={1.6 * b.z} fill={k % 2 ? '#ffb04a' : '#ff5a1a'} />;
      case 'goo': return <path key={k} transform={T} d="M0 -5 C5 -5 6 3 2 6 C-2 8 -6 3 -4 -1 C-3 -4 -2 -5 0 -5 Z" fill={s.glow} opacity="0.85" />;
      case 'drops': case 'water': return <path key={k} transform={`translate(${x} ${y}) scale(${b.z})`} d="M0 -6 C3 -2 4 1 4 3 a4 4 0 0 1 -8 0 C-4 1 -3 -2 0 -6 Z" fill={kind === 'water' ? '#6ab8a0' : 'rgba(230,240,250,0.8)'} />;
      case 'wax': return <ellipse key={k} cx={x} cy={y} rx={4 * b.z} ry={3 * b.z} fill={s.rim} />;
      case 'dust': return <circle key={k} cx={x} cy={y} r={2.4 * b.z} fill={s.glow} opacity="0.6" />;
      case 'mud': return <ellipse key={k} cx={x} cy={y} rx={5 * b.z} ry={3.4 * b.z} fill="#3a4a1a" />;
      case 'ink': return <circle key={k} cx={x} cy={y} r={3.6 * b.z} fill="#141210" />;
      case 'rust': return <circle key={k} cx={x} cy={y} r={3 * b.z} fill={col} />;
      case 'snow': return <path key={k} transform={T} d="M0 -6 V6 M-5.2 -3 L5.2 3 M-5.2 3 L5.2 -3" stroke="#f4faff" strokeWidth="1.6" strokeLinecap="round" />;
      case 'coins': return <g key={k} transform={T}><circle r="5" fill="#ffd25a" stroke="#a8701a" strokeWidth="1" /><rect x="-1.6" y="-1.6" width="3.2" height="3.2" fill="#8a0a14" /></g>;
      case 'stars': return <g key={k} transform={T} fill={k % 2 ? '#ffe9a8' : s.glow}><rect x="-3.6" y="-3.6" width="7.2" height="7.2" /><rect x="-3.6" y="-3.6" width="7.2" height="7.2" transform="rotate(45)" /></g>;
      case 'hearts': return <path key={k} transform={T} d="M0 4 C-6 -1 -6 -7 -2.5 -7 C-1 -7 0 -6 0 -5 C0 -6 1 -7 2.5 -7 C6 -7 6 -1 0 4 Z" fill={k % 3 ? '#e8143e' : '#ff8aa8'} />;
      default: return <circle key={k} cx={x} cy={y} r={2 + b.z * 2.5} fill={col} />;
    }
  };
  if (kind === 'runes') return (
    <svg className="nb-ring pointer-events-none absolute -inset-[60%] z-20" viewBox="-50 -50 100 100" aria-hidden>
      <circle r="30" fill="none" stroke={s.rim} strokeWidth="2" />
      <circle r="22" fill="none" stroke={s.rim} strokeWidth="1" strokeDasharray="2 3" />
      {Array.from({ length: 6 }, (_, k) => <path key={k} d={RUNES[k]} transform={`rotate(${k * 60}) translate(-6 -38) scale(0.12)`} fill="none" stroke={s.rim} strokeWidth="9" />)}
    </svg>
  );
  if (kind === 'wisps') return (
    <svg className="nb-wisp pointer-events-none absolute -inset-[40%] z-20" viewBox="-50 -50 100 100" aria-hidden>
      <path d="M0 -26 C12 -26 16 -14 16 -2 V24 l-5 -5 l-5 5 l-6 -5 l-6 5 l-5 -5 l-5 5 V-2 C-16 -14 -12 -26 0 -26 Z" fill={s.rim} opacity="0.6" />
      <ellipse cx="-6" cy="-6" rx="3" ry="4" fill="#02080a" /><ellipse cx="6" cy="-6" rx="3" ry="4" fill="#02080a" />
    </svg>
  );
  return (
    <svg className="nc-splat pointer-events-none absolute -inset-[30%] z-20" viewBox="-50 -50 100 100" aria-hidden>
      {(kind === 'blood' || kind === 'rust') && <circle r="15" fill={col} opacity="0.8" />}
      {bits.map(piece)}
    </svg>
  );
}

/* ---------------------------------------------------------------- thumbnails */

/** A board set in small: its wall, three stones and a stroke of its trail (gacha, closet, profile). */
export function MiniBoard({ def, size }: { def: FrameDef; size: number }) {
  const s = def.board!;
  const p = PARTS[s.art];
  const cells = [0, 1, 2, 4];
  const letters = ['S', 'A', 'N', 'D'];
  return (
    <div className="relative overflow-hidden" style={{ width: size, height: size, borderRadius: size * 0.16, background: s.wall, boxShadow: `inset 0 0 0 1px ${s.rim}55` }}>
      <div className="absolute inset-0 opacity-70">{p.wall?.(s)}</div>
      <div className="absolute inset-[16%] grid grid-cols-3 gap-[6%]">
        {Array.from({ length: 9 }, (_, i) => {
          const on = cells.includes(i);
          return (
            <div key={i} className="relative flex items-center justify-center overflow-hidden" style={{ background: on ? s.hot : s.stone, borderRadius: '16%', ...p.shape, boxShadow: on ? `0 0 ${size * 0.06}px ${s.glow}88, inset 0 0 0 1px ${s.rim}` : 'inset 0 -2px 0 rgba(0,0,0,0.4)' }}>
              {p.deco?.({ i, hot: on, s })}
              {on && <span className="relative" style={{ fontFamily: '"Anton", Impact, sans-serif', fontSize: size * 0.13, color: s.inkHot, lineHeight: 1 }}>{letters[cells.indexOf(i)]}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
