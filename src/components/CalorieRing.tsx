import { motion } from 'framer-motion';

interface CalorieRingProps {
  consumedCalories: number;
  targetCalories: number;
  protein: { current: number; target: number };
  carbs: { current: number; target: number };
  fat: { current: number; target: number };
}

export function CalorieRing({
  consumedCalories,
  targetCalories,
  protein,
  carbs,
  fat,
}: CalorieRingProps) {
  const size = 144;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(1, targetCalories > 0 ? consumedCalories / targetCalories : 0);
  const offset = circumference * (1 - pct);
  const remaining = Math.max(0, targetCalories - consumedCalories);
  const isOver = consumedCalories > targetCalories;

  const macroRows = [
    {
      label: 'Protein',
      current: protein.current,
      target: protein.target,
      color: '#C6F432',
      bg: 'bg-[#C6F432]/15',
    },
    {
      label: 'Carb',
      current: carbs.current,
      target: carbs.target,
      color: '#38BDF8',
      bg: 'bg-[#38BDF8]/15',
    },
    {
      label: 'Fat',
      current: fat.current,
      target: fat.target,
      color: '#FB923C',
      bg: 'bg-[#FB923C]/15',
    },
  ];

  return (
    <div className="bento-card p-5 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Năng lượng hôm nay
          </p>
          <h2 className="text-base font-bold text-white mt-0.5">Calo &amp; Macro mục tiêu</h2>
        </div>
        <span className="rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-xs font-semibold text-[#C6F432]">
          {Math.round(pct * 100)}%
        </span>
      </div>

      <div className="flex items-center gap-5">
        {/* SVG Progress Ring */}
        <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={strokeWidth}
            />
            <motion.circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={isOver ? '#FB7185' : '#C6F432'}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium text-slate-400">
              {isOver ? 'Vượt mục tiêu' : 'Còn lại'}
            </span>
            <span className="text-2xl font-extrabold tracking-tight text-white">
              {isOver ? `+${consumedCalories - targetCalories}` : remaining}
            </span>
            <span className="text-[11px] text-slate-400">
              {consumedCalories} / {targetCalories} kcal
            </span>
          </div>
        </div>

        {/* Macro Bars */}
        <div className="flex-1 space-y-3.5">
          {macroRows.map((m) => {
            const mPct = Math.min(100, m.target > 0 ? Math.round((m.current / m.target) * 100) : 0);
            return (
              <div key={m.label}>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-200">{m.label}</span>
                  <span className="text-slate-400 tabular-nums">
                    <strong className="text-white">{m.current}g</strong> / {m.target}g
                  </span>
                </div>
                <div className={`h-2 w-full overflow-hidden rounded-full ${m.bg}`}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: m.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${mPct}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
