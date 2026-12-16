import React from 'react';
import {
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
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
  onQuickMark,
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

  const formatCompactCurrency = (amt) => {
    if (amt >= 100000) return `₹${(amt / 100000).toFixed(1)}L`;
    if (amt >= 1000) return `₹${(amt / 1000).toFixed(1)}k`;
    return `₹${amt}`;
  };

  const metricCards = [
    {
      label: "Today's Salary Earning",
      value: formatCurrency(stats.todayTotalSalaryEarning),
      sub: formatDisplayDate(todayDate),
      bg: 'bg-emerald-50 border-emerald-200/70',
      iconBg: 'bg-emerald-500 text-white',
      icon: IndianRupee,
      onClick: () => onNavigate('reports', undefined, 'daily'),
    },
    {
      label: "Today's Attendance",
      value: `${stats.todayEmployeeAttendance} / ${stats.activeEmployees}`,
      sub: 'Today',
      bg: 'bg-blue-50 border-blue-200/70',
      iconBg: 'bg-blue-600 text-white',
      icon: CalendarCheck,
      onClick: () => onNavigate('attendance'),
    },
    {
      label: "Today's Present",
      value: stats.todayPresentEmployees,
      sub: 'Employees',
      bg: 'bg-white border-slate-200/80',
      iconBg: 'bg-emerald-100 text-emerald-700',
      icon: UserCheck,
      onClick: () => onNavigate('attendance'),
    },
    {
      label: "Today's Half Day",
      value: stats.todayHalfDayEmployees,
      sub: 'Employees',
      bg: 'bg-amber-50 border-amber-200/70',
      iconBg: 'bg-amber-500 text-white',
      icon: Clock,
      onClick: () => onNavigate('attendance'),
    },
    {
      label: "Today's Absent",
      value: stats.todayAbsentEmployees,
      sub: 'Employees',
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
      sub: 'Target',
      bg: 'bg-white border-slate-200/80',
      iconBg: 'bg-slate-100 text-slate-700',
      icon: FileBarChart2,
      onClick: () => onNavigate('reports', undefined, 'monthly'),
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
      sub: 'Settled',
      bg: 'bg-emerald-50 border-emerald-200/70',
      iconBg: 'bg-emerald-600 text-white',
      icon: CheckCircle2,
      onClick: () => onNavigate('reports', undefined, 'paid'),
    },
    {
      label: 'Pending Salary',
      value: formatCurrency(stats.pendingSalary),
      sub: 'Payable',
      bg: 'bg-orange-50 border-orange-200/70',
      iconBg: 'bg-orange-500 text-white',
      icon: ArrowUpRight,
      onClick: () => onNavigate('reports', undefined, 'pending'),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Desktop Header (Mobile uses Android MobileAppBar) */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Dashboard
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPolicy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50"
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

      {/* Hero Summary Card (Clickable -> Daily Report with Live Pulse & Floating Glow) */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onNavigate('reports', undefined, 'daily')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onNavigate('reports', undefined, 'daily');
        }}
        className="animate-fade-up relative cursor-pointer overflow-hidden rounded-3xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 p-5 sm:p-6 text-white shadow-xl shadow-blue-600/25 hover:shadow-2xl hover:shadow-blue-600/30 active:scale-[0.985] transition-all duration-200"
      >
        <div className="animate-soft-float pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 h-32 w-32 rounded-full bg-blue-300/15 blur-xl" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-xs">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-80" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>Live Daily Salary Engine</span>
              <span>•</span>
              <span>{policy.weeklyOffPaid ? 'Paid Weekly Off' : 'Unpaid Weekly Off'}</span>
            </div>
            <div className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
              {formatCurrency(stats.todayTotalSalaryEarning)}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-blue-100">
              {stats.todayEmployeeAttendance} Marked • {stats.todayPresentEmployees} Present •{' '}
              {stats.todayHalfDayEmployees} Half Day • {stats.todayAbsentEmployees} Absent
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenMarkModal(employees[0]?.id, todayDate);
              }}
              className="rounded-full bg-white px-4 py-2.5 text-xs sm:text-sm font-extrabold text-blue-700 shadow-md hover:bg-blue-50 active:scale-95"
            >
              Quick Mark Today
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
              className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] ${card.bg}`}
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

      {/* Charts Row: Monthly Distribution + Daily Earnings Trend (Both Clickable) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="w-full text-left rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-blue-200 hover:shadow-md active:scale-[0.99]"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              Attendance Overview
            </h2>
            <ChevronRight size={18} className="text-slate-400" />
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
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports', undefined, 'daily')}
          className="w-full text-left rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-blue-200 hover:shadow-md active:scale-[0.99]"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              Daily Earnings
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live
              <ChevronRight size={13} />
            </span>
          </div>

          {stats.dailyEarningsSeries.length === 0 ? (
            <div className="flex h-36 items-center justify-center text-xs font-medium text-slate-400">
              No records yet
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
                  <div key={pt.date} className="flex flex-1 min-w-0 flex-col items-center gap-1.5">
                    <span className="truncate max-w-full text-[10px] font-bold text-slate-500">
                      <span className="sm:hidden">{formatCompactCurrency(pt.amount)}</span>
                      <span className="hidden sm:inline">{formatCurrency(pt.amount)}</span>
                    </span>
                    <div
                      className={`w-6 sm:w-8 rounded-t-lg transition-all duration-500 ease-out ${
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
        </button>
      </div>

      {/* Today's Employee Attendance & Live Earnings Roster */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900">
            Today&apos;s Attendance ({formatDisplayDate(todayDate)})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="text-xs font-bold text-blue-600 hover:underline"
          >
            Calendar →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {employees.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-blue-200 bg-blue-50/40 p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 mb-3">
                <UserPlus size={22} />
              </div>
              <div className="text-sm font-extrabold text-slate-900">
                No Employees Yet
              </div>
              <button
                type="button"
                onClick={onOpenAddEmployee}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25 active:scale-95"
              >
                <UserPlus size={15} />
                Create First Employee
              </button>
            </div>
          ) : (
            employees.map((emp) => {
            const rawRec = todayMap.get(emp.id);
            const calc = rawRec ? calculateAttendanceRecord(rawRec, emp, policy) : null;
            const meta = calc ? STATUS_META[calc.status] : null;

            return (
              <div
                key={emp.id}
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('profile', emp.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onNavigate('profile', emp.id);
                }}
                className="flex cursor-pointer flex-col gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 hover:border-blue-200 hover:bg-blue-50/30 active:scale-[0.985] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <Avatar employee={emp} size={42} online={emp.status === 'Active'} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-slate-900">
                        {emp.name}
                      </div>
                      <div className="text-[11.5px] font-medium text-slate-500">
                        {emp.id} • {formatCurrency(emp.dailyRate)}/day
                      </div>
                    </div>
                  </div>

                  {calc ? (
                    <div className="text-right shrink-0">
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
                    <span className="rounded-full bg-slate-200/70 px-2.5 py-1 text-[11px] font-bold text-slate-600 shrink-0">
                      Unmarked
                    </span>
                  )}
                </div>

                {/* 1-Tap Android Quick Mark Chips */}
                <div
                  className="grid grid-cols-4 gap-1.5 border-t border-slate-200/70 pt-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {[
                    { code: 'P', status: 'Present', activeCls: 'bg-emerald-600 text-white border-emerald-600 shadow-xs' },
                    { code: 'HD', status: 'Half Day', activeCls: 'bg-amber-500 text-white border-amber-500 shadow-xs' },
                    { code: 'A', status: 'Absent', activeCls: 'bg-red-600 text-white border-red-600 shadow-xs' },
                  ].map((chip) => {
                    const isActive = calc?.status === chip.status;
                    return (
                      <button
                        key={chip.code}
                        type="button"
                        onClick={() => onQuickMark(emp.id, todayDate, chip.status)}
                        className={`rounded-xl border py-1.5 text-[11px] font-extrabold active:scale-95 transition ${
                          isActive
                            ? chip.activeCls
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                        title={`Mark ${chip.status}`}
                      >
                        {chip.code}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => onOpenMarkModal(emp.id, todayDate)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-blue-600 hover:bg-blue-50 active:scale-95"
                  >
                    <Edit3 size={12} />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>
    </div>
  );
}
