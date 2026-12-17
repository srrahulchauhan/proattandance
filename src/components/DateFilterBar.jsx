import React from 'react';
import { Calendar, RotateCcw } from 'lucide-react';
import { MONTH_NAMES, getCurrentMonthKey, getTodayISO } from '../utils/dateUtils';

export function DateFilterBar({ dateFilter, onChangeFilter, years = ['2024', '2025', '2026', '2027'] }) {
  const today = getTodayISO();
  const curMonth = getCurrentMonthKey();

  const handleResetToCurrentMonth = () => {
    onChangeFilter({
      mode: 'monthly',
      year: curMonth.slice(0, 4),
      month: curMonth.slice(5, 7),
      date: today,
      startDate: `${curMonth}-01`,
      endDate: today,
    });
  };

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Calendar size={16} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Date &amp; Period Filters
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Instant daily, monthly, yearly &amp; custom analytics
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetToCurrentMonth}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          <RotateCcw size={12} />
          Current Month
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
        {[
          { id: 'monthly', label: 'Monthly' },
          { id: 'daily', label: 'Daily' },
          { id: 'yearly', label: 'Yearly' },
          { id: 'custom', label: 'Range' },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onChangeFilter({ ...dateFilter, mode: m.id })}
            className={`rounded-xl py-1.5 text-xs font-bold transition ${
              dateFilter.mode === m.id
                ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Filter Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="mb-1 block text-[10.5px] font-bold uppercase text-slate-400">
            Year
          </label>
          <select
            value={dateFilter.year}
            onChange={(e) =>
              onChangeFilter({ ...dateFilter, year: e.target.value })
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        {dateFilter.mode === 'monthly' && (
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[10.5px] font-bold uppercase text-slate-400">
              Month
            </label>
            <select
              value={dateFilter.month}
              onChange={(e) =>
                onChangeFilter({ ...dateFilter, month: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {MONTH_NAMES.map((mName, idx) => {
                const mVal = String(idx + 1).padStart(2, '0');
                return (
                  <option key={mVal} value={mVal}>
                    {mName}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        {dateFilter.mode === 'daily' && (
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[10.5px] font-bold uppercase text-slate-400">
              Specific Date
            </label>
            <input
              type="date"
              value={dateFilter.date}
              onChange={(e) =>
                onChangeFilter({
                  ...dateFilter,
                  date: e.target.value,
                  year: e.target.value.slice(0, 4),
                  month: e.target.value.slice(5, 7),
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        )}

        {dateFilter.mode === 'yearly' && (
          <div className="sm:col-span-2 flex items-end">
            <div className="w-full rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs font-bold text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300">
              Showing full year {dateFilter.year} records
            </div>
          </div>
        )}

        {dateFilter.mode === 'custom' && (
          <>
            <div>
              <label className="mb-1 block text-[10.5px] font-bold uppercase text-slate-400">
                From Date
              </label>
              <input
                type="date"
                value={dateFilter.startDate}
                onChange={(e) =>
                  onChangeFilter({ ...dateFilter, startDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-bold uppercase text-slate-400">
                To Date
              </label>
              <input
                type="date"
                value={dateFilter.endDate}
                onChange={(e) =>
                  onChangeFilter({ ...dateFilter, endDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
