import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Fingerprint,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { getTodayISO } from '../utils/dateUtils';
import {
  ATTENDANCE_STATUSES,
  STATUS_META,
  getDayUnits,
} from '../utils/salaryCalculations';

export function MarkAttendanceView({
  employees,
  attendanceRecords,
  policy,
  onSaveAttendance,
  onDeleteAttendance,
  onOpenAddEmployee,
}) {
  const [employeeId, setEmployeeId] = useState(employees[0]?.id || '');
  const [date, setDate] = useState(getTodayISO());
  const [status, setStatus] = useState('Present');
  const [checkIn, setCheckIn] = useState('09:15 AM');
  const [checkOut, setCheckOut] = useState('06:00 PM');
  const [pulsing, setPulsing] = useState(false);

  const selectedEmployee =
    employees.find((e) => e.id === employeeId) || employees[0];

  const existingRecord = useMemo(
    () =>
      attendanceRecords.find(
        (r) => r.employeeId === selectedEmployee?.id && r.date === date
      ),
    [attendanceRecords, selectedEmployee, date]
  );

  const submitAttendance = () => {
    if (!selectedEmployee || !date) return;
    setPulsing(true);
    setTimeout(() => {
      setPulsing(false);
      onSaveAttendance({
        employeeId: selectedEmployee.id,
        date,
        status,
        checkIn: status === 'Present' || status === 'Half Day' ? checkIn : '',
        checkOut: status === 'Present' || status === 'Half Day' ? checkOut : '',
        notes: '',
      });
    }, 200);
  };

  if (!selectedEmployee) {
    return (
      <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Fingerprint size={24} />
        </div>
        <div className="text-base font-extrabold text-slate-900">
          No Employees Yet
        </div>
        <button
          type="button"
          onClick={onOpenAddEmployee}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 active:scale-95"
        >
          Create First Employee
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="hidden lg:block text-2xl font-extrabold tracking-tight text-slate-900">
        Mark Attendance
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Biometric Tap Card with Live Pulse */}
        <div className="lg:col-span-5 animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm flex flex-col items-center text-center">
          <div className="relative flex items-center justify-center">
            <span className="pointer-events-none absolute h-36 w-36 sm:h-44 sm:w-44 rounded-full bg-blue-400/15 animate-ping" />
            <button
              type="button"
              onClick={submitAttendance}
              className={`relative flex h-32 w-32 sm:h-40 sm:w-40 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-blue-50 shadow-lg shadow-blue-600/15 transition-transform duration-200 ${
                pulsing ? 'scale-95 ring-8 ring-blue-400/25' : 'hover:scale-105 active:scale-95'
              }`}
              aria-label="Tap to Mark Attendance"
            >
              <div className="flex h-24 w-24 sm:h-30 sm:w-30 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-blue-200/70 to-blue-50">
                <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-white text-blue-600 shadow-md">
                  <Fingerprint size={38} strokeWidth={1.8} />
                </div>
              </div>
            </button>
          </div>

          <h2 className="mt-5 text-lg font-extrabold text-slate-900">
            {existingRecord ? 'Tap to Update Attendance' : 'Tap to Mark Attendance'}
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {selectedEmployee?.name} • {date}
          </p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 border border-blue-100">
            <Clock size={14} className="text-blue-600" />
            <span>Status Selected: {status}</span>
          </div>
        </div>

        {/* Right: Employee Picker, Date, Status Tiles */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Select Employee
                </label>
                <select
                  value={selectedEmployee?.id || ''}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold focus:border-blue-500 focus:outline-none"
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
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {selectedEmployee && (
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 border border-slate-100">
                <div className="flex items-center gap-3">
                  <Avatar employee={selectedEmployee} size={42} />
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {selectedEmployee.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {selectedEmployee.designation} • {selectedEmployee.company}
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  {selectedEmployee.id}
                </span>
              </div>
            )}

            {existingRecord && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
                <span className="flex items-center gap-2">
                  <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                  Already marked as <strong>{existingRecord.status}</strong> on {date}.
                  Saving updates the existing entry (no duplicate).
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteAttendance(existingRecord.id)}
                  className="rounded-lg bg-white px-2.5 py-1 text-red-600 border border-red-200 font-bold hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            )}

            <div>
              <label className="mb-2 block text-xs font-bold text-slate-700">
                Choose Attendance Status
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ATTENDANCE_STATUSES.map((st) => {
                  const meta = STATUS_META[st];
                  const active = status === st;
                  if (!selectedEmployee) {
    return (
      <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Fingerprint size={24} />
        </div>
        <div className="text-base font-extrabold text-slate-900">
          No Employees Yet
        </div>
        <button
          type="button"
          onClick={onOpenAddEmployee}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 active:scale-95"
        >
          Create First Employee
        </button>
      </div>
    );
  }

  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                          : `${meta.tile} hover:brightness-98`
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta.dot }}
                        />
                        <span className="text-[10.5px] font-bold text-slate-500">
                          {getDayUnits(st, policy)}x
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs sm:text-sm font-extrabold text-slate-900">
                        {st}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {(status === 'Present' || status === 'Half Day') && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Check In Time
                  </label>
                  <input
                    type="text"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Check Out Time
                  </label>
                  <input
                    type="text"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={submitAttendance}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-blue-700 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 hover:brightness-105 active:scale-[0.98] transition"
            >
              <Check size={18} strokeWidth={2.8} />
              <span>{existingRecord ? `Update to ${status}` : `Mark ${status}`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
