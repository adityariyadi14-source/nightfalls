import { motion } from 'framer-motion';
import type { CameraFeed as Feed, ClientView } from '../../engine';
import { Avatar } from './Avatar';
import { FloorPlan } from './FloorPlan';
import { Icon } from './Icon';
import { t } from '../lib/i18n';

/** The Security Guard's footage of one room, played back at dawn. */
export function CameraFeed({ feed, view }: { feed: Feed; view: ClientView }) {
  const seen = feed.seen.map((id) => view.players.find((p) => p.id === id)).filter(Boolean);
  const steps = feed.events.map((e) => e.text);
  const toward = steps.map((x) => /^Footprints lead toward (.+)\.$/.exec(x)?.[1]).find(Boolean) ?? null;
  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden border border-[#9ef0c6]/50 bg-black p-3 font-mono text-[#9ef0c6]">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.2em]">
          <span><Icon name="cctv" size={12} /> {feed.cam} · {t(feed.room)}</span>
          <motion.span animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} className="text-[#ff2b3d]">● REC</motion.span>
        </div>
        <div className="mt-3">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#9ef0c6]/70">{t('Hiding here at lights out')}</div>
          {seen.length ? (
            <div className="mt-1 flex flex-wrap gap-2">
              {seen.map((p) => (
                <span key={p!.id} className="flex items-center gap-1.5 border border-[#9ef0c6]/40 px-1.5 py-1 text-[12px] text-fg">
                  <span className="grayscale contrast-125"><Avatar index={p!.avatar} photo={p!.photo} frame={p!.frame} size={20} ring={false} /></span>{p!.name}
                </span>
              ))}
            </div>
          ) : (
            <div className="mt-1 text-[12px] text-fg/70">{t('Nobody.')}</div>
          )}
        </div>
        <ol className="mt-3 space-y-1 border-t border-[#9ef0c6]/25 pt-2 text-[12px]">
          {feed.events.map((e, i) => (
            <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.35 }} className="flex gap-3">
              <span className="shrink-0 text-[#9ef0c6]/70">{e.time}</span>
              <span className="text-fg/90">{t(e.text)}</span>
            </motion.li>
          ))}
        </ol>
        <div className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-screen" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #9ef0c6 0 1px, transparent 1px 3px)' }} />
      </div>
      <FloorPlan map={view.map} selected={feed.room} tone="cam" trail={toward ? [feed.room, toward] : null} compact />
    </div>
  );
}
