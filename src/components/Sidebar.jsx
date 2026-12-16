import React from 'react';
import {
  CalendarCheck,
  FileBarChart2,
  Fingerprint,
  Home,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Live Dashboard', icon: Home },
  { id: 'attendance', label: 'Attendance & Calendar', icon: CalendarCheck },
  { id: 'mark', label: 'Mark Attendance', icon: Fingerprint },
  { id: 'employees', label: 'Employees & Profiles', icon: Users },
  { id: 'salary', label: 'Employee Salary Ledger', icon: Wallet },
  { id: 'reports', label: 'Payroll Reports', icon: FileBarChart2 },
];

export function Sidebar({
  currentView,
  onNavigate,
  onOpenPolicy,
  activeEmployeesCount,
  todayEarnedLabel,
}) {
  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-slate-200/80 bg-white px-4 py-6 sticky top-0 h-screen">
      <div>
        <div className="flex items-center gap-3 border-b border-slate-100 px-2 pb-5 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-md shadow-blue-600/25">
            <CalendarCheck size={20} strokeWidth={2.4} />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-slate-900">
              Attendance Pro
            </div>
            <div className="text-[11.5px] font-medium text-slate-500">
              Daily Salary & Payroll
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
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-blue-500 to-blue-700 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-600'
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50/60 p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Live Today Payroll
          </div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">
            {todayEarnedLabel}
          </div>
          <div className="mt-0.5 text-xs font-medium text-slate-500">
            {activeEmployeesCount} Active Employees
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPolicy}
          className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <Settings size={16} className="text-blue-600" />
          <span>Company Salary Policy</span>
        </button>
      </div>
    </aside>
  );
}
