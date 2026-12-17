import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Trash2, X } from 'lucide-react';
import { ATTENDANCE_STATUSES, STATUS_META } from '../utils/salaryCalculations';

export function AttendanceFormModal({
  isOpen,
  company,
  employees,
  existingRecords,
  initialEmployeeId,
  initialDate,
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

  const activeEmployees = employees.filter(
    (e) => e.companyId === company?.companyId && e.status === 'Active'
  );

  useEffect(() => {
    if (!isOpen) return;
    const empId = initialEmployeeId || activeEmployees[0]?.id || '';
    const dt = initialDate || '';
    setEmployeeId(empId);
    setDate(dt);

    const match = existingRecords.find(
      (r) =>
        r.companyId === company?.companyId &&
        r.employeeId === empId &&
        r.date === dt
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
  }, [isOpen, initialEmployeeId, initialDate, company?.companyId, existingRecords]);

  if (!isOpen) return null;

  const isCompanyInactive = company?.status === 'Inactive';
  const existingRecord = existingRecords.find(
    (r) =>
      r.companyId === company?.companyId &&
      r.employeeId === employeeId &&
      r.date === date
  );

  const selectedEmp = employees.find((e) => e.id === employeeId);
  const isEmpInactive = selectedEmp?.status === 'Inactive';
  const blocked = isCompanyInactive || (isEmpInactive && !existingRecord);

  const handleEmployeeOrDateChange = (nextEmpId, nextDate) => {
    setEmployeeId(nextEmpId);
    setDate(nextDate);
    const found = existingRecords.find(
      (r) =>
        r.companyId === company?.companyId &&
        r.employeeId === nextEmpId &&
        r.date === nextDate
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
    if (!employeeId || !date || blocked) return;
    onSave({
      companyId: company.companyId,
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {existingRecord ? 'Edit Attendance' : 'Mark Attendance'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {blocked && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>
                {isCompanyInactive
                  ? 'Inactive company: new attendance marking is disabled.'
                  : 'Inactive employee: reactivate employee before marking attendance.'}
              </span>
            </div>
          )}

          {existingRecord && !blocked && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-600" />
              <span>
                Already marked ({existingRecord.status}) — saving updates this record.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Employee
              </label>
              <select
                value={employeeId}
                onChange={(e) => handleEmployeeOrDateChange(e.target.value, date)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {activeEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.id})
                  </option>
                ))}
                {selectedEmp && selectedEmp.status === 'Inactive' && (
                  <option value={selectedEmp.id}>
                    {selectedEmp.name} ({selectedEmp.id} • Inactive)
                  </option>
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => handleEmployeeOrDateChange(employeeId, e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ATTENDANCE_STATUSES.map((st) => {
                const active = status === st;
                const meta = STATUS_META[st];
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={blocked}
                    onClick={() => setStatus(st)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-600/15 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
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
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Check In
                </label>
                <input
                  type="text"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Check Out
                </label>
                <input
                  type="text"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional remarks..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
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
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={blocked}
                className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 disabled:opacity-50"
              >
                {existingRecord ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
