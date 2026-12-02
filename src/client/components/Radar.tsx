import { motion } from 'framer-motion';

/** Sweeping radar: used while looking for a host or a server. */
export function Radar({ size = 96, label }: { size?: number; label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="absolute rounded-full border border-accent2/40" style={{ inset: `${i * 16}%` }} />
        ))}
        <div className="absolute left-1/2 top-0 h-full w-px bg-accent2/20" />
        <div className="absolute left-0 top-1/2 h-px w-full bg-accent2/20" />
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: 'conic-gradient(from 0deg, rgb(var(--c-accent2) / 0.55), transparent 28%)' }}
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }}
        />
        {[[28, 34], [66, 58], [44, 72]].map(([x, y], i) => (
          <motion.span key={i} className="absolute block h-1.5 w-1.5 rounded-full bg-accent2" style={{ left: `${x}%`, top: `${y}%`, boxShadow: '0 0 8px rgb(var(--c-accent2))' }} animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.6, delay: 0.3 + i * 0.45 }} />
        ))}
      </div>
      {label && <motion.p className="font-mono text-[12px] uppercase tracking-[0.2em] text-muted" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.6 }}>{label}</motion.p>}
    </div>
  );
}
