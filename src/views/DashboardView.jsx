import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Fingerprint,
  IndianRupee,
  Percent,
  Plus,
  TrendingUp,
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
import { CompanyLogo } from '../components/CompanySwitcher';
import {
  calculateDurationFromDates,
  formatDisplayDate,
  formatMonthLabel,
} from '../utils/dateUtils';
import {
  STATUS_META,
  calculateAttendanceRecord,
  formatCurrency,
} from '../utils/salaryCalculations';

export function DashboardView({
  companies,
  currentCompany,
  currentMonthStats,
  currentYearStats,
  employees,
  attendanceRecords,
  currentMonthKey,
  currentYear,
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

  const quickMarkMap = useMemo(() => {
    const map = new Map();
    for (const r of attendanceRecords) {
      if (r.companyId === currentCompany?.companyId && r.date === todayDate) {
        map.set(r.employeeId, r);
      }
    }
    return map;
  }, [attendanceRecords, currentCompany, todayDate]);

  const isCompanyInactive = currentCompany?.status === 'Inactive';
  const activeCompanies = useMemo(
    () => (companies || []).filter((c) => c.status === 'Active'),
    [companies]
  );

  const employeePeriodRows = useMemo(() => {
    const mMap = new Map(
      (currentMonthStats?.employeeCharts || []).map((row) => [row.employeeId, row])
    );
    const yMap = new Map(
      (currentYearStats?.employeeCharts || []).map((row) => [row.employeeId, row])
    );
    return companyEmployees.map((emp) => ({
      employee: emp,
      month: mMap.get(emp.id) || {
        present: 0,
        halfDay: 0,
        absent: 0,
        attendancePct: 0,
        earned: 0,
        paid: 0,
        pending: 0,
      },
      year: yMap.get(emp.id) || {
        present: 0,
        halfDay: 0,
        absent: 0,
        attendancePct: 0,
        earned: 0,
        paid: 0,
        pending: 0,
      },
    }));
  }, [companyEmployees, currentMonthStats, currentYearStats]);

  if (!currentCompany) {
    return (
      <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-10 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
          <Building2 size={26} />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          No Company Selected
        </h2>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Create your first company to unlock live monthly and yearly dashboards.
        </p>
        <button
          type="button"
          onClick={onOpenAddCompany}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md"
        >
          <Plus size={16} />
          Add New Company
        </button>
      </div>
    );
  }

  const duration = calculateDurationFromDates(
    currentCompany.joiningDate,
    currentCompany.status === 'Inactive'
      ? currentCompany.leavingDate || todayDate
      : todayDate
  );

  const monthCards = [
    {
      label: 'Total Active Employees',
      value: currentMonthStats.totalActiveEmployees,
      icon: Users,
      accent: 'from-blue-500 to-blue-700',
      onClick: () => onNavigate('employees'),
    },
    {
      label: 'Current Month Salary',
      value: currentMonthStats.currentMonthSalary,
      isCurrency: true,
      icon: IndianRupee,
      accent: 'from-blue-600 to-indigo-700',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Total Present Days',
      value: currentMonthStats.totalPresentDays,
      icon: UserCheck,
      accent: 'from-emerald-500 to-emerald-600',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Total Absent Days',
      value: currentMonthStats.totalAbsentDays,
      icon: UserX,
      accent: 'from-red-500 to-rose-600',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Half Days',
      value: currentMonthStats.halfDayAttendance,
      icon: Clock,
      accent: 'from-amber-500 to-orange-500',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Total Working Days',
      value: currentMonthStats.totalWorkingDays,
      suffix: ' d',
      icon: CalendarDays,
      accent: 'from-slate-600 to-slate-800',
      onClick: () => onNavigate('companies'),
    },
    {
      label: 'Earned Salary',
      value: currentMonthStats.totalSalaryEarned,
      isCurrency: true,
      icon: TrendingUp,
      accent: 'from-blue-500 to-cyan-600',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Pending Salary',
      value: currentMonthStats.pendingSalary,
      isCurrency: true,
      icon: Wallet,
      accent: 'from-orange-500 to-red-500',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Salary Received',
      value: currentMonthStats.totalSalaryPaid,
      isCurrency: true,
      icon: CheckCircle2,
      accent: 'from-emerald-600 to-teal-600',
      onClick: () => onNavigate('transactions'),
    },
    {
      label: 'Remaining Salary',
      value: currentMonthStats.remainingSalary,
      isCurrency: true,
      icon: IndianRupee,
      accent: 'from-violet-500 to-purple-600',
      onClick: () => onNavigate('salary'),
    },
  ];

  const yearCards = [
    {
      label: 'Current Year Earnings',
      value: currentYearStats.totalSalaryEarned,
      isCurrency: true,
      icon: TrendingUp,
      accent: 'from-blue-600 to-indigo-700',
    },
    {
      label: 'Total Annual Salary',
      value: currentYearStats.totalAnnualSalary,
      isCurrency: true,
      icon: IndianRupee,
      accent: 'from-indigo-500 to-violet-600',
    },
    {
      label: 'Total Present Days',
      value: currentYearStats.totalPresentDays,
      icon: UserCheck,
      accent: 'from-emerald-500 to-emerald-600',
    },
    {
      label: 'Total Absent Days',
      value: currentYearStats.totalAbsentDays,
      icon: UserX,
      accent: 'from-red-500 to-rose-600',
    },
  ];

  const earnedRatioPct =
    currentMonthStats.currentMonthSalary > 0
      ? Math.min(
          100,
          Math.round(
            (currentMonthStats.totalSalaryEarned /
              currentMonthStats.currentMonthSalary) *
              100
          )
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* 1. Current Company Selection Bar & Live Company Profile Hero */}
      <div className="space-y-3">
        {/* Interactive Company Switcher Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Companies:
            </span>
            {companies.map((comp) => {
              const selected = comp.companyId === currentCompany.companyId;
              return (
                <button
                  key={comp.companyId}
                  type="button"
                  onClick={() => onSelectCompany?.(comp.companyId)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                    selected
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      comp.status === 'Active' ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  <span>{comp.name}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenAddCompany}
            className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-extrabold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
          >
            <Plus size={14} />
            Add Company
          </button>
        </div>

        {/* Selected Company Hero Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentCompany.companyId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-5 sm:p-6 text-white shadow-xl shadow-blue-600/20"
          >
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />

            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <CompanyLogo company={currentCompany} size={54} />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                      {currentCompany.name}
                    </h1>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        currentCompany.status === 'Active'
                          ? 'bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/40'
                          : 'bg-white/20 text-slate-100'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          currentCompany.status === 'Active'
                            ? 'bg-emerald-300 animate-ping'
                            : 'bg-slate-300'
                        }`}
                      />
                      {currentCompany.status}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-blue-100">
                    <span>
                      Joined: <strong>{formatDisplayDate(currentCompany.joiningDate)}</strong>
                    </span>
                    <span>
                      Monthly Salary:{' '}
                      <strong>{formatCurrency(currentCompany.monthlySalary)}</strong>
                    </span>
                    <span>
                      Duration: <strong>{duration.formatted}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!isCompanyInactive ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMarkModal(companyEmployees[0]?.id, todayDate)
                    }
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs sm:text-sm font-extrabold text-blue-700 shadow-md hover:bg-blue-50 active:scale-95 transition"
                  >
                    <Fingerprint size={16} />
                    <span>Mark Attendance</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      activeCompanies[0] &&
                      onSelectCompany?.(activeCompanies[0].companyId)
                    }
                    className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-md hover:bg-amber-300"
                  >
                    <AlertTriangle size={15} />
                    <span>
                      {activeCompanies[0]
                        ? `Switch to ${activeCompanies[0].name}`
                        : 'Inactive Company'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 2. Current Month Dashboard */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
              <Calendar size={16} />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Current Month Dashboard
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
            {formatMonthLabel(currentMonthKey)}
          </span>
        </div>

        {isTransitioning ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="mt-4 h-6 w-16 rounded bg-slate-200 dark:bg-slate-700" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {monthCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.button
                  key={`${currentCompany.companyId}-${card.label}`}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.025 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={card.onClick}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition-shadow hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11.5px] font-bold leading-snug text-slate-500 dark:text-slate-400">
                      {card.label}
                    </span>
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-sm`}
                    >
                      <Icon size={15} />
                    </div>
                  </div>
                  <div className="mt-2.5 text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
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

        {/* Smooth Animated Progress Bars (Attendance % & Monthly Salary Earned) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <Percent size={14} className="text-emerald-600" />
                Current Month Attendance Rate
              </span>
              <span className="font-extrabold text-emerald-600">
                <AnimatedCounter value={currentMonthStats.attendancePercentage} suffix="%" />
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${currentMonthStats.attendancePercentage}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <Wallet size={14} className="text-blue-600" />
                Earned vs Monthly Salary ({earnedRatioPct}%)
              </span>
              <span className="font-extrabold text-blue-600">
                {formatCurrency(currentMonthStats.totalSalaryEarned)} /{' '}
                {formatCurrency(currentMonthStats.currentMonthSalary)}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${earnedRatioPct}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Active Company Employees: Current Month & Current Year Live Data */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Users size={16} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {currentCompany.name} — Active Employees Data
              </h3>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Current Month ({formatMonthLabel(currentMonthKey)}) &amp; Current Year ({currentYear}) live attendance &amp; salary
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Users size={13} />
            {employeePeriodRows.length} Active Staff
          </span>
        </div>

        {employeePeriodRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
            No active employees found in {currentCompany.name}.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {employeePeriodRows.map(({ employee: emp, month, year }, idx) => (
              <motion.div
                key={`${currentCompany.companyId}-emp-${emp.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.025 }}
                onClick={() => onNavigate('profile', emp.id)}
                className="cursor-pointer rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 transition hover:border-blue-300 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-3 dark:border-slate-700">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar employee={emp} size={42} online />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {emp.name}
                      </div>
                      <div className="truncate text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                        {emp.id} • {emp.designation || 'Staff'} • {formatCurrency(emp.dailyRate)}/day
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-extrabold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    View Profile →
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-blue-100 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/70">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                      <span>{formatMonthLabel(currentMonthKey)}</span>
                      <span>{month.attendancePct}%</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="rounded-lg bg-emerald-50 py-1 font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        P: {month.present}
                      </div>
                      <div className="rounded-lg bg-amber-50 py-1 font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                        H: {month.halfDay}
                      </div>
                      <div className="rounded-lg bg-red-50 py-1 font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                        A: {month.absent}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11.5px] font-semibold">
                      <span className="text-slate-500 dark:text-slate-400">
                        Earned: <strong className="text-slate-900 dark:text-white">{formatCurrency(month.earned)}</strong>
                      </span>
                      <span className="text-orange-600 dark:text-orange-400">
                        Pend: <strong>{formatCurrency(month.pending)}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-indigo-100 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/70">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                      <span>Year {currentYear}</span>
                      <span>{year.attendancePct}%</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="rounded-lg bg-emerald-50 py-1 font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        P: {year.present}
                      </div>
                      <div className="rounded-lg bg-amber-50 py-1 font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                        H: {year.halfDay}
                      </div>
                      <div className="rounded-lg bg-red-50 py-1 font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                        A: {year.absent}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11.5px] font-semibold">
                      <span className="text-slate-500 dark:text-slate-400">
                        Earned: <strong className="text-slate-900 dark:text-white">{formatCurrency(year.earned)}</strong>
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Paid: <strong>{formatCurrency(year.paid)}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Live Quick Mark Attendance Section */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Quick Mark Attendance — {formatDisplayDate(todayDate)}
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active employees in {currentCompany.name}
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
            {currentCompany.name} is Inactive. Reactivate or switch to an Active company
            to mark attendance.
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
                        onClick={() => onQuickMark(emp.id, todayDate, b.st)}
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
      </section>

      {/* 3. Current Year Dashboard */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400">
              <CalendarCheck size={16} />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Current Year Dashboard
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            Year {currentYear} • Attendance {currentYearStats.attendancePercentage}%
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {yearCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={`${currentCompany.companyId}-yr-${card.label}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.03 }}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11.5px] font-bold text-slate-500 dark:text-slate-400">
                    {card.label}
                  </span>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-sm`}
                  >
                    <Icon size={15} />
                  </div>
                </div>
                <div className="mt-2.5 text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  <AnimatedCounter
                    value={card.value}
                    isCurrency={card.isCurrency}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Yearly Charts: Monthly Salary Overview & Yearly Attendance Statistics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Monthly Salary Overview ({currentYear})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Earned vs Received across all 12 months
                </p>
              </div>
              <Wallet size={18} className="text-blue-600" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={currentYearStats.yearlyOverview}>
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
                    name="Received"
                    stroke="#10B981"
                    fill="#6EE7B7"
                    fillOpacity={0.35}
                  />
                  <Area
                    type="monotone"
                    dataKey="pending"
                    name="Pending"
                    stroke="#F97316"
                    fill="#FDBA74"
                    fillOpacity={0.25}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Yearly Attendance Statistics ({currentYear})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Present, Half Day &amp; Absent days per month
                </p>
              </div>
              <CalendarCheck size={18} className="text-emerald-600" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={currentYearStats.yearlyOverview}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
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
        </div>
      </section>
    </div>
  );
}
