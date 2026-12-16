import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, MotionGlobalConfig, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';

/* ============================================================ the photo booth (profile frame wishes)
 * A frame is worn round your own face, so a frame wish is a trip to an old photo booth:
 *  1. a pair of doors swings open onto the booth,
 *  2. the booth turns round on the spot and faces you; a booth with a Legendary inside wears stickers,
 *     a Mythical one is covered in holographic ones,
 *  3. a coin goes in the slot (the slot lights up green),
 *  4. the camera turns round in 3D to face you: 3·2·1, ONE flash and a heavy shutter clack,
 *  5. a Mythical jams the machine first (it shudders, a red lamp blinks, smoke),
 *  6. the strips slide out of the machine's slot,
 *  7. then the camera goes close up on the strips, and every tap develops the next photo (rarest last),
 *     each with a reveal that grows with its rarity (see Photo). The last tap pulls back to all of them. */

export interface BoothPhoto { key: string | number; rank: number; mythic?: boolean; color: string; face: (size: number) => ReactNode; name: string; badge: ReactNode }
type Phase = 'door' | 'turn' | 'coin' | 'shoot' | 'jam' | 'eject' | 'print' | 'done';

const RED = '#b3122a', CREAM = '#f6efe2', GOLDLINE = '#c9a24a';
/** the backdrop behind you in each photo, by rarity (common → mythical) */
const BACKDROP = [
  'linear-gradient(160deg, #6b6f78, #3b3e45)',
  'linear-gradient(160deg, #2f6fb5, #173a63)',
  'linear-gradient(160deg, #7a3fc0, #3a1d63)',
  'linear-gradient(160deg, #c99a2e, #6b4810)',
  'radial-gradient(circle at 50% 40%, #ff6f8a, #8a0f2a 70%, #3a0410)'
];

function Bulbs({ n, on }: { n: number; on: boolean }) {
  return (
    <>
      {Array.from({ length: n }, (_, k) => (
        <span key={k} className="inline-block h-[7px] w-[7px] rounded-full" style={{ background: on && k % 2 === 0 ? '#ffe9a8' : '#7a5a2a', boxShadow: on && k % 2 === 0 ? '0 0 6px #ffd56a' : undefined, transition: 'background 0.4s' }} />
      ))}
    </>
  );
}

/** How long each rarity takes to develop, and how long to wait before the next photo starts (s). */
const DEV = [0.6, 0.8, 1.0, 1.4, 1.8];
const GAP = [0.28, 0.4, 0.6, 1.1, 1.4];
const TINT = ['#ffffff', '#7fb8ff', '#c79bff', '#ffd36b', '#ff8fb1'];

/**
 * One photo: a blank that develops into the picture at `at` seconds, and then a reveal that grows with
 * its rarity. Common: just the picture. Rare: a blue sheen sweeps across. Epic: a violet sheen and stars
 * popping round it. Legendary: a gold foil edge, a gold sheen, gold dust rising and a little jump.
 * Mythical: a turning holographic edge, a rose glow, sparks and a bigger jump. `instant`: all shown at once.
 */
function Photo({ p, w, at, instant, wait, tease, calling, flat, onOpen }: { p: BoothPhoto; w: number; at: number; instant?: boolean; wait?: boolean; tease?: boolean; calling?: boolean; flat?: boolean; onOpen?: () => void }) {
  const r = p.rank;
  const go = instant || !wait; // the photo stays blank until the camera reaches it
  const dev = DEV[r];
  const after = instant ? 0 : at + dev * 0.8;
  const tint = TINT[r];
  const now = instant ? { duration: 0 } : null;
  const rays = (op: number) => <div className="booth-rays pointer-events-none absolute -inset-[75%]" style={{ opacity: op, background: `repeating-conic-gradient(${tint}66 0deg 5deg, transparent 5deg 20deg)` }} />;
  return (
    <motion.div className={`relative ${tease && !go && !flat ? 'booth-tremble' : ''}`} style={{ width: w, height: w * 1.05 }}
      initial={false} animate={r >= 3 && !instant && go ? { scale: [1, r === 4 ? 1.16 : 1.1, 1] } : { scale: 1 }}
      transition={{ delay: after, duration: 0.55, ease: [0.3, 1.6, 0.5, 1] }}>
      {/* waiting for your tap on a Legendary or Mythical: it already glows in its colour, light leaks out round it */}
      {r >= 3 && calling && !tease && !go && (
        <>
          {!flat && <motion.div className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>{rays(0.55)}</motion.div>}
          <motion.div className={`pointer-events-none absolute -inset-[4px] rounded-[3px] ${r === 4 ? 'booth-holo' : ''}`} style={r === 3 ? { background: 'linear-gradient(135deg, #fff2b8, #c99a2e 30%, #ffe08a 50%, #a8761a 70%, #fff2b8)' } : undefined}
            initial={{ opacity: 0 }} animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
          <motion.div className="pointer-events-none absolute -inset-[6px] rounded-[4px]" animate={{ boxShadow: [`0 0 10px 2px ${tint}88`, `0 0 30px 8px ${tint}`, `0 0 10px 2px ${tint}88`] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
          {!flat && Array.from({ length: 8 }, (_, k) => {
            const ang = (k / 8) * Math.PI * 2 + 0.3;
            return <motion.span key={`q${k}`} className="pointer-events-none absolute left-1/2 top-1/2 h-[4px] w-[4px] rounded-full" style={{ background: k % 2 ? tint : '#fff', boxShadow: `0 0 8px ${tint}`, marginLeft: -2, marginTop: -2 }}
              animate={{ x: [Math.cos(ang) * w * 0.95, Math.cos(ang) * w * 0.55], y: [Math.sin(ang) * w * 0.95, Math.sin(ang) * w * 0.55], opacity: [0, 1, 0] }} transition={{ duration: 1.6, repeat: Infinity, delay: k * 0.2, ease: 'easeIn' }} />;
          })}
        </>
      )}
      {/* the teaser: before a Legendary or Mythical develops, light gathers behind it and it shivers */}
      {r >= 3 && tease && !go && (
        <>
          {!flat && <motion.div className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>{rays(0.9)}</motion.div>}
          <motion.div className="pointer-events-none absolute -inset-[3px] rounded-[3px]" animate={{ boxShadow: [`0 0 4px 0px ${tint}`, `0 0 34px 10px ${tint}`, `0 0 4px 0px ${tint}`] }} transition={{ duration: r === 4 ? 0.5 : 0.7, repeat: Infinity }} />
          {Array.from({ length: flat ? 0 : 12 }, (_, k) => {
            const ang = (k / 12) * Math.PI * 2;
            return <motion.span key={`c${k}`} className="pointer-events-none absolute left-1/2 top-1/2 h-[5px] w-[5px] rounded-full" style={{ background: k % 3 ? tint : '#fff', boxShadow: `0 0 8px ${tint}`, marginLeft: -2.5, marginTop: -2.5 }}
              animate={{ x: [Math.cos(ang) * w * 1.1, 0], y: [Math.sin(ang) * w * 1.1, 0], opacity: [0, 1, 0] }} transition={{ duration: 0.9, repeat: Infinity, delay: (k % 6) * 0.15, ease: 'easeIn' }} />;
          })}
        </>
      )}
      {/* after a Legendary or Mythical: its rays keep turning slowly behind it */}
      {r >= 3 && go && !flat && <motion.div className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={now ?? { delay: after, duration: 0.8 }}>{rays(r === 4 ? 0.7 : 0.5)}</motion.div>}
      {/* the glow behind a Legendary or Mythical */}
      {r >= 3 && <motion.div className="pointer-events-none absolute -inset-[18%] rounded-full" style={{ background: `radial-gradient(closest-side, ${tint}66, transparent 70%)` }} initial={{ opacity: 0 }} animate={{ opacity: go ? [0, 1, 0.55] : 0 }} transition={now ?? { delay: after, duration: 1.4 }} />}
      {/* the holographic edge of a Mythical */}
      {r === 4 && <motion.div className="booth-holo pointer-events-none absolute -inset-[5px] rounded-[4px]" initial={{ opacity: 0 }} animate={{ opacity: go ? 1 : 0 }} transition={now ?? { delay: after, duration: 0.6 }} />}
      {/* gold foil edge */}
      {r === 3 && <motion.div className="pointer-events-none absolute -inset-[4px] rounded-[3px]" style={{ background: 'linear-gradient(135deg, #fff2b8, #c99a2e 30%, #ffe08a 50%, #a8761a 70%, #fff2b8)' }} initial={{ opacity: 0 }} animate={{ opacity: go ? 1 : 0 }} transition={now ?? { delay: after, duration: 0.5 }} />}
      <button type="button" data-booth-photo={r} onClick={(e) => { if (onOpen) { e.stopPropagation(); onOpen(); } }} className="relative block h-full w-full overflow-hidden" style={{ background: '#d8cdb8' }}>
        <motion.div className="absolute inset-0 flex items-center justify-center" style={{ background: BACKDROP[r] }}
          initial={instant ? false : { opacity: 0, filter: 'sepia(1) brightness(1.6) contrast(0.6)' }}
          animate={go ? { opacity: 1, filter: 'sepia(0) brightness(1) contrast(1)' } : { opacity: 0, filter: 'sepia(1) brightness(1.6) contrast(0.6)' }}
          transition={now ?? { duration: dev, delay: at, ease: 'easeOut' }}>
          {p.face(Math.round(w / 2.05))}
        </motion.div>
        {/* a sheen sweeping across, in the rarity's colour */}
        {r >= 1 && !instant && go && (
          <motion.span className="pointer-events-none absolute inset-y-0 w-[45%]" style={{ background: `linear-gradient(100deg, transparent, ${tint}${r >= 3 ? 'cc' : '88'}, transparent)`, mixBlendMode: 'screen' }}
            initial={{ x: '-120%' }} animate={{ x: '260%' }} transition={{ delay: after, duration: r >= 3 ? 0.9 : 0.7, ease: 'easeInOut' }} />
        )}
        {r === 4 && tease && !go && !flat && (
          <>
            <motion.span className="booth-holo pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 0.55 }} transition={{ duration: 2.6, ease: 'easeIn' }} />
            {[[18, 30, -24], [8, 62, 14], [40, 78, -8], [30, 44, 32]].map(([x, y, a], k) => (
              <motion.span key={k} className="pointer-events-none absolute h-[2px] bg-white" style={{ left: `${x}%`, top: `${y}%`, width: '62%', rotate: `${a}deg`, transformOrigin: '0 50%', boxShadow: '0 0 6px #fff, 0 0 14px #ff8fb1' }}
                initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.5 + k * 0.5, duration: 0.25 }} />
            ))}
          </>
        )}
        {/* the paper's own sheen */}
        <span className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.18), transparent 40%)' }} />
      </button>
      {/* shockwaves when a Legendary or Mythical comes through */}
      {r >= 3 && go && !instant && (flat ? [0] : [0, 0.18]).map((dl, k) => (
        <motion.span key={`w${k}`} className="pointer-events-none absolute left-1/2 top-1/2 rounded-full" style={{ width: w, height: w, marginLeft: -w / 2, marginTop: -w / 2, border: `${k ? 2 : 4}px solid ${tint}`, boxShadow: `0 0 18px ${tint}` }}
          initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: [0.4, 2.6], opacity: [1, 0] }} transition={{ delay: at + dl, duration: 0.9, ease: 'easeOut' }} />
      ))}
      {/* stars popping round an Epic and up */}
      {r >= 2 && !instant && go && Array.from({ length: r >= 3 ? 8 : 6 }, (_, k) => {
        const ang = (k / (r >= 3 ? 8 : 6)) * Math.PI * 2 + 0.4;
        return (
          <motion.span key={k} className="pointer-events-none absolute left-1/2 top-1/2 text-[13px] leading-none" style={{ color: tint, textShadow: `0 0 6px ${tint}` }}
            initial={{ x: '-50%', y: '-50%', scale: 0, opacity: 0 }}
            animate={{ x: ['-50%', `calc(-50% + ${Math.cos(ang) * w * 0.62}px)`], y: ['-50%', `calc(-50% + ${Math.sin(ang) * w * 0.66}px)`], scale: [0, 1.2, 0], opacity: [0, 1, 0] }}
            transition={{ delay: after + k * 0.04, duration: 0.9, ease: 'easeOut' }}>✦</motion.span>
        );
      })}
      {/* gold dust (or rose sparks) rising from a Legendary or Mythical */}
      {r >= 3 && !instant && go && !flat && Array.from({ length: r === 4 ? 14 : 9 }, (_, k) => (
        <motion.span key={`d${k}`} className="pointer-events-none absolute rounded-full" style={{ left: `${8 + ((k * 37) % 84)}%`, bottom: '4%', width: 2 + (k % 3), height: 2 + (k % 3), background: k % 3 ? tint : '#ffffff', boxShadow: `0 0 6px ${tint}` }}
          initial={{ y: 0, opacity: 0 }} animate={{ y: -w * (0.7 + (k % 4) * 0.15), opacity: [0, 1, 0] }} transition={{ delay: after + 0.15 + (k % 5) * 0.08, duration: 1.6, ease: 'easeOut' }} />
      ))}
    </motion.div>
  );
}


/** a face of a 3D box, centred on the box's middle */
const face = (style: React.CSSProperties, children: ReactNode, key: string) => (
  <div key={key} className="absolute left-1/2 top-1/2 overflow-hidden" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', ...style }}>{children}</div>
);

/** stickers slapped on a booth that holds something good: gold ones for a Legendary, holographic for a Mythical */
const STICKERS: { c: ReactNode; x: string; y: string; r: number; s: number; tier: 3 | 4; round?: boolean }[] = [
  { c: '★', x: '6%', y: '27%', r: -14, s: 1.1, tier: 3, round: true },
  { c: 'WOW', x: '30%', y: '58%', r: 9, s: 0.9, tier: 3 },
  { c: '♛', x: '34%', y: '82%', r: -8, s: 1, tier: 3, round: true },
  { c: '✦', x: '70%', y: '2%', r: 12, s: 0.8, tier: 3, round: true },
  { c: '♥', x: '10%', y: '80%', r: 16, s: 1, tier: 4, round: true },
  { c: '⚡', x: '38%', y: '30%', r: -10, s: 1, tier: 4, round: true },
  { c: 'OMG', x: '14%', y: '44%', r: -6, s: 0.85, tier: 4 },
  { c: '✿', x: '4%', y: '4%', r: -20, s: 0.8, tier: 4, round: true },
];
function Sticker({ st, tier, w }: { st: (typeof STICKERS)[number]; tier: number; w: number }) {
  const size = Math.round(w * 0.15 * st.s);
  const holo = tier === 4;
  return (
    <span className={`absolute inline-flex items-center justify-center font-['Anton'] leading-none`}
      style={{ left: st.x, top: st.y, minWidth: size, height: size, padding: st.round ? 0 : '0 6px', rotate: `${st.r}deg`, borderRadius: st.round ? 999 : 6, border: '3px solid #fff', fontSize: size * 0.55, color: holo ? '#fff' : '#5a3a00',
        background: holo ? 'conic-gradient(from 30deg, #ff8fb1, #ffd36b, #7fffd4, #7fb8ff, #c79bff, #ff8fb1)' : 'linear-gradient(135deg, #fff2b8, #e0b13e 45%, #ffe08a 60%, #b8861e)', boxShadow: '0 3px 6px rgba(0,0,0,0.45)', textShadow: holo ? '0 1px 2px rgba(0,0,0,0.5)' : 'none' }}>
      {st.c}
    </span>
  );
}

/** The booth's front: marquee, curtain, the coin slot, the lamp and the photo slot (in the flat booth the strips
 *  come out of it here, in 2D). */
function BoothFront({ w, jam, stickers, paid, strips2d = null }: { w: number; jam: boolean; stickers: number; paid: boolean; strips2d?: number[] | null }) {
  const { mh } = boothSize(w);
  const mine = STICKERS.filter((x) => x.tier <= stickers);
  return (
        <div className="relative flex h-full w-full flex-col" style={{ border: `3px solid ${GOLDLINE}`, borderRadius: '22px 22px 4px 4px', background: '#1a0d10' }}>
          <div className="flex flex-col items-center justify-center text-center" style={{ height: mh, background: 'linear-gradient(180deg, #5a0e1c, #320710)', borderBottom: `3px solid ${GOLDLINE}` }}>
            <div className="flex justify-center gap-[6px]"><Bulbs n={11} on={!jam} /></div>
            <div className="my-1 font-['Anton'] uppercase leading-none tracking-[0.25em]" style={{ fontSize: w * 0.12, color: '#ffe3a0', textShadow: '0 0 10px rgba(255,200,90,0.45)' }}>{t('Photos')}</div>
            <div className="flex justify-center gap-[6px]"><Bulbs n={11} on={!jam} /></div>
          </div>
          <div className="relative flex-1 overflow-hidden">
            <div className="absolute inset-y-0 left-0 w-[60%]" style={{ background: `repeating-linear-gradient(90deg, ${RED} 0 14px, #8a0c20 14px 22px, #c41a34 22px 30px)`, boxShadow: 'inset -10px 0 18px rgba(0,0,0,0.45)' }} />
            <div className="absolute inset-y-0 right-0 w-[40%]" style={{ background: 'linear-gradient(180deg, #2a1418, #120709)' }}>
              {/* the coin slot: green once paid */}
              <div className="absolute left-1/2 rounded-full" style={{ top: `${SLOT_COIN * 100}%`, width: 8, height: 26, marginLeft: -4, marginTop: -13, background: '#000', boxShadow: paid ? `inset 0 0 0 2px #3dff8a, 0 0 12px #3dff8a` : `inset 0 0 0 2px ${GOLDLINE}`, transition: 'box-shadow 0.3s' }} />
              <motion.span className="absolute left-1/2 h-3 w-3 rounded-full" style={{ top: `${SLOT_LAMP * 100}%`, marginLeft: -6, background: jam ? '#ff2a3a' : paid ? '#3dff8a' : '#4a0d15', boxShadow: jam || paid ? `0 0 8px ${jam ? '#ff2a3a' : '#3dff8a'}` : 'none' }} animate={jam ? { opacity: [1, 0.2, 1] } : { opacity: 1 }} transition={jam ? { duration: 0.35, repeat: Infinity } : undefined} />
              {/* the photo slot: a dark mouth in a gold bezel */}
              {strips2d && (
                <div className="absolute bottom-0 left-[14%] right-[14%] overflow-hidden" style={{ top: `${SLOT_OUT * 100}%` }}>
                  {strips2d.map((len, k) => (
                    <motion.div key={k} className="absolute left-[22%] right-[22%] top-0 flex flex-col gap-[3px] p-[3px]" style={{ background: `linear-gradient(180deg, rgba(0,0,0,0.4), transparent 14%), ${CREAM}`, boxShadow: '0 4px 8px rgba(0,0,0,0.5)' }}
                      initial={{ y: '-101%' }}
                      animate={{ y: ['-101%', '-74%', '-74%', '-46%', '-46%', '-18%', '-18%', '0%', '0%', '160%'] }}
                      transition={{ delay: 0.5 + k * EJECT, duration: EJECT, times: [0, 0.14, 0.22, 0.36, 0.44, 0.58, 0.66, 0.78, 0.86, 1], ease: 'easeInOut' }}>
                      {Array.from({ length: len }, (_, j) => <span key={j} className="block aspect-[1/1.05] w-full" style={{ background: '#cfc4ae' }} />)}
                    </motion.div>
                  ))}
                </div>
              )}
              <div className="absolute left-[14%] right-[14%]" style={{ top: `${SLOT_OUT * 100}%`, height: 12, zIndex: 2, marginTop: -6, borderRadius: 4, background: 'linear-gradient(180deg, #000 0%, #000 55%, #2b1a10 100%)', boxShadow: `0 0 0 3px ${GOLDLINE}, 0 3px 6px rgba(0,0,0,0.6), inset 0 4px 6px rgba(0,0,0,0.9)` }} />
            </div>
            {jam && [0, 1, 2, 3].map((k) => (
              <motion.span key={k} className="absolute rounded-full" style={{ left: `${58 + k * 8}%`, bottom: '6%', width: 26 + k * 6, height: 26 + k * 6, background: 'radial-gradient(circle, rgba(200,200,210,0.55), transparent 70%)' }}
                initial={{ y: 0, opacity: 0, scale: 0.5 }} animate={{ y: -120 - k * 20, opacity: [0, 0.8, 0], scale: 1.6 }} transition={{ duration: 1.8, delay: 0.4 + k * 0.35, ease: 'easeOut' }} />
            ))}
          </div>
          {mine.map((st, k) => <Sticker key={k} st={st} tier={stickers} w={w} />)}
        </div>
  );
}

/** The booth as a box in 3D: front (marquee, curtain, coin slot, photo slot), back, both sides and the roof. */
function Booth3D({ w, jam, stickers, paid, strips, coin }: { w: number; jam: boolean; stickers: number; paid: boolean; strips: number[] | null; coin: 'off' | 'wait' | 'go' }) {
  const { h, d, mh } = boothSize(w);
  const cAt = panelPoint(w, SLOT_COIN), oAt = panelPoint(w, SLOT_OUT);
  const ws = Math.round(w * 0.17), sq = ws - 6; // a strip's width, and a photo on it
  const side = (shade: number) => `linear-gradient(180deg, rgba(0,0,0,${shade}), rgba(0,0,0,${shade + 0.15})), linear-gradient(180deg, #5a0e1c, #2a060d)`;
  const mine = STICKERS.filter((x) => x.tier <= stickers);
  return (
    <div className="relative" style={{ width: w, height: h, transformStyle: 'preserve-3d' }}>
      {/* front */}
      {face({ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `translateZ(${d / 2}px)` }, <BoothFront w={w} jam={jam} stickers={stickers} paid={paid} />, 'front')}
      {/* back: the maker's plate and vents */}
      {face({ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `rotateY(180deg) translateZ(${d / 2}px)` }, (
        <div className="relative flex h-full w-full flex-col items-center justify-between py-6" style={{ border: `3px solid ${GOLDLINE}`, borderRadius: '22px 22px 4px 4px', background: side(0.25) }}>
          <div className="font-mono text-[11px] uppercase tracking-[0.4em] text-[#f0d9a0]/80">Nightfalls</div>
          <div className="flex flex-col gap-2">{Array.from({ length: 7 }, (_, k) => <span key={k} className="block h-[4px] w-24 rounded-full bg-black/60" />)}</div>
          <div className="font-['Anton'] text-[22px] uppercase tracking-[0.3em] text-[#f0d9a0]/70">{t('Photo')}</div>
          {mine.slice(0, 3).map((st, k) => <Sticker key={k} st={{ ...st, x: ['12%', '60%', '30%'][k], y: ['36%', '62%', '74%'][k] }} tier={stickers} w={w} />)}
        </div>
      ), 'back')}
      {/* the two sides */}
      {[-1, 1].map((sgn) => face({ width: d, height: h, marginLeft: -d / 2, marginTop: -h / 2, transform: `rotateY(${sgn * 90}deg) translateZ(${w / 2}px)` }, (
        <div className="relative flex h-full w-full flex-col items-center justify-center gap-4" style={{ border: `3px solid ${GOLDLINE}`, borderRadius: '18px 18px 4px 4px', background: side(sgn < 0 ? 0.35 : 0.2) }}>
          <div className="rotate-90 whitespace-nowrap font-['Anton'] text-[18px] uppercase tracking-[0.35em] text-[#ffe3a0]/80">{sgn < 0 ? t('4 poses') : '★ ★ ★'}</div>
          {mine.slice(sgn < 0 ? 0 : 2, sgn < 0 ? 2 : 4).map((st, k) => <Sticker key={k} st={{ ...st, x: '18%', y: k ? '70%' : '14%' }} tier={stickers} w={w} />)}
        </div>
      ), `s${sgn}`))}
      {/* the roof */}
      {face({ width: w, height: d, marginLeft: -w / 2, marginTop: -d / 2, transform: `rotateX(90deg) translateZ(${h / 2}px)` }, <div className="h-full w-full" style={{ background: '#3a0812', border: `3px solid ${GOLDLINE}` }} />, 'roof')}
      {/* the strips: each one comes out of the photo slot, curling out towards you, step by step, then drops */}
      {strips && strips.map((len, k) => {
        const H = Math.round(len * sq * 1.05 + (len - 1) * 3 + 6);
        return (
          <motion.div key={`strip${k}`} className="absolute left-1/2 top-1/2 overflow-hidden" style={{ width: ws, marginLeft: oAt.x - ws / 2, marginTop: oAt.y, transformOrigin: '50% 0%', willChange: 'transform, height' }}
            initial={{ height: 0, z: d / 2 + 2, rotateX: 10, y: 0, opacity: 1 }}
            animate={{ height: [0, H * 0.28, H * 0.28, H * 0.55, H * 0.55, H * 0.8, H * 0.8, H, H, H], rotateX: [10, 12, 12, 15, 15, 18, 18, 22, 22, 70], y: [0, 0, 0, 0, 0, 0, 0, 0, 0, 90], opacity: [1, 1, 1, 1, 1, 1, 1, 1, 1, 0] }}
            transition={{ delay: 0.5 + k * EJECT, duration: EJECT, times: [0, 0.14, 0.22, 0.36, 0.44, 0.58, 0.66, 0.78, 0.86, 1], ease: 'easeInOut' }}>
            {/* anchored at its bottom, so its far end comes out of the slot first */}
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-[3px] p-[3px]" style={{ height: H, background: `linear-gradient(180deg, rgba(0,0,0,0.35), transparent 18%), ${CREAM}` }}>
              {Array.from({ length: len }, (_, j) => <span key={j} className="block w-full" style={{ height: sq * 1.05, background: '#cfc4ae' }} />)}
            </div>
          </motion.div>
        );
      })}
      {/* the coin: a real disc with an edge; it waits in front of the slot, then turns edge-on and goes in */}
      {coin !== 'off' && (
        <motion.div data-booth-coin className="absolute left-1/2 top-1/2" style={{ width: COIN, height: COIN, marginLeft: -COIN / 2, marginTop: -COIN / 2, transformStyle: 'preserve-3d' }}
          initial={{ x: cAt.x, y: cAt.y + 14, z: d / 2 + 120, rotateY: 0, opacity: 0 }}
          animate={coin === 'go'
            ? { x: cAt.x, y: [cAt.y + 14, cAt.y + 6, cAt.y, cAt.y], z: [d / 2 + 120, d / 2 + 46, d / 2 + 14, d / 2 - 30], rotateY: [0, 60, 90, 90], opacity: [1, 1, 1, 0] }
            : { x: cAt.x, y: [cAt.y + 14, cAt.y + 8, cAt.y + 14], z: d / 2 + 120, rotateY: [0, 25, 0], opacity: 1 }}
          transition={coin === 'go' ? { duration: 1.1, times: [0, 0.5, 0.75, 1], ease: 'easeInOut' } : { y: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }, rotateY: { duration: 3, repeat: Infinity, ease: 'easeInOut' }, opacity: { delay: 0.6, duration: 0.4 } }}>
          {[-2, -1, 0, 1, 2].map((zz) => (
            <div key={zz} className="absolute inset-0 flex items-center justify-center rounded-full font-['Anton'] leading-none" style={{ transform: `translateZ(${zz}px)${zz < 0 ? ' rotateY(180deg)' : ''}`, fontSize: COIN * 0.5, color: '#7a5200',
              background: Math.abs(zz) === 2 ? 'radial-gradient(circle at 35% 30%, #fff6c8, #f2c443 45%, #b8861e 80%)' : '#a8761a',
              boxShadow: Math.abs(zz) === 2 ? 'inset 0 0 0 2px #d9a72e, inset 0 0 0 3px #fff1b0' : 'none' }}>{Math.abs(zz) === 2 ? 'N' : ''}</div>
          ))}
        </motion.div>
      )}
      {/* its shadow on the floor */}
      <div className="absolute left-1/2 top-1/2" style={{ width: w * 1.3, height: d * 1.1, marginLeft: -w * 0.65, marginTop: -d * 0.55, transform: `rotateX(90deg) translateZ(${-h / 2 - 2}px)`, background: 'radial-gradient(closest-side, rgba(0,0,0,0.7), transparent)' }} />
    </div>
  );
}
/** where things sit on the booth's front panel (fractions of the panel below the marquee) */
const EJECT = 2.1; // s per strip coming out
const COIN = 22; // the coin's size on the booth (the slot is 26 tall)
const SLOT_COIN = 0.2, SLOT_LAMP = 0.32, SLOT_OUT = 0.42;
const boothSize = (w: number) => ({ h: Math.round(w * 1.5), d: Math.round(w * 0.62), mh: Math.round(w * 0.34) });
/** a point on the right-hand panel, from the booth's middle */
const panelPoint = (w: number, frac: number) => { const { h, mh } = boothSize(w); return { x: w * 0.3, y: -h / 2 + mh + (h - mh) * frac }; };

const LEATHER = 'repeating-linear-gradient(45deg, #1d1d22 0 3px, #24242a 3px 6px)';
const CHROME = 'linear-gradient(180deg, #e8e8ec, #9a9aa3 50%, #d4d4da)';
/** the camera's front plate (with `lens`: the lens drawn on too, for the flat camera) */
function CameraFront({ w, flash, lens }: { w: number; flash: boolean; lens?: boolean }) {
  const h = Math.round(w * 0.62), r = Math.round(h * 0.36);
  const leather = LEATHER, chrome = CHROME;
  return (
        <div className="relative h-full w-full" style={{ background: leather, borderRadius: 10, boxShadow: 'inset 0 0 0 2px #3a3a42' }}>
          <div className="absolute inset-x-0 top-0" style={{ height: h * 0.2, background: chrome, borderRadius: '10px 10px 0 0' }} />
          <div className="absolute rounded-[3px]" style={{ right: w * 0.07, top: h * 0.04, width: w * 0.2, height: h * 0.12, background: flash ? '#fff' : 'linear-gradient(180deg, #fffbe8, #cfc7a8)', boxShadow: flash ? '0 0 40px 18px #fff' : 'inset 0 0 0 2px #777' }} />
          <div className="absolute font-mono uppercase tracking-[0.3em]" style={{ left: w * 0.07, top: h * 0.05, fontSize: h * 0.075, color: '#2a2a30' }}>Nightfalls</div>
          <motion.span className="absolute rounded-full" style={{ left: w * 0.08, bottom: h * 0.1, width: 8, height: 8, background: '#ff2a3a', boxShadow: '0 0 8px #ff2a3a' }} animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1, repeat: Infinity }} />
          {/* the flat camera has its lens drawn on */}
          {lens && <div className="absolute left-1/2 top-1/2 rounded-full" style={{ width: r * 2, height: r * 2, marginLeft: -r, marginTop: -r + h * 0.06, background: 'radial-gradient(circle at 38% 32%, #b7c8ff 0 6%, #3b4c78 14%, #0b0f1c 55%, #000 70%)', boxShadow: `0 0 0 ${Math.round(r * 0.14)}px #121216, 0 0 0 ${Math.round(r * 0.22)}px #8a8a92, 0 0 0 ${Math.round(r * 0.3)}px #2b2c33, 0 8px 18px rgba(0,0,0,0.6)` }} />}
        </div>
  );
}

/** An old camera in 3D: a leather box with a lens barrel (rings stacked out from the front) and a flash. */
function Camera3D({ w, flash }: { w: number; flash: boolean }) {
  const h = Math.round(w * 0.62), d = Math.round(w * 0.42), r = Math.round(h * 0.36);
  const leather = 'repeating-linear-gradient(45deg, #1d1d22 0 3px, #24242a 3px 6px)';
  const chrome = 'linear-gradient(180deg, #e8e8ec, #9a9aa3 50%, #d4d4da)';
  return (
    <div className="relative" style={{ width: w, height: h, transformStyle: 'preserve-3d' }}>
      {/* front: chrome top band, leather, the flash window */}
      {face({ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `translateZ(${d / 2}px)`, borderRadius: 10 }, <CameraFront w={w} flash={flash} />, 'front')}
      {/* back: the little screen */}
      {face({ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `rotateY(180deg) translateZ(${d / 2}px)`, borderRadius: 10 }, (
        <div className="flex h-full w-full items-center justify-center" style={{ background: leather, borderRadius: 10 }}>
          <div className="flex items-center justify-center rounded-[6px]" style={{ width: w * 0.55, height: h * 0.55, background: 'linear-gradient(135deg, #2b3a55, #0d1220)', boxShadow: 'inset 0 0 0 3px #444' }}><span className="font-mono text-[12px] text-[#9fd0ff]">● REC</span></div>
        </div>
      ), 'back')}
      {[-1, 1].map((sgn) => face({ width: d, height: h, marginLeft: -d / 2, marginTop: -h / 2, transform: `rotateY(${sgn * 90}deg) translateZ(${w / 2}px)` }, (
        <div className="h-full w-full" style={{ background: `linear-gradient(90deg, rgba(0,0,0,0.35), transparent), ${leather}`, boxShadow: 'inset 0 0 0 2px #3a3a42' }} />
      ), `s${sgn}`))}
      {/* top: chrome, with the shutter button */}
      {face({ width: w, height: d, marginLeft: -w / 2, marginTop: -d / 2, transform: `rotateX(90deg) translateZ(${h / 2}px)` }, (
        <div className="relative h-full w-full" style={{ background: chrome }}>
          <span className="absolute rounded-full" style={{ right: w * 0.12, top: '30%', width: d * 0.36, height: d * 0.36, background: 'radial-gradient(circle at 35% 30%, #ff6b6b, #a3121e)', boxShadow: '0 0 0 3px #888' }} />
        </div>
      ), 'top')}
      {face({ width: w, height: d, marginLeft: -w / 2, marginTop: -d / 2, transform: `rotateX(-90deg) translateZ(${h / 2}px)` }, <div className="h-full w-full bg-[#141417]" />, 'bottom')}
      {/* the lens barrel: rings stacked out from the front, the glass at the end */}
      {Array.from({ length: 8 }, (_, k) => {
        const rr = r * (1.08 - k * 0.035);
        const last = k === 7;
        return (
          <div key={`l${k}`} className="absolute left-1/2 top-1/2 rounded-full" style={{ width: rr * 2, height: rr * 2, marginLeft: -rr, marginTop: -rr + h * 0.06, transform: `translateZ(${d / 2 + 2 + k * 7}px)`,
            background: last ? 'radial-gradient(circle at 38% 32%, #b7c8ff 0 6%, #3b4c78 14%, #0b0f1c 55%, #000 70%)' : k % 2 ? '#2b2c33' : chrome,
            boxShadow: last ? `0 0 0 ${Math.round(r * 0.12)}px #121216, 0 0 0 ${Math.round(r * 0.16)}px #8a8a92` : 'none' }} />
        );
      })}
    </div>
  );
}

/** The doors in front of it all: they swing open onto the booth. */
function Doors({ open, flat }: { open: boolean; flat?: boolean }) {
  const door = (side: 'l' | 'r') => (
    <motion.div className="absolute inset-y-0 w-1/2" style={{ [side === 'l' ? 'left' : 'right']: 0, transformOrigin: side === 'l' ? '0% 50%' : '100% 50%', background: 'linear-gradient(90deg, #3b2216, #5a3520 40%, #3b2216)', boxShadow: 'inset 0 0 0 6px #241208, inset 0 0 40px rgba(0,0,0,0.6)', backfaceVisibility: 'hidden' } as React.CSSProperties}
      initial={false} animate={flat ? { x: open ? (side === 'l' ? '-102%' : '102%') : '0%' } : { rotateY: open ? (side === 'l' ? -108 : 108) : 0 }} transition={{ duration: flat ? 0.9 : 1.3, ease: [0.55, 0, 0.25, 1] }}>
      {/* panels and a round window with warm light */}
      <div className="absolute inset-x-[16%] top-[8%] h-[22%] rounded-full" style={{ background: 'radial-gradient(circle, #ffd59a, #b86a2a 60%, #4a2410)', boxShadow: 'inset 0 0 0 6px #241208, 0 0 0 3px #c9a24a' }} />
      <div className="absolute inset-x-[16%] top-[38%] h-[22%] rounded-[6px]" style={{ boxShadow: 'inset 0 0 0 4px #241208, inset 0 0 18px rgba(0,0,0,0.5)' }} />
      <div className="absolute inset-x-[16%] top-[66%] h-[24%] rounded-[6px]" style={{ boxShadow: 'inset 0 0 0 4px #241208, inset 0 0 18px rgba(0,0,0,0.5)' }} />
      <div className="absolute top-1/2 h-16 w-3 rounded-full" style={{ [side === 'l' ? 'right' : 'left']: 14, background: 'linear-gradient(180deg, #fff2b8, #c9a24a, #7a5a1a)' } as React.CSSProperties} />
    </motion.div>
  );
  return (
    <div className="absolute inset-0" style={{ perspective: 900 }}>
      {/* light through the gap, then flooding in */}
      <motion.div className="absolute inset-y-0 left-1/2 -translate-x-1/2" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,214,150,0.55), transparent)' }} initial={{ width: 6, opacity: 0.8 }} animate={open ? { width: '100%', opacity: 0 } : { width: 6, opacity: 0.8 }} transition={{ duration: 1.3 }} />
      {door('l')}{door('r')}
      <motion.div className="pointer-events-none absolute inset-x-0 top-[5%] text-center font-['Anton'] text-[clamp(22px,7vw,34px)] uppercase tracking-[0.3em] text-[#ffe3a0]" style={{ textShadow: '0 0 14px rgba(255,190,90,0.7)' }} animate={{ opacity: open ? 0 : 1 }} transition={{ duration: 0.4 }}>{t('Photo Booth')}</motion.div>
    </div>
  );
}

/** `flat`: the light version for the battery saver's High and Max: the same steps, all in 2D (no turning box, a flat
 *  camera, the strips sliding out flat), and quieter reveals. It still moves: the Max saver's "nothing moves"
 *  is lifted while it plays. */
export function PhotoBooth(props: { photos: BoothPhoto[]; onDone: () => void; flat?: boolean }) {
  // High and Max also turn on Reduce motion, which would make every move jump to its end: the flat booth keeps them
  return props.flat ? <MotionConfig reducedMotion="never"><Booth {...props} /></MotionConfig> : <Booth {...props} />;
}
function Booth({ photos, onDone, flat = false }: { photos: BoothPhoto[]; onDone: () => void; flat?: boolean }) {
  useEffect(() => {
    if (!flat) return;
    const was = MotionGlobalConfig.skipAnimations;
    MotionGlobalConfig.skipAnimations = false;
    return () => { MotionGlobalConfig.skipAnimations = was; };
  }, [flat]);
  const n = photos.length;
  const single = n === 1;
  const best = Math.max(...photos.map((p) => p.rank));
  const hasMythic = photos.some((p) => p.mythic);
  const [phase, setPhase] = useState<Phase>('door');
  const [doorOpen, setDoorOpen] = useState(false);
  const [paid, setPaid] = useState(false);
  const [coinGo, setCoinGo] = useState(false);
  const [count, setCount] = useState(3);
  const [flash, setFlash] = useState(false);
  const [focus, setFocus] = useState(-1); // the photo the camera is on (-1: the strips coming out; n: all of them)
  const [instant, setInstant] = useState(false);
  const [big, setBig] = useState<BoothPhoto | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const boothW = Math.min(280, vw * 0.62, vh * 0.368);
  const camW = Math.min(300, vw * 0.7);
  const stickers = best >= 3 ? best : 0;

  /* ------------------------------------------------ the strips, laid out in a "world" the camera moves over */
  const CELL = 150, LABEL = 24, GAPY = 10, PAD = 10, GAPX = 54, TOP = 50;
  const stripW = CELL + PAD * 2;
  const rowH = CELL * 1.05 + LABEL + GAPY;
  // strips lie on the table a little crooked and not quite level, like real ones tossed down
  const TILTS = [-4, 3, -2.5, 4, -3.5, 2];
  const DROP = [0, 34, 12, 40, 6, 28];
  /** n photos dealt into strips as even as they go (10 → 4·3·3), the length that shows them biggest */
  const layout = useMemo(() => {
    const deal = (len: number) => {
      const k = Math.ceil(n / len), out: number[][] = [];
      let i = 0;
      for (let s = 0; s < k; s++) { const m = Math.ceil((n - i) / (k - s)); out.push(Array.from({ length: m }, (_, j) => i + j)); i += m; }
      return out;
    };
    let bestL: { strips: number[][]; w: number; h: number; fit: number } | null = null;
    for (const len of [Math.min(5, n)]) {
      const st = deal(len);
      const w = st.length * stripW + (st.length - 1) * GAPX + 60;
      const h = TOP + Math.max(...st.map((x, s) => x.length * rowH + DROP[s % DROP.length])) + PAD + 70;
      const f = Math.min((vw * 0.94) / w, (vh - 170) / h, single ? 1.7 : 1.6);
      if (!bestL || f > bestL.fit * 1.08) bestL = { strips: st, w, h, fit: f };
    }
    return bestL!;
  }, [n, vw, vh]);
  const strips = layout.strips;
  const where = useMemo(() => { const m: { s: number; k: number }[] = []; strips.forEach((st, s) => st.forEach((i, k) => { m[i] = { s, k }; })); return m; }, [strips]);
  const stripX = (s: number) => 30 + s * (stripW + GAPX);
  // the centre of photo i in world coordinates (each strip is tilted round its top-left corner)
  const centre = (i: number) => {
    const { s, k } = where[i];
    const dx = PAD + CELL / 2, dy = PAD + k * rowH + (CELL * 1.05) / 2;
    const a = (TILTS[s % TILTS.length] * Math.PI) / 180;
    return { x: stripX(s) + dx * Math.cos(a) - dy * Math.sin(a), y: TOP + DROP[s % DROP.length] + dx * Math.sin(a) + dy * Math.cos(a) };
  };
  const worldW = layout.w, worldH = layout.h, fit = layout.fit;
  const close = Math.min(3.2, (Math.min(vw, vh * 0.7) * 0.66) / CELL); // a photo about two-thirds of the screen wide
  const cam = focus >= 0 && focus < n
    ? (() => { const c = centre(focus); const z = close * (photos[focus].rank === 4 ? 1.18 : 1); return { x: vw / 2 - c.x * z, y: vh * 0.46 - c.y * z, scale: z }; })()
    : { x: (vw - worldW * fit) / 2, y: Math.max(56, (vh - 110 - worldH * fit) / 2), scale: fit };

  // how many photos have been developed: one per tap, the camera on each in turn
  const [shown, setShown] = useState(0);
  const readyAt = useRef(0); // a tap too soon after the last one is ignored, so one tap never skips two photos
  /** develop photo i (the camera is already on it, or on its way: `delay` ms) */
  const [tease, setTease] = useState(-1);
  const develop = (i: number, delay: number) => {
    const p = photos[i];
    if (p.rank >= 3) {
      // the teaser: it holds back, light gathers, a heartbeat that quickens, then it comes through
      const T = p.rank === 4 ? 2900 : 1900;
      later(delay, () => setTease(i));
      (p.rank === 4 ? [0, 0.32, 0.56, 0.74, 0.88] : [0, 0.4, 0.72]).forEach((q, k) => later(delay + q * T, () => sfx.wishStep(k)));
      later(delay + 200, () => sfx.hum());
      later(delay + T, () => { setTease(-1); setShown(i + 1); });
      later(delay + T + 450, () => sfx.wishItem(p.rank));
      if (p.rank === 4) later(delay + T + 150, () => { sfx.wishMerge(); later(900, () => sfx.wishFanfare(4)); });
      else later(delay + T + 900, () => sfx.wishFanfare(3));
      readyAt.current = Date.now() + delay + T + (p.rank === 4 ? 1800 : 1200);
      return;
    }
    later(delay, () => setShown(i + 1));
    later(delay + 550, () => (p.rank >= 1 ? sfx.wishItem(p.rank) : sfx.paper()));
    if (p.rank === 4) later(delay + 400, () => { sfx.wishMerge(); later(900, () => sfx.wishFanfare(4)); });
    readyAt.current = Date.now() + delay + [350, 450, 650, 1000, 1500][p.rank];
  };
  const overview = () => { setFocus(n); setShown(n); setPhase('done'); best >= 3 ? sfx.wishFanfare(best) : sfx.success(); };
  /* The tour runs by itself, photo by photo, in the order they were pulled. Only a Legendary or a Mythical stops it:
   * the camera waits on it for your tap, its teaser and reveal play, then the tour carries on. */
  const [waitTap, setWaitTap] = useState(-1);
  const STAY = [900, 1000, 1250];
  const visit = (i: number) => {
    if (i >= n) { later(500, overview); return; }
    setFocus(i);
    if (photos[i].rank >= 3) { later(450, () => setWaitTap(i)); return; }
    develop(i, 450);
    later(450 + STAY[photos[i].rank], () => visit(i + 1));
  };

  /* ------------------------------------------------ the clock */
  const afterShot = (): Phase => (hasMythic ? 'jam' : 'eject');
  useEffect(() => {
    clear();
    if (phase === 'door') {
      later(500, () => { setDoorOpen(true); sfx.unlock(); later(250, () => sfx.whoosh()); });
      later(flat ? 1100 : 1500, () => setPhase('turn'));
    }
    if (phase === 'turn') { sfx.whoosh(); later(flat ? 1100 : 2500, () => setPhase('coin')); }
    if (phase === 'coin') {
      // the camera moves in on the slot, a coin spins in and drops: the slot lights up green
      // the camera moves in on the slot; the coin waits in front of it for your tap
    }
    if (phase === 'shoot') {
      // the camera turns round to face you, then 3·2·1, one flash, one heavy clack
      setCount(0); setFlash(false);
      sfx.whoosh();
      const t0 = flat ? 800 : 1900;
      [3, 2, 1].forEach((c, k) => later(t0 + 600 * k, () => { setCount(c); sfx.tick(); }));
      later(t0 + 1800, () => { setFlash(true); sfx.bigShutter(); });
      later(t0 + 2900, () => setPhase(afterShot()));
    }
    if (phase === 'jam') {
      sfx.glitch(); later(500, () => sfx.buzz()); later(1500, () => sfx.glitch());
      later(2700, () => setPhase('eject'));
    }
    if (phase === 'eject') {
      // the strips slide out of the photo slot, one after another
      strips.forEach((_, k) => { [0, 0.3, 0.6, 0.9].forEach((q) => later((0.5 + k * EJECT + q * EJECT * 0.85) * 1000, () => sfx.tape())); later((0.5 + (k + 0.9) * EJECT) * 1000, () => sfx.paper()); });
      later((0.5 + strips.length * EJECT) * 1000 + 150, () => setPhase('print'));
    }
    if (phase === 'print') {
      // the strips lie on the table, then the camera starts its tour
      setFocus(-1); setShown(0); setWaitTap(-1);
      sfx.paper();
      strips.forEach((_, k) => later(450 + k * 250, () => sfx.paper()));
      later(1500, () => visit(0));
    }
  }, [phase]);

  const insertCoin = () => {
    setCoinGo(true); sfx.whoosh();
    later(950, () => { sfx.coin(); setPaid(true); });
    later(1100, () => sfx.chip());
    later(1900, () => setPhase('shoot'));
  };
  /** a tap moves the show on; on the strips, every tap develops one photo */
  const advance = () => {
    if (big) return;
    if (phase === 'door' || phase === 'turn') { setDoorOpen(true); setPhase('coin'); return; }
    if (phase === 'coin') { if (!coinGo) insertCoin(); return; }
    if (phase === 'shoot') { setFlash(false); setPhase(afterShot()); return; }
    if (phase === 'jam') { setPhase('eject'); return; }
    if (phase === 'eject') { setPhase('print'); return; }
    if (phase === 'print') {
      // the tap a Legendary or Mythical waits for: its teaser and reveal, then the tour goes on by itself
      if (waitTap < 0 || waitTap !== focus) return;
      const i = waitTap;
      setWaitTap(-1);
      develop(i, 0);
      later(Math.max(0, readyAt.current - Date.now()) + 600, () => visit(i + 1));
    }
  };

  const outside = phase === 'door' || phase === 'turn' || phase === 'coin' || phase === 'jam' || phase === 'eject';
  const coinAt = panelPoint(boothW, SLOT_COIN), outAt = panelPoint(boothW, SLOT_OUT);
  const ZC = 2.4, ZO = 1.7;
  const boothH = boothSize(boothW).h;
  const pivot = phase === 'coin' ? { ...coinAt, z: boothSize(boothW).d / 2 } : phase === 'eject' ? { ...outAt, z: boothSize(boothW).d / 2 } : { x: 0, y: 0, z: 0 };
  const onFocus = focus >= 0 && focus < n ? photos[focus] : null;
  return (
    <div data-photo-booth className="absolute inset-0 overflow-hidden" style={{ background: 'radial-gradient(70% 50% at 50% 35%, #2a1418, #0a0506 75%)' }} onClick={advance}>
      {/* the booth, in 3D: it turns round to face you; stepping in, the camera moves through the curtain */}
      <AnimatePresence>
        {outside && (
          <motion.div key="booth" className="absolute inset-0 flex items-center justify-center" style={{ perspective: 1100 }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
            {flat ? (
              <>
                {/* the flat booth: it comes up, then the camera moves in on the coin slot, later on the photo slot */}
                <motion.div style={{ willChange: 'transform' }}
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={phase === 'door' ? { opacity: 0, scale: 0.9, y: 20, x: 0 }
                    : phase === 'coin' ? { opacity: 1, x: -coinAt.x * ZC, y: -coinAt.y * ZC, scale: ZC }
                    : phase === 'eject' ? { opacity: 1, x: -outAt.x * ZO, y: -(outAt.y + boothW * 0.3) * ZO, scale: ZO }
                    : phase === 'jam' ? { opacity: 1, y: 0, scale: 1, x: [0, -6, 7, -5, 6, -3, 0] }
                    : { opacity: 1, x: 0, y: 0, scale: 1 }}
                  transition={phase === 'coin' || phase === 'eject' ? { duration: 0.8, ease: [0.45, 0, 0.25, 1] } : phase === 'jam' ? { x: { duration: 0.6, repeat: 3 } } : { duration: 0.6, ease: 'easeOut' }}>
                  <div style={{ width: boothW, height: boothH, boxShadow: '0 30px 60px -20px #000', borderRadius: '22px 22px 4px 4px' }}>
                    <BoothFront w={boothW} jam={phase === 'jam'} stickers={stickers} paid={paid} strips2d={phase === 'eject' ? strips.map((st) => st.length) : null} />
                  </div>
                </motion.div>
                {/* the coin waits under the slot, then goes up and in, turning thin as it does */}
                {phase === 'coin' && (
                  <motion.div data-booth-coin className="absolute left-1/2 top-1/2 flex items-center justify-center rounded-full font-['Anton'] text-[22px] text-[#7a5200]"
                    style={{ width: 50, height: 50, marginLeft: -25, marginTop: -25, background: 'radial-gradient(circle at 35% 30%, #fff6c8, #f2c443 45%, #b8861e 80%)', boxShadow: 'inset 0 0 0 4px #d9a72e, inset 0 0 0 6px #fff1b0, 0 6px 14px rgba(0,0,0,0.5)' }}
                    initial={{ y: vh * 0.3, opacity: 0, scaleX: 1 }}
                    animate={coinGo ? { y: [vh * 0.3, 0, -4], scaleX: [1, 0.25, 0.12], opacity: [1, 1, 0] } : { y: vh * 0.3, opacity: 1, scaleX: 1 }}
                    transition={coinGo ? { duration: 0.9, times: [0, 0.75, 1], ease: 'easeInOut' } : { delay: 0.6, duration: 0.4 }}>N</motion.div>
                )}
              </>
            ) : (
              <motion.div style={{ transformStyle: 'preserve-3d', transformOrigin: `${boothW / 2 + pivot.x}px ${boothH / 2 + pivot.y}px ${pivot.z}px`, willChange: 'transform' }}
              initial={phase === 'door' ? { rotateY: 200, rotateX: -10, y: 30, scale: 0.85 } : false}
              animate={phase === 'door' ? { rotateY: 200, rotateX: -10, x: 0, y: 30, scale: 0.85 }
                : phase === 'coin' ? { rotateY: -24, rotateX: -8, x: -coinAt.x, y: -coinAt.y - vh * 0.04, scale: ZC }
                : phase === 'eject' ? { rotateY: -24, rotateX: -10, x: -outAt.x, y: -outAt.y - vh * 0.2, scale: ZO }
                : phase === 'jam' ? { rotateY: 0, rotateX: -4, y: 0, scale: 1, x: [0, -6, 7, -5, 6, -3, 0] }
                : { rotateY: 0, rotateX: -6, x: 0, y: 0, scale: 1 }}
              transition={phase === 'turn' ? { duration: 2.3, ease: [0.25, 0.1, 0.1, 1] } : phase === 'coin' || phase === 'eject' ? { duration: 0.9, ease: [0.45, 0, 0.25, 1] } : phase === 'jam' ? { x: { duration: 0.6, repeat: 3 } } : { duration: 0.5 }}>
              <Booth3D w={boothW} jam={phase === 'jam'} stickers={stickers} paid={paid} strips={phase === 'eject' ? strips.map((st) => st.length) : null} coin={phase !== 'coin' ? 'off' : coinGo ? 'go' : 'wait'} />
            </motion.div>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-[9%] text-center text-[13px] uppercase tracking-[0.3em] text-white/75">
              {phase === 'jam' ? t('The machine is stuck…') : phase === 'coin' ? (paid ? t('Paid ✓') : coinGo ? '' : t('Tap the coin to pay')) : phase === 'eject' ? t('Printing…') : ''}
            </div>
            {phase === 'door' && <Doors open={doorOpen} flat={flat} />}
          </motion.div>
        )}
      </AnimatePresence>

      {/* the camera turns round in 3D to face you: 3·2·1, then one flash */}
      {phase === 'shoot' && (
        <motion.div className="absolute inset-0 flex flex-col items-center justify-center" style={{ perspective: 900 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="mb-8 h-16 font-['Anton'] text-[56px] leading-none text-white">
            {count > 0 && !flash && <motion.div key={count} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{count}</motion.div>}
          </div>
          {flat ? (
            <motion.div style={{ width: camW, height: Math.round(camW * 0.62), borderRadius: 10, boxShadow: '0 24px 50px -16px #000' }} initial={{ y: 60, opacity: 0 }} animate={flash ? { y: 0, opacity: 1, scale: [1, 0.96, 1] } : { y: 0, opacity: 1, scale: 1 }} transition={flash ? { duration: 0.3 } : { duration: 0.7, ease: 'easeOut' }}>
              <CameraFront w={camW} flash={flash} lens />
            </motion.div>
          ) : (
          <motion.div style={{ transformStyle: 'preserve-3d' }}
            initial={{ rotateY: -230, rotateX: 25, scale: 0.7, y: 40 }}
            animate={flash ? { rotateY: 0, rotateX: -6, scale: [1, 0.95, 1], y: 0 } : { rotateY: 0, rotateX: -6, scale: 1, y: 0 }}
            transition={flash ? { duration: 0.3 } : { duration: 1.8, ease: [0.3, 0.1, 0.15, 1] }}>
            <Camera3D w={camW} flash={flash} />
          </motion.div>
          )}
          <div className="mt-10 font-mono text-[13px] uppercase tracking-[0.3em] text-white/70">{flash ? `📸 × ${n}` : count > 0 ? t('Smile!') : ''}</div>
        </motion.div>
      )}
      {/* the one flash: quick to come, slow to fade, warm if something good is coming */}
      <AnimatePresence>
        {flash && phase === 'shoot' && (
          <motion.div key="flash" className="pointer-events-none absolute inset-0" style={{ background: best >= 4 ? '#ffe4ea' : best === 3 ? '#fff3d6' : '#ffffff' }} initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
        )}
      </AnimatePresence>

      {/* the strips, close up: the camera tours them photo by photo, then pulls back */}
      {(phase === 'print' || phase === 'done') && (
        <motion.div className="absolute left-0 top-0" style={{ width: worldW, height: worldH, transformOrigin: '0 0', willChange: 'transform' }}
          initial={{ x: cam.x, y: cam.y, scale: cam.scale, opacity: 1 }}
          animate={{ x: cam.x, y: cam.y, scale: cam.scale, opacity: 1 }}
          transition={instant ? { duration: 0.5 } : { duration: focus === n ? 0.9 : 0.55, ease: [0.45, 0, 0.25, 1] }}>
          {strips.map((st, s) => (
            <motion.div key={s} data-booth-strip className="absolute flex flex-col p-[10px]" style={{ left: stripX(s), top: TOP + DROP[s % DROP.length], width: stripW, gap: GAPY, background: CREAM, boxShadow: '0 22px 40px -16px #000, 0 2px 0 rgba(0,0,0,0.25)', transformOrigin: '0 0', rotate: TILTS[s % TILTS.length] }}
              initial={{ y: -(worldH + 300) }} animate={{ y: 0 }} transition={{ delay: s * 0.25, type: 'spring', stiffness: 90, damping: 16, mass: 0.9 }}>
              {st.map((i) => (
                <div key={photos[i].key} className="flex flex-col items-center">
                  <Photo p={photos[i]} w={CELL} flat={flat} calling={waitTap === i} tease={tease === i} wait={shown <= i} at={shown === i + 1 && focus === i ? 0.05 : 0} instant={instant} onOpen={phase === 'done' ? () => { sfx.select(); setBig(photos[i]); } : undefined} />
                  <div className="w-full truncate pt-1 text-center text-[13px] font-semibold leading-tight text-[#2a1a10]" style={{ height: LABEL - 4 }}>{shown > i || phase === 'done' ? photos[i].name : '· · ·'}</div>
                </div>
              ))}
            </motion.div>
          ))}
        </motion.div>
      )}
      {/* on a Legendary or Mythical the room goes dark round it */}
      <AnimatePresence>
        {phase === 'print' && onFocus && onFocus.rank >= 3 && (tease === focus || shown > focus) && (() => {
          const P = CELL * close * (onFocus.rank === 4 ? 1.18 : 1);
          return <motion.div key="dark" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 46%, transparent ${P * 0.7}px, rgba(0,0,0,0.9) ${P * 1.5}px)` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} />;
        })()}
      </AnimatePresence>
      <AnimatePresence>
        {phase === 'print' && onFocus && tease === focus && (
          <motion.div key={`tease-${focus}`} className="pointer-events-none absolute inset-x-0 bottom-[max(40px,env(safe-area-inset-bottom))] text-center font-serif text-[clamp(1rem,4.5vw,1.4rem)] italic tracking-[0.06em]" style={{ color: onFocus.color, textShadow: `0 0 14px ${onFocus.color}` }}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: [0, 1, 0.6, 1], y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }}>
            {onFocus.rank === 4 ? t('This one feels… different.') : t('Something shiny is developing…')}
          </motion.div>
        )}
      </AnimatePresence>
      {phase === 'print' && onFocus && onFocus.rank >= 3 && shown > focus && (
        <motion.div key={`flash-${focus}`} className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 46%, #fff, ${onFocus.rank === 4 ? '#ffc2d4' : '#ffe2a0'} 45%, transparent 80%)` }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.75, 0] }} transition={{ duration: 0.8, ease: 'easeOut' }} />
      )}
      {/* while the camera is on a Legendary or a Mythical: its name, big */}
      <AnimatePresence>
        {phase === 'print' && onFocus && onFocus.rank >= 3 && shown > focus && (
          <motion.div key={`name-${focus}`} className="pointer-events-none absolute inset-x-0 bottom-0 pb-[max(28px,env(safe-area-inset-bottom))] pt-16 text-center" style={{ background: 'linear-gradient(transparent, rgba(5,2,3,0.92) 45%)' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.9 }}>
            {onFocus.rank === 4 && <div className="font-serif text-[clamp(1rem,4.5vw,1.5rem)] italic tracking-[0.08em] text-[#ffd0d8]">{t('The Absolute Mythical.')}</div>}
            <div className="text-[14px] tracking-[0.35em]" style={{ color: onFocus.color }}>{'★'.repeat(onFocus.rank + 2)}</div>
            <motion.div className="inline-block font-['Anton'] text-[clamp(1.8rem,8vw,2.8rem)] uppercase leading-tight tracking-wide" initial={{ scale: 1.4, letterSpacing: '0.3em' }} animate={{ scale: 1, letterSpacing: '0.04em' }} transition={{ delay: 0.9, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ backgroundImage: onFocus.rank === 4 ? 'linear-gradient(90deg, #ff8fb1, #ffd36b, #7affd4, #7fb8ff, #c79bff, #ff8fb1)' : 'linear-gradient(180deg, #fff6c8, #f2c443 50%, #b8861e)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 0 12px ${onFocus.color}88)` }}>{onFocus.name}</motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* tap, photo by photo */}
      {phase === 'print' && focus >= 0 && focus < n && tease < 0 && !(onFocus && onFocus.rank >= 3 && shown > focus) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[max(22px,env(safe-area-inset-bottom))] flex flex-col items-center gap-1 text-center">
          {waitTap === focus && (
            <motion.div key="dev" className="rounded-full px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.25em]" style={{ background: `${photos[focus].color}33`, color: photos[focus].color, boxShadow: `0 0 18px ${photos[focus].color}66` }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: [0.6, 1, 0.6], scale: 1 }} transition={{ opacity: { duration: 1.2, repeat: Infinity }, scale: { duration: 0.3 } }}>
              {t('Tap to develop')}
            </motion.div>
          )}
          <div className="font-mono text-[11px] tracking-[0.2em] text-white/50">{Math.min(shown + (shown <= focus ? 1 : 0), n)} / {n}</div>
        </div>
      )}

      {phase === 'done' && (
        <>
          <motion.div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(55% 45% at 50% 45%, rgba(255,214,150,0.12), transparent 70%)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} />
          {best >= 3 && (
            <motion.div className="pointer-events-none absolute inset-x-0 top-[max(14px,env(safe-area-inset-top))] flex justify-center gap-2" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              {[4, 3].map((rk) => { const c = photos.filter((x) => x.rank === rk); return c.length ? (
                <span key={rk} className="rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em]" style={{ borderColor: c[0].color, color: c[0].color, background: `${c[0].color}1f`, boxShadow: `0 0 14px ${c[0].color}55` }}>{'★'.repeat(rk + 2)} {rk === 4 ? t('Mythical') : t('Legendary')} ×{c.length}</span>
              ) : null; })}
            </motion.div>
          )}
        </>
      )}
      {phase === 'done' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] flex flex-col items-center">
          {single && <div className="mb-2">{photos[0].badge}</div>}
          <motion.button type="button" data-booth-done onClick={(e) => { e.stopPropagation(); sfx.click(); onDone(); }} className="pointer-events-auto rounded-full bg-white px-8 py-2.5 text-[14px] font-bold uppercase tracking-[0.2em] text-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>{t('Done')}</motion.button>
          {!single && <div className="mt-2 text-[11px] text-white/50">{t('Tap a photo to see it big')}</div>}
        </div>
      )}

      {/* a photo, big */}
      <AnimatePresence>
        {big && (
          <motion.div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { e.stopPropagation(); setBig(null); }}>
            <motion.div className="rounded-[6px] p-3 pb-10" style={{ background: CREAM }} initial={{ scale: 0.6, rotate: -4 }} animate={{ scale: 1, rotate: -1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
              <Photo p={big} w={Math.min(250, vw * 0.64)} at={0} instant />
            </motion.div>
            <div className="mt-4 font-['Anton'] text-[24px] uppercase tracking-wide" style={{ color: big.color }}>{big.name}</div>
            <div className="mt-2">{big.badge}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
