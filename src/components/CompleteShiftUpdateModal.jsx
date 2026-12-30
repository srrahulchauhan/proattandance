import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Lock,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sunrise,
  Sunset,
  UserCheck,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { TimePicker12h } from './TimePicker12h';
import {
  MONTH_NAMES,
  formatDisplayDate,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonth,
} from '../utils/dateUtils';
import {
  STATUS_META,
  formatCurrency,
  getEffectiveDailyRate,
} from '../utils/salaryCalculations';
import {
  SHIFT_PRESETS,
  SHIFT_TYPES,
  WEEKDAY_OPTIONS,
  formatDurationHM,
  formatShiftTimingLabel,
  getEffectiveShiftForEmployee,
  getShiftDurationBreakdown,
  normalizeWeeklyOff,
  previewOrRecalculateMonthShift,
  validateShiftInput,
} from '../utils/shiftUtils';

const TYPE_ICONS = {
  'Morning Shift': Sunrise,
  'Evening Shift': Sunset,
  'Night Shift': Moon,
  'Custom Shift': SlidersHorizontal,
};

function DeltaPill({ before, after, formatter = (v) => String(v), higherIsGood = true }) {
  const changed = before !== after;
  if (!changed) {
    return (
      <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
        {formatter(after)}
      </span>
    );
  }
  const wentUp = Number(after) > Number(before);
  const good = higherIsGood ? wentUp : !wentUp;
  return (
    <div className="flex flex-wrap items-center gap-1 tabular-nums">
      <span className="text-[11px] font-semibold text-slate-400 line-through">
        {formatter(before)}
      </span>
      <ArrowRight size={11} className="text-slate-400 shrink-0" />
      <span
        className={`rounded-md px-1.5 py-0.5 text-xs font-extrabold ${
          good
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
        }`}
      >
        {formatter(after)}
      </span>
    </div>
  );
}

export function CompleteShiftUpdateModal({
  isOpen,
  employees = [],
  currentCompany = null,
  attendanceRecords = [],
  shifts = [],
  activeShiftId = '',
  policy = {},
  todayDate = '',
  initialEmployeeId = '',
  initialMonthKey = '',
  onClose,
  onApplyMonthShiftUpdate,
}) {
  const actualCurrentMonth = useMemo(() => getCurrentMonthKey(), []);
  const defaultPrevMonth = useMemo(
    () => shiftMonth(actualCurrentMonth, -1),
    [actualCurrentMonth]
  );

  const companyEmployees = useMemo(() => {
    if (!currentCompany?.companyId) return employees;
    const scoped = employees.filter((e) => e.companyId === currentCompany.companyId);
    return scoped.length > 0 ? scoped : employees;
  }, [employees, currentCompany]);

  const [step, setStep] = useState('edit'); // 'edit' | 'confirm'
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [monthKey, setMonthKey] = useState(defaultPrevMonth);
  const [shiftId, setShiftId] = useState('');
  const [name, setName] = useState('Morning Shift');
  const [type, setType] = useState('Morning Shift');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [breakDuration, setBreakDuration] = useState('60');
  const [gracePeriod, setGracePeriod] = useState('15');
  const [weeklyOff, setWeeklyOff] = useState(['Sunday']);
  const [recalculateStatus, setRecalculateStatus] = useState(true);
  const [applyToCurrentShift, setApplyToCurrentShift] = useState(false);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [recordFilter, setRecordFilter] = useState('changed'); // 'changed' | 'all'

  // Sync initial selection when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const targetEmp =
      companyEmployees.find((e) => e.id === initialEmployeeId) ||
      companyEmployees.find((e) => e.status === 'Active') ||
      companyEmployees[0] ||
      null;
    const resolvedMonth =
      initialMonthKey && /^\d{4}-\d{2}$/.test(initialMonthKey)
        ? initialMonthKey
        : defaultPrevMonth;

    setStep('edit');
    setSelectedEmpId(targetEmp?.id || '');
    setMonthKey(resolvedMonth);
    setRecalculateStatus(true);
    setApplyToCurrentShift(false);
    setNotes('');
    setErrors({});
    setRecordFilter('changed');
  }, [isOpen, initialEmployeeId, initialMonthKey, companyEmployees, defaultPrevMonth]);

  const selectedEmployee = useMemo(
    () => companyEmployees.find((e) => e.id === selectedEmpId) || null,
    [companyEmployees, selectedEmpId]
  );

  const monthRecordsForEmp = useMemo(() => {
    if (!selectedEmployee || !monthKey) return [];
    return (attendanceRecords || []).filter(
      (r) =>
        r &&
        r.employeeId === selectedEmployee.id &&
        (!r.companyId || !selectedEmployee.companyId || r.companyId === selectedEmployee.companyId) &&
        String(r.date || '').startsWith(`${monthKey}-`)
    );
  }, [attendanceRecords, selectedEmployee, monthKey]);

  const currentMonthShift = useMemo(() => {
    if (!selectedEmployee) return null;
    const fromRec = monthRecordsForEmp.find((r) => r.shiftSnapshot)?.shiftSnapshot;
    if (fromRec) return fromRec;
    return getEffectiveShiftForEmployee(
      selectedEmployee,
      `${monthKey}-15`,
      shifts,
      activeShiftId
    );
  }, [selectedEmployee, monthRecordsForEmp, monthKey, shifts, activeShiftId]);

  // Load current month shift values whenever selected employee or month changes
  useEffect(() => {
    if (!isOpen || !selectedEmployee) return;
    const base = currentMonthShift || SHIFT_PRESETS['Morning Shift'];
    setShiftId(base.shiftId || `CSH_${selectedEmployee.id}_${monthKey}`);
    setName(base.name || 'Custom Shift');
    setType(base.type || 'Custom Shift');
    setStartTime(base.startTime || '09:00');
    setEndTime(base.endTime || '18:00');
    setBreakDuration(String(base.breakDuration ?? 60));
    setGracePeriod(String(base.gracePeriod ?? 15));
    setWeeklyOff(normalizeWeeklyOff(base.weeklyOff));
    setErrors({});
  }, [isOpen, selectedEmployee?.id, monthKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const previewBreakdown = useMemo(
    () =>
      getShiftDurationBreakdown({
        startTime,
        endTime,
        breakDuration: Number(breakDuration || 0),
      }),
    [startTime, endTime, breakDuration]
  );

  const candidateShift = useMemo(
    () => ({
      shiftId: shiftId || `CSH_${selectedEmployee?.id || 'EMP'}_${Date.now()}`,
      name: String(name || 'Updated Shift').trim(),
      type,
      startTime,
      endTime,
      breakDuration: Number(breakDuration || 0),
      gracePeriod: Number(gracePeriod || 0),
      weeklyOff,
      status: 'Active',
    }),
    [shiftId, selectedEmployee?.id, name, type, startTime, endTime, breakDuration, gracePeriod, weeklyOff]
  );

  const recalcPreview = useMemo(() => {
    if (!isOpen || !selectedEmployee || !monthKey) return null;
    const validation = validateShiftInput(candidateShift);
    if (!validation.valid) return null;
    return previewOrRecalculateMonthShift({
      employee: selectedEmployee,
      monthKey,
      newShift: candidateShift,
      attendanceRecords,
      policy,
      recalculateStatus,
      fallbackShift: currentMonthShift,
      dailyRateFn: (dt) => getEffectiveDailyRate(selectedEmployee, dt),
    });
  }, [
    isOpen,
    selectedEmployee,
    monthKey,
    candidateShift,
    attendanceRecords,
    policy,
    recalculateStatus,
    currentMonthShift,
  ]);

  if (!isOpen) return null;

  const [selYear, selMonth] = monthKey.split('-');
  const yearOptions = Array.from(
    new Set(['2023', '2024', '2025', '2026', '2027', selYear])
  ).sort();

  const quickMonthOptions = [
    { key: defaultPrevMonth, label: `Last Month (${formatMonthLabel(defaultPrevMonth).split(' ')[0]})` },
    { key: shiftMonth(actualCurrentMonth, -2), label: `2 Months Ago (${formatMonthLabel(shiftMonth(actualCurrentMonth, -2)).split(' ')[0]})` },
    { key: actualCurrentMonth, label: `This Month (${formatMonthLabel(actualCurrentMonth).split(' ')[0]})` },
  ];

  const isPrevMonth = monthKey < actualCurrentMonth;

  const applyPreset = (presetType) => {
    const preset = SHIFT_PRESETS[presetType];
    if (!preset) return;
    setShiftId(`CSH_${selectedEmployee?.id || 'EMP'}_${Date.now()}`);
    setName(preset.name);
    setType(preset.type);
    setStartTime(preset.startTime);
    setEndTime(preset.endTime);
    setBreakDuration(String(preset.breakDuration));
    setGracePeriod(String(preset.gracePeriod));
    setWeeklyOff([...preset.weeklyOff]);
    setErrors({});
  };

  const applySavedShiftTemplate = (tpl) => {
    if (!tpl) return;
    setShiftId(tpl.shiftId);
    setName(tpl.name);
    setType(tpl.type);
    setStartTime(tpl.startTime);
    setEndTime(tpl.endTime);
    setBreakDuration(String(tpl.breakDuration ?? 60));
    setGracePeriod(String(tpl.gracePeriod ?? 15));
    setWeeklyOff(normalizeWeeklyOff(tpl.weeklyOff));
    setErrors({});
  };

  const toggleDay = (day) => {
    setWeeklyOff((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleGoToPreview = (e) => {
    e.preventDefault();
    if (!selectedEmployee) {
      setErrors({ employee: 'Select an employee profile.' });
      return;
    }
    const validation = validateShiftInput(candidateShift);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setStep('confirm');
  };

  const handleConfirmApply = () => {
    if (!selectedEmployee || !recalcPreview) return;
    onApplyMonthShiftUpdate?.({
      employeeId: selectedEmployee.id,
      monthKey,
      newShift: candidateShift,
      recalculateStatus,
      applyToCurrentShift,
      notes: notes.trim(),
      preview: recalcPreview,
    });
  };

  const previewRows = recalcPreview
    ? recordFilter === 'changed'
      ? recalcPreview.changedRecords.filter((r) => r.hasChange)
      : recalcPreview.changedRecords
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 p-0 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up flex w-full max-w-3xl max-h-[94dvh] flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-xs shrink-0">
                <RefreshCw size={14} />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Complete Shift Update
              </h2>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {step === 'edit' ? 'Step 1 of 2' : 'Step 2 of 2 • Confirm'}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
              {step === 'edit'
                ? 'Update shift timing for an entire month and automatically recalculate attendance, punctuality, overtime & reports.'
                : `Review before/after impact for ${selectedEmployee?.name} — ${formatMonthLabel(monthKey)}.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 shrink-0"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {step === 'edit' ? (
            <form id="complete-shift-update-form" onSubmit={handleGoToPreview} className="space-y-4">
              {/* 1. Employee & Target Month Selection */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6">
                    <label
                      htmlFor="csu-employee"
                      className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      <UserCheck size={13} className="text-blue-600" />
                      Employee Profile *
                    </label>
                    <select
                      id="csu-employee"
                      value={selectedEmpId}
                      onChange={(e) => setSelectedEmpId(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      {companyEmployees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.id}) {emp.status !== 'Active' ? '• Inactive' : ''}
                        </option>
                      ))}
                    </select>
                    {errors.employee && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.employee}</p>
                    )}
                  </div>

                  <div className="sm:col-span-4">
                    <label
                      htmlFor="csu-month"
                      className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      <Calendar size={13} className="text-indigo-600" />
                      Target Month *
                    </label>
                    <select
                      id="csu-month"
                      value={selMonth}
                      onChange={(e) => setMonthKey(`${selYear}-${e.target.value}`)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      {MONTH_NAMES.map((mName, idx) => {
                        const m = String(idx + 1).padStart(2, '0');
                        return (
                          <option key={m} value={m}>
                            {mName}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="csu-year"
                      className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      Year
                    </label>
                    <select
                      id="csu-year"
                      value={selYear}
                      onChange={(e) => setMonthKey(`${e.target.value}-${selMonth}`)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Quick Month Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {quickMonthOptions.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setMonthKey(opt.key)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        monthKey === opt.key
                          ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  {isPrevMonth && (
                    <span className="ml-auto rounded-full bg-amber-100 px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      Previous Month
                    </span>
                  )}
                </div>

                {/* Selected Employee & Current Month Shift Card */}
                {selectedEmployee && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar employee={selectedEmployee} size={38} online={selectedEmployee.status === 'Active'} />
                      <div className="min-w-0">
                        <div className="truncate text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                          {selectedEmployee.name}
                        </div>
                        <div className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Current shift in {formatMonthLabel(monthKey)}:{' '}
                          <strong className="text-indigo-700 dark:text-indigo-300">
                            {currentMonthShift ? `${currentMonthShift.name} (${formatShiftTimingLabel(currentMonthShift)})` : 'Not set'}
                          </strong>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                        monthRecordsForEmp.length > 0
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {monthRecordsForEmp.length} record{monthRecordsForEmp.length === 1 ? '' : 's'}
                    </span>
                  </div>
                )}
              </div>

              {/* 2. Quick Presets & Saved Shift Templates */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Quick Shift Preset / Saved Template
                  </label>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SHIFT_TYPES.map((st) => {
                    const Icon = TYPE_ICONS[st] || Clock;
                    const active = type === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => applyPreset(st)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 px-2 text-[11px] font-extrabold transition ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <Icon size={13} />
                        <span>{st.replace(' Shift', '')}</span>
                      </button>
                    );
                  })}
                </div>
                {shifts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {shifts
                      .filter((s) => s.status === 'Active')
                      .map((tpl) => (
                        <button
                          key={tpl.shiftId}
                          type="button"
                          onClick={() => applySavedShiftTemplate(tpl)}
                          className="rounded-lg border border-indigo-200/80 bg-indigo-50/60 px-2.5 py-1 text-[10.5px] font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300"
                        >
                          {tpl.name}: {formatShiftTimingLabel(tpl)}
                        </button>
                      ))}
                  </div>
                )}
              </div>

              {/* 3. Shift Name, Start Time, End Time */}
              <div>
                <label
                  htmlFor="csu-shift-name"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  New Shift Name
                </label>
                <input
                  id="csu-shift-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="e.g. Updated Morning Shift"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-800 dark:text-white ${
                    errors.name ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'
                  }`}
                />
                {errors.name && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-red-600">
                    <AlertCircle size={12} />
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TimePicker12h
                  id="csu-start-time"
                  label="Shift Start Time (AM/PM) *"
                  value={startTime}
                  onChange={(val) => {
                    setStartTime(val);
                    if (errors.startTime || errors.endTime) {
                      setErrors((p) => ({ ...p, startTime: '', endTime: '' }));
                    }
                  }}
                  error={errors.startTime}
                />
                <TimePicker12h
                  id="csu-end-time"
                  label="Shift End Time (AM/PM) *"
                  value={endTime}
                  onChange={(val) => {
                    setEndTime(val);
                    if (errors.endTime) setErrors((p) => ({ ...p, endTime: '' }));
                  }}
                  error={errors.endTime}
                />
              </div>

              {/* 4. Break, Grace, Weekly Off */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="csu-break"
                    className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Break Duration (min)
                  </label>
                  <input
                    id="csu-break"
                    type="number"
                    min="0"
                    max="300"
                    value={breakDuration}
                    onChange={(e) => setBreakDuration(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {errors.breakDuration && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.breakDuration}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="csu-grace"
                    className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Grace Period (min)
                  </label>
                  <input
                    id="csu-grace"
                    type="number"
                    min="0"
                    max="180"
                    value={gracePeriod}
                    onChange={(e) => setGracePeriod(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {errors.gracePeriod && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.gracePeriod}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Weekly Off Days (updates total working days)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_OPTIONS.map((day) => {
                    const active = weeklyOff.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Timing Summary Strip */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-xs font-bold ${
                  previewBreakdown.isOvernight
                    ? 'border-indigo-200 bg-indigo-50/80 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200'
                    : 'border-emerald-200 bg-emerald-50/80 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  {previewBreakdown.isOvernight ? <Moon size={14} /> : <Clock size={14} />}
                  {previewBreakdown.start12h} – {previewBreakdown.end12h}
                  {previewBreakdown.isOvernight ? ' (Overnight +1d)' : ''}
                </span>
                <span>
                  Target: {formatDurationHM(previewBreakdown.expectedWorkMinutes)} • Break:{' '}
                  {previewBreakdown.breakMinutes}m • Grace: {gracePeriod}m
                </span>
              </div>

              {/* 5. Options & History Note */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/60 p-3 text-xs dark:border-blue-900/60 dark:bg-blue-950/30">
                  <input
                    type="checkbox"
                    checked={recalculateStatus}
                    onChange={(e) => setRecalculateStatus(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-blue-600 shrink-0"
                  />
                  <span>
                    <strong className="block text-blue-900 dark:text-blue-200">
                      Recalculate Working Status (Present / Half Day / Absent)
                    </strong>
                    <span className="text-[11px] font-medium text-blue-700/80 dark:text-blue-300/80">
                      Automatically updates working status from net worked hours vs new shift target. Leaves, Holidays &amp; Weekly Offs stay untouched.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/50">
                  <input
                    type="checkbox"
                    checked={applyToCurrentShift}
                    onChange={(e) => setApplyToCurrentShift(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-indigo-600 shrink-0"
                  />
                  <span>
                    <strong className="block text-slate-800 dark:text-slate-200">
                      Also update employee&apos;s ongoing shift for future dates
                    </strong>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Leave unchecked to update only {formatMonthLabel(monthKey)} without changing future shift schedule.
                    </span>
                  </span>
                </label>
              </div>

              <div>
                <label
                  htmlFor="csu-note"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Reason / Audit Note (Saved in Shift History)
                </label>
                <input
                  id="csu-note"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={`e.g. Corrected ${formatMonthLabel(monthKey)} roster shift timing`}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                <Lock size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                <span>
                  Original <strong>punch-in &amp; punch-out times remain unchanged</strong>. No existing attendance records will be deleted. You will confirm all recalculated numbers on the next step.
                </span>
              </div>
            </form>
          ) : (
            /* Step 2: Impact Preview & Confirmation */
            <div className="space-y-4">
              {recalcPreview && (
                <>
                  {/* Shift Change Banner */}
                  <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-blue-50 to-white p-4 dark:border-indigo-900/60 dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-indigo-800 dark:text-indigo-200">
                        <History size={14} />
                        {selectedEmployee?.name} ({selectedEmployee?.id}) • {formatMonthLabel(monthKey)}
                      </span>
                      <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
                        {recalcPreview.affectedCount} records recalculated ({recalcPreview.changedCount} changed)
                      </span>
                    </div>
                    <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 text-xs">
                      <div className="flex-1 rounded-xl border border-slate-200/80 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Previous Shift</div>
                        <div className="font-bold text-slate-700 dark:text-slate-200">
                          {recalcPreview.previousShift?.name || 'Default'}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                          {recalcPreview.previousShift ? formatShiftTimingLabel(recalcPreview.previousShift) : '—'}
                        </div>
                      </div>
                      <ArrowRight size={18} className="hidden sm:block text-blue-600 shrink-0" />
                      <div className="flex-1 rounded-xl border border-blue-300 bg-blue-50/70 px-3 py-2 dark:border-blue-800 dark:bg-blue-950/40">
                        <div className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">New Shift Timing</div>
                        <div className="font-extrabold text-blue-900 dark:text-blue-100">
                          {recalcPreview.newSnapshot.name}
                        </div>
                        <div className="text-[11px] font-bold text-blue-700 dark:text-blue-300 tabular-nums">
                          {formatShiftTimingLabel(recalcPreview.newSnapshot)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Before vs After KPI Comparison Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {[
                      {
                        label: 'Late Entry',
                        before: recalcPreview.before.lateCount,
                        after: recalcPreview.after.lateCount,
                        higherIsGood: false,
                        sub: `${recalcPreview.after.totalLateMinutes}m total`,
                      },
                      {
                        label: 'Early Exit',
                        before: recalcPreview.before.earlyExitCount,
                        after: recalcPreview.after.earlyExitCount,
                        higherIsGood: false,
                        sub: `${recalcPreview.after.totalEarlyExitMinutes}m total`,
                      },
                      {
                        label: 'Overtime',
                        before: recalcPreview.before.totalOvertimeMinutes,
                        after: recalcPreview.after.totalOvertimeMinutes,
                        formatter: formatDurationHM,
                        higherIsGood: true,
                        icon: Flame,
                      },
                      {
                        label: 'Working Hours',
                        before: recalcPreview.before.totalWorkingMinutes,
                        after: recalcPreview.after.totalWorkingMinutes,
                        formatter: formatDurationHM,
                        higherIsGood: true,
                      },
                      {
                        label: 'Attendance %',
                        before: recalcPreview.before.attendancePct,
                        after: recalcPreview.after.attendancePct,
                        formatter: (v) => `${v}%`,
                        higherIsGood: true,
                      },
                      {
                        label: 'Present',
                        before: recalcPreview.before.presentDays,
                        after: recalcPreview.after.presentDays,
                        higherIsGood: true,
                      },
                      {
                        label: 'Half Day',
                        before: recalcPreview.before.halfDays,
                        after: recalcPreview.after.halfDays,
                        higherIsGood: false,
                      },
                      {
                        label: 'Absent',
                        before: recalcPreview.before.absentDays,
                        after: recalcPreview.after.absentDays,
                        higherIsGood: false,
                      },
                      {
                        label: 'Worked / W.Days',
                        before: recalcPreview.before.workedDays,
                        after: recalcPreview.after.workedDays,
                        formatter: (v) => `${v}d`,
                        higherIsGood: true,
                        sub: `of ${recalcPreview.after.scheduledWorkingDays} sched.`,
                      },
                      {
                        label: 'Earned Salary',
                        before: recalcPreview.before.totalEarnedSalary,
                        after: recalcPreview.after.totalEarnedSalary,
                        formatter: (v) => formatCurrency(v),
                        higherIsGood: true,
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-xl border border-slate-200/80 bg-white p-2.5 sm:p-3 dark:border-slate-800 dark:bg-slate-800/60"
                      >
                        <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                          {card.label}
                        </div>
                        <div className="mt-1 text-sm">
                          <DeltaPill
                            before={card.before}
                            after={card.after}
                            formatter={card.formatter}
                            higherIsGood={card.higherIsGood}
                          />
                        </div>
                        {card.sub && (
                          <div className="mt-0.5 text-[10px] font-semibold text-slate-400">
                            {card.sub}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Per-record Preview */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Attendance Records Preview
                      </h3>
                      <div className="flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold dark:bg-slate-800">
                        <button
                          type="button"
                          onClick={() => setRecordFilter('changed')}
                          className={`rounded-lg px-2.5 py-1 transition ${
                            recordFilter === 'changed'
                              ? 'bg-white text-blue-700 shadow-2xs dark:bg-slate-700 dark:text-white'
                              : 'text-slate-500'
                          }`}
                        >
                          Changed ({recalcPreview.changedCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setRecordFilter('all')}
                          className={`rounded-lg px-2.5 py-1 transition ${
                            recordFilter === 'all'
                              ? 'bg-white text-blue-700 shadow-2xs dark:bg-slate-700 dark:text-white'
                              : 'text-slate-500'
                          }`}
                        >
                          All ({recalcPreview.affectedCount})
                        </button>
                      </div>
                    </div>

                    {recalcPreview.affectedCount === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs font-semibold text-slate-500 dark:border-slate-700">
                        No existing attendance records found in {formatMonthLabel(monthKey)} for{' '}
                        {selectedEmployee?.name}. Confirming will still save this shift timing in history for that month.
                      </div>
                    ) : previewRows.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-center text-xs font-semibold text-slate-500 dark:border-slate-700">
                        No individual metrics changed, though shift snapshots will stay synced.
                      </div>
                    ) : (
                      <>
                        {/* Mobile cards */}
                        <div className="space-y-2 max-h-60 overflow-y-auto md:hidden pr-0.5">
                          {previewRows.map((row) => {
                            const statusMeta = STATUS_META[row.after.status] || STATUS_META.Present;
                            return (
                              <div
                                key={row.id}
                                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-[11px] space-y-1.5 dark:border-slate-800 dark:bg-slate-800/50"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-extrabold text-slate-900 dark:text-white">
                                    {formatDisplayDate(row.date)}
                                  </span>
                                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusMeta.badge}`}>
                                    {row.statusChanged
                                      ? `${row.before.status} → ${row.after.status}`
                                      : row.after.status}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 tabular-nums">
                                  <Lock size={10} className="text-emerald-600 shrink-0" />
                                  <span>
                                    {row.checkIn || '—'} → {row.checkOut || '—'}
                                  </span>
                                  <span className="ml-auto font-bold text-slate-800 dark:text-slate-200">
                                    {row.after.workingMinutes > 0
                                      ? formatDurationHM(row.after.workingMinutes)
                                      : '—'}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {row.after.punctualityStatus && (
                                    <span className="rounded bg-white px-1.5 py-0.5 font-bold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                                      In: {row.before.punctualityStatus || '—'} →{' '}
                                      <strong>
                                        {row.after.punctualityStatus}
                                        {row.after.lateByMinutes > 0 ? ` +${row.after.lateByMinutes}m` : ''}
                                      </strong>
                                    </span>
                                  )}
                                  {(row.before.earlyCheckoutMinutes > 0 ||
                                    row.after.earlyCheckoutMinutes > 0) && (
                                    <span className="rounded bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                      Early Exit: {row.before.earlyCheckoutMinutes}m →{' '}
                                      {row.after.earlyCheckoutMinutes}m
                                    </span>
                                  )}
                                  {(row.before.overtimeMinutes > 0 ||
                                    row.after.overtimeMinutes > 0) && (
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                      OT: {formatDurationHM(row.before.overtimeMinutes)} →{' '}
                                      {formatDurationHM(row.after.overtimeMinutes)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Desktop Table */}
                        <div className="hidden md:block max-h-64 overflow-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
                          <table className="w-full min-w-[660px] text-left text-[11.5px]">
                            <thead className="sticky top-0 bg-slate-100 text-[10px] font-bold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              <tr>
                                <th className="py-2 px-3">Date</th>
                                <th className="py-2 px-3">Original Punch (Locked)</th>
                                <th className="py-2 px-3">Status</th>
                                <th className="py-2 px-3">Late Entry</th>
                                <th className="py-2 px-3">Early Exit</th>
                                <th className="py-2 px-3">Hours / OT</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                              {previewRows.map((row) => (
                                <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                  <td className="py-2 px-3 font-bold text-slate-800 dark:text-white whitespace-nowrap">
                                    {formatDisplayDate(row.date)}
                                  </td>
                                  <td className="py-2 px-3 whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                                    <span className="inline-flex items-center gap-1">
                                      <Lock size={11} className="text-emerald-600 shrink-0" />
                                      {row.checkIn || '—'} → {row.checkOut || '—'}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 whitespace-nowrap">
                                    {row.statusChanged ? (
                                      <span className="inline-flex items-center gap-1 font-extrabold text-blue-700 dark:text-blue-300">
                                        <span className="line-through text-slate-400 font-medium">
                                          {row.before.status}
                                        </span>
                                        <ArrowRight size={10} />
                                        {row.after.status}
                                      </span>
                                    ) : (
                                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                                        {row.after.status}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 whitespace-nowrap">
                                    {row.punctualityChanged ? (
                                      <span className="inline-flex items-center gap-1 font-bold">
                                        <span className="text-slate-400 line-through">
                                          {row.before.punctualityStatus || '—'}
                                          {row.before.lateByMinutes > 0
                                            ? ` +${row.before.lateByMinutes}m`
                                            : ''}
                                        </span>
                                        <ArrowRight size={10} className="text-slate-400" />
                                        <span
                                          className={
                                            row.after.punctualityStatus === 'Late'
                                              ? 'text-orange-600'
                                              : 'text-emerald-600'
                                          }
                                        >
                                          {row.after.punctualityStatus || '—'}
                                          {row.after.lateByMinutes > 0
                                            ? ` +${row.after.lateByMinutes}m`
                                            : ''}
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="text-slate-500">
                                        {row.after.punctualityStatus || '—'}
                                        {row.after.lateByMinutes > 0 ? ` +${row.after.lateByMinutes}m` : ''}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 whitespace-nowrap">
                                    {row.earlyExitChanged ? (
                                      <span className="inline-flex items-center gap-1 font-bold">
                                        <span className="text-slate-400 line-through">
                                          {row.before.earlyCheckoutMinutes > 0
                                            ? `${row.before.earlyCheckoutMinutes}m`
                                            : '0m'}
                                        </span>
                                        <ArrowRight size={10} className="text-slate-400" />
                                        <span
                                          className={
                                            row.after.earlyCheckoutMinutes > 0
                                              ? 'text-rose-600 inline-flex items-center gap-0.5'
                                              : 'text-emerald-600'
                                          }
                                        >
                                          {row.after.earlyCheckoutMinutes > 0 && <LogOut size={10} />}
                                          {row.after.earlyCheckoutMinutes > 0
                                            ? `${row.after.earlyCheckoutMinutes}m`
                                            : 'None'}
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="text-slate-500">
                                        {row.after.earlyCheckoutMinutes > 0
                                          ? `${row.after.earlyCheckoutMinutes}m`
                                          : '—'}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 whitespace-nowrap tabular-nums">
                                    <span className="font-bold text-slate-800 dark:text-slate-200">
                                      {row.after.workingMinutes > 0
                                        ? formatDurationHM(row.after.workingMinutes)
                                        : '—'}
                                    </span>
                                    {row.overtimeChanged ? (
                                      <div className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                                        OT: {formatDurationHM(row.before.overtimeMinutes)} →{' '}
                                        {formatDurationHM(row.after.overtimeMinutes)}
                                      </div>
                                    ) : row.after.overtimeMinutes > 0 ? (
                                      <div className="text-[10px] font-bold text-emerald-600">
                                        OT +{formatDurationHM(row.after.overtimeMinutes)}
                                      </div>
                                    ) : null}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Confirmation Notice */}
                  <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs font-semibold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                    <div>
                      Confirming will immediately apply these recalculated values across{' '}
                      <strong>Dashboard cards, Charts, Attendance Ledger, Reports &amp; Excel Exports</strong>, preserve all original punch-in/out times, keep all records intact, and log this change in Shift History.
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6 dark:border-slate-800 shrink-0 bg-white sm:rounded-b-3xl dark:bg-slate-900">
          {step === 'edit' ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="complete-shift-update-form"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-blue-600/25 active:scale-95 transition"
              >
                Preview Impact &amp; Confirm
                <ArrowRight size={15} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep('edit')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                <ArrowLeft size={14} />
                Edit Timing
              </button>
              <button
                type="button"
                onClick={handleConfirmApply}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 active:scale-95 transition"
              >
                <CheckCircle2 size={16} />
                Confirm &amp; Apply Shift Update
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
