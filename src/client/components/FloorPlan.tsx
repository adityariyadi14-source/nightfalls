import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../lib/audio';
import type { MapId } from '../../engine';
import { MAPS } from '../../engine';
import { t } from '../lib/i18n';

type Tone = 'hide' | 'raid' | 'cam';
const TONE: Record<Tone, string> = { hide: '#9ef0c6', raid: '#ff2b3d', cam: '#9ef0c6' };

/**
 * Security-monitor style floor plan of the current map. Rooms are tappable when `onSelect`
 * is set. `you` marks where the viewer is hiding; `trail` draws footprints between two rooms.
 */
export function FloorPlan({
  map,
  selected,
  onSelect,
  tone = 'hide',
  you,
  trail,
  showCams = true,
  compact
}: {
  map: MapId;
  selected?: string | string[] | null;
  onSelect?: (room: string) => void;
  tone?: Tone;
  you?: string | null;
  trail?: [string, string] | null;
  showCams?: boolean;
  compact?: boolean;
}) {
  const def = MAPS[map] ?? MAPS.village;
  const color = TONE[tone];
  const center = (room: string) => {
    const r = def.plan.find((x) => x.room === room);
    return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x: 50, y: 32 };
  };
  const short = (room: string) => t(room).replace(/^(the|si|sang)\s+/i, '');
  const sels = Array.isArray(selected) ? selected : selected ? [selected] : [];
  const sel = sels.length === 1 ? def.plan.find((x) => x.room === sels[0]) : undefined;
  const multi = sels.length > 1 ? def.plan.filter((x) => sels.includes(x.room)) : [];
  const pick = (room: string) => {
    if (!onSelect) return;
    sfx.click();
    onSelect(room);
  };
  const fade = { transition: 'fill 280ms ease, stroke 280ms ease, fill-opacity 280ms ease' };
  return (
    <div className={`relative mx-auto w-full overflow-hidden border border-line bg-black ${compact ? 'max-w-[20rem]' : 'max-w-[26rem]'}`}>
      <svg viewBox="-2 -2 104 68" className="block w-full" role="group" aria-label={t('Floor plan')}>
        {/* corridors */}
        {def.doors.map(([a, b]) => {
          const p = center(a);
          const q = center(b);
          return <motion.path key={a + b} d={`M${p.x} ${p.y} L${p.x} ${q.y} L${q.x} ${q.y}`} fill="none" stroke="#e8e8e8" strokeWidth={0.45} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.75 }} transition={{ duration: 0.6, ease: 'easeOut' }} />;
        })}
        {/* rooms */}
        {def.plan.map((r, idx) => {
          const on = sels.includes(r.room);
          const tiny = r.w < 14 || r.h < 10;
          const flat = r.h < 10;
          const label = tiny ? r.cam.replace('CAM ', '') : r.cam;
          const camW = tiny ? 5 : Math.min(11, r.w - 2);
          const name = short(r.room);
          return (
            <motion.g
              key={r.room}
              onClick={onSelect ? () => pick(r.room) : undefined}
              className={onSelect ? 'fp-room cursor-pointer' : ''}
              role={onSelect ? 'button' : undefined}
              aria-label={name}
              aria-pressed={onSelect ? on : undefined}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.4, 1] }}
              transition={{ delay: 0.05 + idx * 0.06, duration: 0.45, times: [0, 0.4, 0.6, 1] }}
            >
              <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#000" />
              <rect className="fp-fill" x={r.x} y={r.y} width={r.w} height={r.h} fill={on ? color : '#000'} fillOpacity={on ? 0.18 : 1} stroke={on ? color : '#e8e8e8'} strokeWidth={0.45} style={fade} />
              <text
                x={flat ? r.x + camW + 2 : r.x + r.w / 2}
                y={flat ? r.y + r.h / 2 + 0.8 : r.y + r.h - 1.6}
                textAnchor={flat ? 'start' : 'middle'}
                fontSize={tiny ? 1.9 : 2.4}
                fill={on ? color : '#9a9a9a'}
                style={{ fontFamily: 'inherit', letterSpacing: 0.1, textTransform: 'uppercase', ...fade }}
              >
                {name.slice(0, Math.max(5, Math.floor((flat ? r.w - camW - 3 : r.w - 1) / (tiny ? 1.15 : 1.45))))}
              </text>
              {showCams && !(tiny && you === r.room) && (
                <g>
                  <rect x={r.x + 1} y={flat ? r.y + (r.h - 4.6) / 2 : r.y + 1} width={camW} height={4.6} fill="#3a3a3a" stroke="#f0f0f0" strokeWidth={0.4} />
                  <text x={r.x + 1.7} y={(flat ? r.y + (r.h - 4.6) / 2 : r.y + 1) + 3.5} fontSize={2.5} fill="#f0f0f0" fontWeight="bold" style={{ fontFamily: 'inherit' }}>{label}</text>
                </g>
              )}
              {you === r.room && (
                <g>
                  <rect x={tiny ? r.x + 1 : r.x + r.w - 8.5} y={flat ? r.y + (r.h - 4.6) / 2 : r.y + 1} width={7.5} height={4.6} fill="#f0f0f0" />
                  <text x={tiny ? r.x + 1.7 : r.x + r.w - 7.8} y={(flat ? r.y + (r.h - 4.6) / 2 : r.y + 1) + 3.5} fontSize={2.5} fill="#000" fontWeight="bold" style={{ fontFamily: 'inherit' }}>{t('YOU')}</text>
                </g>
              )}
            </motion.g>
          );
        })}
        {/* selection frame: glides from room to room */}
        {sel && (
          <motion.rect
            fill="none"
            stroke={color}
            strokeWidth={0.9}
            pointerEvents="none"
            initial={false}
            animate={{ x: sel.x - 0.6, y: sel.y - 0.6, width: sel.w + 1.2, height: sel.h + 1.2 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            style={{ filter: `drop-shadow(0 0 1.2px ${color})` }}
          />
        )}
        {multi.map((m) => (
          <motion.rect key={m.room} x={m.x - 0.6} y={m.y - 0.6} width={m.w + 1.2} height={m.h + 1.2} fill="none" stroke={color} strokeWidth={0.9} pointerEvents="none" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 26 }} style={{ originX: `${m.x + m.w / 2}px`, originY: `${m.y + m.h / 2}px`, filter: `drop-shadow(0 0 1.2px ${color})` }} />
        ))}
        {/* scan sweep each time a room is chosen */}
        <AnimatePresence>
          {sel && onSelect && (
            <motion.rect
              key={sel.room}
              pointerEvents="none"
              x={sel.x}
              width={sel.w}
              height={1.4}
              fill={color}
              initial={{ y: sel.y, opacity: 0.8 }}
              animate={{ y: sel.y + sel.h - 1.4, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            />
          )}
        </AnimatePresence>
        {trail && (() => {
          const p = center(trail[0]);
          const q = center(trail[1]);
          const steps = 9;
          return Array.from({ length: steps }, (_, i) => {
            const k = (i + 0.5) / steps;
            return <motion.circle key={i} cx={p.x + (q.x - p.x) * k} cy={p.y + (q.y - p.y) * k} r={0.7} fill="#ff2b3d" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.6] }} transition={{ delay: 0.25 * i, duration: 0.6 }} />;
          });
        })()}
      </svg>
      <style>{`.fp-room:hover .fp-fill{stroke:${color}} .fp-room:active{opacity:.75}`}</style>
      <div className="pointer-events-none absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }} />
    </div>
  );
}
