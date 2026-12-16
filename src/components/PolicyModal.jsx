import React from 'react';
import { RotateCcw, ShieldCheck, X } from 'lucide-react';

export function PolicyModal({
  isOpen,
  policy,
  onTogglePolicy,
  onResetDemo,
  onClose,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck size={19} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Salary Policy
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 p-3.5 hover:bg-slate-50">
            <div>
              <div className="text-sm font-bold text-slate-900">Paid Weekly Off</div>
              <div className="text-xs text-slate-500">
                Weekly Off counts as 1.0 day salary when enabled
              </div>
            </div>
            <input
              type="checkbox"
              checked={policy.weeklyOffPaid}
              onChange={(e) => onTogglePolicy('weeklyOffPaid', e.target.checked)}
              className="h-5 w-5 accent-blue-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 p-3.5 hover:bg-slate-50">
            <div>
              <div className="text-sm font-bold text-slate-900">Paid Public Holidays</div>
              <div className="text-xs text-slate-500">
                Holiday status counts as 1.0 day salary when enabled
              </div>
            </div>
            <input
              type="checkbox"
              checked={policy.holidayPaid}
              onChange={(e) => onTogglePolicy('holidayPaid', e.target.checked)}
              className="h-5 w-5 accent-blue-600"
            />
          </label>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            <RotateCcw size={14} />
            Clear All Data
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
