import React from 'react';
import {
  ArrowLeftRight,
  Building2,
  CalendarCheck,
  ChevronRight,
  Clock,
  FileBarChart2,
  History,
  Home,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import { formatCurrency } from '../utils/salaryCalculations';

export const SIDEBAR_NAV_ITEMS = [
  { id: 'dashboard', label: 'Home Dashboard', icon: Home },
  { id: 'shifts', label: 'Shift Management', icon: Clock },
  { id: 'companies', label: 'Companies', icon: Building2 },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'salary', label: 'Salary Management', icon: Wallet },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'history', label: 'Employment History', icon: History },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  currentView,
  currentCompany,
  stats,
  onNavigate,
}) {
  return (
    <aside className="hidden lg:flex lg:w-68 lg:shrink-0 lg:flex-col lg:justify-between border-r border-slate-200/80 bg-white px-4 py-5 sticky top-0 h-screen overflow-y-auto dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div className="flex items-center gap-3 border-b border-slate-100 px-2 pb-4 mb-4 dark:border-slate-800">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-600/30 ring-2 ring-blue-100 dark:ring-blue-900/50">
            <CalendarCheck size={20} strokeWidth={2.4} />
            <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5 items-center justify-center rounded-full border border-white bg-emerald-400">
              <span className="live-dot text-emerald-300" style={{ width: '0.45rem', height: '0.45rem' }} />
            </span>
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              Attendance Pro
            </div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Enterprise Payroll SaaS
            </div>
          </div>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Sidebar Navigation">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              currentView === item.id ||
              (item.id === 'employees' && currentView === 'profile');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group flex items-center justify-between rounded-2xl px-3 py-2.5 text-left text-xs font-bold transition-all duration-150 active:scale-[0.98] ${
                  active
                    ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Icon size={16} />
                  </span>
                  <span>{item.label}</span>
                </span>
                {active && <ChevronRight size={14} className="text-white/80" />}
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('salary')}
        className="mt-4 w-full text-left rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50/70 p-3.5 transition hover:border-blue-200 dark:border-blue-900/60 dark:from-slate-800 dark:to-slate-800/70 active:scale-[0.98]"
      >
        <div className="flex items-center justify-between">
          <span className="truncate text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            {currentCompany?.name || 'Workspace'} Earned
          </span>
          <span className="live-dot text-emerald-500" style={{ width: '0.5rem', height: '0.5rem' }} />
        </div>
        <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
          {formatCurrency(stats?.totalSalaryEarned || 0)}
        </div>
        <div className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {stats?.totalActiveEmployees || 0} Active • Pending{' '}
          {formatCurrency(stats?.pendingSalary || 0)}
        </div>
      </button>
    </aside>
  );
}
