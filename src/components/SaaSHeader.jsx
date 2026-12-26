import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Menu,
  Moon,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { getFilterLabel } from '../utils/dateUtils';
import { CompanySwitcher } from './CompanySwitcher';

export function SaaSHeader({
  companies,
  currentCompany,
  dateFilter,
  theme,
  notificationsCount,
  onSelectCompany,
  onAddNewCompany,
  onToggleTheme,
  onOpenMobileMenu,
  onNavigate,
  onClearNotifications,
}) {
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900/95 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/90 text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden"
            aria-label="Menu"
          >
            <Menu size={18} />
          </button>

          <CompanySwitcher
            companies={companies}
            currentCompany={currentCompany}
            onSelectCompany={onSelectCompany}
            onAddNewCompany={onAddNewCompany}
          />

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs font-bold text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
          >
            <Calendar size={14} />
            <span>{getFilterLabel(dateFilter)}</span>
          </button>

          <span
            title="All changes auto-save to LocalStorage"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <span className="live-dot text-emerald-500" style={{ width: '0.45rem', height: '0.45rem' }} />
            <CheckCircle2 size={12} />
            <span>Auto-saved</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700 active:scale-95"
            aria-label="Toggle Light/Dark Mode"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((n) => !n);
                onClearNotifications?.();
              }}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 active:scale-95"
              aria-label="Notifications"
            >
              <Bell size={16} />
              {notificationsCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9.5px] font-extrabold text-white">
                  {notificationsCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 z-50 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-800">
                <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-slate-900 dark:text-white">
                  <span>Live Payroll Alerts</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-blue-600"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-700/60">
                    Active workspace: <strong>{currentCompany?.name || 'None'}</strong> (
                    {currentCompany?.status || '—'})
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-700/60">
                    Filter active: <strong>{getFilterLabel(dateFilter)}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 active:scale-95"
            aria-label="Settings"
          >
            <Settings size={16} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('companies')}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-2.5 sm:px-3 text-xs font-extrabold text-white shadow-sm active:scale-95"
          >
            <User size={14} />
            <span className="hidden sm:inline">Profile</span>
          </button>
        </div>
      </div>
    </header>
  );
}
