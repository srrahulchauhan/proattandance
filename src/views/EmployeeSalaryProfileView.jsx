import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Edit3,
  FileSpreadsheet,
  Flame,
  History,
  IndianRupee,
  LogOut,
  Mail,
  Moon,
  Phone,
  PlusCircle,
  Power,
  RefreshCw,
  SlidersHorizontal,
  Timer,
  Trash2,
  UserX,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { MONTH_NAMES, formatDisplayDate, formatMonthLabel } from '../utils/dateUtils';
import {
  STATUS_META,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from '../utils/salaryCalculations';
import {
  PUNCTUALITY_META,
  SHIFT_TYPE_META,
  evaluateAttendanceAgainstShift,
  formatDurationHM,
  formatShiftTimingLabel,
  getEffectiveShiftForEmployee,
  getShiftDurationBreakdown,
  normalizeWeeklyOff,
} from '../utils/shiftUtils';

export function EmployeeSalaryProfileView({
  currentCompany,
  employees,
  selectedEmployeeId,
  onSelectEmployeeId,
  initialTab = 'ledger',
  attendanceRecords,
  transactions,
  shifts = [],
  activeShiftId = '',
  monthKey,
  onChangeMonth,
  todayDate,
  policy,
  onBack,
  onOpenAddEmployee,
  onEditEmployee,
  onOpenEmployeeShiftModal,
  onOpenMonthShiftUpdate,
  onToggleEmployeeShiftStatus,
  onExportEmployeeShiftExcel,
  onOpenMarkModal,
  onDeleteAttendance,
  onOpenPaymentModal,
  onDeleteTransaction,
}) {
  const [activeTab, setActiveTab] = useState(initialTab || 'ledger');
  const [ledgerFilter, setLedgerFilter] = useState('All');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab, selectedEmployeeId]);

  const companyEmployees = useMemo(
    () => employees.filter((e) => e.companyId === currentCompany?.companyId),
    [employees, currentCompany]
  );

  const employee =
    companyEmployees.find((e) => e.id === selectedEmployeeId) || companyEmployees[0];

  const [selYear, selMonth] = monthKey.split('-');

  const assignedShift = employee?.assignedShift || null;
  const effectiveShiftToday = useMemo(
    () =>
      employee
        ? getEffectiveShiftForEmployee(employee, todayDate, shifts, activeShiftId)
        : null,
    [employee, todayDate, shifts, activeShiftId]
  );
  const shiftBreakdown = useMemo(
    () => getShiftDurationBreakdown(assignedShift || effectiveShiftToday),
    [assignedShift, effectiveShiftToday]
  );

  const summary = useMemo(
    () =>
      calculateEmployeeMonthlySummary(
        employee,
        attendanceRecords,
        transactions,
        monthKey,
        policy,
        effectiveShiftToday,
        shifts,
        activeShiftId
      ),
    [employee, attendanceRecords, transactions, monthKey, policy, effectiveShiftToday, shifts, activeShiftId]
  );

  const todayRecord = useMemo(() => {
    if (!employee) return null;
    const raw =
      attendanceRecords.find(
        (r) =>
          r.companyId === employee.companyId &&
          r.employeeId === employee.id &&
          r.date === todayDate
      ) || null;
    if (!raw) return null;
    const ev = evaluateAttendanceAgainstShift(raw, raw.shiftSnapshot || effectiveShiftToday);
    return { ...raw, ...ev };
  }, [attendanceRecords, employee, todayDate, effectiveShiftToday]);

  const sortedShiftHistory = useMemo(() => {
    const list = Array.isArray(employee?.shiftHistory) ? employee.shiftHistory : [];
    return list
      .slice()
      .sort((a, b) => {
        const cmp = (b.effectiveFrom || b.changeDate || '').localeCompare(
          a.effectiveFrom || a.changeDate || ''
        );
        if (cmp !== 0) return cmp;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }, [employee]);

  if (!employee) {
    return (
      <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="text-base font-extrabold text-slate-900 dark:text-white">
          No Employees in {currentCompany?.name || 'Workspace'}
        </div>
        <button
          type="button"
          onClick={onOpenAddEmployee}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md"
        >
          <PlusCircle size={15} />
          Add Employee
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {employee.name}
            </h1>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {employee.id} • {currentCompany?.name} •{' '}
              <span className="font-bold text-green-600 dark:text-green-400">
                Attendance {summary.attendancePct}%
              </span>
            </p>
          </div>
        </div>

        {/* Employee + Month + Year Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex items-center gap-2">
          <select
            value={employee.id}
            onChange={(e) => onSelectEmployeeId(e.target.value)}
            className="col-span-2 sm:col-span-1 min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {companyEmployees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.id})
              </option>
            ))}
          </select>

          <select
            value={selMonth}
            onChange={(e) => onChangeMonth(`${selYear}-${e.target.value}`)}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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

          <select
            value={selYear}
            onChange={(e) => onChangeMonth(`${e.target.value}-${selMonth}`)}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {['2024', '2025', '2026', '2027'].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Details */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <Avatar employee={employee} size={64} online={employee.status === 'Active'} />
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {employee.name}
                </h2>
                <div className="flex items-center gap-2 text-xs font-bold text-blue-600">
                  <span>{employee.id}</span>
                  <span>•</span>
                  <span
                    className={
                      employee.status === 'Active' ? 'text-emerald-600' : 'text-red-600'
                    }
                  >
                    {employee.status}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {employee.designation} • {employee.department}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEditEmployee(employee)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-300"
            >
              <Edit3 size={13} />
              Edit
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-3 text-xs border border-slate-100 dark:border-slate-800 dark:bg-slate-800/70">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Phone size={14} className="text-blue-600 shrink-0" />
              <span className="truncate font-semibold">{employee.mobile}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Mail size={14} className="text-blue-600 shrink-0" />
              <span className="truncate font-semibold">{employee.email || '—'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Calendar size={14} className="text-blue-600 shrink-0" />
              <span className="font-semibold">
                Joined {formatDisplayDate(employee.joiningDate)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Clock size={14} className="text-blue-600 shrink-0" />
              <span className="font-semibold">
                Off: {normalizeWeeklyOff(assignedShift?.weeklyOff || employee.weeklyOff).join(', ') || 'None'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onEditEmployee(employee)}
              className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5 text-left dark:border-blue-900 dark:bg-blue-950/40"
            >
              <div className="text-[11px] font-bold uppercase text-blue-700 dark:text-blue-400">
                Daily Salary
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(employee.dailyRate)}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rates')}
              className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-left dark:border-indigo-900 dark:bg-indigo-950/40"
            >
              <div className="text-[11px] font-bold uppercase text-indigo-700 dark:text-indigo-400">
                Monthly Salary
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(summary.expectedMonthlySalary)}
              </div>
            </button>
          </div>
        </div>

        {/* Right Salary Hero & Breakdown */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-800 p-5 text-white shadow-lg shadow-blue-600/20">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-100">
                  Pending Salary ({formatMonthLabel(monthKey)})
                </div>
                <div className="mt-1 text-3xl sm:text-4xl font-extrabold">
                  {formatCurrency(summary.remainingPayableAmount)}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {currentCompany?.status === 'Active' && employee.status === 'Active' && (
                  <button
                    type="button"
                    onClick={() => onOpenMarkModal(employee.id, todayDate)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
                  >
                    <CalendarPlus size={14} />
                    Mark Attendance
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenPaymentModal(employee, summary.remainingPayableAmount)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-blue-700 shadow-sm hover:bg-blue-50"
                >
                  <PlusCircle size={14} />
                  Pay / Advance
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl bg-white/10 p-3">
              <div>
                <div className="text-[11px] text-blue-100">Total Earned</div>
                <div className="text-sm sm:text-base font-extrabold">
                  {formatCurrency(summary.totalEarnedSalary)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-blue-100">Salary Paid</div>
                <div className="text-sm sm:text-base font-extrabold">
                  {formatCurrency(summary.alreadyPaidAmount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-blue-100">Advance</div>
                <div className="text-sm sm:text-base font-extrabold">
                  {formatCurrency(summary.advanceAmount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-blue-100">Attendance %</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-green-300">
                  <span>{summary.attendancePct}%</span>
                  {(summary.attendancePct || 0) >= 100 && (
                    <span className="rounded-full bg-green-500 px-1.5 py-0.5 text-[9.5px] font-extrabold text-white">
                      Full
                    </span>
                  )}
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    style={{ width: `${Math.min(100, summary.attendancePct || 0)}%` }}
                    className="h-full rounded-full bg-green-400 transition-[width] duration-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            {[
              { status: 'Present', count: summary.presentDays, label: 'Present', icon: CheckCircle2, cls: 'border-green-200/80 bg-green-50 text-green-700 dark:bg-green-950/40 dark:border-green-800 dark:text-green-300' },
              { status: 'Half Day', count: summary.halfDays, label: 'Half Day', icon: Clock, cls: 'border-amber-200/70 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-300' },
              { status: 'Absent', count: summary.absentDays, label: 'Absent', icon: UserX, cls: 'border-red-200/70 bg-red-50 text-red-700 dark:bg-red-950/40 dark:border-red-900 dark:text-red-300' },
              { status: 'Leave', count: summary.leaveDays, label: 'Leaves', icon: CalendarCheck, cls: 'border-violet-200/70 bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:border-violet-900 dark:text-violet-300' },
            ].map((item) => {
              const Icon = item.icon;
              const selected = activeTab === 'ledger' && ledgerFilter === item.status;
              return (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => {
                    setActiveTab('ledger');
                    setLedgerFilter((p) => (p === item.status ? 'All' : item.status));
                  }}
                  className={`flex flex-col items-center rounded-2xl border p-3 transition ${item.cls} ${
                    selected ? 'ring-2 ring-blue-600' : ''
                  }`}
                >
                  <Icon size={16} className="mb-1" />
                  <div className="text-lg font-extrabold">{item.count}</div>
                  <div className="text-[11px] font-bold opacity-80">{item.label}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Individual Employee Shift Settings & Live Metrics */}
      {(() => {
        const displayShift = assignedShift || effectiveShiftToday;
        const shiftTypeMeta =
          SHIFT_TYPE_META[displayShift?.type] || SHIFT_TYPE_META['Custom Shift'];
        const isInactiveShift = assignedShift?.status === 'Inactive';
        return (
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${
                    shiftBreakdown.isOvernight
                      ? 'bg-gradient-to-br from-indigo-600 to-blue-700'
                      : `bg-gradient-to-br ${shiftTypeMeta.accent}`
                  }`}
                >
                  {shiftBreakdown.isOvernight ? <Moon size={20} /> : <Timer size={20} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Shift Settings — {displayShift?.name || 'Not Assigned'}
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                        isInactiveShift
                          ? 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          : 'border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950/60 dark:text-green-300'
                      }`}
                    >
                      {isInactiveShift ? 'Inactive' : 'Active'}
                    </span>
                    {shiftBreakdown.isOvernight && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        <Moon size={10} />
                        Overnight
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="font-extrabold text-slate-800 dark:text-slate-200 tabular-nums">
                      {displayShift ? formatShiftTimingLabel(displayShift) : '—'}
                    </span>
                    <span>•</span>
                    <span>Break: <strong className="text-slate-800 dark:text-slate-200">{shiftBreakdown.breakMinutes}m</strong></span>
                    <span>Grace: <strong className="text-slate-800 dark:text-slate-200">{displayShift?.gracePeriod ?? 15}m</strong></span>
                    <span>Off: <strong className="text-slate-800 dark:text-slate-200">{normalizeWeeklyOff(displayShift?.weeklyOff).join(', ') || 'None'}</strong></span>
                    {assignedShift?.effectiveFrom && (
                      <span>
                        Effective: <strong className="text-blue-700 dark:text-blue-400">{formatDisplayDate(assignedShift.effectiveFrom)}</strong>
                        {assignedShift.effectiveUntil ? ` → ${formatDisplayDate(assignedShift.effectiveUntil)}` : ' onwards'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenMonthShiftUpdate?.(employee.id, monthKey)}
                  className="col-span-2 sm:col-span-1 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm active:scale-[0.98] transition"
                >
                  <RefreshCw size={14} />
                  Update Month Shift
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEmployeeShiftModal?.(employee, 'edit')}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
                >
                  <Edit3 size={14} />
                  Modify Timing
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEmployeeShiftModal?.(employee, 'assign')}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300"
                >
                  <SlidersHorizontal size={14} />
                  Assign Shift
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEmployeeShiftModal?.(employee, 'custom')}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
                >
                  <PlusCircle size={14} />
                  New Custom
                </button>
                {assignedShift && (
                  <button
                    type="button"
                    onClick={() =>
                      onToggleEmployeeShiftStatus?.(
                        employee.id,
                        assignedShift.status === 'Active' ? 'Inactive' : 'Active'
                      )
                    }
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      assignedShift.status === 'Active'
                        ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    }`}
                  >
                    <Power size={14} />
                    {assignedShift.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onExportEmployeeShiftExcel?.(employee)}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                >
                  <FileSpreadsheet size={14} />
                  Excel
                </button>
              </div>
            </div>

            {/* Individual Employee Shift KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
              <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div className="text-[10.5px] font-bold uppercase text-slate-400">Worked Days</div>
                <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {summary.workedDays ?? 0} / {summary.scheduledWorkingDays ?? 26}
                </div>
                <div className="mt-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {summary.attendancePct}% rate
                </div>
              </div>
              <div
                className={`rounded-2xl p-3 ${
                  (summary.attendancePct || 0) >= 100
                    ? 'bg-green-600 text-white shadow-xs'
                    : 'bg-green-50 dark:bg-green-950/40'
                }`}
              >
                <div
                  className={`text-[10.5px] font-bold uppercase ${
                    (summary.attendancePct || 0) >= 100
                      ? 'text-green-100'
                      : 'text-green-700/80 dark:text-green-400'
                  }`}
                >
                  Attendance %
                </div>
                <div
                  className={`mt-1 flex items-center justify-center gap-1 text-base font-extrabold tabular-nums ${
                    (summary.attendancePct || 0) >= 100
                      ? 'text-white'
                      : 'text-green-700 dark:text-green-300'
                  }`}
                >
                  <CheckCircle2 size={14} />
                  {summary.attendancePct || 0}%
                </div>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                  <div
                    style={{ width: `${Math.min(100, summary.attendancePct || 0)}%` }}
                    className={`h-full rounded-full ${
                      (summary.attendancePct || 0) >= 100 ? 'bg-white' : 'bg-green-600'
                    }`}
                  />
                </div>
              </div>
              <div className="rounded-2xl bg-rose-50 p-3 dark:bg-rose-950/40">
                <div className="text-[10.5px] font-bold uppercase text-rose-600/80 dark:text-rose-400">
                  Early Exit
                </div>
                <div className="mt-1 flex items-center justify-center gap-1 text-base font-extrabold text-rose-700 dark:text-rose-300">
                  <LogOut size={14} />
                  {summary.earlyExitCount || 0}
                </div>
              </div>
              <div className="rounded-2xl bg-blue-50 p-3 dark:bg-blue-950/40">
                <div className="text-[10.5px] font-bold uppercase text-blue-600/80 dark:text-blue-400">
                  Working Hours
                </div>
                <div className="mt-1 text-base font-extrabold text-blue-700 dark:text-blue-300 tabular-nums">
                  {formatDurationHM(summary.totalWorkingMinutes || 0)}
                </div>
              </div>
              <div className="rounded-2xl bg-indigo-50 p-3 dark:bg-indigo-950/40">
                <div className="text-[10.5px] font-bold uppercase text-indigo-600/80 dark:text-indigo-400">
                  Overtime
                </div>
                <div className="mt-1 flex items-center justify-center gap-1 text-base font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">
                  <Flame size={14} />
                  {formatDurationHM(summary.totalOvertimeMinutes || 0)}
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
                <div className="text-[10.5px] font-bold uppercase text-emerald-600/80 dark:text-emerald-400">
                  On Time / Early
                </div>
                <div className="mt-1 text-base font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {summary.onTimeCount || 0} / {summary.earlyCount || 0}
                </div>
              </div>
            </div>

            {sortedShiftHistory.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
                  <History size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="font-bold text-slate-800 dark:text-white">Latest Change:</span>
                  <span>
                    {formatDisplayDate(sortedShiftHistory[0].effectiveFrom || sortedShiftHistory[0].changeDate)}
                  </span>
                  <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold dark:bg-slate-700">
                    {sortedShiftHistory[0].previousShiftName || '—'}
                  </span>
                  <ArrowRight size={12} className="text-slate-400" />
                  <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-extrabold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                    {sortedShiftHistory[0].newShiftName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('shiftHistory')}
                  className="text-xs font-extrabold text-blue-600 hover:underline dark:text-blue-400"
                >
                  View History ({sortedShiftHistory.length}) →
                </button>
              </div>
            )}
          </section>
        );
      })()}

      {/* History Tabs */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 grid grid-cols-2 sm:flex flex-wrap gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          {[
            { id: 'ledger', label: `Attendance (${summary.ledger.length})` },
            { id: 'shiftHistory', label: `Shift History (${sortedShiftHistory.length})` },
            { id: 'payments', label: `Payments (${summary.monthPayments.length})` },
            { id: 'rates', label: `Rate History (${employee.rateHistory?.length || 1})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                activeTab === t.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'ledger' && (() => {
          const rows =
            ledgerFilter === 'All'
              ? summary.ledger
              : summary.ledger.filter((r) =>
                  ledgerFilter === 'Leave'
                    ? r.status.includes('Leave')
                    : r.status === ledgerFilter
                );

          return rows.length === 0 ? (
            <div className="py-8 text-center text-xs font-semibold text-slate-400">
              No attendance records for {formatMonthLabel(monthKey)}.
            </div>
          ) : (
            <>
              {/* Mobile Ledger Cards (< md) */}
              <div className="space-y-2.5 md:hidden">
                {rows.map((row) => {
                  const meta = STATUS_META[row.status] || STATUS_META.Present;
                  const pMeta = row.punctualityStatus
                    ? PUNCTUALITY_META[row.punctualityStatus] || PUNCTUALITY_META['On Time']
                    : null;
                  return (
                    <div
                      key={row.id}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {formatDisplayDate(row.date)}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {row.shiftName || 'Standard Shift'}
                            {row.shiftTiming ? ` • ${row.shiftTiming}` : ''}
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold ${meta.badge}`}>
                          {row.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tabular-nums">
                        {(row.checkIn || row.checkOut || row.markedTime) && (
                          <span className="rounded-lg bg-white px-2 py-1 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                            {row.checkIn || row.checkOut
                              ? `${row.checkIn || '—'} → ${row.checkOut || '—'}`
                              : row.markedTime}
                          </span>
                        )}
                        {pMeta && (
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${pMeta.badge}`}>
                            {row.punctualityStatus}
                            {row.isEarly && row.earlyByMinutes > 0
                              ? ` -${row.earlyByMinutes}m`
                              : ''}
                          </span>
                        )}
                        {row.workingMinutes > 0 && (
                          <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                            {formatDurationHM(row.workingMinutes)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2 dark:border-slate-700">
                        <div className="text-xs font-extrabold text-green-600 dark:text-green-400">
                          {formatCurrency(row.earnedAmount)}{' '}
                          <span className="text-[11px] font-semibold text-slate-500">
                            • {row.paymentStatus}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenMarkModal(employee.id, row.date)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 dark:border-slate-700 dark:bg-slate-900"
                            aria-label="Edit attendance"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAttendance(row.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 dark:bg-slate-900"
                            aria-label="Delete attendance"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400 dark:border-slate-800">
                      <th className="py-2.5 pr-3">Date</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Saved Shift</th>
                      <th className="py-2.5 px-3">Check In / Out</th>
                      <th className="py-2.5 px-3">Hours / OT</th>
                      <th className="py-2.5 px-3">Earned</th>
                      <th className="py-2.5 px-3">Payment</th>
                      <th className="py-2.5 pl-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.map((row) => {
                      const meta = STATUS_META[row.status] || STATUS_META.Present;
                      const pMeta = row.punctualityStatus
                        ? PUNCTUALITY_META[row.punctualityStatus] || PUNCTUALITY_META['On Time']
                        : null;
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 pr-3 font-bold text-slate-800 dark:text-white whitespace-nowrap">
                            {formatDisplayDate(row.date)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap space-y-1">
                            <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badge}`}>
                              {row.status}
                            </span>
                            {pMeta && (
                              <div>
                                <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${pMeta.badge}`}>
                                  {row.punctualityStatus}
                                  {row.isEarly && row.earlyByMinutes > 0
                                    ? ` -${row.earlyByMinutes}m`
                                    : ''}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-xs">
                            <div className="font-bold text-slate-800 dark:text-slate-200">
                              {row.shiftName || 'Standard Shift'}
                              {row.isOvernight && (
                                <span className="ml-1 rounded bg-indigo-50 px-1 py-0.5 text-[9px] font-extrabold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                  Night
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-slate-500">
                              {row.shiftTiming || ''}
                            </div>
                            {row.recalculatedAt && (
                              <span className="mt-0.5 inline-block rounded bg-indigo-50 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                Recalculated
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-xs">
                            <div className="font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {row.checkIn || row.checkOut
                                ? `${row.checkIn || '—'} → ${row.checkOut || '—'}`
                                : row.markedTime || '—'}
                            </div>
                            {(row.earlyCheckoutMinutes || 0) > 0 && (
                              <div className="mt-0.5 inline-flex items-center gap-0.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                <LogOut size={9} />
                                Early Exit -{row.earlyCheckoutMinutes}m
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-xs whitespace-nowrap">
                            <div className="font-bold text-slate-800 dark:text-slate-200">
                              {row.workingMinutes > 0 ? formatDurationHM(row.workingMinutes) : '—'}
                            </div>
                            {row.overtimeMinutes > 0 && (
                              <div className="text-[10.5px] font-bold text-green-600 dark:text-green-400">
                                OT +{formatDurationHM(row.overtimeMinutes)}
                              </div>
                            )}
                            {row.shortMinutes > 0 && (
                              <div className="text-[10.5px] font-bold text-amber-600">
                                Short -{formatDurationHM(row.shortMinutes)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-extrabold text-green-600 dark:text-green-400 whitespace-nowrap">
                            {formatCurrency(row.earnedAmount)}
                          </td>
                          <td className="py-3 px-3 font-bold text-xs whitespace-nowrap">{row.paymentStatus}</td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap">
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenMarkModal(employee.id, row.date)}
                                className="rounded-lg border border-slate-200 p-1.5 text-blue-600 dark:border-slate-700"
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteAttendance(row.id)}
                                className="rounded-lg border border-red-200 p-1.5 text-red-600"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          );
        })()}

        {activeTab === 'shiftHistory' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Shift changes for <strong className="text-slate-800 dark:text-slate-200">{employee.name}</strong>
              </div>
              <button
                type="button"
                onClick={() => onExportEmployeeShiftExcel?.(employee)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white active:scale-95 transition"
              >
                <FileSpreadsheet size={14} />
                Export Excel
              </button>
            </div>

            {sortedShiftHistory.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs font-semibold text-slate-400 dark:border-slate-700">
                No shift changes recorded yet.
              </div>
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="space-y-2.5 md:hidden">
                  {sortedShiftHistory.map((h) => (
                    <div
                      key={h.historyId}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {formatDisplayDate(h.changeDate || h.effectiveFrom)}
                          </span>
                          {h.isMonthRecalculation && (
                            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
                              Month Update ({h.affectedRecordsCount ?? 0} rec)
                            </span>
                          )}
                        </div>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {h.isMonthRecalculation && h.targetMonth
                            ? formatMonthLabel(h.targetMonth)
                            : `${formatDisplayDate(h.effectiveFrom || h.changeDate)}${
                                h.effectiveUntil ? ` → ${formatDisplayDate(h.effectiveUntil)}` : ' onwards'
                              }`}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                          {h.previousShiftName || '—'}
                        </span>
                        <ArrowRight size={13} className="text-slate-400 shrink-0" />
                        <span className="rounded-lg bg-blue-50 px-2 py-1 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                          {h.newShiftName}
                        </span>
                      </div>
                      {(h.previousShiftTiming || h.newShiftTiming) && (
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          {h.previousShiftTiming ? `${h.previousShiftTiming} → ` : ''}
                          {h.newShiftTiming || ''}
                        </div>
                      )}
                      {h.notes && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          {h.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full min-w-[660px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10.5px] font-bold uppercase text-slate-400 dark:border-slate-800">
                        <th className="py-2.5 pr-3">Date / Type</th>
                        <th className="py-2.5 px-3">Previous Shift</th>
                        <th className="py-2.5 px-3">New Shift</th>
                        <th className="py-2.5 px-3">Effective Period</th>
                        <th className="py-2.5 pl-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {sortedShiftHistory.map((h) => (
                        <tr key={h.historyId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {formatDisplayDate(h.changeDate || h.effectiveFrom)}
                            </div>
                            {h.isMonthRecalculation && (
                              <span className="mt-0.5 inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-[9.5px] font-extrabold text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
                                Month Update ({h.affectedRecordsCount ?? 0} rec)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-700 dark:text-slate-300">
                              {h.previousShiftName || '—'}
                            </div>
                            <div className="text-[10.5px] text-slate-400">
                              {h.previousShiftTiming || ''}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="inline-flex items-center gap-1.5 font-extrabold text-blue-700 dark:text-blue-400">
                              <ArrowRight size={12} className="text-slate-400" />
                              {h.newShiftName}
                            </div>
                            <div className="text-[10.5px] text-slate-500">
                              {h.newShiftTiming || ''}
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {h.isMonthRecalculation && h.targetMonth
                                ? formatMonthLabel(h.targetMonth)
                                : `${formatDisplayDate(h.effectiveFrom || h.changeDate)}${
                                    h.effectiveUntil ? ` → ${formatDisplayDate(h.effectiveUntil)}` : ' onwards'
                                  }`}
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

        {activeTab === 'payments' && (
          <div className="space-y-2.5">
            {summary.monthPayments.length === 0 ? (
              <div className="py-8 text-center text-xs font-semibold text-slate-400">
                No payment transactions for {formatMonthLabel(monthKey)}.
              </div>
            ) : (
              summary.monthPayments.map((p) => (
                <div
                  key={p.transactionId}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                      <IndianRupee size={16} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {p.type} • {p.transactionNumber}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDisplayDate(p.date)} • {p.paymentMethod} • {p.description}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-emerald-600">
                      {formatCurrency(p.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(p.transactionId)}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'rates' && (
          <div className="space-y-2.5">
            {(employee.rateHistory || [
              { effectiveDate: employee.joiningDate, rate: employee.dailyRate },
            ])
              .slice()
              .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))
              .map((entry, idx) => (
                <div
                  key={`${entry.effectiveDate}-${idx}`}
                  className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center gap-3">
                    <History size={16} className="text-indigo-600" />
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      Effective from {formatDisplayDate(entry.effectiveDate)}
                    </span>
                  </div>
                  <span className="text-base font-extrabold text-blue-600">
                    {formatCurrency(entry.rate)}/day
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
