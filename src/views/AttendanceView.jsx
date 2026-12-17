import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Avatar } from '../components/Avatar';
import {
  formatDisplayDate,
  formatMonthLabel,
  getMonthCalendarGrid,
  shiftMonth,
} from '../utils/dateUtils';
import {
  CORE_ATTENDANCE_STATUSES,
  STATUS_META,
  calculateAttendanceRecord,
  calculateCompanyDashboardStats,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from '../utils/salaryCalculations';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AttendanceView({
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  selectedEmployeeId,
  onSelectEmployeeId,
  monthKey,
  onChangeMonth,
  todayDate,
  policy,
  onQuickMark,
  onBulkMark,
  onOpenMarkModal,
  onDeleteAttendance,
}) {
  const [subTab, setSubTab] = useState('calendar');
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [bulkDate, setBulkDate] = useState(todayDate);
  const [bulkStatuses, setBulkStatuses] = useState({});
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const companyEmployees = useMemo(
    () => employees.filter((e) => e.companyId === currentCompany?.companyId),
    [employees, currentCompany]
  );
  const activeEmployees = useMemo(
    () => companyEmployees.filter((e) => e.status === 'Active'),
    [companyEmployees]
  );

  const selectedEmployee =
    companyEmployees.find((e) => e.id === selectedEmployeeId) || companyEmployees[0];

  const isCompanyInactive = currentCompany?.status === 'Inactive';
  const calendarCells = useMemo(() => getMonthCalendarGrid(monthKey), [monthKey]);

  const employeeRecordMap = useMemo(() => {
    const map = new Map();
    if (!selectedEmployee) return map;
    for (const rec of attendanceRecords) {
      if (
        rec.companyId === currentCompany?.companyId &&
        rec.employeeId === selectedEmployee.id &&
        rec.date.startsWith(monthKey)
      ) {
        map.set(rec.date, calculateAttendanceRecord(rec, selectedEmployee, policy));
      }
    }
    return map;
  }, [attendanceRecords, currentCompany, selectedEmployee, monthKey, policy]);

  const monthSummary = useMemo(
    () =>
      calculateEmployeeMonthlySummary(
        selectedEmployee,
        attendanceRecords,
        transactions,
        monthKey,
        policy
      ),
    [selectedEmployee, attendanceRecords, transactions, monthKey, policy]
  );

  const [year, month] = monthKey.split('-');
  const companyMonthStats = useMemo(
    () =>
      calculateCompanyDashboardStats({
        company: currentCompany,
        employees,
        attendanceRecords,
        transactions,
        dateFilter: { mode: 'monthly', year, month },
        policy,
      }),
    [currentCompany, employees, attendanceRecords, transactions, year, month, policy]
  );

  const companyYearStats = useMemo(
    () =>
      calculateCompanyDashboardStats({
        company: currentCompany,
        employees,
        attendanceRecords,
        transactions,
        dateFilter: { mode: 'yearly', year },
        policy,
      }),
    [currentCompany, employees, attendanceRecords, transactions, year, policy]
  );

  const dailyRoster = useMemo(() => {
    return companyEmployees.map((emp) => {
      const rec = attendanceRecords.find(
        (r) =>
          r.companyId === currentCompany?.companyId &&
          r.employeeId === emp.id &&
          r.date === selectedDate
      );
      return {
        employee: emp,
        record: rec ? calculateAttendanceRecord(rec, emp, policy) : null,
      };
    });
  }, [companyEmployees, attendanceRecords, currentCompany, selectedDate, policy]);

  const handleBulkSave = () => {
    if (isCompanyInactive) return;
    const entries = activeEmployees.map((emp) => {
      const existing = attendanceRecords.find(
        (r) =>
          r.companyId === currentCompany?.companyId &&
          r.employeeId === emp.id &&
          r.date === bulkDate
      );
      return {
        companyId: currentCompany.companyId,
        employeeId: emp.id,
        date: bulkDate,
        status: bulkStatuses[emp.id] || existing?.status || 'Present',
      };
    });
    onBulkMark(entries);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Attendance Management — {currentCompany?.name}
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Month: {companyMonthStats.attendancePercentage}% • Year {year}:{' '}
            {companyYearStats.attendancePercentage}% ({companyYearStats.totalPresentDays}{' '}
            Present, {companyYearStats.halfDayAttendance} Half,{' '}
            {companyYearStats.totalAbsentDays} Absent)
          </p>
        </div>

        <div className="flex gap-2">
          {[
            { id: 'calendar', label: 'Calendar & Roster' },
            { id: 'bulk', label: 'Bulk Mark' },
            { id: 'analytics', label: 'Employee Chart' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                subTab === t.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {isCompanyInactive && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-bold text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
          <AlertTriangle size={18} className="shrink-0" />
          <span>
            {currentCompany?.name} is Inactive. New attendance marking is disabled;
            historical records remain accessible below.
          </span>
        </div>
      )}

      {subTab === 'calendar' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <select
                  value={selectedEmployee?.id || ''}
                  onChange={(e) => onSelectEmployeeId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {companyEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.id})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const next = shiftMonth(monthKey, -1);
                      onChangeMonth(next);
                      setSelectedDate(`${next}-01`);
                    }}
                    className="rounded-xl border border-slate-200 p-2 dark:border-slate-700"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="px-2 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                    {formatMonthLabel(monthKey)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = shiftMonth(monthKey, 1);
                      onChangeMonth(next);
                      setSelectedDate(`${next}-01`);
                    }}
                    className="rounded-xl border border-slate-200 p-2 dark:border-slate-700"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-y-2 text-center">
                {WEEKDAYS.map((wd) => (
                  <div key={wd} className="pb-1 text-[11px] font-bold uppercase text-slate-400">
                    {wd}
                  </div>
                ))}
                {calendarCells.map((cell) => {
                  const rec = cell.inCurrentMonth ? employeeRecordMap.get(cell.date) : null;
                  const isSel = cell.date === selectedDate;
                  const dot = rec ? STATUS_META[rec.status]?.dot : null;
                  return (
                    <div key={cell.date} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        disabled={!cell.inCurrentMonth}
                        onClick={() => cell.inCurrentMonth && setSelectedDate(cell.date)}
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${
                          !cell.inCurrentMonth
                            ? 'text-slate-300 dark:text-slate-700'
                            : isSel
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'text-slate-800 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        {cell.day}
                      </button>
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: dot || 'transparent' }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase text-blue-600">
                      {formatDisplayDate(selectedDate)}
                    </div>
                    <div className="text-base font-extrabold text-slate-900 dark:text-white">
                      {selectedEmployee?.name || 'No Employee'}
                    </div>
                  </div>
                  {!isCompanyInactive && selectedEmployee?.status === 'Active' && (
                    <button
                      type="button"
                      onClick={() => onOpenMarkModal(selectedEmployee?.id, selectedDate)}
                      className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white"
                    >
                      <Plus size={14} />
                      Mark / Edit
                    </button>
                  )}
                </div>

                {(() => {
                  const rec = employeeRecordMap.get(selectedDate);
                  if (!rec) {
                    return (
                      <div className="mt-4 rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                        No attendance recorded on {formatDisplayDate(selectedDate)}.
                      </div>
                    );
                  }
                  return (
                    <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Status</span>
                        <span className="font-extrabold text-slate-900 dark:text-white">
                          {rec.status}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Earned</span>
                        <span className="font-extrabold text-emerald-600">
                          {formatCurrency(rec.earnedAmount)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(rec.id)}
                        className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white py-2 text-xs font-bold text-red-600"
                      >
                        <Trash2 size={13} />
                        Delete Record
                      </button>
                    </div>
                  );
                })()}
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-3 text-sm font-extrabold text-slate-900 dark:text-white">
                  Monthly Summary ({monthSummary.attendancePct}%)
                </h3>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
                    <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                      {monthSummary.presentDays}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500">Present</div>
                  </div>
                  <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
                    <div className="text-lg font-extrabold text-amber-700 dark:text-amber-300">
                      {monthSummary.halfDays}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500">Half Day</div>
                  </div>
                  <div className="rounded-xl bg-red-50 p-3 dark:bg-red-950/40">
                    <div className="text-lg font-extrabold text-red-700 dark:text-red-300">
                      {monthSummary.absentDays}
                    </div>
                    <div className="text-[11px] font-bold text-slate-500">Absent</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Date-wise Roster */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-base font-extrabold text-slate-900 dark:text-white">
              Date-wise Attendance Roster — {formatDisplayDate(selectedDate)}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {dailyRoster.map(({ employee, record }) => (
                <div
                  key={employee.id}
                  className="flex flex-col gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar employee={employee} size={38} online={employee.status === 'Active'} />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {employee.name}
                        </div>
                        <div className="text-[11px] font-medium text-slate-500">
                          {record ? `${record.status} • ${formatCurrency(record.earnedAmount)}` : 'Unmarked'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {!isCompanyInactive && employee.status === 'Active' && (
                        <button
                          type="button"
                          onClick={() => onOpenMarkModal(employee.id, selectedDate)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-blue-600 dark:border-slate-700 dark:bg-slate-800"
                        >
                          <Edit3 size={13} />
                        </button>
                      )}
                      {record && (
                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(record.id)}
                          className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 dark:bg-slate-800"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  {!isCompanyInactive && employee.status === 'Active' && (
                    <div className="grid grid-cols-4 gap-1.5 border-t border-slate-200/70 pt-2 dark:border-slate-700">
                      {CORE_ATTENDANCE_STATUSES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onQuickMark(employee.id, selectedDate, st)}
                          className={`rounded-lg border py-1 text-[10.5px] font-extrabold transition ${
                            record?.status === st
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {st === 'Half Day' ? 'Half' : st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {subTab === 'bulk' && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Bulk Date:
              </label>
              <input
                type="date"
                value={bulkDate}
                onChange={(e) => setBulkDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isCompanyInactive}
                onClick={() => {
                  const allP = {};
                  activeEmployees.forEach((e) => {
                    allP[e.id] = 'Present';
                  });
                  setBulkStatuses(allP);
                }}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 disabled:opacity-50"
              >
                Set All Present
              </button>
              <button
                type="button"
                disabled={isCompanyInactive || activeEmployees.length === 0}
                onClick={handleBulkSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-50"
              >
                <CheckCheck size={15} />
                Save Bulk Attendance ({activeEmployees.length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeEmployees.map((emp) => {
              const cur =
                bulkStatuses[emp.id] ||
                attendanceRecords.find(
                  (r) =>
                    r.companyId === currentCompany?.companyId &&
                    r.employeeId === emp.id &&
                    r.date === bulkDate
                )?.status ||
                'Present';

              return (
                <div
                  key={emp.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar employee={emp} size={36} online />
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {emp.name}
                      </div>
                      <div className="text-[11px] text-slate-500">{emp.id}</div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {CORE_ATTENDANCE_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setBulkStatuses((p) => ({ ...p, [emp.id]: st }))}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                          cur === st
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {st === 'Half Day' ? 'Half' : st}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'analytics' && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 text-base font-extrabold text-slate-900 dark:text-white">
            Employee Attendance Chart ({formatMonthLabel(monthKey)})
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={companyMonthStats.employeeCharts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="present" name="Present" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="halfDay" name="Half Day" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {deleteTargetId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTargetId(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Delete Attendance Record?
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Salary &amp; dashboard totals will automatically recalculate.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAttendance(deleteTargetId);
                  setDeleteTargetId(null);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
