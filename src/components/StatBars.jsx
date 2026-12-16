import { motion } from 'framer-motion';
import { STATS } from '../lib/constants.js';

export default function StatBars({ stats, color, delay = 0 }) {
  return (
    <div className="grid gap-1.5">
      {STATS.map((s, i) => (
        <div key={s.key} className="grid grid-cols-[3.6rem_1fr_2rem] items-center gap-2 text-[13px]">
          <span className="font-bold text-mute">{s.label}</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-black/50">
            <motion.div
              className="h-full rounded-full"
              style={{ background: color }}
              initial={{ width: 0 }}
              animate={{ width: `${stats[s.key]}%` }}
              transition={{ duration: 0.7, delay: delay + i * 0.08, ease: 'easeOut' }}
            />
          </div>
          <span className="text-right font-display text-[15px] tabular-nums">{stats[s.key]}</span>
        </div>
      ))}
    </div>
  );
}
