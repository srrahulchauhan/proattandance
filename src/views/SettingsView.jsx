import React, { useState } from 'react';
import {
  Database,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';

export function SettingsView({
  theme,
  policy,
  settings,
  onToggleTheme,
  onUpdatePolicy,
  onUpdateSettings,
  onResetPreview,
  onClearAllData,
}) {
  const [tokenInput, setTokenInput] = useState(settings?.googleAccessToken || '');
  const [clientIdInput, setClientIdInput] = useState(settings?.googleClientId || '');
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Settings &amp; Policies
        </h1>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Theme appearance, payroll calculation policies, Google Sheets API &amp; storage
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Appearance & Policies */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <ShieldCheck size={18} className="text-blue-600" />
            <span>Appearance &amp; Attendance Policies</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-3.5 dark:border-slate-700">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Theme Mode ({theme === 'dark' ? 'Dark' : 'Light'})
              </div>
              <div className="text-xs text-slate-500">Switch light and dark SaaS UI</div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-amber-300"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>

          {[
            {
              key: 'weeklyOffPaid',
              title: 'Paid Weekly Off',
              desc: 'Weekly Off counts as 1.0 day salary when enabled',
            },
            {
              key: 'holidayPaid',
              title: 'Paid Public Holidays',
              desc: 'Holiday status counts as 1.0 day salary when enabled',
            },
            {
              key: 'leavePaid',
              title: 'Paid Standard Leave',
              desc: '"Leave" status counts as 1.0 day salary (else 0)',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 p-3.5 dark:border-slate-700"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {item.title}
                </div>
                <div className="text-xs text-slate-500">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(policy[item.key])}
                onChange={(e) => onUpdatePolicy(item.key, e.target.checked)}
                className="h-5 w-5 accent-blue-600"
              />
            </label>
          ))}

          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-blue-200/80 bg-blue-50/50 p-3.5 dark:border-blue-900/60 dark:bg-blue-950/30">
            <div className="pr-3">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Auto-Capture GPS When Marking
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Requests location permission once per mark, check-in, or check-out. Never tracks continuously.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings?.captureGpsOnMark !== false}
              onChange={(e) =>
                onUpdateSettings({ captureGpsOnMark: e.target.checked })
              }
              className="h-5 w-5 shrink-0 accent-blue-600"
            />
          </label>
        </div>

        {/* Google Sheets OAuth & Storage */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              Google Sheets API Integration
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Provide a Google OAuth 2.0 Client ID or Access Token to push 11-tab
              spreadsheets directly. If left empty, exporting automatically falls back
              to a multi-sheet Excel (.xlsx) download.
            </p>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Google OAuth Client ID
              </label>
              <input
                type="text"
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
                placeholder="xxxx.apps.googleusercontent.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Google OAuth Access Token (Sheets Scope)
              </label>
              <input
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="ya29.a0..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  googleClientId: clientIdInput.trim(),
                  googleAccessToken: tokenInput.trim(),
                })
              }
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
            >
              Save Google Credentials
            </button>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <Database size={18} className="text-indigo-600" />
              <span>LocalStorage Data Management</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onResetPreview}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700"
              >
                <RotateCcw size={14} />
                Load Initial Preview Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700"
              >
                <Trash2 size={14} />
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      </div>

      {confirmClear && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setConfirmClear(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Clear All SaaS Data?
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              All companies, employees, attendance, and transactions will be cleared.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
              >
                Clear Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
