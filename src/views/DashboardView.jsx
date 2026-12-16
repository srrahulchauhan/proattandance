import React from 'react';
import {
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Edit3,
  FileBarChart2,
  Fingerprint,
  IndianRupee,
  Settings,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wallet,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { DonutChart } from '../components/DonutChart';
import { formatDisplayDate, formatMonthLabel } from '../utils/dateUtils';
import {
  STATUS_META,
  calculateAttendanceRecord,
  formatCurrency,
} from '../utils/salaryCalculations';

export function DashboardView({
  stats,
  employees,
  attendanceRecords,
  todayDate,
  monthKey,
  policy,
  onNavigate,
  onOpenMarkModal,
  onOpenAddEmployee,
  onOpenPolicy,
}) {
  const todayMap = new Map(
    attendanceRecords
      .filter((r) => r.date === todayDate)
      .map((r) => [r.employeeId, r])
  );

  const maxDailyChart = Math.max(
    1,
    ...stats.dailyEarningsSeries.map((d) => d.amount)
  );

  const metricCards = [
    {
      label: "Today's Salary Earning",
      value: formatCurrency(stats.todayTotalSalaryEarning),
      sub: formatDisplayDate(todayDate),
      bg: 'bg-emerald-50 border-emerald-200/70',
      iconBg: 'bg-emerald-500 text-white',
      icon: IndianRupee,
      onClick: () => onNavigate('reports'),
    },
    {
      label: "Today's Attendance",
      value: `${stats.todayEmployeeAttendance} / ${stats.activeEmployees}`,
      sub: 'Marked vs Active',
      bg: 'bg-blue-50 border-blue-200/70',
      iconBg: 'bg-blue-600 text-white',
      icon: CalendarCheck,
      onClick: () => onNavigate('attendance'),
    },
    {
      label: "Today's Present",
      value: stats.todayPresentEmployees,
      sub: '1.0 day salary',
      bg: 'bg-white border-slate-200/80',
      iconBg: 'bg-emerald-100 text-emerald-700',
      icon: UserCheck,
      onClick: () => onNavigate('attendance'),
    },
    {
      label: "Today's Half Day",
      value: stats.todayHalfDayEmployees,
      sub: '0.5 day salary',
      bg: 'bg-amber-50 border-amber-200/70',
      iconBg: 'bg-amber-500 text-white',
      icon: Clock,
      onClick: () => onNavigate('attendance'),
    },
    {
      label: "Today's Absent",
      value: stats.todayAbsentEmployees,
      sub: '₹0 earning',
      bg: 'bg-red-50 border-red-200/70',
      iconBg: 'bg-red-500 text-white',
      icon: UserX,
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Month Earned Salary',
      value: formatCurrency(stats.currentMonthEarnedSalary),
      sub: formatMonthLabel(monthKey),
      bg: 'bg-indigo-50 border-indigo-200/70',
      iconBg: 'bg-indigo-600 text-white',
      icon: Wallet,
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Expected Monthly Payroll',
      value: formatCurrency(stats.expectedMonthlyPayroll),
      sub: 'Active staff target',
      bg: 'bg-white border-slate-200/80',
      iconBg: 'bg-slate-100 text-slate-700',
      icon: FileBarChart2,
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'Total Employees',
      value: stats.totalEmployees,
      sub: `${stats.activeEmployees} Active`,
      bg: 'bg-white border-slate-200/80',
      iconBg: 'bg-blue-100 text-blue-700',
      icon: Users,
      onClick: () => onNavigate('employees'),
    },
    {
      label: 'Paid Salary',
      value: formatCurrency(stats.paidSalary),
      sub: 'Paid + Advances',
      bg: 'bg-emerald-50 border-emerald-200/70',
      iconBg: 'bg-emerald-600 text-white',
      icon: CheckCircle2,
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'Pending Salary',
      value: formatCurrency(stats.pendingSalary),
      sub: 'Remaining payable',
      bg: 'bg-orange-50 border-orange-200/70',
      iconBg: 'bg-orange-500 text-white',
      icon: ArrowUpRight,
      onClick: () => onNavigate('reports'),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Live Attendance & Payroll Dashboard
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-500">
            Real-time calculations for {formatDisplayDate(todayDate)} •{' '}
            {formatMonthLabel(monthKey)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPolicy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 lg:hidden"
          >
            <Settings size={15} className="text-blue-600" />
            Policy
          </button>
          <button
            type="button"
            onClick={onOpenAddEmployee}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-blue-700 shadow-xs hover:bg-blue-50"
          >
            <UserPlus size={15} />
            <span>Add Employee</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mark')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/25 hover:brightness-105"
          >
            <Fingerprint size={15} />
            <span>Mark Attendance</span>
          </button>
        </div>
      </div>

      {/* Hero Summary Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-500 via-blue-600 to-blue-800 p-5 sm:p-6 text-white shadow-xl shadow-blue-600/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              <span>Automatic Daily Salary Engine</span>
              <span>•</span>
              <span>{policy.weeklyOffPaid ? 'Paid Weekly Off' : 'Unpaid Weekly Off'}</span>
            </div>
            <div className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
              {formatCurrency(stats.todayTotalSalaryEarning)}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-blue-100">
              Today&apos;s earned payroll across {stats.todayEmployeeAttendance} marked
              employees ({stats.todayPresentEmployees} Present, {stats.todayHalfDayEmployees}{' '}
              Half Day, {stats.todayAbsentEmployees} Absent)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenMarkModal(employees[0]?.id, todayDate)}
              className="rounded-full bg-white px-4 py-2.5 text-xs sm:text-sm font-extrabold text-blue-700 shadow-md hover:bg-blue-50"
            >
              Quick Mark Today
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="rounded-full bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-bold text-white backdrop-blur-xs hover:bg-white/25"
            >
              Export Reports
            </button>
          </div>
        </div>
      </div>

      {/* All 10 Live Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${card.bg}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-bold leading-tight text-slate-600">
                  {card.label}
                </span>
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${card.iconBg}`}
                >
                  <Icon size={14} />
                </div>
              </div>
              <div className="mt-2.5 text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
                {card.value}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-slate-500">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Charts Row: Monthly Distribution + Daily Earnings Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Monthly Attendance Overview
              </h2>
              <p className="text-xs text-slate-500">
                Calculated from {formatMonthLabel(monthKey)} attendance records
              </p>
            </div>
          </div>

          <DonutChart
            centerTitle={`${stats.attendanceDistribution.presentPct}%`}
            centerSubtitle="Present/Paid"
            segments={[
              {
                label: 'Present & Paid',
                percent: stats.attendanceDistribution.presentPct,
                color: '#18B25D',
              },
              {
                label: 'Half Day',
                percent: stats.attendanceDistribution.halfPct,
                color: '#F59E0B',
              },
              {
                label: 'Absent / Unpaid',
                percent: stats.attendanceDistribution.absentPct,
                color: '#EF4444',
              },
            ]}
          />
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Daily Salary Earnings Trend
              </h2>
              <p className="text-xs text-slate-500">
                Recent marked days in {formatMonthLabel(monthKey)}
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
              Live
            </span>
          </div>

          {stats.dailyEarningsSeries.length === 0 ? (
            <div className="flex h-36 items-center justify-center text-xs font-medium text-slate-400">
              Mark attendance to generate daily earnings chart.
            </div>
          ) : (
            <div className="flex h-40 items-end justify-around gap-2 pt-6">
              {stats.dailyEarningsSeries.map((pt) => {
                const heightPx = Math.max(
                  18,
                  Math.round((pt.amount / maxDailyChart) * 105)
                );
                const isToday = pt.date === todayDate;
                return (
                  <div key={pt.date} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[10px] font-bold text-slate-500">
                      {formatCurrency(pt.amount)}
                    </span>
                    <div
                      className={`w-6 sm:w-8 rounded-t-lg transition-all ${
                        isToday
                          ? 'bg-gradient-to-t from-blue-700 to-blue-500 shadow-md shadow-blue-600/25'
                          : 'bg-gradient-to-t from-blue-200 to-blue-400'
                      }`}
                      style={{ height: heightPx }}
                    />
                    <span
                      className={`text-[11px] font-bold ${
                        isToday ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    >
                      {pt.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Today's Employee Attendance & Live Earnings Roster */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Today&apos;s Employee Attendance ({formatDisplayDate(todayDate)})
            </h2>
            <p className="text-xs text-slate-500">
              Click any employee to mark, edit, or view their salary ledger
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="text-xs font-bold text-blue-600 hover:underline"
          >
            Open Full Calendar →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {employees.map((emp) => {
            const rawRec = todayMap.get(emp.id);
            const calc = rawRec ? calculateAttendanceRecord(rawRec, emp, policy) : null;
            const meta = calc ? STATUS_META[calc.status] : null;

            return (
              <div
                key={emp.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 hover:border-blue-200 hover:bg-blue-50/30 transition"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('profile', emp.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <Avatar employee={emp} size={42} online={emp.status === 'Active'} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900">
                      {emp.name}
                    </div>
                    <div className="text-[11.5px] font-medium text-slate-500">
                      {emp.id} • {formatCurrency(emp.dailyRate)}/day
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {calc ? (
                    <div className="text-right">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badge}`}
                      >
                        {calc.status}
                      </span>
                      <div className="mt-0.5 text-xs font-extrabold text-slate-900">
                        {formatCurrency(calc.earnedAmount)}
                      </div>
                    </div>
                  ) : (
                    <span className="rounded-full bg-slate-200/70 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                      Unmarked
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenMarkModal(emp.id, todayDate)}
                    className="rounded-xl border border-slate-200 bg-white p-2 text-blue-600 hover:bg-blue-50"
                    title={calc ? 'Edit Today Attendance' : 'Mark Today Attendance'}
                  >
                    <Edit3 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
