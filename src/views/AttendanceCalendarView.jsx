import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import {
  formatDisplayDate,
  formatMonthLabel,
  getMonthCalendarGrid,
  shiftMonth,
} from '../utils/dateUtils';
import {
  STATUS_META,
  calculateAttendanceRecord,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from '../utils/salaryCalculations';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AttendanceCalendarView({
  employees,
  attendanceRecords,
  payments,
  selectedEmployeeId,
  onSelectEmployeeId,
  monthKey,
  onChangeMonth,
  todayDate,
  policy,
  onOpenMarkModal,
  onDeleteAttendance,
}) {
  const [selectedDate, setSelectedDate] = useState(todayDate);

  const selectedEmployee =
    employees.find((e) => e.id === selectedEmployeeId) || employees[0];

  const calendarCells = useMemo(() => getMonthCalendarGrid(monthKey), [monthKey]);

  const employeeRecordMap = useMemo(() => {
    const map = new Map();
    if (!selectedEmployee) return map;
    for (const rec of attendanceRecords) {
      if (rec.employeeId === selectedEmployee.id && rec.date.startsWith(monthKey)) {
        map.set(rec.date, calculateAttendanceRecord(rec, selectedEmployee, policy));
      }
    }
    return map;
  }, [attendanceRecords, selectedEmployee, monthKey, policy]);

  const summary = useMemo(
    () =>
      calculateEmployeeMonthlySummary(
        selectedEmployee,
        attendanceRecords,
        payments,
        monthKey,
        policy
      ),
    [selectedEmployee, attendanceRecords, payments, monthKey, policy]
  );

  const selectedDayRecord = employeeRecordMap.get(selectedDate);

  const dailyRoster = useMemo(() => {
    return employees.map((emp) => {
      const rec = attendanceRecords.find(
        (r) => r.employeeId === emp.id && r.date === selectedDate
      );
      return {
        employee: emp,
        record: rec ? calculateAttendanceRecord(rec, emp, policy) : null,
      };
    });
  }, [employees, attendanceRecords, selectedDate, policy]);

  const handleMonthShift = (delta) => {
    const nextMonth = shiftMonth(monthKey, delta);
    onChangeMonth(nextMonth);
    setSelectedDate(`${nextMonth}-01`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Attendance Calendar
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-500">
            Click any date to mark, edit, or delete attendance with instant salary sync
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedEmployee?.id || ''}
            onChange={(e) => onSelectEmployeeId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 shadow-xs focus:border-blue-500 focus:outline-none"
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.id})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onOpenMarkModal(selectedEmployee?.id, selectedDate)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/25"
          >
            <CalendarPlus size={15} />
            Mark Selected Date
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Calendar Card */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleMonthShift(-1)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              aria-label="Previous Month"
            >
              <ChevronLeft size={18} />
            </button>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              {formatMonthLabel(monthKey)}
            </h2>
            <button
              type="button"
              onClick={() => handleMonthShift(1)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              aria-label="Next Month"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-y-2 text-center">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="pb-1 text-[11px] font-bold uppercase text-slate-400">
                {wd}
              </div>
            ))}

            {calendarCells.map((cell) => {
              const rec = cell.inCurrentMonth ? employeeRecordMap.get(cell.date) : null;
              const isSelected = cell.date === selectedDate;
              const dotColor = rec ? STATUS_META[rec.status]?.dot : null;

              return (
                <div key={cell.date} className="flex flex-col items-center gap-1 py-0.5">
                  <button
                    type="button"
                    disabled={!cell.inCurrentMonth}
                    onClick={() => cell.inCurrentMonth && setSelectedDate(cell.date)}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${
                      !cell.inCurrentMonth
                        ? 'text-slate-300 cursor-default'
                        : isSelected
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'text-slate-800 hover:bg-blue-50 hover:text-blue-600'
                    }`}
                  >
                    {cell.day}
                  </button>
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: dotColor || 'transparent' }}
                  />
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11.5px] font-semibold text-slate-600">
            {['Present', 'Half Day', 'Absent', 'Paid Leave', 'Weekly Off'].map((st) => (
              <span key={st} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: STATUS_META[st].dot }}
                />
                {st}
              </span>
            ))}
          </div>
        </div>

        {/* Right Side: Selected Date Details + Monthly Summary */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Selected Date
                </div>
                <div className="text-lg font-extrabold text-slate-900">
                  {formatDisplayDate(selectedDate)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenMarkModal(selectedEmployee?.id, selectedDate)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                {selectedDayRecord ? <Edit3 size={14} /> : <Plus size={14} />}
                {selectedDayRecord ? 'Edit' : 'Mark'}
              </button>
            </div>

            {selectedDayRecord ? (
              <div className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Status</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      STATUS_META[selectedDayRecord.status].badge
                    }`}
                  >
                    {selectedDayRecord.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-500">Daily Rate × Units</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(selectedDayRecord.appliedRate)} × {selectedDayRecord.dayUnits}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                  <span className="text-xs font-bold text-slate-700">Earned Amount</span>
                  <span className="text-base font-extrabold text-emerald-600">
                    {formatCurrency(selectedDayRecord.earnedAmount)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAttendance(selectedDayRecord.id)}
                  className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={14} />
                  Delete Attendance Entry
                </button>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs font-medium text-slate-500">
                No attendance marked for {selectedEmployee?.name} on{' '}
                {formatDisplayDate(selectedDate)}.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
            <h3 className="mb-3 text-sm font-extrabold text-slate-900">
              {selectedEmployee?.name} — {formatMonthLabel(monthKey)} Summary
            </h3>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-emerald-50 p-3">
                <div className="text-lg font-extrabold text-emerald-700">
                  {summary.presentDays}
                </div>
                <div className="text-[11px] font-bold text-slate-600">Present</div>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <div className="text-lg font-extrabold text-amber-700">
                  {summary.halfDays}
                </div>
                <div className="text-[11px] font-bold text-slate-600">Half Day</div>
              </div>
              <div className="rounded-xl bg-red-50 p-3">
                <div className="text-lg font-extrabold text-red-700">
                  {summary.absentDays}
                </div>
                <div className="text-[11px] font-bold text-slate-600">Absent</div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-blue-50 px-3.5 py-2.5">
              <span className="text-xs font-bold text-blue-800">Month Earned Salary</span>
              <span className="text-base font-extrabold text-blue-700">
                {formatCurrency(summary.totalEarnedSalary)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* All Employees Daily Roster for Selected Date */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
        <h3 className="mb-3 text-base font-extrabold text-slate-900">
          All Employees Roster — {formatDisplayDate(selectedDate)}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {dailyRoster.map(({ employee, record }) => (
            <div
              key={employee.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-3"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar employee={employee} size={38} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
                    {employee.name}
                  </div>
                  <div className="text-[11.5px] font-medium text-slate-500">
                    {record ? `${record.status} • ${formatCurrency(record.earnedAmount)}` : 'Not marked'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenMarkModal(employee.id, selectedDate)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50"
                >
                  {record ? 'Edit' : 'Mark'}
                </button>
                {record && (
                  <button
                    type="button"
                    onClick={() => onDeleteAttendance(record.id)}
                    className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                    title="Delete attendance"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
