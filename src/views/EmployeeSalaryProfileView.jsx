import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  History,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  PlusCircle,
  Trash2,
  UserX,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { MONTH_NAMES, formatDisplayDate, formatMonthLabel } from '../utils/dateUtils';
import { getRecordLocationInfo } from '../utils/locationUtils';
import {
  STATUS_META,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from '../utils/salaryCalculations';

export function EmployeeSalaryProfileView({
  currentCompany,
  employees,
  selectedEmployeeId,
  onSelectEmployeeId,
  attendanceRecords,
  transactions,
  monthKey,
  onChangeMonth,
  todayDate,
  policy,
  onBack,
  onOpenAddEmployee,
  onEditEmployee,
  onOpenMarkModal,
  onDeleteAttendance,
  onOpenPaymentModal,
  onDeleteTransaction,
}) {
  const [activeTab, setActiveTab] = useState('ledger');
  const [ledgerFilter, setLedgerFilter] = useState('All');

  const companyEmployees = useMemo(
    () => employees.filter((e) => e.companyId === currentCompany?.companyId),
    [employees, currentCompany]
  );

  const employee =
    companyEmployees.find((e) => e.id === selectedEmployeeId) || companyEmployees[0];

  const [selYear, selMonth] = monthKey.split('-');

  const summary = useMemo(
    () =>
      calculateEmployeeMonthlySummary(
        employee,
        attendanceRecords,
        transactions,
        monthKey,
        policy
      ),
    [employee, attendanceRecords, transactions, monthKey, policy]
  );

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
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              {employee.id} • {currentCompany?.name} • Attendance {summary.attendancePct}%
            </p>
          </div>
        </div>

        {/* Employee + Month + Year Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex items-center gap-2">
          <select
            value={employee.id}
            onChange={(e) => onSelectEmployeeId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
              <span className="font-semibold">Off: {employee.weeklyOff}</span>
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
                <div className="text-sm sm:text-base font-extrabold">
                  {summary.attendancePct}%
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            {[
              { status: 'Present', count: summary.presentDays, label: 'Present', icon: CheckCircle2, cls: 'border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300' },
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

      {/* History Tabs */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 grid grid-cols-3 sm:flex gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          {[
            { id: 'ledger', label: `Attendance (${summary.ledger.length})` },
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400 dark:border-slate-800">
                    <th className="py-2.5 pr-3">Date</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Time &amp; GPS</th>
                    <th className="py-2.5 px-3">Units</th>
                    <th className="py-2.5 px-3">Daily Rate</th>
                    <th className="py-2.5 px-3">Earned</th>
                    <th className="py-2.5 px-3">Payment Status</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((row) => {
                    const meta = STATUS_META[row.status] || STATUS_META.Present;
                    const loc = getRecordLocationInfo(row);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 pr-3 font-bold text-slate-800 dark:text-white whitespace-nowrap">
                          {formatDisplayDate(row.date)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badge}`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <div className="font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {row.checkIn || row.checkOut
                              ? `${row.checkIn || '—'} → ${row.checkOut || '—'}`
                              : row.markedTime || '—'}
                          </div>
                          {loc?.mapsUrl && (
                            <a
                              href={loc.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={loc.address || 'Open in Google Maps'}
                              className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-extrabold text-blue-600 hover:underline dark:text-blue-400"
                            >
                              <MapPin size={10} />
                              Open Map
                              <ExternalLink size={9} />
                            </a>
                          )}
                        </td>
                        <td className="py-3 px-3 font-semibold">{row.dayUnits}x</td>
                        <td className="py-3 px-3 font-semibold">{formatCurrency(row.appliedRate)}</td>
                        <td className="py-3 px-3 font-extrabold text-emerald-600">
                          {formatCurrency(row.earnedAmount)}
                        </td>
                        <td className="py-3 px-3 font-bold text-xs">{row.paymentStatus}</td>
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
          );
        })()}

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
