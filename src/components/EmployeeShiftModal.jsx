import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Moon,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { TimePicker12h } from './TimePicker12h';
import {
  SHIFT_PRESETS,
  SHIFT_TYPES,
  WEEKDAY_OPTIONS,
  buildEmployeeShiftAssignment,
  formatDurationHM,
  formatShiftTimingLabel,
  getShiftDurationBreakdown,
  normalizeWeeklyOff,
  validateEmployeeShiftInput,
} from '../utils/shiftUtils';

const TYPE_ICONS = {
  'Morning Shift': Sunrise,
  'Evening Shift': Sunset,
  'Night Shift': Moon,
  'Custom Shift': SlidersHorizontal,
};

/**
 * Individual Employee Shift Assignment & Custom Shift Editor Modal.
 * Supports:
 * - Assigning any saved company shift template
 * - Creating a custom shift directly inside the employee profile
 * - Modifying start/end (12h AM/PM), break, grace, weekly off, status
 * - Effective From & optional Effective Until date
 * - Optionally saving new custom shifts to the shared Shift Library
 */
export function EmployeeShiftModal({
  isOpen,
  employee,
  shifts = [],
  todayDate,
  initialMode = 'edit', // 'assign' | 'edit' | 'custom'
  onClose,
  onOpenMonthShiftUpdate,
  onSaveEmployeeShift,
}) {
  const [configMode, setConfigMode] = useState(initialMode); // 'template' | 'custom'
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [name, setName] = useState('Morning Shift');
  const [type, setType] = useState('Morning Shift');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [breakDuration, setBreakDuration] = useState('60');
  const [gracePeriod, setGracePeriod] = useState('15');
  const [weeklyOff, setWeeklyOff] = useState(['Sunday']);
  const [effectiveFrom, setEffectiveFrom] = useState(todayDate);
  const [effectiveUntil, setEffectiveUntil] = useState('');
  const [status, setStatus] = useState('Active');
  const [notes, setNotes] = useState('');
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen || !employee) return;
    const current = employee.assignedShift;
    const modeResolved = initialMode === 'assign' ? 'template' : 'custom';
    setConfigMode(modeResolved);

    if (initialMode === 'custom') {
      const preset = SHIFT_PRESETS['Custom Shift'];
      setSelectedTemplateId('');
      setName(`${employee.name.split(' ')[0]}'s Custom Shift`);
      setType('Custom Shift');
      setStartTime(preset.startTime);
      setEndTime(preset.endTime);
      setBreakDuration(String(preset.breakDuration));
      setGracePeriod(String(preset.gracePeriod));
      setWeeklyOff([...preset.weeklyOff]);
      setEffectiveFrom(todayDate);
      setEffectiveUntil('');
      setStatus('Active');
      setNotes('');
      setSaveToLibrary(true);
    } else if (current) {
      setSelectedTemplateId(current.shiftId || shifts[0]?.shiftId || '');
      setName(current.name || 'Morning Shift');
      setType(current.type || 'Custom Shift');
      setStartTime(current.startTime || '09:00');
      setEndTime(current.endTime || '18:00');
      setBreakDuration(String(current.breakDuration ?? 60));
      setGracePeriod(String(current.gracePeriod ?? 15));
      setWeeklyOff(normalizeWeeklyOff(current.weeklyOff));
      setEffectiveFrom(todayDate);
      setEffectiveUntil(current.effectiveUntil || '');
      setStatus(current.status || 'Active');
      setNotes('');
      setSaveToLibrary(false);
    } else {
      const fallback = shifts[0] || SHIFT_PRESETS['Morning Shift'];
      setSelectedTemplateId(fallback.shiftId || '');
      setName(fallback.name || 'Morning Shift');
      setType(fallback.type || 'Morning Shift');
      setStartTime(fallback.startTime || '09:00');
      setEndTime(fallback.endTime || '18:00');
      setBreakDuration(String(fallback.breakDuration ?? 60));
      setGracePeriod(String(fallback.gracePeriod ?? 15));
      setWeeklyOff(normalizeWeeklyOff(fallback.weeklyOff));
      setEffectiveFrom(todayDate);
      setEffectiveUntil('');
      setStatus('Active');
      setNotes('');
      setSaveToLibrary(false);
    }
    setErrors({});
  }, [isOpen, employee, shifts, todayDate, initialMode]);

  const preview = useMemo(
    () =>
      getShiftDurationBreakdown({
        startTime,
        endTime,
        breakDuration: Number(breakDuration || 0),
      }),
    [startTime, endTime, breakDuration]
  );

  if (!isOpen || !employee) return null;

  const handleSelectTemplate = (shiftId) => {
    setSelectedTemplateId(shiftId);
    const tpl = shifts.find((s) => s.shiftId === shiftId);
    if (tpl) {
      setName(tpl.name);
      setType(tpl.type);
      setStartTime(tpl.startTime);
      setEndTime(tpl.endTime);
      setBreakDuration(String(tpl.breakDuration ?? 60));
      setGracePeriod(String(tpl.gracePeriod ?? 15));
      setWeeklyOff(normalizeWeeklyOff(tpl.weeklyOff));
      setErrors({});
    }
  };

  const applyTypePreset = (nextType) => {
    setType(nextType);
    const preset = SHIFT_PRESETS[nextType];
    if (preset) {
      if (configMode === 'custom') {
        setName(nextType === 'Custom Shift' ? `${employee.name.split(' ')[0]}'s Custom Shift` : preset.name);
      }
      setStartTime(preset.startTime);
      setEndTime(preset.endTime);
      setBreakDuration(String(preset.breakDuration));
      setGracePeriod(String(preset.gracePeriod));
      setWeeklyOff([...preset.weeklyOff]);
      setErrors({});
    }
  };

  const toggleDay = (day) => {
    setWeeklyOff((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const candidate = {
      shiftId:
        configMode === 'template' && selectedTemplateId
          ? selectedTemplateId
          : `CSH_${employee.id}_${Date.now()}`,
      name: name.trim(),
      type,
      startTime,
      endTime,
      breakDuration: Number(breakDuration || 0),
      gracePeriod: Number(gracePeriod || 0),
      weeklyOff,
      effectiveFrom,
      effectiveUntil,
      status,
      notes: notes.trim(),
    };

    const validation = validateEmployeeShiftInput(candidate);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const assignment = buildEmployeeShiftAssignment(candidate);
    onSaveEmployeeShift?.(employee.id, assignment, {
      changeDate: todayDate,
      saveToLibrary: configMode === 'custom' && saveToLibrary,
      notes: notes.trim(),
    });
  };

  const activeTemplates = shifts.filter((s) => s.status === 'Active');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-xl max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Individual Shift Settings
            </h2>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              {employee.name} ({employee.id}) — Independent schedule
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
          {[
            { id: 'template', label: 'Assign Saved Shift' },
            { id: 'custom', label: 'Custom / Modify Shift' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setConfigMode(m.id)}
              className={`rounded-xl py-2 text-xs font-extrabold transition ${
                configMode === m.id
                  ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {configMode === 'template' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Select Shift Template
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(activeTemplates.length > 0 ? activeTemplates : shifts).map((tpl) => {
                  const selected = selectedTemplateId === tpl.shiftId;
                  return (
                    <button
                      key={tpl.shiftId}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.shiftId)}
                      className={`rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
                        selected
                          ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500/15 dark:bg-blue-950/50'
                          : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {tpl.name}
                        </span>
                        {selected && <Check size={14} className="text-blue-600" />}
                      </div>
                      <div className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {formatShiftTimingLabel(tpl)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {configMode === 'custom' && (
            <>
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Quick Shift Preset
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SHIFT_TYPES.map((st) => {
                    const Icon = TYPE_ICONS[st] || Clock;
                    const active = type === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => applyTypePreset(st)}
                        className={`flex flex-col items-center gap-1 rounded-2xl border py-2 text-[11px] font-extrabold transition ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-slate-200 bg-slate-50/60 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <Icon size={15} />
                        <span>{st.replace(' Shift', '')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="emp-shift-name"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Shift Name
                </label>
                <input
                  id="emp-shift-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="e.g. Evening Support Shift"
                  className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-800 dark:text-white ${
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
                  id="emp-shift-start"
                  label="Start Time (AM/PM)"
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
                  id="emp-shift-end"
                  label="End Time (AM/PM)"
                  value={endTime}
                  onChange={(val) => {
                    setEndTime(val);
                    if (errors.endTime) setErrors((p) => ({ ...p, endTime: '' }));
                  }}
                  error={errors.endTime}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="emp-shift-break"
                    className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Break Duration (min)
                  </label>
                  <input
                    id="emp-shift-break"
                    type="number"
                    min="0"
                    max="300"
                    value={breakDuration}
                    onChange={(e) => setBreakDuration(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {errors.breakDuration && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">
                      {errors.breakDuration}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="emp-shift-grace"
                    className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Grace Period (min)
                  </label>
                  <input
                    id="emp-shift-grace"
                    type="number"
                    min="0"
                    max="180"
                    value={gracePeriod}
                    onChange={(e) => setGracePeriod(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {errors.gracePeriod && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">
                      {errors.gracePeriod}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Weekly Off Days
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_OPTIONS.map((day) => {
                    const selected = weeklyOff.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          selected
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
            </>
          )}

          {/* Live Summary Banner */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-xs font-bold ${
              preview.isOvernight
                ? 'border-indigo-200 bg-indigo-50/70 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200'
                : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
            }`}
          >
            <span className="flex items-center gap-1.5">
              {preview.isOvernight ? <Moon size={14} /> : <Clock size={14} />}
              {preview.start12h} – {preview.end12h}
              {preview.isOvernight ? ' (Overnight)' : ''}
            </span>
            <span>
              Net: {formatDurationHM(preview.expectedWorkMinutes)} • Break: {preview.breakMinutes}m • Grace: {gracePeriod}m
            </span>
          </div>

          {/* Effective From & Effective Until Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="emp-shift-from"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Effective From Date *
              </label>
              <input
                id="emp-shift-from"
                type="date"
                value={effectiveFrom}
                onChange={(e) => {
                  setEffectiveFrom(e.target.value);
                  if (errors.effectiveFrom) setErrors((p) => ({ ...p, effectiveFrom: '' }));
                }}
                className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-800 dark:text-white ${
                  errors.effectiveFrom ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'
                }`}
              />
              {errors.effectiveFrom && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  {errors.effectiveFrom}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="emp-shift-until"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Effective Until (Optional)
              </label>
              <input
                id="emp-shift-until"
                type="date"
                value={effectiveUntil}
                onChange={(e) => {
                  setEffectiveUntil(e.target.value);
                  if (errors.effectiveUntil) setErrors((p) => ({ ...p, effectiveUntil: '' }));
                }}
                className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-800 dark:text-white ${
                  errors.effectiveUntil ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'
                }`}
              />
              {errors.effectiveUntil && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  {errors.effectiveUntil}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Status
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
                {['Active', 'Inactive'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`rounded-xl py-2 text-xs font-extrabold transition ${
                      status === st
                        ? st === 'Active'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-700 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="emp-shift-note"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Change Note (Optional)
              </label>
              <input
                id="emp-shift-note"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Reason for shift change..."
                className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {configMode === 'custom' && (
            <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-blue-200/70 bg-blue-50/60 p-3 text-xs font-bold text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
              <input
                type="checkbox"
                checked={saveToLibrary}
                onChange={(e) => setSaveToLibrary(e.target.checked)}
                className="h-4 w-4 accent-blue-600"
              />
              <span>Also save this custom shift to the company Shift Library for reuse</span>
            </label>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl bg-slate-50 p-3 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
            <div className="flex items-start gap-2">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>
                Only affects <strong>{employee.name}</strong> and future attendance from{' '}
                <strong>{effectiveFrom || todayDate}</strong>.
              </span>
            </div>
            {onOpenMonthShiftUpdate && (
              <button
                type="button"
                onClick={() => onOpenMonthShiftUpdate(employee.id)}
                className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-extrabold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                <RefreshCw size={11} />
                Update Previous Month
              </button>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 active:scale-95 transition"
            >
              <Check size={16} />
              Save Employee Shift
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
