import React from 'react';
import {
  CalendarCheck,
  FileBarChart2,
  Fingerprint,
  Home,
  Users,
  Wallet,
} from 'lucide-react';

const MOBILE_NAV = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'attendance', label: 'Calendar', icon: CalendarCheck },
  { id: 'mark', label: 'Mark', icon: Fingerprint },
  { id: 'employees', label: 'Staff', icon: Users },
  { id: 'salary', label: 'Salary', icon: Wallet },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
];

export function BottomNav({ currentView, onNavigate }) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-6 items-center border-t border-slate-200/80 bg-white/95 px-1 pb-1 backdrop-blur-md shadow-[0_-4px_20px_rgba(15,35,95,0.05)] lg:hidden"
      aria-label="Mobile Navigation"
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
            className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10.5px] font-semibold transition-colors ${
              active ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <Icon size={19} strokeWidth={active ? 2.4 : 1.9} />
            <span className="max-w-full truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
