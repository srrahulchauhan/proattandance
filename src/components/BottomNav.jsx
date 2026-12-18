import React from 'react';
import { motion } from 'framer-motion';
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
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 transform-gpu flex justify-center px-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden">
      <nav
        className="pointer-events-auto grid w-full max-w-lg grid-cols-6 items-center rounded-[26px] border border-slate-200/80 bg-white/90 p-1.5 backdrop-blur-xl shadow-[0_14px_38px_rgba(15,35,95,0.16)] dark:border-slate-700/80 dark:bg-slate-900/90"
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
              className="group relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition-transform duration-150 active:scale-90"
            >
              <div className="relative flex h-8 w-11 items-center justify-center rounded-2xl">
                {active && (
                  <motion.span
                    layoutId="mobileNavActivePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 shadow-md shadow-blue-600/35"
                  />
                )}
                <Icon
                  size={18}
                  strokeWidth={active ? 2.4 : 1.9}
                  className={`relative z-10 transition-colors duration-150 ${
                    active
                      ? 'text-white'
                      : 'text-slate-500 group-hover:text-slate-700 dark:text-slate-400'
                  }`}
                />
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
