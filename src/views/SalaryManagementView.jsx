import React, { useMemo } from 'react';
import { PlusCircle, Receipt, Wallet } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Avatar } from '../components/Avatar';
import { DateFilterBar } from '../components/DateFilterBar';
import { getFilterLabel } from '../utils/dateUtils';
import {
  calculateCompanyDashboardStats,
  calculateEmployeeSummaryByFilter,
  formatCurrency,
} from '../utils/salaryCalculations';

const PIE_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

export function SalaryManagementView({
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  dateFilter,
  policy,
  onChangeFilter,
  onOpenPaymentModal,
  onOpenExpenseModal,
  onOpenProfile,
}) {
  const companyEmployees = useMemo(
    () => employees.filter((e) => e.companyId === currentCompany?.companyId),
    [employees, currentCompany]
  );

  const stats = useMemo(() => {
    if (!currentCompany) return null;
    return calculateCompanyDashboardStats({
      company: currentCompany,
      employees,
      attendanceRecords,
      transactions,
      dateFilter,
      policy,
    });
  }, [currentCompany, employees, attendanceRecords, transactions, dateFilter, policy]);

  const rows = useMemo(
    () =>
      companyEmployees.map((emp) => ({
        employee: emp,
        summary: calculateEmployeeSummaryByFilter(
          emp,
          attendanceRecords,
          transactions,
          dateFilter,
          policy
        ),
      })),
    [companyEmployees, attendanceRecords, transactions, dateFilter, policy]
  );

  const pendingChartData = useMemo(
    () =>
      rows
        .filter((r) => r.summary.remainingPayableAmount > 0)
        .map((r) => ({
          name: r.employee.name.split(' ')[0],
          pending: r.summary.remainingPayableAmount,
        })),
    [rows]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Salary Management — {currentCompany?.name}
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {getFilterLabel(dateFilter)} • Earned, Paid, Advances &amp; Pending Settlements
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenExpenseModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-bold text-purple-700 dark:border-purple-900 dark:bg-purple-950/50 dark:text-purple-300"
          >
            <Receipt size={15} />
            Add Expense
          </button>
          <button
            type="button"
            onClick={() => onOpenPaymentModal(companyEmployees[0], 0)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/25"
          >
            <PlusCircle size={15} />
            Record Payment
          </button>
        </div>
      </div>

      <DateFilterBar dateFilter={dateFilter} onChangeFilter={onChangeFilter} />

      {/* Top Payroll Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Salary Earned', val: formatCurrency(stats.totalSalaryEarned), cls: 'text-blue-700 dark:text-blue-400' },
            { label: 'Total Salary Paid', val: formatCurrency(stats.totalSalaryPaid), cls: 'text-emerald-600' },
            { label: 'Pending Salary', val: formatCurrency(stats.pendingSalary), cls: 'text-orange-600' },
            { label: 'Monthly Expenses', val: formatCurrency(stats.monthlyExpenses), cls: 'text-purple-600' },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {c.label}
              </div>
              <div className={`mt-1.5 text-xl sm:text-2xl font-extrabold ${c.cls}`}>
                {c.val}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts: Pending Salary + Monthly Expense Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            Pending Salary Distribution
          </h3>
          {pendingChartData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs font-semibold text-slate-400">
              All salaries settled for this period!
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pendingChartData}
                    dataKey="pending"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {pendingChartData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            Monthly Expense Chart ({dateFilter.year})
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.yearlyOverview || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Expenses"
                  stroke="#9333EA"
                  fill="#D8B4FE"
                  fillOpacity={0.45}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Employee-wise Salary Sheet */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Employee Salary Sheet
          </h2>
          <Wallet size={18} className="text-blue-600" />
        </div>

        {/* Mobile Salary Cards (< md) */}
        <div className="space-y-3 md:hidden">
          {rows.map(({ employee, summary }) => (
            <div
              key={employee.id}
              onClick={() => onOpenProfile(employee.id)}
              className="cursor-pointer rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2.5 dark:border-slate-800 dark:bg-slate-800/60"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar employee={employee} size={38} online={employee.status === 'Active'} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                      {employee.name}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {employee.id} • {formatCurrency(employee.dailyRate)}/day
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                    (summary.attendancePct || 0) >= 100
                      ? 'bg-green-600 text-white'
                      : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                  }`}
                >
                  {summary.attendancePct}%
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700">
                <div
                  style={{ width: `${Math.min(100, summary.attendancePct || 0)}%` }}
                  className="h-full rounded-full bg-green-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-xl bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">Earned</div>
                  <div className="font-extrabold text-blue-600">
                    {formatCurrency(summary.totalEarnedSalary)}
                  </div>
                </div>
                <div className="rounded-xl bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">Paid</div>
                  <div className="font-extrabold text-green-600">
                    {formatCurrency(summary.alreadyPaidAmount + summary.advanceAmount)}
                  </div>
                </div>
                <div className="rounded-xl bg-white p-2 dark:bg-slate-900">
                  <div className="text-slate-400">Pending</div>
                  <div className="font-extrabold text-orange-600">
                    {formatCurrency(summary.remainingPayableAmount)}
                  </div>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-2 pt-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-[11px] font-semibold text-slate-500">
                  {summary.presentDays}P / {summary.halfDays}H / {summary.absentDays}A
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenPaymentModal(employee, summary.remainingPayableAmount)
                  }
                  className="min-h-[36px] rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white active:scale-95 transition"
                >
                  Pay / Advance
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400 dark:border-slate-800">
                <th className="py-2.5 pr-3">Employee</th>
                <th className="py-2.5 px-3">Daily / Monthly</th>
                <th className="py-2.5 px-3">Attendance</th>
                <th className="py-2.5 px-3">Earned</th>
                <th className="py-2.5 px-3">Paid + Adv</th>
                <th className="py-2.5 px-3">Pending</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map(({ employee, summary }) => (
                <tr key={employee.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-3">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(employee.id)}
                      className="flex items-center gap-2.5 text-left"
                    >
                      <Avatar employee={employee} size={36} online={employee.status === 'Active'} />
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {employee.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {employee.id} • {employee.status}
                        </div>
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">
                    {formatCurrency(employee.dailyRate)} /{' '}
                    {formatCurrency(summary.expectedMonthlySalary)}
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <span>
                        {summary.presentDays}P / {summary.halfDays}H / {summary.absentDays}A
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                          (summary.attendancePct || 0) >= 100
                            ? 'bg-green-600 text-white'
                            : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                        }`}
                      >
                        {summary.attendancePct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-extrabold text-blue-600">
                    {formatCurrency(summary.totalEarnedSalary)}
                  </td>
                  <td className="py-3 px-3 font-extrabold text-green-600 dark:text-green-400">
                    {formatCurrency(summary.alreadyPaidAmount + summary.advanceAmount)}
                  </td>
                  <td className="py-3 px-3 font-extrabold text-orange-600">
                    {formatCurrency(summary.remainingPayableAmount)}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPaymentModal(employee, summary.remainingPayableAmount)
                      }
                      className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
                    >
                      Pay / Advance
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
