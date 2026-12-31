import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileSpreadsheet,
  History,
  Moon,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { formatMonthLabel } from '../utils/dateUtils';
import {
  calculateEmployeeMonthlySummary,
  calculateExpectedMonthlySalary,
  formatCurrency,
} from '../utils/salaryCalculations';
import {
  SHIFT_TYPE_META,
  formatDurationHM,
  formatShiftTimingLabel,
  getEffectiveShiftForEmployee,
  isOvernightShift,
} from '../utils/shiftUtils';

export function EmployeesView({
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  shifts = [],
  activeShiftId = '',
  todayDate = '',
  monthKey,
  policy,
  onOpenAdd,
  onOpenEdit,
  onOpenEmployeeShiftModal,
  onOpenMonthShiftUpdate,
  onExportAllEmployeeShiftsExcel,
  onExportEmployeeShiftExcel,
  onToggleEmployeeStatus,
  onDeleteEmployee,
  onViewProfile,
}) {
  const [statusFilter, setStatusFilter] = useState('Active');
  const [query, setQuery] = useState('');
  const [confirmDeleteEmp, setConfirmDeleteEmp] = useState(null);

  const companyEmployees = useMemo(
    () => employees.filter((e) => e.companyId === currentCompany?.companyId),
    [employees, currentCompany]
  );

  const activeCount = companyEmployees.filter((e) => e.status === 'Active').length;
  const inactiveCount = companyEmployees.filter((e) => e.status === 'Inactive').length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companyEmployees.filter((emp) => {
      const matchStatus = statusFilter === 'All' || emp.status === statusFilter;
      const matchQuery =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        (emp.designation || '').toLowerCase().includes(q) ||
        (emp.department || '').toLowerCase().includes(q) ||
        (emp.assignedShift?.name || '').toLowerCase().includes(q) ||
        (emp.mobile || '').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [companyEmployees, statusFilter, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Employees
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {activeCount} Active • {inactiveCount} Inactive • {formatMonthLabel(monthKey)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenMonthShiftUpdate?.('', monthKey)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 active:scale-95 transition dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300"
          >
            <RefreshCw size={14} />
            <span>Update Month Shift</span>
          </button>
          <button
            type="button"
            onClick={onExportAllEmployeeShiftsExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 active:scale-95 transition dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <FileSpreadsheet size={15} />
            <span>Shift Report (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-600/25 active:scale-95"
          >
            <Plus size={16} />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-3 sm:flex items-center gap-2">
          {[
            { key: 'Active', label: `Active (${activeCount})` },
            { key: 'Inactive', label: `Inactive (${inactiveCount})` },
            { key: 'All', label: `All (${companyEmployees.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === tab.key
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-2xs sm:w-64 dark:border-slate-700 dark:bg-slate-800">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, ID, shift..."
            className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-800 dark:text-white focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')}>
              <X size={14} className="text-slate-400" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((emp) => {
          const expectedMonthly = calculateExpectedMonthlySalary(emp);
          const empShift = getEffectiveShiftForEmployee(emp, todayDate, shifts, activeShiftId);
          const shiftMeta =
            SHIFT_TYPE_META[empShift?.type] || SHIFT_TYPE_META['Custom Shift'];
          const overnight = isOvernightShift(empShift);
          const monthSummary = calculateEmployeeMonthlySummary(
            emp,
            attendanceRecords,
            transactions,
            monthKey,
            policy,
            empShift,
            shifts,
            activeShiftId
          );
          const todayRec = attendanceRecords.find(
            (r) =>
              r.companyId === emp.companyId &&
              r.employeeId === emp.id &&
              r.date === todayDate
          );
          const isShiftInactive = emp.assignedShift?.status === 'Inactive';
          const shiftChangesCount = Array.isArray(emp.shiftHistory)
            ? emp.shiftHistory.length
            : 0;

          return (
            <div
              key={emp.id}
              onClick={() => onViewProfile(emp.id)}
              className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar employee={emp} size={48} online={emp.status === 'Active'} />
                    <div className="min-w-0">
                      <div className="truncate text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        {emp.name}
                      </div>
                      <div className="text-xs font-bold text-blue-600 dark:text-blue-400">
                        {emp.id}
                      </div>
                      <div className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                        {emp.designation} • {emp.department}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      emp.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                    }`}
                  >
                    {emp.status}
                  </span>
                </div>

                {/* Individual Shift Strip */}
                <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-2.5 space-y-1.5 dark:border-indigo-900/50 dark:bg-indigo-950/25">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${shiftMeta.badge}`}
                      >
                        {overnight ? <Moon size={11} /> : <Clock size={11} />}
                        {empShift?.name || 'No Shift'}
                      </span>
                      {isShiftInactive && (
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10.5px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          Inactive
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Today:{' '}
                      <strong
                        className={
                          todayRec?.status === 'Present'
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-slate-900 dark:text-white'
                        }
                      >
                        {todayRec ? todayRec.status : 'Unmarked'}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-indigo-800 dark:text-indigo-200 tabular-nums">
                    <span className="truncate">{empShift ? formatShiftTimingLabel(empShift) : '—'}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewProfile(emp.id, 'shiftHistory');
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] text-slate-500 hover:bg-indigo-100 hover:text-indigo-700 dark:text-slate-400 dark:hover:bg-indigo-950/70 dark:hover:text-indigo-300"
                      title="View Shift Change History"
                    >
                      <History size={11} />
                      {shiftChangesCount} changes
                    </button>
                  </div>
                </div>

                {/* Attendance Percentage Progress Strip */}
                <div className="mt-2.5 rounded-xl bg-green-50/70 px-2.5 py-2 border border-green-100 dark:border-green-900/50 dark:bg-green-950/30">
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10.5px] font-bold">
                    <span className="text-green-800 dark:text-green-300">Attendance</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                        (monthSummary.attendancePct || 0) >= 100
                          ? 'bg-green-600 text-white'
                          : 'text-green-700 dark:text-green-300'
                      }`}
                    >
                      {monthSummary.attendancePct || 0}%
                      {(monthSummary.attendancePct || 0) >= 100 ? ' Full' : ''}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-green-200/60 dark:bg-green-900/50">
                    <div
                      style={{ width: `${Math.min(100, monthSummary.attendancePct || 0)}%` }}
                      className="h-full rounded-full bg-green-600 transition-[width] duration-500 ease-out"
                    />
                  </div>
                </div>

                {/* Shift Attendance Metrics */}
                <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 p-2 text-center border border-slate-100 dark:border-slate-800 dark:bg-slate-800/70">
                  <div>
                    <div className="text-[10.5px] font-medium text-green-600 dark:text-green-400">
                      Present
                    </div>
                    <div className="inline-flex items-center gap-0.5 text-xs font-extrabold text-green-700 dark:text-green-300">
                      <CheckCircle2 size={12} className="text-green-600 dark:text-green-400" />
                      {monthSummary.presentDays || 0}
                    </div>
                  </div>
                  <div className="border-x border-slate-200 dark:border-slate-700">
                    <div className="text-[10.5px] font-medium text-blue-600 dark:text-blue-400">
                      Hours
                    </div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {formatDurationHM(monthSummary.totalWorkingMinutes || 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-medium text-indigo-600 dark:text-indigo-400">
                      Overtime
                    </div>
                    <div className="text-xs font-extrabold text-green-600 dark:text-green-400 tabular-nums">
                      {formatDurationHM(monthSummary.totalOvertimeMinutes || 0)}
                    </div>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2 text-center border border-slate-100 dark:border-slate-800 dark:bg-slate-800/70">
                  <div>
                    <div className="text-[10.5px] font-medium text-slate-500">Daily</div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(emp.dailyRate)}
                    </div>
                  </div>
                  <div className="border-x border-slate-200 dark:border-slate-700">
                    <div className="text-[10.5px] font-medium text-slate-500">Monthly</div>
                    <div className="text-xs font-extrabold text-blue-700 dark:text-blue-400">
                      {formatCurrency(expectedMonthly)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-medium text-slate-500">Earned</div>
                    <div className="text-xs font-extrabold text-emerald-600">
                      {formatCurrency(monthSummary.totalEarnedSalary)}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="mt-3.5 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onViewProfile(emp.id)}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 active:scale-[0.98] transition dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    <Eye size={14} className="shrink-0" />
                    <span className="truncate">Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEmployeeShiftModal?.(emp, 'edit')}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 active:scale-[0.98] transition dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300"
                    title="Configure Individual Shift"
                  >
                    <SlidersHorizontal size={14} className="shrink-0" />
                    <span className="truncate">Shift</span>
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onExportEmployeeShiftExcel?.(emp)}
                    className="flex min-h-[36px] items-center justify-center rounded-xl border border-green-200 bg-green-50 text-green-700 hover:bg-green-100 active:scale-95 transition dark:border-green-900 dark:bg-green-950/50 dark:text-green-300"
                    title="Export Shift Report (.xlsx)"
                    aria-label={`Export ${emp.name} shift report`}
                  >
                    <FileSpreadsheet size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEdit(emp)}
                    className="flex min-h-[36px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 transition dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    title="Edit Employee"
                    aria-label={`Edit ${emp.name}`}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleEmployeeStatus(
                        emp.id,
                        emp.status === 'Active' ? 'Inactive' : 'Active'
                      )
                    }
                    className="flex min-h-[36px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 transition dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    title={emp.status === 'Active' ? 'Deactivate' : 'Reactivate'}
                    aria-label={`Toggle ${emp.name} status`}
                  >
                    <RefreshCw size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteEmp(emp)}
                    className="flex min-h-[36px] items-center justify-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50 active:scale-95 transition dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                    title="Delete Employee"
                    aria-label={`Delete ${emp.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              No {statusFilter !== 'All' ? statusFilter : ''} employees in{' '}
              {currentCompany?.name}
            </div>
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md"
            >
              <Plus size={15} />
              Add Employee
            </button>
          </div>
        )}
      </div>

      {confirmDeleteEmp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDeleteEmp(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Delete {confirmDeleteEmp.name}?
            </h3>
            <p className="mt-1.5 text-xs text-slate-500">
              Removes {confirmDeleteEmp.id} and linked attendance &amp; salary records.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteEmp(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteEmployee(confirmDeleteEmp.id);
                  setConfirmDeleteEmp(null);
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
