import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  Edit3,
  FileSpreadsheet,
  History,
  Moon,
  Plus,
  Power,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sunrise,
  Sunset,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { formatDisplayDate, formatMonthLabel, formatTime12h } from '../utils/dateUtils';
import {
  SHIFT_TYPE_META,
  formatDurationHM,
  getShiftDurationBreakdown,
  normalizeWeeklyOff,
} from '../utils/shiftUtils';

const TYPE_ICONS = {
  'Morning Shift': Sunrise,
  'Evening Shift': Sunset,
  'Night Shift': Moon,
  'Custom Shift': SlidersHorizontal,
};

export function ShiftsView({
  currentCompany,
  employees = [],
  shifts = [],
  activeShift,
  shiftHistory = [],
  todayDate,
  onOpenAddShift,
  onOpenEditShift,
  onOpenMonthShiftUpdate,
  onActivateShift,
  onToggleShiftStatus,
  onDeleteShift,
  onExportShiftHistoryExcel,
}) {
  const [nowClock, setNowClock] = useState(() => formatTime12h(new Date()));
  const [subTab, setSubTab] = useState('shifts'); // 'shifts' | 'history'
  const [activateTarget, setActivateTarget] = useState(null);
  const [effectiveDate, setEffectiveDate] = useState(todayDate);
  const [switchNote, setSwitchNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const id = setInterval(() => {
      setNowClock(formatTime12h(new Date()));
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const orderedShifts = useMemo(() => {
    return (shifts || []).slice().sort((a, b) => {
      if (a.shiftId === activeShift?.shiftId) return -1;
      if (b.shiftId === activeShift?.shiftId) return 1;
      if (a.status === 'Active' && b.status !== 'Active') return -1;
      if (b.status === 'Active' && a.status !== 'Active') return 1;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [shifts, activeShift]);

  const sortedHistory = useMemo(() => {
    const scopedEmployees = currentCompany?.companyId
      ? (employees || []).filter((e) => e.companyId === currentCompany.companyId)
      : employees || [];

    const empEntries = scopedEmployees.flatMap((emp) =>
      (Array.isArray(emp.shiftHistory) ? emp.shiftHistory : []).map((h) => ({
        ...h,
        scope: h.isMonthRecalculation ? 'Month Update' : 'Employee',
        employeeName: h.employeeName || emp.name,
        employeeId: h.employeeId || emp.id,
        effectiveDate: h.effectiveFrom || h.changeDate || '',
      }))
    );

    const compEntries = (shiftHistory || []).map((h) => ({
      ...h,
      scope: 'Company Default',
      employeeName: currentCompany?.name || 'Company',
      employeeId: 'ALL',
      effectiveDate: h.effectiveDate || h.changeDate || '',
    }));

    return [...empEntries, ...compEntries].sort((a, b) => {
      const cmp = (b.changeDate || b.effectiveFrom || '').localeCompare(
        a.changeDate || a.effectiveFrom || ''
      );
      if (cmp !== 0) return cmp;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [shiftHistory, employees, currentCompany]);

  const activeBreakdown = useMemo(
    () => getShiftDurationBreakdown(activeShift),
    [activeShift]
  );

  const openSwitchModal = (shift) => {
    setActivateTarget(shift);
    setEffectiveDate(todayDate);
    setSwitchNote('');
  };

  const confirmSwitchShift = (e) => {
    e.preventDefault();
    if (!activateTarget) return;
    onActivateShift?.(activateTarget, effectiveDate || todayDate, switchNote.trim());
    setActivateTarget(null);
  };

  const activeCount = shifts.filter((s) => s.status === 'Active').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Shift Management
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {currentCompany?.name || 'Workspace'} • {shifts.length} shifts ({activeCount} Active) • 12-hour AM/PM format
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            {[
              { id: 'shifts', label: 'All Shifts', icon: Clock },
              { id: 'history', label: `History (${sortedHistory.length})`, icon: History },
            ].map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <Icon size={13} />
                  {t.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOpenMonthShiftUpdate?.()}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100 active:scale-95 transition dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            <RefreshCw size={14} />
            Update Month Shift
          </button>

          <button
            type="button"
            onClick={onOpenAddShift}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-blue-600/25 active:scale-95 transition"
          >
            <Plus size={15} />
            New Shift
          </button>
        </div>
      </div>

      {/* Active Shift Hero Banner */}
      {activeShift && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 p-5 sm:p-6 text-white shadow-lg">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-200 ring-1 ring-emerald-300/35">
                  <span
                    className="live-dot text-emerald-300"
                    style={{ width: '0.45rem', height: '0.45rem' }}
                  />
                  Currently Active Shift
                </span>
                {activeBreakdown.isOvernight && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-400/25 px-2.5 py-1 text-[10.5px] font-extrabold text-indigo-100 ring-1 ring-indigo-300/30">
                    <Moon size={11} />
                    Overnight Shift (+1 Day)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {activeShift.name}
                </h2>
                <span className="rounded-xl bg-white/15 px-3 py-1 text-sm font-extrabold text-blue-100 tabular-nums">
                  {activeBreakdown.start12h} – {activeBreakdown.end12h}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-bold text-blue-100">
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1">
                  <Timer size={13} className="text-cyan-300" />
                  Target: {formatDurationHM(activeBreakdown.expectedWorkMinutes)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1">
                  <Coffee size={13} className="text-amber-300" />
                  Break: {activeBreakdown.breakMinutes}m
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1">
                  <Clock size={13} className="text-emerald-300" />
                  Grace: {activeShift.gracePeriod ?? 15}m
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1">
                  <Calendar size={13} className="text-blue-300" />
                  Off: {normalizeWeeklyOff(activeShift.weeklyOff).join(', ') || 'None'}
                </span>
              </div>
            </div>

            <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0 border-t border-white/10 pt-3 lg:border-t-0 lg:pt-0">
              <div className="text-left lg:text-right">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-200">
                  Live Time
                </div>
                <div className="text-2xl font-extrabold tabular-nums tracking-tight">
                  {nowClock}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenEditShift?.(activeShift)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-white/25 active:scale-95"
              >
                <Edit3 size={13} />
                Edit Active Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shift Update Action Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-blue-200/70 bg-blue-50/70 px-3.5 py-2.5 text-xs font-medium text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
        <div className="flex items-center gap-2">
          <ShieldCheck size={15} className="shrink-0 text-blue-600 dark:text-blue-400" />
          <span>Default shift changes apply to future attendance. Use <strong>Complete Shift Update</strong> to recalculate a previous month.</span>
        </div>
        <button
          type="button"
          onClick={() => onOpenMonthShiftUpdate?.()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs hover:bg-blue-700 active:scale-95 transition"
        >
          <RefreshCw size={12} />
          Recalculate Month Shift
        </button>
      </div>

      {subTab === 'shifts' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orderedShifts.map((shift) => {
            const isCurrent = shift.shiftId === activeShift?.shiftId;
            const breakdown = getShiftDurationBreakdown(shift);
            const meta = SHIFT_TYPE_META[shift.type] || SHIFT_TYPE_META['Custom Shift'];
            const Icon = TYPE_ICONS[shift.type] || SlidersHorizontal;
            const isInactive = shift.status !== 'Active';

            return (
              <div
                key={shift.shiftId}
                className={`group flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-xs transition-all duration-150 hover:shadow-md dark:bg-slate-900 ${
                  isCurrent
                    ? 'border-blue-500/80 ring-2 ring-blue-500/15'
                    : 'border-slate-200/80 dark:border-slate-800'
                } ${isInactive ? 'opacity-75' : ''}`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${meta.accent} text-white shadow-sm`}
                      >
                        <Icon size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                            {shift.name}
                          </h3>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${meta.badge}`}
                          >
                            {shift.type}
                          </span>
                          {breakdown.isOvernight && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10.5px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              <Moon size={10} />
                              Overnight
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        isCurrent
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : isInactive
                          ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      }`}
                    >
                      {isCurrent ? 'Default' : shift.status}
                    </span>
                  </div>

                  {/* Time Range Display */}
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                    <div className="flex items-center justify-between text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                      <span>{breakdown.start12h}</span>
                      <ArrowRight size={14} className="text-slate-400" />
                      <span>
                        {breakdown.end12h}
                        {breakdown.isOvernight ? (
                          <span className="ml-1 text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400">
                            (+1d)
                          </span>
                        ) : null}
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-xs">
                      <div className="rounded-xl bg-white py-2 px-1 dark:bg-slate-900">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {formatDurationHM(breakdown.expectedWorkMinutes)}
                        </div>
                        <div className="text-[10.5px] font-medium text-slate-400">Target</div>
                      </div>
                      <div className="rounded-xl bg-white py-2 px-1 dark:bg-slate-900">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {breakdown.breakMinutes}m
                        </div>
                        <div className="text-[10.5px] font-medium text-slate-400">Break</div>
                      </div>
                      <div className="rounded-xl bg-white py-2 px-1 dark:bg-slate-900">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {shift.gracePeriod ?? 15}m
                        </div>
                        <div className="text-[10.5px] font-medium text-slate-400">Grace</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>
                      Weekly Off:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {normalizeWeeklyOff(shift.weeklyOff).join(', ') || 'None'}
                      </strong>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {shift.shiftId}
                    </span>
                  </div>
                  {shift.notes && (
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-2">
                      {shift.notes}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  {isCurrent ? (
                    <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      <CheckCircle2 size={14} />
                      Active Shift
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isInactive}
                      onClick={() => openSwitchModal(shift)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 py-2 text-xs font-extrabold text-white shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <CheckCircle2 size={14} />
                      Set Active
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenEditShift?.(shift)}
                    className="rounded-xl border border-slate-200 bg-white p-2 text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400"
                    title="Edit shift"
                    aria-label={`Edit ${shift.name}`}
                  >
                    <Edit3 size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onToggleShiftStatus?.(
                        shift.shiftId,
                        shift.status === 'Active' ? 'Inactive' : 'Active'
                      )
                    }
                    className={`rounded-xl border p-2 transition ${
                      shift.status === 'Active'
                        ? 'border-amber-200 bg-amber-50/70 text-amber-700 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    }`}
                    title={shift.status === 'Active' ? 'Deactivate shift' : 'Activate shift'}
                    aria-label={`Toggle ${shift.name} status`}
                  >
                    <Power size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(shift)}
                    className="rounded-xl border border-red-200 bg-red-50/60 p-2 text-red-600 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
                    title="Delete shift"
                    aria-label={`Delete ${shift.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Shift Change History Tab */
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Shift Change History
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Complete audit trail of previous shift, new shift, change date &amp; effective date
              </p>
            </div>
            <button
              type="button"
              onClick={onExportShiftHistoryExcel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm active:scale-95 transition"
            >
              <FileSpreadsheet size={14} />
              Export Shift History (.xlsx)
            </button>
          </div>

          {sortedHistory.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs font-semibold text-slate-400 dark:border-slate-700">
              No shift changes logged yet. Switch the active shift to record history automatically.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-2.5 md:hidden">
                {sortedHistory.map((h) => (
                  <div
                    key={h.historyId}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                      <span
                        className={`rounded-full px-2 py-0.5 font-extrabold ${
                          h.isMonthRecalculation
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
                            : h.scope === 'Employee'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {h.scope || 'Company Default'}
                      </span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {h.employeeName || currentCompany?.name || 'All'}
                        {h.isMonthRecalculation && h.targetMonth
                          ? ` • ${formatMonthLabel(h.targetMonth)}`
                          : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                      <span className="rounded-lg bg-slate-200/80 px-2 py-0.5 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                        {h.previousShiftName || 'None'}
                      </span>
                      <ArrowRight size={13} className="text-blue-600 shrink-0" />
                      <span className="rounded-lg bg-blue-100 px-2 py-0.5 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                        {h.newShiftName}
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {h.previousShiftTiming ? `${h.previousShiftTiming} → ` : ''}
                      {h.newShiftTiming}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-xl bg-white p-2 dark:bg-slate-900">
                        <div className="text-slate-400">Change Date</div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {formatDisplayDate(h.changeDate)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white p-2 dark:bg-slate-900">
                        <div className="text-slate-400">
                          {h.isMonthRecalculation ? 'Recalculated' : 'Effective Date'}
                        </div>
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">
                          {h.isMonthRecalculation
                            ? `${h.affectedRecordsCount ?? 0} records`
                            : formatDisplayDate(h.effectiveDate)}
                        </div>
                      </div>
                    </div>
                    {h.notes && (
                      <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        {h.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10.5px] font-bold uppercase text-slate-400 dark:border-slate-800">
                      <th className="py-2.5 pr-3">Scope / Employee</th>
                      <th className="py-2.5 px-3">Previous Shift</th>
                      <th className="py-2.5 px-3">New Shift</th>
                      <th className="py-2.5 px-3">Change Date</th>
                      <th className="py-2.5 px-3">Effective / Month</th>
                      <th className="py-2.5 pl-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sortedHistory.map((h) => (
                      <tr
                        key={h.historyId}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              h.isMonthRecalculation
                                ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
                                : h.scope === 'Employee'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {h.scope || 'Company Default'}
                          </span>
                          <div className="mt-1 font-bold text-slate-900 dark:text-white">
                            {h.employeeName || currentCompany?.name || 'All'}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {h.previousShiftName || '—'}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {h.previousShiftTiming || ''}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-extrabold text-blue-700 dark:text-blue-400">
                            {h.newShiftName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {h.newShiftTiming || ''}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatDisplayDate(h.changeDate)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {h.isMonthRecalculation && h.targetMonth
                              ? `${formatMonthLabel(h.targetMonth)} (${h.affectedRecordsCount ?? 0} rec)`
                              : formatDisplayDate(h.effectiveDate)}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-slate-600 dark:text-slate-300">
                          {h.notes || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Activate Shift Confirmation Modal */}
      {activateTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setActivateTarget(null)}
        >
          <form
            onSubmit={confirmSwitchShift}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-up w-full max-w-md rounded-3xl bg-white p-5 sm:p-6 shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Switch Active Shift
              </h3>
              <button
                type="button"
                onClick={() => setActivateTarget(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3 text-xs dark:bg-slate-800">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Previous</div>
                <div className="font-extrabold text-slate-800 dark:text-slate-200">
                  {activeShift?.name || 'None'}
                </div>
              </div>
              <ArrowRight size={16} className="text-blue-600 shrink-0" />
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-blue-500">New Shift</div>
                <div className="font-extrabold text-blue-700 dark:text-blue-300">
                  {activateTarget.name}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="effective-date-input"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Effective Date
              </label>
              <input
                id="effective-date-input"
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                required
                className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="switch-note-input"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Reason / Note (Optional)
              </label>
              <input
                id="switch-note-input"
                type="text"
                value={switchNote}
                onChange={(e) => setSwitchNote(e.target.value)}
                placeholder="e.g. Monthly roster rotation"
                className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Previous attendance records keep their original shift snapshot and will not change.
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActivateTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm"
              >
                Confirm &amp; Activate
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Delete "{deleteTarget.name}"?
            </h3>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Historical attendance records already saved with this shift will keep their embedded shift snapshot safely.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteShift?.(deleteTarget.shiftId);
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
              >
                Delete Shift
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
