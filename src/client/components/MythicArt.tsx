import { useContext, useEffect, useId, useMemo, useRef } from 'react';
import { StillCtx } from './Still';
import { CandyCane, FrostlightWreath, Gingerbread, Reindeer, Santa, SnowGlobe } from './XmasFrames';
import { AuroraVeil, FrostFern, Glacier, IceCrown, MidnightSky, MintAurora, PineFrost, PolarStar, Snowdrift, SnowFox } from './AuroraFrames';
import { ClockworkMoon, CometCrown, CometTail, Moonstone, MoonlitLace, NebulaBloom, SmokeRing, StarfallRing, StarlitDots } from './ObservatoryFrames';
import { Anglerfish, Bioluminescent, BubbleRing, Coral, DeepBlue, JellyfishQueen, KrakenArm, SunkenPearl } from './AbyssFrames';
import { CandyStripe, CopperWire, FerrisWheel, MidnightCarnival, NeonNoir, ObsidianShard, PixelBorder, StainedGlass, ThunderCrown } from './CarnivalFrames';
import { BlackFeather, CrimsonEclipse, GoldFiligree, MasqueradeMask, OperaCurtain, RubyVeil, SilverMask, VelvetRibbon } from './EclipseFrames';
import { Firecracker, GoldCoinFrame, GoldenDragon, LanternMoon, LuckyKnot, PaperLanternFrame, PlumBlossom, RedSilk, SkyLanterns } from './LanternFrames';
import { BlackSwan, GoldenFeather, IvyVine, JadeVine, KoiPond, OceanWave, PearlString, SakuraStorm, VelvetRose } from './SwanFrames';
import { ChampagneToast, MidnightFireworks, NineNights, StrokeOfMidnight } from './NewYearFrames';
import { ECLIPSE, MoonsCrown, MoonVault, SilverCrescent } from './MoonPassFrames';
import { ArcadeCabinet, CHAMP, InsertCoin, PlayerOne } from './ArcadeFrames';
import { CandyHearts, CupidsArrow, HeartStitch, KissMark, LoveNote, Lovebirds, PetalRain, SealedLetter } from './LoveLetterFrames';
import { BrassRivets, GoldenTicket, RailwayLantern, SignalLights, StarlitRails, StationClock, SteamLocomotive, SteamPuff, TicketPunch } from './ExpressFrames';
import { BlackCat, Broomstick, BubblingCauldron, CrystalBall, PhilosophersStone, PotionBottles, RuneCircle, SpellBook, Toadstools } from './WitchingFrames';
import { Drizzle, GreySky, PaperBoat, PuddleRipples, RaindropGlass, RedUmbrella, SnailTrail, WindowFog } from './RainyFrames';
import { ChocolateBox, LoveLock, RoseMoon, SatinBow } from './ValentineFrames';
import { BedugFrame, DatePalm, GoldenMaghrib, HariRaya, Hilal, KetupatFrame, LampuColok, MudikNight, PelitaFrame } from './RamadanFrames';
import { AsteroidBelt, CherryBow, DaisyChain, PolkaHeart, Supernova, TeddyPicnic, Wormhole } from './EncoreFrames';
import { Bakery, BerryRibbon, BunnyLace, Citrus, CreamScallop, Gingham, Kitten, KittyCloud, Lace, LuckyClover, PearlBlossom, Sprinkles } from './CuteFrames';

/*
 * Mythical frames are illustrations, not rings: they spill out past the avatar and keep moving.
 * Every piece is SVG with SMIL animation so it runs everywhere without extra code per frame.
 * The avatar square sits at 0..100 in a -45..145 view box.
 */

type Kind = 'galaxy' | 'vdaychoco' | 'vdayribbon' | 'vdaylock' | 'vdayrosemoon' | 'eclipse' | 'astrolabe' | 'constellation' | 'wreath' | 'kitten' | 'lace' | 'bunny' | 'gingham' | 'clover' | 'berry' | 'bakery' | 'citrus' | 'pearl' | 'kittycloud' | 'cream' | 'sprinkles' | 'sun' | 'xcane' | 'xdeer' | 'xglobe' | 'xginger' | 'xsanta' | 'aurora' | 'polarstar' | 'snowfox' | 'icecrown' | 'frostfern' | 'glacier' | 'snowdrift' | 'pinefrost' | 'midnight' | 'mintaurora' | 'nyfireworks' | 'nynights' | 'nymidnight' | 'nytoast' | 'nebulabloom' | 'clockmoon' | 'cometcrown' | 'comettail' | 'starfall' | 'moonlace' | 'starlitdots' | 'moonstone' | 'smokering' | 'jellyqueen' | 'angler' | 'biolum' | 'sunkenpearl' | 'kraken' | 'bubblering' | 'coral' | 'deepblue' | 'blackswan' | 'koipond' | 'sakurastorm' | 'velvetrose' | 'goldfeather' | 'jadevine' | 'ivyvine' | 'pearlstring' | 'oceanwave' | 'midcarnival' | 'stainedglass' | 'thundercrown' | 'neonnoir' | 'obsidian' | 'ferris' | 'pixelborder' | 'candystripe' | 'copperwire' | 'crimsoneclipse' | 'masqmask' | 'operacurtain' | 'silvermask' | 'rubyveil' | 'blackfeather' | 'goldfiligree' | 'velvetribbon' | 'lnydragon' | 'lnysky' | 'lnymoon' | 'lnypaper' | 'lnyfirecracker' | 'lnyplum' | 'lnycoin' | 'lnyknot' | 'lnysilk' | 'bpcrescent' | 'bptide' | 'bpcrown' | 'bpcrown2' | 'cupidarrow' | 'sealedletter' | 'petalrain' | 'lovebirds' | 'candyhearts' | 'heartstitch' | 'kissmark' | 'lovenote' | 'locomotive' | 'goldticket' | 'stationclock' | 'raillantern' | 'signallights' | 'starlitrails' | 'ticketpunch' | 'brassrivets' | 'steampuff' | 'cauldron' | 'crystalball' | 'philstone' | 'blackcat' | 'broomstick' | 'spellbook' | 'potions' | 'runecircle' | 'toadstools' | 'raindrop' | 'umbrella' | 'ripples' | 'paperboat' | 'windowfog' | 'drizzle' | 'greysky' | 'snailtrail' | 'teddy' | 'cherrybow' | 'polkaheart' | 'daisychain' | 'supernova' | 'asteroids' | 'wormhole' | 'rmdhilal' | 'rmdmaghrib' | 'rmdfitri' | 'rmdkurma' | 'rmdbedug' | 'rmdketupat' | 'rmdpelita' | 'rmdcolok' | 'rmdmudik' | 'bpcoin' | 'bpplayer' | 'bpcab' | 'bpcab2';

function seeded(seed: number) {
  let h = seed >>> 0;
  return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296);
}

const spin = (dur: number, reverse = false) => (
  <animateTransform attributeName="transform" type="rotate" from={`${reverse ? 360 : 0} 50 50`} to={`${reverse ? 0 : 360} 50 50`} dur={`${dur}s`} repeatCount="indefinite" />
);

/** Spiral galaxy dust swirling round the photo, a nebula glow, and three planets on their orbits. */
function Galaxy({ id, small }: { id: string; small: boolean }) {
  const dust = useMemo(() => {
    const r = seeded(7);
    const out: { x: number; y: number; s: number; c: string; o: number }[] = [];
    const n = small ? 70 : 220;
    const cols = ['#ffffff', '#bff7ff', '#3fe6d0', '#8a4dff', '#ff9ae6', '#7fb6ff'];
    for (let i = 0; i < n; i++) {
      const arm = i % 3;
      const t = r();
      const ang = arm * ((Math.PI * 2) / 3) + t * Math.PI * 2.1;
      const rad = 58 + t * 34 + (r() - 0.5) * 9;
      out.push({ x: 50 + Math.cos(ang) * rad, y: 50 + Math.sin(ang) * rad * 0.92, s: 0.35 + r() * (t < 0.2 ? 1.6 : 1), c: cols[Math.floor(r() * cols.length)], o: 0.35 + r() * 0.65 });
    }
    return out;
  }, [small]);
  const planets = [
    { r: 74, size: 7, dur: 9, a: 0, fill: `url(#${id}-p1)`, ring: true },
    { r: 64, size: 4.2, dur: 6, a: 140, fill: `url(#${id}-p2)` },
    { r: 86, size: 5.2, dur: 14, a: 250, fill: `url(#${id}-p3)` }
  ];
  return (
    <>
      <defs>
        <radialGradient id={`${id}-neb`} cx="50%" cy="50%" r="50%"><stop offset="40%" stopColor="#8a4dff" stopOpacity="0" /><stop offset="62%" stopColor="#8a4dff" stopOpacity="0.45" /><stop offset="78%" stopColor="#3fe6d0" stopOpacity="0.3" /><stop offset="100%" stopColor="#3fe6d0" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-p1`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ffe6b0" /><stop offset="0.6" stopColor="#d88a3a" /><stop offset="1" stopColor="#5a2a10" /></radialGradient>
        <radialGradient id={`${id}-p2`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#d8fbff" /><stop offset="0.6" stopColor="#3fb6e6" /><stop offset="1" stopColor="#0c3060" /></radialGradient>
        <radialGradient id={`${id}-p3`} cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#ffd6f4" /><stop offset="0.6" stopColor="#b04dff" /><stop offset="1" stopColor="#2a0c50" /></radialGradient>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3fe6d0" /><stop offset="0.5" stopColor="#ffffff" /><stop offset="1" stopColor="#8a4dff" /></linearGradient>
      </defs>
      <radialGradient id={`${id}-beam`} cx="50%" cy="50%" r="50%"><stop offset="0.35" stopColor="#ffffff" stopOpacity="0" /><stop offset="0.6" stopColor="#bff7ff" stopOpacity="0.35" /><stop offset="1" stopColor="#8a4dff" stopOpacity="0" /></radialGradient>
      <circle cx="50" cy="50" r="92" fill={`url(#${id}-neb)`}>
        <animate attributeName="opacity" values="0.75;1;0.75" dur="5s" repeatCount="indefinite" />
      </circle>
      {/* light sweeping round like a lighthouse in space */}
      <g>
        {spin(7)}
        <path d="M50 50 L150 20 A105 105 0 0 1 150 80 Z" fill={`url(#${id}-beam)`} />
        <path d="M50 50 L-50 80 A105 105 0 0 1 -50 20 Z" fill={`url(#${id}-beam)`} opacity="0.7" />
      </g>
      {/* an aurora ring breathing at the edge */}
      <circle cx="50" cy="50" r="95" fill="none" stroke={`url(#${id}-edge)`} strokeWidth="1.2" strokeDasharray="4 6">
        <animate attributeName="stroke-dashoffset" values="0;-60" dur="3s" repeatCount="indefinite" />
        <animate attributeName="stroke-opacity" values="0.3;0.9;0.3" dur="2.5s" repeatCount="indefinite" />
      </circle>
      {/* stardust flung outwards */}
      {Array.from({ length: small ? 4 : 10 }, (_, i) => {
        const a = (i / (small ? 4 : 10)) * Math.PI * 2;
        return (
          <circle key={`fl${i}`} r="0.9" fill="#ffffff">
            <animate attributeName="cx" values={`${50 + Math.cos(a) * 60};${50 + Math.cos(a) * 110}`} dur={`${1.8 + (i % 3) * 0.6}s`} begin={`${i * 0.3}s`} repeatCount="indefinite" />
            <animate attributeName="cy" values={`${50 + Math.sin(a) * 60};${50 + Math.sin(a) * 110}`} dur={`${1.8 + (i % 3) * 0.6}s`} begin={`${i * 0.3}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0" dur={`${1.8 + (i % 3) * 0.6}s`} begin={`${i * 0.3}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
      <g>
        {spin(46)}
        {/* the dust as one path per colour; a few specks twinkle on their own */}
        {Array.from(new Set(dust.map((d) => d.c))).map((c) => <path key={c} fill={c} opacity="0.7" d={dust.filter((d, i) => d.c === c && i % 7 !== 0).map((d) => `M${d.x.toFixed(1)} ${d.y.toFixed(1)}m-${d.s.toFixed(2)} 0a${d.s.toFixed(2)} ${d.s.toFixed(2)} 0 1 0 ${(d.s * 2).toFixed(2)} 0a${d.s.toFixed(2)} ${d.s.toFixed(2)} 0 1 0 -${(d.s * 2).toFixed(2)} 0`).join('')} />)}
        {dust.filter((_, i) => i % 7 === 0).map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.s} fill={d.c} opacity={d.o}>
            <animate attributeName="opacity" values={`${d.o};0.1;${d.o}`} dur={`${2 + (i % 5)}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
      {planets.map((p, i) => (
        <g key={i}>
          <ellipse cx="50" cy="50" rx={p.r} ry={p.r * 0.92} fill="none" stroke="#bff7ff" strokeOpacity="0.16" strokeWidth="0.5" strokeDasharray="1.5 3" />
          <g>
            <animateTransform attributeName="transform" type="rotate" from={`${p.a} 50 50`} to={`${p.a + 360} 50 50`} dur={`${p.dur}s`} repeatCount="indefinite" />
            <g transform={`translate(${50 + p.r} 50)`}>
              {p.ring && <ellipse rx={p.size * 1.9} ry={p.size * 0.55} fill="none" stroke="#ffe6b0" strokeOpacity="0.85" strokeWidth="1" transform="rotate(-20)" />}
              <circle r={p.size} fill={p.fill} />
              <circle r={p.size} fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="0.4" />
            </g>
          </g>
        </g>
      ))}
      <rect x="-1.5" y="-1.5" width="103" height="103" fill="none" stroke={`url(#${id}-edge)`} strokeWidth="2.5" />
      {[[-1.5, -1.5], [101.5, -1.5], [-1.5, 101.5], [101.5, 101.5]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 5} L${x + 1.2} ${y - 1.2} L${x + 5} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 5} L${x - 1.2} ${y + 1.2} L${x - 5} ${y} L${x - 1.2} ${y - 1.2} Z`} fill="#ffffff">
          <animate attributeName="opacity" values="1;0.3;1" dur={`${1.6 + i * 0.4}s`} repeatCount="indefinite" />
        </path>
      ))}
    </>
  );
}

/** A total eclipse: the photo is the moon, a white corona streams out behind it, a diamond ring flares. */
function Eclipse({ id, small }: { id: string; small: boolean }) {
  const rays = useMemo(() => {
    const r = seeded(11);
    return Array.from({ length: small ? 40 : 110 }, (_, i) => {
      const a = (i / (small ? 40 : 110)) * Math.PI * 2 + r() * 0.05;
      const inner = 70 + r() * 3;
      const len = 6 + Math.pow(r(), 2) * (small ? 18 : 30);
      return { x1: 50 + Math.cos(a) * inner, y1: 50 + Math.sin(a) * inner, x2: 50 + Math.cos(a) * (inner + len), y2: 50 + Math.sin(a) * (inner + len), w: 0.3 + r() * 0.9, o: 0.25 + r() * 0.6, d: 2 + r() * 3 };
    });
  }, [small]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-cor`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#fffbe8" stopOpacity="0" /><stop offset="64%" stopColor="#fffbe8" stopOpacity="0.95" /><stop offset="75%" stopColor="#ffe2a0" stopOpacity="0.45" /><stop offset="100%" stopColor="#8a4dff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-flare`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.3" stopColor="#fff6d0" stopOpacity="0.9" /><stop offset="1" stopColor="#fff6d0" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="104" fill={`url(#${id}-cor)`}>
        <animate attributeName="r" values="100;108;100" dur="6s" repeatCount="indefinite" />
      </circle>
      <g>
        {spin(90)}
        {rays.map((l, i) => (
          <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#fffaf0" strokeWidth={l.w} strokeLinecap="round" opacity={l.o}>
            <animate attributeName="opacity" values={`${l.o};${l.o * 0.3};${l.o}`} dur={`${l.d}s`} repeatCount="indefinite" />
          </line>
        ))}
      </g>
      {/* the moon's rim around the photo */}
      <circle cx="50" cy="50" r="71" fill="none" stroke="#050308" strokeWidth="2.5" />
      <rect x="-2" y="-2" width="104" height="104" fill="none" stroke="#0a0710" strokeWidth="4" />
      <rect x="-4" y="-4" width="108" height="108" fill="none" stroke="#fff6d8" strokeWidth="0.8" strokeOpacity="0.9" />
      {/* the diamond ring */}
      <g transform="translate(100 0)">
        <circle r="16" fill={`url(#${id}-flare)`}>
          <animate attributeName="r" values="12;18;12" dur="2.4s" repeatCount="indefinite" />
        </circle>
        <path d="M0 -26 L1.2 -1.2 L26 0 L1.2 1.2 L0 26 L-1.2 1.2 L-26 0 L-1.2 -1.2 Z" fill="#ffffff">
          <animateTransform attributeName="transform" type="rotate" values="0;20;0" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0.6;1" dur="2.4s" repeatCount="indefinite" />
        </path>
      </g>
    </>
  );
}

/** A brass astrolabe: graduated rings turning on different axes, a little sun riding one of them. */
function Astrolabe({ id }: { id: string }) {
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    const long = i % 6 === 0;
    return { x1: 50 + Math.cos(a) * 73, y1: 50 + Math.sin(a) * 73, x2: 50 + Math.cos(a) * (long ? 80 : 76.5), y2: 50 + Math.sin(a) * (long ? 80 : 76.5), w: long ? 1 : 0.5 };
  });
  return (
    <>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1b8" /><stop offset="0.35" stopColor="#e0a93a" /><stop offset="0.7" stopColor="#8a5a14" /><stop offset="1" stopColor="#f2c66a" /></linearGradient>
        <radialGradient id={`${id}-sun`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.4" stopColor="#ffd56a" /><stop offset="1" stopColor="#ff9a1a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#3fe6d0" stopOpacity="0" /><stop offset="80%" stopColor="#3fe6d0" stopOpacity="0.22" /><stop offset="100%" stopColor="#8a4dff" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="50" r="96" fill={`url(#${id}-halo)`} />
      <g>
        {spin(60)}
        <circle cx="50" cy="50" r="73" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="1.6" />
        <circle cx="50" cy="50" r="80" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="0.8" />
        {ticks.map((k, i) => <line key={i} x1={k.x1} y1={k.y1} x2={k.x2} y2={k.y2} stroke="#f2c66a" strokeWidth={k.w} />)}
        {['XII', 'III', 'VI', 'IX'].map((n, i) => {
          const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
          return <text key={n} x={50 + Math.cos(a) * 87} y={50 + Math.sin(a) * 87 + 2.5} textAnchor="middle" fontSize="7" fontFamily="Georgia, serif" fill="#f2c66a">{n}</text>;
        })}
      </g>
      {/* tilted orbital rings */}
      {[[-28, 11], [32, 15], [80, 19]].map(([tilt, dur], i) => (
        <g key={i} transform={`rotate(${tilt} 50 50)`}>
          <ellipse cx="50" cy="50" rx="88" ry="24" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="1.4" opacity="0.9" />
          <circle r="3.2" fill={i === 0 ? `url(#${id}-sun)` : '#bff7ff'}>
            <animateMotion dur={`${dur}s`} repeatCount="indefinite" path="M138 50 A88 24 0 1 1 -38 50 A88 24 0 1 1 138 50" />
          </circle>
        </g>
      ))}
      <rect x="-2" y="-2" width="104" height="104" fill="none" stroke={`url(#${id}-brass)`} strokeWidth="3" />
      {[[-2, -2], [102, -2], [-2, 102], [102, 102]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.2" fill={`url(#${id}-brass)`} stroke="#5a3a0a" strokeWidth="0.6" />)}
    </>
  );
}

/** The night sky drawn round the photo: constellations, their lines, stars that breathe, a comet now and then. */
function Constellation({ id }: { id: string }) {
  const stars = useMemo(() => {
    const r = seeded(23);
    return Array.from({ length: 26 }, (_, i) => {
      const a = (i / 26) * Math.PI * 2 + (r() - 0.5) * 0.3;
      const rad = 64 + r() * 26;
      return { x: 50 + Math.cos(a) * rad, y: 50 + Math.sin(a) * rad, s: 0.8 + r() * 1.8, d: 1.5 + r() * 3 };
    });
  }, []);
  const links: [number, number][] = [[0, 1], [1, 2], [2, 4], [4, 3], [6, 7], [7, 9], [9, 8], [8, 6], [11, 12], [12, 13], [13, 15], [17, 18], [18, 20], [20, 19], [22, 23], [23, 25], [25, 24]];
  return (
    <>
      <defs>
        <radialGradient id={`${id}-sky`} cx="50%" cy="50%" r="50%"><stop offset="50%" stopColor="#0a1a4a" stopOpacity="0" /><stop offset="70%" stopColor="#1a2a7a" stopOpacity="0.6" /><stop offset="100%" stopColor="#3fe6d0" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-comet`} x1="0" x2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="100" fill={`url(#${id}-sky)`} />
      <g>
        {spin(120, true)}
        {links.map(([a, b], i) => (
          <line key={i} x1={stars[a].x} y1={stars[a].y} x2={stars[b].x} y2={stars[b].y} stroke="#9fd8ff" strokeWidth="0.45" strokeOpacity="0.55" strokeDasharray="120" strokeDashoffset="120">
            <animate attributeName="stroke-dashoffset" values="120;0;0;120" keyTimes="0;0.3;0.85;1" dur="9s" begin={`${(i % 5) * 0.6}s`} repeatCount="indefinite" />
          </line>
        ))}
        {stars.map((s, i) => (
          <g key={i} transform={`translate(${s.x} ${s.y})`}>
            <path d={`M0 ${-s.s * 2.4} L${s.s * 0.45} ${-s.s * 0.45} L${s.s * 2.4} 0 L${s.s * 0.45} ${s.s * 0.45} L0 ${s.s * 2.4} L${-s.s * 0.45} ${s.s * 0.45} L${-s.s * 2.4} 0 L${-s.s * 0.45} ${-s.s * 0.45} Z`} fill="#ffffff">
              <animate attributeName="opacity" values="1;0.25;1" dur={`${s.d}s`} repeatCount="indefinite" />
            </path>
          </g>
        ))}
      </g>
      {/* comet */}
      <g opacity="0">
        <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.05;0.2;0.25;1" dur="7s" repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="translate" values="-60 -40;150 60;150 60" keyTimes="0;0.25;1" dur="7s" repeatCount="indefinite" />
        <line x1="-30" y1="-14" x2="0" y2="0" stroke={`url(#${id}-comet)`} strokeWidth="1.4" strokeLinecap="round" />
        <circle r="1.6" fill="#ffffff" />
      </g>
      <rect x="-2" y="-2" width="104" height="104" fill="none" stroke="#9fd8ff" strokeWidth="1.2" />
      <rect x="-5" y="-5" width="110" height="110" fill="none" stroke="#3fe6d0" strokeWidth="0.5" strokeDasharray="2 3" />
    </>
  );
}

/** Summer: a blazing sun behind the photo, two rings of rays turning against each other, waves rolling below, gulls overhead. */
function Sun({ id, small }: { id: string; small: boolean }) {
  const rays = (n: number, r1: number, r2: number, w: number) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const b = Math.PI / n * w;
    return `M${50 + Math.cos(a - b) * r1} ${50 + Math.sin(a - b) * r1} L${50 + Math.cos(a) * r2} ${50 + Math.sin(a) * r2} L${50 + Math.cos(a + b) * r1} ${50 + Math.sin(a + b) * r1} Z`;
  }).join(' ');
  return (
    <>
      <defs>
        <radialGradient id={`${id}-sun`} cx="50%" cy="50%" r="50%"><stop offset="66%" stopColor="#ffd24a" stopOpacity="0" /><stop offset="72%" stopColor="#ffd24a" stopOpacity="0.95" /><stop offset="84%" stopColor="#ff9a3c" stopOpacity="0.55" /><stop offset="100%" stopColor="#ff5e7a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4fd2e8" /><stop offset="1" stopColor="#1a6fb0" /></linearGradient>
        <clipPath id={`${id}-bay`}><ellipse cx="50" cy="128" rx="78" ry="26" /></clipPath>
      </defs>
      <circle cx="50" cy="50" r="100" fill={`url(#${id}-sun)`}><animate attributeName="r" values="94;104;94" dur="4s" repeatCount="indefinite" /></circle>
      <path d={rays(small ? 12 : 18, 72, 112, 0.5)} fill="#ffb347" opacity="0.85">{spin(40)}</path>
      <path d={rays(small ? 12 : 18, 72, 94, 0.35)} fill="#fff0a0" opacity="0.9">{spin(26, true)}</path>
      <circle cx="50" cy="50" r="71" fill="none" stroke="#ffcf4a" strokeWidth="3.5" />
      <circle cx="50" cy="50" r="75" fill="none" stroke="#fff3c4" strokeWidth="0.8" strokeDasharray="1 3" />
      {/* the sea, a small bay under the sun */}
      <g clipPath={`url(#${id}-bay)`}>
        <path d="M-60 122 Q-45 114 -30 122 T0 122 T30 122 T60 122 T90 122 T120 122 T150 122 T180 122 L180 150 L-60 150 Z" fill={`url(#${id}-sea)`} opacity="0.92">
          <animateTransform attributeName="transform" type="translate" values="0 0;-30 0;0 0" dur="5s" repeatCount="indefinite" />
        </path>
        <path d="M-60 130 Q-45 124 -30 130 T0 130 T30 130 T60 130 T90 130 T120 130 T150 130 T180 130" fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.8">
          <animateTransform attributeName="transform" type="translate" values="-30 0;0 0;-30 0" dur="4s" repeatCount="indefinite" />
        </path>
      </g>
      {/* gulls */}
      {[0, 1].map((k) => (
        <path key={k} d="M0 0 Q4 -4 8 0 Q12 -4 16 0" fill="none" stroke="#5a2a10" strokeWidth="1.4" strokeLinecap="round">
          <animateTransform attributeName="transform" type="translate" values={`${-40 + k * 30} ${-30 + k * 12};${150 + k * 10} ${-38 + k * 10}`} dur={`${9 + k * 3}s`} repeatCount="indefinite" />
        </path>
      ))}
    </>
  );
}

/** `still`: the standard Mythicals hold their pose; only the limited ones move. */
export function MythicArt({ kind, size, still }: { kind: Kind; size: number; still?: boolean }) {
  const id = `m${useId().replace(/[^a-z0-9]/gi, '')}`;
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !still) return;
    // let the animations lay everything out at a nice moment, then freeze the frame there
    el.setCurrentTime?.(3.2);
    el.pauseAnimations?.();
  }, [still, kind]);
  // A collection thumbnail needs the same silhouette, but fewer individual particles.
  const thumbnail = useContext(StillCtx);
  const small = size < 48 || (thumbnail && size <= 60);
  const pad = size * 0.45;
  return (
    <svg ref={ref} aria-hidden className="pointer-events-none absolute" style={{ left: -pad, top: -pad, width: size + pad * 2, height: size + pad * 2, overflow: 'visible' }} viewBox="-45 -45 190 190">
      {kind === 'galaxy' && <Galaxy id={id} small={small} />}
      {kind === 'eclipse' && <Eclipse id={id} small={small} />}
      {kind === 'astrolabe' && <Astrolabe id={id} />}
      {kind === 'constellation' && <Constellation id={id} />}
      {kind === 'wreath' && <FrostlightWreath id={id} small={small} />}
      {kind === 'kitten' && <Kitten id={id} small={small} />}
      {kind === 'lace' && <Lace id={id} small={small} />}
      {kind === 'bunny' && <BunnyLace id={id} small={small} />}
      {kind === 'gingham' && <Gingham id={id} small={small} />}
      {kind === 'clover' && <LuckyClover id={id} small={small} />}
      {kind === 'berry' && <BerryRibbon id={id} small={small} />}
      {kind === 'bakery' && <Bakery id={id} small={small} />}
      {kind === 'citrus' && <Citrus id={id} small={small} />}
      {kind === 'pearl' && <PearlBlossom id={id} small={small} />}
      {kind === 'kittycloud' && <KittyCloud id={id} small={small} />}
      {kind === 'cream' && <CreamScallop id={id} small={small} />}
      {kind === 'sprinkles' && <Sprinkles id={id} small={small} />}
      {kind === 'sun' && <Sun id={id} small={small} />}
      {kind === 'xcane' && <CandyCane id={id} small={small} />}
      {kind === 'xdeer' && <Reindeer id={id} small={small} />}
      {kind === 'xglobe' && <SnowGlobe id={id} small={small} />}
      {kind === 'xginger' && <Gingerbread id={id} small={small} />}
      {kind === 'xsanta' && <Santa id={id} small={small} />}
      {kind === 'aurora' && <AuroraVeil id={id} small={small} />}
      {kind === 'polarstar' && <PolarStar id={id} small={small} />}
      {kind === 'snowfox' && <SnowFox id={id} small={small} />}
      {kind === 'icecrown' && <IceCrown id={id} small={small} />}
      {kind === 'frostfern' && <FrostFern id={id} small={small} />}
      {kind === 'glacier' && <Glacier id={id} small={small} />}
      {kind === 'snowdrift' && <Snowdrift id={id} small={small} />}
      {kind === 'pinefrost' && <PineFrost id={id} small={small} />}
      {kind === 'midnight' && <MidnightSky id={id} small={small} />}
      {kind === 'mintaurora' && <MintAurora id={id} small={small} />}
      {kind === 'nyfireworks' && <MidnightFireworks id={id} small={small} />}
      {kind === 'nymidnight' && <StrokeOfMidnight id={id} small={small} />}
      {kind === 'nytoast' && <ChampagneToast id={id} small={small} />}
      {kind === 'nynights' && <NineNights id={id} small={small} />}
      {kind === 'nebulabloom' && <NebulaBloom id={id} small={small} />}
      {kind === 'clockmoon' && <ClockworkMoon id={id} small={small} />}
      {kind === 'cometcrown' && <CometCrown id={id} small={small} />}
      {kind === 'comettail' && <CometTail id={id} small={small} />}
      {kind === 'starfall' && <StarfallRing id={id} small={small} />}
      {kind === 'moonlace' && <MoonlitLace id={id} small={small} />}
      {kind === 'starlitdots' && <StarlitDots id={id} small={small} />}
      {kind === 'moonstone' && <Moonstone id={id} small={small} />}
      {kind === 'smokering' && <SmokeRing id={id} small={small} />}
      {kind === 'jellyqueen' && <JellyfishQueen id={id} small={small} />}
      {kind === 'angler' && <Anglerfish id={id} small={small} />}
      {kind === 'biolum' && <Bioluminescent id={id} small={small} />}
      {kind === 'sunkenpearl' && <SunkenPearl id={id} small={small} />}
      {kind === 'kraken' && <KrakenArm id={id} small={small} />}
      {kind === 'bubblering' && <BubbleRing id={id} small={small} />}
      {kind === 'coral' && <Coral id={id} small={small} />}
      {kind === 'deepblue' && <DeepBlue id={id} small={small} />}
      {kind === 'blackswan' && <BlackSwan id={id} small={small} />}
      {kind === 'koipond' && <KoiPond id={id} small={small} />}
      {kind === 'sakurastorm' && <SakuraStorm id={id} small={small} />}
      {kind === 'velvetrose' && <VelvetRose id={id} small={small} />}
      {kind === 'goldfeather' && <GoldenFeather id={id} small={small} />}
      {kind === 'jadevine' && <JadeVine id={id} small={small} />}
      {kind === 'ivyvine' && <IvyVine id={id} small={small} />}
      {kind === 'pearlstring' && <PearlString id={id} small={small} />}
      {kind === 'oceanwave' && <OceanWave id={id} small={small} />}
      {kind === 'midcarnival' && <MidnightCarnival id={id} small={small} />}
      {kind === 'stainedglass' && <StainedGlass id={id} small={small} />}
      {kind === 'thundercrown' && <ThunderCrown id={id} small={small} />}
      {kind === 'neonnoir' && <NeonNoir id={id} small={small} />}
      {kind === 'obsidian' && <ObsidianShard id={id} small={small} />}
      {kind === 'ferris' && <FerrisWheel id={id} small={small} />}
      {kind === 'pixelborder' && <PixelBorder id={id} small={small} />}
      {kind === 'candystripe' && <CandyStripe id={id} small={small} />}
      {kind === 'copperwire' && <CopperWire id={id} small={small} />}
      {kind === 'crimsoneclipse' && <CrimsonEclipse id={id} small={small} />}
      {kind === 'masqmask' && <MasqueradeMask id={id} small={small} />}
      {kind === 'operacurtain' && <OperaCurtain id={id} small={small} />}
      {kind === 'silvermask' && <SilverMask id={id} small={small} />}
      {kind === 'rubyveil' && <RubyVeil id={id} small={small} />}
      {kind === 'blackfeather' && <BlackFeather id={id} small={small} />}
      {kind === 'goldfiligree' && <GoldFiligree id={id} small={small} />}
      {kind === 'velvetribbon' && <VelvetRibbon id={id} small={small} />}
      {kind === 'lnydragon' && <GoldenDragon id={id} small={small} />}
      {kind === 'rmdhilal' && <Hilal id={id} small={small} />}
      {kind === 'rmdmaghrib' && <GoldenMaghrib id={id} small={small} />}
      {kind === 'rmdfitri' && <HariRaya id={id} small={small} />}
      {kind === 'rmdkurma' && <DatePalm id={id} small={small} />}
      {kind === 'vdaychoco' && <ChocolateBox id={id} small={small} />}
      {kind === 'vdayribbon' && <SatinBow id={id} small={small} />}
      {kind === 'vdaylock' && <LoveLock id={id} small={small} />}
      {kind === 'vdayrosemoon' && <RoseMoon id={id} small={small} />}
      {kind === 'rmdbedug' && <BedugFrame id={id} small={small} />}
      {kind === 'rmdketupat' && <KetupatFrame id={id} small={small} />}
      {kind === 'rmdpelita' && <PelitaFrame id={id} small={small} />}
      {kind === 'rmdcolok' && <LampuColok id={id} small={small} />}
      {kind === 'rmdmudik' && <MudikNight id={id} small={small} />}
      {kind === 'lnysky' && <SkyLanterns id={id} small={small} />}
      {kind === 'lnymoon' && <LanternMoon id={id} small={small} />}
      {kind === 'lnypaper' && <PaperLanternFrame id={id} small={small} />}
      {kind === 'lnyfirecracker' && <Firecracker id={id} small={small} />}
      {kind === 'lnyplum' && <PlumBlossom id={id} small={small} />}
      {kind === 'lnycoin' && <GoldCoinFrame id={id} small={small} />}
      {kind === 'lnyknot' && <LuckyKnot id={id} small={small} />}
      {kind === 'lnysilk' && <RedSilk id={id} small={small} />}
      {kind === 'bpcrescent' && <SilverCrescent id={id} small={small} />}
      {kind === 'bptide' && <MoonVault id={id} small={small} />}
      {kind === 'bpcrown' && <MoonsCrown id={id} small={small} />}
      {kind === 'bpcrown2' && <MoonsCrown id={id} small={small} pal={ECLIPSE} />}
      {kind === 'bpcoin' && <InsertCoin id={id} small={small} />}
      {kind === 'bpplayer' && <PlayerOne id={id} small={small} />}
      {kind === 'bpcab' && <ArcadeCabinet id={id} small={small} />}
      {kind === 'bpcab2' && <ArcadeCabinet id={id} small={small} pal={CHAMP} />}
      {kind === 'cupidarrow' && <CupidsArrow id={id} small={small} />}
      {kind === 'sealedletter' && <SealedLetter id={id} small={small} />}
      {kind === 'petalrain' && <PetalRain id={id} small={small} />}
      {kind === 'lovebirds' && <Lovebirds id={id} small={small} />}
      {kind === 'candyhearts' && <CandyHearts id={id} small={small} />}
      {kind === 'heartstitch' && <HeartStitch id={id} small={small} />}
      {kind === 'kissmark' && <KissMark id={id} small={small} />}
      {kind === 'lovenote' && <LoveNote id={id} small={small} />}
      {kind === 'locomotive' && <SteamLocomotive id={id} small={small} />}
      {kind === 'goldticket' && <GoldenTicket id={id} small={small} />}
      {kind === 'stationclock' && <StationClock id={id} small={small} />}
      {kind === 'raillantern' && <RailwayLantern id={id} small={small} />}
      {kind === 'signallights' && <SignalLights id={id} small={small} />}
      {kind === 'starlitrails' && <StarlitRails id={id} small={small} />}
      {kind === 'ticketpunch' && <TicketPunch id={id} small={small} />}
      {kind === 'brassrivets' && <BrassRivets id={id} small={small} />}
      {kind === 'steampuff' && <SteamPuff id={id} small={small} />}
      {kind === 'cauldron' && <BubblingCauldron id={id} small={small} />}
      {kind === 'crystalball' && <CrystalBall id={id} small={small} />}
      {kind === 'philstone' && <PhilosophersStone id={id} small={small} />}
      {kind === 'blackcat' && <BlackCat id={id} small={small} />}
      {kind === 'broomstick' && <Broomstick id={id} small={small} />}
      {kind === 'spellbook' && <SpellBook id={id} small={small} />}
      {kind === 'potions' && <PotionBottles id={id} small={small} />}
      {kind === 'runecircle' && <RuneCircle id={id} small={small} />}
      {kind === 'toadstools' && <Toadstools id={id} small={small} />}
      {kind === 'raindrop' && <RaindropGlass id={id} small={small} />}
      {kind === 'umbrella' && <RedUmbrella id={id} small={small} />}
      {kind === 'ripples' && <PuddleRipples id={id} small={small} />}
      {kind === 'paperboat' && <PaperBoat id={id} small={small} />}
      {kind === 'windowfog' && <WindowFog id={id} small={small} />}
      {kind === 'drizzle' && <Drizzle id={id} small={small} />}
      {kind === 'greysky' && <GreySky id={id} small={small} />}
      {kind === 'snailtrail' && <SnailTrail id={id} small={small} />}
      {kind === 'teddy' && <TeddyPicnic id={id} small={small} />}
      {kind === 'cherrybow' && <CherryBow id={id} small={small} />}
      {kind === 'polkaheart' && <PolkaHeart id={id} small={small} />}
      {kind === 'daisychain' && <DaisyChain id={id} small={small} />}
      {kind === 'supernova' && <Supernova id={id} small={small} />}
      {kind === 'asteroids' && <AsteroidBelt id={id} small={small} />}
      {kind === 'wormhole' && <Wormhole id={id} small={small} />}
    </svg>
  );
}
