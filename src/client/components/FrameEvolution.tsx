import { useContext } from 'react';
import { StillCtx } from './Still';
import { useCalm, useSaverLevel } from '../lib/motion';
import { consTheme, type FrameDef } from '../lib/cosmetics';

// Draw in portrait coordinates (0..100). Each path grows out of the edge, never across the face.
// Left and right are independent so a scene can have a direction, e.g. clouds above the tide.
const motifs = {
  wing: ['M3 68Q-21 54-30 10Q-10 31 1 28L-13 20Q-4 37 1 39L-17 34Q-12 49 0 54L-10 53Z','lift'],
  plume: ['M1 73Q-24 43-13 8Q7 24-6 39L-1 36L-6 55L-3 52ZM-2 62L-12 16','lift'],
  thorns: ['M7 86Q-13 66-8 38L-23 28L-10 31L-7 4L-2 29L-6 50L-17 44L-5 59Z','pulse'],
  flare: ['M5 78Q-24 70-14 46Q-11 58-7 57Q-24 23-3 9Q-12 27 0 36L-3 30Q6 45-4 55Q-5 71 5 78','burn'],
  shard: ['M3 76L-15 51L-8 14L0 33L-5 57ZM-14 54L-25 35L-18 61L-4 72Z','pulse'],
  vine: ['M1 85Q-14 51-3 18M-7 47Q-26 42-19 26Q-6 30-7 47M-5 66Q-21 67-22 52Q-11 52-5 66M-5 29Q-16 15-3 6Q4 16-5 29','lift'],
  curl: ['M3 79C-30 63 3 35-14 29C-24 25-24 44-14 38C-18 49-32 39-26 26C-16 7 3 27-6 49Q-13 67 3 79','sway'],
  trail: ['M-6 15Q-22 59 12 93Q-12 58-6 15M-20 43Q-20 77 16 98Q-16 69-20 43','glide'],
  horn: ['M1 54Q-24 38-17-12Q-9 11 9 16L2 25L-9 13Q-6 31 1 32Z','pulse'],
  bolt: ['M2 6L-23 46L-11 44L-20 81L4 34L-9 36Z','flash'],
  silk: ['M-2 3Q-20 24-13 56L-21 90L-11 81L-6 95L-2 54Q-12 37-2 3','sway'],
  lace: ['M1 12Q-19 16-8 28Q-25 38-11 49Q-27 62-7 68Q-14 81 3 87Q-7 50 1 12','pulse'],
  rain: ['M-8 6L-14 33M-18 22L-24 53M-7 46L-12 73M-18 68L-21 84','fall'],
  crystal: ['M-5 11L-12 31L-5 50L1 30ZM-12 44L-20 57L-12 80L-6 57Z','glide'],
  tentacle: ['M-1 5C-31 29 3 51-16 76Q-25 89-10 103Q-33 93-20 67C-11 47-39 27-1 5','sway'],
  tech: ['M6 7H-6V23H-15V40M-15 59V77H-6V94H6M-21 32V68M-10 49H0','flash'],
  track: ['M-4 8V93M-15 19V81M-18 27H-1M-18 42H-1M-18 57H-1M-18 72H-1','glide'],
  waves: ['M-5 25Q-20 50-5 75Q-14 50-5 25M-14 14Q-35 50-14 86Q-28 50-14 14','sway'],
  veil: ['M6 89Q-28 78-13 38Q-5 27-10 11Q1 19-9 51Q-13 78 6 89','rise'],
  fins: ['M-2 71Q-16 33-28 29Q-30 50-19 54L-23 60Q-12 62-2 71M-3 61Q-2 29-14 16L-11 42Z','lift'],
  ribbon: ['M2 46C-24 25-33 60-10 58Q3 58-6 33C-16 1-32 32-5 45L-22 83L-13 79L-8 88Z','sway'],
  petals: ['M-5 48Q-32 47-20 31Q-5 30-5 48M-5 48Q-11 23 1 27Q9 31-5 48M-5 48Q-5 73-18 65Q-24 53-5 48','lift'],
} as const;
type Motif = keyof typeof motifs;
const crests = {
  crown: 'M25 0L19-17L38-8L50-27L62-8L81-17L75 0Z',
  moon: 'M58-23A15 15 0 1 0 66-8A13 13 0 0 1 58-23',
  sun: 'M50-28L54-17L65-23L62-12L75-10L63-5L68 2L50-2L32 2L37-5L25-10L38-12L35-23L46-17Z',
  gem: 'M25-3L37-13H63L75-3L50 7ZM37-13L50 7L63-13L50-23Z',
  star: 'M50-28Q52-10 71-9Q52-7 50 8Q48-7 29-9Q48-10 50-28',
  ears: 'M7 13Q3-10 12-21L32 3L18 9L12-8ZM93 13Q97-10 88-21L68 3L82 9L88-8Z',
  heart: 'M50 6Q19-11 36-20Q44-24 50-15Q57-24 65-20Q80-9 50 6',
  bow: 'M50-7Q18-34 23-9Q20 13 50-7Q80 13 77-9Q82-34 50-7M45-8L50-14L55-8L50-2Z',
  arch: 'M1 13Q50-36 99 13Q50-23 1 13M45-13L50-24L55-13L50-3Z',
  dial: 'M35-8A15 15 0 1 0 65-8A15 15 0 1 0 35-8M50-19V-8L58-5',
  bolt: 'M51-26L31-6H48L42 8L69-15H51Z',
  lotus: 'M50 1Q20 0 20-15Q36-15 46-5Q36-13 50-27Q64-13 54-5Q65-15 80-15Q80 0 50 1',
  lantern: 'M41-19H59L65-9L59 0H41L35-9ZM50-27V-19M46-18V0M54-18V0',
  book: 'M50-12Q39-22 20-18V-3Q38-5 50 3Q62-5 80-3V-18Q61-22 50-12V3',
  ship: 'M23-6H77L67 3H33ZM47-26V-9H30ZM52-22V-9H69Z',
  halo: 'M17-3Q50-26 83-3Q50-17 17-3M38-16L50-22L62-16L50-11Z',
};
type Design = readonly [Motif, Motif, keyof typeof crests, string?];
// Explicit art direction per frame. Colour variants inherit their base silhouette.
export const FRAME_DESIGNS: Record<string, Design> = {
  gold: ['vine','vine','crown'], 'blood-moon': ['thorns','flare','moon'], ghost: ['veil','veil','halo'],
  spy: ['tech','tech','dial'], eclipse: ['horn','horn','sun'], galaxy: ['trail','waves','star'],
  astrolabe: ['tech','crystal','dial'], constellation: ['crystal','trail','star'], royal: ['silk','silk','gem','#c79aff'],
  godfather: ['horn','silk','crown'], wraith: ['veil','tentacle','moon','#9fd8ff'],
  'xmas-wreath': ['vine','lace','bow'], 'summer-sun': ['flare','flare','sun'],
  'lny-dragon': ['horn','flare','gem','#ffd460'], 'lny-sky': ['veil','trail','lantern','#ffab61'],
  'rmd-hilal': ['lace','lace','moon'], 'rmd-maghrib': ['waves','waves','sun'],
  'obs-nebula': ['veil','trail','star','#cc93ff'], 'obs-clockmoon': ['crystal','waves','dial','#ffce85'],
  'obs-cometcrown': ['trail','trail','crown','#a6cfff'], 'obs-comettail': ['trail','veil','bolt','#85deff'],
  'obs-starfall': ['rain','trail','star','#ffe398'], 'obs-moonlace': ['lace','crystal','moon','#d7ccff'],
  'abyss-jelly': ['tentacle','tentacle','halo','#99bfff'], 'abyss-angler': ['horn','fins','lantern','#75ffbf'],
  'abyss-biolum': ['fins','veil','star','#55ffed'], 'abyss-pearl': ['waves','lace','lotus','#ffd1df'],
  'abyss-kraken': ['curl','tentacle','crown','#be8dff'], 'swan-black': ['wing','wing','crown','#ceadff'],
  'swan-koi': ['fins','fins','sun','#ff996a'], 'swan-sakura': ['petals','vine','lotus','#ffb9cf'],
  'swan-rose': ['thorns','vine','lotus','#ff627c'], 'swan-feather': ['plume','wing','halo','#f7efff'],
  'swan-jade': ['vine','plume','gem','#6effc4'], 'carn-midnight': ['silk','trail','moon','#987bff'],
  'carn-glass': ['shard','crystal','gem','#acfaff'], 'carn-thunder': ['bolt','bolt','bolt','#98bcff'],
  'carn-noir': ['plume','silk','moon','#debcff'], 'carn-obsidian': ['shard','horn','crown','#c5a0ff'],
  'carn-ferris': ['track','track','dial','#ffb35e'], 'masq-eclipse': ['plume','horn','sun','#ffb28f'],
  'masq-mask': ['plume','plume','gem','#ffc976'], 'masq-curtain': ['silk','silk','bow','#f06489'],
  'masq-silver': ['wing','lace','moon','#cedbff'], 'masq-ruby': ['thorns','crystal','gem','#ff5376'],
  'aurora-veil': ['veil','waves','halo'], 'aurora-star': ['shard','trail','star'], 'aurora-fox': ['plume','veil','ears'],
  'aurora-crown': ['shard','shard','crown'], 'aurora-fern': ['vine','shard','lotus'],
  'charm-kitten': ['curl','curl','ears'], 'charm-lace': ['lace','lace','bow'], 'charm-bunny': ['ribbon','lace','ears'],
  'charm-gingham': ['track','silk','bow'], 'charm-clover': ['vine','petals','heart'], 'charm-berry': ['petals','lace','heart'],
  'charm-bakery': ['curl','lace','heart'], 'charm-citrus': ['vine','curl','sun'], 'charm-teddy': ['lace','ribbon','heart'],
  'charm-cherry': ['vine','ribbon','bow'], 'charm-polka': ['lace','lace','heart'], 'charm-daisy': ['petals','petals','lotus'],
  'galaxy-nova': ['bolt','flare','star'], 'galaxy-asteroid': ['shard','trail','gem'], 'galaxy-wormhole': ['waves','curl','halo'],
  'exp-loco': ['track','veil','lantern'], 'exp-ticket': ['track','silk','gem'], 'exp-clock': ['track','crystal','dial'],
  'exp-lantern': ['silk','flare','lantern'], 'exp-signal': ['tech','track','bolt'], 'exp-rails': ['track','trail','arch'],
  'witch-cauldron': ['flare','curl','moon'], 'witch-ball': ['veil','curl','gem'], 'witch-stone': ['shard','flare','gem'],
  'witch-cat': ['thorns','curl','ears'], 'witch-broom': ['trail','plume','moon'], 'witch-book': ['flare','plume','book'],
  'love-cupid': ['wing','wing','heart'], 'love-letter': ['ribbon','plume','book'], 'love-petals': ['petals','rain','lotus'],
  'love-birds': ['plume','plume','heart'], 'love-candy': ['ribbon','ribbon','heart'],
  'rain-glass': ['rain','rain','gem'], 'rain-umbrella': ['rain','silk','arch'], 'rain-ripples': ['rain','waves','halo'],
  'rain-boat': ['waves','waves','ship'], 'rain-fog': ['rain','veil','heart'],
};

// Final forms extend the outline in different directions. Keep the portrait centre transparent.
const finales: Record<keyof typeof crests, [string, string]> = {
  crown: ['M22 0L-16-24L-11 7L13 18L-5-9ZM78 0L116-24L111 7L87 18L105-9Z', 'lift'],
  moon: ['M0 25Q-11-17 33-19Q-1-7 0 25M100 75Q111 117 67 119Q97 107 100 75', 'pulse'],
  sun: ['M-8 24L-29 10L-13 33M-12 43L-37 50L-12 57M-8 76L-29 90L-13 67M108 24L129 10L113 33M112 43L137 50L112 57M108 76L129 90L113 67', 'burn'],
  gem: ['M-6 23L-19 3L-8-13L6-2ZM106 23L119 3L108-13L94-2ZM25 102L50 128L75 102L50 113Z', 'pulse'],
  star: ['M-7 12L-3-5L14-8L-3-11L-7-28L-11-11L-28-8L-11-5ZM107 88L103 105L86 108L103 111L107 128L111 111L128 108L111 105Z', 'glide'],
  ears: ['M-1 56L-31 38L-6 58L-35 56L-6 63L-28 74L-1 67ZM101 56L131 38L106 58L135 56L106 63L128 74L101 67Z', 'sway'],
  heart: ['M-2 58Q-39 20-22 6Q-9-1-1 24Q6 7 13 12ZM102 58Q139 20 122 6Q109-1 101 24Q94 7 87 12Z', 'pulse'],
  bow: ['M32 95Q11 118-13 105L-3 118L-10 127Q25 123 32 95M68 95Q89 118 113 105L103 118L110 127Q75 123 68 95', 'sway'],
  arch: ['M-19 13Q50-56 119 13Q94-1 77 5Q50-9 23 5Q6-1-19 13', 'fall'],
  dial: ['M10-5L-8-20L-6 0L-25 0L-11 16ZM90 105L108 120L106 100L125 100L111 84ZM-36 50L-14 43V57ZM136 50L114 43V57Z', 'flash'],
  bolt: ['M-29 22L-6-21L-6-5L29-18L-8 12L-7-1ZM129 78L106 121L106 105L71 118L108 88L107 101Z', 'flash'],
  lotus: ['M48 102Q12 92-6 114Q15 141 48 102M52 102Q88 92 106 114Q85 141 52 102M50 102Q31 115 50 133Q69 115 50 102', 'lift'],
  lantern: ['M-12 47V88L-24 98L-17 117H-7L0 98L-12 88ZM112-18V12L100 22L107 41H117L124 22L112 12Z', 'rise'],
  book: ['M50 109Q24 95-12 98L4 113Q29 107 50 123Q71 107 96 113L112 98Q76 95 50 109Z', 'lift'],
  ship: ['M-11 74C-29 60-40 91-5 104Q24 118 50 99Q4 109-11 82ZM111 74C129 60 140 91 105 104Q76 118 50 99Q96 109 111 82Z', 'sway'],
  halo: ['M-25 84Q-9 136 57 114Q-7 124-25 84M125 16Q109-36 43-14Q107-24 125 16', 'rise'],
};

export function FrameEvolution({ def, size, level, subtle }: { def: FrameDef; size: number; level: number; subtle?: boolean }) {
  const calm = useCalm();
  const still = useContext(StillCtx);
  const save = useSaverLevel() >= 2;
  const [left, right, crest, custom] = FRAME_DESIGNS[def.tone?.of ?? def.id] ?? ['trail', 'trail', 'star'];
  const color = custom ?? consTheme(def).color;
  const animate = !still && !calm && !subtle && size >= 48;
  const [finale, effect] = finales[crest];
  const inset = def.round ? 5 : -2;
  const swan = def.id === 'swan-black';
  // C1–2 establish the silhouette, C3 adds the crest, C4 mirrors it below.
  // C5 grows an outer layer. C6 inlays the motifs and lights up their edges.
  const limb = (kind: Motif, flip: boolean, outer = false) => {
    const [path, movement] = motifs[kind];
    const wire = kind === 'rain' || kind === 'tech' || kind === 'track';
    return <g transform={`translate(${flip ? 100 - inset : inset} 0) scale(${flip ? -1 : 1} 1)`}>
      <g transform={outer ? 'translate(-9 94) scale(.76 -.8)' : undefined}>
        <g className={animate ? 'evo-' + movement : undefined} style={{ transformOrigin: '0px 52px', animationDelay: flip && kind !== 'wing' ? '-.7s' : undefined }}>
          <path d={path} fill={wire ? 'none' : color} fillOpacity={outer ? .32 : .68} stroke={color} strokeWidth={wire ? 2 : 1.4} />
          {level >= 6 && <path d={path} fill="none" stroke="#fff8dc" strokeWidth={wire ? 1.5 : 1.1} pathLength={100} strokeDasharray="25 12" className={animate && !save ? 'evo-flow' : undefined} />}
        </g>
      </g>
    </g>;
  };
  return (
    <svg data-evolution={def.id} data-level={level} aria-hidden viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 z-[8] h-full w-full overflow-visible"
      strokeLinejoin="round" strokeLinecap="round" style={{ filter: subtle || size < 40 || (save && (still || animate)) ? undefined : `drop-shadow(0 0 ${size * .035}px ${color}aa)` }}>
      {level >= 5 && <>{limb(left, false, true)}{limb(right, true, true)}</>}
      {limb(left, false)}
      {level >= 2 && limb(right, true)}
      {level >= 3 && swan && <path d="M22-9L15-25L30-18L37-31L43-16L38-11Z" fill={color} stroke="#fff7e1" />}
      {level >= 3 && !swan && <g transform={def.crown ? 'translate(0 100) scale(1 -1)' : undefined}>
        <path d={crests[crest]} fill={color} stroke="#fff6d8" strokeWidth={1.3} />
      </g>}
      {level >= 4 && <g transform={def.crown ? 'translate(0 -8)' : 'translate(0 100) scale(1 -1)'}>
        <path d={crests[crest]} fill="#21172f" fillOpacity=".85" stroke={color} strokeWidth="2" transform="translate(15 0) scale(.7)" />
      </g>}
      {level >= 6 && <path d={swan ? 'M1 76Q-31 73-46 42Q-44 88 16 95L-9 78L12 84ZM99 76Q131 73 146 42Q144 88 84 95L109 78L88 84Z' : finale} className={animate ? 'evo-' + effect : undefined}
        style={{ transformOrigin: '50px 50px' }} fill={color} fillOpacity=".85" stroke="#fff8dc" strokeWidth={1.2} />}
    </svg>
  );
}
