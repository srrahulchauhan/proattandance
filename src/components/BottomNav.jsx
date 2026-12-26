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
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 transform-gpu flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
      <nav
        className="pointer-events-auto grid w-full max-w-md grid-cols-6 items-center gap-0.5 rounded-[28px] border border-white/80 bg-white/92 p-1.5 shadow-[0_14px_38px_rgba(15,35,95,0.18),0_2px_6px_rgba(15,35,95,0.06)] ring-1 ring-slate-200/70 dark:border-slate-700/70 dark:bg-slate-900/92 dark:ring-slate-800/80"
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
              className="group relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1 transition-transform duration-150 active:scale-90 focus:outline-none"
            >
              {/* iPhone-style rounded squircle icon tile */}
              <div className="relative flex h-9 w-10 items-center justify-center rounded-[13px]">
                {active ? (
                  <motion.span
                    layoutId="mobileNavActivePill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-[13px] bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 shadow-[0_6px_16px_rgba(37,99,235,0.42)] ring-1 ring-white/30"
                  />
                ) : (
                  <span className="absolute inset-0 rounded-[13px] bg-slate-100/80 transition-colors group-hover:bg-blue-50 dark:bg-slate-800/80 dark:group-hover:bg-slate-700/70" />
                )}
                <Icon
                  size={18}
                  strokeWidth={active ? 2.35 : 1.9}
                  className={`relative z-10 transition-colors duration-150 ${
                    active
                      ? 'text-white'
                      : 'text-slate-600 group-hover:text-blue-600 dark:text-slate-300'
                  }`}
                />
                {active && (
                  <span
                    className="live-dot absolute -right-0.5 -top-0.5 z-20 text-emerald-300"
                    style={{ width: '0.4rem', height: '0.4rem' }}
                  />
                )}
              </div>
              <span
                className={`max-w-full truncate text-[9.5px] tracking-tight leading-none transition-colors ${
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
