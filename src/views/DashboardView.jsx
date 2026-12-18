import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import {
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
  IndianRupee,
  Percent,
  PieChart as PieChartIcon,
  Plus,
  RotateCcw,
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
  shiftMonth,
} from '../utils/dateUtils';
import {
  STATUS_META,
  calculateAttendanceRecord,
  formatCurrency,
} from '../utils/salaryCalculations';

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
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 20 }}
        className="relative shrink-0"
      >
        <CompanyLogo company={company} size={58} />
      </motion.div>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={() => onNavigate('profile', spotlight.id)}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      title={`View ${spotlight.name}'s profile`}
      className="group relative flex shrink-0 flex-col items-center focus:outline-none"
    >
      <div className="relative rounded-2xl bg-gradient-to-tr from-emerald-400 via-cyan-300 to-blue-300 p-[2.5px] shadow-lg shadow-blue-950/30">
        <div className="relative flex h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-[13px] bg-blue-900/60 backdrop-blur-xs">
          <AnimatePresence mode="wait">
            <motion.div
              key={spotlight.id}
              initial={{ opacity: 0, scale: 0.72, rotate: -8 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.78, rotate: 8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="flex h-full w-full items-center justify-center"
            >
              {spotlight.photo ? (
                <img
                  src={spotlight.photo}
                  alt={spotlight.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Avatar employee={spotlight} size={52} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-blue-700 bg-emerald-400">
          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-white" />
        </span>
      </div>
      <span className="mt-1 max-w-[68px] truncate rounded-full bg-white/20 px-2 py-0.5 text-[9.5px] font-extrabold text-white backdrop-blur-xs">
        {spotlight.name.split(' ')[0]}
      </span>
    </motion.button>
  );
}

function ScrollAnimatedChartCard({ children, className = '' }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: false, amount: 0.2 });
  const [replayKey, setReplayKey] = useState(0);
  const wasInViewRef = useRef(false);

  useEffect(() => {
    if (isInView && !wasInViewRef.current) {
      setReplayKey((k) => k + 1);
    }
    wasInViewRef.current = isInView;
  }, [isInView]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children(replayKey, isInView)}
    </motion.div>
  );
}

function DashboardChartTooltip({ active, payload, label, mode = 'currency' }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-3 text-xs shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-slate-100 pb-1 font-extrabold text-slate-900 dark:border-slate-800 dark:text-white">
        <span>{label}</span>
        {typeof row?.attendancePct === 'number' && (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            {row.attendancePct}% Rate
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

function CardSparkWave({ path, id, color = '#2563EB' }) {
  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-11 w-full opacity-50 dark:opacity-45"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`wave-fill-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={`${path} L100 32 L0 32 Z`} fill={`url(#wave-fill-${id})`} />
      <motion.path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0.15, opacity: 0.45 }}
        whileInView={{ pathLength: 1, opacity: 0.9 }}
        viewport={{ once: false, amount: 'some' }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

export function DashboardView({
  companies,
  currentCompany,
  currentMonthStats,
  currentYearStats,
  employees,
  attendanceRecords,
  currentMonthKey,
  actualCurrentMonthKey,
  currentYear,
  todayDate,
  policy,
  isTransitioning,
  onSelectCompany,
  onChangeDashboardMonth,
  onQuickMark,
  onOpenMarkModal,
  onOpenAddEmployee,
  onOpenAddCompany,
  onNavigate,
}) {
  const [salaryChartMode, setSalaryChartMode] = useState('all');
  const [attendanceChartMode, setAttendanceChartMode] = useState('counts');
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(currentMonthKey.slice(0, 4)));
  const monthPickerRef = useRef(null);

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
      { name: 'Present', value: currentMonthStats.totalPresentDays || 0, color: '#10B981' },
      { name: 'Half Day', value: currentMonthStats.halfDayAttendance || 0, color: '#F59E0B' },
      { name: 'Absent', value: currentMonthStats.totalAbsentDays || 0, color: '#EF4444' },
      { name: 'Leave', value: currentMonthStats.leaveDays || 0, color: '#8B5CF6' },
    ];
    return items.filter((item) => item.value > 0);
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
      badgeTag: 'Active Staff',
      value: currentMonthStats.totalActiveEmployees,
      icon: Users,
      accent: 'from-blue-500 to-indigo-600',
      tagCls: 'bg-blue-500/15 text-blue-700 border-blue-300/60 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-400/30',
      dotCls: 'bg-blue-600 dark:bg-blue-300',
      surface:
        'border-blue-300/65 bg-gradient-to-br from-blue-500/24 via-white/40 to-indigo-500/24 shadow-[0_14px_34px_-10px_rgba(37,99,235,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(37,99,235,0.46)] dark:border-blue-400/35 dark:from-blue-500/28 dark:via-slate-900/45 dark:to-indigo-500/28',
      glow: 'bg-blue-400/45 dark:bg-blue-500/40',
      glowTwo: 'bg-cyan-300/40 dark:bg-cyan-500/30',
      waveColor: '#2563EB',
      wavePath: 'M0 24 Q18 12 36 16 T70 8 T100 4',
      onClick: () => onNavigate('employees'),
    },
    {
      label: 'Current Month Salary',
      badgeTag: 'Base Payroll',
      value: currentMonthStats.currentMonthSalary,
      isCurrency: true,
      icon: IndianRupee,
      accent: 'from-indigo-500 to-violet-600',
      tagCls: 'bg-indigo-500/15 text-indigo-700 border-indigo-300/60 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/30',
      dotCls: 'bg-indigo-600 dark:bg-indigo-300',
      surface:
        'border-indigo-300/65 bg-gradient-to-br from-indigo-500/24 via-white/40 to-violet-500/24 shadow-[0_14px_34px_-10px_rgba(79,70,229,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(79,70,229,0.46)] dark:border-indigo-400/35 dark:from-indigo-500/28 dark:via-slate-900/45 dark:to-violet-500/28',
      glow: 'bg-indigo-400/45 dark:bg-indigo-500/40',
      glowTwo: 'bg-violet-300/40 dark:bg-violet-500/30',
      waveColor: '#4F46E5',
      wavePath: 'M0 22 C20 22 30 8 52 10 C74 12 84 4 100 5',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Total Present Days',
      badgeTag: 'Attended',
      value: currentMonthStats.totalPresentDays,
      icon: UserCheck,
      accent: 'from-emerald-500 to-teal-600',
      tagCls: 'bg-emerald-500/15 text-emerald-700 border-emerald-300/60 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/30',
      dotCls: 'bg-emerald-600 dark:bg-emerald-300',
      surface:
        'border-emerald-300/65 bg-gradient-to-br from-emerald-500/24 via-white/40 to-teal-500/24 shadow-[0_14px_34px_-10px_rgba(16,185,129,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(16,185,129,0.46)] dark:border-emerald-400/35 dark:from-emerald-500/28 dark:via-slate-900/45 dark:to-teal-500/28',
      glow: 'bg-emerald-400/45 dark:bg-emerald-500/40',
      glowTwo: 'bg-teal-300/40 dark:bg-teal-500/30',
      waveColor: '#059669',
      wavePath: 'M0 24 Q22 18 40 12 T75 8 T100 3',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Total Absent Days',
      badgeTag: 'Missed',
      value: currentMonthStats.totalAbsentDays,
      icon: UserX,
      accent: 'from-rose-500 to-red-600',
      tagCls: 'bg-rose-500/15 text-rose-700 border-rose-300/60 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-400/30',
      dotCls: 'bg-rose-600 dark:bg-rose-300',
      surface:
        'border-rose-300/65 bg-gradient-to-br from-rose-500/24 via-white/40 to-red-500/24 shadow-[0_14px_34px_-10px_rgba(244,63,94,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(244,63,94,0.46)] dark:border-rose-400/35 dark:from-rose-500/28 dark:via-slate-900/45 dark:to-red-500/28',
      glow: 'bg-rose-400/45 dark:bg-rose-500/40',
      glowTwo: 'bg-pink-300/40 dark:bg-pink-500/30',
      waveColor: '#E11D48',
      wavePath: 'M0 8 Q24 14 48 20 T82 18 T100 24',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Half Days',
      badgeTag: '0.5 Day',
      value: currentMonthStats.halfDayAttendance,
      icon: Clock,
      accent: 'from-amber-500 to-orange-600',
      tagCls: 'bg-amber-500/15 text-amber-800 border-amber-300/60 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30',
      dotCls: 'bg-amber-600 dark:bg-amber-300',
      surface:
        'border-amber-300/65 bg-gradient-to-br from-amber-500/24 via-white/40 to-orange-500/24 shadow-[0_14px_34px_-10px_rgba(245,158,11,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(245,158,11,0.46)] dark:border-amber-400/35 dark:from-amber-500/28 dark:via-slate-900/45 dark:to-orange-500/28',
      glow: 'bg-amber-400/45 dark:bg-amber-500/40',
      glowTwo: 'bg-orange-300/40 dark:bg-orange-500/30',
      waveColor: '#D97706',
      wavePath: 'M0 20 Q20 8 40 18 T76 12 T100 15',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Total Working Days',
      badgeTag: 'Schedule',
      value: currentMonthStats.totalWorkingDays,
      suffix: ' d',
      icon: CalendarDays,
      accent: 'from-slate-600 to-slate-800',
      tagCls: 'bg-slate-500/15 text-slate-700 border-slate-300/60 dark:bg-slate-500/20 dark:text-slate-200 dark:border-slate-400/30',
      dotCls: 'bg-slate-600 dark:bg-slate-300',
      surface:
        'border-slate-300/70 bg-gradient-to-br from-slate-500/22 via-white/40 to-blue-500/20 shadow-[0_14px_34px_-10px_rgba(71,85,105,0.28)] hover:shadow-[0_20px_42px_-8px_rgba(71,85,105,0.40)] dark:border-slate-400/35 dark:from-slate-600/28 dark:via-slate-900/45 dark:to-blue-700/24',
      glow: 'bg-slate-400/40 dark:bg-slate-400/30',
      glowTwo: 'bg-blue-300/35 dark:bg-blue-500/25',
      waveColor: '#475569',
      wavePath: 'M0 16 L24 16 L36 10 L58 18 L78 10 L100 10',
      onClick: () => onNavigate('companies'),
    },
    {
      label: 'Earned Salary',
      badgeTag: 'Generated',
      value: currentMonthStats.totalSalaryEarned,
      isCurrency: true,
      icon: TrendingUp,
      accent: 'from-cyan-500 to-blue-600',
      tagCls: 'bg-cyan-500/15 text-cyan-800 border-cyan-300/60 dark:bg-cyan-500/20 dark:text-cyan-200 dark:border-cyan-400/30',
      dotCls: 'bg-cyan-600 dark:bg-cyan-300',
      surface:
        'border-cyan-300/65 bg-gradient-to-br from-cyan-500/24 via-white/40 to-blue-500/24 shadow-[0_14px_34px_-10px_rgba(6,182,212,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(6,182,212,0.46)] dark:border-cyan-400/35 dark:from-cyan-500/28 dark:via-slate-900/45 dark:to-blue-500/28',
      glow: 'bg-cyan-400/45 dark:bg-cyan-500/40',
      glowTwo: 'bg-blue-400/35 dark:bg-blue-500/30',
      waveColor: '#0284C7',
      wavePath: 'M0 26 Q25 22 46 14 T80 8 T100 3',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Pending Salary',
      badgeTag: 'Payable',
      value: currentMonthStats.pendingSalary,
      isCurrency: true,
      icon: Wallet,
      accent: 'from-orange-500 to-rose-600',
      tagCls: 'bg-orange-500/15 text-orange-800 border-orange-300/60 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-400/30',
      dotCls: 'bg-orange-600 dark:bg-orange-300',
      surface:
        'border-orange-300/65 bg-gradient-to-br from-orange-500/24 via-white/40 to-rose-500/24 shadow-[0_14px_34px_-10px_rgba(249,115,22,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(249,115,22,0.46)] dark:border-orange-400/35 dark:from-orange-500/28 dark:via-slate-900/45 dark:to-rose-500/28',
      glow: 'bg-orange-400/45 dark:bg-orange-500/40',
      glowTwo: 'bg-rose-400/35 dark:bg-rose-500/30',
      waveColor: '#EA580C',
      wavePath: 'M0 12 Q24 22 48 14 T80 18 T100 8',
      onClick: () => onNavigate('salary'),
    },
    {
      label: 'Salary Received',
      badgeTag: 'Paid Out',
      value: currentMonthStats.totalSalaryPaid,
      isCurrency: true,
      icon: CheckCircle2,
      accent: 'from-teal-500 to-emerald-600',
      tagCls: 'bg-teal-500/15 text-teal-800 border-teal-300/60 dark:bg-teal-500/20 dark:text-teal-200 dark:border-teal-400/30',
      dotCls: 'bg-teal-600 dark:bg-teal-300',
      surface:
        'border-teal-300/65 bg-gradient-to-br from-teal-500/24 via-white/40 to-emerald-500/24 shadow-[0_14px_34px_-10px_rgba(20,184,166,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(20,184,166,0.46)] dark:border-teal-400/35 dark:from-teal-500/28 dark:via-slate-900/45 dark:to-emerald-500/28',
      glow: 'bg-teal-400/45 dark:bg-teal-500/40',
      glowTwo: 'bg-emerald-300/40 dark:bg-emerald-500/30',
      waveColor: '#0D9488',
      wavePath: 'M0 24 Q20 14 44 16 T78 6 T100 4',
      onClick: () => onNavigate('transactions'),
    },
    {
      label: 'Remaining Salary',
      badgeTag: 'Balance',
      value: currentMonthStats.remainingSalary,
      isCurrency: true,
      icon: IndianRupee,
      accent: 'from-violet-500 to-fuchsia-600',
      tagCls: 'bg-violet-500/15 text-violet-800 border-violet-300/60 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-400/30',
      dotCls: 'bg-violet-600 dark:bg-violet-300',
      surface:
        'border-violet-300/65 bg-gradient-to-br from-violet-500/24 via-white/40 to-fuchsia-500/24 shadow-[0_14px_34px_-10px_rgba(139,92,246,0.34)] hover:shadow-[0_20px_42px_-8px_rgba(139,92,246,0.46)] dark:border-violet-400/35 dark:from-violet-500/28 dark:via-slate-900/45 dark:to-fuchsia-500/28',
      glow: 'bg-violet-400/45 dark:bg-violet-500/40',
      glowTwo: 'bg-fuchsia-400/35 dark:bg-fuchsia-500/30',
      waveColor: '#7C3AED',
      wavePath: 'M0 10 Q25 18 52 12 T82 20 T100 13',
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
        <AnimatePresence mode="wait">
          <motion.div
            key={currentCompany.companyId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="relative z-20 overflow-visible rounded-3xl border border-white/45 bg-gradient-to-br from-blue-600/80 via-indigo-600/75 to-violet-700/80 p-4 sm:p-6 text-white backdrop-blur-2xl shadow-[0_20px_50px_rgba(37,99,235,0.22)] dark:border-blue-400/25 dark:from-blue-600/45 dark:via-indigo-700/45 dark:to-purple-800/45"
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
              <motion.div
                animate={{ x: [0, 26, -12, 0], y: [0, -16, 12, 0], scale: [1, 1.15, 0.94, 1] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-cyan-300/25 blur-2xl"
              />
              <motion.div
                animate={{ x: [0, -20, 14, 0], y: [0, 14, -10, 0], scale: [1, 0.92, 1.12, 1] }}
                transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute -left-10 -bottom-16 h-48 w-48 rounded-full bg-emerald-300/20 blur-2xl"
              />
            </div>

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
                            ? 'bg-emerald-300 animate-ping'
                            : 'bg-slate-300'
                        }`}
                      />
                      {currentCompany.status}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-semibold text-blue-50">
                    <span className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-1 backdrop-blur-xs">
                      Joined: <strong className="text-white">{formatDisplayDate(currentCompany.joiningDate)}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-row flex-wrap items-center justify-between gap-2 w-full lg:w-auto lg:justify-end">
                {/* Left Side: Compact Month Switcher Inside Hero Card */}
                <div className="relative flex items-center gap-1.5" ref={monthPickerRef}>
                  <div className="inline-flex items-center rounded-full border border-white/25 bg-white/15 p-0.5 backdrop-blur-md shadow-inner">
                    <button
                      type="button"
                      onClick={() => onChangeDashboardMonth?.(shiftMonth(currentMonthKey, -1))}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/20 active:scale-90"
                      title="Previous Month"
                      aria-label="Previous Month"
                    >
                      <ChevronLeft size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setMonthPickerOpen((o) => !o)}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] sm:text-xs font-extrabold text-white transition hover:bg-white/25 active:scale-95"
                      title="Click to select any previous or upcoming month"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isHistoricalMonth ? 'bg-amber-300' : 'bg-emerald-300 animate-pulse'
                        }`}
                      />
                      <span className="whitespace-nowrap">{formatMonthLabel(currentMonthKey)}</span>
                      <ChevronDown
                        size={12}
                        className={`transition-transform duration-200 ${
                          monthPickerOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onChangeDashboardMonth?.(shiftMonth(currentMonthKey, 1))}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/20 active:scale-90"
                      title="Next Month"
                      aria-label="Next Month"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>

                  {isHistoricalMonth && (
                    <button
                      type="button"
                      onClick={() => onChangeDashboardMonth?.(actualCurrentMonthKey)}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-300/40 bg-emerald-400/25 px-2 py-1 text-[10.5px] font-extrabold text-white backdrop-blur-md transition hover:bg-emerald-400/40 active:scale-95"
                      title="Jump back to Current Month"
                    >
                      <RotateCcw size={10} />
                      <span className="hidden xs:inline">Now</span>
                    </button>
                  )}

                  <AnimatePresence>
                    {monthPickerOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.16 }}
                        className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[min(90vw,18.5rem)] z-50 rounded-2xl border border-white/80 bg-white/95 p-3 text-slate-900 backdrop-blur-2xl shadow-2xl dark:border-slate-700 dark:bg-slate-900/95 dark:text-white"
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
                                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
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
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Right Side: Compact Mark Attendance Button */}
                {!isCompanyInactive ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMarkModal(companyEmployees[0]?.id, todayDate)
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/60 bg-white/95 px-3.5 py-1.5 text-[11.5px] sm:text-xs font-extrabold text-blue-700 backdrop-blur-md shadow-md shadow-blue-950/20 hover:bg-white active:scale-95 transition"
                  >
                    <Fingerprint size={14} />
                    <span>Mark Attendance</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      activeCompanies[0] &&
                      onSelectCompany?.(activeCompanies[0].companyId)
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1.5 text-[11.5px] sm:text-xs font-extrabold text-slate-950 shadow-md hover:bg-amber-300"
                  >
                    <AlertTriangle size={14} />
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
              {isHistoricalMonth
                ? `Monthly History Dashboard (${formatMonthLabel(currentMonthKey)})`
                : 'Current Month Dashboard'}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/70 bg-white/70 px-3 py-1 text-xs font-extrabold text-blue-700 backdrop-blur-md dark:border-blue-800/60 dark:bg-slate-900/60 dark:text-blue-300">
            <span
              className={`h-2 w-2 rounded-full ${
                isHistoricalMonth ? 'bg-amber-500' : 'bg-blue-600 animate-pulse'
              }`}
            />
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
            {monthCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.button
                  key={`${currentCompany.companyId}-${currentMonthKey}-${card.label}`}
                  type="button"
                  initial={{ opacity: 0, y: 18, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: false, amount: 'some' }}
                  transition={{ duration: 0.35, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={card.onClick}
                  className={`animate-trending-bg group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border p-3.5 sm:p-4 text-left backdrop-blur-2xl transition-all duration-300 ${card.surface}`}
                >
                  {/* Top Specular Glass Rim & Continuous Shimmer Beam */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/95 to-transparent dark:via-white/30" />
                  <motion.div
                    animate={{ x: ['-130%', '220%'] }}
                    transition={{
                      duration: 3.6,
                      repeat: Infinity,
                      repeatDelay: 4 + idx * 0.45,
                      ease: 'easeInOut',
                    }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent dark:via-white/10"
                  />

                  {/* Live Moving Floating Aurora Orbs Inside Each Card */}
                  <motion.div
                    animate={{
                      x: [0, 12, -8, 0],
                      y: [0, -10, 8, 0],
                      scale: [1, 1.24, 0.94, 1],
                      opacity: [0.45, 0.8, 0.45],
                    }}
                    transition={{ duration: 5 + idx * 0.4, repeat: Infinity, ease: 'easeInOut' }}
                    className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl ${card.glow}`}
                  />
                  <motion.div
                    animate={{
                      x: [0, -10, 8, 0],
                      y: [0, 8, -8, 0],
                      scale: [1, 0.92, 1.18, 1],
                      opacity: [0.35, 0.7, 0.35],
                    }}
                    transition={{ duration: 6 + idx * 0.45, repeat: Infinity, ease: 'easeInOut' }}
                    className={`pointer-events-none absolute -left-6 -bottom-6 h-22 w-22 rounded-full blur-2xl ${card.glowTwo}`}
                  />

                  {/* Animated Card-Wise Sparkline Wave */}
                  <CardSparkWave path={card.wavePath} id={`mc-${idx}`} color={card.waveColor} />

                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider backdrop-blur-xs ${card.tagCls}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full animate-pulse ${card.dotCls}`} />
                        {card.badgeTag}
                      </span>
                      <div className="mt-1.5 text-[11px] sm:text-xs font-bold leading-snug text-slate-700 dark:text-slate-200">
                        {card.label}
                      </div>
                    </div>
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-md transition-transform group-hover:scale-110 group-hover:rotate-3`}
                    >
                      <Icon size={15} />
                    </div>
                  </div>

                  <div className="relative z-10 mt-3 truncate text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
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
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 'some' }}
            transition={{ duration: 0.35 }}
            className="rounded-2xl border border-white/80 bg-white/60 p-4 backdrop-blur-xl shadow-[0_8px_30px_rgba(15,35,95,0.05)] dark:border-slate-700/60 dark:bg-slate-900/50"
          >
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <Percent size={14} className="text-emerald-600" />
                Current Month Attendance Rate
              </span>
              <span className="font-extrabold text-emerald-600">
                <AnimatedCounter value={currentMonthStats.attendancePercentage} suffix="%" />
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800/70">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${currentMonthStats.attendancePercentage}%` }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 'some' }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="rounded-2xl border border-white/80 bg-white/60 p-4 backdrop-blur-xl shadow-[0_8px_30px_rgba(15,35,95,0.05)] dark:border-slate-700/60 dark:bg-slate-900/50"
          >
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
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${earnedRatioPct}%` }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-600"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Active Company Employees: Current Month & Current Year Live Data */}
      <section className="rounded-3xl border border-white/80 bg-white/60 p-4 sm:p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,35,95,0.05)] dark:border-slate-700/60 dark:bg-slate-900/50">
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
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.35, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                onClick={() => onNavigate('profile', emp.id)}
                className="cursor-pointer rounded-2xl border border-white/75 bg-white/55 p-4 backdrop-blur-lg transition-all hover:border-blue-300/80 hover:bg-white/80 hover:shadow-md dark:border-slate-700/60 dark:bg-slate-800/45 dark:hover:bg-slate-800/70"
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
                  <div className="rounded-xl border border-blue-200/60 bg-white/65 p-3 backdrop-blur-sm dark:border-slate-700/60 dark:bg-slate-900/55">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                      <span>{formatMonthLabel(currentMonthKey)}</span>
                      <AnimatedCounter value={month.attendancePct} suffix="%" />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="rounded-lg bg-emerald-50 py-1 font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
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

                  <div className="rounded-xl border border-indigo-200/60 bg-white/65 p-3 backdrop-blur-sm dark:border-slate-700/60 dark:bg-slate-900/55">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                      <span>Year {currentYear}</span>
                      <AnimatedCounter value={year.attendancePct} suffix="%" />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="rounded-lg bg-emerald-50 py-1 font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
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
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Paid: <strong><AnimatedCounter value={year.paid} isCurrency /></strong>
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
      <section className="rounded-3xl border border-white/80 bg-white/60 p-4 sm:p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,35,95,0.05)] dark:border-slate-700/60 dark:bg-slate-900/50">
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
                  className="flex cursor-pointer flex-col gap-3 rounded-2xl border border-white/75 bg-white/55 p-3.5 backdrop-blur-lg transition-all hover:border-blue-300/80 hover:bg-white/80 hover:shadow-md dark:border-slate-700/60 dark:bg-slate-800/45 dark:hover:bg-slate-800/70"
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
                        className={`min-h-[38px] rounded-xl border py-2 text-xs font-extrabold transition active:scale-95 ${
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {yearCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={`${currentCompany.companyId}-yr-${card.label}`}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -4, scale: 1.015 }}
                className="group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-white/80 bg-white/60 p-3.5 sm:p-4 backdrop-blur-xl shadow-[0_8px_30px_rgba(15,35,95,0.06)] transition-all hover:border-indigo-300/80 hover:bg-white/80 hover:shadow-lg dark:border-slate-700/60 dark:bg-slate-900/50 dark:hover:border-indigo-500/40 dark:hover:bg-slate-900/70"
              >
                <div className={`pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full blur-2xl transition-opacity opacity-70 group-hover:opacity-100 ${card.glow}`} />
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <span className="text-[11px] sm:text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
                    {card.label}
                  </span>
                  <div
                    className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-sm transition-transform group-hover:scale-110`}
                  >
                    <Icon size={14} />
                  </div>
                </div>
                <div className="relative z-10 mt-2.5 truncate text-base sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  <AnimatedCounter
                    value={card.value}
                    isCurrency={card.isCurrency}
                  />
                </div>
                <div className={`relative z-10 mt-2.5 h-1 w-8 rounded-full bg-gradient-to-r ${card.accent} opacity-75 transition-all group-hover:w-14 group-hover:opacity-100`} />
              </motion.div>
            );
          })}
        </div>

        {/* Live Interactive Analytics Charts (Replay animation on scroll + live data sync) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ScrollAnimatedChartCard className="rounded-3xl border border-white/80 bg-white/60 p-4 sm:p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,35,95,0.05)] dark:border-slate-700/60 dark:bg-slate-900/50">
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
                          isAnimationActive
                          animationDuration={950}
                          animationEasing="ease-out"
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
                          isAnimationActive
                          animationDuration={1050}
                          animationEasing="ease-out"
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
                          isAnimationActive
                          animationDuration={1150}
                          animationEasing="ease-out"
                        />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </ScrollAnimatedChartCard>

          <ScrollAnimatedChartCard className="rounded-3xl border border-white/80 bg-white/60 p-4 sm:p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,35,95,0.05)] dark:border-slate-700/60 dark:bg-slate-900/50">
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
                          isAnimationActive
                          animationDuration={900}
                        />
                        <Bar
                          dataKey="halfDay"
                          name="Half Day"
                          fill="url(#attHalfBar)"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive
                          animationDuration={1000}
                        />
                        <Bar
                          dataKey="absent"
                          name="Absent"
                          fill="url(#attAbsentBar)"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive
                          animationDuration={1100}
                        />
                      </BarChart>
                    ) : (
                      <AreaChart
                        key={`att-rate-${currentCompany.companyId}-${currentYear}-${replayKey}`}
                        data={currentYearStats.yearlyOverview}
                      >
                        <defs>
                          <linearGradient id="attRateGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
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
                          stroke="#8B5CF6"
                          strokeWidth={2.75}
                          fill="url(#attRateGrad)"
                          dot={{ r: 3, fill: '#8B5CF6' }}
                          activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
                          isAnimationActive
                          animationDuration={950}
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
          <ScrollAnimatedChartCard className="rounded-3xl border border-white/80 bg-white/60 p-4 sm:p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,35,95,0.05)] dark:border-slate-700/60 dark:bg-slate-900/50">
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
                            isAnimationActive
                            animationDuration={900}
                          >
                            {attendanceMixData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} stroke="none" />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val) => `${val} days`} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                          <AnimatedCounter value={currentMonthStats.attendancePercentage} suffix="%" />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Rate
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

          <ScrollAnimatedChartCard className="rounded-3xl border border-white/80 bg-white/60 p-4 sm:p-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(15,35,95,0.05)] dark:border-slate-700/60 dark:bg-slate-900/50">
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
                          isAnimationActive
                          animationDuration={900}
                        />
                        <Bar
                          dataKey="paid"
                          name="Paid"
                          fill="#10B981"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive
                          animationDuration={1000}
                        />
                        <Bar
                          dataKey="pending"
                          name="Pending"
                          fill="#F97316"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive
                          animationDuration={1100}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            )}
          </ScrollAnimatedChartCard>
        </div>
      </section>
    </div>
  );
}
