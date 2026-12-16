import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  History,
  IndianRupee,
  Mail,
  Phone,
  PlusCircle,
  Trash2,
  UserX,
  Wallet,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { formatDisplayDate, formatMonthLabel, shiftMonth } from '../utils/dateUtils';
import {
  STATUS_META,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from '../utils/salaryCalculations';

export function EmployeeSalaryProfileView({
  employees,
  selectedEmployeeId,
  onSelectEmployeeId,
  attendanceRecords,
  payments,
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
  onDeletePayment,
}) {
  const [activeTab, setActiveTab] = useState('ledger');
  const [ledgerFilter, setLedgerFilter] = useState('All');

  const employee =
    employees.find((e) => e.id === selectedEmployeeId) || employees[0];

  const summary = useMemo(
    () =>
      calculateEmployeeMonthlySummary(
        employee,
        attendanceRecords,
        payments,
        monthKey,
        policy
      ),
    [employee, attendanceRecords, payments, monthKey, policy]
  );

  if (!employee) {
    return (
      <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center shadow-xs">
        <div className="text-base font-extrabold text-slate-900">
          No Employee Profiles Yet
        </div>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Create an employee profile to view their salary dashboard, ledger, and payment
          history.
        </p>
        <button
          type="button"
          onClick={onOpenAddEmployee}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25"
        >
          <PlusCircle size={15} />
          Create First Employee
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Bar with Employee Switcher & Month Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="hidden lg:flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 active:scale-95"
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {employee.name}
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-center gap-2.5">
          <select
            value={employee.id}
            onChange={(e) => onSelectEmployeeId(e.target.value)}
            className="w-full lg:w-auto rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm font-bold text-slate-800 shadow-2xs focus:border-blue-500 focus:outline-none"
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.id})
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonth(monthKey, -1))}
              className="rounded-lg p-1 hover:bg-slate-100 active:scale-95"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 text-xs font-bold text-slate-800">
              {formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonth(monthKey, 1))}
              className="rounded-lg p-1 hover:bg-slate-100 active:scale-95"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Profile Header + Salary Formula Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <Avatar employee={employee} size={64} online={employee.status === 'Active'} />
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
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
                <div className="mt-0.5 text-xs font-medium text-slate-500">
                  {employee.designation} • {employee.department}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEditEmployee(employee)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Edit3 size={13} />
              Edit
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-3 text-xs border border-slate-100">
            <div className="flex items-center gap-2 text-slate-600">
              <Building2 size={14} className="text-blue-600 shrink-0" />
              <span className="truncate font-semibold">{employee.company}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Phone size={14} className="text-blue-600 shrink-0" />
              <span className="truncate font-semibold">{employee.mobile}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Calendar size={14} className="text-blue-600 shrink-0" />
              <span className="font-semibold">
                Joined {formatDisplayDate(employee.joiningDate)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Mail size={14} className="text-blue-600 shrink-0" />
              <span className="font-semibold">Off: {employee.weeklyOff}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onEditEmployee(employee)}
              className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5 text-left transition hover:border-blue-300 active:scale-[0.97]"
            >
              <div className="text-[11px] font-bold uppercase text-blue-700">
                Daily Salary Rate
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {formatCurrency(employee.dailyRate)}
              </div>
              <div className="text-[11px] font-medium text-blue-600">
                Tap to edit rate
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rates')}
              className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-left transition hover:border-indigo-300 active:scale-[0.97]"
            >
              <div className="text-[11px] font-bold uppercase text-indigo-700">
                Expected Monthly
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {formatCurrency(summary.expectedMonthlySalary)}
              </div>
              <div className="text-[11px] font-medium text-indigo-600">
                {employee.monthlyWorkingDays} working days →
              </div>
            </button>
          </div>
        </div>

        {/* Right: Employee Salary Dashboard Numbers */}
        <div className="lg:col-span-7 space-y-4">
          {/* Payable Summary Card (Clickable -> Pay / Advance Modal) */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => onOpenPaymentModal(employee, summary.remainingPayableAmount)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                onOpenPaymentModal(employee, summary.remainingPayableAmount);
              }
            }}
            className="cursor-pointer rounded-3xl bg-gradient-to-br from-blue-600 to-blue-800 p-5 text-white shadow-lg shadow-blue-600/20 active:scale-[0.99] transition-transform"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-100">
                  Remaining Payable Amount ({formatMonthLabel(monthKey)})
                </div>
                <div className="mt-1 text-3xl sm:text-4xl font-extrabold">
                  {formatCurrency(summary.remainingPayableAmount)}
                </div>
                <div className="mt-1.5 text-xs text-blue-100">
                  Earned {formatCurrency(summary.totalEarnedSalary)} − Paid{' '}
                  {formatCurrency(summary.alreadyPaidAmount)} − Advance{' '}
                  {formatCurrency(summary.advanceAmount)}
                  {summary.adjustmentAmount > 0
                    ? ` − Adjustments ${formatCurrency(summary.adjustmentAmount)}`
                    : ''}
                </div>
              </div>

              <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onOpenMarkModal(employee.id, todayDate)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25 active:scale-95"
                >
                  <CalendarPlus size={14} />
                  Mark Attendance
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPaymentModal(employee, summary.remainingPayableAmount)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-blue-700 shadow-sm hover:bg-blue-50 active:scale-95"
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
                <div className="text-[11px] text-blue-100">Advance Amount</div>
                <div className="text-sm sm:text-base font-extrabold">
                  {formatCurrency(summary.advanceAmount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-blue-100">Already Paid</div>
                <div className="text-sm sm:text-base font-extrabold">
                  {formatCurrency(summary.alreadyPaidAmount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-blue-100">Adjustments</div>
                <div className="text-sm sm:text-base font-extrabold">
                  {formatCurrency(summary.adjustmentAmount)}
                </div>
              </div>
            </div>
          </div>

          {/* Attendance Breakdown Counts (Clickable Filters for Ledger) */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 text-center">
            {[
              { status: 'Present', count: summary.presentDays, label: 'Present', icon: CheckCircle2, cls: 'border-emerald-200/70 bg-emerald-50 text-emerald-700' },
              { status: 'Half Day', count: summary.halfDays, label: 'Half Day', icon: Clock, cls: 'border-amber-200/70 bg-amber-50 text-amber-700' },
              { status: 'Absent', count: summary.absentDays, label: 'Absent', icon: UserX, cls: 'border-red-200/70 bg-red-50 text-red-700' },
              { status: 'Paid Leave', count: summary.paidLeaves, label: 'Paid Leave', icon: CalendarCheck, cls: 'border-violet-200/70 bg-violet-50 text-violet-700' },
              { status: 'Unpaid Leave', count: summary.unpaidLeaves, label: 'Unpaid', icon: Wallet, cls: 'border-slate-200 bg-slate-100 text-slate-700 col-span-3 sm:col-span-1' },
            ].map((item) => {
              const selected = activeTab === 'ledger' && ledgerFilter === item.status;
              const Icon = item.icon;
              return (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => {
                    setActiveTab('ledger');
                    setLedgerFilter((prev) => (prev === item.status ? 'All' : item.status));
                  }}
                  className={`flex flex-col items-center rounded-2xl border p-3 transition active:scale-[0.96] ${item.cls} ${
                    selected ? 'ring-2 ring-blue-600' : ''
                  }`}
                >
                  <Icon size={16} className="mb-1 opacity-85" />
                  <div className="text-lg font-extrabold leading-tight">{item.count}</div>
                  <div className="text-[11px] font-bold text-slate-600">{item.label}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tabs: Monthly Salary Ledger | Payments & Advances | Rate History */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="grid grid-cols-3 sm:flex gap-2">
            {[
              { id: 'ledger', label: `Ledger (${summary.ledger.length})` },
              { id: 'payments', label: `Payments (${summary.monthPayments.length})` },
              { id: 'rates', label: `Rates (${employee.rateHistory?.length || 1})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-xl px-2.5 py-2 text-xs font-bold transition active:scale-95 ${
                  activeTab === t.id
                    ? 'bg-gradient-to-r from-blue-500 to-blue-700 text-white shadow-sm shadow-blue-600/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="text-xs font-bold text-slate-500">
            Payable Units: {summary.totalDayUnits} days
          </div>
        </div>

        {activeTab === 'ledger' && (() => {
          const displayedLedger =
            ledgerFilter === 'All'
              ? summary.ledger
              : summary.ledger.filter((r) => r.status === ledgerFilter);

          return (
            <div>
              {ledgerFilter !== 'All' && (
                <div className="mb-3 flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                  <span>Filtered by: {ledgerFilter}</span>
                  <button
                    type="button"
                    onClick={() => setLedgerFilter('All')}
                    className="underline"
                  >
                    Show All
                  </button>
                </div>
              )}

              {displayedLedger.length === 0 ? (
                <div className="py-8 text-center text-xs font-semibold text-slate-400">
                  No attendance entries matching this view for {formatMonthLabel(monthKey)}.
                </div>
              ) : (
                <>
                  {/* Mobile Native Clickable Ledger Cards */}
                  <div className="space-y-2.5 sm:hidden">
                    {displayedLedger.map((row) => {
                      const meta = STATUS_META[row.status];
                      const payBadge =
                        row.paymentStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : row.paymentStatus === 'Partial'
                          ? 'bg-amber-50 text-amber-700'
                          : row.paymentStatus === 'Pending'
                          ? 'bg-orange-50 text-orange-700'
                          : 'bg-slate-100 text-slate-500';

                      return (
                        <div
                          key={row.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => onOpenMarkModal(employee.id, row.date)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              onOpenMarkModal(employee.id, row.date);
                            }
                          }}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 active:scale-[0.985] transition"
                        >
                          <div>
                            <div className="text-sm font-extrabold text-slate-900">
                              {formatDisplayDate(row.date)}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${meta.badge}`}
                              >
                                {row.status}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">
                                {formatCurrency(row.appliedRate)} × {row.dayUnits}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <div className="text-sm font-extrabold text-slate-900">
                                {formatCurrency(row.earnedAmount)}
                              </div>
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${payBadge}`}
                              >
                                {row.paymentStatus}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteAttendance(row.id);
                              }}
                              className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600"
                              title="Delete Attendance"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400">
                          <th className="py-2.5 pr-3">Date</th>
                          <th className="py-2.5 px-3">Attendance Status</th>
                          <th className="py-2.5 px-3">Units</th>
                          <th className="py-2.5 px-3">Daily Rate</th>
                          <th className="py-2.5 px-3">Earned Amount</th>
                          <th className="py-2.5 px-3">Payment Status</th>
                          <th className="py-2.5 pl-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {displayedLedger.map((row) => {
                          const meta = STATUS_META[row.status];
                          const payBadge =
                            row.paymentStatus === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : row.paymentStatus === 'Partial'
                              ? 'bg-amber-50 text-amber-700'
                              : row.paymentStatus === 'Pending'
                              ? 'bg-orange-50 text-orange-700'
                              : 'bg-slate-100 text-slate-500';

                          return (
                            <tr
                              key={row.id}
                              onClick={() => onOpenMarkModal(employee.id, row.date)}
                              className="cursor-pointer hover:bg-slate-50/70"
                            >
                              <td className="py-3 pr-3 font-bold text-slate-800">
                                {formatDisplayDate(row.date)}
                              </td>
                              <td className="py-3 px-3">
                                <span
                                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badge}`}
                                >
                                  {row.status}
                                </span>
                              </td>
                              <td className="py-3 px-3 font-semibold text-slate-600">
                                {row.dayUnits}x
                              </td>
                              <td className="py-3 px-3 font-semibold text-slate-700">
                                {formatCurrency(row.appliedRate)}
                              </td>
                              <td className="py-3 px-3 font-extrabold text-slate-900">
                                {formatCurrency(row.earnedAmount)}
                              </td>
                              <td className="py-3 px-3">
                                <span
                                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${payBadge}`}
                                >
                                  {row.paymentStatus}
                                </span>
                              </td>
                              <td
                                className="py-3 pl-3 text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onOpenMarkModal(employee.id, row.date)}
                                    className="rounded-lg border border-slate-200 p-1.5 text-blue-600 hover:bg-blue-50"
                                    title="Edit Attendance"
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteAttendance(row.id)}
                                    className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                    title="Delete Attendance"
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
          );
        })()}

        {activeTab === 'payments' && (
          <div className="space-y-2.5">
            {summary.monthPayments.length === 0 ? (
              <div className="py-8 text-center text-xs font-semibold text-slate-400">
                No salary payments, advances, or adjustments recorded for{' '}
                {formatMonthLabel(monthKey)}.
              </div>
            ) : (
              summary.monthPayments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                      <IndianRupee size={16} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{p.type}</div>
                      <div className="text-xs text-slate-500">
                        {formatDisplayDate(p.date)} • {p.note}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-emerald-700">
                      {formatCurrency(p.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePayment(p.id)}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      title="Delete Transaction"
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
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                      <History size={16} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Effective from {formatDisplayDate(entry.effectiveDate)}
                      </div>
                      <div className="text-xs text-slate-500">
                        Applied automatically to attendance on or after this date
                      </div>
                    </div>
                  </div>
                  <span className="text-base font-extrabold text-blue-700">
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
