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
  formatCurrency,
  getDayUnits,
  getEffectiveDailyRate,
} from '../utils/salaryCalculations';

export function MarkAttendanceView({
  employees,
  attendanceRecords,
  policy,
  onSaveAttendance,
  onDeleteAttendance,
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

  const appliedRate = getEffectiveDailyRate(selectedEmployee, date);
  const units = getDayUnits(status, policy);
  const calculatedEarning = Math.round(appliedRate * units * 100) / 100;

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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
          Mark Attendance & Daily Earning
        </h1>
        <p className="text-xs sm:text-sm font-medium text-slate-500">
          Tap the biometric scanner or choose status — duplicates on the same date are
          automatically prevented
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Biometric Tap Card */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col items-center text-center">
          <button
            type="button"
            onClick={submitAttendance}
            className={`flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-blue-50 shadow-lg shadow-blue-600/15 transition-transform ${
              pulsing ? 'scale-95 ring-8 ring-blue-400/20' : 'hover:scale-105'
            }`}
            aria-label="Tap to Mark Attendance"
          >
            <div className="flex h-30 w-30 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-blue-200/70 to-blue-50">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-blue-600 shadow-md">
                <Fingerprint size={44} strokeWidth={1.8} />
              </div>
            </div>
          </button>

          <h2 className="mt-4 text-lg font-extrabold text-slate-900">
            {existingRecord ? 'Tap to Update Attendance' : 'Tap to Mark Attendance'}
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {selectedEmployee?.name} • {date}
          </p>

          <div className="mt-4 flex w-full items-center justify-between rounded-2xl bg-blue-50/80 px-4 py-3 border border-blue-100">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
              <Clock size={16} className="text-blue-600" />
              <span>Calculated Earning</span>
            </div>
            <span className="text-lg font-extrabold text-blue-700">
              {formatCurrency(calculatedEarning)}
            </span>
          </div>
          <div className="mt-2 text-[11.5px] font-semibold text-slate-500">
            Formula: {formatCurrency(appliedRate)} (Daily Rate) × {units} (Day Units)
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
                      {emp.name} ({emp.id}) — {formatCurrency(emp.dailyRate)}/day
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
                <div className="text-right">
                  <div className="text-xs font-medium text-slate-500">Effective Rate</div>
                  <div className="text-sm font-extrabold text-blue-700">
                    {formatCurrency(appliedRate)}/day
                  </div>
                </div>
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
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-blue-700 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 hover:brightness-105"
            >
              <Check size={18} strokeWidth={2.8} />
              <span>
                {existingRecord ? `Update to ${status}` : `Mark ${status}`} (
                {formatCurrency(calculatedEarning)})
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
