interface DonutChartProps {
  centerLabel: string;
  centerValue: string;
  centerSubtext?: string;
  primaryRatio: number; // 0..1
  secondaryRatio: number; // 0..1
  primaryLabel: string;
  primaryValue: string;
  primaryColor: 'blue' | 'emerald' | 'violet';
  secondaryLabel: string;
  secondaryValue: string;
  secondaryColor: 'blue' | 'violet';
}

const RADIUS = 72;
const STROKE = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const COLOR_MAP = {
  blue: {
    id: 'donut-grad-blue',
    start: '#3b82f6',
    end: '#1d4ed8',
    swatch: 'bg-blue-600',
  },
  violet: {
    id: 'donut-grad-violet',
    start: '#8b5cf6',
    end: '#6d28d9',
    swatch: 'bg-violet-600',
  },
  emerald: {
    id: 'donut-grad-emerald',
    start: '#10b981',
    end: '#059669',
    swatch: 'bg-emerald-600',
  },
};

export function DonutChart({
  centerLabel,
  centerValue,
  centerSubtext,
  primaryRatio,
  secondaryRatio,
  primaryLabel,
  primaryValue,
  primaryColor,
  secondaryLabel,
  secondaryValue,
  secondaryColor,
}: DonutChartProps) {
  const safeA = Math.max(0, Math.min(1, primaryRatio));
  const safeB = Math.max(0, Math.min(1 - safeA, secondaryRatio));
  const lenA = safeA * CIRCUMFERENCE;
  const lenB = safeB * CIRCUMFERENCE;

  const pColor = COLOR_MAP[primaryColor];
  const sColor = COLOR_MAP[secondaryColor];
  const pctA = Math.round(safeA * 100);
  const pctB = Math.round(safeB * 100);

  return (
    <div className="flex flex-col items-center w-full">
      <div className="relative w-52 h-52 sm:w-56 sm:h-56 shrink-0">
        <svg viewBox="0 0 184 184" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={pColor.id} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={pColor.start} />
              <stop offset="100%" stopColor={pColor.end} />
            </linearGradient>
            <linearGradient id={sColor.id} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={sColor.start} />
              <stop offset="100%" stopColor={sColor.end} />
            </linearGradient>
          </defs>

          <circle
            cx="92"
            cy="92"
            r={RADIUS}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={STROKE}
          />
          {lenA > 0 && (
            <circle
              cx="92"
              cy="92"
              r={RADIUS}
              fill="none"
              stroke={`url(#${pColor.id})`}
              strokeWidth={STROKE}
              strokeLinecap="butt"
              transform="rotate(-90 92 92)"
              strokeDasharray={`${lenA} ${CIRCUMFERENCE}`}
              className="donut-segment"
            />
          )}
          {lenB > 0 && (
            <circle
              cx="92"
              cy="92"
              r={RADIUS}
              fill="none"
              stroke={`url(#${sColor.id})`}
              strokeWidth={STROKE}
              strokeLinecap="butt"
              transform="rotate(-90 92 92)"
              strokeDasharray={`${lenB} ${CIRCUMFERENCE}`}
              strokeDashoffset={-lenA}
              className="donut-segment"
            />
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
          <span className="text-xs font-medium text-slate-500">
            {centerLabel}
          </span>
          <span className="font-display text-2xl sm:text-[1.65rem] font-bold tracking-tight text-slate-900 tabular-nums mt-0.5 leading-tight">
            {centerValue}
          </span>
          {centerSubtext && (
            <span className="text-[11px] font-medium text-slate-400 mt-0.5 tabular-nums">
              {centerSubtext}
            </span>
          )}
        </div>
      </div>

      <div className="w-full mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-4">
        <div className="text-left">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${pColor.swatch}`} aria-hidden="true" />
            <span className="truncate">{primaryLabel}</span>
          </div>
          <div className="font-display text-lg font-bold text-slate-900 tabular-nums mt-1">
            {primaryValue}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {pctA}% of total
          </div>
        </div>

        <div className="text-left border-l border-slate-100 pl-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${sColor.swatch}`} aria-hidden="true" />
            <span className="truncate">{secondaryLabel}</span>
          </div>
          <div className="font-display text-lg font-bold text-slate-900 tabular-nums mt-1">
            {secondaryValue}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {pctB}% of total
          </div>
        </div>
      </div>
    </div>
  );
}
