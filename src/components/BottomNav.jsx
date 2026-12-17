import React from 'react';
import {
  Building2,
  CalendarCheck,
  FileBarChart2,
  Home,
  Users,
  Wallet,
} from 'lucide-react';

const MOBILE_NAV = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'companies', label: 'Company', icon: Building2 },
  { id: 'employees', label: 'Staff', icon: Users },
  { id: 'attendance', label: 'Attend', icon: CalendarCheck },
  { id: 'salary', label: 'Salary', icon: Wallet },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
];

export function BottomNav({ currentView, onNavigate }) {
  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 transform-gpu flex justify-center px-3 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden">
      <nav
        className="pointer-events-auto grid w-full max-w-lg grid-cols-6 items-center rounded-3xl border border-slate-200/80 bg-white/95 p-1.5 backdrop-blur-md shadow-[0_12px_36px_rgba(15,35,95,0.14)] dark:border-slate-700 dark:bg-slate-900/95"
        aria-label="App Bottom Navigation"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            currentView === item.id ||
            (item.id === 'employees' && currentView === 'profile');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="group relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition-all duration-200 active:scale-90"
            >
              <div
                className={`flex h-8 w-11 items-center justify-center rounded-2xl transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30 -translate-y-0.5'
                    : 'text-slate-500 group-hover:bg-slate-100 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:bg-slate-800'
                }`}
              >
                <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
              </div>
              <span
                className={`max-w-full truncate text-[10px] leading-none transition-colors ${
                  active
                    ? 'font-extrabold text-blue-700 dark:text-blue-400'
                    : 'font-semibold text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
