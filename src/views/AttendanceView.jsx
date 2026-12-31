import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  FileSpreadsheet,
  History,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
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
  MONTH_NAMES,
  formatDisplayDate,
  formatMonthLabel,
  getMonthCalendarGrid,
  getWeekdayName,
  shiftMonth,
} from '../utils/dateUtils';
import { exportAttendanceHistoryExcel } from '../utils/exportReports';
import {
  CORE_ATTENDANCE_STATUSES,
  STATUS_META,
  calculateAttendanceRecord,
  calculateCompanyDashboardStats,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from '../utils/salaryCalculations';
import {
  PUNCTUALITY_META,
  evaluateAttendanceAgainstShift,
  formatDurationHM,
  formatShiftTimingLabel,
  getEffectiveShiftForEmployee,
  isDateWeeklyOffForShift,
} from '../utils/shiftUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const YEARS = ['2024', '2025', '2026', '2027'];

export function AttendanceView({
  companies = [],
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  shifts = [],
  activeShiftId = '',
  selectedEmployeeId,
  onSelectEmployeeId,
  monthKey,
  onChangeMonth,
  todayDate,
  policy,
  onQuickMark,
  onCheckIn,
  onCheckOut,
  onBulkMark,
  onOpenMarkModal,
  onOpenMonthShiftUpdate,
  onDeleteAttendance,
  onNotify,
}) {
  const [subTab, setSubTab] = useState('calendar');
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [bulkDate, setBulkDate] = useState(todayDate);
  const [bulkStatuses, setBulkStatuses] = useState({});
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  // History Filter State
  const [historyFilterMode, setHistoryFilterMode] = useState('monthly'); // 'daily' | 'monthly' | 'yearly' | 'all'
  const [historyDate, setHistoryDate] = useState(todayDate);
  const [historyMonth, setHistoryMonth] = useState(monthKey.slice(5, 7));
  const [historyYear, setHistoryYear] = useState(monthKey.slice(0, 4));
  const [historyEmpFilter, setHistoryEmpFilter] = useState('All');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('All');
  const [historyQuery, setHistoryQuery] = useState('');

  const companyEmployees = useMemo(
    () => employees.filter((e) => e.companyId === currentCompany?.companyId),
    [employees, currentCompany]
  );
  const activeEmployees = useMemo(
    () => companyEmployees.filter((e) => e.status === 'Active'),
    [companyEmployees]
  );
  const empMap = useMemo(
    () => new Map(employees.map((e) => [e.id, e])),
    [employees]
  );

  const selectedEmployee =
    companyEmployees.find((e) => e.id === selectedEmployeeId) || companyEmployees[0];

  const selectedEmpShift = useMemo(
    () =>
      selectedEmployee
        ? getEffectiveShiftForEmployee(selectedEmployee, selectedDate, shifts, activeShiftId)
        : null,
    [selectedEmployee, selectedDate, shifts, activeShiftId]
  );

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
        const effShift = getEffectiveShiftForEmployee(
          selectedEmployee,
          rec.date,
          shifts,
          activeShiftId
        );
        map.set(rec.date, calculateAttendanceRecord(rec, selectedEmployee, policy, effShift));
      }
    }
    return map;
  }, [attendanceRecords, currentCompany, selectedEmployee, monthKey, policy, shifts, activeShiftId]);

  const monthSummary = useMemo(
    () =>
      calculateEmployeeMonthlySummary(
        selectedEmployee,
        attendanceRecords,
        transactions,
        monthKey,
        policy,
        selectedEmpShift,
        shifts,
        activeShiftId
      ),
    [selectedEmployee, attendanceRecords, transactions, monthKey, policy, selectedEmpShift, shifts, activeShiftId]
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
        shifts,
        activeShiftId,
      }),
    [currentCompany, employees, attendanceRecords, transactions, year, month, policy, shifts, activeShiftId]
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
        shifts,
        activeShiftId,
      }),
    [currentCompany, employees, attendanceRecords, transactions, year, policy, shifts, activeShiftId]
  );

  const dailyRoster = useMemo(() => {
    return companyEmployees.map((emp) => {
      const empShift = getEffectiveShiftForEmployee(emp, selectedDate, shifts, activeShiftId);
      const rec = attendanceRecords.find(
        (r) =>
          r.companyId === currentCompany?.companyId &&
          r.employeeId === emp.id &&
          r.date === selectedDate
      );
      return {
        employee: emp,
        empShift,
        record: rec ? calculateAttendanceRecord(rec, emp, policy, empShift) : null,
      };
    });
  }, [companyEmployees, attendanceRecords, currentCompany, selectedDate, policy, shifts, activeShiftId]);

  // All company records for History & Complete Excel export
  const companyAllRecords = useMemo(() => {
    return attendanceRecords
      .filter((r) => r.companyId === currentCompany?.companyId)
      .slice()
      .sort((a, b) => {
        const cmp = (b.date || '').localeCompare(a.date || '');
        if (cmp !== 0) return cmp;
        return (b.updatedAt || b.markedAt || '').localeCompare(a.updatedAt || a.markedAt || '');
      });
  }, [attendanceRecords, currentCompany]);

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    return companyAllRecords.filter((rec) => {
      if (historyFilterMode === 'daily' && rec.date !== historyDate) return false;
      if (
        historyFilterMode === 'monthly' &&
        !(rec.date || '').startsWith(`${historyYear}-${historyMonth}`)
      ) {
        return false;
      }
      if (
        historyFilterMode === 'yearly' &&
        !(rec.date || '').startsWith(`${historyYear}-`)
      ) {
        return false;
      }
      if (historyEmpFilter !== 'All' && rec.employeeId !== historyEmpFilter) return false;
      if (historyStatusFilter !== 'All') {
        if (historyStatusFilter === 'Leave') {
          if (!String(rec.status || '').includes('Leave')) return false;
        } else if (rec.status !== historyStatusFilter) {
          return false;
        }
      }
      if (q) {
        const emp = empMap.get(rec.employeeId);
        return (
          (emp?.name || '').toLowerCase().includes(q) ||
          (rec.employeeId || '').toLowerCase().includes(q) ||
          (rec.status || '').toLowerCase().includes(q) ||
          (rec.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    companyAllRecords,
    historyFilterMode,
    historyDate,
    historyYear,
    historyMonth,
    historyEmpFilter,
    historyStatusFilter,
    historyQuery,
    empMap,
  ]);

  const historyStats = useMemo(() => {
    let present = 0;
    let halfDay = 0;
    let absent = 0;
    let leave = 0;
    let countable = 0;
    let units = 0;

    for (const r of filteredHistory) {
      if (r.status === 'Present') {
        present += 1;
        countable += 1;
        units += 1;
      } else if (r.status === 'Half Day') {
        halfDay += 1;
        countable += 1;
        units += 0.5;
      } else if (r.status === 'Absent') {
        absent += 1;
        countable += 1;
      } else if (String(r.status || '').includes('Leave')) {
        leave += 1;
        countable += 1;
        if (r.status === 'Paid Leave' || (r.status === 'Leave' && policy?.leavePaid)) {
          units += 1;
        }
      }
    }

    const pct = countable > 0 ? Math.round((units / countable) * 100) : 0;
    return {
      total: filteredHistory.length,
      present,
      halfDay,
      absent,
      leave,
      pct,
    };
  }, [filteredHistory, policy]);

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

  const handleExportCompleteExcel = () => {
    const file = exportAttendanceHistoryExcel({
      records: companyAllRecords,
      companies,
      employees,
      shifts,
      activeShiftId,
      companyName: currentCompany?.name || 'attendance_pro',
      periodLabel: 'complete_history',
    });
    onNotify?.(`Exported complete attendance history (${companyAllRecords.length} records) to ${file}`);
  };

  const handleExportFilteredExcel = () => {
    const periodLabel =
      historyFilterMode === 'daily'
        ? historyDate
        : historyFilterMode === 'monthly'
        ? `${historyYear}_${historyMonth}`
        : historyFilterMode === 'yearly'
        ? historyYear
        : 'complete_history';
    const file = exportAttendanceHistoryExcel({
      records: filteredHistory,
      companies,
      employees,
      shifts,
      activeShiftId,
      companyName: currentCompany?.name || 'attendance_pro',
      periodLabel,
    });
    onNotify?.(`Exported ${filteredHistory.length} filtered attendance records to ${file}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Attendance Management — {currentCompany?.name}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            Month:{' '}
            <strong className="text-green-600 dark:text-green-400">
              {companyMonthStats.attendancePercentage}%
            </strong>{' '}
            • Year {year}:{' '}
            <strong className="text-green-600 dark:text-green-400">
              {companyYearStats.attendancePercentage}%
            </strong>{' '}
            ({companyYearStats.totalPresentDays} Present, {companyYearStats.halfDayAttendance} Half,{' '}
            {companyYearStats.totalAbsentDays} Absent)
          </p>
        </div>

        <div className="flex w-full sm:w-auto items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => onOpenMonthShiftUpdate?.(selectedEmployee?.id || '', monthKey)}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100 active:scale-95 transition dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            <RefreshCw size={13} />
            Update Shift
          </button>
          {[
            { id: 'calendar', label: 'Calendar' },
            { id: 'history', label: 'History', icon: History },
            { id: 'bulk', label: 'Bulk Mark' },
            { id: 'analytics', label: 'Chart' },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                  subTab === t.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {Icon && <Icon size={13} />}
                {t.label}
              </button>
            );
          })}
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

      {/* Month-wise Amount & Balance Bar (updates live for previous / next month) */}
      {(() => {
        const currentActualMonth = (todayDate || '').slice(0, 7);
        const isCurrentMonth = monthKey === currentActualMonth;
        const goToMonth = (nextKey) => {
          onChangeMonth(nextKey);
          setSelectedDate(nextKey === currentActualMonth ? todayDate : `${nextKey}-01`);
          setHistoryYear(nextKey.slice(0, 4));
          setHistoryMonth(nextKey.slice(5, 7));
        };
        const isFull = (companyMonthStats.attendancePercentage || 0) >= 100;
        const isSettled = (companyMonthStats.pendingSalary || 0) === 0;
        const hasAdjustments = (companyMonthStats.totalSalaryEarned || 0) > 0 &&
          companyMonthStats.totalSalaryPaid + companyMonthStats.pendingSalary !== companyMonthStats.totalSalaryEarned;
        return (
          <section className="rounded-3xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Wallet size={16} />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                    {currentCompany?.name} — {formatMonthLabel(monthKey)} Balance
                  </h2>
                  <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                    Month-wise Earned, Paid &amp; Balance Amount
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {!isCurrentMonth && currentActualMonth && (
                  <button
                    type="button"
                    onClick={() => goToMonth(currentActualMonth)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-bold text-green-700 hover:bg-green-100 active:scale-95 transition dark:border-green-800 dark:bg-green-950/50 dark:text-green-300"
                    title="Jump to Current Month"
                  >
                    <RotateCcw size={12} />
                    <span>Now</span>
                  </button>
                )}
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => goToMonth(shiftMonth(monthKey, -1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-white hover:shadow-2xs active:scale-90 transition dark:text-slate-200 dark:hover:bg-slate-700"
                    aria-label="Previous Month Balance"
                    title="Previous Month"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="px-2 text-[11px] sm:text-xs font-extrabold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                    {formatMonthLabel(monthKey)}
                  </span>
                  <button
                    type="button"
                    onClick={() => goToMonth(shiftMonth(monthKey, 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-white hover:shadow-2xs active:scale-90 transition dark:text-slate-200 dark:hover:bg-slate-700"
                    aria-label="Next Month Balance"
                    title="Next Month"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
              <div className="min-w-0 rounded-2xl border border-blue-100 bg-blue-50/70 p-2.5 sm:p-3 dark:border-blue-900/50 dark:bg-blue-950/30">
                <div className="text-[10.5px] font-bold uppercase text-blue-700/80 dark:text-blue-400">
                  Earned
                </div>
                <div className="mt-0.5 truncate text-base sm:text-lg font-extrabold text-blue-700 dark:text-blue-300 tabular-nums">
                  {formatCurrency(companyMonthStats.totalSalaryEarned || 0)}
                </div>
                <div className="truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {companyMonthStats.totalPresentDays || 0}P • {companyMonthStats.halfDayAttendance || 0}H
                </div>
              </div>

              <div className="min-w-0 rounded-2xl border border-green-100 bg-green-50/70 p-2.5 sm:p-3 dark:border-green-900/50 dark:bg-green-950/30">
                <div className="text-[10.5px] font-bold uppercase text-green-700/80 dark:text-green-400">
                  Paid / Adv
                </div>
                <div className="mt-0.5 truncate text-base sm:text-lg font-extrabold text-green-700 dark:text-green-300 tabular-nums">
                  {formatCurrency(companyMonthStats.totalSalaryPaid || 0)}
                </div>
                <div className="truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {hasAdjustments ? 'Includes adj.' : `${companyMonthStats.totalTransactions || 0} txns`}
                </div>
              </div>

              <div
                className={`min-w-0 rounded-2xl border p-2.5 sm:p-3 ${
                  isSettled
                    ? 'border-green-200 bg-green-50/70 dark:border-green-900/50 dark:bg-green-950/30'
                    : 'border-orange-200/80 bg-orange-50/80 dark:border-orange-900/50 dark:bg-orange-950/30'
                }`}
              >
                <div
                  className={`text-[10.5px] font-bold uppercase ${
                    isSettled
                      ? 'text-green-700/80 dark:text-green-400'
                      : 'text-orange-700/80 dark:text-orange-400'
                  }`}
                >
                  Balance
                </div>
                <div
                  className={`mt-0.5 truncate text-base sm:text-lg font-extrabold tabular-nums ${
                    isSettled
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-orange-700 dark:text-orange-300'
                  }`}
                >
                  {formatCurrency(companyMonthStats.pendingSalary || 0)}
                </div>
                <div
                  className={`truncate text-[10px] font-semibold ${
                    isSettled ? 'text-green-600 dark:text-green-400' : 'text-orange-600/80 dark:text-orange-400/80'
                  }`}
                >
                  {isSettled ? 'All Settled' : 'Pending Due'}
                </div>
              </div>

              <div
                className={`min-w-0 rounded-2xl border p-2.5 sm:p-3 ${
                  isFull
                    ? 'border-green-600 bg-green-600 text-white shadow-xs'
                    : 'border-green-100 bg-green-50/70 dark:border-green-900/50 dark:bg-green-950/30'
                }`}
              >
                <div
                  className={`text-[10.5px] font-bold uppercase ${
                    isFull ? 'text-green-100' : 'text-green-700/80 dark:text-green-400'
                  }`}
                >
                  Attendance
                </div>
                <div
                  className={`mt-0.5 truncate text-base sm:text-lg font-extrabold tabular-nums ${
                    isFull ? 'text-white' : 'text-green-700 dark:text-green-300'
                  }`}
                >
                  {companyMonthStats.attendancePercentage || 0}%{isFull ? ' Full' : ''}
                </div>
                <div
                  className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${
                    isFull ? 'bg-white/25' : 'bg-green-200/70 dark:bg-green-900/50'
                  }`}
                >
                  <div
                    style={{ width: `${Math.min(100, companyMonthStats.attendancePercentage || 0)}%` }}
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      isFull ? 'bg-white' : 'bg-green-600'
                    }`}
                  />
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {subTab === 'calendar' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 rounded-3xl border border-slate-200/80 bg-white p-3.5 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <select
                  value={selectedEmployee?.id || ''}
                  onChange={(e) => onSelectEmployeeId(e.target.value)}
                  className="min-h-[40px] max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
                      setSelectedDate(next === (todayDate || '').slice(0, 7) ? todayDate : `${next}-01`);
                      setHistoryYear(next.slice(0, 4));
                      setHistoryMonth(next.slice(5, 7));
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    aria-label="Previous Month"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="px-2 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                    {formatMonthLabel(monthKey)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = shiftMonth(monthKey, 1);
                      onChangeMonth(next);
                      setSelectedDate(next === (todayDate || '').slice(0, 7) ? todayDate : `${next}-01`);
                      setHistoryYear(next.slice(0, 4));
                      setHistoryMonth(next.slice(5, 7));
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    aria-label="Next Month"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
                {WEEKDAYS.map((wd) => (
                  <div key={wd} className="pb-1 text-[10px] sm:text-[11px] font-bold uppercase text-slate-400">
                    {wd}
                  </div>
                ))}
                {calendarCells.map((cell) => {
                  const rec = cell.inCurrentMonth ? employeeRecordMap.get(cell.date) : null;
                  const weekdayName = cell.inCurrentMonth ? getWeekdayName(cell.date) : '';
                  const cellShift =
                    cell.inCurrentMonth && selectedEmployee
                      ? getEffectiveShiftForEmployee(selectedEmployee, cell.date, shifts, activeShiftId)
                      : null;
                  const isWeeklyOffDay =
                    cell.inCurrentMonth && !rec && isDateWeeklyOffForShift(weekdayName, cellShift);
                  const isSel = cell.date === selectedDate;

                  // Green = Present, Amber = Half Day, Red = Absent, Blue = Weekly Off, Purple = Holiday, Grey = Not Marked
                  let tileCls =
                    'bg-slate-100/80 text-slate-600 border-slate-200/70 hover:bg-slate-200/70 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700';
                  let dotColor = '#94A3B8';

                  if (!cell.inCurrentMonth) {
                    tileCls = 'bg-transparent border-transparent text-slate-300 dark:text-slate-700';
                    dotColor = 'transparent';
                  } else if (rec) {
                    if (rec.status === 'Absent') {
                      tileCls = 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900';
                      dotColor = '#EF4444';
                    } else if (rec.status === 'Holiday') {
                      tileCls = 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-900';
                      dotColor = '#9333EA';
                    } else if (rec.status === 'Weekly Off') {
                      tileCls = 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900';
                      dotColor = '#3B82F6';
                    } else if (rec.status === 'Present' || rec.status === 'Late') {
                      tileCls = 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800';
                      dotColor = '#16A34A';
                    } else if (rec.status === 'Half Day') {
                      tileCls = 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900';
                      dotColor = '#F59E0B';
                    } else {
                      tileCls = 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-900';
                      dotColor = '#8B5CF6';
                    }
                  } else if (isWeeklyOffDay) {
                    tileCls = 'bg-blue-50 text-blue-700 border-blue-200/80 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900';
                    dotColor = '#3B82F6';
                  }

                  return (
                    <button
                      key={cell.date}
                      type="button"
                      disabled={!cell.inCurrentMonth}
                      onClick={() => cell.inCurrentMonth && setSelectedDate(cell.date)}
                      className={`flex min-h-[42px] sm:min-h-[48px] flex-col items-center justify-center rounded-xl sm:rounded-2xl border py-1.5 sm:py-2.5 text-xs sm:text-sm font-extrabold transition active:scale-95 ${tileCls} ${
                        isSel ? 'ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-slate-900 shadow-sm' : ''
                      }`}
                    >
                      <span>{cell.day}</span>
                      <span
                        className="mt-0.5 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Color Legend */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 border-t border-slate-100 pt-3 text-[11px] font-bold text-slate-600 dark:border-slate-800 dark:text-slate-300">
                {[
                  { label: 'Present', color: '#16A34A' },
                  { label: 'Half Day', color: '#F59E0B' },
                  { label: 'Absent', color: '#EF4444' },
                  { label: 'Weekly Off', color: '#3B82F6' },
                  { label: 'Holiday', color: '#9333EA' },
                  { label: 'Not Marked', color: '#94A3B8' },
                ].map((item) => (
                  <span key={item.label} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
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
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white active:scale-95 transition"
                    >
                      <Plus size={14} />
                      Mark / Edit
                    </button>
                  )}
                </div>

                {(() => {
                  const rec = employeeRecordMap.get(selectedDate);
                  const weekdayName = getWeekdayName(selectedDate);
                  const isWeeklyOffDay = !rec && isDateWeeklyOffForShift(weekdayName, selectedEmpShift);

                  if (!rec) {
                    return (
                      <div className="mt-4 space-y-2.5">
                        <div className={`rounded-2xl border p-4 text-center text-xs font-bold ${
                          isWeeklyOffDay
                            ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300'
                            : 'border-dashed border-slate-200 text-slate-400 dark:border-slate-700'
                        }`}>
                          {isWeeklyOffDay
                            ? `Weekly Off (${weekdayName}) per assigned shift`
                            : `Not Marked on ${formatDisplayDate(selectedDate)}.`}
                        </div>
                        {selectedEmpShift && (
                          <div className="rounded-2xl bg-slate-50 p-3 text-xs space-y-1 dark:bg-slate-800/70">
                            <div className="flex items-center justify-between font-bold text-slate-700 dark:text-slate-200">
                              <span className="inline-flex items-center gap-1">
                                <Clock size={12} className="text-blue-600" />
                                Assigned Shift
                              </span>
                              <span>{selectedEmpShift.name}</span>
                            </div>
                            <div className="flex justify-between text-[11px] text-slate-500">
                              <span>Timing</span>
                              <span className="font-semibold tabular-nums">
                                {formatShiftTimingLabel(selectedEmpShift)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }
                  const pMeta = rec.punctualityStatus
                    ? PUNCTUALITY_META[rec.punctualityStatus] || PUNCTUALITY_META['On Time']
                    : null;
                  const statusMeta = STATUS_META[rec.status] || STATUS_META.Present;
                  return (
                    <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">Status</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${statusMeta.badge}`}>
                            {rec.status}
                          </span>
                          {pMeta && (
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${pMeta.badge}`}>
                              {rec.punctualityStatus}
                              {rec.isEarly && rec.earlyByMinutes > 0
                                ? ` -${rec.earlyByMinutes}m`
                                : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Saved Shift Snapshot */}
                      <div className="rounded-xl border border-indigo-100 bg-white p-2.5 text-[11px] space-y-1 dark:border-indigo-900/50 dark:bg-slate-900">
                        <div className="flex items-center justify-between font-bold text-indigo-700 dark:text-indigo-300">
                          <span className="inline-flex items-center gap-1">
                            {rec.isOvernight ? <Moon size={11} /> : <Clock size={11} />}
                            {rec.shiftName || 'Assigned Shift'}
                          </span>
                          <span className="tabular-nums">{rec.shiftTiming || '—'}</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>Break / Grace</span>
                          <span className="font-semibold">
                            {rec.breakDuration ?? 60}m / {rec.gracePeriod ?? 15}m
                          </span>
                        </div>
                      </div>

                      {(rec.checkIn || rec.checkOut) && (
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">Check In / Out</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {rec.checkIn || '—'} / {rec.checkOut || '—'}
                          </span>
                        </div>
                      )}
                      {(rec.earlyCheckoutMinutes || 0) > 0 && (
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">Early Exit</span>
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            -{rec.earlyCheckoutMinutes}m
                          </span>
                        </div>
                      )}
                      {rec.workingMinutes > 0 && (
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">Working Hours</span>
                          <span className="font-bold text-blue-700 dark:text-blue-400">
                            {formatDurationHM(rec.workingMinutes)}
                            {rec.overtimeMinutes > 0
                              ? ` (OT +${formatDurationHM(rec.overtimeMinutes)})`
                              : rec.shortMinutes > 0
                              ? ` (Short -${formatDurationHM(rec.shortMinutes)})`
                              : ''}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Earned</span>
                        <span className="font-extrabold text-green-600 dark:text-green-400">
                          {formatCurrency(rec.earnedAmount)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(rec.id)}
                        className="mt-1 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white py-2 text-xs font-bold text-red-600 dark:bg-slate-900"
                      >
                        <Trash2 size={13} />
                        Delete Record
                      </button>
                    </div>
                  );
                })()}
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Monthly Summary
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                      (monthSummary.attendancePct || 0) >= 100
                        ? 'bg-green-600 text-white'
                        : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                    }`}
                  >
                    {monthSummary.attendancePct}%
                    {(monthSummary.attendancePct || 0) >= 100 ? ' Full' : ''}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    style={{ width: `${Math.min(100, monthSummary.attendancePct || 0)}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-green-500 to-green-600 transition-[width] duration-500 ease-out"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-green-50 p-3 dark:bg-green-950/40">
                    <div className="text-lg font-extrabold text-green-700 dark:text-green-300">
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

                {/* Selected Employee Month-wise Amount & Balance */}
                <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center dark:border-slate-800">
                  <div className="min-w-0 rounded-xl bg-blue-50/70 p-2.5 dark:bg-blue-950/30">
                    <div className="truncate text-xs sm:text-sm font-extrabold text-blue-700 dark:text-blue-300 tabular-nums">
                      {formatCurrency(monthSummary.totalEarnedSalary || 0)}
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-500">Earned</div>
                  </div>
                  <div className="min-w-0 rounded-xl bg-green-50/70 p-2.5 dark:bg-green-950/30">
                    <div className="truncate text-xs sm:text-sm font-extrabold text-green-700 dark:text-green-300 tabular-nums">
                      {formatCurrency(
                        (monthSummary.alreadyPaidAmount || 0) + (monthSummary.advanceAmount || 0)
                      )}
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-500">Paid + Adv</div>
                  </div>
                  <div
                    className={`min-w-0 rounded-xl p-2.5 ${
                      (monthSummary.remainingPayableAmount || 0) === 0
                        ? 'bg-green-50/70 dark:bg-green-950/30'
                        : 'bg-orange-50/80 dark:bg-orange-950/30'
                    }`}
                  >
                    <div
                      className={`truncate text-xs sm:text-sm font-extrabold tabular-nums ${
                        (monthSummary.remainingPayableAmount || 0) === 0
                          ? 'text-green-700 dark:text-green-300'
                          : 'text-orange-700 dark:text-orange-300'
                      }`}
                    >
                      {formatCurrency(monthSummary.remainingPayableAmount || 0)}
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-500">Balance</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Date-wise Roster */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Date-wise Attendance Roster — {formatDisplayDate(selectedDate)}
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[10.5px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                <span className="live-dot text-blue-500" style={{ width: '0.42rem', height: '0.42rem' }} />
                <ShieldCheck size={11} />
                Auto-uses each employee's shift
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {dailyRoster.map(({ employee, empShift, record }) => {
                return (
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
                          {empShift && (
                            <div className="truncate text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                              {empShift.name} ({formatShiftTimingLabel(empShift)})
                            </div>
                          )}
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

                    {(record?.checkIn || record?.checkOut) && (
                      <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl bg-white px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                        <span className="truncate">
                          {record?.checkIn ? `In: ${record.checkIn}` : ''}
                          {record?.checkIn && record?.checkOut ? ' • ' : ''}
                          {record?.checkOut ? `Out: ${record.checkOut}` : ''}
                          {record?.punctualityStatus ? ` • ${record.punctualityStatus}` : ''}
                        </span>
                      </div>
                    )}

                    {!isCompanyInactive && employee.status === 'Active' && (
                      <>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onCheckIn?.(employee.id, selectedDate)}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 py-1.5 text-[10.5px] font-extrabold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                          >
                            <LogIn size={11} />
                            Check In
                          </button>
                          <button
                            type="button"
                            onClick={() => onCheckOut?.(employee.id, selectedDate)}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50 py-1.5 text-[10.5px] font-extrabold text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                          >
                            <LogOut size={11} />
                            Check Out
                          </button>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5 border-t border-slate-200/70 pt-2 dark:border-slate-700">
                          {CORE_ATTENDANCE_STATUSES.map((st) => {
                            const active = record?.status === st;
                            const activeCls =
                              st === 'Present'
                                ? 'border-green-600 bg-green-600 text-white'
                                : st === 'Half Day'
                                ? 'border-amber-500 bg-amber-500 text-white'
                                : st === 'Absent'
                                ? 'border-red-600 bg-red-600 text-white'
                                : 'border-violet-600 bg-violet-600 text-white';
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => onQuickMark(employee.id, selectedDate, st)}
                                className={`min-h-[36px] rounded-lg border py-1 text-[10.5px] font-extrabold transition active:scale-95 ${
                                  active
                                    ? activeCls
                                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                                }`}
                              >
                                {st === 'Half Day' ? 'Half' : st}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {subTab === 'history' && (
        <div className="space-y-4">
          {/* History Filter & Export Toolbar */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Attendance History
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Check-in/out times, saved shifts, status &amp; notes
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportFilteredExcel}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 active:scale-95 transition dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                >
                  <FileSpreadsheet size={14} />
                  Export Filtered ({filteredHistory.length})
                </button>
                <button
                  type="button"
                  onClick={handleExportCompleteExcel}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 active:scale-95 transition"
                >
                  <FileSpreadsheet size={14} />
                  Export Complete Excel ({companyAllRecords.length})
                </button>
              </div>
            </div>

            {/* Daily / Monthly / Yearly / All Mode Switcher */}
            <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
              {[
                { id: 'daily', label: 'Daily' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'yearly', label: 'Yearly' },
                { id: 'all', label: 'All Time' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setHistoryFilterMode(m.id)}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    historyFilterMode === m.id
                      ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Filter Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {historyFilterMode === 'daily' && (
                <input
                  type="date"
                  value={historyDate}
                  onChange={(e) => setHistoryDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              )}

              {historyFilterMode === 'monthly' && (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={historyMonth}
                    onChange={(e) => setHistoryMonth(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {MONTH_NAMES.map((mName, idx) => {
                      const val = String(idx + 1).padStart(2, '0');
                      return (
                        <option key={val} value={val}>
                          {mName}
                        </option>
                      );
                    })}
                  </select>
                  <select
                    value={historyYear}
                    onChange={(e) => setHistoryYear(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {historyFilterMode === 'yearly' && (
                <select
                  value={historyYear}
                  onChange={(e) => setHistoryYear(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={historyEmpFilter}
                onChange={(e) => setHistoryEmpFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="All">All Employees ({companyEmployees.length})</option>
                {companyEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.id})
                  </option>
                ))}
              </select>

              <select
                value={historyStatusFilter}
                onChange={(e) => setHistoryStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="All">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Half Day">Half Day</option>
                <option value="Leave">Leave</option>
              </select>

              <div
                className={`flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-700 dark:bg-slate-800 ${
                  historyFilterMode === 'all' ? 'lg:col-span-2' : ''
                }`}
              >
                <Search size={14} className="shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={historyQuery}
                  onChange={(e) => setHistoryQuery(e.target.value)}
                  placeholder="Search name, ID, notes..."
                  className="w-full bg-transparent text-xs font-medium dark:text-white focus:outline-none"
                />
                {historyQuery && (
                  <button type="button" onClick={() => setHistoryQuery('')}>
                    <X size={13} className="text-slate-400" />
                  </button>
                )}
              </div>
            </div>

            {/* Filtered Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
              <div className="animate-fade-up rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {historyStats.total}
                </div>
                <div className="text-[11px] font-bold text-slate-500">Records</div>
              </div>
              <div className="animate-fade-up rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-950/40" style={{ animationDelay: '40ms' }}>
                <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                  {historyStats.present}
                </div>
                <div className="text-[11px] font-bold text-slate-500">Present</div>
              </div>
              <div className="animate-fade-up rounded-2xl bg-amber-50 p-3 dark:bg-amber-950/40" style={{ animationDelay: '80ms' }}>
                <div className="text-lg font-extrabold text-amber-700 dark:text-amber-300">
                  {historyStats.halfDay}
                </div>
                <div className="text-[11px] font-bold text-slate-500">Half Day</div>
              </div>
              <div className="animate-fade-up rounded-2xl bg-red-50 p-3 dark:bg-red-950/40" style={{ animationDelay: '120ms' }}>
                <div className="text-lg font-extrabold text-red-700 dark:text-red-300">
                  {historyStats.absent}
                </div>
                <div className="text-[11px] font-bold text-slate-500">Absent</div>
              </div>
              <div
                className={`animate-fade-up col-span-2 sm:col-span-1 rounded-2xl p-3 ${
                  historyStats.pct >= 100
                    ? 'bg-green-600 text-white shadow-xs'
                    : 'bg-green-50 dark:bg-green-950/40'
                }`}
                style={{ animationDelay: '160ms' }}
              >
                <div
                  className={`text-lg font-extrabold ${
                    historyStats.pct >= 100
                      ? 'text-white'
                      : 'text-green-700 dark:text-green-300'
                  }`}
                >
                  {historyStats.pct}%
                </div>
                <div
                  className={`text-[11px] font-bold ${
                    historyStats.pct >= 100 ? 'text-green-100' : 'text-slate-500'
                  }`}
                >
                  Attendance
                </div>
              </div>
            </div>
          </div>

          {/* History Records List / Table */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            {filteredHistory.length === 0 ? (
              <div className="py-10 text-center text-xs font-semibold text-slate-400">
                No attendance records match the selected filters.
              </div>
            ) : (
              <>
                {/* Mobile Card List (< md) */}
                <div className="space-y-2.5 md:hidden">
                  {filteredHistory.map((rec) => {
                    const emp = empMap.get(rec.employeeId);
                    const meta = STATUS_META[rec.status] || STATUS_META.Present;
                    return (
                      <div
                        key={rec.id}
                        className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/60"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                              {emp?.name || rec.employeeId}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {formatDisplayDate(rec.date)}
                              {rec.markedTime ? ` • ${rec.markedTime}` : ''}
                            </div>
                          </div>
                          <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${meta.badge}`}>
                            {rec.status}
                          </span>
                        </div>

                        {(() => {
                          const eff = rec.shiftSnapshot || getEffectiveShiftForEmployee(emp, rec.date, shifts, activeShiftId);
                          const ev = evaluateAttendanceAgainstShift(rec, eff);
                          const pMeta = ev.punctualityStatus
                            ? PUNCTUALITY_META[ev.punctualityStatus] || PUNCTUALITY_META['On Time']
                            : null;
                          return (
                            <>
                              {(rec.checkIn || rec.checkOut) && (
                                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                                  {rec.checkIn && (
                                    <span className="rounded-lg bg-white px-2 py-1 dark:bg-slate-900">
                                      In: <strong>{rec.checkIn}</strong>
                                    </span>
                                  )}
                                  {rec.checkOut && (
                                    <span className="rounded-lg bg-white px-2 py-1 dark:bg-slate-900">
                                      Out: <strong>{rec.checkOut}</strong>
                                    </span>
                                  )}
                                  {ev.workingMinutes > 0 && (
                                    <span className="rounded-lg bg-blue-50 px-2 py-1 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                      {formatDurationHM(ev.workingMinutes)}
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                                {pMeta && (
                                  <span className={`rounded-full border px-2 py-0.5 ${pMeta.badge}`}>
                                    {ev.punctualityStatus}
                                    {ev.isEarly && ev.earlyByMinutes > 0
                                      ? ` -${ev.earlyByMinutes}m`
                                      : ''}
                                  </span>
                                )}
                                {ev.earlyCheckoutMinutes > 0 && (
                                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                    Early Exit -{ev.earlyCheckoutMinutes}m
                                  </span>
                                )}
                                {ev.overtimeMinutes > 0 && (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    OT +{formatDurationHM(ev.overtimeMinutes)}
                                  </span>
                                )}
                                {rec.recalculatedAt && (
                                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                    Recalculated
                                  </span>
                                )}
                              </div>
                              {ev.shiftName && (
                                <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                                  {ev.shiftName}
                                  {ev.shiftTiming ? ` • ${ev.shiftTiming}` : ''}
                                </div>
                              )}
                            </>
                          );
                        })()}

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="truncate text-[11px] text-slate-500">
                            {rec.notes || ''}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isCompanyInactive && (
                              <button
                                type="button"
                                onClick={() => onOpenMarkModal(rec.employeeId, rec.date)}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-blue-600 dark:border-slate-700 dark:bg-slate-900"
                              >
                                <Edit3 size={13} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(rec.id)}
                              className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 dark:bg-slate-900"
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
                  <table className="w-full min-w-[820px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10.5px] font-bold uppercase text-slate-400 dark:border-slate-800">
                        <th className="py-2.5 pr-3">Date &amp; Time</th>
                        <th className="py-2.5 px-3">Employee</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Check In / Out</th>
                        <th className="py-2.5 px-3">Hours / OT / Exit</th>
                        <th className="py-2.5 px-3">Saved Shift</th>
                        <th className="py-2.5 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredHistory.map((rec) => {
                        const emp = empMap.get(rec.employeeId);
                        const meta = STATUS_META[rec.status] || STATUS_META.Present;
                        const eff = rec.shiftSnapshot || getEffectiveShiftForEmployee(emp, rec.date, shifts, activeShiftId);
                        const ev = evaluateAttendanceAgainstShift(rec, eff);
                        const pMeta = ev.punctualityStatus
                          ? PUNCTUALITY_META[ev.punctualityStatus] || PUNCTUALITY_META['On Time']
                          : null;
                        return (
                          <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                            <td className="py-3 pr-3 whitespace-nowrap">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {formatDisplayDate(rec.date)}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {rec.markedTime || rec.checkIn || rec.checkOut || '—'}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {emp?.name || rec.employeeId}
                              </div>
                              <div className="text-[11px] text-slate-500">{rec.employeeId}</div>
                            </td>
                            <td className="py-3 px-3 space-y-1">
                              <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold whitespace-nowrap ${meta.badge}`}>
                                {rec.status}
                              </span>
                              {pMeta && (
                                <div>
                                  <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${pMeta.badge}`}>
                                    {ev.punctualityStatus}
                                    {ev.isEarly && ev.earlyByMinutes > 0
                                      ? ` -${ev.earlyByMinutes}m`
                                      : ''}
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap space-y-0.5 tabular-nums">
                              <div className="text-slate-700 dark:text-slate-300">
                                In: <strong>{rec.checkIn || '—'}</strong>
                              </div>
                              <div className="text-slate-700 dark:text-slate-300">
                                Out: <strong>{rec.checkOut || '—'}</strong>
                              </div>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap space-y-0.5 tabular-nums">
                              <div className="font-bold text-slate-800 dark:text-slate-200">
                                {ev.workingMinutes > 0 ? formatDurationHM(ev.workingMinutes) : '—'}
                              </div>
                              {ev.overtimeMinutes > 0 && (
                                <div className="text-[10.5px] font-bold text-emerald-600">
                                  OT +{formatDurationHM(ev.overtimeMinutes)}
                                </div>
                              )}
                              {ev.earlyCheckoutMinutes > 0 && (
                                <div className="text-[10.5px] font-bold text-rose-600">
                                  Early Exit -{ev.earlyCheckoutMinutes}m
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <div className="font-bold text-slate-800 dark:text-slate-200">
                                {ev.shiftName || '—'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {ev.shiftTiming || ''}
                              </div>
                              {rec.recalculatedAt && (
                                <span className="mt-0.5 inline-block rounded bg-indigo-50 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                  Recalculated
                                </span>
                              )}
                            </td>
                            <td className="py-3 pl-3 text-right whitespace-nowrap">
                              <div className="inline-flex gap-1.5">
                                {!isCompanyInactive && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenMarkModal(rec.employeeId, rec.date)}
                                    className="rounded-lg border border-slate-200 p-1.5 text-blue-600 hover:bg-blue-50 dark:border-slate-700"
                                    title="Edit record"
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setDeleteTargetId(rec.id)}
                                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                  title="Delete record"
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
            )}
          </div>
        </div>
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
                        className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                          cur === st
                            ? st === 'Present'
                              ? 'border-green-600 bg-green-600 text-white'
                              : st === 'Half Day'
                              ? 'border-amber-500 bg-amber-500 text-white'
                              : st === 'Absent'
                              ? 'border-red-600 bg-red-600 text-white'
                              : 'border-violet-600 bg-violet-600 text-white'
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
                <Bar dataKey="present" name="Present" fill="#16A34A" radius={[4, 4, 0, 0]} />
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
