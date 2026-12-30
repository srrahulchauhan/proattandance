import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Moon,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { TimePicker12h } from './TimePicker12h';
import {
  SHIFT_PRESETS,
  SHIFT_TYPES,
  WEEKDAY_OPTIONS,
  formatDurationHM,
  getShiftDurationBreakdown,
  normalizeWeeklyOff,
  validateShiftInput,
} from '../utils/shiftUtils';

const TYPE_ICONS = {
  'Morning Shift': Sunrise,
  'Evening Shift': Sunset,
  'Night Shift': Moon,
  'Custom Shift': SlidersHorizontal,
};

export function ShiftFormModal({
  isOpen,
  mode = 'add',
  shift = null,
  companyId = '',
  generatedShiftId = 'SHIFT004',
  onClose,
  onSave,
}) {
  const [name, setName] = useState('Morning Shift');
  const [type, setType] = useState('Morning Shift');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [breakDuration, setBreakDuration] = useState('60');
  const [gracePeriod, setGracePeriod] = useState('15');
  const [weeklyOff, setWeeklyOff] = useState(['Sunday']);
  const [status, setStatus] = useState('Active');
  const [notes, setNotes] = useState('');
  const [setAsActive, setSetAsActive] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && shift) {
      setName(shift.name || '');
      setType(shift.type || 'Custom Shift');
      setStartTime(shift.startTime || '09:00');
      setEndTime(shift.endTime || '18:00');
      setBreakDuration(String(shift.breakDuration ?? 60));
      setGracePeriod(String(shift.gracePeriod ?? 15));
      setWeeklyOff(normalizeWeeklyOff(shift.weeklyOff));
      setStatus(shift.status || 'Active');
      setNotes(shift.notes || '');
      setSetAsActive(false);
    } else {
      const preset = SHIFT_PRESETS['Morning Shift'];
      setName(preset.name);
      setType(preset.type);
      setStartTime(preset.startTime);
      setEndTime(preset.endTime);
      setBreakDuration(String(preset.breakDuration));
      setGracePeriod(String(preset.gracePeriod));
      setWeeklyOff([...preset.weeklyOff]);
      setStatus('Active');
      setNotes('');
      setSetAsActive(false);
    }
    setErrors({});
  }, [isOpen, mode, shift]);

  const preview = useMemo(
    () =>
      getShiftDurationBreakdown({
        startTime,
        endTime,
        breakDuration: Number(breakDuration || 0),
      }),
    [startTime, endTime, breakDuration]
  );

  if (!isOpen) return null;

  const applyTypePreset = (nextType) => {
    setType(nextType);
    const preset = SHIFT_PRESETS[nextType];
    if (preset && mode === 'add') {
      setName(nextType === 'Custom Shift' ? 'Custom Shift' : preset.name);
      setStartTime(preset.startTime);
      setEndTime(preset.endTime);
      setBreakDuration(String(preset.breakDuration));
      setGracePeriod(String(preset.gracePeriod));
      setWeeklyOff([...preset.weeklyOff]);
    }
  };

  const toggleWeeklyOffDay = (day) => {
    setWeeklyOff((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      shiftId: mode === 'edit' && shift?.shiftId ? shift.shiftId : generatedShiftId,
      companyId: shift?.companyId || companyId,
      name: name.trim(),
      type,
      startTime,
      endTime,
      breakDuration: Number(breakDuration || 0),
      gracePeriod: Number(gracePeriod || 0),
      weeklyOff,
      status,
      notes: notes.trim(),
      createdAt: shift?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const validation = validateShiftInput(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    onSave?.(payload, { setAsActive: setAsActive && status === 'Active' });
  };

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
              {mode === 'edit' ? 'Modify Shift' : 'Create New Shift'}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Configure 12-hour AM/PM shift timings, break, grace period &amp; weekly off
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close shift modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Shift Type Presets */}
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Shift Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SHIFT_TYPES.map((st) => {
                const Icon = TYPE_ICONS[st] || Sun;
                const active = type === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => applyTypePreset(st)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 text-center text-[11px] font-extrabold transition active:scale-95 ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/15 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Icon size={16} />
                    <span>{st.replace(' Shift', '')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shift Name */}
          <div>
            <label
              htmlFor="shift-name-input"
              className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Shift Name
            </label>
            <input
              id="shift-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="e.g. Morning Shift, Support Night Shift"
              className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm font-semibold transition focus:outline-none dark:bg-slate-800 dark:text-white ${
                errors.name
                  ? 'border-red-400 ring-2 ring-red-500/15'
                  : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700'
              }`}
            />
            {errors.name && (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-red-600">
                <AlertCircle size={12} />
                {errors.name}
              </p>
            )}
          </div>

          {/* Start & End Times (12-Hour AM/PM) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TimePicker12h
              id="shift-start-time"
              label="Shift Start Time"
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
              id="shift-end-time"
              label="Shift End Time"
              value={endTime}
              onChange={(val) => {
                setEndTime(val);
                if (errors.endTime) setErrors((p) => ({ ...p, endTime: '' }));
              }}
              error={errors.endTime}
            />
          </div>

          {/* Live Duration & Overnight Summary */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-xs ${
              preview.isOvernight
                ? 'border-indigo-200 bg-indigo-50/70 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200'
                : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2 font-extrabold">
              {preview.isOvernight ? <Moon size={15} /> : <Clock size={15} />}
              <span>
                {preview.start12h} – {preview.end12h}
                {preview.isOvernight ? ' (Overnight Shift)' : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 font-bold">
              <span className="rounded-lg bg-white/80 px-2 py-0.5 dark:bg-slate-900/70">
                Gross: {formatDurationHM(preview.grossMinutes)}
              </span>
              <span className="rounded-lg bg-white/80 px-2 py-0.5 dark:bg-slate-900/70">
                Net Target: {formatDurationHM(preview.expectedWorkMinutes)}
              </span>
            </div>
          </div>

          {/* Break Duration & Grace Period */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="shift-break-input"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Break Duration (min)
              </label>
              <input
                id="shift-break-input"
                type="number"
                min="0"
                max="300"
                value={breakDuration}
                onChange={(e) => {
                  setBreakDuration(e.target.value);
                  if (errors.breakDuration) {
                    setErrors((p) => ({ ...p, breakDuration: '' }));
                  }
                }}
                className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm font-bold dark:bg-slate-800 dark:text-white ${
                  errors.breakDuration
                    ? 'border-red-400'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              />
              {errors.breakDuration && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  {errors.breakDuration}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="shift-grace-input"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Grace Period (min)
              </label>
              <input
                id="shift-grace-input"
                type="number"
                min="0"
                max="180"
                value={gracePeriod}
                onChange={(e) => {
                  setGracePeriod(e.target.value);
                  if (errors.gracePeriod) {
                    setErrors((p) => ({ ...p, gracePeriod: '' }));
                  }
                }}
                className={`w-full rounded-2xl border px-3.5 py-2.5 text-sm font-bold dark:bg-slate-800 dark:text-white ${
                  errors.gracePeriod
                    ? 'border-red-400'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              />
              {errors.gracePeriod && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  {errors.gracePeriod}
                </p>
              )}
            </div>
          </div>

          {/* Weekly Off Selection */}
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
                    onClick={() => toggleWeeklyOffDay(day)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Shift Status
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
                htmlFor="shift-notes-input"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Notes (Optional)
              </label>
              <input
                id="shift-notes-input"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Shift policy or team note..."
                className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {status === 'Active' && (
            <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-blue-200/70 bg-blue-50/60 p-3 text-xs font-bold text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
              <input
                type="checkbox"
                checked={setAsActive}
                onChange={(e) => setSetAsActive(e.target.checked)}
                className="h-4 w-4 accent-blue-600"
              />
              <span>Immediately set as the active shift (logs entry in Shift History)</span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 active:scale-95 transition"
            >
              <Check size={16} />
              {mode === 'edit' ? 'Save Changes' : 'Create Shift'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
