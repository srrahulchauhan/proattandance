import React from 'react';
import {
  CalendarCheck,
  ChevronRight,
  FileBarChart2,
  Fingerprint,
  Home,
  SlidersHorizontal,
  Users,
  Wallet,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Live Dashboard', icon: Home },
  { id: 'attendance', label: 'Attendance Calendar', icon: CalendarCheck },
  { id: 'mark', label: 'Mark Attendance', icon: Fingerprint },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'salary', label: 'Salary & Ledger', icon: Wallet },
  { id: 'reports', label: 'Reports & Export', icon: FileBarChart2 },
];

export function Sidebar({
  currentView,
  onNavigate,
  onOpenPolicy,
  activeEmployeesCount,
  todayEarnedLabel,
}) {
  return (
    <aside className="hidden lg:flex lg:w-68 lg:shrink-0 lg:flex-col lg:justify-between border-r border-slate-200/80 bg-white/95 backdrop-blur-md px-4 py-5 sticky top-0 h-screen overflow-y-auto">
      <div>
        <div className="flex items-center gap-3 border-b border-slate-100 px-2 pb-5 mb-4">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-600/30 ring-2 ring-blue-100">
            <CalendarCheck size={20} strokeWidth={2.4} />
            <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-85" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full border border-white bg-emerald-400" />
            </span>
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-slate-900">
              Attendance Pro
            </div>
            <div className="text-[11.5px] font-semibold text-slate-500">
              Payroll &amp; Attendance
            </div>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Sidebar Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              currentView === item.id ||
              (item.id === 'employees' && currentView === 'profile');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group flex items-center justify-between rounded-2xl px-3 py-2.5 text-left text-sm font-bold transition-all duration-150 active:scale-[0.98] ${
                  active
                    ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600'
                    }`}
                  >
                    <Icon size={16} />
                  </span>
                  <span>{item.label}</span>
                </span>
                {active && <ChevronRight size={15} className="text-white/80" />}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="w-full text-left rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50/70 p-3.5 transition hover:border-blue-200 active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
              Today Payroll
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">
            {todayEarnedLabel}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-slate-500">
            {activeEmployeesCount} Active Employees
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenPolicy}
          className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5">
            <SlidersHorizontal size={15} className="text-blue-600" />
            <span>Salary Policy</span>
          </span>
          <ChevronRight size={14} className="text-slate-400" />
        </button>
      </div>
    </aside>
  );
}
