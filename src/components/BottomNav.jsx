import React from 'react';
import { motion } from 'framer-motion';
import {
  CalendarCheck,
  Clock,
  FileBarChart2,
  Home,
  Users,
  Wallet,
} from 'lucide-react';

const MOBILE_NAV = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'shifts', label: 'Shifts', icon: Clock },
  { id: 'employees', label: 'Staff', icon: Users },
  { id: 'attendance', label: 'Attend', icon: CalendarCheck },
  { id: 'salary', label: 'Salary', icon: Wallet },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
];

export function BottomNav({ currentView, onNavigate }) {
  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 flex justify-center px-2 pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden">
      <nav
        className="pointer-events-auto grid w-full max-w-lg grid-cols-6 items-center gap-0.5 rounded-[26px] border border-slate-200/90 bg-white/95 px-1.5 py-1.5 shadow-[0_10px_32px_rgba(15,23,42,0.14)] backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/95"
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
              aria-current={active ? 'page' : undefined}
              className="group relative flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1 transition-transform duration-150 active:scale-95 focus:outline-none"
            >
              <div className="relative flex h-8 w-11 max-w-full items-center justify-center rounded-full">
                {active && (
                  <motion.span
                    layoutId="mobileNavActivePill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-blue-600 shadow-sm shadow-blue-600/30"
                  />
                )}
                <Icon
                  size={18}
                  strokeWidth={active ? 2.25 : 1.9}
                  className={`relative z-10 transition-colors duration-150 ${
                    active
                      ? 'text-white'
                      : 'text-slate-500 group-hover:text-blue-600 dark:text-slate-400'
                  }`}
                />
              </div>
              <span
                className={`max-w-full truncate text-[10px] sm:text-[10.5px] leading-none tracking-tight transition-colors ${
                  active
                    ? 'font-bold text-blue-700 dark:text-blue-400'
                    : 'font-medium text-slate-500 dark:text-slate-400'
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
