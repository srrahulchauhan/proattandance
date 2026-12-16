export const ATTENDANCE_STATUSES = [
  'Present',
  'Half Day',
  'Absent',
  'Paid Leave',
  'Unpaid Leave',
  'Weekly Off',
  'Holiday',
];

export const STATUS_META = {
  Present: {
    dot: '#18B25D',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    tile: 'bg-emerald-50 border-emerald-200',
    unitLabel: '1.0 Day',
  },
  'Half Day': {
    dot: '#F59E0B',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    tile: 'bg-amber-50 border-amber-200',
    unitLabel: '0.5 Day',
  },
  Absent: {
    dot: '#EF4444',
    badge: 'bg-red-50 text-red-700 border-red-200',
    tile: 'bg-red-50 border-red-200',
    unitLabel: '0 Day',
  },
  'Paid Leave': {
    dot: '#8B5CF6',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    tile: 'bg-violet-50 border-violet-200',
    unitLabel: '1.0 Day',
  },
  'Unpaid Leave': {
    dot: '#64748B',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    tile: 'bg-slate-100 border-slate-200',
    unitLabel: '0 Day',
  },
  'Weekly Off': {
    dot: '#06B6D4',
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    tile: 'bg-cyan-50 border-cyan-200',
    unitLabel: 'Policy',
  },
  Holiday: {
    dot: '#2563EB',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    tile: 'bg-blue-50 border-blue-200',
    unitLabel: 'Policy',
  },
};

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

export function getDayUnits(status, policy) {
  switch (status) {
    case 'Present':
      return 1;
    case 'Half Day':
      return 0.5;
    case 'Absent':
      return 0;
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

export function calculateAttendanceRecord(record, employee, policy) {
  const appliedRate = getEffectiveDailyRate(employee, record.date);
  const dayUnits = getDayUnits(record.status, policy);
  const earnedAmount = Math.round(appliedRate * dayUnits * 100) / 100;
  return {
    ...record,
    appliedRate,
    dayUnits,
    earnedAmount,
  };
}

export function calculateExpectedMonthlySalary(employee) {
  const rate = Number(employee?.dailyRate || 0);
  const days = Number(employee?.monthlyWorkingDays || 0);
  return Math.round(rate * days);
}

export function deduplicateAttendance(records) {
  const map = new Map();
  for (const rec of records) {
    if (!rec || !rec.employeeId || !rec.date) continue;
    const key = `${rec.employeeId}_${rec.date}`;
    map.set(key, { ...rec, id: key });
  }
  return Array.from(map.values());
}

export function calculateEmployeeMonthlySummary(
  employee,
  attendanceRecords,
  payments,
  monthKey,
  policy
) {
  if (!employee) {
    return {
      presentDays: 0,
      halfDays: 0,
      absentDays: 0,
      paidLeaves: 0,
      unpaidLeaves: 0,
      weeklyOffDays: 0,
      holidayDays: 0,
      totalDayUnits: 0,
      totalEarnedSalary: 0,
      expectedMonthlySalary: 0,
      alreadyPaidAmount: 0,
      advanceAmount: 0,
      adjustmentAmount: 0,
      remainingPayableAmount: 0,
      ledger: [],
      monthPayments: [],
    };
  }

  const uniqueRecords = deduplicateAttendance(
    attendanceRecords.filter(
      (r) => r.employeeId === employee.id && r.date.startsWith(monthKey)
    )
  ).sort((a, b) => a.date.localeCompare(b.date));

  let presentDays = 0;
  let halfDays = 0;
  let absentDays = 0;
  let paidLeaves = 0;
  let unpaidLeaves = 0;
  let weeklyOffDays = 0;
  let holidayDays = 0;
  let totalDayUnits = 0;
  let totalEarnedSalary = 0;

  const enriched = uniqueRecords.map((rec) => {
    const calc = calculateAttendanceRecord(rec, employee, policy);
    if (calc.status === 'Present') presentDays += 1;
    else if (calc.status === 'Half Day') halfDays += 1;
    else if (calc.status === 'Absent') absentDays += 1;
    else if (calc.status === 'Paid Leave') paidLeaves += 1;
    else if (calc.status === 'Unpaid Leave') unpaidLeaves += 1;
    else if (calc.status === 'Weekly Off') weeklyOffDays += 1;
    else if (calc.status === 'Holiday') holidayDays += 1;

    totalDayUnits += calc.dayUnits;
    totalEarnedSalary += calc.earnedAmount;
    return calc;
  });

  const monthPayments = payments
    .filter((p) => p.employeeId === employee.id && p.month === monthKey)
    .sort((a, b) => b.date.localeCompare(a.date));

  let alreadyPaidAmount = 0;
  let advanceAmount = 0;
  let adjustmentAmount = 0;

  for (const p of monthPayments) {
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

  return {
    presentDays,
    halfDays,
    absentDays,
    paidLeaves,
    unpaidLeaves,
    weeklyOffDays,
    holidayDays,
    totalDayUnits,
    totalEarnedSalary: Math.round(totalEarnedSalary),
    expectedMonthlySalary: calculateExpectedMonthlySalary(employee),
    alreadyPaidAmount: Math.round(alreadyPaidAmount),
    advanceAmount: Math.round(advanceAmount),
    adjustmentAmount: Math.round(adjustmentAmount),
    remainingPayableAmount,
    ledger: ledger.reverse(),
    monthPayments,
  };
}

export function calculateDashboardStats({
  employees,
  attendanceRecords,
  payments,
  todayDate,
  monthKey,
  policy,
}) {
  const employeeMap = new Map(employees.map((e) => [e.id, e]));
  const uniqueAll = deduplicateAttendance(attendanceRecords);

  const todayRecords = uniqueAll
    .filter((r) => r.date === todayDate && employeeMap.has(r.employeeId))
    .map((r) => calculateAttendanceRecord(r, employeeMap.get(r.employeeId), policy));

  const todayPresentEmployees = todayRecords.filter((r) => r.status === 'Present').length;
  const todayHalfDayEmployees = todayRecords.filter((r) => r.status === 'Half Day').length;
  const todayAbsentEmployees = todayRecords.filter((r) => r.status === 'Absent').length;
  const todayTotalSalaryEarning = Math.round(
    todayRecords.reduce((sum, r) => sum + r.earnedAmount, 0)
  );

  const monthRecords = uniqueAll
    .filter((r) => r.date.startsWith(monthKey) && employeeMap.has(r.employeeId))
    .map((r) => calculateAttendanceRecord(r, employeeMap.get(r.employeeId), policy));

  const currentMonthEarnedSalary = Math.round(
    monthRecords.reduce((sum, r) => sum + r.earnedAmount, 0)
  );

  const expectedMonthlyPayroll = Math.round(
    employees
      .filter((e) => e.status === 'Active')
      .reduce((sum, e) => sum + calculateExpectedMonthlySalary(e), 0)
  );

  let paidSalary = 0;
  let pendingSalary = 0;

  for (const emp of employees) {
    const summary = calculateEmployeeMonthlySummary(
      emp,
      uniqueAll,
      payments,
      monthKey,
      policy
    );
    paidSalary += summary.alreadyPaidAmount + summary.advanceAmount;
    pendingSalary += summary.remainingPayableAmount;
  }

  // Daily earnings series for chart (last 7 marked days in month)
  const dayTotals = new Map();
  for (const rec of monthRecords) {
    dayTotals.set(rec.date, (dayTotals.get(rec.date) || 0) + rec.earnedAmount);
  }
  const dailyEarningsSeries = Array.from(dayTotals.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-7)
    .map(([date, amount]) => ({
      date,
      label: date.slice(8),
      amount: Math.round(amount),
    }));

  // Attendance distribution for donut chart
  const totalMarkedMonth = monthRecords.length || 1;
  const presentPlusPaid = monthRecords.filter(
    (r) => r.status === 'Present' || r.status === 'Paid Leave'
  ).length;
  const halfDayCount = monthRecords.filter((r) => r.status === 'Half Day').length;
  const absentOrUnpaid = monthRecords.filter(
    (r) => r.status === 'Absent' || r.status === 'Unpaid Leave'
  ).length;

  const presentPct = Math.round((presentPlusPaid / totalMarkedMonth) * 100);
  const halfPct = Math.round((halfDayCount / totalMarkedMonth) * 100);
  const absentPct = Math.max(0, 100 - presentPct - halfPct);

  return {
    totalEmployees: employees.length,
    activeEmployees: employees.filter((e) => e.status === 'Active').length,
    todayEmployeeAttendance: todayRecords.length,
    todayPresentEmployees,
    todayHalfDayEmployees,
    todayAbsentEmployees,
    todayTotalSalaryEarning,
    currentMonthEarnedSalary,
    expectedMonthlyPayroll,
    paidSalary: Math.round(paidSalary),
    pendingSalary: Math.round(pendingSalary),
    dailyEarningsSeries,
    attendanceDistribution: {
      presentPct: monthRecords.length ? presentPct : 0,
      halfPct: monthRecords.length ? halfPct : 0,
      absentPct: monthRecords.length ? absentPct : 0,
      absentOrUnpaidCount: absentOrUnpaid,
    },
  };
}

export function generateNextEmployeeId(employees, idCounter = 1) {
  let maxNum = idCounter - 1;
  for (const emp of employees) {
    const match = String(emp.id || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `EMP${String(next).padStart(3, '0')}`;
}
