import React from 'react';
import { Clock } from 'lucide-react';
import { parse24hToParts, partsTo24h } from '../utils/shiftUtils';

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

/**
 * Guaranteed 12-hour AM/PM time selector (independent of OS/browser locale).
 * Value and onChange use 24-hour "HH:mm" strings internally.
 */
export function TimePicker12h({
  label,
  value = '09:00',
  onChange,
  error = '',
  id,
  allowExactMinute = true,
}) {
  const parts = parse24hToParts(value);
  const minuteList = allowExactMinute && !MINUTES.includes(parts.minute)
    ? [...MINUTES, parts.minute].sort()
    : MINUTES;

  const emit = (nextHour, nextMinute, nextMeridiem) => {
    onChange?.(partsTo24h(nextHour, nextMinute, nextMeridiem));
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          <Clock size={12} className="text-blue-600 dark:text-blue-400" />
          <span>{label}</span>
        </label>
      )}
      <div
        className={`flex items-center gap-1.5 rounded-2xl border bg-slate-50/70 p-1.5 transition dark:bg-slate-800/80 ${
          error
            ? 'border-red-400 ring-2 ring-red-500/15'
            : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 dark:border-slate-700'
        }`}
      >
        <select
          id={id}
          value={parts.hour}
          onChange={(e) => emit(e.target.value, parts.minute, parts.meridiem)}
          aria-label={`${label || 'Time'} hour`}
          className="min-w-0 flex-1 rounded-xl bg-white px-2.5 py-2 text-sm font-extrabold text-slate-900 shadow-2xs focus:outline-none dark:bg-slate-900 dark:text-white"
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className="font-extrabold text-slate-400">:</span>
        <select
          value={parts.minute}
          onChange={(e) => emit(parts.hour, e.target.value, parts.meridiem)}
          aria-label={`${label || 'Time'} minute`}
          className="min-w-0 flex-1 rounded-xl bg-white px-2.5 py-2 text-sm font-extrabold text-slate-900 shadow-2xs focus:outline-none dark:bg-slate-900 dark:text-white"
        >
          {minuteList.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 rounded-xl bg-slate-200/70 p-0.5 dark:bg-slate-700/80">
          {['AM', 'PM'].map((mer) => {
            const active = parts.meridiem === mer;
            return (
              <button
                key={mer}
                type="button"
                onClick={() => emit(parts.hour, parts.minute, mer)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-extrabold transition active:scale-95 ${
                  active
                    ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {mer}
              </button>
            );
          })}
        </div>
      </div>
      {error && <p className="text-[11px] font-semibold text-red-600">{error}</p>}
    </div>
  );
}
