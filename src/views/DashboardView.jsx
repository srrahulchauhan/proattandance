import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Fingerprint,
  IndianRupee,
  Percent,
  Receipt,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { Avatar } from '../components/Avatar';
import { formatDisplayDate, getFilterLabel } from '../utils/dateUtils';
import {
  STATUS_META,
  calculateAttendanceRecord,
  formatCurrency,
} from '../utils/salaryCalculations';

export function DashboardView({
  companies,
  currentCompany,
  stats,
  companiesComparison,
  employees,
  attendanceRecords,
  dateFilter,
  todayDate,
  policy,
  isTransitioning,
  onSelectCompany,
  onQuickMark,
  onOpenMarkModal,
  onOpenAddEmployee,
  onOpenAddCompany,
  onNavigate,
}) {
  const companyEmployees = useMemo(
    () =>
      employees.filter(
        (e) => e.companyId === currentCompany?.companyId && e.status === 'Active'
      ),
    [employees, currentCompany]
  );

  const quickMarkDate =
    dateFilter.mode === 'daily' ? dateFilter.date : todayDate;

  const quickMarkMap = useMemo(() => {
    const map = new Map();
    for (const r of attendanceRecords) {
      if (r.companyId === currentCompany?.companyId && r.date === quickMarkDate) {
        map.set(r.employeeId, r);
      }
    }
    return map;
  }, [attendanceRecords, currentCompany, quickMarkDate]);

  const isCompanyInactive = currentCompany?.status === 'Inactive';

  const activeCompanies = useMemo(
    () => (companies || []).filter((c) => c.status === 'Active'),
    [companies]
  );

  // Live Today Stats for Current Company (updates immediately when marking today's attendance)
  const todaySummary = useMemo(() => {
    let present = 0;
    let halfDay = 0;
    let absent = 0;
    let earnedToday = 0;
    for (const emp of companyEmployees) {
      const rec = quickMarkMap.get(emp.id);
      if (!rec) continue;
      const calc = calculateAttendanceRecord(rec, emp, policy);
      earnedToday += calc.earnedAmount;
      if (calc.status === 'Present') present += 1;
      else if (calc.status === 'Half Day') halfDay += 1;
      else if (calc.status === 'Absent') absent += 1;
    }
    return {
      marked: quickMarkMap.size,
      present,
      halfDay,
      absent,
      earnedToday: Math.round(earnedToday),
    };
  }, [companyEmployees, quickMarkMap, policy]);

  const kpiCards = [
    {
      label: 'Total Active Employees',
      value: stats.totalActiveEmployees,
      icon: Users,
      accent: 'from-blue-500 to-blue-600',
      bg: 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-100 dark:border-blue-900/50',
      onClick: () => onNavigate('employees'),
    },
    {
      label: 'Total Present Days',
      value: stats.totalPresentDays,
      icon: UserCheck,
      accent: 'from-emerald-500 to-emerald-600',
      bg: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900/50',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Total Absent Days',
      value: stats.totalAbsentDays,
      icon: UserX,
      accent: 'from-red-500 to-rose-600',
      bg: 'bg-red-50/70 dark:bg-red-950/30 border-red-100 dark:border-red-900/50',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Half-Day Attendance',
      value: stats.halfDayAttendance,
      icon: Clock,
      accent: 'from-amber-500 to-orange-500',
      bg: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/50',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Attendance Percentage',
      value: stats.attendancePercentage,
      suffix: '%',
      icon: Percent,
      accent: 'from-indigo-500 to-violet-600',
      bg: 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/50',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Total Salary Earned',
      value: stats.totalSalaryEarned,
      isCurrency: true,
      icon: IndianRupee,
      accent: 'from-blue-600 to-indigo-700',
      bg: 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Total Salary Paid',
      value: stats.totalSalaryPaid,
      isCurrency: true,
      icon: CheckCircle2,
      accent: 'from-emerald-600 to-teal-600',
      bg: 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Pending Salary',
      value: stats.pendingSalary,
      isCurrency: true,
      icon: Wallet,
      accent: 'from-orange-500 to-red-500',
      bg: 'bg-orange-50/60 dark:bg-orange-950/30 border-orange-100 dark:border-orange-900/50',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Monthly Expenses',
      value: stats.monthlyExpenses,
      isCurrency: true,
      icon: Receipt,
      accent: 'from-purple-500 to-fuchsia-600',
      bg: 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800',
      onClick: () => onNavigate('transactions'),
    },
    {
      label: 'Total Transactions',
      value: stats.totalTransactions,
      icon: ArrowLeftRight,
      accent: 'from-cyan-500 to-blue-600',
      bg: 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800',
      onClick: () => onNavigate('transactions'),
    },
  ];

  if (!currentCompany) {
    return (
      <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Create Your First Company Workspace
        </h2>
        <button
          type="button"
          onClick={onOpenAddCompany}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md"
        >
          Add New Company
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Active Companies Quick Switcher Strip (when multiple Active companies exist or current is Inactive) */}
      {(activeCompanies.length > 1 || isCompanyInactive) && activeCompanies.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
              Active Companies:
            </span>
            {activeCompanies.map((comp) => {
              const selected = comp.companyId === currentCompany?.companyId;
              return (
                <button
                  key={comp.companyId}
                  type="button"
                  onClick={() => onSelectCompany?.(comp.companyId)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    selected
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>{comp.name}</span>
                </button>
              );
            })}
          </div>
          {isCompanyInactive && (
            <span className="text-[11px] font-bold text-amber-600">
              Viewing Inactive ({currentCompany.name}) — tap an Active company above to mark attendance
            </span>
          )}
        </div>
      )}

      {/* Clean Hero Banner (Live Today + Month Totals) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-5 sm:p-6 text-white shadow-xl shadow-blue-600/20 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10" />

        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold backdrop-blur-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-80" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span>{currentCompany.name}</span>
            <span>•</span>
            <span>{currentCompany.status}</span>
            <span>•</span>
            <span>{getFilterLabel(dateFilter)}</span>
          </div>
          <h1 className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight">
            {currentCompany.name} Live Dashboard
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-xl bg-white/15 px-2.5 py-1">
              Today ({formatDisplayDate(quickMarkDate)}): {todaySummary.marked}/
              {stats.totalActiveEmployees} Marked •{' '}
              <AnimatedCounter value={todaySummary.earnedToday} isCurrency />
            </span>
            <span className="rounded-xl bg-emerald-400/20 px-2.5 py-1 text-emerald-100">
              Month Earned: <AnimatedCounter value={stats.totalSalaryEarned} isCurrency />
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isCompanyInactive ? (
            <button
              type="button"
              onClick={() => onOpenMarkModal(companyEmployees[0]?.id, quickMarkDate)}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs sm:text-sm font-extrabold text-blue-700 shadow-md hover:bg-blue-50 active:scale-95 transition"
            >
              <Fingerprint size={16} />
              <span>Mark Attendance</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                activeCompanies[0] && onSelectCompany?.(activeCompanies[0].companyId)
              }
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md hover:bg-amber-300"
            >
              <AlertTriangle size={15} />
              <span>
                {activeCompanies[0]
                  ? `Switch to ${activeCompanies[0].name}`
                  : 'Inactive Company (Read Only)'}
              </span>
            </button>
          )}
        </div>
      </motion.div>

      {/* Loading Skeleton during filter/company switch OR 10 Live KPI Cards */}
      {isTransitioning ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="mt-4 h-6 w-16 rounded bg-slate-200 dark:bg-slate-700" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {kpiCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.button
                key={card.label}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.025 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={card.onClick}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left shadow-xs transition-shadow hover:shadow-md ${card.bg}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11.5px] font-bold leading-snug text-slate-600 dark:text-slate-300">
                    {card.label}
                  </span>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-sm`}
                  >
                    <Icon size={15} />
                  </div>
                </div>
                <div className="mt-3 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  <AnimatedCounter
                    value={card.value}
                    isCurrency={card.isCurrency}
                    suffix={card.suffix || ''}
                  />
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Interactive Recharts Analytics Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Monthly Attendance Chart
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Present, Half Day &amp; Absent trend
              </p>
            </div>
            <CalendarCheck size={18} className="text-blue-600" />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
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

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Salary Earned vs Salary Paid
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Employee-wise earnings, paid &amp; pending
              </p>
            </div>
            <Wallet size={18} className="text-emerald-600" />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.employeeCharts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="earned" name="Earned" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="paid" name="Paid" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#F97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Recharts Analytics Row 2: Yearly Overview & Company Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Yearly Salary &amp; Expense Overview ({dateFilter.year})
            </h3>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.yearlyOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="earned"
                  name="Earned"
                  stroke="#2563EB"
                  fill="#93C5FD"
                  fillOpacity={0.35}
                />
                <Area
                  type="monotone"
                  dataKey="paid"
                  name="Paid"
                  stroke="#10B981"
                  fill="#6EE7B7"
                  fillOpacity={0.35}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Expenses"
                  stroke="#A855F7"
                  fill="#D8B4FE"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Company-wise Salary Comparison
            </h3>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={companiesComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="earned" name="Period Earned" fill="#1668E3" radius={[4, 4, 0, 0]} />
                <Bar dataKey="monthlySalary" name="Monthly Base" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Separate Dedicated Quick Mark Attendance Section */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Quick Mark Attendance — {formatDisplayDate(quickMarkDate)}
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tap P, H, A, or Leave for instant calculation
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('employees')}
            className="text-xs font-bold text-blue-600 hover:underline"
          >
            Manage Employees →
          </button>
        </div>

        {isCompanyInactive ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            {currentCompany.name} is Inactive. Reactivate the company to mark attendance.
          </div>
        ) : companyEmployees.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-blue-200 bg-blue-50/40 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              No active employees in {currentCompany.name} yet.
            </span>
            <button
              type="button"
              onClick={onOpenAddEmployee}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white"
            >
              <UserPlus size={14} />
              Add Employee
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {companyEmployees.map((emp) => {
              const raw = quickMarkMap.get(emp.id);
              const calc = raw ? calculateAttendanceRecord(raw, emp, policy) : null;
              const meta = calc ? STATUS_META[calc.status] : null;
              return (
                <div
                  key={emp.id}
                  onClick={() => onNavigate('profile', emp.id)}
                  className="flex cursor-pointer flex-col gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5 transition hover:border-blue-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar employee={emp} size={42} online />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {emp.name}
                        </div>
                        <div className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                          {emp.id} • {formatCurrency(emp.dailyRate)}/day
                        </div>
                      </div>
                    </div>
                    {calc ? (
                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${meta.badge}`}
                        >
                          {calc.status}
                        </span>
                        <div className="mt-0.5 text-xs font-extrabold text-slate-900 dark:text-white">
                          {formatCurrency(calc.earnedAmount)}
                        </div>
                      </div>
                    ) : (
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        Unmarked
                      </span>
                    )}
                  </div>

                  <div
                    className="grid grid-cols-4 gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-700"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {[
                      { code: 'P', st: 'Present', cls: 'bg-emerald-600 text-white border-emerald-600' },
                      { code: 'H', st: 'Half Day', cls: 'bg-amber-500 text-white border-amber-500' },
                      { code: 'A', st: 'Absent', cls: 'bg-red-600 text-white border-red-600' },
                      { code: 'Leave', st: 'Leave', cls: 'bg-violet-600 text-white border-violet-600' },
                    ].map((b) => (
                      <button
                        key={b.code}
                        type="button"
                        onClick={() => onQuickMark(emp.id, quickMarkDate, b.st)}
                        className={`rounded-xl border py-1.5 text-xs font-extrabold transition active:scale-95 ${
                          calc?.status === b.st
                            ? `${b.cls} shadow-xs`
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                        title={b.st}
                      >
                        {b.code}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
