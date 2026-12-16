import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Trash2, X } from 'lucide-react';
import {
  ATTENDANCE_STATUSES,
  STATUS_META,
  formatCurrency,
  getDayUnits,
  getEffectiveDailyRate,
} from '../utils/salaryCalculations';

export function AttendanceFormModal({
  isOpen,
  employees,
  existingRecords,
  initialEmployeeId,
  initialDate,
  policy,
  onClose,
  onSave,
  onDelete,
}) {
  const [employeeId, setEmployeeId] = useState(initialEmployeeId || '');
  const [date, setDate] = useState(initialDate || '');
  const [status, setStatus] = useState('Present');
  const [checkIn, setCheckIn] = useState('09:15 AM');
  const [checkOut, setCheckOut] = useState('06:00 PM');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const empId = initialEmployeeId || employees[0]?.id || '';
    const dt = initialDate || '';
    setEmployeeId(empId);
    setDate(dt);

    const match = existingRecords.find(
      (r) => r.employeeId === empId && r.date === dt
    );
    if (match) {
      setStatus(match.status);
      setCheckIn(match.checkIn || '');
      setCheckOut(match.checkOut || '');
      setNotes(match.notes || '');
    } else {
      setStatus('Present');
      setCheckIn('09:15 AM');
      setCheckOut('06:00 PM');
      setNotes('');
    }
  }, [isOpen, initialEmployeeId, initialDate, employees, existingRecords]);

  if (!isOpen) return null;

  const selectedEmployee = employees.find((e) => e.id === employeeId);
  const existingRecord = existingRecords.find(
    (r) => r.employeeId === employeeId && r.date === date
  );

  const effectiveRate = getEffectiveDailyRate(selectedEmployee, date);
  const units = getDayUnits(status, policy);
  const previewEarning = Math.round(effectiveRate * units * 100) / 100;

  const handleEmployeeOrDateChange = (nextEmpId, nextDate) => {
    setEmployeeId(nextEmpId);
    setDate(nextDate);
    const found = existingRecords.find(
      (r) => r.employeeId === nextEmpId && r.date === nextDate
    );
    if (found) {
      setStatus(found.status);
      setCheckIn(found.checkIn || '');
      setCheckOut(found.checkOut || '');
      setNotes(found.notes || '');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!employeeId || !date) return;
    onSave({
      employeeId,
      date,
      status,
      checkIn: status === 'Present' || status === 'Half Day' ? checkIn : '',
      checkOut: status === 'Present' || status === 'Half Day' ? checkOut : '',
      notes,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {existingRecord ? 'Edit Attendance Record' : 'Mark Attendance'}
            </h2>
            <p className="text-xs text-slate-500">
              Daily salary recalculates automatically on save
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {existingRecord && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-600" />
              <span>
                Attendance already marked for this date ({existingRecord.status}). Saving
                will update this record without creating a duplicate.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Employee</label>
              <select
                value={employeeId}
                onChange={(e) => handleEmployeeOrDateChange(e.target.value, date)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => handleEmployeeOrDateChange(employeeId, e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700">
              Attendance Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ATTENDANCE_STATUSES.map((st) => {
                const active = status === st;
                const meta = STATUS_META[st];
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-600/15'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.dot }}
                      />
                      {st}
                    </span>
                    {active && <Check size={14} className="text-blue-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          {(status === 'Present' || status === 'Half Day') && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Check In</label>
                <input
                  type="text"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Check Out</label>
                <input
                  type="text"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional remarks..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Automatic Calculation Preview */}
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Daily Rate × Attendance Units</span>
              <span>
                {formatCurrency(effectiveRate)} × {units} day
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                Calculated Daily Earning
              </span>
              <span className="text-lg font-extrabold text-blue-700">
                {formatCurrency(previewEarning)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {existingRecord ? (
              <button
                type="button"
                onClick={() => onDelete(existingRecord.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                <Trash2 size={14} />
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 hover:brightness-105"
              >
                {existingRecord ? 'Update Attendance' : 'Save Attendance'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
