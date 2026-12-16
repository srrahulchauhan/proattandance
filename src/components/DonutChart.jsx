import React from 'react';

export function DonutChart({
  centerTitle,
  centerSubtitle,
  segments,
  size = 112,
  strokeWidth = 12,
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EEF2F7"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => {
            if (seg.percent <= 0) return null;
            const dash = (seg.percent / 100) * circumference;
            const offset = -((accumulated / 100) * circumference);
            accumulated += seg.percent;
            return (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-extrabold leading-none text-slate-900">
            {centerTitle}
          </span>
          {centerSubtitle && (
            <span className="mt-1 text-[11px] font-semibold text-slate-500">
              {centerSubtitle}
            </span>
          )}
        </div>
      </div>

      <div className="flex w-full flex-1 flex-col gap-2.5">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className="flex items-center justify-between text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2 font-medium text-slate-700">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              <span>{seg.label}</span>
            </div>
            <span className="font-bold text-slate-900">{seg.percent}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
