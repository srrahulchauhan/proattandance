import { SHORT_MONTH_NAMES, isDateInFilter } from './dateUtils.js';
import {
  evaluateAttendanceAgainstShift,
  getEffectiveShiftForEmployee,
  getScheduledWorkingDaysForMonth,
} from './shiftUtils.js';

export const ATTENDANCE_STATUSES = [
  'Present',
  'Half Day',
  'Absent',
  'Leave',
  'Paid Leave',
  'Unpaid Leave',
  'Weekly Off',
  'Holiday',
];

export const CORE_ATTENDANCE_STATUSES = ['Present', 'Half Day', 'Absent', 'Leave'];

export const STATUS_META = {
  Present: {
    dot: '#10B981',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    tile: 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800',
    unitLabel: '1.0 Day',
  },
  Late: {
    dot: '#F97316',
    badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    tile: 'bg-orange-50/70 border-orange-200 dark:bg-orange-950/40 dark:border-orange-800',
    unitLabel: '1.0 Day',
  },
  'Half Day': {
    dot: '#F59E0B',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    tile: 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800',
    unitLabel: '0.5 Day',
  },
  Absent: {
    dot: '#EF4444',
    badge: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
    tile: 'bg-red-50/70 border-red-200 dark:bg-red-950/40 dark:border-red-800',
    unitLabel: '0 Day',
  },
  Leave: {
    dot: '#8B5CF6',
    badge: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
    tile: 'bg-violet-50/70 border-violet-200 dark:bg-violet-950/40 dark:border-violet-800',
    unitLabel: 'Policy',
  },
  'Paid Leave': {
    dot: '#7C3AED',
    badge: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
    tile: 'bg-violet-50/70 border-violet-200 dark:bg-violet-950/40 dark:border-violet-800',
    unitLabel: '1.0 Day',
  },
  'Unpaid Leave': {
    dot: '#64748B',
    badge: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    tile: 'bg-slate-100 border-slate-200 dark:bg-slate-800 dark:border-slate-700',
    unitLabel: '0 Day',
  },
  'Weekly Off': {
    dot: '#3B82F6',
    badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    tile: 'bg-blue-50/70 border-blue-200 dark:bg-blue-950/40 dark:border-blue-800',
    unitLabel: 'Policy',
  },
  Holiday: {
    dot: '#9333EA',
    badge: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    tile: 'bg-purple-50/70 border-purple-200 dark:bg-purple-950/40 dark:border-purple-800',
    unitLabel: 'Policy',
  },
};

export function formatCurrency(amount, prefix = '₹') {
  const num = Number(amount || 0);
  return `${prefix}${num.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

export function getDayUnits(status, policy) {
  switch (status) {
    case 'Present':
    case 'Late':
      return 1;
    case 'Half Day':
      return 0.5;
    case 'Absent':
      return 0;
    case 'Leave':
      return policy?.leavePaid ? 1 : 0;
    case 'Paid Leave':
      return 1;
    case 'Unpaid Leave':
      return 0;
    case 'Weekly Off':
      return policy?.weeklyOffPaid ? 1 : 0;
    case 'Holiday':
      return policy?.holidayPaid ? 1 : 0;
    default:
      return 0;
  }
}

export function getEffectiveDailyRate(employee, isoDate) {
  if (!employee) return 0;
  const history = Array.isArray(employee.rateHistory) ? [...employee.rateHistory] : [];
  if (history.length === 0) {
    return Number(employee.dailyRate || 0);
  }
  history.sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate));
  let matched = history[0].rate;
  for (const entry of history) {
    if (entry.effectiveDate <= isoDate) {
      matched = entry.rate;
    } else {
      break;
    }
  }
  return Number(matched || 0);
}

export function calculateAttendanceRecord(
  record,
  employee,
  policy,
  fallbackShift = null,
  shifts = [],
  activeShiftId = ''
) {
  const appliedRate = getEffectiveDailyRate(employee, record.date);
  const dayUnits = getDayUnits(record.status, policy);
  const earnedAmount = Math.round(appliedRate * dayUnits * 100) / 100;
  const resolvedShift =
    record?.shiftSnapshot ||
    (employee
      ? getEffectiveShiftForEmployee(employee, record.date, shifts, activeShiftId)
      : null) ||
    fallbackShift;
  const shiftEval = evaluateAttendanceAgainstShift(record, resolvedShift);
  return {
    ...record,
    ...shiftEval,
    appliedRate,
    dayUnits,
    earnedAmount,
  };
}

export function calculateExpectedMonthlySalary(employee) {
  if (employee?.monthlySalary && Number(employee.monthlySalary) > 0) {
    return Math.round(Number(employee.monthlySalary));
  }
  const rate = Number(employee?.dailyRate || 0);
  const days = Number(employee?.monthlyWorkingDays || 0);
  return Math.round(rate * days);
}

export function deduplicateAttendance(records) {
  const map = new Map();
  for (const rec of records || []) {
    if (!rec || !rec.employeeId || !rec.date) continue;
    const compKey = rec.companyId || 'COMP001';
    const key = `${compKey}_${rec.employeeId}_${rec.date}`;
    map.set(key, {
      ...rec,
      companyId: compKey,
      attendanceId: key,
      id: key,
    });
  }
  return Array.from(map.values());
}

export function calculateEmployeeSummaryByFilter(
  employee,
  attendanceRecords,
  transactions,
  dateFilter,
  policy,
  fallbackShift = null,
  shifts = [],
  activeShiftId = ''
) {
  if (!employee) {
    return {
      presentDays: 0,
      halfDays: 0,
      absentDays: 0,
      leaveDays: 0,
      paidLeaves: 0,
      unpaidLeaves: 0,
      weeklyOffDays: 0,
      holidayDays: 0,
      earlyCount: 0,
      onTimeCount: 0,
      lateCount: 0,
      earlyExitCount: 0,
      totalLateMinutes: 0,
      totalEarlyExitMinutes: 0,
      totalWorkingMinutes: 0,
      totalOvertimeMinutes: 0,
      totalShortMinutes: 0,
      workedDays: 0,
      scheduledWorkingDays: 0,
      totalDayUnits: 0,
      markedDays: 0,
      attendancePct: 0,
      totalEarnedSalary: 0,
      expectedMonthlySalary: 0,
      alreadyPaidAmount: 0,
      advanceAmount: 0,
      adjustmentAmount: 0,
      totalSettled: 0,
      remainingPayableAmount: 0,
      ledger: [],
      filteredPayments: [],
    };
  }

  const uniqueRecords = deduplicateAttendance(
    (attendanceRecords || []).filter(
      (r) =>
        r &&
        r.employeeId === employee.id &&
        (!r.companyId || r.companyId === employee.companyId) &&
        isDateInFilter(r.date, dateFilter)
    )
  ).sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  let presentDays = 0;
  let halfDays = 0;
  let absentDays = 0;
  let leaveDays = 0;
  let paidLeaves = 0;
  let unpaidLeaves = 0;
  let weeklyOffDays = 0;
  let holidayDays = 0;
  let earlyCount = 0;
  let onTimeCount = 0;
  let lateCount = 0;
  let earlyExitCount = 0;
  let totalLateMinutes = 0;
  let totalEarlyExitMinutes = 0;
  let totalWorkingMinutes = 0;
  let totalOvertimeMinutes = 0;
  let totalShortMinutes = 0;
  let totalDayUnits = 0;
  let totalEarnedSalary = 0;
  let countableAttendanceDays = 0;
  let attendedUnits = 0;

  const enriched = uniqueRecords.map((rec) => {
    const calc = calculateAttendanceRecord(
      rec,
      employee,
      policy,
      fallbackShift,
      shifts,
      activeShiftId
    );
    if (calc.status === 'Present' || calc.status === 'Late') {
      presentDays += 1;
      countableAttendanceDays += 1;
      attendedUnits += 1;
    } else if (calc.status === 'Half Day') {
      halfDays += 1;
      countableAttendanceDays += 1;
      attendedUnits += 0.5;
    } else if (calc.status === 'Absent') {
      absentDays += 1;
      countableAttendanceDays += 1;
    } else if (calc.status === 'Leave') {
      leaveDays += 1;
      countableAttendanceDays += 1;
      if (policy?.leavePaid) attendedUnits += 1;
    } else if (calc.status === 'Paid Leave') {
      paidLeaves += 1;
      leaveDays += 1;
      countableAttendanceDays += 1;
      attendedUnits += 1;
    } else if (calc.status === 'Unpaid Leave') {
      unpaidLeaves += 1;
      leaveDays += 1;
      countableAttendanceDays += 1;
    } else if (calc.status === 'Weekly Off') {
      weeklyOffDays += 1;
    } else if (calc.status === 'Holiday') {
      holidayDays += 1;
    }

    if (calc.isEarly) earlyCount += 1;
    if (calc.isOnTime) onTimeCount += 1;
    if (calc.isLate || calc.status === 'Late') {
      lateCount += 1;
      totalLateMinutes += calc.lateByMinutes || 0;
    }
    if (calc.isEarlyExit || (calc.earlyCheckoutMinutes || 0) > 0) {
      earlyExitCount += 1;
      totalEarlyExitMinutes += calc.earlyCheckoutMinutes || 0;
    }
    totalWorkingMinutes += calc.workingMinutes || 0;
    totalOvertimeMinutes += calc.overtimeMinutes || 0;
    totalShortMinutes += calc.shortMinutes || 0;

    totalDayUnits += calc.dayUnits;
    totalEarnedSalary += calc.earnedAmount;
    return calc;
  });

  const filteredPayments = (transactions || [])
    .filter(
      (t) =>
        t.employeeId === employee.id &&
        (!t.companyId || t.companyId === employee.companyId) &&
        t.type !== 'Monthly Expense' &&
        isDateInFilter(t.date, dateFilter)
    )
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  let alreadyPaidAmount = 0;
  let advanceAmount = 0;
  let adjustmentAmount = 0;

  for (const p of filteredPayments) {
    const amt = Number(p.amount || 0);
    if (p.type === 'Salary Payment') alreadyPaidAmount += amt;
    else if (p.type === 'Advance') advanceAmount += amt;
    else if (p.type === 'Adjustment') adjustmentAmount += amt;
  }

  const totalSettled = alreadyPaidAmount + advanceAmount + adjustmentAmount;
  const remainingPayableAmount = Math.max(0, Math.round(totalEarnedSalary - totalSettled));

  let settledPool = totalSettled;
  const ledger = enriched.map((row) => {
    let paymentStatus = 'No Earning';
    if (row.earnedAmount > 0) {
      if (settledPool >= row.earnedAmount) {
        paymentStatus = 'Paid';
        settledPool -= row.earnedAmount;
      } else if (settledPool > 0) {
        paymentStatus = 'Partial';
        settledPool = 0;
      } else {
        paymentStatus = 'Pending';
      }
    }
    return {
      ...row,
      paymentStatus,
    };
  });

  const attendancePct =
    countableAttendanceDays > 0
      ? Math.round((attendedUnits / countableAttendanceDays) * 100)
      : 0;
  const workedDays = Math.round((presentDays + halfDays * 0.5) * 10) / 10;

  let scheduledWorkingDays = 0;
  if (dateFilter?.mode === 'monthly' && dateFilter.year && dateFilter.month) {
    const mk = `${dateFilter.year}-${dateFilter.month}`;
    const effShift =
      enriched.find((r) => r.shiftSnapshot)?.shiftSnapshot ||
      getEffectiveShiftForEmployee(employee, `${mk}-15`, shifts, activeShiftId) ||
      fallbackShift;
    scheduledWorkingDays = getScheduledWorkingDaysForMonth(
      mk,
      effShift?.weeklyOff || employee.weeklyOff || ['Sunday']
    );
  } else {
    scheduledWorkingDays = Number(employee.monthlyWorkingDays || 26);
  }

  return {
    presentDays,
    halfDays,
    absentDays,
    leaveDays,
    paidLeaves,
    unpaidLeaves,
    weeklyOffDays,
    holidayDays,
    earlyCount,
    onTimeCount,
    lateCount,
    earlyExitCount,
    totalLateMinutes,
    totalEarlyExitMinutes,
    totalWorkingMinutes,
    totalOvertimeMinutes,
    totalShortMinutes,
    workedDays,
    scheduledWorkingDays,
    totalDayUnits,
    markedDays: enriched.length,
    attendancePct,
    totalEarnedSalary: Math.round(totalEarnedSalary),
    expectedMonthlySalary: calculateExpectedMonthlySalary(employee),
    alreadyPaidAmount: Math.round(alreadyPaidAmount),
    advanceAmount: Math.round(advanceAmount),
    adjustmentAmount: Math.round(adjustmentAmount),
    totalSettled: Math.round(totalSettled),
    remainingPayableAmount,
    ledger: ledger.reverse(),
    filteredPayments,
  };
}

export function calculateEmployeeMonthlySummary(
  employee,
  attendanceRecords,
  payments,
  monthKey,
  policy,
  fallbackShift = null,
  shifts = [],
  activeShiftId = ''
) {
  const [year, month] = (monthKey || '2026-12').split('-');
  const res = calculateEmployeeSummaryByFilter(
    employee,
    attendanceRecords,
    payments,
    { mode: 'monthly', year, month },
    policy,
    fallbackShift,
    shifts,
    activeShiftId
  );
  return {
    ...res,
    monthPayments: res.filteredPayments,
  };
}

export function calculateCompanyDashboardStats({
  company,
  employees,
  attendanceRecords,
  transactions,
  dateFilter,
  policy,
  fallbackShift = null,
  shifts = [],
  activeShiftId = '',
}) {
  const companyId = company?.companyId;
  const companyEmployees = employees.filter((e) => e.companyId === companyId);
  const activeEmployees = companyEmployees.filter((e) => e.status === 'Active');
  const employeeMap = new Map(companyEmployees.map((e) => [e.id, e]));

  const uniqueCompanyRecords = deduplicateAttendance(
    attendanceRecords.filter(
      (r) => r.companyId === companyId && employeeMap.has(r.employeeId)
    )
  );

  const filteredRecords = uniqueCompanyRecords
    .filter((r) => isDateInFilter(r.date, dateFilter))
    .map((r) =>
      calculateAttendanceRecord(
        r,
        employeeMap.get(r.employeeId),
        policy,
        fallbackShift,
        shifts,
        activeShiftId
      )
    );

  let totalPresentDays = 0;
  let totalAbsentDays = 0;
  let halfDayAttendance = 0;
  let leaveDays = 0;
  let weeklyOffCount = 0;
  let holidayCount = 0;
  let earlyCount = 0;
  let onTimeCount = 0;
  let lateCount = 0;
  let earlyExitCount = 0;
  let totalLateMinutes = 0;
  let totalEarlyExitMinutes = 0;
  let totalWorkingMinutes = 0;
  let totalOvertimeMinutes = 0;
  let totalShortMinutes = 0;
  let countableMarks = 0;
  let attendedUnits = 0;
  let totalSalaryEarned = 0;

  for (const r of filteredRecords) {
    totalSalaryEarned += r.earnedAmount;
    if (r.status === 'Present' || r.status === 'Late') {
      totalPresentDays += 1;
      countableMarks += 1;
      attendedUnits += 1;
    } else if (r.status === 'Absent') {
      totalAbsentDays += 1;
      countableMarks += 1;
    } else if (r.status === 'Half Day') {
      halfDayAttendance += 1;
      countableMarks += 1;
      attendedUnits += 0.5;
    } else if (r.status === 'Leave' || r.status === 'Paid Leave' || r.status === 'Unpaid Leave') {
      leaveDays += 1;
      countableMarks += 1;
      if (r.status === 'Paid Leave' || (r.status === 'Leave' && policy?.leavePaid)) {
        attendedUnits += 1;
      }
    } else if (r.status === 'Weekly Off') {
      weeklyOffCount += 1;
    } else if (r.status === 'Holiday') {
      holidayCount += 1;
    }

    if (r.isEarly) earlyCount += 1;
    if (r.isOnTime) onTimeCount += 1;
    if (r.isLate || r.status === 'Late') {
      lateCount += 1;
      totalLateMinutes += r.lateByMinutes || 0;
    }
    if (r.isEarlyExit || (r.earlyCheckoutMinutes || 0) > 0) {
      earlyExitCount += 1;
      totalEarlyExitMinutes += r.earlyCheckoutMinutes || 0;
    }
    totalWorkingMinutes += r.workingMinutes || 0;
    totalOvertimeMinutes += r.overtimeMinutes || 0;
    totalShortMinutes += r.shortMinutes || 0;
  }

  const attendancePercentage =
    countableMarks > 0 ? Math.round((attendedUnits / countableMarks) * 100) : 0;

  const companyTransactions = (transactions || []).filter(
    (t) => t.companyId === companyId && isDateInFilter(t.date, dateFilter)
  );

  let totalSalaryPaid = 0;
  let totalAdjustments = 0;
  let monthlyExpenses = 0;

  for (const tx of companyTransactions) {
    const amt = Number(tx.amount || 0);
    if (tx.type === 'Salary Payment' || tx.type === 'Advance') {
      totalSalaryPaid += amt;
    } else if (tx.type === 'Adjustment') {
      totalAdjustments += amt;
    } else if (tx.type === 'Monthly Expense') {
      monthlyExpenses += amt;
    }
  }

  const pendingSalary = Math.max(
    0,
    Math.round(totalSalaryEarned - totalSalaryPaid - totalAdjustments)
  );

  const expectedMonthlyPayroll = Math.round(
    activeEmployees.reduce((sum, emp) => sum + calculateExpectedMonthlySalary(emp), 0)
  );

  // Chart 1 & 5: Daily series within selected date filter
  const dailyMap = new Map();
  for (const rec of filteredRecords) {
    const recDate = rec.date || '';
    if (!recDate) continue;
    const cur = dailyMap.get(recDate) || {
      date: recDate,
      label: recDate.slice(5),
      present: 0,
      absent: 0,
      halfDay: 0,
      leave: 0,
      onTime: 0,
      late: 0,
      early: 0,
      workingHours: 0,
      overtimeHours: 0,
      earned: 0,
      paid: 0,
      expense: 0,
    };
    if (rec.status === 'Present' || rec.status === 'Late') cur.present += 1;
    else if (rec.status === 'Absent') cur.absent += 1;
    else if (rec.status === 'Half Day') cur.halfDay += 1;
    else if (rec.status?.includes('Leave')) cur.leave += 1;
    if (rec.isOnTime) cur.onTime += 1;
    if (rec.isLate || rec.status === 'Late') cur.late += 1;
    if (rec.isEarly) cur.early += 1;
    cur.workingHours = Math.round((cur.workingHours + (rec.workingMinutes || 0) / 60) * 10) / 10;
    cur.overtimeHours = Math.round((cur.overtimeHours + (rec.overtimeMinutes || 0) / 60) * 10) / 10;
    cur.earned += rec.earnedAmount;
    dailyMap.set(recDate, cur);
  }
  for (const tx of companyTransactions) {
    const txDate = tx.date || '';
    if (!txDate) continue;
    const cur = dailyMap.get(txDate) || {
      date: txDate,
      label: txDate.slice(5),
      present: 0,
      absent: 0,
      halfDay: 0,
      leave: 0,
      onTime: 0,
      late: 0,
      early: 0,
      workingHours: 0,
      overtimeHours: 0,
      earned: 0,
      paid: 0,
      expense: 0,
    };
    if (tx.type === 'Salary Payment' || tx.type === 'Advance') {
      cur.paid += Number(tx.amount || 0);
    } else if (tx.type === 'Monthly Expense') {
      cur.expense += Number(tx.amount || 0);
    }
    dailyMap.set(txDate, cur);
  }

  const dailySeries = Array.from(dailyMap.values())
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .slice(-12)
    .map((d) => ({ ...d, earned: Math.round(d.earned), paid: Math.round(d.paid) }));

  // Employee-wise chart data
  const employeeCharts = companyEmployees.map((emp) => {
    const s = calculateEmployeeSummaryByFilter(
      emp,
      uniqueCompanyRecords,
      companyTransactions,
      dateFilter,
      policy,
      fallbackShift,
      shifts,
      activeShiftId
    );
    return {
      employeeId: emp.id,
      name: (emp.name || emp.id || 'Staff').split(' ')[0],
      fullName: emp.name || emp.id || 'Staff',
      status: emp.status,
      earned: s.totalEarnedSalary,
      paid: s.alreadyPaidAmount + s.advanceAmount,
      pending: s.remainingPayableAmount,
      present: s.presentDays,
      halfDay: s.halfDays,
      absent: s.absentDays,
      early: s.earlyCount,
      onTime: s.onTimeCount,
      late: s.lateCount,
      earlyExit: s.earlyExitCount,
      totalLateMinutes: s.totalLateMinutes,
      totalEarlyExitMinutes: s.totalEarlyExitMinutes,
      workingMinutes: s.totalWorkingMinutes,
      overtimeMinutes: s.totalOvertimeMinutes,
      shortMinutes: s.totalShortMinutes,
      workedDays: s.workedDays,
      scheduledWorkingDays: s.scheduledWorkingDays,
      attendancePct: s.attendancePct,
    };
  });

  // Yearly 12-month overview for selected year (Salary + Attendance + Hours statistics)
  const selectedYear = dateFilter?.year || '2026';
  const yearlyOverview = SHORT_MONTH_NAMES.map((mName, idx) => {
    const mStr = String(idx + 1).padStart(2, '0');
    const prefix = `${selectedYear}-${mStr}`;
    const mRecs = uniqueCompanyRecords
      .filter((r) => (r.date || '').startsWith(prefix))
      .map((r) =>
        calculateAttendanceRecord(
          r,
          employeeMap.get(r.employeeId),
          policy,
          fallbackShift,
          shifts,
          activeShiftId
        )
      );
    const mTxs = (transactions || []).filter(
      (t) => t.companyId === companyId && (t.date || '').startsWith(prefix)
    );
    const earned = Math.round(mRecs.reduce((s, r) => s + r.earnedAmount, 0));
    const paid = Math.round(
      mTxs
        .filter((t) => t.type === 'Salary Payment' || t.type === 'Advance')
        .reduce((s, t) => s + Number(t.amount || 0), 0)
    );
    const expense = Math.round(
      mTxs
        .filter((t) => t.type === 'Monthly Expense')
        .reduce((s, t) => s + Number(t.amount || 0), 0)
    );

    let present = 0;
    let halfDay = 0;
    let absent = 0;
    let leave = 0;
    let onTime = 0;
    let late = 0;
    let early = 0;
    let earlyExit = 0;
    let mWorkMins = 0;
    let mOvertimeMins = 0;
    let mCountable = 0;
    let mUnits = 0;

    for (const r of mRecs) {
      if (r.status === 'Present' || r.status === 'Late') {
        present += 1;
        mCountable += 1;
        mUnits += 1;
      } else if (r.status === 'Half Day') {
        halfDay += 1;
        mCountable += 1;
        mUnits += 0.5;
      } else if (r.status === 'Absent') {
        absent += 1;
        mCountable += 1;
      } else if (r.status === 'Leave' || r.status === 'Paid Leave' || r.status === 'Unpaid Leave') {
        leave += 1;
        mCountable += 1;
        if (r.status === 'Paid Leave' || (r.status === 'Leave' && policy?.leavePaid)) {
          mUnits += 1;
        }
      }
      if (r.isOnTime) onTime += 1;
      if (r.isLate || r.status === 'Late') late += 1;
      if (r.isEarly) early += 1;
      if (r.isEarlyExit || (r.earlyCheckoutMinutes || 0) > 0) earlyExit += 1;
      mWorkMins += r.workingMinutes || 0;
      mOvertimeMins += r.overtimeMinutes || 0;
    }

    const attendancePct =
      mCountable > 0 ? Math.round((mUnits / mCountable) * 100) : 0;

    return {
      month: mName,
      monthKey: prefix,
      earned,
      paid,
      pending: Math.max(0, earned - paid),
      expense,
      present,
      halfDay,
      absent,
      leave,
      onTime,
      late,
      early,
      earlyExit,
      workingHours: Math.round((mWorkMins / 60) * 10) / 10,
      overtimeHours: Math.round((mOvertimeMins / 60) * 10) / 10,
      attendancePct,
    };
  });

  const companyMonthlySalary = Number(company?.monthlySalary || 0);
  const currentMonthSalary =
    companyMonthlySalary > 0 ? companyMonthlySalary : expectedMonthlyPayroll;
  const remainingSalary = Math.max(0, Math.round(currentMonthSalary - totalSalaryPaid));
  const workedDays = Math.round((totalPresentDays + halfDayAttendance * 0.5) * 10) / 10;

  let scheduledWorkingDays = Number(company?.workingDaysPerMonth || 26);
  if (dateFilter?.mode === 'monthly' && dateFilter.year && dateFilter.month) {
    const mk = `${dateFilter.year}-${dateFilter.month}`;
    if (activeEmployees.length > 0) {
      const sumDays = activeEmployees.reduce((acc, emp) => {
        const sh = getEffectiveShiftForEmployee(emp, `${mk}-15`, shifts, activeShiftId) || fallbackShift;
        return acc + getScheduledWorkingDaysForMonth(mk, sh?.weeklyOff || emp.weeklyOff || ['Sunday']);
      }, 0);
      scheduledWorkingDays = Math.round((sumDays / activeEmployees.length) * 10) / 10;
    } else {
      const effCompanyShift =
        fallbackShift ||
        (shifts || []).find((s) => s.shiftId === activeShiftId) ||
        null;
      scheduledWorkingDays = getScheduledWorkingDaysForMonth(
        mk,
        effCompanyShift?.weeklyOff || ['Sunday']
      );
    }
  }
  const totalWorkingDays = scheduledWorkingDays;

  return {
    totalEmployees: companyEmployees.length,
    totalActiveEmployees: activeEmployees.length,
    totalPresentDays,
    totalAbsentDays,
    halfDayAttendance,
    leaveDays,
    weeklyOffCount,
    holidayCount,
    earlyCount,
    onTimeCount,
    lateCount,
    earlyExitCount,
    totalLateMinutes,
    totalEarlyExitMinutes,
    totalWorkingMinutes,
    totalOvertimeMinutes,
    totalShortMinutes,
    workedDays,
    scheduledWorkingDays,
    attendancePercentage,
    totalWorkingDays,
    currentMonthSalary: Math.round(currentMonthSalary),
    totalAnnualSalary: Math.round(currentMonthSalary * 12),
    totalSalaryEarned: Math.round(totalSalaryEarned),
    totalSalaryPaid: Math.round(totalSalaryPaid),
    pendingSalary,
    remainingSalary,
    monthlyExpenses: Math.round(monthlyExpenses),
    totalTransactions: companyTransactions.length,
    expectedMonthlyPayroll,
    filteredRecords,
    companyTransactions,
    dailySeries,
    employeeCharts,
    yearlyOverview,
  };
}

export function calculateAllCompaniesComparison({
  companies,
  employees,
  attendanceRecords,
  transactions,
  dateFilter,
  policy,
}) {
  return (companies || []).map((company) => {
    const stats = calculateCompanyDashboardStats({
      company,
      employees,
      attendanceRecords,
      transactions,
      dateFilter,
      policy,
    });
    return {
      companyId: company.companyId,
      name: company.name,
      status: company.status,
      monthlySalary: Number(company.monthlySalary || 0),
      earned: stats.totalSalaryEarned,
      paid: stats.totalSalaryPaid,
      pending: stats.pendingSalary,
      expenses: stats.monthlyExpenses,
      attendancePct: stats.attendancePercentage,
      activeEmployees: stats.totalActiveEmployees,
    };
  });
}

export function generateNextEmployeeId(employees, idCounter = 1) {
  let maxNum = idCounter - 1;
  for (const emp of employees || []) {
    const match = String(emp.id || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `EMP${String(maxNum + 1).padStart(3, '0')}`;
}

export function generateNextCompanyId(companies, counter = 1) {
  let maxNum = counter - 1;
  for (const comp of companies || []) {
    const match = String(comp.companyId || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `COMP${String(maxNum + 1).padStart(3, '0')}`;
}

export function generateNextTransactionMeta(transactions, counter = 1, year = '2026') {
  let maxNum = counter - 1;
  for (const tx of transactions || []) {
    const match = String(tx.transactionNumber || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return {
    transactionId: `TXN_${Date.now()}_${next}`,
    transactionNumber: `TXN-${year}-${String(next).padStart(4, '0')}`,
    nextCounter: next + 1,
  };
}
