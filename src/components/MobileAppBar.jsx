import React from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';

const VIEW_TITLES = {
  dashboard: 'Attendance Pro',
  attendance: 'Calendar',
  mark: 'Mark Attendance',
  employees: 'Employees',
  profile: 'Salary Profile',
  salary: 'Salary & Ledger',
  reports: 'Reports',
};

export function MobileAppBar({
  currentView,
  todayEarnedLabel,
  onBack,
  onOpenDailyReport,
  onOpenPolicy,
  onOpenAddEmployee,
}) {
  const showBack = currentView === 'profile';

  return (
    <header className="sticky top-0 z-30 transform-gpu border-b border-slate-200/70 bg-white/95 px-4 py-2.5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,35,95,0.05)] lg:hidden">
      <div className="flex items-center justify-between gap-2.5">
        {/* Left: Brand / Back + Title + Clickable Live Payroll Pill */}
        <div className="flex min-w-0 items-center gap-2.5">
          {showBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 text-slate-700 shadow-2xs active:scale-95 transition"
              aria-label="Back"
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-100">
              <CalendarCheck size={19} strokeWidth={2.4} />
              <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-85" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full border border-white bg-emerald-400" />
              </span>
            </div>
          )}

          <div className="min-w-0">
            <div className="truncate text-[15.5px] font-extrabold tracking-tight text-slate-900 leading-tight">
              {VIEW_TITLES[currentView] || 'Attendance Pro'}
            </div>
            <button
              type="button"
              onClick={onOpenDailyReport}
              className="mt-0.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-700 active:scale-95 transition"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Today: {todayEarnedLabel}</span>
            </button>
          </div>
        </div>

        {/* Right: Elevated Material Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAddEmployee}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-200/80 bg-gradient-to-r from-blue-50 to-indigo-50 px-3 text-xs font-extrabold text-blue-700 shadow-2xs hover:from-blue-100 hover:to-indigo-100 active:scale-95 transition"
            aria-label="Add Employee"
          >
            <UserPlus size={15} strokeWidth={2.3} />
            <span>Add</span>
          </button>

          <button
            type="button"
            onClick={onOpenPolicy}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 active:scale-95 transition"
            aria-label="Salary Policy"
            title="Salary Policy"
          >
            <SlidersHorizontal size={16} strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </header>
  );
}
