import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Fingerprint,
  Flame,
  IndianRupee,
  LogIn,
  LogOut,
  Moon,
  Percent,
  PieChart as PieChartIcon,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
import { AnimatedCounter } from '../components/AnimatedCounter';
import { Avatar } from '../components/Avatar';
import { CompanyLogo } from '../components/CompanySwitcher';
import {
  SHORT_MONTH_NAMES,
  formatDisplayDate,
  formatMonthLabel,
  formatTime12h,
  shiftMonth,
} from '../utils/dateUtils';
import {
  STATUS_META,
  calculateAttendanceRecord,
  formatCurrency,
} from '../utils/salaryCalculations';
import {
  PUNCTUALITY_META,
  formatDurationHM,
  formatShiftTimingLabel,
  getEffectiveShiftForEmployee,
  getShiftDurationBreakdown,
  normalizeWeeklyOff,
} from '../utils/shiftUtils';

function formatAxisCurrency(value) {
  const n = Number(value || 0);
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
}

function HeroProfileSpotlight({ company, employees, onNavigate }) {
  const candidates = useMemo(() => {
    const withPhoto = (employees || []).filter((e) => Boolean(e.photo));
    return withPhoto.length > 0 ? withPhoto : employees || [];
  }, [employees]);

  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
    if (candidates.length <= 1) return undefined;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % candidates.length);
    }, 3500);
    return () => clearInterval(id);
  }, [candidates.length, company?.companyId]);

  const spotlight = candidates[index % Math.max(1, candidates.length)];

  if (!spotlight) {
    return (
      <div className="relative shrink-0">
        <CompanyLogo company={company} size={58} />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onNavigate('profile', spotlight.id)}
      title={`View ${spotlight.name}'s profile`}
      className="group relative flex shrink-0 flex-col items-center transition-transform duration-150 hover:scale-105 active:scale-95 focus:outline-none"
    >
      <div className="relative rounded-2xl bg-gradient-to-tr from-emerald-400 via-cyan-300 to-blue-300 p-[2.5px] shadow-md">
        <div className="relative flex h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-[13px] bg-blue-900">
          {spotlight.photo ? (
            <img
              src={spotlight.photo}
              alt={spotlight.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <Avatar employee={spotlight} size={52} />
          )}
        </div>
        <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-blue-700 bg-emerald-400">
          <span className="live-dot text-emerald-200" style={{ width: '0.45rem', height: '0.45rem' }} />
        </span>
      </div>
      <span className="mt-1 max-w-[68px] truncate rounded-full bg-white/20 px-2 py-0.5 text-[9.5px] font-extrabold text-white">
        {spotlight.name.split(' ')[0]}
      </span>
    </button>
  );
}

function ScrollAnimatedChartCard({ children, className = '' }) {
  return <div className={className}>{children(0, true)}</div>;
}

function DashboardChartTooltip({ active, payload, label, mode = 'currency' }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-slate-100 pb-1 font-extrabold text-slate-900 dark:border-slate-800 dark:text-white">
        <span>{label}</span>
        {typeof row?.attendancePct === 'number' && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              row.attendancePct >= 100
                ? 'bg-green-600 text-white'
                : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
            }`}
          >
            {row.attendancePct}% {row.attendancePct >= 100 ? 'Full' : 'Rate'}
          </span>
        )}
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 font-semibold">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-extrabold text-slate-900 dark:text-white">
              {mode === 'currency'
                ? formatCurrency(entry.value)
                : mode === 'pct'
                  ? `${entry.value}%`
                  : `${entry.value} d`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardView({
  companies,
  currentCompany,
  currentMonthStats,
  currentYearStats,
  employees,
  attendanceRecords,
  shifts = [],
  activeShift = null,
  currentMonthKey,
  actualCurrentMonthKey,
  currentYear,
  todayDate,
  policy,
  isTransitioning,
  onSelectCompany,
  onChangeDashboardMonth,
  onQuickMark,
  onCheckIn,
  onCheckOut,
  onOpenMarkModal,
  onOpenAddEmployee,
  onOpenAddCompany,
  onOpenMonthShiftUpdate,
  onNavigate,
}) {
  const [salaryChartMode, setSalaryChartMode] = useState('all');
  const [attendanceChartMode, setAttendanceChartMode] = useState('counts');
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(currentMonthKey.slice(0, 4)));
  const [liveClock, setLiveClock] = useState(() => formatTime12h(new Date()));
  const monthPickerRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => {
      setLiveClock(formatTime12h(new Date()));
    }, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setPickerYear(Number(currentMonthKey.slice(0, 4)));
  }, [currentMonthKey]);

  useEffect(() => {
    if (!monthPickerOpen) return undefined;
    const handleOutside = (e) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(e.target)) {
        setMonthPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [monthPickerOpen]);

  const activeShiftBreakdown = useMemo(
    () => getShiftDurationBreakdown(activeShift),
    [activeShift]
  );

  const isHistoricalMonth = Boolean(
    actualCurrentMonthKey && currentMonthKey !== actualCurrentMonthKey
  );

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

  const attendanceMixData = useMemo(() => {
    const items = [
      { name: 'Present', value: currentMonthStats.totalPresentDays || 0, color: '#16A34A' },
      { name: 'Half Day', value: currentMonthStats.halfDayAttendance || 0, color: '#F59E0B' },
      { name: 'Absent', value: currentMonthStats.totalAbsentDays || 0, color: '#EF4444' },
      { name: 'Leave', value: currentMonthStats.leaveDays || 0, color: '#8B5CF6' },
    ];
    return items.filter((item) => item.value > 0);
  }, [currentMonthStats]);

  const punctualityMixData = useMemo(() => {
    return [
      { name: 'Early', value: currentMonthStats.earlyCount || 0, color: '#06B6D4' },
      { name: 'On Time', value: currentMonthStats.onTimeCount || 0, color: '#16A34A' },
      { name: 'Absent', value: currentMonthStats.totalAbsentDays || 0, color: '#EF4444' },
    ].filter((item) => item.value > 0);
  }, [currentMonthStats]);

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
      glow: 'bg-blue-400/20',
    },
    {
      label: 'Total Annual Salary',
      value: currentYearStats.totalAnnualSalary,
      isCurrency: true,
      icon: IndianRupee,
      accent: 'from-indigo-500 to-violet-600',
      glow: 'bg-violet-400/20',
    },
    {
      label: 'Total Present Days',
      value: currentYearStats.totalPresentDays,
      icon: UserCheck,
      accent: 'from-emerald-500 to-emerald-600',
      glow: 'bg-emerald-400/20',
    },
    {
      label: 'Total Absent Days',
      value: currentYearStats.totalAbsentDays,
      icon: UserX,
      accent: 'from-red-500 to-rose-600',
      glow: 'bg-rose-400/20',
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
      {/* 1. Live Company Profile Hero */}
      <div>
        <div
          key={currentCompany.companyId}
          className="relative z-20 overflow-visible rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-4 sm:p-6 text-white shadow-lg"
        >

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <HeroProfileSpotlight
                  company={currentCompany}
                  employees={companyEmployees}
                  onNavigate={onNavigate}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-lg sm:text-2xl font-extrabold tracking-tight">
                      {currentCompany.name}
                    </h1>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-extrabold ${
                        currentCompany.status === 'Active'
                          ? 'bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/40'
                          : 'bg-white/20 text-slate-100'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          currentCompany.status === 'Active'
                            ? 'bg-emerald-300'
                            : 'bg-slate-300'
                        }`}
                      />
                      {currentCompany.status}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-semibold text-blue-50">
                    <span className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-1">
                      Joined: <strong className="text-white">{formatDisplayDate(currentCompany.joiningDate)}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-row items-center justify-between gap-1.5 w-full lg:w-auto lg:justify-end">
                {/* Left Side: Extra-Compact Month Switcher Inside Hero Card */}
                <div className="relative flex min-w-0 items-center gap-1" ref={monthPickerRef}>
                  <div className="inline-flex items-center rounded-full border border-white/25 bg-white/15 p-0.5 shadow-inner">
                    <button
                      type="button"
                      onClick={() => onChangeDashboardMonth?.(shiftMonth(currentMonthKey, -1))}
                      className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/20 active:scale-90"
                      title="Previous Month"
                      aria-label="Previous Month"
                    >
                      <ChevronLeft size={13} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setMonthPickerOpen((o) => !o)}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10.5px] sm:text-xs font-extrabold text-white transition hover:bg-white/25 active:scale-95"
                      title="Click to select any previous or upcoming month"
                    >
                      <span
                        className={`live-dot ${
                          isHistoricalMonth ? 'text-amber-300' : 'text-emerald-300'
                        }`}
                        style={{ width: '0.42rem', height: '0.42rem' }}
                      />
                      <span className="whitespace-nowrap">{formatMonthLabel(currentMonthKey)}</span>
                      <ChevronDown
                        size={11}
                        className={`shrink-0 transition-transform duration-200 ${
                          monthPickerOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onChangeDashboardMonth?.(shiftMonth(currentMonthKey, 1))}
                      className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/20 active:scale-90"
                      title="Next Month"
                      aria-label="Next Month"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>

                  {isHistoricalMonth && (
                    <button
                      type="button"
                      onClick={() => onChangeDashboardMonth?.(actualCurrentMonthKey)}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-300/40 bg-emerald-400/25 px-2 py-1 text-[10px] font-extrabold text-white transition hover:bg-emerald-400/40 active:scale-95"
                      title="Jump back to Current Month"
                    >
                      <RotateCcw size={10} />
                      <span className="hidden sm:inline">Now</span>
                    </button>
                  )}

                  {monthPickerOpen && (
                    <div
                      className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[min(90vw,18.5rem)] z-50 rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                        <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setPickerYear((y) => y - 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200"
                            aria-label="Previous Year"
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {pickerYear}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPickerYear((y) => y + 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200"
                            aria-label="Next Year"
                          >
                            <ChevronRight size={14} />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          {SHORT_MONTH_NAMES.map((mName, idx) => {
                            const mNum = String(idx + 1).padStart(2, '0');
                            const targetKey = `${pickerYear}-${mNum}`;
                            const isSelected = targetKey === currentMonthKey;
                            const isCurrentReal = targetKey === actualCurrentMonthKey;
                            return (
                              <button
                                key={targetKey}
                                type="button"
                                onClick={() => {
                                  onChangeDashboardMonth?.(targetKey);
                                  setMonthPickerOpen(false);
                                }}
                                className={`relative rounded-xl py-2 text-xs font-bold transition active:scale-95 ${
                                  isSelected
                                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                                    : 'bg-slate-100/80 text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-950/60'
                                }`}
                              >
                                {mName}
                                {isCurrentReal && !isSelected && (
                                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 live-blink" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {isHistoricalMonth && (
                          <button
                            type="button"
                            onClick={() => {
                              onChangeDashboardMonth?.(actualCurrentMonthKey);
                              setMonthPickerOpen(false);
                            }}
                            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-1.5 text-[11px] font-extrabold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          >
                            <RotateCcw size={12} />
                            Reset to {formatMonthLabel(actualCurrentMonthKey)}
                          </button>
                        )}
                    </div>
                  )}
                </div>

                {/* Right Side: Extra-Compact Mark Attendance Button */}
                {!isCompanyInactive ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMarkModal(companyEmployees[0]?.id, todayDate)
                    }
                    className="btn-live-sheen inline-flex shrink-0 items-center justify-center gap-1 rounded-full border border-white/60 bg-white/95 px-2.5 py-1.5 sm:px-3.5 text-[10.5px] sm:text-xs font-extrabold text-blue-700 shadow-md shadow-blue-950/20 hover:bg-white active:scale-95 transition"
                  >
                    <Fingerprint size={13} className="live-blink text-blue-600" />
                    <span className="whitespace-nowrap">Mark Attendance</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      activeCompanies[0] &&
                      onSelectCompany?.(activeCompanies[0].companyId)
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full bg-amber-400 px-2.5 py-1.5 sm:px-3.5 text-[10.5px] sm:text-xs font-extrabold text-slate-950 shadow-md hover:bg-amber-300"
                  >
                    <AlertTriangle size={13} />
                    <span className="whitespace-nowrap">
                      {activeCompanies[0]
                        ? `Switch to ${activeCompanies[0].name}`
                        : 'Inactive'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
      </div>

      {/* 1.5 Active Shift Live Banner */}
      {activeShift && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${
                  activeShiftBreakdown.isOvernight
                    ? 'bg-gradient-to-br from-indigo-600 to-blue-700'
                    : 'bg-gradient-to-br from-emerald-500 to-teal-600'
                }`}
              >
                {activeShiftBreakdown.isOvernight ? <Moon size={20} /> : <AlarmClock size={20} />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <span
                      className="live-dot text-emerald-500"
                      style={{ width: '0.4rem', height: '0.4rem' }}
                    />
                    Default Shift
                  </span>
                  <h2 className="truncate text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                    {activeShift.name}
                  </h2>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                    {formatShiftTimingLabel(activeShift)}
                  </span>
                  {activeShiftBreakdown.isOvernight && (
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      Overnight
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Target: <strong className="text-slate-800 dark:text-slate-200">{formatDurationHM(activeShiftBreakdown.expectedWorkMinutes)}</strong></span>
                  <span>Break: <strong className="text-slate-800 dark:text-slate-200">{activeShiftBreakdown.breakMinutes}m</strong></span>
                  <span>Grace: <strong className="text-slate-800 dark:text-slate-200">{activeShift.gracePeriod ?? 15}m</strong></span>
                  <span>Off: <strong className="text-slate-800 dark:text-slate-200">{normalizeWeeklyOff(activeShift.weeklyOff).join(', ') || 'None'}</strong></span>
                  <span className="text-blue-600 dark:text-blue-400">• Custom per employee in Profile</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0 border-t border-slate-100 pt-2.5 md:border-t-0 md:pt-0 dark:border-slate-800">
              <div className="text-left md:text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Live Clock
                </div>
                <div className="text-base font-extrabold text-slate-900 tabular-nums dark:text-white">
                  {liveClock}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('shifts')}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm shadow-blue-600/20 active:scale-95 transition"
              >
                <SlidersHorizontal size={13} />
                <span>Manage ({shifts.length})</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 1.8 Smart Attendance & Shift KPIs (8 Live Cards) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Timer size={16} />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Smart Shift Attendance Overview
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenMonthShiftUpdate?.('', currentMonthKey)}
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-extrabold text-indigo-700 hover:bg-indigo-100 active:scale-95 transition dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              <RefreshCw size={12} />
              Update Month Shift
            </button>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {formatMonthLabel(currentMonthKey)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {[
            {
              label: 'Total Present',
              value: currentMonthStats.totalPresentDays || 0,
              icon: UserCheck,
              accent: 'from-emerald-500 to-emerald-600',
              sub: `Worked: ${currentMonthStats.workedDays ?? 0} d`,
            },
            {
              label: 'Total Absent',
              value: currentMonthStats.totalAbsentDays || 0,
              icon: UserX,
              accent: 'from-red-500 to-rose-600',
              sub: `Leave: ${currentMonthStats.leaveDays || 0} • Half: ${currentMonthStats.halfDayAttendance || 0}`,
            },
            {
              label: 'On Time',
              value: currentMonthStats.onTimeCount || 0,
              icon: CheckCircle2,
              accent: 'from-teal-500 to-emerald-600',
              sub: `Early in: ${currentMonthStats.earlyCount || 0}`,
            },
            {
              label: 'Half Day',
              value: currentMonthStats.halfDayAttendance || 0,
              icon: Clock,
              accent: 'from-amber-500 to-amber-600',
              sub: `Leave: ${currentMonthStats.leaveDays || 0} d`,
            },
            {
              label: 'Early Exit',
              value: currentMonthStats.earlyExitCount || 0,
              icon: LogOut,
              accent: 'from-rose-500 to-pink-600',
              sub: `${currentMonthStats.totalEarlyExitMinutes || 0}m left early`,
            },
            {
              label: 'Overtime',
              display: formatDurationHM(currentMonthStats.totalOvertimeMinutes || 0),
              icon: Flame,
              accent: 'from-indigo-500 to-blue-700',
              sub: 'Extra hours worked',
            },
            {
              label: 'Total Working Hours',
              display: formatDurationHM(currentMonthStats.totalWorkingMinutes || 0),
              icon: Clock,
              accent: 'from-blue-600 to-indigo-700',
              sub: `Short: ${formatDurationHM(currentMonthStats.totalShortMinutes || 0)}`,
            },
            {
              label: 'Monthly Attendance %',
              value: currentMonthStats.attendancePercentage || 0,
              suffix: '%',
              icon: Percent,
              accent: 'from-green-500 to-green-600',
              isGreen: true,
              sub:
                (currentMonthStats.attendancePercentage || 0) >= 100
                  ? 'Full Attendance'
                  : `W.Days: ${currentMonthStats.totalWorkingDays || 26} d`,
            },
          ].map((card, idx) => {
            const Icon = card.icon;
            return (
              <button
                key={`${currentCompany.companyId}-${currentMonthKey}-smart-${card.label}`}
                type="button"
                onClick={() => onNavigate('attendance')}
                style={{ animationDelay: `${idx * 30}ms` }}
                className="animate-fade-up group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-bold leading-snug text-slate-500 dark:text-slate-400">
                    {card.label}
                  </span>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-xs transition-transform duration-200 group-hover:scale-110`}
                  >
                    <Icon size={15} />
                  </div>
                </div>
                <div
                  className={`mt-2 truncate text-lg sm:text-2xl font-extrabold tracking-tight tabular-nums ${
                    card.isGreen
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {card.display !== undefined ? (
                    card.display
                  ) : (
                    <AnimatedCounter value={card.value} suffix={card.suffix || ''} />
                  )}
                </div>
                <div
                  className={`mt-1 truncate text-[10.5px] font-semibold ${
                    card.isGreen && (currentMonthStats.attendancePercentage || 0) >= 100
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-slate-400'
                  }`}
                >
                  {card.sub}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Current Month Dashboard */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
              <Calendar size={16} />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {isHistoricalMonth
                ? `Monthly History Dashboard (${formatMonthLabel(currentMonthKey)})`
                : 'Current Month Dashboard'}
            </h2>
          </div>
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
            {monthCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <button
                  key={`${currentCompany.companyId}-${currentMonthKey}-${card.label}`}
                  type="button"
                  onClick={card.onClick}
                  style={{ animationDelay: `${Math.min(idx, 9) * 35}ms` }}
                  className="animate-fade-up group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md active:scale-[0.97] dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="line-clamp-2 text-[11px] sm:text-xs font-bold leading-snug text-slate-500 dark:text-slate-400">
                      {card.label}
                    </span>
                    <div
                      className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-xs transition-transform duration-200 group-hover:scale-110`}
                    >
                      <Icon size={14} />
                    </div>
                  </div>
                  <div className="mt-2.5 truncate text-base sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    <AnimatedCounter
                      value={card.value}
                      isCurrency={card.isCurrency}
                      suffix={card.suffix || ''}
                    />
                  </div>
                  <div className={`live-bar-pulse mt-2 h-1 w-8 rounded-full bg-gradient-to-r ${card.accent}`} />
                </button>
              );
            })}
          </div>
        )}

        {/* Progress Bars (Attendance % & Monthly Salary Earned) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <Percent size={14} className="text-green-600 dark:text-green-400" />
                Current Month Attendance Rate
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-extrabold ${
                  (currentMonthStats.attendancePercentage || 0) >= 100
                    ? 'bg-green-600 text-white'
                    : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                }`}
              >
                <AnimatedCounter value={currentMonthStats.attendancePercentage} suffix="%" />
                {(currentMonthStats.attendancePercentage || 0) >= 100 && (
                  <span className="text-[10px]">Full</span>
                )}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800/70">
              <div
                style={{ width: `${Math.min(100, currentMonthStats.attendancePercentage || 0)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-green-500 to-green-600 transition-[width] duration-500 ease-out"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <Wallet size={14} className="text-blue-600" />
                Earned vs Monthly ({earnedRatioPct}%)
              </span>
              <span className="font-extrabold text-blue-600 tabular-nums">
                <AnimatedCounter value={currentMonthStats.totalSalaryEarned} isCurrency /> /{' '}
                {formatCurrency(currentMonthStats.currentMonthSalary)}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                style={{ width: `${earnedRatioPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-600 transition-[width] duration-500 ease-out"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Active Company Employees: Current Month & Current Year Live Data */}
      <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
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
            {employeePeriodRows.map(({ employee: emp, month, year }) => (
              <div
                key={`${currentCompany.companyId}-emp-${emp.id}`}
                onClick={() => onNavigate('profile', emp.id)}
                className="cursor-pointer rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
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
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-wider">
                      <span className="text-slate-600 dark:text-slate-300">
                        {formatMonthLabel(currentMonthKey)}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                          (month.attendancePct || 0) >= 100
                            ? 'bg-green-600 text-white'
                            : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                        }`}
                      >
                        <AnimatedCounter value={month.attendancePct} suffix="%" />
                      </span>
                    </div>
                    <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        style={{ width: `${Math.min(100, month.attendancePct || 0)}%` }}
                        className="h-full rounded-full bg-green-600 transition-[width] duration-500 ease-out"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="rounded-lg bg-green-50 py-1 font-bold text-green-700 dark:bg-green-950/50 dark:text-green-300">
                        P: <AnimatedCounter value={month.present} />
                      </div>
                      <div className="rounded-lg bg-amber-50 py-1 font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                        H: <AnimatedCounter value={month.halfDay} />
                      </div>
                      <div className="rounded-lg bg-red-50 py-1 font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                        A: <AnimatedCounter value={month.absent} />
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11.5px] font-semibold">
                      <span className="text-slate-500 dark:text-slate-400">
                        Earned: <strong className="text-slate-900 dark:text-white"><AnimatedCounter value={month.earned} isCurrency /></strong>
                      </span>
                      <span className="text-orange-600 dark:text-orange-400">
                        Pend: <strong><AnimatedCounter value={month.pending} isCurrency /></strong>
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-wider">
                      <span className="text-slate-600 dark:text-slate-300">
                        Year {currentYear}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                          (year.attendancePct || 0) >= 100
                            ? 'bg-green-600 text-white'
                            : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                        }`}
                      >
                        <AnimatedCounter value={year.attendancePct} suffix="%" />
                      </span>
                    </div>
                    <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        style={{ width: `${Math.min(100, year.attendancePct || 0)}%` }}
                        className="h-full rounded-full bg-green-600 transition-[width] duration-500 ease-out"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="rounded-lg bg-green-50 py-1 font-bold text-green-700 dark:bg-green-950/50 dark:text-green-300">
                        P: <AnimatedCounter value={year.present} />
                      </div>
                      <div className="rounded-lg bg-amber-50 py-1 font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                        H: <AnimatedCounter value={year.halfDay} />
                      </div>
                      <div className="rounded-lg bg-red-50 py-1 font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                        A: <AnimatedCounter value={year.absent} />
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11.5px] font-semibold">
                      <span className="text-slate-500 dark:text-slate-400">
                        Earned: <strong className="text-slate-900 dark:text-white"><AnimatedCounter value={year.earned} isCurrency /></strong>
                      </span>
                      <span className="text-green-600 dark:text-green-400">
                        Paid: <strong><AnimatedCounter value={year.paid} isCurrency /></strong>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Live Quick Mark Attendance Section */}
      <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Quick Mark Attendance — {formatDisplayDate(todayDate)}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Active employees in {currentCompany.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Attendance History →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('employees')}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Manage Employees →
            </button>
          </div>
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
              const empShift = getEffectiveShiftForEmployee(
                emp,
                todayDate,
                shifts,
                activeShift?.shiftId || ''
              );
              const calc = raw ? calculateAttendanceRecord(raw, emp, policy, empShift) : null;
              const meta = calc ? STATUS_META[calc.status] || STATUS_META.Present : null;
              return (
                <div
                  key={emp.id}
                  onClick={() => onNavigate('profile', emp.id)}
                  className="flex cursor-pointer flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition-shadow hover:border-blue-300 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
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
                        {empShift && (
                          <div className="mt-1 flex flex-wrap items-center gap-1 text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300">
                            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-1.5 py-0.5 dark:bg-indigo-950/60">
                              <Clock size={10} />
                              {empShift.name} • {formatShiftTimingLabel(empShift)}
                            </span>
                            {emp.assignedShift?.status === 'Inactive' && (
                              <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                Inactive
                              </span>
                            )}
                          </div>
                        )}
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

                  {/* Check-In / Check-Out & Shift Punctuality Summary */}
                  {(raw?.checkIn || raw?.checkOut || raw?.markedTime) && (
                    <div
                      className="space-y-1.5 rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="truncate font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          {raw?.checkIn ? `In: ${raw.checkIn}` : ''}
                          {raw?.checkIn && raw?.checkOut ? '  •  ' : ''}
                          {raw?.checkOut ? `Out: ${raw.checkOut}` : ''}
                          {!raw?.checkIn && !raw?.checkOut && raw?.markedTime
                            ? `Marked: ${raw.markedTime}`
                            : ''}
                        </span>
                      </div>
                      {(calc?.punctualityStatus || (calc?.workingMinutes || 0) > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {calc?.punctualityStatus && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${
                                (PUNCTUALITY_META[calc.punctualityStatus] || PUNCTUALITY_META['On Time']).badge
                              }`}
                            >
                              {calc.punctualityStatus}
                              {calc.isEarly && calc.earlyByMinutes > 0
                                ? ` -${calc.earlyByMinutes}m`
                                : ''}
                            </span>
                          )}
                          {(calc?.workingMinutes || 0) > 0 && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {formatDurationHM(calc.workingMinutes)}
                            </span>
                          )}
                          {(calc?.overtimeMinutes || 0) > 0 && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              OT +{formatDurationHM(calc.overtimeMinutes)}
                            </span>
                          )}
                          {(calc?.earlyCheckoutMinutes || 0) > 0 && (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10.5px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                              Early Exit -{calc.earlyCheckoutMinutes}m
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* One-click Check In / Check Out */}
                  <div
                    className="grid grid-cols-2 gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onCheckIn?.(emp.id, todayDate)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 active:scale-[0.98] transition dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      <LogIn size={14} />
                      Check In
                    </button>
                    <button
                      type="button"
                      onClick={() => onCheckOut?.(emp.id, todayDate)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 active:scale-[0.98] transition dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                    >
                      <LogOut size={14} />
                      Check Out
                    </button>
                  </div>

                  <div
                    className="grid grid-cols-4 gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-700"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {[
                      { code: 'P', st: 'Present', cls: 'bg-green-600 text-white border-green-600' },
                      { code: 'H', st: 'Half Day', cls: 'bg-amber-500 text-white border-amber-500' },
                      { code: 'A', st: 'Absent', cls: 'bg-red-600 text-white border-red-600' },
                      { code: 'Leave', st: 'Leave', cls: 'bg-violet-600 text-white border-violet-600' },
                    ].map((b) => (
                      <button
                        key={b.code}
                        type="button"
                        onClick={() => onQuickMark(emp.id, todayDate, b.st)}
                        className={`min-h-[40px] rounded-xl border py-1.5 text-xs font-bold transition active:scale-[0.97] ${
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
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
              (currentYearStats.attendancePercentage || 0) >= 100
                ? 'bg-green-600 text-white'
                : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
            }`}
          >
            <span
              className={`live-dot ${
                (currentYearStats.attendancePercentage || 0) >= 100
                  ? 'text-green-200'
                  : 'text-green-500'
              }`}
              style={{ width: '0.45rem', height: '0.45rem' }}
            />
            Year {currentYear} • Attendance {currentYearStats.attendancePercentage}%
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {yearCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={`${currentCompany.companyId}-yr-${card.label}`}
                className="group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 sm:p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/95"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] sm:text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
                    {card.label}
                  </span>
                  <div
                    className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-sm`}
                  >
                    <Icon size={14} />
                  </div>
                </div>
                <div className="mt-2.5 truncate text-base sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  <AnimatedCounter
                    value={card.value}
                    isCurrency={card.isCurrency}
                  />
                </div>
                <div className={`mt-2.5 h-1 w-8 rounded-full bg-gradient-to-r ${card.accent} opacity-75 transition-all group-hover:w-14 group-hover:opacity-100`} />
              </div>
            );
          })}
        </div>

        {/* Analytics Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ScrollAnimatedChartCard className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
            {(replayKey) => (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      Monthly Salary Overview ({currentYear})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Live 12-month Earned, Received &amp; Pending trend
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-bold dark:bg-slate-800">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'earnedPaid', label: 'Earned vs Paid' },
                      { id: 'pending', label: 'Pending' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSalaryChartMode(tab.id)}
                        className={`rounded-lg px-2.5 py-1 transition ${
                          salaryChartMode === tab.id
                            ? 'bg-white text-blue-700 shadow-2xs dark:bg-slate-700 dark:text-blue-300'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-56 sm:h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      key={`salary-area-${currentCompany.companyId}-${currentYear}-${salaryChartMode}-${replayKey}`}
                      data={currentYearStats.yearlyOverview}
                      margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="dashEarnedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.42} />
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="dashPaidGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.42} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="dashPendingGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#F97316" stopOpacity={0.38} />
                          <stop offset="95%" stopColor="#F97316" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tickFormatter={formatAxisCurrency} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<DashboardChartTooltip mode="currency" />} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      {(salaryChartMode === 'all' || salaryChartMode === 'earnedPaid') && (
                        <Area
                          type="monotone"
                          dataKey="earned"
                          name="Earned"
                          stroke="#2563EB"
                          strokeWidth={2.5}
                          fill="url(#dashEarnedGrad)"
                          dot={{ r: 2.5, fill: '#2563EB' }}
                          activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
                          isAnimationActive={false}
                        />
                      )}
                      {(salaryChartMode === 'all' || salaryChartMode === 'earnedPaid') && (
                        <Area
                          type="monotone"
                          dataKey="paid"
                          name="Received"
                          stroke="#10B981"
                          strokeWidth={2.5}
                          fill="url(#dashPaidGrad)"
                          dot={{ r: 2.5, fill: '#10B981' }}
                          activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
                          isAnimationActive={false}
                        />
                      )}
                      {(salaryChartMode === 'all' || salaryChartMode === 'pending') && (
                        <Area
                          type="monotone"
                          dataKey="pending"
                          name="Pending"
                          stroke="#F97316"
                          strokeWidth={2.5}
                          fill="url(#dashPendingGrad)"
                          dot={{ r: 2.5, fill: '#F97316' }}
                          activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
                          isAnimationActive={false}
                        />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </ScrollAnimatedChartCard>

          <ScrollAnimatedChartCard className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
            {(replayKey) => (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      Yearly Attendance Statistics ({currentYear})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Present, Half Day, Absent &amp; Attendance Rate %
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-bold dark:bg-slate-800">
                    {[
                      { id: 'counts', label: 'Days' },
                      { id: 'rate', label: 'Rate %' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAttendanceChartMode(tab.id)}
                        className={`rounded-lg px-2.5 py-1 transition ${
                          attendanceChartMode === tab.id
                            ? 'bg-white text-emerald-700 shadow-2xs dark:bg-slate-700 dark:text-emerald-300'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {attendanceChartMode === 'counts' ? (
                      <BarChart
                        key={`att-bar-${currentCompany.companyId}-${currentYear}-${replayKey}`}
                        data={currentYearStats.yearlyOverview}
                      >
                        <defs>
                          <linearGradient id="attPresentBar" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10B981" />
                            <stop offset="100%" stopColor="#059669" />
                          </linearGradient>
                          <linearGradient id="attHalfBar" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#FBBF24" />
                            <stop offset="100%" stopColor="#D97706" />
                          </linearGradient>
                          <linearGradient id="attAbsentBar" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#F87171" />
                            <stop offset="100%" stopColor="#DC2626" />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<DashboardChartTooltip mode="days" />} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar
                          dataKey="present"
                          name="Present"
                          fill="url(#attPresentBar)"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="halfDay"
                          name="Half Day"
                          fill="url(#attHalfBar)"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="absent"
                          name="Absent"
                          fill="url(#attAbsentBar)"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    ) : (
                      <AreaChart
                        key={`att-rate-${currentCompany.companyId}-${currentYear}-${replayKey}`}
                        data={currentYearStats.yearlyOverview}
                      >
                        <defs>
                          <linearGradient id="attRateGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#16A34A" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#16A34A" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<DashboardChartTooltip mode="pct" />} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Area
                          type="monotone"
                          dataKey="attendancePct"
                          name="Attendance %"
                          stroke="#16A34A"
                          strokeWidth={2.75}
                          fill="url(#attRateGrad)"
                          dot={{ r: 3, fill: '#16A34A' }}
                          activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </ScrollAnimatedChartCard>
        </div>

        {/* Live Month Mix & Employee Earnings Visuals */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ScrollAnimatedChartCard className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
            {(replayKey) => (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      {formatMonthLabel(currentMonthKey)} Attendance Mix
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Present, Half Day, Absent &amp; Leave distribution
                    </p>
                  </div>
                  <PieChartIcon size={18} className="text-violet-600" />
                </div>
                {attendanceMixData.length === 0 ? (
                  <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-slate-200 text-xs font-semibold text-slate-400 dark:border-slate-700">
                    No attendance marked in {formatMonthLabel(currentMonthKey)} yet.
                  </div>
                ) : (
                  <div className="relative flex min-h-[224px] sm:h-56 flex-col sm:flex-row items-center gap-4">
                    <div className="relative h-48 sm:h-52 w-full sm:w-1/2">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart key={`mix-pie-${currentCompany.companyId}-${currentMonthKey}-${replayKey}`}>
                          <Pie
                            data={attendanceMixData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={52}
                            outerRadius={78}
                            paddingAngle={4}
                            isAnimationActive={false}
                          >
                            {attendanceMixData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} stroke="none" />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val) => `${val} days`} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xl font-extrabold text-green-600 dark:text-green-400">
                          <AnimatedCounter value={currentMonthStats.attendancePercentage} suffix="%" />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {(currentMonthStats.attendancePercentage || 0) >= 100 ? 'Full' : 'Rate'}
                        </span>
                      </div>
                    </div>
                    <div className="grid w-full sm:w-1/2 grid-cols-2 gap-2">
                      {attendanceMixData.map((item) => (
                        <div
                          key={item.name}
                          className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.name}
                          </div>
                          <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                            <AnimatedCounter value={item.value} suffix=" d" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </ScrollAnimatedChartCard>

          <ScrollAnimatedChartCard className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
            {(replayKey) => (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      Employee Salary Breakdown ({formatMonthLabel(currentMonthKey)})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Earned vs Paid &amp; Pending per active employee
                    </p>
                  </div>
                  <TrendingUp size={18} className="text-blue-600" />
                </div>
                {(currentMonthStats.employeeCharts || []).length === 0 ? (
                  <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-slate-200 text-xs font-semibold text-slate-400 dark:border-slate-700">
                    Add employees to visualize per-staff salary comparison.
                  </div>
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        key={`emp-sal-bar-${currentCompany.companyId}-${currentMonthKey}-${replayKey}`}
                        data={currentMonthStats.employeeCharts.filter((e) => e.status === 'Active')}
                        margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                        <YAxis tickFormatter={formatAxisCurrency} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<DashboardChartTooltip mode="currency" />} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar
                          dataKey="earned"
                          name="Earned"
                          fill="#2563EB"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="paid"
                          name="Paid"
                          fill="#10B981"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="pending"
                          name="Pending"
                          fill="#F97316"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            )}
          </ScrollAnimatedChartCard>
        </div>

        {/* Shift Punctuality & Working Hours Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Punctuality Breakdown ({formatMonthLabel(currentMonthKey)})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Early, On Time &amp; Absent check-in distribution
                </p>
              </div>
              <Clock size={18} className="text-green-600 dark:text-green-400" />
            </div>
            {punctualityMixData.length === 0 ? (
              <div className="flex h-52 items-center justify-center rounded-2xl border border-dashed border-slate-200 text-xs font-semibold text-slate-400 dark:border-slate-700">
                Check in with shift timings to visualize punctuality analytics.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="h-48 w-full sm:w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={punctualityMixData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={74}
                        paddingAngle={4}
                        isAnimationActive={false}
                      >
                        {punctualityMixData.map((item) => (
                          <Cell key={item.name} fill={item.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => `${val} entries`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid w-full sm:w-1/2 grid-cols-2 gap-2">
                  {punctualityMixData.map((item) => (
                    <div
                      key={item.name}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </div>
                      <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                        <AnimatedCounter value={item.value} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Working Hours &amp; Overtime ({currentYear})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  12-month total working hours vs overtime hours
                </p>
              </div>
              <Flame size={18} className="text-indigo-600" />
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={currentYearStats.yearlyOverview}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => `${val} hrs`} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="workingHours"
                    name="Working Hours"
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="overtimeHours"
                    name="Overtime Hours"
                    fill="#6366F1"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
